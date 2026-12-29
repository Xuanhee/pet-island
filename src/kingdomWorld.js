import * as T from 'three'
import {batch,group,mesh,ball,cyl,box,stick,randomSequence,TAU} from './shapes.js'
import {createPlayer,createPet} from './characters.js'
import {createFairy} from './court.js'
import {realm,court,villages,porch,inStream,deckHeight,riverZ,waterRadius,bridges} from './realm.js'
import {bankNodes,crossesWater,gardenGuide} from './gardenRoutes.js'
import {wildGarden} from './wildGarden.js'
import {cloudSea} from './cloudSea.js'
import {kingdomRainbow} from './kingdomRainbow.js'
import {meadowWildlife} from './meadowWildlife.js'
import {character,walkModel,star,cord} from './realmActors.js'

const {sin,cos,PI,hypot}=Math
const {clamp,smoothstep}=T.MathUtils
const sides=[-1,1],cream=0xfff2bf,white=0xfffdf2,gold=0xffb42b,lemon=0xffe863
const coral=0xfd6258,rose=0xed4673,pink=0xff8db7,lavender=0xb278fc,plum=0x482c67
const aqua=0x66ffea,teal=0x118c99,sky=0x92edff
const jade=0x139974,moss=0x5fc044,lime=0xacec4e,pine=0x136054
const wood=0xbb673d,bark=0x743d44,toast=0xf3ae5f
const pitch=.64,up=sin(pitch),front=cos(pitch)
const centerProps=[[0,-5.64,3.26],[-8.96,-3.58,2.81],[8.96,-3.58,2.81],
  [-5.13,1.2,1.24],[5.13,1.2,1.24],[-9.34,5.05,1.4],[9.34,5.05,1.4]]
const groves=sides.flatMap(s=>[
  [s*2.64,-10.15,1.03,0],[s*10.01,-8.16,1.15,1],[s*12.57,-6.34,.91,0],
  [s*15.25,-4.9,.66,2],[s*16.78,1.23,.73,1],[s*17,16,1.09,2],
  [s*14.5,17.75,.86,0],[s*27,-4.26,.88,2],[s*27.61,8.65,.88,1],
  [s*3.62,-20.11,.84,2],[s*14.38,-17.4,.94,0],[s*12.9,-15.5,.71,1],
  [s*10,21.2,1.07,1]
])
const distance=(a,b)=>hypot(a.x-b.x,a.z-b.z)
export function terrain(magic){
  const obstacles=magic?[...centerProps,...villages.map(f=>[f.x,f.z-3.8,2.68]),
    ...groves.map(([x,z,r])=>[x,z,r*.54])]:centerProps
  const open=(x,z)=>(magic?(x/realm.walkX)**2+(z/realm.walkZ)**2<=1:z>=-5.22&&(x/15.74)**2+(z/9.52)**2<=1)&&
    (!magic||!inStream(x,z))&&!obstacles.some(([a,b,r])=>(x-a)**2+(z-b)**2<r*r)

  // The outer shore is convex. Check the internal river as well as buildings.
  function clear(a,b){
    const dx=b.x-a.x,dz=b.z-a.z
    for(const [x,z,r] of obstacles){
      const t=clamp(((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1),0,1)
      if((a.x+dx*t-x)**2+(a.z+dz*t-z)**2<r*r)return false
    }
    return !magic||!crossesWater(a,b)
  }
  return {open,clear,obstacles,magic}
}
function makePaths({open,clear,obstacles}){
  const nodes=bankNodes(open)
  for(const [x,z,r] of obstacles){
    const count=r<.8?6:12,radius=r*(count===6?1.19:1.058)
    for(let i=0;i<count;i++){
      const a=i*TAU/count,p={x:x+sin(a)*radius,z:z+cos(a)*radius}
      if(open(p.x,p.z))nodes.push(p)
    }
  }
  const lines=nodes.map(()=>new Float64Array(nodes.length))
  for(let i=0;i<nodes.length;i++)for(let j=0;j<i;j++){
    const a=nodes[i],b=nodes[j]
    lines[i][j]=lines[j][i]=clear(a,b)?distance(a,b):Infinity
  }
  return function route(start,target){
    if(!open(target.x,target.z)){
      target=nodes.reduce((a,b)=>distance(a,target)<distance(b,target)?a:b)
    }
    // Snapshot a moving target so a follower never cuts a corner.
    target={x:target.x,z:target.z}
    if(clear(start,target))return [target]
    const costs=nodes.map(n=>clear(start,n)?distance(start,n):Infinity)
    const prev=nodes.map(()=>-1),visited=new Set()
    let limit=Infinity,last=-1
    for(;;){
      let min=limit,j=-1
      for(let i=0;i<nodes.length;i++)if(!visited.has(i)&&costs[i]<min){min=costs[i];j=i}
      if(j<0)break
      visited.add(j)
      const total=min+distance(nodes[j],target)
      if(total<limit&&clear(nodes[j],target)){limit=total;last=j}
      for(let i=0;i<nodes.length;i++){
        const cost=min+lines[j][i]
        if(cost<costs[i]){costs[i]=cost;prev[i]=j}
      }
    }
    if(last<0)return []
    const steps=[target]
    for(let k=last;k>=0;k=prev[k])steps.unshift(nodes[k])
    return steps
  }
}

function ring(g,c,x,y,z,r,t){
  return mesh(g,new T.TorusGeometry(r,t,6,26),c,x,y,z)
}
function lathe(g,c,x,y,z,profile){
  return mesh(g,new T.LatheGeometry(profile.map(([a,b])=>new T.Vector2(a,b)),26),c,x,y,z)
}
function bloom(g,x,y,z,c,r){
  const f=group(g,x,y,z)
  f.rotation.x=-.92
  f.scale.setScalar(r)
  for(let j=0;j<5;j++){
    const a=TAU*j/5
    ball(f,c,.53*sin(a),.53*cos(a),0,.353,.497,.19,6).rotation.z=-a
  }
  ball(f,gold,0,0,.133,.373,.36,.233,7)
}
function sprout(g,x,y,z,s){
  for(const k of sides)ball(g,k<0?moss:lime,x+k*.241*s,y+.25*s,z,.18*s,.428*s,.12*s,7).rotation.z=-k*.776
}
function shrub(g,x,z,s){
  const b=group(g,x,0,z)
  b.scale.setScalar(s)
  ball(b,jade,0,.376,0,.934,.743,.796,9)
  for(const sign of sides)ball(b,pine,.678*sign,.254,.093,.617,.606,.598,8)
  for(let j=-1;j<=1;j++)bloom(b,.566*j,.951-.24*Math.abs(j),.652,j?white:pink,.216)
}

function floor(g,rng){
  const bank=group(g)
  bank.scale.set(realm.x/17.04,1,realm.z/17.04)
  cyl(bank,0x134b63,0,-1.86,0,17.119,14.86,2.77,66)
  cyl(bank,jade,0,-.418,0,17.067,17.116,.827,66)
  for(const [x,z,r] of centerProps.slice(3))shrub(g,x,z,r*.776)
  for(let j=0;j<61;j++){
    const a=TAU*j/61
    if(cos(a)>.69&&j%3||Math.abs(cos(a))<.128)continue
    shrub(g,33*sin(a),27*cos(a),cos(a)>.24?.535:.913+rng()*.47)
  }
}

function windowPane(g,x,y,z,r,c){
  ring(g,bark,x,y,z,r,.079)
  cyl(g,c,x,y,z,r*.95,r*.95,.073,18).rotation.x=PI/2
  for(const a of [0,PI/2])box(g,cream,x,y,z+.058,r*1.813,.055,.074,.016).rotation.z=a
  ring(g,toast,x,y,z+.067,r*.954,.033)
}
function door(g,x,y,z,s,c){
  const d=group(g,x,y,z)
  d.scale.setScalar(s)
  for(const [offset,w,color] of [[0,.762,bark],[.047,.687,toast],[.094,.579,c]]){
    box(d,color,0,.476,offset,w*2,.988,.162,.065)
    cyl(d,color,0,.943,offset,w,w,.153,30).rotation.x=PI/2
  }
  for(let j=-2;j<=2;j++)box(d,c,j*.205,.578,.186,.027,1.097,.043,.011)
  windowPane(d,0,1.062,.191,.235,lemon)
  ball(d,gold,.374,.532,.235,.099)
  for(let j=0;j<2;j++)box(d,j?cream:toast,0,.07+.127*j,.424-.162*j,1.859-.289*j,.139,.675,.061)
}

function planting(g,x,z,rng){
  const bed=group(g,x,0,z)
  for(const side of sides){
    const patch=group(bed,1.49*side,0,1.356)
    patch.rotation.y=.635*side
    ball(patch,jade,0,.222,0,.767,.463,.556,8)
    for(let k=-1;k<=1;k++){
      const y=.527+.268*rng()
      stick(patch,pine,[.242*k,.21,.257],[.317*k,y,.318],.029,.026,6)
      bloom(patch,k*.317,y,.374,[pink,lemon,white][k+1],.173)
    }
    const mush=group(bed,side*2.004,0,.303)
    cyl(mush,cream,0,.279,0,.176,.239,.597,9)
    ball(mush,side>0?rose:coral,0,.633,0,.423,.296,.449,9)
    for(let k=-1;k<=1;k++)ball(mush,white,k*.217,.813,.291-.086*k*k,.053,.051,.057,6)
  }
}

function mushroom(g,x,red){
  const cap=red?coral:lavender
  const m=group(g,x,0,-3.58)
  m.rotation.y=red?.239:-.239
  lathe(m,cream,0,0,0,[[1.47,0],[1.51,.23],[1.211,1.238],[1.407,2.319],[0,2.42]])
  door(m,0,0,1.349,1.103,red?teal:rose)
  for(const s of sides){
    const ledge=group(m,s*1.119,1.132,.694)
    ledge.rotation.y=s*.803
    windowPane(ledge,0,0,0,.331,lemon)
  }
  const hat=group(m,0,2.141,0)
  hat.rotation.z=red?.095:-.11
  lathe(hat,toast,0,0,0,[[0,-.161],[1.675,-.123],[2.264,.112],[1.61,.322]])
  lathe(hat,cap,0,0,0,[[0,-.017],[2.039,.006],[2.348,.119],[2.448,.344],[2.334,.762],
    [2.136,1.184],[1.721,1.587],[1.22,1.856],[.476,2.085],[0,2.121]])
  for(let j=0;j<11;j++){
    const a=j*TAU/11
    const stripe=ball(hat,white,2.264*sin(a),.911,2.264*cos(a),.241,.276,.067,8)
    stripe.rotation.set(-.396,a,0,'YXZ')
    if(j%2){
      const u=a+.286
      ball(hat,cream,1.326*sin(u),1.806,1.326*cos(u),.18,.221,.058,8).rotation.set(-1.073,u,0,'YXZ')
    }
  }
  sprout(hat,0,2.083,0,1.095)
  for(let k=-2;k<=2;k++)bloom(m,k*.273,2.016,1.359,red?gold:pink,.17)
}

function tree(g,x,z,s){
  const t=group(g,x,0,z)
  t.scale.setScalar(s)
  cyl(t,bark,0,1.735,0,.239,.449,3.47,9)
  for(let j=-1;j<=1;j++){
    stick(t,wood,[0,1.33,0],[j,3,0],.239,.17,7)
    ball(t,j===0?0x40bb86:0x278573,j*1.234,4.152-.873*Math.abs(j),.158*j,1.667,1.651,1.419,9)
  }
}

// Blossom canopies are faded independently when the player or her pet is behind one.
function blossomTree(g,x,z,r,tone,rng){
  const tree=group(g,x,0,z)
  const colors=[[0xf57cac,0xffadca,0xffdae4],[0x8d72d7,0xbf98f7,0xf3caff],
    [0x35b5a2,0x67dbb6,0xb8f99e]][tone]
  tree.scale.setScalar(r)
  cyl(tree,0x9e5971,0,1.06,0,.134,.343,2.12,9)
  for(const s of sides){
    stick(tree,bark,[0,.077,0],[s*.559,.021,.203],.275,.124)
    stick(tree,0xaa6072,[0,.92,0],[s*.96,2.14,0],.148,.102)
  }
  for(let k=0;k<8;k++){
    const a=k*TAU/7,u=k===7?0:1
    const xx=sin(a)*1.118*u,zz=cos(a)*.984*u,y=3.332-u*(.847+.319*rng())
    const w=u?.969:1.246
    ball(tree,colors[u?k%2:1],xx,y,zz,w,w*.95,w,10)
    ball(tree,colors[u?1:2],xx-.186,y+.433,zz+.09,w*.817,w*.721,w*.846,9)
    if(zz<-.28)continue
    for(let j=0;j<4;j++){
      const t=-1.079+j*.719
      bloom(tree,xx+w*.73*sin(t),y+w*.63,zz+w*.75*cos(t),j%2?colors[2]:white,.142+rng()*.104)
    }
    if(u&&k%2)for(let j=0;j<4;j++){
      ball(tree,colors[j%3],xx+.377,y-.58-j*.168,zz+.451,.203-j*.029,.147,.15,7)
    }
  }
}

function palace(g,lights){
  const castle=group(g,0,0,-5.64)
  const pearl=0xfffeff,ice=0xe7eeff,iris=0x8669d9,shell=0xff8ebc,indigo=0x615092,ivory=0xfff5cf
  function band(p,y,c,r,h=.096){
    cyl(p,c,0,y,0,r,r,h,28)
  }
  function lancet(p,x,y,z,scale=1){
    const w=group(p,x,y,z)
    w.scale.setScalar(scale)
    for(const [j,c,r] of [[0,indigo,.325],[1,0xffc558,.285],[2,0x48bddf,.226]]){
      box(w,c,0,0,j*.028,2*r,.535,.071)
      cyl(w,c,0,.26,j*.028,r,r,.074,18).rotation.x=PI/2
    }
    box(w,ivory,0,.077,.117,.035,.662,.044)
    box(w,ivory,0,.161,.117,.466,.047,.05)
    box(w,0xffcc68,0,-.291,.071,.732,.109,.196,.033)
    ball(w,white,-.107,.326,.105,.041,.079,.029,7).rotation.z=-.48
  }
  function roof(p,y,r,h,c,flag){
    const roof=group(p,0,y,0)
    band(roof,-.102,pearl,r*.938,.17)
    band(roof,0,gold,r,.107)
    lathe(roof,c,0,.02,0,[[r,0],[.9*r,.109*h],[.63*r,.347*h],[.34*r,.638*h],[.085*r,h],[0,h]])
    for(let j=0;j<10;j++){
      const a=TAU*j/10
      const seam=group(roof)
      seam.rotation.y=a
      cord(seam,j%2?0xffd18a:cream,[[0,.053,r],[0,.109*h,.907*r],[0,.347*h,.645*r],
        [0,.638*h,.351*r],[0,h,.086*r]],r*.018)
      ball(seam,cream,0,.159*h,.867*r,.063,.086,.058,6)
    }
    band(roof,.34*h,0xfde3ad,.659*r,.043)
    ball(roof,gold,0,h,0,r*.132)
    if(flag){
      cyl(roof,gold,0,h+.317,0,.028,.028,.69,8)
      ball(roof,lemon,0,h+.709,0,.088)
      const pennant=new T.Shape()
      pennant.moveTo(.024,h+.637)
      pennant.bezierCurveTo(.34,h+.759,.524,h+.403,.929,h+.489)
      pennant.bezierCurveTo(.653,h+.158,.344,h+.463,.024,h+.274)
      const banner=mesh(roof,new T.ExtrudeGeometry(pennant,{depth:.062,bevelEnabled:false}),flag)
      banner.rotation.x=-.219
    }
  }
  // The main keep and high spire sit behind the gatehouse.
  box(castle,ice,0,1.672,-.32,4.54,3.34,2.65,.164)
  box(castle,pearl,0,3.376,-.37,4.83,.28,2.751,.085)
  for(const s of sides){
    const t=group(castle,s*1.72,0,-1.24)
    cyl(t,ice,0,2.041,0,.557,.686,4.13,20)
    band(t,3.95,gold,.651)
    lancet(t,0,3.489,.581,.81)
    roof(t,4.165,.819,1.43,shell,0x5cbedd)
  }
  const high=group(castle,0,0,-.45)
  cyl(high,pearl,0,2.424,0,1.167,1.363,4.85,32)
  for(const k of [-1,0,1]){
    const frame=group(high)
    frame.rotation.y=k*.736
    lancet(frame,0,4.125,1.193,.85)
  }
  roof(high,4.89,1.462,1.675,iris,0xff5795)
  star(high,0,5.45,1.031,.331)
  for(const s of sides){
    const t=group(castle,2.397*s,0,.839)
    cyl(t,pearl,0,1.634,0,.873,.954,3.218,26)
    for(const [y,r,c,h] of [[.116,1.041,0xb4a4e9,.232],[.312,.984,gold,.088],[.481,.954,ice,.16],
      [1.721,.95,0xffdb88,.102],[2.929,.981,ice,.194],[3.045,1.017,gold,.079]])band(t,y,c,r,h)
    lancet(t,0,2.224,.907,1.05)
    for(const k of sides){
      const edge=group(t)
      edge.rotation.y=k*1.068
      lancet(edge,0,2.234,.907,.868)
    }
    for(let j=0;j<10;j++){
      const a=TAU*j/10
      box(t,pearl,.871*sin(a),3.218,.871*cos(a),.377,.431,.28,.029).rotation.y=a
    }
    roof(t,3.45,1.193,1.766,s===1?0xbf86ea:shell,s===1?0xff77b2:0x9868d8)
    const pot=group(t,0,.743,.8)
    box(pot,0xddacf4,0,-.147,.065,1.079,.316,.362,.069)
    box(pot,gold,0,.016,.065,1.221,.086,.41,.028)
    for(let k=-2;k<=2;k++){
      ball(pot,jade,k*.245,.155,.145,.217,.206,.19,7)
      bloom(pot,k*.25,.245+.066*cos(k*3),.276,k%2?rose:pink,.182)
    }
    lights.push([s*2.397,2.29,-3.766,.586])
  }
  // Recessed violet double door aligned with the live three-star portal.
  box(castle,pearl,0,1.52,1.428,3.887,3.04,1.29,.15)
  box(castle,gold,0,3.027,1.431,3.943,.143,1.312,.047)
  for(let i=0;i<3;i++)box(castle,i===1?0xe2e5ff:pearl,0,.053+i*.106,2.428-.147*i,3.487-.281*i,.119,1.238,.04)
  for(const [i,c,r] of [[0,0xc2b8e5,1.565],[1,gold,1.409],[2,pearl,1.316],[3,indigo,1.161],[4,0x8764c0,1.044]]){
    const z=2.016+i*.104
    box(castle,c,0,.876,z,2*r,1.604,.14)
    cyl(castle,c,0,1.662,z,r,r,.145,32).rotation.x=PI/2
  }
  for(const s of sides){
    cyl(castle,ice,s*1.504,1.353,2.299,.124,.167,2.152,12)
    for(const y of [.41,2.372])cyl(castle,gold,s*1.505,y,2.3,.209,.216,.138,14)
    ball(castle,gold,s*.156,1.124,2.55,.105)
    for(let k=0;k<3;k++)box(castle,indigo,s*(k*.336+.019),1.04,2.514,.021,1.706,.016)
    for(const y of [.756,1.56])box(castle,gold,s*.822,y,2.518,.389,.098,.074,.032)
  }
  ring(castle,gold,0,1.996,2.522,.371,.057)
  star(castle,0,1.996,2.533,.271)
  for(const s of sides){
    const roofline=[[0,4.359,2.15],[s*.61,3.928,2.15],[s*1.278,3.402,2.15],[s*1.951,3.163,2.15]]
    cord(castle,iris,roofline,.135)
    cord(castle,gold,roofline.map(([x,y,z])=>[x,y+.105,z+.043]),.058)
  }
  const pediment=new T.Shape()
  pediment.moveTo(-1.947,2.89)
  pediment.lineTo(0,4.363)
  pediment.lineTo(1.947,2.89)
  mesh(castle,new T.ExtrudeGeometry(pediment,{depth:.88,bevelEnabled:false}),pearl,0,0,1.202)
  ring(castle,gold,0,3.692,2.296,.459,.062)
  cyl(castle,0x71dfec,0,3.692,2.237,.421,.421,.148,26).rotation.x=PI/2
  star(castle,0,3.695,2.34,.385)
  lights.push([0,3.697,-3.074,.818])
  for(const side of sides){
    const rope=[]
    for(let j=0;j<=8;j++){
      const u=j/8,x=(2.55+5.261*u)*side,y=4.746-.818*sin(PI*u),z=-3.67+1.969*u
      rope.push([x,y,z])
      if(j%2){
        stick(g,bark,[x,y,z],[x,y-.381,z],.025)
        ball(g,j===3?aqua:lemon,x,y-.481,z,.167,.253,.177,9)
        cyl(g,gold,x,y-.295,z,.087,.202,.126,8)
        ball(g,gold,x,y-.736,z,.061)
        lights.push([x,y-.524,z+.182,.799])
      }
    }
    cord(g,toast,rope,.029)
  }
}

// The three sockets in the lintel mirror the stars the child actually found.
function palaceGate(scene,g,open,mask){
  const seal=group(scene,0,1.74,-2.899)
  const arch=new T.Shape()
  arch.moveTo(-.99,-1.38)
  arch.lineTo(-.99,-.09)
  arch.absarc(0,-.09,.99,PI,0,true)
  arch.lineTo(.99,-1.38)
  const clock={value:0}
  const door=mesh(seal,new T.ShapeGeometry(arch),new T.ShaderMaterial({
    uniforms:{clock},
    vertexShader:`varying vec2 p;
    void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 p;uniform float clock;
    void main(){
      vec2 v=(p+vec2(0.,.24))*vec2(1.,.84);
      float r=length(v),a=atan(v.y,v.x);
      float wave=sin(3.*a+12.*r-3.*clock);
      vec3 c=mix(vec3(.10,.018,.44),vec3(.01,.91,.83),.48+.33*wave);
      c+=vec3(1.,.91,.48)*pow(1.-min(1.,r),2.)*2.;
      c+=vec3(1.,.9,.48)*smoothstep(.89,.99,length(vec2(p.x,max(0.,p.y+.09))));
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`
  }))
  door.name='star-palace-entrance'
  const gems=[-1,0,1].map(n=>{
    const x=n*.59,y=2.95-.18*n*n
    ring(g,toast,x,y,-3.1,.286,.046)
    ball(g,plum,x,y,-3.1,.282,.282,.074)
    const gem=batch(star(null,x,y,-2.994,.266))
    gem.material.emissive.set(0xff921a)
    scene.add(gem)
    return gem
  })
  return (t,stars)=>{
    clock.value=t
    door.visible=open||stars.every(s=>s.at!==null)
    for(let j=0;j<3;j++){
      const gem=gems[j]
      gem.visible=open||!!(mask&(1<<j))||stars[j].at!==null
      gem.material.emissiveIntensity=.42+.22*sin(3*t+j)
    }
  }
}

// A little winged star follows the player in the village once all flowers bloom.
function starFriend(scene){
  const body=group(scene),face=batch(star(null,0,0,0,.47,true))
  body.add(face)
  const wings=sides.map(s=>{
    const g=group(null,s*.31,0,-.08)
    for(let j=0;j<3;j++)ball(g,j===0?white:sky,s*(.25-j*.038),.19-.132*j,0,.304-j*.033,.087,.064).rotation.z=s*(.67-j*.27)
    const wing=batch(g)
    body.add(wing)
    return wing
  })
  return (t,hero)=>{
    body.position.set(hero.x-1.38+.18*sin(t*1.7),2.1+.17*cos(t*2.6),hero.z-.38)
    body.rotation.set(-.43,.13*sin(t*2),.1*cos(t*3))
    wings.forEach((wing,i)=>wing.rotation.y=sides[i]*(.45+.48*sin(t*11)))
  }
}

function fairyHouse(g,f,rng){
  const k=court.indexOf(f),b=group(g,f.x,0,f.z-3.8)
  // Each roof has a silhouette to match its owner's magic.
  const cone=k===5||k===3
  const c=f.color
  cyl(b,wood,0,.133,0,1.92,2.03,.24,23)
  cyl(b,cream,0,1.278,0,1.58,1.78,2.18,24)
  for(const s of sides){
    const porch=group(b,s*1.29,1.374,1.146)
    porch.rotation.y=s*.799
    windowPane(porch,0,0,0,.352,lemon)
    for(let j=0;j<3;j++){
      const ox=s*(2.88+rng()*.9),oz=1.85*j-1.35
      if((k===0||k===6)&&(s*f.x>0||!j))continue
      const p=group(b,ox,0,oz)
      if(k===5||k===4){
        if(k===5)cyl(p,j%2?sky:0x9ba9ff,0,.78,0,.026,.48,1.58,5).rotation.z=.28*s
        else {
          ball(p,0x5cdded,0,.51,0,.559,.589,.556,10)
          ball(p,white,-.21,.894,.379,.119)
        }
      }else if(k===3)tree(p,0,0,.423+rng()*.169)
      else{
        shrub(p,0,0,.6)
        bloom(p,0,.764,.312,c,.418)
      }
    }
  }
  door(b,0,.081,1.68,1.239,c)
  cyl(b,gold,0,2.331,0,2.23,2.19,.146,30)
  lathe(b,c,0,2.38,0,cone?[[2.44,0],[1.81,.63],[1.95,.61],[1.07,1.51],[1.38,1.47],[0,3.18]]:
    [[2.42,0],[2.48,.31],[2.196,.97],[1.64,1.49],[.96,1.85],[.56,2.095],[0,2.25]])
  for(let j=0;j<16;j++){
    const a=TAU*j/16
    ball(b,j%2?cream:gold,2.238*sin(a),2.341,2.238*cos(a),.247,.154,.191,6)
    if(!(j%2))bloom(b,1.68*sin(a),3.851,1.68*cos(a),cream,.224)
  }
  if(k===6){
    const moon=mesh(b,new T.TorusGeometry(.616,.172,8,26,4.6),lemon,0,5.044,0)
    moon.rotation.z=1.287
    star(b,.212,5.102,.196,.334)
  }else if(k===0||k===1||k===4){
    sprout(b,0,4.435,0,1.327)
    if(k===0)bloom(b,0,4.707,.32,pink,.599)
    if(k===1)for(const s of sides){
      stick(b,cream,[s*1.86,2.52,1.34],[s*1.86,1.812,1.34],.03)
      cyl(b,gold,s*1.86,1.74,1.34,.133,.308,.39,14)
      ball(b,lemon,s*1.86,1.49,1.34,.093)
    }
  }else star(b,0,5.55,0,.444)
}

function rainbowGardens(g,rng,arch){
  for(const s of sides){
    for(let j=0;j<3;j++)ball(arch,white,(4.05+j*.622)*s,.19,17.67+j%2*.49,1.21,.84+.34*(j%2),.873,10)
  }
  for(let j=0;j<42;j++){
    const a=TAU*j/42,r=.742+rng()*.2
    const x=33*r*sin(a),z=27*r*cos(a)
    if(inStream(x,z)||Math.abs(z)<5||villages.some(f=>hypot(f.x-x,f.z-z)<5.1))continue
    shrub(g,x,z,.37+rng()*.47)
  }
}

function village(g,scene,lights,quest,rng){
  const houses=[]
  function house(x,z,build,w=3.26,h=6.66,opacity=.21){
    const objects=group()
    build(objects)
    const model=batch(objects)
    scene.add(model)
    houses.push({x,z,w,h,model,opacity})
  }
  const glow=group(scene)
  let gate
  house(0,-5.64,o=>{
    palace(o,lights)
    gate=palaceGate(glow,o,quest.open,quest.mask)
  },3.97,10.35)
  for(const s of sides)house(s*8.96,-3.58,o=>mushroom(o,s*8.96,s<0))
  for(const f of villages)house(f.x,f.z-3.8,o=>fairyHouse(o,f,rng))
  for(const [x,z,r,c] of groves)house(x,z,o=>blossomTree(o,x,z,r,c,rng),r*2.36,r*6.38,.065)
  house(0,17.79,o=>rainbowGardens(g,rng,o),5.54,6.5)
  const friend=quest.blooms===7?starFriend(scene):null
  const fairies=court.map((f,i)=>{
    const model=createFairy(i)
    model.position.set(f.x,.117,f.z)
    model.name=f.name
    scene.add(model)
    ball(g,pine,f.x,.055,f.z,.74,.031,.454,12)
    return model
  })
  return (t,hero,stars,pet)=>{
    gate(t,stars)
    friend?.(t,hero)
    for(const {x,z,w,h,model,opacity} of houses){
      const blocked=a=>a&&Math.abs(a.x-x)<w&&a.z<z+.19&&a.z>z-h
      const fade=!!(blocked(hero)||blocked(pet))
      if(model.material.transparent!==fade){
        model.material.transparent=fade
        model.material.opacity=fade?opacity:1
        model.material.depthWrite=!fade
        model.material.needsUpdate=true
      }
    }
    glow.visible=!houses[0].model.material.transparent
    for(const elf of fairies){
      const d=distance(hero,elf.position)
      elf.rotation.y=clamp((hero.x-elf.position.x)*.112,-.43,.43)
      elf.userData.update(t,d<4.1?(t%2.3)/2.3:0)
    }
  }
}

function shadows(scene,obstacles){
  const size=32,data=new Uint8Array(size*size*4)
  for(let j=0;j<size*size;j++){
    const r=hypot(j%size-15.5,Math.floor(j/size)-15.5)/16
    data.set([255,255,255,Math.round(153*(1-smoothstep(r,.299,.999)))],j*4)
  }
  const map=new T.DataTexture(data,size,size)
  map.magFilter=map.minFilter=T.LinearFilter
  map.needsUpdate=true
  const mat=new T.MeshBasicMaterial({map,color:0x175344,transparent:true,depthWrite:false})
  const layer=new T.InstancedMesh(new T.PlaneGeometry(1,1),mat,obstacles.length)
  const disk=new T.Object3D()
  disk.rotation.x=-PI/2
  obstacles.forEach(([x,z,r],j)=>{
    disk.position.set(x+.23,.072,z-.049)
    disk.scale.set(r*2.872,r*2.281,1)
    disk.updateMatrix()
    layer.setMatrixAt(j,disk.matrix)
  })
  scene.add(layer)
}

function sparks(scene,lights){
  const n=32,texels=new Uint8Array(n*n*4)
  for(let j=0;j<n*n;j++){
    const x=(j%n-15.5)/16,y=(Math.floor(j/n)-15.5)/16,r=hypot(x,y)
    const light=.46*Math.max(0,1-r)**2+Math.exp(-r*r*71)
    texels.set([255,248,159,Math.min(255,light*255)],j*4)
  }
  const map=new T.DataTexture(texels,n,n)
  map.needsUpdate=true
  map.magFilter=T.LinearFilter
  const material=new T.MeshBasicMaterial({map,transparent:true,blending:T.AdditiveBlending,depthWrite:false})
  const count=180
  const motes=new T.InstancedMesh(new T.PlaneGeometry(1,1),material,lights.length+count+3)
  motes.instanceMatrix.setUsage(T.DynamicDrawUsage)
  motes.frustumCulled=false
  scene.add(motes)
  const temp=new T.Object3D()
  temp.rotation.x=-pitch
  function point(j,x,y,z,s){
    temp.position.set(x,y,z)
    temp.scale.setScalar(s)
    temp.updateMatrix()
    motes.setMatrixAt(j,temp.matrix)
  }
  return (t,stars)=>{
    for(let i=0;i<count;i++){
      const phase=i*2.682,tick=t*.779+phase
      const y=.24+(i*3.14+t*.278)%4.49
      point(i,30*sin(phase)+.43*sin(tick),y,22*sin(3.531*i)+.34*cos(tick),
        (.253+.397*(1+sin(2.17*tick)))*sin(PI*(y-.24)/4.49))
    }
    lights.forEach(([x,y,z,w],i)=>point(count+i,x,y,z+.264,w*(1.47+.17*sin(3*t+i))))
    stars.forEach(({model},i)=>{
      const p=model.position
      point(count+lights.length+i,p.x,p.y,p.z-.223,model.visible?4.32*model.scale.x:0)
    })
    motes.instanceMatrix.needsUpdate=true
  }
}

// Created on entry only. All GPU allocations belong to the current visit.
export function makeKingdomWorld(onStar,petId='dog',outfit='none',quest={},equip=null){
  const rng=randomSequence(32)
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-10,10,7,-7,.1,95)
  scene.background=new T.Color(0x326081)
  scene.fog=new T.Fog(0xabbaed,34.4,54)
  const skyLight=new T.HemisphereLight(0xddfaff,0xe9bcff,1.546)
  const sun=new T.DirectionalLight(0xffecb9,2.083)
  sun.position.set(-6,12,7)
  const fill=new T.DirectionalLight(0x9ae6ff,1.159)
  fill.position.set(4,6,-7)
  scene.add(skyLight,sun,fill)
  const scenery=group(),lights=[]
  const ground=terrain(true),{open,clear}=ground
  floor(scenery,rng)
  shadows(scene,ground.obstacles)
  for(const s of sides){
    planting(scenery,8.96*s,-3.58,rng)
    for(let i=0;i<19;i++){
      const a=.04+i*.095
      tree(scenery,34.6*s*sin(a),-28.2*cos(a),.557+rng()*.55)
    }
  }
  const updateVillage=village(scenery,scene,lights,quest,rng)
  const garden=wildGarden(scenery,scene,lights,groves)
  const skySea=cloudSea(scene)
  const rainbow=kingdomRainbow(scene)
  const rabbits=meadowWildlife(scene,ground)
  const guide=gardenGuide(ground)
  const island=batch(scenery)
  island.name='kingdom'
  scene.add(island)
  const girl=character(scene,createPlayer(),-.254,3.216,1.151)
  const pet=petId===null?null:character(scene,createPet(petId,outfit,null,equip),1.456,3.407,1.313)
  const route=makePaths(ground),twinkle=sparks(scene,lights)
  const marker=mesh(scene,new T.RingGeometry(.288,.374,28),new T.MeshBasicMaterial({color:0xfff8ca}))
  marker.rotation.x=-PI/2
  marker.visible=false
  const prize=group()
  star(prize,0,0,0,1,true)
  const template=batch(prize)
  const stars=[[-16,-3.5],[-4.864,-3.845],[0,16.4]]
    .map(([x,z],index)=>{
      const model=template.clone()
      model.name='light-star'
      scene.add(model)
      return {x,z,model,at:(quest.mask&(1<<index))?-1:null}
    })
  let cx=0,cz=-2.319,width=0,height=0,ww=0,hh=0,time=0,follow=0,happy=-1
  let count=stars.filter(s=>s.at!==null).length,arrival=null
  function go(target,done=null){
    if(!target)return false
    const path=(done&&distance(girl,target)>5&&guide(girl,target))||route(girl,target)
    if(!path.length)return false
    girl.path=path
    arrival=done
    const {x,z}=path.at(-1)
    marker.position.set(x,.108+deckHeight(x,z),z)
    return true
  }
  function findStar(){
    const next=stars.filter(s=>s.at===null).sort((a,b)=>distance(a,girl)-distance(b,girl))[0]
    return go(next)
  }
  function visit(index=2){
    const f=court[index]
    if(!f)return false
    const [x,z]=porch[index]
    return go({x,z},()=>quest.onFairy?.(index))
  }
  function walk(px,py){
    if(!width||!height||!Number.isFinite(px+py))return false
    const x=cx+(px/width-.5)*ww,z=cz+(py/height-.5)*hh/up
    for(const s of stars){
      if(s.at!==null)continue
      const d=hypot(x-s.x,(z-s.z)*up+front*s.model.position.y)
      if(d<Math.max(1.08,ww*26/width))return go(s)
    }
    for(const [i,f] of court.entries()){
      const dy=(z-f.z)*up+(i===7?1.42:1.02)
      if(Math.abs(x-f.x)<1.04&&Math.abs(dy)<(i===7?1.47:1.18))return visit(i)
    }
    if(Math.abs(x)<1.44&&z*up>-5.79&&z*up<-1.66)return visit()
    const bridge=bridges.find(b=>Math.abs(x-b.x)<1.35&&Math.abs(z-b.z)<2.52)
    if(bridge){
      // The arched deck projects above the flat ground at its centre.
      const px=clamp(x,bridge.x-.82,bridge.x+.82)
      let pz=z
      for(let i=0;i<5;i++)pz=z+deckHeight(px,pz)*front/up
      return go({x:px,z:pz})
    }
    if(inStream(x,z)){
      const bank=riverZ(x)+(girl.z<riverZ(girl.x)?-1:1)*(waterRadius+.39)
      if(open(x,bank))return go({x,z:bank})
    }
    const d=hypot(x/realm.x,z/realm.z)
    if(d>1.015)return false
    const edge=Math.max(1,hypot(x/realm.walkX,z/realm.walkZ))
    return go({x:x/edge,z:z/edge})
  }
  function collect(t){
    for(let i=0;i<stars.length;i++){
      const s=stars[i],m=s.model
      if(s.at===null&&distance(s,girl)<1.016){
        s.at=t
        happy=t+1.33
        count++
        onStar?.(count,i)
      }
      const age=s.at===null?0:Math.min(1,(t-s.at)/.929)
      m.visible=age<1
      m.position.set(s.x,1.156+.168*sin(t*2.609+i)+age*2.497,s.z)
      m.rotation.set(-pitch*.68,.27*sin(t*1.477+i)+TAU*age,.149*sin(t*1.884+i))
      m.scale.setScalar(.735*(1+.247*sin(PI*age))*(1-smoothstep(age,.584,1)))
    }
  }
  function draw(renderer,t,w,h){
    const dt=Math.min(.08,Math.max(0,t-time))
    time=t
    if(width!==w||height!==h){
      width=w;height=h
      const aspect=w/h
      hh=Math.max(17.59,15.22/aspect)
      ww=hh*aspect
      Object.assign(camera,{left:-ww/2,right:ww/2,top:hh/2,bottom:-hh/2})
      camera.updateProjectionMatrix()
    }
    const moving=girl.path.length>0
    walkModel(girl,dt,7.6,t,.115,t<happy)
    const arrived=moving&&!girl.path.length
    if(pet&&((follow-=dt)<=0||arrived)){
      follow=.166
      if(girl.path.length){
        pet.path=distance(girl,pet)>1.659?route(pet,girl):[]
      }else if(arrived){
        const sign=pet.x<girl.x?-1:1
        const spots=deckHeight(girl.x,girl.z)>.03?
          [[.903,1.55],[-.903,1.55],[.877,-1.72],[-.877,-1.72],[0,1.83]]:
          [[1.736,.218],[-1.736,.218],[1.24,1.276],[-1.24,1.276],[0,-1.69],[0,1.69]]
        for(const [dx,dz] of spots){
          const spot={x:girl.x+dx*sign,z:girl.z+dz}
          if(open(spot.x,spot.z)&&clear(girl,spot)){pet.path=route(pet,spot);break}
        }
      }
    }
    if(pet)walkModel(pet,dt,8.48,t,pet.x>girl.x?-.155:.154,t<happy)
    for(const actor of [girl,pet]){
      if(!actor)continue
      const height=deckHeight(actor.x,actor.z)
      actor.body.position.y+=height
      actor.shadow.position.y+=height
    }
    marker.visible=girl.path.length>0
    marker.scale.setScalar(1+.126*sin(8*t))
    collect(t)
    updateVillage(t,girl,stars,pet?.body.visible?pet:null)
    twinkle(t,stars)
    const ease=1-Math.exp(-dt*5)
    cx+=(girl.x-cx)*ease
    cz+=(girl.z-5.93-cz)*ease
    camera.position.set(cx,30*up,cz+30*front)
    camera.lookAt(cx,0,cz)
    skySea(t,cx,cz,ww,hh)
    garden(t,cx,cz,ww,hh)
    rainbow(t,dt,girl,pet?.body.visible?pet:null,cx,cz,ww,hh)
    rabbits(t,dt,girl,cx,cz,ww,hh)
    if(quest.label)for(const [i,f] of court.entries()){
      const x=(.5+(f.x-cx)/ww)*width,y=(.5+(f.z-cz)*up/hh)*height
      quest.label(i,x,y,x>22&&x<width-22&&y>66&&y<height-106&&distance(f,girl)>1.52)
    }
    renderer.render(scene,camera)
    if(arrived&&arrival){
      const done=arrival
      arrival=null
      done()
    }
  }
  function dispose(){
    const resources=new Set()
    scene.traverse(o=>{
      if(o.isInstancedMesh)o.dispose()
      if(o.isMesh){
        resources.add(o.geometry)
        resources.add(o.material)
        if(o.material.map)resources.add(o.material.map)
      }
    })
    for(const item of resources)item.dispose()
    scene.clear()
  }
  function petAt(px,py){
    if(!pet?.body.visible||!ww)return
    const dx=(.5+(pet.x-cx)/ww)*width-px
    const dy=(.5+((pet.z-cz)*up-(.89+deckHeight(pet.x,pet.z))*front)/hh)*height-py
    if(Math.abs(dx)<Math.max(24,width*.86/ww)&&Math.abs(dy)<Math.max(26,height/hh))return petId
  }
  function pat(){
    if(!pet?.body.visible)return false
    happy=time+1.65
    return true
  }
  function showCompanion(visible){
    if(pet)pet.body.visible=pet.shadow.visible=visible
  }
  return {draw,walk,findStar,visit,cancel(){arrival=null;girl.path=[];if(pet)pet.path=[]},dispose,petAt,pat,showCompanion}
}
