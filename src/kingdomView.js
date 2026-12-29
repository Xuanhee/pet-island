import {i,ib,button} from './views.js'
import {addXp,lightStar,bloomChapters} from './game.js'
import {play,say,hush} from './sound.js'
import {courtView} from './courtView.js'
import {court} from './realm.js'

const colors=['粉','金','蓝']
const slots=[0,1,2]
const lit=(mask,n)=>!!(mask&(1<<n))
const leaves=Array.from({length:6},(_,j)=>
  '<ellipse cx="24" cy="12" rx="8" ry="10.5" transform="rotate('+60*j+' 24 24)"/>').join('')
const flower=n=>'<svg viewBox="0 0 48 48" aria-hidden="true" class="royal-flower color-'+n+'">'+
  '<g fill="currentColor" stroke="#fff9e2" stroke-width="1.5">'+leaves+'</g>'+
  '<circle cx="24" cy="24" r="10" fill="#ffe174" stroke="#cc7938" stroke-width="2"/></svg>'

function bloomButtons(mask){
  return slots.map(n=>{
    const done=lit(mask,n),group=bloomChapters[n],range=(group[0]+1)+'–'+(group.at(-1)+1)
    return button('visitBloom:'+n,flower(n)+'<b>'+range+'</b>'+(done?i('check'):''),
      'kingdom-bloom'+(done?' grown':''),colors[n]+'色星花，第 '+range+' 关'+(done?'，再玩一次':''))
  }).join('')
}

function villageButtons(mask,relics){
  const stars=slots.map(n=>'<span class="'+(lit(mask,n)?'lit':'')+'">'+i('star')+'</span>').join('')
  const hunt=button('seekStar',stars+'<b>找星星</b>','kingdom-hunt','找星星，已找到 '+slots.filter(n=>lit(mask,n)).length+' 颗')
  const map=button('fairyMap',i('map')+'<b>精灵地图</b>','kingdom-go')
  const queen=button('meet:7',i('queen')+'<b>找女王</b><span>'+i('relic')+relics+'</span>','kingdom-go ready queen-go')
  return map+queen+(mask===7?button('meet:2',i('flower')+'星花','kingdom-go'):hunt)
}

export function startKingdom({s,action,askBox,world,section,mask,commit,save,burst,message,busy,found,enterPalace,withUnicorn}){
  const inside=section==='palace',stats=s.kingdom
  action.innerHTML='<div class="home-world kingdom-ground"></div>'+
    '<div class="ocean-header kingdom-title"><h2>'+i(inside?'flower':'portal')+(inside?'星辉城堡':'精灵王国')+'</h2>'+
    '<div class="tools">'+ib('say','speak','再听一遍')+button('exit',i('back')+(inside?'出宫':'返回'),'big small')+'</div></div>'+
    '<div class="kingdom-nav"></div><div class="kingdom-flash"></div>'
  const nav=action.querySelector('.kingdom-nav')
  const refresh=()=>{nav.innerHTML=inside?bloomButtons(stats.blooms):villageButtons(mask,stats.relics)}
  const read=()=>inside?'选一关，和伙伴一起玩吧！':'想去哪里玩？点一下就出发啦！'
  function onStar(count,index){
    if(lit(mask,index)||!lightStar(s,index))return
    mask|=1<<index
    found(mask)
    refresh()
    if(count!==3){
      play('collect')
      message('星星 '+count+' / 3','star',1300,'找到小星星啦！')
      save()
      return
    }
    play('correct')
    message('星星点亮城堡啦！','portal',2300,'三颗小星星都找到了！')
    addXp(s,10)
    commit()
    burst('star',17)
  }
  function onBloom(index){
    if(!busy()&&slots.includes(index))visitors.greet(2,index)
  }
  const ground=action.querySelector('.kingdom-ground')
  if(!inside)ground.innerHTML=court.map((f,i)=>button('meet:'+i,f.name,'fairy-tag','找'+f.name)).join('')
  const tags=ground.children
  function label(n,x,y,visible){
    const el=tags[n]
    el.hidden=!visible
    if(visible)el.style.transform='translate('+Math.round(x)+'px,'+Math.round(y)+'px) translate(-50%,0)'
  }
  const onFairy=index=>{if(!busy())visitors.greet(index)}
  const room=world.startFar(section,s,onStar,{open:stats.stars===7,mask,blooms:stats.blooms,onFairy,label,onBloom})
  const visitors=courtView({action,askBox,s,room,inside,commit,burst,message,refresh,enterPalace,withUnicorn,
    updateBlooms(){room.setMask(stats.blooms);refresh()}})
  refresh()
  say(read())
  return {
    read,newDay(){visitors.newDay()},
    handle(act,k){
      if(visitors.handle(act,k))return true
      if(act==='visitBloom'&&inside&&slots.includes(Number(k)))room.visit(Number(k))
      else return false
      return true
    },
    dispose(){
      visitors.dispose()
      hush()
    }
  }
}
