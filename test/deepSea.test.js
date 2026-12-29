import test from 'node:test'
import assert from 'node:assert/strict'
import {
  deepLimit, deepUnlockLevel, deepCreatures, creatureOf, deepStreakStep,
  deepUnlocked, deepSpots, newDeepState, normalizeDeep, deepLeft, deepSpawns, makeDeepQuestion, answerDeep
} from '../src/deepSea.js'
import {newGame, validate, today} from '../src/game.js'
import {gamePrize,dailyCoins} from '../src/gameRewards.js'
import {makeDeepSeaWorld} from '../src/deepSeaWorld.js'

const reload = s => validate(JSON.parse(JSON.stringify(s)))
const seeded = seed => () => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
  return seed / 4294967296
}
const day = '2026-12-17'

test('the deep sea catalogue holds thirteen storybook sea animals with safe questions', () => {
  assert.equal(deepCreatures.length, 13)
  const ids = deepCreatures.map(c => c.id)
  assert.equal(new Set(ids).size, 13)
  assert.deepEqual([...new Set(deepCreatures.map(c => c.kind))].sort(), ['fish', 'other', 'shrimp'])
  assert.deepEqual([...new Set(deepCreatures.map(c => c.stars))].sort(), [1, 2, 3])
  for (const c of deepCreatures) {
    assert.ok(c.name && c.icon, c.id + ' needs a name and an icon')
    assert.ok(c.story.length === 2, c.id + ' needs a two page picture story')
    for (const line of c.story) {
      assert.ok(typeof line === 'string' && line.length > 0, c.id + ' has an empty story line')
      assert.ok([...line].length <= 18, c.id + ' story line is too long: ' + line)
    }
    assert.ok(c.ask.endsWith('？'), c.id + ' question should end with a question mark')
    assert.equal(c.options.length, 3, c.id + ' needs three options')
    assert.equal(new Set(c.options).size, 3, c.id + ' options must differ')
    assert.ok(Number.isInteger(c.answer) && c.answer >= 0 && c.answer < 3, c.id + ' answer out of range')
    assert.ok(c.fact.length > 12, c.id + ' needs a science fact')
    assert.equal(creatureOf(c.id), c)
  }
  assert.equal(creatureOf('dragon'), null)
  assert.ok(deepStreakStep > 1)
})

test('the deep trench opens at level 30 after at least one reef puzzle is solved', () => {
  assert.equal(deepUnlockLevel, 30)
  assert.equal(deepUnlocked(29, 7), false)
  assert.equal(deepUnlocked(30, 0), false)
  assert.equal(deepUnlocked(30, 1), true)
  assert.equal(deepUnlocked(30, 2), true)
  assert.equal(deepUnlocked(45, 7), true)
})

test('newDeepState starts empty with a full set of dives for the day', () => {
  assert.deepEqual(newDeepState(day), {caught: [], day: {date: day, count: 0}, streak: 0, best: 0, all: false})
  assert.equal(deepLimit, 5)
})

test('normalizeDeep repairs damaged saves without throwing', () => {
  for (const bad of [null, undefined, 'deep', 7, [], {caught: 'clown'}]) {
    assert.deepEqual(normalizeDeep(bad, day), newDeepState(day))
  }
  const repaired = normalizeDeep({
    caught: ['clown', 'clown', 'dragon', 42, 'whale'],
    day: {date: day, count: 99},
    streak: -3, best: 'x', all: 'yes'
  }, day)
  assert.deepEqual(repaired, {caught: ['clown', 'whale'], day: {date: day, count: deepLimit}, streak: 0, best: 0, all: false})
  const stale = normalizeDeep({caught: ['clown'], day: {date: '2020-1-1', count: 4}, streak: 2, best: 4}, day)
  assert.deepEqual(stale, {caught: ['clown'], day: {date: day, count: 0}, streak: 2, best: 4, all: false})
  const full = deepCreatures.map(c => c.id)
  assert.equal(normalizeDeep({caught: full, day: {date: day, count: 5}}, day).all, true)
})

test('deepLeft counts only dives spent on the given day', () => {
  const s = {deep: {caught: [], day: {date: day, count: 2}, streak: 0, best: 0, all: false}}
  assert.equal(deepLeft(s, day), 3)
  assert.equal(deepLeft(s, '2026-12-18'), deepLimit)
  s.deep.day.count = deepLimit
  assert.equal(deepLeft(s, day), 0)
  assert.equal(deepLeft({}, day), deepLimit)
})

test('deepSpawns shows unseen animals first, then fills from known friends', () => {
  const rng = seeded(11)
  const fresh = newDeepState(day)
  const first = deepSpawns(fresh, rng)
  assert.equal(first.length, 3)
  assert.equal(new Set(first).size, 3)
  assert.ok(first.every(id => creatureOf(id)))
  const most = {...fresh, caught: deepCreatures.slice(0, 12).map(c => c.id)}
  const near = deepSpawns(most, seeded(3))
  assert.equal(near.length, 3)
  assert.equal(new Set(near).size, 3)
  assert.ok(near.includes(deepCreatures[12].id), 'the last unseen animal must show up')
  const done = {...fresh, caught: deepCreatures.map(c => c.id), all: true}
  assert.equal(deepSpawns(done, seeded(5)).length, 3)
})

test('makeDeepQuestion shuffles the options while keeping the true answer marked', () => {
  const seen = new Set()
  for (const c of deepCreatures) {
    for (let seed = 1; seed <= 30; seed++) {
      const q = makeDeepQuestion(c.id, seeded(seed))
      assert.equal(q.id, c.id)
      assert.equal(q.ask, c.ask)
      assert.deepEqual([...q.options].sort(), [...c.options].sort())
      assert.equal(q.options[q.answer], c.options[c.answer])
      seen.add(q.answer)
    }
  }
  assert.ok(seen.size > 1, 'answers should not always stay in the same slot')
  assert.equal(makeDeepQuestion('dragon'), null)
})

test('a wrong answer costs no dive but starts the streak over', () => {
  const s = {coins: 0, deep: {caught: ['clown'], day: {date: day, count: 2}, streak: 2, best: 4, all: false}}
  const q = makeDeepQuestion('tang', () => 0)
  const wrong = (q.answer + 1) % 3
  const before = structuredClone(s)
  assert.deepEqual(answerDeep(s, q, wrong, {day}), {correct: false})
  assert.equal(s.deep.caught.length, 1)
  assert.equal(s.deep.day.count, 2, 'a wrong answer never uses up a dive')
  assert.equal(s.deep.streak, 0)
  assert.equal(s.deep.best, 4)
  assert.equal(s.coins, before.coins)
  assert.equal(answerDeep(s, q, 9, {day}), null)
  assert.equal(answerDeep(s, null, 0, {day}), null)
})

test('a correct answer catches a new animal for a single shared game prize', () => {
  const s = {coins: 10, deep: newDeepState(day)}
  const q = makeDeepQuestion('clown')
  const result = answerDeep(s, q, q.answer, {day})
  assert.equal(result.correct, true)
  assert.equal(result.full, false)
  assert.equal(result.id, 'clown')
  assert.equal(result.isNew, true)
  assert.equal(result.coins, gamePrize)
  assert.equal(s.daily.games, gamePrize)
  assert.equal(result.streak, 1)
  assert.equal(result.left, deepLimit - 1)
  assert.equal(s.coins, 10 + gamePrize)
  assert.deepEqual(s.deep.caught, ['clown'])
  assert.equal(s.deep.day.count, 1)
  assert.equal(s.deep.best, 1)
  const after=structuredClone(s)
  assert.equal(answerDeep(s, q, q.answer, {day}), null)
  assert.deepEqual(s,after)
})

test('repeat animals keep the streak milestone without bypassing the shared allowance', () => {
  const s = {coins: 0, deep: {caught: ['clown'], day: {date: day, count: 1}, streak: 2, best: 2, all: false}}
  const q = makeDeepQuestion('clown')
  const result = answerDeep(s, q, q.answer, {day})
  assert.equal(result.isNew, false)
  assert.equal(result.streak, 3)
  assert.equal(result.milestone,true)
  assert.equal(result.coins, gamePrize)
  assert.equal(s.coins, result.coins)
  assert.equal(s.deep.best, 3)
  assert.deepEqual(s.deep.caught, ['clown'])
})

test('collecting all thirteen animals celebrates completion once, even at the game coin cap', () => {
  const almost = deepCreatures.slice(0, 12).map(c => c.id)
  const last = deepCreatures[12]
  const s = {coins: 0, deep: {caught: almost, day: {date: day, count: 0}, streak: 0, best: 0, all: false}}
  const q = makeDeepQuestion(last.id)
  s.daily={date:day,games:dailyCoins}
  const result = answerDeep(s, q, q.answer, {day})
  assert.equal(result.isNew, true)
  assert.equal(result.all, true)
  assert.equal(result.completed,true)
  assert.equal(result.coins,0)
  assert.equal(s.coins,0)
  assert.equal(s.deep.all, true)
  assert.equal(s.deep.caught.length, 13)
  const again = {coins: 0, deep: {caught: [...almost, last.id], day: {date: day, count: 0}, streak: 0, best: 0, all: true}}
  const q2 = makeDeepQuestion(last.id)
  const repeat = answerDeep(again, q2, q2.answer, {day})
  assert.equal(repeat.completed,false)
  assert.equal(again.coins, gamePrize)
})

test('the daily dive limit stops catches without touching the save', () => {
  const s = {coins: 5, deep: {caught: ['clown'], day: {date: day, count: deepLimit}, streak: 1, best: 1, all: false}}
  const before = structuredClone(s)
  const q = makeDeepQuestion('tang')
  assert.deepEqual(answerDeep(s, q, q.answer, {day}), {correct: true, full: true})
  assert.deepEqual(answerDeep(s, q, (q.answer+1)%3, {day}), {correct: false, full: true})
  assert.deepEqual(s, before)
  assert.equal(deepLeft(s, day), 0)
})

test('a fresh day resets the dive counter before a catch', () => {
  const s = {coins: 0, deep: {caught: [], day: {date: '2026-12-16', count: 5}, streak: 0, best: 0, all: false}}
  const q = makeDeepQuestion('whale')
  const result = answerDeep(s, q, q.answer, {day})
  assert.equal(result.correct, true)
  assert.equal(s.deep.day.date, day)
  assert.equal(s.deep.day.count, 1)
  assert.equal(result.left, deepLimit - 1)
})

test('deepSpots offers three spread out touch targets in every screen shape', () => {
  for (const [w, h] of [[1280, 720], [800, 1000], [390, 844]]) {
    const spots = deepSpots(w, h)
    assert.equal(spots.length, 3)
    for (const [x, y] of spots) {
      assert.ok(x > 4 && x < 96 && y > 8 && y < 92)
    }
    for (let i = 0; i < spots.length; i++) {
      for (let j = i + 1; j < spots.length; j++) {
        assert.ok(Math.hypot(spots[i][0] - spots[j][0], spots[i][1] - spots[j][1]) > 18)
      }
    }
  }
})

test('the save keeps deep sea progress across reloads and upgrades older saves', () => {
  const fresh = newGame()
  assert.deepEqual(fresh.deep, newDeepState(today()))
  const s = reload(fresh)
  const q = makeDeepQuestion('crab')
  assert.equal(answerDeep(s, q, q.answer, {day: today()}).correct, true)
  const back = reload(s)
  assert.deepEqual(back.deep.caught, ['crab'])
  assert.equal(back.deep.day.count, 1)
  const legacy = newGame()
  delete legacy.deep
  assert.deepEqual(validate(legacy).deep, newDeepState(today()))
  const damaged = reload({...newGame(), deep: {caught: ['crab', 'nope'], day: 'bad', streak: -1}})
  assert.deepEqual(damaged.deep, {...newDeepState(today()),caught:['crab']})
})

test('a malformed quiz cannot consume a dive or grant a prize',()=>{
  const s=newGame(), before=structuredClone(s)
  const q=makeDeepQuestion('crab')
  q.options.fill(q.options[q.answer])
  assert.equal(answerDeep(s,q,q.answer),null)
  assert.deepEqual(s,before)
})

test('all three cached models remain visible when returning animals switch places',()=>{
  const world=makeDeepSeaWorld()
  const visible=[]
  const renderer={render(scene){
    visible.push(scene.children.filter(o=>o.visible&&o.userData.id).map(o=>o.userData.id).sort())
  }}
  try{
    for(const ids of [['crab','starfish','tang'],['starfish','tang','crab'],['octopus','crab','whale'],[]]){
      world.setCatchables(ids)
      world.draw(renderer,visible.length+1,390,844)
      assert.deepEqual(visible.at(-1),[...ids].sort())
    }
  }finally{world.dispose()}
})
