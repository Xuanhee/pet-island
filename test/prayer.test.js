import test from 'node:test'
import assert from 'node:assert/strict'
import {
  newGame, validate, today, login, dailyStatus, adopt, answer, question, digClam,
  pray, catchButterfly, sellTreasure, treasureValues, ingredients, names
} from '../src/game.js'

const reload = state => validate(JSON.parse(JSON.stringify(state)))
const last = 1 - Number.EPSILON
function rolls(...values) {
  return () => {
    assert.ok(values.length, 'unexpected random draw')
    return values.shift()
  }
}

test('old saves receive an unused blessing without changing earned coins or previous progress', () => {
  const s = newGame()
  assert.deepEqual(s.blessing, {date:'',surprise:'',coins:0})
  login(s)
  const old = structuredClone(s)
  delete old.blessing
  const restored = reload(old)
  assert.deepEqual(restored, s)
  assert.equal(catchButterfly(restored), '')
  assert.deepEqual(pray(restored,rolls(0,.1)), {coins:20,food:'',surprise:''})
  assert.equal(restored.coins,60)
  assert.deepEqual(restored.daily,s.daily)
  assert.equal(catchButterfly(restored), '')
  assert.deepEqual(reload(restored),restored)
})

test('coin and seafood prizes split at 50 percent, with a separate 10 percent chance of a butterfly', () => {
  for (const reward of [0,.5-Number.EPSILON,.5,last]) {
    for (let n=0;n<100;n++) {
      const s = newGame()
      const gift = pray(s,rolls(reward,n/100,0,0))
      const coins = reward<.5 ? 20 : 0
      const food = coins ? '' : 'clam'
      const surprise = n<10 ? 'silver' : ''
      assert.deepEqual(gift,{coins,food,surprise})
      assert.equal(s.coins,coins)
      assert.equal(s.bag.clam||0,Number(!coins))
      assert.equal(s.bag.silver,undefined)
      assert.deepEqual(s.blessing,{date:today(),surprise,coins})
      assert.equal(dailyStatus(s).total,coins)
    }
  }
})

test('all six seafood prizes can stack with the contents of the basket', () => {
  for (const [n,id] of ingredients.entries()) {
    const s = newGame()
    s.bag[id] = 2
    const reward = pray(s,rolls(.5,.1,(n+.5)/ingredients.length))
    assert.deepEqual(reward,{coins:0,food:id,surprise:''})
    assert.equal(s.bag[id],3)
    assert.deepEqual(reload(s),s)
  }
})

test('the butterfly treasure table has the requested seven exact weights and prices', () => {
  const counts = {}
  for (let slot=0;slot<100;slot++) {
    const s = newGame()
    const {surprise} = pray(s,rolls(0,0,slot/100))
    counts[surprise] = (counts[surprise]||0)+1
    assert.equal(catchButterfly(s),surprise)
    assert.equal(s.bag[surprise],1)
  }
  assert.deepEqual(counts,{silver:25,gold:20,amethyst:18,emerald:15,ruby:12,catseye:7,diamond:3})
  assert.deepEqual(treasureValues,{silver:30,gold:60,amethyst:80,emerald:100,ruby:120,catseye:160,diamond:200})
})

test('changing pets or reloading cannot repeat a prayer or collect a pending butterfly twice', () => {
  let s = newGame()
  login(s)
  s.coins=150
  s.bag.diamond = 1
  assert.deepEqual(pray(s,rolls(.5,0,last,last)),{coins:0,food:'octopus',surprise:'diamond'})
  assert.equal(s.bag.diamond,1)
  assert.ok(adopt(s,'cat'))
  s = reload(s)
  const pending = structuredClone(s)
  assert.equal(pray(s,rolls()),null)
  assert.deepEqual(s,pending)
  assert.equal(catchButterfly(s),'diamond')
  assert.equal(s.bag.diamond,2)
  s = reload(s)
  assert.deepEqual(s.blessing,{date:today(),surprise:'',coins:0})
  const claimed = structuredClone(s)
  assert.equal(catchButterfly(s),'')
  assert.equal(pray(s,rolls()),null)
  assert.deepEqual(s,claimed)
})

test('local midnight expires an unclaimed butterfly both in play and on import', t => {
  let now = new Date(2028,1,28,23,59,59).getTime()
  t.mock.method(Date,'now',()=>now)
  const s = newGame()
  assert.equal(pray(s,rolls(0,0,.9)).surprise,'catseye')
  const old = structuredClone(s)
  now+=1000
  assert.equal(catchButterfly(s),'')
  assert.equal(s.blessing.surprise,'')
  assert.equal(s.bag.catseye,undefined)
  assert.equal(reload(old).blessing.surprise,'')
  dailyStatus(old)
  assert.equal(old.blessing.surprise,'')
  assert.deepEqual(pray(s,rolls(0,0,.25)),{coins:20,food:'',surprise:'gold'})
  assert.equal(s.blessing.date,'2028-2-29')
  assert.equal(catchButterfly(s),'gold')
  assert.equal(s.coins,40)
})

test('each sale immediately pays its full value for exactly one treasure', () => {
  for (const [id,value] of Object.entries(treasureValues)) {
    let s = newGame()
    assert.ok(names[id])
    s.bag[id]=2
    const day = dailyStatus(s)
    for (let n=1;n<=2;n++) {
      s = reload(s)
      assert.equal(sellTreasure(s,id),value)
      assert.equal(s.bag[id],2-n)
      assert.equal(s.coins,n*value)
      assert.deepEqual(dailyStatus(s),day)
    }
    const empty = structuredClone(s)
    assert.equal(sellTreasure(s,id),0)
    assert.deepEqual(s,empty)
  }
})

test('invalid sales cannot consume other items or credit coins', () => {
  const s = newGame()
  s.bag.gold=1
  s.bag.octopus=1
  const old = structuredClone(s)
  for (const id of ['corn','yarn','octopus','diamond','constructor','__proto__',null,['gold']]) {
    assert.equal(sellTreasure(s,id),0)
  }
  assert.deepEqual(s,old)
})

test('prayer and treasure sales are paid in full even after the daily coin allowance is exhausted', () => {
  const s = newGame()
  login(s)
  for (let i=0;i<10;i++) {
    const q = question(s)
    answer(s,q,q.answer)
  }
  for (let i=0;i<5;i++) {
    const round = s.sand.rounds
    for (let j=0;j<24&&s.sand.rounds===round;j++) digClam(s,s.sand.target,()=>0)
  }
  const day = dailyStatus(s)
  assert.equal(s.coins,100)
  assert.equal(day.total,100)
  assert.deepEqual(pray(s,rolls(0,0,last)),{coins:20,food:'',surprise:'diamond'})
  assert.equal(s.coins,120)
  // The wish pays outside the three allowances, but the panel total does count
  // it, so only the prayer row moves: no purse gains a coin it never paid.
  const after = dailyStatus(reload(s))
  assert.deepEqual({...after,total:after.total-20,prayer:0},day)
  assert.equal(after.prayer,20)
  assert.equal(after.total,120)
  assert.equal(sellTreasure(s,'diamond'),0)
  assert.equal(catchButterfly(s),'diamond')
  assert.equal(sellTreasure(s,'diamond'),200)
  assert.equal(s.coins,320)
  assert.deepEqual(dailyStatus(reload(s)),after)
})

test('invalid dates, absent fields and unknown or non-treasure butterfly gifts are rejected', () => {
  const s = newGame()
  for (const blessing of [
    null, false, [], {}, {date:today()}, {surprise:''}, {date:'',surprise:'gold'},
    ...[null,5,'tomorrow','2026-2-29','2028-13-1'].map(date=>({date,surprise:''})),
    ...[null,42,'clam','leaf','unknown','constructor',['gold']].map(surprise=>({date:today(),surprise}))
  ]) assert.throws(()=>reload({...s,blessing}))
})
