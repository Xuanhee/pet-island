import test from 'node:test'
import assert from 'node:assert/strict'
import Module from 'node:module'
import {
  newGame,validate,adopt,question,answerFishing,garden,cropQuestion,answerCrop,login,
  dailyStatus,pray,startCooking,buyShip,shipPrice,feed,foodFullness,foodMood,cans,toys,toyXp,toyMood,addXp
} from '../src/game.js'
import {islandTime,closedForNight,sleepUntilMorning} from '../src/daylight.js'
import {confirmation,askFirst} from '../src/confirm.js'
import {makePanel,hud,fishing,growthTime} from '../src/views.js'
import {toyBox,sadLine,touchLine} from '../src/toybox.js'
import {atlas,alignLand} from '../src/atlas.js'
import {places} from '../src/journey.js'
import {lines} from '../src/sound.js'

const minute=60000,phase=90*minute
const midnight=new Date(2026,11,13).getTime()
const reload=s=>validate(JSON.parse(JSON.stringify(s)))
const has=(html,act)=>html.includes('data-act="'+act+'"')
const text=html=>html.replace(/<[^>]*>/g,'')

test('all 16 daylight boundaries use local time and the settings panel gives the next change',t=>{
  let now=midnight
  t.mock.method(Date,'now',()=>now)
  const s=newGame()
  for(let i=0;i<16;i++){
    const night=i%2===1
    const next=new Date(midnight+(i+1)*phase)
    const changeAt=[next.getHours(),next.getMinutes()].map(n=>String(n).padStart(2,'0')).join(':')
    now=midnight+i*phase
    assert.deepEqual(islandTime(),{night,changeAt})
    assert.deepEqual(islandTime(now+phase-1),{night,changeAt})
    assert.equal(islandTime(now+phase).night,!night)
    const clock=text(makePanel(s,'settings').html)
    assert.ok(clock.includes(night?'夜晚':'白天'))
    assert.ok(clock.includes(changeAt+(night?' 天亮':' 天黑')))
  }
})

test('night closes only the shop, library, captain and mermaid while coastal games stay open',()=>{
  const s=newGame()
  for(const id of ['store','library','captain','mermaid']){
    assert.equal(closedForNight(id,false),'')
    const line=closedForNight(id,true)
    assert.match(line,/休息/)
    assert.ok(lines(line).length)
  }
  for(const id of ['home','garden','pool','beach','fishing','woods','toString']){
    assert.equal(closedForNight(id,true),'')
  }
  const host={dataset:{},style:{},querySelectorAll:()=>[]}
  for(const [area,action,closes] of [['cove','mermaid',true],['shipyard','captain',true],
    ['beach','dig',false],['harbor','fishing',false]]){
    const [x,z]=places[area].land
    for(const night of [false,true,false]){
      alignLand(host,{x,z},s,false,night)
      assert.equal(has(host.innerHTML,action),!closes||!night,area)
    }
  }
  assert.ok(atlas(s,false).includes('前往美人鱼'))
  const map=atlas(s,true)
  assert.ok(map.includes('前往礁石')&&!map.includes('前往美人鱼'))
  assert.ok(has(map,'go:pool')&&has(map,'go:beach'))
  assert.ok(has(makePanel(s,'poolAsk').html,'playPool'))
  assert.ok(confirmation(s,'dig'))
})

test('sleeping changes only the light cycle, even after saving, reloading and crossing real midnight',t=>{
  let now=midnight+(23*60+37)*minute
  t.mock.method(Date,'now',()=>now)
  const s=newGame()
  login(s)
  const fish=question(s)
  answerFishing(s,fish,fish.answer)
  pray(s,()=>.25)
  garden(s,2,'berry')
  garden(s,2,'water')
  const q=cropQuestion(s,2)
  answerCrop(s,q,q.answer)
  s.bag.clam=1
  assert.ok(startCooking(s,'soup'))
  assert.equal(growthTime(s.plots[2].end),'1:00:00')
  const before=structuredClone(s)
  assert.equal(sleepUntilMorning(s),true)
  assert.deepEqual(s,{...before,morningAt:now})
  assert.equal(sleepUntilMorning(s),false)
  const saved=reload(s)
  assert.deepEqual(saved,s)
  assert.equal(login(saved),0)
  assert.equal(pray(saved),null)
  assert.equal(saved.fishingDay.count,1)
  assert.equal(saved.cropDay.count,1)
  assert.equal(saved.daily.count,1)
  assert.equal(saved.cooking.end-now,20000)
  assert.equal(growthTime(saved.plots[2].end),'1:00:00')
  assert.ok(makePanel(saved,'settings').html.includes('01:07 天黑'))
  now+=23*minute
  assert.equal(dailyStatus(saved).total,0)
  assert.equal(growthTime(saved.plots[2].end),'0:37:00')
  now=saved.morningAt+phase-1
  assert.equal(islandTime(now,saved.morningAt).night,false)
  assert.equal(confirmation(saved,'rest','','home'),undefined)
  now++
  assert.deepEqual(islandTime(now,saved.morningAt),{night:true,changeAt:'02:37'})
  assert.ok(confirmation(saved,'rest','','home'))
  assert.equal(islandTime(now+phase,saved.morningAt).night,false)
})

test('older saves retain the local cycle and malformed dawn times are rejected',()=>{
  const s=newGame()
  delete s.morningAt
  assert.equal(reload(s).morningAt,0)
  for(const morningAt of [-1,8e15+1,0.1,null,{},'0',NaN]){
    assert.throws(()=>validate({...s,morningAt}))
  }
})

test('only a deliberate bedtime confirmation at home starts a fresh morning',t=>{
  let now=midnight+minute
  t.mock.method(Date,'now',()=>now)
  const s=newGame()
  assert.equal(confirmation(s,'rest','','home'),undefined)
  assert.equal(sleepUntilMorning(s),false)
  now+=phase
  assert.equal(confirmation(s,'rest','','store'),undefined)
  const prompt=confirmation(s,'rest','','home')
  assert.ok(prompt[1].includes('天亮')&&lines(prompt[2]).length)
  let unlock
  t.mock.method(globalThis,'setTimeout',(fn,ms)=>{assert.equal(ms,400);unlock=fn})
  const accept={}
  const box={
    setAttribute(){},querySelector:()=>accept,
    showModal(){this.open=true},close(){this.open=false}
  }
  const tap=act=>box.onclick({stopPropagation(){},target:{closest:()=>({dataset:{act}})}})
  const ask=()=>askFirst(box,prompt,()=>sleepUntilMorning(s))
  ask()
  assert.ok(has(box.innerHTML,'cancelAsk')&&has(box.innerHTML,'acceptAsk'))
  tap('acceptAsk')
  assert.ok(box.open)
  tap('cancelAsk')
  assert.equal(s.morningAt,0)
  ask()
  unlock()
  tap('acceptAsk')
  assert.equal(box.open,false)
  assert.equal(s.morningAt,now)
  assert.equal(confirmation(s,'rest','','home'),undefined)
})

test('the pirate ship needs 100000 coins and a second purchase step, then remains owned',()=>{
  const s=newGame()
  assert.equal(shipPrice,100000)
  s.coins=shipPrice-1
  const poor=makePanel(s,'captain')
  assert.ok(poor.html.includes('还差 1 枚')&&!has(poor.html,'orderShip'))
  assert.equal(buyShip(s),false)
  assert.equal(s.coins,99999)
  s.coins++
  const offer=makePanel(s,'captain'),confirm=makePanel(s,'orderShip')
  assert.ok(has(offer.html,'orderShip')&&!has(offer.html,'payShip'))
  assert.ok(has(confirm.html,'payShip')&&has(confirm.html,'exit'))
  assert.ok(lines(confirm.read).length)
  assert.equal(buyShip(s),true)
  assert.equal(s.coins,0)
  const saved=reload(s)
  saved.coins=shipPrice
  assert.equal(buyShip(saved),false)
  assert.equal(saved.coins,shipPrice)
  const ready=makePanel(saved,'captain').html
  assert.ok(has(ready,'sail')&&!has(ready,'orderShip')&&ready.includes('带上豆豆'))
  saved.friends.dog.moodUntil=0
  assert.ok(makePanel(saved,'captain').html.includes('小岛主去出海'))
})

test('home offers feeding and dress-up while toys are reached through the resident',async()=>{
  // Import the actual room controls without Vite's stylesheet loader.
  function load(url,context,next){
    return url.endsWith('.css')?{format:'module',source:'',shortCircuit:true}:next(url,context)
  }
  const hook=Module.registerHooks?.({load})
  if(!hook)Module.register('data:text/javascript,'+encodeURIComponent('export '+load))
  const {homeView}=await import('../src/home.js').finally(()=>hook?.deregister())
  const s=newGame()
  for(const item of toys)s.bag[item]=1
  for(const night of [true,false]){
    const room=homeView(s,night)
    assert.ok(has(room,'rest')&&has(room,'care:dog')&&has(room,'pets:food'))
    assert.equal(text(room).includes('睡觉'),night)
    assert.ok(!has(room,'pets:play')&&!room.includes('data-act="play:'))
  }
  for(const tab of ['food','dress','play']){
    const menu=makePanel(s,'pets',tab).html
    assert.ok(has(menu,'pets:food')&&has(menu,'pets:dress'))
    assert.ok(!has(menu,'pets:play')&&!menu.includes('data-act="play:'))
  }
  const help=text(makePanel(s,'guide').html)
  assert.match(help,/摸摸.*两下.*玩具/)
  assert.match(help,/心情.*喂食.*陪玩/)
})

test('the home, feeding and skill panels use the same thresholds as each pet action',()=>{
  const s=newGame()
  s.coins=500
  adopt(s,'cat')
  const p=s.friends.cat,q=question(s)
  for(const value of [9,10,19,20,39,40]){
    p.fullness=value
    assert.equal(hud(s).includes('饿了'),value<40)
    assert.equal(makePanel(s,'friends').html.includes('太饿了'),value<10)
    assert.equal(has(makePanel(s,'math','',q).html,'hint'),value>=20)
    assert.equal(has(fishing(q,s).html,'hint'),value>=20)
  }
  p.moodUntil=0
  assert.equal(has(makePanel(s,'math','',q).html,'hint'),false)
  assert.equal(has(fishing(q,s).html,'hint'),false)
  assert.ok(makePanel(s,'skills').html.includes('心情为 0'))
  s.bag.catCan=1
  const care=makePanel(s,'pets','food').html
  assert.ok(care.includes('饱食度40，心情0')&&has(care,'feed:catCan'))
  assert.ok(text(care).includes('喂食加 '+foodMood+' 心情'))
  feed(s,'catCan')
  assert.ok(makePanel(s,'pets','food').html.includes('饱食度100，心情5'))
  assert.ok(has(makePanel(s,'math','',q).html,'hint'))
  assert.ok(!hud(s).includes('hunger-tag'))
})

test('each shop confirmation previews exactly the effects of its can or toy',()=>{
  const s=newGame()
  for(const item of [...cans,...toys]){
    const body=text(makePanel(s,'offer',item).html)
    if(cans.includes(item)){
      assert.ok(body.includes('饱食 +'+foodFullness[item]))
      assert.ok(body.includes('心情 +'+foodMood))
    }else{
      assert.ok(body.includes('心情 +'+toyMood[item]))
      assert.ok(body.includes('小岛主经验 +'+toyXp[item]))
    }
  }
})

test('double-tap toy cards belong to the tapped resident and show only owned toys and available XP',()=>{
  const s=newGame()
  s.coins=200
  adopt(s,'cat')
  s.friends.dog.moodUntil=0
  const empty=toyBox(s,'dog')
  assert.ok(has(empty.html,'buyToys')&&!has(toyBox(s,'dog',false).html,'buyToys'))
  Object.assign(s.bag,{ball:1,duck:0,frisbee:1})
  addXp(s,97)
  const box=toyBox(s,'dog')
  assert.ok(box.html.includes('陪豆豆玩')&&box.html.includes('i-sad'))
  assert.ok(has(box.html,'play:ball')&&has(box.html,'play:frisbee')&&!has(box.html,'play:duck'))
  assert.equal(text(box.html).match(/经验 \+3/g)?.length,2)
  const [icon,title,speech]=confirmation(s,'play','ball','home')
  assert.equal(icon,'ball')
  assert.ok(title.includes('皮球'))
  for(const line of [empty.read,box.read,speech,sadLine,touchLine])assert.ok(lines(line).length,line)
  addXp(s,3)
  const capped=toyBox(s,'dog').html
  assert.ok(has(capped,'play:ball')&&capped.includes('经验已满'))
})
