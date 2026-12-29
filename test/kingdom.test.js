import test from 'node:test'
import assert from 'node:assert/strict'
import {
  newGame,validate,today,xpThresholds,invitationCost,redeemInvitation,canVisitKingdom,
  startStarHunt,lightStar,finishLesson,bloomChapters,hasPearl,queenProgress,solveQueenQuestion,unicornCost,
  redeemUnicorn,adopt,animals,homeLimit,feed,skillCost,summonGem,treasureValues
} from '../src/game.js'

const reload=s=>validate(JSON.parse(JSON.stringify(s)))
function rejected(s,action,expected=false){
  const before=structuredClone(s)
  assert.equal(action(),expected)
  assert.deepEqual(s,before)
}
function visitor(){
  const s=newGame()
  s.xp=xpThresholds[19]
  s.mushroom.tickets=invitationCost
  assert.ok(redeemInvitation(s))
  return s
}
function palace(){
  const s=visitor()
  for(const i of [0,1,2])assert.ok(lightStar(s,i))
  return s
}
function rider(){
  const s=palace()
  s.kingdom.relics=unicornCost
  assert.ok(redeemUnicorn(s))
  return s
}

test('new kingdoms and both earlier save formats retain pets, inventory and existing progress',()=>{
  const s=visitor()
  const fresh={stars:0,blooms:0,lessons:Array(7).fill(0),keptPearls:0,relics:0,day:'',answered:0,summoned:''}
  assert.deepEqual(s.kingdom,fresh)
  s.friends.dog.name='豆豆'
  s.bag.apple=17
  const legacy=structuredClone(s)
  delete legacy.kingdom
  assert.deepEqual(reload(legacy),s)
  legacy.kingdom={stars:7,blooms:5}
  const restored=reload(legacy)
  assert.deepEqual(restored,{...s,kingdom:{...fresh,stars:7,blooms:5,lessons:[0,0,5,0,0,0,0]}})
  assert.deepEqual(reload(restored),restored)
  legacy.kingdom.blooms=7
  const complete=reload(legacy)
  assert.equal(complete.kingdom.keptPearls,4)
  assert.ok(hasPearl(complete,2))
  assert.deepEqual(reload(complete),complete)
})

test('corrupt masks, relic counts, dates and unanswered state cannot be restored',()=>{
  const s=visitor()
  for(const kingdom of [null,[],{},false])assert.throws(()=>reload({...s,kingdom}))
  for(const patch of [
    {stars:8},{stars:-1},{blooms:'1'},{blooms:2.5},{blooms:8},{relics:-1},{relics:1.2},
    {day:'2027-2-29'},{answered:1,day:''},{answered:4,day:today()},{answered:-1},
    {summoned:today()}
  ])assert.throws(()=>reload({...s,kingdom:{...s.kingdom,...patch}}))
  const unicorn=rider()
  unicorn.kingdom.summoned='2028-2-30'
  assert.throws(()=>reload(unicorn))
})

test('the permanent invitation and level 20 are both required for kingdom activities',()=>{
  assert.equal(invitationCost,10)
  const s=newGame()
  s.xp=xpThresholds[19]
  s.mushroom.tickets=invitationCost-1
  rejected(s,()=>redeemInvitation(s))
  s.kingdom.relics=unicornCost
  function checkClosed(){
    assert.equal(canVisitKingdom(s),false)
    rejected(s,()=>lightStar(s,0))
    rejected(s,()=>finishLesson(s,2,0))
    rejected(s,()=>solveQueenQuestion(s,today(),0))
    rejected(s,()=>redeemUnicorn(s))
  }
  checkClosed()
  s.mushroom.tickets=invitationCost*2
  assert.ok(redeemInvitation(s))
  assert.equal(s.mushroom.tickets,invitationCost)
  rejected(s,()=>redeemInvitation(s))
  s.xp--
  checkClosed()
  s.xp++
  assert.equal(canVisitKingdom(reload(s)),true)
})

test('distinct stars resume after reload and replay never closes the palace or pays a bloom twice',()=>{
  let s=visitor()
  assert.equal(startStarHunt(s),0)
  for(const index of [-1,10,'1',1.5,null]){
    rejected(s,()=>lightStar(s,index))
    rejected(s,()=>finishLesson(s,2,index))
  }
  rejected(s,()=>lightStar(s,3))
  assert.ok(lightStar(s,2))
  lightStar(s,2)
  assert.equal(startStarHunt(s),4)
  assert.ok(lightStar(s,0))
  s=reload(s)
  assert.equal(startStarHunt(s),5)
  assert.ok(lightStar(s,1))
  assert.equal(s.kingdom.stars,7)
  assert.equal(startStarHunt(s),0)
  assert.ok(lightStar(s,1))
  assert.equal(s.kingdom.stars,7)
  const xp=s.xp
  assert.deepEqual(bloomChapters,[[0,1,2],[3,4,5],[6,7,8,9]])
  const levels=[9,7,6,5,3,4,8,2,0,1]
  for(const [step,index] of levels.entries()){
    assert.ok(finishLesson(s,2,index))
    s=reload(s)
    assert.equal(s.kingdom.blooms,[0,0,0,0,0,2,6,6,6,7][step])
    assert.equal(hasPearl(s,2),step===9)
    rejected(s,()=>finishLesson(s,2,index))
  }
  assert.equal(s.kingdom.blooms,7)
  assert.equal(s.kingdom.stars,7)
  assert.equal(s.xp,xp+100)
})

test('the queen accepts only the current day’s next question and awards the third answer once',t=>{
  let now=new Date(2028,1,28,23,59,59).getTime()
  t.mock.method(Date,'now',()=>now)
  let s=palace()
  const day=today(),xp=s.xp,daily=structuredClone(s.daily)
  for(const index of [-1,'0',1,2,3,1.5])rejected(s,()=>solveQueenQuestion(s,day,index))
  for(let i=0;i<3;i++){
    assert.equal(queenProgress(s),i)
    assert.ok(solveQueenQuestion(s,day,i))
    s=reload(s)
    assert.equal(s.kingdom.relics,i===2?1:0)
    assert.equal(s.xp,xp+5*(i+1))
    assert.deepEqual(s.daily,daily)
    rejected(s,()=>solveQueenQuestion(s,day,i))
  }
  assert.equal(queenProgress(s),3)
  for(const i of [0,1,2])rejected(s,()=>solveQueenQuestion(s,day,i))
  now+=1000
  assert.equal(today(),'2028-2-29')
  assert.equal(queenProgress(s),0)
  rejected(s,()=>solveQueenQuestion(s,day,0))
  assert.ok(solveQueenQuestion(s,today(),0))
  now+=86400000
  assert.equal(queenProgress(reload(s)),0)
  rejected(s,()=>solveQueenQuestion(s,today(),1))
  assert.equal(s.kingdom.relics,1)
})

test('50 full days earn a seventh companion without coins or loss of existing household progress',t=>{
  let date=1
  t.mock.method(Date,'now',()=>new Date(2028,1,date,12).getTime())
  let s=palace()
  assert.equal(unicornCost,50)
  s.coins=100000
  for(const id of ['cat','bunny','fox','parrot','penguin'])assert.ok(adopt(s,id))
  s.friends.penguin.name='小圆'
  const pets=structuredClone(s.friends), coins=s.coins
  for(;date<=50;date++){
    assert.equal(s.kingdom.relics,date-1)
    rejected(s,()=>redeemUnicorn(s))
    for(const i of [0,1,2])assert.ok(solveQueenQuestion(s,today(),i))
    s=reload(s)
  }
  assert.equal(s.kingdom.relics,50)
  rejected(s,()=>adopt(s,'unicorn'))
  assert.ok(redeemUnicorn(s))
  assert.equal(s.kingdom.relics,0)
  assert.equal(s.active,'unicorn')
  assert.equal(s.residents.length,homeLimit)
  assert.ok(s.residents.includes('unicorn'))
  for(const id in pets)assert.deepEqual(s.friends[id],pets[id])
  s.friends.unicorn.name='彩云'
  assert.equal(feed(s,animals.unicorn.fav).amount,4)
  s=reload(s)
  assert.ok(adopt(s,'penguin'))
  assert.ok(adopt(s,'unicorn'))
  assert.equal(s.coins,coins)
  assert.equal(s.friends.unicorn.name,'彩云')
  assert.equal(s.friends.unicorn.fed,1)
  s.kingdom.relics=50
  rejected(s,()=>redeemUnicorn(s))
})

test('the summon threshold splits 100 equally spaced rolls 50/50 and both outcomes consume one use',()=>{
  const start=rider()
  let wins=0
  for(let n=0;n<100;n++){
    const s=structuredClone(start),rolls=[n/100,.9999]
    const {gem}=summonGem(s,()=>rolls.shift())
    assert.equal(Boolean(gem),n<50)
    if(gem){
      wins++
      assert.ok(Object.hasOwn(treasureValues,gem))
      assert.deepEqual(s.bag,{...start.bag,[gem]:1})
    }else assert.deepEqual(s.bag,start.bag)
    assert.equal(s.friends.unicorn.fullness,80-skillCost)
    assert.equal(s.kingdom.summoned,today())
    assert.equal(s.coins,start.coins)
    const saved=reload(s)
    rejected(saved,()=>summonGem(saved,()=>assert.fail('second roll')),null)
  }
  assert.equal(wins,50)
})

test('summoning requires the active unicorn, enough fullness and mood, and refreshes at midnight',t=>{
  let now=new Date(2027,11,31,23,59,59).getTime()
  t.mock.method(Date,'now',()=>now)
  let s=rider()
  const unavailable=()=>rejected(s,()=>summonGem(s,()=>assert.fail('unavailable roll')),null)
  assert.ok(adopt(s,'dog'))
  unavailable()
  assert.ok(adopt(s,'unicorn'))
  const pet=s.friends.unicorn
  pet.fullness=skillCost-1
  unavailable()
  pet.fullness=skillCost
  pet.moodUntil=0
  unavailable()
  pet.moodUntil=now+60000
  assert.deepEqual(summonGem(s,()=>.5),{gem:''})
  assert.equal(pet.fullness,0)
  feed(s,'apple')
  unavailable()
  now+=1000
  s=reload(s)
  assert.deepEqual(summonGem(s,()=>0),{gem:'silver'})
  assert.equal(s.bag.silver,1)
  assert.equal(s.kingdom.summoned,'2028-1-1')
  assert.deepEqual(reload(s),s)
})
