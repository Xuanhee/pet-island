import test from 'node:test'
import assert from 'node:assert/strict'
import {
  newGame,validate,xpThresholds,finishLesson,lessonMask,pearlCount,hasPearl,xpLimit,
  allLessons,lessonCount,queenProgress,solveQueenQuestion,today
} from '../src/game.js'

function visit(){
  const s=newGame()
  s.xp=xpThresholds[19]
  s.mushroom.invitation=true
  return s
}
const reload=s=>validate(JSON.parse(JSON.stringify(s)))
const teachers=[0,1,2,3,4,5,6]
function oldVisit(){
  const s=visit()
  delete s.kingdom.lessons
  delete s.kingdom.keptPearls
  return s
}
test('pre-lesson saves keep existing bloom pearls and the queen’s separate ledger',()=>{
  const old=oldVisit()
  Object.assign(old.kingdom,{blooms:7,relics:47,answered:2,day:'2026-12-14'})
  const s=reload(old)
  assert.equal(pearlCount(s),1)
  assert.equal(lessonMask(s,2),7)
  assert.equal(lessonMask(s,7),0)
  assert.deepEqual(s.kingdom,{...old.kingdom,lessons:[0,0,7,0,0,0,0],keptPearls:4})
  assert.deepEqual(reload(s),s)
})
test('legacy packed scores go into the first three slots, without mixing up yellow or issuing more XP',()=>{
  const old=oldVisit()
  Object.assign(old.kingdom,{stars:5,blooms:5,lessons:7|(3<<3)|(4<<6)|(1<<12)|(7<<15)})
  let s=reload(old)
  assert.deepEqual(s.kingdom.lessons,[7,3,5,4,0,1,7])
  assert.equal(s.kingdom.keptPearls,65)
  assert.equal(pearlCount(s),2)
  assert.equal(s.xp,old.xp)
  for(const id of teachers){
    assert.equal(hasPearl(s,id),id===0||id===6)
    for(let k=0;k<3;k++)if(lessonMask(s,id)&(1<<k))assert.equal(finishLesson(s,id,k),false)
  }
  assert.deepEqual(s,reload(old))
  assert.ok(finishLesson(s,1,2))
  s=reload(s)
  assert.equal(lessonMask(s,1),7)
  assert.ok(!hasPearl(s,1))
  assert.equal(s.kingdom.keptPearls,65)
  assert.equal(s.kingdom.blooms,5)
  assert.equal(s.kingdom.stars,5)
  assert.equal(s.xp,old.xp+10)
})
test('preserved partial flowers can light the palace but cannot grant an early yellow pearl',()=>{
  const old=oldVisit()
  Object.assign(old.kingdom,{blooms:6,lessons:0})
  const s=reload(old)
  assert.ok(finishLesson(s,2,0))
  assert.equal(s.kingdom.blooms,7)
  assert.ok(!hasPearl(reload(s),2))
  for(let level=3;level<10;level++)assert.ok(finishLesson(s,2,level))
  assert.ok(hasPearl(reload(s),2))
})
test('all seven old pearls remain in the collection while playing the seven extra levels',()=>{
  const old=oldVisit()
  Object.assign(old.kingdom,{lessons:0x3ffff,blooms:7})
  let s=reload(old)
  assert.deepEqual(s.kingdom.lessons,Array(7).fill(7))
  assert.equal(s.kingdom.keptPearls,127)
  for(const id of teachers)for(let n=3;n<10;n++){
    assert.ok(hasPearl(s,id))
    assert.ok(finishLesson(s,id,n))
    s=reload(s)
    assert.equal(pearlCount(s),7)
  }
  assert.deepEqual(s.kingdom.lessons,Array(7).fill(1023))
  assert.equal(s.kingdom.keptPearls,127)
})
test('invalid old and new lesson masks and unearned legacy pearls cannot be loaded',()=>{
  const old=oldVisit()
  for(const lessons of [null,'1',1.3,-1,0x40000,{},[7]]){
    assert.throws(()=>reload({...old,kingdom:{...old.kingdom,lessons}}))
  }
  const s=visit(),masks=Array(7).fill(0)
  const bad=patch=>assert.throws(()=>reload({...s,kingdom:{...s.kingdom,...patch}}))
  for(const lessons of [[],masks.slice(1),[...masks,0],null,{},undefined,0,0x3ffff])bad({lessons})
  for(const id of teachers){
    bad({keptPearls:1<<id})
    for(const mask of [-1,'2',1.5,null,1024,{},[]]){
      const lessons=masks.slice()
      lessons[id]=mask
      bad({lessons})
    }
  }
  for(const keptPearls of [-1,128,1.2,null,'0',undefined])bad({keptPearls})
})
test('all 70 lessons can be played out of order without changing a different score or the queen’s round',t=>{
  t.mock.method(Date,'now',()=>new Date(2028,3,10,12).getTime())
  assert.equal(lessonCount,10)
  assert.equal(allLessons,1023)
  let s=visit()
  const {coins,xp}=s,daily=structuredClone(s.daily)
  const date=today()
  s.kingdom.relics=49
  assert.ok(solveQueenQuestion(s,date,0))
  assert.ok(solveQueenQuestion(s,date,1))
  const expected=Array(7).fill(0)
  let count=0
  for(const level of [9,0,7,5,2,8,1,4,3,6]){
    for(const id of [4,1,6,0,3,2,5]){
      assert.equal(finishLesson(s,id,level),true)
      count++
      expected[id]|=1<<level
      s=reload(s)
      assert.deepEqual(s.kingdom.lessons,expected)
      assert.equal(lessonMask(s,id),expected[id])
      assert.equal(hasPearl(s,id),level===6)
      assert.equal(pearlCount(s),Math.max(0,count-63))
      assert.equal(s.xp,xp+Math.min(xpLimit,10+10*count))
      const before=structuredClone(s)
      assert.equal(finishLesson(s,id,level),false)
      assert.deepEqual(s,before)
    }
  }
  assert.equal(count,70)
  assert.equal(s.kingdom.keptPearls,0)
  assert.equal(pearlCount(reload(s)),7)
  assert.equal(s.kingdom.relics,49)
  assert.equal(queenProgress(s),2)
  assert.ok(solveQueenQuestion(s,date,2))
  assert.equal(s.kingdom.relics,50)
  assert.equal(pearlCount(s),7)
  assert.equal(s.coins,coins)
  assert.deepEqual(s.daily,daily)
  assert.equal(s.xpDay.count,xpLimit)
})
test('a partial or capped reward stays cleared after midnight, only new lessons pay on the next day',t=>{
  let now=new Date(2028,1,28,23,59,59).getTime()
  t.mock.method(Date,'now',()=>now)
  let s=visit()
  const xp=s.xp
  s.xpDay.count=xpLimit-5
  assert.ok(finishLesson(s,3,8))
  assert.equal(s.xp,xp+5)
  assert.ok(finishLesson(s,3,9))
  assert.equal(s.xp,xp+5)
  now+=1000
  s=reload(s)
  assert.equal(lessonMask(s,3),768)
  assert.equal(finishLesson(s,3,8),false)
  assert.equal(finishLesson(s,3,9),false)
  assert.ok(finishLesson(s,2,9))
  assert.equal(s.xp,xp+15)
  assert.deepEqual(s.xpDay,{date:today(),count:10})
})
test('unsupported hosts, levels or missing invitations cannot change a saved game',()=>{
  const s=visit(),old=structuredClone(s)
  for(const n of [-1,7,'1',null,1.2,NaN]){
    assert.equal(finishLesson(s,n,0),false)
    assert.equal(lessonMask(s,n),0)
    assert.equal(hasPearl(s,n),false)
  }
  for(const n of [-1,10,11,'1',null,.5,NaN])assert.equal(finishLesson(s,4,n),false)
  assert.deepEqual(s,old)
  s.mushroom.invitation=false
  assert.ok(!finishLesson(s,4,0))
  s.xp=0
  s.mushroom.invitation=true
  assert.ok(!finishLesson(s,4,0))
  assert.deepEqual(s.kingdom,old.kingdom)
})
