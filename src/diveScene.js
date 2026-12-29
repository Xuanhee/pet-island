import * as T from 'three'
import {group,mesh,ball,cyl,box,batch,stick,TAU} from './shapes.js'
import {makeDiveReef} from './diveReef.js'
import {makeDiveAnimal} from './diveAnimals.js'
import {createPet} from './characters.js'
import {inRange,seaLife} from './diving.js'

const {cos,sin,hypot,atan2}=Math,{clamp,lerp}=T.MathUtils
const ink=0x173964,amber=0xff9637,mint=0x20cfb9,white=0xfff3cd,lemon=0xffd04f
function barrel(){
  const g=group()
  const tube=(z,r,h,c)=>{cyl(g,c,0,0,z,r,r,h,26).rotation.x=Math.PI/2}
  tube(0,.104,.39,mint)
  tube(.19,.128,.197,amber)
  tube(.284,.12,.044,ink)
  tube(-.212,.123,.185,white)
  for(let j=0;j<5;j++)tube(-.178-j*.025,.128,.014,mint)
  tube(-.313,.149,.053,ink)
  tube(-.348,.153,.047,amber)
  tube(-.37,.139,.014,lemon)
  tube(.098,.119,.041,ink)
  for(const j of [-1,1]){
    const x=j*.106
    box(g,ink,x,-.009,.01,.043,.121,.291,.015)
    box(g,white,x*1.16,-.009,.009,.017,.058,.158,.008)
    stick(g,ink,[x,.016,-.288],[j*.154,.111,-.33],.016)
    ball(g,white,j*.154,.111,-.33,.025)
  }
  box(g,ink,0,.108,.047,.143,.066,.159,.022)
  box(g,lemon,0,.147,.053,.086,.018,.074,.009)
  box(g,ink,0,-.17,.157,.086,.235,.131,.031).rotation.x=.26
  // Padded gloves, pressure dial, and a spool of golden net line.
  ball(g,mint,.08,-.196,.165,.121,.13,.122,15)
  ball(g,ink,.14,-.291,.222,.107,.158,.112).rotation.z=.38
  ball(g,ink,-.192,-.251,-.023,.078,.217,.091).rotation.z=-.47
  ball(g,amber,-.135,-.177,-.081,.09,.063,.12)
  ball(g,mint,-.105,-.114,-.105,.111,.084,.14)
  for(let n=0;n<3;n++)ball(g,mint,-.127,-.047,-.165+n*.051,.042,.058,.032)
  for(let j=-3;j<=3;j++)cyl(g,lemon,-.151,-.012,.103+j*.017,.065,.065,.017,16).rotation.x=1.57
  for(const z of [.029,.175])cyl(g,ink,-.15,-.012,z,.082,.082,.023,20).rotation.x=1.57
  const dial=group(g,0,.058,.293)
  dial.rotation.x=-.32
  for(const [c,r,z] of [[ink,.077,0],[white,.06,.014],[mint,.046,.018]])cyl(dial,c,0,0,z,r,r,.015,20).rotation.x=1.571
  stick(dial,white,[0,0,.032],[-.021,.024,.032],.007)
  return batch(g)
}

function netModel(){
  const g=group()
  mesh(g,new T.TorusGeometry(1,.039,6,36),lemon)
  for(let i=0;i<12;i++){
    const a=TAU*i/12
    ball(g,i%2?amber:white,cos(a),sin(a),0,.072)
    for(const side of [-1,1]){
      const p=Array.from({length:10},(_,j)=>{
        const u=j/9,w=a+side*u*1.69
        return new T.Vector3(cos(w)*cos(u*1.55),sin(w)*cos(u*1.55),sin(u*1.55))
      })
      mesh(g,new T.TubeGeometry(new T.CatmullRomCurve3(p),10,.011,4),0xc7fff7)
    }
  }
  return batch(g)
}
function companion(camera,pet){
  if(!pet)return
  const rig=group(camera),pal=createPet(pet.id,pet.outfit,null,pet.equip)
  rig.add(pal)
  pal.scale.setScalar(.26);pal.position.y=-.162
  const bubble=mesh(rig,new T.SphereGeometry(.258,24,16),new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:'varying vec3 n; varying vec3 v; void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-p.xyz;gl_Position=projectionMatrix*p;}',
    fragmentShader:`varying vec3 n;varying vec3 v;void main(){vec3 a=normalize(n);float edge=pow(1.-abs(dot(normalize(v),a)),2.);
      float glint=smoothstep(.969,.985,dot(a,normalize(vec3(-.44,.68,.61))));
      gl_FragColor=vec4(.78,.996,1.,.045+edge*.83+glint*.74);}`
  }))
  bubble.position.y=.018
  const collar=mesh(rig,new T.TorusGeometry(.172,.017,7,24),mint,0,-.17)
  collar.rotation.x=1.57
  return (t,k,w,h,moving)=>{
    const r=w/h
    rig.position.set(-Math.min(r*.68,1.01)+.039*cos(1.92*t),-.219+.052*sin(2.07*t),-1.73)
    rig.scale.setScalar(Math.min(1.1,r*.92))
    rig.rotation.z=.05*sin(t*1.45)
    pal.rotation.y=.47+.27*cos(1.36*t)+.56*moving
    pal.userData.update(t,moving?.76:.27,k)
  }
}

// Home ranges leave a clear swim channel. The crabs skirt the rock bases.
const spots=[
  ['clownfish',-.93,2.21,2.37,1.02,.77,.43],['blueTang',1.24,2.86,1.14,1.13,.85,.52],
  ['puffer',-.84,1.23,-1.03,.94,1.12,.34],['clownfish',-3.62,3.57,-1.27,.9,1.25,.54],
  ['butterflyfish',2.11,1.48,-2.73,1.13,.57,.47],['squid',-1.58,3.46,-3.78,1.24,1.33,.74],
  ['blueTang',5.33,2.79,3.11,1.08,.88,.51],['puffer',-5.1,1.5,5.38,1.19,1.01,.57],
  ['clownfish',1.44,2.68,8.36,1.09,.86,.65],['blueTang',-7.52,2.19,-5.32,1.13,1,.55],
  ['butterflyfish',-4.84,1.68,8.64,1.04,.98,.53],['squid',7.92,2.88,4.73,1.38,1.62,.62],
  ['seahorse',-2.22,1.55,1.21,1.05,.16,.46],['seahorse',4.32,1.77,-4.74,1.08,.21,.58],
  ['lobster',2.08,.244,2.98,1.51,.57,.39],['dungeness',-2.27,.36,-3.09,1.33,.72,.68],
  ['dungeness',5.71,.37,5.8,1.51,.82,.51],['lobster',-6.98,.29,.47,1.55,.76,.56],
  ['manta',.55,4.13,-5.58,2.76,2.75,.69],['kingCrab',.41,.437,-7.62,1.93,.83,.69],
  ['kingCrab',-6.93,.42,6.15,1.85,.53,.58],['manta',-1.45,3.93,8.19,2.58,2,.61]
]
function school(scene,rng){
  const life=[]
  for(const [index,[id,x,y,z,size,range,rate]] of spots.entries()){
    const a=seaLife[id]
    if(index>3&&rng()>[1,.81,.58,.24][a.tier])continue
    const m=makeDiveAnimal(id)
    m.scale.setScalar(size);scene.add(m)
    const phase=index<2?index*3:rng()*TAU,ground=y<.6
    const f={m,id,size,tier:a.tier,pos:m.position,ground,visible:false,
      move(t){
        const q=phase+t*rate
        const bob=ground?.028:id==='manta'?.35:.18
        m.position.set(x+range*sin(q),y+bob*sin(q*1.41),z+(ground?.21:.47)*cos(q))
        m.rotation.y=id==='kingCrab'||id==='dungeness'?.28*cos(q):id==='seahorse'?.39*sin(q)+.12:atan2(.29*sin(q),cos(q))
        if(id==='manta')m.rotation.x=.19*sin(q)
        m.userData.swim(t+phase,1+.18*a.tier)
      }}
    life.push(f)
  }
  return life
}
function obscured(rocks,from,p){
  const dx=p.x-from.x,dz=p.z-from.z
  return rocks.some(({x,z,r,h})=>{
    const u=((x-from.x)*dx+(z-from.z)*dz)/(dx*dx+dz*dz||1)
    if(u<=0||u>=1)return false
    const y=lerp(from.y,p.y,u)
    return y<h*.87&&hypot(from.x+dx*u-x,from.z+dz*u-z)<r*(.85-.41*y/h)
  })
}
export function createShallows(pet,rng=Math.random){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(60,1,.035,65)
  scene.add(camera)
  const reef=makeDiveReef(scene),fish=school(scene,rng),pal=companion(camera,pet)
  const gun=barrel(),net=netModel(),rope=new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(),new T.Vector3()]),new T.LineBasicMaterial({color:0xffdd87}))
  camera.add(gun);scene.add(net,rope);rope.frustumCulled=false
  const tip=new T.Vector3(),point=new T.Vector3(),look=new T.Vector3(),position=new T.Vector3(0,2.35,6)
  let yaw=0,pitch=-.135,t=0,W=0,H=0,follow=null,pulled=0,flash=0,turning=false
  const axis={x:0,y:0}
  function reset(){axis.x=axis.y=0;follow=null;turning=false}
  function find(){
    reset()
    // Face a nearby unobstructed creature. The player still swims and aims.
    for(const f of fish){
      if(f.gone||f.dist<1.55||obscured(reef.rocks,position,f.pos))continue
      if(!follow||f.dist<follow.dist)follow=f
    }
    turning=!!follow
  }
  function turn(dx,dy){
    follow=null
    yaw-=dx*2.46/Math.min(W,H)
    pitch=clamp(pitch+dy*1.85/Math.min(W,H),-1.14,.87)
  }
  function swim(dt,target){
    let dx=axis.x,dz=axis.y
    const focus=target||follow
    if(focus){
      const v=look.subVectors(focus.pos,position)
      const goal=atan2(v.x,-v.z),d=goal-yaw
      yaw+=atan2(sin(d),cos(d))*Math.min(dt*5,1)
      pitch=lerp(pitch,clamp(atan2(v.y,hypot(v.x,v.z)),-1.14,.84),Math.min(dt*5,1))
      if(follow){
        if(turning){
          if(Math.abs(atan2(sin(d),cos(d)))<.025)follow=null
        }else if(v.length()<inRange[focus.tier]-.75)follow=null
        else dz=1
      }
    }
    if(target)return
    const p=position,k=dt*3.32
    p.x+=(dx*cos(yaw)+dz*sin(yaw)*cos(pitch))*k
    p.z+=(dx*sin(yaw)-dz*cos(yaw)*cos(pitch))*k
    p.y=clamp(p.y+k*dz*sin(pitch),.97,6.6)
    for(const {x,z,r,h} of reef.rocks){
      const d=hypot(p.x-x,p.z-z)||.001
      if(d<r+.13&&p.y<h+.24){
        p.x=x+(p.x-x)*(r+.13)/d
        p.z=z+(p.z-z)*(r+.13)/d
      }
    }
    const len=hypot(p.x,p.z)
    if(len>12){p.x*=12/len;p.z*=12/len}
  }
  function draw(renderer,dt,w,h,target,cast,hits){
    W=w;H=h;t+=dt
    for(const f of fish){
      if(f.gone){
        if(f.m.visible){
          const u=clamp((t-f.gone)/.47,0,1)
          f.m.scale.setScalar(f.size*(1-u*u))
          f.pos.copy(f.start).lerp(position,u*.68)
          f.pos.y+=.29*sin(Math.PI*u)
          if(u>=1)f.m.visible=false
        }
        continue
      }
      if(f!==target)f.move(t)
      else f.m.userData.swim(t,2.4)
    }
    swim(dt,target)
    camera.aspect=w/h;camera.updateProjectionMatrix()
    camera.position.copy(position);camera.position.y+=.031*sin(t*1.73)
    camera.rotation.set(pitch,-yaw,.011*sin(t*1.47),'YXZ')
    camera.updateMatrixWorld(true)
    reef.update(t,camera)
    let closest=null,score=Infinity
    for(const f of fish){
      f.visible=false
      if(f.gone)continue
      f.dist=position.distanceTo(f.pos)
      f.m.visible=f.dist>.86
      if(!f.m.visible)continue
      point.copy(f.pos).project(camera)
      if(point.z<0||point.z>=1||Math.abs(point.x)>1.03||Math.abs(point.y)>1.03||obscured(reef.rocks,position,f.pos))continue
      f.visible=true
      f.x=(1+point.x)*w/2;f.y=(1-point.y)*h/2
      f.r=clamp(.445*h*f.size/f.dist,25,.22*h)
      const rank=hypot(point.x,point.y)+.045*f.dist
      if(f.dist<=inRange[f.tier]&&rank<score&&f.y>85&&f.y<h-70&&f.x>49&&f.x<w-49){score=rank;closest=f}
    }
    const k=Math.min(1,w/h)
    gun.position.set(.31*k,-.298+.008*sin(2.1*t),-.756)
    gun.scale.setScalar(.71*k)
    gun.rotation.set(.33+flash*.19,.38*k,-.119+.027*sin(1.5*t),'YXZ')
    flash=Math.max(0,flash-dt*4)
    pal?.(t,flash>.3,w,h,hypot(axis.x,axis.y)>.1||!!follow)
    net.visible=rope.visible=!!target
    if(target){
      tip.set(0,0,-.37);gun.localToWorld(tip)
      const u=Math.min(1,cast)
      if(hits!==pulled){pulled=hits;flash=.6}
      net.position.copy(tip).lerp(target.pos,u)
      net.position.y+=sin(Math.PI*u)*.29
      net.quaternion.copy(camera.quaternion)
      net.rotateZ(t*.52)
      net.scale.setScalar((.11+target.size*.61*Math.min(1,u*1.7))*(1-.18*hits)+.019*cos(9*t))
      const pos=rope.geometry.attributes.position
      pos.setXYZ(0,...tip.toArray());pos.setXYZ(1,...net.position.toArray());pos.needsUpdate=true
    }
    renderer.render(scene,camera)
    return closest
  }
  function aim(x,y){
    let best=null,d=Infinity
    for(const f of fish){
      if(!f.visible||f.gone)continue
      const gap=hypot(f.x-x,(f.y-y)*1.23)/Math.max(34,f.r+7)
      if(gap<=1&&gap<d){best=f;d=gap}
    }
    return best
  }
  function dispose(){
    reef.dispose?.()
    const resources=new Set()
    scene.traverse(m=>{
      if(m.geometry)resources.add(m.geometry)
      if(m.material)resources.add(m.material)
    })
    resources.forEach(r=>r.dispose())
  }
  return {draw,turn,axis,reset,aim,dispose,find,
    approach(f){reset();follow=f},
    fire(){reset();flash=1},
    catch(f){f.gone=t||.001;f.start=f.pos.clone();flash=1}}
}
