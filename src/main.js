import {parseAction} from './action.js'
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
import {diveVisit} from './diveVisit.js'
import {outfittingSite,species} from './diving.js'
import {diveLine} from './diveLines.js'
import './kingdom.css'
import './court.css'
import './fairyLessons.css'
import './fairyWords.css'
import './fairyLogic.css'
import './fairyNature.css'
import './queenQuiz.css'
import './bloomPuzzle.css'
import {startKingdom} from './kingdomView.js'
import {canVisitKingdom,startStarHunt,summonGem,canSkill,invitationCost} from './game.js'
import './toybox.css'
import './balloon.css'
import {petTouch} from './petTouch.js'
import {toyBox,touchLine,sadLine} from './toybox.js'
import {oceanSpots} from './oceanWorld.js'
import {oceanMenu,alignOcean,startReef} from './reefView.js'
import './deepSea.css'
import {startDeep,alignDeep} from './deepSeaUI.js'
import {deepUnlocked,deepSpots} from './deepSea.js'
import {confirmation,askFirst} from './confirm.js'
import {gladeLand} from './mushroomGlade.js'
import {grovePanel,playGrove,exchangeLink} from './mushroomPlay.js'
import {trailStops} from './starlight.js'
import {homeView,storeView,libraryView,bankView} from './home.js'
import {places,treeSites,mathChest,region} from './journey.js'
import {islandTime,closedForNight,sleepUntilMorning,makeNightSignal} from './daylight.js'
import {lighthouseSite} from './terrain.js'
import {THEMES} from './theme.js'
import {scarecrowSite} from './farm.js'
import {makeHeartCue} from './heart.js'
import {titleScreen} from './title.js'
import {atlas,alignMap,alignLand,alignDoors,alignNeighbors,floatingControls} from './atlas.js'
import {seaside} from './seaside.js'
import {makeWorld} from './world.js'
import {play,say,speakSeq,unlockAudio,hush,setMusicScene,configureAudio,playingAudio,hasLocalVoice,primeVoice} from './sound.js'
import {pray,catchButterfly,treasureValues,sellTreasure,key,animals,names,gear,toys,cans,login,ingredients,gather,remainingHarvest,newGame,validate,buy,equip,equipSlots,equips,adopt,buyShip,startCooking,finishCooking,redeemInvitation,startGroveRound,feed,love,garden,cropLeft,cropQuestion,answerCrop,fishingLeft,answerFishing,question,answer,give,today,waterAll,hint,canGoOut,moodValue,playWithToy,playerRank,addXp,dailyStatus,clamLeft,clamRounds,digRefusal,drainFullness,rewardLimits} from './game.js'
import {i,ib,button,hud,makePanel,growthTime,gardenTip,noCropQuiz,skillSpeech,fishing} from './views.js'
import {touchWord,sayWord,wordSegments,knows} from './touchWord.js'
import {readBook,allWords} from './wordbook.js'
import {setStudy, setLocale, locale} from './locale.js'
import {spoken} from './math.js'
import {translateTree, translateDocument, watchTree} from './i18n.js'
import {paperView,paperPanel} from './paperUI.js'
import {partners,activePartner,startFold,foldQuestion,checkFoldAnswer,advanceFold,unlockWithCoins,buyMaterial,setActivePartner,rollCraftDrop} from './paper.js'
import {wildHabitats,wildCritters,encounter,shouldEncounter,findWildSpawn,rollWild,defaultAlly,allyStats,createBattle,startRound,resolveQuiz,finishBattle,wildCueNear} from './brawl.js'
import {brawlPanel} from './brawlUI.js'
import {balloonPanel} from './balloonUI.js'
import {balloonRideView} from './balloonRideUI.js'
import {ticketBalloon,BALLOON_RIDE} from './balloonRide.js'
import {balloonByKey,syncBalloons,remainingBalloons,releaseBalloon,resetBalloonDay} from './balloon.js'
import {createDuel} from './brawlDuel.js'
import {saveFile,readProgressFile,replaceProgress,starPayment} from './progress.js'
import {starTasksView, starTaskLockView, starBankView, normalizeStarBankSection, exchangeChoices, STAR_BANK_WELCOME, taskSpeech, achievementSpeech} from './starBankView.js'
import {createStarBankSettings} from './starBankSettings.js'
import {ensureDay, completeTask, confirmAchievement, listAchievements} from './starBank.js'
import {askParentPin} from './parentPin.js'
import {runOnboarding} from './onboarding.js'
import './starBank.css'
import './starBankSettings.css'
import './starExchange.css'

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
let grove=null,groveResult=null,reefAction=null,deepAction=null,nextSong=0,groveDrop=null
let kingdomVisit=null,hunt=0,diving=null
let s=newGame(),world=null,page='',sub='',read='',q=null,which=0,restore=null,loaded=true
let bankWelcomeDone=false
let foldQ=null,foldFor='',foldAnim=-1,foldStage='ready',foldTimer=0,foldFinish=0
let wildEncounter=null,wildNextAt=0
let balloonPick=''
let brawlWild=null,brawlAlly='',brawlBattle=null,brawlLast=null,brawlFinished=null,brawlBusy=false,brawlTimer=0,brawlDexBack='',brawlFresh=false,brawlQuiz=null,brawlDuel=null,brawlTicker=0,brawlHintUsed=false
let going=false,toastTimer,waitingSave=false
let indoors=false,night=false,room='',toDoor='',aisle='food'
let heartCue,trailIndex=-1
let opening=true,mini=null,lastRank,prevXp=0
const welcome=$('#welcome')
const companion=()=>s.friends[s.active]
const nightSignal=makeNightSignal()
let hadSaved=false
try{
  const saved=localStorage.getItem(key)
  if(saved){hadSaved=true;s=validate(JSON.parse(saved))}
}catch{loaded=false}
const onboardingKey='paw.public.onboarding.v1'
let onboardingRequired=true
try{
  const onboardingState=localStorage.getItem(onboardingKey)
  if(onboardingState==='done')onboardingRequired=false
  else if(onboardingState==='progress')onboardingRequired=true
  else if(hadSaved&&loaded){
    localStorage.setItem(onboardingKey,'done')
    onboardingRequired=false
  }
}catch{onboardingRequired=!(hadSaved&&loaded)}
let locked=false,editor=null
const playLimit=createPlayLimit({onChange:syncLimit})
const starSettings=createStarBankSettings({
  getState:()=>s,
  commit:()=>commit(),
  notify:text=>{if(!opening)message(text,'check',2200)},
})
const family=familyPanel(playLimit,{
  onStarSettings:()=>starSettings.open('tasks'),
  onStarExchange:()=>openRestExchange(),
  // familyPanel reads and writes through one `player` bridge object; passing
  // read/write at the top level left them unread, so the admin form opened blank
  // and every save was dropped.
  player:{read:tuning,write:applyTuning}
})
// The countdown clock under the avatar. It only reads the play-limit snapshot,
// so it stays independent of the island's own day/night light.
const playClock=createPlayClock({onAddTime:()=>{
  // 已经有原生对话框（家长后台 / 兑换窗口 / 确认框等）打开时，不重复弹出兑换。
  if(document.querySelector('dialog[open]'))return
  openRestExchange()
},onReadTime:()=>{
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
const taskLockKey='paw.public.taskLock.v1'
let taskLock=null,onboardingBusy=false
// 「再听一遍」 inside a generic askFirst confirmation should behave like the
// other read-aloud buttons: if sound is currently off, turn it on first.
askBox.addEventListener('click',ev=>{
  if(!ev.target.closest?.('[data-act="listenAsk"]')||s.sound)return
  s.sound=true
  configureAudio(s)
  commit()
},true)
ensureStarBankDay()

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
        if(grove||mini||['reef','deep','brawl','paperFold'].includes(page))show()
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
  playClock.update(state, !opening && !state.paused)
  if(pullTuning(state)){
    q=null
    if(world)commit()
    else save()
  }
}

function ensureStarBankDay(){
  if(!s.starBank)return false
  try{
    const result=ensureDay(s.starBank,today())
    if(result?.ok&&result.generated)save()
    return !!result?.ok
  }catch(error){
    console.error(error)
    return false
  }
}

function rollStarBankDay(){
  const day=today()
  if(s.starBank?.daily?.date!==day){
    const generated=ensureStarBankDay()
    if(generated)redraw()
    if(page==='starTasks')show('starTasks','',false)
    else if(page==='starBank')show('starBank',sub,false)
  }
  if(taskLock&&(taskLock.day!==day||!taskLockIsValid())){
    clearTaskLock()
    if(page==='taskLock'){
      show()
      message('新的一天开始啦！','star',2300)
    }
  }
}

function taskInToday(taskId){
  return s.starBank?.daily?.tasks?.find(task=>task.id===taskId)||null
}

function readStoredTaskLock(){
  try{
    const raw=JSON.parse(localStorage.getItem(taskLockKey)||'null')
    if(!raw||raw.day!==today()||typeof raw.taskId!=='string')return null
    const task=taskInToday(raw.taskId)
    return task&&!task.done?{day:raw.day,taskId:raw.taskId}:null
  }catch{return null}
}

function storeTaskLock(taskId){
  taskLock={day:today(),taskId}
  try{localStorage.setItem(taskLockKey,JSON.stringify(taskLock))}catch{}
}

function clearTaskLock(){
  taskLock=null
  try{localStorage.removeItem(taskLockKey)}catch{}
  playLimit.release('task')
}

function taskLockIsValid(){
  if(!taskLock||taskLock.day!==today())return false
  const task=taskInToday(taskLock.taskId)
  return !!task&&!task.done
}

function promptPinSetup(){
  message('请先让家长设置家长密码，再回来确认。','lock',3200)
  family.open()
}

function startStarTask(taskId){
  const task=taskInToday(taskId)
  if(!task||task.done){
    message('这个任务已经完成啦，换一个试试吧','star',2200)
    show('starTasks','',false)
    return
  }
  if(taskLock)return
  storeTaskLock(taskId)
  playLimit.hold('task')
  show('taskLock',taskId)
}

function cancelTaskLockFlow(){
  if(!taskLock||page!=='taskLock')return
  clearTaskLock()
  show('starTasks')
  message('任务先放一放，休息好了再来吧','star',1900)
}

async function finishStarTaskFlow(taskId){
  ensureStarBankDay()
  const task=taskInToday(taskId)
  if(!task){
    show('starTasks','',false)
    return
  }
  if(task.done){
    message('这个任务已经完成啦','check',1900)
    show(page==='taskLock'?'starTasks':page,page==='taskLock'?'':sub,false)
    return
  }
  const wasLock=page==='taskLock'&&taskLock?.taskId===taskId
  const returnPage=page,returnSub=sub
  const requestedDay=today()
  const auth=await askParentPin(playLimit,{
    title:'确认任务完成',
    line:'请家长确认：小朋友已经完成了「'+task.name+'」吗？确认后奖励 '+task.reward+' 颗星光。',
    confirmLabel:'确认完成'
  })
  if(!auth.ok){
    if(auth.needsPinSetup)promptPinSetup()
    return
  }
  if(locked||today()!==requestedDay){
    rollStarBankDay()
    message('时间已变更，请重新确认','clock',2800)
    return
  }
  const result=completeTask(s.starBank,taskId,{date:today(),now:Date.now()})
  if(!result.ok){
    message(result.error||'暂时不能确认这个任务','lock',2700)
    return
  }
  if(taskLock?.taskId===taskId)clearTaskLock()
  commit()
  if(wasLock)show('starTasks')
  else if(returnPage==='starBank')show('starBank',returnSub,false)
  else show('starTasks','',false)
  play('starEarn')
  burst('star',8)
  message('任务完成！星光 +'+result.reward,'star',2400)
}

async function confirmAchievementFlow(achievementId){
  ensureStarBankDay()
  const achievement=listAchievements(s.starBank,'all').find(item=>item.id===achievementId)
  if(!achievement)return
  if(!achievement.enabled){
    message('这个成就已经停用啦','lock',2100)
    return
  }
  if(achievement.completed&&!achievement.repeatable){
    message('这个成就已经完成啦','check',1900)
    return
  }
  const isStreak=achievement.type==='streak'
  const requestedDay=today()
  const auth=await askParentPin(playLimit,{
    title:'确认星光成就',
    line:'请家长确认「'+achievement.name+'」'+(isStreak?'今天的连续确认':'完成了一次')+'。',
    confirmLabel:'确认一次'
  })
  if(!auth.ok){
    if(auth.needsPinSetup)promptPinSetup()
    return
  }
  if(locked||today()!==requestedDay){
    rollStarBankDay()
    message('时间已变更，请重新确认','clock',2800)
    return
  }
  const result=confirmAchievement(s.starBank,achievementId,{date:today(),now:Date.now()})
  if(!result.ok){
    message(result.error||'暂时不能确认这个成就','lock',2700)
    return
  }
  commit()
  if(page==='starBank')show('starBank',sub,false)
  if(result.rewarded){
    play('starEarn')
    burst('star',10)
    message('成就达成！星光 +'+result.reward,'star',2500)
  }else{
    play('collect')
    const progress=result.progress||0, target=result.target||1
    message(isStreak?'连续 '+progress+' / '+target+' 天':'已记录进度 '+progress+' / '+target,'star',2200)
  }
}

function startOnboardingFlow(){
  if(onboardingBusy)return
  onboardingBusy=true
  try{localStorage.setItem(onboardingKey,'progress')}catch{}
  hush()
  runOnboarding({
    getState:()=>s,
    playLimit,
    commit:()=>commit(),
    onProfile(profile){
      s.profile=normalizeProfile(profile)
      applyProfile()
      save()
      redraw()
    },
    onComplete(){
      try{localStorage.setItem(onboardingKey,'done')}catch{}
      onboardingRequired=false
      onboardingBusy=false
      enterIsland()
      if(opening)syncLimit(playLimit.snapshot())
    }
  }).catch(error=>{
    console.error(error)
    onboardingBusy=false
    message('新手引导没有完成，请再试一次','lock',3000)
  })
}

async function redeemStarTime(minutes,{quiet=false}={}){
  let result
  try{
    result=await playLimit.redeemBonus(minutes,starPayment(s.starBank,save))
  }catch(error){
    console.error(error)
    result={ok:false,error:'兑换没有成功，请稍后再试。'}
  }
  if(!result?.ok){
    if(result?.charged&&!result.refunded)return {ok:false,error:'加时未成功，星光退回未能保存，请先导出进度。',raw:result}
    return {ok:false,error:result?.chargeResult?.error||result?.error||'兑换没有成功，请稍后再试。',raw:result}
  }
  redraw()
  play('starEarn')
  burst('star',10)
  if(page==='starBank')show('starBank',sub,false)
  else if(page==='starTasks')show('starTasks','',false)
  if(!quiet)message('兑换成功！今天增加 '+minutes+' 分钟游玩时间','star',2700)
  return {ok:true,...result}
}

function openRestExchange(){
  if(document.querySelector('dialog.star-exchange-dialog[open]'))return
  const dialog=document.createElement('dialog')
  dialog.className='family-dialog star-exchange-dialog'
  dialog.setAttribute('aria-labelledby','star-exchange-title')
  const close=()=>{
    try{if(dialog.open)dialog.close()}catch{}
    dialog.remove()
  }
  const render=(messageText='',isError=false)=>{
    const {balance,message:reasonText,options:choices}=exchangeChoices(s,playLimit.snapshot())
    const options=choices.map(({minutes,cost,disabled,stateText})=>{
      return '<button type="button" class="star-exchange-option" data-minutes="'+minutes+'"'+(disabled?' disabled':'')+'>'+
        '<span class="star-exchange-min"><b>'+minutes+'</b> 分钟</span>'+
        '<span class="star-exchange-cost">'+i('star')+cost+' 星光</span>'+
        '<span class="star-exchange-state">'+stateText+'</span>'+
      '</button>'
    }).join('')
    dialog.innerHTML=
      '<section class="star-exchange">'+
        '<header><h2 id="star-exchange-title">'+i('star')+'用星光兑换时间</h2>'+
          '<button type="button" class="star-exchange-close" aria-label="关闭兑换窗口">'+i('close')+'</button></header>'+
        '<p class="star-exchange-intro">用攒下的星光，换一点继续玩小岛的时间吧。</p>'+
        '<div class="star-exchange-wallet"><span>我的星光</span><b>'+balance+'</b><small>颗</small></div>'+
        '<p class="star-exchange-msg'+(isError?' error':'')+'" role="'+(isError?'alert':'status')+'"></p>'+
        '<div class="star-exchange-options" role="group" aria-label="兑换游玩时间">'+options+'</div>'+
        '<p class="star-exchange-note">1 颗星光 = 1 分钟游玩时间 · 每天只能兑换 1 次 · 兑换后不能撤销</p>'+
        '<button type="button" class="star-exchange-later">先不兑换</button>'+
      '</section>'
    dialog.querySelector('.star-exchange-msg').textContent=messageText||reasonText
    dialog.querySelector('.star-exchange-close').onclick=close
    dialog.querySelector('.star-exchange-later').onclick=close
    for(const btn of dialog.querySelectorAll('.star-exchange-option')){
      btn.onclick=async()=>{
        if(btn.disabled)return
        const minutes=Number(btn.dataset.minutes)
        for(const b of dialog.querySelectorAll('.star-exchange-option'))b.disabled=true
        const result=await redeemStarTime(minutes,{quiet:true})
        if(result.ok){
          close()
          message('兑换成功！今天增加 '+minutes+' 分钟游玩时间','star',2800)
        }else{
          render(result.error||'兑换没有成功，请稍后再试。',true)
        }
      }
    }
  }
  dialog.addEventListener('cancel',ev=>{ev.preventDefault();close()})
  dialog.addEventListener('click',ev=>{if(ev.target===dialog)close()})
  document.body.append(dialog)
  render()
  dialog.showModal()
  dialog.querySelector('.star-exchange-option:not([disabled])')?.focus()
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
  if(!opening)return
  const limitState=playLimit.start()
  if(limitState.locked)return
  heartCue=makeHeartCue(performance.now())
  opening=false
  welcome.remove()
  playClock.update(limitState, !limitState.paused)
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
const dropNote=drop=>drop?'　'+names[drop.item]+' +1':''
const dropVoice=drop=>drop?'还找到一张'+names[drop.item]+'！':''
function save(){
  // A failed read must never turn the temporary starting state into a replacement save.
  if(!loaded)return false
  try{
    localStorage.setItem(key,JSON.stringify(s))
    return true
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
  syncBalloons(s)
  world.setClownBalloons(remainingBalloons(s))
  world.setPet(s.active,companion().outfit,canGoOut(companion()),companion().equip)
  world.setPaperMate(activePartner(s))
  world.updateGarden(s.plots)
  world.openBridge(playerRank(s).level>=30)
  world.setTheme(s.theme)
  if(indoors)world.setHome(s,night,room)
}
function rememberLevel(){
  lastRank=playerRank(s).level;prevXp=s.xp
}
function endWild(now=Date.now(),cooldown=true){
  wildEncounter=null
  world?.clearWild()
  const cue=land.querySelector('.roaming-wild')
  if(cue)cue.hidden=true
  if(cooldown)wildNextAt=now+encounter.cooldown
}
function updateWild(now,pos,moving){
  if(wildEncounter){
    if(now>=wildEncounter.expiresAt)endWild(now)
    return
  }
  if(!loaded||opening||playingWith||askBox.open||world.playing||going||world.tricking)return
  if(now<wildNextAt||!wildHabitats[region(pos.x,pos.z)]?.length)return
  // Roaming finds critters faster; waiting around still works, just more slowly.
  wildNextAt=now+(moving?encounter.every:encounter.idleEvery)
  if(!shouldEncounter())return
  const spot=findWildSpawn(pos.x,pos.z)
  if(!spot)return
  const wild=rollWild(Math.random,spot.zone)
  const top=world.setWild(wild.species,spot.x,spot.z)
  wildEncounter={wild,x:spot.x,z:spot.z,top,expiresAt:now+encounter.stay,cueOn:false}
  play('brawlMeet')
  burst('paw',5)
  const meet=wildCritters[wild.species]?.meet||'冒出来啦！'
  message(wild.name+meet+'走近它，点 PK 挑战吧','paw',2800,wild.name+meet+'走近它，点 PK 挑战它吧！')
}
function restoreBrawlFocus(previous=''){
  const panel=dialog.querySelector('.brawl-panel')
  if(!panel)return
  if(previous){
    const match=[...panel.querySelectorAll('[data-act]')].find(el=>el.dataset.act===previous)
    if(match){
      if(!match.disabled&&!match.hidden)match.focus({preventScroll:true})
      return
    }
  }
  const pick=sel=>{
    const el=panel.querySelector(sel)
    if(el&&!el.disabled&&!el.hidden){el.focus({preventScroll:true});return true}
    return false
  }
  pick('.brawl-actions .gold')||pick('.brawl-option:not(:disabled)')||pick('.brawl-ally')||pick('.brawl-panel header button')
}
function restoreBalloonFocus(previous=''){
  const panel=dialog.querySelector('.balloon-panel')
  if(!panel)return
  if(previous){
    const match=[...panel.querySelectorAll('[data-act]')].find(el=>el.dataset.act===previous)
    if(match&&!match.disabled&&!match.hidden){match.focus({preventScroll:true});return}
  }
  const pick=sel=>{
    const el=panel.querySelector(sel)
    if(el&&!el.disabled&&!el.hidden){el.focus({preventScroll:true});return true}
    return false
  }
  pick('.balloon-card.chosen')||pick('.balloon-card:not(:disabled)')||pick('.balloon-go:not(:disabled)')||pick('.balloon-panel header button')
}
// The charge bar counts down on its own; the seconds label is a separate node,
// so the duel clock only ever writes the host element.
function startBrawlTicker(){
  clearInterval(brawlTicker)
  brawlTicker=setInterval(()=>{
    const el=dialog.querySelector('.brawl-time')
    if(!el||!brawlDuel)return
    el.textContent='还剩 '+Math.max(1,Math.ceil(brawlDuel.remaining()/1000))+' 秒'
  },1000)
}
function stopBrawlTicker(){
  clearInterval(brawlTicker)
  brawlTicker=0
}
function beginBrawlRound(){
  if(!brawlBattle||brawlBattle.over)return
  const round=startRound(brawlBattle,s.level||'50')
  brawlQuiz={question:round.question,elim:[],hintUsed:brawlHintUsed,picked:null}
  brawlDuel?.stop()
  // Built before the render and hooked up by show(): the bar node is brand new on
  // every paint, so the clock must never hold on to an orphan.
  brawlDuel=createDuel({
    host:null,limitMs:round.limitMs,
    // A confirm dialog, a backgrounded tab or the dex must not eat the round.
    paused:()=>locked||askBox.open||document.hidden||(page==='brawl'&&sub!=='fight'),
    onPhase:phase=>{
      if(phase==='urgent')play('brawlTick')
      if(phase==='locked'&&brawlTimeEl())brawlTimeEl().textContent='时间到'
    },
    onExpire:()=>settleBrawl('timeout')
  })
  show('brawl','fight',false)
  brawlDuel.start()
  startBrawlTicker()
  const q=round.question
  say(q.a+(q.op==='+'?' 加 ':' 减 ')+q.b+'，等于几？答对就能抢先出手！')
}
function brawlTimeEl(){return dialog.querySelector('.brawl-time')}
function settleBrawl(outcome){
  if(!brawlBattle||brawlBattle.over||brawlBusy||!brawlDuel)return
  const elapsed=Math.min(brawlBattle.limitMs,brawlDuel.elapsed())
  brawlDuel.stop();brawlDuel=null
  stopBrawlTicker()
  hush()
  const res=resolveQuiz(brawlBattle,{outcome,elapsedMs:elapsed})
  if(!res.ok)return
  brawlLast=res;brawlBusy=true
  const kinds=res.events.map(e=>e.kind)
  if(kinds.includes('counter'))play('brawlCounter')
  if(kinds.includes('hit')||kinds.includes('crit'))play('brawlHit')
  else if(kinds.includes('guard'))play('brawlGuard')
  if(outcome==='timeout')play('retry')
  // The timer itself is aria-live="off" so it cannot shout every second, which means the
  // timeout has to be spoken here or a screen reader never learns why the blow landed.
  say(outcome==='timeout'?['时间到！'].concat(res.events.map(e=>e.text)):res.events.map(e=>e.text))
  if(res.over){
    const fin=finishBattle(s,brawlBattle)
    brawlFinished=fin.ok?fin:null
    if(fin.ok){
      const gained=addXp(s,fin.xp)
      if(gained<fin.xp){fin.xp=gained;fin.xpCapped=true}
    }
    commit()
    play(res.winner==='ally'?'brawlWin':'brawlLose')
    if(res.winner==='ally')burst('star',12)
  }
  show('brawl','fight',false)
  clearTimeout(brawlTimer)
  brawlTimer=setTimeout(()=>{
    brawlBusy=false
    if(page!=='brawl'||sub!=='fight')return
    if(brawlBattle?.over){show('brawl','result');return}
    beginBrawlRound()
  },res.over?900:1600)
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
  const currentSub=sub
  if(pageName!=='brawl'&&wildEncounter)endWild(Date.now())
  if(pageName!=='balloon')balloonPick=''
  if(current==='brawl'&&pageName!=='brawl'){
    clearTimeout(brawlTimer);brawlTimer=0
    stopBrawlTicker();brawlDuel?.stop();brawlDuel=null
    const hadBattle=!!brawlWild||!!brawlBattle
    brawlWild=null;brawlAlly='';brawlBattle=null;brawlLast=null;brawlFinished=null;brawlBusy=false;brawlDexBack='';brawlFresh=false;brawlQuiz=null;brawlHintUsed=false
    if(hadBattle)wildNextAt=Date.now()+encounter.cooldown
  }
  if(diving){diving.dispose();diving=null}
  if(current==='far'){
    kingdomVisit?.dispose()
    kingdomVisit=null
    world.stopFar()
  }
  if(current==='sailing')world.setSailing(null)
  if(current==='deep'&&pageName!=='deep'){deepAction=null;world.setDeep(false)}
  if(current==='trail'){world.setTrail(-1);trailIndex=-1}
  if(current!==pageName)hush()
  page=pageName
  clearTimeout(foldTimer)
  clearTimeout(foldFinish)
  if(page!=='paperFold')foldStage='ready'
  if(!page||['dig','pool','map','fishing'].includes(page))room=''
  // Welcome is once per bank-room visit: leaving the bank context resets it;
  // opening/closing task, achievement, settings or parent panels does not.
  if(page!=='bank'&&room!=='bank')bankWelcomeDone=false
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
  deepAction=null
  const sea=page==='ocean'||page==='reef'
  world.setOcean(sea?Number(sub): -1)
  world.setDeep(page==='deep')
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
  if(page==='deep'){
    dialog.innerHTML='';world.showPet(null)
    game.dataset.mode='deep'
    deepAction=startDeep(action,s,{commit,burst,speak,onSpawn:ids=>world.setDeepCatch(ids)})
    return
  }
  if(page==='far'){
    dialog.innerHTML='';world.showPet(null)
    game.dataset.mode='far'
    if(sub==='kingdom'||sub==='palace'){
      if(current!=='far')hunt=startStarHunt(s)
      kingdomVisit=startKingdom({s,action,askBox,world,section,mask:hunt,commit,save,burst,message,
        busy:()=>!!playingWith||world.playing||askBox.open,
        found:mask=>{hunt=mask},
        enterPalace:()=>show('far','palace'),withUnicorn:()=>show('far','kingdom')})
      return
    }
    read='来到岛外世界啦！走一走，找齐三颗小星星吧！'
    action.innerHTML='<div class="home-world"></div><div class="ocean-header"><h2>'+i('islands')+'岛外世界'+'</h2><div class="tools">'+ib('say','speak','再听一遍')+button('exit',i('back')+'返回','big small')+'</div></div><div class="home-nav">'+button('seekStar',i('star')+'找星星 0 / 3','big small')+'</div>'
    world.startFar(sub,s,count=>{
      const all=count===3
      const seek=action.querySelector('[data-act="seekStar"]')
      paint(seek,i(all?'check':'star')+(all?'找齐啦！':'找星星 '+count+' / 3'))
      seek.disabled=all
      play(all?'correct':'collect')
      const drop=all?rollCraftDrop(s,'expedition'):null
      message(all?'星星找齐啦！'+dropNote(drop):'星星 '+count+' / 3','star',drop?2700:1900,all?'三颗小星星都找到了！'+dropVoice(drop):'找到小星星啦！')
      if(all){addXp(s,10);commit();burst('star',17)}
    })
    say(read)
    return
  }
  if(page==='balloonride'){
    action.innerHTML='';world.showPet(null)
    game.dataset.mode='dialog'
    const view=balloonRideView(s)
    dialog.classList.toggle('again',current===page)
    dialog.innerHTML=view.html
    read=view.read
    if(speak)say(read)
    dialog.querySelector('button:not(:disabled)')?.focus({preventScroll:true})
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
  if(page==='bank'){
    dialog.innerHTML='';world.showPet(null)
    game.dataset.mode='home'
    action.innerHTML=bankView()
    read=STAR_BANK_WELCOME
    if(speak&&!bankWelcomeDone){say(read);bankWelcomeDone=true}
    return
  }
  if(['starTasks','taskLock','starBank'].includes(page)){
    const detail=page==='starTasks'?starTasksView(s)
      :page==='taskLock'?starTaskLockView(s,sub)
      :starBankView(s,normalizeStarBankSection(sub),playLimit.snapshot(),today())
    dialog.innerHTML=detail.html
    action.innerHTML=''
    game.dataset.mode='dialog'
    read=detail.read
    // 只有欢迎语、今日任务通用介绍、星光成就通用介绍自动播放；具体任务与成就只由喇叭手动触发。
    if(page==='starTasks'){
      if(speak&&detail.autoRead)say(detail.autoRead)
    }else if(page==='starBank'){
      const section=normalizeStarBankSection(sub)
      const previous=current==='starBank'?normalizeStarBankSection(currentSub):''
      if(section==='tasks'){
        if(speak&&(current!=='starBank'||previous!=='tasks')&&detail.autoRead)say(detail.autoRead)
      }else if(section.startsWith('ach-')){
        if(speak&&!(current==='starBank'&&previous.startsWith('ach-'))&&detail.autoRead)say(detail.autoRead)
      }else if(speak){
        // 兑换时间 / 星光流水保持静默，并停掉从上一页签带过来的朗读。
        hush()
      }
    }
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
  if(page==='paper'){
    dialog.innerHTML='';world.showPet(null)
    game.dataset.mode='home'
    action.innerHTML=paperView(s)
    if(speak&&!['paperShelf','paperFold','paperFriends','paperShop'].includes(current))
      say(nameOf(s)+'，欢迎来纸艺工坊！点图纸桌开始折纸吧！')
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
  if(page==='brawl'){
    action.innerHTML='';world.showPet(null)
    game.dataset.mode='dialog'
    if(sub!=='dex'){
      if(!brawlWild){page='';sub='';dialog.innerHTML='';game.dataset.mode='island';return}
      if(sub==='fight'&&!brawlBattle)sub='pick'
      if(sub==='result'&&!brawlFinished)sub='pick'
    }
    const inDialog=dialog.contains(document.activeElement)
    const focusAct=inDialog?document.activeElement.closest('[data-act]')?.dataset.act||'':''
    const view=brawlPanel(s,{stage:sub,wild:brawlWild,allyId:brawlAlly,battle:brawlBattle,last:brawlLast,finished:brawlFinished,busy:brawlBusy||sub==='fight'&&!brawlDuel,dexBack:brawlDexBack,animatePick:brawlFresh,quiz:brawlQuiz})
    brawlFresh=false
    dialog.classList.toggle('again',current===page)
    dialog.innerHTML=view.html
    // show() replaced the whole panel, so the clock has to be re-hooked to the fresh bar
    if(sub==='fight'&&brawlDuel)brawlDuel.attach(dialog.querySelector('.brawl-charge'))
    restoreBrawlFocus(focusAct)
    read=view.read
    if(speak)say(read)
    return
  }
  if(page==='balloon'){
    action.innerHTML='';world.showPet(null)
    game.dataset.mode='dialog'
    syncBalloons(s)
    world.setClownBalloons(remainingBalloons(s))
    const inDialog=dialog.contains(document.activeElement)
    const focusAct=inDialog?document.activeElement.closest('[data-act]')?.dataset.act||'':(balloonPick?'balloonPick:'+balloonPick:'')
    const view=balloonPanel(s,{pick:balloonPick})
    dialog.classList.toggle('again',current===page)
    dialog.innerHTML=view.html
    restoreBalloonFocus(focusAct)
    read=view.read
    if(speak)say(read)
    return
  }
  if(page==='mushroomRound'){
    world.showPet(null)
    read='快点冒出来的蘑菇吧！'
    groveDrop=null
    grove=playGrove(dialog,s,result=>{
      groveResult=result
      show('mushroomResult')
      if(result.status==='won'){
        play('correct');burst('star',12)
        if(groveDrop){
          const drop=groveDrop;groveDrop=null
          const voice=Array.isArray(read)?read.join(' '):read
          message(names[drop.item]+' +1',drop.item,2700,(voice?voice+'　':'')+dropVoice(drop))
          burst(drop.item,5)
        }
      }else play('retry')
    },()=>{addXp(s,10);groveDrop=rollCraftDrop(s,'grove');commit()},commit)
    say(read)
    return
  }
  if(page==='pool'||page==='dig'){
    game.dataset.mode=page
    dialog.innerHTML='';world.showPet(null)
    mini=seaside(page,{s,world,host:action,save,commit,burst,craftDrop:source=>rollCraftDrop(s,source)})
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
  if(['paperShelf','paperFold','paperFriends','paperShop'].includes(page)){
    action.innerHTML='';world.showPet(null)
    game.dataset.mode='dialog'
    if(page==='paperFold'){
      const p=partners[sub],step=s.paper.progress[sub]
      if(!p||s.paper.folded.includes(sub)||!Number.isInteger(step)){foldQ=null;foldFor='';foldStage='ready'}
      else if(foldFor!==sub){foldFor=sub;foldStage='ready';foldQ=foldQuestion(s.level||'50',null)}
      else if(!foldQ||foldQ.done){foldQ=foldQuestion(s.level||'50',foldQ);foldStage='ready'}
      else if(foldStage==='lift')foldStage='ready'
    }else{foldQ=null;foldFor='';foldStage='ready'}
    dialog.classList.toggle('again',current===page)
    const anim=foldAnim
    const view=paperPanel(s,page,sub,foldQ,anim,foldStage)
    foldAnim=-1
    read=view.read
    dialog.innerHTML=view.html
    const guards=[...dialog.querySelectorAll('[data-act^="paperBuy:"]')]
    if(guards.length){
      for(const b of guards)b.disabled=true
      setTimeout(()=>{for(const b of guards)b.disabled=false},400)
    }
    if(page==='paperFold'&&anim>=0){
      const b=dialog.querySelector('[data-act="paperFoldNow"]')
      if(b){b.disabled=true;setTimeout(()=>{if(b.isConnected)b.disabled=false},450)}
    }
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
  else if(page==='pets')world.showPet($('#model'),s.active,companion().outfit,companion().equip)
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
    :['','store','library','bank','paper','far'].includes(page)&&s.active===id&&canGoOut(companion())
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
  if(wildEncounter)endWild(Date.now())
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
  if(act==='toyVoice'){
    if(!s.sound){s.sound=true;configureAudio(s);commit()}
    say(toyRead);return
  }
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
  world.startPlay({id,outfit:s.friends[id].outfit,equip:s.friends[id].equip,toy:k,night,indoors:indoors&&page!=='far',done(){
    game.dataset.mode=before
    closeToys()
    const prize=playWithToy(s,id,k)
    if(!prize)return
    const drop=rollCraftDrop(s,'play')
    commit()
    if(page==='home'||page==='pets'||page==='paper')show(page,sub,false)
    world.celebrate()
    play(k==='duck'?'duck':animals[id].voice)
    const mood=prize.mood?'心情 +'+prize.mood:'心情满啦'
    message(s.friends[id].name+'　'+mood+(prize.prize?'　毛线 +1':'')+dropNote(drop),'mood',2450,'一起玩，真开心！'+dropVoice(drop))
    burst('heart',9)
    if(drop)burst(drop.item,5)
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
  resetBalloonDay(s)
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
function onMove(project,p,moving,t,fish,pos,trailPoint,elf,clown){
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
    updateWild(Date.now(),pos,moving)
    const wildHere=wildEncounter&&world.wildVisible()
    const wildNear=!!wildHere&&wildCueNear(wildEncounter,pos)
    if(wildHere){
      if(wildNear&&!wildEncounter.cueOn){wildEncounter.cueOn=true;world.cheerWild?.()}
      else if(!wildNear)wildEncounter.cueOn=false
    }
    alignNeighbors(land,project,pos,elf,wildNear?{x:wildEncounter.x,z:wildEncounter.z,top:wildEncounter.top}:null,clown)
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
    if(k==='paper')toDoor='paper'
    if(night&&['woods','shipyard','cove'].includes(k)){
      restNotice({woods:'library',shipyard:'captain',cove:'mermaid'}[k])
      return
    }
    if(k==='fountain'&&s.blessing.date===today()){
      if(!s.blessing.surprise){alreadyPrayed();return}
      message('星光蝶在等你','starwing',2100,'跟着星光蝶去找宝藏吧！')
    }else if(k==='mist'&&playerRank(s).level>=30)message('雾散啦！','islands',1700,'雾散啦！点一下桥，去岛外看看吧！')
    else if(k==='deep'&&!deepUnlocked(playerRank(s).level,s.reefStars))message('深海秘境还没打开','lock',2700,'深海秘境要三十级，还要先去美人鱼那里解开一个海底谜题哦。')
    else if(k==='bank')message(point.name+'到啦！',point.icon,1750) // 星光时间银行到站提示不朗读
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
  if(wildEncounter)endWild(Date.now())
  going=true;toDoor=''
  world.moveTo(...tree.land,()=>{
    going=false
    if(page||!gather(s,id))return
    lastPick=performance.now()
    const drop=rollCraftDrop(s,'gather')
    commit();play(fruit?'grow':'collect')
    const n=remainingHarvest(s,id)
    message(names[id]+' +1'+(n?'　还剩 '+n:'　明天再来')+dropNote(drop),id,drop?2700:2050,
      (fruit?'摘到一个苹果！':'捡到一根木头！')+dropVoice(drop))
    const [x,y]=world.project(tree.tree[0],1.94,tree.tree[1])
    burst('star',6,x,y)
    if(drop)burst(drop.item,4,x,y)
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
  try{a.href=URL.createObjectURL(saveFile(s))}
  catch{message('进度文件过大，请精简自定义任务后重试','bag',4000);return}
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1500)
}
function loadSave(){
  const input=document.createElement('input')
  input.type='file';input.accept='.json,application/json'
  input.onchange=async()=>{
    const file=input.files?.[0]
    if(!file)return
    try{
      const data=await readProgressFile(file)
      if(locked||page!=='settings')return
      restore=data
      show('restore',restore.friends[restore.active].name+'　·　'+restore.coins+' 金币　·　'+restore.total+' 题')
    }catch(error){message(error instanceof RangeError?'进度文件过大，请选择 2 MB 以内的文件':'无法读取这份进度，请检查文件版本和内容','bag',3200)}
  }
  input.click()
}

async function confirmRestore(){
  if(!restore||page!=='restore')return
  const pending=restore
  const result=await replaceProgress({
    next:pending,control:playLimit,
    authorize:()=>askParentPin(playLimit,{
      title:'确认导入进度',line:'导入会替换游戏进度、星光余额和任务设置。家长密码和计时保持不变。',
      confirmLabel:'确认替换'
    }),
    active:()=>!locked&&page==='restore'&&pending===restore,
    currentProfile:s.profile
  })
  if(!result.ok){
    if(result.error)message(result.error,'bag',3500)
    return
  }
  s=pending;restore=null;loaded=true;q=null
  applyProfile();ensureStarBankDay()
  night=islandTime(Date.now(),s.morningAt).night
  world.setNight(night,true);configureAudio(s);rememberLevel();commit();show()
  message('欢迎回来！','gift');claimLogin();updatePot(Date.now())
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
  const [act,k]=parseAction(value)
  if(page==='taskLock'){
    if(act==='taskCancel'||value==='exit'){
      if(confirmed){cancelTaskLockFlow();return}
      toast.classList.remove('show')
      // 星光任务取消确认全程静默（不朗读、不显示「再听一遍」），与其它确认框互不影响。
      askFirst(askBox,['back','要取消这个任务吗？','取消后会回到今天的任务列表，任务下次还可以重新开始。','取消任务'],()=>run('taskCancel',true),{speak:false})
      return
    }
    if(act!=='taskFinish'&&act!=='taskSpeak')return
  }
  const before=page
  updateLight()
  if(page!==before)return
  if(diving){diving.handle(act,k);return}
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
    if(onboardingRequired||!s.profile){startOnboardingFlow();return}
    if(taskLock){
      if(taskLockIsValid()){
        playLimit.hold('task')
        enterIsland()
        if(!opening)show('taskLock',taskLock.taskId)
        return
      }
      clearTaskLock()
    }
    enterIsland()
    return
  }
  if(act==='trick'||act==='care'){touchPet(k||s.active);return}
  gestures.cancel()
  if(act!=='count'&&act!=='scoop'&&act!=='pluck'&&act!=='paperFoldNow'&&act!=='wildPk'&&act!=='brawlStart'&&act!=='brawlAnswer'&&act!=='balloonRelease')play('tap')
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
  if(act==='deep'&&!deepUnlocked(playerRank(s).level,s.reefStars)){
    if(playerRank(s).level<30)message('30 级开启深海秘境','lock',2900,nameOf(s)+'长到三十级，海沟的浪就会打开啦！')
    else message('先解开一个海底谜题','mermaid',3300,nameOf(s)+'先去美人鱼那里解开一个海底谜题，海沟就会为你打开啦！')
    return
  }
  if(act==='upstairs'&&!canVisitKingdom(s)){
    const need=playerRank(s).level<20
    const line=need?(s.mushroom.invitation?'再升到 20 级就能进门啦':'需要 20 级和精灵王国邀请函')
      :s.mushroom.tickets>=invitationCost?'找绿树叶换邀请函吧':'蘑菇邀请券 '+s.mushroom.tickets+' / '+invitationCost+'　换邀请函'
    message(line,'lock',3300,need?'长到二十级，再带上邀请函，就能去精灵王国啦！':'集齐十张蘑菇邀请券，就能找绿树叶换邀请函啦！')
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
  if(kingdomVisit?.handle(act,k))return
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
  if(deepAction&&['deepPick','deepGoQuiz','deepAns','deepNext','deepBack','deepDex','deepDexBack','deepCard','say'].includes(act)){
    if(act==='say'&&!s.sound){s.sound=true;configureAudio(s);commit()}
    deepAction(act,k);return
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
    case 'starTasks':
      ensureStarBankDay()
      show('starTasks')
      break
    case 'taskStart':
      startStarTask(k)
      break
    case 'taskFinish':
      finishStarTaskFlow(k)
      break
    case 'starBank':{
      ensureStarBankDay()
      if(k==='owl'){
        world.nudgeOwl?.()
        play('owl')
      }else if(k==='achievements'){
        show('starBank','ach-all')
      }else{
        show('starBank',normalizeStarBankSection(k))
      }
      break
    }
    case 'taskSpeak':{
      const task=taskInToday(k)
      if(!task)break
      if(!s.sound){s.sound=true;configureAudio(s);commit()}
      say(taskSpeech(task))
      break
    }
    case 'achSpeak':{
      const achievement=listAchievements(s.starBank,'all').find(item=>item.id===k)
      if(!achievement)break
      if(!s.sound){s.sound=true;configureAudio(s);commit()}
      say(achievementSpeech(achievement,today()))
      break
    }
    case 'starAchieve':
      confirmAchievementFlow(k)
      break
    case 'starRedeem':
      redeemStarTime(Number(k)).then(result=>{
        if(!result.ok)message(result.error,'lock',3000)
      })
      break
    case 'dave':
      if(page)return
      if(night){message('戴夫休息啦，白天再来','moon',2100,diveLine.rest);return}
      going=true;toDoor=''
      world.moveTo(...outfittingSite,()=>{
        going=false
        if(!night&&!page)show('diving')
      },true)
      break
    case 'door':
      if(!page&&['home','store','library','bank','paper'].includes(k)){
        room=k;show(room);play('open')
      }
      break
    case 'paperShelf':if(room==='paper')show('paperShelf');break
    case 'paperFriends':if(room==='paper')show('paperFriends');break
    case 'paperShop':if(room==='paper')show('paperShop');break
    case 'paperStart':{
      if(room!=='paper')break
      const res=startFold(s,k)
      if(!res.ok){
        if(res.reason==='materials'){
          const text=Object.entries(res.missing).map(([item,n])=>names[item]+'还差 '+n+' 张').join('，')
          message(text,'paper',2600,text+'。可以去材料篮补买，或者探索小岛找一找。')
          play('retry')
        }
        break
      }
      foldFor=k;foldQ=null;foldAnim=-1;foldStage='ready'
      commit()
      show('paperFold',k)
      play('fold')
      break
    }
    case 'paperContinue':
      if(room==='paper'&&partners[k]&&!s.paper.folded.includes(k)&&Number.isInteger(s.paper.progress[k]))show('paperFold',k)
      break
    case 'paperFoldNow':{
      if(room!=='paper'||page!=='paperFold'||foldFor!==sub||!foldQ||foldQ.done||foldStage!=='ready'||!partners[sub])break
      foldStage='lift'
      const btn=dialog.querySelector('[data-act="paperFoldNow"]')
      if(btn)btn.disabled=true
      dialog.querySelector('.paper-stage')?.classList.add('lifting')
      play('paperLift')
      const id=sub
      foldTimer=setTimeout(()=>{
        if(page!=='paperFold'||foldFor!==id||foldStage!=='lift')return
        foldStage='quiz'
        show('paperFold',id,false)
        play('paperPop')
        say(read)
      },430)
      break
    }
    case 'paperAnswer':{
      if(room!=='paper'||page!=='paperFold'||foldFor!==sub||!foldQ||foldStage!=='quiz'||!partners[sub])break
      const r=checkFoldAnswer(foldQ,Number(k))
      if(r===null)break
      if(!r){
        play('retry')
        const btn=dialog.querySelector('[data-act="paperAnswer:'+k+'"]')
        if(btn){btn.disabled=true;btn.classList.add('oops')}
        const feedback=$('#quiz-feedback')
        if(feedback)feedback.textContent='再试一次'
        say('再试一次，你可以的。')
        break
      }
      const stepBefore=s.paper.progress[sub]
      const adv=advanceFold(s,sub)
      if(!adv.ok){foldQ=null;foldFor='';foldStage='ready';show('paperFold',sub,false);break}
      for(const b of dialog.querySelectorAll('.paper-question .num'))b.disabled=true
      dialog.querySelector('.paper-question')?.classList.add('finishing')
      if(adv.done){
        addXp(s,adv.rewards.xp)
        commit()
        foldQ=null
        const layer=dialog.querySelector('.fold-layer.now')
        if(layer){layer.classList.remove('now','lifted');layer.classList.add('done','fold-in')}
        const dot=dialog.querySelectorAll('.paper-progress > span')[stepBefore]
        if(dot){dot.classList.remove('now');dot.classList.add('done')}
        const label=dialog.querySelector('.paper-progress b')
        if(label)label.textContent='折好啦！'
        dialog.querySelector('.paper-lift-tag')?.remove()
        dialog.querySelector('.paper-stage')?.classList.add('grow')
        play('fold')
        burst('star',8)
        const id=sub
        foldFinish=setTimeout(()=>{
          if(page!=='paperFold'||foldFor!==id)return
          foldQ=null;foldFor='';foldStage='ready'
          world.celebrate();burst('star',16);play('correct')
          show('paperFold',id,false)
          const voice=[partners[id].name+'折好啦！']
          if(adv.rewards.coins)voice.push('金币加'+adv.rewards.coins+'！')
          if(adv.unlockedNext)voice.push('解锁了新的图纸：'+partners[adv.unlockedNext].name+'！')
          voice.push('它会跟着你散步哦！')
          if(toast.classList.contains('upgrade')&&toast.classList.contains('show'))say(voice)
          else message(partners[id].name+'折好啦！'+(adv.rewards.coins?'　金币 +'+adv.rewards.coins:''),'paper',3200,voice)
        },460)
        break
      }
      const prev=foldQ
      commit()
      foldFor=sub
      foldAnim=adv.step-1
      foldStage='ready'
      foldQ=foldQuestion(s.level||'50',prev)
      play('fold')
      burst('paper',6)
      show('paperFold',sub,false)
      message('答对啦！折好一下啦','scissors',1500)
      break
    }
    case 'paperUnlock':{
      if(room!=='paper')break
      const res=unlockWithCoins(s,k)
      if(!res.ok){
        if(res.reason==='coins')notEnough()
        break
      }
      commit();burst('star',10);play('correct')
      show('paperShelf','',false)
      message('解锁了'+partners[k].name+'的图纸','paper',2400,'解锁了'+partners[k].name+'的图纸，快去折一只吧！')
      break
    }
    case 'paperBuy':{
      if(room!=='paper'||page!=='paperShop')break
      const res=buyMaterial(s,k)
      if(!res.ok){
        if(res.reason==='coins')notEnough()
        break
      }
      commit();play('buy')
      show('paperShop','',false)
      message(names[k]+' +1',k,1800,'买到一张'+names[k]+'啦。')
      break
    }
    case 'paperFollow':{
      if(room!=='paper'||!setActivePartner(s,k))break
      commit();play('love')
      if(page==='paperFold')show('paperFold',sub,false)
      else if(page==='paperFriends')show('paperFriends','',false)
      else if(page==='paperShelf')show('paperShelf','',false)
      else show('paper','',false)
      message(partners[k].name+'跟着你散步啦','paw',2200,'它会在小岛上跟着你散步哦。')
      break
    }
    case 'paperRest':{
      if(room!=='paper')break
      const id=activePartner(s)
      if(!id||!setActivePartner(s,''))break
      commit();play('love')
      if(page==='paperFold')show('paperFold',sub,false)
      else if(page==='paperFriends')show('paperFriends','',false)
      else show('paper','',false)
      message(partners[id].name+'留在工坊休息啦','bed',2100,'它留在工坊休息啦，想带它出门，再来伙伴架找它吧。')
      break
    }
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
    case 'clownNpc':
      if(!page&&!opening){
        if(wildEncounter)endWild(Date.now())
        going=true;toDoor=''
        world.approachClown(()=>{
          going=false
          if(page)return
          world.greetClown()
          play('love')
          show('balloon')
        })
      }
      break
    case 'balloonPick':{
      if(page!=='balloon')break
      if(!balloonByKey(k)||!remainingBalloons(s).includes(k))break
      balloonPick=k
      show('balloon','',false)
      break
    }
    case 'balloonWalkNpc':{
      play('tap')
      world.balloonWalk()
      break
    }
    case 'balloonRideNpc':{
      play('tap')
      show('balloonride')
      break
    }
    case 'balloonRideGo':{
      if(page!=='balloonride')break
      if(!ticketBalloon(s)){play('retry');message('金币不够啦，去答题赚金币吧！','coin',2400,'金币不够啦，去答题赚金币吧！');break}
      commit()
      show('','',false)
      if(world.setBalloonRide(()=>{
        play('collect')
        message('降落啦！欢迎再来！','hotair',2600,'热气球稳稳落地啦！')
      }))play('balloonUp')
      else{
        s.coins+=BALLOON_RIDE.price
        commit()
        show('balloonride')
        message('现在还不能起飞哦','hotair',2000,'现在还不能起飞哦')
      }
      break
    }
    case 'balloonRelease':{
      if(page!=='balloon'||!balloonPick)break
      const color=balloonPick,info=balloonByKey(color)
      const res=releaseBalloon(s,color)
      if(!res.ok){
        play('retry')
        balloonPick='';show('balloon','',false)
        break
      }
      balloonPick=''
      play('balloonUp')
      world.releaseClownBalloon(color,()=>{
        burst('balloon',10)
        world.celebrate()
        message(info.name+'气球飞上天啦！','balloon',2200,info.name+'气球飞上天啦！')
        world.setClownBalloons(remainingBalloons(s))
      })
      commit()
      show()
      break
    }
    case 'mushrooms':
      if(!page){
        if(wildEncounter)endWild(Date.now())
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
        const items={food:cans,play:toys,dress:gear,equip:Object.keys(equips)}[sub]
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
    case 'deep':if(!page)show('deep');break
    case 'skill':say(skillSpeech[Number(k)]);break
    case 'summon':{
      if(page!=='pets'||s.active!=='unicorn'||s.kingdom.summoned===today())break
      if(!canSkill(s,'unicorn')){
        message(moodValue(companion())?'至少需要 20 点饱食':'陪'+companion().name+'玩一会儿吧！','satiety',2600)
        break
      }
      if(!confirmed){
        askFirst(askBox,['diamond','今天召唤宝石？成功率 50% · 饱食 −20','每用一次本领，会用掉二十点饱食度。饿了记得喂它哦！','召唤'],()=>run(value,true))
        break
      }
      const result=summonGem(s)
      if(!result)break
      commit();show('pets',sub,false)
      const gem=result.gem
      play(gem?'correct':'flutter')
      burst(gem||'star',gem?22:8)
      message(gem?names[gem]+' +1　已放进宝石柜':'今天没有宝石，明天再试吧！',gem||'unicorn',3100,gem?names[gem]+'。':'')
      break
    }
    case 'limit':if(rewardLimits.includes(Number(k))){s.limit=Number(k);notifyChanged('每天 '+k+' 题有奖','gift')}break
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
      if(page==='brawl'){
        if(sub==='dex'){
          if(brawlDexBack==='brawl'&&brawlWild){
            // The clock freezes while the dex is open. If the round it was revealing
            // settled while we were away there is no clock left, so deal a fresh one.
            // A finished fight still routes through 'result', which show() downgrades
            // to 'pick' when there was no loot to hand out.
            if(brawlBattle&&!brawlBattle.over&&!brawlDuel)beginBrawlRound()
            else show('brawl',brawlBattle?(brawlBattle.over?'result':'fight'):'pick',false)
          }
          else show(brawlDexBack==='guide'?'guide':'')
        }else show('')
        break
      }
      if(page==='far'&&sub==='palace')show('far','kingdom')
      else if(page==='far')show(sub==='kingdom'&&!night?'library':'')
      else if(page==='reef')show('ocean')
      else if(page==='deep')show('')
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
      if(page==='basket'&&(ingredients.includes(k)||species.includes(k))){play('bubble');touchWord(s,k)}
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
      // 银行和任务页有独立朗读按钮，通用按钮只负责其他页面。
      if(['bank','starTasks','taskLock','starBank'].includes(page))break
      if(!s.sound){s.sound=true;configureAudio(s);commit()}
      say(kingdomVisit?.read()||read)
      break
case 'audio':case 'music':
      if(act==='audio')s.sound=!s.sound
      else s.music=!s.music
      configureAudio(s);commit()
      if(page==='settings')show(page,'',false)
      if(act==='audio'&&s.sound){play('open');checkVoice()}
      break
    case 'level':s.level=k;q=null;notifyChanged('已选好难度','check');break
    case 'theme':{
      if(!THEMES.includes(k)||s.theme===k)break
      s.theme=k
      world.setTheme(s.theme)
      notifyChanged(k==='christmas'?'圣诞主题来啦！':'换回正常主题啦！',k==='christmas'?'snow':'check','open',
        k==='christmas'?'圣诞主题来啦！小岛和房间都换上新装扮啦！':'换回平常的小岛啦！')
      break
    }
    case 'backup':backup();break
    case 'restore':loadSave();break
    case 'confirm':confirmRestore();break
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
        const drop=page==='fishing'&&!result.miss?rollCraftDrop(s,'fishing'):null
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
          if(drop){
            message(names[drop.item]+' +1',drop.item,2300,dropVoice(drop))
            burst(drop.item,5)
          }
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
      aisle=can?'food':Object.hasOwn(equips,k)?'equip':gear.includes(k)?'dress':'play'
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
    case 'equip':{
      if(page!=='pets'||sub!=='gear'||!k)break
      const [slot,item='']=parseAction(k)
      if(!Object.hasOwn(equipSlots,slot)||!equip(s,slot,item==='none'?'':item))break
      commit();show('pets','gear',false)
      play('love');world.celebrate();break
    }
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
          const drop=rollCraftDrop(s,'harvest')
          notifyChanged(names[plot.kind]+' +'+(act==='harvest'?3:2)+dropNote(drop),plot.kind,'collect',
            '收获啦，'+(drop?'还找到一张'+names[drop.item]+'！':'')+'可以去喂伙伴了。')
          burst(plot.kind,8)
          if(drop)burst(drop.item,5)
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
    case 'wildPk':
      if(page||!wildEncounter)break
      brawlWild=wildEncounter.wild;brawlBattle=null;brawlFinished=null;brawlLast=null;brawlBusy=false;brawlDexBack=''
      brawlQuiz=null;brawlHintUsed=false;brawlDuel?.stop();brawlDuel=null;stopBrawlTicker()
      brawlAlly=defaultAlly(s)
      brawlFresh=true
      endWild(Date.now(),false)
      show('brawl','pick');play('brawlOpen')
      break
    case 'brawlPick':{
      if(page!=='brawl'||sub!=='pick')break
      const a=allyStats(s,k)
      if(!a)break
      brawlAlly=a.id
      show('brawl','pick',false)
      say(a.name+'，体力 '+a.hp+'，攻击 '+a.atk+'，速度 '+a.spd+'。')
      break
    }
    case 'brawlStart':{
      if(page!=='brawl'||sub!=='pick'||!brawlWild||brawlBattle)break
      const ally=allyStats(s,brawlAlly)||allyStats(s,defaultAlly(s))
      if(!ally)break
      brawlAlly=ally.id
      brawlBattle=createBattle(ally,brawlWild)
      brawlLast=null;brawlFinished=null;brawlBusy=false;brawlHintUsed=false
      brawlDuel?.stop();brawlDuel=null;stopBrawlTicker()
      play('brawlOpen');beginBrawlRound()
      break
    }
    case 'brawlAnswer':{
      if(page!=='brawl'||sub!=='fight'||!brawlQuiz||!brawlDuel||brawlBusy)break
      if(!brawlBattle||brawlBattle.over)break
      if(brawlDuel.remaining()<=0){settleBrawl('timeout');break}
      const idx=Number(k),q=brawlQuiz.question
      if(!q||!Number.isInteger(idx)||q.options[idx]===undefined||brawlQuiz.elim.includes(idx))break
      const right=q.options[idx]===q.answer
      // The verdict is drawn from state on the settle render, so the mark survives
      // the panel repaint instead of being wiped by it.
      brawlQuiz.picked=idx
      play(right?'correct':'retry')
      settleBrawl(right?'correct':'wrong')
      break
    }
    case 'brawlHint':{
      // One lifeline per duel, not per round: it replaces the old defend option, and
      // refilling it every round would make stalling for time the better play.
      if(page!=='brawl'||sub!=='fight'||!brawlQuiz||!brawlDuel||brawlBusy||brawlHintUsed)break
      const q=brawlQuiz.question
      const wrong=q.options.map((n,i)=>n===q.answer?-1:i).filter(i=>i>=0)[0]
      brawlQuiz.elim=wrong===undefined?[]:[wrong]
      brawlQuiz.hintUsed=brawlHintUsed=true
      show('brawl','fight',false)
      play('collect')
      say('去掉一个不对的，再想一想！')
      break
    }
    case 'brawlDone':
      if(page!=='brawl')break
      show()
      break
    case 'brawlDex':
      if(page==='brawl')brawlDexBack='brawl'
      else if(page==='guide')brawlDexBack='guide'
      else break
      show('brawl','dex')
      break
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
  // Fullness is settled on the same beat as the mood clock: real time always
  // starves the partners, and the partner being played with pays the extra
  // play-time cost. The play budget is handed over once and then reset, so a
  // single millisecond is never billed twice.
  if(!opening&&loaded){
    const lost=drainFullness(s,now,playMs)
    playMs=0
    if(lost>0){save();redraw()}
  }
  if(wildEncounter&&now>=wildEncounter.expiresAt)endWild(now)
  rollStarBankDay()
  updateLight()
  diving?.tick()
  checkMoods()
  if(!opening&&loaded&&(s.daily.date!==today()||!s.daily.login)){
    syncBalloons(s)
    world.setClownBalloons(remainingBalloons(s))
    if(page==='trail'&&s.blessing.date!==today())show()
    claimLogin()
    kingdomVisit?.newDay()
    if(page==='pets'&&s.active==='unicorn'&&!playingWith)show(page,sub,false)
    if(page==='fishing')q=question(s)
    mini?.refreshHint()
    if(page==='balloon'){balloonPick='';show('balloon','',false)}
    if(!playingWith&&['math','fishing','cropQuiz','settings','garden','shop','friends','store','rewards','mushrooms','mushroomResult','paperShelf','paperFold','paperFriends','paperShop','deep','brawl'].includes(page))show(page,sub,false)
  }
  if(!opening&&loaded)updatePot(now)
  // The ride peek parks a fat golden pill at the bottom edge while the girl
  // strolls close to the balloon seller.
  if(!opening&&loaded&&!page&&!sleeping&&world){
    const pk=action.querySelector('.ride-peek')
    const near=world.balloonNear()
    if(near&&!pk)action.insertAdjacentHTML('beforeend','<div class="ride-peek">'+button('balloonRideNpc',i('hotair')+'乘坐热气球','ride-go','乘坐热气球')+'</div>')
    else if(!near&&pk)pk.remove()
  }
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
  taskLock=onboardingRequired?null:readStoredTaskLock()
  if(onboardingRequired){try{localStorage.removeItem(taskLockKey)}catch{}}
  paint(welcome,titleScreen(s.profile))
  welcome.classList.toggle('quiet',!s.sound)
  const onReady=()=>welcome.classList.add('ready')
  world=makeWorld({canvas:$('#scene'),onTap,onMove,onReady})
  world.setNight(night,true)
  world.setTheme(s.theme)
  rememberLevel();redraw()
  configureAudio({sound:s.sound,music:s.music})
  playLimit.pause()
  if(location.hash==='#parent')family.open()
  // Create or resume Web Audio within a user gesture, especially on iOS.
  document.addEventListener('pointerdown',wakeAudio,{passive:true})
  document.addEventListener('touchstart',wakeAudio,{passive:true})
  document.addEventListener('keydown',wakeAudio)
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
    if(!page&&btn?.matches('.gather-tree,.green-door,.front-door[data-act="door:paper"]')){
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
    if(document.hidden){heartCue?.pause(performance.now());gestures.cancel();nightSignal();brawlDuel?.setPaused(true)}
    else{
      heartCue?.resume(performance.now());tick()
      // Hold the clock for one more frame after the tab comes back: that first frame
      // is where the whole hidden gap would otherwise be billed to the child.
      if(brawlDuel)requestAnimationFrame(()=>brawlDuel?.setPaused(false))
    }
  })
  document.addEventListener('keydown',e=>{
    if(locked||document.querySelector('dialog[open]'))return
    if(e.key==='Escape')run('exit')
    else if(e.key==='Enter'&&page==='rename')run('saveName')
  })
  window.addEventListener('resize',()=>{if(page==='ocean')alignOcean(action,oceanSpots(innerWidth,innerHeight));if(page==='deep')alignDeep(action,deepSpots(innerWidth,innerHeight))})
  if(taskLock&&taskLockIsValid()&&!onboardingRequired&&s.profile&&!playLimit.snapshot().locked){
    playLimit.hold('task')
    enterIsland()
    if(opening)playLimit.release('task')
    else show('taskLock',taskLock.taskId)
  }
  setInterval(tick,520)
  requestAnimationFrame(()=>requestAnimationFrame(()=>$('#splash').remove()))
}
try{start()}catch(err){
  console.error(err)
  $('#splash span').textContent='小岛未能加载，请使用支持 WebGL 2 的新版浏览器'
}
