// 星光时间银行 · 核心纯逻辑（无 DOM / 无存储 / 无网络，可被 node --test 直接覆盖）。
//
// 数据归属：
//   星光余额、任务池 / 固定任务 / 成就配置、今日任务、成就进度、流水都放在主存档
//   `state.starBank` 里；每日是否已兑换、当日星光加时、游玩截止时间、家长 PIN、
//   任务锁定页状态属于设备本地的家长控制，不在本模块内（由 playLimit / UI 负责）。
//
// 约定：
//   - 所有日期都由调用方传入本地日历日 `YYYY-M-D`（可用 localDateKey() 生成）；
//   - 所有会改状态的函数要么成功并返回 `{ok:true, ...}`，要么返回 `{ok:false, error}`
//     且不改动状态；失败时不留下半截修改；
//   - 随机选择通过 `rng` 注入（默认 Math.random），测试可传确定序列；
//   - 「完成」类函数（completeTask / confirmAchievement）假设上层已经校验过家长口令，
//     本模块不接触 PIN、也没有任何绕过口令的入口；家长口令验证见 playLimit 与 UI。
//     —— 也就是说，UI 只能在 verify(pin) 成功之后调用它们。
//
// 状态结构（state.starBank）：
// {
//   version: 1,
//   balance: 0,                         // 星光余额，永不为负
//   config: {
//     tasks: [{id,name,desc,reward,enabled,order}],
//     fixedTaskIds: [],                 // 最多 3 个，必须来自启用任务
//     achievements: [{id,name,desc,stars,target,reward,repeatable,enabled,order,type}],
//     defaultsVersion: 3
//   },
//   daily: {date:'YYYY-M-D', tasks:[{id,name,desc,reward,done,doneAt}]}, // 当天快照，稳定不重抽
//   achievements: {[id]: {progress, completed, completedCount, lastConfirmDate}},
//   ledger: [{id, at, date, type, source, amount, balanceAfter, refId, note, title?}], // 旧→新，见下方流水上限
//   ledgerSeq: 1,                       // 下一条流水的序号（id = 'l' + n）
//   pending: null | {savedOn, tasks, fixedTaskIds, defaultsVersion} // 「次日生效」的待应用配置
// }
//
// 几个容易混淆的语义：
//   - 流水 `amount` 是有符号增减量：earn 为正、spend 为负；`balanceAfter` 是变更后余额。
//   - `title` 是流水可选标题（≤40 字）：手动增减流水固定为「手动增加星光」/「手动减少星光」，
//     旧流水没有该字段照常合法；展示时可优先 title，没有就按 source/note 显示。
//   - 流水记录任务、成就、兑换和家长手动调整。旧记录的 gm 来源只用于兼容读取。
//   - `sb.ledger` 按时间正序（最旧在前、最新在后）；`listLedger()` 返回新→旧。
//   - 成就定义的 `completed` 记录表示「曾经达成过」（completedCount > 0），因此可重复成就
//     在开启下一轮后仍算已完成（可按“已完成”筛选）；本次确认是否刚刚达成看返回值里的
//     `completed`（true 仅表示这一次确认触发了发奖）。
//   - 可重复成就达成后 progress 清零、completedCount + 1，可立即开始下一轮；
//     连续型成就每个本地日最多确认一次，漏一天后下次确认从第 1 天重新计算。

import {STAR_BANK_DEFAULTS, DEFAULTS_VERSION} from './starBankDefaults.js'

export const STAR_BANK_VERSION = 1
// 可配置奖励（每日任务星光值、成就奖励星光）统一范围 1–100；默认配置与当前配置都远低于上限。
export const REWARD_MIN = 1
export const REWARD_MAX = 100
// 家长手动增减星光：每次数量 1–100 的整数，原因必填、trim 后 1–100 字。
export const MANUAL_ADJUST_MIN = 1
export const MANUAL_ADJUST_MAX = 100
export const MANUAL_REASON_MIN = 1
export const MANUAL_REASON_MAX = 100
export const MANUAL_TITLES = Object.freeze({add: '手动增加星光', reduce: '手动减少星光'})
// 流水可选 title 的最大长度（手动流水的固定标题远短于此）。
export const LEDGER_TITLE_MAX = 40
// 流水双重上限：最多最近 500 条，并且 ledger 的 UTF-8 JSON 字节数不超过 60,000，
// 此预算只控制流水长度，整份存档还需要另计任务池、待生效配置和其他游戏进度。
// 超出任一上限时从最旧记录丢弃 —— 所以实际保留条数可能少于 500（长任务名/长备注时更少）。
// 既有存档校验不会因超过字节预算而拒收；只在追加新流水时裁剪。
export const LEDGER_LIMIT = 500
export const LEDGER_BYTE_LIMIT = 60000
export const DAILY_TASK_COUNT = 3
export const MAX_FIXED_TASKS = 3
export const MAX_CONFIG_ITEMS = 100
export const REDEEM_OPTIONS = Object.freeze([5, 10, 15])

const NAME_MAX = 40
const DESC_MAX = 300
const NOTE_MAX = 300
const ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9_-]{0,47}$/
const ACHIEVEMENT_TYPES = ['single', 'progress', 'streak']
const LEDGER_TYPES = ['earn', 'spend']
const LEDGER_SOURCES = ['task', 'achievement', 'redeem', 'gm', 'manual']

const fail = error => ({ok: false, error})
const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value)
const isInt = (value, min = 0, max = Number.MAX_SAFE_INTEGER) =>
  Number.isSafeInteger(value) && value >= min && value <= max
const trimmed = value => (typeof value === 'string' ? value.trim() : null)
const copyTask = task => ({...task})
const copyAchievement = achievement => ({...achievement})
const copyEntry = entry => ({...entry})

// ---------------------------------------------------------------------------
// 日期
// ---------------------------------------------------------------------------

/**
 * 把 Date / 毫秒时间戳转成设备本地日历日 `YYYY-M-D`（月、日不补零，与 game.today() 一致）。
 * @param {Date|number|string} [input=new Date()]
 * @returns {string} 本地日期；无效日期返回 ''
 */
export function localDateKey(input = new Date()) {
  const date = input instanceof Date ? input : new Date(input)
  if (Number.isNaN(date.getTime())) return ''
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()].join('-')
}

function validDate(date) {
  if (typeof date !== 'string' || !/^\d{4}-\d{1,2}-\d{1,2}$/.test(date)) return false
  const [year, month, day] = date.split('-').map(Number)
  if (month < 1 || month > 12 || day < 1 || day > 31) return false
  return localDateKey(new Date(year, month - 1, day)) === date
}

// 把本地日历日换算成整数天，用来判断「连续」。用 UTC 计算避免夏令时。
function dayNumber(date) {
  const [year, month, day] = date.split('-').map(Number)
  return Math.floor(Date.UTC(year, month - 1, day) / 86400000)
}

// ---------------------------------------------------------------------------
// 配置校验 / 规范化（保存时使用；数组顺序就是展示顺序，order 会被重排为 0..n-1）
// ---------------------------------------------------------------------------

function normalizeTasks(input) {
  if (!Array.isArray(input)) return fail('任务池必须是数组')
  if (input.length > MAX_CONFIG_ITEMS) return fail(`任务池不能超过 ${MAX_CONFIG_ITEMS} 个任务`)
  const tasks = []
  const ids = new Set()
  for (const [index, raw] of input.entries()) {
    if (!isObject(raw)) return fail(`第 ${index + 1} 个任务格式不正确`)
    if (typeof raw.id !== 'string' || !ID_PATTERN.test(raw.id)) {
      return fail('任务 id 只能由字母、数字、下划线和连字符组成（1–48 位，且以字母或数字开头）')
    }
    if (ids.has(raw.id)) return fail(`任务 id 重复：${raw.id}`)
    ids.add(raw.id)
    const name = trimmed(raw.name)
    if (!name || name.length > NAME_MAX) return fail(`任务名称不能为空，且不能超过 ${NAME_MAX} 个字`)
    if (raw.desc !== undefined && typeof raw.desc !== 'string') return fail('任务说明必须是文字')
    const desc = trimmed(raw.desc ?? '')
    if (desc.length > DESC_MAX) return fail(`任务说明不能超过 ${DESC_MAX} 个字`)
    if (!isInt(raw.reward, REWARD_MIN, REWARD_MAX)) return fail(`任务星光值必须是 ${REWARD_MIN}–${REWARD_MAX} 的整数`)
    if (raw.enabled !== undefined && typeof raw.enabled !== 'boolean') return fail('任务启用状态必须是布尔值')
    tasks.push({id: raw.id, name, desc, reward: raw.reward, enabled: raw.enabled !== false, order: index})
  }
  return {ok: true, tasks}
}

function normalizeFixedTaskIds(input, tasks) {
  const ids = input === undefined || input === null ? [] : input
  if (!Array.isArray(ids)) return fail('固定任务必须是任务 id 数组')
  if (ids.length > MAX_FIXED_TASKS) return fail(`固定任务最多只能指定 ${MAX_FIXED_TASKS} 个`)
  const byId = new Map(tasks.map(task => [task.id, task]))
  const seen = new Set()
  for (const id of ids) {
    if (typeof id !== 'string' || !byId.has(id)) return fail('固定任务必须来自任务池')
    if (seen.has(id)) return fail('固定任务不能重复')
    if (!byId.get(id).enabled) return fail('固定任务必须是启用状态的任务')
    seen.add(id)
  }
  return {ok: true, fixedTaskIds: [...ids]}
}

function normalizeAchievements(input) {
  if (!Array.isArray(input)) return fail('成就池必须是数组')
  if (input.length > MAX_CONFIG_ITEMS) return fail(`成就池不能超过 ${MAX_CONFIG_ITEMS} 个成就`)
  const achievements = []
  const ids = new Set()
  for (const [index, raw] of input.entries()) {
    if (!isObject(raw)) return fail(`第 ${index + 1} 个成就格式不正确`)
    if (typeof raw.id !== 'string' || !ID_PATTERN.test(raw.id)) {
      return fail('成就 id 只能由字母、数字、下划线和连字符组成（1–48 位，且以字母或数字开头）')
    }
    if (ids.has(raw.id)) return fail(`成就 id 重复：${raw.id}`)
    ids.add(raw.id)
    const name = trimmed(raw.name)
    if (!name || name.length > NAME_MAX) return fail(`成就名称不能为空，且不能超过 ${NAME_MAX} 个字`)
    if (raw.desc !== undefined && typeof raw.desc !== 'string') return fail('成就说明必须是文字')
    const desc = trimmed(raw.desc ?? '')
    if (desc.length > DESC_MAX) return fail(`成就说明不能超过 ${DESC_MAX} 个字`)
    const stars = raw.stars === undefined ? 1 : raw.stars
    if (!isInt(stars, 1, 3)) return fail('成就星级必须是 1–3 的整数')
    const target = raw.target === undefined ? 1 : raw.target
    if (!isInt(target, 1, 999)) return fail('成就目标次数必须是 1–999 的整数')
    const reward = raw.reward
    if (!isInt(reward, REWARD_MIN, REWARD_MAX)) return fail(`成就奖励星光必须是 ${REWARD_MIN}–${REWARD_MAX} 的整数`)
    if (raw.repeatable !== undefined && typeof raw.repeatable !== 'boolean') return fail('成就是否可重复必须是布尔值')
    if (raw.enabled !== undefined && typeof raw.enabled !== 'boolean') return fail('成就启用状态必须是布尔值')
    const type = raw.type === undefined ? (target > 1 ? 'progress' : 'single') : raw.type
    if (!ACHIEVEMENT_TYPES.includes(type)) return fail('成就类型只能是 single、progress 或 streak')
    if (type === 'single' && target !== 1) return fail('单独成就的目标次数必须为 1')
    if (type === 'progress' && target < 2) return fail('进度成就的目标次数至少为 2')
    achievements.push({
      id: raw.id, name, desc, stars, target, reward,
      repeatable: raw.repeatable === true,
      enabled: raw.enabled !== false,
      order: index, type
    })
  }
  return {ok: true, achievements}
}

function normalizeTaskConfigInput(input) {
  if (!isObject(input)) return fail('任务配置格式不正确')
  const normalized = normalizeTasks(input.tasks)
  if (!normalized.ok) return normalized
  const fixed = normalizeFixedTaskIds(input.fixedTaskIds, normalized.tasks)
  if (!fixed.ok) return fixed
  if (normalized.tasks.filter(task => task.enabled).length < DAILY_TASK_COUNT) {
    return fail(`任务池至少需要保留 ${DAILY_TASK_COUNT} 个启用的任务，才能保证每天有 3 个任务`)
  }
  return {ok: true, tasks: normalized.tasks, fixedTaskIds: fixed.fixedTaskIds}
}

// 从默认方案复制一份规范配置（每次都是新对象，运行期修改不会污染默认模块）。
function buildDefaultConfig(defaults = STAR_BANK_DEFAULTS) {
  const source = isObject(defaults) ? defaults : {}
  const normalizedTasks = normalizeTasks(source.tasks ?? [])
  if (!normalizedTasks.ok) throw Error('默认任务配置无效：' + normalizedTasks.error)
  const normalizedAchievements = normalizeAchievements(source.achievements ?? [])
  if (!normalizedAchievements.ok) throw Error('默认成就配置无效：' + normalizedAchievements.error)
  const fixed = normalizeFixedTaskIds(source.fixedTaskIds, normalizedTasks.tasks)
  if (!fixed.ok) throw Error('默认固定任务配置无效：' + fixed.error)
  if (normalizedTasks.tasks.filter(task => task.enabled).length < DAILY_TASK_COUNT) {
    throw Error('默认任务池至少需要 3 个启用的任务')
  }
  return {
    tasks: normalizedTasks.tasks,
    fixedTaskIds: fixed.fixedTaskIds,
    achievements: normalizedAchievements.achievements,
    defaultsVersion: isInt(source.version, 0, 1000000) ? source.version : DEFAULTS_VERSION
  }
}

// ---------------------------------------------------------------------------
// 成就进度记录
// ---------------------------------------------------------------------------

// 以新成就定义为准重建记录：保留同 id 的进度 / 完成次数 / 连续确认日期；
// 被删除的定义对应记录丢弃；新增定义从 0 开始。
// 类型切换时：切离 streak → 清掉 lastConfirmDate（进度保留）；
// 切到 streak 且没有合法上次确认日期 → 保留已有进度，下一次确认从该进度继续。
function reconcileAchievementRecords(achievements, previous = {}) {
  const records = {}
  for (const achievement of achievements) {
    const old = previous && isObject(previous[achievement.id]) ? previous[achievement.id] : null
    const completedCount = old && isInt(old.completedCount, 0) ? old.completedCount : 0
    let lastConfirmDate = old && validDate(old.lastConfirmDate) ? old.lastConfirmDate : ''
    const progress = old && isInt(old.progress, 0) ? Math.min(old.progress, achievement.target) : 0
    if (achievement.type !== 'streak') lastConfirmDate = ''
    records[achievement.id] = {
      progress,
      completed: completedCount > 0,
      completedCount,
      lastConfirmDate
    }
  }
  return records
}

// ---------------------------------------------------------------------------
// 每日任务生成
// ---------------------------------------------------------------------------

function randomIndex(rng, length) {
  const roll = Number(rng())
  if (!Number.isFinite(roll)) return 0
  return Math.min(length - 1, Math.max(0, Math.floor(roll * length)))
}

// 部分 Fisher–Yates：从 pool 里等概率地按顺序取出 count 个，不重复。
function pickRandom(pool, count, rng) {
  const picked = []
  for (let i = 0; i < count && i < pool.length; i++) {
    const j = i + randomIndex(rng, pool.length - i)
    const swap = pool[i]
    pool[i] = pool[j]
    pool[j] = swap
    picked.push(pool[i])
  }
  return picked
}

// 固定任务按 fixedTaskIds 的顺序先入；不足 count 个时，从其余启用任务中随机补齐。
// exclude：今天已经完成、需要保留的任务 id（保留已完成时，它们已占位，不再重复抽取）。
function pickDailyTaskDefs(config, {rng = Math.random, exclude = new Set(), count = DAILY_TASK_COUNT} = {}) {
  if (typeof rng !== 'function') throw Error('rng 必须是函数')
  const enabled = [...config.tasks].filter(task => task.enabled).sort((a, b) => a.order - b.order)
  if (enabled.length < DAILY_TASK_COUNT) throw Error('任务池至少需要 3 个启用的任务')
  const byId = new Map(enabled.map(task => [task.id, task]))
  const picked = []
  const used = new Set()
  for (const id of config.fixedTaskIds ?? []) {
    if (picked.length >= count) break
    const task = byId.get(id)
    if (task && !used.has(id) && !exclude.has(id)) {
      picked.push(task)
      used.add(id)
    }
  }
  if (picked.length < count) {
    const rest = enabled.filter(task => !used.has(task.id) && !exclude.has(task.id))
    picked.push(...pickRandom(rest, Math.min(count - picked.length, rest.length), rng))
  }
  if (picked.length < count) throw Error('启用的任务不足，无法补齐今日任务')
  return picked
}

const snapshotTask = task => ({id: task.id, name: task.name, desc: task.desc, reward: task.reward, done: false, doneAt: null})

/**
 * 纯函数：按任务配置生成某一天的 3 个任务快照（不读不写任何状态）。
 * 固定任务按 fixedTaskIds 顺序先入，其余从启用任务中随机补齐；固定任务也受随机顺序之外的
 * 「固定在前」约束。无效日期 / 配置不足时抛出 Error。
 * @param {{tasks:Array,fixedTaskIds:string[]}} config
 * @param {string} date 本地 YYYY-M-D
 * @param {() => number} [rng=Math.random]
 * @returns {{date:string, tasks:Array<{id:string,name:string,desc:string,reward:number,done:boolean,doneAt:null}>}}
 */
export function generateDaily(config, date, rng = Math.random) {
  if (!validDate(date)) throw Error('日期格式应为本地 YYYY-M-D')
  if (!isObject(config) || !Array.isArray(config.tasks)) throw Error('任务配置无效')
  const defs = pickDailyTaskDefs(config, {rng, count: DAILY_TASK_COUNT})
  return {date, tasks: defs.map(snapshotTask)}
}

// 保留已完成任务（原位不动），只把未完成的槽位用新配置补齐到 3 个。
function keepCompletedAndFill(oldTasks, config, rng) {
  const keptIds = new Set(oldTasks.filter(task => task.done).map(task => task.id))
  const need = DAILY_TASK_COUNT - keptIds.size
  const defs = need > 0 ? pickDailyTaskDefs(config, {rng, exclude: keptIds, count: need}) : []
  const fill = defs.map(snapshotTask)
  const result = []
  let next = 0
  for (let i = 0; i < DAILY_TASK_COUNT; i++) {
    if (oldTasks[i]?.done) result.push(copyTask(oldTasks[i]))
    else if (next < fill.length) result.push(fill[next++])
  }
  while (result.length < DAILY_TASK_COUNT && next < fill.length) result.push(fill[next++])
  if (result.length !== DAILY_TASK_COUNT) throw Error('今日任务无法补齐到 3 个')
  return result
}

// ---------------------------------------------------------------------------
// 流水
// ---------------------------------------------------------------------------

function ledgerSeqOf(sb) {
  if (isInt(sb.ledgerSeq, 1)) return sb.ledgerSeq
  let max = 0
  for (const entry of Array.isArray(sb.ledger) ? sb.ledger : []) {
    if (typeof entry?.id === 'string' && /^l[1-9]\d*$/.test(entry.id)) max = Math.max(max, Number(entry.id.slice(1)))
  }
  return max + 1
}

const textEncoder = new TextEncoder()
const utf8Length = text => textEncoder.encode(text).length

// 双重上限：条数 ≤ LEDGER_LIMIT，且 ledger 的 UTF-8 JSON 字节 ≤ LEDGER_BYTE_LIMIT。
// 两者都从最旧记录开始丢；保留最尾（最新）的流水。少一字节即少一个逗号，所以每次
// 丢掉旧记录时从字节数里减去 oldBytes + 1。
function trimLedger(ledger) {
  if (ledger.length > LEDGER_LIMIT) ledger.splice(0, ledger.length - LEDGER_LIMIT)
  if (!ledger.length) return
  let bytes = utf8Length(JSON.stringify(ledger))
  while (ledger.length > 1 && bytes > LEDGER_BYTE_LIMIT) {
    const oldest = ledger.shift()
    bytes -= utf8Length(JSON.stringify(oldest)) + 1
  }
}

// 调用方必须先改好 sb.balance；这里只负责追加流水并按双重上限截断旧记录。
// title 是可选的流水标题（≤40 字）：只有传入时才写入字段，旧流水结构保持不变。
function appendLedger(sb, {at, date, type, source, amount, refId = null, note = '', title}) {
  const seq = ledgerSeqOf(sb)
  const entry = {id: 'l' + seq, at, date, type, source, amount, balanceAfter: sb.balance, refId, note}
  if (title !== undefined) entry.title = title
  sb.ledgerSeq = seq + 1
  sb.ledger.push(entry)
  trimLedger(sb.ledger)
  return entry
}

// ---------------------------------------------------------------------------
// 创建 / 每日推进
// ---------------------------------------------------------------------------

/**
 * 创建一个全新的星光时间银行状态（空余额、空流水、默认任务/成就池，并生成当天 3 个任务）。
 * 日期无效或默认配置无效时抛出 Error（编程错误；正常存档迁移用已知合法的默认模块）。
 * @param {{date?:string, rng?:() => number, defaults?:object}} [options]
 * @returns {object} 完整的 state.starBank（见文件头结构）
 */
export function createStarBank({date = localDateKey(), rng = Math.random, defaults = STAR_BANK_DEFAULTS} = {}) {
  if (!validDate(date)) throw Error('日期格式应为本地 YYYY-M-D')
  const config = buildDefaultConfig(defaults)
  const daily = generateDaily(config, date, rng)
  return {
    version: STAR_BANK_VERSION,
    balance: 0,
    config,
    daily,
    achievements: reconcileAchievementRecords(config.achievements),
    ledger: [],
    ledgerSeq: 1,
    pending: null
  }
}

/**
 * 保证 `sb.daily` 是 `date` 当天的任务。调用方应在打开游戏 / 跨天时先调用它。
 * - 同一天重复调用：不重新抽取，任务列表与完成状态保持不变（刷新稳定）；
 * - 换到新的一天：如果存在「次日生效」的 pending 配置且 savedOn 早于 date，先应用该配置；
 *   再按生效配置生成 3 个新任务（全部未完成）。当天已完成/已领取的旧任务不保留。
 * - 失败的调用不改状态（例如日期非法，或配置不足）。
 * @param {object} sb state.starBank（原地修改）
 * @param {string} date 本地 YYYY-M-D
 * @param {{rng?:() => number}} [options]
 * @returns {{ok:true, date:string, generated:boolean, appliedPending:boolean, tasks:Array}
 *          | {ok:false, error:string}}
 */
export function ensureDay(sb, date, {rng = Math.random} = {}) {
  if (!validDate(date)) return fail('日期格式应为本地 YYYY-M-D')
  if (!isObject(sb) || !isObject(sb.config) || !Array.isArray(sb.config.tasks)) return fail('星光时间银行状态无效')
  if (sb.daily?.date === date) {
    return {ok: true, date, generated: false, appliedPending: false, tasks: sb.daily.tasks.map(copyTask)}
  }
  const pending = isObject(sb.pending) && validDate(sb.pending.savedOn) && dayNumber(date) > dayNumber(sb.pending.savedOn)
    ? sb.pending : null
  const config = pending ? {tasks: pending.tasks, fixedTaskIds: pending.fixedTaskIds} : sb.config
  let generated
  try {
    generated = generateDaily(config, date, rng)
  } catch (error) {
    return fail(error?.message || '生成今日任务失败')
  }
  if (pending) {
    sb.config.tasks = pending.tasks
    sb.config.fixedTaskIds = pending.fixedTaskIds
    sb.config.defaultsVersion = pending.defaultsVersion
    sb.pending = null
  }
  sb.daily = {date, tasks: generated.tasks}
  return {ok: true, date, generated: true, appliedPending: !!pending, tasks: sb.daily.tasks.map(copyTask)}
}

// ---------------------------------------------------------------------------
// 任务
// ---------------------------------------------------------------------------

/**
 * 家长确认完成「今天」的一个任务后调用：标记完成、发星光、写流水。
 * 前置条件：上层已通过家长口令验证（本函数没有口令参数，也不会替上层验证）。
 * - 只接受 sb.daily 今天的任务；同一任务同一天只能完成一次；
 * - 若 date 已跨天，会先自动 ensureDay(date)（用注入的 rng 生成新一天的任务）；
 * - 任务名称/说明/星光值使用当天快照，之后改配置不影响今天已经固化的任务。
 * @param {object} sb state.starBank（原地修改）
 * @param {string} taskId 今日任务 id
 * @param {{date:string, now?:number, rng?:() => number}} options
 * @returns {{ok:true, taskId:string, reward:number, balance:number, task:object, entry:object}
 *          | {ok:false, error:string}}
 */
export function completeTask(sb, taskId, {date, now = Date.now(), rng = Math.random} = {}) {
  if (!validDate(date)) return fail('日期格式应为本地 YYYY-M-D')
  if (!isInt(now, 0)) return fail('时间戳无效')
  if (typeof taskId !== 'string' || !taskId) return fail('任务 id 无效')
  if (!isObject(sb) || !isObject(sb.daily)) return fail('星光时间银行状态无效')
  const ensured = ensureDay(sb, date, {rng})
  if (!ensured.ok) return ensured
  const task = sb.daily.tasks.find(item => item.id === taskId)
  if (!task) return fail('今天没有这个任务')
  if (task.done) return fail('今天的这个任务已经完成了')
  if (!isInt(sb.balance, 0) || !Number.isSafeInteger(sb.balance + task.reward)) return fail('星光余额超出可记录范围')
  sb.balance += task.reward
  task.done = true
  task.doneAt = now
  const entry = appendLedger(sb, {
    at: now, date, type: 'earn', source: 'task', amount: task.reward, refId: task.id, note: task.name
  })
  return {ok: true, taskId: task.id, reward: task.reward, balance: sb.balance, task: copyTask(task), entry: copyEntry(entry)}
}

/**
 * 保存任务池 / 固定任务配置，并选择生效方式。
 * 输入 `{tasks, fixedTaskIds}`：数组顺序即展示顺序（order 会重排为 0..n-1）；任务可不带
 * enabled（默认 true）。必须至少保留 3 个启用任务；固定任务最多 3 个、不能重复、必须启用。
 * - apply:'today'：立即用新配置更新今天任务。resetCompleted 为 false（默认）时保留今天
 *   已完成任务（原位、原快照、已领星光保留），只把未完成槽位按新配置补齐到 3 个；
 *   resetCompleted 为 true 时今天全部重置为未完成（已发星光保留，之后可再次完成再得星光）。
 *   今日生效会清掉之前尚未应用的次日 pending 配置。
 * - apply:'next'：今天任务与配置原样不动；把新任务池写入 pending，savedOn=date，
 *   从下一个本地日起由 ensureDay 应用。再次保存 next 会替换 pending。
 * @param {object} sb state.starBank（原地修改）
 * @param {{tasks:Array, fixedTaskIds?:string[]}} input
 * @param {{date:string, apply?:'today'|'next', resetCompleted?:boolean, rng?:() => number}} options
 * @returns {{ok:true, apply:'today'|'next', pending:boolean, tasks:Array, savedOn?:string}
 *          | {ok:false, error:string}}
 */
export function saveTaskConfig(sb, input, {date, apply = 'today', resetCompleted = false, rng = Math.random} = {}) {
  if (!validDate(date)) return fail('日期格式应为本地 YYYY-M-D')
  if (apply !== 'today' && apply !== 'next') return fail("apply 只能是 'today' 或 'next'")
  if (typeof resetCompleted !== 'boolean') return fail('resetCompleted 必须是布尔值')
  if (!isObject(sb) || !isObject(sb.config)) return fail('星光时间银行状态无效')
  const normalized = normalizeTaskConfigInput(input)
  if (!normalized.ok) return normalized
  const ensured = ensureDay(sb, date, {rng})
  if (!ensured.ok) return ensured
  if (apply === 'next') {
    sb.pending = {
      savedOn: date,
      tasks: normalized.tasks,
      fixedTaskIds: normalized.fixedTaskIds,
      defaultsVersion: sb.config.defaultsVersion
    }
    return {ok: true, apply, pending: true, savedOn: date, tasks: sb.daily.tasks.map(copyTask)}
  }
  let tasks
  try {
    tasks = resetCompleted
      ? pickDailyTaskDefs(normalized, {rng, count: DAILY_TASK_COUNT}).map(snapshotTask)
      : keepCompletedAndFill(sb.daily.tasks, normalized, rng)
  } catch (error) {
    return fail(error?.message || '生成今日任务失败')
  }
  sb.config.tasks = normalized.tasks
  sb.config.fixedTaskIds = normalized.fixedTaskIds
  sb.pending = null
  sb.daily = {date, tasks}
  return {ok: true, apply, pending: false, tasks: tasks.map(copyTask)}
}

/**
 * 保存成就配置（立即生效；与任务配置的今日/次日选择无关）。
 * - 同 id 的已有进度、completedCount、lastConfirmDate 保留；被删除定义的记录丢弃；
 *   新增定义从 0 开始；
 * - 停用只是隐藏/不可确认，记录仍保留；重新启用后继续；
 * - 目标次数变化时进度保留并夹到 [0, target]（若原来进度已达标但尚未完成，下一次确认
 *   会按新目标判断是否达成并发奖，不会在保存配置时自动发奖）；
 * - 类型切换：已有进度保留。切离 streak → 清 lastConfirmDate；切到 streak 时若没有上次
 *   确认日期，下一次确认从已保留的进度继续（有上次日期则照常判断连续/中断）。
 * @param {object} sb state.starBank（原地修改）
 * @param {Array} achievements 完整成就列表（字段同 config.achievements）
 * @returns {{ok:true, achievements:Array} | {ok:false, error:string}}
 */
export function saveAchievements(sb, achievements) {
  if (!isObject(sb) || !isObject(sb.config) || !isObject(sb.achievements)) return fail('星光时间银行状态无效')
  const normalized = normalizeAchievements(achievements)
  if (!normalized.ok) return normalized
  const records = reconcileAchievementRecords(normalized.achievements, sb.achievements)
  sb.config.achievements = normalized.achievements
  sb.achievements = records
  return {ok: true, achievements: normalized.achievements.map(copyAchievement)}
}

/**
 * 家长确认成就的「一个环节」后调用（每个环节都必须先过家长口令；本函数不验证口令）。
 * - single / progress：每次确认进度 +1；达到 target 时发一次星光并 completedCount +1；
 *   可重复成就达成后 progress 归 0（下一轮可立即开始），不可重复成就达成后再次确认会失败；
 * - streak：每个本地日最多确认一次；距上次确认恰好 1 个本地日则进度 +1；若上次确认之后
 *   漏了至少一天，进度从 1 重新开始；首次确认（或由其他类型改成连续型、尚未有确认日期时）
 *   从已保留的进度 +1。可重复的连续成就达成后 progress 归 0、lastConfirmDate 仍为当天，
 *   下一次连续确认开始新一轮；日期早于上次确认日期（回拨时钟）会被拒绝；
 * - 单纯推进进度不发星光、不写流水；只有达成目标才发奖并写一条 achievement 流水；
 * - 停用或已完成的（不可重复）成就会失败且不改状态。
 * @param {object} sb state.starBank（原地修改）
 * @param {string} achievementId
 * @param {{date:string, now?:number}} options
 * @returns {{ok:true, achievementId:string, completed:boolean, rewarded:boolean, reward:number,
 *            progress:number, target:number, completedCount:number, balance:number, entry:object|null}
 *          | {ok:false, error:string}}
 *   `completed` 表示「本次确认是否刚好达成目标」；记录里的 completed 表示「历史上是否达成过」。
 */
export function confirmAchievement(sb, achievementId, {date, now = Date.now()} = {}) {
  if (!validDate(date)) return fail('日期格式应为本地 YYYY-M-D')
  if (!isInt(now, 0)) return fail('时间戳无效')
  if (!isObject(sb) || !Array.isArray(sb.config?.achievements) || !isObject(sb.achievements)) return fail('星光时间银行状态无效')
  const definition = sb.config.achievements.find(item => item.id === achievementId)
  if (!definition) return fail('没有这个成就')
  if (!definition.enabled) return fail('这个成就已停用')
  const record = sb.achievements[achievementId]
  if (!isObject(record)) return fail('成就记录缺失')
  if (!definition.repeatable && record.completedCount > 0) return fail('这个成就已经完成了')

  let next
  if (definition.type === 'streak') {
    if (record.lastConfirmDate === date) return fail('今天已经确认过这个成就了')
    if (record.lastConfirmDate && dayNumber(date) < dayNumber(record.lastConfirmDate)) {
      return fail('日期早于上次确认日期，无法确认连续成就')
    }
    if (!record.lastConfirmDate) {
      // 首次确认，或刚由其他类型改成连续型而保留的进度：从已记录的进度继续。
      next = record.progress + 1
    } else {
      const consecutive = dayNumber(date) === dayNumber(record.lastConfirmDate) + 1
      next = (consecutive ? record.progress : 0) + 1
    }
  } else {
    next = record.progress + 1
  }
  const justCompleted = next >= definition.target
  let entry = null
  if (justCompleted) {
    if (!isInt(sb.balance, 0) || !Number.isSafeInteger(sb.balance + definition.reward)) return fail('星光余额超出可记录范围')
    sb.balance += definition.reward
    record.completedCount += 1
    record.completed = true
    record.progress = definition.repeatable ? 0 : definition.target
    if (definition.type === 'streak') record.lastConfirmDate = date
    entry = appendLedger(sb, {
      at: now, date, type: 'earn', source: 'achievement', amount: definition.reward,
      refId: definition.id, note: definition.name
    })
  } else {
    record.progress = next
    record.completed = record.completedCount > 0
    if (definition.type === 'streak') record.lastConfirmDate = date
  }
  return {
    ok: true,
    achievementId: definition.id,
    completed: justCompleted,
    rewarded: justCompleted,
    reward: justCompleted ? definition.reward : 0,
    progress: record.progress,
    target: definition.target,
    completedCount: record.completedCount,
    balance: sb.balance,
    entry: entry ? copyEntry(entry) : null
  }
}

// ---------------------------------------------------------------------------
// 恢复默认
// ---------------------------------------------------------------------------

/**
 * 恢复内置默认任务池 / 固定任务 / 成就池。余额与流水保持不变。
 * - 任务池按 apply 的今日/次日规则应用（同 saveTaskConfig）；今日生效时 resetCompleted 决定
 *   保留已完成还是重置；apply:'next' 时任务默认配置写入 pending，当天原配置/任务不动；
 * - 成就配置立即恢复为默认，同 id 的进度/完成记录保留（被删除的自定义 id 记录丢弃）；
 * - 默认配置来自 starBankDefaults.js（当前默认方案版本 defaultsVersion 一并恢复）。
 * @param {object} sb state.starBank（原地修改）
 * @param {{date:string, apply?:'today'|'next', resetCompleted?:boolean, rng?:() => number}} options
 * @returns {{ok:true, apply:'today'|'next', pending:boolean, tasks:Array, savedOn?:string}
 *          | {ok:false, error:string}}
 */
export function restoreDefaults(sb, {date, apply = 'today', resetCompleted = false, rng = Math.random} = {}) {
  if (!validDate(date)) return fail('日期格式应为本地 YYYY-M-D')
  if (apply !== 'today' && apply !== 'next') return fail("apply 只能是 'today' 或 'next'")
  if (typeof resetCompleted !== 'boolean') return fail('resetCompleted 必须是布尔值')
  if (!isObject(sb) || !isObject(sb.config) || !isObject(sb.achievements)) return fail('星光时间银行状态无效')
  let defaults
  try {
    defaults = buildDefaultConfig()
  } catch (error) {
    return fail(error?.message || '默认配置无效')
  }
  const ensured = ensureDay(sb, date, {rng})
  if (!ensured.ok) return ensured
  const records = reconcileAchievementRecords(defaults.achievements, sb.achievements)
  if (apply === 'next') {
    sb.pending = {
      savedOn: date,
      tasks: defaults.tasks,
      fixedTaskIds: defaults.fixedTaskIds,
      defaultsVersion: defaults.defaultsVersion
    }
    sb.config.achievements = defaults.achievements
    sb.achievements = records
    return {ok: true, apply, pending: true, savedOn: date, tasks: sb.daily.tasks.map(copyTask)}
  }
  let tasks
  try {
    tasks = resetCompleted
      ? pickDailyTaskDefs(defaults, {rng, count: DAILY_TASK_COUNT}).map(snapshotTask)
      : keepCompletedAndFill(sb.daily.tasks, defaults, rng)
  } catch (error) {
    return fail(error?.message || '生成今日任务失败')
  }
  sb.config.tasks = defaults.tasks
  sb.config.fixedTaskIds = defaults.fixedTaskIds
  sb.config.achievements = defaults.achievements
  sb.config.defaultsVersion = defaults.defaultsVersion
  sb.achievements = records
  sb.pending = null
  sb.daily = {date, tasks}
  return {ok: true, apply, pending: false, tasks: tasks.map(copyTask)}
}

// ---------------------------------------------------------------------------
// 家长手动调整与兑换扣星
// ---------------------------------------------------------------------------

/**
 * 家长手动增减星光（家长后台 → 星光时间银行设置 → 星光流水页使用）。
 * 前置条件：家长口令已由上层验证；本函数不再验证密码。银行内流水页只读，不应调用它。
 * - direction：'add'（增加）或 'reduce'（减少）；
 * - amount：必须是 1–100 的整数（MANUAL_ADJUST_MAX）；
 * - reason：必填，trim 后 1–100 字；存为流水 note（前后空白去掉）；
 * - 减少不能超过当前余额、不能为负；任何一项校验失败都返回 {ok:false,error}，且不改余额、
 *   不写流水、不递增 ledgerSeq；
 * - 成功：余额 ±amount；追加 source:'manual' 流水：type 为 earn/spend、amount 有符号、
 *   refId:null、title 固定为「手动增加星光」/「手动减少星光」、note 为去空白后的原因；
 *   返回 {ok:true, balance, entry}（entry 是副本）。
 * @param {object} sb state.starBank（原地修改）
 * @param {{direction:'add'|'reduce', amount:number, reason:string, date:string, now?:number}} options
 * @returns {{ok:true, balance:number, entry:object} | {ok:false, error:string}}
 */
export function manualAdjustStars(sb, {direction, amount, reason, date, now = Date.now()} = {}) {
  if (direction !== 'add' && direction !== 'reduce') return fail("增减方向只能是 'add'（增加）或 'reduce'（减少）")
  if (!Number.isInteger(amount) || amount < MANUAL_ADJUST_MIN || amount > MANUAL_ADJUST_MAX) {
    return fail(`手动调整数量必须是 ${MANUAL_ADJUST_MIN}–${MANUAL_ADJUST_MAX} 的整数`)
  }
  if (typeof reason !== 'string') return fail('请填写手动增减星光的原因')
  const note = reason.trim()
  if (note.length < MANUAL_REASON_MIN || note.length > MANUAL_REASON_MAX) {
    return fail(`原因不能为空，且不能超过 ${MANUAL_REASON_MAX} 个字`)
  }
  if (!validDate(date)) return fail('日期格式应为本地 YYYY-M-D')
  if (!isInt(now, 0)) return fail('时间戳无效')
  if (!isObject(sb) || !isInt(sb.balance, 0)) return fail('星光时间银行状态无效')
  const signed = direction === 'add' ? amount : -amount
  const next = sb.balance + signed
  if (!Number.isSafeInteger(next)) return fail('星光余额超出可记录范围')
  if (next < 0) return fail(`星光余额不足，当前只有 ${sb.balance} 颗，不能减少 ${amount} 颗`)
  sb.balance = next
  const entry = appendLedger(sb, {
    at: now, date, type: direction === 'add' ? 'earn' : 'spend', source: 'manual',
    amount: signed, refId: null, note, title: MANUAL_TITLES[direction]
  })
  return {ok: true, balance: sb.balance, entry: copyEntry(entry)}
}

/**
 * 查询今日可兑换档位（纯查询，不改状态）。每日是否已兑换、是否过截止时间、家长暂停、
 * 存储错误等由 playLimit / UI 判断；这里只反映余额够不够。
 * @param {object} sb
 * @returns {{ok:true, balance:number, options:Array<{minutes:number, cost:number, affordable:boolean}>}}
 */
export function redeemOptions(sb) {
  const balance = isObject(sb) && isInt(sb.balance, 0) ? sb.balance : 0
  return {
    ok: true,
    balance,
    options: REDEEM_OPTIONS.map(minutes => ({minutes, cost: minutes, affordable: balance >= minutes}))
  }
}

/**
 * 兑换前置查询（只校验星光侧：分钟数必须是 5/10/15，余额足够）。
 * 不检查每日限兑 / 截止时间 / 暂停 / 存储状态 —— 那些必须由 playLimit 和上层协调。
 * @param {object} sb
 * @param {number} minutes 5 | 10 | 15
 * @returns {{ok:true, cost:number} | {ok:false, error:string}}
 */
export function canRedeem(sb, minutes) {
  if (!Number.isInteger(minutes) || !REDEEM_OPTIONS.includes(minutes)) return fail('只能兑换 5、10 或 15 分钟')
  if (!isObject(sb) || !isInt(sb.balance, 0)) return fail('星光时间银行状态无效')
  if (sb.balance < minutes) return fail(`星光不足，还差 ${minutes - sb.balance} 颗星光`)
  return {ok: true, cost: minutes}
}

// 只保留最近一次兑换挤出的旧流水，供加时写入失败时原样恢复，不写进存档。
const trimmedByRedeem = new WeakMap()

/**
 * 兑换扣星：校验分钟数与余额 → 扣星 → 写 redeem 流水。同步、原子（失败不改状态）。
 * 不标记「今日已兑换」、不加游玩时长 —— 上层必须先用 playLimit 完成可兑性校验与加时，
 * 并用 rollbackRedeem 在加时失败时回滚（见 playLimit.redeemBonus 的 charge/refund 事务）。
 * @param {object} sb state.starBank（原地修改）
 * @param {number} minutes 5 | 10 | 15
 * @param {{date:string, now?:number}} options
 * @returns {{ok:true, minutes:number, cost:number, balance:number, entry:object}
 *          | {ok:false, error:string}}
 */
export function redeemStars(sb, minutes, {date, now = Date.now()} = {}) {
  if (!validDate(date)) return fail('日期格式应为本地 YYYY-M-D')
  if (!isInt(now, 0)) return fail('时间戳无效')
  const allowed = canRedeem(sb, minutes)
  if (!allowed.ok) return allowed
  const before = sb.ledger.slice()
  sb.balance -= minutes
  const entry = appendLedger(sb, {
    at: now, date, type: 'spend', source: 'redeem', amount: -minutes, refId: String(minutes),
    note: `兑换 ${minutes} 分钟游玩时间`
  })
  const removed = before.length + 1 - sb.ledger.length
  if (removed > 0) trimmedByRedeem.set(sb, {entry, rows: before.slice(0, removed)})
  else trimmedByRedeem.delete(sb)
  return {ok: true, minutes, cost: minutes, balance: sb.balance, entry: copyEntry(entry)}
}

/**
 * 内部补偿：仅撤销「刚刚发生的最后一笔兑换扣星」（用于 playLimit.redeemBonus 加时失败时
 * 回滚 charge）。只接受当前最后一条且 source=redeem 的流水；余额恢复、流水删除并把
 * ledgerSeq 回退到该条之前（无痕，不额外写退款流水）。不是用户可用的撤销入口。
 * 如扣星时触发流水容量上限，同一笔事务的回滚也会补回被挤出的旧记录。
 * @param {object} sb state.starBank（原地修改）
 * @param {object|string} entryOrId redeemStars 返回的 entry 或它的 id
 * @returns {{ok:true, balance:number} | {ok:false, error:string}}
 */
export function rollbackRedeem(sb, entryOrId) {
  if (!isObject(sb) || !Array.isArray(sb.ledger) || !isInt(sb.balance, 0)) return fail('星光时间银行状态无效')
  const id = typeof entryOrId === 'string' ? entryOrId : entryOrId?.id
  if (typeof id !== 'string') return fail('需要提供要撤销的兑换流水')
  const last = sb.ledger[sb.ledger.length - 1]
  if (!last || last.id !== id) return fail('只能撤销最近一笔兑换')
  if (last.source !== 'redeem' || last.type !== 'spend') return fail('这笔流水不是兑换扣星')
  const restored = sb.balance - last.amount
  if (!Number.isSafeInteger(restored) || restored < 0) return fail('无法回滚这笔兑换')
  const trimmed = trimmedByRedeem.get(sb)
  const removed = trimmed?.entry === last ? trimmed.rows : []
  const previous = sb.ledger.at(-2) ?? removed.at(-1)
  if ((previous?.balanceAfter ?? 0) !== restored) return fail('流水余额不一致，无法回滚')
  sb.balance = restored
  sb.ledger.pop()
  if (removed.length) sb.ledger.unshift(...removed)
  trimmedByRedeem.delete(sb)
  const seq = Number(id.slice(1))
  if (Number.isSafeInteger(seq) && sb.ledgerSeq === seq + 1) sb.ledgerSeq = seq
  return {ok: true, balance: sb.balance}
}

// ---------------------------------------------------------------------------
// 查询辅助（给 UI 用，返回副本，不暴露可变引用）
// ---------------------------------------------------------------------------

/**
 * 成就列表（定义 + 当前记录合并），供成就页筛选。
 * @param {object} sb
 * @param {'all'|'todo'|'done'|'incomplete'|'uncompleted'|'completed'} [filter='all']
 *   done/completed = 历史上达成过（completedCount>0，可重复成就也算）；todo/incomplete = 未达成过。
 * @returns {Array<object>} 每项：{...定义, progress, completed, completedCount, lastConfirmDate}
 */
export function listAchievements(sb, filter = 'all') {
  const done = filter === 'done' || filter === 'completed'
  const todo = filter === 'todo' || filter === 'incomplete' || filter === 'uncompleted'
  if (!done && !todo && filter !== 'all') throw Error('未知的成就筛选：' + filter)
  return (sb?.config?.achievements ?? [])
    .map(definition => {
      const record = sb.achievements?.[definition.id] ?? {progress: 0, completed: false, completedCount: 0, lastConfirmDate: ''}
      return {
        ...copyAchievement(definition),
        progress: record.progress,
        completed: record.completedCount > 0,
        completedCount: record.completedCount,
        lastConfirmDate: record.lastConfirmDate
      }
    })
    .filter(item => (done ? item.completed : todo ? !item.completed : true))
}

/**
 * 星光流水，默认返回当前保留的全部（新→旧）。sb.ledger 本身是旧→新存储：最多 500 条，
 * 且 JSON UTF-8 字节不超过 60,000（超出任一上限就丢最旧记录，实际条数可能少于 500）。
 * @param {object} sb
 * @param {number} [limit=LEDGER_LIMIT] 最多返回多少条最新记录
 * @returns {Array<object>} 流水副本（新→旧）
 */
export function listLedger(sb, limit = LEDGER_LIMIT) {
  if (!Array.isArray(sb?.ledger)) return []
  const count = Number.isInteger(limit) && limit >= 0 ? limit : LEDGER_LIMIT
  return sb.ledger.slice(Math.max(0, sb.ledger.length - count)).reverse().map(copyEntry)
}

/**
 * 今日任务摘要（HUD 计数用）：{date, tasks, total, done, left}。
 * @param {object} sb
 * @returns {{date:string, tasks:Array, total:number, done:number, left:number}}
 */
export function dailySummary(sb) {
  const tasks = Array.isArray(sb?.daily?.tasks) ? sb.daily.tasks.map(copyTask) : []
  const done = tasks.filter(task => task.done).length
  return {date: sb?.daily?.date ?? '', tasks, total: tasks.length, done, left: tasks.length - done}
}

/**
 * 家长设置界面编辑用的任务配置：若有「次日生效」的 pending，返回 pending（并标 pending:true），
 * 否则返回当前生效的 config 任务部分。
 * @param {object} sb
 * @returns {{tasks:Array, fixedTaskIds:string[], defaultsVersion:number, pending:boolean, savedOn:string}}
 */
export function taskConfigForEditing(sb) {
  const pending = isObject(sb?.pending)
  const source = pending ? sb.pending : (sb?.config ?? {})
  return {
    tasks: (source.tasks ?? []).map(copyTask),
    fixedTaskIds: [...(source.fixedTaskIds ?? [])],
    defaultsVersion: source.defaultsVersion,
    pending,
    savedOn: pending ? sb.pending.savedOn : ''
  }
}

/**
 * 给 UI 新增任务/成就时生成一个不冲突的 id：`${prefix}_${n}`（从 1 开始找空位）。
 * @param {string} prefix 例如 'task' / 'ach' / 'custom'
 * @param {Array<string|{id:string}>} [existing] 现有 id 或对象列表
 * @returns {string}
 */
export function nextStarBankId(prefix, existing = []) {
  const ids = new Set()
  for (const item of Array.isArray(existing) ? existing : []) {
    const id = typeof item === 'string' ? item : item?.id
    if (typeof id === 'string') ids.add(id)
  }
  const base = typeof prefix === 'string' && /^[A-Za-z][A-Za-z0-9_-]{0,23}$/.test(prefix) ? prefix : 'item'
  let n = 1
  while (ids.has(`${base}_${n}`)) n++
  return `${base}_${n}`
}

// ---------------------------------------------------------------------------
// 存档校验（game.validate 调用；无效时抛错，与既有 validate 行为一致）
// ---------------------------------------------------------------------------

function taskListProblem(tasks, where) {
  if (!Array.isArray(tasks)) return `${where}必须是数组`
  if (tasks.length > MAX_CONFIG_ITEMS) return `${where}数量过多`
  const ids = new Set()
  for (const [index, task] of tasks.entries()) {
    if (!isObject(task)) return `${where}第 ${index + 1} 项格式不正确`
    if (typeof task.id !== 'string' || !ID_PATTERN.test(task.id)) return `${where}第 ${index + 1} 项 id 无效`
    if (ids.has(task.id)) return `${where}存在重复的任务 id`
    ids.add(task.id)
    if (typeof task.name !== 'string' || !task.name.trim() || task.name.trim().length > NAME_MAX) return `${where}名称不合法`
    if (typeof task.desc !== 'string' || task.desc.length > DESC_MAX) return `${where}说明不合法`
    if (!isInt(task.reward, REWARD_MIN, REWARD_MAX)) return `${where}星光值不合法`
    if (typeof task.enabled !== 'boolean') return `${where}启用状态不合法`
    if (!isInt(task.order, 0, MAX_CONFIG_ITEMS * 2)) return `${where}排序不合法`
  }
  if (tasks.filter(task => task.enabled).length < DAILY_TASK_COUNT) return `${where}至少需要 3 个启用任务`
  return ''
}

function fixedTaskProblem(fixedTaskIds, tasks, where) {
  if (!Array.isArray(fixedTaskIds) || fixedTaskIds.length > MAX_FIXED_TASKS) return `${where}不合法`
  if (new Set(fixedTaskIds).size !== fixedTaskIds.length) return `${where}不能重复`
  const byId = new Map(tasks.map(task => [task.id, task]))
  for (const id of fixedTaskIds) {
    if (typeof id !== 'string' || !byId.has(id) || !byId.get(id).enabled) return `${where}必须来自启用的任务`
  }
  return ''
}

function achievementListProblem(achievements, where) {
  if (!Array.isArray(achievements)) return `${where}必须是数组`
  if (achievements.length > MAX_CONFIG_ITEMS) return `${where}数量过多`
  const ids = new Set()
  for (const [index, achievement] of achievements.entries()) {
    if (!isObject(achievement)) return `${where}第 ${index + 1} 项格式不正确`
    if (typeof achievement.id !== 'string' || !ID_PATTERN.test(achievement.id)) return `${where}第 ${index + 1} 项 id 无效`
    if (ids.has(achievement.id)) return `${where}存在重复的成就 id`
    ids.add(achievement.id)
    if (typeof achievement.name !== 'string' || !achievement.name.trim() || achievement.name.trim().length > NAME_MAX) return `${where}名称不合法`
    if (typeof achievement.desc !== 'string' || achievement.desc.length > DESC_MAX) return `${where}说明不合法`
    if (!isInt(achievement.stars, 1, 3)) return `${where}星级不合法`
    if (!isInt(achievement.target, 1, 999)) return `${where}目标次数不合法`
    if (!isInt(achievement.reward, REWARD_MIN, REWARD_MAX)) return `${where}奖励星光不合法`
    if (typeof achievement.repeatable !== 'boolean' || typeof achievement.enabled !== 'boolean') return `${where}开关不合法`
    if (!isInt(achievement.order, 0, MAX_CONFIG_ITEMS * 2)) return `${where}排序不合法`
    if (!ACHIEVEMENT_TYPES.includes(achievement.type)) return `${where}类型不合法`
    if (achievement.type === 'single' && achievement.target !== 1) return `${where}单独成就目标必须为 1`
    if (achievement.type === 'progress' && achievement.target < 2) return `${where}进度成就目标至少为 2`
  }
  return ''
}

function pendingProblem(pending) {
  if (pending === null || pending === undefined) return ''
  if (!isObject(pending)) return '待生效配置格式不正确'
  if (!validDate(pending.savedOn)) return '待生效配置日期不正确'
  if (!isInt(pending.defaultsVersion, 0, 1000000)) return '待生效配置版本不正确'
  let issue = taskListProblem(pending.tasks, '待生效任务池')
  if (issue) return issue
  issue = fixedTaskProblem(pending.fixedTaskIds, pending.tasks, '待生效固定任务')
  if (issue) return issue
  return ''
}

function ledgerProblem(sb) {
  const {ledger, balance} = sb
  if (!Array.isArray(ledger) || ledger.length > LEDGER_LIMIT) return '流水数量不合法'
  const ids = new Set()
  let previous = null
  let maxId = 0
  for (const [index, entry] of ledger.entries()) {
    if (!isObject(entry)) return `第 ${index + 1} 条流水格式不正确`
    if (typeof entry.id !== 'string' || !/^l[1-9]\d*$/.test(entry.id)) return '流水 id 不合法'
    if (ids.has(entry.id)) return '流水 id 重复'
    ids.add(entry.id)
    const number = Number(entry.id.slice(1))
    if (!Number.isSafeInteger(number)) return '流水 id 不合法'
    maxId = Math.max(maxId, number)
    if (!isInt(entry.at, 0)) return '流水时间不合法'
    if (!validDate(entry.date)) return '流水日期不合法'
    if (!LEDGER_TYPES.includes(entry.type)) return '流水类型不合法'
    if (!LEDGER_SOURCES.includes(entry.source)) return '流水来源不合法'
    if (!Number.isSafeInteger(entry.amount) || entry.amount === 0) return '流水增减量不合法'
    if (entry.type === 'earn' && entry.amount < 0) return '收入流水增减量必须为正'
    if (entry.type === 'spend' && entry.amount > 0) return '支出流水增减量必须为负'
    if ((entry.source === 'task' || entry.source === 'achievement') && entry.type !== 'earn') return '任务/成就流水类型不合法'
    if (entry.source === 'redeem' && entry.type !== 'spend') return '兑换流水类型不合法'
    if (!isInt(entry.balanceAfter, 0)) return '流水变更后余额不合法'
    if (previous !== null && previous + entry.amount !== entry.balanceAfter) return '流水余额不连续'
    previous = entry.balanceAfter
    if (entry.refId !== null && entry.refId !== undefined && !(typeof entry.refId === 'string' && entry.refId.length <= 64)) {
      return '流水关联项不合法'
    }
    if (entry.note !== undefined && (typeof entry.note !== 'string' || entry.note.length > NOTE_MAX)) return '流水备注不合法'
    // title 是可选字段：旧流水没有它照常合法；存在时必须是 ≤40 字的字符串。
    if (entry.title !== undefined && (typeof entry.title !== 'string' || entry.title.length > LEDGER_TITLE_MAX)) {
      return '流水标题不合法'
    }
  }
  if (ledger.length === 0) {
    if (balance !== 0) return '余额与流水不一致'
  } else if (previous !== balance) {
    return '余额与流水不一致'
  }
  if (Object.hasOwn(sb, 'ledgerSeq')) {
    if (!isInt(sb.ledgerSeq, 1) || sb.ledgerSeq !== maxId + 1) return '流水序号不合法'
  }
  return ''
}

function starBankIssue(sb) {
  if (!isObject(sb)) return '不是对象'
  if (sb.version !== STAR_BANK_VERSION) return '版本不正确'
  if (!isInt(sb.balance, 0)) return '余额不正确'
  if (!isObject(sb.config)) return '配置缺失'
  const {config} = sb
  if (!isInt(config.defaultsVersion, 0, 1000000)) return '默认配置版本不正确'
  let issue = taskListProblem(config.tasks, '任务池')
  if (issue) return issue
  issue = fixedTaskProblem(config.fixedTaskIds, config.tasks, '固定任务')
  if (issue) return issue
  issue = achievementListProblem(config.achievements, '成就池')
  if (issue) return issue

  if (!isObject(sb.daily)) return '今日任务缺失'
  if (!validDate(sb.daily.date)) return '今日任务日期不正确'
  if (!Array.isArray(sb.daily.tasks) || sb.daily.tasks.length !== DAILY_TASK_COUNT) return '今日任务数量不正确'
  const dailyIds = new Set()
  for (const [index, task] of sb.daily.tasks.entries()) {
    if (!isObject(task)) return '今日任务格式不正确'
    if (typeof task.id !== 'string' || !ID_PATTERN.test(task.id)) return '今日任务 id 无效'
    if (dailyIds.has(task.id)) return '今日任务 id 重复'
    dailyIds.add(task.id)
    if (typeof task.name !== 'string' || !task.name.trim() || task.name.trim().length > NAME_MAX) return '今日任务名称不合法'
    if (typeof task.desc !== 'string' || task.desc.length > DESC_MAX) return '今日任务说明不合法'
    if (!isInt(task.reward, REWARD_MIN, REWARD_MAX)) return '今日任务星光值不合法'
    if (typeof task.done !== 'boolean') return '今日任务完成状态不合法'
    const doneAt = task.doneAt ?? null
    if (doneAt !== null && !isInt(doneAt, 0)) return '今日任务完成时间不合法'
    if (task.done !== (doneAt !== null)) return '今日任务完成状态与时间不一致'
  }

  if (!isObject(sb.achievements)) return '成就进度缺失'
  const definitions = new Map(config.achievements.map(achievement => [achievement.id, achievement]))
  const recordIds = Object.keys(sb.achievements)
  if (recordIds.length !== definitions.size) return '成就进度与成就配置不一致'
  for (const definition of config.achievements) {
    const record = sb.achievements[definition.id]
    if (!isObject(record)) return '成就进度与成就配置不一致'
    if (!isInt(record.progress, 0, definition.target)) return '成就进度不合法'
    if (typeof record.completed !== 'boolean') return '成就完成标记不合法'
    if (!isInt(record.completedCount, 0, 1000000000)) return '成就完成次数不合法'
    if (record.completed !== (record.completedCount > 0)) return '成就完成标记与次数不一致'
    if (record.lastConfirmDate !== '' && !validDate(record.lastConfirmDate)) return '成就确认日期不合法'
    if (definition.type !== 'streak' && record.lastConfirmDate !== '') return '非连续成就不应带确认日期'
  }
  for (const id of recordIds) {
    if (!definitions.has(id)) return '存在已删除成就的进度记录'
  }

  issue = ledgerProblem(sb)
  if (issue) return issue
  issue = pendingProblem(sb.pending)
  if (issue) return issue
  return ''
}

/**
 * 校验 state.starBank 的结构与不变量；有效则返回 sb（缺失的 pending / ledgerSeq 会补默认值，
 * 方便旧数据迁移），无效则抛出 `Error('星光时间银行记录不完整：…')`。game.validate 会调用它。
 * @param {object} sb
 * @returns {object} 同一个 sb
 */
export function validateStarBank(sb) {
  const issue = starBankIssue(sb)
  if (issue) throw Error('星光时间银行记录不完整：' + issue)
  if (sb.pending === undefined) sb.pending = null
  if (!Object.hasOwn(sb, 'ledgerSeq')) {
    let max = 0
    for (const entry of sb.ledger) max = Math.max(max, Number(entry.id.slice(1)))
    sb.ledgerSeq = max + 1
  }
  return sb
}

/**
 * 非抛错版校验（不修改状态）：true 表示 validateStarBank 会通过。
 * @param {object} sb
 * @returns {boolean}
 */
export function isValidStarBank(sb) {
  return starBankIssue(sb) === ''
}
