// Paper workshop rules: collecting card and stickers, answering one question
// per fold, and keeping a folded companion beside the player. Pure data and
// functions so the save layer and node --test can share them.
import {nextQuestion} from './math.js'
import {awardMiniGame, gamePrize} from './gameRewards.js'

export const partnerOrder = ['bunny', 'fox', 'panda', 'whale', 'dino']
export const partners = {
  bunny: { name: '纸兔兔', species: '小兔', steps: 3, cost: { paper: 3, sticker: 1 }, unlockCost: 60, reward: { coins: gamePrize, xp: 10 } },
  fox: { name: '纸狐狸', species: '小狐狸', steps: 3, cost: { paper: 4, sticker: 2 }, unlockCost: 100, reward: { coins: gamePrize, xp: 12 } },
  panda: { name: '纸熊猫', species: '小熊猫', steps: 4, cost: { paper: 5, sticker: 2 }, unlockCost: 140, reward: { coins: gamePrize, xp: 14 } },
  whale: { name: '纸鲸鱼', species: '小鲸鱼', steps: 4, cost: { paper: 6, sticker: 3 }, unlockCost: 180, reward: { coins: gamePrize, xp: 16 } },
  dino: { name: '纸恐龙', species: '小恐龙', steps: 4, cost: { paper: 8, sticker: 4 }, unlockCost: 220, reward: { coins: gamePrize, xp: 20 } }
}
export const materialPrice = { paper: 8, sticker: 14 }
export const materialNames = { paper: '卡纸', sticker: '贴纸' }
export const dropLimit = 6
export const dropSources = {
  gather: 0.45, harvest: 0.4, dig: 0.4, fishing: 0.35,
  pool: 0.5, grove: 0.5, expedition: 0.65, play: 0.4, brawl: 0.55
}

export const dayKey = (date = new Date(Date.now())) => [date.getFullYear(), date.getMonth() + 1, date.getDate()].join('-')
const int = (v, max = 9999999) => Number.isInteger(v) && v >= 0 && v <= max
const isPartner = id => typeof id === 'string' && Object.hasOwn(partners, id)
const ordered = ids => {
  const set = new Set(ids.filter(isPartner))
  return partnerOrder.filter(id => set.has(id))
}

export function newPaperState(day = dayKey()) {
  return { version: 1, progress: {}, folded: [], unlocked: ['bunny'], active: '', daily: { date: day, drops: 0 } }
}

export function normalizePaper(value, day = dayKey()) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return newPaperState(day)
  const folded = ordered(Array.isArray(value.folded) ? value.folded : [])
  const foldedSet = new Set(folded)
  const unlocked = ordered(['bunny', ...folded, ...(Array.isArray(value.unlocked) ? value.unlocked : [])])
  const progress = {}
  if (value.progress && typeof value.progress === 'object' && !Array.isArray(value.progress)) {
    for (const id of partnerOrder) {
      if (foldedSet.has(id) || !unlocked.includes(id)) continue
      const v = value.progress[id]
      if (Number.isInteger(v) && v >= 0 && v < partners[id].steps) progress[id] = v
    }
  }
  const active = typeof value.active === 'string' && foldedSet.has(value.active) ? value.active : ''
  const raw = value.daily
  const same = raw && typeof raw === 'object' && !Array.isArray(raw) && raw.date === day
  const drops = same && Number.isInteger(raw.drops) ? Math.max(0,Math.min(dropLimit,raw.drops)) : 0
  return { version: 1, progress, folded, unlocked, active, daily: { date: day, drops } }
}

export function startFold(s, id) {
  if (!isPartner(id)) return { ok: false, reason: 'id' }
  const p = s.paper
  if (p.folded.includes(id)) return { ok: false, reason: 'done' }
  if (!p.unlocked.includes(id)) return { ok: false, reason: 'locked' }
  if (Object.hasOwn(p.progress, id)) return { ok: false, reason: 'busy' }
  const cost = partners[id].cost, missing = {}
  s.bag = s.bag || {}
  for (const item of Object.keys(cost)) {
    const have = s.bag[item] || 0
    if (have < cost[item]) missing[item] = cost[item] - have
  }
  if (Object.keys(missing).length) return { ok: false, reason: 'materials', missing }
  for (const item of Object.keys(cost)) s.bag[item] -= cost[item]
  p.progress[id] = 0
  return { ok: true }
}

export function foldQuestion(level = '50', previous = null, rng = Math.random) {
  return { ...nextQuestion(level, previous, rng), tried: [], done: false }
}

export function checkFoldAnswer(q, n) {
  if (!q || q.done || !Array.isArray(q.options) || !Array.isArray(q.tried) ||
    !q.options.includes(n) || q.tried.includes(n)) return null
  if (n === q.answer) {
    q.done = true
    return true
  }
  q.tried.push(n)
  return false
}

export function advanceFold(s, id) {
  if (!isPartner(id)) return { ok: false, reason: 'id' }
  const p = s.paper, progress = p.progress[id]
  if (!int(progress, partners[id].steps-1) || p.folded.includes(id) || !p.unlocked.includes(id)) return { ok: false, reason: 'progress' }
  const partner = partners[id], step = progress + 1
  if (step < partner.steps) {
    p.progress[id] = step
    return { ok: true, done: false, step, steps: partner.steps }
  }
  delete p.progress[id]
  p.folded = ordered([...p.folded, id])
  const next = partnerOrder[partnerOrder.indexOf(id) + 1]
  let unlockedNext = ''
  if (next && !p.unlocked.includes(next)) {
    p.unlocked = ordered([...p.unlocked, next])
    unlockedNext = next
  }
  p.active = id
  const coins = awardMiniGame(s)
  return { ok: true, done: true, partner: id, rewards: { coins, xp: partner.reward.xp }, unlockedNext }
}

export function unlockWithCoins(s, id) {
  if (!isPartner(id)) return { ok: false, reason: 'id' }
  const p = s.paper
  if (p.unlocked.includes(id)) return { ok: false, reason: 'unlocked' }
  if (p.folded.includes(id)) return { ok: false, reason: 'folded' }
  const cost = partners[id].unlockCost
  if ((s.coins || 0) < cost) return { ok: false, reason: 'coins' }
  s.coins -= cost
  p.unlocked = ordered([...p.unlocked, id])
  return { ok: true, partner: id }
}

export function buyMaterial(s, item, count = 1) {
  if (typeof item !== 'string' || !Object.hasOwn(materialPrice, item) || !int(count) || count < 1 ||
    !int((s.bag?.[item] ?? 0) + count)) return { ok: false, reason: 'item' }
  const price = materialPrice[item] * count
  if ((s.coins || 0) < price) return { ok: false, reason: 'coins' }
  s.coins -= price
  s.bag = s.bag || {}
  s.bag[item] = (s.bag[item] || 0) + count
  return { ok: true }
}

export function setActivePartner(s, id) {
  const p = s.paper
  if (id === '') {
    p.active = ''
    return true
  }
  if (!isPartner(id) || !p.folded.includes(id)) return false
  p.active = id
  return true
}

export function activePartner(s) {
  const active = s.paper?.active
  return typeof active === 'string' && s.paper.folded?.includes(active) ? active : ''
}

export function rollCraftDrop(s, source, rng = Math.random, day = dayKey()) {
  if (!Object.hasOwn(dropSources, source)) return null
  if (!s.paper) s.paper = newPaperState(day)
  const p = s.paper
  if (!p.daily || p.daily.date !== day) p.daily = { date: day, drops: 0 }
  if (p.daily.drops >= dropLimit) return null
  if (rng() >= dropSources[source]) return null
  const item = rng() < 0.7 ? 'paper' : 'sticker'
  s.bag = s.bag || {}
  if (!int((s.bag[item] ?? 0) + 1)) return null
  s.bag[item] = (s.bag[item] || 0) + 1
  p.daily.drops += 1
  return { item, n: 1 }
}
