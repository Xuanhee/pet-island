// 星光时间银行 · 纯视图模块（只拼 HTML 字符串：不碰 DOM / 存储 / 业务流程 / 家长 PIN）。
//
// 由 main.js 在 show() / makePanel 中接线（建议）：
//   page === 'starTasks'     -> starTasksView(s)                           今日星光任务弹窗
//   page === 'starTaskLock'  -> starTaskLockView(s, lockedTaskId)          任务执行锁定页
//   page === 'starBank'      -> starBankView(s, sub, playLimit.snapshot(), today())
// 样式见 starBank.css；需在 main.js 顶部加 `import './starBank.css'`
// （不要在本模块里 import CSS，否则 node:test 无法直接 import 本模块做纯字符串断言）。
//
// 约定：
//   - 本模块只渲染 data-act 按钮，不处理点击、不验 PIN、不改状态；
//   - 所有动态文本（任务名 / 说明 / 成就名 / 备注 / 昵称）都经过 esc()，可安全用于 HTML 与 aria-label；
//   - 今日任务、成就、流水、可兑换档位一律通过 starBank.js 的查询函数读取
//     （dailySummary / listAchievements / listLedger / redeemOptions / REDEEM_OPTIONS）；
//   - 动作名：
//       任务弹窗 / 任务页：taskStart:<id>、taskFinish:<id>、taskSpeak:<id>；锁定页：taskCancel、taskFinish:<id>、taskSpeak:<id>
//       银行页签/筛选：starBank:tasks|ach-all|ach-todo|ach-done|exchange|ledger
//       成就确认：starAchieve:<id>、手动朗读：achSpeak:<id>；兑换：starRedeem:<5|10|15>；关闭：exit
//   - 朗读：欢迎语、今日任务通用介绍、星光成就通用介绍由 main.js 选择性自动播报；
//     每条具体任务/成就另带手动喇叭（taskSpeak:<id> / achSpeak:<id>），不自动逐条朗读；
//     read 仍返回完整无障碍描述，autoRead 是允许自动播报的固定引导（无内容时为空）。
//   - 锁定页不含 exit/close，也不含任何倒计时元素；接线时请在锁定期间屏蔽遮罩点击 / Esc / playClock。

import {i, ib, button, big} from './views.js'
import {nameOf} from './profile.js'
import {
  REDEEM_OPTIONS, LEDGER_LIMIT, localDateKey,
  dailySummary, listAchievements, listLedger, redeemOptions
} from './starBank.js'

// ---------------------------------------------------------------------------
// 导出常量 / 小工具
// ---------------------------------------------------------------------------

/** 银行面板支持的区段（也就是 run('starBank:...') 里 k 的规范取值）。 */
export const STAR_BANK_SECTIONS = Object.freeze(['tasks', 'ach-all', 'ach-todo', 'ach-done', 'exchange', 'ledger'])

/** 四个页签（成就筛选的当前项会高亮「星光成就」页签）。 */
export const STAR_BANK_TABS = Object.freeze([
  {id: 'tasks', label: '今日任务', icon: 'star', action: 'starBank:tasks'},
  {id: 'ach-all', label: '星光成就', icon: 'medal', action: 'starBank:ach-all'},
  {id: 'exchange', label: '兑换时间', icon: 'clock', action: 'starBank:exchange'},
  {id: 'ledger', label: '星光流水', icon: 'book', action: 'starBank:ledger'}
])

// 2026-12-24 语音播报：只有这三句固定引导会自动朗读；具体任务/成就只在点击喇叭时朗读。
export const STAR_BANK_WELCOME = '欢迎来到星光时间银行！看看今日任务和星光成就吧。家长开启加时后，星光可以兑换游玩时间哦。'
export const STAR_TASKS_INTRO = '今天的小任务都在这里啦，完成以后请家长确认，就能攒下星光哦！'
export const STAR_ACHIEVEMENTS_INTRO = '每一份小坚持都会发光，完成成就后请家长确认，就能领到星光奖励啦！'

const SECTION_ALIASES = Object.freeze({
  '': 'tasks', tasks: 'tasks', task: 'tasks', today: 'tasks', owl: 'tasks', bank: 'tasks',
  'ach-all': 'ach-all', ach: 'ach-all', all: 'ach-all', achievements: 'ach-all', achievement: 'ach-all',
  'ach-todo': 'ach-todo', todo: 'ach-todo', incomplete: 'ach-todo', uncompleted: 'ach-todo',
  'ach-done': 'ach-done', done: 'ach-done', completed: 'ach-done',
  exchange: 'exchange', redeem: 'exchange', time: 'exchange',
  ledger: 'ledger', history: 'ledger'
})

/**
 * 把入口传来的 section 归一成 STAR_BANK_SECTIONS 之一（未知值回落到今日任务）。
 * 兼容：achievements -> ach-all、todo -> ach-todo、done -> ach-done、redeem -> exchange 等。
 * @param {string} [section]
 * @returns {'tasks'|'ach-all'|'ach-todo'|'ach-done'|'exchange'|'ledger'}
 */
export function normalizeStarBankSection(section) {
  const key = typeof section === 'string' ? section.trim().toLowerCase() : ''
  return Object.hasOwn(SECTION_ALIASES, key) ? SECTION_ALIASES[key] : 'tasks'
}

const ESCAPES = {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}
const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ESCAPES[ch])
const text = value => (typeof value === 'string' ? value : value == null ? '' : String(value))
const finite = value => (Number.isFinite(Number(value)) ? Number(value) : 0)
const intOr = (value, fallback = 0) => (Number.isFinite(Number(value)) ? Math.trunc(Number(value)) : fallback)

// 和 views.js#button 同样格式，但会先转义 aria-label（button() 不会转义 label）。
function btn(act, content, cls = '', label = '', disabled = false) {
  return button(act, content, cls, label ? esc(label) : '', disabled === true)
}

function emptyState(title, hint = '', icon = 'starwing') {
  return '<div class="sb-empty">' + i(icon) + '<b>' + esc(title) + '</b>' +
    (hint ? '<span>' + esc(hint) + '</span>' : '') + '</div>'
}

const sbOf = s => (s && typeof s === 'object' && s.starBank && typeof s.starBank === 'object' ? s.starBank : null)

function resolveDay(day, playState, sb) {
  if (typeof day === 'string' && day) return day
  if (playState && typeof playState.day === 'string' && playState.day) return playState.day
  if (sb && sb.daily && typeof sb.daily.date === 'string' && sb.daily.date) return sb.daily.date
  return localDateKey()
}

// 分钟数（0..1440）或现成的 "HH:MM" 文字 -> 展示用截止时间；null / undefined = 不限制。
function cutoffText(cutoff) {
  if (cutoff === null || cutoff === undefined || cutoff === '') return '不限制'
  if (typeof cutoff === 'number' && Number.isFinite(cutoff)) {
    if (cutoff === 1440) return '次日 00:00'
    const minutes = Math.max(0, Math.min(1439, Math.round(cutoff)))
    return String(Math.floor(minutes / 60)).padStart(2, '0') + ':' + String(minutes % 60).padStart(2, '0')
  }
  if (typeof cutoff === 'string') return cutoff
  return '不限制'
}

function friendlyDay(date) {
  const match = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(typeof date === 'string' ? date : '')
  if (!match) return ''
  return Number(match[2]) + '月' + Number(match[3]) + '日'
}

// ---------------------------------------------------------------------------
// 共享小组件：星光值标签、星级
// ---------------------------------------------------------------------------

// 金色星形小标签。prefix 例：'+'（任务）、'奖励 +'（成就）。
function rewardTag(reward, {prefix = '+', label = '星光值'} = {}) {
  const amount = Math.max(0, intOr(reward, 0))
  return '<span class="sb-reward" aria-label="' + esc(label + ' ' + amount + ' 星光') + '">' +
    i('star') + '<b>' + esc(prefix + amount) + '</b> 星光</span>'
}

function starsMarkup(count) {
  let out = ''
  for (let n = 0; n < count; n++) out += '<span class="sb-star" aria-hidden="true">' + i('star') + '</span>'
  return '<span class="sb-stars" role="img" aria-label="' + count + ' 星">' + out + '</span>'
}

// ---------------------------------------------------------------------------
// 今日任务列表（任务弹窗和银行「今日任务」页共用同一套卡片）
// ---------------------------------------------------------------------------

function taskCard(task, index) {
  const id = text(task?.id)
  const done = task?.done === true
  const name = text(task?.name).trim() || '未命名任务'
  const desc = text(task?.desc).trim()
  const status = done
    ? '<span class="sb-task-status done">' + i('check') + '已做完</span>'
    : '<span class="sb-task-status todo">' + i('clock') + '待完成</span>'
  const action = done
    ? '<span class="sb-task-seal" role="img" aria-label="已完成，已做完">' + i('check') + '</span>'
    : '<div class="sb-task-actions">' +
        btn('taskStart:' + esc(id), i('next') + '<span>去完成</span>', 'sb-btn sb-go', '去完成：' + name) +
        btn('taskFinish:' + esc(id), i('check') + '<span>已经做完</span>', 'sb-btn sb-finish', '已经做完：' + name + '，请家长确认') +
      '</div>'
  const speak = btn('taskSpeak:' + esc(id), i('speak'), 'circle sb-speak', '朗读任务：' + name)
  return '<article class="sb-task-card' + (done ? ' done' : '') + '" role="listitem" data-task-id="' + esc(id) + '"' +
      (done ? ' data-done="true"' : '') + '>' +
    '<div class="sb-task-head">' +
      '<span class="sb-task-no" aria-hidden="true">' + (index + 1) + '</span>' +
      '<div class="sb-task-text">' +
        '<h3 class="sb-task-name">' + esc(name) + '</h3>' +
        '<p class="sb-task-desc">' + (desc ? esc(desc) : '完成这个小任务，就能得到星光啦。') + '</p>' +
        '<div class="sb-task-meta">' + rewardTag(task?.reward, {prefix: '+', label: '完成可得'}) + status + speak + '</div>' +
      '</div>' +
    '</div>' +
    action +
  '</article>'
}

function spoken(value, fallback = '') {
  const sentence = text(value).trim() || fallback
  return sentence && !/[。！？!?…]$/.test(sentence) ? sentence + '。' : sentence
}

/**
 * 单条任务的朗读文本（仅手动喇叭使用；使用当前实际任务内容，不放进固定自动引导）。
 * @param {object} task 今日任务快照
 * @returns {string}
 */
export function taskSpeech(task) {
  const name = text(task?.name).trim() || '未命名任务'
  const desc = spoken(task?.desc, '完成这个小任务，就能得到星光啦。')
  const reward = Math.max(0, intOr(task?.reward, 0))
  if (task?.done === true) {
    return name + '。' + desc + '这个任务完成啦，已获得 ' + reward + ' 颗星光。'
  }
  return name + '。' + desc + '完成可得 ' + reward + ' 颗星光，做完以后，请家长输入密码确认。'
}

/**
 * 今日任务卡片列表（纯 HTML 字符串，可供任务弹窗 / 银行任务页 / 其它入口复用）。
 * 未完成任务有 taskStart:<id> 与 taskFinish:<id>；已完成只显示对勾与「已做完」。
 * @param {object} s 游戏状态（含 s.starBank）
 * @returns {string}
 */
export function starTaskList(s) {
  const summary = dailySummary(sbOf(s))
  if (!summary.tasks.length) return emptyState('今天还没有星光任务', '请家长在星光时间银行设置里看看任务池。', 'starwing')
  return '<div class="sb-task-list" role="list" aria-label="今日星光任务">' +
    summary.tasks.map((task, index) => taskCard(task, index)).join('') + '</div>'
}

function taskSummaryHtml(summary) {
  const total = Math.max(0, intOr(summary.total, 0))
  const done = Math.max(0, Math.min(total, intOr(summary.done, 0)))
  const complete = total > 0 && done >= total
  const pips = summary.tasks.map(task => '<span class="sb-pip' + (task?.done === true ? ' on' : '') + '"></span>').join('')
  return '<div class="sb-task-summary">' +
    '<div class="sb-task-progress" role="progressbar" aria-valuemin="0" aria-valuemax="' + total + '" aria-valuenow="' + done + '" aria-label="今日任务完成进度">' +
      '<span class="sb-pips" aria-hidden="true">' + pips + '</span><b>已完成 ' + done + ' / ' + total + '</b>' +
    '</div>' +
    '<span class="sb-task-hint">' + (complete ? '今天的小任务都做完啦，真棒！' : '完成以后，请家长输入密码确认。') + '</span>' +
  '</div>'
}

function tasksRead(s) {
  const summary = dailySummary(sbOf(s))
  if (!summary.tasks.length) return '今天还没有星光任务。请家长在星光时间银行设置里看看任务池。'
  const parts = summary.tasks.map(task => {
    const name = text(task?.name).trim() || '未命名任务'
    return name + '，' + Math.max(0, intOr(task?.reward, 0)) + ' 颗星光，' + (task?.done === true ? '已做完' : '待完成')
  })
  const ending = summary.done >= summary.total ? '今天的小任务都做完啦，真棒！' : '完成以后，请家长输入密码确认。'
  return '今日星光任务，已完成 ' + summary.done + ' / ' + summary.total + '。' + parts.join('；') + '。' + ending
}

/**
 * 今日星光任务弹窗（主岛右上角星形入口 / 银行任务木牌打开）。
 * @param {object} s 游戏状态
 * @returns {{html: string, read: string}}
 */
export function starTasksView(s) {
  const summary = dailySummary(sbOf(s))
  const html = '<section role="dialog" aria-modal="true" aria-label="今日星光任务" class="panel sb-panel sb-tasks-panel" data-star-view="tasks">' +
    '<header><h2>' + i('star') + '今日星光任务</h2><div class="tools">' +
      ib('exit', 'close', '关闭', 'close') +
    '</div></header>' +
    '<div class="content">' +
      (summary.total ? taskSummaryHtml(summary) : '') +
      starTaskList(s) +
      '<p class="sb-note">' + i('owl') + '<span>这些任务是在爪爪岛以外完成的哦。点「去完成」会先暂停计时，做完再请家长确认。</span></p>' +
      '<div class="row sb-task-links">' +
        big('starBank:tasks', 'bank', '去星光时间银行', 'small gold') +
        big('starBank:ach-all', 'medal', '看星光成就', 'small') +
      '</div>' +
    '</div>' +
  '</section>'
  return {html, read: tasksRead(s), autoRead: summary.tasks.length ? STAR_TASKS_INTRO : ''}
}

// ---------------------------------------------------------------------------
// 任务执行锁定页（没有关闭 / 退出，也没有倒计时圆环）
// ---------------------------------------------------------------------------

function lockStarsHtml() {
  return '<div class="sb-lock-sky" aria-hidden="true">' +
    ['s1', 's2', 's3', 's4', 's5', 's6'].map(cls => '<span class="sb-sky-star ' + cls + '">' + i('star') + '</span>').join('') +
  '</div>'
}

function lockCheer(name) {
  // 整句放同一个文本节点，方便朗读与测试断言「加油呀！{昵称}」连续出现。
  return '<p class="sb-lock-cheer"><b>加油呀！' + esc(name) + '</b></p>'
}

function lockMissingView(name) {
  return {
    html: '<section role="dialog" aria-modal="true" aria-label="星光任务" class="panel narrow sb-panel sb-lock-panel" data-star-view="lock" data-lock-missing="true">' +
      lockStarsHtml() +
      '<div class="content sb-lock-content">' +
        '<div class="sb-lock-owl" aria-hidden="true">' + i('owl') + '</div>' +
        lockCheer(name) +
        '<div class="sb-lock-missing"><b>这个任务已经不在今天的列表里了</b><span>新的一天开始啦，回到任务列表看看吧。</span></div>' +
        '<div class="row sb-lock-actions">' +
          btn('taskCancel', i('back') + '<span>取消任务</span>', 'big small sb-lock-cancel', '取消任务，回到任务列表') +
        '</div>' +
      '</div>' +
    '</section>',
    read: '加油呀！' + name + '。这个任务已经不在今天的列表里了，回到任务列表看看吧。',
    autoRead: ''
  }
}

/**
 * 任务执行锁定页：显示「加油呀！{nameOf(s)}」、任务名与说明、取消任务与已经做完。
 * 不含 exit / close / 倒计时元素。taskId 已不在今日任务里时给出只带 taskCancel 的安全回落页。
 * @param {object} s 游戏状态
 * @param {string} taskId 今日任务 id
 * @returns {{html: string, read: string}}
 */
export function starTaskLockView(s, taskId) {
  const name = nameOf(s)
  const id = text(taskId)
  const task = dailySummary(sbOf(s)).tasks.find(item => item.id === id) || null
  if (!task) return lockMissingView(name)
  const taskName = text(task.name).trim() || '未命名任务'
  const desc = text(task.desc).trim()
  const html = '<section role="dialog" aria-modal="true" aria-label="正在完成星光任务：' + esc(taskName) + '" class="panel narrow sb-panel sb-lock-panel" data-star-view="lock" data-task-id="' + esc(id) + '">' +
    lockStarsHtml() +
    '<div class="content sb-lock-content">' +
      '<div class="sb-lock-owl" aria-hidden="true">' + i('owl') + '</div>' +
      lockCheer(name) +
      '<article class="sb-lock-task">' +
        '<div class="sb-lock-kicker-row"><span class="sb-lock-kicker">' + i('star') + '正在完成的小任务</span>' +
          btn('taskSpeak:' + esc(id), i('speak'), 'circle sb-speak', '朗读任务：' + taskName) +
        '</div>' +
        '<h2 class="sb-lock-name">' + esc(taskName) + '</h2>' +
        '<p class="sb-lock-desc">' + (desc ? esc(desc) : '按自己的节奏，认真完成它吧。') + '</p>' +
        rewardTag(task.reward, {prefix: '+', label: '完成可得'}) +
      '</article>' +
      '<p class="sb-lock-note">' + i('star') + '游玩计时先暂停啦，做完再请家长确认。</p>' +
      '<div class="row sb-lock-actions">' +
        btn('taskCancel', i('back') + '<span>取消任务</span>', 'big small sb-lock-cancel', '取消任务，回到任务列表') +
        btn('taskFinish:' + esc(id), i('check') + '<span>已经做完</span>', 'big gold sb-lock-finish', '已经做完：' + taskName + '，请家长确认') +
      '</div>' +
    '</div>' +
  '</section>'
  const read = '加油呀！' + name + '。正在完成：' + taskName + '。' + (desc || '') + '做完以后，请家长输入密码确认。'
  return {html, read, autoRead: ''}
}

// ---------------------------------------------------------------------------
// 星光成就
// ---------------------------------------------------------------------------

const ACH_KIND = {single: '单独成就', progress: '进度成就', streak: '连续成就'}

// 按钮状态机：按类型、是否可重复、今天是否已确认、是否已停用给出按钮文案与 disabled。
function achievementState(a, day) {
  if (a?.enabled === false) {
    return {key: 'off', disabled: true, label: '已停用', icon: 'lock', reason: '这个成就已停用'}
  }
  if (a?.type === 'streak') {
    // 不可重复的连续成就一旦达成就是「已完成」，即使今天刚确认过也优先显示已完成。
    if (a.completed && !a.repeatable) {
      return {key: 'done', disabled: true, label: '已完成', icon: 'check', reason: '已经完成'}
    }
    if (a.lastConfirmDate === day) {
      return {key: 'streak-today', disabled: true, label: '今天已确认', icon: 'check', reason: '今天已经确认过'}
    }
    if (a.completed && a.repeatable) {
      return intOr(a.progress, 0) > 0
        ? {key: 'repeat-progress', disabled: false, label: '再连续一天', icon: 'check', reason: ''}
        : {key: 'repeat-new', disabled: false, label: '开始新一轮', icon: 'plus', reason: ''}
    }
    return {key: 'streak-ready', disabled: false, label: '确认今天', icon: 'check', reason: ''}
  }
  if (a?.completed && !a?.repeatable) {
    return {key: 'done', disabled: true, label: '已完成', icon: 'check', reason: '已经完成'}
  }
  if (a?.completed && a?.repeatable) {
    return a.type === 'progress'
      ? {key: 'repeat', disabled: false, label: '再完成一轮', icon: 'plus', reason: ''}
      : {key: 'repeat', disabled: false, label: '再来一次', icon: 'plus', reason: ''}
  }
  if (a?.type === 'progress') {
    return {key: 'progress', disabled: false, label: '确认一次', icon: 'check', reason: ''}
  }
  return {key: 'ready', disabled: false, label: '确认完成', icon: 'check', reason: ''}
}

/**
 * 单条成就的朗读文本（仅手动喇叭使用；使用当前实际成就内容与状态，不放进固定自动引导）。
 * @param {object} a 成就（含运行记录合并后的字段）
 * @param {string} [day] 本地日历日 YYYY-M-D，用于判断连续成就「今天已确认」
 * @returns {string}
 */
export function achievementSpeech(a, day) {
  const name = text(a?.name).trim() || '未命名成就'
  const desc = spoken(a?.desc, '完成这个成就，就能得到星光奖励。')
  const reward = Math.max(0, intOr(a?.reward, 0))
  const parts = [name + '。', desc]
  if (a?.enabled === false) {
    parts.push('这个成就已经停用啦。')
    return parts.join('')
  }
  const type = a?.type
  if (type === 'streak' || type === 'progress') {
    const target = Math.max(1, intOr(a?.target, 1))
    const progress = Math.max(0, Math.min(target, intOr(a?.progress, 0)))
    const repeating = a?.completed === true && a?.repeatable === true && progress === 0
    if (repeating) parts.push('新一轮，')
    parts.push(type === 'streak'
      ? '需要连续坚持 ' + target + ' 天，已坚持 ' + progress + ' 天。'
      : '需要完成 ' + target + ' 次，已完成 ' + progress + ' 次。')
  }
  parts.push('达成奖励 ' + reward + ' 颗星光。')
  if (a?.completed === true && a?.repeatable !== true) {
    parts.push('这个成就已经完成啦。')
  } else if (type === 'streak' && a?.lastConfirmDate === day) {
    parts.push('今天已经确认过啦。')
  } else if (a?.completed === true && a?.repeatable === true) {
    const count = Math.max(0, intOr(a?.completedCount, 0))
    parts.push(count > 0 ? '已经完成过 ' + count + ' 次，可以再来一轮。' : '可以再来一轮。')
  } else {
    parts.push('现在还没有完成。')
  }
  return parts.join('')
}

function achievementKindHtml(a) {
  let out = '<span class="sb-ach-kind">' + (ACH_KIND[a?.type] || '成就') + '</span>'
  if (a?.repeatable === true) out += '<span class="sb-ach-kind repeat">可重复</span>'
  if (a?.enabled === false) out += '<span class="sb-ach-kind off">已停用</span>'
  return out
}

function achievementProgressHtml(a, day) {
  if (a?.type === 'single') return ''
  const target = Math.max(1, intOr(a?.target, 1))
  const progress = Math.max(0, Math.min(target, intOr(a?.progress, 0)))
  const percent = Math.round((progress / target) * 100)
  const repeating = a?.completed === true && a?.repeatable === true && progress === 0
  const label = a?.type === 'streak'
    ? (repeating ? '新一轮 ' : '连续 ') + progress + ' / ' + target + ' 天'
    : (repeating ? '新一轮 ' : '进度 ') + progress + ' / ' + target
  let extra = ''
  if (a?.type === 'streak') {
    if (a.lastConfirmDate === day) {
      extra += '<span class="sb-ach-today">' + i('check') + '今天已确认</span>'
    } else if (a.lastConfirmDate) {
      const when = friendlyDay(a.lastConfirmDate)
      extra += '<span class="sb-ach-last">上次确认：' + esc(when || a.lastConfirmDate) + '</span>'
    }
  }
  return '<div class="sb-ach-progress" role="progressbar" aria-valuemin="0" aria-valuemax="' + target + '" aria-valuenow="' + progress + '" aria-label="' + esc(label) + '">' +
      '<span class="sb-ach-track" aria-hidden="true"><i style="width:' + percent + '%"></i></span><b>' + esc(label) + '</b>' +
    '</div>' +
    (extra ? '<div class="sb-ach-extra">' + extra + '</div>' : '')
}

function achievementRecordHtml(a, state) {
  const count = Math.max(0, intOr(a?.completedCount, 0))
  if (count > 0) return '<span class="sb-ach-record done">' + i('check') + '已完成 ×' + count + '</span>'
  if (a?.enabled === false) return '<span class="sb-ach-record muted">' + i('lock') + '已停用</span>'
  if (state.key === 'done') return '<span class="sb-ach-record done">' + i('check') + '已完成</span>'
  return '<span class="sb-ach-record">' + i('star') + '还没完成</span>'
}

function achievementCard(a, day) {
  const id = text(a?.id)
  const name = text(a?.name).trim() || '未命名成就'
  const desc = text(a?.desc).trim()
  const stars = Math.max(1, Math.min(3, intOr(a?.stars, 1)))
  const state = achievementState(a, day)
  const buttonLabel = state.disabled
    ? state.label + '：' + name + '（' + state.reason + '）'
    : state.label + '：' + name
  const action = btn('starAchieve:' + esc(id), i(state.icon) + '<span>' + state.label + '</span>',
    'sb-ach-confirm' + (state.disabled ? '' : ' gold'), buttonLabel, state.disabled)
  const speak = btn('achSpeak:' + esc(id), i('speak'), 'circle sb-speak', '朗读成就：' + name)
  const classes = ['sb-ach-card', 'type-' + (ACH_KIND[a?.type] ? a.type : 'single')]
  if (a?.completed === true) classes.push('completed')
  if (a?.enabled === false) classes.push('off')
  if (a?.repeatable === true) classes.push('repeatable')
  return '<article class="' + classes.join(' ') + '" role="listitem" data-achievement-id="' + esc(id) + '"' +
      ' data-type="' + esc(text(a?.type) || 'single') + '" data-ach-state="' + state.key + '"' +
      ' data-completed="' + (a?.completed === true ? 'true' : 'false') + '"' +
      ' data-repeatable="' + (a?.repeatable === true ? 'true' : 'false') + '">' +
    '<div class="sb-ach-head">' +
      '<span class="sb-ach-medal" aria-hidden="true">' + i('medal') + '</span>' +
      '<div class="sb-ach-title">' +
        '<h3 class="sb-ach-name">' + esc(name) + '</h3>' +
        '<div class="sb-ach-sub">' + starsMarkup(stars) + achievementKindHtml(a) + '</div>' +
      '</div>' +
    '</div>' +
    '<p class="sb-ach-desc">' + (desc ? esc(desc) : '完成这个成就，就能得到星光奖励。') + '</p>' +
    achievementProgressHtml(a, day) +
    '<div class="sb-ach-foot">' +
      '<div class="sb-ach-records">' + achievementRecordHtml(a, state) + rewardTag(a?.reward, {prefix: '奖励 +', label: '达成奖励'}) + '</div>' +
      '<div class="sb-ach-actions">' + speak + action + '</div>' +
    '</div>' +
  '</article>'
}

function achievementsBody(s, active, day) {
  const sb = sbOf(s)
  const all = listAchievements(sb, 'all')
  const counts = {all: all.length, todo: all.filter(a => !a.completed).length, done: all.filter(a => a.completed).length}
  const filter = active === 'ach-todo' ? 'todo' : active === 'ach-done' ? 'done' : 'all'
  const items = listAchievements(sb, filter)
  const filters = [['ach-all', '全部', counts.all], ['ach-todo', '未完成', counts.todo], ['ach-done', '已完成', counts.done]]
    .map(([id, label, count]) => {
      const selected = active === id
      return '<button type="button" data-act="starBank:' + id + '" class="sb-filter' + (selected ? ' chosen' : '') + '"' +
        ' aria-pressed="' + (selected ? 'true' : 'false') + '" aria-label="' + label + '成就 ' + count + ' 个">' +
        '<span>' + label + '</span><b>' + count + '</b></button>'
    }).join('')
  const emptyTitle = filter === 'done'
    ? '还没有完成的成就，继续加油呀！'
    : filter === 'todo' ? '未完成的成就都做完啦，真棒！' : '还没有星光成就，请家长在星光时间银行设置里添加。'
  const grid = items.length
    ? '<div class="sb-ach-grid" role="list" aria-label="星光成就列表">' + items.map(a => achievementCard(a, day)).join('') + '</div>'
    : emptyState(emptyTitle, filter === 'done' ? '完成任务和成就，就能把这里点亮。' : '', 'medal')
  const filterLabel = filter === 'all' ? '全部' : filter === 'todo' ? '未完成' : '已完成'
  const names = items.slice(0, 8).map(a => text(a?.name).trim() || '未命名成就').join('、') + (items.length > 8 ? ' 等' : '')
  const read = '星光成就，共 ' + counts.all + ' 个，已完成 ' + counts.done + ' 个，未完成 ' + counts.todo + ' 个。' +
    '当前筛选：' + filterLabel + '，' + items.length + ' 个。' +
    (items.length ? '包括：' + names + '。' : emptyTitle) +
    '确认成就时，请家长输入密码。'
  const html = '<p class="sb-ach-lead">共 <b>' + counts.all + '</b> 个成就，已完成 <b>' + counts.done + '</b> 个</p>' +
    '<div class="sb-ach-filters" role="group" aria-label="成就筛选">' + filters + '</div>' +
    grid +
    '<p class="sb-note">' + i('heart') + '<span>成就每推进一步，都需要家长输入密码确认。连续型成就每天确认一次，漏一天就要重新开始；可重复成就完成后可以再来一轮。</span></p>'
  return {html, read, autoRead: all.length ? STAR_ACHIEVEMENTS_INTRO : ''}
}

// ---------------------------------------------------------------------------
// 星光兑换
// ---------------------------------------------------------------------------

// 把 playLimit.snapshot() / redeemStatus() 的字段归一成兑换状态。
// 优先级与 playLimit 一致：存储异常 > 家长暂停 > 截止时间 > 今日已兑换。
function redeemInfo(playState) {
  const ps = playState && typeof playState === 'object' ? playState : null
  if (!ps) return {key: 'unknown', usable: false, reason: null}
  const reason = typeof ps.redeemReason === 'string' ? ps.redeemReason
    : (typeof ps.reason === 'string' ? ps.reason : null)
  if (ps.storageOk === false || reason === 'storage') return {key: 'storage', usable: false, reason: reason || 'storage'}
  if (reason === 'parent_paused') return {key: 'paused', usable: false, reason}
  if (reason === 'cutoff') return {key: 'cutoff', usable: false, reason}
  if (reason === 'already_redeemed' || ps.redeemedToday === true) return {key: 'already', usable: false, reason: reason || 'already_redeemed'}
  if (reason === 'insufficient_time') return {key: 'short', usable: false, reason}
  if (reason === 'bonus_disabled' || ps.allowStarBonus === false) return {key: 'disabled', usable: false, reason}
  const known = ['canRedeem', 'redeemReason', 'reason', 'redeemedToday', 'storageOk', 'locked', 'lockedReason', 'cutoff', 'limit', 'day']
    .some(key => Object.hasOwn(ps, key))
  if (!known) return {key: 'unknown', usable: false, reason: null}
  if (ps.canRedeem === false) return {key: 'blocked', usable: false, reason: null}
  if (ps.canRedeem === true) return {key: 'ready', usable: true, reason: null}
  // 没有 canRedeem 字段时，只按明确的锁定原因兜底（时长用完仍允许兑换）。
  const lockedReason = typeof ps.lockedReason === 'string' ? ps.lockedReason : null
  if (lockedReason === 'parent_paused') return {key: 'paused', usable: false, reason: lockedReason}
  if (lockedReason === 'cutoff') return {key: 'cutoff', usable: false, reason: lockedReason}
  if (lockedReason === 'storage') return {key: 'storage', usable: false, reason: lockedReason}
  return {key: 'ready', usable: true, reason: null}
}

const REDEEM_SHORT = {
  disabled: '未开启',
  short: '时间不够', already: '已兑换', paused: '已暂停', cutoff: '已截止', storage: '暂不可兑',
  blocked: '暂不可兑', unknown: '暂不可兑', ready: '可兑换'
}

const REDEEM_DISABLED_SUFFIX = {
  disabled: '家长还没有开启星光加时',
  short: '今天剩余的时间不够完整加时', already: '今天已经兑换过', paused: '家长已暂停游戏', cutoff: '已经过了今天的游玩截止时间',
  storage: '暂时不能兑换', blocked: '现在不能兑换', unknown: '暂时无法确认兑换状态'
}

function redeemMessage(info, {balance = 0, cutoff = '不限制', bonusMinutes = 0} = {}) {
  switch (info.key) {
    case 'ready':
      return balance < 5
        ? '星光余额不足，还差 ' + (5 - balance) + ' 颗星光。完成任务就能赚星光啦！'
        : '选一个时间，今天只能兑换 1 次哦。'
    case 'already':
      return '今天已经兑换过星光加时了，明天再来吧。' + (bonusMinutes > 0 ? '今天已兑换 +' + bonusMinutes + ' 分钟。' : '')
    case 'paused':
      return '家长已暂停游戏，今天不能兑换星光加时。'
    case 'short':
      return '今天剩余的时间不够完整加时，请保留星光。'
    case 'disabled':
      return '家长还没有开启星光加时，攒下的星光会保留。'
    case 'cutoff':
      return '已经过了今天的游玩截止时间' + (cutoff && cutoff !== '不限制' ? '（' + cutoff + '）' : '') + '，不能再兑换星光加时了。'
    case 'storage':
      return '家长设置读取失败，暂时不能兑换。请让家长检查后再试。'
    case 'blocked':
      return '现在不能兑换星光加时。'
    default:
      return '暂时无法确认今天的兑换状态，请稍后再试。'
  }
}

export function exchangeChoices(s, playState) {
  const sb = sbOf(s)
  const ps = playState && typeof playState === 'object' ? playState : null
  const info = redeemInfo(ps)
  const redeem = redeemOptions(sb)
  const balance = Math.max(0, intOr(redeem.balance, 0))
  const cutoff = cutoffText(ps?.effectiveCutoff ?? ps?.cutoff)
  const bonusMinutes = ps && Number.isFinite(Number(ps.bonusMinutes))
    ? Math.max(0, Math.trunc(Number(ps.bonusMinutes)))
    : (ps && Number.isFinite(Number(ps.bonusMs)) ? Math.max(0, Math.round(Number(ps.bonusMs) / 60000)) : 0)
  const amounts = REDEEM_OPTIONS.map(minutes => {
    const found = Array.isArray(redeem.options) ? redeem.options.find(item => item && item.minutes === minutes) : null
    const cost = found && Number.isFinite(Number(found.cost)) ? Number(found.cost) : minutes
    const affordable = found && typeof found.affordable === 'boolean' ? found.affordable : balance >= cost
    const fits = !Array.isArray(ps?.redeemOptions) || ps.redeemOptions.includes(minutes)
    return {minutes, cost, affordable, fits}
  })
  const message = redeemMessage(info, {balance, cutoff, bonusMinutes})
  const options = amounts.map(option => {
    const disabled = !info.usable || !option.fits || !option.affordable
    const gap = Math.max(0, option.cost - balance)
    let stateText = REDEEM_SHORT[info.key] || '可兑换'
    let suffix = ''
    if (!info.usable) {
      suffix = REDEEM_DISABLED_SUFFIX[info.key] || '现在不能兑换'
    } else if (!option.fits) {
      stateText = REDEEM_SHORT.short
      suffix = REDEEM_DISABLED_SUFFIX.short
    } else if (!option.affordable) {
      stateText = '还差 ' + gap + ' 颗'
      suffix = '星光不足，还差 ' + gap + ' 颗'
    }
    const label = '用 ' + option.cost + ' 颗星光兑换 ' + option.minutes + ' 分钟游玩时间' + (disabled ? '，' + suffix : '')
    return {...option, disabled, stateText, label}
  })
  return {balance, info, cutoff, bonusMinutes, message, options}
}

function exchangeBody(s, playState) {
  const {balance, info, cutoff, bonusMinutes, message, options} = exchangeChoices(s, playState)
  const enoughForAny = options.some(option => option.affordable && option.fits)
  const tone = info.key === 'ready' ? (enoughForAny ? 'ready' : 'warn') : info.key === 'already' ? 'calm' : 'lock'
  const statusIcon = info.key === 'ready' ? (enoughForAny ? 'star' : 'starwing')
    : info.key === 'already' ? 'check' : info.key === 'cutoff' ? 'clock' : 'lock'

  const optionHtml = options.map(({minutes, cost, disabled, stateText, label}) => {
    return btn('starRedeem:' + minutes,
      '<span class="sb-redeem-min"><b>' + minutes + '</b><span> 分钟</span></span>' +
      '<span class="sb-redeem-cost">' + i('star') + cost + ' 星光</span>' +
      '<span class="sb-redeem-state">' + stateText + '</span>',
      'sb-redeem', label, disabled)
  }).join('')

  const wallet = '<div class="sb-wallet">' +
    '<span class="sb-wallet-label">' + i('star') + '我的星光</span>' +
    '<span class="sb-wallet-value" aria-label="星光余额 ' + balance + ' 颗">' + i('star') + '<b>' + balance + '</b><small>颗</small></span>' +
    '<span class="sb-wallet-sub">1 颗星光 = 1 分钟游玩时间</span>' +
  '</div>'

  const infoChips = playState && typeof playState === 'object'
    ? '<div class="sb-exchange-info">' +
        '<span class="sb-info-chip">' + i('clock') + '今日游玩截止：<b>' + esc(cutoff) + '</b></span>' +
        (bonusMinutes > 0 ? '<span class="sb-info-chip">' + i('star') + '今日已兑换：<b>+' + bonusMinutes + ' 分钟</b></span>' : '') +
      '</div>'
    : ''

  const rules = '<ul class="sb-rules">' +
    '<li>1 颗星光 = 1 分钟，可选 5、10、15 分钟。</li>' +
    '<li>每天只能兑换 1 次，兑换后不能撤销。</li>' +
    '<li>加时不能超过今天的游玩截止时间；到点后剩余时间也不能再玩。</li>' +
  '</ul>'

  const html = wallet +
    '<p class="sb-redeem-msg" role="status" data-tone="' + tone + '">' + i(statusIcon) + '<span>' + esc(message) + '</span></p>' +
    infoChips +
    '<div class="sb-redeem-grid" role="group" aria-label="兑换游玩时间">' + optionHtml + '</div>' +
    rules +
    (info.usable && balance < 5
      ? '<div class="sb-exchange-links">' + btn('starBank:tasks', i('star') + '<span>去做今日任务赚星光</span>', 'sb-link', '去做今日任务赚星光') + '</div>'
      : '')

  const read = '星光时间银行，兑换时间。我的星光有 ' + balance + ' 颗。' + message +
    ' 1 颗星光换 1 分钟，每天只能兑换 1 次。'
  return {html, read}
}

// ---------------------------------------------------------------------------
// 星光流水
// ---------------------------------------------------------------------------

const LEDGER_SOURCE = {
  task: {label: '任务奖励', icon: 'check'},
  achievement: {label: '成就奖励', icon: 'medal'},
  redeem: {label: '兑换时间', icon: 'clock'},
  gm: {label: '历史调整', icon: 'settings'},
  manual: {label: '手动调整', icon: 'coin'}
}

function ledgerWhen(entry) {
  const at = Number(entry?.at)
  const date = new Date(at)
  if (Number.isFinite(at) && !Number.isNaN(date.getTime())) {
    const hh = String(date.getHours()).padStart(2, '0')
    const mm = String(date.getMinutes()).padStart(2, '0')
    return {text: (date.getMonth() + 1) + '月' + date.getDate() + '日 ' + hh + ':' + mm, iso: date.toISOString()}
  }
  return {text: text(entry?.date), iso: text(entry?.date)}
}

// 手动调整流水带 title（「手动增加星光」/「手动减少星光」），note 是家长填写的原因；
// 旧流水（task / achievement / redeem / gm）没有 title，仍把 note 当作标题。
function ledgerText(entry, source) {
  const title = text(entry?.title).trim()
  const note = text(entry?.note).trim()
  if (entry?.source === 'manual' || title) return {heading: title || source.label, desc: note}
  return {heading: note || source.label, desc: ''}
}

function ledgerRow(entry) {
  const e = entry && typeof entry === 'object' ? entry : {}
  const source = LEDGER_SOURCE[e.source] || {label: '星光变动', icon: 'star'}
  const {heading, desc} = ledgerText(e, source)
  const amount = intOr(e.amount, 0)
  const balanceAfter = Math.max(0, intOr(e.balanceAfter, 0))
  const earn = amount >= 0
  const amountText = (earn ? '+' : '') + amount
  const when = ledgerWhen(e)
  return '<li class="sb-ledger-row" data-ledger-id="' + esc(text(e.id)) + '" data-source="' + esc(text(e.source)) + '" data-type="' + esc(text(e.type)) + '">' +
    '<span class="sb-ledger-icon" aria-hidden="true">' + i(source.icon) + '</span>' +
    '<div class="sb-ledger-main">' +
      '<b class="sb-ledger-note">' + esc(heading) + '</b>' +
      (desc ? '<p class="sb-ledger-desc">' + esc(desc) + '</p>' : '') +
      '<span class="sb-ledger-meta"><span class="sb-ledger-source">' + source.label + '</span>' +
        '<time' + (when.iso ? ' datetime="' + esc(when.iso) + '"' : '') + '>' + esc(when.text) + '</time></span>' +
    '</div>' +
    '<div class="sb-ledger-side">' +
      '<span class="sb-amount ' + (earn ? 'earn' : 'spend') + '" aria-label="' + (earn ? '增加 ' : '减少 ') + Math.abs(amount) + ' 星光"><b>' + esc(amountText) + '</b> 星光</span>' +
      '<span class="sb-ledger-balance" aria-label="变更后余额 ' + balanceAfter + ' 星光">余额 ' + balanceAfter + '</span>' +
    '</div>' +
  '</li>'
}

function ledgerBody(s) {
  const sb = sbOf(s)
  const entries = listLedger(sb)
  if (!entries.length) {
    return {html: emptyState('还没有星光记录', '完成任务或成就，就会留下第一笔星光哦！', 'starwing'), read: '星光流水。还没有星光记录。'}
  }
  const latest = entries[0] || {}
  const source = LEDGER_SOURCE[latest.source] || {label: '星光变动'}
  const {heading, desc} = ledgerText(latest, source)
  const amount = intOr(latest.amount, 0)
  const balanceAfter = Math.max(0, intOr(latest.balanceAfter, 0))
  const read = '星光流水，共 ' + entries.length + ' 条。最近一笔：' + heading +
    (desc ? '，原因：' + desc : '') + '，' +
    (amount >= 0 ? '得到 ' + amount : '用掉 ' + Math.abs(amount)) + ' 颗星光，余额 ' + balanceAfter + ' 颗。'
  const html = '<div class="sb-ledger-summary"><span>共 <b>' + entries.length + '</b> 条记录</span><span>最新的在最上面</span></div>' +
    '<ol class="sb-ledger-list" aria-label="星光流水记录">' + entries.map(ledgerRow).join('') + '</ol>' +
    '<p class="sb-note">' + i('book') + '<span>星光流水最多保留最近 ' + LEDGER_LIMIT + ' 条，并受存档导出大小限制；记录较长时，实际保留会更少。</span></p>'
  return {html, read}
}

// ---------------------------------------------------------------------------
// 星光时间银行面板
// ---------------------------------------------------------------------------

function bankTabsHtml(active) {
  const current = active.startsWith('ach-') ? 'ach-all' : active
  return '<div class="tabs sb-bank-tabs" role="tablist" aria-label="星光时间银行页面">' +
    STAR_BANK_TABS.map(tab => {
      const selected = tab.id === current
      return '<button type="button" role="tab" data-act="' + tab.action + '" data-star-tab="' + tab.id + '"' +
        ' class="sb-tab' + (selected ? ' chosen' : '') + '" aria-selected="' + (selected ? 'true' : 'false') + '"' +
        ' aria-controls="sb-bank-body" aria-label="' + tab.label + '">' +
        i(tab.icon) + '<span>' + tab.label + '</span></button>'
    }).join('') +
  '</div>'
}

/**
 * 星光时间银行面板（今日任务 / 星光成就 / 兑换时间 / 星光流水）。
 * @param {object} s 游戏状态
 * @param {'tasks'|'ach-all'|'ach-todo'|'ach-done'|'exchange'|'ledger'|string} [section='tasks']
 * @param {object|null} [playState] playLimit.snapshot()（或 redeemStatus()）的结果；缺失时兑换按钮一律禁用
 * @param {string} [day] 本地日历日 YYYY-M-D（用于判断连续型成就「今天已确认」）；缺省取 playState.day / 今日任务日期
 * @returns {{html: string, read: string}}
 */
export function starBankView(s, section, playState, day) {
  const sb = sbOf(s)
  const active = normalizeStarBankSection(section)
  const date = resolveDay(day, playState, sb)
  const balance = Math.max(0, intOr(sb?.balance, 0))
  let body = ''
  let read = ''
  let autoRead = ''
  if (active === 'tasks') {
    const summary = dailySummary(sb)
    body = (summary.total ? taskSummaryHtml(summary) : '') + starTaskList(s) +
      '<p class="sb-note">' + i('owl') + '<span>任务是在爪爪岛以外完成的哦。完成后请家长输入密码确认，就能得到星光啦。</span></p>'
    read = '星光时间银行。' + tasksRead(s)
    autoRead = summary.tasks.length ? STAR_TASKS_INTRO : ''
  } else if (active === 'exchange') {
    const exchange = exchangeBody(s, playState)
    body = exchange.html
    read = exchange.read
  } else if (active === 'ledger') {
    const ledger = ledgerBody(s)
    body = ledger.html
    read = ledger.read
  } else {
    const achievements = achievementsBody(s, active, date)
    body = achievements.html
    read = achievements.read
    autoRead = achievements.autoRead || ''
  }
  const panelLabel = active === 'tasks' ? '今日任务'
    : active === 'exchange' ? '兑换时间'
    : active === 'ledger' ? '星光流水' : '星光成就'
  const html = '<section role="dialog" aria-modal="true" aria-label="星光时间银行" class="panel sb-panel sb-bank-panel" data-star-view="bank" data-star-section="' + active + '">' +
    '<header><h2>' + i('bank') + '星光时间银行</h2><div class="tools">' +
      '<span class="balance sb-balance" aria-label="星光余额 ' + balance + ' 颗"><span class="sb-balance-icon" aria-hidden="true">' + i('star') + '</span><b>' + balance + '</b><span class="sb-balance-unit">星光</span></span>' +
      ib('exit', 'close', '关闭', 'close') +
    '</div></header>' +
    '<div class="content">' + bankTabsHtml(active) +
      '<div class="sb-bank-body" id="sb-bank-body" role="tabpanel" aria-label="' + panelLabel + '">' + body + '</div>' +
    '</div>' +
  '</section>'
  return {html, read, autoRead}
}
