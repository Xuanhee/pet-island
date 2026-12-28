import {createShallows} from './diveScene.js'
import {airTime,netLimit,rarity,seaLife,inRange,fireNet,pullNet,diveEnd,beginDive} from './diving.js'
import {diveLine} from './diveLines.js'
import {i,button} from './views.js'
import {play,say,hush} from './sound.js'
import {askFirst} from './confirm.js'

const count=Array.from({length:netLimit},(_,n)=>'<span>'+ (n+1)+'</span>').join('')
const surface='<div class="dive-swim"><div class="dive-look"></div>'+
  '<div class="dive-air">'+i('oxygen')+'<b>05:00</b><div><span></span></div></div>'+
  '<div class="dive-bag">'+i('basket')+count+'</div>'+button('shore',i('back')+'上岸','dive-leave')+
  '<div class="dive-target" hidden></div><div class="dive-cross"></div>'+
  '<button class="dive-find" data-act="lookFish" hidden>'+i('fish')+'找鱼</button>'+
  '<div class="dive-stick" aria-label="按住摇杆游动"><span></span><b></b></div>'+
  '<div class="dive-tip" role="status"></div><div class="dive-fight" hidden><div><strong></strong><progress></progress></div>'+
  button('pull',i('goggles')+'<span>收网</span>','dive-pull')+'</div></div>'
const clamp=x=>Math.max(0,Math.min(1,x))
function controls(el,scene,aim){
  const area=el.querySelector('.dive-look'),stick=el.querySelector('.dive-stick')
  let drag,thumb
  const keys=new Set()
  function down(e){
    if(e.button!==0||el.classList.contains('casting'))return
    if(e.target===area&&!drag){
      area.setPointerCapture(e.pointerId)
      drag={x:e.clientX,y:e.clientY,id:e.pointerId,dist:0}
    }else if(e.target===stick&&thumb===undefined){
      thumb=e.pointerId;stick.setPointerCapture(thumb);move(e)
    }
  }
  function move(e){
    if(e.pointerId===thumb){
      const b=stick.getBoundingClientRect(),x=e.clientX-b.left-b.width/2,y=e.clientY-b.top-b.height/2
      const len=Math.max(b.width*.31,Math.hypot(x,y))
      scene.reset();scene.axis.x=x/len;scene.axis.y=-y/len
      stick.lastElementChild.style.translate=scene.axis.x*65+'% '+(-scene.axis.y*65)+'%'
    }
    if(drag?.id!==e.pointerId)return
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y
    drag.dist+=Math.hypot(dx,dy)
    if(drag.dist>6)scene.turn(dx,dy)
    drag.x=e.clientX;drag.y=e.clientY
  }
  function up(e){
    if(thumb===e.pointerId){
      thumb=undefined;stick.lastElementChild.style.translate=''
      scene.reset()
    }
    if(drag?.id!==e.pointerId)return
    const tap=drag.dist<10&&e.type==='pointerup'
    drag=null
    if(tap)aim(e.clientX,e.clientY)
  }
  function key(e){
    if(e.type==='keydown')keys.add(e.code)
    else keys.delete(e.code)
    if(el.classList.contains('casting')||thumb!==undefined||!['KeyW','KeyA','KeyS','KeyD','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.code))return
    const k=(a,b)=>Number(keys.has(a)||keys.has(b))
    scene.reset()
    scene.axis.x=k('KeyD','ArrowRight')-k('KeyA','ArrowLeft')
    scene.axis.y=k('KeyW','ArrowUp')-k('KeyS','ArrowDown')
  }
  function reset(){
    thumb=undefined;drag=null;keys.clear();scene.reset()
    stick.lastElementChild.style.translate=''
  }
  const events=[[el,'pointerdown',down],[el,'pointermove',move],[el,'pointerup',up],[el,'pointercancel',up],[el,'lostpointercapture',up],
    [window,'keydown',key],[window,'keyup',key],[window,'blur',reset]]
  events.forEach(([node,type,fn])=>node.addEventListener(type,fn))
  return {reset,dispose(){events.forEach(([node,type,fn])=>node.removeEventListener(type,fn))}}
}

export function explore({host,s,pet,save,finish,burst,askBox}){
  const scene=createShallows(pet)
  host.innerHTML=surface
  const el=host.firstElementChild,$=sel=>el.querySelector('.dive-'+sel)
  const air=$('air'),tag=$('target'),fight=$('fight'),notice=$('tip')
  const slots=$('bag').querySelectorAll('span')
  const start=performance.now(),wall=Date.now()
  // Count real elapsed time even when the tablet suspends animation frames.
  const now=()=>Math.max(performance.now()-start,Date.now()-wall)
  const d=beginDive(s,0)
  if(!d){scene.dispose();return null}
  save()
  let disposed=false,target=null,warned=false,expires=0,previous=-1,lastTag='',lastTap=-1,lastSeen=0
  const ctrl=controls(el,scene,aim)
  function tip(html,time=2000,voice=''){
    notice.innerHTML=html;notice.hidden=false
    expires=now()+time
    if(voice)say(voice)
  }
  tip('左边游动 · 滑动转身 · 点鱼撒网',5400,diveLine.swim)
  function aim(x,y){
    const t=now()
    if(disposed||askBox.open||d.net||diveEnd(d,t)||t<lastTap+350)return
    const b=el.getBoundingClientRect()
    const f=scene.aim((x-b.left)*el.clientWidth/b.width,(y-b.top)*el.clientHeight/b.height)
    if(!f)return
    if(f.dist>inRange[f.tier]){
      scene.approach(f);tip('游近一点，再点它！',2400,diveLine.far);return
    }
    if(!fireNet(d,f.id,f.dist,t))return
    target=f
    ctrl.reset();scene.fire()
    el.classList.add('casting');tag.hidden=notice.hidden=true
    play('bubble');hush()
  }
  function surfaceNow(reason){
    if(disposed)return
    if(askBox.open)askBox.querySelector('[data-act="cancelAsk"]')?.click()
    dispose()
    finish(reason,d.haul)
  }
  function action(act){
    const t=now()
    if(disposed||askBox.open)return
    if(diveEnd(d,t))return surfaceNow(diveEnd(d,t))
    if(act==='lookFish'&&!d.net){
      ctrl.reset();scene.find();lastSeen=t;play('bubble')
    }else if(act==='shore'||act==='exit'){
      ctrl.reset()
      askFirst(askBox,['basket','带着收获上岸？',diveLine.back,'上岸'],()=>surfaceNow('home'))
    }else if(act==='pull'&&!fight.hidden){
      resolvePull(t,true)
    }
  }
  function resolvePull(t,tap){
    if(diveEnd(d,t))return
    const state=pullNet(s,d,t,tap)
    if(state==='miss'||state==='caught'){
      const fish=seaLife[target.id]
      if(state==='caught'){
        scene.catch(target)
        slots[d.haul.length-1].innerHTML=i(fish.id)
        save()
        tip(i(fish.id)+fish.name+' +1　'+d.haul.length+' / 5',2200,fish.name+'。')
        play('collect');burst('star',7)
      }else{
        tip('溜走啦，再试一次！',1800,diveLine.missed)
        play('retry')
      }
      target=null;lastTap=t
      fight.hidden=true;el.classList.remove('casting')
    }else if(state==='tug'){
      const n=d.net
      const started=fight.hidden
      if(started){
        fight.hidden=false
        fight.querySelector('strong').textContent=seaLife[n.id].name+' · 连点收网'
        say(diveLine.tug)
      }
      if(tap)play('bubble')
      fight.querySelector('progress').value=clamp((n.end-t)/(n.end-n.start))
      if(started||tap)$('pull').querySelector('span').innerHTML='收网<small>'+n.hits+' / '+n.needed+'</small>'
    }
  }
  function expire(){
    if(!disposed&&diveEnd(d,now()))surfaceNow(diveEnd(d,now()))
  }
  document.addEventListener('visibilitychange',expire)
  function draw(renderer,dt,w,h){
    if(disposed)return
    const t=now()
    if(diveEnd(d,t)){surfaceNow(diveEnd(d,t));return}
    const left=Math.ceil((airTime-t)/1000)
    if(left!==previous){
      previous=left
      air.querySelector('b').textContent='0'+Math.floor(left/60)+':'+String(left%60).padStart(2,'0')
      air.querySelector('span').style.width=left/3+'%'
      if(left<=30&&!warned){
        warned=true;air.classList.add('low')
        if(!d.net)tip('氧气只剩 30 秒啦！',2600,diveLine.low)
      }
    }
    if(t>=expires)notice.hidden=true
    if(d.net)resolvePull(t,false)
    const n=d.net
    const f=scene.draw(renderer,dt,w,h,target,n?clamp(1+(t-n.start)/520):0,n?n.hits/n.needed:0)
    tag.hidden=!!target||!f
    if(f||target)lastSeen=t
    $('find').hidden=t-lastSeen<2800
    if(!tag.hidden){
      if(lastTag!==f.id){
        tag.innerHTML='<span>'+seaLife[f.id].name+'</span><small>'+rarity[f.tier]+'</small>'
        tag.dataset.tier=f.tier;lastTag=f.id
      }
      const top=f.y-f.r*.71
      tag.style.translate=Math.max(65,Math.min(w-65,f.x))+'px '+(top>107?top:f.y+f.r*.75+37)+'px'
    }
  }
  function dispose(){
    if(disposed)return
    disposed=true
    document.removeEventListener('visibilitychange',expire)
    ctrl.dispose();scene.dispose()
  }
  return {draw,dispose,action,expire}
}
