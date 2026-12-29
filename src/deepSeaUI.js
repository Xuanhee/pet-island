// The deep trench picture-book dive: pick a sea friend swimming in the scene,
// read its two-page storybook spread, answer one story question, then catch it
// and read the science fact. The dex lives inside the same screen so the dive
// never interrupts. Nothing here decides what is true about progress —
// deepSea.js does.
import {i,ib,big,button} from './views.js'
import {say,play} from './sound.js'
import {
  deepCreatures,creatureOf,deepLimit,deepLeft,deepSpawns,makeDeepQuestion,answerDeep,
  deepSpots,deepStreakStep
} from './deepSea.js'

const letters=['A','B','C']
const stars=n=>'<span class="deep-stars" aria-hidden="true">'+'★'.repeat(n)+'</span>'
const caughtList=s=>Array.isArray(s?.deep?.caught)?s.deep.caught:[]

// The three animal pills sit over the three 3D animals drawn by deepSeaWorld;
// deepSpots is the shared source of truth for where those animals drift.
export function alignDeep(action,spots){
  action.querySelectorAll('.deep-creature').forEach((el,k)=>{
    const spot=spots[k]
    if(!spot)return
    el.style.left=spot[0]+'%'
    el.style.top=spot[1]+'%'
  })
}

export function deepDexView(s,picked=''){
  const caught=caughtList(s)
  const found=deepCreatures.filter(c=>caught.includes(c.id))
  const best=Number.isInteger(s?.deep?.best)?s.deep.best:0
  const card=c=>{
    if(!caught.includes(c.id))return '<div class="deep-dex-card locked" role="img" aria-label="还没遇见的海洋动物">'+
      '<span class="deep-dex-q" aria-hidden="true">?</span><strong>？？？</strong>'+stars(c.stars)+'</div>'
    return button('deepCard:'+c.id,i(c.icon)+'<strong>'+c.name+'</strong>'+stars(c.stars),
      'deep-dex-card found'+(picked===c.id?' chosen':''),c.name+'，'+c.stars+'星，听它的科普小知识')
  }
  const pick=found.find(c=>c.id===picked)
  const detail=pick
    ?'<div class="deep-dex-detail"><span class="deep-dex-detail-art">'+i(pick.icon)+'</span>'+
      '<div><b>'+pick.name+stars(pick.stars)+'</b><p>'+pick.story.join('')+'</p>'+
      '<p class="deep-fact">'+pick.fact+'</p></div></div>'
    :'<div class="deep-dex-detail empty">点一只认识的小动物，听它的科普小知识吧！</div>'
  const all=found.length===deepCreatures.length?'<span class="deep-dex-all">'+i('check')+'全部集齐啦</span>':''
  return '<section class="deep-dex" role="dialog" aria-modal="true" aria-label="海洋图鉴">'+
    '<header>'+ib('deepDexBack','back','返回深海')+'<b class="deep-title">'+i('book')+'海洋图鉴</b>'+
    ib('say','speak','读给我听','listen')+'</header>'+
    '<div class="deep-dex-top"><span>'+i('book')+'已认识 <b>'+found.length+'</b> / '+deepCreatures.length+' 种</span>'+
    '<span>'+i('star')+'最高连对 <b>'+best+'</b> 题</span>'+all+'</div>'+
    '<div class="deep-dex-grid">'+deepCreatures.map(card).join('')+'</div>'+detail+
    '<p class="deep-dex-tip">答对问题就能点亮图鉴。再次遇见老朋友，也能听它的故事。</p>'+
    '</section>'
}

export function startDeep(host,s,hooks={}){
  const {commit=()=>{},burst=()=>{},onSpawn=()=>{},speak=true}=hooks
  // stage: pick -> book -> quiz -> result -> pick | done, plus a dex overlay.
  let stage='pick'
  let back='pick',backRead=''
  let spawns=[]
  let picked='',q=null,tried=[],res=null
  let dexPick=''
  let read=''
  const left=()=>deepLeft(s)
  const streak=()=>Number.isInteger(s.deep?.streak)?s.deep.streak:0

  const doneRead=()=>'今天已经潜满 '+deepLimit+' 次啦，明天再来找海洋朋友玩吧！'
  const pickRead=()=>'深海里有 '+spawns.length+' 只海洋朋友在等你！点一点它们，翻开绘本认识一下吧！'
  const bookRead=()=>{
    const c=creatureOf(picked)
    return c?'《'+c.name+'》的绘本。'+c.story.join(''):''
  }
  const quizRead=()=>{
    const c=creatureOf(picked)
    return c&&q?c.ask+' 选一选：'+q.options.join('，')+'。':''
  }
  const resultSpeech=(c,out)=>{
    const parts=[out.isNew?'答对啦！'+c.name+'游进了你的海洋图鉴！':'答对啦！老朋友的'+c.name+'又来拜访你啦！']
    if(out.milestone)parts.push('你已经连续答对 '+out.streak+' 题啦！')
    if(out.completed)parts.push('哇，'+deepCreatures.length+' 种海洋动物全部集齐啦！')
    parts.push(c.fact)
    return parts.join('')
  }

  function showStage(){
    if(stage==='book')play('open')
    if(stage==='result'){play('correct');burst('star',17)}
    if(speak&&read)say(read)
    paint()
  }

  function openBook(id){
    const c=creatureOf(id)
    if(!c)return
    picked=id;q=null;tried=[];res=null
    stage='book'
    read=bookRead()
    showStage()
  }

  function openQuiz(){
    if(!creatureOf(picked))return
    if(!q)q=makeDeepQuestion(picked)
    stage='quiz'
    read=quizRead()
    if(speak&&read)say(read)
    paint()
  }

  function pickAnswer(j){
    const c=creatureOf(picked)
    if(!c||!q||stage!=='quiz'||tried.includes(j))return
    const out=answerDeep(s,q,j)
    if(!out)return
    if(out.full){
      nextRound()
      return
    }
    if(!out.correct){
      tried.push(j)
      play('retry')
      read='哎呀，差一点点！再想一想，绘本里藏着答案哦！'
      commit()
      if(speak)say(read)
      paint()
      return
    }
    res=out
    commit()
    stage='result'
    read=resultSpeech(c,out)
    showStage()
  }

  function deal(){
    spawns=left()>0?deepSpawns(s.deep):[]
    onSpawn(spawns)
  }

  function nextRound(){
    picked='';q=null;tried=[];res=null
    if(left()<=0){
      spawns=[];onSpawn([]);stage='done';read=doneRead()
    }else{
      deal();stage='pick';read=pickRead()
    }
    if(speak&&read)say(read)
    paint()
  }

  function openDex(){
    if(stage!=='dex'){back=stage;backRead=read}
    stage='dex';dexPick=''
    read='海洋图鉴。已经认识了 '+caughtList(s).length+' 种海洋动物。点一只小动物，听它的科普小知识！'
    if(speak)say(read)
    paint()
  }

  function closeDex(){
    if(stage!=='dex')return
    stage=back;read=backRead;dexPick=''
    if(speak&&read)say(read)
    paint()
  }

  function selectDexCard(id){
    const c=creatureOf(id)
    if(stage!=='dex'||!c||!caughtList(s).includes(id))return
    dexPick=id
    read=c.name+'。'+c.story.join('')+c.fact
    play('bubble')
    if(speak)say(read)
    paint()
  }

  function paintPick(){
    const known=caughtList(s).length
    const pills=spawns.map((id,k)=>{
      const c=creatureOf(id)
      if(!c)return ''
      return button('deepPick:'+k,
        '<span style="animation-delay:-'+(k*.62).toFixed(2)+'s">'+i(c.icon)+'<b>'+c.name+'</b>'+stars(c.stars)+'</span>',
        'deep-creature','去看看'+c.name+'，'+c.stars+'星')
    }).join('')
    return '<div class="ocean-header deep-header"><h2>'+i('whale')+'深海秘境</h2><div class="tools">'+
      ib('say','speak','读给我听','listen')+big('exit','outside','回小岛','small')+'</div></div>'+
      pills+
      '<div class="deep-bottom"><div class="deep-status">'+
      '<span>'+i('bubbles')+'今日还能潜 <b>'+left()+'</b> / '+deepLimit+' 次</span>'+
      '<span>'+i('star')+'连对 <b>'+streak()+'</b> 题</span></div>'+
      button('deepDex',i('book')+'<span>海洋图鉴</span><b>'+known+' / '+deepCreatures.length+'</b>','deep-dexbtn','打开海洋图鉴')+
      '</div>'
  }

  function paintBook(){
    const c=creatureOf(picked)
    if(!c)return ''
    return '<section class="deep-sheet deep-book" role="dialog" aria-modal="true" aria-label="'+c.name+'的绘本">'+
      '<header>'+ib('deepBack','back','返回深海')+'<b class="deep-title">'+i('book')+'绘本 · '+c.name+'</b>'+
      ib('say','speak','再听一遍','listen')+'</header>'+
      '<div class="deep-book-pages">'+
      '<div class="deep-book-art">'+i(c.icon)+'</div>'+
      '<div class="deep-book-lines">'+
      '<p class="deep-book-line" data-page="1">'+c.story[0]+'</p>'+
      '<p class="deep-book-line" data-page="2">'+c.story[1]+'</p>'+
      '<span class="deep-book-name">'+c.name+stars(c.stars)+'</span>'+
      '</div></div>'+
      '<p class="deep-rule-tip">'+i('star')+'读完绘本再答题，答对就能把'+c.name+'请进图鉴哦！</p>'+
      '<div class="deep-actions">'+big('deepGoQuiz','check','读懂了，来答题','gold')+'</div>'+
      '</section>'
  }

  function paintQuiz(){
    const c=creatureOf(picked)
    if(!c||!q)return ''
    const options=q.options.map((text,j)=>{
      const wrong=tried.includes(j)
      return button('deepAns:'+j,
        '<span class="deep-opt-letter">'+letters[j]+'</span><span class="deep-opt-text">'+text+'</span>',
        'deep-option'+(wrong?' oops':''),'选项'+letters[j]+'，'+text,wrong)
    }).join('')
    const tip=tried.length
      ?'<p class="deep-quiz-tip">'+i('speak')+'再想一想，答案藏在绘本里！点左上角的绘本可以再看一遍。</p>'
      :'<p class="deep-quiz-tip">'+i('star')+'挑战连续答对 '+deepStreakStep+' 题！答错可以再选，但连对会重新数哦。</p>'
    return '<section class="deep-sheet deep-quiz" role="dialog" aria-modal="true" aria-label="科普小问答">'+
      '<header>'+ib('deepBack','back','再看绘本')+'<b class="deep-title">'+i('star')+'科普小问答</b>'+
      ib('say','speak','再听一遍','listen')+'</header>'+
      '<div class="deep-quiz-top"><span class="deep-quiz-art">'+i(c.icon)+'</span>'+
      '<h3 class="deep-ask">'+q.ask+'</h3></div>'+
      '<div class="deep-options">'+options+'</div>'+tip+
      '</section>'
  }

  function paintResult(){
    const c=creatureOf(res?.id||picked)
    if(!c||!res)return ''
    const badge=res.isNew?'<span class="deep-new">'+i('star')+'新朋友</span>':'<span class="deep-old">老朋友</span>'
    const bonus=res.completed?'<span class="deep-bonus all">'+i('gift')+'集齐 '+deepCreatures.length+' 种</span>':''
    const last=res.left<=0
    const tip=last
      ?'<p class="deep-result-tip">'+i('bubbles')+'今天的下潜次数用完啦，明天再来吧！</p>'
      :'<p class="deep-result-tip">'+i('heart')+(res.isNew?c.name+'已经住进你的海洋图鉴啦！':'老朋友'+c.name+'又来找你玩啦！')+'</p>'
    const actions=last
      ?big('deepDex','book','看海洋图鉴','small')+big('exit','outside','回小岛','gold')
      :big('deepDex','book','看海洋图鉴','small')+big('deepNext','whale','继续下潜','gold')
    return '<section class="deep-sheet deep-result" role="dialog" aria-modal="true" aria-label="抓到'+c.name+'啦">'+
      '<header><b class="deep-title">'+i('check')+'答对啦，抓到'+c.name+'！</b>'+
      '<div class="tools">'+ib('say','speak','再听一遍','listen')+ib('exit','close','回小岛','close')+'</div></header>'+
      '<div class="deep-result-head">'+
      '<span class="deep-result-art">'+i(c.icon)+'</span>'+
      '<div class="deep-result-name"><h3>'+c.name+stars(c.stars)+badge+'</h3>'+
      '<div class="deep-rewards">'+
      '<span class="deep-coin">'+i('coin')+(res.coins?'+'+res.coins+' 金币':'小游戏金币已领完')+'</span>'+bonus+
      (res.streak>1?'<span class="deep-left">'+i('star')+'连对 '+res.streak+' 题</span>':'')+
      (last?'':'<span class="deep-left">'+i('bubbles')+'今日还剩 '+res.left+' 次</span>')+
      '</div></div></div>'+
      '<div class="deep-fact-card"><b>'+i('speak')+'科普小知识</b><p>'+c.fact+'</p></div>'+
      tip+'<div class="deep-actions">'+actions+'</div>'+
      '</section>'
  }

  function paintDone(){
    return '<section class="deep-sheet deep-done" role="dialog" aria-modal="true" aria-label="今天的下潜结束啦">'+
      '<header>'+ib('exit','back','回小岛')+'<b class="deep-title">'+i('bubbles')+'今天的下潜结束啦</b>'+
      ib('say','speak','再听一遍','listen')+'</header>'+
      '<div class="deep-done-art">'+i('whale')+'</div>'+
      '<p class="deep-done-text">今天已经潜满 '+deepLimit+' 次啦！<br>明天再来找海洋朋友玩吧！</p>'+
      '<div class="deep-actions">'+big('deepDex','book','看海洋图鉴','small')+big('exit','outside','回小岛','gold')+'</div>'+
      '</section>'
  }

  function paint(){
    let html=''
    if(stage==='dex')html=deepDexView(s,dexPick)
    else if(stage==='pick')html=paintPick()
    else if(stage==='book')html=paintBook()
    else if(stage==='quiz')html=paintQuiz()
    else if(stage==='result')html=paintResult()
    else html=paintDone()
    host.innerHTML=html
    if(stage==='pick')alignDeep(host,deepSpots(innerWidth,innerHeight))
  }

  function handle(act,k){
    if(act==='say'){say(read);return}
    if(stage==='dex'){
      if(act==='deepDexBack')closeDex()
      else if(act==='deepCard')selectDexCard(k)
      return
    }
    if(act==='deepDex'){openDex();return}
    if(stage==='pick'){
      if(act==='deepPick'&&left()>0){
        const id=spawns[Number(k)]
        if(id)openBook(id)
      }
      return
    }
    if(stage==='book'){
      if(act==='deepBack'){
        stage='pick';read=pickRead()
        if(speak)say(read)
        paint()
      }else if(act==='deepGoQuiz')openQuiz()
      return
    }
    if(stage==='quiz'){
      if(act==='deepBack'){
        stage='book';read=bookRead()
        if(speak&&read)say(read)
        paint()
      }else if(act==='deepAns')pickAnswer(Number(k))
      return
    }
    if(stage==='result'&&act==='deepNext')nextRound()
  }

  if(left()<=0){
    spawns=[];onSpawn([]);stage='done';read=doneRead()
  }else{
    deal();stage='pick';read=pickRead()
  }
  paint()
  if(speak&&read)say(read)
  return handle
}
