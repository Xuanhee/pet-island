import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

export const TAU = Math.PI*2
export function randomSequence(seed=3524){
  return function() { seed = Math.imul(1664525, seed) + 1013904223 | 0; return (seed>>>0)/4294967296 }
}
export function group(parent, x=0,y=0,z=0){
  const g=new T.Group()
  g.position.set(x,y,z)
  if(parent) parent.add(g)
  return g
}
const mats=new Map(), geos=new Map()
export function material(color){
  if(color?.isMaterial) return color
  if(!mats.has(color)){
    const m=new T.MeshStandardMaterial({color, roughness:.92})
    // Shared across scenes: a scene that disposes its own meshes must not
    // release this one, or every other held model loses its shader.
    m.userData.shared=true
    mats.set(color,m)
  }
  return mats.get(color)
}
function cached(key, fn){
  if(!geos.has(key)){
    const g=fn()
    g.userData.shared=true
    geos.set(key,g)
  }
  return geos.get(key)
}
export function mesh(parent,geo,m,x=0,y=0,z=0){
  const o=new T.Mesh(geo, material(m))
  o.position.set(x,y,z)
  parent.add(o)
  return o
}
export function ball(parent,color,x,y,z,w,h=w,d=w,n=10){
  const o=mesh(parent,cached('b'+n,()=>new T.SphereGeometry(1,n,Math.max(5,Math.round(n*.7)))),color,x,y,z)
  o.scale.set(w,h,d)
  return o
}
export function box(parent,color,x,y,z,w,h,d,r=0){
  if(r){
    let g=cached([w,h,d,r].join(','),()=>new RoundedBoxGeometry(w,h,d,1,r))
    return mesh(parent,g,color,x,y,z)
  }
  const o=mesh(parent,cached('box',()=>new T.BoxGeometry()),color,x,y,z)
  o.scale.set(w,h,d)
  return o
}
export function cyl(parent,color,x,y,z,r1,r2,h,n=10){
  const g=cached('c'+[r1,r2,h,n].join(','),()=>new T.CylinderGeometry(r1,r2,h,n))
  return mesh(parent,g,color,x,y,z)
}
export function stick(parent,color,from,to,r=.04,rEnd=r,n=8){
  const a=new T.Vector3(...from), b=new T.Vector3(...to)
  const center=a.clone().lerp(b,.5), dir=b.sub(a)
  const o=cyl(parent,color,...center.toArray(),rEnd,r,dir.length(),n)
  o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize())
  return o
}
// Every flattened piece is drawn with vertex colours, so one material serves
// all of them. A fresh material per piece made the renderer compile a separate
// shader program for each animal built mid-game, which stalled the tab for
// seconds on the first tap in a new scene.
let batchMaterial
function batchedMaterial(){
  if(!batchMaterial)batchMaterial=new T.MeshStandardMaterial({vertexColors:true,roughness:.9})
  return batchMaterial
}
// Flatten opaque scenery once. Shared colors and indexed vertices keep the island inexpensive on tablets.
export function batch(root){
  root.updateWorldMatrix(true,true)
  const inv=root.matrixWorld.clone().invert(), objects=[]
  let vertices=0, indices=0
  root.traverse(o=>{
    if(!o.isMesh || !o.visible) return
    const geo=o.geometry
    vertices+=geo.attributes.position.count
    indices+=geo.index?.count || geo.attributes.position.count
    objects.push(o)
  })
  const pos=new Float32Array(vertices*3), norm=new Float32Array(vertices*3), rgb=new Float32Array(vertices*3)
  const index=new (vertices>65535?Uint32Array:Uint16Array)(indices)
  const v=new T.Vector3(),m=new T.Matrix4(), normal=new T.Matrix3()
  let at=0, idx=0
  for(const o of objects){
    const geo=o.geometry, {position:p,normal:n,color:c}=geo.attributes
    m.multiplyMatrices(inv,o.matrixWorld)
    normal.getNormalMatrix(m)
    const mat=Array.isArray(o.material)?o.material[0]:o.material
    const base=mat.color
    for(let j=0;j<p.count;j++){
      const k=(at+j)*3
      v.fromBufferAttribute(p,j).applyMatrix4(m).toArray(pos,k)
      v.fromBufferAttribute(n,j).applyNormalMatrix(normal).toArray(norm,k)
      const shade= .88+.12*v.y + .065*Math.min(1,Math.max(0,pos[k+1]*2))
      rgb[k]=base.r*(c?c.getX(j):1)*shade
      rgb[k+1]=base.g*(c?c.getY(j):1)*shade
      rgb[k+2]=base.b*(c?c.getZ(j):1)*shade
    }
    const reversed=m.determinant()<0
    const len=geo.index?.count || p.count
    for(let j=0;j<len;j++){
      const k=reversed?j+(j%3===0?1:j%3===1?-1:0):j
      index[idx++]=at+(geo.index?geo.index.getX(k):k)
    }
    at+=p.count
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(pos,3))
  g.setAttribute('normal',new T.BufferAttribute(norm,3))
  g.setAttribute('color',new T.BufferAttribute(rgb,3))
  g.setIndex(new T.BufferAttribute(index,1))
  const obj=new T.Mesh(g,batchedMaterial())
  obj.castShadow=obj.receiveShadow=true
  obj.position.copy(root.position)
  obj.quaternion.copy(root.quaternion)
  obj.scale.copy(root.scale)
  return obj
}

let contactMap
export function contact(parent,w,d,opacity=.32){
  if(!contactMap){
    const can=document.createElement('canvas')
    can.width=can.height=128
    const ctx=can.getContext('2d'), gradient=ctx.createRadialGradient(64,64,3,64,64,64)
    gradient.addColorStop(0,'#fff')
    gradient.addColorStop(.46,'rgba(255,255,255,.82)')
    gradient.addColorStop(1,'rgba(255,255,255,0)')
    ctx.fillStyle=gradient;ctx.fillRect(0,0,128,128)
    contactMap=new T.CanvasTexture(can)
  }
  const c=mesh(parent,cached('plane',()=>new T.PlaneGeometry(1,1)),new T.MeshBasicMaterial({map:contactMap,color:'#482616',transparent:true,opacity,depthWrite:false}),0,.019,0)
  c.scale.set(w,d,1);c.rotation.x=-Math.PI/2
  return c
}

