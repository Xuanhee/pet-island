import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

import {
  createStarBank, completeTask, confirmAchievement, saveTaskConfig, saveAchievements,
  ensureDay, validateStarBank, taskConfigForEditing, listLedger,
  REWARD_MAX as CORE_REWARD_MAX, MANUAL_ADJUST_MAX as CORE_MANUAL_ADJUST_MAX,
  MANUAL_REASON_MAX as CORE_MANUAL_REASON_MAX
} from '../src/starBank.js'
import {STAR_BANK_DEFAULTS} from '../src/starBankDefaults.js'
import {
  SETTINGS_TABS, MIN_ENABLED_TASKS, MAX_FIXED_TASKS,
  ACHIEVEMENT_TYPE_LABELS, LEDGER_SOURCE_LABELS, REWARD_MAX,
  MANUAL_ADJUST_MIN, MANUAL_ADJUST_MAX, MANUAL_REASON_MAX,
  normalizeTab, bankOf, nextDraftId,
  validateTaskForm, validateAchievementForm, validateTaskDraft, validateAchievementDraft,
  validateManualForm,
  summarizeTaskDraft, completedTasksFor, ledgerSourceLabel, formatLedgerTime,
  precheckTaskDraft, precheckAchievementDraft,
  applyTaskDraft, applyAchievements, applyRestoreDefaults, applyManualAdjust
} from '../src/starBankSettings.js'

const D1 = '2026-12-18'
const D2 = '2026-12-19'
const NOW = 1797555600000
const clone = value => structuredClone(value)
const fresh = (date = D1, rng = () => 0) => createStarBank({date, rng})
const wrap = sb => ({starBank: sb})

function taskDraftOf(sb) {
  const config = taskConfigForEditing(sb)
  return {
    tasks: config.tasks.map(task => ({
      id: task.id, name: task.name, desc: task.desc ?? '', reward: task.reward, enabled: task.enabled !== false
    })),
    fixedTaskIds: [...config.fixedTaskIds]
  }
}

function achDraftOf(sb) {
  return sb.config.achievements.map(achievement => ({...achievement}))
}

test('删除再新建成就不继承旧进度，恢复默认也不复用自建成就的编号', () => {
  const sb = fresh()
  const state = wrap(sb)
  assert.equal(confirmAchievement(sb, 'ach_2', {date: D1, now: NOW}).ok, true)
  const draft = achDraftOf(sb).filter(item => item.id !== 'ach_2')
  const id = nextDraftId('ach', draft, sb)
  assert.notEqual(id, 'ach_2')
  draft.push({...sb.config.achievements[2], id, name: '跑步'})
  assert.equal(applyAchievements(state, draft).ok, true)
  assert.equal(sb.achievements[id].completedCount, 0)
  assert.equal(confirmAchievement(sb, id, {date: D1, now: NOW + 1}).ok, true)
  assert.equal(sb.ledger[0].refId, 'ach_2')
  assert.equal(sb.ledger[1].refId, id)
  assert.equal(applyRestoreDefaults(state, {date: D1}).ok, true)
  assert.equal(sb.achievements.ach_2.completedCount, 0)
  assert.notEqual(nextDraftId('ach', [], sb), id)
  assert.doesNotThrow(() => validateStarBank(sb))
})

test('新增任务或成就避开原配置、未保存草稿和已被删除但尚未保存的编号', () => {
  const sb = fresh()
  const existing = {...sb.config.achievements[2], id: 'ach_4', name: '运动'}
  assert.equal(saveAchievements(sb, [...sb.config.achievements, existing]).ok, true)
  assert.equal(nextDraftId('ach', [{id: 'ach_5'}], sb), 'ach_6')
  assert.equal(nextDraftId('task', [{id: 'task_3'}], sb), 'task_4')
})

function forbidden(sb, action, pattern) {
  const before = clone(sb)
  const result = action()
  assert.equal(result.ok, false)
  assert.equal(typeof result.error, 'string')
  assert.ok(result.error.length > 0)
  assert.deepEqual(sb, before, '失败的操作不能改动真实状态')
  if (pattern) assert.match(result.error, pattern)
  return result
}

// ---------------------------------------------------------------------------
// 纯校验辅助
// ---------------------------------------------------------------------------

test('normalizeTab 兼容页签别名，未知值回落到任务池', () => {
  assert.deepEqual(SETTINGS_TABS, ['tasks', 'achievements', 'ledger'])
  assert.equal(normalizeTab(), 'tasks')
  assert.equal(normalizeTab(null), 'tasks')
  assert.equal(normalizeTab('tasks'), 'tasks')
  assert.equal(normalizeTab('achievements'), 'achievements')
  assert.equal(normalizeTab('ach'), 'achievements')
  assert.equal(normalizeTab('ledger'), 'ledger')
  assert.equal(normalizeTab('history'), 'ledger')
  assert.equal(normalizeTab('nope'), 'tasks')
})

test('bankOf 读取 s.starBank，也兼容直接传 sb；缺失返回 null', () => {
  const sb = fresh()
  assert.equal(bankOf({starBank: sb}), sb)
  assert.equal(bankOf(sb), sb)
  assert.equal(bankOf(null), null)
  assert.equal(bankOf({}), null)
  assert.equal(bankOf({starBank: null}), null)
})

test('validateTaskForm：名称/说明会 trim，星光值只接受 1–100 整数，启停默认开启', () => {
  const ok = validateTaskForm({name: '  收好书包  ', desc: '  把书本和文具放回书包  ', reward: '5'})
  assert.deepEqual(ok, {ok: true, value: {name: '收好书包', desc: '把书本和文具放回书包', reward: 5, enabled: true}})
  assert.deepEqual(validateTaskForm({name: 'x', reward: 100, enabled: false}).value,
    {name: 'x', desc: '', reward: 100, enabled: false})
  assert.equal(validateTaskForm({name: 'x', reward: 1}).ok, true)

  for (const name of ['', '   ', undefined, 12]) {
    const result = validateTaskForm({name, reward: 5})
    assert.equal(result.ok, false)
    assert.equal(result.field, 'name')
  }
  assert.match(validateTaskForm({name: '一'.repeat(41), reward: 5}).error, /40/)
  assert.equal(validateTaskForm({name: '一'.repeat(40), reward: 5}).ok, true)
  assert.match(validateTaskForm({name: 'x', desc: '一'.repeat(301), reward: 5}).error, /300/)
  assert.equal(validateTaskForm({name: 'x', desc: '一'.repeat(300), reward: 5}).ok, true)
  assert.equal(validateTaskForm({name: 'x', desc: 5, reward: 5}).field, 'desc')

  for (const reward of [0, -1, 101, 1.5, '1.5', '', 'abc', null, undefined, NaN, Infinity]) {
    const result = validateTaskForm({name: 'x', reward})
    assert.equal(result.ok, false, '星光值应拒绝 ' + String(reward))
    assert.equal(result.field, 'reward')
  }
  assert.match(validateTaskForm({name: 'x', reward: 101}).error, /1–100/)
  assert.equal(REWARD_MAX, 100)
  assert.equal(REWARD_MAX, CORE_REWARD_MAX)
  assert.equal(validateTaskForm({name: 'x', reward: '12'}).value.reward, 12)
  assert.equal(validateTaskForm({name: 'x', reward: 5, enabled: 'yes'}).ok, false)
})

test('validateAchievementForm：星级 1–3、类型与目标约束、奖励/可重复/启用', () => {
  const single = validateAchievementForm({name: '  独立完成拼图  ', desc: '  ', stars: '2', target: 1, reward: '8', type: 'single'})
  assert.equal(single.ok, true)
  assert.deepEqual(single.value, {
    name: '独立完成拼图', desc: '', stars: 2, target: 1, reward: 8, type: 'single',
    repeatable: false, enabled: true
  })
  // 与核心一致的缺省值
  assert.equal(validateAchievementForm({name: 'x', reward: 5}).value.type, 'single')
  assert.equal(validateAchievementForm({name: 'x', reward: 5}).value.stars, 1)
  assert.equal(validateAchievementForm({name: 'x', reward: 5}).value.target, 1)

  const progress = validateAchievementForm({name: 'x', reward: 5, type: 'progress', target: 2, repeatable: true})
  assert.deepEqual({type: progress.value.type, target: progress.value.target, repeatable: progress.value.repeatable},
    {type: 'progress', target: 2, repeatable: true})
  const streak = validateAchievementForm({name: 'x', reward: 5, type: 'streak', target: 7, enabled: false})
  assert.deepEqual({type: streak.value.type, target: streak.value.target, enabled: streak.value.enabled},
    {type: 'streak', target: 7, enabled: false})

  // 类型 ↔ 目标次数
  assert.equal(validateAchievementForm({name: 'x', reward: 5, type: 'single', target: 2}).field, 'target')
  assert.equal(validateAchievementForm({name: 'x', reward: 5, type: 'progress', target: 1}).field, 'target')
  assert.equal(validateAchievementForm({name: 'x', reward: 5, type: 'progress', target: 2}).ok, true)
  assert.equal(validateAchievementForm({name: 'x', reward: 5, type: 'streak', target: 1}).ok, true)
  assert.equal(validateAchievementForm({name: 'x', reward: 5, type: 'streak', target: 999}).ok, true)
  assert.equal(validateAchievementForm({name: 'x', reward: 5, type: 'streak', target: 1000}).field, 'target')

  // 星级
  for (const stars of [0, 4, 1.5, '', 'abc', null]) {
    const result = validateAchievementForm({name: 'x', reward: 5, stars})
    assert.equal(result.ok, false, '星级应拒绝 ' + String(stars))
    assert.equal(result.field, 'stars')
  }
  assert.equal(validateAchievementForm({name: 'x', reward: 5, stars: 3}).ok, true)

  // 奖励 / 名称 / 说明 / 类型 / 布尔开关（奖励上限 1–100，与核心一致）
  assert.equal(validateAchievementForm({name: 'x', reward: 0}).field, 'reward')
  assert.equal(validateAchievementForm({name: 'x', reward: 101}).field, 'reward')
  assert.equal(validateAchievementForm({name: 'x', reward: 100}).ok, true)
  assert.match(validateAchievementForm({name: 'x', reward: 101}).error, /1–100/)
  assert.equal(validateAchievementForm({name: '', reward: 5}).field, 'name')
  assert.equal(validateAchievementForm({name: '一'.repeat(41), reward: 5}).field, 'name')
  assert.equal(validateAchievementForm({name: 'x', desc: '一'.repeat(301), reward: 5}).field, 'desc')
  assert.equal(validateAchievementForm({name: 'x', reward: 5, type: 'weekly'}).field, 'type')
  assert.equal(validateAchievementForm({name: 'x', reward: 5, repeatable: 'yes'}).field, 'repeatable')
  assert.equal(validateAchievementForm({name: 'x', reward: 5, enabled: 'yes'}).field, 'enabled')
})

test('validateTaskDraft：至少 3 个启用任务、固定任务最多 3 个且必须来自启用的任务', () => {
  const sb = fresh()
  const draft = taskDraftOf(sb)
  assert.equal(validateTaskDraft(draft), '')

  // 停用到只剩 2 个启用任务
  const twoEnabled = clone(draft)
  let disabled = 0
  for (const task of twoEnabled.tasks) {
    if (disabled < 2) { task.enabled = false; disabled++ }
  }
  assert.equal(twoEnabled.tasks.filter(task => task.enabled).length, draft.tasks.length - 2)
  const almost = clone(draft)
  for (const task of almost.tasks) task.enabled = false
  almost.tasks[0].enabled = true
  almost.tasks[1].enabled = true
  const message = validateTaskDraft(almost)
  assert.match(message, /至少需要保留 3 个启用的任务/)
  assert.match(message, /现在只有 2 个/)
  assert.equal(MIN_ENABLED_TASKS, 3)

  // 刚好 3 个启用任务可以保存
  const three = clone(draft)
  for (const [index, task] of three.tasks.entries()) task.enabled = index < 3
  assert.equal(validateTaskDraft(three), '')

  // 固定任务数量 / 重复 / 不存在 / 已停用
  const fixed4 = clone(draft)
  fixed4.fixedTaskIds = fixed4.tasks.slice(0, 4).map(task => task.id)
  assert.match(validateTaskDraft(fixed4), /最多只能指定 3 个/)
  assert.equal(MAX_FIXED_TASKS, 3)

  const fixed3 = clone(draft)
  fixed3.fixedTaskIds = fixed3.tasks.slice(0, 3).map(task => task.id)
  assert.equal(validateTaskDraft(fixed3), '')

  const dup = clone(draft)
  dup.fixedTaskIds = [dup.tasks[0].id, dup.tasks[0].id]
  assert.match(validateTaskDraft(dup), /不能重复/)

  const missing = clone(draft)
  missing.fixedTaskIds = ['no_such_task']
  assert.match(validateTaskDraft(missing), /必须来自任务池/)

  const fixedOff = clone(draft)
  fixedOff.tasks[0].enabled = false
  fixedOff.fixedTaskIds = [fixedOff.tasks[0].id]
  assert.match(validateTaskDraft(fixedOff), /已停用/)

  // 空任务池 / 非法字段 / 超过 100 项
  assert.match(validateTaskDraft({tasks: [], fixedTaskIds: []}), /至少需要保留 3 个/)
  const badName = clone(draft)
  badName.tasks[0].name = '   '
  assert.match(validateTaskDraft(badName), /第 1 个任务/)
  assert.match(validateTaskDraft({tasks: null}), /格式不正确/)
  const many = []
  for (let n = 0; n < 101; n++) many.push({id: 't' + n, name: '任务', desc: '', reward: 1, enabled: true})
  assert.match(validateTaskDraft({tasks: many, fixedTaskIds: []}), /不能超过 100/)
})

test('validateAchievementDraft：检查整份草稿的 id、类型/目标、星级和奖励', () => {
  const sb = fresh()
  const good = achDraftOf(sb)
  assert.equal(validateAchievementDraft(good), '')

  const dup = clone(good)
  dup[1].id = dup[0].id
  assert.match(validateAchievementDraft(dup), /重复/)

  const badSingle = clone(good)
  badSingle[0].type = 'single'
  badSingle[0].target = 2
  assert.match(validateAchievementDraft(badSingle), /单独成就/)

  const badProgress = clone(good)
  badProgress[1].type = 'progress'
  badProgress[1].target = 1
  assert.match(validateAchievementDraft(badProgress), /进度成就/)

  const badStars = clone(good)
  badStars[0].stars = 4
  assert.match(validateAchievementDraft(badStars), /星级/)

  const badReward = clone(good)
  badReward[0].reward = 0
  assert.match(validateAchievementDraft(badReward), /奖励星光/)

  assert.match(validateAchievementDraft(null), /格式不正确/)
  const many = []
  for (let n = 0; n < 101; n++) many.push({id: 'a' + n, name: '成就', desc: '', stars: 1, target: 1, reward: 1, repeatable: false, enabled: true, type: 'single'})
  assert.match(validateAchievementDraft(many), /不能超过 100/)
})

test('summarizeTaskDraft 返回总数 / 启用数 / 固定数', () => {
  const draft = {tasks: [{enabled: true}, {enabled: false}, {}], fixedTaskIds: ['a', 'b']}
  assert.deepEqual(summarizeTaskDraft(draft), {total: 3, enabled: 2, fixed: 2})
  assert.deepEqual(summarizeTaskDraft(null), {total: 0, enabled: 0, fixed: 0})
})

// ---------------------------------------------------------------------------
// 核心预检（在副本上，不改真实状态）
// ---------------------------------------------------------------------------

test('precheckTaskDraft：合法草稿通过且不修改状态；核心错误原样带回', () => {
  const sb = fresh()
  const state = wrap(sb)
  const before = clone(sb)
  const draft = taskDraftOf(sb)
  assert.deepEqual(precheckTaskDraft(state, draft, D1), {ok: true})
  assert.deepEqual(sb, before, '预检不能改动真实 sb')

  const twoEnabled = clone(draft)
  for (const task of twoEnabled.tasks) task.enabled = false
  twoEnabled.tasks[0].enabled = true
  twoEnabled.tasks[1].enabled = true
  const invalid = precheckTaskDraft(state, twoEnabled, D1)
  assert.equal(invalid.ok, false)
  // 预检优先返回核心的原始错误文案（界面原样展示），而不是本地提示
  assert.match(invalid.error, /至少需要保留 3 个启用的任务/)
  assert.match(invalid.error, /才能保证每天有 3 个任务/)

  // 纯校验放行但核心拒绝的输入（非法 id）必须以核心错误为准
  const badId = clone(draft)
  badId.tasks[0].id = 'bad id!'
  assert.equal(validateTaskDraft(badId), '', '本地表单校验不重复核心的 id 规则，交给核心')
  const coreError = precheckTaskDraft(state, badId, D1)
  assert.equal(coreError.ok, false)
  assert.match(coreError.error, /id/)
  assert.deepEqual(sb, before, '核心预检失败后真实 sb 仍不变')

  assert.equal(precheckTaskDraft({}, draft, D1).ok, false)
  const badDate = precheckTaskDraft(state, draft, 'not-a-date')
  assert.equal(badDate.ok, false)
  assert.match(badDate.error, /日期/)
  assert.deepEqual(sb, before)
})

test('precheckAchievementDraft：合法草稿通过且不修改状态；核心错误可见', () => {
  const sb = fresh()
  const state = wrap(sb)
  const before = clone(sb)
  const draft = achDraftOf(sb)
  assert.deepEqual(precheckAchievementDraft(state, draft), {ok: true})
  assert.deepEqual(sb, before)

  const badName = clone(draft)
  badName[0].name = '  '
  const invalid = precheckAchievementDraft(state, badName)
  assert.equal(invalid.ok, false)
  // 核心的原始错误文案优先返回
  assert.match(invalid.error, /成就名称不能为空/)
  assert.match(invalid.error, /40/)

  // 本地不拦非法 id，核心会拒绝；错误原样返回
  const badId = clone(draft)
  badId[0].id = 'bad id!'
  const coreError = precheckAchievementDraft(state, badId)
  assert.equal(coreError.ok, false)
  assert.match(coreError.error, /id/)
  assert.deepEqual(sb, before)

  assert.equal(precheckAchievementDraft({}, draft).ok, false)
})

// ---------------------------------------------------------------------------
// 真正保存：包装核心 saveTaskConfig / saveAchievements / restoreDefaults
// ---------------------------------------------------------------------------

test('applyTaskDraft 今日生效 + 保留已完成：已完成任务与原快照保留，只补齐未完成槽位', () => {
  const sb = fresh()
  const done = sb.daily.tasks[0]
  assert.equal(completeTask(sb, done.id, {date: D1, now: NOW}).ok, true)
  const oldDoneName = done.name
  const draft = taskDraftOf(sb)
  draft.tasks[0].name = '改过名字的任务'
  draft.tasks[1].name = '改过名字的固定任务'
  draft.fixedTaskIds = [draft.tasks[1].id]

  const result = applyTaskDraft(wrap(sb), draft, {date: D1, apply: 'today', resetCompleted: false, rng: () => 0})
  assert.equal(result.ok, true)
  assert.equal(result.apply, 'today')
  assert.equal(result.pending, false)
  assert.equal(sb.pending, null)
  assert.equal(sb.daily.tasks.length, 3)
  // 已完成任务原位保留，名称仍是旧快照，完成状态与已发星光不变
  assert.equal(sb.daily.tasks[0].id, done.id)
  assert.equal(sb.daily.tasks[0].name, oldDoneName)
  assert.equal(sb.daily.tasks[0].done, true)
  assert.equal(sb.balance, done.reward)
  assert.equal(sb.ledger.length, 1)
  // 新配置已生效
  assert.equal(sb.config.tasks[0].name, '改过名字的任务')
  assert.equal(sb.config.fixedTaskIds[0], draft.tasks[1].id)
  // 未完成槽位按新配置补齐（固定任务优先），且没有重复已完成任务
  const rest = sb.daily.tasks.slice(1)
  assert.equal(rest.length, 2)
  assert.ok(rest.every(task => task.done === false))
  assert.ok(rest.some(task => task.id === draft.tasks[1].id), '固定任务应补齐进今天未完成槽位')
  assert.ok(sb.daily.tasks.every(task => task.id !== done.id || task === sb.daily.tasks[0]))
  assert.doesNotThrow(() => validateStarBank(sb))
})

test('applyTaskDraft 今日生效 + 重置已完成：全部未完成、已发星光保留、可再次完成', () => {
  const sb = fresh()
  const done = sb.daily.tasks[0]
  assert.equal(completeTask(sb, done.id, {date: D1, now: NOW}).ok, true)
  const draft = taskDraftOf(sb)
  draft.fixedTaskIds = [draft.tasks[2].id]
  const result = applyTaskDraft(wrap(sb), draft, {date: D1, apply: 'today', resetCompleted: true, rng: () => 0})
  assert.equal(result.ok, true)
  assert.equal(result.apply, 'today')
  assert.equal(sb.daily.tasks.every(task => task.done === false), true)
  assert.equal(sb.daily.tasks.every(task => task.doneAt === null), true)
  assert.equal(sb.balance, done.reward, '已发星光保留')
  assert.equal(sb.ledger.length, 1)
  assert.equal(sb.daily.tasks[0].id, draft.fixedTaskIds[0], '重置后按新配置从固定任务开始生成')
  assert.equal(sb.pending, null)
  // 重置后可以再次完成同一任务并再次获得星光
  const again = completeTask(sb, sb.daily.tasks[0].id, {date: D1, now: NOW + 1000})
  assert.equal(again.ok, true)
  assert.equal(sb.balance, done.reward + sb.daily.tasks[0].reward)
  assert.equal(sb.ledger.length, 2)
  assert.doesNotThrow(() => validateStarBank(sb))
})

test('applyTaskDraft 次日生效：今天任务不变，写入 pending，跨天由 ensureDay 应用', () => {
  const sb = fresh()
  assert.equal(completeTask(sb, sb.daily.tasks[0].id, {date: D1, now: NOW}).ok, true)
  const dailyBefore = clone(sb.daily)
  const configBefore = clone(sb.config)
  const draft = taskDraftOf(sb)
  draft.tasks[0].name = '明天才生效的名字'
  draft.fixedTaskIds = [draft.tasks[3].id]

  const result = applyTaskDraft(wrap(sb), draft, {date: D1, apply: 'next', resetCompleted: true, rng: () => 0})
  assert.equal(result.ok, true)
  assert.equal(result.apply, 'next')
  assert.equal(result.pending, true)
  assert.equal(result.savedOn, D1)
  assert.deepEqual(sb.daily, dailyBefore, '次日生效不能改动今天的任务/完成状态')
  assert.deepEqual(sb.config.tasks, configBefore.tasks, '生效前当前配置保持原样')
  assert.equal(sb.pending.savedOn, D1)
  assert.equal(sb.pending.tasks[0].name, '明天才生效的名字')
  assert.deepEqual(sb.pending.fixedTaskIds, [draft.tasks[3].id])
  assert.doesNotThrow(() => validateStarBank(sb))

  // 同一天再次 ensureDay 不应应用 pending
  assert.equal(ensureDay(sb, D1, {rng: () => 0}).appliedPending, false)
  assert.equal(sb.pending.savedOn, D1)

  // 跨天后 ensureDay 应用 pending 并生成新一天任务
  const next = ensureDay(sb, D2, {rng: () => 0})
  assert.equal(next.ok, true)
  assert.equal(next.appliedPending, true)
  assert.equal(sb.pending, null)
  assert.equal(sb.config.tasks[0].name, '明天才生效的名字')
  assert.deepEqual(sb.config.fixedTaskIds, [draft.tasks[3].id])
  assert.equal(sb.daily.date, D2)
  assert.equal(sb.daily.tasks.length, 3)
  assert.equal(sb.daily.tasks.every(task => task.done === false), true)
  assert.equal(sb.daily.tasks[0].id, draft.tasks[3].id, '固定任务优先进入次日任务')
  assert.doesNotThrow(() => validateStarBank(sb))
})

test('applyTaskDraft 失败时返回核心错误且不改状态', () => {
  const sb = fresh()
  const state = wrap(sb)
  const draft = taskDraftOf(sb)
  for (const task of draft.tasks) task.enabled = task.id === draft.tasks[0].id || task.id === draft.tasks[1].id
  forbidden(sb, () => applyTaskDraft(state, draft, {date: D1, apply: 'today', rng: () => 0}), /至少需要保留 3 个启用/)

  const badDate = taskDraftOf(sb)
  forbidden(sb, () => applyTaskDraft(state, badDate, {date: 'bad', apply: 'today', rng: () => 0}), /日期/)

  assert.equal(applyTaskDraft({}, badDate, {date: D1}).ok, false)
  // 真实核心语义：apply 只能是 today / next
  forbidden(sb, () => applyTaskDraft(state, taskDraftOf(sb), {date: D1, apply: 'later', rng: () => 0}), /today/)
})

test('applyAchievements：立即保存，同一条成就进度保留，删除的定义丢弃，新增从 0 开始', () => {
  const sb = fresh()
  // 默认池：challenge_pool_mt0xrd3b(streak 7)、ach_1(streak 3)、ach_2(single)、ach_3(single)。
  // 先推进同一条连续成就，再调整它的名字/奖励/目标。
  const progressId = 'ach_1'
  const advanced = confirmAchievement(sb, progressId, {date: D1, now: NOW})
  assert.equal(advanced.ok, true)
  assert.equal(advanced.progress, 1)
  assert.equal(advanced.completed, false)
  const recordBefore = clone(sb.achievements[progressId])
  assert.equal(recordBefore.lastConfirmDate, D1)
  const removedId = 'ach_3'
  assert.ok(sb.achievements[removedId])

  const draft = achDraftOf(sb)
  const target = draft.find(item => item.id === progressId)
  target.name = '换了个名字的连续成就'
  target.reward = 12
  target.target = 4
  const custom = {
    id: 'ach_custom_1', name: '自定义新成就', desc: '每天确认一次', stars: 2, target: 2, reward: 6,
    repeatable: true, enabled: true, type: 'progress'
  }
  draft.push(custom)
  const trimmed = draft.filter(item => item.id !== removedId)

  const before = clone(sb)
  const result = applyAchievements(wrap(sb), trimmed)
  assert.equal(result.ok, true)
  assert.equal(sb.config.achievements.length, trimmed.length)
  const saved = sb.config.achievements.find(item => item.id === progressId)
  assert.equal(saved.name, '换了个名字的连续成就')
  assert.equal(saved.reward, 12)
  assert.equal(saved.target, 4)
  assert.equal(saved.order, trimmed.findIndex(item => item.id === progressId))
  // 继续编辑同一条（同 id）：进度 / 完成次数 / 连续确认日期保留（目标变大时进度仍保留）
  assert.equal(sb.achievements[progressId].progress, recordBefore.progress)
  assert.equal(sb.achievements[progressId].completed, recordBefore.completed)
  assert.equal(sb.achievements[progressId].completedCount, recordBefore.completedCount)
  assert.equal(sb.achievements[progressId].lastConfirmDate, recordBefore.lastConfirmDate)
  // 被删除定义的进度记录丢弃；新增定义从 0 开始
  assert.equal(Object.hasOwn(sb.achievements, removedId), false)
  assert.deepEqual(sb.achievements.ach_custom_1, {progress: 0, completed: false, completedCount: 0, lastConfirmDate: ''})
  assert.equal(sb.balance, before.balance, '保存成就配置本身不发星光')
  assert.deepEqual(sb.ledger, before.ledger)
  assert.doesNotThrow(() => validateStarBank(sb))
})

test('applyAchievements：失败返回核心错误且不改状态', () => {
  const sb = fresh()
  const state = wrap(sb)
  const draft = achDraftOf(sb)
  draft[0].stars = 9
  // applyAchievements 直接调用核心，核心错误原样带回（界面在保存前还会先跑 validateAchievementDraft 给出带序号的提示）
  forbidden(sb, () => applyAchievements(state, draft), /星级/)

  const badId = achDraftOf(sb)
  badId[0].id = 'bad id!'
  forbidden(sb, () => applyAchievements(state, badId), /id/)
  assert.equal(applyAchievements({}, achDraftOf(sb)).ok, false)
})

test('applyRestoreDefaults 今日生效：恢复默认任务/成就，余额与流水保留，同一条成就进度保留', () => {
  const sb = fresh()
  // 造一点星光、流水与自定义配置
  const done = sb.daily.tasks[0]
  assert.equal(completeTask(sb, done.id, {date: D1, now: NOW}).ok, true)
  assert.equal(confirmAchievement(sb, 'ach_1', {date: D1, now: NOW + 10}).ok, true)

  const customTasks = taskDraftOf(sb)
  customTasks.tasks[0].name = '自定义任务名'
  customTasks.fixedTaskIds = [customTasks.tasks[1].id]
  assert.equal(saveTaskConfig(sb, {tasks: customTasks.tasks, fixedTaskIds: customTasks.fixedTaskIds}, {date: D1, apply: 'today', rng: () => 0}).ok, true)

  const customAch = achDraftOf(sb)
  customAch[0].name = '自定义成就名'
  customAch.push({id: 'ach_custom', name: '临时成就', desc: '', stars: 1, target: 1, reward: 1, repeatable: false, enabled: true, type: 'single'})
  const removedId = 'ach_3'
  assert.equal(saveAchievements(sb, customAch.filter(item => item.id !== removedId)).ok, true)

  const balanceBefore = sb.balance
  const ledgerBefore = clone(sb.ledger)
  const progressBefore = clone(sb.achievements.ach_1)

  const result = applyRestoreDefaults(wrap(sb), {date: D1, apply: 'today', resetCompleted: false, rng: () => 0})
  assert.equal(result.ok, true)
  assert.equal(result.apply, 'today')
  assert.equal(result.pending, false)
  assert.deepEqual(JSON.parse(JSON.stringify(sb.config.tasks)), JSON.parse(JSON.stringify(STAR_BANK_DEFAULTS.tasks)))
  assert.deepEqual(sb.config.fixedTaskIds, [])
  assert.equal(sb.config.achievements.length, STAR_BANK_DEFAULTS.achievements.length)
  assert.equal(sb.config.achievements[0].name, STAR_BANK_DEFAULTS.achievements[0].name)
  assert.equal(sb.balance, balanceBefore, '余额保留')
  assert.deepEqual(sb.ledger, ledgerBefore, '流水保留')
  // 同一条（同 id）成就进度保留；被删掉的默认成就重建后从 0 开始；自定义成就记录丢弃
  assert.equal(sb.achievements.ach_1.progress, progressBefore.progress)
  assert.equal(sb.achievements.ach_1.completedCount, progressBefore.completedCount)
  assert.equal(sb.achievements.ach_1.lastConfirmDate, progressBefore.lastConfirmDate)
  assert.equal(Object.hasOwn(sb.achievements, 'ach_custom'), false)
  assert.equal(Object.hasOwn(sb.achievements, removedId), true, '默认方案里的同一条成就重新建立记录')
  assert.deepEqual(sb.achievements[removedId], {progress: 0, completed: false, completedCount: 0, lastConfirmDate: ''})
  assert.doesNotThrow(() => validateStarBank(sb))
})

test('applyRestoreDefaults 次日生效：今天任务不变，成就立即恢复默认，次日应用默认任务池', () => {
  const sb = fresh()
  const customTasks = taskDraftOf(sb)
  customTasks.tasks[0].name = '自定义任务名'
  customTasks.fixedTaskIds = [customTasks.tasks[1].id]
  assert.equal(saveTaskConfig(sb, {tasks: customTasks.tasks, fixedTaskIds: customTasks.fixedTaskIds}, {date: D1, apply: 'today', rng: () => 0}).ok, true)
  const customAch = achDraftOf(sb)
  customAch[0].name = '自定义成就名'
  assert.equal(saveAchievements(sb, customAch).ok, true)
  const dailyBefore = clone(sb.daily)

  const result = applyRestoreDefaults(wrap(sb), {date: D1, apply: 'next', resetCompleted: false, rng: () => 0})
  assert.equal(result.ok, true)
  assert.equal(result.apply, 'next')
  assert.equal(result.pending, true)
  assert.deepEqual(sb.daily, dailyBefore, '今天任务不变')
  assert.equal(sb.config.tasks[0].name, '自定义任务名', '当前任务池配置在明天前不变')
  assert.equal(sb.pending.savedOn, D1)
  assert.equal(sb.pending.tasks[0].name, STAR_BANK_DEFAULTS.tasks[0].name)
  assert.equal(sb.config.achievements[0].name, STAR_BANK_DEFAULTS.achievements[0].name, '成就立即恢复默认')
  assert.doesNotThrow(() => validateStarBank(sb))

  const next = ensureDay(sb, D2, {rng: () => 0})
  assert.equal(next.appliedPending, true)
  assert.equal(sb.pending, null)
  assert.equal(sb.config.tasks[0].name, STAR_BANK_DEFAULTS.tasks[0].name)
  assert.equal(sb.daily.date, D2)
  assert.equal(sb.daily.tasks.every(task => task.done === false), true)
  assert.doesNotThrow(() => validateStarBank(sb))
})

test('applyRestoreDefaults 校验失败时不改状态（非法日期 / 状态缺失）', () => {
  const sb = fresh()
  forbidden(sb, () => applyRestoreDefaults(wrap(sb), {date: 'bad', rng: () => 0}), /日期/)
  assert.equal(applyRestoreDefaults({}, {date: D1}).ok, false)
})

// ---------------------------------------------------------------------------
// 今日已完成 / 流水 / 时间格式化
// ---------------------------------------------------------------------------

test('completedTasksFor：只认 sb.daily 当天快照中 done 的任务', () => {
  const sb = fresh()
  const state = wrap(sb)
  assert.deepEqual(completedTasksFor(state, D1), [])
  assert.equal(completeTask(sb, sb.daily.tasks[1].id, {date: D1, now: NOW}).ok, true)
  const list = completedTasksFor(state, D1)
  assert.equal(list.length, 1)
  assert.deepEqual(list[0], {id: sb.daily.tasks[1].id, name: sb.daily.tasks[1].name, reward: sb.daily.tasks[1].reward})
  // 日期不匹配（跨天后的旧快照）不能算作今天已完成
  assert.deepEqual(completedTasksFor(state, D2), [])
  // 可注入“今天是”日期
  assert.equal(completedTasksFor(state, sb.daily.date).length, 1)
  assert.deepEqual(completedTasksFor({}, D1), [])
  assert.deepEqual(completedTasksFor(null), [])
})

test('ledgerSourceLabel / LEDGER_SOURCE_LABELS：流水来源中文标签（含手动调整）', () => {
  assert.deepEqual(LEDGER_SOURCE_LABELS, {task: '任务奖励', achievement: '成就奖励', redeem: '兑换游玩', gm: '历史调整', manual: '手动调整'})
  assert.equal(ledgerSourceLabel({source: 'task'}), '任务奖励')
  assert.equal(ledgerSourceLabel({source: 'achievement'}), '成就奖励')
  assert.equal(ledgerSourceLabel({source: 'redeem'}), '兑换游玩')
  assert.equal(ledgerSourceLabel({source: 'gm'}), '历史调整')
  assert.equal(ledgerSourceLabel({source: 'manual'}), '手动调整')
  assert.equal(ledgerSourceLabel({source: 'unknown'}), '星光变动')
  assert.equal(ledgerSourceLabel(null), '星光变动')
})

test('formatLedgerTime：本地时间 YYYY-MM-DD HH:mm；无效时间返回空字符串', () => {
  const at = new Date(2026, 11, 18, 9, 5, 30).getTime()
  assert.equal(formatLedgerTime(at), '2026-12-18 09:05')
  const at2 = new Date(2027, 0, 2, 23, 59).getTime()
  assert.equal(formatLedgerTime(at2), '2027-01-02 23:59')
  assert.equal(formatLedgerTime('not-a-time'), '')
  assert.equal(formatLedgerTime(undefined), '')
})

test('listLedger 与展示顺序：最新流水在前（界面按此渲染）', () => {
  const sb = fresh()
  assert.equal(completeTask(sb, sb.daily.tasks[0].id, {date: D1, now: NOW}).ok, true)
  assert.equal(completeTask(sb, sb.daily.tasks[1].id, {date: D1, now: NOW + 100}).ok, true)
  const ledger = listLedger(sb)
  assert.equal(ledger.length, 2)
  assert.ok(ledger[0].at > ledger[1].at)
  assert.equal(ledgerSourceLabel(ledger[0]), '任务奖励')
})

// ---------------------------------------------------------------------------
// 奖励上限 1–100 / 手动增减星光（仅家长后台设置）
// ---------------------------------------------------------------------------

test('奖励上限 1–100：表单、整份草稿与核心预检一致拒绝 101', () => {
  assert.equal(REWARD_MAX, 100)
  assert.equal(MANUAL_ADJUST_MIN, 1)
  assert.equal(MANUAL_ADJUST_MAX, 100)
  assert.equal(MANUAL_ADJUST_MAX, CORE_MANUAL_ADJUST_MAX)
  assert.equal(MANUAL_REASON_MAX, 100)
  assert.equal(MANUAL_REASON_MAX, CORE_MANUAL_REASON_MAX)

  const sb = fresh()
  const draft = taskDraftOf(sb)
  draft.tasks[0].reward = 101
  assert.match(validateTaskDraft(draft), /1–100/)
  const taskPre = precheckTaskDraft(wrap(sb), draft, D1)
  assert.equal(taskPre.ok, false)
  assert.match(taskPre.error, /1–100/)

  const ach = achDraftOf(sb)
  ach[0].reward = 101
  assert.match(validateAchievementDraft(ach), /1–100/)
  const achPre = precheckAchievementDraft(wrap(sb), ach)
  assert.equal(achPre.ok, false)
  assert.match(achPre.error, /1–100/)

  // 恰好 100 合法；默认池的奖励都 ≤ 100
  draft.tasks[0].reward = 100
  ach[0].reward = 100
  assert.equal(validateTaskDraft(draft), '')
  assert.equal(validateAchievementDraft(ach), '')
  assert.ok(STAR_BANK_DEFAULTS.tasks.every(task => task.reward >= 1 && task.reward <= 100))
  assert.ok(STAR_BANK_DEFAULTS.achievements.every(item => item.reward >= 1 && item.reward <= 100))
})

test('validateManualForm：方向、数量 1–100 整数、原因必填 1–100 字', () => {
  assert.deepEqual(
    validateManualForm({direction: 'add', amount: '10', reason: '  今天主动整理书桌  '}),
    {ok: true, value: {direction: 'add', amount: 10, reason: '今天主动整理书桌'}}
  )
  assert.deepEqual(
    validateManualForm({direction: 'reduce', amount: 100, reason: '兑换时间'}).value,
    {direction: 'reduce', amount: 100, reason: '兑换时间'}
  )
  assert.equal(validateManualForm({direction: 'add', amount: 1, reason: '一'.repeat(100)}).ok, true)

  for (const direction of ['', 'later', undefined, null]) {
    const result = validateManualForm({direction, amount: 5, reason: 'x'})
    assert.equal(result.ok, false)
    assert.equal(result.field, 'direction')
  }
  for (const amount of [0, 101, -1, 1.5, '1.5', '', 'abc', null, undefined, NaN, Infinity]) {
    const result = validateManualForm({direction: 'add', amount, reason: 'x'})
    assert.equal(result.ok, false, '数量应拒绝 ' + String(amount))
    assert.equal(result.field, 'amount')
  }
  for (const reason of ['', '   ', undefined, null, 5, '一'.repeat(101)]) {
    const result = validateManualForm({direction: 'add', amount: 5, reason})
    assert.equal(result.ok, false, '原因应拒绝 ' + String(reason))
    assert.equal(result.field, 'reason')
  }
})

test('applyManualAdjust：增加/减少写入 manual 流水（title + 原因），余额正确且校验通过', () => {
  const sb = fresh()
  const state = wrap(sb)
  // 先有一条旧流水（任务奖励，无 title），确认旧流水不受影响
  assert.equal(completeTask(sb, sb.daily.tasks[0].id, {date: D1, now: NOW}).ok, true)
  const startBalance = sb.balance
  assert.equal(sb.ledger.length, 1)

  const added = applyManualAdjust(state, {direction: 'add', amount: 10, reason: '  今天主动整理书桌  ', date: D1, now: NOW + 1000})
  assert.equal(added.ok, true)
  assert.equal(added.balance, startBalance + 10)
  assert.equal(sb.balance, startBalance + 10)
  assert.deepEqual({
    source: added.entry.source, type: added.entry.type, amount: added.entry.amount,
    title: added.entry.title, note: added.entry.note, balanceAfter: added.entry.balanceAfter,
    date: added.entry.date, at: added.entry.at
  }, {
    source: 'manual', type: 'earn', amount: 10,
    title: '手动增加星光', note: '今天主动整理书桌', balanceAfter: startBalance + 10,
    date: D1, at: NOW + 1000
  })
  assert.equal(ledgerSourceLabel(added.entry), '手动调整')
  assert.equal(sb.ledger.length, 2)
  assert.doesNotThrow(() => validateStarBank(sb))

  const reduced = applyManualAdjust(state, {direction: 'reduce', amount: 5, reason: '兑换了额外时间', date: D1, now: NOW + 2000})
  assert.equal(reduced.ok, true)
  assert.equal(sb.balance, startBalance + 5)
  assert.deepEqual({
    source: reduced.entry.source, type: reduced.entry.type, amount: reduced.entry.amount,
    title: reduced.entry.title, note: reduced.entry.note, balanceAfter: reduced.entry.balanceAfter
  }, {source: 'manual', type: 'spend', amount: -5, title: '手动减少星光', note: '兑换了额外时间', balanceAfter: startBalance + 5})

  const ledger = listLedger(sb)
  assert.equal(ledger.length, 3)
  assert.equal(ledger[0].title, '手动减少星光')
  assert.equal(ledger[0].note, '兑换了额外时间')
  assert.equal(ledger[1].title, '手动增加星光')
  assert.equal(ledger[1].note, '今天主动整理书桌')
  // 旧流水照常：来源 task、没有 title
  assert.equal(ledger[2].source, 'task')
  assert.equal(ledger[2].title, undefined)
  assert.doesNotThrow(() => validateStarBank(sb))
})

test('applyManualAdjust：非法数量/空原因/余额不足失败且不改余额、不改流水', () => {
  const sb = fresh()
  assert.equal(applyManualAdjust(wrap(sb), {direction: 'add', amount: 5, reason: '先加 5', date: D1, now: NOW}).ok, true)
  const before = clone(sb)
  const cases = [
    [{direction: 'add', amount: 0, reason: 'x'}, /1–100/],
    [{direction: 'add', amount: 101, reason: 'x'}, /1–100/],
    [{direction: 'add', amount: -5, reason: 'x'}, /1–100/],
    [{direction: 'add', amount: 5, reason: '   '}, /原因/],
    [{direction: 'add', amount: 5, reason: '一'.repeat(101)}, /100/],
    [{direction: 'reduce', amount: 6, reason: '余额不够'}, /余额不足/],
    [{direction: 'reduce', amount: 100, reason: '余额不够'}, /余额不足/]
  ]
  for (const [input, pattern] of cases) {
    const result = applyManualAdjust(wrap(sb), {...input, date: D1, now: NOW + 1})
    assert.equal(result.ok, false)
    assert.match(result.error, pattern)
    assert.equal(sb.balance, before.balance)
    assert.equal(sb.ledger.length, before.ledger.length)
    assert.equal(sb.ledgerSeq, before.ledgerSeq)
    assert.deepEqual(sb, before, '失败不能改余额/流水/序号')
  }

  // 非法日期也由核心拒绝且不改状态
  forbidden(sb, () => applyManualAdjust(wrap(sb), {direction: 'add', amount: 1, reason: 'x', date: 'bad', now: NOW}), /日期/)
  assert.equal(applyManualAdjust({}, {direction: 'add', amount: 1, reason: 'x', date: D1}).ok, false)

  // 边界：恰好把余额减到 0 合法
  const all = applyManualAdjust(wrap(sb), {direction: 'reduce', amount: 5, reason: '全部减完', date: D1, now: NOW + 2})
  assert.equal(all.ok, true)
  assert.equal(sb.balance, 0)
  assert.equal(all.entry.amount, -5)
  assert.equal(all.entry.title, '手动减少星光')
  assert.equal(all.entry.balanceAfter, 0)
  assert.doesNotThrow(() => validateStarBank(sb))
})

// ---------------------------------------------------------------------------
// 静态约束：不使用 prompt / confirm / 原生 select / 外部资源，确实调用核心与 today()
// ---------------------------------------------------------------------------

test('组件源码约束：原生 dialog + 核心 API + today()，不使用 prompt/confirm/select/外链', () => {
  const source = readFileSync(new URL('../src/starBankSettings.js', import.meta.url), 'utf8')
  assert.ok(source.includes("from './starBank.js'"))
  assert.ok(source.includes("from './game.js'"))
  assert.ok(source.includes('today()'))
  for (const fn of ['saveTaskConfig', 'saveAchievements', 'restoreDefaults', 'manualAdjustStars', 'listLedger', 'taskConfigForEditing', 'nextStarBankId']) {
    assert.ok(source.includes(fn + '('), '应调用核心函数 ' + fn)
  }
  assert.ok(source.includes('applyManualAdjust'))
  assert.ok(source.includes('validateManualForm'))
  assert.ok(source.includes('createStarBankSettings'))
  assert.ok(source.includes('showModal()'), '使用原生 dialog.showModal()')
  assert.ok(source.includes('document.createElement(\'dialog\')'))
  assert.ok(source.includes('role="alert"'), '错误区域使用 role=alert')
  assert.ok(source.includes('applyTaskDraft'))
  assert.ok(source.includes('applyRestoreDefaults'))

  // 不用浏览器 prompt / confirm / alert，也不用原生 select 或外链资源
  assert.equal(/\b(?:window\.)?(?:prompt|confirm|alert)\s*\(/.test(source), false)
  assert.equal(/<select\b/i.test(source), false)
  assert.equal(/https?:\/\//i.test(source), false)
  assert.equal(/url\s*\(\s*['"]?https?:/i.test(source), false)

  // 两阶段确认：今日生效时再问是否重置已完成
  assert.ok(source.includes('今日生效'))
  assert.ok(source.includes('次日生效'))
  assert.ok(source.includes('保留已完成任务'))
  assert.ok(source.includes('重置已完成任务'))
  assert.ok(source.includes('resetCompleted'))
})

test('样式源码约束：带作用域、44px 触控目标、减少动效与无外部资源', () => {
  const css = readFileSync(new URL('../src/starBankSettings.css', import.meta.url), 'utf8')
  assert.ok(css.includes('.star-bank-dialog'))
  assert.ok(css.includes('min-height: 44px'))
  assert.ok(css.includes('@media (prefers-reduced-motion: reduce)'))
  assert.ok(css.includes('--sb-'))
  assert.equal(/@import\b/i.test(css), false)
  assert.equal(/@font-face\b/i.test(css), false)
  assert.equal(/url\s*\(/i.test(css), false)
})

test('独立保存：无跨池未保存警告；成功后保留页签并用面板内提示；关闭仍提醒', () => {
  const source = readFileSync(new URL('../src/starBankSettings.js', import.meta.url), 'utf8')
  // 删除旧的两处跨池提示（保存一边不再以“关闭并丢失另一边”警告）
  assert.equal(source.includes('成就配置还有未保存的修改'), false)
  assert.equal(source.includes('任务池还有未保存的修改'), false)
  assert.equal(source.includes('保存成就并关闭'), false)
  assert.equal(source.includes('继续保存任务'), false)
  // 保存成功分流：任务只刷新任务草稿，成就只刷新成就草稿；不再走关闭的 finishAfterSave
  assert.equal(source.includes('finishAfterSave'), false)
  assert.ok(source.includes('function afterTaskSaved('))
  assert.ok(source.includes('function afterAchievementsSaved('))
  assert.ok(source.includes('refreshTaskDraft(sb)'))
  assert.ok(source.includes('refreshAchDraft(sb)'))
  assert.ok(source.includes('afterTaskSaved(text)'))
  assert.ok(source.includes('afterAchievementsSaved(\'成就配置已保存，立即生效\')'))
  // 面板内可见成功反馈 + 焦点
  assert.ok(source.includes('data-sb-success'))
  assert.ok(source.includes('role="status"'))
  assert.ok(source.includes('class="sb-success"'))
  assert.ok(source.includes('focusSuccess()'))
  // 关闭时若有任一边未保存仍会确认
  assert.ok(source.includes('if (hasUnsaved())'))
  assert.ok(source.includes('放弃未保存的修改？'))
  // 恢复默认仍同时影响两池并保留提醒
  assert.ok(source.includes('恢复默认会同时重置任务池与成就配置'))
  assert.ok(source.includes('恢复默认会丢弃未保存的修改'))
})

test('文案与图标：删掉重建直白说明、无 id 技术词；成就页签用 medal；全部更名星光时间银行', () => {
  const source = readFileSync(new URL('../src/starBankSettings.js', import.meta.url), 'utf8')
  const css = readFileSync(new URL('../src/starBankSettings.css', import.meta.url), 'utf8')
  // 直白说法，不再解释“同 id”
  assert.equal(source.includes('同 id'), false)
  assert.ok(source.includes('继续编辑同一条星光成就'))
  assert.ok(source.includes('删掉重建就算新的一条，进度从 0 开始'))
  assert.ok(source.includes('删掉后重新新增，就算名字一样，也算一条新任务'))
  // 成就配置页签与成就空状态使用小奖章图标
  assert.ok(source.includes("tabButton('achievements', 'medal', '成就配置')"))
  assert.ok(source.includes("icon('medal') + '<strong>还没有配置成就</strong>"))
  // 全部更名：用户可见“星光银行”已全部改为“星光时间银行”，且没有重复的“时间时间”
  for (const text of [source, css]) {
    assert.equal(text.includes('星光银行'), false)
    assert.equal(text.includes('星光时间时间银行'), false)
    assert.ok(text.includes('星光时间银行'))
  }
  assert.ok(source.includes('家长后台 · 星光时间银行'))
  assert.ok(source.includes('星光时间银行设置'))
  // 奖励提示 1–100；不残留旧上限 9999
  assert.equal(source.includes('9999'), false)
  assert.ok(source.includes('星光值需要是 1–100 的整数'))
  assert.ok(source.includes('奖励星光需要是 1–100 的整数'))
  // 手动增减只在设置流水页：按钮/表单/核心调用/标题展示
  assert.ok(source.includes('data-sb-act="manual-open"'))
  assert.ok(source.includes('data-sb-manual-form'))
  assert.ok(source.includes('手动增加星光'))
  assert.ok(source.includes('手动减少星光'))
  assert.ok(source.includes('applyManualAdjust(state'))
  assert.ok(source.includes('entry.title'))
  assert.ok(css.includes('.sb-manual'))
  assert.ok(css.includes('.sb-manual-form'))
  // 任务勾选与星光值输入框顶部对齐的布局钩子（实测另由浏览器 e2e 验证）
  assert.ok(source.includes('sb-form-grid sb-task-grid'))
  assert.ok(source.includes('sb-enable-cell'))
  assert.ok(css.includes('.sb-enable-cell'))
  assert.ok(css.includes('padding-top: calc(1.4em * .82 + 5px - 10px)'))
  assert.ok(css.includes('.sb-form-grid.sb-task-grid'))
})
