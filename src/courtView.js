import {i,ib,button,big} from './views.js'
import {court} from './realm.js'
import {unicornCost,today,queenProgress,solveQueenQuestion,redeemUnicorn,hasPearl} from './game.js'
import {lessonIntro,lessons,pearlBar} from './fairyLessons.js'
import {play,say,hush} from './sound.js'
import {askFirst} from './confirm.js'
import {startQueenQuiz} from './queenQuiz.js'
import faces from './court.webp?inline'

const face=n=>'<span class="court-face" style="background-position:'+n%3*50+'% '+Math.floor(n/3)*50+'%"></span>'
const closeButton=()=>ib('closeCourt','close','关闭','court-close')
const tint=f=>'#'+f.color.toString(16).padStart(6,'0')
// Portrait centres on the 1000 × 760 illustrated map, in court order.
const stops=[[180,560],[130,330],[392,433],[340,185],[660,185],[870,330],[820,560],[608,433]]
function map(s){
  const icons=court.map((f,n)=>{
    const [x,y]=stops[n]
    return '<div class="court-stop" style="left:'+x/10+'%;top:'+y/7.6+'%;--hue:'+tint(f)+'">'+
      button('meet:'+n,face(n)+'<b>'+f.name+'</b>'+(hasPearl(s,n)?'<span class="fairy-medal">'+i('check')+'</span>':''),
        'court-pin','找'+f.name+' · '+f.place)+'</div>'
  }).join('')
  return '<section class="court-atlas">'+closeButton()+'<h2>七色精灵地图</h2>'+icons+pearlBar(s)+'</section>'
}

function royalAudience(s,prize){
  const {relics}=s.kingdom
  const owned=!!s.friends.unicorn,progress=queenProgress(s)
  const start=progress===3?button('queenTest',i('check')+'今天已完成','big small royal-finished','',true):
    big('queenTest','book',(progress?'接着答':'答语文题')+'　'+progress+'/3','small')
  const exchange=button('redeemUnicorn',i('unicorn')+(owned?'已成为伙伴':'兑换独角兽'),'big small gold','',owned||relics<unicornCost)
  const count=i('relic')+'<strong>'+relics+(owned?'':' / '+unicornCost)+'</strong>'
  const reminder=!owned&&relics>=unicornCost?'秘宝集齐啦，带彩虹回家吧！':
    progress===3?'明天再来找我吧！':'每天一轮，答对 3 题得 1 个秘宝'
  return '<section class="royal-panel">'+closeButton()+
    '<h2>'+(prize?'精灵秘宝 +1':'精灵女王')+'</h2>'+
    '<div class="royal-pair">'+face(7)+'<div class="royal-center">'+i('relic')+'<b>精灵秘宝</b></div>'+face(8)+'</div>'+
    '<div class="royal-count">'+count+'<span class="royal-meter"><span style="width:'+Math.min(100,relics/unicornCost*100)+'%"></span></span></div>'+
    '<p>'+reminder+'</p>'+
    '<div class="royal-actions">'+start+exchange+'</div></section>'
}

// An encounter only decorates the current scene. No off-screen timers or currencies.
function spell(action,n){
  const f=court[n]
  const effect=document.createElement('div')
  effect.className='realm-spell spell-'+n
  const symbol=n===1?'♫':n===5?'❄':i(n===4?'bubbles':f.icon)
  for(let j=0;j<24;j++){
    const item=document.createElement('span')
    item.innerHTML=symbol
    item.style.cssText='left:'+((j*43)%101)+'%;animation-delay:'+j*.076+'s;--slide:'+(Math.sin(j*1.7)*9)+'vw;font-size:'+(18+j%4*5)+'px'
    effect.append(item)
  }
  action.append(effect)
  setTimeout(()=>effect.remove(),5200)
  play(['love','flutter','','grow','bubble','collect','correct'][n])
}

export function courtView({action,askBox,s,room,commit,burst,message,refresh,enterPalace,withUnicorn,inside,updateBlooms}){
  let layer=null,quiz=null,current=-1
  const school=lessons({s,askBox,commit,burst,show,face,updateBlooms,back(id){close();greet(id)}})
  function close(){
    school.dispose()
    quiz?.()
    quiz=null
    layer?.remove()
    layer=null
    current=-1
    hush()
  }
  function show(html){
    close()
    room.cancel?.()
    layer=document.createElement('div')
    layer.className='court-shade'
    layer.style.setProperty('--portraits','url('+faces+')')
    layer.innerHTML=html
    layer.onclick=e=>{if(e.target===layer&&!quiz&&!school.active())close()}
    action.append(layer)
    return layer
  }
  function audience(prize=false){
    show(royalAudience(s,prize))
    current=7
  }
  function greet(n,chapter){
    if(layer)return
    if(n===7){audience();return}
    const f=court[n]
    if(n!==2||inside){
      show(lessonIntro(s,n,face(n),closeButton(),chapter))
    }else show('<section class="fairy-hello" style="--hue:'+tint(f)+'">'+closeButton()+face(n)+
      '<div><h2>'+f.name+'<span>'+f.place+'</span></h2><p>'+f.line+'</p>'+
      big('castSpell',f.icon,f.spell,'small gold')+'</div></section>')
    current=n
    play('bubble')
  }
  function begin(){
    const day=today()
    const start=queenProgress(s)
    if(start>=3)return audience()
    show('')
    layer.classList.add('royal-quiz')
    quiz=startQueenQuiz(layer,day,start,index=>{
      if(!solveQueenQuestion(s,day,index)){
        message('新的一天啦，重新找女王吧！','queen')
        return false
      }
      commit()
      if(index===2){
        refresh()
        audience(true)
        play('correct')
        burst('relic',16)
        say('真棒，过关啦！')
      }
      return true
    },()=>audience())
  }
  function handle(act,k){
    if(quiz)return true
    if(school.handle(act,k,current))return true
    if(act==='closeCourt'||act==='exit'&&layer){close();return true}
    if(inside)return !!layer
    if(act==='fairyMap'){show(map(s));return true}
    if(act==='meet'&&court[Number(k)]){
      close()
      room.visit(Number(k))
      return true
    }
    if(!layer)return false
    if(act==='castSpell'&&current>=0&&current<7){
      const n=current
      close()
      if(n===2)enterPalace()
      else spell(action,n)
    }
    if(current===7){
      if(act==='queenTest'&&queenProgress(s)<3)
        askFirst(askBox,['book','回答女王的 3 道题？','要开始答题吗？','开始'],begin)
      if(act==='redeemUnicorn'&&!s.friends.unicorn&&s.kingdom.relics>=unicornCost){
        askFirst(askBox,['unicorn',unicornCost+' 个秘宝换彩虹独角兽？','点喜欢的伙伴，带它回家吧。','确认兑换'],()=>{
          if(!redeemUnicorn(s))return
          close()
          commit()
          withUnicorn()
          play('correct')
          burst('relic',17)
          message('彩虹独角兽来啦！','unicorn',3700,'你好呀，小伙伴')
        })
      }
    }
    return true
  }
  return {greet,handle,dispose:close,newDay(){if(current===7)audience()}}
}
