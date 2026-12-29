import * as T from 'three'
import {ball,box,batch,cyl,group,stick,mesh,randomSequence,TAU} from './shapes.js'
import {bridges,riverZ,span,royalRoads,villages} from './realm.js'
import {butterflies} from './butterflies.js'
import {meadow} from './meadowPaint.js'

const {sin,cos,PI,hypot}=Math
const ivory=0xffefcd,gold=0xffb53f,leaf=0x278a75,azure=0x358caa
const gem=new T.OctahedronGeometry(1)
function lantern(g,x,y,z,lights,scale=1){
  const p=group(g,x,y,z)
  p.scale.setScalar(scale)
  cyl(p,gold,0,.05,0,.195,.13,.14,8)
  const light=mesh(p,gem,0xfff3a2,0,.27,0)
  light.scale.set(.175,.275,.175)
  cyl(p,gold,0,.505,0,.085,.205,.15,8)
  ball(p,ivory,0,.6,0,.061)
  lights.push([x,y+scale*.245,z,.88*scale])
}
function bridge(g,{x,z},lights){
  const h=t=>.48*(1-t*t)
  const body=group(g,x,0,z)
  const n=17
  for(let i=0;i<n;i++){
    const t=(2*i+1)/n-1
    const plank=group(body,0,h(t),span*t)
    plank.rotation.x=Math.atan(.96*t/span)
    box(plank,0x904b55,0,-.132,0,2.94,.19,.34)
    box(plank,[0xffbf85,0xffd393,0xf6ac77][i%3],0,-.039,0,2.77,.135,.305,.026)
    box(plank,ivory,0,.03,-.108,2.47,.014,.021)
    if(i%4===0){
      const stud=mesh(plank,gem,ivory,0,.036,0)
      stud.scale.set(.17,.021,.126)
    }
  }
  for(const s of [-1,1])for(let i=-4;i<=4;i++){
    const t=i/4,y=h(t),a=s*1.32,b=span*t
    if(i<4){
      for(const [level,w,c] of [[.07,.117,azure],[.22,.046,gold],[.62,.075,ivory],[.72,.038,gold]]){
        stick(body,c,[a,y+level,b],[a,h(t+.25)+level,b+span/4],w,w,8)
      }
    }
    if(i%2===0){
      cyl(body,azure,a,y+.35,b,.10,.139,.83,8)
      for(const level of [.13,.72])cyl(body,gold,a,y+level,b,.148,.148,.088,8)
      if(i===0||Math.abs(i)===4)lantern(g,x+a,y+.76,z+b,lights,i?.74:1)
      else ball(body,ivory,a,y+.86,b,.146)
    }else{
      const heart=mesh(body,gem,gold,a,y+.415,b)
      heart.scale.set(.093,.23,.176)
    }
  }
}

function flowers(scene,clusters,rng){
  // A rosette, stems, leaves and buds in a single instanced patch.
  const tones=[[0xff79aa,0xffd9ee,ivory],[0xa08aff,0x75deff,0xfffbdf],
    [0xff8c63,0xffcc46,0xffedaa],[0xdb78ff,0xffc4ed,0xffffff]]
  const tmp=new T.Object3D()
  const patches=tones.map((palette,j)=>{
    const root=group()
    for(let k=0;k<8;k++){
      const a=k*2.4,r=k?.264+.46*rng():0
      const x=r*sin(a),z=r*cos(a),y=.265+.25*rng()+.215*(1-r)
      stick(root,leaf,[x*.85,0,z],[x,y,z],.031,.019,5)
      const bud=group(root,x,y,z)
      bud.rotation.set(-.91+rng()*.48,rng()*.82-.41,a)
      const size=.82+.41*rng()
      bud.scale.setScalar(size)
      for(let p=0;p<5;p++){
        const angle=p*TAU/5
        ball(bud,palette[k%3],.105*sin(angle),.105*cos(angle),0,.079,.124,.065,6).rotation.z=-angle
      }
      ball(bud,k%3?gold:0xffed80,0,0,.069,.093,.093,.064,6)
      for(const s of [-1,1])ball(root,s<0?0x60c552:0xa5e054,x+.09*s,.14,z+.065,.078,.235,.089,6).rotation.z=-.834*s
    }
    const template=batch(root)
    const beds=clusters.filter(c=>c.tone===j)
    const layer=new T.InstancedMesh(template.geometry,template.material,beds.length)
    layer.name='wildflowers'
    layer.frustumCulled=false
    layer.instanceMatrix.setUsage(T.DynamicDrawUsage)
    const positions=beds.map(({x,z,size})=>{
      tmp.position.set(x,0,z)
      tmp.scale.setScalar(size)
      tmp.rotation.y=rng()*.81-.405
      tmp.updateMatrix()
      return {x,z,matrix:tmp.matrix.clone()}
    })
    scene.add(layer)
    return {layer,positions}
  })
  return (cx,cz,ww,hh)=>{
    for(const {layer,positions} of patches){
      layer.count=0
      for(const p of positions)if(Math.abs(p.x-cx)<ww*.5+1.5&&Math.abs(p.z-cz)<hh*.84+2.5){
        layer.setMatrixAt(layer.count++,p.matrix)
      }
      layer.instanceMatrix.needsUpdate=true
    }
  }
}
function flowerBeds(){
  const rng=randomSequence(909)
  const beds=[]
  function bed(x,z,tone,size=1){
    beds.push({x,z,tone,size})
  }
  bed(-4.5,1.94,0,1.16)
  bed(5.8,1.85,1,1.35)
  bed(3.36,6.45,2,.85)
  for(const s of [-1,1]){
    bed(s*5.7,1.91,3,1.04)
    bed(s*6.44,1.55,2,.76)
    bed(s*4.14,1.7,1,.74)
    bed(s*2.01,-.67,0,.64)
    bed(s*2.23,6.05,1,.88)
    bed(s*4.43,6.54,s>0?0:3,.74)
    bed(s*7.24,4.84,0,1.2)
    bed(s*8.16,5.76,2,.84)
    bed(s*2.03,11.08,0,1.15)
    bed(s*3.22,11.53,1,1.08)
  }
  const roads=royalRoads.flat()
  const add=(x,z,tone,size)=>{
    if((x/32)**2+(z/26)**2>.99||Math.abs(z-riverZ(x))<2.51||hypot(x,z-2.64)<4)return
    if(Math.abs(x)<10&&z>-6&&z<7)return
    if(beds.some(p=>(x-p.x)**2+(z-p.z)**2<.96)||roads.some(([a,b])=>(x-a)**2+(z-b)**2<3.45))return
    bed(x,z,tone,size)
  }
  for(const [i,f] of villages.entries()){
    for(const s of [-1,1])for(let k=0;k<5;k++){
      add(f.x+s*(2.22+.34*k),f.z-2+k*.95,(i+k)%4,.76+.45*rng())
    }
  }
  for(const road of royalRoads)for(let i=2;i<road.length;i+=6){
    const [x,z]=road[i],[a,b]=road[i-1],s=(rng()<.5?-1:1)*2.21/hypot(x-a,z-b)
    add(x+(z-b)*s,z-(x-a)*s,Math.floor(rng()*4),.69+rng()*.54)
  }
  for(let i=0;i<115;i++)add(64*rng()-32,52*rng()-26,i%4,.57+rng()*.49)
  return beds
}

function waterGarden(g,scene,rng){
  // Lily leaves and tiny water lilies with bobbing highlights.
  for(let k=0;k<44;k++){
    const x=rng()*62-31,z=riverZ(x)+(k%2?-1:1)*(.91+rng()*.75)
    if(bridges.some(b=>Math.abs(b.x-x)<1.89))continue
    for(let j=0;j<3;j++){
      const r=.317-.052*j,a=x+.342*j,b=z+.32*(j%2)
      cyl(g,j?0x72ce73:0x4ebf93,a,.038,b,r,r,.04,12)
      if(!j&&k%4!==0){
        for(let i=0;i<7;i++){
          const t=TAU*i/7
          const petal=ball(g,k%3?0xffaedc:ivory,a+.119*sin(t),.143,b+.119*cos(t),.064,.124,.087,6)
          petal.rotation.set(.813,t,0,'YXZ')
        }
        ball(g,0xffd750,a,.186,b,.082)
      }
    }
  }
  const foam=new T.InstancedMesh(gem,new T.MeshBasicMaterial({color:0xfffee9}),146)
  const tmp=new T.Object3D()
  foam.frustumCulled=false
  foam.instanceMatrix.setUsage(T.DynamicDrawUsage)
  scene.add(foam)
  return t=>{
    for(let j=0;j<foam.count;j++){
      const x=(j*7.658+t*.33)%66-33,z=riverZ(x)+1.56*sin(27.77*j)
      const v=(.5+.5*sin(3*t+j))**3,r=j%4?.039:.131
      tmp.position.set(x,.099,z)
      tmp.scale.set((j%4?.26:.093)*v,r*v,r*v)
      tmp.updateMatrix()
      foam.setMatrixAt(j,tmp.matrix)
    }
  }
}

export function wildGarden(g,scene,lights,trees){
  const rng=randomSequence(4898)
  const beds=flowerBeds()
  meadow(scene,beds,trees)
  const reveal=flowers(scene,beds,rng)
  for(const b of bridges)bridge(g,b,lights)
  const ripples=waterGarden(g,scene,rng),flutter=butterflies(scene,beds)
  for(const s of [-1,1])for(const [a,z] of [[5.8,1.19],[11.8,-.95],[2.77,11.55],[15.94,9.49],[4.82,-12.1]]){
    const x=s*a
    cyl(g,leaf,x,.93,z,.056,.109,1.86,8)
    for(const y of [.44,1.06,1.75])cyl(g,gold,x,y,z,.117,.117,.091,8)
    for(const k of [-1,1])ball(g,k>0?0xb6e85f:0x5edda0,x+.16*k,1.55,z,.123,.315,.092,7).rotation.z=-.921*k
    lantern(g,x,1.8,z,lights,1.42)
  }
  return (t,cx,cz,ww,hh)=>{
    reveal(cx,cz,ww,hh)
    flutter(t,cx,cz,ww,hh)
    ripples(t)
  }
}
