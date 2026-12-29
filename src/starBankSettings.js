// 家长后台 · 星光时间银行设置（原生 <dialog> 组件）。
//
// 对外工厂：
//   const settings = createStarBankSettings({getState, commit, notify, onClose})
//   settings.open(tab?)  // tab: 'tasks' | 'achievements' | 'ledger'
//   settings.close()
//   settings.isOpen()
//
// 设计约定：
//   - 调用方已经通过家长 PIN 验证；本模块不验 PIN，也不碰 PIN / 计时 / 本地设置。
//   - getState() 每次都返回当前主存档 s（不缓存）；s.starBank 才是星光时间银行数据。
//     所有写操作都直接调用 starBank.js 的核心函数（传入同一个 sb 对象）。
//   - 任务池 / 恢复默认：先在内存草稿里编辑，保存时走两阶段原生确认（生效时间 → 今日是否重置已完成），
//     再调用 saveTaskConfig / restoreDefaults，日期一律用 game.today()。
//   - 成就配置：保存时立即调用 saveAchievements；继续编辑同一条成就保留进度，删掉重建视为新的一条。
//   - 任务池保存与成就池保存相互独立：保存成功不关闭设置面板，只刷新被保存的一边（另一边草稿/编辑器原样保留），
//     面板内显示可见的成功提示。关闭时若任一边仍有未保存修改仍会确认；恢复默认同时影响两池并关闭。
//   - 星光流水页可手动增减星光（数量 1–100、原因 1–100 字，调用 manualAdjustStars）；不需要再次验证 PIN。
//   - 校验失败 / 核心返回 {ok:false,error} 时只显示错误（role=alert），不提交、不关闭。
//     保存成功后：commit()（上层保存并刷新 HUD）→ notify(text) → 面板内成功提示（恢复默认时才关闭）。
//     onClose 的 reason：'close'（取消/完成按钮/Esc）、'restored'（恢复默认成功）。
//   - 样式在 starBankSettings.css（入口处须 import './starBankSettings.css'）；本模块不依赖任何外部资源或原生下拉框（select）。
//
// 这个模块同时导出若干纯辅助函数（表单校验、核心预检、保存包装、流水格式化），供 node:test 直接覆盖。

import {icon} from './icons.js'
import {today} from './game.js'
import {STAR_BANK_DEFAULTS} from './starBankDefaults.js'
import {
  saveTaskConfig,
  saveAchievements,
  restoreDefaults,
  manualAdjustStars,
  listLedger,
  listAchievements,
  taskConfigForEditing,
  nextStarBankId,
  MANUAL_ADJUST_MIN,
  MANUAL_ADJUST_MAX,
  MANUAL_REASON_MAX,
  REWARD_MAX
} from './starBank.js'

// 奖励上限 1–100 与手动增减 1–100 / 原因 1–100 都以核心常量为准，界面不再另写一份。
export {MANUAL_ADJUST_MIN, MANUAL_ADJUST_MAX, MANUAL_REASON_MAX, REWARD_MAX}

// ---------------------------------------------------------------------------
// 常量与纯辅助
// ---------------------------------------------------------------------------

export const SETTINGS_TABS = Object.freeze(['tasks', 'achievements', 'ledger'])
export const TASK_NAME_MAX = 40
export const TASK_DESC_MAX = 300
export const ACHIEVEMENT_TARGET_MAX = 999
export const MIN_ENABLED_TASKS = 3
export const MAX_FIXED_TASKS = 3
export const MAX_CONFIG_ITEMS = 100

export const ACHIEVEMENT_TYPE_LABELS = Object.freeze({
  single: '单独成就',
  progress: '进度成就',
  streak: '连续天数'
})

export const LEDGER_SOURCE_LABELS = Object.freeze({
  task: '任务奖励',
  achievement: '成就奖励',
  redeem: '兑换游玩',
  gm: '历史调整',
  manual: '手动调整'
})

const LEDGER_PAGE = 30
const TYPE_KEYS = ['single', 'progress', 'streak']

/** 把 open(tab) 的入参归一为 'tasks' | 'achievements' | 'ledger'。 */
export function normalizeTab(tab) {
  if (tab === 'achievements' || tab === 'achievement' || tab === 'ach') return 'achievements'
  if (tab === 'ledger' || tab === 'history' || tab === 'flow') return 'ledger'
  return 'tasks'
}

/** 取得星光时间银行状态：主存档 s（s.starBank），也兼容直接传 sb 的测试场景。 */
export function bankOf(state) {
  if (!state || typeof state !== 'object') return null
  if (state.starBank && typeof state.starBank === 'object') return state.starBank
  if (state.config && state.daily && Array.isArray(state.ledger)) return state
  return null
}

// 新建时也要避开从草稿中删掉、但进度或今日任务仍引用的编号。
// 默认编号始终保留，避免恢复默认时把自建成就的进度带到另一项。
export function nextDraftId(prefix, draft, sb) {
  const reserved = prefix === 'ach'
    ? [...STAR_BANK_DEFAULTS.achievements, ...sb.config.achievements]
    : [...STAR_BANK_DEFAULTS.tasks, ...sb.config.tasks, ...(sb.pending?.tasks ?? []), ...sb.daily.tasks]
  return nextStarBankId(prefix, [...draft, ...reserved, ...sb.ledger.map(entry => entry.refId)])
}

const trimText = value => (typeof value === 'string' ? value.trim() : '')
const asInteger = value => {
  if (typeof value === 'number') return Number.isSafeInteger(value) ? value : NaN
  if (typeof value === 'string' && /^[+-]?\d+$/.test(value.trim())) {
    const number = Number(value.trim())
    return Number.isSafeInteger(number) ? number : NaN
  }
  return NaN
}

/** 校验单个任务表单；成功返回规范化后的值，失败带 field 供聚焦。 */
export function validateTaskForm(raw = {}) {
  const name = trimText(raw.name)
  if (!name) return {ok: false, field: 'name', error: '请填写任务名称。'}
  if (name.length > TASK_NAME_MAX) return {ok: false, field: 'name', error: `任务名称不能超过 ${TASK_NAME_MAX} 个字。`}
  if (raw.desc !== undefined && raw.desc !== null && typeof raw.desc !== 'string') {
    return {ok: false, field: 'desc', error: '任务说明必须是文字。'}
  }
  const desc = trimText(raw.desc ?? '')
  if (desc.length > TASK_DESC_MAX) return {ok: false, field: 'desc', error: `任务说明不能超过 ${TASK_DESC_MAX} 个字。`}
  const reward = asInteger(raw.reward)
  if (!Number.isInteger(reward) || reward < 1 || reward > REWARD_MAX) {
    return {ok: false, field: 'reward', error: `星光值需要是 1–${REWARD_MAX} 之间的整数。`}
  }
  if (raw.enabled !== undefined && typeof raw.enabled !== 'boolean') {
    return {ok: false, field: 'enabled', error: '任务启用状态只能是开或关。'}
  }
  return {ok: true, value: {name, desc, reward, enabled: raw.enabled !== false}}
}

/** 校验单个成就表单；成功返回规范化后的值，失败带 field 供聚焦。 */
export function validateAchievementForm(raw = {}) {
  const name = trimText(raw.name)
  if (!name) return {ok: false, field: 'name', error: '请填写成就名称。'}
  if (name.length > TASK_NAME_MAX) return {ok: false, field: 'name', error: `成就名称不能超过 ${TASK_NAME_MAX} 个字。`}
  if (raw.desc !== undefined && raw.desc !== null && typeof raw.desc !== 'string') {
    return {ok: false, field: 'desc', error: '成就说明必须是文字。'}
  }
  const desc = trimText(raw.desc ?? '')
  if (desc.length > TASK_DESC_MAX) return {ok: false, field: 'desc', error: `成就说明不能超过 ${TASK_DESC_MAX} 个字。`}

  const rawStars = raw.stars === undefined ? 1 : raw.stars
  const stars = asInteger(rawStars)
  if (!Number.isInteger(stars) || stars < 1 || stars > 3) {
    return {ok: false, field: 'stars', error: '星级需要选择 1–3 星。'}
  }

  const rawTarget = raw.target === undefined ? 1 : raw.target
  const target = asInteger(rawTarget)
  if (!Number.isInteger(target) || target < 1 || target > ACHIEVEMENT_TARGET_MAX) {
    return {ok: false, field: 'target', error: `目标次数需要是 1–${ACHIEVEMENT_TARGET_MAX} 之间的整数。`}
  }

  const type = raw.type === undefined ? (target > 1 ? 'progress' : 'single') : raw.type
  if (!TYPE_KEYS.includes(type)) {
    return {ok: false, field: 'type', error: '成就类型只能是单独成就、进度成就或连续天数成就。'}
  }
  if (type === 'single' && target !== 1) {
    return {ok: false, field: 'target', error: '单独成就的目标次数必须是 1。'}
  }
  if (type === 'progress' && target < 2) {
    return {ok: false, field: 'target', error: '进度成就的目标次数至少是 2。'}
  }

  const reward = asInteger(raw.reward)
  if (!Number.isInteger(reward) || reward < 1 || reward > REWARD_MAX) {
    return {ok: false, field: 'reward', error: `奖励星光需要是 1–${REWARD_MAX} 之间的整数。`}
  }
  if (raw.repeatable !== undefined && typeof raw.repeatable !== 'boolean') {
    return {ok: false, field: 'repeatable', error: '“可重复达成”只能是开或关。'}
  }
  if (raw.enabled !== undefined && typeof raw.enabled !== 'boolean') {
    return {ok: false, field: 'enabled', error: '成就启用状态只能是开或关。'}
  }
  return {
    ok: true,
    value: {
      name, desc, stars, target, reward, type,
      repeatable: raw.repeatable === true,
      enabled: raw.enabled !== false
    }
  }
}

/** 校验整份任务草稿（保存前的第一道提示；核心还会再做一次权威校验）。返回 '' 表示通过。 */
export function validateTaskDraft(draft) {
  if (!draft || !Array.isArray(draft.tasks)) return '任务配置格式不正确。'
  if (draft.tasks.length > MAX_CONFIG_ITEMS) return `任务池不能超过 ${MAX_CONFIG_ITEMS} 个任务。`
  const ids = new Set()
  for (const [index, task] of draft.tasks.entries()) {
    if (!task || typeof task.id !== 'string' || !task.id) return `第 ${index + 1} 个任务数据不完整，请重新新增这条任务。`
    if (ids.has(task.id)) return `第 ${index + 1} 个任务和前面的任务重复了，请删除后重新新增。`
    ids.add(task.id)
    const form = validateTaskForm(task)
    if (!form.ok) return `第 ${index + 1} 个任务「${trimText(task.name) || '未命名'}」：${form.error}`
  }
  const enabled = draft.tasks.filter(task => task.enabled !== false).length
  if (enabled < MIN_ENABLED_TASKS) {
    return `任务池至少需要保留 ${MIN_ENABLED_TASKS} 个启用的任务，现在只有 ${enabled} 个。请启用或新增任务后再保存。`
  }
  const fixed = draft.fixedTaskIds === undefined || draft.fixedTaskIds === null ? [] : draft.fixedTaskIds
  if (!Array.isArray(fixed)) return '固定任务格式不正确。'
  if (fixed.length > MAX_FIXED_TASKS) return `固定任务最多只能指定 ${MAX_FIXED_TASKS} 个。`
  if (new Set(fixed).size !== fixed.length) return '固定任务不能重复。'
  const byId = new Map(draft.tasks.map(task => [task.id, task]))
  for (const id of fixed) {
    const task = byId.get(id)
    if (!task) return '固定任务必须来自任务池。'
    if (task.enabled === false) return `固定任务「${trimText(task.name) || id}」已停用，请取消固定或重新启用它。`
  }
  return ''
}

/** 校验整份成就草稿。返回 '' 表示通过。 */
export function validateAchievementDraft(achievements) {
  if (!Array.isArray(achievements)) return '成就配置格式不正确。'
  if (achievements.length > MAX_CONFIG_ITEMS) return `成就池不能超过 ${MAX_CONFIG_ITEMS} 个成就。`
  const ids = new Set()
  for (const [index, achievement] of achievements.entries()) {
    if (!achievement || typeof achievement.id !== 'string' || !achievement.id) {
      return `第 ${index + 1} 个成就数据不完整，请重新新增这条成就。`
    }
    if (ids.has(achievement.id)) return `第 ${index + 1} 个成就和前面的成就重复了，请删除后重新新增。`
    ids.add(achievement.id)
    const form = validateAchievementForm(achievement)
    if (!form.ok) return `第 ${index + 1} 个成就「${trimText(achievement.name) || '未命名'}」：${form.error}`
  }
  return ''
}

/** 任务草稿的统计摘要（供界面与测试使用）。 */
export function summarizeTaskDraft(draft) {
  const tasks = Array.isArray(draft?.tasks) ? draft.tasks : []
  return {
    total: tasks.length,
    enabled: tasks.filter(task => task && task.enabled !== false).length,
    fixed: Array.isArray(draft?.fixedTaskIds) ? draft.fixedTaskIds.length : 0
  }
}

/** 今天已经完成的任务（仅当 sb.daily 就是 date 当天时；跨天旧快照不算今天）。 */
export function completedTasksFor(state, date = today()) {
  const sb = bankOf(state)
  const daily = sb?.daily
  if (!daily || daily.date !== date || !Array.isArray(daily.tasks)) return []
  return daily.tasks
    .filter(task => task && task.done === true)
    .map(task => ({id: task.id, name: task.name, reward: task.reward}))
}

/** 流水来源的中文标签。 */
export function ledgerSourceLabel(entry) {
  if (!entry || typeof entry !== 'object') return '星光变动'
  return LEDGER_SOURCE_LABELS[entry.source] || '星光变动'
}

/** 流水时间格式（设备本地时间）：YYYY-M-D HH:mm。 */
export function formatLedgerTime(at) {
  const date = new Date(at)
  if (Number.isNaN(date.getTime())) return ''
  const pad = value => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`
}

/** 校验手动增减星光表单：方向 add / reduce，数量 1–100 整数，原因必填 1–100 字。 */
export function validateManualForm(raw = {}) {
  const direction = raw.direction === 'reduce' ? 'reduce' : raw.direction === 'add' ? 'add' : ''
  if (!direction) return {ok: false, field: 'direction', error: '请选择手动增加还是手动减少星光。'}
  const amount = asInteger(raw.amount)
  if (!Number.isInteger(amount) || amount < MANUAL_ADJUST_MIN || amount > MANUAL_ADJUST_MAX) {
    return {ok: false, field: 'amount', error: `数量需要是 ${MANUAL_ADJUST_MIN}–${MANUAL_ADJUST_MAX} 之间的整数。`}
  }
  if (raw.reason !== undefined && raw.reason !== null && typeof raw.reason !== 'string') {
    return {ok: false, field: 'reason', error: '原因必须是文字。'}
  }
  const reason = trimText(raw.reason ?? '')
  if (!reason) return {ok: false, field: 'reason', error: '请填写手动增减星光的原因。'}
  if (reason.length > MANUAL_REASON_MAX) return {ok: false, field: 'reason', error: `原因不能超过 ${MANUAL_REASON_MAX} 个字。`}
  return {ok: true, value: {direction, amount, reason}}
}

/**
 * 手动增加 / 减少星光：先做本地表单校验，再调用核心 manualAdjustStars 写余额与 source:'manual' 流水。
 * 数量 1–100、原因 1–100 字、减少不能超过余额；任何失败都不改余额、不写流水（核心保证）。
 * 调用方（家长后台设置）已通过家长 PIN 验证，这里不再验证密码；银行只读流水页不调用本函数。
 */
export function applyManualAdjust(state, {direction, amount, reason, date = today(), now = Date.now()} = {}) {
  const checked = validateManualForm({direction, amount, reason})
  if (!checked.ok) return {ok: false, error: checked.error, field: checked.field}
  const sb = bankOf(state)
  if (!sb) return {ok: false, error: '没有找到星光时间银行数据，请重新打开游戏后再试。'}
  return manualAdjustStars(sb, {
    direction: checked.value.direction,
    amount: checked.value.amount,
    reason: checked.value.reason,
    date,
    now
  })
}

// 表单值 → 核心输入（只挑核心认识的字段，避免把界面状态带进去）。
function taskInput(draft) {
  return {
    tasks: (draft.tasks || []).map(task => ({
      id: task.id, name: task.name, desc: task.desc ?? '', reward: task.reward, enabled: task.enabled !== false
    })),
    fixedTaskIds: [...(draft.fixedTaskIds || [])]
  }
}

function achievementsInput(achievements) {
  return (achievements || []).map(achievement => ({
    id: achievement.id,
    name: achievement.name,
    desc: achievement.desc ?? '',
    stars: achievement.stars,
    target: achievement.target,
    reward: achievement.reward,
    repeatable: achievement.repeatable === true,
    enabled: achievement.enabled !== false,
    order: achievement.order,
    type: achievement.type
  }))
}

function cloneBank(sb) {
  try {
    return JSON.parse(JSON.stringify(sb))
  } catch {
    return null
  }
}

/**
 * 提交前用核心函数在副本上预检任务配置（不会改动真实状态）。
 * @returns {{ok:true} | {ok:false,error:string}}
 */
export function precheckTaskDraft(state, draft, date = today()) {
  if (!draft || !Array.isArray(draft.tasks)) return {ok: false, error: '任务配置格式不正确。'}
  const sb = bankOf(state)
  if (!sb) return {ok: false, error: '没有找到星光时间银行数据，请重新打开游戏后再试。'}
  const copy = cloneBank(sb)
  if (!copy) return {ok: false, error: '星光时间银行数据无法读取，请重新打开游戏后再试。'}
  // 先让核心在副本上校验：界面最终展示的是核心返回的原始错误文案。
  try {
    const result = saveTaskConfig(copy, taskInput(draft), {date, apply: 'today', resetCompleted: false, rng: () => 0.5})
    if (!result.ok) return {ok: false, error: result.error}
  } catch (error) {
    return {ok: false, error: error?.message || '任务配置校验失败，请检查后重试。'}
  }
  // 核心通过后再跑一遍本地规则，兜底提示核心尚未覆盖的问题。
  const problem = validateTaskDraft(draft)
  return problem ? {ok: false, error: problem} : {ok: true}
}

/**
 * 提交前用核心函数在副本上预检成就配置（不会改动真实状态）。
 * @returns {{ok:true} | {ok:false,error:string}}
 */
export function precheckAchievementDraft(state, achievements) {
  if (!Array.isArray(achievements)) return {ok: false, error: '成就配置格式不正确。'}
  const sb = bankOf(state)
  if (!sb) return {ok: false, error: '没有找到星光时间银行数据，请重新打开游戏后再试。'}
  const copy = cloneBank(sb)
  if (!copy) return {ok: false, error: '星光时间银行数据无法读取，请重新打开游戏后再试。'}
  // 先让核心在副本上校验：界面最终展示的是核心返回的原始错误文案。
  try {
    const result = saveAchievements(copy, achievementsInput(achievements))
    if (!result.ok) return {ok: false, error: result.error}
  } catch (error) {
    return {ok: false, error: error?.message || '成就配置校验失败，请检查后重试。'}
  }
  const problem = validateAchievementDraft(achievements)
  return problem ? {ok: false, error: problem} : {ok: true}
}

/**
 * 真正保存任务草稿：直接调用核心 saveTaskConfig（传入 getState 拿到的同一 sb）。
 * 界面在调用前已做校验；核心的错误原样返回，供界面展示。
 */
export function applyTaskDraft(state, draft, {date = today(), apply = 'today', resetCompleted = false, rng = Math.random} = {}) {
  const sb = bankOf(state)
  if (!sb) return {ok: false, error: '没有找到星光时间银行数据，请重新打开游戏后再试。'}
  return saveTaskConfig(sb, taskInput(draft), {
    date,
    apply,
    resetCompleted: apply === 'today' && resetCompleted === true,
    rng
  })
}

/** 真正保存成就配置：直接调用核心 saveAchievements。 */
export function applyAchievements(state, achievements) {
  const sb = bankOf(state)
  if (!sb) return {ok: false, error: '没有找到星光时间银行数据，请重新打开游戏后再试。'}
  return saveAchievements(sb, achievementsInput(achievements))
}

/** 真正恢复默认配置：直接调用核心 restoreDefaults（沿用今日/次日与是否重置已完成）。 */
export function applyRestoreDefaults(state, {date = today(), apply = 'today', resetCompleted = false, rng = Math.random} = {}) {
  const sb = bankOf(state)
  if (!sb) return {ok: false, error: '没有找到星光时间银行数据，请重新打开游戏后再试。'}
  return restoreDefaults(sb, {
    date,
    apply,
    resetCompleted: apply === 'today' && resetCompleted === true,
    rng
  })
}

// ---------------------------------------------------------------------------
// 界面实现
// ---------------------------------------------------------------------------

const ESCAPE_MAP = {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}
function esc(value) {
  return String(value === undefined || value === null ? '' : value).replace(/[&<>"']/g, ch => ESCAPE_MAP[ch])
}

const TYPE_HINTS = {
  single: '单独成就：完成 1 次即可达成，目标次数固定为 1。',
  progress: '进度成就：家长每次确认推进 1 次，达到目标次数时发放星光；单纯推进不发放。',
  streak: '连续天数成就：每个本地日最多确认一次；漏一天后，下次从第 1 天重新开始。'
}

let instanceSeq = 0

/**
 * 创建星光时间银行设置组件。
 * @param {{
 *   getState: () => object,
 *   commit?: () => void,
 *   notify?: (text: string) => void,
 *   onClose?: (reason: 'close'|'restored') => void
 * }} options
 * @returns {{open:(tab?:string)=>boolean, close:()=>void, isOpen:()=>boolean}}
 */
export function createStarBankSettings({getState, commit, notify, onClose} = {}) {
  if (typeof getState !== 'function') throw new TypeError('createStarBankSettings 需要 getState 函数')
  if (typeof document === 'undefined') throw new Error('createStarBankSettings 只能在浏览器环境使用')

  const uid = 'sbs-' + (++instanceSeq)
  let dialog = null
  let flowDialog = null
  let confirmDialog = null

  let activeTab = 'tasks'
  let taskDraft = null
  let achDraft = null
  let taskEditor = null
  let achEditor = null
  let taskDirty = false
  let achDirty = false
  let errorMessage = ''
  let successMessage = ''
  let manualForm = null
  let ledgerLimit = LEDGER_PAGE
  let busy = false
  let returnFocus = null
  let flow = null
  let confirmResolver = null

  // ---- 读取 / 错误 / 公告 -------------------------------------------------

  function readState() {
    return getState()
  }

  function readBank() {
    return bankOf(readState())
  }

  function clearError() {
    if (!errorMessage) return
    errorMessage = ''
    renderError()
  }

  function showError(message) {
    errorMessage = typeof message === 'string' && message ? message : '操作没有成功，请稍后重试。'
    if (successMessage) {
      successMessage = ''
      renderSuccess()
    }
    renderError()
  }

  function renderError() {
    if (!dialog) return
    const box = dialog.querySelector('[data-sb-error]')
    if (!box) return
    box.textContent = errorMessage
    box.hidden = !errorMessage
  }

  function clearSuccess() {
    if (!successMessage) return
    successMessage = ''
    renderSuccess()
  }

  // 保存成功后的面板内可见反馈（不只是 toast / aria-live 隐藏区）。
  function showSuccess(message) {
    successMessage = typeof message === 'string' ? message : ''
    if (successMessage) errorMessage = ''
    renderSuccess()
    renderError()
  }

  function renderSuccess() {
    if (!dialog) return
    const box = dialog.querySelector('[data-sb-success]')
    if (!box) return
    box.innerHTML = successMessage ? icon('check') + '<span>' + esc(successMessage) + '</span>' : ''
    box.hidden = !successMessage
  }

  function focusSuccess() {
    if (!dialog) return
    const box = dialog.querySelector('[data-sb-success]')
    if (box && !box.hidden) {
      try { box.focus({preventScroll: true}) } catch {}
    }
  }

  function announce(text) {
    if (!dialog) return
    const live = dialog.querySelector('[data-sb-live]')
    if (live) live.textContent = text
  }

  function focusById(id, select = false) {
    if (!dialog) return false
    const el = dialog.querySelector('#' + id)
    if (!(el instanceof HTMLElement)) return false
    try {
      el.focus({preventScroll: false})
      if (select && typeof el.select === 'function') el.select()
      return true
    } catch {
      return false
    }
  }

  function focusPanel() {
    if (!dialog) return
    const panel = dialog.querySelector('.sb-panel')
    if (panel) {
      try { panel.focus({preventScroll: true}) } catch {}
    }
  }

  function hasUnsaved() {
    return taskDirty || achDirty || !!taskEditor || !!achEditor
  }

  // ---- 草稿 ---------------------------------------------------------------

  function taskDraftFrom(sb) {
    const editing = taskConfigForEditing(sb)
    return {
      tasks: (editing.tasks || []).map(task => ({
        id: task.id, name: task.name, desc: task.desc ?? '', reward: task.reward, enabled: task.enabled !== false
      })),
      fixedTaskIds: [...(editing.fixedTaskIds || [])]
    }
  }

  function achDraftFrom(sb) {
    return ((sb && sb.config && sb.config.achievements) || []).map(achievement => ({
      id: achievement.id,
      name: achievement.name,
      desc: achievement.desc ?? '',
      stars: achievement.stars,
      target: achievement.target,
      reward: achievement.reward,
      repeatable: achievement.repeatable === true,
      enabled: achievement.enabled !== false,
      order: achievement.order,
      type: achievement.type
    }))
  }

  // 只刷新任务池草稿/脏状态；成就池的草稿、脏状态与正在编辑的字段原样保留。
  function refreshTaskDraft(sb) {
    taskDraft = taskDraftFrom(sb)
    taskDirty = false
    taskEditor = null
  }

  // 只刷新成就池草稿/脏状态；任务池的草稿、脏状态与正在编辑的字段原样保留。
  function refreshAchDraft(sb) {
    achDraft = achDraftFrom(sb)
    achDirty = false
    achEditor = null
  }

  function loadDrafts(sb) {
    taskDraft = taskDraftFrom(sb)
    achDraft = achDraftFrom(sb)
    taskEditor = null
    achEditor = null
    taskDirty = false
    achDirty = false
  }

  // 在面板重建 / 切换页签前，把表单里还没提交的输入收回编辑状态，避免切页丢字。
  function captureTaskEditor() {
    if (!taskEditor || !dialog) return
    const form = dialog.querySelector('[data-sb-task-form]')
    if (!form) return
    const name = form.querySelector('[name="name"]')
    const desc = form.querySelector('[name="desc"]')
    const reward = form.querySelector('[name="reward"]')
    const enabled = form.querySelector('[name="enabled"]')
    taskEditor = {
      ...taskEditor,
      name: name ? name.value : taskEditor.name,
      desc: desc ? desc.value : taskEditor.desc,
      reward: reward ? reward.value : taskEditor.reward,
      enabled: enabled ? enabled.checked : taskEditor.enabled
    }
  }

  function captureAchEditor() {
    if (!achEditor || !dialog) return
    const form = dialog.querySelector('[data-sb-ach-form]')
    if (!form) return
    const name = form.querySelector('[name="name"]')
    const desc = form.querySelector('[name="desc"]')
    const type = form.querySelector('input[name="' + uid + '-ach-type"]:checked')
    const stars = form.querySelector('input[name="' + uid + '-ach-stars"]:checked')
    const target = form.querySelector('[name="target"]')
    const reward = form.querySelector('[name="reward"]')
    const repeatable = form.querySelector('[name="repeatable"]')
    const enabled = form.querySelector('[name="enabled"]')
    achEditor = {
      ...achEditor,
      name: name ? name.value : achEditor.name,
      desc: desc ? desc.value : achEditor.desc,
      type: type ? type.value : achEditor.type,
      stars: stars ? Number(stars.value) : achEditor.stars,
      target: target ? target.value : achEditor.target,
      reward: reward ? reward.value : achEditor.reward,
      repeatable: repeatable ? repeatable.checked : achEditor.repeatable,
      enabled: enabled ? enabled.checked : achEditor.enabled
    }
  }

  function captureManualForm() {
    if (!manualForm || !dialog) return
    const form = dialog.querySelector('[data-sb-manual-form]')
    if (!form) return
    const amount = form.querySelector('[name="amount"]')
    const reason = form.querySelector('[name="reason"]')
    manualForm = {
      ...manualForm,
      amount: amount ? amount.value : manualForm.amount,
      reason: reason ? reason.value : manualForm.reason
    }
  }

  function captureEditors() {
    captureTaskEditor()
    captureAchEditor()
    captureManualForm()
  }

  // ---- 原生 dialog 骨架 ---------------------------------------------------

  function tabButton(tab, iconName, label) {
    return '<button type="button" role="tab" id="' + uid + '-tab-' + tab + '" aria-controls="' + uid + '-panel" ' +
      'aria-selected="' + (tab === activeTab ? 'true' : 'false') + '" data-sb-tab="' + tab + '">' +
      icon(iconName) + '<span>' + label + '</span></button>'
  }

  function ensureDialog() {
    if (dialog) return
    dialog = document.createElement('dialog')
    dialog.className = 'family-dialog star-bank-dialog'
    dialog.setAttribute('aria-labelledby', uid + '-title')
    dialog.innerHTML = [
      '<header class="sb-head">',
        '<div class="sb-heading">',
          '<span class="sb-kicker">家长后台 · 星光时间银行</span>',
          '<h2 id="' + uid + '-title" tabindex="-1" autofocus>' + icon('star') + '星光时间银行设置</h2>',
        '</div>',
        '<button type="button" class="sb-close" data-sb-close aria-label="关闭星光时间银行设置">' + icon('close') + '</button>',
      '</header>',
      '<div class="sb-balance" aria-live="polite">',
        icon('star'),
        '<span>当前星光余额</span><b data-sb-balance>0</b><span>颗</span>',
        '<small>余额与流水会一直保留</small>',
      '</div>',
      '<div class="sb-tabs" role="tablist" aria-label="星光时间银行设置分类">',
        tabButton('tasks', 'check', '任务池'),
        tabButton('achievements', 'medal', '成就配置'),
        tabButton('ledger', 'coin', '星光流水'),
      '</div>',
      '<p class="sb-error" role="alert" data-sb-error hidden></p>',
      '<p class="sb-success" role="status" tabindex="-1" data-sb-success hidden></p>',
      '<section class="sb-panel" id="' + uid + '-panel" role="tabpanel" tabindex="-1"></section>',
      '<p class="sb-sr" aria-live="polite" data-sb-live></p>',
      '<footer class="sb-foot">',
        '<small>任务池修改选好生效时间后才保存；成就配置保存后立即生效。全部数据存在本机主存档，随孩子进度导出 / 导入。</small>',
        '<div class="sb-foot-actions">',
          '<button type="button" class="sb-btn sb-btn-quiet" data-sb-act="defaults">恢复默认配置</button>',
          '<button type="button" class="sb-btn sb-btn-soft" data-sb-close>完成</button>',
        '</div>',
      '</footer>'
    ].join('')
    document.body.append(dialog)

    dialog.addEventListener('keydown', ev => ev.stopPropagation())
    dialog.addEventListener('cancel', ev => {
      ev.preventDefault()
      guardAsync(requestClose())
    })
    dialog.addEventListener('click', onDialogClick)
    dialog.addEventListener('change', onDialogChange)
    dialog.addEventListener('input', onDialogInput)
    dialog.addEventListener('submit', onDialogSubmit)
  }

  // ---- 渲染：外壳 / 页签 ---------------------------------------------------

  function renderTabs() {
    if (!dialog) return
    for (const tab of SETTINGS_TABS) {
      const button = dialog.querySelector('[data-sb-tab="' + tab + '"]')
      if (button) button.setAttribute('aria-selected', tab === activeTab ? 'true' : 'false')
    }
    const panel = dialog.querySelector('.sb-panel')
    if (panel) panel.setAttribute('aria-labelledby', uid + '-tab-' + activeTab)
  }

  function render() {
    if (!dialog) return
    const state = readState()
    const sb = bankOf(state)
    const balance = sb && Number.isSafeInteger(sb.balance) ? sb.balance : 0
    const balanceEl = dialog.querySelector('[data-sb-balance]')
    if (balanceEl) balanceEl.textContent = String(balance)
    renderTabs()
    renderError()
    renderSuccess()
    renderPanel(state, sb)
  }

  function renderPanel(state, sb) {
    if (!dialog) return
    const panel = dialog.querySelector('.sb-panel')
    if (!panel) return
    if (!sb) {
      panel.innerHTML = '<div class="sb-empty">' + icon('star') + '<strong>没有找到星光时间银行数据</strong><p>请关闭设置后重新打开游戏，再来配置。</p></div>'
      return
    }
    if (activeTab === 'tasks') {
      panel.innerHTML = taskEditor ? taskEditorHtml() : tasksPanelHtml(sb)
    } else if (activeTab === 'achievements') {
      panel.innerHTML = achEditor ? achEditorHtml() : achievementsPanelHtml(state, sb)
    } else {
      panel.innerHTML = ledgerPanelHtml(sb)
    }
  }

  // ---- 渲染：任务池 -------------------------------------------------------

  function tasksPanelHtml(sb) {
    const summary = summarizeTaskDraft(taskDraft)
    const date = today()
    const dailyIsToday = sb?.daily?.date === date
    const doneCount = dailyIsToday ? sb.daily.tasks.filter(task => task && task.done).length : 0
    const todayText = dailyIsToday ? `今日已完成 ${doneCount} / 3` : '保存时按今天的日期生成任务'
    const pending = sb?.pending && typeof sb.pending === 'object' ? sb.pending : null
    const pendingHtml = pending
      ? '<div class="sb-pending" role="status"><span class="sb-pending-ico">' + icon('star') + '</span><div>' +
          '<strong>有一份「次日生效」的任务配置</strong>' +
          '<p>保存于 ' + esc(pending.savedOn) + '，会在下一次跨天时应用。下面编辑的是这份待生效配置；再次保存会以这次的生效选择为准。</p>' +
        '</div></div>'
      : ''
    const enabledWarning = summary.enabled < MIN_ENABLED_TASKS
      ? '<p class="sb-warn" role="status">' + icon('star') + '至少保留 3 个启用的任务才能保存，请再启用或新增 ' + (MIN_ENABLED_TASKS - summary.enabled) + ' 个任务。</p>'
      : ''
    const fixedHint = summary.fixed >= MAX_FIXED_TASKS
      ? '<p class="sb-hint">已选满 3 个固定任务；取消一个固定勾选后，才能选择别的任务。</p>'
      : '<p class="sb-hint">固定任务按勾选顺序排在每天最前面；不足 3 个时，从其余启用任务中随机补齐。</p>'
    const listHtml = taskDraft.tasks.length
      ? '<ul class="sb-list">' + taskDraft.tasks.map((task, index) => taskItemHtml(task, index)).join('') + '</ul>'
      : '<div class="sb-empty">' + icon('star') + '<strong>任务池还是空的</strong><p>至少新增并启用 3 个任务，才能保存并生成每天的任务。</p></div>'
    return [
      '<div class="sb-tab-head">',
        '<div>',
          '<h3>任务池</h3>',
          '<p>每天会生成 3 个任务：先放固定任务，不足 3 个时从其余启用任务中随机补齐。</p>',
        '</div>',
        '<button type="button" class="sb-btn sb-btn-honey" data-sb-act="add-task">' + icon('plus') + '新增任务</button>',
      '</div>',
      pendingHtml,
      '<div class="sb-facts">',
        '<span class="sb-chip' + (summary.enabled < MIN_ENABLED_TASKS ? ' is-warn' : ' is-good') + '">启用 <b>' + summary.enabled + '</b> / ' + summary.total + ' 个</span>',
        '<span class="sb-chip">固定 <b>' + summary.fixed + '</b> / 3 个</span>',
        '<span class="sb-chip">' + esc(todayText) + '</span>',
      '</div>',
      enabledWarning,
      fixedHint,
      listHtml,
      '<div class="sb-savebar">',
        '<span class="sb-dirty">' + (taskDirty ? '有未保存的修改，保存并选择生效时间后才会生效。' : '任务池没有待保存的修改。') + '</span>',
        '<button type="button" class="sb-btn sb-btn-primary" data-sb-act="save-tasks">' + icon('check') + '保存任务配置</button>',
      '</div>'
    ].join('')
  }

  function taskItemHtml(task, index) {
    const fixedIndex = taskDraft.fixedTaskIds.indexOf(task.id)
    const fixed = fixedIndex >= 0
    const fixedFull = taskDraft.fixedTaskIds.length >= MAX_FIXED_TASKS
    const fixedDisabled = !task.enabled || (!fixed && fixedFull)
    const fixedTitle = !task.enabled
      ? '停用的任务不能设为固定任务'
      : (!fixed && fixedFull ? '固定任务已满 3 个，先取消一个固定勾选' : '')
    const total = taskDraft.tasks.length
    const id = esc(task.id)
    const name = esc(task.name)
    return [
      '<li class="sb-item' + (task.enabled ? '' : ' is-off') + '" data-sb-task-row="' + id + '">',
        '<div class="sb-item-main">',
          '<div class="sb-item-top">',
            '<span class="sb-order" aria-label="第 ' + (index + 1) + ' 个任务">' + (index + 1) + '</span>',
            '<strong class="sb-item-name">' + name + '</strong>',
            '<span class="sb-pill sb-pill-reward">' + icon('star') + esc(task.reward) + ' 星光</span>',
            '<span class="sb-pill ' + (task.enabled ? 'sb-pill-on' : 'sb-pill-off') + '">' + (task.enabled ? '启用中' : '已停用') + '</span>',
            fixed ? '<span class="sb-pill sb-pill-fixed">固定 ' + (fixedIndex + 1) + '</span>' : '',
          '</div>',
          '<p class="sb-item-desc' + (task.desc ? '' : ' is-empty') + '">' + (task.desc ? esc(task.desc) : '还没有填写说明') + '</p>',
          '<div class="sb-item-flags">',
            '<label class="sb-check' + (fixedDisabled ? ' is-disabled' : '') + '"' + (fixedTitle ? ' title="' + esc(fixedTitle) + '"' : '') + '>',
              '<input type="checkbox" data-sb-fixed data-id="' + id + '"' + (fixed ? ' checked' : '') + (fixedDisabled ? ' disabled' : '') +
                ' aria-label="把「' + name + '」设为固定任务">',
              '<span>设为固定任务</span>',
            '</label>',
          '</div>',
        '</div>',
        '<div class="sb-item-actions">',
          '<button type="button" data-sb-act="move-task" data-id="' + id + '" data-dir="up" aria-label="上移「' + name + '」"' + (index === 0 ? ' disabled' : '') + '>上移</button>',
          '<button type="button" data-sb-act="move-task" data-id="' + id + '" data-dir="down" aria-label="下移「' + name + '」"' + (index === total - 1 ? ' disabled' : '') + '>下移</button>',
          '<button type="button" data-sb-act="edit-task" data-id="' + id + '" aria-label="编辑任务「' + name + '」">编辑</button>',
          '<button type="button" class="is-danger" data-sb-act="del-task" data-id="' + id + '" aria-label="删除任务「' + name + '」">删除</button>',
        '</div>',
      '</li>'
    ].join('')
  }

  function taskEditorHtml() {
    const editing = taskEditor.mode === 'edit'
    return [
      '<div class="sb-editor">',
        '<div class="sb-tab-head">',
          '<div>',
            '<h3>' + (editing ? '编辑任务' : '新增任务') + '</h3>',
            '<p>先保存到任务池草稿，再点「保存任务配置」并选择生效时间，修改才会真正生效。</p>',
          '</div>',
        '</div>',
        '<form class="sb-form" data-sb-task-form novalidate autocomplete="off">',
          '<label class="sb-field" for="' + uid + '-task-name">',
            '<span>任务名称 <em>必填</em></span>',
            '<input id="' + uid + '-task-name" name="name" type="text" maxlength="' + TASK_NAME_MAX + '" autocomplete="off" ' +
              'placeholder="例如：自己整理书包" value="' + esc(taskEditor.name) + '" required>',
          '</label>',
          '<label class="sb-field" for="' + uid + '-task-desc">',
            '<span>任务说明 <small>可选</small></span>',
            '<textarea id="' + uid + '-task-desc" name="desc" rows="3" maxlength="' + TASK_DESC_MAX + '" ' +
              'placeholder="怎样算完成？写清楚一点，孩子更容易理解。">' + esc(taskEditor.desc) + '</textarea>',
          '</label>',
          '<div class="sb-form-grid sb-task-grid">',
            '<label class="sb-field" for="' + uid + '-task-reward">',
              '<span>星光值</span>',
              '<span class="sb-input-with-unit">',
                '<input id="' + uid + '-task-reward" name="reward" type="number" inputmode="numeric" min="1" max="' + REWARD_MAX + '" step="1" value="' + esc(taskEditor.reward) + '" required>',
                '<span>颗</span>',
              '</span>',
            '</label>',
            '<div class="sb-enable-cell">',
              '<label class="sb-check sb-check-card" for="' + uid + '-task-enabled">',
                '<input id="' + uid + '-task-enabled" name="enabled" type="checkbox"' + (taskEditor.enabled ? ' checked' : '') + '>',
                '<span>启用这个任务<small>停用后不会出现在每日任务里</small></span>',
              '</label>',
            '</div>',
          '</div>',
          '<p class="sb-hint">名称最多 40 个字，说明最多 300 个字；星光值需要是 1–100 的整数。</p>',
          '<div class="sb-form-actions">',
            '<button type="button" class="sb-btn sb-btn-quiet" data-sb-act="cancel-task-edit">取消</button>',
            '<button type="submit" class="sb-btn sb-btn-primary">' + icon('check') + (editing ? '保存修改到草稿' : '添加到任务池草稿') + '</button>',
          '</div>',
        '</form>',
      '</div>'
    ].join('')
  }

  // ---- 渲染：成就配置 -----------------------------------------------------

  function achievementsPanelHtml(state, sb) {
    const progressById = new Map(listAchievements(sb).map(item => [item.id, item]))
    const total = achDraft.length
    const enabled = achDraft.filter(item => item.enabled !== false).length
    const repeatable = achDraft.filter(item => item.repeatable === true).length
    const listHtml = achDraft.length
      ? '<ul class="sb-list">' + achDraft.map((achievement, index) => achievementItemHtml(achievement, index, progressById)).join('') + '</ul>'
      : '<div class="sb-empty">' + icon('medal') + '<strong>还没有配置成就</strong><p>新增一个成就，设置名字、星级、目标和奖励星光吧。</p></div>'
    return [
      '<div class="sb-tab-head">',
        '<div>',
          '<h3>成就配置</h3>',
          '<p>保存后立即生效。继续编辑同一条星光成就，已有进度、连续确认日期与完成次数会保留；删掉重建就算新的一条，进度从 0 开始。</p>',
        '</div>',
        '<button type="button" class="sb-btn sb-btn-honey" data-sb-act="add-ach">' + icon('plus') + '新增成就</button>',
      '</div>',
      '<div class="sb-facts">',
        '<span class="sb-chip">共 <b>' + total + '</b> 个成就</span>',
        '<span class="sb-chip">启用 <b>' + enabled + '</b> 个</span>',
        '<span class="sb-chip">可重复 <b>' + repeatable + '</b> 个</span>',
      '</div>',
      listHtml,
      '<div class="sb-savebar">',
        '<span class="sb-dirty">' + (achDirty ? '有未保存的修改，保存后立即生效。' : '成就配置没有待保存的修改。') + '</span>',
        '<button type="button" class="sb-btn sb-btn-primary" data-sb-act="save-ach">' + icon('check') + '保存成就配置</button>',
      '</div>'
    ].join('')
  }

  function achievementItemHtml(achievement, index, progressById) {
    const typeLabel = ACHIEVEMENT_TYPE_LABELS[achievement.type] || '成就'
    const targetText = achievement.type === 'streak' ? `连续 ${achievement.target} 天` : `目标 ${achievement.target} 次`
    const record = progressById.get(achievement.id)
    const progress = []
    if (record) {
      if (Number.isInteger(record.progress) && record.progress > 0) {
        progress.push(achievement.type === 'streak' ? `已连续 ${record.progress}/${achievement.target} 天` : `进度 ${record.progress}/${achievement.target}`)
      }
      if (Number.isInteger(record.completedCount) && record.completedCount > 0) {
        progress.push(`已达成 ×${record.completedCount}`)
      }
    }
    const total = achDraft.length
    const id = esc(achievement.id)
    const name = esc(achievement.name)
    return [
      '<li class="sb-item' + (achievement.enabled === false ? ' is-off' : '') + '" data-sb-ach-row="' + id + '">',
        '<div class="sb-item-main">',
          '<div class="sb-item-top">',
            '<span class="sb-order" aria-label="第 ' + (index + 1) + ' 个成就">' + (index + 1) + '</span>',
            '<strong class="sb-item-name">' + name + '</strong>',
            starsHtml(achievement.stars),
            '<span class="sb-pill sb-pill-type">' + esc(typeLabel) + '</span>',
            '<span class="sb-pill ' + (achievement.enabled === false ? 'sb-pill-off' : 'sb-pill-on') + '">' + (achievement.enabled === false ? '已停用' : '启用中') + '</span>',
            achievement.repeatable === true ? '<span class="sb-pill sb-pill-repeat">可重复</span>' : '',
          '</div>',
          '<p class="sb-item-desc' + (achievement.desc ? '' : ' is-empty') + '">' + (achievement.desc ? esc(achievement.desc) : '还没有填写说明') + '</p>',
          '<div class="sb-item-meta">',
            '<span>' + esc(targetText) + '</span>',
            '<span>奖励 ' + esc(achievement.reward) + ' 星光</span>',
            progress.length ? '<span class="sb-meta-progress">' + esc(progress.join(' · ')) + '</span>' : '',
          '</div>',
        '</div>',
        '<div class="sb-item-actions">',
          '<button type="button" data-sb-act="move-ach" data-id="' + id + '" data-dir="up" aria-label="上移「' + name + '」"' + (index === 0 ? ' disabled' : '') + '>上移</button>',
          '<button type="button" data-sb-act="move-ach" data-id="' + id + '" data-dir="down" aria-label="下移「' + name + '」"' + (index === total - 1 ? ' disabled' : '') + '>下移</button>',
          '<button type="button" data-sb-act="edit-ach" data-id="' + id + '" aria-label="编辑成就「' + name + '」">编辑</button>',
          '<button type="button" class="is-danger" data-sb-act="del-ach" data-id="' + id + '" aria-label="删除成就「' + name + '」">删除</button>',
        '</div>',
      '</li>'
    ].join('')
  }

  function starsHtml(stars) {
    const count = Math.min(3, Math.max(1, Number.isFinite(Number(stars)) ? Math.trunc(Number(stars)) : 1))
    // 每次调用 icon() 都会生成唯一的渐变 id；逐个调用而不是 repeat 同一个字符串，避免页面出现重复 id。
    const pieces = []
    for (let n = 0; n < count; n++) pieces.push(icon('star'))
    return '<span class="sb-stars" role="img" aria-label="' + count + ' 星">' + pieces.join('') + '</span>'
  }

  function typeHint(type) {
    return TYPE_HINTS[type] || TYPE_HINTS.single
  }

  function achEditorHtml() {
    const editing = achEditor.mode === 'edit'
    const type = TYPE_KEYS.includes(achEditor.type) ? achEditor.type : 'single'
    const targetMin = type === 'progress' ? 2 : 1
    const targetReadOnly = type === 'single'
    const typeOptions = [
      ['single', '单独成就', '完成 1 次'],
      ['progress', '进度成就', '累计 N 次'],
      ['streak', '连续天数', '每天确认 1 次']
    ]
    const typeOptionHtml = typeOptions.map(([value, title, brief]) =>
      '<label class="sb-type-opt">' +
        '<span class="sb-type-top"><input type="radio" name="' + uid + '-ach-type" value="' + value + '"' + (type === value ? ' checked' : '') + '>' +
          '<strong>' + title + '</strong></span>' +
        '<small>' + brief + '</small>' +
      '</label>'
    ).join('')
    const starOptionHtml = [1, 2, 3].map(n =>
      '<label class="sb-star-opt">' +
        '<input type="radio" name="' + uid + '-ach-stars" value="' + n + '"' + (Number(achEditor.stars) === n ? ' checked' : '') + '>' +
        icon('star') + '<span>' + n + ' 星</span>' +
      '</label>'
    ).join('')
    return [
      '<div class="sb-editor">',
        '<div class="sb-tab-head">',
          '<div>',
            '<h3>' + (editing ? '编辑成就' : '新增成就') + '</h3>',
            '<p>先保存到成就草稿，再点「保存成就配置」立即生效。继续编辑同一条星光成就，已有进度、连续确认日期与完成次数会保留；删掉重建就算新的一条，进度从 0 开始。</p>',
          '</div>',
        '</div>',
        '<form class="sb-form" data-sb-ach-form novalidate autocomplete="off">',
          '<label class="sb-field" for="' + uid + '-ach-name">',
            '<span>成就名称 <em>必填</em></span>',
            '<input id="' + uid + '-ach-name" name="name" type="text" maxlength="' + TASK_NAME_MAX + '" autocomplete="off" placeholder="例如：连续一周自己整理床铺" value="' + esc(achEditor.name) + '" required>',
          '</label>',
          '<label class="sb-field" for="' + uid + '-ach-desc">',
            '<span>成就说明 <small>可选</small></span>',
            '<textarea id="' + uid + '-ach-desc" name="desc" rows="3" maxlength="' + TASK_DESC_MAX + '" placeholder="写清楚怎样算达成，孩子会看到这段话。">' + esc(achEditor.desc) + '</textarea>',
          '</label>',
          '<fieldset class="sb-fieldset sb-field-full">',
            '<legend>成就类型</legend>',
            '<div class="sb-type-group" role="radiogroup" aria-label="成就类型">' + typeOptionHtml + '</div>',
            '<p class="sb-hint sb-type-hint" data-sb-target-hint>' + esc(typeHint(type)) + '</p>',
          '</fieldset>',
          '<div class="sb-form-grid">',
            '<fieldset class="sb-fieldset sb-field-full">',
              '<legend>星级 <small>展示用，1–3 星</small></legend>',
              '<div class="sb-star-group" role="radiogroup" aria-label="成就星级">' + starOptionHtml + '</div>',
            '</fieldset>',
            '<label class="sb-field" for="' + uid + '-ach-target">',
              '<span data-sb-target-label>' + (type === 'streak' ? '连续天数' : '目标次数') + '</span>',
              '<input id="' + uid + '-ach-target" name="target" type="number" inputmode="numeric" min="' + targetMin + '" max="' + ACHIEVEMENT_TARGET_MAX + '" step="1" value="' + esc(achEditor.target) + '"' + (targetReadOnly ? ' readonly' : '') + ' required>',
            '</label>',
            '<label class="sb-field" for="' + uid + '-ach-reward">',
              '<span>奖励星光</span>',
              '<span class="sb-input-with-unit">',
                '<input id="' + uid + '-ach-reward" name="reward" type="number" inputmode="numeric" min="1" max="' + REWARD_MAX + '" step="1" value="' + esc(achEditor.reward) + '" required>',
                '<span>颗</span>',
              '</span>',
            '</label>',
          '</div>',
          '<div class="sb-check-row">',
            '<label class="sb-check sb-check-card">',
              '<input type="checkbox" name="repeatable"' + (achEditor.repeatable ? ' checked' : '') + '>',
              '<span>可重复达成<small>达成后进度清零，可再次完成并获得奖励</small></span>',
            '</label>',
            '<label class="sb-check sb-check-card">',
              '<input type="checkbox" name="enabled"' + (achEditor.enabled ? ' checked' : '') + '>',
              '<span>启用这个成就<small>停用后孩子看不到，也无法确认</small></span>',
            '</label>',
          '</div>',
          '<p class="sb-hint">单独成就目标固定为 1；进度成就至少 2 次；连续天数每个本地日最多确认一次。奖励星光需要是 1–100 的整数。</p>',
          '<div class="sb-form-actions">',
            '<button type="button" class="sb-btn sb-btn-quiet" data-sb-act="cancel-ach-edit">取消</button>',
            '<button type="submit" class="sb-btn sb-btn-primary">' + icon('check') + (editing ? '保存修改到草稿' : '添加到成就草稿') + '</button>',
          '</div>',
        '</form>',
      '</div>'
    ].join('')
  }

  function syncAchTypeControls(type) {
    if (!dialog) return
    const next = TYPE_KEYS.includes(type) ? type : 'single'
    const target = dialog.querySelector('#' + uid + '-ach-target')
    const hint = dialog.querySelector('[data-sb-target-hint]')
    const label = dialog.querySelector('[data-sb-target-label]')
    if (hint) hint.textContent = typeHint(next)
    if (label) label.textContent = next === 'streak' ? '连续天数' : '目标次数'
    if (target) {
      target.readOnly = next === 'single'
      target.min = next === 'progress' ? '2' : '1'
      if (next === 'single') target.value = '1'
      else if (next === 'progress' && !(Number(target.value) >= 2)) target.value = '2'
      else if (next === 'streak' && !(Number(target.value) >= 1)) target.value = '1'
    }
  }

  // ---- 渲染：星光流水 -----------------------------------------------------

  function manualBlockHtml(sb) {
    const balance = Number.isSafeInteger(sb?.balance) ? sb.balance : 0
    const form = manualForm
    const direction = form && form.direction === 'reduce' ? 'reduce' : 'add'
    const isReduce = direction === 'reduce'
    const label = isReduce ? '手动减少星光' : '手动增加星光'
    const buttons = [
      '<div class="sb-manual-buttons" role="group" aria-label="手动增减星光">',
        '<button type="button" class="sb-btn sb-manual-add' + (form && !isReduce ? ' is-active' : '') + '" data-sb-act="manual-open" data-direction="add" aria-pressed="' + (!!form && !isReduce) + '"><span class="sb-manual-sign" aria-hidden="true">＋</span>手动增加星光</button>',
        '<button type="button" class="sb-btn sb-manual-reduce' + (form && isReduce ? ' is-active' : '') + '" data-sb-act="manual-open" data-direction="reduce" aria-pressed="' + (!!form && isReduce) + '"><span class="sb-manual-sign" aria-hidden="true">−</span>手动减少星光</button>',
      '</div>'
    ].join('')
    let formHtml = ''
    if (form) {
      const amount = form.amount === undefined || form.amount === null ? '' : form.amount
      const reason = form.reason === undefined || form.reason === null ? '' : form.reason
      formHtml = [
        '<form class="sb-manual-form" data-sb-manual-form novalidate autocomplete="off" aria-label="' + label + '">',
          '<div class="sb-manual-form-head">',
            '<strong>' + label + '</strong>',
            '<span>当前余额 <b>' + balance + '</b> 颗' + (isReduce ? '；减少不能超过余额' : '') + '</span>',
          '</div>',
          '<div class="sb-manual-fields">',
            '<label class="sb-field sb-manual-amount" for="' + uid + '-manual-amount">',
              '<span>数量 <em>必填</em></span>',
              '<span class="sb-input-with-unit">',
                '<input id="' + uid + '-manual-amount" name="amount" type="number" inputmode="numeric" min="' + MANUAL_ADJUST_MIN + '" max="' + MANUAL_ADJUST_MAX + '" step="1" placeholder="1–100" value="' + esc(amount) + '" required>',
                '<span>颗</span>',
              '</span>',
            '</label>',
            '<label class="sb-field sb-manual-reason" for="' + uid + '-manual-reason">',
              '<span>原因 <em>必填</em></span>',
              '<input id="' + uid + '-manual-reason" name="reason" type="text" maxlength="' + MANUAL_REASON_MAX + '" autocomplete="off" placeholder="' + (isReduce ? '例如：今天兑换了额外的屏幕时间' : '例如：今天主动帮家里做了家务') + '" value="' + esc(reason) + '" required>',
            '</label>',
          '</div>',
          '<p class="sb-hint">数量只能是 1–100 的整数；原因必填，1–100 个字。确认后会立即更新余额并写入星光流水。</p>',
          '<div class="sb-form-actions">',
            '<button type="button" class="sb-btn sb-btn-quiet" data-sb-act="manual-cancel">取消</button>',
            '<button type="submit" class="sb-btn ' + (isReduce ? 'sb-btn-warn' : 'sb-btn-primary') + '">' + icon('check') + '确认' + (isReduce ? '减少' : '增加') + '星光</button>',
          '</div>',
        '</form>'
      ].join('')
    }
    return '<section class="sb-manual" aria-label="手动增减星光">' +
      '<div class="sb-manual-head">' +
        '<div><h4>手动增减星光</h4><p>家长后台已通过密码确认，这里不用再输密码。调整会立刻更新余额，并记入下面的星光流水。</p></div>' +
      '</div>' +
      buttons + formHtml +
      '</section>'
  }

  function ledgerPanelHtml(sb) {
    const all = Array.isArray(sb.ledger) ? sb.ledger : []
    const entries = listLedger(sb, ledgerLimit)
    const balance = Number.isSafeInteger(sb.balance) ? sb.balance : 0
    const rowsHtml = entries.length
      ? '<ul class="sb-ledger">' + entries.map(ledgerRowHtml).join('') + '</ul>'
      : '<div class="sb-empty">' + icon('coin') + '<strong>还没有星光流水</strong><p>完成今日任务或成就、兑换游玩时间，或在上方手动增减星光后，每一笔收入和支出都会记在这里。</p></div>'
    const moreCount = Math.max(0, all.length - entries.length)
    const moreHtml = moreCount > 0
      ? '<div class="sb-more"><button type="button" class="sb-btn sb-btn-quiet" data-sb-act="load-more">显示更早的 ' + Math.min(LEDGER_PAGE, moreCount) + ' 条</button><small>已显示最近 ' + entries.length + ' 条，共 ' + all.length + ' 条</small></div>'
      : (all.length > 0 ? '<p class="sb-hint sb-ledger-end">已经显示全部 ' + all.length + ' 条记录。</p>' : '')
    return [
      '<div class="sb-tab-head">',
        '<div>',
          '<h3>星光流水</h3>',
          '<p>这里记录了任务、成就、兑换和手动调整带来的星光变动，最新的在最上面。</p>',
        '</div>',
      '</div>',
      '<div class="sb-ledger-summary">',
        '<span>当前余额 <b>' + balance + '</b> 颗</span>',
        '<span>共 <b>' + all.length + '</b> 条记录</span>',
        '<small>最多保留最近 500 条</small>',
      '</div>',
      manualBlockHtml(sb),
      rowsHtml,
      moreHtml
    ].join('')
  }

  function ledgerRowHtml(entry) {
    const amount = Number.isSafeInteger(entry.amount) ? entry.amount : 0
    const earning = amount >= 0
    const label = ledgerSourceLabel(entry)
    const title = typeof entry.title === 'string' ? entry.title.trim() : ''
    const rawNote = typeof entry.note === 'string' ? entry.note : ''
    const manual = entry.source === 'manual' || title !== ''
    const heading = manual ? (title || label) : label
    const desc = manual ? rawNote : (rawNote || (earning ? '星光收入' : '星光支出'))
    const time = formatLedgerTime(entry.at) || entry.date || ''
    const after = Number.isSafeInteger(entry.balanceAfter) ? entry.balanceAfter : 0
    // 手动增减：标题用流水自带的 title（手动增加/减少星光），描述是家长填写的原因；
    // 旧流水没有 title，仍旧用来源标签作标题、note 作说明。
    const sourceNote = manual ? '<span class="sb-ledger-source">' + esc(label) + '</span> · ' : ''
    return [
      '<li class="sb-ledger-row' + (manual ? ' is-manual' : '') + '" data-ledger-source="' + esc(entry.source || '') + '">',
        '<span class="sb-ledger-badge ' + (earning ? 'is-earn' : 'is-spend') + '" aria-hidden="true">' + (earning ? '+' : '−') + '</span>',
        '<div class="sb-ledger-main">',
          '<div class="sb-ledger-top">',
            '<strong>' + esc(heading) + '</strong>',
            '<span class="sb-ledger-amt ' + (earning ? 'is-earn' : 'is-spend') + '">' + (amount > 0 ? '+' : '') + amount + ' 星光</span>',
          '</div>',
          desc ? '<p>' + esc(desc) + '</p>' : '',
          '<small>' + sourceNote + esc(time) + ' · 变更后余额 ' + after + ' 颗</small>',
        '</div>',
      '</li>'
    ].join('')
  }

  // ---- 打开 / 关闭 / 页签 --------------------------------------------------

  function open(tab = 'tasks') {
    ensureDialog()
    if (dialog.open) {
      if (tab !== undefined && tab !== null) {
        switchTab(tab)
        const button = dialog.querySelector('[data-sb-tab="' + activeTab + '"]')
        if (button) {
          try { button.focus({preventScroll: true}) } catch {}
        }
      }
      return true
    }
    const state = readState()
    const sb = bankOf(state)
    if (!sb) return false
    activeTab = normalizeTab(tab)
    errorMessage = ''
    successMessage = ''
    manualForm = null
    ledgerLimit = LEDGER_PAGE
    flow = null
    busy = false
    loadDrafts(sb)
    returnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null
    dialog.showModal()
    render()
    const panel = dialog.querySelector('.sb-panel')
    if (panel) panel.scrollTop = 0
    const title = dialog.querySelector('#' + uid + '-title')
    if (title) {
      try { title.focus({preventScroll: true}) } catch {}
    }
    return true
  }

  function finishClose(reason) {
    if (!dialog || !dialog.open) return
    if (flowDialog && flowDialog.open) flowDialog.close()
    if (confirmDialog && confirmDialog.open) settleConfirm(false)
    dialog.close()
    flow = null
    taskEditor = null
    achEditor = null
    errorMessage = ''
    successMessage = ''
    manualForm = null
    const target = returnFocus
    returnFocus = null
    try {
      if (typeof onClose === 'function') onClose(reason)
    } catch (error) {
      console.error('[starBankSettings] onClose 回调出错', error)
    }
    // 上层可能已经重新打开了家长后台或新手引导；只有没有任何 dialog 打开时才归还焦点。
    if (target && target.isConnected && !document.querySelector('dialog[open]')) {
      try { target.focus({preventScroll: true}) } catch {}
    }
  }

  function close() {
    if (!dialog || !dialog.open) return
    finishClose('close')
  }

  function isOpen() {
    return !!dialog && dialog.open
  }

  function switchTab(tab) {
    const next = normalizeTab(tab)
    if (next === activeTab) {
      clearError()
      return
    }
    captureEditors()
    captureManualForm()
    activeTab = next
    clearError()
    clearSuccess()
    render()
    const panel = dialog.querySelector('.sb-panel')
    if (panel) panel.scrollTop = 0
  }

  async function requestClose() {
    if (!dialog || !dialog.open || busy) return
    captureEditors()
    if (hasUnsaved()) {
      const ok = await askConfirm({
        title: '放弃未保存的修改？',
        message: '任务池或成就的修改还没有保存，关闭后这些修改会丢失。',
        confirmText: '放弃并关闭',
        cancelText: '继续编辑',
        danger: true
      })
      if (!ok || !dialog || !dialog.open) return
    }
    finishClose('close')
  }

  // ---- 保存成功后的收尾 -----------------------------------------------------

  function runCommitAndNotify(text) {
    try {
      if (typeof commit === 'function') commit()
    } catch (error) {
      console.error('[starBankSettings] commit 回调出错', error)
    }
    try {
      if (typeof notify === 'function' && text) notify(text)
    } catch (error) {
      console.error('[starBankSettings] notify 回调出错', error)
    }
  }

  // 任务保存成功：不关闭面板、不换页签；只刷新任务草稿并清 taskDirty，成就一侧原样保留。
  function afterTaskSaved(text) {
    runCommitAndNotify(text)
    const state = readState()
    const sb = bankOf(state)
    if (sb) refreshTaskDraft(sb)
    errorMessage = ''
    showSuccess(text)
    render()
    focusSuccess()
  }

  // 成就保存成功：不关闭面板、不换页签；只刷新成就草稿并清 achDirty，任务一侧（草稿/脏状态/编辑器）原样保留。
  function afterAchievementsSaved(text) {
    runCommitAndNotify(text)
    const state = readState()
    const sb = bankOf(state)
    if (sb) refreshAchDraft(sb)
    errorMessage = ''
    showSuccess(text)
    render()
    focusSuccess()
  }

  // 恢复默认仍同时重置两池：成功后按原行为关闭面板并通知上层（onClose('restored')）。
  function finishAfterRestore(text) {
    runCommitAndNotify(text)
    finishClose('restored')
  }

  // ---- 星光流水：手动增减星光（仅家长后台设置内，无需再次验证 PIN） ----------

  function openManualForm(direction) {
    const next = direction === 'reduce' ? 'reduce' : 'add'
    captureManualForm()
    clearError()
    clearSuccess()
    const current = manualForm || {amount: '', reason: ''}
    manualForm = {direction: next, amount: current.amount ?? '', reason: current.reason ?? ''}
    render()
    const panel = dialog.querySelector('.sb-panel')
    if (panel) panel.scrollTop = 0
    focusById(uid + '-manual-amount', true)
  }

  function focusManualButton(direction) {
    if (!dialog) return
    const button = Array.from(dialog.querySelectorAll('[data-sb-act="manual-open"]')).find(item => item.dataset.direction === direction)
    if (button) {
      try { button.focus({preventScroll: true}) } catch {}
    } else focusPanel()
  }

  function cancelManualForm() {
    const direction = manualForm && manualForm.direction === 'reduce' ? 'reduce' : 'add'
    manualForm = null
    clearError()
    render()
    focusManualButton(direction)
  }

  function submitManualForm(form) {
    if (!manualForm) return
    const direction = manualForm.direction === 'reduce' ? 'reduce' : 'add'
    const amountInput = form.querySelector('[name="amount"]')
    const reasonInput = form.querySelector('[name="reason"]')
    const checked = validateManualForm({
      direction,
      amount: amountInput ? amountInput.value : '',
      reason: reasonInput ? reasonInput.value : ''
    })
    if (!checked.ok) {
      showError(checked.error)
      const target = checked.field === 'amount' ? amountInput : checked.field === 'reason' ? reasonInput : null
      if (target && typeof target.focus === 'function') {
        target.focus()
        if (target.tagName === 'INPUT' && typeof target.select === 'function') target.select()
      }
      return
    }
    const state = readState()
    const sb = bankOf(state)
    if (!sb) {
      showError('没有找到星光时间银行数据，请重新打开游戏后再试。')
      return
    }
    let result
    try {
      result = applyManualAdjust(state, {
        direction: checked.value.direction,
        amount: checked.value.amount,
        reason: checked.value.reason,
        date: today(),
        now: Date.now()
      })
    } catch (error) {
      result = {ok: false, error: error?.message || '手动调整失败，请稍后重试。'}
    }
    if (!result || result.ok !== true) {
      showError((result && result.error) || '手动调整失败，请稍后重试。')
      return
    }
    manualForm = null
    const text = '已手动' + (checked.value.direction === 'reduce' ? '减少' : '增加') + ' ' + checked.value.amount + ' 颗星光，并记入星光流水。'
    runCommitAndNotify(text)
    errorMessage = ''
    showSuccess(text)
    render()
    // 回到流水页顶部：成功提示 + 手动增减区 + 刚写入的第一条流水都在视野内。
    const panel = dialog.querySelector('.sb-panel')
    if (panel) panel.scrollTop = 0
    focusSuccess()
  }

  // ---- 任务池：编辑草稿 -----------------------------------------------------

  function beginTaskEdit(id = null) {
    clearError()
    clearSuccess()
    if (id === null || id === undefined) {
      taskEditor = {
        mode: 'new',
        id: nextDraftId('task', taskDraft.tasks, readBank()),
        name: '', desc: '', reward: 5, enabled: true
      }
    } else {
      const task = taskDraft.tasks.find(item => item.id === id)
      if (!task) {
        showError('没有找到这个任务，可能已经被删除。')
        return
      }
      taskEditor = {
        mode: 'edit', id: task.id, name: task.name, desc: task.desc ?? '',
        reward: task.reward, enabled: task.enabled !== false
      }
    }
    render()
    const panel = dialog.querySelector('.sb-panel')
    if (panel) panel.scrollTop = 0
    focusById(uid + '-task-name', true)
  }

  function cancelTaskEdit() {
    const backId = taskEditor && taskEditor.mode === 'edit' ? taskEditor.id : null
    taskEditor = null
    clearError()
    render()
    focusTaskAction(backId)
  }

  function focusTaskAction(id) {
    if (!dialog) return
    const edit = id
      ? Array.from(dialog.querySelectorAll('[data-sb-act="edit-task"]')).find(button => button.dataset.id === id)
      : null
    const target = edit || dialog.querySelector('[data-sb-act="add-task"]')
    if (target) {
      try { target.focus({preventScroll: true}) } catch {}
    } else focusPanel()
  }

  function focusAchAction(id) {
    if (!dialog) return
    const edit = id
      ? Array.from(dialog.querySelectorAll('[data-sb-act="edit-ach"]')).find(button => button.dataset.id === id)
      : null
    const target = edit || dialog.querySelector('[data-sb-act="add-ach"]')
    if (target) {
      try { target.focus({preventScroll: true}) } catch {}
    } else focusPanel()
  }

  function focusFixed(id) {
    if (!dialog) return
    const box = Array.from(dialog.querySelectorAll('input[data-sb-fixed]')).find(input => input.dataset.id === id)
    if (box && !box.disabled) {
      try { box.focus({preventScroll: true}) } catch {}
    } else focusPanel()
  }

  function submitTaskEditor(form) {
    const nameInput = form.querySelector('[name="name"]')
    const descInput = form.querySelector('[name="desc"]')
    const rewardInput = form.querySelector('[name="reward"]')
    const enabledInput = form.querySelector('[name="enabled"]')
    const result = validateTaskForm({
      name: nameInput ? nameInput.value : '',
      desc: descInput ? descInput.value : '',
      reward: rewardInput ? rewardInput.value : '',
      enabled: enabledInput ? enabledInput.checked : true
    })
    if (!result.ok) {
      showError(result.error)
      const focusTarget = result.field === 'name' ? nameInput
        : result.field === 'desc' ? descInput
        : result.field === 'reward' ? rewardInput
        : enabledInput
      if (focusTarget && typeof focusTarget.focus === 'function') {
        focusTarget.focus()
        if (focusTarget.tagName === 'INPUT' && typeof focusTarget.select === 'function') focusTarget.select()
      }
      return
    }
    const entry = {id: taskEditor.id, ...result.value}
    const existing = taskDraft.tasks.findIndex(task => task.id === entry.id)
    if (taskEditor.mode === 'edit' && existing >= 0) taskDraft.tasks.splice(existing, 1, entry)
    else if (existing >= 0) {
      showError('任务发生了冲突，请取消后重新新增。')
      return
    } else taskDraft.tasks.push(entry)
    if (!entry.enabled) taskDraft.fixedTaskIds = taskDraft.fixedTaskIds.filter(id => id !== entry.id)
    taskDirty = true
    taskEditor = null
    clearError()
    clearSuccess()
    render()
    announce('任务已保存到草稿，记得点击“保存任务配置”。')
    focusTaskAction(entry.id)
  }

  function moveDraftItem(kind, id, dir) {
    const list = kind === 'task' ? taskDraft.tasks : achDraft
    const index = list.findIndex(item => item.id === id)
    if (index < 0) return
    const next = dir === 'up' ? index - 1 : dir === 'down' ? index + 1 : -1
    if (next < 0 || next >= list.length) return
    const [moved] = list.splice(index, 1)
    list.splice(next, 0, moved)
    if (kind === 'task') taskDirty = true
    else achDirty = true
    clearError()
    clearSuccess()
    render()
    announce('「' + moved.name + '」已' + (dir === 'up' ? '上移' : '下移'))
    focusMoveButton(kind, id, dir)
  }

  function focusMoveButton(kind, id, dir) {
    if (!dialog) return
    const act = kind === 'task' ? 'move-task' : 'move-ach'
    const buttons = Array.from(dialog.querySelectorAll('[data-sb-act="' + act + '"]')).filter(button => button.dataset.id === id)
    const wanted = buttons.find(button => button.dataset.dir === dir && !button.disabled) ||
      buttons.find(button => !button.disabled)
    if (wanted) {
      try { wanted.focus({preventScroll: true}) } catch {}
    } else focusPanel()
  }

  function toggleFixed(id, checked) {
    clearError()
    clearSuccess()
    const task = taskDraft.tasks.find(item => item.id === id)
    if (!task) return
    if (checked) {
      if (task.enabled === false) {
        showError('停用的任务不能设为固定任务，请先启用它。')
      } else if (!taskDraft.fixedTaskIds.includes(id)) {
        if (taskDraft.fixedTaskIds.length >= MAX_FIXED_TASKS) {
          showError('固定任务最多只能指定 3 个，请先取消一个固定勾选。')
        } else {
          taskDraft.fixedTaskIds.push(id)
          taskDirty = true
        }
      }
    } else if (taskDraft.fixedTaskIds.includes(id)) {
      taskDraft.fixedTaskIds = taskDraft.fixedTaskIds.filter(item => item !== id)
      taskDirty = true
    }
    render()
    focusFixed(id)
  }

  async function deleteTask(id) {
    if (busy) return
    const task = taskDraft.tasks.find(item => item.id === id)
    if (!task) return
    clearError()
    clearSuccess()
    const confirmed = await askConfirm({
      title: '删除任务「' + task.name + '」？',
      message: '任务会从任务池草稿中移除；点击「保存任务配置」并选择生效时间后，才会真正生效。删掉后重新新增，就算名字一样，也算一条新任务。',
      confirmText: '删除',
      cancelText: '保留',
      danger: true
    })
    if (!confirmed || !dialog || !dialog.open) return
    const index = taskDraft.tasks.findIndex(item => item.id === id)
    if (index < 0) return
    taskDraft.tasks.splice(index, 1)
    taskDraft.fixedTaskIds = taskDraft.fixedTaskIds.filter(item => item !== id)
    if (taskEditor && taskEditor.id === id) taskEditor = null
    taskDirty = true
    render()
    announce('任务「' + task.name + '」已从草稿移除，保存后生效。')
    focusTaskAction(null)
  }

  async function deleteAchievement(id) {
    if (busy) return
    const achievement = achDraft.find(item => item.id === id)
    if (!achievement) return
    clearError()
    clearSuccess()
    const confirmed = await askConfirm({
      title: '删除成就「' + achievement.name + '」？',
      message: '保存成就配置后，这条星光成就和它的进度、完成记录都会丢弃。删掉重建就算新的一条，进度从 0 开始；取消或未保存则不受影响。',
      confirmText: '删除',
      cancelText: '保留',
      danger: true
    })
    if (!confirmed || !dialog || !dialog.open) return
    const index = achDraft.findIndex(item => item.id === id)
    if (index < 0) return
    achDraft.splice(index, 1)
    if (achEditor && achEditor.id === id) achEditor = null
    achDirty = true
    render()
    announce('成就「' + achievement.name + '」已从草稿移除，保存后生效。')
    focusAchAction(null)
  }

  // ---- 任务池：保存（两阶段原生确认） ----------------------------------------

  async function saveTasks() {
    if (busy) return
    clearError()
    clearSuccess()
    captureEditors()
    if (taskEditor) {
      showError('请先保存或取消正在编辑的任务。')
      return
    }
    // 任务池保存与成就池互相独立：不检查 achDirty / achEditor，也不弹跨池警告；保存后保留成就草稿。
    const state = readState()
    const sb = bankOf(state)
    if (!sb) {
      showError('没有找到星光时间银行数据，请重新打开游戏后再试。')
      return
    }
    // precheckTaskDraft 会先把草稿交给核心在副本上校验，并返回核心的原始错误文案。
    const pre = precheckTaskDraft(state, taskDraft, today())
    if (!pre.ok) {
      showError(pre.error || '任务配置校验失败，请检查后重试。')
      return
    }
    openApplyFlow('tasks')
  }

  async function saveAchievementsFlow() {
    if (busy) return
    clearError()
    clearSuccess()
    captureEditors()
    if (achEditor) {
      showError('请先保存或取消正在编辑的成就。')
      return
    }
    // 成就池保存与任务池互相独立：不检查 taskDirty / taskEditor，也不弹跨池警告；保存后保留任务草稿/编辑器。
    const state = readState()
    const sb = bankOf(state)
    if (!sb) {
      showError('没有找到星光时间银行数据，请重新打开游戏后再试。')
      return
    }
    // precheckAchievementDraft 会先把草稿交给核心在副本上校验，并返回核心的原始错误文案。
    const pre = precheckAchievementDraft(state, achDraft)
    if (!pre.ok) {
      showError(pre.error || '成就配置校验失败，请检查后重试。')
      return
    }
    let result
    try {
      result = applyAchievements(state, achDraft)
    } catch (error) {
      result = {ok: false, error: error?.message || '成就配置保存失败，请稍后重试。'}
    }
    if (!result || result.ok !== true) {
      showError((result && result.error) || '成就配置保存失败，请检查后重试。')
      return
    }
    afterAchievementsSaved('成就配置已保存，立即生效')
  }

  async function restoreDefaultFlow() {
    if (busy || !dialog || !dialog.open) return
    clearError()
    clearSuccess()
    captureEditors()
    if (hasUnsaved()) {
      const ok = await askConfirm({
        title: '恢复默认会丢弃未保存的修改',
        message: '任务池或成就里未保存的修改会丢失；恢复默认会同时重置任务池与成就配置，星光余额与流水仍然保留。',
        confirmText: '继续恢复默认',
        cancelText: '先不恢复',
        danger: true
      })
      if (!ok || !dialog || !dialog.open) return
    }
    openApplyFlow('defaults')
  }

  // ---- 两阶段确认 dialog ------------------------------------------------

  function ensureFlowDialog() {
    if (flowDialog) return
    flowDialog = document.createElement('dialog')
    flowDialog.className = 'family-dialog star-bank-dialog sb-flow'
    flowDialog.setAttribute('aria-labelledby', uid + '-flow-title')
    flowDialog.innerHTML = [
      '<span class="sb-flow-kicker" data-sb-flow-kicker>星光时间银行设置</span>',
      '<h2 id="' + uid + '-flow-title" tabindex="-1"></h2>',
      '<div class="sb-flow-body" data-sb-flow-body></div>',
      '<p class="sb-error" role="alert" tabindex="-1" data-sb-flow-error hidden></p>',
      '<div class="sb-flow-actions" data-sb-flow-actions></div>'
    ].join('')
    document.body.append(flowDialog)
    flowDialog.addEventListener('keydown', ev => ev.stopPropagation())
    flowDialog.addEventListener('cancel', ev => {
      ev.preventDefault()
      closeFlow()
    })
    flowDialog.addEventListener('click', ev => {
      const button = ev.target instanceof Element ? ev.target.closest('button[data-sb-flow-act]') : null
      if (!button || !flowDialog.contains(button) || button.disabled) return
      const action = button.dataset.sbFlowAct
      if (action === 'cancel') closeFlow()
      else if (action === 'next') flowNext()
      else if (action === 'back') flowBack()
      else if (action === 'confirm') flowConfirm()
    })
    flowDialog.addEventListener('change', ev => {
      const el = ev.target
      if (!(el instanceof HTMLInputElement) || el.type !== 'radio' || !flow) return
      if (el.name === uid + '-flow-apply') flow.apply = el.value === 'next' ? 'next' : 'today'
      else if (el.name === uid + '-flow-reset') flow.reset = el.value === 'reset'
      const error = flowDialog.querySelector('[data-sb-flow-error]')
      if (error && !error.hidden) {
        const hadFocus = document.activeElement === error
        error.hidden = true
        error.textContent = ''
        if (hadFocus) {
          const title = flowDialog.querySelector('#' + uid + '-flow-title')
          if (title) {
            try { title.focus({preventScroll: true}) } catch {}
          }
        }
      }
      if (flow) flow.error = ''
    })
  }

  function closeFlow() {
    if (!flowDialog || !flowDialog.open) return
    const opener = flow ? flow.opener : null
    flowDialog.close()
    flow = null
    if (opener && opener.isConnected) {
      try { opener.focus({preventScroll: true}) } catch {}
    }
  }

  function focusFlowTitle() {
    if (!flowDialog) return
    const title = flowDialog.querySelector('#' + uid + '-flow-title')
    if (title) {
      try { title.focus({preventScroll: true}) } catch {}
    }
    flowDialog.scrollTop = 0
  }

  function openApplyFlow(mode) {
    const state = readState()
    const sb = bankOf(state)
    if (!sb) {
      showError('没有找到星光时间银行数据，请重新打开游戏后再试。')
      return
    }
    const date = today()
    flow = {
      mode: mode === 'defaults' ? 'defaults' : 'tasks',
      step: 1,
      apply: 'today',
      reset: false,
      completed: completedTasksFor(state, date),
      pending: !!(sb.pending && typeof sb.pending === 'object'),
      summary: summarizeTaskDraft(taskDraft),
      opener: document.activeElement instanceof HTMLElement ? document.activeElement : null,
      error: ''
    }
    ensureFlowDialog()
    renderFlow()
    flowDialog.showModal()
    focusFlowTitle()
  }

  function applyChoiceHtml(selected) {
    const choice = (value, title, detail) =>
      '<label class="sb-choice">' +
        '<input type="radio" name="' + uid + '-flow-apply" value="' + value + '"' + (selected === value ? ' checked' : '') + '>' +
        '<span class="sb-choice-body"><strong>' + title + '</strong><small>' + detail + '</small></span>' +
      '</label>'
    return '<fieldset class="sb-choice-group">' +
      '<legend>任务池生效时间</legend>' +
      choice('today', '今日生效', '保存后马上更新今天的任务；下一步再选择是否重置今天已完成的任务。') +
      choice('next', '次日生效', '今天的任务、完成状态和已得星光都不变；明天 0 点后按新配置生成 3 个任务。') +
    '</fieldset>'
  }

  function resetChoiceHtml(selectedReset) {
    const choice = (value, title, detail) =>
      '<label class="sb-choice">' +
        '<input type="radio" name="' + uid + '-flow-reset" value="' + value + '"' + ((selectedReset && value === 'reset') || (!selectedReset && value === 'keep') ? ' checked' : '') + '>' +
        '<span class="sb-choice-body"><strong>' + title + '</strong><small>' + detail + '</small></span>' +
      '</label>'
    return '<fieldset class="sb-choice-group">' +
      '<legend>今天已完成的任务</legend>' +
      choice('keep', '保留已完成任务（推荐）', '已完成的任务和已得星光保持不动；只把其余未完成的任务按新配置补齐，仍补到 3 个。') +
      choice('reset', '重置已完成任务', '今天已发的星光保留；所有任务重置为未完成，之后可以再次完成并再次获得星光。') +
    '</fieldset>'
  }

  function completedHtml(completed) {
    if (!completed.length) {
      return '<div class="sb-note-box sb-completed-empty"><strong>今天还没有已完成的任务</strong><p>两种选择的结果相同：今天都会按新配置生成 3 个任务。保留默认即可。</p></div>'
    }
    return '<div class="sb-completed"><strong>今天已完成 ' + completed.length + ' 个任务</strong><ul>' +
      completed.map(task => '<li>' + esc(task.name) + ' <span>已得 ' + esc(task.reward) + ' 星光</span></li>').join('') +
      '</ul></div>'
  }

  function renderFlow() {
    if (!flow || !flowDialog) return
    const isDefaults = flow.mode === 'defaults'
    const kicker = flowDialog.querySelector('[data-sb-flow-kicker]')
    const titleEl = flowDialog.querySelector('#' + uid + '-flow-title')
    const bodyEl = flowDialog.querySelector('[data-sb-flow-body]')
    const actionsEl = flowDialog.querySelector('[data-sb-flow-actions]')
    const errorEl = flowDialog.querySelector('[data-sb-flow-error]')
    if (errorEl) {
      errorEl.textContent = flow.error || ''
      errorEl.hidden = !flow.error
    }
    if (kicker) kicker.textContent = '星光时间银行设置 · 第 ' + flow.step + ' 步 / 共 2 步'
    let title = ''
    let body = ''
    let actions = ''
    if (flow.step === 1) {
      title = isDefaults ? '恢复默认配置' : '选择任务配置的生效时间'
      if (isDefaults) {
        body = [
          '<div class="sb-warning-box"><strong>将恢复内置的默认方案</strong>',
            '<p>任务池、固定任务和成就配置都会恢复为默认。星光余额和全部流水不受影响。默认方案里同一条星光成就的已有进度、连续确认日期与完成次数会保留；自定义或被删掉的成就记录会丢弃——删掉重建就算新的一条，进度从 0 开始。</p>',
            '<p>任务池按下面的选择今日或次日生效；<b>成就配置会立即恢复默认</b>。当前未保存的修改不会保留。</p>',
          '</div>',
          '<p class="sb-flow-q">任务池什么时候按默认配置生效？</p>',
          applyChoiceHtml(flow.apply),
          '<p class="sb-hint">选择「今日生效」后，下一步再选择今天已完成任务的处理方式。</p>'
        ].join('')
        actions = '<button type="button" class="sb-btn sb-btn-quiet" data-sb-flow-act="cancel">取消</button>' +
          '<button type="button" class="sb-btn sb-btn-primary" data-sb-flow-act="next">下一步</button>'
      } else {
        body = [
          '<div class="sb-note-box"><strong>任务配置已检查通过</strong>',
            '<p>共 ' + flow.summary.total + ' 个任务，其中 ' + flow.summary.enabled + ' 个启用；固定任务 ' + flow.summary.fixed + ' 个。</p>',
            '<p>请选择任务池配置什么时候生效：</p>',
          '</div>',
          applyChoiceHtml(flow.apply),
          flow.pending
            ? '<p class="sb-hint">当前已有一份「次日生效」的待应用配置；这次保存会按你的选择更新它或立即应用。</p>'
            : '<p class="sb-hint">今日生效：下一步会再问一次是否重置今天已完成的任务；次日生效：今天的任务保持不变。</p>'
        ].join('')
        actions = '<button type="button" class="sb-btn sb-btn-quiet" data-sb-flow-act="cancel">取消</button>' +
          '<button type="button" class="sb-btn sb-btn-primary" data-sb-flow-act="next">下一步</button>'
      }
    } else if (flow.apply === 'today') {
      title = '今天已完成的任务怎么处理？'
      body = [
        '<p class="sb-flow-q">请选择“今日生效”时，今天已完成任务的处理方式：</p>',
        completedHtml(flow.completed),
        resetChoiceHtml(flow.reset === true),
        '<p class="sb-hint">' + (isDefaults ? '确认后任务池与成就都会恢复默认；' : '确认后任务池会立即更新今天任务；') + '已发星光无论哪种选择都会保留。</p>'
      ].join('')
      actions = '<button type="button" class="sb-btn sb-btn-quiet" data-sb-flow-act="cancel">取消</button>' +
        '<button type="button" class="sb-btn sb-btn-quiet" data-sb-flow-act="back">上一步</button>' +
        '<button type="button" class="sb-btn ' + (isDefaults ? 'sb-btn-warn' : 'sb-btn-primary') + '" data-sb-flow-act="confirm">' + (isDefaults ? '确认恢复默认' : '确认保存') + '</button>'
    } else {
      title = '确认次日生效'
      body = [
        '<div class="sb-note-box"><strong>今天的任务保持不变</strong>',
          '<p>今天的 3 个任务、完成状态和已得星光都不会变化。</p>',
          '<p>明天第一次打开游戏时，会按' + (isDefaults ? '默认' : '新') + '配置生成 3 个任务。' + (flow.pending ? ' 之前待生效的配置会被这次保存替换。' : '') + '</p>',
          isDefaults ? '<p>成就配置会立即恢复默认；已有进度保留。</p>' : '',
        '</div>',
        '<p class="sb-hint">确认后保存，设置面板会关闭。</p>'
      ].join('')
      actions = '<button type="button" class="sb-btn sb-btn-quiet" data-sb-flow-act="cancel">取消</button>' +
        '<button type="button" class="sb-btn sb-btn-quiet" data-sb-flow-act="back">上一步</button>' +
        '<button type="button" class="sb-btn ' + (isDefaults ? 'sb-btn-warn' : 'sb-btn-primary') + '" data-sb-flow-act="confirm">' + (isDefaults ? '确认恢复默认' : '确认保存') + '</button>'
    }
    if (titleEl) titleEl.textContent = title
    if (bodyEl) bodyEl.innerHTML = body
    if (actionsEl) actionsEl.innerHTML = actions
  }

  function readFlowChoice(name) {
    if (!flowDialog) return ''
    const input = flowDialog.querySelector('input[name="' + uid + '-' + name + '"]:checked')
    return input && typeof input.value === 'string' ? input.value : ''
  }

  function flowNext() {
    if (!flow || busy) return
    const apply = readFlowChoice('flow-apply')
    if (apply) flow.apply = apply === 'next' ? 'next' : 'today'
    flow.step = 2
    flow.error = ''
    if (flow.apply !== 'today') flow.reset = false
    else flow.completed = completedTasksFor(readState(), today())
    renderFlow()
    focusFlowTitle()
  }

  function flowBack() {
    if (!flow || busy) return
    flow.step = 1
    flow.error = ''
    renderFlow()
    focusFlowTitle()
  }

  function setFlowBusy(disabled) {
    if (!flowDialog) return
    flowDialog.setAttribute('aria-busy', disabled ? 'true' : 'false')
    for (const button of flowDialog.querySelectorAll('button')) button.disabled = disabled
  }

  function flowConfirm() {
    if (!flow || busy) return
    const apply = flow.apply === 'next' ? 'next' : 'today'
    let reset = false
    if (apply === 'today') {
      const resetChoice = readFlowChoice('flow-reset')
      reset = resetChoice === 'reset' || (resetChoice === '' && flow.reset === true)
    }
    flow.reset = reset
    flow.error = ''
    busy = true
    setFlowBusy(true)
    const mode = flow.mode
    let result
    try {
      const state = readState()
      const date = today()
      result = mode === 'defaults'
        ? applyRestoreDefaults(state, {date, apply, resetCompleted: reset})
        : applyTaskDraft(state, taskDraft, {date, apply, resetCompleted: reset})
      if (!result || result.ok !== true) {
        result = {ok: false, error: (result && result.error) || '保存失败，请检查配置后重试。'}
      }
    } catch (error) {
      result = {ok: false, error: (error && error.message) || '保存失败，请稍后重试。'}
    }
    busy = false
    if (!flowDialog || !flowDialog.open) return
    setFlowBusy(false)
    if (!result.ok) {
      flow.error = result.error
      const errorEl = flowDialog.querySelector('[data-sb-flow-error]')
      if (errorEl) {
        errorEl.textContent = result.error
        errorEl.hidden = false
        try { errorEl.focus({preventScroll: true}) } catch {}
      }
      return
    }
    flowDialog.close()
    flow = null
    if (mode === 'defaults') {
      finishAfterRestore('已恢复默认的星光时间银行配置')
      return
    }
    const text = apply === 'next'
      ? '任务配置已保存，明天起生效'
      : reset
        ? '任务配置已保存，今天的任务已重置'
        : '任务配置已保存，今天未完成的任务已更新'
    // 任务保存成功：留在当前任务页签，面板内显示成功提示；另一边（成就）草稿/编辑器不动。
    afterTaskSaved(text)
  }

  // ---- 确认 dialog（删除 / 放弃 / 跨页签提醒） --------------------------------

  function ensureConfirmDialog() {
    if (confirmDialog) return
    confirmDialog = document.createElement('dialog')
    confirmDialog.className = 'family-dialog star-bank-dialog sb-confirm'
    confirmDialog.setAttribute('aria-labelledby', uid + '-confirm-title')
    confirmDialog.innerHTML = [
      '<span class="sb-flow-kicker">请确认</span>',
      '<h2 id="' + uid + '-confirm-title" tabindex="-1" data-sb-confirm-title></h2>',
      '<p class="sb-confirm-message" data-sb-confirm-message></p>',
      '<div class="sb-flow-actions">',
        '<button type="button" class="sb-btn sb-btn-quiet" data-sb-confirm-act="cancel"></button>',
        '<button type="button" class="sb-btn sb-btn-warn" data-sb-confirm-act="ok"></button>',
      '</div>'
    ].join('')
    document.body.append(confirmDialog)
    confirmDialog.addEventListener('keydown', ev => ev.stopPropagation())
    confirmDialog.addEventListener('cancel', ev => {
      ev.preventDefault()
      settleConfirm(false)
    })
    confirmDialog.addEventListener('click', ev => {
      const button = ev.target instanceof Element ? ev.target.closest('button[data-sb-confirm-act]') : null
      if (!button || !confirmDialog.contains(button)) return
      settleConfirm(button.dataset.sbConfirmAct === 'ok')
    })
  }

  function askConfirm({title, message, confirmText = '确认', cancelText = '取消', danger = false} = {}) {
    ensureConfirmDialog()
    if (confirmDialog.open) return Promise.resolve(false)
    return new Promise(resolve => {
      confirmResolver = resolve
      const titleEl = confirmDialog.querySelector('[data-sb-confirm-title]')
      const messageEl = confirmDialog.querySelector('[data-sb-confirm-message]')
      const cancelButton = confirmDialog.querySelector('[data-sb-confirm-act="cancel"]')
      const okButton = confirmDialog.querySelector('[data-sb-confirm-act="ok"]')
      if (titleEl) titleEl.textContent = title || '请确认'
      if (messageEl) messageEl.textContent = message || ''
      if (cancelButton) cancelButton.textContent = cancelText || '取消'
      if (okButton) {
        okButton.textContent = confirmText || '确认'
        okButton.classList.toggle('sb-btn-danger', danger === true)
        okButton.classList.toggle('sb-btn-warn', danger !== true)
      }
      confirmDialog.showModal()
      if (cancelButton) {
        try { cancelButton.focus({preventScroll: true}) } catch {}
      }
    })
  }

  function settleConfirm(value) {
    if (!confirmDialog) {
      confirmResolver = null
      return
    }
    if (confirmDialog.open) confirmDialog.close()
    const resolve = confirmResolver
    confirmResolver = null
    if (typeof resolve === 'function') resolve(value === true)
  }

  // ---- 事件委托 ------------------------------------------------------------

  // 异步操作（确认框 / 保存）出错时兜底提示，避免未处理的 Promise 拒绝悄悄吞掉错误。
  function guardAsync(result) {
    if (!result || typeof result.catch !== 'function') return
    result.catch(error => {
      console.error('[starBankSettings] 操作失败', error)
      showError((error && error.message) || '操作没有成功，请稍后重试。')
    })
  }

  function onDialogClick(ev) {
    const target = ev.target instanceof Element ? ev.target : null
    if (!target || !dialog) return
    const button = target.closest('button')
    if (!button || !dialog.contains(button) || button.disabled) return
    if (button.hasAttribute('data-sb-close')) {
      guardAsync(requestClose())
      return
    }
    const tab = button.dataset.sbTab
    if (tab) {
      switchTab(tab)
      return
    }
    const action = button.dataset.sbAct
    if (!action) return
    const id = button.dataset.id || ''
    switch (action) {
      case 'add-task': beginTaskEdit(null); break
      case 'edit-task': beginTaskEdit(id); break
      case 'cancel-task-edit': cancelTaskEdit(); break
      case 'del-task': guardAsync(deleteTask(id)); break
      case 'move-task': moveDraftItem('task', id, button.dataset.dir); break
      case 'save-tasks': guardAsync(saveTasks()); break
      case 'add-ach': beginAchEdit(null); break
      case 'edit-ach': beginAchEdit(id); break
      case 'cancel-ach-edit': cancelAchEdit(); break
      case 'del-ach': guardAsync(deleteAchievement(id)); break
      case 'move-ach': moveDraftItem('ach', id, button.dataset.dir); break
      case 'save-ach': guardAsync(saveAchievementsFlow()); break
      case 'defaults': guardAsync(restoreDefaultFlow()); break
      case 'manual-open': openManualForm(button.dataset.direction || 'add'); break
      case 'manual-cancel': cancelManualForm(); break
      case 'load-more': {
        ledgerLimit += LEDGER_PAGE
        render()
        const more = dialog.querySelector('[data-sb-act="load-more"]')
        if (more) {
          try { more.focus({preventScroll: true}) } catch {}
        } else focusPanel()
        break
      }
      default: break
    }
  }

  function onDialogChange(ev) {
    const el = ev.target
    if (!(el instanceof Element) || !dialog) return
    if (el.matches('input[data-sb-fixed]')) {
      toggleFixed(el.dataset.id || '', el.checked === true)
      return
    }
    if (el.matches('input[name="' + uid + '-ach-type"]')) {
      syncAchTypeControls(el.value)
    }
  }

  function onDialogInput(ev) {
    const el = ev.target
    if (!(el instanceof Element) || !dialog || !dialog.contains(el)) return
    if (errorMessage) clearError()
    if (successMessage) clearSuccess()
  }

  function onDialogSubmit(ev) {
    const form = ev.target
    if (!(form instanceof HTMLFormElement)) return
    ev.preventDefault()
    if (form.matches('[data-sb-task-form]')) submitTaskEditor(form)
    else if (form.matches('[data-sb-ach-form]')) submitAchEditor(form)
    else if (form.matches('[data-sb-manual-form]')) submitManualForm(form)
  }

  function beginAchEdit(id = null) {
    clearError()
    clearSuccess()
    if (id === null || id === undefined) {
      achEditor = {
        mode: 'new',
        id: nextDraftId('ach', achDraft, readBank()),
        name: '', desc: '', stars: 1, target: 1, reward: 5,
        repeatable: false, enabled: true, type: 'single'
      }
    } else {
      const achievement = achDraft.find(item => item.id === id)
      if (!achievement) {
        showError('没有找到这个成就，可能已经被删除。')
        return
      }
      achEditor = {
        mode: 'edit', id: achievement.id, name: achievement.name, desc: achievement.desc ?? '',
        stars: achievement.stars, target: achievement.target, reward: achievement.reward,
        repeatable: achievement.repeatable === true, enabled: achievement.enabled !== false,
        type: achievement.type
      }
    }
    render()
    const panel = dialog.querySelector('.sb-panel')
    if (panel) panel.scrollTop = 0
    focusById(uid + '-ach-name', true)
  }

  function cancelAchEdit() {
    const backId = achEditor && achEditor.mode === 'edit' ? achEditor.id : null
    achEditor = null
    clearError()
    render()
    focusAchAction(backId)
  }

  function anInput(form, selector) {
    return form.querySelector(selector)
  }

  function submitAchEditor(form) {
    const nameInput = anInput(form, '[name="name"]')
    const descInput = anInput(form, '[name="desc"]')
    const typeInput = anInput(form, 'input[name="' + uid + '-ach-type"]:checked')
    const starsInput = anInput(form, 'input[name="' + uid + '-ach-stars"]:checked')
    const targetInput = anInput(form, '[name="target"]')
    const rewardInput = anInput(form, '[name="reward"]')
    const repeatableInput = anInput(form, '[name="repeatable"]')
    const enabledInput = anInput(form, '[name="enabled"]')
    const type = typeInput ? typeInput.value : 'single'
    const result = validateAchievementForm({
      name: nameInput ? nameInput.value : '',
      desc: descInput ? descInput.value : '',
      stars: starsInput ? starsInput.value : undefined,
      target: type === 'single' ? 1 : (targetInput ? targetInput.value : ''),
      reward: rewardInput ? rewardInput.value : '',
      type,
      repeatable: repeatableInput ? repeatableInput.checked : false,
      enabled: enabledInput ? enabledInput.checked : false
    })
    if (!result.ok) {
      showError(result.error)
      let focusTarget = nameInput
      if (result.field === 'desc') focusTarget = descInput
      else if (result.field === 'stars' || result.field === 'type') {
        focusTarget = form.querySelector('input[name="' + uid + '-' + (result.field === 'stars' ? 'ach-stars' : 'ach-type') + '"]')
      } else if (result.field === 'target') focusTarget = targetInput
      else if (result.field === 'reward') focusTarget = rewardInput
      if (focusTarget && typeof focusTarget.focus === 'function') {
        focusTarget.focus()
        if (focusTarget.tagName === 'INPUT' && focusTarget.type === 'text' && typeof focusTarget.select === 'function') focusTarget.select()
      }
      return
    }
    const entry = {id: achEditor.id, ...result.value}
    const existing = achDraft.findIndex(item => item.id === entry.id)
    if (achEditor.mode === 'edit' && existing >= 0) achDraft.splice(existing, 1, entry)
    else if (existing >= 0) {
      showError('成就发生了冲突，请取消后重新新增。')
      return
    } else achDraft.push(entry)
    achDirty = true
    achEditor = null
    clearError()
    clearSuccess()
    render()
    announce('成就已保存到草稿，记得点击“保存成就配置”。')
    focusAchAction(entry.id)
  }

  return {open, close, isOpen}
}
