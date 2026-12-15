import test from 'node:test'
import assert from 'node:assert/strict'
import {
  newGame,validate,today,question,answer,hint,answerFishing,fishingLeft,
  garden,cropQuestion,answerCrop,cropLeft,dailyStatus,adopt
} from '../src/game.js'

const reload=s=>validate(JSON.parse(JSON.stringify(s)))
const wrong=q=>q.options.find(n=>n!==q.answer)
function solve(s,submit=answer){
  const q=question(s)
  return submit(s,q,q.answer)
}

test('a miss spends one cast, closes that question and records a mistake without paying',()=>{
  const s=newGame(),q=question(s),before=structuredClone(s)
  const n=wrong(q)
  assert.deepEqual(answerFishing(s,q,n),{miss:true})
  assert.equal(q.done,true)
  assert.deepEqual(q.tried,[n])
  assert.equal(s.total,1)
  assert.equal(s.first,0)
  assert.equal(s.xp,0)
  assert.equal(fishingLeft(s),9)
  assert.deepEqual(s.last,{a:q.a,op:q.op,b:q.b})
  assert.deepEqual(s.recent,[{...s.last,answer:q.answer,ok:false,miss:true}])
  for(const key of ['coins','daily','cropDay','bag','friends'])assert.deepEqual(s[key],before[key])
  const settled=reload(s)
  for(const k of q.options)assert.equal(answerFishing(s,q,k),null)
  assert.equal(answer(s,q,q.answer),null)
  assert.deepEqual(s,settled)
})

test('ten selections are shared by all pets, survive reloads and include both hits and misses',()=>{
  let s=newGame()
  s.coins=45
  assert.ok(adopt(s,'cat'))
  for(let i=0;i<10;i++){
    assert.equal(fishingLeft(s),10-i)
    assert.ok(adopt(s,i%2?'cat':'dog'))
    const q=question(s)
    const hit=i%2===0
    const result=answerFishing(s,q,hit?q.answer:wrong(q))
    assert.deepEqual(result,hit?{miss:false,coins:5,bonus:i===8,rewarded:true}:{miss:true})
    assert.equal(answerFishing(s,q,q.answer),null)
    s=reload(s)
  }
  assert.equal(s.total,10)
  assert.equal(s.first,5)
  assert.equal(s.xp,25)
  assert.equal(s.coins,25)
  assert.equal(s.bag.fish,5)
  assert.equal(dailyStatus(s).used,5)
  assert.equal(fishingLeft(s),0)
  const sixth=question(s),before=structuredClone(s)
  for(const k of sixth.options)assert.equal(answerFishing(s,sixth,k),null)
  assert.equal(sixth.done,false)
  assert.deepEqual(s,before)
  assert.equal(solve(s).coins,5)
})

test('ordinary questions and crop quizzes never spend casts, paid catches share quiz bonuses and free catches still grant fish',()=>{
  const s=newGame()
  s.limit=5
  for(let i=0;i<4;i++)solve(s)
  assert.ok(garden(s,2,'corn'))
  assert.ok(garden(s,2,'water'))
  const crop=cropQuestion(s,2)
  assert.equal(answerFishing(s,crop,crop.answer),null)
  assert.ok(answerCrop(s,crop,crop.answer))
  assert.equal(fishingLeft(s),10)
  assert.deepEqual(solve(s,answerFishing),{miss:false,rewarded:true,coins:10,bonus:true})
  assert.equal(s.bag.yarn,2)
  assert.equal(dailyStatus(s).left,0)
  for(let i=0;i<4;i++){
    assert.deepEqual(solve(s,answerFishing),{miss:false,rewarded:false,coins:0,bonus:false})
  }
  assert.equal(s.coins,50)
  assert.equal(s.bag.fish,5)
  assert.equal(s.bag.yarn,2)
  assert.equal(s.total,10)
  assert.equal(s.first,10)
  assert.equal(s.xp,50)
  assert.equal(cropLeft(s),4)
  assert.equal(fishingLeft(s),5)
  assert.deepEqual(reload(s),s)
})

test('unselected, superseded, invalid and ruled-out options do not use the fishing allowance',()=>{
  const s=newGame()
  s.coins=45
  assert.ok(adopt(s,'cat'))
  const before=structuredClone(s)
  const old=question(s),q=question(s)
  assert.equal(answerFishing(s,old,old.answer),null)
  assert.equal(answerFishing(s,null,1),null)
  assert.equal(answerFishing(s,{...q},q.answer),null)
  assert.equal(answerFishing(reload(s),q,q.answer),null)
  for(const n of [-1,'0',undefined,NaN,101])assert.equal(answerFishing(s,q,n),null)
  assert.deepEqual(s,before)
  const ruledOut=hint(s,q)
  assert.ok(q.options.includes(ruledOut)&&ruledOut!==q.answer)
  assert.equal(s.friends.cat.fullness,60)
  assert.equal(answerFishing(s,q,ruledOut),null)
  assert.equal(fishingLeft(s),10)
  assert.ok(answerFishing(s,q,q.answer))
  const practice=question(s)
  assert.equal(answer(s,practice,wrong(practice)),false)
  assert.equal(answerFishing(s,practice,practice.answer),null)
  assert.ok(answer(s,practice,practice.answer))
  assert.equal(fishingLeft(s),9)
  assert.equal(s.recent[0].ok,false)
  assert.equal(s.recent[0].miss,undefined)
})

test('a new local date refreshes casts and rejects yesterday’s unselected question',t=>{
  let clock=new Date(2028,1,28,23,59,59).getTime()
  t.mock.method(Date,'now',()=>clock)
  const s=newGame()
  for(let i=0;i<10;i++)solve(s,answerFishing)
  assert.equal(fishingLeft(s),0)
  assert.equal(s.daily.count,10)
  assert.deepEqual(reload(s),s)
  const late=question(s)
  clock+=1000
  assert.equal(answerFishing(s,late,late.answer),null)
  assert.equal(fishingLeft(s),10)
  assert.deepEqual(s.fishingDay,{date:'2028-2-29',count:0})
  assert.equal(solve(s,answerFishing).coins,5)
  assert.equal(s.bag.fish,11)
  assert.equal(s.daily.count,1)
  assert.deepEqual(reload(s),s)
})

test('legacy histories remain intact and inconsistent fishing counts or miss records are rejected',()=>{
  const old=newGame()
  const ordinary=question(old)
  answer(old,ordinary,wrong(ordinary))
  answer(old,ordinary,ordinary.answer)
  delete old.fishingDay
  const s=reload(old)
  assert.deepEqual(s,{...old,fishingDay:{date:today(),count:0}})
  const q=question(s)
  answerFishing(s,q,wrong(q))
  for(const fishingDay of [null,[],{},false,{date:today()},{date:'2027-2-29',count:0},
    ...[null,-1,1.5,'1',11].map(count=>({date:today(),count}))]){
    assert.throws(()=>reload({...s,total:10,fishingDay}))
  }
  assert.throws(()=>reload({...s,fishingDay:{date:today(),count:3}}))
  assert.throws(()=>reload({...s,fishingDay:{date:today(),count:2},cropDay:{date:today(),count:1}}))
  assert.throws(()=>reload({...s,daily:{...s.daily,count:2,math:10}}))
  assert.throws(()=>reload({...s,first:1}))
  for(const miss of [null,1,'true',{}])assert.throws(()=>reload({...s,recent:[{...s.recent[0],miss}]}))
  assert.throws(()=>reload({...s,first:1,recent:[{...s.recent[0],ok:true}]}))
  for(let i=0;i<12;i++)solve(s)
  assert.equal(s.recent.length,10)
  assert.equal(s.first,12)
  assert.equal(s.total,14)
  assert.deepEqual(reload(s),s)
})
