import {i,ib,button} from './views.js'
import {places,region,treeSites} from './journey.js'
import {remainingHarvest,playerRank,today,canGoOut} from './game.js'
import {deepUnlocked} from './deepSea.js'
import {starBankDoor} from './terrain.js'

export function atlas(s,night=false){
  const markers=Object.entries(places).map(([k,p])=>{
    const prize=k==='fountain'&&s.blessing.surprise?'<small>'+i('starwing')+'</small>':''
    const open=k==='mist'&&playerRank(s).level>=30,cove=night&&k==='cove',deep=k==='deep'&&deepUnlocked(playerRank(s).level,s.reefStars)
    const name=open?'岛外':cove?'礁石':deep?'深海':p.name
    return button('go:'+k,i(open?'islands':cove?'shell':k==='deep'?(deep?'whale':'lock'):p.icon)+'<b>'+name+'</b>'+prize,'map-pin at-'+k,'前往'+name)
  }).join('')
  const find=night?'':button('seekElf',i('elf')+'找绿树叶','seek-elf')
  return '<div class="route atlas-top">'+i('map')+'<b>小岛地图</b>'+find+ib('exit','close','收起地图')+'</div>'+markers+'<div class="you">'+i(canGoOut(s.friends[s.active])?s.active:'player')+'</div>'
}
export function floatingControls(s,clownName='小丑'){
  const plants=Object.entries(treeSites).map(([key,site])=>{
    const n=remainingHarvest(s,key)
    return button('gather:'+key,'<span>'+i(key)+' '+n+' / 3</span>','gather-tree '+key,site.label+'，今天还可收 '+n+' 次')
  }).join('')
  return button('math',i('book'),'floater treasure','答题开宝箱')+button('trick',i('heart'),'floater heart','和伙伴玩')+
    button('door:home','<span>'+i('house')+'点门</span>','front-door','小屋的门')+
    button('door:store','<span>'+i('shop')+'点门</span>','front-door','宠物商店的门')+
    button('door:library','<span>'+i('book')+'图书馆</span>','front-door green-door','树屋图书馆的门')+
    button('door:bank','<span>'+i('bank')+'星光时间银行</span>','front-door','星光时间银行的门')+
    button('door:paper','<span>'+i('paper')+'纸艺工坊</span>','front-door','纸艺工坊的门')+
    '<button type="button" data-act="elf" class="roaming-elf" aria-label="和绿树叶打招呼" hidden><span>绿树叶</span></button>'+
    '<button type="button" data-act="clownNpc" class="roaming-clown" aria-label="找'+clownName+'放气球" hidden><span>'+i('balloon')+clownName+'</span></button>'+
    '<button type="button" data-act="wildPk" class="roaming-wild" aria-label="和野生小动物 PK" hidden><span>PK</span></button>'+plants+
    '<div class="region-actions"></div>'
}
const hereButton=(act,icon,title)=>button(act,i(icon)+title,'district')
function nearby(area,s,night){
  let items=''
  if(area==='fountain')items=s.blessing.surprise?hereButton('pray','starwing','找宝藏'):
    s.blessing.date===today()?hereButton('pray','check','已祈福'):hereButton('pray','fountain','祈福')
  if(!night&&area==='shipyard')items=hereButton('captain','ship','海盗爷爷')
  if(area==='harbor')items=hereButton('fishing','fish','钓鱼')
  if(!night&&area==='cove')items=hereButton('mermaid','mermaid','海底世界')
  if(area==='beach')items=hereButton('dig','shovel','挖蛤蜊')+hereButton('basket','basket','食材篮')+(night?'':hereButton('dave','goggles','潜水员戴夫'))
  if(area==='deep')items=deepUnlocked(playerRank(s).level,s.reefStars)?hereButton('deep','whale','深海秘境'):hereButton('deep','lock','深海秘境')
  if(area==='bank')items=hereButton('door:bank','bank','进入星光时间银行')
  if(area==='paper')items=hereButton('door:paper','paper','进入纸艺工坊')
  if(area==='mist')items=playerRank(s).level>=30?hereButton('mist','islands','岛外世界'):hereButton('mist','lock','雾桥')
  return items
}
// A projected point is the preferred centre. Try the closest available space
// beside the other pins, accounting for the current-pet badge and the title.
export function mapPositions(markers,width,height,header){
  const occupied=[header], result={}
  const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x))
  for(const {id,x,y,w,h,here,prize} of markers){
    const left=w/2+(here?15:0),right=w/2+(prize?15:0)
    const top=h/2+(here?26:prize?16:0),bottom=h/2+11
    const xs=[x],ys=[y]
    for(const r of occupied){
      xs.push(r.left-right-6,r.right+left+6)
      ys.push(r.top-bottom-5,r.bottom+top+5)
    }
    let best=Infinity,choice
    for(const a of xs)for(const b of ys){
      const u=clamp(a,left+6,width-right-6),v=clamp(b,top+8,height-bottom-6)
      let score=(u-x)**2*1.35+(v-y)**2
      if(score>=best)continue
      const rect={left:u-left,right:u+right,top:v-top,bottom:v+bottom}
      for(const r of occupied){
        const dx=Math.min(rect.right,r.right)-Math.max(rect.left,r.left)+5
        const dy=Math.min(rect.bottom,r.bottom)-Math.max(rect.top,r.top)+4
        if(dx>0&&dy>0)score+=1e6+dx*dy*100
      }
      if(score<best){best=score;choice={rect,point:[u,v]}}
    }
    occupied.push(choice.rect)
    result[id]=choice.point
  }
  return result
}
const mapLayout=new WeakMap()
export function alignMap(host,position,project,pos){
  const current=region(pos.x,pos.z)
  const header=host.querySelector('.atlas-top')
  if(!header)return
  const dims=innerWidth+'x'+innerHeight+current
  if(mapLayout.get(header)===dims)return
  const markers=[]
  for(const [k,zone] of Object.entries(places)){
    const point=project(...zone.point)
    const pin=host.querySelector('.at-'+k)
    if(!pin)continue
    if(k==='fountain')point[1]-=45
    if(k==='cove')point[1]=Math.max(point[1],innerHeight>610?127:110)
    markers.push({pin,id:k,x:point[0],y:point[1],w:pin.offsetWidth,h:pin.offsetHeight,
      here:k===current,prize:!!pin.querySelector('small')})
    pin.classList.toggle('here',k===current)
    if(k===current){
      const badge=host.querySelector('.you')
      if(badge&&badge.parentNode!==pin)pin.append(badge)
    }
  }
  if(!markers.every(m=>m.w&&m.h))return
  const points=mapPositions(markers,innerWidth,innerHeight,header.getBoundingClientRect())
  for(const {pin,id} of markers)position(pin,points[id])
  mapLayout.set(header,dims)
}
export function alignLand(host,pos,s,walking,night=false){
  const area=region(pos.x,pos.z)
  if(host.dataset.area!==area||host.dataset.night!==String(night)){
    host.dataset.night=String(night)
    host.dataset.area=area
    host.innerHTML=nearby(area,s,night)
  }
  const labels=host.querySelectorAll('.district')
  labels.forEach((el,k)=>{el.style.setProperty('--offset',((k-(labels.length-1)*.5)*156)+'px')})
  host.style.opacity=walking?'0':'1'
  host.hidden=walking
}

// Only the visible door frames accept entry. Their centres follow the
// rotated storefronts; the bank entry is the -15° front wall, so its door
// rect is projected along the same yaw (width shrinks by cos(15°) on screen).
const doors=[[-4.56,-3.08,.19,1.16,1.39,1.44,1.90],[4.73,-3.03,-.18,1.21,1.436,1.58,1.99],
  [-12.4,-20.25,.092,1.17,1.74,1.69,1.86],[starBankDoor.x,starBankDoor.z,starBankDoor.yaw,starBankDoor.y,starBankDoor.depth,starBankDoor.w,starBankDoor.h],
  [13.5,0,-.14,1.04,1.19,1.21,2.02]]
export function alignDoors(nodes,project,destination){
  const scale=project(1,0,0)[0]-project(0,0,0)[0]
  for(const [j,[x,z,angle,y,depth,w,h]] of doors.entries()){
    const [cx,cy]=project(x+depth*Math.sin(angle),y,z+depth*Math.cos(angle))
    const el=nodes[j+2]
    el.classList.toggle('beckon',destination===['home','store','library','bank','paper'][j])
    el.style.cssText='left:'+cx+'px;top:'+cy+'px;width:'+(scale*w*Math.cos(angle))+'px;height:'+(scale*h*.82)+'px'
  }
}
// Keep moving characters and tree controls on their actual models as the
// camera follows the girl. The name and remaining quantity are touchable too.
export function alignNeighbors(land,project,pos,elf,wild,clown){
  const scale=project(1,0,0)[0]-project(0,0,0)[0]
  function place(el,x,y,z,w,h){
    const [cx,cy]=project(x,y,z)
    el.style.cssText='left:'+cx+'px;top:'+cy+'px;width:'+(scale*w)+'px;height:'+(scale*h)+'px'
  }
  const person=land.querySelector('.roaming-elf')
  person.hidden=!elf
  if(elf)place(person,elf.x,elf.y+.99,elf.z,1.52,1.94)
  const cue=land.querySelector('.roaming-wild')
  if(cue){
    cue.hidden=!wild
    if(wild){
      // Sit the PK bubble 27px above the critter top so it never covers the art.
      const [cx,cy]=project(wild.x,wild.top??1.2,wild.z)
      cue.style.cssText='left:'+cx+'px;top:'+(cy-27)+'px'
    }
  }
  const clownCue=land.querySelector('.roaming-clown')
  if(clownCue){
    clownCue.hidden=!clown
    if(clown)place(clownCue,clown.x,clown.y+1.55,clown.z,1.9,2.85)
  }
  for(const [id,{tree:[x,z],w,y,h}] of Object.entries(treeSites)){
    const el=land.querySelector('.gather-tree.'+id)
    el.hidden=Math.hypot(x-pos.x,z-pos.z)>10
    if(!el.hidden)place(el,x,y,z,w,h)
  }
}
