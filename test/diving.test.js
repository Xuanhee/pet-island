import test from 'node:test'
import assert from 'node:assert/strict'
import {newGame,validate,startCooking,finishCooking,feed,ingredients,dailyStatus,names} from '../src/game.js'
import {beginDive,issueGear,seaMenu,awardWord,sellCatch,pullNet,fireNet,netLimit,diveEnd,effort,
  fightMs,inRange,diverSite,outfittingSite,waterEntry,airTime} from '../src/diving.js'
import {lines} from '../src/sound.js'
import {diveLines} from '../src/diveLines.js'
import {diveWords} from '../src/diveWords.js'
import {makeDiveAnimal} from '../src/diveAnimals.js'
import {icon} from '../src/icons.js'
import {dailyCoins} from '../src/gameRewards.js'
import {pathTo,walkable,places} from '../src/journey.js'
import {alignLand} from '../src/atlas.js'

test('old saves receive one equipment offer, gear and earned oxygen survive reloads',()=>{
  const old=newGame()
  delete old.diving
  old.coins=4321;old.xp=287
  old.bag.kingRazor=2
  let raw=JSON.stringify(old)
  const s=validate(JSON.parse(raw))
  assert.deepEqual({...s,diving:undefined},{...old,diving:undefined})
  assert.equal(beginDive(s,0),null)
  assert.equal(issueGear(s),true)
  assert.equal(issueGear(s),false)
  assert.equal(s.diving.tanks,1)
  assert.ok(beginDive(s,0))
  assert.equal(beginDive(s,1),null)
  assert.equal(awardWord(s,0),true)
  assert.equal(awardWord(s,0),false)
  raw=JSON.stringify(s)
  const resumed=validate(JSON.parse(raw))
  assert.deepEqual(resumed,s)
  for(let j=1;j<150;j++){
    assert.equal(awardWord(resumed,j),true)
    assert.equal(resumed.diving.tanks,Math.floor((j+1)/3))
    assert.equal(resumed.diving.hits,(j+1)%3)
    validate(structuredClone(resumed))
  }
  assert.equal(resumed.diving.word,0)
  assert.equal(resumed.diving.tanks,50)
  assert.equal(resumed.coins,4321)
  for(const bad of [{tanks:-1},{tanks:.5},{hits:3},{word:150},{word:2},{gear:1},{gear:false}]){
    assert.throws(()=>validate({...resumed,diving:{...resumed.diving,...bad}}))
  }
})
test('exact net timings, range and oxygen take priority over late or repeated taps',()=>{
  const s=newGame()
  issueGear(s)
  const d=beginDive(s,1000)
  assert.equal(d.end,301000)
  assert.equal(diveEnd(d,300999),'')
  assert.equal(fireNet(d,'unknown',0,1000),false)
  assert.equal(fireNet(d,'kingCrab',inRange[3]+.001,1000),false)
  assert.equal(fireNet(d,'kingCrab',inRange[3],1000),true)
  assert.equal(fireNet(d,'squid',2,1001),false)
  assert.equal(pullNet(s,d,d.net.start-1,true),'')
  assert.equal(d.net.hits,0)
  assert.equal(pullNet(s,d,d.net.end,true),'miss')
  assert.equal(s.bag.kingCrab,undefined)
  assert.ok(fireNet(d,'kingCrab',2,300010))
  for(let j=0;j<effort[3]-1;j++)assert.equal(pullNet(s,d,300600+j,true),'tug')
  assert.equal(pullNet(s,d,301000,true),'')
  assert.equal(diveEnd(d,301000),'empty')
  assert.equal(s.bag.kingCrab,undefined)
  assert.equal(fireNet(d,'squid',1,301001),false)
})
test('five wins return to shore and never award a sixth fish',()=>{
  const s=newGame()
  issueGear(s)
  const d=beginDive(s,0)
  for(let j=0;j<5;j++){
    const t=2500*j
    assert.ok(fireNet(d,'clownfish',3,t))
    for(let n=0;n<4;n++)assert.equal(pullNet(s,d,t+605+n*140,true),n===3?'caught':'tug')
    assert.equal(pullNet(s,d,t+1250,true),'')
    assert.equal(s.bag.clownfish,j+1)
    assert.equal(diveEnd(d,t+1500),j<4?'':'full')
  }
  assert.equal(netLimit,5);assert.equal(airTime,300000)
  assert.equal(fireNet(d,'lobster',1,14000),false)
  assert.equal(d.haul.length,5)
})
test('all ten catches can be sold over the daily cap or cooked once and fed to a pet',()=>{
  assert.equal(seaMenu.length,10)
  for(const [index,a] of seaMenu.entries()){
    const s=newGame()
    Object.assign(s.daily,{login:dailyCoins,math:dailyCoins,games:dailyCoins,count:10})
    s.coins=150;s.total=10
    const before=structuredClone(s.daily)
    issueGear(s)
    const d=beginDive(s,0)
    assert.equal(ingredients.includes(a.id),false)
    assert.ok(icon(a.dish).includes('i-'+a.dish))
    assert.ok(icon(a.id).includes('i-'+a.id))
    assert.equal(!!makeDiveAnimal(a.id).userData.swim,true)
    assert.equal(names[a.id],a.name)
    if(index)assert.ok(a.price>seaMenu[index-1].price)
    for(let j=0;j<2;j++){
      const t=j*3000
      assert.ok(fireNet(d,a.id,1,t))
      assert.equal(d.net.end-d.net.start,fightMs[a.tier])
      for(let n=0;n<effort[a.tier];n++)pullNet(s,d,t+600+150*n,true)
    }
    assert.equal(s.bag[a.id],2)
    assert.equal(sellCatch(s,a.id),a.price)
    assert.equal(s.coins,150+a.price)
    assert.equal(dailyStatus(s).total,dailyCoins*3)
    assert.deepEqual(s.daily,before)
    assert.equal(feed(s,a.id),null)
    s.bag[a.side]=1
    const t=Date.now()
    assert.ok(startCooking(s,a.dish,t))
    validate(structuredClone(s))
    assert.equal(sellCatch(s,a.id),0)
    assert.equal(finishCooking(s,t+a.seconds*1000-1),'')
    assert.equal(finishCooking(s,t+a.seconds*1000),a.dish)
    s.friends.dog.fullness=0
    assert.equal(feed(s,a.dish).amount,4)
    assert.equal(s.friends.dog.fullness,a.fullness)
    assert.equal(feed(s,a.dish),null)
    validate(s)
  }
  assert.equal(sellCatch(newGame(),'corn'),0)
  assert.equal(sellCatch(newGame(),'__proto__'),0)
  for(let j=1;j<4;j++){
    assert.ok(effort[j]>effort[j-1])
    assert.ok(inRange[j]<inRange[j-1])
  }
})
test('the diver stands apart from the castle and is only advertised in the daytime',()=>{
  assert.ok(Math.hypot(diverSite[0]-12,diverSite[1]-5.56)>6)
  for(const p of [outfittingSite,waterEntry])assert.ok(walkable(...p))
  assert.deepEqual(pathTo(...places.beach.land,...outfittingSite).at(-1),outfittingSite)
  const h={dataset:{},style:{},querySelectorAll(){return []}}
  const pos={x:diverSite[0],z:diverSite[1]}
  alignLand(h,pos,newGame(),false,false)
  assert.match(h.innerHTML,/data-act="dave"/)
  alignLand(h,pos,newGame(),false,true)
  assert.doesNotMatch(h.innerHTML,/data-act="dave"/)
  assert.match(h.innerHTML,/data-act="dig"/)
})
test('all prompts, animal and dish names are available offline',()=>{
  for(const line of diveLines){
    assert.deepEqual(lines(line),[line])
  }
  for(const w of diveWords)assert.deepEqual(lines(w.word),[w.word])
})
