import {nameOf,islandName,normalizeProfile} from './profile.js'
import {setAvatar} from './avatar.js'
import {openAvatarEditor} from './avatarEditor.js'
import {createPlayLimit} from './playLimit.js'
import {createPlayClock} from './playClock.js'
import {clockText} from './clock.js'
import './clock.css'
import {familyPanel} from './parents.js'
import {createTuningSync, tuningFields} from './tuning.js'
import './levels.css'
import './friends.css'
import './travel.css'
import './store.css'
import './wishes.css'
import './library.css'
import './grove.css'
import './reef.css'
import './dive.css'
import './toybox.css'
import {petTouch} from './petTouch.js'
import {toyBox,touchLine,sadLine} from './toybox.js'
import {oceanSpots} from './oceanWorld.js'
import {oceanMenu,alignOcean,startReef} from './reefView.js'
import {diveVisit} from './diveVisit.js'
import {outfittingSite} from './diving.js'
import {diveLine} from './diveLines.js'
import {confirmation,askFirst} from './confirm.js'
import {gladeLand} from './mushroomGlade.js'
import {grovePanel,playGrove,exchangeLink} from './mushroomPlay.js'
import {trailStops} from './starlight.js'
import {homeView,storeView,libraryView} from './home.js'
import {places,treeSites,mathChest} from './journey.js'
import {islandTime,closedForNight,sleepUntilMorning,makeNightSignal} from './daylight.js'
import {lighthouseSite} from './terrain.js'
import {scarecrowSite} from './farm.js'
import {makeHeartCue} from './heart.js'
import {titleScreen} from './title.js'
import {atlas,alignMap,alignLand,alignDoors,alignNeighbors,floatingControls} from './atlas.js'
import {seaside} from './seaside.js'
import {makeWorld} from './world.js'
import {play,say,speakSeq,unlockAudio,hush,setMusicScene,configureAudio,playingAudio,hasLocalVoice,primeVoice} from './sound.js'
import {pray,catchButterfly,treasureValues,sellTreasure,key,animals,names,gear,toys,cans,login,ingredients,gather,remainingHarvest,newGame,validate,buy,adopt,buyShip,startCooking,finishCooking,redeemInvitation,startGroveRound,feed,love,garden,cropLeft,cropQuestion,answerCrop,fishingLeft,answerFishing,question,answer,give,today,waterAll,hint,canGoOut,moodValue,playWithToy,playerRank,addXp,dailyStatus,clamLeft,clamRounds,digRefusal,drainFullness} from './game.js'
import {i,ib,button,hud,makePanel,growthTime,gardenTip,noCropQuiz,skillSpeech,fishing} from './views.js'
import {touchWord,sayWord,wordSegments,knows} from './touchWord.js'
import {readBook,allWords} from './wordbook.js'
import {setStudy, setLocale, locale} from './locale.js'
import {spoken} from './math.js'
import {translateTree, translateDocument, watchTree} from './i18n.js'

const $=sel=>document.querySelector(sel)
// Every panel is built as an HTML string and handed to innerHTML, so the
// translation pass runs here rather than in each builder: one place to write
// markup, one place that makes sure it is in the island's language. In Chinese
// the pass returns immediately, so the markup is byte-identical to before.
function paint(el,html){
  el.innerHTML=html
  translateTree(el)
  // Only the action layer holds pet tags, and they can only be measured once
  // they are in the document; doing it here keeps every builder honest instead
  // of asking each caller to remember.
  if(el===action)fitPetTags()
  return el
}
const game=$('#game'),dialog=$('#dialog'),bar=$('#hud'),action=$('#action'),land=$('#landmarks')
const toast=$('#toast'),askBox=$('#askFirst'),toybox=$('#toybox')
let grove=null,groveResult=null,reefAction=null,nextSong=0,diving=null
let s=newGame(),world=null,page='',sub='',read='',q=null,which=0,restore=null,loaded=true
let going=false,toastTimer,waitingSave=false
let indoors=false,night=false,room='',toDoor='',aisle='food'
let heartCue,trailIndex=-1
let opening=true,mini=null,lastRank,prevXp=0
const welcome=$('#welcome')
const companion=()=>s.friends[s.active]
const nightSignal=makeNightSignal()
try{
  const saved=localStorage.getItem(key)
  if(saved)s=validate(JSON.parse(saved))
}catch{loaded=false}
let locked=false,editor=null
const playLimit=createPlayLimit({onChange:syncLimit})
const family=familyPanel(playLimit,{read:tuning,write:applyTuning})
// The countdown clock under the avatar. It only reads the play-limit snapshot,
// so it stays independent of the island's own day/night light.
const playClock=createPlayClock({onReadTime:()=>{
  if(locked||opening||document.querySelector('dialog[open]'))return
  const line=clockText()
  message(line,'clock',2600,s.sound?line:'')
}})

function tuning(){
  return {level:s.level,rewards:s.limit,exp:s.xp,coins:s.coins,tickets:s.mushroom.tickets}
}
const tuningSync=createTuningSync()
function applyTuning(values){
  tuningSync.note(values)
  const now=tuning()
  if(tuningFields.every(name=>now[name]===values[name]))return
  s.level=values.level
  s.limit=values.rewards
  s.xp=values.exp
  s.xpDay.count=Math.min(s.xpDay.count,values.exp)
  s.coins=values.coins
  s.mushroom.tickets=values.tickets
  q=null
  notifyChanged('家长已调整游戏数据','check')
}
function pullTuning(state){
  const changed=tuningSync.pull(state)
  if(!changed)return false
  if(changed.level!==undefined)s.level=changed.level
  if(changed.rewards!==undefined)s.limit=changed.rewards
  if(changed.exp!==undefined){s.xp=changed.exp;s.xpDay.count=Math.min(s.xpDay.count,changed.exp)}
  if(changed.coins!==undefined)s.coins=changed.coins
  if(changed.tickets!==undefined)s.mushroom.tickets=changed.tickets
  q=null
  return true
}

function applyProfile(){
  setAvatar(s.profile)
  document.title=islandName(s.profile)
  world?.refreshPlayer()
}
applyProfile()
night=islandTime(Date.now(),s.morningAt).night
configureAudio(s)

function syncLimit(state){
  if(locked!==state.locked){
    locked=state.locked
    game.inert=locked
    world?.setPaused(locked)
    if(locked){
      gestures.cancel()
      editor?.close()
      editor=null
      if(askBox.open)askBox.close()
      if(!opening){
        if(loaded)save()
        if(grove||mini||page==='reef')show()
        heartCue?.pause(performance.now())
      }
      hush()
      configureAudio({sound:false,music:false})
    }else{
      configureAudio(opening?{sound:s.sound,music:s.music}:s)
      heartCue?.resume(performance.now())
    }
  }
  family.update(state)
  playClock.update(state,!opening)
  if(pullTuning(state)){
    q=null
    if(world)commit()
    else save()
  }
}

function customize(first=false){
  if(editor||locked)return
  hush()
  editor=openAvatarEditor({profile:s.profile,first,
    onCancel(){editor=null},
    onSave(profile){
      editor=null
      syncLimit(playLimit.snapshot())
      if(locked)return
      s.profile=normalizeProfile(profile)
      applyProfile()
      if(first){enterIsland();return}
      save()
      redraw()
      show()
      world.celebrate()
      message('新造型换好啦！','player',1900,'新造型换好啦，真好看！')
    }
  })
}

function enterIsland(){
  if(!opening||playLimit.start().locked)return
  heartCue=makeHeartCue(performance.now())
  opening=false
  welcome.remove()
  configureAudio(s)
  world.enter()
  show()
  play('open')
  if(loaded){claimLogin();save();updatePot(Date.now())}
  else message('存档不可用，请检查浏览器存储','bag',4200,'存档读不出来，请让家长检查一下浏览器存储。')
}

function message(text,ico='',duration=1900,voice=''){
  clearTimeout(toastTimer)
  delete toast.dataset.signal
  toast.classList.remove('upgrade')
  paint(toast,(ico?i(ico):'')+'<b>'+text+'</b>')
  toast.classList.add('show')
  // Every toast is also read aloud, so a child who cannot read the short label
  // still hears what just happened. Longer wordings pass their own voice line.
  say(voice||text)
  toastTimer=setTimeout(()=>toast.classList.remove('show'),duration)
}
function burst(icon='star',count=15,x=innerWidth*.5,y=innerHeight*.49){
  const host=$('#sparkles')
  for(let n=0;n<count;n++){
    const p=document.createElement('span')
    p.innerHTML=i(n%4===3?'star':icon)
    const a=(Math.PI*2/count)*n,d=(.5+.5*Math.random())*Math.min(286,innerWidth*.36,innerHeight*.42)
    p.style.cssText='left:'+x+'px;top:'+y+'px;--dx:'+Math.cos(a)*d+'px;--dy:'+Math.sin(a)*d+'px;--rot:'+(Math.random()*230-115)+'deg;animation-delay:'+Math.random()*.18+'s'
    host.append(p)
    setTimeout(()=>p.remove(),1490)
  }
}
function save(){
  try{
    localStorage.setItem(key,JSON.stringify(s))
  }catch{
    if(!waitingSave){setTimeout(()=>message('未能保存，请导出进度','bag',4500,'进度没能保存，请让家长帮你导出进度。'),250);waitingSave=true}
  }
}
let lastLandHtml=''
// The chest book sits on the lid and never bobs, so its screen position is
// purely a projection. Recomputing it here keeps a rebuilt landmark layer
// from showing the book at the origin for one frame.
function bookPoint(){
  const [cx,cz]=mathChest
  const point=world.project(cx,1.82,cz)
  point[1]=Math.min(point[1],world.project(cx,1,cz)[1]-25)
  return point
}
// The hunger pill holds one line, and the English wording is wider than a
// phone. Rather than clip it, the tag drifts once it does not fit — but only
// then, because a short tag that moves is harder to read than one that sits
// still. The measurement has to happen after the tag is in the document, so it
// runs here rather than in hud(), which only returns a string.
function rollHungerTag(){
  const tag=bar.querySelector('.hunger-tag')
  if(!tag)return
  const track=tag.querySelector('.tag-track')
  if(!track)return
  // A copy is half the track, so the tag rolls when one copy is wider than the
  // room inside the pill. The padding is subtracted because clientWidth counts
  // it: comparing against clientWidth alone would let a copy overflow by the
  // two paddings and still be reported as fitting.
  const copy=track.firstElementChild
  if(!copy)return
  const style=getComputedStyle(tag)
  const room=tag.clientWidth-parseFloat(style.paddingLeft||0)-parseFloat(style.paddingRight||0)
  const over=copy.getBoundingClientRect().width>room+1
  tag.classList.toggle('rolling',over)
}
window.addEventListener('resize',rollHungerTag)
// A pet's name tag hangs centred under the pet, which is fine until the pet
// stands near a screen edge: the English line is longer than the pet, so half
// of it would sit off-screen and be clipped there -- the same cut the old 6.8em
// clamp made, just at a different place. Each tag is nudged by the smallest
// amount that brings it back inside, so a tag that already fits does not move
// and one near an edge slides instead of losing a word. The shift is a CSS
// variable because the tag is positioned with translate, which keeps the pill
// centred on the pet at --tag-shift:0.
function fitPetTags(){
  if(!action)return
  const tags=action.querySelectorAll('.resident span')
  if(!tags.length)return
  const pad=8,width=document.documentElement.clientWidth
  for(const tag of tags){
    tag.style.setProperty('--tag-shift','0px')
    const box=tag.getBoundingClientRect()
    const shift=box.left<pad?pad-box.left:box.right>width-pad?width-pad-box.right:0
    if(shift)tag.style.setProperty('--tag-shift',shift+'px')
  }
}
window.addEventListener('resize',fitPetTags)
function redraw(){
  lastMood=moodSignature()
  paint(bar,hud(s))
  rollHungerTag()
  const controls=floatingControls(s)
  if(controls!==lastLandHtml){
    lastLandHtml=controls
    paint(land,controls)
    position(land.firstElementChild,bookPoint())
  }
  land.querySelector('.floater.heart').hidden=true
  world.updateTrees(remainingHarvest(s,'apple'),remainingHarvest(s,'wood'))
  world.setPet(s.active,companion().outfit,canGoOut(companion()))
  world.updateGarden(s.plots)
  world.openBridge(playerRank(s).level>=30)
  if(indoors)world.setHome(s,night,room)
}
function rememberLevel(){
  lastRank=playerRank(s).level;prevXp=s.xp
}
function commit(prelude){
  const {level,xp}=playerRank(s),gained=xp-prevXp,up=level>lastRank
  save();redraw();rememberLevel()
  if(up){
    queueMicrotask(()=>{
      const line={10:nameOf(s)+'十级啦！可以去找美人鱼，探险海底世界了！',20:nameOf(s)+'二十级啦！带上邀请函，去树屋二楼找传送门吧！',30:nameOf(s)+'三十级啦！雾散啦，可以过桥去岛外玩了！'}[level]||nameOf(s)+'升级啦！'
      world.celebrate();burst('star',16)
      message(nameOf(s)+'升到 '+level+' 级啦！','player',2700,prelude?[prelude,line]:line)
      toast.classList.add('upgrade');play('correct')
    })
  }else if(gained>0){
    queueMicrotask(()=>{
      if(toast.classList.contains('show'))toast.querySelector('b').append('　经验 +'+gained)
      else if(!['pool','dig'].includes(page))message(nameOf(s)+'经验 +'+gained,'star',1350,'经验加'+gained+'，继续加油！')
    })
  }
}
function rewardSpeech(line){
  return q.done&&q.reward?.rewarded&&!dailyStatus(s).left?[line,'算术金币领完啦，明天再来吧！']:line
}
// A fresh chest question is dealt every time the panel opens, so a wrong answer
// is never handed back unchanged next visit.
function chestQuiz(){
  const q=question(s)
  save()
  return q
}
function show(pageName='',section='',speak=true){
  nightSignal()
  gestures.cancel()
  closeToys()
  const current=page
  if(diving){diving.dispose();diving=null}
  if(current==='far')world.stopFar()
  if(current==='sailing')world.setSailing(null)
  if(current==='trail'){world.setTrail(-1);trailIndex=-1}
  if(current!==pageName)hush()
  page=pageName
  if(!page||['dig','pool','map','fishing'].includes(page))room=''
  toDoor=''
  indoors=!!room
  setMusicScene(page==='far'||!indoors?'island':room)
  game.classList.toggle('indoors',indoors)
  sub=section||({pets:'food',shop:'food'}[page]||'')
  if(page!=='restore')restore=null
  going=false
  world.cancelMove()
  world.setAtlas(page==='map')
  if(grove){grove.dispose();grove=null}
  if(mini){mini.dispose();mini=null;world.setSeaside(null)}
  toast.classList.remove('show')
  action.innerHTML=''
  game.dataset.mode=page==='map'?'hunt':page==='fishing'?'fishing':page?'dialog':'island'
  const reel=page==='fishing'&&q?.done&&current===page
  world.setFishing(page==='fishing',reel?q.options.indexOf(q.reward?.miss?q.tried[0]:q.answer):-1,!!q?.reward?.miss)
  reefAction=null
  const sea=page==='ocean'||page==='reef'
  world.setOcean(sea?Number(sub): -1)
  world.setHome(indoors?s:null,night,room)
  if(page==='diving'){
    game.dataset.mode='diving'
    dialog.innerHTML='';world.showPet(null)
    diving=diveVisit({host:action,world,s,askBox,save,commit,burst,close:()=>show(),night:()=>night,message})
    return
  }
  if(sea){
    dialog.innerHTML='';world.showPet(null)
    game.dataset.mode='ocean'
    if(page==='ocean'){
      paint(action,oceanMenu(s.reefStars))
      alignOcean(action,oceanSpots(innerWidth,innerHeight))
      read='欢迎来到海底世界！点一下喜欢的地方，来解开谜题吧！'
      if(speak)say(current==='reef'?'返回海底地图，选一个喜欢的地方吧！':read)
    }else reefAction=startReef(Number(sub),action,s,()=>{addXp(s,10);commit()},burst)
    return
  }
  if(page==='far'){
    dialog.innerHTML='';world.showPet(null)
    game.dataset.mode='far'
    const kingdom=sub==='kingdom'
    read=kingdom?'欢迎来到精灵王国！带上伙伴，去找三颗小星星吧！':'来到岛外世界啦！走一走，找齐三颗小星星吧！'
    paint(action,'<div class="home-world"></div><div class="ocean-header"><h2>'+i(kingdom?'portal':'islands')+(kingdom?'精灵王国':'岛外世界')+'</h2><div class="tools">'+ib('say','speak','再听一遍')+button('exit',i('back')+'返回','big small')+'</div></div><div class="home-nav">'+button('seekStar',i('star')+'找星星 0 / 3','big small')+'</div>')
    world.startFar(sub,s,count=>{
      const all=count===3
      const seek=action.querySelector('[data-act="seekStar"]')
      paint(seek,i(all?'check':'star')+(all?'找齐啦！':'找星星 '+count+' / 3'))
      seek.disabled=all
      play(all?'correct':'collect')
      message(all?'星星找齐啦！':'星星 '+count+' / 3','star',1900,all?'三颗小星星都找到了！':'找到小星星啦！')
      if(all){addXp(s,10);commit();burst('star',17)}
    })
    say(read)
    return
  }
  if(page==='sailing'){
    dialog.innerHTML='';world.showPet(null)
    game.dataset.mode='sailing'
    paint(action,'<div class="home-exit">'+button('exit',i('ship')+'返航','big small','返航')+'</div>')
    world.setSailing(()=>{
      show()
      message('返航啦！','ship',2400,'欢迎回来，小船长！')
    })
    say('出发啦！')
    return
  }
  if(page==='library'){
    dialog.innerHTML='';world.showPet(null)
    game.dataset.mode='home'
    paint(action,libraryView(s)+'<div class="home-nav">'+exchangeLink(s.mushroom)+'</div>')
    if(speak&&current!=='library'){
      say(nameOf(s)+'，欢迎来我的树屋图书馆！')
      world.greetElf()
    }
    return
  }
  if(page==='store'){
    dialog.innerHTML='';world.showPet(null)
    game.dataset.mode='home'
    paint(action,storeView(s))
    if(speak&&current!=='shop')say('欢迎光临！点机器人，看看有什么好东西吧！')
    return
  }
  if(page==='home'){
    dialog.innerHTML='';world.showPet(null)
    game.dataset.mode='home'
    paint(action,homeView(s,night))
    if(speak&&!['home','pets','friends','adopt','kitchen','dish','meal'].includes(current)){
      say(touchLine)
    }
    return
  }
  if(page==='mushroomRound'){
    world.showPet(null)
    read='快点冒出来的蘑菇吧！'
    grove=playGrove(dialog,s,result=>{
      groveResult=result
      show('mushroomResult')
      if(result.status==='won'){play('correct');burst('star',12)}
      else play('retry')
    },()=>{addXp(s,10);commit()},commit)
    say(read)
    return
  }
  if(page==='pool'||page==='dig'){
    game.dataset.mode=page
    dialog.innerHTML='';world.showPet(null)
    mini=seaside(page,{s,world,host:action,save,commit,burst})
    return
  }
  if(page==='fishing'){
    if(!q||current!==page)q=question(s)
    dialog.innerHTML=''
    world.showPet(null)
    const result=fishing(q,s)
    paint(action,result.html)
    const next=action.querySelector('[data-act="next"]')
    if(next){next.disabled=true;setTimeout(()=>{next.disabled=false},1250)}
    read=rewardSpeech(result.read)
    if(speak)say(read)
    return
  }
  dialog.classList.toggle('again',current===page)
  if(!page||page==='map'){
    dialog.innerHTML=''
    world.showPet(null)
    if(page==='map'){
      paint(action,atlas(s,night))
      if(speak)say('想去哪里玩？点一下就出发啦！')
    }
    return
  }
  if(page==='math'&&(!q||current!=='math'))q=chestQuiz()
  const view=['exchange','mushrooms','mushroomResult'].includes(page)
    ?grovePanel(s,page,page==='mushroomResult'?groveResult:null,night):makePanel(s,page,sub,q,which)
  read=page==='math'?rewardSpeech(view.read):view.read
  paint(dialog,view.html)
  // An accidental second tap must not confirm a purchase, redemption or start.
  const confirm=dialog.querySelector('[data-act^="buy:"],[data-act="playPool"],[data-act="startGrove"],[data-act="redeem"],[data-act="sail"],[data-act="orderShip"],[data-act="payShip"]')
  if(confirm){
    confirm.disabled=true
    setTimeout(()=>{confirm.disabled=false},400)
  }
  if(page==='adopt')world.showPet($('#model'),sub,'none')
  else if(page==='pets')world.showPet($('#model'),s.active,companion().outfit)
  else world.showPet(null)
  if(speak&&page!=='settings'&&page!=='recent')say(read)
}
// Switch language without a reload. Every panel is built from Chinese source
// strings and translated on the way into the DOM, so the page cannot be
// rewritten in place: the only copy of the Chinese is the builders' own code.
// The screen is therefore rebuilt from those builders, which is also why the
// choice costs nothing to undo -- switching back redraws the Chinese.
function relanguage(){
  hush()
  applyProfile()
  translateDocument()
  if(opening){
    paint(welcome,titleScreen(s.profile))
    welcome.classList.toggle('quiet',!s.music)
  }
  lastLandHtml=''
  redraw()
  if(playingWith)drawToys()
  if(page)show(page,sub,false)
  // The line the panel would have read out is now in the new language, so a
  // child who switched to English hears English rather than a stale prompt.
  if(read)say(read)
}
function notifyChanged(text='',ico='check',effect='collect',voice='',rerender=true){
  commit()
  if(rerender&&page)show(page,sub,false)
  if(text)message(text,ico,1920,voice)
  play(effect)
}
function watered(){
  const left=cropLeft(s)
  const voice='浇好水啦，两小时后成熟！'
  notifyChanged('2 小时成熟'+(left?' · 点作物答题':''),'water','grow',left?[voice,gardenTip]:voice)
}
function checkCropTime(){
  if(page==='cropQuiz'&&!q.done&&q.cropEnd<=Date.now()){
    show('garden','',false)
    play('grow')
    message('成熟啦！',q.crop,1800,'已经成熟啦，去收菜吧！')
    return true
  }
  return false
}
function notEnough(){
  const day=dailyStatus(s)
  if(day.left)message('金币不够，去答题吧','math',2230,'点金币宝箱，先去赚点金币吧。')
  else if(day.games<50)message('去玩小游戏赚金币吧','duck',2400,'金币还不够，慢慢攒起来吧！')
  else message('金币还不够，明天再来领吧','gift',3100,'金币还不够，慢慢攒起来吧！')
  play('retry')
}
function onTap(act,e){
  if(locked)return
  const signal=nightSignal(act,night&&!page&&!opening)
  if(act==='lighthouse'||act==='scarecrow'){
    if(page||opening||!night||world.playing)return
    gestures.cancel()
    world.cancelMove()
    going=false;toDoor=''
    play(signal?'bubble':'tap')
    if(signal){
      message(signal,'saucer',5100,signal)
      toast.dataset.signal=act
      alignSignal(world.project)
      burst('star',7,e.clientX,e.clientY)
    }
    return
  }
  if(act==='trick'||act==='previewTouch'&&page==='pets'){touchPet(s.active,e);return}
  if(act==='preview'&&page==='adopt'){
    play(animals[sub].voice)
    return
  }
  if(page||world.playing||opening)return
  if(act==='girl'){world.celebrate();play('jump');say(dailyStatus(s).left?'你好呀！点宝箱，一起来赚金币吧。':'点地图，选择你想去的地方。');return}
  if(act==='walk'){going=false;toDoor='';play('tap');return}
  // A landmark names itself the first time a child touches it and then stays
  // quiet, so walking past the fountain never turns into a lesson. The check
  // runs before the action so the tap still does what it did before.
  if(LANDMARK_WORDS[act]&&touchWord(s,LANDMARK_WORDS[act],{firstOnly:true}))return
  run(act)
}
// Only the places that are a thing rather than a way in. A door, a gate or a
// chest leads somewhere and already speaks its own line; naming it would double
// up on the same tap.
const LANDMARK_WORDS={
  fountain:'fountain',girl:'',pool:'play',field:'garden',mermaid:'ocean',
  mushrooms:'forest',lighthouse:'lighthouse',scarecrow:'scarecrow',
  fishing:'fishAction',dig:'dig',math:'',map:'',gift:'',shop:'shop'
}
let playingWith='',toyRead='',sleeping=false,lastMood=''
// Only time actually spent in front of the game counts as play. The clock is
// sampled on every tick, so a tab left open in the background or a phone that
// was locked overnight adds nothing to the play-time budget.
let fullnessAt=0,playMs=0
function trackPlay(now){
  if(!fullnessAt||opening||!loaded){fullnessAt=now;return}
  const delta=now-fullnessAt
  fullnessAt=now
  // A suspended tab or a stalled frame must never be billed as minutes of play.
  if(delta>0&&delta<4000)playMs+=delta
}
const gestures=petTouch(patPet,openToys)
function available(id){
  return (page==='home'||page==='pets')?s.residents.includes(id)
    :['','store','library','far'].includes(page)&&s.active===id&&canGoOut(companion())
}
function touchPet(id,e){
  if(!available(id)||opening||world.playing||playingWith||askBox.open||sleeping)return
  gestures.press({id,place:page,x:e?.clientX,y:e?.clientY})
}
function patPet({id,place,x,y}){
  if(place!==page||!available(id)||world.playing||askBox.open)return
  if(page==='pets')world.celebrate()
  else if(!world.pat(id))return
  heartCue.dismiss()
  going=false;toDoor=''
  play(animals[id].voice)
  const yarn=love(s,1,id)
  commit()
  if(Number.isFinite(x+y)){
    const hand=document.createElement('div')
    hand.className='pat-hand'
    hand.innerHTML=i('pat')
    hand.style.left=x+'px';hand.style.top=(y-12)+'px'
    $('#sparkles').append(hand)
    setTimeout(()=>hand.remove(),920)
    burst('heart',5,x,y)
  }
  if(page==='pets')show('pets',sub,false)
  message(s.friends[id].name+'　爱心 +1'+(yarn?'　毛线 +1':''),'heart',1500,
    s.friends[id].name+'的爱心加一'+(yarn?'，还找到一团毛线！':'！'))
}
function drawToys(){
  const view=toyBox(s,playingWith,page!=='far')
  toyRead=view.read
  paint(toybox,view.html)
}
function openToys({id,place}){
  if(place!==page||!available(id)||askBox.open||world.playing)return
  playingWith=id
  going=false;toDoor=''
  world.cancelMove()
  heartCue.dismiss()
  toast.classList.remove('show')
  drawToys()
  play('open');say(toyRead)
}
function closeToys(){
  if(!playingWith)return
  hush()
  playingWith=''
  toybox.innerHTML=''
}
function toyAction(act,k,confirmed){
  if(act==='toyVoice'){say(toyRead);return}
  if(act==='exit'||act==='closeToys'){closeToys();return}
  if(act==='buyToys'){
    closeToys()
    if(page==='store'){aisle='play';message('点机器人买玩具','robot',1900,'点一下机器人，就能买玩具啦！');return}
    run('shop:play')
    return
  }
  if(act!=='play'||!toys.includes(k)||!s.bag[k])return
  const id=playingWith
  if(!available(id)){closeToys();return}
  if(!confirmed){
    askFirst(askBox,confirmation(s,act,k,page),()=>run('play:'+k,true))
    return
  }
  const before=game.dataset.mode
  game.dataset.mode='playing'
  paint(toybox,'<div class="toy-title">'+i(k)+s.friends[id].name+' · '+names[k]+'</div>')
  play('throw')
  world.startPlay({id,outfit:s.friends[id].outfit,toy:k,night,indoors:indoors&&page!=='far',done(){
    game.dataset.mode=before
    closeToys()
    const prize=playWithToy(s,id,k)
    if(!prize)return
    commit()
    if(page==='home'||page==='pets')show(page,sub,false)
    world.celebrate()
    play(k==='duck'?'duck':animals[id].voice)
    const mood=prize.mood?'心情 +'+prize.mood:'心情满啦'
    message(s.friends[id].name+'　'+mood+(prize.prize?'　毛线 +1':''),'mood',2450,'一起玩，真开心！')
    burst('heart',9)
    updateLight()
  }})
}
function moodSignature(){
  return Object.values(s.friends).map(p=>moodValue(p)).join(',')
}
function checkMoods(){
  if(opening||sleeping||world.playing||lastMood===moodSignature())return
  redraw()
  if(playingWith){
    if(available(playingWith)){drawToys();return}
    askBox.querySelector('[data-act="cancelAsk"]')?.click()
    closeToys()
  }
  if(!askBox.open&&['home','friends','pets','skills','math','garden','cropQuiz'].includes(page))show(page,sub,false)
  if(!moodValue(companion())){
    game.querySelectorAll('.time-skill,.penguin-bonus,.dog-bonus,.pet-help').forEach(el=>el.remove())
    mini?.refreshHint()
  }
  if(!page&&!moodValue(companion()))message(companion().name+'想陪玩，回家看看吧！','sad',3100,sadLine)
}
function bedtime(){
  if(page!=='home'||!sleepUntilMorning(s))return
  save()
  sleeping=true
  toast.classList.remove('show')
  const fade=document.createElement('div')
  fade.className='bedtime'
  paint(fade,i('moon')+'晚安，'+nameOf(s))
  game.append(fade)
  play('love')
  setTimeout(()=>{
    night=false
    world.setNight(false,true)
    show('home','',false)
    paint(fade,i('outside')+'早安，'+nameOf(s))
  },810)
  setTimeout(()=>{
    sleeping=false
    fade.remove()
    play('bubble')
    message('天亮啦！','outside',2000,'天亮啦，早上好！')
  },1750)
}
function position(node,p){
  if(node)node.style.transform='translate3d('+p[0]+'px,'+p[1]+'px,0) translate(-50%,-50%)'
}
function alignSignal(project){
  const tower=toast.dataset.signal==='lighthouse'
  const [x,z]=tower?lighthouseSite:scarecrowSite
  const [cx,top]=project(x,tower?4.35:2.75,z)
  const below=top<185
  const y=below?project(x,0,z+(tower?1.14:.1))[1]+22:top-24-toast.offsetHeight
  const half=toast.offsetWidth/2
  const center=Math.min(innerWidth-half-10,Math.max(half+10,cx))
  toast.classList.toggle('below',below)
  toast.style.setProperty('--signal-x',center+'px')
  toast.style.setProperty('--signal-y',y+'px')
  toast.style.setProperty('--tail',cx-center+'px')
}
function onMove(project,p,moving,t,fish,pos,trailPoint,elf){
  if(page==='trail'){
    const tap=action.querySelector('.trace-hit')
    tap.hidden=going||!trailPoint
    if(!tap.hidden)position(tap,trailPoint)
    return
  }
  if(mini){mini.align(project);return}
  if(page==='fishing'){
    fish?.forEach((point,index)=>position(action.querySelector('.fish-'+index),point))
  }else if(page==='map'){
    alignMap(action,position,project,pos)
  }else if(!page){
    if(toast.dataset.signal&&toast.classList.contains('show')){
      if(moving)toast.classList.remove('show')
      else alignSignal(project)
    }
    const nearSong=!night&&Math.hypot(pos.x-places.cove.land[0],pos.z-places.cove.land[1])<5.1
    if(!playingWith&&nearSong&&t>=nextSong&&!moving&&!toast.classList.contains('show')&&!askBox.open){
      say('海之歌');nextSong=t+18
    }
    if(!nearSong)nextSong=0
    alignDoors(land.children,project,toDoor)
    alignLand(land.lastElementChild,pos,s,moving,night)
    alignNeighbors(land,project,pos,elf)
    const [cx,cz]=mathChest
    // The book rests on the chest lid: no idle bobbing, so it never drifts.
    const book=project(cx,1.82,cz)
    book[1]=Math.min(book[1],project(cx,1,cz)[1]-25)
    position(land.firstElementChild,book)
    const h=land.children[1]
    h.hidden=!canGoOut(companion())||!heartCue.visible(performance.now(),!moving&&game.dataset.mode==='island')
    if(h.hidden)return
    const ht=animals[s.active].heartY+(companion().outfit==='bee'?.29:0)
    const bubble=project(p.x+.398,p.y+ht,p.z)
    bubble[1]-=Math.min(41,Math.max(27,innerHeight*.041))+3*Math.cos(3*t)
    position(h,bubble)
  }
}
function guideDoor(destination,category){
  show()
  aisle=category||'food'
  going=true
  world.moveTo(...places.plaza.land,()=>{
    going=false;toDoor=destination
    const shop=destination==='store'
    message(shop?'点宠物商店的门':'点小屋的门',shop?'shop':'house',2700,
      shop?'点右边的门，进宠物商店吧！':'点左边的门，回家啦！')
  },true)
}
function claimLogin(){
  const coins=login(s)
  if(!coins)return
  commit()
  play('collect');message('今天来玩  +'+coins,'coin',2500,'欢迎回来！送你'+coins+'个金币！')
}
function trailStage(index){
  page='trail';trailIndex=index
  game.dataset.mode='trail'
  world.setTrail(index)
  const chest=index===trailStops.length-1
  const which=chest?'打开宝箱':'跟着星光蝶'
  paint(action,'<div class="trace-row">'+i('starwing')+'<b>'+which+'</b>'+
    trailStops.map((_,j)=>'<span class="'+(index>=j?'lit':'')+'">'+i('star')+'</span>').join('')+
    ib('exit','close','稍后再找')+'</div>'+button('follow','<span></span>','trace-hit'+(chest?' found':''),which))
  play('flutter')
  if(index>0)say(chest?'找到宝箱啦，打开看看吧！':'点一点星光蝶！')
}
function follow(){
  if(page!=='trail'||going||trailIndex<0)return
  going=true
  action.querySelector('.trace-hit').hidden=true
  const [x,z]=trailStops[trailIndex],last=trailIndex===trailStops.length-1
  world.moveTo(x+(last?1.59:0),z+(last?.55:0),()=>{
    going=false
    if(!last){trailStage(trailIndex+1);return}
    const gem=catchButterfly(s)
    if(!gem){show();return}
    commit();show('treasure',gem)
    burst(gem,20);play('correct');world.celebrate()
  })
}
function alreadyPrayed(){
  message('今天已祈福，明天再来吧','check',3000,'今天已经许过愿啦，明天再来吧！')
}
function prayAtFountain(){
  if(page)return
  if(s.blessing.date===today()&&!s.blessing.surprise){alreadyPrayed();return}
  show()
  going=true
  world.moveTo(...places.fountain.land,()=>{
    going=false
    if(s.blessing.date===today()&&s.blessing.surprise){
      trailStage(0);say('跟着星光蝶去找宝藏吧！');return
    }
    if(s.blessing.date===today()){alreadyPrayed();return}
    game.dataset.mode='praying'
    hush();play('wish')
    world.startPrayer(()=>{
      game.dataset.mode='island'
      const prize=pray(s)
      if(!prize){alreadyPrayed();return}
      commit()
      const {coins,food,surprise}=prize
      const voice=coins?['送你二十个金币！']:['送你一份食材！',names[food]+'。']
      if(surprise){
        trailStage(0)
        voice.push('哇，星光蝶！点一点它，跟着它去找宝藏吧！')
      }
      play('collect')
      message(coins?'祈福　+'+coins:names[food]+' +1',food||'coin',3000,voice)
      burst(food||'coin',11,innerWidth*.5,innerHeight*.68)
    })
  },true)
}
function travel(k){
  const point=places[k]
  if(!point)return
  show()
  going=true
  world.moveTo(...point.land,()=>{
    going=false
    if(k==='woods')toDoor='library'
    if(night&&['woods','shipyard','cove'].includes(k)){
      restNotice({woods:'library',shipyard:'captain',cove:'mermaid'}[k])
      return
    }
    if(k==='fountain'&&s.blessing.date===today()){
      if(!s.blessing.surprise){alreadyPrayed();return}
      message('星光蝶在等你','starwing',2100,'跟着星光蝶去找宝藏吧！')
    }else if(k==='mist'&&playerRank(s).level>=30)message('雾散啦！','islands',1700,'雾散啦！点一下桥，去岛外看看吧！')
    else message(k==='mist'?'30 级雾散':point.name,point.icon,1750,point.line)
    play('open')
  },true)
}
let lastPick=0,helloIndex=0
function pickTree(id){
  if(page||!Object.hasOwn(treeSites,id)||going||performance.now()<lastPick+770)return
  const tree=treeSites[id],fruit=id==='apple'
  if(!remainingHarvest(s,id)){
    message('今天收完啦，明天再来',id,2600,fruit?'今天的苹果都摘完啦，明天再来吧！':'今天的木头都捡完啦，明天再来吧！')
    return
  }
  going=true;toDoor=''
  world.moveTo(...tree.land,()=>{
    going=false
    if(page||!gather(s,id))return
    lastPick=performance.now()
    commit();play(fruit?'grow':'collect')
    const n=remainingHarvest(s,id)
    message(names[id]+' +1　'+(n?'还剩 '+n:'明天再来'),id,2050,
      fruit?'摘到一个苹果！'+(n?'今天还能摘'+n+'个。':'今天的苹果都摘完啦。'):'捡到一根木头！'+(n?'今天还能捡'+n+'根。':'今天的木头都捡完啦。'))
    const [x,y]=world.project(tree.tree[0],1.94,tree.tree[1])
    burst('star',6,x,y)
  },true)
}
function meetElf(){
  if(page&&page!=='library')return
  going=false;toDoor=''
  world.greetElf()
  const lines=page==='library'?[nameOf(s)+'，欢迎来我家！',nameOf(s)+'，和你一起看书真开心！']:
    ['嗨，'+nameOf(s)+'！我是绿树叶！',nameOf(s)+'，见到你真开心！','你好呀，'+nameOf(s)+'！今天也一起玩吧！']
  const line=lines[helloIndex++%lines.length]
  message(line,'elf',page==='library'?3050:8500,line)
  if(!page)toast.insertAdjacentHTML('beforeend',exchangeLink(s.mushroom))
  play('love')
}
function backup(){
  const a=document.createElement('a')
  a.download='爪爪岛-'+today()+'.json'
  a.href=URL.createObjectURL(new Blob([JSON.stringify(s)],{type:'application/json'}))
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1500)
}
function loadSave(){
  const input=document.createElement('input')
  input.type='file';input.accept='.json,application/json'
  input.onchange=async()=>{
    const file=input.files?.[0]
    if(!file)return
    try{
      if(file.size>80000)throw Error('文件太大')
      const data=JSON.parse(await file.text())
      if(locked)return
      restore=validate(data)
      show('restore',restore.friends[restore.active].name+'　·　'+restore.coins+' 金币　·　'+restore.total+' 题')
    }catch{message('请选择爪爪岛的存档','bag')}
  }
  input.click()
}

function restNotice(id){
  const line=closedForNight(id,night)
  if(!line)return false
  message(line.split('，')[0], 'star',2600,line)
  return true
}
function updateLight(){
  if(sleeping||playingWith&&world.playing)return
  const next=islandTime(Date.now(),s.morningAt).night
  if(night===next)return
  nightSignal()
  night=next
  if(world.setNight(night,opening))going=false
  if(opening)return
  if(night){
    nextSong=0
    land.querySelector('.roaming-elf').hidden=true
    toast.querySelector('.exchange-link')?.remove()
  }
  if(night&&page!=='far'&&(['library','store'].includes(room)||['orderShip','captain','exchange'].includes(page))){
    const id=room||(page==='exchange'?'elf':'captain')
    if(askBox.open)askBox.querySelector('[data-act="cancelAsk"]')?.click()
    show()
    restNotice(id)
    return
  }
  if(indoors&&page!=='far')world.setHome(s,night,room)
  if(page==='home')paint(action,homeView(s,night))
  if(['settings','map'].includes(page)||page==='mushroomResult'&&groveResult?.ticket)show(page,sub,false)
  if(!page||page==='home'){
    if(!askBox.open)message(night?'萤火虫来点灯啦！':'天亮啦！','star',2500,night?'天黑啦！看，萤火虫来点灯啦！':'天亮啦，早上好！')
  }
}
function run(value,confirmed=false){
  if(locked||askBox.open||editor)return
  if(value==='parents'){hush();family.open();return}
  if(value==='customize'&&page==='settings'){customize();return}
  if(!world||world.playing||sleeping)return
  const [act,k]=value.split(':')
  const before=page
  updateLight()
  if(page!==before)return
  if(playingWith){toyAction(act,k,confirmed);return}
  if(opening){
    if(act==='skip'){world.skip();return}
    if(act==='introSound'){
      if(s.music&&!playingAudio()){
        wakeAudio()
        return
      }
      s.music=!s.music;save();redraw()
      welcome.classList.toggle('quiet',!s.music)
      configureAudio({sound:s.sound,music:s.music});wakeAudio();return
    }
    if(act!=='enter'||!welcome.classList.contains('ready'))return
    syncLimit(playLimit.snapshot())
    if(locked)return
    if(s.profile)enterIsland()
    else customize(true)
    return
  }
  if(act==='trick'||act==='care'){touchPet(k||s.active);return}
  gestures.cancel()
  if(act!=='count'&&act!=='scoop'&&act!=='pluck')play('tap')
  if(act==='door'&&restNotice(k)||['mermaid','captain'].includes(act)&&restNotice(act))return
  if(act==='shop'&&restNotice('store'))return
  if(night&&['seekElf','findLeaf','elf','exchange','redeem'].includes(act)){restNotice('elf');return}
  if(act==='play')return
  if(act==='mermaid'&&playerRank(s).level<10){
    message('10 级开启海底世界','mermaid',2800,nameOf(s)+'长到十级，就能跟我去海底啦！')
    return
  }
  if(act==='mist'&&playerRank(s).level<30){
    message('30 级开启岛外世界','lock',2800,nameOf(s)+'长到三十级，雾就会散去啦！')
    return
  }
  if(act==='upstairs'&&(!s.mushroom.invitation||playerRank(s).level<20)){
    message('需要 20 级和精灵王国邀请函','lock',3300,nameOf(s)+'长到二十级，再带上邀请函，就能去精灵王国啦！')
    play('bubble')
    action.querySelector('.stair-lock')?.animate([{background:'#ffe78800'},{background:'#ffe78859',boxShadow:'0 0 0 4px #ffe78a'},{background:'#ffe78800'}],{duration:810})
    return
  }
  if(act==='fishing'&&!fishingLeft(s)){
    message('今天钓满 10 次啦','fish',2500,'今天已经钓了十次鱼，明天再来吧！')
    return
  }
  if(act==='dig'&&!clamLeft(s)){
    message('今天挖满 '+clamRounds+' 轮啦','shovel',2500,'今天已经挖了'+clamRounds+'轮蛤蜊，明天再来吧！')
    return
  }
  // A hungry partner cannot take the shovel. Both refusals come from the same
  // check the round itself uses, so the reason shown here always matches the
  // reason the game would enforce a moment later.
  if(act==='dig'){
    const refusal=digRefusal(companion())
    if(refusal){message(refusal.title,refusal.icon,3000,refusal.voice);play('bubble');return}
  }
  if(!confirmed){
    const prompt=confirmation(s,act,k,page)
    if(prompt){
      toast.classList.remove('show')
      askFirst(askBox,prompt,()=>run(value,true))
      return
    }
  }
  if(diving){diving.handle(act,k);return}
  if(reefAction&&['symbol','reefCell','resetReef','reefHint','say'].includes(act)){
    if(act==='say'&&!s.sound){s.sound=true;configureAudio(s);commit()}
    reefAction(act,Number(k));return
  }
  if(mini&&page==='dig'&&act==='basket'){show('basket','dig');return}
  if(mini&&act!=='exit'){
    if(act==='say'&&!s.sound){s.sound=true;configureAudio(s);commit()}
    mini.press(act,Number(k))
    return
  }
  if(['pets','home','kitchen','friends'].includes(act)&&room!=='home'){guideDoor('home');return}
  if(act==='shop'&&(room!=='store'||!['shop','offer'].includes(page))){guideDoor('store',k);return}
  switch(act){
    case 'door':
      if(!page&&['home','store','library'].includes(k)){
        room=k;show(room);play('open')
      }
      break
    case 'mermaid':if(!page)show('ocean');break
    case 'reef':if(page==='ocean'&&['1','2','3'].includes(k))show('reef',k);break
    case 'field':if(!page)show('garden');break
    case 'garden':
      if(page==='seed'||page==='cropQuiz')show('garden')
      else travel('garden')
      break
    case 'captain':if(!page)show('captain');break
    case 'dave':
      if(page)return
      if(night){message('戴夫休息啦，白天再来','moon',2100,diveLine.rest);return}
      going=true;toDoor=''
      world.moveTo(...outfittingSite,()=>{
        going=false
        if(!night&&!page)show('diving')
      },true)
      break
    case 'orderShip':
      if(page==='captain'&&!s.ownsShip)show('orderShip')
      break
    case 'payShip':
      if(page==='orderShip'&&buyShip(s)){
        commit();show('captain','',false);play('correct');burst('star',18)
        say('海盗船是你的啦！带上伙伴，出海兜兜风吧！')
      }
      break
    case 'sail':if(s.ownsShip&&page==='captain')show('sailing');break
    case 'elf':meetElf();break
    case 'mushrooms':
      if(!page){
        going=true
        toDoor=''
        world.moveTo(...gladeLand,()=>{going=false;show('mushrooms')},true)
      }
      break
    case 'startGrove':
      if(page==='mushrooms'||page==='mushroomResult'){
        const previous=page==='mushroomResult'?groveResult:null
        if(!startGroveRound(s,previous)){show('mushrooms');break}
        groveResult=null
        save()
        show('mushroomRound')
      }
      break
    case 'pluck':grove?.hit(k);break
    case 'groveTime':grove?.extraTime();break
    case 'seekStar':world.seekStar();break
    case 'exchange':
      if(page==='library'||!page)show('exchange')
      break
    case 'redeem':
      if(page==='exchange'&&redeemInvitation(s)){
        commit();show('exchange');play('correct');burst('star')
      }
      break
    case 'findLeaf':
      if(page!=='mushroomResult')break
      show('map','',false)
      run('seekElf')
      break
    case 'seekElf':
      if(page==='map'){
        show()
        going=true
        world.seekElf(()=>{
          going=false
          message('找到绿树叶啦！','elf',2100,'找到绿树叶啦！和他打个招呼吧！')
        })
      }
      break
    case 'upstairs':
      if(page==='library')show('far','kingdom')
      break
    case 'pool':if(!page)show('poolAsk');break
    case 'playPool':if(page==='poolAsk')show('pool');break
    case 'robot':
      if(page==='store'&&room==='store'){
        world.celebrate();play('open');show('shop',aisle)
      }
      break
    case 'offer':
      if(page==='shop'&&room==='store'){
        const items={food:cans,play:toys,dress:gear}[sub]
        if(items?.includes(k)&&(sub==='food'||!s.bag[k])){
          aisle=sub;show('offer',k)
        }
      }
      break
    case 'pray':prayAtFountain();break
    case 'follow':follow();break
    case 'cabinet':
      if(room==='home')show('cabinet')
      break
    case 'gem':
      // A treasure in the cabinet is named the same way anything else is: the
      // word in the study language, filed into the book on the first tap.
      if(page==='cabinet'&&Object.hasOwn(treasureValues,k)){
        if(s.bag[k])show('sell',k)
        else touchWord(s,k)
      }
      break
    case 'sell':
      if(page==='sell'&&room==='home'&&k===sub){
        const coins=sellTreasure(s,k)
        if(coins){
          commit();show('cabinet','',false)
          play('buy');burst('coin',10)
          message('金币 +'+coins,'coin',1900,'换到金币啦！')
        }
      }
      break
    case 'go':travel(k);break
    case 'mist':if(!page)show('far','outside');break
    case 'skill':say(skillSpeech[Number(k)]);break
    case 'waterAll':{
      const count=waterAll(s)
      if(count)watered()
      break
    }
    case 'hint':{
      if(!q||q.tried.length||!['math','fishing','cropQuiz'].includes(page))break
      const n=hint(s,q)
      if(n==null)break
      commit()
      const el=game.querySelector('[data-act="answer:'+n+'"]')
      if(el){el.classList.add('ruled-out');el.disabled=true}
      game.querySelector('[data-act="hint"]')?.remove()
      say('这个不对，再看看另外两个吧。')
      break
    }
    case 'home':show('home');break
    case 'outside':
      show();play('open')
      if(!moodValue(companion()))message(companion().name+'想陪玩，留在家里休息','sad',2900,sadLine)
      else if(!canGoOut(companion()))message(companion().name+'饿了，留在家里休息','satiety',2800,'伙伴饿啦，回家喂点好吃的吧！')
      break
    case 'exit':
      if(page==='far')show(sub==='kingdom'&&!night?'library':'')
      else if(page==='reef')show('ocean')
      else if(page==='cropQuiz')show('garden','',false)
      else if(page==='offer')show('shop',aisle,false)
      else if(page==='basket'&&sub==='dig')show('dig')
      else if(page==='basket'&&sub==='kitchen')show('kitchen')
      else show(indoors&&page!==room?room:'')
      break
    case 'rest':
      if(page!=='home')break
      if(night&&confirmed){bedtime();break}
      message('休息一下吧！','bed',1650,'在床上休息一下吧！')
      play('love')
      break
    case 'snuggle':
      world.celebrate();play('love');burst('heart',9)
      break
    case 'ingredient':
      if(page==='basket'&&ingredients.includes(k)){play('bubble');touchWord(s,k)}
      break
    case 'word':
      // Re-hearing a word from the book is the same act as tapping it on the
      // island, minus the filing: the child is reviewing, not discovering.
      if(page==='wordbook'&&knows(s,k)){play('bubble');sayWord(k)}
      break
    case 'sayAll':{
      if(page!=='wordbook')break
      const ids=allWords(readBook(s))
      if(!ids.length)break
      speakSeq(ids.flatMap(id=>wordSegments(id)))
      break
    }
    case 'learn':{
      // The study language only changes what a tap is named in, so the panel
      // and the word book are rebuilt from their source strings instead of the
      // page being reloaded: a reload also drops the child back to the title
      // screen, which is a bigger interruption than a language change deserves.
      if(page!=='settings')break
      setStudy(k)
      relanguage()
      break
    }
    case 'lang':{
      // Same for the island's own language. Nothing on screen is translated
      // back into Chinese once it is English, so the panel is redrawn from the
      // builders rather than rewritten in place.
      if(page!=='settings')break
      setLocale(k)
      relanguage()
      break
    }
    case 'say':
      if(!s.sound){s.sound=true;configureAudio(s);commit()}
      say(read)
      break
case 'audio':case 'music':
      if(act==='audio')s.sound=!s.sound
      else s.music=!s.music
      configureAudio(s);commit()
      if(page==='settings')show(page,'',false)
      if(act==='audio'&&s.sound){play('open');checkVoice()}
      break
    case 'backup':backup();break
    case 'restore':loadSave();break
    case 'confirm':
      if(restore){restore.profile??=s.profile;s=restore;applyProfile();loaded=true;q=null;night=islandTime(Date.now(),s.morningAt).night;world.setNight(night,true);configureAudio(s);rememberLevel();commit();show();message('欢迎回来！','gift',1900,'欢迎回来！');claimLogin();updatePot(Date.now())}
      break
    case 'count':{
      const el=dialog.querySelector('[data-act="count:'+k+'"]')
      if(!el||el.classList.contains('crossed'))break
      el.classList.toggle('counted')
      const total=dialog.querySelectorAll('.counted').length
      if(el.classList.contains('counted'))say(String(total))
      if(!q.done)$('#quiz-feedback').textContent=total?'数到了 '+total+' 个':'选一选'
      play('collect')
      break
    }
    case 'answer':{
      if(!['math','fishing','cropQuiz'].includes(page)||!q)break
      if(checkCropTime())break
      const answerFn=page==='cropQuiz'?answerCrop:page==='fishing'?answerFishing:answer
      const result=answerFn(s,q,Number(k))
      if(result===null)break
      if(result){
        q.reward=result
        if(!result.miss)world.celebrate()
        // A fish is a number the child picks out of the water. Saying the number
        // they picked is the same courtesy the chest's counting dots pay: the
        // tap names what was chosen before the outcome is announced, so the
        // answer is heard as a number rather than only as right or wrong.
        // The panel is drawn without its own line and the number is put in
        // front of that line instead, because two separate calls would cut the
        // number off the moment the result started speaking.
        const picked=page==='fishing'?spoken(Number(k),locale):''
        commit();show(page,'',!picked)
        if(picked)say([picked,...[].concat(read)])
        if(result.miss)play('retry')
        else{
          burst(result.rewarded?'coin':'star',result.bonus?24:10);play('correct')
        }
      }else{
        game.querySelector('[data-act="hint"]')?.remove()
        play('retry')
        const btn=dialog.querySelector('[data-act="answer:'+k+'"]')
        btn.disabled=true;btn.classList.add('oops')
        $('#quiz-feedback').textContent='再试一次'
        say(q.a+q.b<=20||q.a<=20&&q.op==='-'?'没关系，点点水果，数一数。':'再试一次，你可以的。')
      }
      break
    }
    case 'next':
      if(page==='math'){q=chestQuiz();show(page)}
      else if(page==='fishing'&&fishingLeft(s)){q=question(s);show(page)}
      break
    case 'buy':{
      const can=cans.includes(k)
      if(room!=='store'||page!=='offer'||sub!==k)break
      if(!buy(s,k)){notEnough();break}
      aisle=can?'food':gear.includes(k)?'dress':'play'
      commit();world.celebrate();show('shop',aisle,false)
      play('buy');message(names[k]+' +1',k,1900,'买到'+names[k]+'啦。')
      break
    }
    case 'greet':if(page==='adopt'){world.celebrate();play(animals[sub].voice)}break
    case 'choose':{
      const isNew=!s.friends[k]
      if(!adopt(s,k)){notEnough();break}
      commit();show('home','',false);world.celebrate()
      if(isNew)burst('heart',12)
      play(animals[k].voice);say('你好呀，'+companion().name)
      break
    }
    case 'saveName':{
      const name=$('#name')?.value.trim()
      if(!name||!/^([\p{L}\p{N}· ]){1,6}$/u.test(name)){message('用 1 到 6 个字或数字','paw',2200,'名字要用一到六个字或者数字哦。');break}
      companion().name=name;commit();show('pets');break
    }
    case 'love':
      world.celebrate()
      notifyChanged(love(s)?'毛线 +1':'爱心 +1','heart',animals[s.active].voice)
      burst('heart',6,innerWidth*.36,innerHeight*.47)
      break
    case 'feed':{
      if(room!=='home'||!(page==='pets'&&sub==='food'||page==='meal'&&sub===k))break
      const startFull=companion().fullness,startMood=moodValue(companion())
      const res=feed(s,k)
      if(!res)break
      if(page==='meal')show('pets','food',false)
      world.celebrate()
      const full=companion().fullness-startFull,mood=moodValue(companion())-startMood
      const gain=(full?'饱食 +'+full:'饱食已满')+(mood?'　心情 +'+mood:'')
      notifyChanged(gain+(res.prize?'　毛线 +1':''),'satiety',animals[s.active].voice,res.amount>2?'最喜欢这个啦！':'真好吃！')
      burst('heart',7,innerWidth*.36,innerHeight*.49);break
    }
    case 'wear':
      if(k!=='none'&&(!gear.includes(k)||!s.bag[k]))break
      companion().outfit=k;commit();show('pets','dress',false)
      play('love');world.celebrate();break
    case 'make':
      if(room==='home'&&page==='dish'&&sub===k&&startCooking(s,k)){
        commit();show('cooking')
        play('bubble')
      }
      break
    case 'crop':{
      if(page!=='garden')break
      q=cropQuestion(s,Number(k))
      if(q)show('cropQuiz')
      else{
        show('garden','',false)
        if(!cropLeft(s))message('菜园题明天再来','book',2100,noCropQuiz)
      }
      break
    }
    case 'seed':which=Number(k);show('seed');break
    case 'plant':
      if(garden(s,which,k)){
        commit();show('garden','',false);play('grow')
        message('浇点水吧','water',1850,'给种子浇点水吧。')
      }
      break
    case 'harvest':case 'pick':case 'water':{
      const plot=s.plots[Number(k)]
      if(garden(s,Number(k),act)){
        if(act!=='water'){
          notifyChanged(names[plot.kind]+' +'+(act==='harvest'?3:2),plot.kind,'collect','收获啦，可以去喂伙伴了。')
          burst(plot.kind,8)
        }else watered()
      }
      break
    }
    case 'claim':
      if(s.today!==today()){
        s.today=today();give(s,'cookie',2);give(s,'yarn')
        show();notifyChanged('饼干 +2　毛线 +1','gift','correct')
        burst('gift',10)
      }
      break
    case 'gather':pickTree(k);break
    default:
      if(act==='math'&&page==='math'){say(read);break}
      if(act==='shop')aisle=k
      show(act,k)
  }
}

function updatePot(now){
  if(!s.cooking)return
  const id=finishCooking(s,now)
  if(id){
    save()
    if(page==='cooking'){
      show('meal',id)
      burst('star',10);play('correct')
      return
    }
    if(playingWith||sleeping)return
    if(['kitchen','dish'].includes(page)||page==='pets'&&sub==='food')show(page,sub,false)
    if(!askBox.open&&(!page||['home','kitchen','dish','pets','store','library'].includes(page))){
      play('collect')
      message(names[id]+' 做好了，已收好',id,2500,'饭做好啦！已经帮你收好啦！')
    }
    return
  }
  const bar=dialog.querySelector('[data-pot-time]')
  if(bar){
    const {start,end}=s.cooking
    bar.value=Math.max(0,(now-start)/(end-start))
    dialog.querySelector('[data-pot-left]').textContent=Math.ceil((end-now)/1000)+' 秒'
  }
}

function tick(){
  if(locked)return
  const now=Date.now()
  trackPlay(now)
  diving?.tick()
  // Fullness is settled on the same beat as the mood clock: real time always
  // starves the partners, and the partner being played with pays the extra
  // play-time cost. The play budget is handed over once and then reset, so a
  // single millisecond is never billed twice.
  if(!opening&&loaded){
    const lost=drainFullness(s,now,playMs)
    playMs=0
    if(lost>0){save();redraw()}
  }
  updateLight()
  checkMoods()
  if(!opening&&loaded&&(s.daily.date!==today()||!s.daily.login)){
    if(page==='trail'&&s.blessing.date!==today())show()
    claimLogin()
    if(page==='fishing')q=question(s)
    mini?.refreshHint()
    if(!playingWith&&['math','fishing','cropQuiz','settings','garden','shop','friends','store','rewards','mushrooms','mushroomResult'].includes(page))show(page,sub,false)
  }
  if(!opening&&loaded)updatePot(now)
  checkCropTime()
  let ready=false
  for(const el of dialog.querySelectorAll('[data-clock]')){
    const end=Number(el.dataset.clock)
    if(end<=now)ready=true
    else el.textContent=growthTime(end,now)
  }
  if(ready&&page==='garden'){show(page,'',false);play('grow')}
  world.updateGarden(s.plots)
}

function wakeAudio(ev){
  if(locked)return
  if(opening&&ev?.target?.closest?.('[data-act="introSound"]'))return
  unlockAudio()
  // iOS keeps speech locked until a real tap has spoken once. A load-time call
  // must not prime: the engine discards it, and latching there would burn the
  // one chance the first tap gives us.
  primeVoice(!!ev)
  if(opening){
    welcome.classList.remove('needsTap')
    setTimeout(()=>welcome.classList.toggle('needsTap',opening&&s.music&&!playingAudio()),260)
  }
  checkVoice()
}

// Only a hint: the game never picks a network voice, so stay silent and explain.
let voiceChecked=false
function checkVoice(){
  if(voiceChecked||!s.sound)return
  const synth=globalThis.speechSynthesis
  if(!synth?.getVoices)return
  const finish=()=>{
    if(voiceChecked)return
    voiceChecked=true
    synth.removeEventListener?.('voiceschanged',finish)
    // The warning names the language the island is actually speaking: an
    // English session must not be told that Chinese is missing.
    if(!hasLocalVoice())message(locale==='en'?'这台设备没有英文语音，会用提示音提示新内容':'这台设备没有中文语音，会用提示音提示新内容','speak',4200)
  }
  synth.addEventListener?.('voiceschanged',finish)
  setTimeout(finish,1600)
}
function start(){
  // The language is settled before anything is drawn: the document declares it
  // so a screen reader and the browser's hyphenation agree with the panels, the
  // title in the tab is translated, and the observer picks up text written later
  // by a dialog that updates itself (the parent panel does).
  if(locale==='en')document.documentElement.lang='en'
  translateDocument()
  // The splash is written in index.html rather than by a panel, so the one
  // subtree that exists before boot is translated once here.
  translateTree(document.body)
  watchTree(document.body)
  game.dataset.mode='intro'
  paint(welcome,titleScreen(s.profile))
  welcome.classList.toggle('quiet',!s.music)
  const onReady=()=>welcome.classList.add('ready')
  world=makeWorld({canvas:$('#scene'),onTap,onMove,onReady})
  world.setNight(night,true)
  rememberLevel();redraw()
  configureAudio({sound:s.sound,music:s.music})
  playLimit.pause()
  if(location.hash==='#parent')family.open()
  wakeAudio()
  document.addEventListener('pointerdown',wakeAudio,{passive:true})
  document.addEventListener('touchend',wakeAudio,{passive:true})
  game.addEventListener('click',ev=>{
    if(ev.target.id!=='scene')nightSignal()
    if(playingWith||world.playing||sleeping||askBox.open)return
    if((ev.target.id==='scene'||ev.target.classList.contains('home-world'))&&gestures.nearby(ev.clientX,ev.clientY,page)){
      ev.stopPropagation()
      ev.preventDefault()
    }
  },true)
  game.addEventListener('click',ev=>{
    const btn=ev.target.closest('[data-act]')
    if(!page&&btn?.matches('.gather-tree,.green-door')){
      const actor=world.actorBehindTree(btn.dataset.act.split(':')[1],ev.clientX,ev.clientY)
      if(actor)return onTap(actor,ev)
    }
    if(ev.target===toybox)run('closeToys')
    else if(btn&&(btn.dataset.act==='trick'||btn.dataset.act.startsWith('care:')))touchPet(btn.dataset.act.split(':')[1]||s.active,ev)
    else if(btn&&!btn.disabled)run(btn.dataset.act)
    else if(playingWith||sleeping||world.playing)return
    else if(!btn&&ev.target.closest('.home-world')){
      const id=world.petAt(ev.clientX,ev.clientY)
      if(id)touchPet(id,ev)
      else if(page==='far')world.walkFar(ev.clientX,ev.clientY)
      else if(page===room&&room&&world.walkInside(ev.clientX,ev.clientY))play('tap')
    }
    else if(ev.target===dialog&&page!=='guide')run('exit')
  })
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){heartCue?.pause(performance.now());gestures.cancel();nightSignal()}
    else{heartCue?.resume(performance.now());tick()}
  })
  document.addEventListener('keydown',e=>{
    if(locked||document.querySelector('dialog[open]'))return
    if(e.key==='Escape')run('exit')
    else if(e.key==='Enter'&&page==='rename')run('saveName')
  })
  window.addEventListener('resize',()=>{if(page==='ocean')alignOcean(action,oceanSpots(innerWidth,innerHeight))})
  setInterval(tick,520)
  requestAnimationFrame(()=>requestAnimationFrame(()=>$('#splash').remove()))
}
try{start()}catch(err){
  console.error(err)
  $('#splash span').textContent='小岛未能加载，请使用支持 WebGL 2 的新版浏览器'
}
