import * as T from 'three'
import {shore,coastLimit,floorAt} from './terrain.js'

// The beach is flat between the rounded grass edge and the surf.
// Decks use a raised surface even where the sand continues beneath them.
export function sandAt(x,z){
  const d=shore(x,z)
  return d>.1&&d<coastLimit(x,z)-.08&&floorAt(x,z)<-.17
}

const stride={
  player:[.72,.154,.52],dog:[.56,.161,.46],cat:[.51,.137,.41],
  bunny:[.54,.148,.44],fox:[.57,.155,.46],parrot:[.42,.116,.37],penguin:[.49,.165,.43]
}
const ids=Object.keys(stride)
export const trackLife=11

// Sample the distance actually walked, not elapsed frames. Only walking
// segments enter here, so travelling between scenes never draws a line.
export function stepper(stamp){
  let actor='',side=1,left=0
  return function walk(id,x,z,u,v){
    const length=Math.hypot(u-x,v-z)
    if(!length||!Number.isFinite(length)||!Object.hasOwn(stride,id))return
    const [step,offset,size]=stride[id]
    if(id!==actor){actor=id;left=step*.45;side=1}
    const dx=(u-x)/length,dz=(v-z)/length
    while(left<=length){
      const a=x+dx*left+side*offset*dz,b=z+dz*left-side*offset*dx
      const r=size*.38
      if(sandAt(a,b)&&sandAt(a-r,b)&&sandAt(a+r,b)&&sandAt(a,b-r)&&sandAt(a,b+r)){
        stamp(id,a,b,dx,dz,side,size)
      }
      left+=step
      side=-side
    }
    left-=length
  }
}

// All seven silhouettes share one small texture. Light lips and a darker
// inner edge make each mark read as a shallow impression in the sand.
function printAtlas(){
  const canvas=document.createElement('canvas')
  canvas.width=512;canvas.height=256
  const ctx=canvas.getContext('2d')
  for(const [index,id] of ids.entries()){
    ctx.save()
    ctx.translate(index%4*128,Math.floor(index/4)*128)
    const path=new Path2D()
    function oval(x,y,w,h,angle=0){
      path.moveTo(x+w*Math.cos(angle),y+w*Math.sin(angle))
      path.ellipse(x,y,w,h,angle,0,Math.PI*2)
      path.closePath()
    }
    if(id==='player'){
      path.addPath(new Path2D('M34 66 C21 35 38 10 66 10 C96 10 104 39 89 67 Q65 60 34 66 Z M38 76 Q62 70 85 77 C93 127 31 127 38 76 Z'))
    }else if(id==='penguin'){
      path.addPath(new Path2D('M43 98 Q39 84 16 41 Q11 17 32 31 L49 46 L57 21 Q64 5 72 22 L80 46 L98 31 Q118 16 112 41 L86 99 Q65 121 43 98 Z'))
    }else if(id==='parrot'){
      oval(64,51,9,38)
      oval(39,56,9,32,-.71)
      oval(89,56,9,32,.71)
      oval(57,94,9,25,.32)
    }else if(id==='bunny'){
      oval(64,79,24,34)
      oval(42,39,9,16,-.25);oval(64,29,10,16);oval(86,39,9,16,.25)
    }else{
      if(id==='fox')oval(64,82,26,26)
      else path.addPath(new Path2D('M26 90 Q42 59 64 59 Q84 59 101 90 Q107 114 82 108 Q64 102 46 108 Q21 114 26 90 Z'))
      for(const s of [-1,1]){
        oval(64+s*15,32,11,id==='cat'?13:17,s*.1)
        oval(64+s*40,53,11,15,s*.46)
      }
    }
    ctx.save()
    ctx.translate(0,5)
    ctx.strokeStyle='#fff4c0';ctx.lineWidth=5;ctx.stroke(path)
    ctx.restore()
    ctx.fillStyle='#9d5728';ctx.fill(path)
    ctx.clip(path)
    ctx.translate(1,7)
    ctx.fillStyle='#cf8642';ctx.fill(path)
    ctx.restore()
  }
  const tex=new T.CanvasTexture(canvas)
  tex.flipY=false
  tex.colorSpace=T.SRGBColorSpace
  return tex
}

// A single bounded mesh for both trails, including old tracks fading away.
export function buildFootprints(scene){
  const limit=72,geo=new T.BufferGeometry(),born=new Float64Array(limit).fill(-Infinity)
  const indices=[]
  for(let i=0;i<limit*4;i+=4)indices.push(i,i+3,i+2,i,i+2,i+1)
  geo.setIndex(indices)
  function buffer(name,width){
    const attr=new T.BufferAttribute(new Float32Array(limit*4*width),width).setUsage(T.DynamicDrawUsage)
    geo.setAttribute(name,attr)
    return attr
  }
  const pos=buffer('position',3),uv=buffer('uv',2),color=buffer('color',4)
  const up=buffer('normal',3)
  for(let i=0;i<up.count;i++)up.setXYZ(i,0,1,0)
  const mat=new T.MeshStandardMaterial({map:printAtlas(),vertexColors:true,transparent:true,depthWrite:false,roughness:1})
  const marks=new T.Mesh(geo,mat)
  marks.name='sand-tracks'
  marks.receiveShadow=true
  marks.visible=false
  marks.frustumCulled=false
  scene.add(marks)
  let time=0,cursor=0,active=0
  function stamp(id,x,z,dx,dz,side,size){
    const tile=ids.indexOf(id),slot=cursor++%limit
    if(born[slot]===-Infinity)active++
    born[slot]=time
    for(let i=0;i<4;i++){
      const j=slot*4+i,right=i===1||i===2,front=i>1
      const lateral=size*(right?.5:-.5),ahead=size*(front?.5:-.5)
      pos.setXYZ(j,x+dx*ahead+dz*lateral,-.169,z+dz*ahead-dx*lateral)
      uv.setXY(j,(tile%4+(right===(side>0)?1:0))/4,(Math.floor(tile/4)+(front?0:1))/2)
      color.setXYZW(j,1,1,1,.86)
    }
    pos.needsUpdate=uv.needsUpdate=color.needsUpdate=true
    geo.setDrawRange(0,Math.min(limit,cursor)*6)
    marks.visible=true
  }
  function update(now,show){
    time=now
    if(!active)return
    let changed=false
    for(let n=0;n<limit;n++){
      if(born[n]===-Infinity)continue
      const fade=(now-born[n]-trackLife+5)/5
      if(fade<=0)continue
      const alpha=.86*(1-T.MathUtils.smoothstep(fade,0,1))
      for(let i=n*4;i<n*4+4;i++)color.setW(i,alpha)
      changed=true
      if(fade>=1){born[n]=-Infinity;active--}
    }
    if(changed)color.needsUpdate=true
    marks.visible=show&&active>0
  }
  return {girl:stepper(stamp),pal:stepper(stamp),update}
}
