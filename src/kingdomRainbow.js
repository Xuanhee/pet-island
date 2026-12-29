import * as T from 'three'
import {group,mesh,randomSequence} from './shapes.js'

const {sin,cos,PI}=Math
const {smoothstep}=T.MathUtils
const colors=[0xad7aff,0x688dff,0x56eaff,0x71f89a,0xfff373,0xffb455,0xff6e8d]

// The two arches share a clock. A long pause between appearances lets the
// distant gardens show through. Smooth endpoints avoid a flash on wrap.
export function rainbowLight(seconds){
  const age=seconds%26
  return smoothstep(age,0,2.6)*(1-smoothstep(age,10,14.5))
}

// A single elliptical ribbon with soft luminous edges. It sits in the
// world behind the rooftops, so the spires occlude it as the camera moves.
function ribbon(rx,ry,band){
  const rows=[[-2.5,0xdbc1ff,0],[-.8,0xf8dcff,.15],[-.22,0xffecff,.51],[0,0xffffff,.82]]
  colors.forEach((color,i)=>{
    rows.push([i+.11,color,.96],[i+.76,color,.96])
  })
  rows.push([7,0xfff1cf,.91],[7.19,0xfff6d0,.49],[8,0xffdaba,.16],[9.5,0xffceae,0])
  const pos=[],tints=[],index=[],stride=rows.length,n=88
  const shade=new T.Color()
  for(let i=0;i<=n;i++){
    const a=PI*i/n
    const edge=smoothstep(sin(a),0,.46)
    for(const [offset,color,opacity] of rows){
      const delta=(offset-3.5)*band
      pos.push((rx+delta)*cos(a),(ry+delta)*sin(a),0)
      shade.set(color)
      tints.push(shade.r,shade.g,shade.b,edge*opacity)
    }
    if(i===n)break
    for(let j=0;j<stride-1;j++){
      const k=i*stride+j
      index.push(k,k+1,k+stride,k+stride,k+1,k+stride+1)
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(tints,4))
  geo.setIndex(index)
  return geo
}

function rainbow(scene,z,rx,ry,band){
  const sky=group(scene,0,.28,z)
  sky.name='kingdom-rainbow'
  const ribbonMat=new T.MeshBasicMaterial({transparent:true,depthWrite:false,vertexColors:true,fog:false})
  const arch=mesh(sky,ribbon(rx,ry,band),ribbonMat)
  arch.name='spectrum'
  const shape=new T.Shape()
  shape.moveTo(0,1)
  for(let i=0;i<4;i++){
    const a=(i+1)*PI/2
    shape.quadraticCurveTo(.116*(sin(a)-cos(a)),.116*(sin(a)+cos(a)),.76*sin(a),cos(a))
  }
  const rng=randomSequence(z>0?43:29)
  const lights=Array.from({length:26},(_,i)=>({
    angle:PI*(.082+.836*(i+rng())/26),offset:(rng()-.5)*10*band,
    phase:rng()*2*PI,size:(i%3?.108:.24)*(.83+rng()*.54)
  }))
  const gleam=new T.MeshBasicMaterial({color:0xfffee0,transparent:true,depthWrite:false,fog:false})
  const stars=new T.InstancedMesh(new T.ShapeGeometry(shape,4),gleam,lights.length)
  stars.instanceMatrix.setUsage(T.DynamicDrawUsage)
  stars.frustumCulled=false
  stars.renderOrder=2
  const obj=new T.Object3D()
  sky.add(stars)
  let cover=1
  return (age,dt,hero,pet,cx,cz,ww,hh)=>{
    // Only fade for a real overlap. A child standing below the crown of
    // the arch should still see the full rainbow above her.
    const behind=p=>{
      if(!p||p.z>z+.32||Math.abs(p.x)>rx+1.2)return false
      const y=(z-p.z)*Math.tan(.64)+.72
      return Math.abs(Math.hypot(p.x/rx,y/ry)-1)*ry<1.72
    }
    cover+=((behind(hero)||behind(pet) ? .12 : 1)-cover)*(1-Math.exp(-dt*8))
    const south=smoothstep(cz,-1.6,2.5)
    const power=rainbowLight(age)*cover*(z>0?south:1-south)
    const yy=(z-cz)*.597
    sky.visible=power>.001&&Math.abs(cx)<ww/2+rx+2&&yy>-hh/2-1&&yy<hh/2+ry+2
    if(!sky.visible)return
    ribbonMat.opacity=.9*power
    gleam.opacity=power
    sky.position.y=.28+.095*sin(age*.88)
    lights.forEach(({angle,offset,phase,size},i)=>{
      const a=angle+.028*sin(age*.76+phase)
      obj.position.set((rx+offset)*cos(a),(ry+offset)*sin(a)+.062*sin(1.8*age+phase),.07)
      obj.scale.setScalar(size*(.11+.89*(.5+.5*sin(age*2.45+phase))**2))
      obj.rotation.z=.17*sin(age*1.8+phase)
      obj.updateMatrix()
      stars.setMatrixAt(i,obj.matrix)
    })
    stars.instanceMatrix.needsUpdate=true
  }
}
export function kingdomRainbow(scene){
  const castle=rainbow(scene,-7.68,8.87,5.23,.217)
  const garden=rainbow(scene,17.79,4.21,4.16,.222)
  let start
  return (t,dt,hero,pet,cx,cz,ww,hh)=>{
    start??=t
    castle(t-start,dt,hero,pet,cx,cz,ww,hh)
    garden(t-start,dt,hero,pet,cx,cz,ww,hh)
  }
}
