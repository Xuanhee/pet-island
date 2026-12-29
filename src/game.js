import {dailyCoins,gamePrize,newDay,dateString,today,awardMiniGame} from './gameRewards.js'
export {today,awardMiniGame}
import {normalizeProfile} from './profile.js'
import {nextQuestion} from './math.js'
import {mushroomLevels} from './mushroom.js'
import {freshDive,validDive,seaMenu} from './diving.js'
import {validBoard,validLegacyBoard,linkLevels,isCleared,findPair} from './link.js'
import {wordIds,hasWord} from './lexicon.js'
import {createStarBank,validateStarBank} from './starBank.js'
import {newPaperState,normalizePaper} from './paper.js'
import {newBrawlState,normalizeBrawl} from './brawl.js'
import {newDeepState,normalizeDeep} from './deepSea.js'
import {newBalloonState,normalizeBalloon,syncBalloons} from './balloon.js'
import {normalizeTheme} from './theme.js'

// Keep the release slot stable across updates. Trial saves stay in their original slot.
export const key='paw-island.community.v1'
export const homeLimit=6
export const animals={
  dog:{species:'黑色小狗',name:'豆豆',price:0,fav:'corn',voice:'bark',heartY:1.76},
  cat:{species:'小橘猫',name:'橘子',price:100,fav:'fish',voice:'meow',heartY:2},
  bunny:{species:'小白兔',name:'糯米',price:100,fav:'carrot',voice:'jump',heartY:2.38},
  fox:{species:'小狐狸',name:'枫糖',price:100,fav:'berry',voice:'fox',heartY:2},
  parrot:{species:'小鹦鹉',name:'啾啾',price:100,fav:'apple',voice:'parrot',heartY:1.92},
  penguin:{species:'小企鹅',name:'团团',price:100,fav:'fish',voice:'penguin',heartY:1.82},
  unicorn:{species:'彩虹独角兽',name:'彩虹',fav:'apple',voice:'flutter',heartY:2.37}
}
// Equipment is cosmetic and remains in the bag while worn. Old pets keep
// their own identities, skills, cans and any previously selected outfit.
export const equipSlots={hat:'帽子',pack:'背包',badge:'徽章'}
export const equips={}
const sets={dog:'麦穗',cat:'薄荷',bunny:'桃花',fox:'枫叶',parrot:'晴空',penguin:'雪花'}
for(const [slot,price] of Object.entries({hat:240,pack:330,badge:160})){
  for(const [pet,motif] of Object.entries(sets)){
    const key=slot+pet[0].toUpperCase()+pet.slice(1)
    equips[key]={slot,pet,name:motif+(slot==='hat'?'帽':equipSlots[slot]),price}
  }
}
function emptyEquip(){return {hat:'',pack:'',badge:''}}
// One draw per completed pit. Integer weights keep even the rarest catch exact.
const shoreWeights={clam:600,crab:80,moonShell:80,razor:40,kingRazor:5,octopus:1}
export const ingredients=Object.keys(shoreWeights)
export const treasureValues={silver:30,gold:60,amethyst:80,emerald:100,ruby:120,catseye:160,diamond:200}
const treasureWeights={silver:25,gold:20,amethyst:18,emerald:15,ruby:12,catseye:7,diamond:3}
export const names={
  silver:'白银',gold:'黄金',amethyst:'紫水晶',emerald:'绿宝石',ruby:'红宝石',catseye:'猫眼石',diamond:'钻石',
  salad:'果蔬沙拉',soup:'蛤蜊玉米汤',rice:'螃蟹饭团',cake:'月亮小饼',noodles:'蛏子面',royal:'蛏王盛宴',bento:'章鱼便当',
  clam:'蛤蜊',crab:'小螃蟹',moonShell:'月亮贝',razor:'蛏子',kingRazor:'蛏王',octopus:'小章鱼',
  carrot:'胡萝卜',berry:'草莓',corn:'玉米',fish:'小鱼',apple:'苹果',cookie:'饼干',yarn:'毛线',leaf:'叶子',wood:'木头',shell:'贝壳',
  ball:'皮球',duck:'小黄鸭',frisbee:'飞盘',scarf:'红领巾',bow:'蝴蝶结',bee:'蜜蜂装',flower:'小花冠',cape:'星星斗篷',none:'不穿',
  paper:'卡纸',sticker:'贴纸'}
for(const [id,e] of Object.entries(equips))names[id]=e.name
export const crops=['carrot','berry','corn']
export const snacks=[...crops,'fish','apple','cookie']
export const cans=Object.keys(animals).map(id=>id+'Can')
for(const [index,label] of ['小狗','小猫','兔兔','狐狸','鹦鹉','企鹅','独角兽'].entries())names[cans[index]]=label+'罐头'
export const recipes={
  salad:{berry:1,carrot:1},soup:{clam:1,corn:1},rice:{crab:1,carrot:1},
  cake:{moonShell:1,berry:1},noodles:{razor:1,corn:1},royal:{kingRazor:1,carrot:1,corn:1},bento:{octopus:1,berry:1,corn:1}
}
export const cookSeconds={salad:10,soup:20,rice:25,cake:30,noodles:30,royal:50,bento:45}
// 潜水鱼获与它们的料理：名字、配方、烹饪时长全部由 seaMenu 单一来源派生，
// 避免同一份数据在 game.js 与 diving.js 各写一遍后走偏。
for(const a of seaMenu){
  names[a.id]=a.name;names[a.dish]=a.dishName
  recipes[a.dish]={[a.id]:1,[a.side]:1}
  cookSeconds[a.dish]=a.seconds
}
export const meals=Object.keys(recipes)
export const food=[...snacks,...meals,...cans]
export const foodFullness={
  carrot:15,berry:15,corn:15,fish:25,apple:20,cookie:20,
  salad:35,soup:40,rice:45,cake:45,noodles:55,royal:70,bento:75,
  ...Object.fromEntries(cans.map(id=>[id,60])),
  ...Object.fromEntries(seaMenu.map(a=>[a.dish,a.fullness]))
}
export function hungry(p){return p.fullness<40}
export const toys=['ball','duck','frisbee']
export const toyXp={ball:5,duck:7,frisbee:10}
export const toyMood={ball:30,duck:35,frisbee:40}
export const foodMood=5
// Save a deadline per pet. A partial point survives closing the game and
// refills extend the exact remaining time, never the rounded display value.
const fullMoodTime=7*24*60*60*1000, moodStep=fullMoodTime/100
// Fullness drains on the same seven-day curve in real time and loses one extra
// point every 30 seconds of actual play, so ten minutes of play costs 20 points.
// Both budgets stack; leftover milliseconds are kept so rounding never eats a point.
const fullnessStep=moodStep, playDecayMs=30*1000
export function settleFullness(p,now=Date.now(),playMs=0){
  const at=Number.isSafeInteger(p.fullnessAt)?p.fullnessAt:now
  const realMs=Math.max(0,now-at)
  const realPoints=Math.floor(realMs/fullnessStep)
  if(realPoints>0)p.fullnessAt=at+realPoints*fullnessStep
  else if(now<at)p.fullnessAt=now
  const played=(Number.isSafeInteger(p.fullnessPlay)?p.fullnessPlay:0)+
    (Number.isFinite(playMs)&&playMs>0?Math.min(Math.floor(playMs),playDecayMs):0)
  const playPoints=Math.floor(played/playDecayMs)
  p.fullnessPlay=played-playPoints*playDecayMs
  const lost=realPoints+playPoints
  if(lost>0)p.fullness=Math.max(0,p.fullness-lost)
  return p.fullness
}
// Real time starves every partner, but only the one actually being played with
// pays the play-time cost. Otherwise a game played with the dog would empty the
// cat at home for no reason the child can see.
export function drainFullness(s,now=Date.now(),playMs=0){
  let lost=0
  for(const [id,p] of Object.entries(s.friends)){
    const before=p.fullness
    settleFullness(p,now,id===s.active?playMs:0)
    lost+=before-p.fullness
  }
  return lost
}
export function moodValue(p,now=Date.now()){
  return Math.ceil(Math.max(0,Math.min(100,(p.moodUntil-now)/moodStep)))
}
function restoreMood(p,n,now){
  const before=moodValue(p,now)
  p.moodUntil=Math.min(now+fullMoodTime,Math.max(now,p.moodUntil)+n*moodStep)
  return moodValue(p,now)-before
}
export function canGoOut(p,now=Date.now()){return p.fullness>=10&&moodValue(p,now)>0}
export const gear=['scarf','bow','bee','flower','cape']
export const resources=['leaf','wood','shell','yarn']
export const cost={
  dogCan:10,catCan:10,bunnyCan:10,foxCan:12,parrotCan:12,penguinCan:12,unicornCan:12,
  ball:260,duck:280,frisbee:300,scarf:950,flower:975,bow:1000,cape:1025,bee:1050
}
for(const [id,e] of Object.entries(equips))cost[id]=e.price
export const levels={plus:'10 以内加法','10':'10 以内加减','20':'20 以内加减','50':'50 以内加减','100':'100 以内加减'}
export const rewardLimits=[5,10,15,20]
export const poolHintPrice=50
export const invitationCost=10
export const unicornCost=50
export const mushroomLimit=2
export const shipPrice=10000
export function buyShip(s){
  if(s.ownsShip||s.coins<shipPrice)return false
  s.coins-=shipPrice
  s.ownsShip=true
  return true
}
const defaultLimit=10, prayerPrize=20, bonusEvery=5, mathPrize=2
const hour=60*60*1000, growthTime=2*hour, cropLimit=5
export const fishingLimit=10
const harvestLimits={apple:3,wood:3}
export const xpLimit=100
// Cumulative experience for levels 1–30. The steps grow as the island opens.
export const xpThresholds=[
  0,10,25,45,70,100,140,185,240,300,
  365,435,510,590,675,765,860,965,1080,1200,
  1330,1470,1620,1780,1950,2130,2325,2535,2760,3000
]
const maxXp=xpThresholds.at(-1)
export function playerRank({xp}){
  const index=xpThresholds.findIndex(n=>n>xp)
  const level=index<0?xpThresholds.length:index
  const base=xpThresholds[level-1],next=xpThresholds[level]??null
  return {level,xp,base,next,progress:next===null?1:(xp-base)/(next-base),remaining:next===null?0:next-xp}
}
export function xpLeft(s){
  currentDay(s)
  return Math.min(xpLimit-s.xpDay.count,maxXp-s.xp)
}
export function addXp(s,n){
  if(!Number.isSafeInteger(n)||n<=0)return 0
  const gained=Math.min(n,xpLeft(s))
  s.xp+=gained
  s.xpDay.count+=gained
  return gained
}
export const skillCost=20
export const skills={
  dog:{icon:'shell',title:'寻宝',help:'挖完三个沙坑，再找 1 枚贝壳'},
  cat:{icon:'math',title:'小老师',help:'划掉 1 个错误答案'},
  bunny:{icon:'water',title:'浇水',help:'一次给所有干地浇水'},
  fox:{icon:'garden',title:'丰收',help:'这块地多收 1 个'},
  parrot:{icon:'parrot',title:'加时',help:'采蘑菇多 5 秒，每局 1 次'},
  penguin:{icon:'penguin',title:'找一对',help:'连连看多 1 次提示，每关 1 次'},
  unicorn:{icon:'diamond',title:'宝石召唤',help:'每天 1 次，50% 机会召唤一颗宝石'}
}
export function canSkill(s,id,now=Date.now()){
  return s.active===id&&Object.hasOwn(skills,id)&&s.friends[id]?.fullness>=skillCost&&moodValue(s.friends[id],now)>0
}
export function useSkill(s,id,now=Date.now()){
  if(!canSkill(s,id,now))return false
  const p=s.friends[id]
  settleFullness(p,now)
  if(p.fullness<skillCost)return false
  p.fullness-=skillCost
  return true
}
function member(id){return {name:animals[id].name,affection:25,fullness:80,moodUntil:Date.now()+fullMoodTime,outfit:'none',equip:emptyEquip(),fed:0,played:0,fullnessAt:Date.now(),fullnessPlay:0}}
export function newGame(){
  return {
    profile:null,version:1,rangeVersion:2,morningAt:0,ownsShip:false,reefStars:0,sound:true,music:true,theme:'normal',level:'50',coins:0,
    xp:0,xpDay:{date:today(),count:0},
    limit:defaultLimit,daily:newDay(),cropDay:{date:today(),count:0},fishingDay:{date:today(),count:0},
    sandDay:{date:today(),count:0},
    mushroomDay:{date:today(),count:0},harvestToday:newHarvest(),blessing:{date:'',surprise:'',coins:0},
    balloons:newBalloonState(today()),
    pool:{cleared:0,board:null},sand:newSand(),mushroom:newMushroomProgress(),kingdom:newKingdom(),
    active:'dog',residents:['dog'],friends:{dog:member('dog')},
    plots:[{kind:'carrot',end:1},{kind:'berry',end:1},null],
    bag:{corn:1,apple:1,yarn:1},cooking:null,diving:freshDive(),
    total:0,first:0,harvests:0,rounds:0,today:'',taken:[],recent:[],
    book:{ids:[],first:{}},
    last:null,
    // 星光时间银行属于孩子数据，随主存档导出/导入；设备本地的兑换/截止/PIN 不在其中。
    starBank:createStarBank({date:today()}),
    paper:newPaperState(today()),
    brawl:newBrawlState(today()),
    deep:newDeepState(today())
  }
}

const int=(v,max=9999999)=>Number.isInteger(v)&&v>=0&&v<=max
function newHarvest(date=today()){return {date,apple:0,wood:0}}
function newMushroomProgress(){return {level:1,tickets:0,invitation:false}}
export const lessonCount=10
export const allLessons=(1<<lessonCount)-1
export const bloomChapters=[[0,1,2],[3,4,5],[6,7,8,9]]
function newKingdom(){return {stars:0,blooms:0,lessons:Array(7).fill(0),keptPearls:0,relics:0,day:'',answered:0,summoned:''}}

// Old saves packed six three-bit results into one integer. The seventh
// result lived on the palace flowers. Never infer a legacy prize on replay.
function restoreLessons(k){
  if(!k||typeof k!=='object'||!int(k.blooms,7))return false
  if(!Object.hasOwn(k,'lessons'))k.lessons=0
  if(int(k.lessons,0x3ffff)){
    if(Object.hasOwn(k,'keptPearls'))return false
    const old=k.lessons
    k.lessons=[old&7,old>>>3&7,k.blooms,old>>>6&7,old>>>9&7,old>>>12&7,old>>>15&7]
    k.keptPearls=k.lessons.reduce((bits,m,id)=>m===7?bits|(1<<id):bits,0)
  }
  return Array.isArray(k.lessons)&&k.lessons.length===7&&int(k.keptPearls,127)&&
    [...k.lessons].every((m,id)=>int(m,allLessons)&&(!(k.keptPearls&(1<<id))||(m&7)===7))
}
function validDate(date){
  if(typeof date!=='string'||!/^\d{4}-\d{1,2}-\d{1,2}$/.test(date))return false
  const [year,month,day]=date.split('-').map(Number)
  return dateString(new Date(year,month-1,day))===date
}
function validDaily(daily,total){
  if(!daily||typeof daily!=='object'||Array.isArray(daily)||
    !int(daily.count,Math.max(...rewardLimits))||daily.count>total||
    !validDate(daily.date))return false
  if(!['login','math','games','freeHint'].some(k=>Object.hasOwn(daily,k)))return true // legacy counter
  if(Object.hasOwn(daily,'freeHint')&&typeof daily.freeHint!=='boolean')return false
  return (daily.login===0||daily.login===dailyCoins)&&
    int(daily.games,dailyCoins)&&daily.games%gamePrize===0&&
    int(daily.math,dailyCoins)&&(daily.count?daily.math>=daily.count:daily.math===0)
}
export function validate(state){
  const has=(dict,k)=>typeof k==='string'&&Object.hasOwn(dict,k)
  const expression=q=>int(q?.a,100)&&int(q?.b,100)&&['+','-'].includes(q.op)&&int(q.op==='+'?q.a+q.b:q.a-q.b,100)
  if(!state||state.version!==1||!has(levels,state.level)||!has(animals,state.active)||
    typeof state.sound!=='boolean'||typeof state.music!=='boolean'||typeof state.today!=='string'||
    !['coins','total','first','harvests','rounds'].every(k=>int(state[k]))||
    (Object.hasOwn(state,'limit')&&!rewardLimits.includes(state.limit))||
    (Object.hasOwn(state,'daily')&&!validDaily(state.daily,state.total))||
    !Array.isArray(state.plots)||state.plots.length!==3||
    !state.plots.every(p=>p===null||(crops.includes(p.kind)&&int(p.end,Date.now()+growthTime)))||
    !state.bag||Array.isArray(state.bag)||typeof state.bag!=='object'||
    !Object.entries(state.bag).every(([k,v])=>has(names,k)&&int(v,has(equips,k)?1:9999999))||
    !state.friends?.dog||!state.friends[state.active]||
    !Object.entries(state.friends).every(([id,p])=>has(animals,id)&&typeof p?.name==='string'&&
      /^[\p{L}\p{N}· ]{1,6}$/u.test(p.name)&&int(p.affection)&&int(p.fed)&&int(p.played)&&
      (!Object.hasOwn(p,'xp')||int(p.xp))&&
      (!Object.hasOwn(p,'fullness')||int(p.fullness,100))&&
      (!Object.hasOwn(p,'fullnessAt')||int(p.fullnessAt,Number.MAX_SAFE_INTEGER))&&
      (!Object.hasOwn(p,'fullnessPlay')||int(p.fullnessPlay,playDecayMs-1))&&
      (!Object.hasOwn(p,'moodUntil')||int(p.moodUntil,Number.MAX_SAFE_INTEGER))&&
      (p.outfit==='none'||(gear.includes(p.outfit)&&state.bag[p.outfit]))&&
      (!Object.hasOwn(p,'equip')||(p.equip&&typeof p.equip==='object'&&!Array.isArray(p.equip)&&
        Object.keys(p.equip).length===Object.keys(equipSlots).length&&
        Object.keys(equipSlots).every(slot=>p.equip[slot]===''||
          (has(equips,p.equip[slot])&&equips[p.equip[slot]].slot===slot&&equips[p.equip[slot]].pet===id&&state.bag[p.equip[slot]])))))||
    !Array.isArray(state.taken)||state.taken.length>2||new Set(state.taken).size!==state.taken.length||
    !state.taken.every(k=>['leaf','wood','shell'].includes(k))||
    state.first>state.total||(state.last!==null&&!expression(state.last))||
    !Array.isArray(state.recent)||state.recent.length>10||state.recent.length>state.total||
    !state.recent.every(q=>expression(q)&&q.answer===(q.op==='+'?q.a+q.b:q.a-q.b)&&typeof q.ok==='boolean'&&
      (!Object.hasOwn(q,'miss')||typeof q.miss==='boolean'&&!(q.miss&&q.ok))))throw Error('存档不完整')
  const firstInHistory=state.recent.filter(q=>q.ok).length
  if(firstInHistory>state.first||state.recent.length-firstInHistory>state.total-state.first)throw Error('练习记录不完整')
  if(!Object.hasOwn(state,'chestQuestion'))state.chestQuestion=null
  // Older saves kept the chest question so it could be resumed. Questions are
  // now dealt fresh on every visit, so the stale field is simply dropped.
  if(state.chestQuestion!==null)state.chestQuestion=null
  if(!Object.hasOwn(state,'morningAt'))state.morningAt=0
  if(!int(state.morningAt,8e15))throw Error('小岛时间不完整')
  if(!Object.hasOwn(state,'ownsShip'))state.ownsShip=false
  if(!Object.hasOwn(state,'reefStars'))state.reefStars=0
  if(!Object.hasOwn(state,'diving'))state.diving=freshDive()
  if(!validDive(state.diving))throw Error('潜水装备或单词进度不完整')
  if(!Object.hasOwn(state,'kingdom'))state.kingdom=newKingdom()
  else if(state.kingdom&&Object.keys(state.kingdom).length===2&&Object.hasOwn(state.kingdom,'stars')&&Object.hasOwn(state.kingdom,'blooms')){
    state.kingdom={...newKingdom(),...state.kingdom,lessons:0}
    delete state.kingdom.keptPearls
  }
  const kingdom=state.kingdom
  if(!int(kingdom?.stars,7)||!int(kingdom?.blooms,7)||!int(kingdom.relics)||
    !restoreLessons(kingdom)||
    !int(kingdom.answered,3)||(kingdom.day===''?kingdom.answered!==0:!validDate(kingdom.day))||
    (kingdom.summoned!==''&&(!state.friends.unicorn||!validDate(kingdom.summoned))))
    throw Error('精灵王国记录不完整')
  if(typeof state.ownsShip!=='boolean'||!int(state.reefStars,7))throw Error('海洋探险记录不完整')
  // 星光时间银行属于孩子数据，随主存档导出/导入；设备本地的兑换与 PIN 不在其中。
  if(!Object.hasOwn(state,'starBank'))state.starBank=createStarBank({date:today()})
  else validateStarBank(state.starBank)
  const owned=Object.keys(state.friends)
  if(!Object.hasOwn(state,'residents')){
    state.residents=[state.active,...owned.filter(k=>k!==state.active)].slice(0,homeLimit)
  }
  const seats=state.residents
  if(!Array.isArray(seats)||seats.length!==Math.min(owned.length,homeLimit)||!seats.includes(state.active)||
    new Set(seats).size!==seats.length||!seats.every(k=>has(state.friends,k)))throw Error('伙伴名单不完整')
  // Early saves tracked play through affection alone, later ones recorded
  // each pet's XP. Move that progress once, outside today's earning limit.
  const pets=Object.values(state.friends)
  if(!Object.hasOwn(state,'xp')){
    state.xp=Math.min(maxXp,pets.reduce((sum,p)=>sum+(p.xp??Math.max(0,p.affection-25)),0))
  }
  if(!Object.hasOwn(state,'xpDay'))state.xpDay={date:today(),count:0}
  if(!int(state.xp,maxXp)||!state.xpDay||Array.isArray(state.xpDay)||!validDate(state.xpDay.date)||
    !int(state.xpDay.count,Math.min(xpLimit,state.xp)))throw Error('小岛主的经验记录不完整')
  for(const pet of pets){
    delete pet.xp
    if(!Object.hasOwn(pet,'equip'))pet.equip=emptyEquip()
    if(!Object.hasOwn(pet,'fullness'))pet.fullness=80
    if(!Object.hasOwn(pet,'moodUntil'))pet.moodUntil=Date.now()+fullMoodTime
    if(!Object.hasOwn(pet,'fullnessAt'))pet.fullnessAt=Date.now()
    if(!Object.hasOwn(pet,'fullnessPlay'))pet.fullnessPlay=0
  }
  if(state.rangeVersion!==2){
    if(state.level==='20')state.level='50'
    state.rangeVersion=2
  }
  if(!Object.hasOwn(state,'daily'))state.daily=newDay()
  else if(!Object.hasOwn(state.daily,'math')){
    // Deduct what the old 3/5-coin schedule already paid today, without changing the wallet.
    const {date,count}=state.daily
    state.daily={...newDay(date),count,math:Math.min(dailyCoins,count*3+2*Math.floor(count/5))}
  }else if(!Object.hasOwn(state.daily,'freeHint'))state.daily.freeHint=true
  // Keep any pre-upgrade growth deadlines as saved. Only newly watered
  // plants use the two-hour timer.
  if(!Object.hasOwn(state,'cropDay'))state.cropDay={date:today(),count:0}
  const cropDay=state.cropDay
  if(!cropDay||Array.isArray(cropDay)||!validDate(cropDay.date)||
    !int(cropDay.count,cropLimit)||cropDay.count+state.daily.count>state.total)throw Error('菜园答题记录不完整')
  if(!Object.hasOwn(state,'fishingDay'))state.fishingDay={date:today(),count:0}
  if(!Object.hasOwn(state,'sandDay'))state.sandDay={date:today(),count:0}
  const sandDay=state.sandDay
  // Saves made under the older twenty-round limit keep their day's progress.
  if(sandDay&&!Array.isArray(sandDay)&&Number.isInteger(sandDay.count)&&sandDay.count>clamRounds)
    sandDay.count=clamRounds
  if(!sandDay||Array.isArray(sandDay)||!validDate(sandDay.date)||!int(sandDay.count,clamRounds))
    throw Error('挖蛤蜊次数不完整')
  const fishing=state.fishingDay
  // A rewarded catch shares one exercise with the daily quiz. A miss never
  // overlaps a paid answer, and a garden exercise never counts as fishing.
  const nonGarden=state.total-cropDay.count
  if(!fishing||Array.isArray(fishing)||!validDate(fishing.date)||!int(fishing.count,fishingLimit)||
    fishing.count+(fishing.date===state.daily.date?0:state.daily.count)>nonGarden||
    state.daily.count+state.recent.filter(q=>q.miss).length>nonGarden)throw Error('钓鱼记录不完整')
  if(!Object.hasOwn(state,'blessing'))state.blessing={date:'',surprise:'',coins:0}
  const blessing=state.blessing
  if(!blessing||Array.isArray(blessing)||(blessing.date!==''&&!validDate(blessing.date))||
    (blessing.surprise!==''&&(!blessing.date||!has(treasureValues,blessing.surprise))))throw Error('祈福记录不完整')
  // Saves written before prayer coins were tracked simply start the day at zero;
  // the field is required from here on so a tampered amount cannot inflate the
  // rewards panel total past the prayer prize.
  if(!Object.hasOwn(blessing,'coins'))blessing.coins=0
  if(blessing.coins!==0&&blessing.coins!==prayerPrize)throw Error('祈福记录不完整')
  if(blessing.date!==today()){blessing.surprise='';blessing.coins=0}
  if(!Object.hasOwn(state,'balloons'))state.balloons=newBalloonState()
  if(!Object.hasOwn(state,'harvestToday'))state.harvestToday=newHarvest()
  const harvest=state.harvestToday
  if(!harvest||Array.isArray(harvest)||!validDate(harvest.date)||
    !Object.entries(harvestLimits).every(([id,max])=>int(harvest[id],max)))throw Error('采集记录不完整')
  if(!Object.hasOwn(state,'limit'))state.limit=defaultLimit
  if(!Object.hasOwn(state,'cooking'))state.cooking=null
  const pot=state.cooking
  if(pot!==null&&(!pot||Array.isArray(pot)||!has(recipes,pot.id)||!int(pot.start,Date.now())||
    pot.end!==pot.start+cookSeconds[pot.id]*1000))throw Error('烹饪进度不完整')
  if(!Object.hasOwn(state,'mushroom'))state.mushroom=newMushroomProgress()
  const mushroom=state.mushroom
  if(!mushroom||Array.isArray(mushroom)||!int(mushroom.level,mushroomLevels.length)||mushroom.level<1||
    !int(mushroom.tickets)||typeof mushroom.invitation!=='boolean')throw Error('采蘑菇进度不完整')
  if(!Object.hasOwn(state,'mushroomDay'))state.mushroomDay={date:today(),count:0}
  const grove=state.mushroomDay
  if(!grove||Array.isArray(grove)||!validDate(grove.date)||!int(grove.count,mushroomLimit))
    throw Error('采蘑菇次数不完整')
  if(!Object.hasOwn(state,'pool'))state.pool={cleared:0,board:null}
  if(!Object.hasOwn(state,'sand'))state.sand=newSand()
  const {pool,sand}=state
  if(!pool||!int(pool.cleared,linkLevels.length))throw Error('泳池进度不完整')
  if(pool.board!==null){
    const board=pool.board
    if(board?.level!==pool.cleared+1||board.settled||
      Object.hasOwn(board,'penguinUsed')&&typeof board.penguinUsed!=='boolean')throw Error('泳池进度不完整')
    // Prior stages are still complete. Only an obsolete layout needs a fresh deal.
    if(!validBoard(board)){
      if(!validLegacyBoard(board))throw Error('泳池进度不完整')
      pool.board=null
    }
  }
  if(!sand||!int(sand.rounds)||!Array.isArray(sand.open)||sand.open.length>=clamGoal||
    !sand.open.every(n=>int(n,holes-1))||new Set(sand.open).size!==sand.open.length||
    !int(sand.target,holes-1)||sand.open.includes(sand.target))throw Error('小游戏进度不完整')
  if(Object.hasOwn(sand,'loose')){
    // The old two-tap game had no ingredient bag. Credit only this unfinished
    // round's visible clams, once, and preserve a first scoop of loose sand.
    if((sand.loose!==-1&&sand.loose!==sand.target)||
      ['finds','taps','needed'].some(k=>Object.hasOwn(sand,k)))throw Error('沙滩进度不完整')
    sand.finds=sand.open.map(()=>'clam')
    sand.taps=Number(sand.loose===sand.target)
    sand.needed=pitDepth(Math.random)
    delete sand.loose
    if(sand.finds.length)give(state,'clam',sand.finds.length)
  }
  if(!Array.isArray(sand.finds)||sand.open.length!==sand.finds.length||
    !sand.finds.every(k=>k===null||ingredients.includes(k))||
    !int(sand.needed,8)||sand.needed<5||!int(sand.taps,sand.needed-1))throw Error('沙滩进度不完整')
  // Star Bank arrived after early saves: an old archive starts with an empty
  // wallet, the built-in task/achievement defaults and today's three tasks.
  if(!Object.hasOwn(state,'starBank'))state.starBank=createStarBank({date:today()})
  else validateStarBank(state.starBank)
  // Imported progress never controls family settings or the local clock.
  state.profile=normalizeProfile(state.profile)
  // The word book is a record of what a child has touched, so it is repaired
  // rather than rejected: a save written before the book existed opens with an
  // empty one, and an id that has since been renamed is dropped instead of
  // blocking the whole island. Nothing here can grant coins or skip a level.
  if(!Object.hasOwn(state,'book'))state.book={ids:[],first:{}}
  const book=state.book
  if(!book||Array.isArray(book)||typeof book!=='object')state.book={ids:[],first:{}}
  else{
    const ids=Array.isArray(book.ids)?book.ids.filter(id=>typeof id==='string'&&hasWord(id)):[]
    book.ids=[...new Set(ids)]
    const first={}
    for(const id of book.ids){
      const at=book.first?.[id]
      first[id]=Number.isInteger(at)&&at>=0&&at<=Number.MAX_SAFE_INTEGER?at:0
    }
    book.first=first
  }
  state.paper=normalizePaper(state.paper,today())
  state.balloons=normalizeBalloon(state.balloons)
  state.brawl=normalizeBrawl(state.brawl,today())
  state.deep=normalizeDeep(state.deep,today())
  state.theme=normalizeTheme(state.theme)
  const fields=newGame()
  for(const k of Object.keys(state))if(!Object.hasOwn(fields,k))delete state[k]
  return state
}

export function mushroomLeft(s){
  currentDay(s)
  return mushroomLimit-s.mushroomDay.count
}
// A win can carry the player directly to the next level once. Leaving the
// result screen keeps the level but starts a new round on the next visit.
const continuedWins=new WeakSet()
export function canContinueGrove(s,previous){
  return previous?.status==='won'&&!previous.ticket&&previous.level>=1&&
    previous.level+1===s.mushroom.level&&!continuedWins.has(previous)
}
export function startGroveRound(s,previous=null){
  if(continuedWins.has(previous))return false
  const left=mushroomLeft(s)
  if(canContinueGrove(s,previous)){
    continuedWins.add(previous)
    return true
  }
  if(!left)return false
  s.mushroomDay.count++
  return true
}

export function canVisitKingdom(s){
  return !!s?.mushroom.invitation&&playerRank(s).level>=20
}

// Bits identify individual stars. After lighting the gate, a new visit
// starts another hunt without extinguishing the original lights.
export function startStarHunt(s){
  return s.kingdom.stars===7?0:s.kingdom.stars
}
export function lightStar(s,index){
  if(!canVisitKingdom(s)||!int(index,2))return false
  s.kingdom.stars|=1<<index
  return true
}
export function lessonMask(s,id){
  return int(id,6)?s.kingdom.lessons[id]:0
}
export function finishLesson(s,id,level){
  if(!int(id,6)||!canVisitKingdom(s)||!int(level,lessonCount-1)||(lessonMask(s,id)&(1<<level)))return false
  s.kingdom.lessons[id]|=1<<level
  if(id===2)bloomChapters.forEach((levels,i)=>{
    if(levels.every(n=>lessonMask(s,2)&(1<<n)))s.kingdom.blooms|=1<<i
  })
  addXp(s,10)
  return true
}
export function hasPearl(s,id){
  return int(id,6)&&(lessonMask(s,id)===allLessons||!!(s.kingdom.keptPearls&(1<<id)))
}
export function pearlCount(s){
  return s.kingdom.lessons.filter((_,id)=>hasPearl(s,id)).length
}

export function queenProgress(s){
  return s.kingdom.day===today()?s.kingdom.answered:0
}
// Only accept the current day's next question, including after a reload.
export function solveQueenQuestion(s,day,index){
  if(!canVisitKingdom(s)||day!==today()||!int(index,2)||queenProgress(s)!==index)return false
  s.kingdom.day=day
  s.kingdom.answered=index+1
  if(index===2)s.kingdom.relics++
  addXp(s,5)
  return true
}
export function redeemUnicorn(s){
  if(!canVisitKingdom(s)||s.friends.unicorn||s.kingdom.relics<unicornCost)return false
  s.kingdom.relics-=unicornCost
  s.friends.unicorn=member('unicorn')
  return adopt(s,'unicorn')
}
export function summonGem(s,random=Math.random){
  const day=today()
  if(s.kingdom.summoned===day||!useSkill(s,'unicorn'))return null
  s.kingdom.summoned=day
  const gem=random()<.5?rollTreasure(random):''
  if(gem)give(s,gem)
  return {gem}
}

export function redeemInvitation(s){
  const progress=s.mushroom
  if(progress.invitation||progress.tickets<invitationCost)return false
  progress.tickets-=invitationCost
  progress.invitation=true
  return true
}

export function poolHint(s,board,confirmed=false){
  if(!validBoard(board)||board.settled)return null
  const pair=findPair(board)
  if(!pair)return null
  const day=currentDay(s)
  const coins=day.freeHint?0:poolHintPrice
  if(s.coins<coins)return {kind:'poor'}
  if(coins&&confirmed!==true)return {kind:'confirm'}
  day.freeHint=false
  s.coins-=coins
  return {kind:'hint',pair,coins}
}
export function penguinHint(s,board){
  if(!canSkill(s,'penguin')||!validBoard(board)||board.settled||board.penguinUsed||
    board.level>s.pool.cleared+1||board.level>s.pool.cleared&&s.pool.board&&board!==s.pool.board)return null
  const pair=findPair(board)
  if(!pair||!useSkill(s,'penguin'))return null
  board.penguinUsed=true
  return {kind:'hint',pair,coins:0}
}

// Save only the frontier board. Replaying a previous stage never overwrites it.
export function clearPool(s,board){
  if(!Number.isInteger(board?.level)||board.settled)return null
  const spec=linkLevels[board.level-1]
  if(!spec||board.cols!==spec.cols||board.rows!==spec.rows||
    !Array.isArray(board.tiles)||board.tiles.length!==spec.cols*spec.rows||!isCleared(board))return null
  const replay=board.level<=s.pool.cleared
  if(!replay&&(board.level!==s.pool.cleared+1||s.pool.board!==board))return null
  board.settled=true
  const coins=awardMiniGame(s),xp=addXp(s,10)
  if(replay)return coins||xp?{coins,xp,yarn:false}:null
  s.pool.cleared=board.level
  s.pool.board=null
  s.friends[s.active].played++
  return {coins,xp,yarn:love(s,3)}
}
export const clamGoal=3,holes=6,clamRounds=15
// Digging is real work, so a partner must be properly fed before taking the
// shovel. The gate lives next to the round itself and every entry reads the
// same check, so a starving pet can never slip in through a second door.
export const digFullness=20
export function digCheck(p){
  const fullness=Number.isFinite(p?.fullness)?Math.max(0,Math.floor(p.fullness)):0
  if(fullness<=0)return {ok:false,reason:'empty',fullness,need:digFullness}
  if(fullness<digFullness)return {ok:false,reason:'low',fullness,need:digFullness}
  return {ok:true,reason:'',fullness,need:digFullness}
}
// Two distinct refusals: no fullness at all, or some but not enough. The short
// label names the cause; the spoken line repeats it with the numbers a child
// needs to understand how much food is missing.
export function digRefusal(p){
  const check=digCheck(p)
  if(check.ok)return null
  const who=p?.name||'伙伴'
  return check.reason==='empty'
    ? {reason:'empty',icon:'satiety',title:'还没有饱食度',
      voice:who+'一点饱食度都没有了，先回家吃点东西，才有力气挖蛤蜊哦！'}
    : {reason:'low',icon:'satiety',title:'饱食度不足',
      voice:who+'只剩'+check.fullness+'点饱食度，挖蛤蜊要'+digFullness+'点，先吃点东西再来吧！'}
}
function nextSpot(open,rng){
  const choices=Array.from({length:holes},(_,j)=>j).filter(n=>!open.includes(n))
  return choices[Math.min(choices.length-1,Math.floor(rng()*choices.length))]
}
function pitDepth(rng){return 5+Math.min(3,Math.floor(rng()*4))}
function newSand(rounds=0,rng=Math.random){
  return {rounds,open:[],finds:[],target:nextSpot([],rng),taps:0,needed:pitDepth(rng)}
}
function rollCatch(rng){
  let slot=Math.floor(rng()*1000)
  for(const id of ingredients){
    slot-=shoreWeights[id]
    if(slot<0)return id
  }
  return null // The remaining 194 slots are empty.
}
export function clamLeft(s){
  currentDay(s)
  return Math.max(0,clamRounds-s.sandDay.count)
}
export function digClam(s,id,rng=Math.random){
  const round=s.sand
  if(!clamLeft(s))return null
  // The gate is checked when a round would start, never in the middle of one:
  // a partner who dips below the line after the first scoop still gets to
  // finish the pit instead of being stranded on a half-dug hole.
  const fresh=!round.open.length&&!round.taps
  if(fresh&&!digCheck(s.friends[s.active]).ok)return null
  if(!int(id,holes-1)||round.open.includes(id))return null
  if(round.target!==id)return {kind:'wrong'}
  if(++round.taps<round.needed)return {kind:'digging'}
  const item=rollCatch(rng)
  round.open.push(id)
  round.finds.push(item)
  if(item)give(s,item)
  if(round.open.length<clamGoal){
    round.target=nextSpot(round.open,rng)
    round.taps=0
    round.needed=pitDepth(rng)
    return {kind:item?'found':'miss',item}
  }
  s.sand=newSand(round.rounds+1,rng)
  s.sandDay.count++
  give(s,'shell')
  s.friends[s.active].played++
  return {kind:'complete',item,shells:1,coins:awardMiniGame(s),xp:addXp(s,10),yarn:love(s,2)}
}
export function give(s,item,n=1){s.bag[item]=(s.bag[item]||0)+n}
export function buy(s,item){
  if(!Object.hasOwn(cost,item)||s.coins<cost[item])return false
  if((toys.includes(item)||gear.includes(item)||Object.hasOwn(equips,item))&&s.bag[item])return false
  s.coins-=cost[item];give(s,item)
  return true
}
// Wearing gear never consumes it: the bag keeps the piece, the pet remembers
// what is on each slot. Only the current companion can be dressed, and only
// with its own gear. An empty item takes the slot off.
export function equip(s,slot,item=''){
  const p=s.friends[s.active]
  if(!p||!p.equip||typeof slot!=='string'||!Object.hasOwn(equipSlots,slot)||!Object.hasOwn(p.equip,slot))return false
  if(item===''||item==null){p.equip[slot]='';return true}
  if(typeof item!=='string'||!Object.hasOwn(equips,item))return false
  const e=equips[item]
  if(!e||e.slot!==slot||e.pet!==s.active||!(s.bag[item]>0))return false
  p.equip[slot]=item
  return true
}
export function adopt(s,id){
  if(!Object.hasOwn(animals,id))return false
  if(!s.friends[id]){
    if(!Number.isInteger(animals[id].price)||s.coins<animals[id].price)return false
    s.coins-=animals[id].price;s.friends[id]=member(id)
  }
  // Calling a sixth friend swaps the current companion's place, never their progress.
  if(!s.residents.includes(id)){
    if(s.residents.length<homeLimit)s.residents.push(id)
    else s.residents[s.residents.indexOf(s.active)]=id
  }
  s.active=id;return true
}
export function startCooking(s,id,now=Date.now()){
  if(s.cooking!==null||typeof id!=='string'||!Object.hasOwn(recipes,id)||
    !int(now,Number.MAX_SAFE_INTEGER-60000))return false
  const list=Object.entries(recipes[id])
  if(!list.every(([k,n])=>s.bag[k]>=n))return false
  for(const [k,n] of list)give(s,k,-n)
  s.cooking={id,start:now,end:now+cookSeconds[id]*1000}
  return true
}
export function finishCooking(s,now=Date.now()){
  if(!s.cooking||!Number.isSafeInteger(now)||now<s.cooking.end)return ''
  const {id}=s.cooking
  s.cooking=null
  give(s,id)
  return id
}
export function love(s,n=1,id=s.active){
  const p=s.friends[id]
  const prize=(p.affection%10)+n>=10
  p.affection+=n
  if(prize)give(s,'yarn')
  return prize
}
export function playWithToy(s,id,item,now=Date.now()){
  if(!s.residents.includes(id)||!toys.includes(item)||!(s.bag[item]>0)||!int(now,Number.MAX_SAFE_INTEGER-fullMoodTime))return null
  const pet=s.friends[id]
  pet.played++
  const mood=restoreMood(pet,toyMood[item],now)
  return {xp:addXp(s,toyXp[item]),mood,prize:love(s,2,id)}
}
export function feed(s,item,now=Date.now()){
  if(!food.includes(item)||!(s.bag[item]>0)||(cans.includes(item)&&item!==s.active+'Can')||
    !int(now,Number.MAX_SAFE_INTEGER-fullMoodTime))return null
  const pet=s.friends[s.active]
  give(s,item,-1)
  pet.fed++
  settleFullness(pet,now)
  pet.fullness=Math.min(100,pet.fullness+foodFullness[item])
  restoreMood(pet,foodMood,now)
  addXp(s,10)
  const amount=animals[s.active].fav===item||meals.includes(item)||cans.includes(item)?4:2
  return {amount,prize:love(s,amount)}
}
export function garden(s,i,what,now=Date.now()){
  if(!int(i,2)||!int(now,Number.MAX_SAFE_INTEGER-growthTime))return false
  const p=s.plots[i]
  if(!p&&crops.includes(what))s.plots[i]={kind:what,end:0}
  else if(p&&!p.end&&what==='water')p.end=now+growthTime
  else if(p?.end&&p.end<=now&&(what==='pick'||what==='harvest')){
    if(what==='harvest'&&!useSkill(s,'fox'))return false
    give(s,p.kind,what==='harvest'?3:2)
    s.harvests++
    s.plots[i]=null
  }else return false
  return true
}
export function waterAll(s,now=Date.now()){
  if(!int(now,Number.MAX_SAFE_INTEGER-growthTime)||!s.plots.some(p=>p?.end===0)||!useSkill(s,'bunny'))return 0
  let count=0
  for(const [i,p] of s.plots.entries()){
    if(p?.end===0&&garden(s,i,'water',now))count++
  }
  return count
}
export function remainingHarvest(s,id){
  if(typeof id!=='string'||!Object.hasOwn(harvestLimits,id))return 0
  currentDay(s)
  return harvestLimits[id]-s.harvestToday[id]
}
export function gather(s,id){
  if(!remainingHarvest(s,id))return 0
  s.harvestToday[id]++
  give(s,id)
  return 1
}
const currentQuestions=new WeakMap()
// The chest quiz deals fresh numbers every time it is opened, so a question the
// child got wrong is not handed back unchanged when they return.
export function question(s){
  const q={...nextQuestion(s.level,s.last),tried:[],hint:null,done:false}
  currentQuestions.set(s,{q,date:today()})
  return q
}
export function fishingLeft(s){
  currentDay(s)
  return fishingLimit-s.fishingDay.count
}
export function answerFishing(s,q,n){
  const pending=currentQuestions.get(s)
  if(!pending||pending.q!==q||pending.date!==today()||q.plot!==undefined||q.tried?.length||!fishingLeft(s))return null
  const caught=recordAnswer(s,q,n,true)
  if(caught===null)return null
  s.fishingDay.count++
  if(!caught)return {miss:true}
  give(s,'fish')
  return {miss:false,...mathReward(s)}
}
export function cropLeft(s){
  currentDay(s)
  return cropLimit-s.cropDay.count
}
export function cropQuestion(s,i){
  const p=int(i,2)?s.plots[i]:null
  if(!p||p.end<=Date.now()||!cropLeft(s))return null
  return Object.assign(question(s),{plot:i,crop:p.kind,cropEnd:p.end,plant:p})
}
function activeCrop(s,q,now){
  const p=int(q?.plot,2)?s.plots[q.plot]:null
  // A harvested/replanted plot and another answer on the same plot both
  // invalidate an outstanding question, even if the crop kind is unchanged.
  if(!p||p!==q.plant||p.kind!==q.crop||p.end!==q.cropEnd||p.end<=now||!cropLeft(s))return null
  return p
}
export function answerCrop(s,q,n){
  const now=Date.now(),p=activeCrop(s,q,now)
  if(!p)return null
  const result=recordAnswer(s,q,n)
  if(result!==true)return result
  s.cropDay.count++
  p.end=Math.max(now,p.end-hour)
  return {ripe:p.end===now,end:p.end}
}
export function hint(s,q){
  const pending=currentQuestions.get(s)
  if(!q||pending?.q!==q||pending.date!==today()||q.done||q.hint!=null||
    !Array.isArray(q.options)||!Array.isArray(q.tried)||!q.options.includes(q.answer)||
    q.plot!==undefined&&!activeCrop(s,q,Date.now()))return null
  const wrong=q.options.find(n=>n!==q.answer&&!q.tried.includes(n))
  if(wrong==null||!useSkill(s,'cat'))return null
  q.hint=wrong
  return wrong
}
function currentDay(s){
  const date=today()
  if(s.daily.date!==date)s.daily=newDay(date)
  if(s.xpDay.date!==date)s.xpDay={date,count:0}
  if(s.cropDay.date!==date)s.cropDay={date,count:0}
  if(s.fishingDay.date!==date)s.fishingDay={date,count:0}
  if(s.sandDay.date!==date)s.sandDay={date,count:0}
  if(s.mushroomDay.date!==date)s.mushroomDay={date,count:0}
  if(s.harvestToday.date!==date)s.harvestToday=newHarvest(date)
  if(s.blessing.date!==date){s.blessing.surprise='';s.blessing.coins=0}
  if(s.paper&&s.paper.daily.date!==date)s.paper.daily={date,drops:0}
  if(s.brawl&&s.brawl.daily.date!==date)s.brawl.daily={date,wins:0}
  if(s.deep&&s.deep.day.date!==date)s.deep.day={date,count:0}
  syncBalloons(s,date)
  return s.daily
}
function pay(s,source,amount,day=currentDay(s),cap=dailyCoins){
  const coins=Math.min(amount,cap-day[source])
  day[source]+=coins
  s.coins+=coins
  return coins
}
export function login(s){return pay(s,'login',dailyCoins)}
function rollTreasure(random){
  let slot=Math.min(99,Math.floor(random()*100))
  for(const [id,weight] of Object.entries(treasureWeights)){
    slot-=weight
    if(slot<0)return id
  }
}
// Prayer pays a coin prize of its own, so the rewards panel can show it as a
// fourth row instead of lumping it into the three daily allowances. The coins
// still bypass those allowances: praying never eats into the login, arithmetic
// or mini-game purses, and the record only remembers what this prayer paid.
export function pray(s,random=Math.random){
  const day=currentDay(s)
  if(s.blessing.date===day.date)return null
  const coins=random()<.5?prayerPrize:0
  const butterfly=random()<.1
  const food=coins?'':ingredients[Math.min(ingredients.length-1,Math.floor(random()*ingredients.length))]
  const surprise=butterfly?rollTreasure(random):''
  s.coins+=coins
  if(food)give(s,food)
  s.blessing={date:day.date,surprise,coins}
  return {coins,food,surprise}
}
export function catchButterfly(s){
  currentDay(s)
  const id=s.blessing.surprise
  if(!id)return ''
  s.blessing.surprise=''
  give(s,id)
  return id
}
export function sellTreasure(s,id){
  if(typeof id!=='string'||!Object.hasOwn(treasureValues,id)||!(s.bag[id]>0))return 0
  give(s,id,-1)
  const coins=treasureValues[id]
  s.coins+=coins
  return coins
}
// The day's coin total counts every purse the panel shows, prayer included, so
// the number beside the coin and the four progress rows can never disagree.
export function dailyStatus(s){
  const {count:used,login,math,games,freeHint}=currentDay(s),limit=s.limit
  const left=Math.max(0,Math.min(limit-used,Math.floor((dailyCoins-math)/mathPrize)))
  const prayer=s.blessing.date===today()?s.blessing.coins:0
  return {used,limit,left,maximum:dailyCoins,login,math,games,prayer,
    total:login+math+games+prayer,freeHint}
}
// Each row of the rewards panel fills exactly when that source has paid all it
// can today, so a shorter practice day still shows a full arithmetic row.
// Prayer has one fixed coin prize, so its cap is that prize while the wish is
// still ahead. Once today's wish has been spent, the cap follows what it
// actually paid: a paid wish keeps 20, but a wish that paid a snack leaves the
// row at 0 of 0 so neither the bar nor the day's maximum promises coins that
// can no longer arrive.
export function dailyCaps(s){
  const mathCap=Math.max(currentDay(s).math,Math.min(dailyCoins,s.limit*mathPrize))
  const wished=s.blessing.date===today()
  return {login:dailyCoins,math:mathCap,games:dailyCoins,prayer:wished?s.blessing.coins:prayerPrize}
}
function recordAnswer(s,q,n,singleTry=false){
  if(!q||q.done||n===q.hint||!Array.isArray(q.options)||!q.options.includes(n)||
    !Array.isArray(q.tried)||q.tried.includes(n))return null
  const miss=n!==q.answer
  if(miss){
    q.tried.push(n)
    if(!singleTry)return false
  }
  q.done=true;s.total++
  const ok=!q.tried.length
  if(ok)s.first++
  s.last={a:q.a,b:q.b,op:q.op}
  const record={...s.last,answer:q.answer,ok}
  if(miss)record.miss=true
  else addXp(s,5)
  s.recent=[record,...s.recent].slice(0,10)
  return !miss
}
export function answer(s,q,n){
  if(q?.plot!==undefined)return null
  const result=recordAnswer(s,q,n)
  if(result!==true)return result
  return mathReward(s)
}
function mathReward(s){
  const {left}=dailyStatus(s)
  if(!left)return {coins:0,bonus:false,rewarded:false}
  // Every rewarded question pays the same small amount, so a longer quiz simply
  // spreads the same daily allowance over more questions.
  const coins=pay(s,'math',mathPrize,s.daily)
  s.daily.count++
  const bonus=s.daily.count%bonusEvery===0
  if(bonus)give(s,'yarn')
  return {coins,bonus,rewarded:true}
}
