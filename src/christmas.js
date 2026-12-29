import * as T from 'three'
import { group, ball, box, cyl, stick, mesh, batch, randomSequence, TAU } from './shapes.js'
import { isChristmas } from './theme.js'

const RED=0xe5324c, RED_L=0xff5062, GREEN=0x2f8f5b, GREEN_L=0x3fa36a
const GOLD=0xffc654, GOLD_L=0xffdb70, CREAM=0xfff6e8, SNOW=0xfffdf4
const carrot=0xff9a3c
const calm=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches
const wreathGeo=new T.TorusGeometry(1,.22,6,16)
const bulbGeo=new T.SphereGeometry(1,6,5)
const bulbMats=new Map()
function bulbMat(color){
  if(!bulbMats.has(color))bulbMats.set(color,new T.MeshBasicMaterial({color}))
  return bulbMats.get(color)
}

export function xmasTree(parent,{x=0,y=0,z=0,scale=1}={}){
  const g=group(parent,x,y,z)
  g.scale.setScalar(scale)
  cyl(g,GOLD,0,.2,0,.14,.19,.4,8)
  cyl(g,GREEN,0,.78,0,.16,1.04,1.14,12)
  cyl(g,GREEN_L,0,1.4,0,.15,.84,1.0,12)
  cyl(g,GREEN,0,2.0,0,.13,.62,.9,12)
  cyl(g,GREEN_L,0,2.54,0,.06,.4,.74,12)
  const rings=[[5,.62,.72,.14,0],[4,1.22,.63,.125,.8],[3,1.86,.46,.11,.2],[2,2.45,.3,.1,1.1]]
  const colors=[RED_L,GOLD_L,CREAM,RED,GOLD]
  let k=0
  for(const [n,ry,rad,size,start] of rings){
    for(let i=0;i<n;i++){
      const a=start+i*TAU/n
      ball(g,colors[k++%colors.length],Math.cos(a)*rad,ry,Math.sin(a)*rad,size,size,size,8)
    }
  }
  const star=group(g,0,3.07,0)
  box(star,GOLD_L,0,0,0,.48,.15,.13,.05)
  box(star,GOLD_L,0,0,.01,.15,.48,.11,.05)
  box(star,GOLD,0,0,-.01,.27,.27,.12,.04).rotation.z=Math.PI/4
  ball(star,GOLD_L,0,0,.04,.1,.1,.1,7)
  return g
}

export function giftBox(parent,{x=0,y=0,z=0,w=.5,h=.42,d=.5,color=RED,ribbon=GOLD}={}){
  const g=group(parent,x,y,z)
  box(g,color,0,h/2,0,w,h,d,.06)
  box(g,ribbon,0,h/2,0,w*.18,h+.015,d+.015)
  box(g,ribbon,0,h/2,0,w+.015,h+.015,d*.18)
  for(const s of [-1,1])ball(g,ribbon,s*w*.11,h+.05,0,w*.1,h*.15,d*.09,7).rotation.z=-s*.35
  ball(g,ribbon,0,h+.06,0,w*.07,h*.08,d*.07,7)
  return g
}

export function wreath(parent,{x=0,y=0,z=0,r=.42,rotY=0}={}){
  const g=group(parent,x,y,z)
  g.rotation.y=rotY
  const ring=mesh(g,wreathGeo,GREEN)
  ring.scale.setScalar(r)
  for(let i=0;i<8;i++){
    const a=i*TAU/8+.2
    ball(g,i%2?GREEN_L:GREEN,Math.cos(a)*r,Math.sin(a)*r,.06*r,.18*r,.18*r,.14*r,7)
  }
  for(let i=0;i<6;i++){
    const a=i*TAU/6+.45
    ball(g,i%2?GOLD:RED_L,Math.cos(a)*r,Math.sin(a)*r,.18*r,.1*r,.1*r,.08*r,7)
  }
  for(const s of [-1,1])ball(g,RED,s*r*.32,-r*.92,.12*r,r*.27,r*.16,r*.12,7).rotation.z=-s*.5
  ball(g,GOLD,0,-r*.88,.16*r,r*.12,r*.12,r*.1,7)
  return g
}

export function snowman(parent,{x=0,y=0,z=0,scale=1}={}){
  const g=group(parent,x,y,z)
  g.scale.setScalar(scale)
  ball(g,CREAM,0,.36,0,.46,.42,.44,12)
  ball(g,SNOW,0,.86,0,.33,.31,.32,12)
  ball(g,SNOW,0,1.24,0,.25,.24,.24,12)
  ball(g,RED,0,1.04,0,.31,.085,.29,10)
  box(g,RED_L,.17,.86,.21,.14,.4,.09,.045).rotation.z=-.18
  for(const yb of [.78,.92])ball(g,GREEN,0,yb,.31,.045,.045,.03,7)
  for(const s of [-1,1]){
    ball(g,GREEN,s*.085,1.29,.215,.033,.04,.025,7)
    stick(g,GOLD,[s*.3,.94,0],[s*.68,s<0?1.14:1.12,.02],.032,.02,6)
  }
  stick(g,carrot,[0,1.24,.22],[0,1.19,.47],.052,.014,7)
  cyl(g,GREEN,0,1.4,0,.285,.285,.055,10)
  cyl(g,GREEN_L,0,1.54,0,.18,.2,.24,10)
  cyl(g,RED,0,1.45,0,.205,.205,.06,10)
  ball(g,CREAM,0,1.69,0,.075,.075,.075,7)
  return g
}

// A warm string of bulbs that breathe gently in place.
export function xmasLights(parent,coords){
  const node=new T.Group()
  node.visible=false
  parent.add(node)
  const bulbs=coords.map(([x,y,z,color=0xfff0b0],i)=>{
    const m=new T.Mesh(bulbGeo,bulbMat(color))
    m.position.set(x,y,z)
    const size=i%4===0?.105:.085
    m.scale.setScalar(size)
    node.add(m)
    return {m,size,phase:i*.73}
  })
  const update=calm?()=>{}:t=>{
    for(const b of bulbs)b.m.scale.setScalar(b.size*(.78+.22*Math.sin(t*2.1+b.phase)))
  }
  return {node,update}
}

// One snow tuft that rides on top of a tree crown; treeFade picks it up with the crown.
export function snowCap(){
  const g=group()
  ball(g,CREAM,0,3.46,0,.82,.25,.76,12)
  ball(g,SNOW,.43,3.34,.19,.48,.16,.44,10)
  ball(g,SNOW,-.38,3.32,-.22,.42,.15,.4,10)
  ball(g,CREAM,-.12,3.62,-.05,.42,.16,.4,10)
  return batch(g)
}

function tierRadius(tier,y){
  if(tier===0)return .16+.88*(1.35-y)/1.14
  if(tier===1)return .15+.69*(1.9-y)
  if(tier===2)return .13+.49*(2.45-y)/.9
  return .06+.34*(2.91-y)/.74
}

export function buildIslandChristmas(scene,sites){
  const g=group()
  // A big tree anchors the west side of the plaza, presents piled at its foot.
  const tx=-3.3,tz=1.05,ts=1.15
  xmasTree(g,{x:tx,y:0,z:tz,scale:ts})
  ball(g,CREAM,tx,.03,tz,1.5,.1,1.3,12)
  giftBox(g,{x:-4.42,y:0,z:1.62,w:.55,h:.42,d:.52,color:RED,ribbon:GOLD}).rotation.y=.38
  giftBox(g,{x:-2.42,y:0,z:1.74,w:.46,h:.34,d:.46,color:GREEN,ribbon:GOLD}).rotation.y=-.28
  giftBox(g,{x:-3.86,y:0,z:2.34,w:.42,h:.32,d:.42,color:GOLD,ribbon:RED}).rotation.y=-.52
  // A snowman greets walkers on the east side of the plaza.
  snowman(g,{x:2.75,y:0,z:1.95,scale:1.05}).rotation.y=-.32
  ball(g,SNOW,2.75,.03,1.95,.72,.08,.62,10)

  const site=([x,z,rot])=>{const s=group(g,x,0,z);s.rotation.y=rot;return s}
  // Cottage: wreath around the round loft window, snow on the ridge and chimney.
  const house=site(sites.house)
  wreath(house,{x:0,y:2.843,z:1.31,r:.68})
  for(const [z,w,h,d,color] of [[-1.64,.56,.19,.44,SNOW],[-1.06,.62,.21,.46,CREAM],[-.46,.58,.18,.44,SNOW],[.16,.64,.21,.46,CREAM],[.76,.58,.18,.44,SNOW],[1.28,.5,.17,.38,CREAM]]){
    ball(house,color,0,4.32,z,w,h,d,10)
  }
  ball(house,SNOW,-1.38,4.48,-.73,.42,.14,.4,10)
  ball(house,CREAM,-1.62,.07,1.38,.58,.13,.3,10)
  ball(house,SNOW,1.62,.06,1.38,.58,.12,.3,10)
  // Shop: a small wreath above the door and snow along the roof cap.
  const store=site(sites.store)
  wreath(store,{x:0,y:2.36,z:1.35,r:.24})
  for(const [x,w,h,d,color] of [[-.94,.36,.16,.34,SNOW],[-.46,.42,.19,.36,CREAM],[.04,.4,.18,.35,SNOW],[.54,.42,.19,.36,CREAM],[.96,.36,.16,.34,SNOW]]){
    ball(store,color,x,3.93,-.323,w,h,d,10)
  }
  // Paper workshop: wreath framing the paw seal on the door, snow on its ridge.
  const paper=group()
  wreath(paper,{x:0,y:1.35,z:1.31,r:.3})
  for(const [z,w,h,d,color] of [[-1.25,.34,.14,.36,SNOW],[-.72,.38,.16,.38,CREAM],[-.18,.36,.15,.37,SNOW],[.38,.4,.16,.38,CREAM],[.92,.34,.14,.35,SNOW]]){
    ball(paper,color,0,3.48,z,w,h,d,10)
  }
  ball(paper,SNOW,-.84,3.7,-.58,.33,.12,.32,10)
  ball(paper,CREAM,-1.58,.07,1.26,.52,.12,.26,10)
  ball(paper,SNOW,1.58,.06,1.26,.5,.11,.25,10)
  const paperTrim=batch(paper)
  paperTrim.visible=false
  sites.paper.add(paperTrim)
  // The sign and the red postbox wear little snow caps and bows.
  const sign=group(g,-.807,0,-2.64)
  sign.rotation.y=.21
  ball(sign,SNOW,0,1.46,0,.6,.12,.16,10)
  for(const s of [-1,1])ball(sign,RED_L,s*.11,1.4,.17,.11,.075,.05,7).rotation.z=-s*.45
  ball(sign,RED,0,1.405,.19,.055,.055,.045,7)
  ball(sign,CREAM,0,.06,.04,.42,.1,.25,10)
  const post=group(g,-5.97,0,-.36)
  post.rotation.y=.13
  ball(post,SNOW,0,1.39,0,.42,.14,.46,10)
  for(const s of [-1,1])ball(post,GOLD,s*.12,1.36,.43,.11,.07,.045,7).rotation.z=-s*.45
  ball(post,GOLD_L,0,1.365,.45,.055,.055,.04,7)
  ball(post,SNOW,0,.05,0,.4,.09,.34,10)

  const coords=[]
  // A garland of lights slung between the flagpoles, in front of the pennants.
  let prev=null
  for(let i=0;i<=10;i++){
    const t=i/10,x=-1.63+3.9*t,y=2.34-.6*(1-(2*t-1)**2),z=-4.58
    if(prev)stick(g,GREEN,prev,[x,y,z],.026,.026,6)
    prev=[x,y,z]
    coords.push([x,y-.13,z-.04,[GOLD_L,CREAM,RED_L][i%3]])
  }
  // Lights spiral down the big tree, sitting just outside each branch tier.
  const tiers=[[6,.42,.82],[5,1.0,1.45],[4,1.66,2.06],[3,2.28,2.56]]
  let li=0
  for(let ti=0;ti<tiers.length;ti++){
    const [count,y0,y1]=tiers[ti]
    for(let k=0;k<count;k++){
      const y=y0+(y1-y0)*(k/(count-1))
      const a=li*2.4+.4,rad=tierRadius(ti,y)+.07
      coords.push([tx+Math.cos(a)*rad*ts,ts*y,tz+Math.sin(a)*rad*ts,[GOLD_L,RED_L,CREAM,GREEN_L][li%4]])
      li++
    }
  }
  const solid=batch(g)
  solid.visible=false
  scene.add(solid)
  const lights=xmasLights(scene,coords)
  function setTheme(theme){
    const on=isChristmas(theme)
    solid.visible=on
    paperTrim.visible=on
    lights.node.visible=on
  }
  function update(t){
    if(!solid.visible)return
    lights.update(t)
  }
  return {setTheme,update}
}

// The island camera is orthographic, so PointsMaterial.size is measured in css
// pixels rather than world units; convert using the viewport's pixels per unit.
export function snowPointSize(pxPerUnit){
  return Math.max(4,pxPerUnit*.19)
}
export function wrapSnow(value,focus,span){
  const half=span/2
  return focus+((value-focus+half)%span+span)%span-half
}
function snowflakeTexture(){
  if(typeof document==='undefined'||!document.createElement)return null
  const c=document.createElement('canvas')
  c.width=c.height=64
  const g=c.getContext('2d')
  const grd=g.createRadialGradient(32,32,0,32,32,32)
  grd.addColorStop(0,'rgba(255,255,255,1)')
  grd.addColorStop(.45,'rgba(255,255,255,.95)')
  grd.addColorStop(.75,'rgba(255,255,255,.35)')
  grd.addColorStop(1,'rgba(255,255,255,0)')
  g.fillStyle=grd
  g.fillRect(0,0,64,64)
  const tex=new T.CanvasTexture(c)
  tex.colorSpace=T.SRGBColorSpace
  return tex
}

export function buildSnow(scene){
  const count=260,r=randomSequence(97)
  const pos=new Float32Array(count*3),baseX=new Float32Array(count),baseZ=new Float32Array(count),speeds=new Float32Array(count),phases=new Float32Array(count)
  for(let i=0;i<count;i++){
    baseX[i]=r()*24-12
    baseZ[i]=r()*22-11
    pos[i*3]=baseX[i]
    pos[i*3+1]=r()*9
    pos[i*3+2]=baseZ[i]
    speeds[i]=.55+r()*.6
    phases[i]=r()*TAU
  }
  const geo=new T.BufferGeometry()
  const attr=new T.BufferAttribute(pos,3)
  geo.setAttribute('position',attr)
  const mat=new T.PointsMaterial({color:0xffffff,size:9,map:snowflakeTexture(),transparent:true,opacity:.9,depthWrite:false,sizeAttenuation:false})
  const points=new T.Points(geo,mat)
  points.frustumCulled=false
  points.visible=false
  scene.add(points)
  let on=false,hidden=false
  function setTheme(theme){
    on=isChristmas(theme)
    points.visible=on&&!hidden
  }
  function setHidden(value){
    hidden=!!value
    points.visible=on&&!hidden
  }
  function update(dt,t,dark,pxPerUnit=0,focusX=0,focusZ=0){
    const live=on&&!hidden
    points.visible=live
    if(!live)return
    if(pxPerUnit)mat.size=snowPointSize(pxPerUnit)
    mat.color.setRGB(.96-.3*dark,.98-.26*dark,1-.12*dark)
    for(let i=0;i<count;i++){
      const j=i*3
      if(!calm){
        pos[j+1]-=speeds[i]*dt
        if(pos[j+1]<0)pos[j+1]+=9
      }
      const sway=calm?0:Math.sin(t*.85+phases[i])*.32
      pos[j]=wrapSnow(baseX[i]+sway,focusX,24)
      pos[j+2]=wrapSnow(baseZ[i],focusZ,22)
    }
    attr.needsUpdate=true
  }
  return {setTheme,setHidden,update}
}
