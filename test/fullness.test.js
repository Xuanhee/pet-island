import test from 'node:test'
import assert from 'node:assert/strict'
import {newGame,validate,adopt,animals,settleFullness,drainFullness,canGoOut} from '../src/game.js'

const week=7*24*60*60*1000,point=week/100,playStep=30*1000
// The screen ticks roughly twice a second, so the play budget arrives in small
// slices and never hits the per-call ceiling.
const tick=520
const reload=s=>validate(JSON.parse(JSON.stringify(s)))

function pet(fullness=80,at=Date.now()){
  return {name:'小狗',affection:25,fullness,moodUntil:at+week,outfit:'none',fed:0,played:0,fullnessAt:at,fullnessPlay:0}
}

test('real time alone starves one point per hundredth of the week',()=>{
  const now=Date.now(),p=pet(80,now)
  assert.equal(settleFullness(p,now),80)
  assert.equal(settleFullness(p,now+point-1),80)
  assert.equal(settleFullness(p,now+point),79)
  assert.equal(settleFullness(p,now+point*3.5),77)
  assert.equal(p.fullnessAt,now+point*3)
  assert.equal(p.fullnessPlay,0)
})

test('ten minutes of play costs twenty points on top of the clock',()=>{
  const now=Date.now(),p=pet(80,now)
  // A partial slice is banked, never rounded away.
  assert.equal(settleFullness(p,now,playStep-1000),80)
  assert.equal(p.fullnessPlay,playStep-1000)
  assert.equal(settleFullness(p,now,1000),79)
  assert.equal(p.fullnessPlay,0)
  // 600 one-second slices = ten minutes = twenty points.
  for(let i=0;i<600;i++)settleFullness(p,now,1000)
  assert.equal(p.fullness,79-20)
  assert.equal(p.fullnessPlay,0)
})

test('tick-sized slices add up to exactly two points a minute',()=>{
  const now=Date.now(),p=pet(80,now)
  const slices=Math.ceil(60*1000/tick)
  for(let i=0;i<slices;i++)settleFullness(p,now,tick)
  assert.equal(p.fullness,78)
  assert.equal(p.fullnessPlay,slices*tick-60*1000)
  assert.ok(p.fullnessPlay<playStep)
})

test('one call can never bill more than its own ceiling, so a stalled frame is not a lost day',()=>{
  const now=Date.now(),p=pet(80,now)
  assert.equal(settleFullness(p,now,10*60*1000),79)
  assert.equal(p.fullnessPlay,0)
})

test('fullness never drops below zero and a clock that jumps back cannot refund play time',()=>{
  const now=Date.now(),p=pet(1,now)
  settleFullness(p,now,playStep)
  assert.equal(p.fullness,0)
  settleFullness(p,now-5000,playStep)
  assert.equal(p.fullness,0)
  assert.equal(p.fullnessAt,now-5000)
  assert.equal(canGoOut(p,now),false)
})

test('only the partner being played with pays the play cost, everyone pays the clock',()=>{
  const now=Date.now(),s=newGame()
  s.coins=animals.cat.price
  assert.ok(adopt(s,'cat'))
  for(const p of Object.values(s.friends))Object.assign(p,{fullness:80,fullnessAt:now,fullnessPlay:0})
  s.active='dog'
  assert.equal(drainFullness(s,now,playStep),1)
  assert.equal(s.friends.dog.fullness,79)
  assert.equal(s.friends.cat.fullness,80)
  // Real time still reaches every partner, including the ones left at home.
  assert.equal(drainFullness(s,now+point,0),2)
  assert.equal(s.friends.dog.fullness,78)
  assert.equal(s.friends.cat.fullness,79)
  assert.equal(drainFullness(s,now+point,0),0)
})

test('a saved play remainder survives a reload and stays inside its window',()=>{
  const now=Date.now(),s=newGame(),p=s.friends.dog
  Object.assign(p,{fullness:80,fullnessAt:now,fullnessPlay:0})
  settleFullness(p,now,20*1000)
  assert.equal(reload(s).friends.dog.fullnessPlay,20000)
  p.fullnessPlay=playStep
  assert.throws(()=>validate(s))
  p.fullnessPlay=playStep-1
  assert.equal(reload(s).friends.dog.fullnessPlay,playStep-1)
  p.fullnessPlay=-1
  assert.throws(()=>validate(s))
})