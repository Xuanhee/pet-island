import test from 'node:test'
import assert from 'node:assert/strict'
import {
  partnerOrder, partners, materialPrice, materialNames, dropLimit, dropSources,
  dayKey, newPaperState, normalizePaper, startFold, foldQuestion, checkFoldAnswer,
  advanceFold, unlockWithCoins, buyMaterial, setActivePartner, activePartner, rollCraftDrop
} from '../src/paper.js'
import {newGame, validate, names, today} from '../src/game.js'
import {dailyCoins} from '../src/gameRewards.js'
import {indoorFloor, indoorPath, createIndoorWalk} from '../src/indoorWalk.js'
import {paperSpots} from '../src/paperSpots.js'
import {places, region, walkable, pathTo} from '../src/journey.js'

const DAY = '2026-1-5'
const seeded = seed => () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296)

test('paper catalog keeps five blueprints with rising steps and costs', () => {
  assert.deepEqual(partnerOrder, ['bunny', 'fox', 'panda', 'whale', 'dino'])
  for (const [index, id] of partnerOrder.entries()) {
    const p = partners[id]
    assert.ok(p.name && p.species)
    assert.ok(p.steps >= 3 && p.steps <= 4)
    assert.ok(p.cost.paper > 0 && p.cost.sticker > 0)
    assert.ok(p.unlockCost > 0)
    assert.ok(p.reward.coins > 0 && p.reward.xp > 0)
    if (index) assert.ok(p.cost.paper >= partners[partnerOrder[index - 1]].cost.paper)
  }
  assert.deepEqual(materialNames, {paper: '卡纸', sticker: '贴纸'})
  assert.equal(materialPrice.paper, 8)
  assert.equal(materialPrice.sticker, 14)
  assert.equal(dropLimit, 6)
  assert.equal(dropSources.gather, 0.45)
})

test('a new paper state starts with only the bunny blueprint and today\'s drop counter', () => {
  assert.deepEqual(newPaperState(DAY), {
    version: 1, progress: {}, folded: [], unlocked: ['bunny'], active: '',
    daily: {date: DAY, drops: 0}
  })
})

test('normalizePaper repairs old saves and drops corrupt or impossible values', () => {
  assert.deepEqual(normalizePaper(undefined, DAY), newPaperState(DAY))
  assert.deepEqual(normalizePaper('oops', DAY), newPaperState(DAY))
  assert.deepEqual(normalizePaper(null, DAY), newPaperState(DAY))
  assert.deepEqual(normalizePaper({folded: ['bunny']}, DAY), {
    version: 1, progress: {}, folded: ['bunny'], unlocked: ['bunny'], active: '',
    daily: {date: DAY, drops: 0}
  })
  const repaired = normalizePaper({
    version: 99,
    unlocked: ['fox', 'fox', 'nope', 'bunny'],
    folded: ['fox', 'fox', 'nope', 'bunny'],
    progress: { bunny: 1, fox: 2, panda: 99, whale: -1, dino: '2', nope: 2 },
    active: 'nope',
    daily: { date: '2026-1-4', drops: 99 }
  }, DAY)
  assert.deepEqual(repaired, {
    version: 1, progress: {}, folded: ['bunny', 'fox'], unlocked: ['bunny', 'fox'], active: '',
    daily: { date: DAY, drops: 0 }
  })
  const kept = normalizePaper({
    unlocked: ['panda', 'fox', 'bunny'],
    folded: ['bunny', 'fox'],
    progress: { panda: 2, whale: 1 },
    active: 'bunny',
    daily: { date: DAY, drops: 3 }
  }, DAY)
  assert.deepEqual(kept.unlocked, ['bunny', 'fox', 'panda'])
  assert.deepEqual(kept.folded, ['bunny', 'fox'])
  assert.deepEqual(kept.progress, { panda: 2 })
  assert.equal(kept.active, 'bunny')
  assert.deepEqual(kept.daily, { date: DAY, drops: 3 })
  assert.equal(normalizePaper({ folded: ['bunny'], active: 'fox' }, DAY).active, '')
  assert.equal(normalizePaper({ unlocked: ['bunny', 'fox'], daily: { date: DAY, drops: -2 } }, DAY).daily.drops, 0)
})

test('startFold takes every material at once and rejects locked, done, busy or short blueprints untouched', () => {
  const s = newGame()
  s.paper = newPaperState(DAY)
  s.bag = { paper: 10, sticker: 10 }
  assert.deepEqual(startFold(s, 'nope'), { ok: false, reason: 'id' })
  assert.deepEqual(startFold(s, 'fox'), { ok: false, reason: 'locked' })
  assert.deepEqual(s.paper.progress, {})

  const short = { ...s, bag: { paper: 2, sticker: 1 } }
  const before = structuredClone(short)
  assert.deepEqual(startFold(short, 'bunny'), { ok: false, reason: 'materials', missing: { paper: 1 } })
  assert.deepEqual(short, before)

  assert.deepEqual(startFold(s, 'bunny'), { ok: true })
  assert.equal(s.paper.progress.bunny, 0)
  assert.equal(s.bag.paper, 7)
  assert.equal(s.bag.sticker, 9)
  const started = structuredClone(s)
  assert.deepEqual(startFold(s, 'bunny'), { ok: false, reason: 'busy' })
  assert.deepEqual(s, started)

  s.paper.folded.push('bunny')
  delete s.paper.progress.bunny
  assert.deepEqual(startFold(s, 'bunny'), { ok: false, reason: 'done' })
})

test('fold questions follow the math level and never repeat the previous one', () => {
  const q = foldQuestion('20', null, seeded(7))
  assert.ok(['+', '-'].includes(q.op))
  assert.equal(q.options.length, 3)
  assert.equal(new Set(q.options).size, 3)
  assert.ok(q.options.includes(q.answer))
  assert.deepEqual(q.tried, [])
  assert.equal(q.done, false)
  assert.equal(q.answer, q.op === '+' ? q.a + q.b : q.a - q.b)
  let previous = q
  const rng = seeded(11)
  for (let i = 0; i < 40; i++) {
    const next = foldQuestion('50', previous, rng)
    assert.ok(!(next.a === previous.a && next.b === previous.b && next.op === previous.op))
    assert.ok(next.a <= 50 && next.answer >= 0 && next.answer <= 50)
    previous = next
  }
})

test('checkFoldAnswer records wrong picks for retry and locks the question once solved', () => {
  const q = foldQuestion('50', null, seeded(3))
  const wrong = q.options.find(n => n !== q.answer)
  assert.equal(checkFoldAnswer(q, wrong), false)
  assert.deepEqual(q.tried, [wrong])
  assert.equal(q.done, false)
  assert.equal(checkFoldAnswer(q, wrong), null)
  assert.deepEqual(q.tried, [wrong])
  assert.equal(checkFoldAnswer(q, 999), null)
  assert.equal(checkFoldAnswer(q, q.answer), true)
  assert.equal(q.done, true)
  assert.equal(checkFoldAnswer(q, q.answer), null)
})

test('advanceFold steps through folds, then finishes with rewards, next unlock and active partner', () => {
  const s = newGame()
  s.paper = { version: 1, progress: { bunny: 0 }, folded: [], unlocked: ['bunny'], active: '', daily: { date: DAY, drops: 0 } }
  s.coins = 5
  assert.deepEqual(advanceFold(s, 'nope'), { ok: false, reason: 'id' })
  assert.deepEqual(advanceFold(s, 'fox'), { ok: false, reason: 'progress' })
  const steps = partners.bunny.steps
  assert.deepEqual(advanceFold(s, 'bunny'), { ok: true, done: false, step: 1, steps })
  assert.equal(s.paper.progress.bunny, 1)
  for (let i = 1; i < steps - 1; i++) assert.equal(advanceFold(s, 'bunny').done, false)
  const last = advanceFold(s, 'bunny')
  assert.deepEqual(last, {
    ok: true, done: true, partner: 'bunny', unlockedNext: 'fox',
    rewards: { coins: partners.bunny.reward.coins, xp: partners.bunny.reward.xp }
  })
  assert.equal(Object.hasOwn(s.paper.progress, 'bunny'), false)
  assert.deepEqual(s.paper.folded, ['bunny'])
  assert.deepEqual(s.paper.unlocked, ['bunny', 'fox'])
  assert.equal(s.paper.active, 'bunny')
  assert.equal(s.coins, 5 + partners.bunny.reward.coins)
  s.paper.unlocked.push('panda', 'whale')
  s.paper.progress.panda = partners.panda.steps - 1
  const done = advanceFold(s, 'panda')
  assert.equal(done.done, true)
  assert.equal(done.unlockedNext, '')
  assert.equal(s.paper.active, 'panda')
  assert.deepEqual(s.paper.unlocked, ['bunny', 'fox', 'panda', 'whale'])
})

test('unlockWithCoins, buyMaterial and active partner keep coins and bag consistent', () => {
  const s = newGame()
  s.paper = { version: 1, progress: {}, folded: ['bunny'], unlocked: ['bunny'], active: '', daily: { date: DAY, drops: 0 } }
  s.coins = 170
  assert.deepEqual(unlockWithCoins(s, 'nope'), { ok: false, reason: 'id' })
  assert.deepEqual(unlockWithCoins(s, 'bunny'), { ok: false, reason: 'unlocked' })
  assert.deepEqual(unlockWithCoins(s, 'dino'), { ok: false, reason: 'coins' })
  assert.equal(s.coins, 170)
  assert.deepEqual(unlockWithCoins(s, 'fox'), { ok: true, partner: 'fox' })
  assert.equal(s.coins, 170 - partners.fox.unlockCost)
  assert.ok(s.paper.unlocked.includes('fox'))
  assert.deepEqual(unlockWithCoins(s, 'fox'), { ok: false, reason: 'unlocked' })

  s.coins = 30
  assert.deepEqual(buyMaterial(s, 'nope'), { ok: false, reason: 'item' })
  assert.deepEqual(buyMaterial(s, 'paper', 0), { ok: false, reason: 'item' })
  assert.deepEqual(buyMaterial(s, 'sticker', 3), { ok: false, reason: 'coins' })
  assert.equal(s.coins, 30)
  assert.deepEqual(buyMaterial(s, 'paper', 2), { ok: true })
  assert.equal(s.coins, 30 - materialPrice.paper * 2)
  assert.equal(s.bag.paper, 2)

  assert.equal(setActivePartner(s, 'fox'), false)
  assert.equal(s.paper.active, '')
  assert.equal(setActivePartner(s, 'bunny'), true)
  assert.equal(activePartner(s), 'bunny')
  assert.equal(setActivePartner(s, ''), true)
  assert.equal(activePartner(s), '')
  assert.equal(activePartner({ ...s, paper: { ...s.paper, active: 'dino' } }), '')
})

test('rollCraftDrop respects source odds, 70/30 split, unknown sources and the daily cap', () => {
  const s = newGame()
  s.bag = {}
  s.paper = newPaperState(DAY)
  assert.equal(rollCraftDrop(s, 'nope', () => 0, DAY), null)
  assert.equal(s.paper.daily.drops, 0)
  assert.equal(rollCraftDrop(s, 'gather', () => 0.9, DAY), null)
  assert.equal(s.paper.daily.drops, 0)

  const sequence = values => { let i = 0; return () => values[i++] }
  assert.deepEqual(rollCraftDrop(s, 'gather', sequence([0, 0.69]), DAY), { item: 'paper', n: 1 })
  assert.deepEqual(rollCraftDrop(s, 'gather', sequence([0, 0.7]), DAY), { item: 'sticker', n: 1 })
  assert.equal(s.bag.paper, 1)
  assert.equal(s.bag.sticker, 1)
  assert.equal(s.paper.daily.drops, 2)

  for (let i = 0; i < dropLimit - 2; i++) assert.ok(rollCraftDrop(s, 'expedition', sequence([0, 0]), DAY))
  assert.equal(s.paper.daily.drops, dropLimit)
  assert.equal(rollCraftDrop(s, 'expedition', sequence([0, 0]), DAY), null)
  assert.equal(s.paper.daily.date, DAY)

  assert.deepEqual(rollCraftDrop(s, 'expedition', sequence([0, 0]), '2026-1-6'), { item: 'paper', n: 1 })
  assert.deepEqual(s.paper.daily, { date: '2026-1-6', drops: 1 })
  assert.equal(dayKey(new Date(2026, 0, 5, 12)), DAY)
  assert.equal(dayKey(new Date(2026, 11, 17, 12)), '2026-12-17')
  assert.equal(today(), dayKey(new Date()))
})

test('game saves keep paper fields, register new bag items and repair old saves', () => {
  assert.equal(names.paper, '卡纸')
  assert.equal(names.sticker, '贴纸')
  const s = newGame()
  assert.deepEqual(s.paper, newPaperState(today()))
  s.bag.paper = 2
  s.bag.sticker = 1
  const back = validate(JSON.parse(JSON.stringify(s)))
  assert.equal(back.bag.paper, 2)
  assert.equal(back.bag.sticker, 1)
  assert.deepEqual(back.paper, s.paper)

  const legacy = newGame()
  delete legacy.paper
  legacy.bag = { apple: 1 }
  const repaired = validate(legacy)
  assert.deepEqual(repaired.paper, newPaperState(today()))
  legacy.paper = 'broken'
  assert.equal(validate(legacy).paper.version, 1)
})

test('an interrupted fold resumes without paying twice and unlocks the next pattern even at the coin cap',()=>{
  const s=newGame()
  s.bag.paper=3;s.bag.sticker=1;s.daily.games=dailyCoins
  assert.ok(startFold(s,'bunny').ok)
  assert.equal(advanceFold(s,'bunny').step,1)
  const resumed=validate(JSON.parse(JSON.stringify(s)))
  assert.equal(startFold(resumed,'bunny').reason,'busy')
  assert.equal(advanceFold(resumed,'bunny').step,2)
  assert.equal(advanceFold(resumed,'bunny').rewards.coins,0)
  assert.equal(resumed.coins,s.coins)
  assert.equal(resumed.daily.games,dailyCoins)
  assert.deepEqual(resumed.paper.unlocked,['bunny','fox'])
  assert.equal(advanceFold(resumed,'bunny').ok,false)
})

test('material inventory and daily drops cannot overflow save limits',()=>{
  const s=newGame()
  s.coins=100;s.bag.paper=9999999
  const before=structuredClone(s)
  assert.equal(buyMaterial(s,'paper').ok,false)
  assert.equal(rollCraftDrop(s,'gather',()=>0),null)
  assert.deepEqual(s,before)
  const repaired=normalizePaper({daily:{date:DAY,drops:dropLimit+1}},DAY)
  assert.equal(repaired.daily.drops,dropLimit)
})

test('paper workshop room has a walkable floor and companions follow around its aisles', () => {
  for (const point of [paperSpots.girl, paperSpots.pet, paperSpots.table, paperSpots.friends, paperSpots.shop]) {
    assert.ok(indoorFloor('paper', ...point), 'spot should be on the floor: ' + point)
  }
  for (const point of [[-6.8, 0], [0, -4], [7.5, 0], [0, 5], [-6.5, 4.5]]) {
    assert.equal(indoorFloor('paper', ...point), false)
  }
  for (const goal of [paperSpots.table, paperSpots.friends, paperSpots.shop, paperSpots.pet]) {
    const route = indoorPath('paper', { x: paperSpots.girl[0], z: paperSpots.girl[1] }, { x: goal[0], z: goal[1] })
    assert.ok(route.length > 0)
  }
  const random = seeded(23)
  let from = { x: paperSpots.girl[0], z: paperSpots.girl[1] }
  for (let i = 0; i < 160; i++) {
    const goal = { x: random() * 14 - 7, z: random() * 9 - 4.5 }
    const route = indoorPath('paper', from, goal)
    assert.ok(route.length > 0)
    for (const next of route) {
      for (let k = 0; k < 60; k++) {
        assert.ok(indoorFloor('paper', from.x + (next.x - from.x) * k / 60, from.z + (next.z - from.z) * k / 60))
      }
      from = next
    }
    if (indoorFloor('paper', goal.x, goal.z)) assert.deepEqual(route.at(-1), goal)
  }
  const sim = createIndoorWalk('paper', paperSpots.girl, seeded(5))
  sim.sync(['bunny'], [paperSpots.pet])
  sim.walk(paperSpots.friends[0], paperSpots.friends[1])
  for (let i = 0; i < 160; i++) {
    sim.update(0.04)
    assert.ok(indoorFloor('paper', sim.girl.x, sim.girl.z))
    const mate = sim.pets.get('bunny')
    assert.ok(mate && indoorFloor('paper', mate.x, mate.z))
  }
  assert.deepEqual([sim.girl.x, sim.girl.z], paperSpots.friends)
})

test('paper cottage is placed on the plaza meadow without cutting off island routes', () => {
  assert.ok(places.paper)
  assert.equal(places.paper.name, '纸艺工坊')
  assert.equal(places.paper.icon, 'paper')
  assert.equal(region(13.5, 0), 'paper')
  assert.equal(region(0, 1), 'plaza')
  assert.equal(region(10.36, 4.76), 'beach')
  assert.equal(region(13.3, -3.07), 'garden')
  assert.equal(walkable(13.5, 0), false)
  assert.equal(walkable(12.25, -1.25), false)
  assert.equal(walkable(2, 3), true)
  for (const [x, z] of [[13.3, -3.07], [10.36, 4.76], [11.69, -3.24], [9.45, -15.53], [-1.44, -9.96], [-13.52, -14.86]]) {
    assert.ok(pathTo(-0.66, 1.94, x, z).length > 0, 'route should stay open to ' + [x, z])
  }
  assert.ok(pathTo(13.3, -3.07, 13.5, 0).length > 0)
})
