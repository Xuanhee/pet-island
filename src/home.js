import {nameOf} from './profile.js'
import * as T from 'three'
import {buildCottage,petSpots,girlSpot,furniture} from './cottage.js'
import {buildStore,robotSpot,guestSpot,palSpot} from './petstore.js'
import {buildLibrary,librarySpots} from './library.js'
import {createElf} from './leafelf.js'
import {contact} from './shapes.js'
import {playerRig,createPet} from './characters.js'
import {homeLimit,playerRank,hungry,canGoOut,moodValue} from './game.js'
import {i,button,big,ib} from './views.js'
import {createIndoorWalk,floorPoint,roomTilt} from './indoorWalk.js'
import './home.css'

const cos=Math.cos(roomTilt),sin=Math.sin(roomTilt)
const fixtures={
  bed:['rest','床，休息一下'],table:['pets:food','餐桌，喂食'],sofa:['snuggle','客厅，和伙伴抱抱'],
  cabinet:['cabinet','宝石柜，查看收藏'],kitchen:['kitchen','厨房，做饭'],nest:['friends','宠物区，换伙伴']
}
const anchor=(x,y,z,w,h)=>{
  const cx=x,cy=z*sin-(y-1.55)*cos
  return 'style="--x:'+cx+';--y:'+cy+';--w:'+w+';--h:'+h+'"'
}
export function homeView(s,night){
  const fixturesHtml=Object.entries(fixtures).map(([k,[act,label]])=>{
    // The old bounding box also covered the clear aisle to the kitchen.
    if(k==='nest')return [[5.51,.79,3.04,2.18,1.13],[6.75,1.21,.56,1.06,1.53]]
      .map(([x,y,z,rx,ry])=>'<div class="at-home" '+anchor(x,y,z,rx*2,ry*2)+'>'+
        button(act,'','furniture',label)+'</div>').join('')
    const [x,y,z,rx,ry]=furniture[k]
    const sleep=k==='bed'&&night
    const tag=k==='cabinet'?'<span>'+i('diamond')+'宝石柜</span>':sleep?'<span>'+i('moon')+'睡觉</span>':''
    return '<div class="at-home" '+anchor(x,y,z,rx*2,ry*2)+'>'+button(act,tag,'furniture',sleep?'睡觉':label)+'</div>'
  }).join('')
  const pets=s.residents.map((id,j)=>{
    const [x,z]=petSpots[j],name=s.friends[id].name,active=s.active===id
    const low=hungry(s.friends[id]),sad=!moodValue(s.friends[id])
    const icon=(sad?i('sad'):'')+(low?i('satiety'):active&&!sad?i('heart'):'')
    const state=low?' 饿了':sad?' 想陪玩':''
    const tag='<span class="'+(low?'needs-food':sad?'needs-play':'')+'">'+icon+name+state+'</span>'
    return '<div class="at-home occupant" data-pet="'+id+'" '+anchor(x,.56,z,1.58,1.97)+'>'+
      button('care:'+id,tag,'resident'+(active?' following':''),'和'+name+'互动'+state+'，点一下抚摸，双击选玩具')+'</div>'
  }).join('')
  return '<div class="home-world">'+fixturesHtml+pets+'</div>'+
    '<div class="home-sign">'+i('house')+'<b>'+nameOf(s)+'的家</b><span>'+i('paw')+s.residents.length+' / '+homeLimit+'</span></div>'+
    '<div class="home-exit">'+big('outside','outside','出门','small')+'</div>'+
    '<div class="home-nav">'+big('friends','swap','换伙伴','small')+big('pets:food',s.active,'喂食','gold small')+
    big('kitchen','kitchen','厨房','small')+'</div>'
}

export function storeView(s){
  const [x,y,z,rx,ry]=robotSpot
  const buttonZone='<div class="at-home vendor" '+anchor(x,y,z,rx*2,ry*2)+'>'+
    button('robot','<span>'+i('paw')+'买东西</span>','cashier','找机器人售卖员买东西')+'</div>'
  return '<div class="home-world">'+buttonZone+'</div><div class="home-sign">'+i('shop')+
    '<b>宠物商店</b><span>'+i('coin')+s.coins+'</span></div>'+
    '<div class="home-exit">'+big('outside','outside','出门','small')+'</div>'
}

export function libraryView(s){
  const open=s&&s.mushroom.invitation&&playerRank(s).level>=20
  const [x,z]=librarySpots.elf
  const gates=['steps','lock'].map(id=>{
    const [sx,sy,sz,rx,ry]=librarySpots[id]
    return '<div class="at-home stair-'+id+'" '+anchor(sx,sy,sz,rx*2,ry*2)+'>'+
      button('upstairs','','furniture',open?'前往精灵王国':id==='lock'?'二楼的锁':'旋转楼梯')+'</div>'
  }).join('')
  return '<div class="home-world">'+gates+
    '<div class="at-home elf-in-library" '+anchor(x,.94,z,1.65,1.9)+'>'+
    button('elf','<span>绿树叶</span>','elf-friend','和绿树叶打招呼')+'</div></div>'+
    '<div class="home-sign">'+i('book')+'<b>树屋图书馆</b></div>'+
    '<div class="home-exit">'+big('outside','outside','出门','small')+'</div>'
}

// The cottage and the island use one WebGL context. Only the visible scene
// is drawn. Each resident has independent animation phase and outfit.
export function makeHome(lights,disposeModel,room='home'){
  const store=room==='store',library=room==='library'
  const scene=new T.Scene(),cam=new T.OrthographicCamera(-9,9,6,-6,.1,80)
  const sunlight=lights(scene,true)
  const sky=scene.children.find(light=>light.isHemisphereLight)
  const lamp=new T.PointLight(0xffbe63,0,13,1.34)
  lamp.position.set(-3.58,2.43,-3.03)
  scene.add(lamp)
  scene.background=new T.Color(0xf5c692)
  const setNight=store||library?null:buildCottage(scene)
  const tick=store?buildStore(scene):library?buildLibrary(scene):null
  const [gx,gz]=store?guestSpot:library?librarySpots.girl:girlSpot
  const motion=createIndoorWalk(room,[gx,gz])
  const elf=library?createElf():null
  let helloAt=-Infinity
  if(elf){
    const [x,z]=librarySpots.elf
    scene.add(elf)
    elf.position.set(x,.018,z)
    contact(scene,1.49,.98,.37).position.set(x,.028,z)
  }
  cam.position.set(0,1.55+sin*27,cos*27)
  cam.lookAt(0,1.55,0)
  const {rig:girl,refresh:refreshPlayer}=playerRig(disposeModel)
  scene.add(girl)
  girl.scale.setScalar(1.04)
  girl.position.set(gx,0,gz)
  const girlShadow=contact(scene,1.62,1.09,.39)
  const marker=new T.Mesh(new T.RingGeometry(.285,.37,28),
    new T.MeshBasicMaterial({color:0xfffdeb,transparent:true,opacity:.87,depthWrite:false}))
  marker.rotation.x=-Math.PI/2
  marker.visible=false
  scene.add(marker)
  const companions=new Map()
  let cheerUntil=-1,now=0,width=0,height=0,homeUI=null
  let portalOpen=false
  function sync(s,night){
    portalOpen=library&&s.mushroom.invitation&&playerRank(s).level>=20
    night=night&&!store&&!library
    setNight?.(night,s.bag)
    const ids=store||library?(canGoOut(s.friends[s.active])?[s.active]:[]):s.residents
    motion.sync(ids,store?[palSpot]:library?[librarySpots.pet]:petSpots)
    homeUI=null
    sunlight.intensity=night?.58:2.176
    sunlight.color.set(night?0xb2ceff:0xfff0d1)
    sky.intensity=night?.69:1.516
    sky.color.set(night?0x809dfc:0xfffbf5)
    lamp.intensity=night?6:0
    scene.background.set(library?0xb7d989:night?0x454466:0xf5c692)
    if(library)helloAt=-Infinity
    for(const [id,model] of companions){
      if(!ids.includes(id)||model.outfit!==s.friends[id].outfit){
        scene.remove(model.pet,model.shadow)
        disposeModel(model.pet)
        model.shadow.material.dispose()
        companions.delete(id)
      }
    }
    ids.forEach((id,j)=>{
      const outfit=s.friends[id].outfit
      if(!companions.has(id)){
        const pet=createPet(id,outfit),shadow=contact(scene,1.36,.97,.4)
        scene.add(pet)
        pet.scale.setScalar(.98)
        companions.set(id,{pet,shadow,outfit})
      }
      const model=companions.get(id)
      model.body=motion.pets.get(id)
      model.phase=.98*j
      model.active=id===s.active
    })
  }
  function petAt(px,py){
    const u=Math.min(width/17.4,height/11.6)
    for(const [id,{body:{x,z}}] of companions){
      if(Math.abs(px-width/2-x*u)<Math.max(23,.74*u)&&Math.abs(py-height/2-(z*sin+.89*cos)*u)<Math.max(25,.88*u))return id
    }
  }
  function pat(id){
    const model=companions.get(id)
    if(!model)return false
    model.patAt=now
    model.body.path=[]
    model.body.rest=2.4
    return true
  }
  function walk(clientX,clientY){
    const goal=floorPoint(clientX,clientY,width,height)
    if(!goal||!motion.walk(goal.x,goal.z))return false
    const {x,z}=motion.girl.path.at(-1)
    marker.position.set(x,.039,z)
    return true
  }
  function pose(model,shadow,body,y,rest,dt){
    model.position.set(body.x,y,body.z)
    shadow.position.set(body.x,.03,body.z)
    const turn=(body.moving?body.yaw:rest)-model.rotation.y
    model.rotation.y+=Math.atan2(Math.sin(turn),Math.cos(turn))*(1-Math.exp(-13*dt))
  }
  function updateTags(){
    // The page is recreated after a meal, an outfit change or lights out.
    const ui=document.querySelector('.home-world')
    if(ui!==homeUI){
      homeUI=ui
      for(const [id,model] of companions){
        model.tag=ui?.querySelector('.occupant[data-pet="'+id+'"]')
        model.tagX=undefined
      }
    }
    if(!ui)return
    for(const model of companions.values()){
      const {tag,body:{x,z}}=model
      if(!tag||model.tagX===x&&model.tagZ===z)continue
      tag.style.setProperty('--x',x)
      tag.style.setProperty('--y',z*sin+(1.55-.56)*cos)
      model.tagX=x
      model.tagZ=z
    }
  }
  function draw(renderer,t,w,h){
    const dt=Math.min(.08,Math.max(0,t-now))
    now=t
    if(width!==w||height!==h){
      width=w;height=h
      const scale=Math.min(w/17.4,h/11.6)
      Object.assign(cam,{left:-w/scale/2,right:w/scale/2,top:h/scale/2,bottom:-h/scale/2})
      cam.updateProjectionMatrix()
    }
    const happy=t<cheerUntil
    tick?.(t,happy,portalOpen)
    if(elf){
      const age=(t-helloAt)/3
      elf.rotation.y=-.11+.08*Math.sin(t*1.2)
      elf.userData.update(t,false,age<1?age:0)
    }
    motion.update(dt)
    marker.visible=motion.girl.moving
    if(marker.visible)marker.scale.setScalar(1+.13*Math.sin(8*t))
    pose(girl,girlShadow,motion.girl,0,.11+.13*Math.sin(t*1.15),dt)
    girl.userData.update(t,motion.girl.moving,happy)
    if(elf&&!motion.girl.moving&&t-helloAt<3)girl.userData.wave((t-helloAt)/3,1)
    for(const {pet,shadow,body,phase,active,patAt} of companions.values()){
      pose(pet,shadow,body,.019,-.043*body.x+.163*Math.sin(t*.99+phase),dt)
      const patting=(t-patAt)/2.25
      pet.userData.update(t+phase,body.moving,happy||patting<1||(active&&Math.sin(t*1.03+phase)>.985),patting<1?patting:0)
    }
    if(room==='home')updateTags()
    renderer.render(scene,cam)
  }
  return {refreshPlayer,sync,draw,walk,petAt,pat,greet(){helloAt=now},cheer(){cheerUntil=now+1.5}}
}
