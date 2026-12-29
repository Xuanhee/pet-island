import {i,button,big,ib} from './views.js'
import {court} from './realm.js'
import {lessonMask,pearlCount,finishLesson,hasPearl,lessonCount,bloomChapters} from './game.js'
import {say,play,listenForChimes,windChime,hush,configureAudio,afterSpeech} from './sound.js'
import {askFirst} from './confirm.js'
import {startWords,wordTitles} from './fairyWords.js'
import {startNature,natureTitles} from './fairyNature.js'
import {startLogic,logicTitles} from './fairyLogic.js'
import {startBloomPuzzle,bloomTitles} from './bloomPuzzle.js'

const books=[
  ['拼音花园',wordTitles[0],'bunny fox book rice cat dog apple bunny berry flower','读对拼音，让玫瑰开花吧！',startWords],
  ['风铃交响曲',logicTitles[1],'bell bell bell bell bell bell bell bell bell bell','听听风铃，跟着亮光敲吧！',startLogic],
  ['星花乘法',bloomTitles,'star flower star flower flower star star flower flower star','先数星星，再学乘法。',startBloomPuzzle],
  ['精灵植物园',natureTitles[3],'seed flower bunny house paw berry leaf flower seed leaf','我是绿树叶的姐姐，来种草莓吧！',startNature],
  ['魔法泡泡',natureTitles[4],'bubbles bubbles fish cat bubbles star bubbles bunny fox duck','点点泡泡，和好朋友分享吧！',startNature],
  ['冰晶迷宫',logicTitles[5],'bunny diamond bunny diamond portal bunny diamond portal diamond bunny','转动冰块，帮小兔回城堡！',startLogic],
  ['月光诗会',wordTitles[6],'moon leaf islands flower book moon book star book moon','听听古诗，找找诗里的画。',startWords]
].map(([name,levels,icons,line,start])=>({name,levels,icons:icons.split(' '),line,start}))

const palettes=[
  ['#ee577b','#983350','#ffdfed'],['#f3932f','#984418','#ffefc5'],['#f5b830','#9d5921','#fff7bb'],
  ['#61bb69','#226648','#deffc3'],['#25c3be','#076675','#caffec'],['#639ef2','#32559a','#dcf4ff'],['#a478e1','#593489','#f4ddff']
]
const shade=id=>'--ink:'+palettes[id][1]+';--wash:'+palettes[id][2]+';--accent:'+palettes[id][0]
const stone=(id,lit)=>'<span class="fairy-orb'+(lit?' lit':'')+'" style="'+shade(id)+'" aria-hidden="true"></span>'
export function pearlBar(s){
  const count=pearlCount(s)
  return '<div class="fairy-jewels'+(count===7?' rainbow':'')+'" role="img" aria-label="精灵宝珠 '+count+' 颗，共七颗">'+
    palettes.map((_,n)=>stone(n,hasPearl(s,n))).join('')+'<b>'+count+'/7</b></div>'
}
const bell=level=>`<svg class="icon" viewBox="0 0 100 100" aria-hidden="true" stroke="#934e21" stroke-width="4" stroke-linejoin="round">
  <path d="M49 3V27M49 59V85"/><circle fill="#ffbf43" cx="49" cy="79" r="8"/>
  <path d="M14 66Q20 59 20 45C20 8 78 8 78 45Q78 59 85 66Z" fill="${['#ffca37','#fb8487','#65dacc','#82db99','#bd94ff'][level%5]}"/>
  <path d="M49 9L57 16L49 24L41 16Z M12 64Q50 58 86 64Q91 70 85 74Q49 68 13 74Q7 70 12 64Z" fill="#ffdc76"/>
  <path d="M29 45Q31 32 40 31" fill="none" stroke="white" stroke-linecap="round" stroke-width="6"/>
  <path fill="#fff69e" stroke="none" d="M56 32L60 41L70 44L60 47L56 57L52 47L43 44L52 41Z"/>
</svg>`
const art=(key,k)=>key==='bell'?bell(k):i(key)
export function lessonIntro(s,id,portrait,closeButton,chapter){
  const f=court[id],book=books[id],mask=lessonMask(s,id),pearl=hasPearl(s,id)
  const passed=n=>!!(mask&(1<<n)),order=book.levels.map((_,i)=>i)
  const focus=bloomChapters[chapter]
  const suggested=focus?.find(n=>!passed(n))??order.find(n=>!passed(n))
  const steps=book.levels.map((title,n)=>{
    const done=passed(n),highlight=n===suggested
    const group=id===2?' bloom-choice-'+bloomChapters.findIndex(g=>g.includes(n)):''
    return button('chooseLesson:'+n,
      '<span>'+art(book.icons[n],n)+'<b>'+(n+1)+'</b></span><strong>'+title+'</strong>'+(done?i('check'):''),
      'lesson-step'+group+(done?' passed':highlight?' next':''),
      '第 '+(n+1)+' 关，'+title+(done?'，已通过，可以重玩':highlight?'，推荐':''))
  }).join('')
  return '<section class="fairy-hello lesson-intro" style="'+shade(id)+'">'+closeButton+
    '<div class="lesson-sky">'+portrait+'<div><h2>'+book.name+'</h2><b>'+f.name+' · '+f.place+'</b><p>'+book.line+'</p></div></div>'+
    '<div class="lesson-path">'+steps+'</div>'+
    '<div class="lesson-invite"><span>'+stone(id,pearl)+'<b>'+order.filter(passed).length+' / '+lessonCount+'</b>'+(pearl?'宝珠已收好':'全过得宝珠')+'</span>'+
    (id===2?big('closeCourt','back','回城堡','small'):big('castSpell',f.icon,f.spell,'small'))+'</div></section>'
}
function lightbulb(){
  return '<svg class="icon" viewBox="0 0 100 100" aria-hidden="true" fill="#ffdc55" stroke="#ae612a" stroke-width="6" stroke-linecap="round"><path d="M34 75Q34 65 26 56A30 30 0 1 1 74 56Q66 65 66 75Z"/><path d="M35 78H65V86Q50 100 35 86Z" fill="#81e2d3"/><path d="M32 36Q34 26 42 25" stroke="white" fill="none"/><path d="M5 34H9M90 34H95M16 5L21 10M79 10L84 5" stroke="#ffad19"/></svg>'
}
function frame(id,level,portrait){
  const {name,levels}=books[id]
  return '<section class="lesson-frame" style="'+shade(id)+'" role="dialog" aria-label="'+name+'">'+
    '<div class="lesson-toolbar">'+ib('lessonBack','back','返回关卡')+
    '<div class="lesson-heading">'+portrait+'<div><b>'+name+'</b><small>第 '+(level+1)+' 关　'+levels[level]+'</small></div></div>'+
    '<div>'+ib('lessonListen','speak',id===1?'再听一遍风铃':'再听一遍')+
    button('lessonHint',lightbulb()+'<span>提示</span>','lesson-tip','提示')+'</div></div>'+
    '<div class="lesson-work"></div></section>'
}

// Lives only for the duration of one encounter. Closing a lesson invalidates
// the old callback before releasing the board, speech and music controls.
export function lessons({s,askBox,commit,burst,show,back,face,updateBlooms}){
  let running=null
  function dispose(){
    const last=running
    running=null
    if(!last)return
    last.cancelWait?.()
    last.board?.dispose()
    if(last.id===1)listenForChimes(false)
    hush()
  }
  function choose(id,level){
    const book=books[id]
    if(!book?.start||!Number.isInteger(level)||level<0||level>=lessonCount||askBox.open)return
    const replay=lessonMask(s,id)&(1<<level)
    askFirst(askBox,[court[id].icon,'第 '+(level+1)+' 关 · '+book.levels[level],'要开始这一关吗？',replay?'再玩一次':'开始'],()=>start(id,level))
  }
  function start(id,level){
    const layer=show(frame(id,level,face(id)))
    layer.classList.add('lesson-scene','lesson-id-'+id)
    const host=layer.querySelector('.lesson-work')
    const session={id,level}
    running=session
    if(id===1)listenForChimes(true)
    const active=()=>session===running&&!session.won
    session.board=books[id].start(host,{
      id,level,win(){if(active())win(session)},
      play(name){if(active())play(name)},
      speak(text){if(active())say(text)},
      afterSpeech(fn){
        if(active())session.cancelWait=afterSpeech(()=>{if(active())fn()})
      },
      tone(hz,seconds){if(active())windChime(hz,seconds)}
    })
  }
  function win(session){
    const {id,level}=session
    const hadPearl=hasPearl(s,id)
    const fresh=finishLesson(s,id,level)
    session.won=true
    if(id===2&&fresh)updateBlooms()
    const mask=lessonMask(s,id),newPearl=fresh&&!hadPearl&&hasPearl(s,id)
    const order=books[id].levels.map((_,i)=>i)
    const next=order.map(d=>(level+1+d)%lessonCount).find(n=>!(mask&(1<<n)))
    const title=newPearl?(pearlCount(s)===7?'七色宝珠集齐啦！':'得到'+court[id].name+'的宝珠！'):'第 '+(level+1)+' 关通过啦！'
    show('<section class="lesson-finish" style="'+shade(id)+'">'+
      '<div>'+face(id)+(newPearl?stone(id,true):i('star'))+'</div><h2>'+title+'</h2>'+
      (newPearl?pearlBar(s):'<div class="lesson-earned">'+order.map(n=>'<b class="'+(mask&(1<<n)?'done':'')+'">'+i('star')+'</b>').join('')+'</div>')+
      '<div class="lesson-actions">'+big('lessonBack','back','选关','small')+
      (next===undefined?big('closeCourt','check',id===2?'回城堡':'回到王国','small gold'):big('chooseLesson:'+next,'star','第 '+(next+1)+' 关','small gold'))+
      '</div></section>')
    running={id,level,won:true}
    if(fresh)commit()
    play(newPearl?'wish':'correct')
    burst(newPearl?'diamond':'star',newPearl?22:11)
    say(newPearl?title:'真棒，过关啦！')
  }
  function handle(act,k,current){
    if(act==='chooseLesson'){
      if(!running||running.won)choose(running?.id??current,Number(k))
      return true
    }
    if(!running)return false
    if(act==='lessonBack'||act==='exit'){
      if(running.board?.complete)win(running)
      else back(running.id)
      return true
    }
    if(act==='closeCourt'&&running.won)return false
    if(act==='lessonHint')running.board?.hint()
    if(act==='lessonListen'){
      if(!s.sound){s.sound=true;configureAudio(s);commit()}
      if(running.id===1){running.cancelWait?.();hush()}
      running.board?.repeat()
    }
    return true
  }
  return {dispose,handle,active:()=>!!running}
}
