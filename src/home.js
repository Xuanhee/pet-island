import {nameOf} from './profile.js'
import * as T from 'three'
import {buildCottage,petSpots,girlSpot,furniture} from './cottage.js'
import {buildStore,robotSpot,guestSpot,palSpot} from './petstore.js'
import {buildLibrary,librarySpots} from './library.js'
import {buildWorkshop,paperDisplaySlots} from './paperWorkshop.js'
import {createPaperPartner} from './paperPartner.js'
import {activePartner,partnerOrder} from './paper.js'
import {paperSpots} from './paperSpots.js'
import {createElf} from './leafelf.js'
import {contact} from './shapes.js'
import {playerRig,createPet} from './characters.js'
import {homeLimit,playerRank,hungry,canGoOut,moodValue} from './game.js'
import {i,button,big,ib} from './views.js'
import {createIndoorWalk,floorPoint,roomTilt} from './indoorWalk.js'
import {buildStarBankInterior, bankSpots, bankView} from './starBankInterior.js'
import {isChristmas} from './theme.js'
import './home.css'
export {bankView}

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
      button('upstairs',open&&id==='lock'?'<span class="kingdom-label">精灵王国</span>':'','furniture',open?'前往精灵王国':id==='lock'?'二楼的锁':'旋转楼梯')+'</div>'
  }).join('')
  return '<div class="home-world">'+gates+
    '<div class="at-home elf-in-library" '+anchor(x,.94,z,1.65,1.9)+'>'+
    button('elf','<span>绿树叶</span>','elf-friend','和绿树叶打招呼')+'</div></div>'+
    '<div class="home-sign">'+i('book')+'<b>树屋图书馆</b></div>'+
    '<div class="home-exit">'+big('outside','outside','出门','small')+'</div>'
}

// The pet shop's normal indoor daylight recipe. The star bank archive room
// uses the exact same values, day AND night: the bank keeps its `night` state
// for the awake owl and the faint lift of its portal haze, but its room
// lighting stays at shop-level brightness (no custom dark night mix, no
// pendant lamp, no window). `interiorLighting('bank', anything)` therefore
// returns this same recipe; only the sun casts shadows, exactly as before.
export const STORE_DAY_LIGHT={sun:2.176,sunColor:0xfff0d1,hemi:1.516,hemiSky:0xfffbf5,hemiGround:null,rim:null,rimColor:null,lamp:0,background:0xf5c692}

// Which rooms carry the small warm point lamp built in makeHome? The bank
// doesn't: its old pendant (and that lamp) was removed. Every other room keeps
// the exact same lamp object as before (the store still has it at intensity 0).
export function interiorHasLamp(room){return room!=='bank'}

// Pure light recipe per indoor room. home/library keep their original day /
// night values; the store always uses the shop daylight recipe and the bank
// mirrors the store. The sun remains the only shadow-casting light. The
// christmas theme only nudges the cottage: cooler daylight, one extra lamp
// step and a deeper night sky, so snow reads as cold light rather than dusk.
export function interiorLighting(room,night,theme='normal'){
  if(room==='bank'||room==='store')return {...STORE_DAY_LIGHT}
  // The workshop folds paper by daylight only: night never reaches it
  // (sync stops the flag at the door), so its background is its own warm tint.
  if(room==='paper')return {...STORE_DAY_LIGHT,background:0xffe4b2}
  const snow=isChristmas(theme)
  return {
    sun:night?.58:2.176,sunColor:night?0xb2ceff:(snow?0xfff4e4:0xfff0d1),
    hemi:night?.69:1.516,hemiSky:night?0x809dfc:(snow?0xf6fbff:0xfffbf5),hemiGround:null,
    rim:null,rimColor:null,
    lamp:night?(snow?7:6):0,
    background:room==='library'?0xb7d989:night?(snow?0x3c3b5c:0x454466):0xf5c692
  }
}

// The cottage and the island use one WebGL context. Only the visible scene
// is drawn. Each resident has independent animation phase and outfit.
export function makeHome(lights,disposeModel,room='home'){
  const store=room==='store',library=room==='library',bank=room==='bank',workshop=room==='paper'
  const scene=new T.Scene(),cam=new T.OrthographicCamera(-9,9,6,-6,.1,80)
  const sunlight=lights(scene,true)
  const sky=scene.children.find(light=>light.isHemisphereLight)
  const lamp=new T.PointLight(0xffbe63,0,13,1.34)
  lamp.position.set(-3.58,2.43,-3.03)
  // The bank has no pendant lamp and no bank-specific point light at all; the
  // old lamp object stays only for the rooms that always had it.
  if(interiorHasLamp(room))scene.add(lamp)
  scene.background=new T.Color(0xf5c692)
  const built=store?buildStore(scene):library?buildLibrary(scene):workshop?buildWorkshop(scene):bank?null:buildCottage(scene)
  const setNight=built?built.setNight:null
  const tick=built?built.update:(bank?buildStarBankInterior(scene):null)
  const [gx,gz]=store?guestSpot:library?librarySpots.girl:bank?bankSpots.girl:workshop?paperSpots.girl:girlSpot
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
  const displays=new Map()
  let mate=null
  let cheerUntil=-1,now=0,width=0,height=0,homeUI=null
  let portalOpen=false,nightNow=false
  function sync(s,night){
    portalOpen=library&&s.mushroom.invitation&&playerRank(s).level>=20
    night=night&&!store&&!library&&!workshop
    nightNow=night
    setNight?.(night,s.bag)
    built?.setTheme(s.theme)
    let ids,spots
    if(workshop){
      ids=[];spots=[]
      if(canGoOut(s.friends[s.active])){ids.push(s.active);spots.push(paperSpots.pet)}
      const active=activePartner(s)
      if(active){ids.push('paper:'+active);spots.push(paperSpots.mate)}
    }else{
      ids=store||library||bank?(canGoOut(s.friends[s.active])?[s.active]:[]):s.residents
      spots=store?[palSpot]:library?[librarySpots.pet]:bank?[bankSpots.pet]:petSpots
    }
    motion.sync(ids,spots)
    const petIds=ids.filter(id=>!id.startsWith('paper:'))
    homeUI=null
    // Room-specific light recipe. `night` is still true for the bank (it
    // drives the awake owl + portal haze), while interiorLighting('bank', …)
    // returns the store's bright recipe. Only the existing sun/hemi/rim and
    // (for non-bank rooms) lamp are touched — no new shadow-casting light.
    const li=interiorLighting(room,night,s.theme)
    sunlight.intensity=li.sun
    sunlight.color.set(li.sunColor)
    sky.intensity=li.hemi
    sky.color.set(li.hemiSky)
    if(li.hemiGround!=null)sky.groundColor.set(li.hemiGround)
    if(li.rim!=null){
      const rim=scene.children.find(l=>l.isDirectionalLight&&l!==sunlight)
      if(rim){rim.intensity=li.rim;rim.color.set(li.rimColor)}
    }
    if(interiorHasLamp(room))lamp.intensity=li.lamp
    scene.background.set(li.background)
    if(library)helloAt=-Infinity
    for(const [id,model] of companions){
      if(!petIds.includes(id)||model.outfit!==s.friends[id].outfit||model.gear!==JSON.stringify(s.friends[id].equip)){
        scene.remove(model.pet,model.shadow)
        disposeModel(model.pet)
        model.shadow.material.dispose()
        companions.delete(id)
      }
    }
    petIds.forEach((id,j)=>{
      const outfit=s.friends[id].outfit
      if(!companions.has(id)){
        const pet=createPet(id,outfit,null,s.friends[id].equip),shadow=contact(scene,1.36,.97,.4)
        scene.add(pet)
        pet.scale.setScalar(.98)
        companions.set(id,{pet,shadow,outfit,gear:JSON.stringify(s.friends[id].equip)})
      }
      const model=companions.get(id)
      model.body=motion.pets.get(id)
      model.phase=.98*j
      model.active=id===s.active
    })
    const mateId=workshop?activePartner(s):''
    if(mate&&mate.id!==mateId){
      scene.remove(mate.pet,mate.shadow)
      disposeModel(mate.pet)
      mate.shadow.material.dispose()
      mate=null
    }
    if(workshop&&mateId&&!mate){
      const pet=createPaperPartner(mateId),shadow=contact(scene,1.26,.92,.36)
      scene.add(pet)
      pet.scale.setScalar(.9)
      mate={id:mateId,pet,shadow,phase:.7}
    }
    if(mate)mate.body=motion.pets.get('paper:'+mateId)
    const shown=workshop?partnerOrder.filter(id=>s.paper.folded.includes(id)&&id!==mateId):[]
    for(const [id,model] of displays){
      if(shown.includes(id))continue
      scene.remove(model.pet,model.shadow)
      disposeModel(model.pet)
      model.shadow.material.dispose()
      displays.delete(id)
    }
    shown.forEach((id,i)=>{
      const slot=paperDisplaySlots[i]
      let model=displays.get(id)
      if(!model){
        const pet=createPaperPartner(id),shadow=contact(scene,.66,.44,.3)
        pet.scale.setScalar(.54)
        scene.add(pet,shadow)
        model={pet,shadow,slot:null,phase:i*.83}
        displays.set(id,model)
      }
      if(model.slot!==slot){
        model.slot=slot
        model.pet.position.set(slot.x,slot.y,slot.z)
        model.pet.rotation.y=slot.rot
        model.shadow.position.set(slot.x,slot.shadowY,slot.z)
      }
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
    tick?.(t,happy,portalOpen,nightNow)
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
    if(mate){
      const body=mate.body
      if(body){
        pose(mate.pet,mate.shadow,body,.019,-.043*body.x+.163*Math.sin(t*.99+mate.phase),dt)
        mate.pet.userData.update(t+mate.phase,body.moving,happy)
      }
    }
    for(const model of displays.values()){
      model.pet.userData.update(t+model.phase,false,happy||Math.sin(t*.9+model.phase)>.992)
    }
    if(room==='home')updateTags()
    renderer.render(scene,cam)
  }
  return {refreshPlayer,sync,draw,walk,petAt,pat,greet(){helloAt=now},cheer(){cheerUntil=now+1.5},wakeOwl(){if(bank)tick?.wakeOwl?.()},nudgeOwl(){if(bank)tick?.nudgeOwl?.()},rerollBankClocks(){if(bank)tick?.rerollClocks?.()}}
}
