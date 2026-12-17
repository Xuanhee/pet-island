import * as T from 'three'
import {group,mesh,ball,box,cyl,stick,batch,TAU} from './shapes.js'

const {sin,cos,PI}=Math
const {smoothstep,lerp}=T.MathUtils
const ink=0x21335a,wood=0x8f482a,wicker=0xe99948,straw=0xffcc75,rope=0xffe1a6
const gold=0xffbd24,lemon=0xffe555,aqua=0x13b9ac,teal=0x116783,sea=0x16405a
const tom=0xff4c3a,red=0xd42d34,milk=0xfff9dc
const guide=[.142,2.345,0]

function hoop(g,c,x,y,z,r,tube,flat=false,n=18){
  const ring=mesh(g,new T.TorusGeometry(r,tube,6,n),c,x,y,z)
  if(flat)ring.rotation.x=PI/2
  return ring
}
function curve(g,c,points,r){
  const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
  return mesh(g,new T.TubeGeometry(path,14,r,6),c)
}
function bobber(){
  const g=group()
  ball(g,red,0,0,0,.114,.156,.114,14)
  ball(g,tom,0,.041,0,.114,.125,.114,14)
  cyl(g,milk,0,-.004,0,.123,.121,.088,14)
  cyl(g,gold,0,.156,0,.035,.041,.164,10)
  ball(g,lemon,0,.246,0,.042)
  ball(g,milk,-.041,.089,.094,.024,.036,.015)
  return batch(g)
}
function pole(){
  const g=group()
  cyl(g,ink,0,-.022,0,.051,.061,.699,12)
  for(let i=0;i<7;i++)cyl(g,i%2?wood:wicker,0,-.282+.065*i,0,.061,.066,.066,12)
  for(const y of [-.35,.192,.301])cyl(g,gold,0,y,0,.071,.071,.052,12)
  ball(g,teal,0,-.362,0,.073,.058,.073,11)
  // An arched tip and four eyelets guide the line from the reel.
  const sections=[[0,.294,0],[0,.904,0],[.013,1.445,0],[.045,1.976,0],[.106,2.348,0]]
  const widths=[.053,.043,.032,.023,.015]
  for(let i=0;i<4;i++){
    const a=sections[i],b=sections[i+1]
    stick(g,i%2?teal:aqua,a,b,widths[i],widths[i+1],10)
    const [x,y]=b,r=widths[i+1]+.007
    cyl(g,ink,x,y-.037,0,r,r,.106)
    cyl(g,gold,x,y-.014,0,r+.003,r+.003,.033)
    hoop(g,gold,x+r+.015,y-.004,0,r*.664+.011,.011,true,10)
  }
  curve(g,milk,[[.131,.103,.002],[.063,.894,.001],[.065,1.441,.001],[.088,1.964,.001],guide],.007)
  ball(g,tom,.103,2.353,0,.027)
  // Brass reel with a crank and an enamel centre.
  stick(g,ink,[0,-.144,0],[.149,-.112,0],.038)
  const reel=group(g,.149,-.078,.027)
  for(const s of [-1,1]){
    const disk=cyl(reel,s===1?aqua:teal,0,0,.058*s,.133,.133,.041,16)
    disk.rotation.x=PI/2
    hoop(reel,gold,0,0,.081*s,.105,.021)
  }
  cyl(reel,rope,0,0,0,.096,.096,.094,16).rotation.x=PI/2
  ball(reel,sea,0,0,.089,.061,.061,.031)
  box(reel,gold,-.04,-.038,.118,.036,.137,.031,.013).rotation.z=-.778
  ball(reel,tom,-.084,-.081,.136,.042,.042,.057)
  return batch(g)
}
function basket(g){
  const hamper=group(g,0,0,0)
  cyl(hamper,wood,0,.307,0,.427,.326,.606,16)
  for(let i=0;i<8;i++){
    const r=.338+.013*i
    cyl(hamper,i%2?straw:wicker,0,.059+.069*i,0,r+.011,r,.053,16)
  }
  for(let i=0;i<12;i++){
    const a=TAU*i/12
    stick(hamper,i%2?wicker:straw,[.331*cos(a),.042,.331*sin(a)],[.445*cos(a),.573,.445*sin(a)],.019)
  }
  hoop(hamper,wood,0,.063,0,.337,.033,true)
  hoop(hamper,teal,0,.516,0,.433,.062,true)
  hoop(hamper,gold,0,.571,0,.447,.024,true)
  hoop(hamper,straw,0,.623,0,.419,.059,true)
  cyl(hamper,0x572e22,0,.608,0,.385,.38,.014,18)
  curve(hamper,wood,[[-.419,.497,0],[-.322,.89,-.18],[.062,1.032,-.233],[.323,.865,-.18],[.419,.497,0]],.039)
  // Large enamel fish emblem on the front of the creel.
  const badge=group(hamper,0,.308,.438)
  badge.rotation.x=-.438
  ball(badge,teal,0,0,0,.383,.244,.063,13)
  for(const s of [-1,1])ball(badge,gold,-.229,s*.054,.064,.071,.109,.039).rotation.z=s*.642
  ball(badge,tom,.042,0,.063,.219,.142,.087,13)
  ball(badge,milk,.027,0,.073,.064,.143,.091)
  ball(badge,milk,.149,.042,.144,.053,.059,.024,11)
  ball(badge,ink,.157,.05,.166,.033,.039,.016)
  ball(badge,lemon,-.054,-.036,.137,.069,.049,.034)
}
function marker(scene){
  const g=group(),rod=pole(),float=bobber()
  basket(g)
  rod.rotation.set(.081,-.124,.261)
  rod.position.set(-.045,.753,0)
  rod.scale.setScalar(.934)
  g.add(rod)
  const v=rod.localToWorld(new T.Vector3(...guide))
  float.position.set(v.x-.03,v.y-1.105,v.z)
  float.scale.setScalar(1.429)
  g.add(float)
  curve(g,milk,[v.toArray(),[v.x-.045,v.y-.393,v.z-.033],[float.position.x,float.position.y+.301,float.position.z]],.014)
  const display=batch(g)
  display.position.set(-4.339,.096,7.516)
  scene.add(display)
  return display
}

// Reuse the same thin tube each frame as the line bows and straightens.
function leader(root){
  const steps=20,sides=5
  const geo=new T.BufferGeometry(),index=[]
  const pos=new T.BufferAttribute(new Float32Array((steps+1)*sides*3),3)
  pos.setUsage(T.DynamicDrawUsage)
  geo.setAttribute('position',pos)
  for(let i=0;i<steps;i++)for(let j=0;j<sides;j++){
    const a=i*sides+j,b=i*sides+(j+1)%sides
    index.push(a,b,a+sides,b,b+sides,a+sides)
  }
  geo.setIndex(index)
  const line=mesh(root,geo,new T.MeshBasicMaterial({color:0xfffae8,side:T.DoubleSide}))
  line.frustumCulled=false
  const mid=new T.Vector3(),axis=new T.Vector3(),right=new T.Vector3(),up=new T.Vector3(),pt=new T.Vector3()
  return (a,b,slack)=>{
    mid.lerpVectors(a,b,.5)
    mid.x+=.078*slack
    mid.y-=.431*slack
    mid.z+=.317*slack
    for(let i=0;i<=steps;i++){
      const u=i/steps,k=1-u
      pt.copy(a).multiplyScalar(k*k).addScaledVector(mid,2*k*u).addScaledVector(b,u*u)
      axis.copy(mid).sub(a).multiplyScalar(k).addScaledVector(b,u).addScaledVector(mid,-u).normalize()
      right.set(0,0,1)
      if(Math.abs(axis.z)>.918)right.set(0,1,0)
      right.cross(axis).normalize()
      up.crossVectors(axis,right)
      for(let j=0;j<sides;j++){
        const x=.011*cos(TAU*j/sides),y=.011*sin(TAU*j/sides)
        pos.setXYZ(i*sides+j,pt.x+right.x*x+up.x*y,pt.y+right.y*x+up.y*y,pt.z+right.z*x+up.z*y)
      }
    }
    pos.needsUpdate=true
  }
}

export function buildRod(scene,girl){
  const display=marker(scene),root=group(scene),rod=pole(),float=bobber(),cast=leader(root)
  const tip=new T.Vector3(),end=new T.Vector3(),dir=new T.Vector3(),up=new T.Vector3(0,1,0)
  const ripple=mesh(root,new T.RingGeometry(.907,1,32),new T.MeshBasicMaterial({color:0xebffff,transparent:true,opacity:.742,depthWrite:false}))
  ripple.rotation.x=-PI/2
  root.add(rod,float)
  root.visible=false
  // Pass the chosen fish's world position and a 0..1 answer animation phase.
  return function updateRod(t,fishing,fishTarget=null,progress=0,miss=false){
    display.visible=!fishing
    root.visible=!!fishing
    if(!fishing)return
    const p=T.MathUtils.clamp(progress,0,1)
    const active=!!fishTarget
    const pull=active&&!miss?smoothstep(p,.063,.817):0
    const flick=active&&miss?sin(p*PI):0
    const hand=girl.userData.fish(t,pull,flick)
    hand.getWorldPosition(rod.position)
    // Keep the rod and the fish outside the girl's silhouette when she reels in.
    dir.set(-.691+.068*pull,.812+.037*sin(2.7*t)+.35*pull-.151*flick,.637-.28*pull+.148*flick)
    rod.quaternion.setFromUnitVectors(up,dir.normalize())
    rod.localToWorld(tip.set(...guide))
    const x=girl.position.x-1.441+.048*cos(t*1.9),z=girl.position.z+2.266+.051*sin(t*1.661)
    const y=-.221+.036*cos(t*3.683)
    const follow=active?smoothstep(p,0,.136)*(miss?1-smoothstep(p,.139,.533):1):0
    if(!active)end.set(x,y,z)
    else end.set(lerp(x,fishTarget.x,follow),lerp(y,fishTarget.y+.222,follow),lerp(z,fishTarget.z,follow))
    end.y+=flick*.168
    float.position.copy(end)
    float.rotation.z=.148*sin(t*2.832)+.323*flick
    float.scale.setScalar(1-.47*follow)
    ripple.visible=end.y<-.056
    ripple.position.set(end.x,-.291,end.z)
    ripple.scale.setScalar(.228+.079*sin(3*t))
    if(follow>.001)end.y-=.169*follow
    cast(tip,end,1-.875*follow+.863*flick)
  }
}
