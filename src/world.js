import * as T from 'three'
import {createPlaytime} from './playtime.js'
import {island} from './island.js'
import {buildTreeFade} from './treeFade.js'
import {playerRig,createPet} from './characters.js'
import {group,contact,mesh,ball,TAU} from './shapes.js'
import {floorAt,spring} from './terrain.js'
import {buildFountain} from './fountain.js'
import {makeTrail} from './starlight.js'
import {bedroom} from './room.js'
import {buildRod} from './fishingRod.js'
import {createFish} from './fish.js'

import {makeFarWorld} from './farWorld.js'
import {buildFireflies} from './fireflies.js'
import {makeOceanWorld} from './oceanWorld.js'
import {buildMermaid,mermaidSite} from './mermaid.js'
import {buildFootprints,sandAt} from './footprints.js'
import {buildGulls} from './gulls.js'
import {cruise} from './sail.js'
import {buildPirateShip,captainSite,shipSite} from './pirateShip.js'
import {buildHarbor} from './harbor.js'
import {buildFarm} from './farm.js'
import {buildAppleTree} from './appletree.js'
import {createElf} from './leafelf.js'
import {createRoamer} from './roaming.js'
import {buildGlade} from './mushroomGlade.js'
import {buildForest} from './forest.js'
import {buildBeach} from './beach.js'
import {makeDiver,diveKit} from './diveGuide.js'
import {buildPool} from './pool.js'
import {places,mathChest,pathTo,walkable,region} from './journey.js'
import {makeHome} from './home.js'
import {makeIntro} from './intro.js'
const clamp=T.MathUtils.clamp
const deg=.634
const targets=[
  ['pray',spring[0],2.56,spring[1],1.27,1.41],
  ['math',mathChest[0],.66,mathChest[1],.91,.79],
  ['map',-.81,.93,-2.64,.67,.66], ['gift',-5.97,.8,-.37,.49,.73],
  ['mermaid',mermaidSite[0],1.23,mermaidSite[1],1.92,1.77],
  ['fishing',-4.48,1.46,7.65,1.08,1.66],
  ['dig',12,.75,5.6,1.42,1.12],
  ['fishing',-11,.16,6.54,1.49,1.57],['fishing',-7.851,.44,6.94,1.27,1.12],
  ['captain',captainSite[0],1.2,captainSite[1],1.01,1.29],
  ['captain',shipSite[0],1.70,shipSite[1],3.05,2.45],
  ['mist',-28,1.57,-16.32,.61,.68],['mist',-31.4,.55,-14.95,2.24,2.62]
]
function lights(scene,shadow){
  const sky=new T.HemisphereLight(0xfffbf5,0xffdfc3,1.516)
  const sun=new T.DirectionalLight(0xfff0d1,2.176)
  sun.position.set(-6.8,12.5,5)
  sun.castShadow=shadow
  if(shadow){
    Object.assign(sun.shadow.camera,{top:12,bottom:-12,left:-12,right:12,near:.2,far:35})
    sun.shadow.mapSize.set(2048,2048)
    sun.shadow.bias=-.00036
    sun.shadow.normalBias=.023
    sun.shadow.radius=3
  }
  const rim=new T.DirectionalLight(0xc9ecff,.88)
  rim.position.set(3,5,-7)
  scene.add(sky,sun,rim,sun.target);return sun
}
function disposeModel(model){
  model?.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}})
}
function butterfly(scene,color){
  const root=group(scene)
  ball(root,0x733c2b,0,0,0,.024,.034,.132,7)
  const wings=[-1,1].map(k=>{
    const w=group(root)
    ball(w,color,k*.12,0,-.053,.129,.025,.116,8)
    ball(w,color,k*.081,0,.075,.084,.024,.081,8)
    ball(w,0xfff7d6,k*.178,.022,-.087,.033,.008,.035,7)
    return w
  })
  return (t,x,y,z)=>{
    root.position.set(x+Math.cos(t*1.25)*.68,y+.188*Math.sin(3*t),z+.451*Math.sin(t*1.68))
    root.rotation.y=-1.25*t;root.rotation.x=-.41
    wings[0].rotation.z=-.6-.755*Math.sin(15*t);wings[1].rotation.z=-wings[0].rotation.z
  }
}
export function makeWorld({canvas,onTap,onMove,onReady}) {
  let sin=Math.sin(deg),cos=Math.cos(deg)
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'low-power'})
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFSoftShadowMap
  const camera=new T.OrthographicCamera(-9,9,5,-5,.1,420)
  const scene=new T.Scene()
  scene.background=new T.Color(0x57ccd9)
  const sun=lights(scene,true)
  const sky=scene.children.find(v=>v.isHemisphereLight)
  const rim=scene.children.find(v=>v.isDirectionalLight&&v!==sun)
  const fireflies=buildFireflies(scene)
  const skyDay=sky.color.clone(),groundDay=sky.groundColor.clone()
  const blue=new T.Color(0x969dff),violet=new T.Color(0x7779b5)
  let night=false,dark=0
  function setNight(value,immediate=false){
    night=value
    gulls.setNight(night)
    const cancelSearch=night&&move?.seekingElf
    if(night){
      elf.visible=elfShadow.visible=false
      helloAt=waitUntil=-Infinity
      if(cancelSearch)move=null
    }
    if(immediate)dark=Number(night)
    return cancelSearch
  }
  function lighting(dt){
    dark+=clamp(Number(night)-dark,-dt*.38,dt*.38)
    sun.intensity=2.176*(1-dark)
    rim.intensity=.88*(1-dark)
    sky.intensity=1.516-.576*dark
    sky.color.copy(skyDay).lerp(blue,dark)
    sky.groundColor.copy(groundDay).lerp(violet,dark)
  }
  let inside=null
  const rooms=new Map()
  function setHome(state,night,room){
    if(!state){
      if(inside&&inside===rooms.get('library')){
        walker=createRoamer()
        const [x,z]=places.woods.land
        girl.position.set(x,0,z);pet.position.set(x+1.59,0,z+.192)
        girl.rotation.y=.08;pet.rotation.y=-.14
        focusX=x+.656;focusZ=z-2.56
        helloAt=waitUntil=-Infinity
      }
      inside=null
      return
    }
    if(!rooms.has(room))rooms.set(room,makeHome(lights,disposeModel,room))
    inside=rooms.get(room)
    inside.sync(state,night)
  }
  const clock=island(scene)
  const tracks=buildFootprints(scene)
  const fountain=buildFountain(scene,...spring),trail=makeTrail(scene)
  let wishing=null
  function startPrayer(done){
    stopTrick()
    move=null
    wishing={at:elapsed,zoom:0,done}
  }
  function animatePrayer(){
    const p=clamp((elapsed-wishing.at)/4.25,0,1)
    const zoom=T.MathUtils.smoothstep(Math.min(p,1-p),0,.21)
    wishing.zoom=zoom
    const tilt=deg-.127*zoom
    sin=Math.sin(tilt);cos=Math.cos(tilt)
    girl.rotation.y*=1-zoom
    girl.userData.pray(p,elapsed)
    if(p>=1){
      const {done}=wishing
      wishing=null;done()
    }
  }
  const harbor=buildHarbor(scene),farm=buildFarm(scene),forest=buildForest(scene),glade=buildGlade(scene),pool=buildPool(scene),beach=buildBeach(scene)
  const apple=buildAppleTree(scene)
  const treeFade=buildTreeFade(scene)
  const pirate=buildPirateShip(scene),gulls=buildGulls(scene),mermaid=buildMermaid(scene)
  const guide=makeDiver(scene)
  let dive=null,atDiver=false
  let ocean=null,depth=-1,far=null,bridgeOpen=false
  function startFar(id,s,onStar){
    far=makeFarWorld(id,onStar,accompanies?s.active:null,s.friends[s.active].outfit)
  }
  function stopFar(){far?.dispose();far=null}
  function setOcean(index){
    depth=index
    if(index>=0&&!ocean)ocean=makeOceanWorld()
    if(index<0&&ocean){ocean.dispose();ocean=null}
  }
  let sailing=null
  function setSailing(done){
    if(sailing){
      sailing.leave()
      sailing=null
      pirate(elapsed)
      shadowDog.visible=shadowGirl.visible=true
    }
    if(done){
      sailing=cruise(scene,pirate.ship,girl,pet,elapsed,done)
      shadowGirl.visible=shadowDog.visible=ring.visible=false
    }
  }
  let appleLeft=3,woodLeft=3
  function updateTrees(a,w){appleLeft=a;woodLeft=w}
  let plotsNow=[null,null,null]
  let intro=makeIntro(),openingTime=null,waiting=false,atlas=false,swimming=false,digging=null
  const tube=mesh(scene,new T.TorusGeometry(.548,.118,8,28),0xff9e21)
  tube.rotation.x=Math.PI/2;tube.visible=false
  function setSeaside(mode,holes=null){
    if(swimming){
      girl.position.set(places.pool.land[0],0,places.pool.land[1])
      pet.position.set(7.98,0,-15.34)
    }else if(digging){
      const [x,z]=places.beach.land
      girl.position.set(x,floorAt(x,z),z)
      pet.position.set(x-1.47,floorAt(x-1.47,z+.19),z+.19)
    }
    swimming=mode==='pool'
    tube.visible=swimming&&accompanies
    digging=mode==='dig'?holes:null
    const tilt=swimming ? .95 : digging ? .795 : deg
    sin=Math.sin(tilt);cos=Math.cos(tilt)
    if(swimming){
      girl.position.set(6.51,0,-15.73)
      pet.position.set(5.84,.25,-19.54)
      pet.rotation.y=.21
    }else if(digging){
      girl.position.set(9.12,-.18,8.18)
      pet.position.set(9.43,-.18,10.29)
      girl.rotation.y=.31;pet.rotation.y=.36
    }
  }
  const {rig:girl,refresh}=playerRig(disposeModel)
  let suit=diveKit(girl.userData.suitJoints)
  function refreshPlayer(){
    refresh()
    suit=diveKit(girl.userData.suitJoints)
    for(const interior of rooms.values())interior.refreshPlayer()
  }
  scene.add(girl)
  girl.scale.setScalar(1.147)
  girl.position.set(-.664,0,1.946)
  const elf=createElf(),elfShadow=contact(scene,1.57,.98,.37)
  scene.add(elf)
  let walker=createRoamer(),waitUntil=-Infinity,helloAt=-Infinity
  function greetElf(){
    if(night)return
    if(inside){inside.greet();return}
    stopTrick();move=null
    helloAt=elapsed
    waitUntil=elapsed+4
  }
  function seekElf(ready){
    if(night)return
    // Wait for the player at the current spot. Stand on the open side of the
    // path, leaving space for her companion on the opposite side.
    waitUntil=elapsed+14
    const {x,z}=walker
    let dest=[x,z],best=-1
    for(const dx of [1.84,-1.84,1.33,-1.33,0])for(const dz of [.28,1.22,-.85,2.46]){
      const a=x+dx,b=z+dz
      if(!walkable(a,b)||Math.hypot(dx,dz)<1.56)continue
      const c=a+(a>1.32?-1.47:1.59)
      const score=Math.min(2.4,Math.abs(c-x))+Math.abs(dx)-Math.abs(dz)+(walkable(c,b+.192)?1:0)
      if(score>best){best=score;dest=[a,b]}
    }
    moveTo(...dest,ready,true)
    if(move)move.seekingElf=true
  }
  function walkElf(dt){
    const visible=!night&&!fishing&&!swimming&&!digging&&!wishing&&!trail.target
    elf.visible=elfShadow.visible=visible
    if(!visible)return
    const greeting=(elapsed-helloAt)/3
    const wait=elapsed<waitUntil
    if(!wait&&!atlas)walker.update(dt)
    const {x,z}=walker
    elf.position.set(x,floorAt(x,z),z)
    elfShadow.position.copy(elf.position);elfShadow.position.y+=.025
    const a=(wait?0:walker.yaw)-elf.rotation.y
    elf.rotation.y+=Math.atan2(Math.sin(a),Math.cos(a))*Math.min(1,dt*10)
    elf.userData.update(elapsed,walker.walking&&!wait,greeting<1?greeting:0)
    if(greeting<1&&!move&&!atlas)girl.userData.wave(greeting,Math.sign(x-girl.position.x))
  }
  const shadowGirl=contact(scene,1.76,1.048,.41),shadowDog=contact(scene,1.583,.953,.463)
  const ring=mesh(scene,new T.RingGeometry(.21,.262,24),new T.MeshBasicMaterial({color:0xfffbbb,transparent:true,opacity:.8}))
  ring.rotation.x=-Math.PI/2
  const friends=[butterfly(scene,0xffc300),butterfly(scene,0xff6996),butterfly(scene,0x78d5ff)]
  // A visiting clownfish makes the fishing spot discoverable without a sign.
  const visitor=createFish(0)
  visitor.scale.setScalar(.83)
  const foam=mesh(scene,new T.RingGeometry(.927,1,40),new T.MeshBasicMaterial({color:0xe5ffff,opacity:.75,transparent:true}))
  foam.rotation.x=-Math.PI*.5
  scene.add(visitor)
  function coast(t){
    visitor.visible=foam.visible=!fishing
    if(fishing)return
    const x=5.91+.651*Math.cos(t*.914),z=9.59+.42*Math.sin(t*.91)
    const jump=Math.max(0,Math.sin(1.48*t))**5
    visitor.position.set(x,-.218+.45*jump,z)
    visitor.rotation.set(0,Math.PI+.314*Math.cos(t),-.1+.214*Math.cos(t*1.48))
    visitor.userData.update(t)
    foam.position.set(x,-.289,z)
    foam.scale.set(.712+.195*jump,.462+.113*jump,1)
  }
  let pet,petId,petKey,accompanies=true,move=null,play=null,trick=null,elapsed=0,happyUntil=0,goAt=0
  let W,H,ww,hh,focusX=0,focusZ=-.615,aspect=1,homeWidth
  const updateRod=buildRod(scene,girl)
  let fishing=false,school=[],catchIndex=-1,splashAt=0,escaped=false
  function setFishing(enabled,index=-1,miss=false){
    escaped=miss
    catchIndex=index
    splashAt=elapsed
    if(fishing===enabled)return
    fishing=enabled
    if(enabled){
      if(!school.length){
        school=[0,1,2].map(k=>{
          const fish=createFish(k)
          const ripple=mesh(scene,new T.RingGeometry(.89,1,48),new T.MeshBasicMaterial({transparent:true,opacity:.72,color:0xc9ffff}))
          ripple.rotation.x=-Math.PI/2
          const shadow=contact(scene,1.62,.87,.32)
          scene.add(fish)
          return {fish,ripple,shadow}
        })
      }
      girl.position.set(-11.576,.107,7.702)
      pet.position.set(-10.425,.107,7.751)
      girl.rotation.y=.11;pet.rotation.y=-.08
    }else{
      updateRod(elapsed,false)
      girl.position.set(-11.45,.107,5.46)
      pet.position.set(-10.32,.107,5.41)
    }
    for(const {fish,ripple,shadow} of school)fish.visible=ripple.visible=shadow.visible=enabled
  }
  function swim(){
    const scale=Math.min(1.35,ww/8.2)
    const phase=clamp((elapsed-splashAt)/1.3,0,1)
    const points=school.map(({fish,ripple,shadow},j)=>{
      const t=elapsed*1.63+j*1.8
      let x=-11+(j-1)*Math.min(3.23,ww*.294)+Math.sin(t*.68)*scale*.246
      let z=focusZ+(j===1?.231:.167)*hh/sin+.235*Math.cos(t)
      const chosen=catchIndex===j,escape=chosen&&escaped
      const pull=chosen&&!escaped?T.MathUtils.smootherstep(phase,.12,.94):0
      const jump=chosen?Math.sin(phase*Math.PI):0
      let y=-.072+.066*Math.sin(t*2)
      if(escape){
        x+=(j===0?-1:1)*ww*.97*phase*phase
        z+=3.73*phase
        y+=.38*jump
      }else if(chosen){
        x+=(girl.position.x-1.42-x)*pull
        z+=(girl.position.z+.95-z)*pull
        y+=(1.03-y)*pull+.66*jump
      }
      fish.visible=ripple.visible=shadow.visible=!escape||phase<1
      fish.position.set(x,y,z)
      fish.scale.setScalar(scale*(1-.36*pull))
      fish.userData.update(elapsed)
      fish.rotation.y=escape?(j===0?Math.PI:0):(j===2?Math.PI:0)+Math.sin(t)*.17
      fish.rotation.z=.08*Math.sin(t*2)+jump*.28+(j===2?-.72:.72)*pull
      shadow.position.set(x,-.288,z)
      ripple.position.set(x,-.284,z)
      const radius=scale*(.67+.15*(1+Math.sin(t*2)))
      ripple.scale.set(radius,radius*.65,1)
      ripple.material.opacity=(.51-.33*Math.sin(t*2))*(1-pull)
      return project(x,-.065,z)
    })
    updateRod(elapsed,true,school[catchIndex]?.fish.position,phase,escaped)
    return points
  }
  let previewRenderer,previewScene,previewCam,previewModel,previewId,spin=.25,spinAt=0

  function setPet(id,outfit,outside=true) {
    accompanies=outside
    far?.showCompanion(outside)
    if(!outside&&trick)stopTrick()
    if(pet)pet.visible=accompanies
    tube.visible=swimming&&accompanies
    if(petKey===id+outfit)return
    stopTrick()
    petId=id
    petKey=id+outfit
    const old=pet?.position.clone()
    if(pet){scene.remove(pet);disposeModel(pet)}
    pet=createPet(id,outfit);pet.visible=accompanies;pet.scale.setScalar(1.38);scene.add(pet)
    pet.position.copy(old||new T.Vector3(.935,0,2.138))
    pet.rotation.y=-.13
  }
  function updateGarden(plots){plotsNow=plots}

  const trickTime={dog:3,cat:2,bunny:2,fox:2.5,parrot:3.3,penguin:2.6}
  function perform(id){
    if(!accompanies||trick||play||intro||atlas||swimming||digging||fishing)return false
    move=null
    const start=pet.position.clone(),dx=start.x-girl.position.x,dz=start.z-girl.position.z
    trick={id,start,time:elapsed,yaw:pet.rotation.y,angle:Math.atan2(dx,dz),radius:Math.hypot(dx,dz),zoom:0}
    return true
  }
  function stopTrick(){
    if(!trick)return
    pet.position.copy(trick.start)
    pet.rotation.set(0,trick.start.x>girl.position.x?-.147:.183,0)
    pet.userData.update(elapsed,false,false)
    trick=null
  }
  function animateTrick(){
    const {id,start,time,yaw,angle,radius}=trick
    const age=elapsed-time,duration=trickTime[id],p=clamp(age/duration,0,1)
    const ease=x=>T.MathUtils.smoothstep(x,0,1)
    const fade=ease(Math.min(age,duration-age)/.48)
    trick.zoom=fade
    const rest=start.x>girl.position.x?-.147:.183
    const direction=yaw+Math.atan2(Math.sin(rest-yaw),Math.cos(rest-yaw))*ease(age/.29)
    pet.rotation.y=direction
    if(id==='parrot'){
      const u=clamp((p-.06)/.88,0,1)
      const a=angle+TAU*(u-.6*Math.sin(TAU*u)/TAU)
      const lift=ease(Math.min(p,1-p)/.24)
      const r=radius+(1.91-radius)*lift
      const heading=a+Math.PI/2
      const side=Math.atan2(Math.sin(heading-direction),Math.cos(heading-direction))
      const h=lift*(1.68+.51*Math.cos(a+Math.PI)+.103*Math.sin(p*TAU*3))
      pet.position.set(girl.position.x+Math.sin(a)*r,start.y+h,girl.position.z+Math.cos(a)*r)
      pet.rotation.set(-.085*lift,direction+side*lift,-.28*lift,'YXZ')
    }
    pet.userData.update(elapsed,false,false,p)
    if(p>=1)stopTrick()
  }
  function cameraPose(){
    const distance=Math.max(27,hh*.5*cos/sin+10)
    camera.position.set(focusX,sin*distance,cos*distance+focusZ)
    camera.lookAt(focusX,0,focusZ);camera.updateMatrixWorld()
  }
  // The ratio is kept so a resize with an unchanged size can be skipped: iPad
  // fires resize before the canvas has settled to its final height, and the
  // observer below fires again once it has. Re-entering with the same numbers
  // would only recompute the same projection.
  let pixelRatio
  function resize(){
    const w=canvas.clientWidth,h=canvas.clientHeight,dpr=window.devicePixelRatio||1
    if(!w||!h||(w===W&&h===H&&dpr===pixelRatio))return
    W=w;H=h;pixelRatio=dpr
    aspect=W/H
    ww=clamp(11.91*aspect,aspect<1?14:17.75,21.5)
    if(aspect<1)ww=13.55+aspect*3.3
    if(aspect>1.8)ww=11.91*aspect
    homeWidth=ww;hh=ww/aspect
    Object.assign(camera,{left:-ww/2,right:ww/2,top:hh/2,bottom:-hh/2})
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(Math.min(2,dpr,Math.sqrt(2650000/W/H)))
    renderer.setSize(W,H,false)
    cameraPose()
  }
  function project(x,y,z){
    return [( (x-focusX)/ww+.5)*W,(.5+((z-focusZ)*sin-y*cos)/hh)*H]
  }
  function toFloor(x,y){
    return [(x/W-.5)*ww+focusX,focusZ+(y/H-.5)*hh/sin]
  }
  function projection(){
    const visitWidth=T.MathUtils.lerp(homeWidth,Math.max(6.1,aspect*5.94),wishing?.zoom||0)
    const width=atDiver?(aspect>1?Math.max(11.45,aspect*7.15):Math.max(7.4,aspect*12.5)):
      sailing?Math.max(10,aspect*9):trail.target?Math.max(9.66,aspect*8.3):atlas?Math.max(61,aspect*40):fishing?Math.max(7.92,aspect*7.35):swimming?Math.max(11.86,aspect*9.96):digging?Math.max(11.56,aspect*7.79):visitWidth*(1-.31*(trick?.zoom||0))
    if(width!==ww){
      ww=width;hh=ww/aspect
      Object.assign(camera,{left:-ww/2,right:ww/2,top:hh/2,bottom:-hh/2})
      camera.updateProjectionMatrix()
    }
  }
  function moveTo(x,z,arrived=null,fast=false){
    if(play||intro||fishing||swimming||digging||atlas)return
    stopTrick()
    helloAt=-Infinity
    const steps=pathTo(girl.position.x,girl.position.z,x,z)
    if(!steps.length){arrived?.();return}
    goAt=elapsed
    const [u,v]=steps.at(-1)
    const speed=fast?clamp(Math.hypot(girl.position.x-u,girl.position.z-v)/2.15,6,16.5):5.28
    move={steps,arrived,speed}
    ring.position.set(u,floorAt(u,v)+.04,v)
  }
  const pickRay=new T.Raycaster()
  // Harvest and library controls sit above the canvas. Let a visible
  // character receive a tap through a faded tree, without moving its button.
  function actorBehindTree(id,x,y){
    if(!treeFade.faded(id))return
    pickRay.setFromCamera({x:2*x/W-1,y:1-2*y/H},camera)
    if(accompanies&&pickRay.intersectObject(pet,true).length)return 'trick'
    if(pickRay.intersectObject(girl,true).length)return 'girl'
  }
  function input(ev){
    if(inside||ocean||far||sailing||play||wishing||trail.target||intro||atlas||swimming||digging||fishing)return
    const x=ev.clientX,y=ev.clientY
    function hit(a,b,c,w,h){
      const [u,v]=project(a,b,c)
      return Math.abs(u-x)<Math.max(24,w*W/ww)&&Math.abs(v-y)<Math.max(26,h*H/hh)
    }
    if(accompanies&&hit(pet.position.x,pet.position.y+.87,pet.position.z,.83,.971))return onTap('trick',ev)
    if(hit(girl.position.x,1.33,girl.position.z,.762,1.086))return onTap('girl')
    // Only the visible soil, plants, water and mushroom characters are active.
    pickRay.setFromCamera({x:2*x/W-1,y:1-2*y/H},camera)
    if(pool.hit(pickRay))return onTap('pool')
    if(farm.hit(pickRay))return onTap('field')
    if(night&&harbor.hitLighthouse(pickRay))return onTap('lighthouse',ev)
    if(night&&farm.hitScarecrow(pickRay))return onTap('scarecrow',ev)
    if(glade.hit(pickRay))return onTap('mushrooms')
    if(!night&&guide.hit(pickRay))return onTap('dave')
    for(const [id,...args] of targets)if(hit(...args))return onTap(id)
    const [a,b]=toFloor(x,y)
    if(hit(visitor.position.x,visitor.position.y,visitor.position.z,1,.68)||(a> -4.6&&a< -2.5&&b>5.11))return onTap('fishing')
    if(a< -30&&Math.abs(b+14.95)<3.5)return onTap('mist')
    if(!walkable(a,b)&&Math.abs(a-girl.position.x)>7.4)return onTap('map')
    moveTo(a,b);onTap('walk')
  }
  // Touch browsers synthesize a click after pointerup. Open on that click so
  // it cannot land again on a freshly opened panel or its backdrop.
  canvas.addEventListener('click',input)
  // On iPad, the canvas height can settle after the window resize event has
  // already fired, which left the drawing buffer and the camera aspect stuck on
  // the portrait numbers after a rotation. The observer catches that second
  // change; `pageshow` covers a tab restored from the back/forward cache, which
  // never gets a resize at all.
  const sizeObserver=new ResizeObserver(resize)
  sizeObserver.observe(canvas)
  window.addEventListener('resize',resize)
  window.addEventListener('pageshow',resize)
  resize()
  function celebrate(){happyUntil=elapsed+1.55;inside?.cheer()}
  function startPlay(options){
    if(play)return
    play=createPlaytime({...options,done(){
      play.dispose()
      play=null
      options.done()
    }})
  }
  function pat(id){
    if(far)return far.pat()
    if(inside)return inside.pat(id)
    return perform(id)
  }
  function walk(o,dt,x,z,speed,rest){
    if(digging){o.position.y=floorAt(o.position.x,o.position.z);o.userData.update(elapsed,false,elapsed<happyUntil);return false}
    if(fishing){o.position.y=.107;o.userData.update(elapsed,false,elapsed<happyUntil);return false}
    const dx=x-o.position.x,dz=z-o.position.z,len=Math.hypot(dx,dz)
    const going=len>.045
    if(going){
      const k=Math.min(1,dt*speed/len),u=o.position.x+dx*k,v=o.position.z+dz*k
      if(!atlas&&(o.position.y<0||floorAt(u,v)<0)){
        if(o===girl)tracks.girl('player',o.position.x,o.position.z,u,v)
        else if(accompanies)tracks.pal(petId,o.position.x,o.position.z,u,v)
      }
      o.position.x=u;o.position.z=v
    }
    o.position.y=floorAt(o.position.x,o.position.z)
    const angle=(going?Math.atan2(dx,dz):rest)-o.rotation.y
    o.rotation.y+=Math.atan2(Math.sin(angle),Math.cos(angle))*Math.min(1,dt*10)
    o.userData.update(elapsed,going,elapsed<happyUntil)
    return going
  }
  function showPet(container,id,outfit){
    if(!container){previewRenderer?.domElement.remove();return}
    if(!previewRenderer){
      previewRenderer=new T.WebGLRenderer({alpha:true,antialias:true})
      previewCam=new T.OrthographicCamera(-1,1,1,-1,.1,20)
      previewCam.position.set(0,2.25,5);previewCam.lookAt(0,.72,0)
      previewScene=new T.Scene()
      lights(previewScene,false)
      previewScene.add(bedroom())
      contact(previewScene,1.74,.924,.392)
      const el=previewRenderer.domElement
      let drag=null,touch=null
      el.onpointerdown=e=>{touch=[e.clientX,e.clientY];drag=e.clientX;el.setPointerCapture(e.pointerId);celebrate();onTap('preview')}
      el.onpointermove=e=>{if(drag!==null){spin+=(e.clientX-drag)*.023;drag=e.clientX;spinAt=elapsed}}
      el.onpointerup=e=>{
        if(touch&&Math.hypot(touch[0]-e.clientX,touch[1]-e.clientY)<10)onTap('previewTouch',e)
        touch=null
      }
      el.onlostpointercapture=()=>{drag=null;touch=null}
    }
    if(previewId!==id+outfit){
      if(previewModel){previewScene.remove(previewModel);disposeModel(previewModel)}
      previewId=id+outfit
      previewModel=createPet(id,outfit)
      previewScene.add(previewModel)
      spin=0
    }
    container.append(previewRenderer.domElement)
  }
  function renderPet(){
    const el=previewRenderer.domElement
    const u=el.clientWidth,v=el.clientHeight
    if(!u||!v)return
    if(el.width!==u*2||el.height!==v*2){
      const k=1.30
      Object.assign(previewCam,{left:-k*u/v,right:k*u/v,top:k,bottom:-k})
      previewCam.updateProjectionMatrix();previewRenderer.setSize(u*2,v*2,false)
    }
    if(elapsed-spinAt>2)spin*=.945
    previewModel.rotation.y=spin+.192*Math.sin(elapsed*1.71)
    previewModel.userData.update(elapsed,false,elapsed<happyUntil)
    previewRenderer.render(previewScene,previewCam)
  }
  let last=0
  let paused=false
  function setPaused(value){paused=value;last=0}
  function frame(t){
    requestAnimationFrame(frame)
    if(paused)return
    if(intro){
      if(openingTime===null)openingTime=t
      let age=(t-openingTime)*.001
      if(t-last<22)return
      last=t
      intro.render(renderer,age,W,H)
      if(age>=intro.duration&&!waiting){waiting=true;onReady()}
      return
    }
    const large=previewRenderer?.domElement.isConnected
    const covered=canvas.parentElement.dataset.mode==='dialog'
    if(t-last<1000/(covered?large?30:8:50)-1)return
    const dt=Math.min(.072,(t-last)*.001)
    last=t;elapsed+=dt;clock.value=elapsed
    if(play){play.draw(renderer,dt,W,H);return}
    if(large)renderPet()
    if(!pet)return
    if(large&&t-(frame.background||0)<145)return
    frame.background=t
    if(far){far.draw(renderer,elapsed,W,H);return}
    if(dive){dive.draw(renderer,dt,W,H);return}
    if(ocean){ocean.draw(renderer,elapsed,W,H,depth);return}
    if(inside){inside.draw(renderer,elapsed,W,H);return}
    lighting(dt)
    tracks.update(t*.001,!digging&&!swimming&&!fishing&&!atlas&&!sailing)
    coast(elapsed)
    if(digging)digging.since+=dt
    harbor(elapsed,fishing,bridgeOpen,dark);forest(elapsed,woodLeft);glade(elapsed);apple(elapsed,appleLeft);pool(elapsed,swimming,dark);beach(elapsed,digging);farm(plotsNow,elapsed)
    pirate(elapsed,fishing,night)
    mermaid(elapsed,night)
    guide.update(elapsed,night||!!digging)
    if(sailing){
      sailing.update(elapsed)
      if(sailing){
        treeFade(dt,sin,cos,null,null)
        const boat=pirate.ship.position
        gulls(elapsed,dt,boat,null)
        focusX=boat.x;focusZ=boat.z-2.35
        projection();cameraPose()
        fireflies(elapsed,dark,focusX,focusZ)
        sun.position.set(focusX-6.8,12.5,focusZ+5);sun.target.position.set(focusX,0,focusZ)
        renderer.render(scene,camera)
        return
      }
    }
    const pos=girl.position
    if(move){
      const [x,z]=move.steps[0]
      if(!walk(girl,dt,x,z,move.speed,.075)){
        move.steps.shift()
        if(!move.steps.length){
          const cb=move.arrived
          move=null
          cb?.()
        }
      }
    }else walk(girl,dt,pos.x,pos.z,0,.088)
    if(wishing)animatePrayer()
    walkElf(dt)
    gulls(elapsed,dt,pos,elf.visible?elf.position:null)
    fountain.update(elapsed,wishing?.zoom||0,dark)
    ring.visible=!!move
    ring.scale.setScalar(1+.23*Math.cos(7*(elapsed-goAt)))
    let px=pos.x+(pos.x>1.32?-1.47:1.59),pz=pos.z+.192
    if(!walkable(px,pz))for(const [dx,dz] of [[-1.334,.16],[1.226,.17],[.26,1.332],[-.362,-1.18],[.9,.54],[-.87,.58],[0,.85]]){
      if(walkable(pos.x+dx,pos.z+dz)){px=pos.x+dx;pz=pos.z+dz;break}
    }
    if(swimming){
      pet.position.x=5.74+.16*Math.sin(elapsed*1.19)
      pet.rotation.y=.21+.17*Math.sin(elapsed*.85)
      pet.userData.update(elapsed,false,elapsed<happyUntil)
      pet.position.y=.052+.076*Math.sin(elapsed*3.124)
      tube.position.copy(pet.position);tube.position.y+=.27
      tube.rotation.z=.11*Math.cos(elapsed*2.7)
    }else if(trick)animateTrick()
    else if(!move||Math.hypot(pet.position.x-pos.x,pet.position.z-pos.z)>1.46){
      let tx=move?pos.x:px,tz=move?pos.z:pz
      // On open sand, follow beside the player so both trails remain visible.
      if(move&&pos.y<0&&accompanies){
        const [x,z]=move.steps[0],dx=x-pos.x,dz=z-pos.z,len=Math.hypot(dx,dz)
        const side=(pet.position.x-pos.x)*dz-(pet.position.z-pos.z)*dx<0?-1:1
        if(len>.04){
          const u=tx+side*1.09*dz/len,v=tz-side*1.09*dx/len
          if(sandAt(u,v)&&walkable(u,v)){tx=u;tz=v}
        }
      }
      walk(pet,dt,tx,tz,move?move.speed*1.11:5.61,px>pos.x?-.147:.183)
    }else pet.userData.update(elapsed,false,elapsed<happyUntil)
    shadowDog.visible=accompanies&&!swimming
    shadowGirl.position.copy(pos);shadowGirl.position.y+=.023
    shadowDog.position.copy(pet.position)
    if(trick?.id==='parrot')shadowDog.position.y=floorAt(pet.position.x,pet.position.z)
    shadowDog.position.y+=.022
    for(let i=0;i<3;i++){
      friends[i](elapsed*.87+i*4,...[[-2.08,.661,.29],[2.658,.812,1.01],[-4.69,.617,3.31]][i])
    }
    const oldWidth=ww
    projection()
    if(atlas){focusX=0;focusZ=-11.87}
    else if(fishing){focusX=-11;focusZ=8.05}
    else if(swimming){focusX=10.62;focusZ=-21.32}
    else if(digging){focusX=13.25;focusZ=8.29}
    else{
      const area=region(pos.x,pos.z)
      let cx=pos.x+.656,cz=pos.z-2.56
      if(area==='mist'){cx=pos.x-.5;cz=pos.z-2.3}
      if(area==='shipyard'){cx=pos.x-1.04;cz=pos.z-2.35}
      if(area==='beach'){cx=pos.x+1.17;cz=pos.z+.67}
      if(area==='pool')cz=pos.z-3.92
      if(area==='cove'){cx=pos.x-.53;cz=pos.z-2.08}
      if(area==='harbor')cz=pos.z-1.34
      if(area==='fountain'){cx=pos.x*.57+.35;cz=pos.z-3.58}
      if(atDiver){
        cx=pos.x+(aspect>1?-ww*.224:.38)
        cz=pos.z-1.36+(aspect>1?0:hh*.367)
      }
      if(wishing){
        cx=T.MathUtils.lerp(cx,spring[0]-.34,wishing.zoom)
        cz=T.MathUtils.lerp(cz,spring[1]-2.47,wishing.zoom)
      }
      if(trail.target){
        cx=(pos.x+trail.target.x)*.5+.43
        cz=(pos.z+trail.target.z)*.5-2.08
      }
      if(trick){
        const orbit=trick.id==='parrot'
        const x=orbit?pos.x:pos.x*.31+pet.position.x*.69
        const z=orbit?pos.z-2.56:pet.position.z-1.46
        cx+=(x-cx)*trick.zoom;cz+=(z-cz)*trick.zoom
      }
      if(oldWidth!==ww){focusX=cx;focusZ=cz}
      const k=1-Math.exp(-dt*(move?.speed>7?7.9:4.7))
      focusX+=(cx-focusX)*k;focusZ+=(cz-focusZ)*k
    }
    const sx=Math.round(focusX*4)/4,sz=Math.round(focusZ*4)/4
    sun.position.set(sx-6.8,12.5,sz+5)
    sun.target.position.set(sx,0,sz)
    sun.castShadow=!atlas&&dark<1
    fireflies(elapsed,dark,focusX,focusZ)
    cameraPose()
    treeFade(dt,sin,cos,pos,accompanies?pet.position:null)
    onMove(project,pet.position,move!==null||play!==null||trick!==null,elapsed,fishing?swim():null,pos,trail.target?trail.update(elapsed,project):null,elf.visible?elf.position:null)
    renderer.render(scene,camera)
  }
  requestAnimationFrame(frame)
  return {refreshPlayer,setPaused,setNight,setPet,setHome,walkInside:(x,y)=>inside?.walk(x,y),showPet,celebrate,pat,startPlay,petAt:(x,y)=>far?far.petAt(x,y):inside?.petAt(x,y),moveTo,updateGarden,project,setFishing,
    startPrayer,seekElf,greetElf,updateTrees,actorBehindTree,setSailing,setOcean,
    startFar,stopFar,walkFar:(x,y)=>far?.walk(x,y),seekStar:()=>far?.findStar(),openBridge:open=>{bridgeOpen=open},
    setTrail(k){trail.stage(k,elapsed)},
    setAtlas(value){atlas=value},
    setSeaside,
    suit:on=>suit(on),setDive(value){dive=value},setOutfitting(value){atDiver=value},
    skip(){if(intro){openingTime=performance.now()-intro.duration*1000}},
    enter(){if(intro){intro.dispose();intro=null;last=0}},
    cancelMove(){stopTrick();if(!play)move=null},
    get playing(){return !!play||!!wishing}}
}

