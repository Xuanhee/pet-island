import * as T from 'three'
import {createPlayer,createPet} from './characters.js'
import {TAU,group,mesh,box,ball,cyl,batch,contact,randomSequence} from './shapes.js'

const {smoothstep:ease,lerp}=T.MathUtils
const phase=(t,a,b)=>T.MathUtils.clamp((t-a)/(b-a),0,1)
function jump(t,a,b){
  const u=phase(t,a,b)
  return 4*u*(1-u)
}
const cream=0xfff6d9, gold=0xffbd28, coral=0xff5946, aqua=0x31bbeb

// A play mat by a sunny wall, or a little flower meadow. Bake all the scenery
// into one mesh, with no need for a second renderer or a live shadow pass.
function setting(indoors){
  const g=group(),rand=randomSequence(783)
  if(indoors){
    box(g,0xc48048,0,-.14,3,24,.13,12)
    const boards=[0xfcc78a,0xffd49e,0xffd099,0xfabe7d]
    for(let row=0;row<21;row++)for(let k=-3;k<=3;k++){
      box(g,boards[(row+k+3)%4],k*2.64+(row%3-1)*.79,-.086,row*.57-2,2.628,.064,.56)
    }
    box(g,0xffebbb,0,3,-2.24,22,6,.15)
    for(let k=-17;k<=17;k++)box(g,0x6fd0bf,.56*k,.43,-2.13,.556,1,.116,.043)
    for(const y of [.02,.91])box(g,0x3ca995,0,y,-2.054,21,.12,.12,.04)
    for(let k=-9;k<=9;k++){
      const x=k*.91,y=1.412+.12*(k%2)
      ball(g,0xffcd8e,x,y,-2.142,.133,.108,.026)
      for(const d of [-1,0,1])ball(g,0xffcd8e,x+d*.119,y+.156-.05*Math.abs(d),-2.142,.053,.066,.023)
    }
    for(const [r,c,y] of [[2.48,0xb4784c,-.043],[2.42,coral,-.03],[2.32,cream,-.022],[2.25,gold,-.014],[2.05,0xffde79,-.008]]){
      cyl(g,c,0,y,.2,r,r,.014,64).scale.z=.746
    }
    for(let j=0;j<40;j++){
      const a=TAU*j/40
      ball(g,cream,Math.sin(a)*2.15,-.006,.2+Math.cos(a)*1.6,.079,.01,.022).rotation.y=a
    }
  }else{
    box(g,0x9dd64c,0,-.08,0,26,.16,22)
    for(let j=0;j<270;j++){
      const x=rand()*9-4.5,z=rand()*9-4.5
      ball(g,j%2?0xcde65a:0x8cc83e,x,.002,z,rand()*.06+.033,.004,.041,6)
    }
    for(let k=-12;k<=12;k++){
      const x=k*.8
      ball(g,0x429d5a,x,.75,-3.84,1+rand()*.63,1+rand()*1.72,1.09)
      ball(g,0x78c642,x,.41,-3.06,.71,.56+rand()*.49,.69)
    }
    for(const y of [.25,.656])box(g,0xc78b58,0,y,-2.42,22,.18,.09)
    for(let k=-12;k<=12;k++){
      const x=k*.68
      box(g,0xffe8b9,x,.455,-2.334,.21,.993,.12,.045)
      ball(g,0x995f3c,x,.657,-2.267,.036,.036,.015)
    }
  }
  for(const side of [-1,1]){
    const x=2.56*side
    if(indoors){
      cyl(g,0xe76748,x,.24,-1.51,.457,.342,.58,16)
      cyl(g,0xff9b5c,x,.47,-1.51,.497,.497,.175,16)
    }
    for(let k=0;k<10;k++){
      const leaf=ball(g,k%2?0x51ad57:0x87c345,x+(rand()-.5)*.81,.42+rand()*.45,-1.657+rand()*.28,.201,.614,.198)
      leaf.rotation.z=1.3*(rand()-.5)
    }
  }
  for(let j=0;j<(indoors?6:42);j++){
    const x=j%2?1:-1,z=j<6?-1.47:-2+rand()*5
    const flower=group(g,x*(j<6?2.182+.326*(j%3):2.5+rand()*1.63),j<6?1.04+.264*(j%3===1):.13,z)
    flower.rotation.x=-.44
    const color=[cream,0xff9bb6,0xff7552][j%3]
    for(let i=0;i<5;i++){
      const a=i*TAU/5
      ball(flower,color,.119*Math.sin(a),.119*Math.cos(a),0,.09,.093,.07,7)
    }
    ball(flower,gold,0,0,.039,.105,.103,.091)
  }
  return batch(g)
}

function makeToy(toy){
  const g=group()
  if(toy==='ball'){
    const colors=[aqua,cream,coral,gold]
    for(let k=0;k<8;k++){
      mesh(g,new T.SphereGeometry(.309,7,24,k*TAU/8,TAU/8),colors[k%4])
    }
    for(const side of [-1,1])ball(g,cream,0,.298*side,0,.094,.021,.094,16)
  }else if(toy==='duck'){
    ball(g,0xffc11c,0,-.106,0,.362,.237,.434,20)
    ball(g,0xffd526,0,.182,.161,.272,.277,.266,20)
    ball(g,0xff781b,0,.128,.414,.196,.071,.161,16)
    ball(g,0xeb5621,0,.076,.4,.166,.04,.127,16)
    ball(g,gold,0,-.024,-.343,.164,.134,.183,14).rotation.x=.54
    for(const side of [-1,1]){
      ball(g,0x472231,.152*side,.23,.37,.045)
      ball(g,cream,.144*side,.251,.401,.014)
      ball(g,0xff9657,.208*side,.14,.314,.049,.031,.046)
      ball(g,0xffde34,.333*side,-.117,-.027,.078,.128,.238,14).rotation.x=.35
    }
  }else{
    ball(g,coral,0,0,0,.466,.078,.466,32)
    ball(g,cream,0,.024,0,.385,.07,.385,32)
    ball(g,gold,0,.041,0,.355,.063,.355,32)
    ball(g,aqua,0,.072,0,.292,.046,.292,32)
    for(let k=0;k<5;k++){
      const a=k*TAU/5
      ball(g,cream,.093*Math.sin(a),.114,.093*Math.cos(a),.057,.009,.123).rotation.y=a
    }
  }
  const o=batch(g)
  o.material.roughness=.47
  return o
}

// A little trail of hearts when they finish playing.
function hearts(scene){
  const shape=new T.Shape()
  shape.moveTo(0,-1)
  shape.bezierCurveTo(-2.21,.56,-.49,1.55,0,.55)
  shape.bezierCurveTo(.49,1.55,2.21,.56,0,-1)
  const geo=new T.ExtrudeGeometry(shape,{depth:.19,bevelThickness:.1,bevelSize:.071,bevelSegments:2})
  const material=new T.MeshStandardMaterial({color:0xff4566,roughness:.57})
  const list=Array.from({length:5},()=>mesh(scene,geo,material))
  return t=>list.forEach((o,j)=>{
    const u=phase(t,2.72+j*.121,3.72+j*.121),a=j*2.42
    o.position.set(.06+Math.sin(a)*(.32+.62*u),1.21+1.39*u,.87)
    o.scale.setScalar(Math.sin(u*Math.PI)*(.121+.036*(j%2)))
    o.rotation.set(-.38,.36*Math.sin(8*u),.24*Math.sin(a))
  })
}

// Squeaks and small impact glints make each catch readable even with sound off.
function accents(scene,duck){
  const g=group()
  if(duck){
    ball(g,coral,-.086,-.117,0,.109,.074,.046).rotation.z=.32
    box(g,coral,0,.046,0,.048,.336,.047,.018)
    ball(g,coral,.068,.162,0,.111,.054,.036).rotation.z=-.57
  }else{
    for(const a of [0,Math.PI/2])ball(g,0xffda34,0,0,0,.059,.196,.034).rotation.z=a
    ball(g,cream,0,0,.021,.051,.051,.033)
  }
  const symbol=batch(g)
  symbol.material.emissive.set(duck?0x5a0800:0x886600)
  const notes=[symbol,symbol.clone(),symbol.clone()]
  scene.add(...notes)
  return (age,x,y)=>notes.forEach((o,k)=>{
    const u=phase(age,.079*k,.535+.079*k),side=k-1
    o.position.set(x+side*(.291+.56*u),y+.151+.718*u-.231*Math.abs(side),.75)
    o.rotation.set(-.41,0,-side*.44+.18*Math.sin(u*7))
    o.scale.setScalar(Math.sin(Math.PI*u)*(.66-.1*Math.abs(side)))
    o.visible=u>0&&u<1
  })
}

export function createPlaytime({id,outfit,equip,toy,night,indoors,done}){
  const scene=new T.Scene(),cam=new T.OrthographicCamera(-3,3,2,-2,.1,42)
  const floor=setting(indoors)
  const girl=createPlayer(),pal=createPet(id,outfit,null,equip),item=makeToy(toy)
  const sky=new T.HemisphereLight(night?0xb0c1ff:0xfffaee,night?0xaea4f8:0xffdfbf,night?.99:1.71)
  const sun=new T.DirectionalLight(night?0x88a8ff:0xffefd7,night?.56:2.18)
  sun.position.set(-5,9,5)
  const rim=new T.DirectionalLight(night?0x70dffe:0xfffff2,night?1.22:.71)
  rim.position.set(4,6,-7)
  if(night){
    const glow=new T.PointLight(indoors?0xffc16b:0xffe872,9,5.5,1.47)
    glow.position.set(0,2.179,1.61)
    scene.add(glow)
  }
  scene.background=new T.Color(night?0x323361:indoors?0xffeac1:0x80c967)
  scene.add(sky,sun,rim,floor,girl,pal,item)
  const shadows=[contact(scene,1.43,1),contact(scene,1.54,1.03),contact(scene,1.04,.76)]
  const floatHearts=hearts(scene)
  const disc=toy==='frisbee',duck=toy==='duck',ballGame=toy==='ball'
  const glint=accents(scene,duck)
  const body=girl.children[0],arm=body.children.find(o=>o.isGroup&&o.position.x>0&&o.position.y>0)
  const elbow=arm.children[0],palm=elbow.children[0]
  const start=new T.Vector3(),target=new T.Vector3(),matPoint=new T.Vector3(.06,.31,.67)
  const launch=.5,hit=disc?1.43:1.65
  let t=0,end=false,disposed=false
  function animate(){
    const ready=ease(t,0,.222),swing=ease(t,.22,launch),reach=ready*(1-ease(t,.6,.997))
    const cheer=ease(t,2.617,3.08)
    const catchBall=ballGame?ease(t,2.17,2.477)*(1-ease(t,2.62,2.91)):0
    girl.position.set(-1.163,0,0)
    girl.rotation.y=.39-.22*cheer
    girl.userData.update(t,0,t>=2.79)
    body.rotation.z+=.161*ready-.221*swing+.06*ease(t,.5,.9)
    arm.rotation.z=lerp(arm.rotation.z,1.55,.21+.79*Math.max(reach*swing,catchBall))
    arm.rotation.x=-.53+.65*ready-1.21*swing+.96*ease(t,.67,.99)-.79*catchBall
    elbow.rotation.x=-.35-.221*reach
    if(t<launch||!start.lengthSq())palm.getWorldPosition(start).add(new T.Vector3(.204,.073,.18))
    const hop=disc?.741*jump(t,1.037,1.812):ballGame?.245*jump(t,1.363,1.85):
      .317*jump(t,.81,1.27)+.402*jump(t,1.55,2.03)
    const approach=disc?ease(t,.51,1.48):duck?ease(t,.56,1.05):ease(t,.64,1.59)
    const forward=disc?ease(t,1.56,2.49):duck?ease(t,1.424,1.951):ease(t,1.95,2.611)
    const retreat=ease(t,2.544,3.207)
    const walk=(t>.6&&t<1.56)||(t>1.67&&t<2.581)
    pal.position.set(1.362-(disc?.016:.39)*approach-(disc?1.01:duck?.29:.47)*forward+.115*retreat,hop,.16+.165*forward)
    pal.rotation.y=-.486-.421*approach+.69*retreat
    pal.userData.update(t,walk?.74:0,t>2.66)
    const p=item.position
    if(duck){
      const u=phase(t,launch,1.009),nudge=ease(t,1.036,1.46),toss=ease(t,1.773,2.424)
      p.copy(start).lerp(target.set(.273,.344,.677),u)
      p.x+=-.549*nudge+.324*toss
      p.y+=.256*jump(t,launch,1.009)+.135*jump(t,1.037,1.431)+.414*jump(t,1.774,2.48)
      item.rotation.set(.16*Math.sin(t*13),.712-1.44*toss,.304*Math.sin(t*11)*nudge)
      const squash=jump(t,1.011,1.24)+jump(t,1.691,1.907)
      item.scale.set(1+.17*squash,1-.311*squash,1+.17*squash)
      p.y-=.093*squash
      glint(t<1.75?t-1.02:t-1.771,0,1.04)
    }else if(ballGame){
      const bounce=1.088,back=2.499
      if(t<=bounce){
        p.copy(start).lerp(matPoint,phase(t,launch,bounce))
        p.y+=.625*jump(t,launch,bounce)
      }else if(t<hit){
        p.copy(matPoint).lerp(target.set(.34,.905,.621),phase(t,bounce,hit))
        p.y+=.404*jump(t,bounce,hit)
      }else{
        p.copy(target.set(.34,.905,.621)).lerp(palm.getWorldPosition(start).add(new T.Vector3(.192,.082,.147)),phase(t,hit,back))
        p.y+=.893*jump(t,hit,back)
      }
      item.rotation.set(.81,1.54+8*jump(t,launch,back),.77)
      const squash=jump(t,1.038,1.128)
      item.scale.setScalar(1-.106*squash)
      glint(t<hit?t-bounce:t-hit,.344,t<hit?.413:1.316)
    }else{
      const u=phase(t,launch,hit),drop=ease(t,2.247,2.59)
      target.set(pal.position.x-.524,pal.position.y+.61,pal.position.z+.471)
      p.copy(start).lerp(target,u)
      p.y+=.653*jump(t,launch,hit)
      p.lerp(target.set(-.17,.079,.849),drop)
      item.rotation.set(.205+.24*jump(t,launch,hit)-.205*drop,18*Math.min(1.74,t),-.216*(1-drop))
      glint(t-hit,1.198,1.866)
    }
    floatHearts(t)
    for(const [index,obj] of [girl,pal,item].entries()){
      const {x,y,z}=obj.position,shadow=shadows[index]
      shadow.position.set(x,.012,z)
      shadow.material.opacity=.431/(1+1.83*Math.max(0,index===2?y-.218:y))
    }
  }

  function draw(renderer,dt,width,height){
    if(disposed||!width||!height)return
    t=Math.min(3.84,t+Math.max(0,dt))
    const ratio=width/height,w=Math.max(4.437,ratio*3.926)*(1-.069*ease(t,2.514,3.724)),h=w/ratio
    const pitch=.479,look=.969
    cam.position.set(0,look+17*Math.sin(pitch),17*Math.cos(pitch))
    cam.lookAt(0,look,0)
    Object.assign(cam,{left:-w/2,right:w/2,top:h/2,bottom:-h/2})
    cam.updateProjectionMatrix()
    animate()
    renderer.render(scene,cam)
    if(t>=3.84&&!end){
      end=true
      done?.()
    }
  }
  function dispose(){
    if(disposed)return
    disposed=true
    const geometries=new Set(),materials=new Set()
    scene.traverse(o=>{
      if(!o.isMesh)return
      // contact() reuses a shared unit plane and shadow texture.
      if(!shadows.includes(o))geometries.add(o.geometry)
      materials.add(o.material)
    })
    geometries.forEach(g=>g.dispose())
    materials.forEach(m=>m.dispose())
    scene.clear()
  }
  return {draw,dispose}
}
