// The balloon clown who waits beside the plaza fountain with seven balloons.
// Built from the same rounded, batched paper-toy forms as the island's other characters.
import * as T from 'three'
import {batch,group,mesh,ball,cyl,stick} from './shapes.js'
import {BALLOONS} from './balloon.js'

const sides=[-1,1]
const C=Object.fromEntries(BALLOONS.map(b=>[b.key,b.color]))
const skin=0xffc79a,blush=0xff8a6e,ink=0x2a1822,cream=0xfff6dd,honey=0xffbe25
const yellow=0xffd23f,yellowDeep=0xf2a51f,shoe=0x9c2d3d,white=0xfff8e8,twine=0xd8b089
const calm=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches

function turned(g,c,x,y,z,profile,depth=1){
  const shape=profile.map(([r,h])=>new T.Vector2(r,h))
  return mesh(g,new T.LatheGeometry(shape,14).scale(1,1,depth),c,x,y,z)
}
function seam(g,c,points,r){
  const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
  mesh(g,new T.TubeGeometry(path,10,r,6),c)
}

function faceModel(){
  const head=group(),eyes=group(),smile=group()
  ball(head,skin,0,-.011,.03,.472,.412,.404,25)
  for(const s of sides){
    // Puffy rainbow wig tufts frame the face.
    ball(head,C.orange,s*.43,.06,-.02,.135,.2,.16,14)
    ball(head,C.blue,s*.345,-.07,-.17,.2,.2,.17,14)
    ball(head,C.yellow,s*.2,.2,-.22,.2,.16,.16,14)
    ball(head,skin,s*.452,-.11,.04,.075,.1,.07)
    ball(head,0xffcfad,s*.476,-.1,.09,.036,.05,.026)
    const cheek=group(head,s*.29,-.13,.322)
    cheek.rotation.set(.22,s*.6,0)
    ball(cheek,blush,0,0,0,.085,.05,.017)
    const eye=group(eyes,s*.175,0,0)
    eye.rotation.set(.09,s*.3,0)
    ball(eye,0xfff6e8,0,-.006,-.007,.082,.1,.032,15)
    ball(eye,ink,0,0,0,.074,.092,.034,15)
    ball(eye,0x4a3428,0,-.016,.008,.06,.07,.028,14)
    ball(eye,ink,0,.008,.015,.056,.068,.026,13)
    ball(eye,0xffffff,-.02,.036,.04,.021,.024,.008)
    ball(eye,0xffe9c4,.025,-.03,.036,.011,.011,.006)
  }
  // A round red nose, a painted clown smile and an open laugh for greetings.
  ball(head,C.red,0,-.105,.44,.08,.068,.064,16)
  ball(head,0xff9d8e,-.022,-.086,.484,.026,.019,.013,10)
  seam(head,ink,[[-.145,-.178,.412],[-.078,-.228,.402],[0,-.242,.398],[.078,-.228,.402],[.145,-.178,.412]],.016)
  ball(smile,0x8e2929,0,-.222,.404,.11,.075,.024,14).rotation.x=.34
  ball(smile,0xff8f68,0,-.252,.408,.062,.03,.014,12).rotation.x=.34
  // A honey brim and a three-pointed party hat.
  const brim=mesh(head,new T.TorusGeometry(.352,.058,6,20),honey,0,.286,-.012)
  brim.rotation.x=Math.PI/2;brim.scale.set(1,.86,1)
  cyl(head,C.blue,0,.52,-.012,.018,.195,.44,12)
  ball(head,honey,0,.765,-.012,.075,.075,.075,12)
  ball(head,0xfff3c0,-.02,.788,.02,.022,.022,.012,10)
  for(const [s,c] of [[-1,C.red],[1,C.yellow]]){
    const horn=group(head,s*.19,.4,-.012)
    horn.rotation.z=-s*.78
    cyl(horn,c,0,.21,0,.018,.155,.42,12)
    ball(horn,honey,0,.46,0,.058,.058,.058,12)
  }
  const model=batch(head),open=batch(eyes),happy=batch(smile)
  open.position.set(0,-.048,.402)
  model.add(open,happy)
  return {model,open,happy}
}

function tunic(){
  const b=group()
  // Sunny tunic with a blue belt, honey buckle, candy buttons and a cream ruff.
  turned(b,yellow,0,0,0,[[0,-.055],[.262,-.05],[.3,-.005],[.258,.125],[.225,.29],[.205,.37],[0,.442]],.86)
  cyl(b,yellowDeep,0,-.022,0,.298,.306,.062,20).scale.z=.862
  cyl(b,C.blue,0,.075,0,.288,.294,.072,20).scale.z=.864
  ball(b,honey,0,.075,.252,.055,.055,.03,12)
  for(const [y,z,c] of [[.305,.2,C.red],[.218,.214,C.blue],[.135,.224,C.green]])ball(b,c,0,y,z,.042,.042,.03,12)
  for(let n=0;n<8;n++){const a=(n+.5)*Math.PI/4;ball(b,cream,Math.sin(a)*.172,.408,Math.cos(a)*.152,.086,.076,.076,12)}
  ball(b,skin,0,.452,0,.135,.125,.12,16)
  return batch(b)
}

function leg(){
  const g=group()
  ball(g,skin,0,-.15,0,.072,.16,.07)
  ball(g,C.blue,0,-.03,0,.112,.12,.112,14)
  cyl(g,cream,0,-.235,0,.094,.09,.2,14)
  cyl(g,C.red,0,-.205,0,.097,.093,.028,14)
  cyl(g,C.red,0,-.265,0,.093,.09,.028,14)
  cyl(g,cream,0,-.335,0,.106,.1,.058,14)
  ball(g,shoe,0,-.415,.036,.13,.072,.18,14)
  ball(g,honey,0,-.41,.14,.075,.044,.06,12)
  return batch(g)
}

function arm(s){
  const a=group(),f=group()
  ball(a,skin,0,-.115,0,.066,.125,.068)
  ball(a,yellow,0,-.065,0,.106,.114,.109)
  cyl(a,s<0?C.blue:C.red,0,-.122,0,.099,.092,.045,15)
  ball(f,skin,0,-.054,0,.068,.12,.071)
  ball(f,skin,0,-.159,0,.094,.113,.083)
  ball(f,skin,-s*.068,-.148,.031,.045,.056,.041)
  const upper=batch(a),lower=batch(f)
  lower.position.y=-.199
  upper.add(lower)
  return {upper,lower}
}

// The seven balloons fan out from the raised left hand; angles run left to right.
const ANGLES=[.62,.4133,.2067,0,-.2067,-.4133,-.62]
const ROPES=[1.38,1.28,1.36,1.2,1.34,1.28,1.38]
const DRIFTS=[.55,-.45,.5,-.6,.45,-.5,.6]
const FLY=3.4,FLY_RISE=15

export function createClown(){
  const root=group(),body=tunic()
  const {model:head,open,happy}=faceModel()
  const legs=sides.map(leg),arms=sides.map(arm)
  root.add(body)
  root.scale.setScalar(1.02)
  body.add(head)
  head.position.set(0,.855,.012)
  for(let i=0;i<2;i++){
    legs[i].position.set(sides[i]*.115,0,0)
    arms[i].upper.position.set(sides[i]*.205,.33,0)
    body.add(legs[i],arms[i].upper)
  }
  // The left arm holds the balloon bunch high and steady.
  arms[0].upper.rotation.set(-2.15,0,-.72)
  arms[0].lower.rotation.set(-.5,0,-.18)
  root.updateMatrixWorld(true)
  const grip=new T.Vector3(0,-.2,0)
  arms[0].lower.localToWorld(grip)
  body.worldToLocal(grip)
  const holder=group(body,grip.x,grip.y,grip.z)
  const balloons=BALLOONS.map((info,i)=>{
    const pivot=group(holder)
    pivot.rotation.z=ANGLES[i]
    const raw=group(),rope=ROPES[i],color=info.color
    stick(raw,twine,[0,0,0],[0,rope,0],.013,.013,6)
    ball(raw,color,0,rope+.02,0,.045,.05,.04,10)
    ball(raw,color,0,rope+.17,0,.2,.25,.18,16)
    ball(raw,white,-.06,rope+.235,.168,.05,.066,.03,10)
    pivot.add(batch(raw))
    return {key:info.key,pivot,angle:ANGLES[i],drift:DRIFTS[i],rope,flying:false,t0:0,done:null,phase:i*.9}
  })
  const list=balloons,byKey=new Map(balloons.map(b=>[b.key,b]))
  let lastT=0,flyingNow=null
  const aim=new T.Euler(),wave=new T.Quaternion()
  root.userData.update=(t,greeting=0,walking=false)=>{
    const {sin,cos}=Math,{smoothstep,lerp}=T.MathUtils
    lastT=t
    const raise=smoothstep(greeting,0,.225)*(1-smoothstep(greeting,.78,1))
    const swish=sin((greeting-.18)*Math.PI*10)
    const breath=sin(t*2.15)
    const stride=walking?sin(t*9.5)*(1-raise):0
    body.position.y=.449+.013*breath+.044*raise+.03*Math.abs(stride)
    body.rotation.set(0,.03*sin(t*.9),.02*raise+.027*stride)
    head.position.y=.855+.012*sin(t*2.15+.4)
    head.rotation.set(-.05+.018*cos(t*2.05),.09*sin(t*.83)+raise*.05,.035*sin(t*1.3)+raise*(.09+.025*swish))
    const smile=greeting>.151&&greeting<.802
    happy.visible=smile
    open.visible=!smile
    open.scale.y=1-.95*Math.max(0,1-Math.abs(t%4.13-3.02)*10)
    for(let i=0;i<2;i++){
      legs[i].rotation.x=sides[i]*stride*.61
      if(i===0)continue
      const s=sides[i],{upper,lower}=arms[i]
      const swing=-.16+.03*sin(t*2.15)+s*.02-s*stride*.5
      const z=s*(.32+.026*cos(t*2.15))
      upper.rotation.set(swing,0,z)
      lower.quaternion.identity()
      if(raise){
        upper.rotation.set(lerp(swing,-2.22,raise),0,lerp(z,1.06,raise))
        // Aim the forearm relative to the body while the shoulder lifts.
        wave.copy(upper.quaternion).invert()
        lower.quaternion.setFromEuler(aim.set(-2.95,0,.72+.46*swish))
        wave.multiply(lower.quaternion)
        lower.quaternion.identity().slerp(wave,raise)
      }
    }
    for(const b of list){
      if(b.flying){
        const dur=calm?.2:FLY
        const u=Math.min(1,(t-b.t0)/dur)
        if(calm){
          b.pivot.position.set(0,1.4*u,0)
          b.pivot.rotation.z=b.angle*(1-u)
          b.pivot.scale.setScalar(1-.25*u)
        }else{
          // Physics: buoyant climb that accelerates away from the hand, nose kept
          // upright with the string hanging below, a light breeze sway that fades
          // as the balloon drifts out of sight.
          const e=u*(1+u)/2
          b.pivot.position.set(b.drift*e,FLY_RISE*e,b.drift*.25*e)
          const settle=Math.min(1,e*1.6)
          b.pivot.rotation.z=b.angle*(1-settle)+.09*Math.sin(u*Math.PI*4)*(1-u)
          if(u>.92)b.pivot.scale.setScalar(Math.max(.7,1-.3*((u-.92)/.08)))
        }
        if(u>=1){
          b.pivot.visible=false
          b.flying=false
          if(flyingNow===b)flyingNow=null
          const done=b.done
          b.done=null
          if(done)done()
        }
      }else if(b.pivot.visible){
        b.pivot.rotation.z=b.angle+.035*(calm?0:Math.sin(t*1.7+b.phase))
      }
    }
  }
  root.userData.release=(key,done)=>{
    const b=byKey.get(key)
    if(!b||b.flying||!b.pivot.visible)return false
    b.flying=true
    b.done=done||null
    b.t0=lastT
    flyingNow=b
    return true
  }
  // The camera's aim while a balloon is aloft: the balloon's world-space centre,
  // or null once it has slipped out of sight so the view hands back to the child.
  const focusV=new T.Vector3()
  root.userData.flyingFocus=()=>{
    if(!flyingNow)return null
    flyingNow.pivot.updateWorldMatrix(true,false)
    focusV.set(0,flyingNow.rope+.2,0)
    flyingNow.pivot.localToWorld(focusV)
    return {x:focusV.x,y:focusV.y,z:focusV.z}
  }
  root.userData.flyingTilt=()=>{
    if(!flyingNow)return null
    return flyingNow.pivot.rotation.z
  }
  root.userData.setBalloons=(keys=[])=>{
    const want=new Set(keys)
    for(const b of list){
      if(b.flying)continue
      const show=want.has(b.key)
      if(show&&!b.pivot.visible){
        b.pivot.position.set(0,0,0)
        b.pivot.rotation.z=b.angle
        b.pivot.scale.setScalar(1)
        b.pivot.visible=true
      }else if(!show&&b.pivot.visible)b.pivot.visible=false
    }
  }
  root.userData.visibleBalloons=()=>list.filter(b=>b.pivot.visible).map(b=>b.key)
  root.userData.update(0)
  return root
}
