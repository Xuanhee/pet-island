import test from 'node:test'
import assert from 'node:assert/strict'
import {createTuningSync, tuningFields} from '../src/tuning.js'
import {newGame, addXp, question, answer, login, playerRank} from '../src/game.js'

// A parent save writes the same numbers into the save and into the device
// settings. The settings copy used to be re-applied on every one-second tick,
// which rolled the wallet and the experience back to whatever the parent had
// stored. These tests pin the fix: only a real parent change may write.
const settings={level:'10',rewards:10,exp:0,coins:40,tickets:0}

test('the first read records the stored settings without touching the save',()=>{
  const sync=createTuningSync()
  assert.equal(sync.pull(settings),null)
  assert.equal(sync.pull(settings),null)
})

test('an unchanged snapshot never reports a change, however often it is read',()=>{
  const sync=createTuningSync()
  sync.pull(settings)
  for(let i=0;i<50;i++)assert.equal(sync.pull({...settings}),null)
})

test('only the field the parent edited is reported, and only once',()=>{
  const sync=createTuningSync()
  sync.pull(settings)
  const changed=sync.pull({...settings,coins:500})
  assert.deepEqual(changed,{coins:500})
  assert.equal(sync.pull({...settings,coins:500}),null)
})

test('a parent write becomes the baseline so it is not replayed over earnings',()=>{
  const sync=createTuningSync()
  sync.pull(settings)
  sync.note({...settings,coins:300})
  assert.equal(sync.pull({...settings,coins:300}),null)
})

test('coins the child earns survive every tick after the parent saved',()=>{
  const sync=createTuningSync()
  const s=newGame()
  s.level='10'
  s.limit=10
  // The parent saved a wallet of 40; the child then answered questions.
  const stored={level:'10',rewards:10,exp:0,coins:40,tickets:0}
  sync.note(stored)
  sync.pull(stored)
  for(let i=0;i<5;i++){
    const q=question(s)
    answer(s,q,q.answer)
  }
  assert.equal(s.coins,10)
  for(let tick=0;tick<10;tick++){
    // The stored settings still say 40. That is stale, not an instruction.
    assert.equal(sync.pull(stored),null)
  }
  assert.equal(s.coins,10)
})

test('experience the child earns survives every tick after the parent saved',()=>{
  const sync=createTuningSync()
  const s=newGame()
  s.level='10'
  s.limit=10
  const stored={level:'10',rewards:10,exp:0,coins:s.coins,tickets:0}
  sync.note(stored)
  sync.pull(stored)
  for(let i=0;i<4;i++)addXp(s,5)
  assert.equal(s.xp,20)
  assert.equal(s.xpDay.count,20)
  for(let tick=0;tick<10;tick++)assert.equal(sync.pull(stored),null)
  assert.equal(s.xp,20)
  assert.equal(s.xpDay.count,20)
  assert.equal(playerRank(s).level,2)
})

test('a parent edit still lands, and the child keeps earning afterwards',()=>{
  const sync=createTuningSync()
  sync.pull(settings)
  const s=newGame()
  s.level='10'
  s.limit=10
  s.coins=40
  const changed=sync.pull({...settings,coins:900,exp:120})
  assert.deepEqual(changed,{exp:120,coins:900})
  s.coins=changed.coins
  s.xp=changed.exp
  s.xpDay.count=Math.min(s.xpDay.count,changed.exp)
  assert.equal(s.xpDay.count,0)
  addXp(s,10)
  assert.equal(s.xp,130)
  for(let tick=0;tick<5;tick++)assert.equal(sync.pull({...settings,coins:900,exp:120}),null)
  assert.equal(s.xp,130)
  assert.equal(s.coins,900)
})

test('a locked or unreadable settings store reports nothing at all',()=>{
  const sync=createTuningSync()
  sync.pull(settings)
  assert.equal(sync.pull({level:null,rewards:null,exp:null,coins:null,tickets:null}),null)
  assert.equal(sync.pull({level:null,rewards:null,exp:null,coins:null,tickets:null}),null)
})

test('the daily login bonus is not undone by the stored snapshot',()=>{
  const sync=createTuningSync()
  const s=newGame()
  s.level='10'
  s.limit=10
  sync.note({level:s.level,rewards:s.limit,exp:s.xp,coins:s.coins,tickets:0})
  sync.pull({level:s.level,rewards:s.limit,exp:s.xp,coins:0,tickets:0})
  login(s)
  assert.equal(s.coins,40)
  for(let tick=0;tick<5;tick++)assert.equal(sync.pull({level:s.level,rewards:s.limit,exp:s.xp,coins:0,tickets:0}),null)
  assert.equal(s.coins,40)
})

test('the sync covers exactly the five parent fields',()=>{
  assert.deepEqual(tuningFields,['level','rewards','exp','coins','tickets'])
})