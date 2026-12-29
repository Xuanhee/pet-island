import * as T from 'three'
import {group,mesh,ball} from './shapes.js'

const {sin,cos,PI,hypot,atan2}=Math
const sides=[-1,1],white=0xfffdf2,gold=0xffb42b,lemon=0xffe863,ink=0x40203c
const distance=(a,b)=>hypot(a.x-b.x,a.z-b.z)

export function cord(g,c,points,r){
  const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
  mesh(g,new T.TubeGeometry(curve,15,r,6),c)
}

export function star(g,x,y,z,r,face=false){
  const shape=new T.Shape(),unit=group(g,x,y,z)
  for(let i=0;i<10;i++){
    const u=PI*i/5,w=i%2?.494:.897
    if(i)shape.lineTo(w*sin(u),w*cos(u))
    else shape.moveTo(0,w)
  }
  shape.closePath()
  unit.scale.setScalar(r)
  for(const [depth,c,s] of [[-.131,gold,1],[.07,lemon,.91]]){
    const plate=mesh(unit,new T.ExtrudeGeometry(shape,{depth:.087,bevelSize:.125,bevelThickness:.091,bevelSegments:3}),c,0,0,depth)
    plate.scale.set(s,s,1)
  }
  if(face){
    for(const s of sides){
      ball(unit,ink,.207*s,.044,.252,.069,.106,.052)
      ball(unit,white,.207*s-.016,.073,.296,.024)
      ball(unit,0xff808a,s*.338,-.077,.249,.092,.053,.022)
    }
    cord(unit,ink,[[-.074,-.053,.259],[0,-.12,.264],[.074,-.053,.259]],.024)
    ball(unit,white,-.169,.293,.248,.104,.042,.023).rotation.z=.483
  }
  return unit
}

export function character(scene,body,x,z,scale){
  const shadow=mesh(scene,new T.CircleGeometry(1,23),new T.MeshBasicMaterial({color:0x23474a,transparent:true,opacity:.289,depthWrite:false}))
  shadow.rotation.x=-PI/2
  shadow.scale.set(scale*.568,scale*.378,1)
  body.scale.setScalar(scale)
  scene.add(body)
  return {x,z,body,shadow,path:[]}
}
export function walkModel(actor,dt,speed,t,rest,happy){
  let left=dt*speed,angle=rest
  while(left>0&&actor.path.length){
    const target=actor.path[0],d=distance(target,actor)
    if(d>.045)angle=atan2(target.x-actor.x,target.z-actor.z)
    if(d>left){
      actor.x+=(target.x-actor.x)*left/d
      actor.z+=(target.z-actor.z)*left/d
      break
    }
    actor.x=target.x
    actor.z=target.z
    actor.path.shift()
    left-=d
  }
  const {body,shadow,x,z}=actor
  body.position.set(x,.082,z)
  shadow.position.set(x,.097,z)
  const turn=angle-body.rotation.y
  body.rotation.y+=atan2(sin(turn),cos(turn))*(1-Math.exp(-dt*13))
  body.userData.update(t,actor.path.length>0,happy)
}
