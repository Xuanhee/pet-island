import * as T from 'three'
import {group,mesh,ball,cyl,stick,batch,TAU,randomSequence} from './shapes.js'
import {deepSpots,deepCreatures} from './deepSea.js'
import {deepEntrance} from './journey.js'
import {floorAt} from './terrain.js'

const {PI,sin,cos}=Math
const clamp=T.MathUtils.clamp

const ivory=0xfff6cb,white=0xfffdfa,ink=0x292041
const lemon=0xffed78,coral=0xff6a5e,blush=0xff8a9b
const mint=0x3ee2c8,jade=0x16c6a6,lime=0x98ee74
const slate=0x3d5a8c,deepSlate=0x263a66,stone=0x5d7db0,stoneTop=0x88a8d8

function curve(g,c,r,points){
  const line=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
  return mesh(g,new T.TubeGeometry(line,12,r,6),c)
}
function eye(g,x,y,z,s=1){
  ball(g,ink,x,y,z,.105*s,.13*s,.07*s,9)
  ball(g,white,x-.032*s,y+.04*s,z+.05*s,.038*s,.045*s,.028*s,7)
}
function cheek(g,x,y,z,s=1){
  ball(g,blush,x,y,z,.13*s,.075*s,.05*s,8)
}
function smile(g,x,y,z,w=.15,r=.026){
  curve(g,ink,r,[[x-w,y+.04,z],[x,y,z+.02],[x+w,y+.04,z]])
}

function radialTexture(n=32,power=3){
  const data=new Uint8Array(n*n*4)
  for(let i=0;i<n*n;i++){
    const x=(i%n-(n-1)/2)/(n/2),y=(Math.floor(i/n)-(n-1)/2)/(n/2),d=x*x+y*y
    data.set([255,255,255,Math.round(255*Math.max(0,1-d)**power)],i*4)
  }
  const map=new T.DataTexture(data,n,n)
  map.magFilter=map.minFilter=T.LinearFilter
  map.needsUpdate=true
  return map
}
function halo(parent,map,c,x,y,z,size,opacity,flat=false){
  const m=new T.MeshBasicMaterial({color:c,map,transparent:true,opacity,depthWrite:false,blending:T.AdditiveBlending})
  const h=mesh(parent,new T.PlaneGeometry(1,1),m,x,y,z)
  if(flat)h.rotation.x=-PI/2
  h.scale.setScalar(size)
  h.renderOrder=1
  return h
}

// Every animal is a little hero piece: it faces the camera like its picture
// book sticker, so the nameplate icon and the 3D model read as the same friend.
const builders={
  clown(g){
    const c=0xff8a34,fin=0xffb845,light=0xffd27a,rim=0xb04a1e,band=0xfff6e0
    ball(g,fin,-1.06,0,0,.42,.46,.13,9).rotation.z=.16
    ball(g,0xffd27a,-1.02,.3,0,.2,.14,.1,7).rotation.z=.3
    ball(g,fin,-.14,.58,0,.4,.26,.1,8).rotation.z=-.16
    ball(g,fin,-.2,-.52,0,.34,.2,.1,8).rotation.z=.18
    ball(g,c,0,0,0,.98,.62,.44,13)
    ball(g,light,.06,-.3,.16,.66,.24,.32,10)
    for(const [x,w] of [[-.34,.17],[.16,.15]]){
      const k=Math.sqrt(1-(x/.98)**2)
      ball(g,rim,x,0,0,w+.05,.62*k+.03,.44*k+.035,11)
      ball(g,band,x,0,0,w,.62*k+.025,.44*k+.03,11)
    }
    ball(g,fin,.16,.02,.44,.24,.13,.08,8).rotation.z=-.5
    eye(g,.6,.16,.36,1.05)
    cheek(g,.52,-.1,.37,.95)
    smile(g,.76,-.1,.33,.11)
  },
  tang(g){
    const c=0x3b8fe8,fin=0xffd23e,belly=0x7fe3e6,dark=0x22304d
    ball(g,fin,-1.06,0,0,.44,.48,.13,9).rotation.z=.18
    ball(g,0xffe27a,-1.0,.32,0,.2,.14,.1,7)
    ball(g,c,-.1,.56,0,.36,.24,.1,8).rotation.z=-.14
    ball(g,fin,-.16,-.54,0,.32,.2,.1,8).rotation.z=.16
    ball(g,c,0,0,0,.98,.66,.44,13)
    ball(g,belly,.08,-.32,.15,.64,.24,.32,10)
    ball(g,dark,.06,.28,.3,.5,.18,.22,9).rotation.z=-.1
    ball(g,c,.3,.36,.34,.28,.14,.16,8)
    curve(g,dark,.028,[[-.16,.4,.36],[-.02,.16,.44],[0,-.2,.44]])
    curve(g,dark,.026,[[.14,.38,.36],[.24,.16,.42],[.24,-.16,.42]])
    ball(g,fin,-.78,.02,0,.16,.3,.36,8)
    ball(g,c,.16,.06,.44,.24,.13,.08,8).rotation.z=-.5
    eye(g,.6,.16,.36,1.05)
    cheek(g,.54,-.1,.37,.95)
    smile(g,.76,-.1,.33,.1)
  },
  shrimp(g){
    const c=0xffa48e,rim=0xe07c50,light=0xffd0b8,red=0xff5d6c
    const segs=[[.5,.34,0,.42,.4,.34],[.26,.44,0,.36,.36,.3],[0,.34,0,.34,.34,.28],[-.24,.12,0,.32,.32,.26],[-.42,-.14,0,.28,.29,.24],[-.52,-.4,0,.24,.26,.22]]
    segs.forEach(([x,y,z,w,h,d],i)=>ball(g,i%2?c:light,x,y,z,w,h,d,10))
    ball(g,red,-.62,-.58,0,.18,.32,.13,8).rotation.z=.45
    ball(g,red,-.86,-.48,0,.15,.3,.12,8).rotation.z=.75
    ball(g,red,-.42,-.72,0,.15,.28,.12,8).rotation.z=.1
    for(const [x,y] of [[.1,.06],[0,-.06],[-.12,-.18],[-.24,-.32]])stick(g,rim,[x,y,0],[x-.06,y-.2,-.02],.035)
    curve(g,rim,.032,[[.68,.52,.08],[.86,.84,.1],[1.06,.92,.1]])
    curve(g,rim,.032,[[.62,.48,.1],[.72,.86,.12],[.94,1.02,.1]])
    eye(g,.64,.42,.28,.95)
    cheek(g,.58,.22,.3,.85)
    smile(g,.84,.26,.22,.09,.024)
  },
  starfish(g){
    const c=0xffa53a,light=0xffd06a
    for(let k=0;k<5;k++){
      const arm=group(g)
      arm.rotation.z=k*TAU/5
      ball(arm,c,0,.62,0,.26,.52,.2,9)
      ball(arm,light,0,.92,0,.13,.2,.14,7)
      ball(arm,light,0,.5,0,.08,.09,.17,6)
    }
    ball(g,c,0,0,0,.5,.5,.3,11)
    eye(g,-.17,.04,.26,1)
    eye(g,.17,.04,.26,1)
    cheek(g,-.3,-.1,.22,.9)
    cheek(g,.3,-.1,.22,.9)
    smile(g,0,-.08,.27,.1,.022)
    ball(g,light,0,-.28,.24,.07,.07,.05,7)
  },
  crab(g){
    const c=0xff5a4a,rim=0xa42f26,light=0xffb08a
    for(const s of [-1,1]){
      for(let j=0;j<3;j++){
        const y=-.18-.16*j
        stick(g,rim,[s*.55,y-.05,0],[s*(.95+.04*j),y-.22,-.02],.055)
      }
      stick(g,rim,[s*.42,.22,0],[s*.72,.5,0],.07)
      ball(g,c,s*.84,.62,0,.22,.24,.16,9)
      ball(g,c,s*.98,.72,.02,.14,.19,.13,8).rotation.z=-s*.5
      ball(g,c,s*.72,.76,.02,.11,.16,.11,8).rotation.z=s*.5
      stick(g,rim,[s*.22,.46,.18],[s*.26,.76,.2],.05)
      ball(g,ivory,s*.26,.82,.22,.17,.18,.15,9)
      ball(g,ink,s*.27,.82,.33,.09,.11,.07,8)
      ball(g,white,s*.24,.86,.39,.035,.04,.025,6)
    }
    ball(g,c,0,0,0,.72,.5,.44,13)
    ball(g,light,0,-.14,.3,.42,.24,.24,10)
    cheek(g,-.4,-.02,.32,.85)
    cheek(g,.4,-.02,.32,.85)
    smile(g,0,-.02,.36,.11)
  },
  seahorse(g){
    const c=0xffa03a,rim=0xc96a24,light=0xffd06a,fin=0xffd23e
    curve(g,rim,.11,[[0,-.6,-.02],[-.1,-.8,-.02],[.08,-.94,-.02],[.28,-.86,-.02],[.24,-.72,-.02]])
    curve(g,c,.085,[[0,-.6,.02],[-.1,-.8,.02],[.08,-.94,.02],[.28,-.86,.02],[.24,-.72,.02]])
    ball(g,c,0,-.28,0,.36,.42,.32,11)
    ball(g,light,.06,-.34,.16,.26,.3,.2,9)
    ball(g,c,.05,.02,0,.24,.26,.22,9)
    ball(g,c,.16,.3,0,.34,.32,.28,11)
    ball(g,c,.5,.22,0,.28,.13,.14,9).rotation.z=-.12
    for(const [x,y,a] of [[.02,.58,-.45],[.16,.64,0],[.3,.58,.45]]){
      ball(g,fin,x,y,0,.09,.17,.08,7).rotation.z=a
    }
    ball(g,fin,-.3,.04,0,.2,.3,.09,8).rotation.z=.3
    eye(g,.24,.36,.22,.95)
    cheek(g,.16,.22,.24,.8)
    smile(g,.58,.16,.26,.07,.02)
  },
  jelly(g){
    const c=0xb987f2,rim=0x6b47a8,light=0xe6c6ff,tent=0xf0b8ff
    for(const [x,len,sw] of [[-.42,1.0,.16],[-.16,1.22,-.12],[.14,1.1,.14],[.4,1.0,-.14]]){
      curve(g,tent,.06,[[x,-.12,.05],[x+sw,-.12-len*.5,.1],[x-sw*.6,-.12-len,.05]])
    }
    for(let j=0;j<6;j++){
      const a=(j-2.5)*.42
      ball(g,c,.6*sin(a),-.06-.04*Math.abs(a)*(1-Math.abs(a)),.5*cos(a)-.02,.24,.2,.22,8)
    }
    ball(g,c,0,.28,0,.82,.62,.68,14)
    ball(g,rim,0,.86,0,.24,.1,.2,8)
    ball(g,light,-.2,.46,.4,.3,.16,.16,8).rotation.z=.4
    eye(g,-.24,.3,.6,1.15)
    eye(g,.24,.3,.6,1.15)
    cheek(g,-.44,.16,.43,1)
    cheek(g,.44,.16,.43,1)
    smile(g,0,.18,.64,.13)
  },
  lobster(g){
    const c=0xf04a36,rim=0xa42f26,light=0xffd7a8,dark=0xc23024
    for(const a of [-.55,0,.55])ball(g,c,sin(a)*.26,-.84,0,.16,.34,.12,8).rotation.z=-a
    ball(g,c,0,-.58,0,.34,.26,.28,10)
    ball(g,dark,0,-.4,0,.4,.24,.32,10)
    ball(g,c,0,-.2,0,.46,.26,.36,11)
    ball(g,c,0,.08,0,.52,.46,.4,12)
    ball(g,light,0,.1,.27,.3,.3,.2,9)
    for(const s of [-1,1]){
      stick(g,rim,[s*.36,.26,0],[s*.56,.5,0],.08)
      ball(g,c,s*.68,.6,0,.24,.28,.17,10)
      ball(g,c,s*.84,.78,.02,.14,.22,.14,9).rotation.z=-s*.45
      ball(g,c,s*.52,.82,.02,.12,.19,.13,9).rotation.z=s*.5
      curve(g,rim,.035,[[s*.18,.44,.1],[s*.35,.8,.1],[s*.62,1.02,.1]])
      for(let j=0;j<3;j++)stick(g,rim,[s*.4,.02-.12*j,0],[s*(.68+.04*j),-.1-.14*j,-.04],.045)
      stick(g,rim,[s*.18,.44,.16],[s*.2,.64,.18],.045)
      ball(g,ivory,s*.2,.68,.2,.15,.16,.13,9)
      ball(g,ink,s*.21,.68,.29,.08,.1,.06,8)
      ball(g,white,s*.185,.715,.34,.03,.035,.02,6)
    }
    cheek(g,-.32,.16,.32,.9)
    cheek(g,.32,.16,.32,.9)
    smile(g,0,.02,.4,.12)
    ball(g,light,-.2,.3,.3,.04,.04,.03,6)
    ball(g,light,.24,.34,.28,.04,.04,.03,6)
  },
  puffer(g){
    const c=0xffc93e,light=0xfff2c4,spike=0xffed78
    for(let k=0;k<14;k++){
      const a=k*TAU/14
      const x=cos(a)*.8,y=sin(a)*.8
      stick(g,spike,[x,y,0],[x*1.15,y*1.15,0],.1,.015,6)
    }
    ball(g,c,-.9,0,0,.2,.3,.14,8).rotation.z=.3
    ball(g,c,.9,0,0,.2,.3,.14,8).rotation.z=-.3
    ball(g,c,0,0,0,.86,.86,.74,16)
    ball(g,light,0,-.22,.4,.56,.46,.34,11)
    eye(g,-.32,.14,.66,1.25)
    eye(g,.32,.14,.66,1.25)
    cheek(g,-.58,-.08,.5,1.1)
    cheek(g,.58,-.08,.5,1.1)
    ball(g,0xffa07a,0,-.18,.72,.14,.1,.08,8)
    ball(g,ink,0,-.18,.78,.06,.035,.03,6)
    ball(g,0xe0a83c,-.4,-.4,.52,.05,.05,.04,6)
    ball(g,0xe0a83c,.36,-.42,.5,.05,.05,.04,6)
    ball(g,0xe0a83c,.52,-.18,.55,.04,.04,.03,6)
  },
  lantern(g,model){
    const c=0x3b4f96,belly=0x5f82c9,fin=0x2b3d7c,tooth=0xfff6e0
    ball(g,fin,-.82,0,0,.34,.4,.12,9).rotation.z=.15
    ball(g,fin,-.16,.5,0,.3,.2,.09,8).rotation.z=-.16
    ball(g,fin,-.1,-.46,0,.28,.18,.09,9).rotation.z=.14
    ball(g,c,0,0,0,.82,.58,.44,13)
    ball(g,belly,.05,-.24,.2,.58,.24,.28,10)
    ball(g,0x8a2f56,.62,-.06,.16,.22,.16,.16,9)
    for(const [x,y,z] of [[.64,.02,.32],[.72,-.04,.3],[.6,-.05,.32]])ball(g,tooth,x,y,z,.045,.06,.035,6)
    eye(g,.46,.12,.38,1.2)
    cheek(g,.34,-.08,.38,.9)
    curve(g,0x6f8fc4,.04,[[.18,.52,.05],[.42,.95,.08],[.72,.94,.08]])
    return mesh(model,new T.SphereGeometry(.17,12,9),new T.MeshBasicMaterial({color:0xfff3a0}),.74,.9,.08)
  },
  turtle(g){
    const shell=0x2fbf8f,light=0x9df5d0,skin=0x7fe0a8,fin=0x3ccf9f
    ball(g,fin,-.82,.12,0,.34,.16,.14,8).rotation.z=.5
    ball(g,fin,.82,.12,0,.34,.16,.14,8).rotation.z=-.5
    ball(g,fin,-.5,-.62,0,.24,.14,.12,8).rotation.z=-.5
    ball(g,fin,.5,-.62,0,.24,.14,.12,8).rotation.z=.5
    ball(g,fin,0,-.86,0,.1,.15,.08,7)
    ball(g,shell,0,-.18,0,.72,.64,.56,14)
    ball(g,light,0,-.18,.36,.38,.32,.3,10)
    for(let k=0;k<6;k++){
      const a=k*TAU/6+PI/6
      ball(g,light,cos(a)*.44,-.18+sin(a)*.38,.3,.14,.13,.18,8)
    }
    ball(g,skin,0,.52,.02,.38,.34,.32,12)
    eye(g,-.15,.56,.28,1)
    eye(g,.15,.56,.28,1)
    cheek(g,-.28,.44,.24,.9)
    cheek(g,.28,.44,.24,.9)
    smile(g,0,.44,.31,.1)
  },
  octopus(g){
    const c=0xb97fe8,light=0xe6ccff,spot=0xf0d8ff
    const arms=[
      [[-.42,-.12],[-.8,-.26],[-.9,-.66],[-.68,-.84]],
      [[-.22,-.24],[-.42,-.62],[-.56,-.94],[-.34,-1.06]],
      [[0,-.28],[.02,-.72],[.14,-1.02],[.34,-.94]],
      [[.22,-.24],[.42,-.62],[.56,-.94],[.34,-1.06]],
      [[.42,-.12],[.8,-.26],[.9,-.66],[.68,-.84]]
    ]
    for(const arm of arms)curve(g,c,.085,arm.map(([x,y],j)=>[x,y,.02*j]))
    for(const [x,y] of [[-.46,-.6],[-.5,-.82],[.48,-.6],[.5,-.82]]){
      ball(g,light,x,y,.1,.04,.04,.03,6)
    }
    ball(g,c,0,.22,0,.62,.56,.52,14)
    ball(g,light,-.16,.42,.3,.22,.12,.12,8).rotation.z=.4
    eye(g,-.18,.26,.44,1.1)
    eye(g,.18,.26,.44,1.1)
    cheek(g,-.38,.12,.36,1)
    cheek(g,.38,.12,.36,1)
    smile(g,0,.1,.48,.12)
    ball(g,spot,.3,.42,.32,.05,.05,.04,6)
    ball(g,spot,-.34,.34,.3,.04,.04,.03,6)
  },
  whale(g){
    const c=0x4fb3e8,belly=0xfff0c8,fin=0x3a9ad4,spout=0x9efbff
    ball(g,fin,-1.12,.12,0,.3,.38,.14,9).rotation.z=.5
    ball(g,fin,-1.02,.44,0,.26,.32,.13,9).rotation.z=-.35
    ball(g,c,0,0,0,1.0,.72,.55,14)
    ball(g,belly,.14,-.34,.24,.72,.3,.36,11)
    ball(g,fin,.12,-.44,.38,.34,.15,.14,8).rotation.z=.5
    eye(g,.56,.12,.44,1.15)
    cheek(g,.5,-.08,.47,1)
    smile(g,.8,-.1,.36,.12)
    curve(g,spout,.04,[[-.02,.68,0],[-.06,.96,0]])
    ball(g,spout,-.18,1.02,0,.1,.1,.09,7)
    ball(g,spout,.02,1.14,0,.12,.1,.1,7)
    ball(g,spout,.2,1.02,0,.1,.1,.09,7)
    ball(g,spout,-.34,.86,0,.06,.07,.06,6)
    ball(g,spout,.34,.9,0,.06,.07,.06,6)
  }
}

function buildCreature(id,haloMap){
  const model=group()
  const still=group()
  const builder=builders[id]
  const glow=builder?builder(still,model):null
  model.add(batch(still))
  if(glow){
    model.userData.glow=glow
    model.userData.glowHalo=halo(model,haloMap,0xfff0a0,glow.position.x,glow.position.y,.12,1.05,.4)
  }
  model.userData.id=id
  model.userData.halo=halo(model,haloMap,0x66e6ff,0,0,-.6,3.1,.2)
  return model
}

function weed(g,x,y,z,h,c,seed){
  const rng=randomSequence(seed),plant=group(g,x,y,z)
  plant.scale.setScalar(h)
  for(let i=-2;i<=2;i++){
    const len=.59+(2-Math.abs(i))*.157+.14*rng(),bend=rng()*TAU
    const a=group(plant,i*.052,0,0)
    a.rotation.set((rng()-.5)*.52,rng()*.65-.31,-i*.244)
    const geo=new T.SphereGeometry(1,7,9),p=geo.attributes.position
    for(let j=0;j<p.count;j++){
      const u=(p.getY(j)+1)/2
      p.setXYZ(j,.102*p.getX(j)+.065*sin(u*7+bend)*u,len*u,.042*p.getZ(j)+.073*u*u)
    }
    geo.computeVertexNormals()
    mesh(a,geo,i===0?lime:i%2?c:0x7ff0d6)
  }
}
function fan(g,x,y,z,h,c,seed=143){
  const rng=randomSequence(seed),plant=group(g,x,y,z)
  plant.scale.setScalar(h)
  function branch(a,angle,len,r,n){
    const b=[a[0]+sin(angle)*len,a[1]+cos(angle)*len,a[2]+(rng()-.5)*.14]
    stick(plant,c,a,b,r,r*.76,7)
    ball(plant,c,...b,r*.815,r*.829,r*.809,7)
    if(n){
      branch(b,angle*.68+rng()*.6-.3,len*.84,r*.79,n-1)
      const side=b[0]<0?-1:1
      branch(b,angle*.5+side*(.54+rng()*.54),len*.74,r*.74,n-1)
    }else ball(plant,c===coral?0xff9287:ivory,...b,r*.74,r*.912,r*.765,7)
  }
  for(const side of [-1,1])branch([0,0,0],side*.31,.341,.093,3)
}
function sponge(g,x,z,h,c){
  for(let j=-1;j<=1;j++){
    const unit=group(g,x+j*h*.246,0,z+.12*cos(j*3))
    unit.scale.setScalar(h)
    unit.rotation.set(.09,.04,-j*.28)
    const top=j?j<0?.574:.717:.95
    cyl(unit,c,0,top*.5,0,.146,.079,top,9)
    cyl(unit,deepSlate,0,top,0,.109,.119,.019,9)
    const rim=mesh(unit,new T.TorusGeometry(.132,.033,6,16),lemon,0,top+.017,0)
    rim.rotation.x=-PI/2
  }
}

function kelpTower(){
  const g=group()
  ball(g,deepSlate,0,-.05,0,1.55,.62,1.05,12)
  ball(g,slate,.18,.42,-.05,1.08,.5,.82,11)
  ball(g,stoneTop,-.34,.74,.05,.62,.36,.52,10)
  sponge(g,-1.05,.5,.5,0xff8f52)
  weed(g,-.42,.75,0,2.5,0x1fa98f,17)
  weed(g,.16,.86,0,3.1,0x35c9a5,23)
  weed(g,.72,.5,0,1.8,0x7fe36e,41)
  fan(g,1.22,.15,.1,1.05,0xff7d8f,31)
  const st=group(g,.85,-.12,.85)
  st.scale.setScalar(.34)
  st.rotation.x=-1
  builders.starfish(st)
  return batch(g)
}
function coralGarden(){
  const g=group()
  ball(g,deepSlate,0,-.02,0,1.5,.58,1.0,12)
  ball(g,slate,-.42,.34,.05,.92,.46,.72,11)
  ball(g,stone,-.9,.1,.3,.55,.36,.5,9)
  fan(g,.15,.42,0,1.75,0xff7d8f,37)
  fan(g,-.55,.6,0,1.4,0xffb14a,53)
  fan(g,.95,.28,0,1.25,0xb98ff5,67)
  sponge(g,-1.1,.5,.5,0x62c6ff)
  weed(g,1.35,.2,0,2.0,0x1fa98f,61)
  const st=group(g,-.15,-.2,.9)
  st.scale.setScalar(.34)
  st.rotation.x=-1
  builders.starfish(st)
  return batch(g)
}
function bottomRocks(){
  const g=group(),rng=randomSequence(731)
  for(let i=-4;i<=4;i++){
    const r=.42+.36*rng()
    ball(g,[deepSlate,slate,stone][Math.abs(i)%3],i*.62,i%2?-.06:.02,rng()*.4-.2,r,r*.72,r*.82,9)
  }
  weed(g,-2.1,.25,0,1.9,0x2fb79d,71)
  weed(g,.4,.2,0,1.5,0x7fe36e,83)
  fan(g,1.9,.1,0,1.15,0xff8f87,97)
  return batch(g)
}
function bottomCoral(){
  const g=group(),rng=randomSequence(811)
  for(let i=-4;i<=4;i++){
    const r=.36+.32*rng()
    ball(g,[slate,deepSlate,stoneTop][Math.abs(i+1)%3],i*.58,i%2?0:-.05,rng()*.3-.15,r,r*.7,r*.8,9)
  }
  fan(g,-1.6,.16,0,1.25,0xffb14a,113)
  fan(g,.35,.22,0,1.55,0xff7d8f,127)
  weed(g,2.0,.18,0,1.7,0x35c9a5,139)
  return batch(g)
}
function pebbles(){
  const g=group(),rng=randomSequence(913)
  for(let j=0;j<34;j++){
    const x=rng()*16-8,z=rng()*.8
    const s=.06+rng()*.13
    if(j%8===3){
      const st=group(g,x,-.02,z)
      st.scale.setScalar(.22+rng()*.1)
      st.rotation.x=-1
      st.rotation.z=rng()*TAU
      builders.starfish(st)
    }else if(j%7===5){
      cyl(g,[0xffd9a0,0xffb0a6,0xe6ecff][j%3],x,.03,z,s*2.2,s*.7,s*.9,9)
    }else{
      ball(g,[0xf3ab89,0xffbf7f,0xc6d6f2][j%3],x,.02,z,s,.56*s,s*.8,7)
    }
  }
  return batch(g)
}

function deepBackdrop(scene){
  const uniforms={clock:{value:0},aspect:{value:1}}
  for(const name of ['surface','middle','deep','floorColor'])uniforms[name]={value:new T.Color()}
  uniforms.surface.value.set(0x56def0)
  uniforms.middle.value.set(0x1f73b8)
  uniforms.deep.value.set(0x16307a)
  uniforms.floorColor.value.set(0xf6d69c)
  const mat=new T.ShaderMaterial({
    uniforms,depthWrite:false,depthTest:false,
    vertexShader:`
      varying vec2 v;
      void main(){
        v=uv;
        gl_Position=vec4(position.xy,0.99,1.);
      }`,
    fragmentShader:`
      varying vec2 v;
      uniform float clock,aspect;
      uniform vec3 surface,middle,deep,floorColor;
      void main(){
        float x=(v.x-.5)*aspect, y=v.y, t=clock*.4;
        vec3 col=mix(deep,middle,smoothstep(.03,.9,y));
        col=mix(col,surface,pow(y,4.2));
        float angle=(x+.08)/(1.5-y);
        float shafts=.5+.5*sin(angle*29.+1.2*sin(angle*15.+t)+t*.27);
        float flicker=sin(angle*63.+t*.66)+.7*cos(angle*49.-t*.9);
        float rays=.2*pow(shafts,5.)+.22*pow(shafts,12.)+.035*flicker;
        float sun=exp(-4.*length(vec2(x+.08,1.-y)));
        col+=(surface+vec3(.06,.12,.1))*(rays+.55*sun)*(.03+.66*y*y);
        float ridge=.385+.052*cos(x*6.1)+.03*sin(15.*x)+.014*cos(37.*x);
        col=mix(col,deep*.78,1.-smoothstep(ridge,ridge+.006,y));
        float ridge2=.305+.036*sin(x*9.7+1.2)+.02*cos(23.*x);
        col=mix(col,deep*.62,1.-smoothstep(ridge2,ridge2+.005,y));
        float bed=.178+.042*cos(x*5.4)+.012*sin(13.*x);
        float wave=y*96.+x*7.+3.*sin(9.*x+.58*t)+2.*sin(5.*y+7.*x-t);
        vec3 bottom=mix(floorColor,middle,smoothstep(.01,.3,y)*.7);
        bottom*=.74+.13*sin(7.*x)+.045*cos(wave)+.095*pow(.5+.5*sin(wave*1.67),7.);
        col=mix(col,bottom,1.-smoothstep(bed,bed+.004,y));
        col*=1.-.19*pow(abs(v.x*2.-1.),3.);
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`
  })
  const water=mesh(scene,new T.PlaneGeometry(2,2),mat)
  water.frustumCulled=false
  water.renderOrder=-100
  return (t,aspect)=>{
    uniforms.clock.value=t
    uniforms.aspect.value=aspect
  }
}

function miniFish(c){
  const g=group()
  ball(g,c,0,0,0,.42,.25,.14,9)
  ball(g,c,-.44,0,0,.2,.24,.08,7)
  ball(g,c,0,.2,0,.16,.11,.08,7)
  ball(g,c,0,-.18,0,.14,.09,.07,7)
  return batch(g)
}
function wildlife(scene){
  const schools=[miniFish(0x1c4b8a),miniFish(0x17407a)].map((f,i)=>{
    const school=new T.InstancedMesh(f.geometry,f.material,5+i)
    school.instanceMatrix.setUsage(T.DynamicDrawUsage)
    school.frustumCulled=false
    scene.add(school)
    return school
  })
  const m=new T.Object3D()
  return (t,width)=>{
    for(const [i,school] of schools.entries()){
      const dir=i?1:-1,span=width+9
      const base=((t*(.5+.13*i)+i*5.4)%span)-span*.5
      for(let j=0;j<school.count;j++){
        const wav=t*.9+i*7+j*1.7
        m.position.set(dir*(base-(.95*j+.32*sin(wav))),
          (i?2.55:1.25)+.32*sin(wav)+(j%2?.3:-.24),-3.4-.12*j)
        m.scale.setScalar((.58-.06*j)*Math.min(1,width/15))
        m.rotation.set(0,dir>0?0:PI,.1*cos(wav),'YXZ')
        m.updateMatrix()
        school.setMatrixAt(j,m.matrix)
      }
      school.instanceMatrix.needsUpdate=true
    }
  }
}

function bubbles(scene){
  const n=64,data=new Uint8Array(n*n*4),count=44
  for(let i=0;i<n*n;i++){
    const x=(i%n-31.5)/32,y=(Math.floor(i/n)-31.5)/32,d=Math.hypot(x,y)
    const rim=Math.exp(-((d-.834)**2)*540)
    const highlight=Math.exp(-(((x+.378)*.77)**2+(y-.541)**2)*55)
    const a=rim*.484+highlight+.182*Math.exp(-d*d*2)
    data.set([190,250,255,Math.round(Math.min(1,a)*255)],i*4)
  }
  const map=new T.DataTexture(data,n,n)
  map.magFilter=map.minFilter=T.LinearFilter
  map.needsUpdate=true
  const mat=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,blending:T.AdditiveBlending})
  const layer=new T.InstancedMesh(new T.PlaneGeometry(1,1),mat,count)
  layer.frustumCulled=false
  layer.instanceMatrix.setUsage(T.DynamicDrawUsage)
  layer.renderOrder=1
  scene.add(layer)
  const m=new T.Object3D(),rng=randomSequence(113)
  const rows=Array.from({length:count},()=>[rng(),rng(),rng()])
  return (t,w)=>{
    for(let j=0;j<count;j++){
      const [a,b,c]=rows[j]
      const u=(b+t*(.026+.04*c))%1
      m.position.set((a-.5)*w+.18*sin(2*t+32*b),u*13-6.5,j%3===0?3.6:-1.5)
      m.scale.setScalar((.04+.26*c*c)*Math.min(w/9,1))
      m.updateMatrix()
      layer.setMatrixAt(j,m.matrix)
    }
    layer.instanceMatrix.needsUpdate=true
  }
}
function plankton(scene){
  const n=32,data=new Uint8Array(n*n*4),count=34
  for(let i=0;i<n*n;i++){
    const x=(i%n-15.5)/16,y=(Math.floor(i/n)-15.5)/16,d=Math.hypot(x,y)
    const a=Math.exp(-d*d*7)+.5*Math.exp(-Math.abs(x*y)*60)*Math.max(0,1-d)
    data.set([190,255,235,Math.round(Math.min(1,a)*255)],i*4)
  }
  const map=new T.DataTexture(data,n,n)
  map.magFilter=map.minFilter=T.LinearFilter
  map.needsUpdate=true
  const mat=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,blending:T.AdditiveBlending})
  const layer=new T.InstancedMesh(new T.PlaneGeometry(1,1),mat,count)
  layer.frustumCulled=false
  layer.instanceMatrix.setUsage(T.DynamicDrawUsage)
  layer.renderOrder=2
  scene.add(layer)
  const m=new T.Object3D(),rng=randomSequence(263)
  const rows=Array.from({length:count},()=>[rng(),rng(),rng()])
  return (t,w)=>{
    for(let j=0;j<count;j++){
      const [a,b,c]=rows[j]
      m.position.set((a-.5)*w+.55*sin(t*.24+j*2.1),(b-.5)*11.4+.35*sin(t*.37+j),-1.2)
      m.scale.setScalar((.12+.3*c)*Math.min(w/10,1)*(.62+.38*sin(t*1.1+j*1.9)))
      m.rotation.z=t*.2+j
      m.updateMatrix()
      layer.setMatrixAt(j,m.matrix)
    }
    layer.instanceMatrix.needsUpdate=true
  }
}

function idle(){
  return new Promise(resolve=>{
    const run=()=>resolve()
    if(typeof globalThis.requestIdleCallback==='function')globalThis.requestIdleCallback(run,{timeout:300})
    else setTimeout(run,24)
  })
}

export function makeDeepSeaWorld(){
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-9,9,6,-6,.1,60)
  camera.position.z=24
  const sun=new T.DirectionalLight(0xd9fbff,2.24)
  sun.position.set(-4,9,6)
  const rim=new T.DirectionalLight(0x8cd8ff,1.32)
  rim.position.set(4,4,-6)
  scene.add(sun,rim,new T.HemisphereLight(0xd9fbff,0x6f80e0,1.78))
  const backdrop=deepBackdrop(scene),swim=wildlife(scene)
  const bubble=bubbles(scene),spark=plankton(scene)
  const haloMap=radialTexture(32,3)
  const kelp=kelpTower(),coral=coralGarden()
  const fore=[bottomRocks(),bottomCoral()],grain=pebbles()
  scene.add(kelp,coral,...fore,grain)
  const models=new Map(),catchables=[null,null,null]
  let prevWidth=-1,lastT=0,prewarmed=false,gone=false
  function build(id){
    let model=models.get(id)
    if(!model){
      model=buildCreature(id,haloMap)
      models.set(id,model)
      scene.add(model)
    }
    return model
  }
  // Tapping an animal used to build its model and compile its shader on the tap
  // itself, which stalled the tab for a moment right when the child was waiting
  // for the sticker. Every model is therefore built ahead of time on idle
  // slices, and the shaders are compiled once the whole cast exists, so a tap
  // only flips visibility.
  async function prewarm(renderer){
    if(prewarmed||!renderer)return
    prewarmed=true
    const ids=deepCreatures.map(c=>c.id).filter(id=>Object.hasOwn(builders,id))
    // The backdrop, kelp and bubbles each need their own program, and the first
    // draw that needs one blocks until it is ready. Compiling the empty scene
    // first lets the driver work in parallel instead of on the first frame.
    try{ await renderer.compileAsync(scene,camera) }catch{}
    // Build one animal per idle slice. Building and uploading the whole cast in
    // one go still froze the tab for a few seconds on a slow device, and the
    // dive transition is shorter than that, so the work is spread out and each
    // slice stays small enough to keep the frame loop alive.
    for(const id of ids){
      if(gone)return
      const model=build(id)
      const wasVisible=model.visible
      model.visible=true
      try{ renderer.render(scene,camera) }catch{}
      model.visible=wasVisible
      await idle()
    }
    if(gone)return
    try{ await renderer.compileAsync(scene,camera) }catch{}
  }
  function setCatchables(ids){
    const list=Array.isArray(ids)?ids:[]
    // A returning animal may change slots. Retire the last group before
    // showing any cached model again, so a later slot cannot hide it.
    for(const model of catchables)if(model)model.visible=false
    for(let i=0;i<3;i++){
      const id=typeof list[i]==='string'?list[i]:null
      const prev=catchables[i]
      catchables[i]=null
      if(!id||!Object.hasOwn(builders,id)||list.indexOf(id)!==i)continue
      const model=build(id)
      model.visible=true
      if(model!==prev)model.userData.born=lastT>0?lastT:null
      catchables[i]=model
    }
  }
  function draw(renderer,t,w,h){
    lastT=t
    const aspect=w/h,width=aspect*12,portrait=aspect<1.08
    if(width!==prevWidth){
      prevWidth=width
      camera.left=-width/2
      camera.right=width/2
      camera.updateProjectionMatrix()
    }
    backdrop(t,aspect)
    const unit=Math.min(1,width/14)
    kelp.position.set(-width/2+1.5*unit,-4.28,0)
    kelp.scale.setScalar(.98*Math.max(.62,unit))
    coral.position.set(width/2-1.55*unit,-4.3,0)
    coral.scale.setScalar(.98*Math.max(.62,unit))
    const fscale=Math.max(.55,Math.min(1.05,width/19))
    fore[0].position.set(-width*.26,-5.35,1)
    fore[0].scale.setScalar(fscale)
    fore[1].position.set(width*.24,-5.4,1.2)
    fore[1].scale.setScalar(fscale)
    grain.scale.set(Math.max(.4,width/16),1,1)
    grain.position.set(0,-4.02,.5)
    const spots=deepSpots(w,h)
    const fit=Math.min(1.02,width/(portrait?7.4:13.2))*1.16
    for(let i=0;i<3;i++){
      const model=catchables[i]
      if(!model)continue
      const [px,py]=spots[i],phase=i*2.1
      model.position.set((px/100-.5)*width+.36*sin(t*.52+phase),(.5-py/100)*12+.22*sin(t*1.08+phase*1.6),.65)
      model.rotation.set(.04*sin(t*.88+phase),.18*sin(t*.63+phase),.06*sin(t*1.24+phase))
      if(model.userData.born==null)model.userData.born=t
      const age=clamp((t-model.userData.born)*3.4,0,1)
      const back=age<1?1+2.70158*Math.pow(age-1,3)+1.70158*Math.pow(age-1,2):1
      model.scale.setScalar(fit*(1+.035*sin(t*1.7+phase))*back)
      const glowSpot=model.userData.halo
      if(glowSpot)glowSpot.material.opacity=.2+.07*sin(t*2.1+phase)
      const glow=model.userData.glow
      if(glow){
        glow.scale.setScalar(1+.14*sin(t*3.2+phase))
        const gHalo=model.userData.glowHalo
        if(gHalo)gHalo.material.opacity=.34+.14*sin(t*3.2+phase)
      }
    }
    swim(t,width)
    bubble(t,width)
    spark(t,width)
    renderer.render(scene,camera)
  }
  function dispose(){
    gone=true
    const resources=new Set()
    scene.traverse(o=>{
      if(o.isInstancedMesh)o.dispose()
      if(o.isMesh){
        resources.add(o.geometry)
        resources.add(o.material)
        if(o.material.map)resources.add(o.material.map)
      }
    })
    // Colours and primitive geometries come from the shared caches in
    // shapes.js, so they outlive this scene; disposing them here would poison
    // every other scene that reuses the same material.
    for(const resource of resources)if(!resource.userData?.shared)resource.dispose()
    scene.clear()
    models.clear()
  }
  return {draw,dispose,setCatchables,prewarm}
}

const gateColors=[stone,stoneTop,slate,stone,0x4fb99b]

function swirlTexture(dir){
  const n=128,data=new Uint8Array(n*n*4)
  const deep=[15,54,118],mid=[30,120,198],light=[116,236,255]
  for(let i=0;i<n*n;i++){
    const x=((i%n)+.5)/n*2-1,y=(Math.floor(i/n)+.5)/n*2-1
    const r=Math.hypot(x,y),a=Math.atan2(y,x)
    const edge=Math.min(1,Math.max(0,(1-r)*14))
    const swirl=.5+.5*sin((a*2-r*10.5+1.1*sin(a*3))*dir)
    const armK=Math.pow(swirl,1.6)*Math.min(1,r*1.8)*.9
    const lift=Math.min(1,r*1.3)
    let R=deep[0]+(mid[0]-deep[0])*lift,G=deep[1]+(mid[1]-deep[1])*lift,B=deep[2]+(mid[2]-deep[2])*lift
    R=R+(light[0]-R)*armK;G=G+(light[1]-G)*armK;B=B+(light[2]-B)*armK
    data.set([Math.round(R),Math.round(G),Math.round(B),Math.round(240*edge)],i*4)
  }
  const map=new T.DataTexture(data,n,n)
  map.magFilter=map.minFilter=T.LinearFilter
  map.colorSpace=T.SRGBColorSpace
  map.needsUpdate=true
  return map
}

// The trench mouth on the east beach: a ring of tide-worn stones around a slow
// glowing whirlpool. It only hints at the dive; the dive itself opens from the
// map or by tapping here.
export function buildDeepGate(scene){
  const [gx,gz]=deepEntrance
  const ground=floorAt(gx,gz)
  const gate=group(scene,gx,ground+.012,gz)
  const still=group(gate)
  cyl(still,0xdfa259,0,.004,0,1.5,1.58,.05,26)
  cyl(still,0xc98a48,0,.024,0,1.24,1.3,.045,24)
  const pool=mesh(still,new T.CircleGeometry(1.08,30),0x0f3a78,0,.052,0)
  pool.rotation.x=-PI/2
  const ring=mesh(still,new T.TorusGeometry(1.0,.048,6,30),0xcff8ff,0,.06,0)
  ring.rotation.x=PI/2
  const rng=randomSequence(611)
  for(let j=0;j<11;j++){
    const a=j*TAU/11+.16,r=1.28+.05*sin(j*2.3)
    const w=.24+.1*rng(),h=.2+.08*rng(),d=.26+.09*rng()
    const b=ball(still,gateColors[j%5],cos(a)*r,.12+.06*rng(),sin(a)*r,w,h,d,8)
    b.rotation.y=a+rng()
    if(j%4===1)ball(still,0x62dcc0,cos(a)*r-.05*cos(a),.12+h*.8,sin(a)*r-.05*sin(a),w*.5,h*.4,d*.5,7)
  }
  fan(still,-.95,.18,1.02,.78,0xff7d8f,211)
  fan(still,1.02,.14,-.98,.68,0xffb14a,223)
  const st=group(still,.25,.14,1.3)
  st.scale.setScalar(.3)
  st.rotation.x=-1.05
  builders.starfish(st)
  gate.add(batch(still))
  const glowMap=radialTexture(32,2.6)
  const glow=halo(gate,glowMap,0x5fe4ff,0,.075,0,4.6,.3,true)
  const swirlMat1=new T.MeshBasicMaterial({map:swirlTexture(1),transparent:true,depthWrite:false})
  const spinA=group(gate,0,.058,0)
  const discA=mesh(spinA,new T.CircleGeometry(1.04,30),swirlMat1)
  discA.rotation.x=-PI/2
  const swirlMat2=new T.MeshBasicMaterial({map:swirlTexture(-1),transparent:true,depthWrite:false,opacity:.72})
  const spinB=group(gate,0,.064,0)
  const discB=mesh(spinB,new T.CircleGeometry(.7,24),swirlMat2)
  discB.rotation.x=-PI/2
  const count=9
  const bubbleMat=new T.MeshBasicMaterial({color:0xd8fbff,transparent:true,opacity:.78,depthWrite:false})
  const bubbles=new T.InstancedMesh(new T.SphereGeometry(1,8,6),bubbleMat,count)
  bubbles.frustumCulled=false
  bubbles.instanceMatrix.setUsage(T.DynamicDrawUsage)
  gate.add(bubbles)
  const bub=Array.from({length:count},(_,j)=>[j/count*TAU*1.7,.5+.4*Math.sin(j*2.1),.9+.5*(j%3)/2])
  const m=new T.Object3D()
  return t=>{
    spinA.rotation.y=t*.62
    spinB.rotation.y=-t*.95
    glow.material.opacity=.26+.09*sin(t*1.9)
    swirlMat2.opacity=.6+.18*sin(t*1.4)
    for(let j=0;j<count;j++){
      const [a,speed,rad]=bub[j]
      const u=(t*(.13+.05*speed)+j*.27)%1
      const r=rad*.72*(.4+.6*(1-u))
      m.position.set(cos(a+u*2.2)*r,.08+u*1.65,sin(a+u*2.2)*r)
      const s=.13*Math.sin(PI*Math.min(1,u*1.15))*(.75+.35*sin(j*3.1))
      m.scale.setScalar(Math.max(.001,s))
      m.updateMatrix()
      bubbles.setMatrixAt(j,m.matrix)
    }
    bubbles.instanceMatrix.needsUpdate=true
  }
}
