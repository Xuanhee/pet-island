import test from 'node:test'
import assert from 'node:assert/strict'
import {
  STAR_BANK_VERSION, LEDGER_LIMIT, LEDGER_BYTE_LIMIT, REDEEM_OPTIONS,
  REWARD_MIN, REWARD_MAX, MANUAL_ADJUST_MIN, MANUAL_ADJUST_MAX, MANUAL_REASON_MAX, MANUAL_TITLES, LEDGER_TITLE_MAX,
  localDateKey, createStarBank, generateDaily, ensureDay, completeTask,
  saveTaskConfig, saveAchievements, confirmAchievement, restoreDefaults,
  manualAdjustStars, redeemOptions, canRedeem, redeemStars, rollbackRedeem,
  listAchievements, listLedger, dailySummary, taskConfigForEditing,
  nextStarBankId, validateStarBank, isValidStarBank
} from '../src/starBank.js'
import {STAR_BANK_DEFAULTS, DEFAULTS_VERSION} from '../src/starBankDefaults.js'

const D1 = '2026-12-18'
const D2 = '2026-12-19'
const D3 = '2026-12-20'
const D4 = '2026-12-21'
const D5 = '2026-12-22'
const D6 = '2026-12-23'
const D7 = '2026-12-24'

const clone = value => structuredClone(value)
const utf8Bytes = value => new TextEncoder().encode(JSON.stringify(value)).length
const fresh = (date = D1, rng = () => 0) => createStarBank({date, rng})
const reload = sb => validateStarBank(JSON.parse(JSON.stringify(sb)))

// 断言失败调用：返回 {ok:false,error} 且不改动状态。
function rejected(sb, action, pattern) {
  const before = clone(sb)
  const result = action()
  assert.equal(result.ok, false)
  assert.equal(typeof result.error, 'string')
  assert.ok(result.error.length > 0)
  assert.deepEqual(sb, before, 'rejected action must leave state untouched')
  if (pattern) assert.match(result.error, pattern)
  return result
}

function makeTasks(count = 5) {
  return Array.from({length: count}, (_, index) => ({
    id: 't' + (index + 1), name: '任务' + (index + 1), desc: '说明' + (index + 1), reward: index + 1
  }))
}

// 创建成就定义的简写；未指定 type 时按 target 推导 single / progress。
function ach(overrides = {}) {
  const target = overrides.target ?? 1
  const type = overrides.type ?? (target > 1 ? 'progress' : 'single')
  return {id: 'ach', name: '成就', desc: '成就说明', stars: 2, target, reward: 5, repeatable: false, enabled: true, type, ...overrides}
}

function withAchievements(list, date = D1) {
  const sb = fresh(date)
  const result = saveAchievements(sb, list)
  assert.equal(result.ok, true, result.error)
  return sb
}

const idsOf = tasks => tasks.map(task => task.id)

// ---------------------------------------------------------------------------
// 默认方案 / 创建
// ---------------------------------------------------------------------------

test('public defaults include 7 tasks and 4 achievements', () => {
  assert.equal(DEFAULTS_VERSION, 3)
  assert.equal(STAR_BANK_DEFAULTS.version, 3)
  assert.deepEqual(STAR_BANK_DEFAULTS.fixedTaskIds, [])

  const expectedTasks = [
    ['chore_dishes', '餐桌小帮手', '饭后和家人一起收好餐垫，再把桌子擦干净。', 5],
    ['chore_laundry', '衣物归位', '把换下来的衣服放进洗衣篮，找找有没有落单的袜子。', 2],
    ['chore_sweep', '收好玩具', '给玩具找好位置，玩完后把它们送回家。', 5],
    ['read_cn', '讲个绘本故事', '选一本喜欢的绘本，把最有趣的一页讲给家人听。', 5],
    ['study_poem', '读一首诗', '和家人轮流读一首诗，再说说你最喜欢哪一句。', 3],
    ['task_1', '画一幅画', '画出你心中的小岛，给岛上的新朋友取个名字。', 5],
    ['task_2', '跟着音乐动一动', '挑一首喜欢的歌，和家人一起拍手打节拍。', 5]
  ]
  assert.equal(STAR_BANK_DEFAULTS.tasks.length, expectedTasks.length)
  expectedTasks.forEach(([id, name, desc, reward], index) => {
    const task = STAR_BANK_DEFAULTS.tasks[index]
    assert.deepEqual([task.id, task.name, task.desc, task.reward], [id, name, desc, reward])
    assert.equal(task.enabled, true)
    assert.equal(task.order, index)
    assert.deepEqual(Object.keys(task).sort(), ['desc', 'enabled', 'id', 'name', 'order', 'reward'])
  })
  assert.deepEqual(idsOf(STAR_BANK_DEFAULTS.tasks),
    ['chore_dishes', 'chore_laundry', 'chore_sweep', 'read_cn', 'study_poem', 'task_1', 'task_2'])

  const expectedAchievements = [
    // id, name, desc, stars, target, reward, repeatable, type
    ['challenge_pool_mt0xrd3b', '坚持一周', '连续 7 天完成每天的 3 个任务，每天请家长确认一次。', 3, 7, 10, true, 'streak'],
    ['ach_1', '坚持三天', '连续 3 天完成每天的 3 个任务，每天请家长确认一次。', 3, 3, 5, true, 'streak'],
    ['ach_2', '小小故事家', '为岛上的小伙伴编一个有开头和结尾的故事，讲给家人听。', 3, 1, 10, false, 'single'],
    ['ach_3', '厨房小帮手', '和家人一起洗蔬菜，数一数今天有几种颜色。', 2, 1, 5, false, 'single']
  ]
  assert.equal(STAR_BANK_DEFAULTS.achievements.length, expectedAchievements.length)
  expectedAchievements.forEach(([id, name, desc, stars, target, reward, repeatable, type], index) => {
    const item = STAR_BANK_DEFAULTS.achievements[index]
    assert.deepEqual([item.id, item.name, item.desc, item.stars, item.target, item.reward, item.repeatable, item.type],
      [id, name, desc, stars, target, reward, repeatable, type])
    assert.equal(item.enabled, true)
    assert.equal(item.order, index)
    assert.deepEqual(Object.keys(item).sort(), ['desc', 'enabled', 'id', 'name', 'order', 'repeatable', 'reward', 'stars', 'target', 'type'])
  })
  // 当前配置的奖励都落在 1–100 的新上限内；默认固定任务为空。
  assert.ok(STAR_BANK_DEFAULTS.tasks.every(task => task.reward >= REWARD_MIN && task.reward <= REWARD_MAX))
  assert.ok(STAR_BANK_DEFAULTS.achievements.every(item => item.reward >= REWARD_MIN && item.reward <= REWARD_MAX))
  assert.ok(Object.isFrozen(STAR_BANK_DEFAULTS))
})

test('createStarBank starts empty, validates, and gives three stable random tasks for the local date', () => {
  const sb = fresh()
  assert.equal(sb.version, STAR_BANK_VERSION)
  assert.equal(sb.balance, 0)
  assert.deepEqual(sb.ledger, [])
  assert.equal(sb.ledgerSeq, 1)
  assert.equal(sb.pending, null)
  assert.equal(sb.config.defaultsVersion, DEFAULTS_VERSION)
  assert.equal(sb.config.tasks.length, 7)
  assert.equal(sb.config.achievements.length, 4)
  assert.deepEqual(sb.config.fixedTaskIds, [])
  assert.equal(sb.daily.date, D1)
  assert.deepEqual(idsOf(sb.daily.tasks), ['chore_dishes', 'chore_laundry', 'chore_sweep'])
  for (const task of sb.daily.tasks) {
    assert.equal(task.done, false)
    assert.equal(task.doneAt, null)
    assert.equal(typeof task.desc, 'string')
    assert.ok(task.desc.length > 0)
  }
  for (const record of Object.values(sb.achievements)) {
    assert.deepEqual(record, {progress: 0, completed: false, completedCount: 0, lastConfirmDate: ''})
  }
  assert.equal(isValidStarBank(sb), true)
  assert.equal(validateStarBank(sb), sb)
  assert.deepEqual(reload(sb), sb)
})

test('createStarBank copies defaults, so runtime edits never touch the shared default module', () => {
  const a = fresh()
  const b = fresh()
  assert.notEqual(a.config.tasks, b.config.tasks)
  assert.notEqual(a.config.tasks[0], b.config.tasks[0])
  a.config.tasks[0].name = '改过的名字'
  a.config.fixedTaskIds.push('chore_laundry')
  assert.equal(STAR_BANK_DEFAULTS.tasks[0].name, '餐桌小帮手')
  assert.deepEqual(STAR_BANK_DEFAULTS.fixedTaskIds, [])
  assert.equal(b.config.tasks[0].name, '餐桌小帮手')
})

test('a different injected rng changes the random fill, and fixed tasks always come first', () => {
  const sb = fresh()
  const config = sb.config
  const base = {tasks: makeTasks().map((task, index) => ({...task, enabled: true, order: index})), fixedTaskIds: []}
  const low = generateDaily(base, D2, () => 0)
  const high = generateDaily(base, D2, () => 0.999)
  assert.deepEqual(idsOf(low.tasks), ['t1', 't2', 't3'])
  assert.equal(new Set(idsOf(high.tasks)).size, 3)
  assert.notDeepEqual(idsOf(high.tasks), idsOf(low.tasks))
  assert.deepEqual(idsOf(generateDaily({...base, fixedTaskIds: ['t4']}, D2, () => 0).tasks), ['t4', 't1', 't2'])
  // generateDaily 不改配置。
  assert.deepEqual(config, fresh().config)
  assert.throws(() => generateDaily(base, '2026-2-30'), /日期/)
  assert.throws(() => generateDaily({tasks: base.tasks.slice(0, 2), fixedTaskIds: []}, D1), /至少需要 3 个启用/)
})

test('localDateKey formats a local calendar day without zero padding and rejects invalid dates', () => {
  assert.equal(localDateKey(new Date(2026, 11, 18)), '2026-12-18')
  assert.equal(localDateKey(new Date(2026, 0, 5)), '2026-1-5')
  assert.equal(localDateKey(new Date(Number.NaN)), '')
  assert.equal(localDateKey(new Date(2026, 1, 29)), '2026-3-1') // 2026 不是闰年
  assert.throws(() => createStarBank({date: '2026-2-30'}), /日期/)
  assert.throws(() => createStarBank({date: ''}), /日期/)
})

// ---------------------------------------------------------------------------
// validateStarBank / 迁移
// ---------------------------------------------------------------------------

test('validateStarBank accepts a used state after task, achievement, manual and redeem changes', () => {
  const sb = fresh()
  assert.equal(completeTask(sb, 'chore_dishes', {date: D1, now: 10}).ok, true)
  assert.equal(confirmAchievement(sb, 'ach_2', {date: D1, now: 11}).ok, true)
  assert.equal(manualAdjustStars(sb, {direction: 'add', amount: 20, date: D1, now: 12, reason: '测试'}).ok, true)
  assert.equal(redeemStars(sb, 15, {date: D1, now: 13}).ok, true)
  assert.equal(isValidStarBank(sb), true)
  assert.deepEqual(reload(sb), sb)
})

test('validateStarBank rejects corrupted config, daily, achievement and ledger data', () => {
  const corruptions = {
    'negative balance': sb => { sb.balance = -1 },
    'version': sb => { sb.version = 2 },
    'missing config': sb => { delete sb.config },
    'duplicate task id': sb => { sb.config.tasks[1].id = sb.config.tasks[0].id },
    'fewer than 3 enabled tasks': sb => { for (const task of sb.config.tasks.slice(2)) task.enabled = false },
    'task with zero reward': sb => { sb.config.tasks[0].reward = 0 },
    'task with reward above 100': sb => { sb.config.tasks[0].reward = 101 },
    'task with empty name': sb => { sb.config.tasks[0].name = '  ' },
    'fixed task count > 3': sb => { sb.config.fixedTaskIds = ['chore_dishes', 'chore_laundry', 'chore_sweep', 'read_cn'] },
    'fixed task duplicated': sb => { sb.config.fixedTaskIds = ['chore_dishes', 'chore_dishes'] },
    'fixed task not in pool': sb => { sb.config.fixedTaskIds = ['nope'] },
    'fixed task disabled': sb => { sb.config.tasks[1].enabled = false; sb.config.fixedTaskIds = ['chore_laundry'] },
    'achievement single with target 2': sb => { sb.config.achievements[2].target = 2 },
    'achievement progress with target 1': sb => { sb.config.achievements[2].type = 'progress'; sb.config.achievements[2].target = 1 },
    'achievement reward zero': sb => { sb.config.achievements[2].reward = 0 },
    'achievement reward above 100': sb => { sb.config.achievements[2].reward = 101 },
    'achievement bad stars': sb => { sb.config.achievements[0].stars = 4 },
    'achievement bad type': sb => { sb.config.achievements[0].type = 'auto' },
    'achievement record missing': sb => { delete sb.achievements.ach_2 },
    'achievement record extra': sb => { sb.achievements.ghost = {progress: 0, completed: false, completedCount: 0, lastConfirmDate: ''} },
    'achievement progress above target': sb => { sb.achievements.challenge_pool_mt0xrd3b.progress = 8; sb.achievements.challenge_pool_mt0xrd3b.lastConfirmDate = D1 },
    'achievement completed flag mismatch': sb => { sb.achievements.ach_2.completed = true },
    'non-streak record with date': sb => { sb.achievements.ach_2.lastConfirmDate = D1 },
    'daily length != 3': sb => { sb.daily.tasks.pop() },
    'daily invalid date': sb => { sb.daily.date = '2026-2-30' },
    'daily reward above 100': sb => { sb.daily.tasks[0].reward = 101 },
    'daily done without doneAt': sb => { sb.daily.tasks[0].done = true },
    'daily undone with doneAt': sb => { sb.daily.tasks[0].doneAt = 5 },
    'daily duplicate id': sb => { sb.daily.tasks[1].id = sb.daily.tasks[0].id },
    'ledger sign mismatch': sb => { sb.ledger.push({id: 'l1', at: 1, date: D1, type: 'earn', source: 'gm', amount: -1, balanceAfter: -1, refId: null, note: ''}); sb.balance = -1 },
    'ledger wrong source for type': sb => { sb.ledger.push({id: 'l1', at: 1, date: D1, type: 'spend', source: 'task', amount: -1, balanceAfter: 0, refId: 'x', note: ''}) },
    'ledger balance not chained': sb => { sb.ledger.push({id: 'l1', at: 1, date: D1, type: 'earn', source: 'gm', amount: 5, balanceAfter: 5, refId: null, note: ''}); sb.ledger.push({id: 'l2', at: 2, date: D1, type: 'earn', source: 'gm', amount: 1, balanceAfter: 99, refId: null, note: ''}); sb.balance = 99 },
    'ledger last balance differs from balance': sb => { sb.ledger.push({id: 'l1', at: 1, date: D1, type: 'earn', source: 'gm', amount: 5, balanceAfter: 5, refId: null, note: ''}); sb.balance = 6 },
    'balance without ledger': sb => { sb.balance = 5 },
    'ledger seq wrong': sb => { sb.ledger.push({id: 'l1', at: 1, date: D1, type: 'earn', source: 'gm', amount: 5, balanceAfter: 5, refId: null, note: ''}); sb.balance = 5; sb.ledgerSeq = 5 },
    'ledger duplicate id': sb => { for (let i = 0; i < 2; i++) sb.ledger.push({id: 'l1', at: i, date: D1, type: 'earn', source: 'gm', amount: 1, balanceAfter: i + 1, refId: null, note: ''}); sb.balance = 2; sb.ledgerSeq = 2 },
    'ledger title too long': sb => { sb.ledger.push({id: 'l1', at: 1, date: D1, type: 'earn', source: 'gm', amount: 5, balanceAfter: 5, refId: null, note: '', title: 'x'.repeat(41)}); sb.balance = 5 },
    'ledger title not a string': sb => { sb.ledger.push({id: 'l1', at: 1, date: D1, type: 'earn', source: 'gm', amount: 5, balanceAfter: 5, refId: null, note: '', title: 7}); sb.balance = 5 }
  }
  for (const [reason, corrupt] of Object.entries(corruptions)) {
    const sb = fresh()
    corrupt(sb)
    assert.equal(isValidStarBank(sb), false, `should reject: ${reason}`)
    assert.throws(() => validateStarBank(sb), /星光时间银行记录不完整/, `should throw: ${reason}`)
  }
})

test('validateStarBank fills only the optional pending/ledgerSeq fields for older data', () => {
  const sb = fresh()
  delete sb.pending
  delete sb.ledgerSeq
  assert.equal(isValidStarBank(sb), true)
  validateStarBank(sb)
  assert.equal(sb.pending, null)
  assert.equal(sb.ledgerSeq, 1)

  const used = fresh()
  completeTask(used, 'chore_dishes', {date: D1, now: 1})
  delete used.ledgerSeq
  validateStarBank(used)
  assert.equal(used.ledgerSeq, 2)

  const broken = fresh()
  delete broken.achievements
  assert.equal(isValidStarBank(broken), false)
  assert.throws(() => validateStarBank(broken), /星光时间银行记录不完整/)
})

// ---------------------------------------------------------------------------
// ensureDay / 跨天
// ---------------------------------------------------------------------------

test('ensureDay keeps today stable, resets tomorrow, and only rerolls on a new local day', () => {
  const sb = fresh(D1)
  const before = clone(sb.daily)
  const same = ensureDay(sb, D1, {rng: () => 0.5})
  assert.equal(same.ok, true)
  assert.equal(same.generated, false)
  assert.deepEqual(sb.daily, before, 'refresh must not reroll or reset done state')

  assert.equal(completeTask(sb, 'chore_dishes', {date: D1, now: 100}).ok, true)
  const afterDone = clone(sb.daily)
  assert.equal(ensureDay(sb, D1, {rng: () => 0.99}).generated, false)
  assert.deepEqual(sb.daily, afterDone)

  const rng = () => 0.999
  const expected = generateDaily(sb.config, D2, rng)
  const next = ensureDay(sb, D2, {rng})
  assert.equal(next.ok, true)
  assert.equal(next.generated, true)
  assert.equal(next.appliedPending, false)
  assert.deepEqual(sb.daily, expected)
  assert.notDeepEqual(idsOf(sb.daily.tasks), idsOf(before.tasks))
  assert.equal(sb.daily.date, D2)
  assert.ok(sb.daily.tasks.every(task => task.done === false && task.doneAt === null))
  assert.equal(sb.balance, 5, 'a new day does not remove already-earned stars')
  assert.equal(isValidStarBank(sb), true)

  const again = ensureDay(sb, D2, {rng: () => 0})
  assert.equal(again.generated, false)
  assert.deepEqual(sb.daily, expected)
})

test('ensureDay rejects invalid dates and leaves state untouched', () => {
  const sb = fresh()
  for (const date of ['2026-2-30', '2026-13-1', '2026-12-18x', '', null, undefined, 20261218]) {
    rejected(sb, () => ensureDay(sb, date), /日期/)
  }
  assert.equal(ensureDay(null, D1).ok, false)
})

// ---------------------------------------------------------------------------
// 任务完成
// ---------------------------------------------------------------------------

test('completeTask marks today\'s task done, pays its stars, and writes a task ledger entry', () => {
  const sb = fresh()
  const task = sb.daily.tasks[0]
  const result = completeTask(sb, task.id, {date: D1, now: 123456})
  assert.deepEqual(result, {
    ok: true,
    taskId: 'chore_dishes',
    reward: 5,
    balance: 5,
    task: {...task, done: true, doneAt: 123456},
    entry: {
      id: 'l1', at: 123456, date: D1, type: 'earn', source: 'task', amount: 5,
      balanceAfter: 5, refId: 'chore_dishes', note: task.name
    }
  })
  assert.equal(sb.balance, 5)
  assert.equal(sb.daily.tasks[0].done, true)
  assert.equal(sb.daily.tasks[0].doneAt, 123456)
  assert.equal(sb.daily.tasks[1].done, false)
  assert.deepEqual(sb.ledger, [result.entry])
  assert.equal(sb.ledgerSeq, 2)
  assert.equal(isValidStarBank(sb), true)

  rejected(sb, () => completeTask(sb, task.id, {date: D1, now: 123457}), /已经完成/)
  assert.equal(sb.balance, 5)
  assert.equal(sb.ledger.length, 1)
})

test('completeTask only accepts today\'s three tasks and rejects bad input without side effects', () => {
  const sb = fresh()
  rejected(sb, () => completeTask(sb, 'nope', {date: D1, now: 1}), /今天没有这个任务/)
  // study_poem 是启用任务，但不在 rng=0 抽到的今天 3 个任务里。
  rejected(sb, () => completeTask(sb, 'study_poem', {date: D1, now: 1}), /今天没有这个任务/)
  rejected(sb, () => completeTask(sb, '', {date: D1, now: 1}), /任务 id/)
  rejected(sb, () => completeTask(sb, 5, {date: D1, now: 1}), /任务 id/)
  rejected(sb, () => completeTask(sb, 'chore_dishes', {date: '2026-2-30', now: 1}), /日期/)
  rejected(sb, () => completeTask(sb, 'chore_dishes', {date: D1, now: -1}), /时间戳/)
  rejected(sb, () => completeTask(sb, 'chore_dishes', {date: D1, now: 1.5}), /时间戳/)
  assert.equal(sb.daily.tasks[0].done, false)
  assert.equal(sb.balance, 0)
})

test('completeTask resets with the new day: the same task can be earned again tomorrow', () => {
  const sb = fresh(D1)
  assert.equal(completeTask(sb, 'chore_dishes', {date: D1, now: 10}).ok, true)
  // 直接跨天调用会用注入的 rng 自动 ensureDay：rng=0 时明天仍然抽到 chore_dishes。
  const result = completeTask(sb, 'chore_dishes', {date: D2, now: 20, rng: () => 0})
  assert.equal(result.ok, true)
  assert.equal(result.reward, 5)
  assert.equal(sb.balance, 10)
  assert.equal(sb.daily.date, D2)
  assert.equal(sb.daily.tasks[0].done, true)
  assert.equal(sb.daily.tasks[0].doneAt, 20)
  assert.deepEqual(sb.ledger.map(entry => entry.id), ['l1', 'l2'])
  assert.deepEqual(sb.ledger.map(entry => [entry.date, entry.amount, entry.balanceAfter]),
    [[D1, 5, 5], [D2, 5, 10]])
  assert.equal(isValidStarBank(sb), true)
})

test('completeTask rejects a task that was not selected on the new day even if it was completed yesterday', () => {
  const sb = fresh(D1)
  assert.equal(completeTask(sb, 'chore_dishes', {date: D1, now: 1}).ok, true)
  // 用与 default 不同的 rng 抽 D2 的任务，并确认 chore_dishes 在其中。
  const rng = () => 0.999
  const expected = idsOf(generateDaily(sb.config, D2, rng).tasks)
  assert.ok(expected.includes('chore_dishes'))
  // 先完成 D2 的其中一个任务，让 daily 进入 D2；再尝试完成一个 D2 没抽到的旧任务。
  assert.equal(completeTask(sb, expected[0], {date: D2, now: 2, rng}).ok, true)
  const unselected = sb.config.tasks.find(task => task.enabled && !expected.includes(task.id))
  assert.ok(unselected, 'with 7 enabled tasks and 3 picked there is always an unselected task')
  rejected(sb, () => completeTask(sb, unselected.id, {date: D2, now: 3}), /今天没有这个任务/)
})

// ---------------------------------------------------------------------------
// 任务配置保存 / 固定任务 / 今日次日生效
// ---------------------------------------------------------------------------

test('saving a task config enforces at least three enabled tasks and valid fixed tasks', () => {
  const sb = fresh()
  const tasks = makeTasks(5)
  rejected(sb, () => saveTaskConfig(sb, {tasks: tasks.slice(0, 3).map((task, i) => ({...task, enabled: i === 0})), fixedTaskIds: []}, {date: D1}), /至少需要保留 3 个启用/)
  rejected(sb, () => saveTaskConfig(sb, {tasks, fixedTaskIds: ['t1', 't2', 't3', 't4']}, {date: D1}), /固定任务最多/)
  rejected(sb, () => saveTaskConfig(sb, {tasks, fixedTaskIds: ['t1', 't1']}, {date: D1}), /固定任务不能重复/)
  rejected(sb, () => saveTaskConfig(sb, {tasks, fixedTaskIds: ['ghost']}, {date: D1}), /固定任务必须来自任务池/)
  rejected(sb, () => saveTaskConfig(sb, {tasks: tasks.map((task, i) => i === 0 ? {...task, enabled: false} : task), fixedTaskIds: ['t1']}, {date: D1}), /固定任务必须是启用/)
  rejected(sb, () => saveTaskConfig(sb, {tasks: [...tasks, {...tasks[0]}]}, {date: D1}), /任务 id 重复/)
  rejected(sb, () => saveTaskConfig(sb, {tasks: [{...tasks[0], name: '  '}, ...tasks.slice(1)]}, {date: D1}), /任务名称/)
  rejected(sb, () => saveTaskConfig(sb, {tasks: [{...tasks[0], reward: 0}, ...tasks.slice(1)]}, {date: D1}), /星光值/)
  rejected(sb, () => saveTaskConfig(sb, {tasks: [{...tasks[0], reward: 1.5}, ...tasks.slice(1)]}, {date: D1}), /星光值/)
  rejected(sb, () => saveTaskConfig(sb, {tasks: [{...tasks[0], desc: 'x'.repeat(301)}, ...tasks.slice(1)]}, {date: D1}), /说明/)
  rejected(sb, () => saveTaskConfig(sb, {tasks: [{...tasks[0], id: 'bad id'}, ...tasks.slice(1)]}, {date: D1}), /任务 id/)
  rejected(sb, () => saveTaskConfig(sb, {tasks: [{...tasks[0], enabled: 'yes'}, ...tasks.slice(1)]}, {date: D1}), /启用状态/)
  rejected(sb, () => saveTaskConfig(sb, {tasks: 'nope'}, {date: D1}), /数组/)
  rejected(sb, () => saveTaskConfig(sb, {tasks}, {date: D1, apply: 'later'}), /apply/)
  rejected(sb, () => saveTaskConfig(sb, {tasks}, {date: D1, resetCompleted: 'yes'}), /resetCompleted/)
  rejected(sb, () => saveTaskConfig(sb, {tasks}, {date: '2026-2-30'}), /日期/)
})

test('today + reset fills fixed tasks first, then random enabled tasks, and normalizes order', () => {
  const sb = fresh()
  const tasks = makeTasks()
  const result = saveTaskConfig(sb, {tasks, fixedTaskIds: ['t3', 't1']}, {date: D1, apply: 'today', resetCompleted: true, rng: () => 0})
  assert.equal(result.ok, true)
  assert.equal(result.apply, 'today')
  assert.equal(result.pending, false)
  assert.deepEqual(idsOf(result.tasks), ['t3', 't1', 't2'])
  assert.deepEqual(idsOf(sb.daily.tasks), ['t3', 't1', 't2'])
  assert.ok(sb.daily.tasks.every(task => task.done === false && task.doneAt === null))
  assert.deepEqual(sb.config.tasks.map(task => task.id), ['t1', 't2', 't3', 't4', 't5'])
  assert.deepEqual(sb.config.tasks.map(task => task.order), [0, 1, 2, 3, 4])
  assert.deepEqual(sb.config.fixedTaskIds, ['t3', 't1'])
  assert.equal(isValidStarBank(sb), true)

  // 3 个固定任务已经占满 3 个位置时不需要随机（rng 不应被调用）。
  const full = fresh()
  const noRng = saveTaskConfig(full, {tasks, fixedTaskIds: ['t5', 't2', 't4']}, {
    date: D1, apply: 'today', resetCompleted: true,
    rng: () => { throw Error('rng should not be called when fixed tasks fill all slots') }
  })
  assert.equal(noRng.ok, true)
  assert.deepEqual(idsOf(full.daily.tasks), ['t5', 't2', 't4'])

  // 停用的任务不会被抽到；只有 3 个启用任务时固定任务 + 随机补齐仍唯一。
  const onlyThree = fresh()
  const mixed = makeTasks(5).map((task, index) => ({...task, enabled: !(index === 1 || index === 4)}))
  const picked = saveTaskConfig(onlyThree, {tasks: mixed, fixedTaskIds: ['t3']}, {date: D1, apply: 'today', resetCompleted: true, rng: () => 0})
  assert.equal(picked.ok, true)
  assert.deepEqual(idsOf(onlyThree.daily.tasks), ['t3', 't1', 't4'])
  assert.equal(isValidStarBank(onlyThree), true)
})

test('today + resetCompleted=true keeps paid stars and lets the reset tasks earn again', () => {
  const sb = fresh()
  const tasks = makeTasks(4)
  assert.equal(saveTaskConfig(sb, {tasks, fixedTaskIds: ['t1']}, {date: D1, apply: 'today', resetCompleted: true, rng: () => 0}).ok, true)
  assert.deepEqual(idsOf(sb.daily.tasks), ['t1', 't2', 't3'])
  assert.equal(completeTask(sb, 't1', {date: D1, now: 100}).ok, true)
  assert.equal(sb.balance, 1)
  assert.equal(sb.ledger.length, 1)

  const newTasks = makeTasks(4).map(task => task.id === 't1' ? {...task, name: '新任务1', reward: 9} : task)
  const result = saveTaskConfig(sb, {tasks: newTasks, fixedTaskIds: ['t2']}, {date: D1, apply: 'today', resetCompleted: true, rng: () => 0})
  assert.equal(result.ok, true)
  assert.deepEqual(idsOf(sb.daily.tasks), ['t2', 't1', 't3'])
  assert.ok(sb.daily.tasks.every(task => task.done === false && task.doneAt === null))
  assert.equal(sb.balance, 1, 'the already-paid star is kept')
  assert.equal(sb.ledger.length, 1)

  // t1 已按新配置重置为未完成，可以再次完成并再次获得（新）星光。
  const again = completeTask(sb, 't1', {date: D1, now: 200})
  assert.equal(again.ok, true)
  assert.equal(again.reward, 9)
  assert.equal(sb.balance, 10)
  assert.deepEqual(sb.ledger.map(entry => [entry.id, entry.amount, entry.balanceAfter]), [['l1', 1, 1], ['l2', 9, 10]])
  assert.equal(isValidStarBank(sb), true)
})

test('today + resetCompleted=false keeps completed tasks and snapshots, filling only the unfinished slots', () => {
  const sb = fresh()
  const tasks = makeTasks(5)
  assert.equal(saveTaskConfig(sb, {tasks, fixedTaskIds: ['t3']}, {date: D1, apply: 'today', resetCompleted: true, rng: () => 0}).ok, true)
  // rng=0 → 固定 t3 先入，其余随机取 t1、t2。
  assert.deepEqual(idsOf(sb.daily.tasks), ['t3', 't1', 't2'])
  assert.equal(completeTask(sb, 't3', {date: D1, now: 111}).reward, 3)
  assert.equal(completeTask(sb, 't1', {date: D1, now: 222}).reward, 1)
  const doneSnapshotT3 = clone(sb.daily.tasks[0])
  const doneSnapshotT1 = clone(sb.daily.tasks[1])
  assert.equal(sb.balance, 4)
  const ledgerBefore = clone(sb.ledger)

  // 新配置：删掉 t3、改 t1 的名字/星光、固定 t4；只补齐剩余 1 个未完成槽位。
  const newTasks = [
    {...tasks[3], name: '新任务4', reward: 4},
    {...tasks[4], name: '新任务5', reward: 5},
    {...tasks[0], name: '改名后的任务1', reward: 99},
    {id: 't6', name: '任务6', desc: '说明6', reward: 6}
  ]
  const result = saveTaskConfig(sb, {tasks: newTasks, fixedTaskIds: ['t4']}, {date: D1, apply: 'today', resetCompleted: false, rng: () => 0})
  assert.equal(result.ok, true)
  assert.equal(result.tasks.length, 3)
  // 已完成任务原位保留（旧快照：t3 reward 3 / t1 reward 1），只把原第 3 格换成固定的 t4。
  assert.deepEqual(sb.daily.tasks[0], doneSnapshotT3)
  assert.deepEqual(sb.daily.tasks[1], doneSnapshotT1)
  assert.deepEqual(idsOf(sb.daily.tasks), ['t3', 't1', 't4'])
  assert.deepEqual([sb.daily.tasks[2].name, sb.daily.tasks[2].reward, sb.daily.tasks[2].done, sb.daily.tasks[2].doneAt],
    ['新任务4', 4, false, null])
  assert.equal(sb.balance, 4, 'completed stars stay')
  assert.deepEqual(sb.ledger, ledgerBefore)
  assert.deepEqual(sb.config.fixedTaskIds, ['t4'])
  assert.equal(isValidStarBank(sb), true)

  // 新补齐的 t4 可以完成；新配置里的奖励生效。
  assert.equal(completeTask(sb, 't4', {date: D1, now: 333}).reward, 4)
  assert.equal(sb.balance, 8)

  // 三个都完成后，再保存新配置并保留已完成：今天的任务完全不变。
  const allDone = clone(sb.daily)
  const afterAllDone = saveTaskConfig(sb, {tasks: makeTasks(3), fixedTaskIds: []}, {date: D1, apply: 'today', resetCompleted: false, rng: () => 0.5})
  assert.equal(afterAllDone.ok, true)
  assert.deepEqual(sb.daily, allDone)
  assert.equal(isValidStarBank(sb), true)
})

test('keeping completed tasks never duplicates a fixed task that is already done and keeps total at three', () => {
  const sb = fresh()
  const tasks = makeTasks(5)
  assert.equal(saveTaskConfig(sb, {tasks, fixedTaskIds: ['t1']}, {date: D1, apply: 'today', resetCompleted: true, rng: () => 0}).ok, true)
  assert.deepEqual(idsOf(sb.daily.tasks), ['t1', 't2', 't3'])
  assert.equal(completeTask(sb, 't1', {date: D1, now: 1}).ok, true)
  const result = saveTaskConfig(sb, {tasks, fixedTaskIds: ['t1', 't4']}, {date: D1, apply: 'today', resetCompleted: false, rng: () => 0})
  assert.equal(result.ok, true)
  assert.deepEqual(idsOf(sb.daily.tasks), ['t1', 't4', 't2'])
  assert.equal(sb.daily.tasks.filter(task => task.id === 't1').length, 1)
  assert.equal(sb.daily.tasks[0].done, true)
  assert.equal(sb.daily.tasks[1].done, false)
  assert.equal(sb.daily.tasks[2].done, false)
  assert.equal(new Set(idsOf(sb.daily.tasks)).size, 3)
  assert.equal(isValidStarBank(sb), true)
})

test('apply=next leaves today\'s config and tasks alone and takes effect on the next local day', () => {
  const sb = fresh(D1)
  assert.equal(completeTask(sb, 'chore_dishes', {date: D1, now: 50}).ok, true)
  const configBefore = clone(sb.config)
  const dailyBefore = clone(sb.daily)
  const tasks = makeTasks(4)
  const saved = saveTaskConfig(sb, {tasks, fixedTaskIds: ['t4']}, {date: D1, apply: 'next', rng: () => 0})
  assert.equal(saved.ok, true)
  assert.equal(saved.pending, true)
  assert.equal(saved.savedOn, D1)
  assert.deepEqual(sb.config, configBefore, 'today\'s config is untouched')
  assert.deepEqual(sb.daily, dailyBefore, 'today\'s tasks and done state are untouched')
  assert.equal(sb.pending.savedOn, D1)
  assert.deepEqual(idsOf(sb.pending.tasks), ['t1', 't2', 't3', 't4'])
  assert.deepEqual(sb.pending.fixedTaskIds, ['t4'])
  assert.equal(sb.pending.defaultsVersion, DEFAULTS_VERSION)
  assert.equal(isValidStarBank(sb), true)

  const editing = taskConfigForEditing(sb)
  assert.equal(editing.pending, true)
  assert.equal(editing.savedOn, D1)
  assert.deepEqual(idsOf(editing.tasks), ['t1', 't2', 't3', 't4'])
  assert.deepEqual(editing.fixedTaskIds, ['t4'])
  editing.tasks[0].name = '编辑副本'
  assert.equal(sb.pending.tasks[0].name, '任务1', 'editing returns copies')

  // 同一天重复 ensureDay 不应用 pending，也不会重抽。
  const sameDay = ensureDay(sb, D1, {rng: () => 0.9})
  assert.equal(sameDay.generated, false)
  assert.equal(sameDay.appliedPending, false)
  assert.deepEqual(sb.daily, dailyBefore)
  assert.ok(sb.pending)

  // 今天仍按旧快照完成任务，不受 pending 影响。
  assert.equal(completeTask(sb, 'chore_laundry', {date: D1, now: 60}).ok, true)
  assert.equal(sb.balance, 7)

  const nextDay = ensureDay(sb, D2, {rng: () => 0})
  assert.equal(nextDay.generated, true)
  assert.equal(nextDay.appliedPending, true)
  assert.equal(sb.pending, null)
  assert.deepEqual(idsOf(sb.config.tasks), ['t1', 't2', 't3', 't4'])
  assert.deepEqual(sb.config.fixedTaskIds, ['t4'])
  assert.equal(sb.daily.date, D2)
  assert.deepEqual(idsOf(sb.daily.tasks), ['t4', 't1', 't2'])
  assert.ok(sb.daily.tasks.every(task => !task.done && task.doneAt === null))
  assert.equal(sb.balance, 7, 'stars earned under the old config stay')
  assert.equal(taskConfigForEditing(sb).pending, false)
  assert.equal(isValidStarBank(sb), true)

  // 再用 next 保存会替换旧的 pending，次日只应用最后一次。
  assert.equal(saveTaskConfig(sb, {tasks: makeTasks(5), fixedTaskIds: []}, {date: D2, apply: 'next', rng: () => 0}).ok, true)
  assert.equal(saveTaskConfig(sb, {tasks: makeTasks(3), fixedTaskIds: ['t2']}, {date: D2, apply: 'next', rng: () => 0}).ok, true)
  assert.deepEqual(idsOf(sb.pending.tasks), ['t1', 't2', 't3'])
  assert.deepEqual(sb.pending.fixedTaskIds, ['t2'])
  assert.equal(ensureDay(sb, D3, {rng: () => 0}).appliedPending, true)
  assert.deepEqual(idsOf(sb.config.tasks), ['t1', 't2', 't3'])
  assert.deepEqual(idsOf(sb.daily.tasks), ['t2', 't1', 't3'])
  assert.equal(isValidStarBank(sb), true)
})

test('saving next when the stored daily is stale still ensures date first, and today clears pending', () => {
  const sb = fresh(D1)
  // 没有先 ensureDay(D2)：保存次日配置时应先把当天任务推进到 D2，再挂到 D3 生效。
  const saved = saveTaskConfig(sb, {tasks: makeTasks(4), fixedTaskIds: []}, {date: D2, apply: 'next', rng: () => 0})
  assert.equal(saved.ok, true)
  assert.equal(sb.daily.date, D2)
  assert.deepEqual(idsOf(sb.daily.tasks), ['chore_dishes', 'chore_laundry', 'chore_sweep'], 'D2 still uses the old config')
  assert.equal(sb.pending.savedOn, D2)
  assert.equal(ensureDay(sb, D3, {rng: () => 0}).appliedPending, true)
  assert.deepEqual(idsOf(sb.config.tasks), ['t1', 't2', 't3', 't4'])

  // 先保存 next，再用 today 保存：今天生效后不应再残留旧的 pending。
  const other = fresh(D1)
  assert.equal(saveTaskConfig(other, {tasks: makeTasks(4), fixedTaskIds: []}, {date: D1, apply: 'next', rng: () => 0}).ok, true)
  assert.ok(other.pending)
  assert.equal(saveTaskConfig(other, {tasks: makeTasks(3), fixedTaskIds: ['t3']}, {date: D1, apply: 'today', resetCompleted: true, rng: () => 0}).ok, true)
  assert.equal(other.pending, null)
  assert.deepEqual(idsOf(other.daily.tasks), ['t3', 't1', 't2'])
  assert.deepEqual(idsOf(other.config.tasks), ['t1', 't2', 't3'])
  assert.equal(isValidStarBank(other), true)
})

// ---------------------------------------------------------------------------
// 成就
// ---------------------------------------------------------------------------

test('single non-repeatable achievement pays once and then refuses further confirmations', () => {
  const sb = withAchievements([ach({id: 'ladder', name: '通关', reward: 5})])
  const first = confirmAchievement(sb, 'ladder', {date: D1, now: 500})
  assert.deepEqual(first, {
    ok: true, achievementId: 'ladder', completed: true, rewarded: true, reward: 5,
    progress: 1, target: 1, completedCount: 1, balance: 5,
    entry: {id: 'l1', at: 500, date: D1, type: 'earn', source: 'achievement', amount: 5, balanceAfter: 5, refId: 'ladder', note: '通关'}
  })
  assert.deepEqual(sb.achievements.ladder, {progress: 1, completed: true, completedCount: 1, lastConfirmDate: ''})
  assert.equal(sb.balance, 5)
  assert.equal(sb.ledger.length, 1)
  rejected(sb, () => confirmAchievement(sb, 'ladder', {date: D2, now: 501}), /已经完成/)
  assert.equal(sb.balance, 5)
  rejected(sb, () => confirmAchievement(sb, 'ghost', {date: D1, now: 1}), /没有这个成就/)
  rejected(sb, () => confirmAchievement(sb, 'ladder', {date: '2026-2-30', now: 1}), /日期/)
  rejected(sb, () => confirmAchievement(sb, 'ladder', {date: D1, now: -1}), /时间戳/)
})

test('single repeatable achievement resets progress after every completion and can be confirmed immediately', () => {
  const sb = withAchievements([ach({id: 'race', name: '比赛', reward: 3, repeatable: true})])
  for (let round = 1; round <= 3; round++) {
    const result = confirmAchievement(sb, 'race', {date: D1, now: round})
    assert.equal(result.ok, true)
    assert.equal(result.completed, true)
    assert.equal(result.reward, 3)
    assert.equal(result.progress, 0)
    assert.equal(result.completedCount, round)
    assert.equal(sb.balance, round * 3)
    assert.deepEqual(sb.achievements.race, {progress: 0, completed: true, completedCount: round, lastConfirmDate: ''})
  }
  assert.deepEqual(sb.ledger.map(entry => [entry.id, entry.amount, entry.balanceAfter, entry.refId]),
    [['l1', 3, 3, 'race'], ['l2', 3, 6, 'race'], ['l3', 3, 9, 'race']])
  assert.equal(listAchievements(sb, 'done').length, 1)
  assert.equal(listAchievements(sb, 'todo').length, 0)
  assert.equal(isValidStarBank(sb), true)
})

test('progress achievement advances without pay and only pays when the target is reached', () => {
  const sb = withAchievements([ach({id: 'grow', name: '累计', target: 3, reward: 10})])
  const first = confirmAchievement(sb, 'grow', {date: D1, now: 1})
  assert.deepEqual(first, {
    ok: true, achievementId: 'grow', completed: false, rewarded: false, reward: 0,
    progress: 1, target: 3, completedCount: 0, balance: 0, entry: null
  })
  assert.equal(sb.balance, 0)
  assert.equal(sb.ledger.length, 0)
  assert.deepEqual(sb.achievements.grow, {progress: 1, completed: false, completedCount: 0, lastConfirmDate: ''})

  const second = confirmAchievement(sb, 'grow', {date: D1, now: 2})
  assert.equal(second.completed, false)
  assert.equal(second.reward, 0)
  assert.equal(second.progress, 2)
  assert.equal(sb.balance, 0)
  assert.equal(sb.ledger.length, 0)

  // 进度型没有「每日一次」限制：同一天可以继续确认。
  const third = confirmAchievement(sb, 'grow', {date: D1, now: 3})
  assert.equal(third.completed, true)
  assert.equal(third.rewarded, true)
  assert.equal(third.reward, 10)
  assert.equal(third.progress, 3)
  assert.equal(third.completedCount, 1)
  assert.equal(sb.balance, 10)
  assert.equal(sb.ledger.length, 1)
  assert.equal(sb.ledger[0].source, 'achievement')
  assert.equal(sb.ledger[0].amount, 10)
  assert.equal(sb.ledger[0].note, '累计')
  assert.deepEqual(sb.achievements.grow, {progress: 3, completed: true, completedCount: 1, lastConfirmDate: ''})
  rejected(sb, () => confirmAchievement(sb, 'grow', {date: D1, now: 4}), /已经完成/)
})

test('repeatable progress achievement cycles: complete, reset progress, complete again', () => {
  const sb = withAchievements([ach({id: 'cycle', name: '循环', target: 2, reward: 4, repeatable: true})])
  const step = (date, now) => confirmAchievement(sb, 'cycle', {date, now})
  let result = step(D1, 1)
  assert.deepEqual([result.completed, result.reward, result.progress, result.completedCount],
    [false, 0, 1, 0])
  result = step(D1, 2)
  assert.deepEqual([result.completed, result.reward, result.progress, result.completedCount, sb.balance],
    [true, 4, 0, 1, 4])
  assert.equal(sb.achievements.cycle.completed, true)

  result = step(D1, 3)
  assert.deepEqual([result.completed, result.reward, result.progress, result.completedCount],
    [false, 0, 1, 1])
  assert.equal(sb.achievements.cycle.completed, true, 'completed means ever completed')
  assert.equal(sb.balance, 4)
  assert.equal(sb.ledger.length, 1)

  result = step(D1, 4)
  assert.deepEqual([result.completed, result.reward, result.progress, result.completedCount, sb.balance],
    [true, 4, 0, 2, 8])
  assert.equal(sb.ledger.length, 2)
  assert.equal(new Set(sb.ledger.map(entry => entry.id)).size, 2)
  assert.equal(isValidStarBank(sb), true)
})

test('streak achievement counts manual daily confirmations, rejects a second same-day confirmation, and pays at target', () => {
  const sb = withAchievements([ach({id: 'streak', name: '连续3天', target: 3, reward: 10, type: 'streak'})])
  let result = confirmAchievement(sb, 'streak', {date: D1, now: 1})
  assert.deepEqual([result.ok, result.completed, result.reward, result.progress, result.completedCount, sb.balance],
    [true, false, 0, 1, 0, 0])
  assert.deepEqual(sb.achievements.streak, {progress: 1, completed: false, completedCount: 0, lastConfirmDate: D1})
  result = confirmAchievement(sb, 'streak', {date: D2, now: 2})
  assert.deepEqual([result.completed, result.reward, result.progress, sb.balance], [false, 0, 2, 0])
  assert.equal(sb.ledger.length, 0)

  rejected(sb, () => confirmAchievement(sb, 'streak', {date: D2, now: 3}), /今天已经确认过/)
  rejected(sb, () => confirmAchievement(sb, 'streak', {date: D1, now: 4}), /日期早于上次确认/)

  result = confirmAchievement(sb, 'streak', {date: D3, now: 5})
  assert.deepEqual([result.completed, result.rewarded, result.reward, result.progress, result.completedCount, sb.balance],
    [true, true, 10, 3, 1, 10])
  assert.deepEqual(sb.achievements.streak, {progress: 3, completed: true, completedCount: 1, lastConfirmDate: D3})
  assert.equal(sb.ledger.length, 1)
  assert.equal(sb.ledger[0].source, 'achievement')
  assert.equal(sb.ledger[0].amount, 10)
  assert.equal(sb.ledger[0].date, D3)

  rejected(sb, () => confirmAchievement(sb, 'streak', {date: D4, now: 6}), /已经完成/)
  assert.equal(sb.balance, 10)
})

test('a missed streak day resets progress to 1 on the next manual confirmation', () => {
  const sb = withAchievements([ach({id: 'streak', name: '连续3天', target: 3, reward: 10, type: 'streak'})])
  assert.equal(confirmAchievement(sb, 'streak', {date: D1, now: 1}).progress, 1)
  // 漏掉 D2：D3 的确认不是连续日，从第 1 天重新开始。
  let result = confirmAchievement(sb, 'streak', {date: D3, now: 2})
  assert.deepEqual([result.ok, result.completed, result.progress, result.completedCount, sb.balance], [true, false, 1, 0, 0])
  assert.equal(sb.achievements.streak.lastConfirmDate, D3)
  result = confirmAchievement(sb, 'streak', {date: D4, now: 3})
  assert.equal(result.progress, 2)
  result = confirmAchievement(sb, 'streak', {date: D5, now: 4})
  assert.deepEqual([result.completed, result.reward, result.progress, result.completedCount, sb.balance], [true, 10, 3, 1, 10])
})

test('repeatable streak starts a new round with the next consecutive confirmation, and resets after a gap', () => {
  const sb = withAchievements([ach({id: 'streak', name: '连续2天', target: 2, reward: 6, repeatable: true, type: 'streak'})])
  let result = confirmAchievement(sb, 'streak', {date: D1, now: 1})
  assert.deepEqual([result.completed, result.progress], [false, 1])
  result = confirmAchievement(sb, 'streak', {date: D2, now: 2})
  assert.deepEqual([result.completed, result.reward, result.progress, result.completedCount, sb.balance], [true, 6, 0, 1, 6])
  assert.equal(sb.achievements.streak.lastConfirmDate, D2)
  assert.equal(sb.achievements.streak.completed, true)

  result = confirmAchievement(sb, 'streak', {date: D3, now: 3})
  assert.deepEqual([result.completed, result.reward, result.progress, result.completedCount], [false, 0, 1, 1])
  assert.equal(sb.achievements.streak.completed, true, 'a new round does not erase the ever-completed record')
  result = confirmAchievement(sb, 'streak', {date: D4, now: 4})
  assert.deepEqual([result.completed, result.reward, result.progress, result.completedCount, sb.balance], [true, 6, 0, 2, 12])

  // 漏掉 D5 后 D6 从第 1 天重启新的一轮。
  result = confirmAchievement(sb, 'streak', {date: D6, now: 5})
  assert.deepEqual([result.completed, result.reward, result.progress, result.completedCount], [false, 0, 1, 2])
  result = confirmAchievement(sb, 'streak', {date: D7, now: 6})
  assert.deepEqual([result.completed, result.reward, result.progress, result.completedCount, sb.balance], [true, 6, 0, 3, 18])
  assert.equal(sb.ledger.length, 3)
  assert.equal(isValidStarBank(sb), true)
})

test('disabled or missing achievements cannot be confirmed', () => {
  const sb = withAchievements([ach({id: 'off', name: '停用', reward: 4, enabled: false})])
  rejected(sb, () => confirmAchievement(sb, 'off', {date: D1, now: 1}), /已停用/)
  assert.equal(sb.achievements.off.completedCount, 0)
  assert.equal(sb.balance, 0)
  const enabled = saveAchievements(sb, [ach({id: 'off', name: '停用', reward: 4, enabled: true})])
  assert.equal(enabled.ok, true)
  assert.equal(confirmAchievement(sb, 'off', {date: D1, now: 2}).ok, true)
  assert.equal(sb.balance, 4)
  assert.equal(isValidStarBank(sb), true)
})

test('saveAchievements keeps progress/completion for retained ids, drops deleted ids and starts new ids at zero', () => {
  const sb = withAchievements([
    ach({id: 'a', name: '做题', target: 2, reward: 5}),
    ach({id: 'b', name: '一次', reward: 3}),
    ach({id: 'c', name: '三次', target: 3, reward: 4})
  ])
  assert.equal(confirmAchievement(sb, 'a', {date: D1, now: 1}).progress, 1)
  assert.equal(confirmAchievement(sb, 'b', {date: D1, now: 2}).completed, true)
  assert.equal(confirmAchievement(sb, 'c', {date: D1, now: 3}).progress, 1)
  assert.equal(sb.balance, 3)
  assert.equal(sb.ledger.length, 1)

  const saved = saveAchievements(sb, [
    ach({id: 'd', name: '新成就', reward: 2}),
    ach({id: 'a', name: '做题升级', target: 5, reward: 9, stars: 3}),
    ach({id: 'b', name: '一次', reward: 3, enabled: false})
  ])
  assert.equal(saved.ok, true)
  assert.deepEqual(sb.config.achievements.map(item => item.id), ['d', 'a', 'b'])
  assert.deepEqual(sb.config.achievements.map(item => item.order), [0, 1, 2])
  assert.equal(sb.config.achievements[1].name, '做题升级')
  assert.equal(sb.config.achievements[1].reward, 9)
  assert.deepEqual(Object.keys(sb.achievements).sort(), ['a', 'b', 'd'])
  assert.deepEqual(sb.achievements.a, {progress: 1, completed: false, completedCount: 0, lastConfirmDate: ''})
  assert.deepEqual(sb.achievements.b, {progress: 1, completed: true, completedCount: 1, lastConfirmDate: ''})
  assert.deepEqual(sb.achievements.d, {progress: 0, completed: false, completedCount: 0, lastConfirmDate: ''})
  assert.equal(sb.achievements.c, undefined, 'removed definition drops its record')
  assert.equal(sb.balance, 3, 'saving achievement config never pays or charges stars')
  assert.equal(sb.ledger.length, 1)
  assert.equal(isValidStarBank(sb), true)

  // 停用的 b 仍保留记录、不可确认；重新启用后也仍是「已完成」，不能重复领取（不可重复成就）。
  rejected(sb, () => confirmAchievement(sb, 'b', {date: D1, now: 4}), /已停用/)
  assert.equal(saveAchievements(sb, [
    ach({id: 'd', name: '新成就', reward: 2}),
    ach({id: 'a', name: '做题升级', target: 5, reward: 9, stars: 3}),
    ach({id: 'b', name: '一次', reward: 3})
  ]).ok, true)
  assert.deepEqual(sb.achievements.b, {progress: 1, completed: true, completedCount: 1, lastConfirmDate: ''})
  rejected(sb, () => confirmAchievement(sb, 'b', {date: D1, now: 5}), /已经完成/)

  // a 的旧进度 1 保留，新目标 5 / 新奖励 9 生效：再确认 4 次才达成。
  let result
  for (let i = 2; i <= 4; i++) {
    result = confirmAchievement(sb, 'a', {date: D1, now: 10 + i})
    assert.equal(result.ok, true)
    assert.equal(result.completed, false)
    assert.equal(result.progress, i)
  }
  result = confirmAchievement(sb, 'a', {date: D1, now: 20})
  assert.deepEqual([result.completed, result.reward, result.progress, result.completedCount, result.balance], [true, 9, 5, 1, 12])
  assert.equal(sb.ledger.length, 2)
  assert.deepEqual(sb.ledger[1], {
    id: 'l2', at: 20, date: D1, type: 'earn', source: 'achievement', amount: 9,
    balanceAfter: 12, refId: 'a', note: '做题升级'
  })
  assert.deepEqual(listAchievements(sb, 'done').map(item => item.id).sort(), ['a', 'b'])
  assert.deepEqual(listAchievements(sb, 'todo').map(item => item.id), ['d'])
  assert.equal(isValidStarBank(sb), true)
})

test('lowering a target keeps progress, does not auto-pay, and the next confirmation completes under the new target', () => {
  const sb = withAchievements([ach({id: 'grow', name: '成长', target: 5, reward: 6})])
  confirmAchievement(sb, 'grow', {date: D1, now: 1})
  confirmAchievement(sb, 'grow', {date: D1, now: 2})
  assert.deepEqual(sb.achievements.grow, {progress: 2, completed: false, completedCount: 0, lastConfirmDate: ''})
  assert.equal(sb.balance, 0)
  assert.equal(saveAchievements(sb, [ach({id: 'grow', name: '成长', target: 2, reward: 7})]).ok, true)
  assert.deepEqual(sb.achievements.grow, {progress: 2, completed: false, completedCount: 0, lastConfirmDate: ''})
  assert.equal(sb.balance, 0, 'saving config must not auto-award')
  const result = confirmAchievement(sb, 'grow', {date: D1, now: 3})
  assert.deepEqual([result.completed, result.reward, result.progress, result.completedCount, sb.balance], [true, 7, 2, 1, 7])
  assert.equal(sb.ledger.length, 1)
  assert.equal(isValidStarBank(sb), true)
})

test('changing an achievement type keeps progress: progress→streak and streak→progress both continue', () => {
  // progress → streak：已有 2/3 的进度保留，下一次手动确认从 2 继续并达成。
  const sb = withAchievements([ach({id: 'sw', name: '切换', target: 3, reward: 8})])
  confirmAchievement(sb, 'sw', {date: D1, now: 1})
  confirmAchievement(sb, 'sw', {date: D1, now: 2})
  assert.deepEqual(sb.achievements.sw, {progress: 2, completed: false, completedCount: 0, lastConfirmDate: ''})
  assert.equal(saveAchievements(sb, [ach({id: 'sw', name: '切换', target: 3, reward: 8, type: 'streak'})]).ok, true)
  assert.deepEqual(sb.achievements.sw, {progress: 2, completed: false, completedCount: 0, lastConfirmDate: ''})
  const done = confirmAchievement(sb, 'sw', {date: D1, now: 3})
  assert.deepEqual([done.completed, done.reward, done.progress, done.completedCount, sb.balance], [true, 8, 3, 1, 8])
  assert.deepEqual(sb.achievements.sw, {progress: 3, completed: true, completedCount: 1, lastConfirmDate: D1})
  assert.equal(isValidStarBank(sb), true)

  // streak → progress：连续进度保留、确认日期清空，之后不受「每日一次」限制。
  const other = withAchievements([ach({id: 'sw', name: '切换', target: 4, reward: 9, type: 'streak'})])
  confirmAchievement(other, 'sw', {date: D1, now: 1})
  confirmAchievement(other, 'sw', {date: D2, now: 2})
  assert.deepEqual(other.achievements.sw, {progress: 2, completed: false, completedCount: 0, lastConfirmDate: D2})
  assert.equal(saveAchievements(other, [ach({id: 'sw', name: '切换', target: 4, reward: 9})]).ok, true)
  assert.deepEqual(other.achievements.sw, {progress: 2, completed: false, completedCount: 0, lastConfirmDate: ''})
  assert.equal(confirmAchievement(other, 'sw', {date: D3, now: 3}).progress, 3)
  const last = confirmAchievement(other, 'sw', {date: D3, now: 4})
  assert.deepEqual([last.completed, last.reward, last.progress, last.completedCount, other.balance], [true, 9, 4, 1, 9])
  assert.equal(isValidStarBank(other), true)
})

test('saveAchievements rejects invalid definitions without touching state', () => {
  const sb = withAchievements([ach({id: 'keep', name: '保留', reward: 5})])
  rejected(sb, () => saveAchievements(sb, [ach({id: 'x'}), ach({id: 'x'})]), /成就 id 重复/)
  rejected(sb, () => saveAchievements(sb, [ach({id: 'x', name: ' '})]), /成就名称/)
  rejected(sb, () => saveAchievements(sb, [ach({id: 'x', target: 2, type: 'single'})]), /单独成就/)
  rejected(sb, () => saveAchievements(sb, [ach({id: 'x', target: 1, type: 'progress'})]), /进度成就/)
  rejected(sb, () => saveAchievements(sb, [ach({id: 'x', stars: 4})]), /星级/)
  rejected(sb, () => saveAchievements(sb, [ach({id: 'x', stars: 0})]), /星级/)
  rejected(sb, () => saveAchievements(sb, [ach({id: 'x', reward: 0})]), /奖励星光/)
  rejected(sb, () => saveAchievements(sb, [ach({id: 'x', type: 'auto', target: 2})]), /成就类型/)
  rejected(sb, () => saveAchievements(sb, [ach({id: 'x', repeatable: 'yes'})]), /可重复/)
  rejected(sb, () => saveAchievements(sb, 'nope'), /数组/)
  assert.deepEqual(idsOf(sb.config.achievements), ['keep'])
  assert.deepEqual(Object.keys(sb.achievements), ['keep'])
  assert.equal(isValidStarBank(sb), true)
})

test('listAchievements merges definitions with records and supports all/todo/done filters', () => {
  const sb = fresh()
  assert.equal(listAchievements(sb).length, 4)
  assert.equal(listAchievements(sb, 'todo').length, 4)
  assert.equal(listAchievements(sb, 'done').length, 0)
  assert.equal(listAchievements(sb, 'all').length, 4)

  const before = listAchievements(sb, 'all')
  const host = before.find(item => item.id === 'ach_2')
  assert.deepEqual(
    [host.name, host.stars, host.target, host.reward, host.progress, host.completed, host.completedCount, host.lastConfirmDate],
    ['小小故事家', 3, 1, 10, 0, false, 0, '']
  )
  before[0].name = '改副本'
  assert.notEqual(sb.config.achievements[0].name, '改副本', 'list returns copies')

  confirmAchievement(sb, 'ach_2', {date: D1, now: 1})
  confirmAchievement(sb, 'ach_3', {date: D1, now: 2})
  // 可重复的 ach_1 是连续 3 天：D1→D2→D3 三次确认才达成一轮；达成后仍属于「已完成」。
  confirmAchievement(sb, 'ach_1', {date: D1, now: 3})
  confirmAchievement(sb, 'ach_1', {date: D2, now: 4})
  confirmAchievement(sb, 'ach_1', {date: D3, now: 5})
  const done = listAchievements(sb, 'done')
  assert.deepEqual(done.map(item => item.id).sort(), ['ach_1', 'ach_2', 'ach_3'])
  const smallStreak = done.find(item => item.id === 'ach_1')
  assert.equal(smallStreak.completed, true)
  assert.equal(smallStreak.completedCount, 1)
  assert.equal(smallStreak.progress, 0)
  assert.equal(smallStreak.lastConfirmDate, D3)
  assert.equal(listAchievements(sb, 'todo').length, 1)
  assert.equal(listAchievements(sb, 'incomplete').length, 1)
  assert.equal(listAchievements(sb, 'completed').length, 3)
  assert.throws(() => listAchievements(sb, 'weird'), /未知的成就筛选/)
  assert.equal(isValidStarBank(sb), true)
})

// ---------------------------------------------------------------------------
// 恢复默认
// ---------------------------------------------------------------------------

test('restoreDefaults keeps balance and ledger, restores achievements immediately and task config per apply mode', () => {
  const sb = fresh(D1)
  assert.equal(completeTask(sb, 'chore_dishes', {date: D1, now: 1}).ok, true)
  assert.equal(saveTaskConfig(sb, {tasks: makeTasks(4), fixedTaskIds: ['t1']}, {date: D1, apply: 'today', resetCompleted: true, rng: () => 0}).ok, true)
  assert.equal(saveAchievements(sb, [
    ach({id: 'ach_1', name: '坚持三天', target: 3, reward: 5, repeatable: true, type: 'streak'}),
    ach({id: 'mine', name: '我的成就', reward: 2})
  ]).ok, true)
  confirmAchievement(sb, 'ach_1', {date: D1, now: 2})
  confirmAchievement(sb, 'mine', {date: D1, now: 3})
  const balanceBefore = sb.balance
  const ledgerBefore = clone(sb.ledger)
  assert.equal(balanceBefore, 5 + 2)

  // 次日生效：今天任务池不动，成就立即恢复默认（同 id 进度保留，自定义 id 记录丢弃）。
  const restored = restoreDefaults(sb, {date: D1, apply: 'next', rng: () => 0})
  assert.equal(restored.ok, true)
  assert.equal(restored.pending, true)
  assert.equal(restored.savedOn, D1)
  assert.deepEqual(idsOf(sb.config.tasks), ['t1', 't2', 't3', 't4'], 'task config still old today')
  assert.deepEqual(idsOf(sb.daily.tasks), ['t1', 't2', 't3'])
  assert.equal(sb.balance, balanceBefore)
  assert.deepEqual(sb.ledger, ledgerBefore)
  assert.equal(sb.config.achievements.length, 4)
  assert.deepEqual(idsOf(sb.config.achievements), ['challenge_pool_mt0xrd3b', 'ach_1', 'ach_2', 'ach_3'])
  assert.equal(sb.achievements.mine, undefined)
  assert.equal(sb.achievements.ach_1.progress, 1, 'matching default id keeps progress')
  assert.equal(sb.pending.defaultsVersion, DEFAULTS_VERSION)
  assert.equal(isValidStarBank(sb), true)

  const nextDay = ensureDay(sb, D2, {rng: () => 0})
  assert.equal(nextDay.appliedPending, true)
  assert.equal(sb.pending, null)
  assert.equal(sb.config.tasks.length, 7)
  assert.deepEqual(sb.config.fixedTaskIds, [])
  assert.deepEqual(idsOf(sb.daily.tasks), ['chore_dishes', 'chore_laundry', 'chore_sweep'])
  assert.equal(sb.balance, balanceBefore)
  assert.deepEqual(sb.ledger, ledgerBefore)
  assert.equal(sb.achievements.ach_1.progress, 1)
  assert.equal(isValidStarBank(sb), true)

  // 今日生效 + 重置：今天直接换成默认配置的新任务，余额/流水仍保留。
  const other = fresh(D1)
  assert.equal(saveTaskConfig(other, {tasks: makeTasks(4), fixedTaskIds: ['t1']}, {date: D1, apply: 'today', resetCompleted: true, rng: () => 0}).ok, true)
  assert.equal(completeTask(other, 't1', {date: D1, now: 1}).ok, true)
  assert.equal(saveAchievements(other, [ach({id: 'mine', name: '我的', reward: 2})]).ok, true)
  confirmAchievement(other, 'mine', {date: D1, now: 2})
  const otherBalance = other.balance
  const otherLedger = clone(other.ledger)
  const resetResult = restoreDefaults(other, {date: D1, apply: 'today', resetCompleted: true, rng: () => 0})
  assert.equal(resetResult.ok, true)
  assert.equal(resetResult.pending, false)
  assert.equal(other.config.tasks.length, 7)
  assert.deepEqual(idsOf(other.daily.tasks), ['chore_dishes', 'chore_laundry', 'chore_sweep'])
  assert.ok(other.daily.tasks.every(task => !task.done))
  assert.equal(other.config.achievements.length, 4)
  assert.equal(other.achievements.mine, undefined)
  assert.equal(other.balance, otherBalance)
  assert.deepEqual(other.ledger, otherLedger)
  assert.equal(isValidStarBank(other), true)

  // 今日生效 + 保留已完成：已完成的任务与星光保留，其余槽位用默认池补齐。
  const keep = fresh(D1)
  assert.equal(completeTask(keep, 'chore_dishes', {date: D1, now: 1}).ok, true)
  const keepResult = restoreDefaults(keep, {date: D1, apply: 'today', resetCompleted: false, rng: () => 0})
  assert.equal(keepResult.ok, true)
  assert.equal(keep.daily.tasks[0].id, 'chore_dishes')
  assert.equal(keep.daily.tasks[0].done, true)
  assert.equal(keep.daily.tasks.length, 3)
  assert.deepEqual(idsOf(keep.daily.tasks), ['chore_dishes', 'chore_laundry', 'chore_sweep'])
  assert.ok(keep.daily.tasks.slice(1).every(task => !task.done && ['chore_laundry', 'chore_sweep'].includes(task.id)))
  assert.equal(keep.balance, 5)
  assert.equal(isValidStarBank(keep), true)
})

// ---------------------------------------------------------------------------
// 家长后台手动增减星光 / 流水可选 title
// ---------------------------------------------------------------------------

test('manualAdjustStars adds and reduces stars with manual source, fixed title, trimmed reason and ledger chain', () => {
  assert.equal(MANUAL_ADJUST_MAX, 100)
  assert.equal(MANUAL_ADJUST_MIN, 1)
  assert.equal(MANUAL_REASON_MAX, 100)
  assert.equal(LEDGER_TITLE_MAX, 40)
  assert.deepEqual(MANUAL_TITLES, {add: '手动增加星光', reduce: '手动减少星光'})

  const sb = fresh()
  const dailyBefore = clone(sb.daily)
  const added = manualAdjustStars(sb, {direction: 'add', amount: 100, reason: '  考试进步奖励  ', date: D1, now: 1000})
  assert.deepEqual(added, {
    ok: true,
    balance: 100,
    entry: {
      id: 'l1', at: 1000, date: D1, type: 'earn', source: 'manual', amount: 100,
      balanceAfter: 100, refId: null, note: '考试进步奖励', title: '手动增加星光'
    }
  })
  assert.equal(sb.balance, 100)
  assert.equal(sb.ledgerSeq, 2)
  assert.deepEqual(sb.daily, dailyBefore, 'manual adjust never touches today tasks')
  assert.equal(isValidStarBank(sb), true)

  const reduced = manualAdjustStars(sb, {direction: 'reduce', amount: 40, reason: '  买一本绘本 ', date: D1, now: 1001})
  assert.deepEqual(reduced, {
    ok: true,
    balance: 60,
    entry: {
      id: 'l2', at: 1001, date: D1, type: 'spend', source: 'manual', amount: -40,
      balanceAfter: 60, refId: null, note: '买一本绘本', title: '手动减少星光'
    }
  })
  assert.equal(sb.balance, 60)
  assert.equal(sb.ledgerSeq, 3)

  // 数量 1 是下界；减少到刚好 0 允许，不会出现负数。
  assert.equal(manualAdjustStars(sb, {direction: 'reduce', amount: 1, reason: '减一', date: D1, now: 1002}).balance, 59)
  assert.equal(manualAdjustStars(sb, {direction: 'reduce', amount: 59, reason: '清空', date: D1, now: 1003}).balance, 0)
  assert.equal(sb.ledger.at(-1).balanceAfter, 0)
  assert.equal(sb.ledger.at(-1).title, '手动减少星光')
  assert.equal(manualAdjustStars(sb, {direction: 'add', amount: 1, reason: '加一', date: D1, now: 1004}).balance, 1)

  assert.deepEqual(sb.ledger.map(entry => [entry.id, entry.source, entry.type, entry.amount, entry.balanceAfter, entry.title]), [
    ['l1', 'manual', 'earn', 100, 100, '手动增加星光'],
    ['l2', 'manual', 'spend', -40, 60, '手动减少星光'],
    ['l3', 'manual', 'spend', -1, 59, '手动减少星光'],
    ['l4', 'manual', 'spend', -59, 0, '手动减少星光'],
    ['l5', 'manual', 'earn', 1, 1, '手动增加星光']
  ])
  assert.equal(sb.ledgerSeq, 6)
  assert.equal(isValidStarBank(sb), true)
  assert.deepEqual(reload(sb), sb)
  assert.deepEqual(listLedger(sb, 2).map(entry => [entry.id, entry.title]),
    [['l5', '手动增加星光'], ['l4', '手动减少星光']])
})

test('manualAdjustStars rejects invalid input without changing balance, ledger or ledgerSeq', () => {
  const sb = fresh()
  assert.equal(manualAdjustStars(sb, {direction: 'add', amount: 20, reason: '初始', date: D1, now: 1}).ok, true)

  const cases = [
    [{direction: 'spend', amount: 5, reason: 'x'}, /方向/],
    [{direction: 'ADD', amount: 5, reason: 'x'}, /方向/],
    [{amount: 5, reason: 'x'}, /方向/],
    [{direction: 'add', amount: 0, reason: 'x'}, /1–100/],
    [{direction: 'add', amount: -1, reason: 'x'}, /1–100/],
    [{direction: 'add', amount: 101, reason: 'x'}, /1–100/],
    [{direction: 'add', amount: 1.5, reason: 'x'}, /1–100/],
    [{direction: 'add', amount: '5', reason: 'x'}, /1–100/],
    [{direction: 'add', amount: null, reason: 'x'}, /1–100/],
    [{direction: 'add', amount: Number.NaN, reason: 'x'}, /1–100/],
    [{direction: 'add', amount: 5, reason: ''}, /原因/],
    [{direction: 'add', amount: 5, reason: '   \t\n '}, /原因/],
    [{direction: 'add', amount: 5, reason: undefined}, /原因/],
    [{direction: 'add', amount: 5, reason: 5}, /原因/],
    [{direction: 'add', amount: 5, reason: 'x'.repeat(101)}, /原因/],
    [{direction: 'add', amount: 5, reason: 'x', date: '2026-2-30'}, /日期/],
    [{direction: 'add', amount: 5, reason: 'x', date: undefined}, /日期/],
    [{direction: 'add', amount: 5, reason: 'x', now: -1}, /时间戳/],
    [{direction: 'add', amount: 5, reason: 'x', now: 1.5}, /时间戳/],
    [{direction: 'reduce', amount: 21, reason: 'x'}, /余额不足/],
    [{direction: 'reduce', amount: 101, reason: 'x'}, /1–100/]
  ]
  for (const [input, pattern] of cases) {
    rejected(sb, () => manualAdjustStars(sb, {date: D1, now: 100, ...input}), pattern)
  }
  assert.equal(sb.balance, 20)
  assert.equal(sb.ledger.length, 1)
  assert.equal(sb.ledgerSeq, 2)

  // trim 后恰好 100 字合法；前后空白去掉后只存 100 字 note。
  const ok = manualAdjustStars(sb, {direction: 'add', amount: 1, reason: '  ' + '好'.repeat(100) + '  ', date: D1, now: 200})
  assert.equal(ok.ok, true)
  assert.equal(ok.entry.note, '好'.repeat(100))
  assert.equal(ok.entry.note.length, 100)
  assert.equal(ok.balance, 21)
  assert.equal(sb.ledgerSeq, 3)
  assert.equal(isValidStarBank(sb), true)
})

test('manual ledger titles validate as optional fields, while older entries without title stay valid', () => {
  const sb = fresh()
  sb.balance = 5
  sb.ledger.push({id: 'l1', at: 1, date: D1, type: 'earn', source: 'gm', amount: 5, balanceAfter: 5, refId: null, note: '旧记录'})
  sb.ledgerSeq = 2
  assert.equal(completeTask(sb, 'chore_dishes', {date: D1, now: 2}).ok, true)
  for (const entry of sb.ledger) assert.equal(Object.hasOwn(entry, 'title'), false)
  assert.equal(isValidStarBank(sb), true)
  assert.deepEqual(reload(sb), sb, 'old ledger without title still round-trips')

  const manual = manualAdjustStars(sb, {direction: 'add', amount: 3, reason: '帮忙整理书架', date: D1, now: 3})
  assert.equal(manual.ok, true)
  assert.equal(manual.entry.title, '手动增加星光')
  assert.equal(manual.entry.note, '帮忙整理书架')
  assert.equal(sb.ledger.length, 3)
  assert.equal(sb.ledger[2].balanceAfter, sb.balance)
  assert.equal(sb.ledger[2].source, 'manual')
  assert.equal(isValidStarBank(sb), true)
  assert.deepEqual(reload(sb), sb)
  // 前两条旧流水仍然没有 title 字段，第三条手动流水有。
  assert.equal(Object.hasOwn(sb.ledger[0], 'title'), false)
  assert.equal(sb.ledger[2].title, '手动增加星光')

  // title 存在时必须是 ≤40 字的字符串：40 合法、41 非法、非字符串非法。
  const atLimit = clone(sb)
  atLimit.ledger[2].title = 'x'.repeat(40)
  assert.equal(isValidStarBank(atLimit), true)
  const tooLong = clone(sb)
  tooLong.ledger[2].title = 'x'.repeat(41)
  assert.equal(isValidStarBank(tooLong), false)
  assert.throws(() => validateStarBank(tooLong), /星光时间银行记录不完整：.*标题/)
  const wrongType = clone(sb)
  wrongType.ledger[2].title = 7
  assert.equal(isValidStarBank(wrongType), false)
  assert.throws(() => validateStarBank(wrongType), /星光时间银行记录不完整：.*标题/)
  // 兼容：没有 title 的手动流水也照常可读（旧存档/外部导入）。
  const oldManual = clone(sb)
  delete oldManual.ledger[2].title
  assert.equal(isValidStarBank(oldManual), true)
  assert.deepEqual(reload(oldManual), oldManual)
})

// ---------------------------------------------------------------------------
// 奖励范围 1–100
// ---------------------------------------------------------------------------

test('task and achievement rewards are configurable from 1 to 100, and 0/101 are rejected everywhere', () => {
  assert.equal(REWARD_MIN, 1)
  assert.equal(REWARD_MAX, 100)

  // 保存：任务 1 / 100 合法；保存后生成的任务快照也用新值，完成按快照发星。
  const tasks = [
    {id: 't1', name: '一星', desc: '说明', reward: 1},
    {id: 't2', name: '百星', desc: '说明', reward: 100},
    {id: 't3', name: '也是百星', desc: '说明', reward: 100}
  ]
  const sb = fresh()
  assert.equal(saveTaskConfig(sb, {tasks, fixedTaskIds: ['t2']}, {date: D1, apply: 'today', resetCompleted: true, rng: () => 0}).ok, true)
  assert.deepEqual(sb.config.tasks.map(task => task.reward), [1, 100, 100])
  assert.deepEqual(idsOf(sb.daily.tasks), ['t2', 't1', 't3'])
  assert.deepEqual(sb.daily.tasks.map(task => task.reward), [100, 1, 100])
  assert.equal(isValidStarBank(sb), true)
  assert.equal(completeTask(sb, 't1', {date: D1, now: 1}).reward, 1)
  assert.equal(completeTask(sb, 't2', {date: D1, now: 2}).reward, 100)
  assert.equal(sb.balance, 101)
  assert.equal(isValidStarBank(sb), true)

  for (const badReward of [0, 101, -1]) {
    const before = clone(sb)
    const badTasks = tasks.map(task => task.id === 't1' ? {...task, reward: badReward} : task)
    const result = saveTaskConfig(sb, {tasks: badTasks, fixedTaskIds: []}, {date: D1})
    assert.equal(result.ok, false, `task reward ${badReward}`)
    assert.match(result.error, /1–100/)
    assert.deepEqual(sb, before)
  }

  // 保存：成就 1 / 100 合法并按其发奖；0 / 101 拒绝且不改状态。
  const achSb = withAchievements([
    ach({id: 'one', name: '一星', reward: 1}),
    ach({id: 'hundred', name: '百星', reward: 100, repeatable: true})
  ])
  assert.equal(confirmAchievement(achSb, 'one', {date: D1, now: 1}).reward, 1)
  assert.equal(confirmAchievement(achSb, 'hundred', {date: D1, now: 2}).reward, 100)
  assert.equal(achSb.balance, 101)
  assert.equal(achSb.ledger[1].amount, 100)
  assert.equal(isValidStarBank(achSb), true)
  for (const badReward of [0, 101]) {
    const before = clone(achSb)
    const result = saveAchievements(achSb, [ach({id: 'one', name: '一星', reward: badReward})])
    assert.equal(result.ok, false, `achievement reward ${badReward}`)
    assert.match(result.error, /1–100/)
    assert.deepEqual(achSb, before)
  }

  // 读取 / 校验：任务配置、成就配置、今日快照都只接受 1–100（100 合法）。
  const valid = fresh()
  valid.config.tasks[0].reward = 100
  valid.config.achievements[2].reward = 100
  valid.daily.tasks[0].reward = 100
  assert.equal(isValidStarBank(valid), true)
  for (const [label, mutate] of [
    ['task config 0', sb => { sb.config.tasks[0].reward = 0 }],
    ['task config 101', sb => { sb.config.tasks[0].reward = 101 }],
    ['achievement 0', sb => { sb.config.achievements[2].reward = 0 }],
    ['achievement 101', sb => { sb.config.achievements[2].reward = 101 }],
    ['daily 0', sb => { sb.daily.tasks[0].reward = 0 }],
    ['daily 101', sb => { sb.daily.tasks[0].reward = 101 }]
  ]) {
    const bad = fresh()
    mutate(bad)
    assert.equal(isValidStarBank(bad), false, label)
    assert.throws(() => validateStarBank(bad), /星光时间银行记录不完整/, label)
  }

  // 待生效（次日）配置同样校验 1–100。
  const pendingSb = fresh()
  assert.equal(saveTaskConfig(pendingSb, {tasks, fixedTaskIds: []}, {date: D1, apply: 'next'}).ok, true)
  assert.equal(isValidStarBank(pendingSb), true)
  pendingSb.pending.tasks[0].reward = 101
  assert.equal(isValidStarBank(pendingSb), false)

  // 旧的 >100 奖励按新规则不再合法（确认单）。
  const legacy = fresh()
  legacy.config.tasks[0].reward = 9999
  assert.equal(isValidStarBank(legacy), false)
  assert.throws(() => validateStarBank(legacy), /星光时间银行记录不完整/)
})

test('redeemOptions and canRedeem only report the star-side affordability', () => {
  const sb = fresh()
  assert.deepEqual(redeemOptions(sb), {
    ok: true, balance: 0,
    options: [
      {minutes: 5, cost: 5, affordable: false},
      {minutes: 10, cost: 10, affordable: false},
      {minutes: 15, cost: 15, affordable: false}
    ]
  })
  assert.deepEqual(REDEEM_OPTIONS, [5, 10, 15])
  rejected(sb, () => canRedeem(sb, 5), /星光不足/)
  assert.equal(manualAdjustStars(sb, {direction: 'add', amount: 12, date: D1, now: 1, reason: '测试'}).ok, true)
  assert.deepEqual(redeemOptions(sb).options.map(option => option.affordable), [true, true, false])
  assert.deepEqual(canRedeem(sb, 5), {ok: true, cost: 5})
  assert.deepEqual(canRedeem(sb, 10), {ok: true, cost: 10})
  assert.equal(canRedeem(sb, 15).ok, false)
  assert.match(canRedeem(sb, 15).error, /还差 3 颗/)
  for (const minutes of [0, 1, 7, 20, 5.5, '5', null, undefined]) {
    rejected(sb, () => canRedeem(sb, minutes), /只能兑换 5、10 或 15 分钟/)
    rejected(sb, () => redeemStars(sb, minutes, {date: D1, now: 2}), /只能兑换 5、10 或 15 分钟/)
  }
})

test('redeemStars deducts stars, writes a signed redeem ledger entry, and fails cleanly when short', () => {
  const sb = fresh()
  assert.equal(manualAdjustStars(sb, {direction: 'add', amount: 12, date: D1, now: 100, reason: '测试'}).ok, true)
  const result = redeemStars(sb, 5, {date: D1, now: 200})
  assert.deepEqual(result, {
    ok: true, minutes: 5, cost: 5, balance: 7,
    entry: {id: 'l2', at: 200, date: D1, type: 'spend', source: 'redeem', amount: -5, balanceAfter: 7, refId: '5', note: '兑换 5 分钟游玩时间'}
  })
  assert.equal(sb.balance, 7)
  assert.deepEqual(sb.ledger.map(entry => entry.id), ['l1', 'l2'])
  assert.equal(isValidStarBank(sb), true)

  rejected(sb, () => redeemStars(sb, 10, {date: D1, now: 201}), /星光不足/)
  rejected(sb, () => redeemStars(sb, 15, {date: D1, now: 201}), /星光不足/)
  assert.equal(sb.balance, 7)
  assert.equal(sb.ledger.length, 2)
  assert.deepEqual(redeemOptions(sb).options.map(option => option.affordable), [true, false, false])
  rejected(sb, () => redeemStars(sb, 5, {date: '2026-2-30', now: 201}), /日期/)
  rejected(sb, () => redeemStars(sb, 5, {date: D1, now: -1}), /时间戳/)

  // 15 分钟档位：刚好扣到 0 是允许的。
  const exact = fresh()
  assert.equal(manualAdjustStars(exact, {direction: 'add', amount: 15, date: D1, now: 1, reason: '测试'}).ok, true)
  const fifteen = redeemStars(exact, 15, {date: D1, now: 2})
  assert.equal(fifteen.ok, true)
  assert.equal(fifteen.balance, 0)
  assert.equal(fifteen.entry.amount, -15)
  assert.equal(fifteen.entry.refId, '15')
  assert.equal(isValidStarBank(exact), true)

  // 每日 1 次 / 截止时间 / 暂停 / 存储状态属于 playLimit；核心只保证余额足够时能扣星。
  // 连续两次扣星在这里会成功，调用方必须先问过 playLimit（redeemBonus 会做本地校验）。
  const twice = fresh()
  manualAdjustStars(twice, {direction: 'add', amount: 10, date: D1, now: 1, reason: '测试'})
  assert.equal(redeemStars(twice, 5, {date: D1, now: 2}).ok, true)
  assert.equal(redeemStars(twice, 5, {date: D1, now: 3}).ok, true)
  assert.equal(twice.balance, 0)
  assert.equal(twice.ledger.length, 3)
})

test('rollbackRedeem exactly undoes only the most recent redeem charge and reuses its ledger id', () => {
  const sb = fresh()
  assert.equal(manualAdjustStars(sb, {direction: 'add', amount: 12, date: D1, now: 1, reason: '测试'}).ok, true)
  const charged = redeemStars(sb, 5, {date: D1, now: 2})
  assert.equal(charged.ok, true)
  assert.equal(sb.balance, 7)
  assert.equal(sb.ledgerSeq, 3)

  const rolled = rollbackRedeem(sb, charged.entry)
  assert.deepEqual(rolled, {ok: true, balance: 12})
  assert.equal(sb.balance, 12)
  assert.deepEqual(idsOf(sb.ledger), ['l1'])
  assert.equal(sb.ledgerSeq, 2, 'the sequence rewinds so the failed charge leaves no trace')
  assert.equal(isValidStarBank(sb), true)

  rejected(sb, () => rollbackRedeem(sb, charged.entry), /只能撤销最近一笔兑换/)
  // 回滚后再兑换会复用同一个流水 id，不与之前冲突。
  const again = redeemStars(sb, 10, {date: D1, now: 3})
  assert.equal(again.ok, true)
  assert.equal(again.entry.id, 'l2')
  assert.equal(again.balance, 2)
  assert.equal(isValidStarBank(sb), true)

  // 最新一条不是兑换时不能回滚；非最后一条的兑换也不能回滚。
  const other = fresh()
  manualAdjustStars(other, {direction: 'add', amount: 10, date: D1, now: 1, reason: '测试'})
  const charge = redeemStars(other, 5, {date: D1, now: 2})
  assert.equal(charge.ok, true)
  manualAdjustStars(other, {direction: 'add', amount: 1, date: D1, now: 3, reason: '测试'})
  rejected(other, () => rollbackRedeem(other, charge.entry), /只能撤销最近一笔兑换/)

  const manualOnly = fresh()
  const manualEntry = manualAdjustStars(manualOnly, {direction: 'add', amount: 5, date: D1, now: 1, reason: '测试'}).entry
  rejected(manualOnly, () => rollbackRedeem(manualOnly, manualEntry), /不是兑换/)
  rejected(manualOnly, () => rollbackRedeem(manualOnly, 'l99'), /只能撤销最近一笔兑换/)
  rejected(manualOnly, () => rollbackRedeem(manualOnly, null), /需要提供/)
  assert.equal(manualOnly.balance, 5)
  assert.equal(manualOnly.ledger.length, 1)
})

// ---------------------------------------------------------------------------
// 流水上限 / 查询辅助 / 端到端
// ---------------------------------------------------------------------------

test('failed redemption restores older entries displaced by the byte budget', () => {
  const sb = fresh()
  for (let i = 0; i < LEDGER_LIMIT; i++) {
    assert.equal(manualAdjustStars(sb, {direction: 'add', amount: 1, date: D1, now: i, reason: '阅读'}).ok, true)
  }
  const before = clone(sb)
  const charged = redeemStars(sb, 15, {date: D1, now: LEDGER_LIMIT})
  assert.equal(charged.ok, true)
  assert.notEqual(sb.ledger[0].id, before.ledger[0].id)
  assert.equal(rollbackRedeem(sb, charged.entry).ok, true)
  assert.deepEqual(sb, before)
  assert.deepEqual(reload(sb), before)
})

test('the ledger trims oldest entries to stay within its UTF-8 byte budget and keeps the chain valid', () => {
  const sb = fresh()
  for (let i = 0; i < 505; i++) {
    const result = manualAdjustStars(sb, {direction: 'add', amount: 1, date: D1, now: 1000 + i, reason: 'n' + i})
    assert.equal(result.ok, true)
  }
  assert.equal(LEDGER_LIMIT, 500)
  assert.equal(LEDGER_BYTE_LIMIT, 60000)
  const ledgerBytes = utf8Bytes(sb.ledger)
  assert.ok(ledgerBytes <= LEDGER_BYTE_LIMIT, `ledger JSON ${ledgerBytes} must stay within the 60,000-byte budget`)
  // 普通流水下字节预算先于 500 条上限生效：实际保留条数少于 500，但绝不是无限。
  assert.ok(sb.ledger.length < LEDGER_LIMIT && sb.ledger.length > 300,
    `expected a byte-trimmed ledger, got ${sb.ledger.length} entries`)
  const firstNumber = Number(sb.ledger[0].id.slice(1))
  assert.ok(firstNumber > 1, 'oldest entries were dropped')
  assert.equal(sb.ledger.length, 505 - firstNumber + 1)
  assert.equal(sb.ledger[0].balanceAfter, firstNumber, 'the kept chain still starts from a valid balanceAfter')
  assert.equal(sb.ledger.at(-1).id, 'l505')
  assert.equal(sb.ledger.at(-1).balanceAfter, 505)
  assert.equal(sb.balance, 505)
  assert.equal(sb.ledgerSeq, 506)
  // 被挤掉的第一条旧流水如果还在，就会超出预算 —— 说明裁剪刚好停在预算允许的最新记录上。
  const dropped = {
    id: 'l' + (firstNumber - 1), at: 1000 + firstNumber - 2, date: D1, type: 'earn', source: 'manual', title: '手动增加星光',
    amount: 1, balanceAfter: firstNumber - 1, refId: null, note: 'n' + (firstNumber - 2)
  }
  assert.ok(ledgerBytes + utf8Bytes(dropped) + 1 > LEDGER_BYTE_LIMIT)
  assert.equal(isValidStarBank(sb), true)
  assert.deepEqual(idsOf(listLedger(sb, 3)), ['l505', 'l504', 'l503'])
  assert.equal(listLedger(sb).length, sb.ledger.length)
  assert.equal(listLedger(sb)[0].id, 'l505')
  assert.deepEqual(listLedger(sb, 0), [])
  assert.deepEqual(reload(sb), sb)

  assert.equal(manualAdjustStars(sb, {direction: 'reduce', amount: 5, date: D1, now: 9999, reason: '测试'}).ok, true)
  assert.equal(sb.balance, 500)
  assert.equal(sb.ledger.at(-1).id, 'l506')
  assert.equal(sb.ledger.at(-1).balanceAfter, 500)
  assert.ok(utf8Bytes(sb.ledger) <= LEDGER_BYTE_LIMIT)
  assert.ok(sb.ledger.length < LEDGER_LIMIT)
  assert.equal(isValidStarBank(sb), true)
  assert.deepEqual(reload(sb), sb)
})

test('long notes trim the ledger more aggressively, yet the Star Bank itself stays well under 80,000 bytes', () => {
  const sb = fresh()
  for (let i = 0; i < 200; i++) {
    assert.equal(manualAdjustStars(sb, {direction: 'add', amount: 1, date: D1, now: 1000 + i, reason: '很长的备注'.repeat(20)}).ok, true)
  }
  assert.ok(utf8Bytes(sb.ledger) <= LEDGER_BYTE_LIMIT)
  assert.ok(sb.ledger.length < 150, `long notes should keep far fewer than 150 entries, got ${sb.ledger.length}`)
  assert.equal(sb.balance, 200)
  assert.equal(sb.ledger.at(-1).id, 'l200')
  const firstNumber = Number(sb.ledger[0].id.slice(1))
  assert.equal(sb.ledger.length, 200 - firstNumber + 1)
  assert.ok(utf8Bytes(sb) < 80000, 'default configuration plus the ledger must stay compact')
  assert.equal(isValidStarBank(sb), true)
  assert.deepEqual(reload(sb), sb)
})

test('query helpers return copies with the documented shapes and generation hints', () => {
  const sb = fresh()
  assert.deepEqual(dailySummary(sb), {
    date: D1,
    tasks: clone(sb.daily.tasks),
    total: 3,
    done: 0,
    left: 3
  })
  assert.equal(completeTask(sb, 'chore_dishes', {date: D1, now: 1}).ok, true)
  const summary = dailySummary(sb)
  assert.deepEqual([summary.total, summary.done, summary.left], [3, 1, 2])
  summary.tasks[0].name = '改副本'
  assert.equal(sb.daily.tasks[0].name, '餐桌小帮手')

  manualAdjustStars(sb, {direction: 'add', amount: 1, date: D1, now: 2, reason: '测试'})
  manualAdjustStars(sb, {direction: 'add', amount: 2, date: D1, now: 3, reason: '测试'})
  const ledger = listLedger(sb)
  assert.deepEqual(idsOf(ledger), ['l3', 'l2', 'l1'])
  assert.ok(ledger.every(entry => entry.date === D1))
  ledger[0].amount = 999
  assert.equal(sb.ledger[2].amount, 2, 'listLedger returns copies')

  const editing = taskConfigForEditing(fresh())
  assert.deepEqual([editing.pending, editing.savedOn, editing.defaultsVersion, editing.tasks.length],
    [false, '', DEFAULTS_VERSION, 7])
  editing.tasks[0].name = '改副本'
  assert.equal(fresh().config.tasks[0].name, '餐桌小帮手')

  assert.equal(nextStarBankId('task', []), 'task_1')
  assert.equal(nextStarBankId('task', ['task_1', 'task_2']), 'task_3')
  assert.equal(nextStarBankId('task', [{id: 'task_1'}, {id: 'task_3'}]), 'task_2')
  assert.equal(nextStarBankId('bad prefix', ['task_1']), 'item_1')
  const generated = nextStarBankId('custom', [])
  assert.match(generated, /^[A-Za-z0-9][A-Za-z0-9_-]{0,47}$/)
})

test('a full day of star-bank activity survives JSON export/import and carries into the next day', () => {
  const sb = fresh(D1)
  assert.equal(saveTaskConfig(sb, {tasks: [
    {id: 'read', name: '读绘本', desc: '读一本绘本', reward: 4},
    {id: 'run', name: '跳绳', desc: '跳绳 100 下', reward: 3},
    {id: 'tidy', name: '整理', desc: '整理玩具', reward: 2},
    {id: 'wash', name: '洗碗', desc: '帮忙洗碗', reward: 5}
  ], fixedTaskIds: ['read']}, {date: D1, apply: 'today', resetCompleted: true, rng: () => 0}).ok, true)
  assert.deepEqual(idsOf(sb.daily.tasks), ['read', 'run', 'tidy'])

  assert.equal(saveAchievements(sb, [
    ach({id: 'streak7', name: '连续7天', target: 6, reward: 12, type: 'streak', repeatable: true}),
    ach({id: 'books', name: '读10本书', target: 10, reward: 20})
  ]).ok, true)

  assert.equal(completeTask(sb, 'read', {date: D1, now: 1}).ok, true)
  assert.equal(confirmAchievement(sb, 'streak7', {date: D1, now: 2}).ok, true)
  assert.equal(confirmAchievement(sb, 'books', {date: D1, now: 3}).ok, true)
  assert.equal(manualAdjustStars(sb, {direction: 'add', amount: 5, date: D1, now: 4, reason: '活动奖励'}).ok, true)
  assert.equal(redeemStars(sb, 5, {date: D1, now: 5}).ok, true)
  // 任务 4 星 + 两个成就都只推进 1 步（不发奖）+ 手动增加 5 星 - 兑换 5 星 = 4 星。
  assert.equal(sb.balance, 4)

  const exported = JSON.stringify(sb)
  const imported = reload(JSON.parse(exported))
  assert.deepEqual(imported, sb)
  assert.equal(imported.daily.tasks[0].done, true)
  // 只有任务、手动调整、兑换三条流水；两次成就确认都只是进度推进，不发奖也不写流水。
  assert.equal(imported.ledger.length, 3)
  assert.deepEqual(imported.ledger.map(entry => entry.source), ['task', 'manual', 'redeem'])
  assert.equal(imported.achievements.streak7.progress, 1)
  assert.equal(imported.achievements.books.progress, 1)

  // 次日：pending 配置生效，完成任务与连续成就，再导出仍合法。
  assert.equal(saveTaskConfig(imported, {tasks: [
    {id: 'read', name: '读绘本', desc: '读一本绘本', reward: 6},
    {id: 'run', name: '跳绳', desc: '跳绳 100 下', reward: 3},
    {id: 'tidy', name: '整理', desc: '整理玩具', reward: 2}
  ], fixedTaskIds: ['tidy']}, {date: D1, apply: 'next', rng: () => 0}).ok, true)
  const day2 = ensureDay(imported, D2, {rng: () => 0})
  assert.equal(day2.appliedPending, true)
  assert.deepEqual(idsOf(imported.daily.tasks), ['tidy', 'read', 'run'])
  assert.equal(imported.daily.tasks[1].name, '读绘本')
  assert.equal(imported.daily.tasks[1].reward, 6)
  assert.equal(completeTask(imported, 'tidy', {date: D2, now: 6}).ok, true)
  assert.equal(confirmAchievement(imported, 'streak7', {date: D2, now: 7}).progress, 2)
  assert.equal(isValidStarBank(imported), true)
  assert.deepEqual(reload(JSON.parse(JSON.stringify(imported))), imported)
})
