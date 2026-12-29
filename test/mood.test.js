import test from 'node:test'
import assert from 'node:assert/strict'
import {
  newGame,validate,animals,adopt,canGoOut,canSkill,useSkill,food,cans,feed,foodMood,
  moodValue,toys,toyXp,toyMood,playWithToy,addXp,redeemUnicorn,unicornCost,xpThresholds
} from '../src/game.js'

const week=7*24*60*60*1000,point=week/100
const reload=s=>validate(JSON.parse(JSON.stringify(s)))

function invite(s,id){
  if(id!=='unicorn')return adopt(s,id)
  s.xp=xpThresholds[19]
  s.mushroom.invitation=true
  s.kingdom.relics=unicornCost
  return redeemUnicorn(s)
}

test('mood runs on elapsed milliseconds for exactly seven days, including multiple reloads',t=>{
  const start=Date.now()
  let now=start
  t.mock.method(Date,'now',()=>now)
  let s=newGame()
  for(const [elapsed,expected] of [
    [-1,100],[0,100],[point-1,100],[point,99],[week/2,50],[week-1,1],[week,0],[week*2,0]
  ]){
    now=start+elapsed
    s=reload(s)
    const p=s.friends.dog
    assert.equal(p.moodUntil,start+week)
    assert.equal(moodValue(p),expected)
    assert.equal(canGoOut(p),expected>0)
    assert.equal(canSkill(s,'dog'),expected>0)
  }
})

test('old pets start at full mood exactly once and an expired timestamp stays expired',t=>{
  const s=newGame()
  s.coins=500
  for(const id of Object.keys(animals))assert.ok(invite(s,id))
  const start=Date.now()
  let now=start
  t.mock.method(Date,'now',()=>now)
  for(const p of Object.values(s.friends))delete p.moodUntil
  s.friends.cat.moodUntil=0
  const restored=reload(s)
  now+=week/2
  const saved=reload(restored)
  for(const [id,p] of Object.entries(saved.friends)){
    assert.deepEqual(p,{...s.friends[id],moodUntil:id==='cat'?0:start+week})
    assert.equal(moodValue(p),id==='cat'?0:50)
  }
  for(const bad of [-1,1.5,'100',null,false,Infinity,Number.MAX_SAFE_INTEGER+1]){
    saved.friends.dog.moodUntil=bad
    assert.throws(()=>validate(saved))
  }
})

test('no species can spend fullness or leave home at zero mood, and food cheers it up',()=>{
  const s=newGame()
  s.coins=1000
  for(const id of Object.keys(animals)){
    assert.ok(invite(s,id))
    const p=s.friends[id]
    p.moodUntil=0
    assert.equal(canGoOut(p),false)
    assert.equal(canSkill(s,id),false)
    assert.equal(useSkill(s,id),false)
    assert.equal(p.fullness,80)
    s.bag.corn=1
    feed(s,'corn')
    assert.equal(moodValue(p),5)
    assert.equal(canGoOut(p),true)
    assert.equal(useSkill(s,id),true)
    assert.equal(p.fullness,75)
    p.fullness=9
    assert.equal(canGoOut(p),false)
  }
})

test('each suitable meal restores five points even on a full stomach, up to 100',()=>{
  assert.equal(foodMood,5)
  const now=Date.now()
  for(const item of food){
    const s=newGame()
    s.coins=500
    if(cans.includes(item))assert.ok(invite(s,item.slice(0,-3)))
    const p=s.friends[s.active]
    p.fullness=100
    p.moodUntil=now+94*point+17
    s.bag[item]=2
    assert.ok(feed(s,item,now))
    assert.equal(p.moodUntil,now+99*point+17)
    assert.equal(moodValue(p,now),100)
    assert.ok(feed(s,item,now))
    assert.equal(p.moodUntil,now+week)
    assert.equal(feed(s,item,now+point),null)
    assert.equal(p.moodUntil,now+week)
  }
})

test('a reusable toy helps the selected resident even at zero mood and zero fullness',()=>{
  assert.deepEqual(toyXp,{ball:5,duck:7,frisbee:10})
  assert.deepEqual(toyMood,{ball:30,duck:35,frisbee:40})
  for(const item of toys){
    const s=newGame()
    s.coins=500
    adopt(s,'cat')
    const cat=structuredClone(s.friends.cat),p=s.friends.dog
    Object.assign(p,{moodUntil:0,fullness:0,affection:28})
    s.bag[item]=1
    const now=Date.now()
    assert.deepEqual(playWithToy(s,'dog',item,now),{xp:toyXp[item],mood:toyMood[item],prize:true})
    assert.equal(s.bag.yarn,2)
    assert.equal(p.moodUntil,now+toyMood[item]*point)
    assert.equal(canGoOut(p,now),false)
    const next=now+point/2
    assert.deepEqual(playWithToy(s,'dog',item,next),{xp:toyXp[item],mood:toyMood[item],prize:false})
    assert.equal(p.moodUntil,now+2*toyMood[item]*point)
    assert.equal(s.xp,2*toyXp[item])
    assert.equal(s.active,'cat')
    assert.deepEqual(s.friends.cat,cat)
    assert.equal(s.bag[item],1)
    assert.equal(p.played,2)
    assert.equal(p.affection,32)
    assert.equal(p.fullness,0)
    assert.deepEqual(reload(s),s)
  }
})

test('toy rewards respect both caps and keep restoring mood after daily XP runs out',()=>{
  const s=newGame(),p=s.friends.dog,now=Date.now()
  addXp(s,98)
  p.moodUntil=now+99*point
  s.bag.duck=1
  assert.deepEqual(playWithToy(s,'dog','duck',now),{xp:2,mood:1,prize:false})
  assert.equal(p.moodUntil,now+week)
  assert.deepEqual(playWithToy(s,'dog','duck',now),{xp:0,mood:0,prize:false})
  p.moodUntil=0
  assert.deepEqual(playWithToy(s,'dog','duck',now),{xp:0,mood:35,prize:true})
  assert.equal(moodValue(p,now),35)
  assert.equal(s.xp,100)
})

test('only an owned toy and an available resident can trigger a reward',()=>{
  const s=newGame()
  s.coins=400
  for(const id of Object.keys(animals))adopt(s,id)
  s.bag.ball=1
  s.bag.duck=0
  const away=Object.keys(animals).find(id=>!s.residents.includes(id))
  assert.ok(away)
  const before=structuredClone(s)
  for(const [id,item] of [
    [away,'ball'],['unknown','ball'],[s.active,'apple'],[s.active,'frisbee'],[s.active,'duck'],[s.active,'__proto__']
  ]){
    assert.equal(playWithToy(s,id,item),null)
    assert.deepEqual(s,before)
  }
})
