// Pet brawl rules: wild encounters, random critter stats, turn-based duels,
// daily loot and the wild critter dex. Pure data and functions so the save
// layer and node --test can share them without DOM or three.js.
import {partners, partnerOrder, rollCraftDrop, dayKey} from './paper.js'
import {walkable, region} from './journey.js'
import {awardMiniGame, gamePrize} from './gameRewards.js'
import {nextQuestion} from './math.js'

export const wildOrder = ['hedgehog', 'squirrel', 'raccoon', 'boar', 'deer', 'crab', 'gull', 'octopus', 'frog', 'owl']
export const wildCritters = {
  hedgehog: {name: '小刺猬', meet: '窸窸窣窣钻出来啦！'},
  squirrel: {name: '小松鼠', meet: '抱着松果蹦出来啦！'},
  raccoon: {name: '小浣熊', meet: '晃着尾巴溜出来啦！'},
  boar: {name: '小野猪', meet: '拱着鼻子冲出来啦！'},
  deer: {name: '小鹿', meet: '轻快地跳出来啦！'},
  crab: {name: '小螃蟹', meet: '横着爬出来啦！'},
  gull: {name: '小海鸥', meet: '扑扇着翅膀落下来啦！'},
  octopus: {name: '小章鱼', meet: '从水里探出头来啦！'},
  frog: {name: '小青蛙', meet: '呱呱跳出来啦！'},
  owl: {name: '小猫头鹰', meet: '睁大眼睛飞出来啦！'}
}
// Each region hosts the critters that belong there: seaside animals on the
// beach and coves, woodland animals in the forest, and so on.
export const wildHabitats = {
  woods: ['squirrel', 'hedgehog', 'boar', 'deer', 'owl'],
  beach: ['crab', 'gull'],
  cove: ['octopus', 'crab'],
  harbor: ['gull', 'raccoon'],
  shipyard: ['raccoon', 'gull'],
  mist: ['deer', 'boar', 'owl'],
  garden: ['hedgehog', 'squirrel', 'frog', 'boar'],
  pool: ['frog', 'hedgehog']
}
export const zoneNames = {
  woods: '森林', beach: '沙滩', cove: '礁石', harbor: '码头',
  shipyard: '船坞', mist: '雾桥', garden: '菜园', pool: '泳池'
}
export const wildZones = Object.keys(wildHabitats)
export const encounter = {
  chance: 0.3, every: 3000, idleEvery: 8000, cooldown: 10000, stay: 20000, minDist: 1.5, maxDist: 2.6
}
export const brawlDailyLimit = 5
export const brawlLoot = {1: {coins: gamePrize, xp: 5}, 2: {coins: gamePrize, xp: 8}, 3: {coins: gamePrize, xp: 12}}
export const starOdds = [[1, 0.55], [2, 0.32], [3, 0.13]]
export const wildRanges = {
  1: {hp: [16, 20], atk: [4, 5], spd: [4, 6]},
  2: {hp: [20, 24], atk: [5, 6], spd: [5, 7]},
  3: {hp: [24, 28], atk: [6, 7], spd: [6, 8]}
}
export const traitOrder = ['power', 'swift', 'sturdy']
export const traits = {
  power: {name: '大力', stat: 'atk', bonus: 1, desc: '攻击 +1'},
  swift: {name: '灵活', stat: 'spd', bonus: 1, desc: '速度 +1'},
  sturdy: {name: '厚实', stat: 'hp', bonus: 3, desc: '体力 +3'}
}
export const petOrder = ['dog', 'cat', 'bunny', 'fox', 'parrot', 'penguin', 'unicorn']
export const petSpecies = {
  dog: '黑色小狗', cat: '小橘猫', bunny: '小白兔',
  fox: '小狐狸', parrot: '小鹦鹉', penguin: '小企鹅', unicorn: '彩虹独角兽'
}
export const petStats = {
  dog: [22, 6, 5], cat: [18, 6, 7], bunny: [18, 5, 8],
  fox: [20, 7, 6], parrot: [16, 6, 9], penguin: [22, 5, 4], unicorn: [20, 6, 7]
}
export const paperStats = {
  bunny: [20, 6, 6], fox: [22, 7, 6], panda: [24, 6, 5], whale: [26, 6, 5], dino: [26, 8, 5]
}

const isCritter = id => typeof id === 'string' && Object.hasOwn(wildCritters, id)
const orderedWild = ids => {
  const set = new Set(ids.filter(isCritter))
  return wildOrder.filter(id => set.has(id))
}
const clampWins = v => Math.min(brawlDailyLimit, Math.max(0, Math.trunc(v)))

export function newBrawlState(day = dayKey()) {
  return {version: 1, found: [], defeated: [], best: {}, daily: {date: day, wins: 0}}
}

export function normalizeBrawl(value, day = dayKey()) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return newBrawlState(day)
  const defeated = orderedWild(Array.isArray(value.defeated) ? value.defeated : [])
  const found = orderedWild([...(Array.isArray(value.found) ? value.found : []), ...defeated])
  const defeatedSet = new Set(defeated)
  const best = {}
  if (value.best && typeof value.best === 'object' && !Array.isArray(value.best)) {
    for (const id of wildOrder) {
      const stars = value.best[id]
      if (defeatedSet.has(id) && Number.isInteger(stars) && stars >= 1 && stars <= 3) best[id] = stars
    }
  }
  const raw = value.daily
  const daily = raw && typeof raw === 'object' && !Array.isArray(raw) && raw.date === day
    ? {date: day, wins: typeof raw.wins === 'number' && Number.isFinite(raw.wins) ? clampWins(raw.wins) : 0}
    : {date: day, wins: 0}
  return {version: 1, found, defeated, best, daily}
}

export function dailyWins(s, day = dayKey()) {
  const daily = s?.brawl?.daily
  if (!daily || daily.date !== day || typeof daily.wins !== 'number' || !Number.isFinite(daily.wins)) return 0
  return clampWins(daily.wins)
}

export function lootLeft(s, day = dayKey()) {
  return brawlDailyLimit - dailyWins(s, day)
}

export function shouldEncounter(rng = Math.random) {
  return rng() < encounter.chance
}

// The PK bubble only appears once the child is close, so the wild critter
// stays clearly visible right after it pops up.
export const cueRange = 1.4
export function wildCueNear(wild, pos) {
  if (!wild || !pos) return false
  return Math.hypot(pos.x - wild.x, pos.z - wild.z) <= cueRange + 1e-9
}

// Condense one round of duel events into stage cues for the battle show.
// Note: the quiz duel only ever emits counter / hit / crit / guard, and guard carries
// heal 0 since the spec dropped healing. The heal and miss channels stay here so this
// function remains a summariser over the event shape, not over one rules revision.
export function turnFx(events) {
  const blank = () => ({
    strike: false, crit: false, hitTaken: 0, critTaken: false,
    miss: false, guard: false, heal: 0, ko: false, counter: false, heavy: false
  })
  const fx = {ally: blank(), foe: blank()}
  if (!Array.isArray(events)) return fx
  for (const e of events) {
    if (!e || (e.side !== 'ally' && e.side !== 'foe')) continue
    const me = fx[e.side], other = fx[e.side === 'ally' ? 'foe' : 'ally']
    if (e.kind === 'guard') {
      me.guard = true
      me.heal += Math.max(0, Number(e.heal) || 0)
      continue
    }
    if (e.kind === 'counter') {
      me.counter = true
      continue
    }
    if (e.kind === 'miss') {
      me.miss = true
      continue
    }
    if (e.kind === 'hit' || e.kind === 'crit') {
      me.strike = true
      if (e.kind === 'crit') me.crit = true
      other.hitTaken += Math.max(0, Number(e.damage) || 0)
      if (e.kind === 'crit') other.critTaken = true
      if (e.heavy) other.heavy = true
      if (typeof e.hp === 'number' && e.hp <= 0) other.ko = true
    }
  }
  return fx
}

export function findWildSpawn(x, z, rng = Math.random) {
  for (let i = 0; i < 12; i++) {
    const angle = rng() * Math.PI * 2
    const distance = encounter.minDist + rng() * (encounter.maxDist - encounter.minDist)
    const u = x + Math.cos(angle) * distance
    const v = z + Math.sin(angle) * distance
    const zone = region(u, v)
    if (walkable(u, v) && wildHabitats[zone]?.length) return {x: u, z: v, zone}
  }
  return null
}

export function rollWild(rng = Math.random, zone = '') {
  const local = Object.hasOwn(wildHabitats, zone) ? wildHabitats[zone] : null
  const pool = local?.length ? local : wildOrder
  const species = pool[Math.min(pool.length - 1, Math.floor(rng() * pool.length))]
  const starRoll = rng()
  let stars = 1, acc = 0
  for (const [value, odds] of starOdds) {
    stars = value
    acc = Math.round((acc + odds) * 1e6) / 1e6
    if (starRoll < acc) break
  }
  const range = wildRanges[stars]
  const pick = key => {
    const [lo, hi] = range[key]
    return lo + Math.min(hi - lo, Math.floor(rng() * (hi - lo + 1)))
  }
  const hp = pick('hp'), atk = pick('atk'), spd = pick('spd')
  const trait = traitOrder[Math.min(traitOrder.length - 1, Math.floor(rng() * traitOrder.length))]
  const wild = {
    species, name: wildCritters[species].name, stars,
    trait, traitName: traits[trait].name, hp, atk, spd
  }
  wild[traits[trait].stat] += traits[trait].bonus
  return wild
}

function statLine(id, kind, key, name, species, icon, stats) {
  const [hp, atk, spd] = stats
  return {id, kind, key, name, species, icon, hp, atk, spd}
}

export function allyStats(s, id) {
  if (typeof id !== 'string') return null
  const parts = id.split(':')
  if (parts.length !== 2 || !parts[0] || !parts[1]) return null
  const [kind, key] = parts
  if (kind === 'pet') {
    if (!Object.hasOwn(petStats, key)) return null
    const friend = s?.friends?.[key]
    if (!friend) return null
    return statLine(id, 'pet', key, friend.name || petSpecies[key], petSpecies[key], key, petStats[key])
  }
  if (kind === 'paper') {
    if (!Object.hasOwn(paperStats, key) || !partners[key]) return null
    if (!Array.isArray(s?.paper?.folded) || !s.paper.folded.includes(key)) return null
    return statLine(id, 'paper', key, partners[key].name, partners[key].species, key, paperStats[key])
  }
  return null
}

export function availableAllies(s) {
  const list = []
  for (const id of petOrder) {
    const ally = allyStats(s, 'pet:' + id)
    if (ally) list.push(ally)
  }
  for (const id of partnerOrder) {
    const ally = allyStats(s, 'paper:' + id)
    if (ally) list.push(ally)
  }
  return list
}

export function defaultAlly(s) {
  const current = allyStats(s, 'pet:' + (s?.active ?? ''))
  return current ? current.id : availableAllies(s)[0]?.id || ''
}

// The quiz duel replaces the move menu with one question per round. The foe
// tells the child what it is about to do, so the label is part of the rules.
export const intentLabels = {wind: '普通', heavy: '猛攻！', harden: '缩壳！'}
const intentOrder = ['wind', 'heavy', 'harden']

export function foeIntent(battle, rng = Math.random) {
  const ratio = battle.foe.hp / battle.foe.maxHp
  const weights = ratio <= 0.35 ? {wind: 0.50, heavy: 0.42, harden: 0.08}
    : ratio <= 0.65 ? {wind: 0.52, heavy: 0.30, harden: 0.18}
      : {wind: 0.62, heavy: 0.22, harden: 0.16}
  const roll = rng()
  let acc = 0
  for (const intent of intentOrder) {
    acc += weights[intent]
    if (roll < acc) return intent
  }
  return 'harden'
}

// Thinking time grows with the difficulty the child picked and with how much
// faster their partner is, and shrinks when the foe winds up or is desperate.
const LIMIT_BASE = {plus: 10, '10': 10, '20': 12, '50': 14, '100': 16}

export function duelLimit(level, ally, foe, intent) {
  const base = LIMIT_BASE[level] ?? LIMIT_BASE['10']
  const enraged = foe.hp / foe.maxHp <= 0.35
  const seconds = base + (ally.spd - 5) * 0.6 - (foe.spd - 5) * 0.4
    + (intent === 'heavy' ? -2 : 0) + (enraged ? -1.5 : 0)
  return Math.round(Math.min(22, Math.max(6, seconds)) * 1000)
}

export function createBattle(ally, foe) {
  return {
    ally: {...ally, hp: ally.hp, maxHp: ally.hp},
    foe: {
      ...foe,
      name: foe.name || wildCritters[foe.species]?.name || '野生小动物',
      icon: foe.icon || foe.species,
      maxHp: foe.hp
    },
    turn: 1, over: false, winner: '', settled: false,
    intent: null, limitMs: 0, question: null
  }
}

// One quiz round: the foe winds up, the child gets a question and a window.
// The panel keeps the returned values on the battle so settling reads the
// same limit the bar was drawn with.
export function startRound(battle, level, rng = Math.random) {
  const intent = foeIntent(battle, rng)
  const limitMs = duelLimit(level, battle.ally, battle.foe, intent)
  const question = nextQuestion(level, battle.question, rng)
  battle.spent = false
  battle.intent = intent
  battle.limitMs = limitMs
  battle.question = question
  return {intent, limitMs, question}
}

const quizOutcomes = ['correct', 'wrong', 'timeout']

export function resolveQuiz(battle, {outcome, elapsedMs, rng = Math.random} = {}) {
  if (battle.over) return {ok: false, reason: 'over'}
  if (!quizOutcomes.includes(outcome)) return {ok: false, reason: 'outcome'}
  if (!Number.isFinite(elapsedMs) || elapsedMs < 0) return {ok: false, reason: 'elapsed'}
  if (!battle.intent || !battle.limitMs) return {ok: false, reason: 'round'}
  if (battle.spent) return {ok: false, reason: 'spent'}
  battle.spent = true
  const turn = battle.turn
  const intent = battle.intent
  const ally = battle.ally, foe = battle.foe
  const quick = Math.min(elapsedMs, battle.limitMs) <= battle.limitMs * 0.5
  const spread = () => Math.floor(rng() * 3) - 1
  const events = []
  let winner = ''
  if (outcome === 'correct') {
    events.push({
      side: 'foe', kind: 'counter', damage: 0, heal: 0, hp: foe.hp,
      text: `${ally.name}抢先打断${foe.name}`
    })
    const crit = rng() < (quick ? 0.18 : 0.10)
    let raw = ally.atk + spread()
    if (quick) raw += 2
    if (intent === 'harden') raw = Math.round(raw * 1.4)
    const damage = Math.max(1, crit ? Math.round(raw * 1.5) : raw)
    foe.hp = Math.max(0, foe.hp - damage)
    const label = intent === 'harden' ? `击破硬壳，造成 ${damage} 点伤害`
      : crit ? `的反击暴击，造成 ${damage} 点伤害`
        : quick ? `抢下先手，迅猛一击造成 ${damage} 点伤害`
          : `的反击命中，造成 ${damage} 点伤害`
    events.push({
      side: 'ally', kind: crit ? 'crit' : 'hit', damage, heal: 0, hp: foe.hp,
      text: `${ally.name}${label}${foe.hp <= 0 ? `，${foe.name}倒下了` : ''}`
    })
    if (foe.hp <= 0) winner = 'ally'
  } else if (intent === 'harden') {
    events.push({
      side: 'foe', kind: 'guard', damage: 0, heal: 0, hp: foe.hp,
      text: `${foe.name}缩成一团，这次没打到你`
    })
  } else {
    let raw = foe.atk + spread()
    const heavy = outcome === 'timeout'
    if (intent === 'heavy') raw = Math.round(raw * 1.35)
    if (heavy) raw = Math.round(raw * 1.3)
    const damage = Math.max(1, raw)
    ally.hp = Math.max(0, ally.hp - damage)
    events.push({
      side: 'foe', kind: 'hit', damage, heal: 0, hp: ally.hp, heavy,
      text: heavy ? `${foe.name}抓住机会重击，造成 ${damage} 点伤害`
        : `${foe.name}扑了过来，造成 ${damage} 点伤害`
    })
    if (ally.hp <= 0) winner = 'foe'
  }
  if (winner) {
    battle.over = true
    battle.winner = winner
  } else {
    battle.turn = turn + 1
  }
  return {ok: true, turn, intent, quick, events, over: battle.over, winner: battle.winner}
}

export function finishBattle(s, battle, rng = Math.random, day = dayKey()) {
  if (!battle.over) return {ok: false, reason: 'active'}
  if (battle.settled) return {ok: false, reason: 'settled'}
  s.brawl = s.brawl && typeof s.brawl === 'object' && !Array.isArray(s.brawl)
    ? normalizeBrawl(s.brawl, day)
    : newBrawlState(day)
  const b = s.brawl
  const win = battle.winner === 'ally'
  const species = battle.foe.species
  const name = battle.foe.name || wildCritters[species]?.name || '野生小动物'
  const stars = battle.foe.stars
  const foundNew = isCritter(species) && !b.found.includes(species)
  if (foundNew) b.found = orderedWild([...b.found, species])
  const defeatedBefore = b.defeated.includes(species)
  const prevBest = b.best[species] || 0
  let coins = 0, xp = 0, material = null, capped = false
  let defeatedNew = false, newBest = false
  if (win) {
    defeatedNew = isCritter(species) && !defeatedBefore
    if (defeatedNew) b.defeated = orderedWild([...b.defeated, species])
    newBest = stars > prevBest
    if (newBest) b.best[species] = stars
    if (b.daily.wins < brawlDailyLimit) {
      const loot = brawlLoot[stars] || brawlLoot[1]
      coins = awardMiniGame(s, day)
      xp = loot.xp
      b.daily.wins += 1
      material = rollCraftDrop(s, 'brawl', rng, day)
    } else {
      capped = true
    }
  }
  battle.settled = true
  return {
    ok: true, win, species, name, stars, coins, xp, material, capped,
    foundNew, defeatedNew, newBest, best: b.best[species] || 0,
    winsToday: b.daily.wins, left: brawlDailyLimit - b.daily.wins
  }
}
