import * as T from 'three'
import {group,ball,stick,batch,randomSequence,TAU} from './shapes.js'

const {sin,cos,PI,hypot}=Math

// The two lobes share a hinge at the thorax. Paint their scalloped borders,
// jewel spots and luminous centres into the mesh, including its reverse side.
function wing([rim,tip,heart]){
  const xyz=[],rgb=[],indices=[]
  function vertex(x,y,z,color){
    xyz.push(x,y,z)
    new T.Color(color).toArray(rgb,rgb.length)
    return xyz.length/3-1
  }
  function lobe(x,y,z,outline){
    const curve=new T.Path()
    curve.moveTo(outline[0],outline[1])
    for(let i=2;i<outline.length;i+=6)curve.bezierCurveTo(...outline.slice(i,i+6))
    const points=curve.getPoints(9).slice(0,-1)
    let prev=vertex(x,y,z,0xfffbc7)
    for(const [size,color] of [[.44,heart],[.78,tip],[.84,rim],[1,rim]]){
      const start=xyz.length/3
      for(const p of points)vertex(x+(p.x-x)*size,y+(p.y-y)*size,z,color)
      for(let i=0;i<points.length;i++){
        const j=(i+1)%points.length
        if(size===.44)indices.push(prev,start+i,start+j)
        else indices.push(prev+i,start+i,start+j,prev+i,start+j,prev+j)
      }
      prev=start
    }
  }
  lobe(.135,-.105,0,[.003,0, .19,.045,.39,-.013,.263,-.163,
    .19,-.246,.149,-.171,.117,-.26, .102,-.187,.027,-.202,.003,0])
  lobe(.211,.12,.007,[.007,-.015, .025,.139,.308,.325,.423,.283,
    .46,.24,.405,.057,.336,.022, .28,-.076,.108,-.014,.007,-.015])
  for(const [x,y,r] of [[.332,.224,.034],[.377,.154,.022],[.337,.104,.017],[.19,-.15,.025],[.24,-.097,.016]])
    for(const z of [-.005,.012]){
      const i=vertex(x,y+r,z,0xfffde0)
      vertex(x-r,y,z,0xffffff)
      vertex(x,y-r,z,0xfff6ba)
      vertex(x+r,y,z,0xffffff)
      indices.push(i,i+1,i+2,i,i+2,i+3)
    }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  g.setIndex(indices)
  return g
}

function body(){
  const b=group()
  ball(b,0x422455,0,-.03,0,.032,.15,.03,7)
  ball(b,0x522968,0,.095,0,.045,.046,.045,7)
  for(const s of [-1,1]){
    stick(b,0x53325d,[0,.104,0],[.085*s,.199,.022],.009,.007,4)
    ball(b,0xffdf7c,.085*s,.199,.022,.018,.019,.018,5)
  }
  return batch(b).geometry
}

function radiance(){
  const size=32,data=new Uint8Array(size*size*4)
  for(let i=0;i<size*size;i++){
    const r=hypot(i%size-15.5,Math.floor(i/size)-15.5)/16
    data.set([255,255,255,Math.round(255*Math.max(0,1-r)**2)],4*i)
  }
  const map=new T.DataTexture(data,size,size)
  map.magFilter=T.LinearFilter
  map.needsUpdate=true
  return new T.MeshBasicMaterial({map,blending:T.AdditiveBlending,transparent:true,depthWrite:false})
}

export function butterflies(scene,flowers){
  const rng=randomSequence(743),swarm=[]
  for(const {x,z} of flowers){
    if(swarm.length>=3&&swarm.some(b=>hypot(b.x-x,b.z-z)<7.2))continue
    swarm.push({x,z,phase:rng()*TAU,rate:.85+rng()*.54,scale:.89+rng()*.19})
  }
  const paint=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,fog:false})
  function layer(geometry,n,material=paint){
    const mesh=new T.InstancedMesh(geometry,material,n*swarm.length)
    mesh.frustumCulled=false
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    scene.add(mesh)
    return mesh
  }
  const wings=[[0x552978,0xf542c0,0xffb782],[0x3634ae,0x2ca5ff,0x85fff8],[0xbe3877,0xff963a,0xffee71]]
    .map(colors=>layer(wing(colors),2))
  const bodies=layer(body(),1),light=layer(new T.PlaneGeometry(),3,radiance())
  const layers=[...wings,bodies,light]
  const pose=new T.Object3D(),hinge=new T.Matrix4(),spark=new T.Object3D()
  spark.rotation.x=-.64
  return (t,cx,cz,ww,hh)=>{
    for(const layer of layers)layer.count=0
    for(const [i,b] of swarm.entries()){
      if(Math.abs(b.x-cx)>ww*.5+1.8||Math.abs(b.z-cz)>hh*.84+4)continue
      const p=b.phase+t*b.rate,drift=sin(p*.69+b.phase)
      // Slow down at the blossom, then lift into an asymmetric figure eight.
      const lift=(1-cos(p))*.5
      const x=b.x+sin(p)*(.68+.47*lift)+.16*drift
      const z=b.z+.44*sin(p*2)+.68*lift*drift
      const y=.68+.87*lift+.12*sin(p*4)
      pose.position.set(x,y,z)
      pose.rotation.set(-.78+.24*drift,.28*sin(p*1.8),-.72*cos(p)+.19*drift)
      pose.scale.setScalar(b.scale)
      pose.updateMatrix()
      bodies.setMatrixAt(bodies.count++,pose.matrix)
      const pair=wings[i%wings.length]
      const flap=.52+(.26+.36*lift)*sin(t*(16+3*b.rate)+b.phase+sin(3*p))
      for(const a of [-flap,PI+flap]){
        hinge.makeRotationY(a).premultiply(pose.matrix)
        pair.setMatrixAt(pair.count++,hinge)
      }
      for(let k=0;k<3;k++){
        const f=(t*1.26+b.phase+k*.5)%1
        spark.position.set(x-(k?f*.53*cos(p):0),y-(k?f*.62:0),z-(k?.21*sin(f*5+k):.18))
        spark.scale.setScalar(k?.19*sin(PI*f):1.12)
        spark.updateMatrix()
        light.setMatrixAt(light.count,spark.matrix)
        light.setColorAt(light.count++,k?golden:halos[i%halos.length])
      }
    }
    for(const layer of layers)if(layer.count)layer.instanceMatrix.needsUpdate=true
    if(light.count)light.instanceColor.needsUpdate=true
  }
}

const golden=new T.Color(0xffef9a)
const halos=[0x8a3c72,0x3a798c,0x96581c].map(c=>new T.Color(c))
