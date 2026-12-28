import {i,ib,button} from './views.js'
import {places,region,treeSites} from './journey.js'
import {remainingHarvest,playerRank,today,canGoOut} from './game.js'

export function atlas(s,night=false){
  const markers=Object.entries(places).map(([k,p])=>{
    const prize=k==='fountain'&&s.blessing.surprise?'<small>'+i('starwing')+'</small>':''
    const open=k==='mist'&&playerRank(s).level>=30,cove=night&&k==='cove'
    const name=open?'岛外':cove?'礁石':p.name
    return button('go:'+k,i(open?'islands':cove?'shell':p.icon)+'<b>'+name+'</b>'+prize,'map-pin at-'+k,'前往'+name)
  }).join('')
  const find=night?'':button('seekElf',i('elf')+'找绿树叶','seek-elf')
  return '<div class="route atlas-top">'+i('map')+'<b>小岛地图</b>'+find+ib('exit','close','收起地图')+'</div>'+markers+'<div class="you">'+i(canGoOut(s.friends[s.active])?s.active:'player')+'</div>'
}
export function floatingControls(s){
  const plants=Object.entries(treeSites).map(([key,site])=>{
    const n=remainingHarvest(s,key)
    return button('gather:'+key,'<span>'+i(key)+' '+n+' / 3</span>','gather-tree '+key,site.label+'，今天还可收 '+n+' 次')
  }).join('')
  return button('math',i('book'),'floater treasure','答题开宝箱')+button('trick',i('heart'),'floater heart','和伙伴玩')+
    button('door:home','<span>'+i('house')+'点门</span>','front-door','小屋的门')+
    button('door:store','<span>'+i('shop')+'点门</span>','front-door','宠物商店的门')+
    button('door:library','<span>'+i('book')+'图书馆</span>','front-door green-door','树屋图书馆的门')+
    '<button type="button" data-act="elf" class="roaming-elf" aria-label="和绿树叶打招呼" hidden><span>绿树叶</span></button>'+plants+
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
  if(area==='beach')items=hereButton('dig','shovel','挖蛤蜊')+hereButton('basket','basket','食材篮')+
    (night?'':hereButton('dave','goggles','潜水员戴夫'))
  if(area==='mist')items=playerRank(s).level>=30?hereButton('mist','islands','岛外世界'):hereButton('mist','lock','雾桥')
  return items
}
export function alignMap(host,position,project,pos){
  const current=region(pos.x,pos.z)
  for(const [k,zone] of Object.entries(places)){
    const point=project(...zone.point)
    const pin=host.querySelector('.at-'+k)
    if(!pin)continue
    if(k==='fountain')point[1]-=45
    if(k==='cove')point[1]=Math.max(point[1],innerHeight>610?127:110)
    point[0]=Math.min(innerWidth-46,Math.max(46,point[0]))
    point[1]=Math.max(101,Math.min(innerHeight-36,point[1]))
    position(pin,point)
    pin.classList.toggle('here',k===current)
    if(k===current){
      const badge=host.querySelector('.you')
      if(badge&&badge.parentNode!==pin)pin.append(badge)
    }
  }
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

// Only the visible door frames accept entry. Their centres are local to
// the rotated storefronts. Both the hit area and cue follow camera zoom.
const doors=[[-4.56,-3.08,.19,1.16,1.39,1.44,1.90],[4.73,-3.03,-.18,1.21,1.436,1.58,1.99],
  [-12.4,-20.25,.092,1.17,1.74,1.69,1.86]]
export function alignDoors(nodes,project,destination){
  const scale=project(1,0,0)[0]-project(0,0,0)[0]
  for(const [j,[x,z,angle,y,depth,w,h]] of doors.entries()){
    const [cx,cy]=project(x+depth*Math.sin(angle),y,z+depth*Math.cos(angle))
    const el=nodes[j+2]
    el.classList.toggle('beckon',destination===['home','store','library'][j])
    el.style.cssText='left:'+cx+'px;top:'+cy+'px;width:'+(scale*w*Math.cos(angle))+'px;height:'+(scale*h*.82)+'px'
  }
}
// Keep moving characters and tree controls on their actual models as the
// camera follows the girl. The name and remaining quantity are touchable too.
export function alignNeighbors(land,project,pos,elf){
  const scale=project(1,0,0)[0]-project(0,0,0)[0]
  function place(el,x,y,z,w,h){
    const [cx,cy]=project(x,y,z)
    el.style.cssText='left:'+cx+'px;top:'+cy+'px;width:'+(scale*w)+'px;height:'+(scale*h)+'px'
  }
  const person=land.querySelector('.roaming-elf')
  person.hidden=!elf
  if(elf)place(person,elf.x,elf.y+.99,elf.z,1.52,1.94)
  for(const [id,{tree:[x,z],w,y,h}] of Object.entries(treeSites)){
    const el=land.querySelector('.gather-tree.'+id)
    el.hidden=Math.hypot(x-pos.x,z-pos.z)>10
    if(!el.hidden)place(el,x,y,z,w,h)
  }
}

