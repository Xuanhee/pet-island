import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {
  createStarBank, saveAchievements, completeTask, confirmAchievement,
  redeemStars, manualAdjustStars, listAchievements, listLedger, REDEEM_OPTIONS
} from '../src/starBank.js'
import {nameOf} from '../src/profile.js'
import {
  STAR_BANK_SECTIONS, STAR_BANK_TABS, normalizeStarBankSection,
  STAR_BANK_WELCOME, STAR_TASKS_INTRO, STAR_ACHIEVEMENTS_INTRO,
  taskSpeech, achievementSpeech,
  starTaskList, starTasksView, starTaskLockView, starBankView, exchangeChoices
} from '../src/starBankView.js'

const D1 = '2026-12-18'
const D2 = '2026-12-19'
const D3 = '2026-12-20'

const fresh = (date = D1) => createStarBank({date, rng: () => 0})
const player = (sb, name = '小星') => ({profile: {name}, starBank: sb})

// 便捷的本地时间戳：at('2026-12-18', 9, 5)。
const at = (date, hour = 9, minute = 0) => {
  const [year, month, day] = date.split('-').map(Number)
  return new Date(year, month - 1, day, hour, minute).getTime()
}

function buttonHtml(html, act) {
  const marker = 'data-act="' + act + '"'
  const index = html.indexOf(marker)
  if (index < 0) return ''
  const start = html.lastIndexOf('<button', index)
  const end = html.indexOf('</button>', index)
  return start >= 0 && end >= 0 ? html.slice(start, end + '</button>'.length) : ''
}

// 页面里同一动作唯一时直接取整颗按钮（含内容），方便断言占位文案 / 图标。
const buttonTag = buttonHtml

function attr(tag, name) {
  const match = new RegExp('\\s' + name + '="([^"]*)"').exec(tag)
  return match ? match[1] : ''
}

const isDisabled = tag => /\sdisabled(?:\s|>)/.test(tag)

function cardOf(html, id) {
  const marker = 'data-achievement-id="' + id + '"'
  const index = html.indexOf(marker)
  if (index < 0) return ''
  const start = html.lastIndexOf('<article', index)
  const end = html.indexOf('</article>', index)
  return start >= 0 && end >= 0 ? html.slice(start, end + '</article>'.length) : ''
}

function redeemTags(html) {
  return [...html.matchAll(/<button[^>]*data-act="(starRedeem:\d+)"/g)].map(match => buttonTag(html, match[1]))
}

function ledgerRowOf(html, id) {
  const marker = 'data-ledger-id="' + id + '"'
  const index = html.indexOf(marker)
  if (index < 0) return ''
  const start = html.lastIndexOf('<li', index)
  const end = html.indexOf('</li>', index)
  return start >= 0 && end >= 0 ? html.slice(start, end + '</li>'.length) : ''
}

// icon() 每次调用会生成新的 pawN- 渐变 id，比较两次渲染结果前先抹平 id 差异。
const signature = html => html.replace(/paw\d+-/g, 'paw-')

function checkRead(read) {
  assert.equal(typeof read, 'string', 'read 应为字符串')
  assert.ok(read.trim().length > 0, 'read 不应为空')
  assert.doesNotMatch(read, /<[^>]*>|undefined|null|NaN/, 'read 应为可直接朗读的纯文本：' + read)
}

// ---------------------------------------------------------------------------
// 导出约定 / section 归一
// ---------------------------------------------------------------------------

test('exports sections and tabs and normalizes entry aliases without throwing', () => {
  assert.deepEqual([...STAR_BANK_SECTIONS], ['tasks', 'ach-all', 'ach-todo', 'ach-done', 'exchange', 'ledger'])
  assert.deepEqual(STAR_BANK_TABS.map(tab => [tab.label, tab.action]), [
    ['今日任务', 'starBank:tasks'],
    ['星光成就', 'starBank:ach-all'],
    ['兑换时间', 'starBank:exchange'],
    ['星光流水', 'starBank:ledger']
  ])
  // 星光成就统一用小奖章 medal；其它页签图标不变。
  assert.deepEqual(STAR_BANK_TABS.map(tab => tab.icon), ['star', 'medal', 'clock', 'book'])
  assert.equal(normalizeStarBankSection(undefined), 'tasks')
  assert.equal(normalizeStarBankSection(''), 'tasks')
  assert.equal(normalizeStarBankSection('owl'), 'tasks')
  assert.equal(normalizeStarBankSection('achievements'), 'ach-all')
  assert.equal(normalizeStarBankSection('todo'), 'ach-todo')
  assert.equal(normalizeStarBankSection('done'), 'ach-done')
  assert.equal(normalizeStarBankSection('redeem'), 'exchange')
  assert.equal(normalizeStarBankSection('history'), 'ledger')
  assert.equal(normalizeStarBankSection('bogus'), 'tasks')
  for (const value of [null, 42, {}, [], '  ACH-ALL  ']) {
    assert.ok(STAR_BANK_SECTIONS.includes(normalizeStarBankSection(value)), 'normalized: ' + String(value))
  }
  assert.equal(normalizeStarBankSection('  ACH-ALL  '), 'ach-all')
})

test('every view tolerates a state without starBank (old / partial save)', () => {
  const old = {profile: {name: '小星'}}
  const tasks = starTasksView(old)
  assert.ok(tasks.html.includes('今天还没有星光任务'))
  checkRead(tasks.read)
  for (const section of STAR_BANK_SECTIONS) {
    const view = starBankView(old, section, null, D1)
    assert.match(view.html, /role="dialog"/)
    checkRead(view.read)
  }
  const lock = starTaskLockView(old, 'anything')
  assert.ok(lock.html.includes('data-lock-missing="true"'))
  assert.ok(!lock.html.includes('data-act="taskFinish:'))
  checkRead(lock.read)
})

// ---------------------------------------------------------------------------
// 今日星光任务弹窗
// ---------------------------------------------------------------------------

test('task popup shows name, desc, reward and status; both actions switch to a done seal', () => {
  const sb = fresh()
  const s = player(sb)
  const view = starTasksView(s)
  assert.match(view.html, /<section role="dialog" aria-modal="true" aria-label="今日星光任务"/)
  assert.ok(view.html.includes('今日星光任务'))
  assert.ok(view.html.includes('已完成 0 / 3'))
  assert.equal((view.html.match(/class="sb-task-card/g) || []).length, 3)
  assert.ok(signature(view.html).includes(signature(starTaskList(s))))

  for (const task of sb.daily.tasks) {
    assert.ok(view.html.includes('data-task-id="' + task.id + '"'), 'task id attr')
    assert.ok(view.html.includes(task.name), 'task name')
    assert.ok(view.html.includes(task.desc), 'task desc')
    assert.ok(view.html.includes('+ ' + task.reward + ' 星光') || view.html.includes('+' + task.reward + '</b> 星光'), 'reward tag')
    const start = buttonTag(view.html, 'taskStart:' + task.id)
    const finish = buttonTag(view.html, 'taskFinish:' + task.id)
    assert.ok(start, 'missing taskStart for ' + task.id)
    assert.ok(finish, 'missing taskFinish for ' + task.id)
    assert.ok(!isDisabled(start), 'taskStart should be enabled')
    assert.ok(!isDisabled(finish), 'taskFinish should be enabled')
    assert.equal(ariaLabelOf(start), '去完成：' + task.name)
    assert.equal(ariaLabelOf(finish), '已经做完：' + task.name + '，请家长确认')
    assert.match(buttonHtml(view.html, 'taskStart:' + task.id), /class="[^"]*sb-go/)
    assert.match(buttonHtml(view.html, 'taskFinish:' + task.id), /class="[^"]*sb-finish/)
  }
  assert.ok(!view.html.includes('已做完'))
  assert.ok(view.html.includes('data-act="starBank:tasks"'), 'link to bank')
  assert.ok(view.html.includes('data-act="starBank:ach-all"'), 'link to achievements')
  const achLink = buttonHtml(view.html, 'starBank:ach-all')
  assert.ok(achLink.includes('i-medal') && achLink.includes('看星光成就'), '看星光成就入口应使用小奖章')
  assert.ok(!achLink.includes('i-starwing'), '看星光成就入口不应再用蝴蝶')
  assert.ok(buttonHtml(view.html, 'starBank:tasks').includes('i-bank'))
  checkRead(view.read)
  assert.ok(view.read.includes('0 / 3'))
  for (const task of sb.daily.tasks) assert.ok(view.read.includes(task.name))

  // 完成一个：该任务不再有按钮，出现对勾 / 已做完；其余任务仍可操作。
  const first = sb.daily.tasks[0]
  const second = sb.daily.tasks[1]
  assert.equal(completeTask(sb, first.id, {date: D1, now: at(D1, 9, 5)}).ok, true)
  const one = starTasksView(s)
  assert.ok(!buttonTag(one.html, 'taskStart:' + first.id), 'done task must not offer taskStart')
  assert.ok(!buttonTag(one.html, 'taskFinish:' + first.id), 'done task must not offer taskFinish')
  assert.ok(buttonTag(one.html, 'taskStart:' + second.id), 'other task still offers taskStart')
  assert.ok(buttonTag(one.html, 'taskFinish:' + second.id), 'other task still offers taskFinish')
  assert.ok(one.html.includes('已做完'))
  assert.ok(one.html.includes('i-check'))
  assert.ok(one.html.includes('已完成 1 / 3'))
  assert.ok(one.html.includes('data-done="true"'))
  checkRead(one.read)
  assert.ok(one.read.includes('1 / 3'))
  assert.ok(one.read.includes('已做完'))

  // 全部完成：不再有开始/完成按钮，摘要与朗读都表示做完了。
  assert.equal(completeTask(sb, second.id, {date: D1, now: at(D1, 9, 6)}).ok, true)
  assert.equal(completeTask(sb, sb.daily.tasks[2].id, {date: D1, now: at(D1, 9, 7)}).ok, true)
  const all = starTasksView(s)
  assert.ok(!all.html.includes('data-act="taskStart:'))
  assert.ok(!all.html.includes('data-act="taskFinish:'))
  assert.equal((all.html.match(/data-done="true"/g) || []).length, 3)
  assert.ok(all.html.includes('已完成 3 / 3'))
  assert.ok(all.html.includes('都做完啦'))
  checkRead(all.read)
  assert.ok(all.read.includes('3 / 3'))
  assert.ok(all.read.includes('都做完啦'))
})

function ariaLabelOf(tag) {
  return attr(tag, 'aria-label')
}

test('task and achievement text is HTML-escaped in both content and aria-label', () => {
  const sb = fresh()
  const evilName = '<img src=x onerror="alert(1)"> & "quote"'
  sb.daily.tasks[0].name = evilName
  sb.daily.tasks[0].desc = '<script>alert(1)</script>'
  const s = player(sb)

  const view = starTasksView(s)
  assert.ok(!view.html.includes('<script>alert(1)</script>'))
  assert.ok(!view.html.includes('<img src=x'))
  assert.ok(view.html.includes('&lt;script&gt;alert(1)&lt;/script&gt;'))
  assert.ok(view.html.includes('&lt;img src=x onerror=&quot;alert(1)&quot;&gt; &amp; &quot;quote&quot;'))
  const startTag = buttonTag(view.html, 'taskStart:' + sb.daily.tasks[0].id)
  assert.ok(startTag.includes('aria-label="去完成：&lt;img src=x onerror=&quot;alert(1)&quot;&gt; &amp; &quot;quote&quot;"'))

  const lock = starTaskLockView(s, sb.daily.tasks[0].id)
  assert.ok(!lock.html.includes('<script>alert(1)</script>'))
  assert.ok(!lock.html.includes('<img src=x'))
  assert.ok(lock.html.includes('&lt;script&gt;alert(1)&lt;/script&gt;'))
  assert.ok(lock.read.includes(evilName), 'read 保留原文，不做 HTML 转义')
  assert.ok(lock.read.includes('<script>alert(1)</script>'))

  const saved = saveAchievements(sb, [
    {id: 'evil', name: '<b>成就</b>', desc: '<i>说明</i>', stars: 2, target: 1, reward: 5, repeatable: false, enabled: true, type: 'single'}
  ])
  assert.equal(saved.ok, true, saved.error)
  const ach = starBankView(s, 'ach-all', null, D1)
  assert.ok(ach.html.includes('&lt;b&gt;成就&lt;/b&gt;'))
  assert.ok(!ach.html.includes('<b>成就</b>'))
  assert.ok(ach.html.includes('&lt;i&gt;说明&lt;/i&gt;'))
  const confirmTag = buttonTag(ach.html, 'starAchieve:evil')
  assert.ok(confirmTag.includes('aria-label="确认完成：&lt;b&gt;成就&lt;/b&gt;"'))

  manualAdjustStars(sb, {direction: 'add', amount: 3, date: D1, now: at(D1, 9, 10), reason: '<b>奖励</b> & 备注'})
  const ledger = starBankView(s, 'ledger', null, D1)
  assert.ok(ledger.html.includes('&lt;b&gt;奖励&lt;/b&gt; &amp; 备注'))
  assert.ok(!ledger.html.includes('<b>奖励</b>'))
})

// ---------------------------------------------------------------------------
// 任务执行锁定页
// ---------------------------------------------------------------------------

test('task lock view cheers by nameOf(s), shows task info, and offers taskCancel / taskFinish / manual task speaker', () => {
  const sb = fresh()
  const s = player(sb, '小星')
  const task = sb.daily.tasks[1]
  const view = starTaskLockView(s, task.id)

  assert.match(view.html, /<section role="dialog" aria-modal="true"/)
  assert.ok(view.html.includes('加油呀！' + nameOf(s)))
  assert.ok(view.html.includes('data-task-id="' + task.id + '"'))
  assert.ok(view.html.includes(task.name))
  assert.ok(view.html.includes(task.desc))
  assert.ok(view.html.includes('已暂停') || view.html.includes('先暂停'))
  assert.ok(view.html.includes('data-star-view="lock"'))

  assert.ok(buttonTag(view.html, 'taskCancel'), 'taskCancel missing')
  const finish = buttonTag(view.html, 'taskFinish:' + task.id)
  assert.ok(finish, 'taskFinish missing')
  assert.ok(!isDisabled(finish), 'finish should be enabled (PIN flow handled by caller)')
  assert.match(finish, /class="[^"]*big[^"]*gold/)
  assert.equal(ariaLabelOf(finish), '已经做完：' + task.name + '，请家长确认')

  // 手动朗读喇叭：不是自动播报；与取消/完成并列为第三个动作，仍无关闭/退出/去完成。
  const speak = buttonTag(view.html, 'taskSpeak:' + task.id)
  assert.ok(speak, 'taskSpeak missing')
  assert.ok(speak.includes('i-speak') && speak.includes('sb-speak'), 'lock speaker icon/class')
  assert.equal(ariaLabelOf(speak), '朗读任务：' + task.name)
  assert.ok(!isDisabled(speak))
  assert.ok(view.html.includes('class="sb-lock-kicker-row"'))
  assert.equal(view.autoRead, '', '任务执行页不自动朗读')
  assert.equal((view.html.match(/data-act="/g) || []).length, 3)
  for (const forbidden of [
    'data-act="exit"', 'data-act="close"', 'data-act="taskStart:', 'data-act="say"',
    '读给我听', '再听一遍',
    'play-clock', 'playClock', 'data-clock', '倒计时', 'i-clock', 'progress'
  ]) {
    assert.ok(!view.html.includes(forbidden), 'lock page should not include ' + forbidden)
  }
  checkRead(view.read)
  assert.ok(view.read.includes('加油呀！' + nameOf(s)))
  assert.ok(view.read.includes(task.name))
  assert.ok(view.read.includes(task.desc))
  assert.ok(!/<[^>]*>/.test(view.read))

  // 过期 / 缺失的 taskId：不崩溃，只给 taskCancel 作为唯一出口，不出现 taskFinish。
  for (const stale of [undefined, null, '', 'missing_task', 42]) {
    const fallback = starTaskLockView(s, stale)
    assert.ok(fallback.html.includes('data-lock-missing="true"'), 'stale id should mark missing')
    assert.ok(buttonTag(fallback.html, 'taskCancel'))
    assert.ok(!fallback.html.includes('data-act="taskFinish:'))
    assert.ok(!fallback.html.includes('data-act="taskSpeak:'))
    assert.ok(!fallback.html.includes('data-act="exit"'))
    assert.ok(!fallback.html.includes('data-act="close"'))
    assert.ok(fallback.html.includes('加油呀！' + nameOf(s)))
    assert.equal((fallback.html.match(/data-act="/g) || []).length, 1)
    assert.equal(fallback.autoRead, '')
    checkRead(fallback.read)
  }

  // 没有昵称时沿用 nameOf 的默认「小岛主」。
  const anon = starTaskLockView({starBank: sb}, task.id)
  assert.ok(anon.html.includes('加油呀！小岛主'))
  assert.ok(anon.read.includes('加油呀！小岛主'))

  // 自定义昵称同样被朗读与显示。
  const named = player(fresh(), '团团')
  const namedView = starTaskLockView(named, named.starBank.daily.tasks[0].id)
  assert.ok(namedView.html.includes('加油呀！团团'))
  assert.ok(namedView.read.includes('加油呀！团团'))
})

// ---------------------------------------------------------------------------
// 银行面板：页签 / 任务页
// ---------------------------------------------------------------------------

test('bank panel renders four tabs, marks the active one and reuses the task list', () => {
  const sb = fresh()
  const s = player(sb)

  const view = starBankView(s) // 缺省 section = tasks
  assert.match(view.html, /<section role="dialog" aria-modal="true" aria-label="星光时间银行"/)
  assert.ok(view.html.includes('data-star-section="tasks"'))
  assert.ok(view.html.includes('aria-label="星光余额 0 颗"'))
  assert.ok(signature(view.html).includes(signature(starTaskList(s))))
  assert.ok(view.html.includes('已完成 0 / 3'))
  assert.ok(buttonTag(view.html, 'taskStart:' + sb.daily.tasks[0].id))
  checkRead(view.read)
  assert.ok(view.read.includes('0 / 3'))

  const tabs = [
    ['tasks', '今日任务', 'starBank:tasks'],
    ['ach-all', '星光成就', 'starBank:ach-all'],
    ['exchange', '兑换时间', 'starBank:exchange'],
    ['ledger', '星光流水', 'starBank:ledger']
  ]
  for (const [section, label, action] of tabs) {
    const current = starBankView(s, section, null, D1)
    assert.ok(current.html.includes('data-star-section="' + section + '"'))
    for (const [otherSection, otherLabel, otherAction] of tabs) {
      const tag = buttonTag(current.html, otherAction)
      assert.ok(tag, otherAction + ' tab missing')
      assert.ok(buttonHtml(current.html, otherAction).includes('<span>' + otherLabel + '</span>'), otherLabel + ' label')
      assert.equal(attr(tag, 'role'), 'tab', otherAction + ' role')
      assert.equal(attr(tag, 'aria-selected'), otherSection === section ? 'true' : 'false', otherAction + ' aria-selected')
      assert.equal(tag.includes('chosen'), otherSection === section, otherAction + ' chosen class')
    }
    // 每个页面里的「星光成就」页签都用小奖章（不再用蝴蝶）。
    const achTab = buttonHtml(current.html, 'starBank:ach-all')
    assert.ok(achTab.includes('i-medal') && achTab.includes('<span>星光成就</span>'), 'ach tab icon')
    assert.ok(!achTab.includes('i-starwing'), 'ach tab should not use starwing')
    checkRead(current.read)
  }

  // 未完成筛选时高亮「星光成就」页签（ach-todo/ach-done 只是筛选按钮，不是页签）。
  const todo = starBankView(s, 'ach-todo', null, D1)
  assert.equal((todo.html.match(/<button[^>]*role="tab"[^>]*aria-selected="true"/g) || []).length, 1)
  const selectedTab = /<button[^>]*role="tab"[^>]*data-star-tab="([^"]+)"[^>]*aria-selected="true"/.exec(todo.html)
  assert.ok(selectedTab)
  assert.equal(selectedTab[1], 'ach-all')
  assert.equal(attr(buttonTag(todo.html, 'starBank:ach-all'), 'aria-selected'), 'true')
  assert.equal(attr(buttonTag(todo.html, 'starBank:ach-todo'), 'aria-pressed'), 'true')
  assert.equal(attr(buttonTag(todo.html, 'starBank:ach-done'), 'aria-pressed'), 'false')

  // 别名：achievements / redeem / history。
  assert.ok(starBankView(s, 'achievements', null, D1).html.includes('data-star-section="ach-all"'))
  assert.ok(starBankView(s, 'redeem', null, D1).html.includes('data-star-section="exchange"'))
  assert.ok(starBankView(s, 'history', null, D1).html.includes('data-star-section="ledger"'))

  // 任务页在完成一个任务后与弹窗保持一致：已完成的任务不再出现 start/finish。
  const task = sb.daily.tasks[0]
  assert.equal(completeTask(sb, task.id, {date: D1, now: at(D1, 9, 5)}).ok, true)
  const tasksPage = starBankView(s, 'tasks', null, D1)
  assert.ok(!buttonTag(tasksPage.html, 'taskStart:' + task.id))
  assert.ok(!buttonTag(tasksPage.html, 'taskFinish:' + task.id))
  assert.ok(tasksPage.html.includes('已做完'))
  assert.ok(tasksPage.html.includes('已完成 1 / 3'))
  checkRead(tasksPage.read)

  // 余额展示随核心余额变化（完成任务的 5 星 + 家长奖励 2 星 = 7 星）。
  manualAdjustStars(sb, {direction: 'add', amount: 2, date: D1, now: at(D1, 9, 6), reason: '测试'})
  const withStars = starBankView(s, 'tasks', null, D1)
  assert.ok(withStars.html.includes('aria-label="星光余额 7 颗"'))
  assert.ok(withStars.html.includes('<b>7</b>'))
})

// ---------------------------------------------------------------------------
// 星光成就：筛选 + 状态机
// ---------------------------------------------------------------------------

const CUSTOM_ACHIEVEMENTS = [
  {id: 'a_single', name: '一次做好', desc: '单独完成一次。', stars: 1, target: 1, reward: 5, repeatable: false, enabled: true, type: 'single'},
  {id: 'b_progress', name: '坚持三次', desc: '累计完成三次。', stars: 2, target: 3, reward: 6, repeatable: false, enabled: true, type: 'progress'},
  {id: 'c_repeat', name: '重复小能手', desc: '可重复的单独成就。', stars: 3, target: 1, reward: 7, repeatable: true, enabled: true, type: 'single'},
  {id: 'd_streak', name: '连续三天', desc: '连续确认三天。', stars: 3, target: 3, reward: 8, repeatable: false, enabled: true, type: 'streak'},
  {id: 'e_streak_rep', name: '连续两天可重复', desc: '连续确认两天，可重复。', stars: 2, target: 2, reward: 4, repeatable: true, enabled: true, type: 'streak'},
  {id: 'f_off', name: '停用成就', desc: '已停用的成就。', stars: 1, target: 1, reward: 2, repeatable: false, enabled: false, type: 'single'},
  {id: 'g_progress_rep', name: '累计可重复', desc: '累计两次，可重复。', stars: 2, target: 2, reward: 9, repeatable: true, enabled: true, type: 'progress'}
]

function customState() {
  const sb = fresh()
  const saved = saveAchievements(sb, CUSTOM_ACHIEVEMENTS)
  assert.equal(saved.ok, true, saved.error)
  return sb
}

test('achievement filters call listAchievements and only render matching cards', () => {
  const sb = customState()
  const s = player(sb)
  assert.equal(confirmAchievement(sb, 'c_repeat', {date: D1, now: at(D1, 9, 0)}).ok, true)

  const expected = {
    'ach-all': listAchievements(sb, 'all').map(a => a.id),
    'ach-todo': listAchievements(sb, 'todo').map(a => a.id),
    'ach-done': listAchievements(sb, 'done').map(a => a.id)
  }
  assert.equal(expected['ach-all'].length, 7)
  assert.ok(expected['ach-done'].includes('c_repeat'), '可重复成就完成后也算已完成')
  assert.ok(!expected['ach-todo'].includes('c_repeat'))
  assert.equal(expected['ach-todo'].length + expected['ach-done'].length, expected['ach-all'].length)

  for (const section of ['ach-all', 'ach-todo', 'ach-done']) {
    const view = starBankView(s, section, null, D1)
    const ids = [...view.html.matchAll(/data-achievement-id="([^"]+)"/g)].map(match => match[1])
    assert.deepEqual(ids, expected[section], section + ' cards')
    // 成就相关页面不再出现蝴蝶 starwing；页签/卡片/空态都用小奖章 medal。
    assert.ok(view.html.includes('i-medal'), section + ' 应使用小奖章')
    assert.ok(!view.html.includes('i-starwing'), section + ' 不应再使用蝴蝶')
    // 筛选按钮带 aria-pressed，仅当前项为 true；标题里的计数与 listAchievements 一致。
    const pressed = [...view.html.matchAll(/<button[^>]*data-act="(starBank:ach-[a-z]+)"[^>]*aria-pressed="(true|false)"/g)]
      .map(match => [match[1], match[2]])
    assert.deepEqual(Object.fromEntries(pressed), {
      'starBank:ach-all': section === 'ach-all' ? 'true' : 'false',
      'starBank:ach-todo': section === 'ach-todo' ? 'true' : 'false',
      'starBank:ach-done': section === 'ach-done' ? 'true' : 'false'
    })
    const counts = {all: 7, todo: expected['ach-todo'].length, done: expected['ach-done'].length}
    assert.ok(view.html.includes('共 <b>7</b> 个成就，已完成 <b>' + counts.done + '</b> 个'))
    assert.ok(view.html.includes('全部成就 ' + counts.all + ' 个'))
    assert.ok(view.html.includes('未完成成就 ' + counts.todo + ' 个'))
    assert.ok(view.html.includes('已完成成就 ' + counts.done + ' 个'))
    checkRead(view.read)
    assert.ok(view.read.includes('已完成 ' + counts.done + ' 个'))
    assert.ok(view.read.includes('未完成 ' + counts.todo + ' 个'))
  }

  // 没有任何已完成成就时：显示空态 + 可朗读说明，不渲染卡片。
  const empty = starBankView(player(customState()), 'ach-done', null, D1)
  assert.ok(empty.html.includes('还没有完成的成就'))
  assert.ok(!empty.html.includes('data-achievement-id='))
  assert.ok(empty.html.includes('aria-pressed="true"'))
  assert.ok(empty.html.includes('i-medal'), '成就空状态使用小奖章')
  assert.ok(!empty.html.includes('i-starwing'), '成就空状态不再用蝴蝶')
  checkRead(empty.read)

  // 全部完成时，「未完成」页为空态：把成就池临时换成都已完成的单次成就。
  const allDone = fresh()
  assert.equal(saveAchievements(allDone, CUSTOM_ACHIEVEMENTS.filter(item => item.id === 'a_single' || item.id === 'c_repeat')).ok, true)
  assert.equal(confirmAchievement(allDone, 'a_single', {date: D1, now: at(D1, 9, 0)}).ok, true)
  assert.equal(confirmAchievement(allDone, 'c_repeat', {date: D1, now: at(D1, 9, 1)}).ok, true)
  assert.equal(listAchievements(allDone, 'todo').length, 0)
  const todoAfter = starBankView(player(allDone), 'ach-todo', null, D1)
  assert.ok(todoAfter.html.includes('未完成的成就都做完啦'))
  assert.ok(!todoAfter.html.includes('data-achievement-id='))
  checkRead(todoAfter.read)
})

test('achievement cards show stars, progress, completion records and per-state buttons', () => {
  const sb = customState()
  const s = player(sb)
  let html = starBankView(s, 'ach-all', null, D1).html
  for (const a of CUSTOM_ACHIEVEMENTS) {
    const iconCard = cardOf(html, a.id)
    assert.ok(iconCard.includes('class="sb-ach-medal"'), a.id + ' 奖章位')
    assert.ok(iconCard.includes('i-medal'), a.id + ' 应使用小奖章')
    assert.ok(!iconCard.includes('i-starwing'), a.id + ' 不应再用蝴蝶')
  }

  // 单独成就（进行中）：1 星、确认完成、可点。
  let card = cardOf(html, 'a_single')
  assert.ok(card.includes('一次做好'))
  assert.ok(card.includes('单独完成一次。'))
  assert.ok(card.includes('aria-label="1 星"'))
  assert.ok(card.includes('单独成就'))
  assert.ok(card.includes('data-ach-state="ready"'))
  assert.ok(card.includes('还没完成'))
  assert.ok(card.includes('奖励 +5'))
  let tag = buttonTag(card, 'starAchieve:a_single')
  assert.ok(tag && !isDisabled(tag))
  assert.ok(tag.includes('<span>确认完成</span>'))
  assert.equal(ariaLabelOf(tag), '确认完成：一次做好')

  // 3 星成就恰好渲染 3 个星形。
  const repeatCard = cardOf(html, 'c_repeat')
  const stars = /<span class="sb-stars" role="img" aria-label="3 星">([\s\S]*?)<\/span><span class="sb-ach-kind"/.exec(repeatCard)
  assert.ok(stars, '3 星容器缺失')
  assert.equal((stars[1].match(/class="sb-star"/g) || []).length, 3)

  // 进度成就：0 / 3、progressbar 语义、确认一次。
  let prog = cardOf(html, 'b_progress')
  assert.ok(prog.includes('进度 0 / 3'))
  assert.ok(prog.includes('role="progressbar"'))
  assert.ok(prog.includes('aria-valuemin="0"') && prog.includes('aria-valuemax="3"') && prog.includes('aria-valuenow="0"'))
  assert.ok(prog.includes('进度成就'))
  assert.ok(prog.includes('2 星'))
  tag = buttonTag(prog, 'starAchieve:b_progress')
  assert.ok(tag && !isDisabled(tag))
  assert.ok(tag.includes('<span>确认一次</span>'))

  // 停用成就：按钮禁用、文案「已停用」。
  const off = cardOf(html, 'f_off')
  assert.ok(off.includes('已停用'))
  assert.ok(off.includes('data-ach-state="off"'))
  assert.ok(isDisabled(buttonTag(off, 'starAchieve:f_off')))
  assert.ok(buttonTag(off, 'starAchieve:f_off').includes('<span>已停用</span>'))

  // 连续型（进行中）：确认今天。
  let streak = cardOf(html, 'd_streak')
  assert.ok(streak.includes('连续 0 / 3 天'))
  tag = buttonTag(streak, 'starAchieve:d_streak')
  assert.ok(tag && !isDisabled(tag))
  assert.ok(tag.includes('<span>确认今天</span>'))

  // 进度成就确认两次 -> 2 / 3，仍可确认；第三次 -> 已完成，按钮禁用。
  assert.equal(confirmAchievement(sb, 'b_progress', {date: D1, now: at(D1, 9, 1)}).ok, true)
  assert.equal(confirmAchievement(sb, 'b_progress', {date: D1, now: at(D1, 9, 2)}).ok, true)
  prog = cardOf(starBankView(s, 'ach-all', null, D1).html, 'b_progress')
  assert.ok(prog.includes('进度 2 / 3'))
  assert.ok(prog.includes('aria-valuenow="2"'))
  assert.ok(prog.includes('data-ach-state="progress"'))
  assert.ok(!isDisabled(buttonTag(prog, 'starAchieve:b_progress')))

  assert.equal(confirmAchievement(sb, 'b_progress', {date: D1, now: at(D1, 9, 3)}).ok, true)
  prog = cardOf(starBankView(s, 'ach-all', null, D1).html, 'b_progress')
  assert.ok(prog.includes('data-ach-state="done"'))
  assert.ok(prog.includes('进度 3 / 3'))
  assert.ok(prog.includes('aria-valuenow="3"'))
  assert.ok(prog.includes('已完成 ×1'))
  assert.ok(prog.includes('sb-ach-card'))
  tag = buttonTag(prog, 'starAchieve:b_progress')
  assert.ok(isDisabled(tag), '不可重复成就完成后必须 disabled')
  assert.ok(tag.includes('<span>已完成</span>'))
  assert.equal(ariaLabelOf(tag), '已完成：坚持三次（已经完成）')

  // 可重复单独成就：完成后可「再来一次」，记录 ×1；再完成一次 → ×2。
  assert.equal(confirmAchievement(sb, 'c_repeat', {date: D1, now: at(D1, 9, 4)}).ok, true)
  let rep = cardOf(starBankView(s, 'ach-all', null, D1).html, 'c_repeat')
  assert.ok(rep.includes('data-ach-state="repeat"'))
  assert.ok(rep.includes('已完成 ×1'))
  assert.ok(rep.includes('可重复'))
  tag = buttonTag(rep, 'starAchieve:c_repeat')
  assert.ok(tag && !isDisabled(tag), '可重复成就完成后仍应可确认')
  assert.ok(tag.includes('<span>再来一次</span>'))
  assert.equal(ariaLabelOf(tag), '再来一次：重复小能手')
  assert.equal(confirmAchievement(sb, 'c_repeat', {date: D1, now: at(D1, 9, 5)}).ok, true)
  rep = cardOf(starBankView(s, 'ach-all', null, D1).html, 'c_repeat')
  assert.ok(rep.includes('已完成 ×2'))
  assert.ok(!isDisabled(buttonTag(rep, 'starAchieve:c_repeat')))

  // 可重复进度成就：达成一轮后进度清零，显示「新一轮 0 / 2」并可「再完成一轮」。
  assert.equal(confirmAchievement(sb, 'g_progress_rep', {date: D1, now: at(D1, 9, 6)}).ok, true)
  assert.equal(confirmAchievement(sb, 'g_progress_rep', {date: D1, now: at(D1, 9, 7)}).ok, true)
  const gre = cardOf(starBankView(s, 'ach-all', null, D1).html, 'g_progress_rep')
  assert.ok(gre.includes('data-ach-state="repeat"'))
  assert.ok(gre.includes('新一轮 0 / 2'))
  assert.ok(gre.includes('已完成 ×1'))
  tag = buttonTag(gre, 'starAchieve:g_progress_rep')
  assert.ok(tag && !isDisabled(tag))
  assert.ok(tag.includes('<span>再完成一轮</span>'))
})

test('streak achievement buttons reflect today confirmation, done state and repeatable rounds', () => {
  const sb = customState()
  const s = player(sb)

  // 第 1 天确认后：当天按钮禁用 + 今天已确认；次日恢复可点并显示上次确认日期。
  assert.equal(confirmAchievement(sb, 'd_streak', {date: D1, now: at(D1, 9, 0)}).ok, true)
  let card = cardOf(starBankView(s, 'ach-all', null, D1).html, 'd_streak')
  assert.ok(card.includes('连续 1 / 3 天'))
  assert.ok(card.includes('今天已确认'))
  assert.ok(card.includes('data-ach-state="streak-today"'))
  let tag = buttonTag(card, 'starAchieve:d_streak')
  assert.ok(isDisabled(tag), '连续型今日已确认必须 disabled')
  assert.ok(tag.includes('<span>今天已确认</span>'))
  assert.equal(ariaLabelOf(tag), '今天已确认：连续三天（今天已经确认过）')
  assert.ok(!card.includes('上次确认'))

  card = cardOf(starBankView(s, 'ach-all', null, D2).html, 'd_streak')
  assert.ok(card.includes('data-ach-state="streak-ready"'))
  assert.ok(card.includes('上次确认：12月18日'))
  tag = buttonTag(card, 'starAchieve:d_streak')
  assert.ok(tag && !isDisabled(tag), '次日应可以再次确认')
  assert.ok(tag.includes('<span>确认今天</span>'))

  // 连续 3 天达成：不可重复完成 -> disabled 已完成。
  assert.equal(confirmAchievement(sb, 'd_streak', {date: D2, now: at(D2, 9, 0)}).ok, true)
  assert.equal(confirmAchievement(sb, 'd_streak', {date: D3, now: at(D3, 9, 0)}).ok, true)
  card = cardOf(starBankView(s, 'ach-all', null, D3).html, 'd_streak')
  assert.ok(card.includes('连续 3 / 3 天'))
  assert.ok(card.includes('已完成 ×1'))
  assert.ok(card.includes('data-ach-state="done"'))
  tag = buttonTag(card, 'starAchieve:d_streak')
  assert.ok(isDisabled(tag))
  assert.ok(tag.includes('<span>已完成</span>'))

  // 可重复连续成就（2 天）：D2 达成后当天仍为「今天已确认」+ 新一轮 0 / 2 天；
  // D3 变成「开始新一轮」可点；D3 确认后进入新一轮 1 / 2 天。
  assert.equal(confirmAchievement(sb, 'e_streak_rep', {date: D1, now: at(D1, 9, 1)}).ok, true)
  assert.equal(confirmAchievement(sb, 'e_streak_rep', {date: D2, now: at(D2, 9, 1)}).ok, true)
  card = cardOf(starBankView(s, 'ach-all', null, D2).html, 'e_streak_rep')
  assert.ok(card.includes('data-ach-state="streak-today"'))
  assert.ok(card.includes('已完成 ×1'))
  assert.ok(card.includes('新一轮 0 / 2 天'))
  assert.ok(isDisabled(buttonTag(card, 'starAchieve:e_streak_rep')))

  card = cardOf(starBankView(s, 'ach-all', null, D3).html, 'e_streak_rep')
  assert.ok(card.includes('data-ach-state="repeat-new"'))
  assert.ok(card.includes('上次确认：12月19日'))
  tag = buttonTag(card, 'starAchieve:e_streak_rep')
  assert.ok(tag && !isDisabled(tag), '可重复连续成就在新的一天应可开始新一轮')
  assert.ok(tag.includes('<span>开始新一轮</span>'))

  assert.equal(confirmAchievement(sb, 'e_streak_rep', {date: D3, now: at(D3, 9, 1)}).ok, true)
  card = cardOf(starBankView(s, 'ach-all', null, D3).html, 'e_streak_rep')
  assert.ok(card.includes('data-ach-state="streak-today"'))
  assert.ok(card.includes('连续 1 / 2 天'))
  assert.ok(isDisabled(buttonTag(card, 'starAchieve:e_streak_rep')))

  // 漏一天后（D5 再确认）重新从第 1 天算；显示连续 1 / 3 天（D5 当天）。
  const missed = customState()
  assert.equal(confirmAchievement(missed, 'd_streak', {date: D1, now: at(D1, 9, 0)}).ok, true)
  assert.equal(confirmAchievement(missed, 'd_streak', {date: '2026-12-21', now: at('2026-12-21', 9, 0)}).ok, true)
  card = cardOf(starBankView(player(missed), 'ach-all', null, '2026-12-21').html, 'd_streak')
  assert.ok(card.includes('连续 1 / 3 天'))
  assert.ok(card.includes('今天已确认'))
})

// ---------------------------------------------------------------------------
// 兑换时间
// ---------------------------------------------------------------------------

const redeemState = (extra = {}) => ({
  day: D1, limit: 120, cutoff: 20 * 60, usedMs: 0, bonusMs: 0, effectiveLimitMs: 0,
  budgetRemainingMs: 0, remainingMs: 0, locked: false, lockedReason: null, paused: false,
  redeemedToday: false, canRedeem: true, redeemReason: null, cutoffRemainingMs: null,
  storageOk: true, ...extra
})

test('exchange page shows balance, three REDEEM_OPTIONS buttons and balance-insufficient states', () => {
  assert.deepEqual([...REDEEM_OPTIONS], [5, 10, 15])
  const sb = fresh()
  const s = player(sb)

  // 0 星光：三个按钮全部禁用，页面提示余额不足，并给出差多少颗。
  let view = starBankView(s, 'exchange', redeemState(), D1)
  assert.ok(view.html.includes('data-star-section="exchange"'))
  assert.ok(view.html.includes('星光余额 0 颗'))
  assert.ok(view.html.includes('我的星光'))
  assert.ok(view.html.includes('今日游玩截止：<b>20:00</b>'))
  assert.ok(view.html.includes('余额不足'))
  let tags = redeemTags(view.html)
  assert.deepEqual(tags.map(tag => attr(tag, 'data-act')), ['starRedeem:5', 'starRedeem:10', 'starRedeem:15'])
  for (const tag of tags) {
    assert.ok(isDisabled(tag), '余额 0 时按钮应禁用')
    assert.ok(tag.includes('aria-label="用 '), '兑换按钮应有 aria-label')
    assert.match(ariaLabelOf(tag), /^用 (5|10|15) 颗星光兑换 (5|10|15) 分钟游玩时间，星光不足，还差/)
  }
  assert.ok(tags[0].includes('aria-label="用 5 颗星光兑换 5 分钟游玩时间，星光不足，还差 5 颗"'))
  assert.ok(tags[0].includes('>还差 5 颗</span>'))
  assert.ok(view.html.includes('1 颗星光 = 1 分钟'))
  assert.ok(view.html.includes('每天只能兑换 1 次'))
  assert.ok(view.html.includes('去做今日任务赚星光'))
  checkRead(view.read)
  assert.ok(view.read.includes('0 颗'))
  assert.ok(view.read.includes('余额不足'))

  // 8 星光：5 分钟可兑、10 / 15 分钟因余额不足禁用。
  manualAdjustStars(sb, {direction: 'add', amount: 8, date: D1, now: at(D1, 9, 0), reason: '测试'})
  view = starBankView(s, 'exchange', redeemState(), D1)
  assert.ok(view.html.includes('星光余额 8 颗'))
  assert.ok(view.html.includes('选一个时间，今天只能兑换 1 次哦。'))
  tags = redeemTags(view.html)
  assert.equal(tags.length, 3)
  assert.ok(!isDisabled(tags[0]), '8 星光应可以兑换 5 分钟')
  assert.ok(isDisabled(tags[1]), '10 分钟余额不足应禁用')
  assert.ok(isDisabled(tags[2]), '15 分钟余额不足应禁用')
  assert.equal(ariaLabelOf(tags[0]), '用 5 颗星光兑换 5 分钟游玩时间')
  assert.ok(tags[1].includes('星光不足，还差 2 颗'))
  assert.ok(tags[2].includes('星光不足，还差 7 颗'))
  assert.ok(tags[0].includes('>可兑换</span>'))
  assert.ok(tags[1].includes('>还差 2 颗</span>'))
  assert.ok(!view.html.includes('去做今日任务赚星光'))
  checkRead(view.read)

  // 15 星光：三档全可兑。
  manualAdjustStars(sb, {direction: 'add', amount: 7, date: D1, now: at(D1, 9, 1), reason: '测试'})
  view = starBankView(s, 'exchange', redeemState(), D1)
  tags = redeemTags(view.html)
  assert.ok(tags.every(tag => !isDisabled(tag)), '15 星光时三档都应可兑')
  assert.deepEqual(tags.map(tag => ariaLabelOf(tag)), [
    '用 5 颗星光兑换 5 分钟游玩时间',
    '用 10 颗星光兑换 10 分钟游玩时间',
    '用 15 颗星光兑换 15 分钟游玩时间'
  ])
  checkRead(view.read)
})

test('exchange offers only minutes that fit before cutoff or midnight', () => {
  const sb = fresh()
  manualAdjustStars(sb, {direction: 'add', amount: 20, reason: '阅读', date: D1, now: at(D1, 9, 0)})
  const partial = starBankView(player(sb), 'exchange', redeemState({redeemOptions: [5]}), D1)
  const buttons = redeemTags(partial.html)
  assert.deepEqual(buttons.map(isDisabled), [false, true, true])
  assert.match(ariaLabelOf(buttons[1]), /剩余的时间不够/)
  const blocked = starBankView(player(sb), 'exchange', redeemState({
    redeemOptions: [], canRedeem: false, redeemReason: 'insufficient_time'
  }), D1)
  assert.ok(redeemTags(blocked.html).every(isDisabled))
  assert.match(blocked.html, /今天剩余的时间不够完整加时，请保留星光。/)
  assert.match(blocked.read, /请保留星光/)
})

test('exchange page renders every playLimit redeem reason and cutoff null/limit states', () => {
  const sb = fresh()
  manualAdjustStars(sb, {direction: 'add', amount: 30, date: D1, now: at(D1, 9, 0), reason: '测试'})
  const s = player(sb)

  // 今日已兑换：禁用 + 今日已兑换分钟数 + 明天再来。
  let view = starBankView(s, 'exchange', redeemState({
    canRedeem: false, redeemReason: 'already_redeemed', redeemedToday: true,
    bonusMs: 10 * 60000, bonusMinutes: 10, locked: false, lockedReason: null
  }), D1)
  let tags = redeemTags(view.html)
  assert.ok(tags.every(isDisabled), '已兑换后按钮应禁用')
  assert.ok(view.html.includes('今天已经兑换过星光加时了，明天再来吧。'))
  assert.ok(view.html.includes('今日已兑换：<b>+10 分钟</b>'))
  assert.ok(tags[0].includes('今天已经兑换过'))
  assert.ok(tags[0].includes('>已兑换</span>'))
  checkRead(view.read)
  assert.ok(view.read.includes('今天已经兑换过'))

  // 家长暂停。
  view = starBankView(s, 'exchange', redeemState({canRedeem: false, redeemReason: 'parent_paused', locked: true, lockedReason: 'parent_paused'}), D1)
  tags = redeemTags(view.html)
  assert.ok(tags.every(isDisabled))
  assert.ok(view.html.includes('家长已暂停游戏，今天不能兑换星光加时。'))
  assert.ok(tags[1].includes('家长已暂停游戏'))
  assert.ok(tags[1].includes('>已暂停</span>'))
  checkRead(view.read)
  assert.ok(view.read.includes('家长已暂停'))

  // 已过截止时间：带出截止时间 20:00。
  view = starBankView(s, 'exchange', redeemState({canRedeem: false, redeemReason: 'cutoff', locked: true, lockedReason: 'cutoff'}), D1)
  tags = redeemTags(view.html)
  assert.ok(tags.every(isDisabled))
  assert.ok(view.html.includes('已经过了今天的游玩截止时间（20:00），不能再兑换星光加时了。'))
  assert.ok(tags[2].includes('已经过了今天的游玩截止时间'))
  assert.ok(tags[2].includes('>已截止</span>'))
  assert.ok(view.html.includes('今日游玩截止：<b>20:00</b>'))
  checkRead(view.read)

  // 存储异常。
  view = starBankView(s, 'exchange', redeemState({storageOk: false, canRedeem: false, redeemReason: 'storage', cutoff: null, locked: true, lockedReason: 'storage'}), D1)
  tags = redeemTags(view.html)
  assert.ok(tags.every(isDisabled))
  assert.ok(view.html.includes('家长设置读取失败，暂时不能兑换。请让家长检查后再试。'))
  assert.ok(view.html.includes('今日游玩截止：<b>不限制</b>'))
  assert.ok(tags[0].includes('暂时不能兑换'))
  checkRead(view.read)

  // canRedeem=false 但没有 reason（兜底）。
  view = starBankView(s, 'exchange', redeemState({canRedeem: false, redeemReason: null}), D1)
  tags = redeemTags(view.html)
  assert.ok(tags.every(isDisabled))
  assert.ok(view.html.includes('现在不能兑换星光加时。'))
  checkRead(view.read)

  // 时长用完被锁，但仍可兑换（playLimit 的 exhausted 场景）：按钮必须可点。
  view = starBankView(s, 'exchange', redeemState({locked: true, lockedReason: 'exhausted', canRedeem: true, redeemReason: null}), D1)
  tags = redeemTags(view.html)
  assert.ok(tags.every(tag => !isDisabled(tag)), '时长用完但未过截止时间应仍可兑换')
  assert.ok(view.html.includes('选一个时间，今天只能兑换 1 次哦。'))
  checkRead(view.read)

  // 截止时间为「不限制」（cutoff: null）与没有 playState 的兜底。
  view = starBankView(s, 'exchange', redeemState({cutoff: null, cutoffRemainingMs: null}), D1)
  assert.ok(view.html.includes('今日游玩截止：<b>不限制</b>'))
  assert.ok(!view.html.includes('（不限制）'))

  view = starBankView(s, 'exchange', null, D1)
  tags = redeemTags(view.html)
  assert.ok(tags.length === 3 && tags.every(isDisabled), '没有 playState 时兑换按钮应禁用')
  assert.ok(view.html.includes('暂时无法确认今天的兑换状态，请稍后再试。'))
  assert.ok(!view.html.includes('今日游玩截止'))
  checkRead(view.read)

  // 直接传 redeemStatus() 形状（reason/bonusMinutes）也能工作。
  view = starBankView(s, 'exchange', {
    day: D1, limit: 120, cutoff: null, bonusMs: 0, bonusMinutes: 0, redeemedToday: false,
    canRedeem: true, reason: null, options: [5, 10, 15], remainingMs: 0, lockedReason: null, storageOk: true
  }, D1)
  assert.ok(view.html.includes('今日游玩截止：<b>不限制</b>'))
  assert.ok(redeemTags(view.html).some(tag => !isDisabled(tag)))
  checkRead(view.read)
})

// ---------------------------------------------------------------------------
// 星光流水
// ---------------------------------------------------------------------------

test('ledger lists newest first with time, source label, signed amount and balance after', () => {
  const sb = fresh()
  const s = player(sb)
  const task = sb.daily.tasks[0]
  assert.equal(completeTask(sb, task.id, {date: D1, now: at(D1, 9, 5)}).ok, true)
  const taskNote = task.name
  const earned = sb.balance
  assert.equal(earned, task.reward)
  assert.equal(manualAdjustStars(sb, {direction: 'add', amount: 4, date: D1, now: at(D1, 9, 10), reason: '家长奖励'}).ok, true)
  assert.equal(redeemStars(sb, 5, {date: D1, now: at(D1, 9, 20)}).ok, true)
  assert.equal(sb.balance, earned + 4 - 5)

  const view = starBankView(s, 'ledger', null, D1)
  assert.ok(view.html.includes('data-star-section="ledger"'))
  const entries = listLedger(sb)
  assert.equal(entries.length, 3)
  const ids = [...view.html.matchAll(/data-ledger-id="([^"]+)"/g)].map(match => match[1])
  assert.deepEqual(ids, entries.map(entry => entry.id), '流水应按 listLedger 新→旧展示')
  assert.deepEqual(ids, sb.ledger.slice().reverse().map(entry => entry.id))
  // 来源标签
  assert.ok(view.html.includes('任务奖励'))
  assert.ok(view.html.includes('手动调整'))
  assert.ok(view.html.includes('兑换时间'))
  // 备注 / 关联内容
  assert.ok(view.html.includes(taskNote))
  assert.ok(view.html.includes('家长奖励'))
  assert.ok(view.html.includes('兑换 5 分钟游玩时间'))
  // 增减量（有符号）与每笔之后的余额
  assert.ok(view.html.includes('<b>+' + task.reward + '</b> 星光'))
  assert.ok(view.html.includes('<b>+4</b> 星光'))
  assert.ok(view.html.includes('<b>-5</b> 星光'))
  assert.ok(view.html.includes('余额 ' + earned))
  assert.ok(view.html.includes('余额 ' + (earned + 4)))
  assert.ok(view.html.includes('余额 ' + (earned + 4 - 5)))
  // 时间（设备本地时间 09:05 / 09:10 / 09:20）
  assert.ok(view.html.includes('12月18日 09:05'))
  assert.ok(view.html.includes('12月18日 09:10'))
  assert.ok(view.html.includes('12月18日 09:20'))
  assert.ok(view.html.includes('<time datetime="'))
  assert.ok(view.html.includes('共 <b>3</b> 条记录'))
  assert.ok(view.html.includes('最多保留最近 500 条'))
  assert.ok(view.html.includes('并受存档导出大小限制'))
  assert.ok(view.html.includes('实际保留会更少'))
  assert.ok(!view.html.includes('最多保留最近 500 条记录。'), '不能写死「保留 500 条记录」而忽略字节上限')
  checkRead(view.read)
  assert.ok(view.read.includes('共 3 条'))
  assert.ok(view.read.includes('用掉 5 颗'))
  assert.ok(view.read.includes('余额 ' + (earned + 4 - 5) + ' 颗'))

  // 成就奖励也进流水（source=achievement）。
  const achSb = fresh()
  assert.equal(saveAchievements(achSb, [
    {id: 'a1', name: '第一次成就', desc: '成就说明', stars: 2, target: 1, reward: 9, repeatable: false, enabled: true, type: 'single'}
  ]).ok, true)
  assert.equal(confirmAchievement(achSb, 'a1', {date: D1, now: at(D1, 10, 0)}).ok, true)
  const achView = starBankView(player(achSb), 'ledger', null, D1)
  assert.ok(achView.html.includes('成就奖励'))
  assert.ok(achView.html.includes('第一次成就'))
  assert.ok(achView.html.includes('<b>+9</b> 星光'))
  assert.ok(achView.html.includes('余额 9'))
  const achEntry = achSb.ledger[0]
  const achRow = ledgerRowOf(achView.html, achEntry.id)
  assert.ok(achRow.includes('data-source="achievement"'))
  assert.ok(achRow.includes('i-medal'), '成就奖励流水来源使用小奖章')
  assert.ok(!achRow.includes('i-starwing'), '成就奖励流水来源不再用蝴蝶')
  assert.ok(!achView.html.includes('i-starwing'))
  checkRead(achView.read)

  // 空流水：空态 + 可朗读说明。
  const empty = starBankView(player(fresh()), 'ledger', null, D1)
  assert.ok(empty.html.includes('还没有星光记录'))
  assert.ok(!empty.html.includes('data-ledger-id='))
  checkRead(empty.read)
  assert.ok(empty.read.includes('还没有星光记录'))
})

// ---------------------------------------------------------------------------
// 手动增减流水（银行内只读展示）+ 只读结构
// ---------------------------------------------------------------------------

test('ledger shows manual adjustment title + parent reason (read-only, no action buttons)', () => {
  const sb = fresh()
  const s = player(sb)
  const task = sb.daily.tasks[0]
  assert.equal(completeTask(sb, task.id, {date: D1, now: at(D1, 9, 5)}).ok, true)
  const taskEntry = sb.ledger[0]

  const add = manualAdjustStars(sb, {direction: 'add', amount: 16, reason: '主动整理书架', date: D1, now: at(D1, 9, 15)})
  assert.equal(add.ok, true, add.error)
  assert.equal(add.entry.source, 'manual')
  assert.equal(add.entry.title, '手动增加星光')
  const addId = add.entry.id
  const reduce = manualAdjustStars(sb, {direction: 'reduce', amount: 4, reason: '提前支取买画笔', date: D1, now: at(D1, 9, 25)})
  assert.equal(reduce.ok, true, reduce.error)
  assert.equal(reduce.entry.title, '手动减少星光')
  const reduceId = reduce.entry.id
  assert.equal(sb.balance, add.balance - 4)

  const view = starBankView(s, 'ledger', null, D1)
  // 最新在上：手动减少 → 手动增加 → 任务奖励。
  const ids = [...view.html.matchAll(/data-ledger-id="([^"]+)"/g)].map(match => match[1])
  assert.deepEqual(ids, [reduceId, addId, taskEntry.id])

  // 手动减少：标题 = title，原因 = note（.sb-ledger-desc），来源标签「手动调整」+ coin 图标。
  const reduceRow = ledgerRowOf(view.html, reduceId)
  assert.ok(reduceRow.includes('data-source="manual"'))
  assert.ok(reduceRow.includes('<b class="sb-ledger-note">手动减少星光</b>'))
  assert.ok(reduceRow.includes('<p class="sb-ledger-desc">提前支取买画笔</p>'))
  assert.ok(reduceRow.includes('手动调整'))
  assert.ok(reduceRow.includes('i-coin'))
  assert.ok(reduceRow.includes('<b>-4</b> 星光'))
  assert.ok(reduceRow.includes('余额 ' + sb.balance))

  // 手动增加：标题 = title，原因 = note。
  const addRow = ledgerRowOf(view.html, addId)
  assert.ok(addRow.includes('data-source="manual"'))
  assert.ok(addRow.includes('<b class="sb-ledger-note">手动增加星光</b>'))
  assert.ok(addRow.includes('<p class="sb-ledger-desc">主动整理书架</p>'))
  assert.ok(addRow.includes('<b>+16</b> 星光'))
  assert.ok(addRow.includes('余额 ' + add.balance))

  // 旧流水照常：note 当标题、没有 sb-ledger-desc、不会被标成手动调整。
  const taskRow = ledgerRowOf(view.html, taskEntry.id)
  assert.ok(taskRow.includes('<b class="sb-ledger-note">' + task.name + '</b>'))
  assert.ok(!taskRow.includes('sb-ledger-desc'))
  assert.ok(!taskRow.includes('手动调整'))

  // read：最近一笔为手动减少 → 标题 + 原因 + 增减 + 余额。
  checkRead(view.read)
  assert.ok(view.read.includes('最近一笔：手动减少星光，原因：提前支取买画笔，用掉 4 颗星光，余额 ' + sb.balance + ' 颗。'))

  // 银行流水只读：正文没有任何操作按钮/表单；data-act 仅剩关闭 + 四个页签。
  const bodyStart = view.html.indexOf('id="sb-bank-body"')
  assert.ok(bodyStart > 0)
  const body = view.html.slice(view.html.indexOf('>', bodyStart) + 1)
  assert.ok(!body.includes('<button'), '银行流水正文不能有按钮')
  assert.ok(!body.includes('<form') && !body.includes('<input') && !body.includes('<textarea') && !body.includes('<select'))
  assert.ok(!/data-act="[^"]*(manual|add|reduce|adjust)/i.test(view.html))
  const acts = [...view.html.matchAll(/data-act="([^"]+)"/g)].map(match => match[1])
  assert.deepEqual(acts, ['exit', 'starBank:tasks', 'starBank:ach-all', 'starBank:exchange', 'starBank:ledger'])

  // 家长填写的原因在 HTML 中必须转义（旧逻辑同样只输出文本）。
  const sb2 = fresh()
  const escaped = manualAdjustStars(sb2, {direction: 'add', amount: 3, reason: '认真<b>练琴</b> & "打卡"', date: D1, now: at(D1, 9, 30)})
  assert.equal(escaped.ok, true, escaped.error)
  const evilView = starBankView(player(sb2), 'ledger', null, D1)
  const evilRow = ledgerRowOf(evilView.html, escaped.entry.id)
  assert.ok(evilRow.includes('<p class="sb-ledger-desc">认真&lt;b&gt;练琴&lt;/b&gt; &amp; &quot;打卡&quot;</p>'))
  assert.ok(!evilRow.includes('<b>练琴</b>'))
  assert.ok(evilView.read.includes('认真<b>练琴</b> & "打卡"'), 'read 保留原文用于朗读')

  // 只有手动流水时也一样：标题来自 title、note 在 desc，不在 note 标题里重复。
  const sb3 = fresh()
  const only = manualAdjustStars(sb3, {direction: 'add', amount: 2, reason: '临时补发', date: D1, now: at(D1, 9, 40)})
  assert.equal(only.ok, true, only.error)
  const onlyView = starBankView(player(sb3), 'ledger', null, D1)
  assert.ok(onlyView.html.includes('<b class="sb-ledger-note">手动增加星光</b>'))
  assert.ok(onlyView.html.includes('<p class="sb-ledger-desc">临时补发</p>'))
  checkRead(onlyView.read)
})

test('ledger title wins for any entry; manual without title falls back to 手动调整; old entries unchanged', () => {
  // 旧流水无 title；手动流水 core 一定写 title，但视图仍按「有 title / source=manual」兜底。
  const sb = fresh()
  sb.balance = 5
  sb.ledger = [
    {id: 'l1', at: at(D1, 9, 0), date: D1, type: 'earn', source: 'gm', amount: 3, balanceAfter: 3, refId: null, note: '活动补发', title: '特别奖励'},
    {id: 'l2', at: at(D1, 9, 5), date: D1, type: 'earn', source: 'manual', amount: 2, balanceAfter: 5, refId: null, note: '临时补发'}
  ]
  sb.ledgerSeq = 3
  const view = starBankView(player(sb), 'ledger', null, D1)

  // 任意来源带 title：title 作标题，note 作原因（desc），来源标签仍是原来源。
  const titled = ledgerRowOf(view.html, 'l1')
  assert.ok(titled.includes('<b class="sb-ledger-note">特别奖励</b>'))
  assert.ok(titled.includes('<p class="sb-ledger-desc">活动补发</p>'))
  assert.ok(titled.includes('历史调整'))

  // manual 但缺 title：标题回落为来源标签「手动调整」，note 仍作为原因展示。
  const fallback = ledgerRowOf(view.html, 'l2')
  assert.ok(fallback.includes('<b class="sb-ledger-note">手动调整</b>'))
  assert.ok(fallback.includes('<p class="sb-ledger-desc">临时补发</p>'))

  // 没有 title 的旧流水仍把 note 当标题、不产生 desc。
  const legacy = fresh()
  legacy.balance = 2
  legacy.ledger.push({id: 'l1', at: at(D1, 9, 10), date: D1, type: 'earn', source: 'gm', amount: 2, balanceAfter: 2, refId: null, note: '旧式备注'})
  legacy.ledgerSeq = 2
  const legacyView = starBankView(player(legacy), 'ledger', null, D1)
  const legacyRow = ledgerRowOf(legacyView.html, legacy.ledger[0].id)
  assert.ok(legacyRow.includes('<b class="sb-ledger-note">旧式备注</b>'))
  assert.ok(!legacyRow.includes('sb-ledger-desc'))

  checkRead(view.read)
  assert.ok(view.read.includes('最近一笔：手动调整，原因：临时补发，得到 2 颗星光，余额 5 颗。'))
})

// ---------------------------------------------------------------------------
// 更名：用户可见「星光时间银行」
// ---------------------------------------------------------------------------

test('user-visible bank name is 星光时间银行 across views, reads, empty hints and source', () => {
  const sb = fresh()
  const s = player(sb)
  const views = [
    ['starTasks', starTasksView(s)],
    ['taskLock', starTaskLockView(s, sb.daily.tasks[0].id)],
    ...STAR_BANK_SECTIONS.map(section => [section, starBankView(s, section, redeemState(), D1)])
  ]
  for (const [name, view] of views) {
    assert.ok(!view.html.includes('星光银行'), name + ' html 不应残留旧名「星光银行」')
    assert.ok(!view.read.includes('星光银行'), name + ' read 不应残留旧名「星光银行」')
  }

  const tasks = starTasksView(s)
  assert.ok(tasks.html.includes('去星光时间银行'))
  assert.ok(!tasks.html.includes('去星光银行'))

  const bank = starBankView(s, 'tasks', null, D1)
  assert.ok(bank.html.includes('aria-label="星光时间银行"'))
  assert.ok(bank.html.includes('星光时间银行</h2>'))
  assert.ok(bank.html.includes('aria-label="星光时间银行页面"'))
  assert.ok(bank.read.startsWith('星光时间银行。'))
  assert.ok(starBankView(s, 'exchange', redeemState(), D1).read.startsWith('星光时间银行，兑换时间。'))

  // 空态 / 提示文案也改名（保留「星光」简称）。
  const noBank = starBankView({profile: {name: '小星'}}, 'tasks', null, D1)
  assert.ok(noBank.html.includes('请家长在星光时间银行设置里看看任务池。'))
  assert.ok(noBank.read.includes('请家长在星光时间银行设置里看看任务池。'))
  const emptyAchSb = fresh()
  assert.equal(saveAchievements(emptyAchSb, []).ok, true)
  const emptyAch = starBankView(player(emptyAchSb), 'ach-all', null, D1)
  assert.ok(emptyAch.html.includes('还没有星光成就，请家长在星光时间银行设置里添加。'))
  assert.ok(emptyAch.read.includes('还没有星光成就，请家长在星光时间银行设置里添加。'))

  // 源码（含注释/aria/read）里不再有旧名，内部标识 starBank 不变。
  const source = readFileSync(new URL('../src/starBankView.js', import.meta.url), 'utf8')
  assert.ok(!source.includes('星光银行'))
  assert.ok(source.includes('星光时间银行'))
  assert.ok(source.includes("data-star-view=\"bank\""))
  assert.ok(source.includes("starBank:tasks"))
  assert.ok(source.includes("action: 'starBank:ach-all'"))
})

// ---------------------------------------------------------------------------
// 图标：成就用奖章，非成就的星光蝶保留
// ---------------------------------------------------------------------------

test('medal replaces starwing on achievement surfaces; starwing stays for tasks/ledger-empty/exchange hints', () => {
  const sb = customState()
  const s = player(sb)
  for (const section of ['ach-all', 'ach-todo', 'ach-done']) {
    const view = starBankView(s, section, null, D1)
    assert.ok(view.html.includes('i-medal'), section + ' 应包含小奖章')
    assert.ok(!view.html.includes('i-starwing'), section + ' 不应再出现蝴蝶')
  }
  const tasks = starTasksView(player(fresh()))
  assert.ok(tasks.html.includes('i-medal'), '任务弹窗的「看星光成就」入口应是奖章')
  assert.ok(!tasks.html.includes('i-starwing'), '非空任务弹窗没有蝴蝶')

  // 与成就无关的 starwing 保留：空任务、空流水、兑换余额不足的提示图标。
  const noBank = starBankView({profile: {name: '小星'}}, 'tasks', null, D1)
  assert.ok(noBank.html.includes('i-starwing'), '空任务仍用星光蝶')
  const emptyLedger = starBankView(player(fresh()), 'ledger', null, D1)
  assert.ok(emptyLedger.html.includes('i-starwing'), '空流水仍用星光蝶')
  const brokeExchange = starBankView(player(fresh()), 'exchange', redeemState(), D1)
  assert.ok(brokeExchange.html.includes('i-starwing'), '余额不足提示仍用星光蝶')
  assert.ok(brokeExchange.html.includes('i-medal'), '页签里的成就入口仍是奖章')
})

// ---------------------------------------------------------------------------
// 无障碍 / 样式约束 / 不引外部资源
// ---------------------------------------------------------------------------

test('views stay accessible, emoji-free and self-contained; CSS keeps 44px targets, focus and reduced motion', () => {
  const sb = customState()
  const s = player(sb)
  assert.equal(confirmAchievement(sb, 'a_single', {date: D1, now: at(D1, 9, 0)}).ok, true)
  const rich = [
    starTasksView(s),
    starTaskLockView(s, sb.daily.tasks[0].id),
    ...STAR_BANK_SECTIONS.map(section => starBankView(s, section, redeemState(), D1))
  ]
  for (const view of rich) {
    assert.match(view.html, /<section role="dialog" aria-modal="true"/)
    assert.doesNotMatch(view.html, /\p{Extended_Pictographic}/u, '界面不使用 emoji')
    assert.ok(!/<img\b/i.test(view.html), '不使用外部图片')
    assert.ok(!/(?:src|href)="https?:/i.test(view.html), '不引用外部资源')
    assert.ok(!/javascript:/i.test(view.html))
    assert.ok(!/on(?:click|error|load)=/i.test(view.html), '不内联脚本事件')
    assert.ok(!/<script/i.test(view.html))
    // 每个 data-act 都必须落在 <button type="button"> 上。
    assert.equal((view.html.match(/data-act="/g) || []).length, (view.html.match(/<button[^>]*type="button"[^>]*data-act="/g) || []).length)
    // 所有按钮都应有可见文字或 aria-label（读得出来）。
    for (const match of view.html.matchAll(/<button\b[^>]*>([\s\S]*?)<\/button>/g)) {
      const text = match[1].replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]+>/g, '').trim()
      const label = attr(match[0], 'aria-label')
      assert.ok(text.length > 0 || label.length > 0, 'button without accessible name: ' + match[0].slice(0, 120))
    }
  }
  // 标识符不重复：一屏内只有一份 #sb-bank-body / 一个当前页签。
  const bank = starBankView(s, 'ach-all', redeemState(), D1).html
  assert.equal((bank.match(/id="sb-bank-body"/g) || []).length, 1)
  assert.equal((bank.match(/aria-selected="true"/g) || []).length, 1)
  assert.equal((bank.match(/aria-pressed="true"/g) || []).length, 1)

  const css = readFileSync(new URL('../src/starBank.css', import.meta.url), 'utf8')
  assert.ok(css.length > 500)
  assert.ok(!/url\s*\(/i.test(css), 'CSS 不引外部资源')
  assert.ok(!/@import/i.test(css))
  assert.ok(!/https?:/i.test(css))
  assert.match(css, /\.sb-panel button:focus-visible/)
  assert.match(css, /prefers-reduced-motion/)
  assert.match(css, /@media\(max-width:620px\)/)
  assert.match(css, /@media\(max-width:400px\)/)
  // 关键触控控件 >= 44px。
  const rules = [
    ['.sb-btn{', 44], ['.sb-bank-tabs .sb-tab{', 44], ['.sb-filter{', 44],
    ['.sb-ach-confirm{', 44], ['.sb-link{', 44], ['.sb-redeem{', 44], ['.sb-speak{', 44]
  ]
  for (const [selector, min] of rules) {
    const start = css.indexOf(selector)
    assert.ok(start >= 0, '缺少样式规则 ' + selector)
    const block = css.slice(start, css.indexOf('}', start) + 1)
    const declared = /min-height:\s*(\d+)px/.exec(block)
    assert.ok(declared, selector + ' 缺少 min-height')
    assert.ok(Number(declared[1]) >= min, selector + ' 触控高度应 >= ' + min + 'px')
  }
  // 窄屏媒体查询里也不能把交互高度压到 44px 以下（逐个检查交互控件在媒体查询内的覆盖值）。
  for (const selector of ['.sb-task-actions .sb-btn{', '.sb-ach-confirm{', '.sb-filter{', '.sb-lock-actions .big{', '.sb-bank-tabs .sb-tab{']) {
    for (const match of css.matchAll(new RegExp(selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '[^}]*min-height:\\s*(\\d+)px', 'g'))) {
      assert.ok(Number(match[1]) >= 44, selector + ' 在窄屏被压到 ' + match[1] + 'px')
    }
  }
})

test('star bank views keep detailed read text and no generic read-all; speakers are per item only', () => {
  const sb = fresh()
  const s = player(sb)
  const views = [
    ['starTasks', starTasksView(s)],
    ['taskLock', starTaskLockView(s, sb.daily.tasks[0].id)],
    ...STAR_BANK_SECTIONS.map(section => [section, starBankView(s, section, redeemState(), D1)])
  ]
  for (const [name, view] of views) {
    assert.ok(!view.html.includes('data-act="say"'), name + ' 不应再有 say 动作')
    assert.ok(!view.html.includes('读给我听'), name + ' 不应再有「读给我听」')
    assert.ok(!/\blisten\b/.test(view.html), name + ' 不应再渲染 listen 工具按钮')
    assert.ok(!view.html.includes('再听一遍'), name + ' 不应再有「再听一遍」')
    checkRead(view.read) // 完整无障碍文本保留；自动朗读由 autoRead 与 main.js 控制。
  }

  // 头部工具：任务弹窗只剩关闭按钮；银行面板只剩余额胶囊 + 关闭按钮。
  const taskTools = /<div class="tools">([\s\S]*?)<\/div>/.exec(starTasksView(s).html)
  assert.ok(taskTools)
  assert.equal((taskTools[1].match(/<button/g) || []).length, 1)
  assert.ok(taskTools[1].includes('data-act="exit"'))
  assert.ok(!taskTools[1].includes('data-act="say"'))

  const bankTools = /<div class="tools">([\s\S]*?)<\/div>/.exec(starBankView(s, 'tasks', null, D1).html)
  assert.ok(bankTools)
  assert.equal((bankTools[1].match(/<button/g) || []).length, 1)
  assert.ok(bankTools[1].includes('data-act="exit"') && bankTools[1].includes('sb-balance'))
  assert.ok(!bankTools[1].includes('data-act="say"'))

  // 源码层面：没有通用「读给我听」/ say 按钮；具体条目使用自己的喇叭。
  const source = readFileSync(new URL('../src/starBankView.js', import.meta.url), 'utf8')
  assert.ok(!source.includes('读给我听'))
  assert.ok(!/ib\(\s*'say'/.test(source))
  assert.ok(source.includes("i('speak')"))
})

test('star bank voice copy and per-item speech use actual content without leaking HTML or undefined', () => {
  assert.equal(STAR_BANK_WELCOME, '欢迎来到星光时间银行！看看今日任务和星光成就吧。家长开启加时后，星光可以兑换游玩时间哦。')
  assert.equal(STAR_TASKS_INTRO, '今天的小任务都在这里啦，完成以后请家长确认，就能攒下星光哦！')
  assert.equal(STAR_ACHIEVEMENTS_INTRO, '每一份小坚持都会发光，完成成就后请家长确认，就能领到星光奖励啦！')
  for (const copy of [STAR_BANK_WELCOME, STAR_TASKS_INTRO, STAR_ACHIEVEMENTS_INTRO]) {
    checkRead(copy)
    assert.ok(!copy.includes('餐桌小帮手') && !copy.includes('坚持一周'), '固定引导不含具体任务/成就信息')
  }

  // 单条任务：实际名称、描述、奖励与状态；不自动进入固定引导。
  const sb = fresh()
  const s = player(sb)
  const task = sb.daily.tasks[0]
  assert.equal(taskSpeech(task), task.name + '。' + task.desc + '完成可得 ' + task.reward + ' 颗星光，做完以后，请家长输入密码确认。')
  assert.equal(completeTask(sb, task.id, {date: D1, now: at(D1, 9, 5)}).ok, true)
  assert.equal(taskSpeech(sb.daily.tasks[0]), task.name + '。' + task.desc + '这个任务完成啦，已获得 ' + task.reward + ' 颗星光。')
  assert.equal(
    taskSpeech({name: '认真<b>练琴</b> & 说说感受', desc: '给家人听 & 说说感受', reward: 7, done: false}),
    '认真<b>练琴</b> & 说说感受。给家人听 & 说说感受。完成可得 7 颗星光，做完以后，请家长输入密码确认。'
  )
  assert.equal(
    taskSpeech({name: ' ', desc: '', reward: 0, done: false}),
    '未命名任务。完成这个小任务，就能得到星光啦。完成可得 0 颗星光，做完以后，请家长输入密码确认。'
  )
  for (const text of [STAR_BANK_WELCOME, STAR_TASKS_INTRO, STAR_ACHIEVEMENTS_INTRO, taskSpeech(task)]) {
    assert.doesNotMatch(text, /undefined|null|NaN|<[^>]*>/)
  }

  // 单条成就：实际名称、描述、类型进度、奖励与状态。
  const base = {name: '小小故事家', desc: '为岛上的小伙伴编一个故事', type: 'single', target: 1, reward: 10, repeatable: false, enabled: true, completed: false, progress: 0, completedCount: 0, lastConfirmDate: ''}
  assert.equal(achievementSpeech(base, D1), '小小故事家。为岛上的小伙伴编一个故事。达成奖励 10 颗星光。现在还没有完成。')
  assert.equal(achievementSpeech({...base, type: 'progress', name: '耐心小画家', desc: '完成 5 次画作。', target: 5, progress: 2, reward: 5}, D1),
    '耐心小画家。完成 5 次画作。需要完成 5 次，已完成 2 次。达成奖励 5 颗星光。现在还没有完成。')
  assert.equal(achievementSpeech({...base, type: 'streak', name: '坚持一周', desc: '连续 7 天完成每天的 3 个任务，每天请家长确认一次。', target: 7, progress: 2, reward: 10, repeatable: true, lastConfirmDate: D1}, D1),
    '坚持一周。连续 7 天完成每天的 3 个任务，每天请家长确认一次。需要连续坚持 7 天，已坚持 2 天。达成奖励 10 颗星光。今天已经确认过啦。')
  assert.equal(achievementSpeech({...base, name: '完成的单次', completed: true, completedCount: 1}, D1),
    '完成的单次。为岛上的小伙伴编一个故事。达成奖励 10 颗星光。这个成就已经完成啦。')
  assert.equal(achievementSpeech({...base, type: 'streak', name: '完成连续', desc: '每天坚持', target: 1, progress: 1, reward: 5, repeatable: false, completed: true, lastConfirmDate: D1}, D1),
    '完成连续。每天坚持。需要连续坚持 1 天，已坚持 1 天。达成奖励 5 颗星光。这个成就已经完成啦。')
  assert.equal(achievementSpeech({...base, type: 'streak', name: '坚持三天', desc: '连续 3 天完成每天的 3 个任务，每天请家长确认一次。', target: 3, progress: 0, reward: 5, repeatable: true, completed: true, completedCount: 2}, D1),
    '坚持三天。连续 3 天完成每天的 3 个任务，每天请家长确认一次。新一轮，需要连续坚持 3 天，已坚持 0 天。达成奖励 5 颗星光。已经完成过 2 次，可以再来一轮。')
  assert.equal(achievementSpeech({...base, name: '旧成就', desc: '旧的说明', enabled: false}, D1),
    '旧成就。旧的说明。这个成就已经停用啦。')
  assert.equal(achievementSpeech({...base, name: ' ', desc: ''}, D1),
    '未命名成就。完成这个成就，就能得到星光奖励。达成奖励 10 颗星光。现在还没有完成。')
  assert.equal(achievementSpeech({...base, name: '含<b>标签</b>', desc: '说明 & "引号"'}, D1),
    '含<b>标签</b>。说明 & "引号"。达成奖励 10 颗星光。现在还没有完成。')
  for (const text of [achievementSpeech(base, D1), achievementSpeech({...base, type: 'progress'}, D1)]) {
    assert.doesNotMatch(text, /undefined|null|NaN/)
  }

  // 真实默认成就也能读（坚持一周 0/7 天）。
  const real = listAchievements(sb, 'all')[0]
  assert.match(achievementSpeech(real, D1), /^坚持一周。.+需要连续坚持 7 天，已坚持 0 天。达成奖励 10 颗星光。/)
})

test('every task and achievement has a 44px manual speaker; autoRead only covers the two intros', () => {
  const sb = fresh()
  const s = player(sb)

  // 主岛任务弹窗与银行任务页共用卡片：每条任务都有手动喇叭。
  for (const [name, view] of [['starTasks', starTasksView(s)], ['bank-tasks', starBankView(s, 'tasks', null, D1)]]) {
    assert.equal(view.autoRead, STAR_TASKS_INTRO, name + ' autoRead')
    assert.ok(!view.autoRead.includes(sb.daily.tasks[0].name), '自动引导不逐条念任务')
    for (const task of sb.daily.tasks) {
      const button = buttonTag(view.html, 'taskSpeak:' + task.id)
      assert.ok(button, name + ' missing task speaker for ' + task.id)
      assert.ok(button.includes('i-speak'), 'speaker icon')
      assert.ok(button.includes('sb-speak') && button.includes('circle'), 'round speaker class')
      assert.equal(ariaLabelOf(button), '朗读任务：' + task.name)
      assert.ok(!isDisabled(button), 'speaker remains usable after task is done')
    }
    assert.equal((view.html.match(/data-act="taskSpeak:/g) || []).length, 3)
    assert.ok(!view.html.includes('data-act="say"'))
  }

  // 每条成就（含已完成/停用）都有手动喇叭，位于卡片底部 .sb-ach-actions 的最左侧（与徽章左对齐），确认按钮靠右。
  const ach = starBankView(s, 'ach-all', null, D1)
  assert.equal(ach.autoRead, STAR_ACHIEVEMENTS_INTRO)
  for (const a of listAchievements(sb, 'all')) {
    const card = cardOf(ach.html, a.id)
    const button = buttonTag(card, 'achSpeak:' + a.id)
    assert.ok(button, 'missing achievement speaker for ' + a.id)
    assert.ok(button.includes('i-speak') && button.includes('sb-speak') && button.includes('circle'))
    assert.equal(ariaLabelOf(button), '朗读成就：' + a.name)
    assert.ok(!isDisabled(button))
    const actionRow = card.indexOf('class="sb-ach-actions"')
    const speakerIndex = card.indexOf('achSpeak:' + a.id)
    const confirmIndex = card.indexOf('class="sb-ach-confirm')
    assert.ok(actionRow >= 0 && actionRow < speakerIndex && speakerIndex < confirmIndex, 'speaker comes first (left) and confirm follows (right) in the action row')
  }
  const css = readFileSync(new URL('../src/starBank.css', import.meta.url), 'utf8')
  assert.match(css, /\.sb-ach-actions\{[^}]*justify-content:space-between[^}]*width:100%/s, 'actions span the card width with speaker left / confirm right')
  assert.equal((ach.html.match(/data-act="achSpeak:/g) || []).length, 4)
  // 筛选只改当前列表，仍在成就页；autoRead 仍是同一句，由 main.js 只在进入成就时播放。
  for (const section of ['ach-all', 'ach-todo', 'ach-done']) {
    assert.equal(starBankView(s, section, null, D1).autoRead, STAR_ACHIEVEMENTS_INTRO, section + ' autoRead')
  }
  // 锁定页也有同一任务的手动喇叭，但不自动读。
  const lock = starTaskLockView(s, sb.daily.tasks[0].id)
  assert.equal(lock.autoRead, '')
  assert.ok(buttonTag(lock.html, 'taskSpeak:' + sb.daily.tasks[0].id).includes('i-speak'))
  // 兑换 / 流水保持静默；空任务/空成就/无星光存档不自动播报任何文案。
  for (const section of ['exchange', 'ledger']) {
    assert.equal(starBankView(s, section, redeemState(), D1).autoRead, '')
  }
  const old = {profile: {name: '小星'}}
  assert.equal(starTasksView(old).autoRead, '')
  assert.equal(starBankView(old, 'tasks', null, D1).autoRead, '')
  assert.equal(starBankView(old, 'ach-all', null, D1).autoRead, '')
  const emptyAch = fresh()
  assert.equal(saveAchievements(emptyAch, []).ok, true)
  const emptyAchView = starBankView(player(emptyAch), 'ach-all', null, D1)
  assert.equal(emptyAchView.autoRead, '')
  assert.ok(!emptyAchView.html.includes('achSpeak:'))
  assert.equal(starTaskLockView(s, 'missing_task').autoRead, '')
})

test('clock shortcut and bank prioritize redemption restrictions over low balance',()=>{
  const s=player(fresh())
  for(const [redeemReason,label] of [['already_redeemed','已兑换'],['bonus_disabled','未开启'],['cutoff','已截止']]){
    const state={redeemReason,canRedeem:false,redeemOptions:[]}
    const {options}=exchangeChoices(s,state)
    assert.equal(options.length,3)
    assert.ok(options.every(o=>o.disabled&&o.stateText===label))
    const {html}=starBankView(s,'exchange',state,D1)
    assert.ok(html.includes('>'+label+'</span>'))
    assert.ok(!html.includes('还差'))
  }
})

test('exchange text shows today’s effective cutoff without changing the saved family rule',()=>{
  const s=player(fresh())
  for(const [effectiveCutoff,label] of [[1210,'20:10'],[1440,'次日 00:00']]){
    const state=redeemState({cutoff:1200,effectiveCutoff})
    const {html}=starBankView(s,'exchange',state,D1)
    assert.ok(html.includes('今日游玩截止：<b>'+label+'</b>'))
    assert.equal(exchangeChoices(s,state).cutoff,label)
    assert.equal(state.cutoff,1200)
  }
})
