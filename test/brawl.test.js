import test from 'node:test'
import assert from 'node:assert/strict'
import Module from 'node:module'
import {readFileSync} from 'node:fs'
import {
  wildOrder, wildCritters, wildZones, wildHabitats, zoneNames, encounter, brawlDailyLimit, brawlLoot,
  wildRanges, starOdds, traits, traitOrder, petOrder, petStats, petSpecies,
  paperStats, newBrawlState, normalizeBrawl, dailyWins, lootLeft,
  shouldEncounter, findWildSpawn, rollWild, allyStats, availableAllies, defaultAlly,
  createBattle, finishBattle, cueRange, wildCueNear, turnFx,
  foeIntent, duelLimit, intentLabels, startRound, resolveQuiz
} from '../src/brawl.js'
import {alignNeighbors} from '../src/atlas.js'
import {newGame, validate, today} from '../src/game.js'
import {dailyCoins, gamePrize} from '../src/gameRewards.js'
import {dropSources, partners} from '../src/paper.js'
import {walkable, region} from '../src/journey.js'

const DAY = '2026-1-5'
const seeded = seed => () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296)
const sequence = values => { let i = 0; return () => values[i++] }
const ally = (extra = {}) => ({
  id: 'pet:dog', kind: 'pet', key: 'dog', name: '豆豆', species: '黑色小狗', icon: 'dog',
  hp: 22, atk: 6, spd: 5, ...extra
})
const wild = (extra = {}) => ({
  species: 'hedgehog', name: '小刺猬', stars: 1, trait: 'power', traitName: '大力',
  hp: 18, atk: 5, spd: 4, ...extra
})
const fresh = (day = DAY) => {
  const s = newGame()
  s.coins = 100
  s.daily.date = day
  s.bag = {}
  s.paper = { version: 1, progress: {}, folded: [], unlocked: ['bunny'], active: '', daily: { date: day, drops: 0 } }
  s.brawl = { version: 1, found: [], defeated: [], best: {}, daily: { date: day, wins: 0 } }
  return s
}
const battleOne = (winner = 'ally', stars = 1, species = 'hedgehog') => {
  const b = createBattle(ally(), wild({ species, name: wildCritters[species].name, stars }))
  b.over = true
  b.winner = winner
  return b
}
// Two dials stand in for the child: how often they answer right, and what share of
// the round limit they burn when they do (the design doc states its targets as a
// fraction of the limit, so the sim does too). `b.turn` never increments on the
// knockout round, so the sim counts the rounds it played itself.
const simulate = ({accuracy, spendFrac, seed, level = '10', rounds = 400}) => {
  const rng = seeded(seed)
  let wins = 0, turns = 0
  for (let n = 0; n < rounds; n++) {
    const b = createBattle(ally(), rollWild(rng))
    let played = 0
    while (!b.over && played < 24) {
      startRound(b, level, rng)
      const outcome = rng() < accuracy ? 'correct' : (rng() < .55 ? 'wrong' : 'timeout')
      const elapsedMs = outcome === 'correct' ? Math.round(b.limitMs * spendFrac) : b.limitMs
      resolveQuiz(b, {outcome, elapsedMs, rng})
      played++
    }
    assert.ok(b.over, 'a duel must end within 24 rounds')
    turns += played
    if (b.winner === 'ally') wins++
  }
  return {rate: wins / rounds, avgTurns: turns / rounds}
}

// Load the stage panel for real, skipping Vite's stylesheet loader.
async function loadUI() {
  function load(url, context, next) {
    return url.endsWith('.css') ? {format: 'module', source: '', shortCircuit: true} : next(url, context)
  }
  const hook = Module.registerHooks?.({load})
  if (!hook) Module.register('data:text/javascript,' + encodeURIComponent('export ' + load))
  const m = await import('../src/brawlUI.js')
  hook?.deregister()
  return m.brawlPanel
}

test('brawl catalog covers wild critters, traits, loot and the shared drop source', () => {
  assert.deepEqual(wildOrder, ['hedgehog', 'squirrel', 'raccoon', 'boar', 'deer', 'crab', 'gull', 'octopus', 'frog', 'owl'])
  assert.deepEqual(wildOrder.map(id => wildCritters[id].name), [
    '小刺猬', '小松鼠', '小浣熊', '小野猪', '小鹿', '小螃蟹', '小海鸥', '小章鱼', '小青蛙', '小猫头鹰'
  ])
  assert.deepEqual(wildZones, ['woods', 'beach', 'cove', 'harbor', 'shipyard', 'mist', 'garden', 'pool'])
  assert.deepEqual(wildHabitats, {
    woods: ['squirrel', 'hedgehog', 'boar', 'deer', 'owl'],
    beach: ['crab', 'gull'],
    cove: ['octopus', 'crab'],
    harbor: ['gull', 'raccoon'],
    shipyard: ['raccoon', 'gull'],
    mist: ['deer', 'boar', 'owl'],
    garden: ['hedgehog', 'squirrel', 'frog', 'boar'],
    pool: ['frog', 'hedgehog']
  })
  assert.deepEqual(zoneNames, {
    woods: '森林', beach: '沙滩', cove: '礁石', harbor: '码头',
    shipyard: '船坞', mist: '雾桥', garden: '菜园', pool: '泳池'
  })
  for (const id of wildOrder) assert.ok(wildCritters[id].meet.endsWith('！'), id + ' has a meet line')
  assert.equal(brawlDailyLimit, 5)
  assert.deepEqual(brawlLoot, { 1: { coins: 10, xp: 5 }, 2: { coins: 10, xp: 8 }, 3: { coins: 10, xp: 12 } })
  assert.equal(dropSources.brawl, 0.55)
  assert.deepEqual(traitOrder, ['power', 'swift', 'sturdy'])
  assert.deepEqual(Object.fromEntries(traitOrder.map(k => [k, traits[k].stat + traits[k].bonus])), {
    power: 'atk1', swift: 'spd1', sturdy: 'hp3'
  })
  assert.equal(encounter.chance, 0.3)
  assert.equal(encounter.every, 3000)
  assert.equal(encounter.idleEvery, 8000)
  assert.equal(encounter.cooldown, 10000)
  assert.equal(encounter.stay, 20000)
  assert.equal(encounter.minDist, 1.5)
  assert.equal(encounter.maxDist, 2.6)
  assert.ok(Math.abs(starOdds.reduce((sum, [, p]) => sum + p, 0) - 1) < 1e-9)
})

test('the duel exposes intent labels and no longer exports the move menu', async () => {
  const mod = await import('../src/brawl.js')
  for (const gone of ['moves', 'moveOrder', 'takeTurn', 'foeMove', 'foeWeights'])
    assert.equal(gone in mod, false, gone + ' must not survive the quiz duel')
  assert.deepEqual(intentLabels, {wind: '普通', heavy: '猛攻！', harden: '缩壳！'})
})

test('each habitat only hosts critters that make sense there', () => {
  const known = new Set(wildOrder)
  const homes = new Map(wildOrder.map(id => [id, []]))
  for (const [zone, list] of Object.entries(wildHabitats)) {
    assert.ok(wildZones.includes(zone), zone + ' is a wild zone')
    assert.ok(zoneNames[zone]?.length > 0, zone + ' has a name')
    assert.ok(list.length > 0, zone + ' hosts critters')
    for (const id of list) {
      assert.ok(known.has(id), zone + ' lists unknown ' + id)
      homes.get(id).push(zone)
    }
  }
  for (const id of wildOrder) assert.ok(homes.get(id).length > 0, id + ' lives somewhere')
  assert.deepEqual(wildHabitats.beach, ['crab', 'gull'])
  for (const land of ['deer', 'boar', 'owl', 'squirrel', 'raccoon']) {
    assert.ok(!wildHabitats.beach.includes(land), land + ' does not live on the beach')
  }
  assert.ok(!wildHabitats.woods.includes('crab') && !wildHabitats.woods.includes('octopus'))
  assert.ok(wildHabitats.woods.includes('deer') && wildHabitats.woods.includes('owl'))
  assert.ok(wildHabitats.cove.includes('octopus'))
  assert.ok(wildHabitats.garden.includes('frog') && wildHabitats.pool.includes('frog'))
  assert.ok(wildHabitats.harbor.includes('gull') && wildHabitats.shipyard.includes('raccoon'))
})

test('newBrawlState starts empty and normalizeBrawl repairs corrupt saves', () => {
  assert.deepEqual(newBrawlState(DAY), {
    version: 1, found: [], defeated: [], best: {}, daily: { date: DAY, wins: 0 }
  })
  for (const bad of [undefined, null, 'oops', 3, []]) {
    assert.deepEqual(normalizeBrawl(bad, DAY), newBrawlState(DAY))
  }
  const repaired = normalizeBrawl({
    version: 99,
    found: ['deer', 'nope', 'deer', 'hedgehog'],
    defeated: ['boar', 'deer', 'boar', 'nope'],
    best: { boar: 3, deer: 2, hedgehog: 3, squirrel: 2, nope: 1, raccoon: 4 },
    daily: { date: DAY, wins: 99 }
  }, DAY)
  assert.deepEqual(repaired, {
    version: 1,
    found: ['hedgehog', 'boar', 'deer'],
    defeated: ['boar', 'deer'],
    best: { boar: 3, deer: 2 },
    daily: { date: DAY, wins: 5 }
  })
  const kept = normalizeBrawl({
    found: ['deer', 'hedgehog'], defeated: ['deer'], best: { deer: 2, hedgehog: 3 },
    daily: { date: DAY, wins: 3 }
  }, DAY)
  assert.deepEqual(kept.found, ['hedgehog', 'deer'])
  assert.deepEqual(kept.defeated, ['deer'])
  assert.deepEqual(kept.best, { deer: 2 })
  assert.deepEqual(kept.daily, { date: DAY, wins: 3 })
  assert.deepEqual(normalizeBrawl({ daily: { date: '2026-1-4', wins: 5 } }, DAY).daily, { date: DAY, wins: 0 })
  assert.deepEqual(normalizeBrawl({ daily: { date: DAY, wins: -2 } }, DAY).daily, { date: DAY, wins: 0 })
  assert.deepEqual(normalizeBrawl({ daily: { date: DAY, wins: 2.9 } }, DAY).daily, { date: DAY, wins: 2 })
  assert.deepEqual(normalizeBrawl({ daily: { date: DAY, wins: '3' } }, DAY).daily, { date: DAY, wins: 0 })
  assert.deepEqual(normalizeBrawl({ daily: 'bad' }, DAY).daily, { date: DAY, wins: 0 })
  assert.deepEqual(normalizeBrawl({ found: 'hedgehog', defeated: { a: 1 }, best: [] }, DAY), newBrawlState(DAY))
})

test('dailyWins and lootLeft clamp today\'s count', () => {
  const s = { brawl: { daily: { date: DAY, wins: 2 } } }
  assert.equal(dailyWins(s, DAY), 2)
  assert.equal(lootLeft(s, DAY), 3)
  assert.equal(dailyWins(s, '2026-1-6'), 0)
  assert.equal(lootLeft(s, '2026-1-6'), 5)
  assert.equal(dailyWins({}, DAY), 0)
  assert.equal(dailyWins({ brawl: { daily: { date: DAY, wins: 9 } } }, DAY), 5)
  assert.equal(dailyWins({ brawl: { daily: { date: DAY, wins: -1 } } }, DAY), 0)
})

test('available allies list owned pets then folded paper partners with unique ids', () => {
  const s = newGame()
  assert.deepEqual(availableAllies(s).map(a => a.id), ['pet:dog'])
  assert.deepEqual(allyStats(s, 'pet:dog'), {
    id: 'pet:dog', kind: 'pet', key: 'dog', name: '豆豆', species: '黑色小狗', icon: 'dog', hp: 22, atk: 6, spd: 5
  })
  assert.equal(defaultAlly(s), 'pet:dog')
  assert.equal(allyStats(s, 'pet:bunny'), null)
  assert.equal(allyStats(s, 'paper:bunny'), null)
  assert.equal(allyStats(s, 'nope'), null)
  assert.equal(allyStats(s, 'pet:dog:extra'), null)
  assert.equal(allyStats(s, 'paper:dog'), null)
  s.active = 'cat'
  s.friends.cat = { ...s.friends.dog, name: '橘子' }
  s.paper.folded = ['dino', 'bunny']
  s.paper.unlocked = ['bunny', 'fox', 'panda', 'whale', 'dino']
  assert.deepEqual(availableAllies(s).map(a => a.id), ['pet:dog', 'pet:cat', 'paper:bunny', 'paper:dino'])
  assert.equal(allyStats(s, 'pet:cat').name, '橘子')
  assert.deepEqual(allyStats(s, 'paper:bunny'), {
    id: 'paper:bunny', kind: 'paper', key: 'bunny', name: partners.bunny.name,
    species: partners.bunny.species, icon: 'bunny', hp: 20, atk: 6, spd: 6
  })
  const dino = allyStats(s, 'paper:dino')
  assert.deepEqual([dino.hp, dino.atk, dino.spd], [26, 8, 5])
  assert.equal(defaultAlly(s), 'pet:cat')
  assert.equal(allyStats(s, 'paper:panda'), null)
  s.active = 'fox'
  assert.equal(defaultAlly(s), 'pet:dog')
  assert.deepEqual(Object.fromEntries(petOrder.map(id => [id, petStats[id]])), {
    dog: [22, 6, 5], cat: [18, 6, 7], bunny: [18, 5, 8],
    fox: [20, 7, 6], parrot: [16, 6, 9], penguin: [22, 5, 4], unicorn: [20, 6, 7]
  })
  assert.deepEqual(paperStats, { bunny: [20, 6, 6], fox: [22, 7, 6], panda: [24, 6, 5], whale: [26, 6, 5], dino: [26, 8, 5] })
  assert.equal(petSpecies.dog, '黑色小狗')
})

test('rollWild follows the rng order and applies star ranges and traits', () => {
  assert.deepEqual(rollWild(sequence([0, 0, 0, 0, 0, 0])), {
    species: 'hedgehog', name: '小刺猬', stars: 1, trait: 'power', traitName: '大力', hp: 16, atk: 5, spd: 4
  })
  assert.deepEqual(rollWild(sequence([.99, .99, .99, .99, .99, .5]), 'woods'), {
    species: 'owl', name: '小猫头鹰', stars: 3, trait: 'swift', traitName: '灵活', hp: 28, atk: 7, spd: 9
  })
  assert.equal(rollWild(sequence([.99, 0, 0, 0, 0, 0]), 'plaza').species, 'owl')
  for (const zone of wildZones) {
    const zoneRng = seeded(53)
    for (let i = 0; i < 120; i++) {
      const w = rollWild(zoneRng, zone)
      assert.ok(wildHabitats[zone].includes(w.species), zone + ' rolled ' + w.species)
    }
  }
  assert.equal(rollWild(sequence([0, .549, 0, 0, 0, .99])).stars, 1)
  assert.equal(rollWild(sequence([0, .55, 0, 0, 0, .99])).stars, 2)
  assert.equal(rollWild(sequence([0, .869, 0, 0, 0, .99])).stars, 2)
  assert.equal(rollWild(sequence([0, .87, 0, 0, 0, .99])).stars, 3)
  const sturdy = rollWild(sequence([0, 0, 0, 0, 0, .7]))
  assert.deepEqual([sturdy.trait, sturdy.hp, sturdy.atk, sturdy.spd], ['sturdy', 19, 4, 4])
  const rng = seeded(91), counts = { 1: 0, 2: 0, 3: 0 }, seen = new Set()
  for (let i = 0; i < 3000; i++) {
    const w = rollWild(rng)
    counts[w.stars]++
    seen.add(w.species)
    assert.equal(w.name, wildCritters[w.species].name)
    assert.equal(w.traitName, traits[w.trait].name)
    const base = { hp: w.hp, atk: w.atk, spd: w.spd }
    base[traits[w.trait].stat] -= traits[w.trait].bonus
    for (const key of ['hp', 'atk', 'spd']) {
      const [lo, hi] = wildRanges[w.stars][key]
      assert.ok(base[key] >= lo && base[key] <= hi, key + ' out of range: ' + w[key])
    }
  }
  assert.equal(seen.size, 10)
  assert.ok(Math.abs(counts[1] / 3000 - .55) < .04)
  assert.ok(Math.abs(counts[2] / 3000 - .32) < .04)
  assert.ok(Math.abs(counts[3] / 3000 - .13) < .04)
})

test('findWildSpawn picks walkable wild ground near the player and encounter uses 30%', () => {
  const rng = seeded(17)
  let found = 0
  for (let i = 0; i < 80; i++) {
    const spot = findWildSpawn(10.36, 4.76, rng)
    if (!spot) continue
    found++
    assert.ok(walkable(spot.x, spot.z))
    assert.equal(spot.zone, region(spot.x, spot.z))
    assert.ok(wildHabitats[spot.zone]?.length > 0)
    const d = Math.hypot(spot.x - 10.36, spot.z - 4.76)
    assert.ok(d >= 1.5 && d <= 2.6, 'distance ' + d)
  }
  assert.ok(found >= 70, 'found ' + found)
  assert.equal(findWildSpawn(-1, 1, seeded(3)), null)
  assert.equal(findWildSpawn(-1, 1, () => 0), null)
  assert.equal(shouldEncounter(() => .299), true)
  assert.equal(shouldEncounter(() => .3), false)
})

test('findWildSpawn reports the zone so garden, pool and bridge critters fit the place', () => {
  for (const [x, z, zone] of [[10, -8, 'garden'], [2, -36, 'pool'], [-28, -12, 'woods'], [8, 6, 'beach'], [-30, -14, 'mist']]) {
    const rng = seeded(23)
    let spot = null
    for (let i = 0; i < 80 && !spot; i++) spot = findWildSpawn(x, z, rng)
    assert.ok(spot, 'spawn near ' + zone)
    assert.equal(spot.zone, zone)
    assert.equal(region(spot.x, spot.z), zone)
    assert.ok(walkable(spot.x, spot.z))
    const pick = seeded(7)
    for (let i = 0; i < 25; i++) {
      const w = rollWild(pick, spot.zone)
      assert.ok(wildHabitats[zone].includes(w.species), zone + ' rolled ' + w.species)
    }
  }
})

test('createBattle starts both fighters at full health without mutating inputs', () => {
  const a = ally(), w = wild()
  const b = createBattle(a, w)
  assert.equal(b.turn, 1)
  assert.equal(b.over, false)
  assert.equal(b.winner, '')
  assert.equal(b.settled, false)
  assert.equal(b.ally.hp, 22)
  assert.equal(b.ally.maxHp, 22)
  assert.equal(b.ally.guarding, undefined, 'the guard field retires with the move menu')
  assert.equal(b.foe.hp, 18)
  assert.equal(b.foe.maxHp, 18)
  assert.equal(b.foe.guarding, undefined)
  assert.equal(b.foe.name, '小刺猬')
  assert.equal(b.foe.stars, 1)
  b.ally.hp = 5
  b.foe.hp = 2
  assert.equal(a.hp, 22)
  assert.equal(w.hp, 18)
})

test('the faster critter does not decide the round any more — the answer does', () => {
  const slow = createBattle(ally({spd: 3}), wild({atk: 5, hp: 18, maxHp: 18}))
  Object.assign(slow, {intent: 'wind', limitMs: 10000})
  resolveQuiz(slow, {outcome: 'correct', elapsedMs: 500, rng: sequence([.9, .5])})
  assert.equal(slow.ally.hp, 22, 'a correct answer is never answered back, even when slower')
  assert.equal(slow.foe.hp, 10)
})

test('speed buys thinking time rather than a strike order', () => {
  const quick = duelLimit('20', {spd: 9}, {spd: 4, hp: 18, maxHp: 18}, 'wind')
  const lazy = duelLimit('20', {spd: 4}, {spd: 8, hp: 18, maxHp: 18}, 'wind')
  assert.ok(quick - lazy >= 4000, 'fast ally vs fast foe is worth four extra seconds')
})

test('the shell-up intent is the only round the foe declines to swing', () => {
  const b = createBattle(ally(), wild({atk: 5, hp: 18, maxHp: 18}))
  Object.assign(b, {intent: 'harden', limitMs: 10000})
  resolveQuiz(b, {outcome: 'timeout', elapsedMs: 10000, rng: sequence([.5])})
  assert.equal(b.ally.hp, 22)
  assert.equal(b.turn, 2, 'the round still advances')
})

test('finishBattle rejects unfinished or settled battles', () => {
  const s = fresh()
  const live = createBattle(ally(), wild())
  assert.deepEqual(finishBattle(s, live, () => 0, DAY), { ok: false, reason: 'active' })
  assert.equal(s.coins, 100)
  const b = battleOne()
  const first = finishBattle(s, b, sequence([0, 0]), DAY)
  assert.equal(first.ok, true)
  const coins = s.coins, drops = s.paper.daily.drops
  assert.deepEqual(finishBattle(s, b, sequence([0, 0]), DAY), { ok: false, reason: 'settled' })
  assert.equal(s.coins, coins)
  assert.equal(s.paper.daily.drops, drops)
})

test('winning awards loot, records the dex and stops paying at the shared cap', () => {
  // Two ceilings meet here: brawlDailyLimit wins a day, and the shared mini-game
  // coin allowance every mini-game draws from. The island's allowance is smaller
  // than five wins would pay (40 vs 5x10), so the coin cap is what stops the
  // payout first and the win cap only limits the record. Both are asserted
  // against the constants so changing the economy cannot silently pass.
  const paidWins = Math.min(brawlDailyLimit, Math.floor(dailyCoins / gamePrize))
  const s = fresh()
  const r = finishBattle(s, battleOne('ally', 1), sequence([0, 0]), DAY)
  assert.deepEqual(r, {
    ok: true, win: true, species: 'hedgehog', name: '小刺猬', stars: 1,
    coins: gamePrize, xp: 5, material: { item: 'paper', n: 1 }, capped: false,
    foundNew: true, defeatedNew: true, newBest: true, best: 1,
    winsToday: 1, left: brawlDailyLimit - 1
  })
  assert.equal(s.coins, 100 + gamePrize)
  assert.equal(s.bag.paper, 1)
  assert.equal(s.paper.daily.drops, 1)
  assert.deepEqual(s.brawl.found, ['hedgehog'])
  assert.deepEqual(s.brawl.defeated, ['hedgehog'])
  assert.deepEqual(s.brawl.best, { hedgehog: 1 })
  assert.deepEqual(s.brawl.daily, { date: DAY, wins: 1 })
  for (let i = 1; i < brawlDailyLimit; i++) {
    const w = finishBattle(s, battleOne('ally', 2), sequence([0, 0]), DAY)
    const paid = i < paidWins
    assert.equal(w.coins, paid ? gamePrize : 0, 'win ' + (i + 1) + ' payout follows the coin cap')
    // Experience is not money: a win still teaches the pet something after the
    // shared coin allowance runs out, and only the win cap stops the loot.
    assert.equal(w.xp, 8, 'a win past the coin cap still earns xp')
    assert.equal(w.capped, false, 'the win cap has not been reached yet')
    assert.equal(w.foundNew, false)
    assert.equal(w.defeatedNew, false)
    assert.equal(w.newBest, i === 1)
  }
  assert.equal(s.brawl.daily.wins, brawlDailyLimit)
  assert.equal(s.brawl.best.hedgehog, 2)
  assert.equal(s.daily.games, paidWins * gamePrize, 'the shared allowance never overshoots')
  const before = structuredClone(s)
  const sixth = finishBattle(s, battleOne('ally', 3), sequence([0, 0]), DAY)
  assert.deepEqual(sixth, {
    ok: true, win: true, species: 'hedgehog', name: '小刺猬', stars: 3,
    coins: 0, xp: 0, material: null, capped: true,
    foundNew: false, defeatedNew: false, newBest: true, best: 3,
    winsToday: brawlDailyLimit, left: 0
  })
  assert.equal(s.coins, before.coins)
  assert.equal(s.bag.paper, before.bag.paper)
  assert.deepEqual(s.paper.daily, before.paper.daily)
  assert.deepEqual(s.brawl.daily, before.brawl.daily)
  const nextDay = finishBattle(s, battleOne('ally', 1), sequence([0, 0]), '2026-1-6')
  assert.equal(nextDay.coins, gamePrize)
  assert.equal(nextDay.winsToday, 1)
  assert.equal(nextDay.left, brawlDailyLimit - 1)
  assert.equal(nextDay.newBest, false)
  assert.equal(nextDay.best, 3)
  assert.deepEqual(s.brawl.daily, { date: '2026-1-6', wins: 1 })
})

test('losing records only the encounter and never takes anything away', () => {
  const s = fresh()
  s.bag = { paper: 2, sticker: 1, apple: 3 }
  s.paper.daily.drops = 2
  s.brawl.daily.wins = 3
  s.friends.dog = { ...s.friends.dog, fullness: 55, moodUntil: 123456 }
  const before = structuredClone(s)
  const r = finishBattle(s, battleOne('foe', 2, 'boar'), sequence([0, 0]), DAY)
  assert.deepEqual(r, {
    ok: true, win: false, species: 'boar', name: '小野猪', stars: 2,
    coins: 0, xp: 0, material: null, capped: false,
    foundNew: true, defeatedNew: false, newBest: false, best: 0,
    winsToday: 3, left: 2
  })
  assert.equal(s.coins, before.coins)
  assert.deepEqual(s.bag, before.bag)
  assert.deepEqual(s.paper.daily, before.paper.daily)
  assert.deepEqual(s.friends, before.friends)
  assert.deepEqual(s.brawl.found, ['boar'])
  assert.deepEqual(s.brawl.defeated, [])
  assert.deepEqual(s.brawl.best, {})
  assert.deepEqual(s.brawl.daily, before.brawl.daily)
})

test('brawl materials share paper\'s drop cap and missing brawl state is created lazily', () => {
  const s = fresh()
  s.paper.daily.drops = 6
  const r = finishBattle(s, battleOne('ally', 3), () => 0, DAY)
  assert.equal(r.coins, 10)
  assert.equal(r.xp, 12)
  assert.equal(r.material, null)
  assert.equal(r.capped, false)
  assert.equal(s.bag.paper, undefined)
  assert.equal(s.paper.daily.drops, 6)
  assert.equal(s.brawl.daily.wins, 1)
  const s2 = fresh()
  const r2 = finishBattle(s2, battleOne('ally', 2), () => .55, DAY)
  assert.equal(r2.material, null)
  assert.equal(r2.coins, 10)
  const old = fresh()
  delete old.brawl
  const r3 = finishBattle(old, battleOne('ally', 1), () => .99, DAY)
  assert.equal(r3.coins, 10)
  assert.equal(r3.material, null)
  assert.deepEqual(old.brawl.found, ['hedgehog'])
  assert.deepEqual(old.brawl.daily, { date: DAY, wins: 1 })
})

test('game saves keep brawl data and repair legacy or corrupt brawl fields', () => {
  const s = newGame()
  assert.deepEqual(s.brawl, newBrawlState(today()))
  s.brawl = {
    version: 1, found: ['hedgehog', 'deer'], defeated: ['deer'], best: { deer: 2 },
    daily: { date: today(), wins: 3 }
  }
  const back = validate(JSON.parse(JSON.stringify(s)))
  assert.deepEqual(back.brawl, s.brawl)
  const legacy = newGame()
  delete legacy.brawl
  legacy.bag = { apple: 1 }
  assert.deepEqual(validate(legacy).brawl, newBrawlState(today()))
  legacy.brawl = 'broken'
  assert.equal(validate(legacy).brawl.version, 1)
  const stale = newGame()
  stale.brawl = {
    version: 1, found: ['boar'], defeated: ['boar'], best: { boar: 3 },
    daily: { date: '2026-1-4', wins: 5 }, junk: true
  }
  stale.extra = 1
  const fixed = validate(stale)
  assert.deepEqual(fixed.brawl, {
    version: 1, found: ['boar'], defeated: ['boar'], best: { boar: 3 }, daily: { date: today(), wins: 0 }
  })
  assert.equal(Object.hasOwn(fixed, 'extra'), false)
  assert.equal(Object.hasOwn(fixed.brawl, 'junk'), false)
})

test('quiz duels stay winnable but not free across the seeded roster', () => {
  assert.equal(simulate({accuracy: 0, spendFrac: .2, seed: 7}).rate, 0, 'never answering means losing every time')
  const flawless = simulate({accuracy: 1, spendFrac: .2, seed: 11})
  assert.equal(flawless.rate, 1, 'answering fast always wins')
  assert.ok(flawless.avgTurns >= 2.5 && flawless.avgTurns <= 7,
    'fast play ends in 2.5–7 rounds: ' + flawless.avgTurns)
  const good = simulate({accuracy: .75, spendFrac: .55, seed: 20261217})
  assert.ok(good.rate >= .7, 'a 75% player should win most duels: ' + good.rate)
  const shaky = simulate({accuracy: .55, spendFrac: .55, seed: 424242})
  assert.ok(shaky.rate >= .45 && shaky.rate <= .78,
    'a 55% player still loses a good third of duels, so a retry is worth it: ' + shaky.rate)
  assert.ok(good.rate - shaky.rate >= .15,
    'accuracy has to pay: ' + shaky.rate + ' at 55% vs ' + good.rate + ' at 75%')
  assert.ok(shaky.avgTurns >= 4 && shaky.avgTurns <= 7,
    'real play lasts the 4–7 rounds the design doc asks for: ' + shaky.avgTurns)
})

test('the PK cue waits until the child walks close to the wild critter', () => {
  assert.equal(cueRange, 1.4)
  assert.ok(cueRange < encounter.minDist, 'spawns never start inside cue range')
  const spot = {x: 3, z: -2}
  assert.equal(wildCueNear(spot, {x: 3, z: -2}), true)
  assert.equal(wildCueNear(spot, {x: 3 + 1.4, z: -2}), true)
  assert.equal(wildCueNear(spot, {x: 3, z: -2 - 1.4}), true)
  assert.equal(wildCueNear(spot, {x: 3 + 1.41, z: -2}), false)
  assert.equal(wildCueNear(spot, {x: 3 + 1, z: -2 + 1}), false)
  assert.equal(wildCueNear(null, {x: 0, z: 0}), false)
  assert.equal(wildCueNear(spot, null), false)
})

test('turnFx summarizes a round of events into per-side stage cues', () => {
  const blank = () => ({strike: false, crit: false, hitTaken: 0, critTaken: false, miss: false, guard: false, heal: 0, ko: false, counter: false, heavy: false})
  assert.deepEqual(turnFx([]), {ally: blank(), foe: blank()})
  assert.deepEqual(turnFx(undefined), {ally: blank(), foe: blank()})
  assert.deepEqual(turnFx([null, {side: 'nope', kind: 'hit', damage: 5}]), {ally: blank(), foe: blank()})

  const trade = turnFx([
    {side: 'ally', kind: 'hit', damage: 6, heal: 0, hp: 24},
    {side: 'foe', kind: 'hit', damage: 5, heal: 0, hp: 17}
  ])
  assert.deepEqual(trade, {
    ally: {...blank(), strike: true, hitTaken: 5},
    foe: {...blank(), strike: true, hitTaken: 6}
  })

  const finisher = turnFx([
    {side: 'ally', kind: 'crit', damage: 8, heal: 0, hp: 0}
  ])
  assert.deepEqual(finisher, {
    ally: {...blank(), strike: true, crit: true},
    foe: {...blank(), hitTaken: 8, critTaken: true, ko: true}
  })

  const guarded = turnFx([
    {side: 'ally', kind: 'guard', damage: 0, heal: 2, hp: 22},
    {side: 'foe', kind: 'hit', damage: 3, heal: 0, hp: 19}
  ])
  assert.deepEqual(guarded, {
    ally: {...blank(), hitTaken: 3, guard: true, heal: 2},
    foe: {...blank(), strike: true}
  })

  const whiff = turnFx([{side: 'foe', kind: 'miss', damage: 0, heal: 0, hp: 22}])
  assert.deepEqual(whiff, {ally: blank(), foe: {...blank(), miss: true}})

  const stacked = turnFx([
    {side: 'foe', kind: 'hit', damage: 3, hp: 19},
    {side: 'foe', kind: 'hit', damage: 4, hp: 15}
  ])
  assert.equal(stacked.ally.hitTaken, 7)
  assert.equal(stacked.foe.strike, true)
})

test('the wild PK cue floats above the critter head without covering it', () => {
  const cue = {style: {}, hidden: true}
  const land = {querySelector: selector => selector === '.roaming-wild' ? cue : {style: {}}}
  const project = (x, y, z) => [x * 10, 100 - y * 10]
  const pos = {x: 0, z: 0}
  alignNeighbors(land, project, pos, null, null)
  assert.equal(cue.hidden, true)
  alignNeighbors(land, project, pos, null, {x: 5, z: 2, top: 1.2})
  assert.equal(cue.hidden, false)
  assert.equal(cue.style.cssText, 'left:50px;top:61px')
  const topY = project(5, 1.2, 2)[1]
  const cueY = Number(/top:(-?\d+(?:\.\d+)?)px/.exec(cue.style.cssText)[1])
  assert.equal(topY - cueY, 27, 'bubble centre sits above the critter top')
    alignNeighbors(land, project, pos, null, {x: -3, z: 4})
  assert.equal(cue.style.cssText, 'left:-30px;top:' + (project(-3, 1.2, 4)[1] - 27) + 'px')
})

test('a side that is hurt and whiffs shows both floats side by side', async () => {
  // A layout test for the float stacker: the quiz duel itself never mixes a hit with a
  // whiff on one side, but the renderer must still keep two floats from printing on top
  // of each other.
  const brawlPanel = await loadUI()
  const foe = wild({species: 'raccoon', name: wildCritters.raccoon.name})
  const battle = createBattle(ally(), foe)
  battle.ally.hp = 17
  battle.foe.hp = 10
  battle.turn = 2
  const last = {
    ok: true, turn: 1, intent: 'wind', over: false, winner: '',
    events: [
      {side: 'foe', kind: 'hit', damage: 5, heal: 0, hp: 17, text: '小浣熊扑了过来，造成 5 点伤害'},
      {side: 'ally', kind: 'miss', damage: 0, heal: 0, hp: 10, text: '豆豆反击扑空了'}
    ]
  }
  const html = brawlPanel(fresh(), {stage: 'fight', wild: {...foe, traitName: '灵活'}, battle, last, busy: false}).html
  const side = /<div class="brawl-side ally[^"]*">([\s\S]*?)<div class="brawl-plate">/.exec(html)
  assert.ok(side, 'ally side renders')
  const floats = [...side[1].matchAll(/class="brawl-float ([^"]+)"[^>]*style="([^"]*)"/g)].map(m => ({cls: m[1], style: m[2]}))
  const hit = floats.find(x => x.cls.includes('hit'))
  const miss = floats.find(x => x.cls.includes('miss'))
  assert.ok(hit && miss, 'both floats render')
  const fx = x => {
    const m = /--fx:(-?\d+)px/.exec(x.style)
    return m ? Number(m[1]) : 0
  }
  assert.notEqual(fx(hit), fx(miss), 'hurt and whiff floats do not overlap')
})

test('dex cards show where each critter lives and count every species', async () => {
  const brawlPanel = await loadUI()
  const view = brawlPanel(fresh(), {stage: 'dex'})
  const homes = [...view.html.matchAll(/<span class="brawl-dex-home">([^<]+)<\/span>/g)].map(m => m[1])
  assert.deepEqual(homes, wildOrder.map(id =>
    wildZones.filter(z => wildHabitats[z].includes(id)).map(z => zoneNames[z]).join('·')
  ))
  assert.equal(homes[0], '森林·菜园·泳池')
  assert.ok(!view.html.includes('小螃蟹'), 'locked cards keep names hidden')
  assert.ok(!view.html.includes('五种') && !view.read.includes('五种'))
  assert.ok(view.read.includes(String(wildOrder.length)))
  const done = fresh()
  done.brawl.found = [...wildOrder]
  done.brawl.defeated = [...wildOrder]
  const finished = brawlPanel(done, {stage: 'dex'})
  assert.ok(finished.read.includes('全部 ' + wildOrder.length + ' 种'), finished.read)
  assert.ok(!finished.read.includes('五种'))
})

test('foeIntent picks wind, heavy or harden from the foe health bracket', () => {
  const b = createBattle(ally(), wild({hp: 18}))
  assert.equal(b.foe.maxHp, 18)
  assert.equal(foeIntent(b, () => .619), 'wind')
  assert.equal(foeIntent(b, () => .621), 'heavy')
  assert.equal(foeIntent(b, () => .841), 'harden')
  b.foe.hp = 11                                  // ratio .61 → 中档
  assert.equal(foeIntent(b, () => .519), 'wind')
  assert.equal(foeIntent(b, () => .521), 'heavy')
  assert.equal(foeIntent(b, () => .821), 'harden')
  b.foe.hp = 6                                   // ratio .33 → 低档，缩壳变少、猛攻变多
  assert.equal(foeIntent(b, () => .499), 'wind')
  assert.equal(foeIntent(b, () => .501), 'heavy')
  assert.equal(foeIntent(b, () => .921), 'harden')
})

test('duelLimit scales with difficulty and both fighters, and floors at 6s', () => {
  const mid = {spd: 5}, foe = (extra = {}) => ({spd: 5, hp: 18, maxHp: 18, ...extra})
  assert.equal(duelLimit('10', mid, foe(), 'wind'), 10000)
  assert.equal(duelLimit('100', mid, foe(), 'wind'), 16000)
  assert.equal(duelLimit('10', mid, foe(), 'heavy'), 8000)                 // 猛攻 −2s
  assert.equal(duelLimit('10', {spd: 9}, foe(), 'wind'), 12400)            // 我方速度 +2.4s
  assert.equal(duelLimit('10', mid, foe({spd: 8}), 'wind'), 8800)          // 敌方速度 −1.2s
  assert.equal(duelLimit('10', mid, foe({hp: 6}), 'wind'), 8500)           // 发怒 −1.5s
  // plus + 最慢我方 + 最快敌方 + 猛攻 + 发怒 = 4.7s → 触底 6s
  assert.equal(duelLimit('plus', {spd: 4}, foe({spd: 8, hp: 6}), 'heavy'), 6000)
  // 22s 上限对真实数值不可达（100 档最快我方也只有 18.4s），只在越界属性上做防御
  assert.equal(duelLimit('100', {spd: 20}, foe(), 'wind'), 22000)
})

test('startRound hands the panel an intent, a limit and a fresh question', () => {
  const b = createBattle(ally(), wild({hp: 18, spd: 5}))
  const flat = () => .1
  const first = startRound(b, '10', flat)
  assert.equal(first.intent, 'wind')
  assert.equal(first.limitMs, 10000)
  assert.equal(b.intent, 'wind')
  assert.equal(b.limitMs, 10000)
  assert.equal(b.question, first.question)
  assert.equal(first.question.options.length, 3)
  assert.ok(first.question.options.includes(first.question.answer))
  assert.equal(intentLabels[first.intent], '普通', 'every intent has a word the child can read')
  const second = startRound(b, '10', flat)
  assert.notEqual(second.question.a * 1000 + second.question.b,
    first.question.a * 1000 + first.question.b, 'a fixed rng must not repeat the same expression')
})

test('resolveQuiz: a correct answer interrupts the charge and strikes back', () => {
  const b = createBattle(ally({atk: 6}), wild({hp: 18}))
  b.intent = 'wind'; b.limitMs = 10000
  const res = resolveQuiz(b, {outcome: 'correct', elapsedMs: 2000, rng: sequence([.5, .5])})
  assert.equal(res.ok, true)
  assert.equal(res.quick, true, 'answered inside half the window')
  assert.deepEqual(res.events.map(e => [e.side, e.kind]), [['foe', 'counter'], ['ally', 'hit']])
  assert.ok(res.events.every(e => e.move === undefined), 'an event no longer names a retired move: the intent lives on res.intent')
  assert.equal(res.events[1].damage, 8)          // 6 + 0 spread + 2 quick
  assert.equal(b.foe.hp, 10)
  assert.equal(b.ally.hp, 22, 'the foe interrupted itself, so nobody hits us')
  assert.equal(b.turn, 2)
})

test('resolveQuiz: quick answers can crit, slow ones cannot', () => {
  const fast = createBattle(ally({atk: 6}), wild({hp: 18}))
  Object.assign(fast, {intent: 'wind', limitMs: 10000})
  const crit = resolveQuiz(fast, {outcome: 'correct', elapsedMs: 1000, rng: sequence([.05, .5])})
  assert.equal(crit.events[1].kind, 'crit')
  assert.equal(crit.events[1].damage, 12)        // round((6 + 2) * 1.5)

  const late = createBattle(ally({atk: 6}), wild({hp: 18}))
  Object.assign(late, {intent: 'wind', limitMs: 10000})
  // .5 不触发暴击（快答阈值 .18、慢答阈值 .10），只验证慢答没有 +2 奖励
  const slow = resolveQuiz(late, {outcome: 'correct', elapsedMs: 9000, rng: sequence([.5, .5])})
  assert.equal(slow.quick, false)
  assert.equal(slow.events[1].kind, 'hit', 'past half the window there is no crit roll bonus')
  assert.equal(slow.events[1].damage, 6)
})

test('resolveQuiz: hardening makes the counter hit harder and lands nothing on us', () => {
  const b = createBattle(ally({atk: 6}), wild({hp: 18}))
  Object.assign(b, {intent: 'harden', limitMs: 10000})
  const res = resolveQuiz(b, {outcome: 'wrong', elapsedMs: 4000, rng: sequence([.5])})
  assert.deepEqual(res.events.map(e => [e.side, e.kind]), [['foe', 'guard']])
  assert.equal(b.ally.hp, 22, 'a shell-up round never damages the child')

  const broke = createBattle(ally({atk: 6}), wild({hp: 18}))
  Object.assign(broke, {intent: 'harden', limitMs: 10000})
  const out = resolveQuiz(broke, {outcome: 'correct', elapsedMs: 9000, rng: sequence([.9, .5])})
  assert.equal(out.events[1].damage, 8)          // round((6 + 0) * 1.4)
  assert.match(out.events[1].text, /击破/)
})

test('resolveQuiz: wrong answers take a normal hit and timeouts take a heavier one', () => {
  const miss = createBattle(ally(), wild({atk: 5, hp: 18}))
  Object.assign(miss, {intent: 'wind', limitMs: 10000})
  const wrong = resolveQuiz(miss, {outcome: 'wrong', elapsedMs: 4000, rng: sequence([.5])})
  assert.deepEqual(wrong.events.map(e => [e.side, e.kind]), [['foe', 'hit']])
  assert.equal(wrong.events[0].damage, 5)
  assert.equal(miss.ally.hp, 17)
  assert.equal(miss.foe.hp, 18, 'failing does not chip the foe')

  const late = createBattle(ally(), wild({atk: 5, hp: 18}))
  Object.assign(late, {intent: 'wind', limitMs: 10000})
  const timed = resolveQuiz(late, {outcome: 'timeout', elapsedMs: 10000, rng: sequence([.5])})
  assert.equal(timed.events[0].heavy, true)
  assert.equal(timed.events[0].damage, 7)        // round(5 * 1.3)

  const charged = createBattle(ally(), wild({atk: 5, hp: 18}))
  Object.assign(charged, {intent: 'heavy', limitMs: 8000})
  const heavy = resolveQuiz(charged, {outcome: 'wrong', elapsedMs: 7000, rng: sequence([.5])})
  assert.equal(heavy.events[0].damage, 7)        // round(round(5 * 1.35))
})

test('resolveQuiz refuses bad input and settles the knockout once', () => {
  const b = createBattle(ally(), wild({hp: 3}))
  Object.assign(b, {intent: 'wind', limitMs: 10000})
  assert.deepEqual(resolveQuiz(b, {outcome: 'nope', elapsedMs: 100}), {ok: false, reason: 'outcome'})
  assert.deepEqual(resolveQuiz(b, {outcome: 'correct', elapsedMs: -1}), {ok: false, reason: 'elapsed'})
  // 没 startRound 就没有时限，quick 会恒真 → 必须拒绝
  assert.deepEqual(resolveQuiz(createBattle(ally(), wild()), {outcome: 'correct', elapsedMs: 0}),
    {ok: false, reason: 'round'})
  const end = resolveQuiz(b, {outcome: 'correct', elapsedMs: 1000, rng: sequence([.9, .5])})
  assert.equal(end.over, true)
  assert.equal(end.winner, 'ally')
  assert.equal(b.turn, 1, 'the turn counter stops with the battle')
  assert.deepEqual(resolveQuiz(b, {outcome: 'correct', elapsedMs: 1000}), {ok: false, reason: 'over'})
})

test('turnFx reads the duel events: interrupted foe, heavy blow on us', () => {
  const interrupted = turnFx([
    {side: 'foe', kind: 'counter', damage: 0, heal: 0, hp: 10},
    {side: 'ally', kind: 'hit', damage: 8, heal: 0, hp: 10}
  ])
  assert.equal(interrupted.foe.counter, true)
  assert.equal(interrupted.ally.strike, true)
  assert.equal(interrupted.foe.hitTaken, 8)

  const slammed = turnFx([{side: 'foe', kind: 'hit', damage: 7, heavy: true, heal: 0, hp: 15}])
  assert.equal(slammed.foe.strike, true)
  assert.equal(slammed.ally.heavy, true)
  assert.equal(slammed.ally.hitTaken, 7)

  const shelled = turnFx([{side: 'foe', kind: 'guard', damage: 0, heal: 0, hp: 18}])
  assert.equal(shelled.foe.guard, true)
  assert.equal(shelled.foe.heal, 0, 'a shell-up heals nothing, so no +0 float')
})

test('the fight panel shows a labelled charge bar and a quiz drawer under the stage', async () => {
  const brawlPanel = await loadUI()
  const battle = createBattle(ally(), wild({hp: 12}))
  Object.assign(battle, {intent: 'heavy', limitMs: 8000})
  const question = {a: 7, op: '+', b: 8, answer: 15, options: [14, 15, 13]}
  const html = brawlPanel(fresh(), {
    stage: 'fight', wild: wild({hp: 12}), battle, last: null, busy: false,
    quiz: {question, elim: [], hintUsed: false}
  }).html
  const stage = html.indexOf('brawl-stage'), quiz = html.indexOf('brawl-quiz')
  assert.ok(stage >= 0 && quiz > stage, 'the drawer renders below the stage')
  assert.match(html, /class="brawl-charge-fill" aria-hidden="true"/)
  assert.match(html, /猛攻！/, 'the intent is written, not only coloured')
  assert.match(html, /data-intent="heavy"/)
  assert.match(html, /7 \+ 8 = \?/)
  assert.equal([...html.matchAll(/data-act="brawlAnswer:/g)].length, 3, 'nextQuestion gives three choices')
  assert.match(html, /role="timer"[^>]*>还剩 8 秒/)
  assert.match(html, /role="timer"[^>]*aria-live="off"/, 'a timer that updates every second must not shout at the screen reader')
  assert.match(html, /data-act="brawlHint"/)
  assert.ok(!html.includes('data-act="brawlMove:'), 'no move buttons once the quiz is live')
  assert.ok(!html.includes('class="brawl-moves"'), 'the move row is gone, not hidden')
})

test('the quiz drawer disables nothing while idle and drops the eliminated option', async () => {
  const brawlPanel = await loadUI()
  const battle = createBattle(ally(), wild({hp: 12}))
  Object.assign(battle, {intent: 'wind', limitMs: 10000})
  const question = {a: 12, op: '-', b: 5, answer: 7, options: [7, 6, 8]}
  const view = (quiz, busy = false) => brawlPanel(fresh(), {
    stage: 'fight', wild: wild({hp: 12}), battle, last: null, busy, quiz
  }).html
  const fresh2 = view({question, elim: [], hintUsed: false})
  assert.match(fresh2, /12 − 5 = \?/, 'a subtraction uses the same minus glyph as the practice log')
  assert.ok(!fresh2.includes('eliminated'), 'nothing is crossed out before the hint')
  assert.equal((fresh2.match(/data-act="brawlAnswer:\d"[^>]*disabled/g) || []).length, 0, 'the child can answer right away')
  assert.match(fresh2, /伙伴提醒/)
  assert.match(fresh2, /<div class="brawl-side foe[^"]*winding/, 'the foe is loading the blow while the child thinks')
  const used = view({question, elim: [2], hintUsed: true})
  assert.equal((used.match(/class="brawl-option eliminated"/g) || []).length, 1)
  assert.match(used, /data-act="brawlHint"[^>]*disabled/, 'the hint is a one-shot per round')
  const busy = view({question, elim: [], hintUsed: false}, true)
  assert.equal((busy.match(/data-act="brawlAnswer:\d"[^>]*disabled/g) || []).length, 3, 'answers lock during the reveal')
  assert.match(busy, /role="timer"[^>]*>结果来啦！/, 'a spent round must not still claim 还剩 N 秒')
})

test('a answered round plays the interrupt on the foe and the heavy blow on us', async () => {
  const brawlPanel = await loadUI()
  const battle = createBattle(ally(), wild({hp: 12}))
  Object.assign(battle, {intent: 'heavy', limitMs: 8000})
  const question = {a: 7, op: '+', b: 8, answer: 15, options: [14, 15, 13]}
  const html = brawlPanel(fresh(), {
    stage: 'fight', wild: wild({hp: 12}), battle, busy: true,
    quiz: {question, elim: [], hintUsed: false},
    last: {ok: true, turn: 1, over: false, winner: '', events: [
      {side: 'foe', kind: 'counter', damage: 0, heal: 0, hp: 12, text: '小野猪的猛攻被打断了'},
      {side: 'ally', kind: 'hit', damage: 9, heal: 0, hp: 12, text: '豆豆反击命中，造成 9 点伤害'}
    ]}
  }).html
  assert.match(html, /<div class="brawl-side foe[^"]*countered[^"]*"/, 'the foe is interrupted')
  assert.match(html, /<div class="brawl-side ally[^"]*striking[^"]*"/, 'we counter-attack')
  assert.ok(!/brawl-side foe[^"]*winding/.test(html), 'the charge is spent, so the foe stops winding up')
  assert.ok(!html.includes('brawl-counter-flash'), 'the frame where we land is not also painted as danger')
})

test('an unanswered round slams us and shakes the plate', async () => {
  const brawlPanel = await loadUI()
  const battle = createBattle(ally(), wild({hp: 12}))
  Object.assign(battle, {intent: 'heavy', limitMs: 8000})
  const html = brawlPanel(fresh(), {
    stage: 'fight', wild: wild({hp: 12}), battle, busy: true,
    quiz: {question: {a: 7, op: '+', b: 8, answer: 15, options: [14, 15, 13]}, elim: [], hintUsed: false},
    last: {ok: true, turn: 1, over: false, winner: '', events: [
      {side: 'foe', kind: 'hit', heavy: true, damage: 11, heal: 0, hp: 12, text: '小野猪的猛攻砸下来，造成 11 点伤害'}
    ]}
  }).html
  assert.match(html, /<div class="brawl-side ally[^"]*heavy-struck[^"]*"/)
  assert.match(html, /class="brawl-float heavy hit"[^>]*>[^<]*-11/, 'the heavy float is marked as heavy, not only coloured')
  // The plan's 超时演出 lists a red edge over the stage; a child watching the numbers
  // instead of the bar would otherwise miss that this hit was the big one.
  assert.match(html, /<span class="brawl-counter-flash" aria-hidden="true"><\/span>/,
    'the stage flashes red along its edge when the blow lands heavy')
})

// 全局约束的守门测试：对战不能进练习账本（s.daily.math / s.recent / s.total）。
test('brawl rounds use raw math questions and never touch the practice ledger', () => {
  const s = fresh()
  const before = {recent: s.recent.length, daily: {...s.daily}, total: s.total, coins: s.coins}
  const b = createBattle(ally(), wild({hp: 18}))
  const round = startRound(b, '50', () => .1)
  assert.ok(round.question && Array.isArray(round.question.options))
  resolveQuiz(b, {outcome: 'correct', elapsedMs: 1000, rng: () => .5})
  finishBattle(s, {...b, over: true, winner: 'ally'}, () => .5, DAY)
  assert.equal(s.recent.length, before.recent, 'no practice record from a battle answer')
  assert.deepEqual(s.daily, {...before.daily, games: 10})
  assert.equal(s.total, before.total)
  assert.notEqual(s.coins, before.coins, 'the loot itself does land, so the ledger checks above are not vacuous')
})

test('a spent answer marks the pressed card and reveals the right one', async () => {
  const brawlPanel = await loadUI()
  const battle = createBattle(ally(), wild({hp: 12}))
  Object.assign(battle, {intent: 'heavy', limitMs: 8000})
  const question = {a: 7, op: '+', b: 8, answer: 15, options: [14, 15, 13]}
  const view = quiz => brawlPanel(fresh(), {
    stage: 'fight', wild: wild({hp: 12}), battle, busy: true, last: null, quiz
  }).html
  const missed = view({question, elim: [], hintUsed: false, picked: 0})
  assert.match(missed, /class="brawl-option was-wrong"[^>]*><b>14<\/b>/, 'the card they pressed says it was wrong')
  assert.match(missed, /class="brawl-option reveal"[^>]*><b>15<\/b>/, 'the right answer is shown, not hidden')
  assert.ok(!missed.includes('was-right'), 'nothing is praised when the answer missed')
  const hit = view({question, elim: [], hintUsed: false, picked: 1})
  assert.match(hit, /class="brawl-option was-right"[^>]*><b>15<\/b>/)
  assert.ok(!hit.includes('class="brawl-option reveal"'), 'no extra reveal when they already had it')
  const timedOut = view({question, elim: [], hintUsed: false})
  assert.ok(!/was-wrong|was-right/.test(timedOut), 'a timeout marks no card they never pressed')
  // The round they ran out of time on is the one they most want the answer to.
  assert.match(timedOut, /class="brawl-option reveal"[^>]*><b>15<\/b>/,
    'a timeout still shows which card was right')
  const live = brawlPanel(fresh(), {
    stage: 'fight', wild: wild({hp: 12}), battle, busy: false, last: null,
    quiz: {question, elim: [], hintUsed: false}
  }).html
  assert.ok(!/was-wrong|was-right|class="brawl-option reveal"/.test(live),
    'an open round hands back a clean choice')
})

// The answer drawer is sticky, so on a 390x400 window it paints over whatever the
// fight column did not fit behind. The only fix that keeps it reachable is to fold the
// column up, which is what this block pins.
test('the fight folds up on a short screen instead of covering itself', async () => {
  const css = readFileSync(new URL('../src/brawl.css', import.meta.url), 'utf8')
  const short = css.match(/@media\(max-height:4\d\dpx\)\{([\s\S]*?)\n\}/)
  assert.ok(short, 'a max-height:4xx block must carry the short-screen fold')
  const rules = short[1]
  assert.match(rules, /\.brawl-plate-stats\{[^}]*display:none/, 'the attack/speed line repeats the dex, so it goes first')
  assert.match(rules, /\.brawl-fight-row[^}]*min-height:3\d/, 'the flee row shrinks to a strip rather than keeping its 52px tap target')
  assert.match(rules, /\.brawl-actor\{[^}]*width:4\dpx/, 'the paper actors shrink to a quarter of the stage')
  assert.match(rules, /\.brawl-option\{[^}]*min-height:3\dpx/, 'the three answer cards shrink too')
  assert.match(rules, /\.brawl-log\{[^}]*min-height:/, 'the battle log gives up its reserved row')
})

test('the in-game help sells the quiz loop and never mentions the retired moves', async () => {
  const {makePanel} = await import('../src/views.js')
  const brawlPanel = await loadUI()
  const s = fresh()
  const help = makePanel(s, 'guide').html
  const dex = brawlPanel(s, {stage: 'dex'}).html
  const dexRead = brawlPanel(s, {stage: 'dex'}).read
  const picked = brawlPanel(s, {stage: 'pick', wild: wild(), allyId: 'pet:dog'})
  for (const [name, copy] of [['guide', help], ['dex', dex], ['dex voice', dexRead], ['pick voice', picked.read]]) {
    assert.ok(/答对/.test(copy), name + ' must say the child answers to strike first')
    assert.ok(!copy.includes('招式'), name + ' still advertises the retired move menu')
  }
  assert.match(help, /答对或来不及|答错或来不及/, 'the guide names both ways of getting hit')
  assert.match(dex, new RegExp('小游戏每天共用 ' + dailyCoins + ' 金币，输了不丢东西'), 'the dex tip keeps the stakes sentence')
  assert.match(picked.read, /答对就能抢先出手/, 'the pick voice sets up the round before the first question')
})

test('a round can only be resolved once, even if two taps arrive together',()=>{
  const b=createBattle(ally(),wild())
  startRound(b,'10',()=>.5)
  const result=()=>resolveQuiz(b,{outcome:'correct',elapsedMs:1250,rng:()=>.9})
  assert.ok(result().ok)
  const after=structuredClone(b)
  assert.deepEqual(result(),{ok:false,reason:'spent'})
  assert.deepEqual(b,after)
  startRound(b,'10',()=>.5)
  assert.ok(result().ok)
})

test('brawl keeps the shared game limit even if no duels have yet been played',async()=>{
  const s=fresh()
  s.daily.games=dailyCoins-gamePrize
  const one=finishBattle(s,battleOne(),()=>.99,DAY)
  const two=finishBattle(s,battleOne(),()=>.99,DAY)
  assert.equal(one.coins,gamePrize)
  assert.equal(two.coins,0)
  assert.equal(two.xp,5)
  assert.equal(s.coins,100+gamePrize)
  assert.equal(s.daily.games,dailyCoins)
  assert.equal(s.daily.math,0)
  const panel=await loadUI()
  const result=panel(s,{stage:'result',wild:wild(),finished:two})
  assert.match(result.html,/小游戏金币已领满/)
  assert.doesNotMatch(result.read,/得到0个金币/)
})
