import {makeKingdomWorld} from './kingdomWorld.js'
export {terrain} from './kingdomWorld.js'
import * as T from 'three'
import {batch,group,mesh,ball,cyl,box,stick,randomSequence,TAU} from './shapes.js'
import {createPlayer,createPet} from './characters.js'
import {createElf} from './leafelf.js'

const {sin,cos,PI,hypot,atan2}=Math
const {clamp,smoothstep}=T.MathUtils
const sides=[-1,1],cream=0xfff2bf,white=0xfffdf2,gold=0xffb42b,lemon=0xffe863
const coral=0xfd6258,rose=0xed4673,pink=0xff8db7,lavender=0xb278fc,plum=0x482c67
const aqua=0x66ffea,mint=0x41dfc4,teal=0x118c99,blue=0x397dc8,sky=0x92edff
const jade=0x139974,moss=0x5fc044,lime=0xacec4e,pine=0x136054
const wood=0xbb673d,bark=0x743d44,toast=0xf3ae5f,ink=0x40203c
const pitch=.64,up=sin(pitch),front=cos(pitch)
const obstacles=[[0,-5.64,3.26],[-8.96,-3.58,2.81],[8.96,-3.58,2.81],
  [-5.13,1.2,1.24],[5.13,1.2,1.24],[-9.34,5.05,1.4],[9.34,5.05,1.4]]
const distance=(a,b)=>hypot(a.x-b.x,a.z-b.z)
const open=(x,z)=>z>=-5.22&&(x/15.74)**2+(z/9.52)**2<=1&&
  !obstacles.some(([a,b,r])=>(x-a)**2+(z-b)**2<r*r)

// A few dozen fixed waypoints on the outside of each obstacle suffice.
// The shore is convex, so just test the segment against the village props.
function clear(a,b){
  const dx=b.x-a.x,dz=b.z-a.z
  for(const [x,z,r] of obstacles){
    const t=clamp(((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1),0,1)
    if((a.x+dx*t-x)**2+(a.z+dz*t-z)**2<r*r)return false
  }
  return true
}
function makePaths(){
  const nodes=[]
  for(const [x,z,r] of obstacles)for(let i=0;i<12;i++){
    const a=i*PI/6,p={x:x+sin(a)*r*1.058,z:z+cos(a)*r*1.058}
    if(open(p.x,p.z))nodes.push(p)
  }
  const lines=nodes.map(a=>nodes.map(b=>clear(a,b)?distance(a,b):Infinity))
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
function cord(g,c,points,r){
  const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
  mesh(g,new T.TubeGeometry(curve,15,r,6),c)
}
function lathe(g,c,x,y,z,profile){
  return mesh(g,new T.LatheGeometry(profile.map(([a,b])=>new T.Vector2(a,b)),26),c,x,y,z)
}
function star(g,x,y,z,r,face=false){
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
function shrub(g,x,z,s,magic){
  const b=group(g,x,0,z)
  b.scale.setScalar(s)
  ball(b,magic?jade:moss,0,.376,0,.934,.743,.796,9)
  for(const sign of sides)ball(b,magic?pine:jade,.678*sign,.254,.093,.617,.606,.598,8)
  for(let j=-1;j<=1;j++)bloom(b,.566*j,.951-.24*Math.abs(j),.652,j?white:magic?pink:gold,.216)
}

function floor(g,magic,rng){
  const bank=group(g)
  bank.scale.set(1,1,.634)
  cyl(bank,magic?0x134b63:0x967081,0,-1.86,0,17.119,14.86,2.77,66)
  cyl(bank,magic?jade:0x75c742,0,-.418,0,17.067,17.116,.827,66)
  // Vertex colour adds soft contact shading under every house and along
  // the lip of the island without a shadow map or large ground texture.
  const ground=new T.RingGeometry(.001,17.04,126,51)
  const pos=ground.attributes.position,colors=[]
  const grass=new T.Color(magic?0x51cc92:0xb8e957)
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),z=-pos.getY(i)*.634
    let shade=(.813+.101*sin(x*.82+z)*cos(x-z*.37)+.117*rng())*
      (1-.34*smoothstep(hypot(x,z/.634),13.2,17))
    for(const [a,b,r] of obstacles)shade*=1-.756*Math.exp(-.871*((a-x+.179)**2+(b-z+.13)**2)/(r*r))
    colors.push(grass.r*shade,grass.g*shade,grass.b*shade)
  }
  ground.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  mesh(bank,ground,white).rotation.x=-PI/2
  const hub=group(g,0,0,2.64)
  const stone=magic?0xffd884:0xffebaf
  for(const [y,c,r] of [[.002,magic?pine:0xd79a47,2.903],[.021,stone,2.813],[.037,magic?jade:0xffc057,2.498]]){
    cyl(hub,c,0,y,0,r,r,.021,50)
  }
  ring(hub,cream,0,.059,0,1.757,.041).rotation.x=-PI/2
  for(let j=0;j<16;j++){
    const a=TAU*j/16
    ball(hub,cream,2.119*sin(a),.057,2.119*cos(a),.113,.023,.221,7).rotation.y=a+.27
  }
  for(const sign of sides){
    for(let j=0;j<14;j++){
      const x=(3.25+.736*j)*sign,z=2.596-.19*j+.547*sin(.327*j)
      ball(g,j%3?stone:cream,x,.014,z,.312+rng()*.097,.039,.488+rng()*.108,8).rotation.y=.113*rng()
    }
    for(let j=0;j<8;j++){
      const u=j/9
      ball(g,stone,sign*(2.431+2.518*sin(u*PI/2)),.018,.674-u*6.864,.488,.036,.351,9)
    }
    for(let j=0;j<5;j++)ball(g,stone,sign*9.016,.019,1.145-.632*j,.577,.034,.298,9)
  }
  for(let j=0;j<270;j++){
    const a=TAU*rng(),r=5.412+rng()*11.124,x=r*sin(a),z=.633*r*cos(a)
    if(!open(x,z))continue
    if(j%4)ball(g,j%2?moss:magic?mint:lime,x,.018,z,.073+rng()*.087,.021,.048+rng()*.039,6)
    else bloom(g,x,.137,z,[gold,pink,white][j%3],.088+rng()*.118)
  }
  for(const [x,z,r] of obstacles.slice(3))shrub(g,x,z,r*.776,magic)
  for(let j=0;j<31;j++){
    const a=TAU*j/31
    if(cos(a)>.69&&j%3)continue
    shrub(g,16.45*sin(a),10.463*cos(a),cos(a)>.24?.535:.913+rng()*.47,magic)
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

function planting(g,x,z,magic,rng){
  const bed=group(g,x,0,z)
  for(const side of sides){
    const patch=group(bed,1.49*side,0,1.356)
    patch.rotation.y=.635*side
    ball(patch,jade,0,.222,0,.767,.463,.556,8)
    for(let k=-1;k<=1;k++){
      const y=.527+.268*rng()
      stick(patch,pine,[.242*k,.21,.257],[.317*k,y,.318],.029,.026,6)
      bloom(patch,k*.317,y,.374,magic?[pink,lemon,white][k+1]:[coral,gold,gold][k+1],.173)
    }
    if(magic){
      const mush=group(bed,side*2.004,0,.303)
      cyl(mush,cream,0,.279,0,.176,.239,.597,9)
      ball(mush,side>0?rose:coral,0,.633,0,.423,.296,.449,9)
      for(let k=-1;k<=1;k++)ball(mush,white,k*.217,.813,.291-.086*k*k,.053,.051,.057,6)
    }else{
      const rail=group(bed,1.284*side,0,2.076)
      rail.rotation.y=-side*.329
      box(rail,toast,0,.24,0,1.092,.106,.123,.03)
      for(let k=-1;k<=1;k++){
        box(rail,cream,k*.407,.284,0,.24,.568,.157,.047)
        ball(rail,cream,k*.407,.527,0,.119,.128,.074,7)
      }
    }
  }
}

function windFlowers(g){
  for(const side of sides){
    const stalks=group(g,side*5.137,0,1.122)
    for(let j=-1;j<=1;j++){
      const x=j*.409,y=j?1.087:1.442
      stick(stalks,pine,[x*.549,0,0],[x,y,.026],.039,.043,7)
      bloom(stalks,x,y,.063,gold,j?.337:.458)
      ball(stalks,wood,x,y+.049,.139,j?.119:.166,.131,.079,9)
    }
    const flags=[]
    for(let k=0;k<=12;k++){
      const u=k/12,x=side*(1.39+6.534*u),y=3.236-1.107*sin(PI*u),z=-5.128+.943*u
      flags.push([x,y,z])
      if(k%2===1){
        const flag=cyl(g,[blue,coral,lemon][k%3],x,y-.168,z,.268,.018,.351,3)
        flag.scale.z=.247
        flag.rotation.set(-.156,0,side*.528*cos(u*PI))
      }
    }
    cord(g,bark,flags,.023)
  }
}

// Tiny winged inhabitants hover at the two cottages. Each shares one mesh
// for the leaves, face and flower crown, plus a pair of flapping wings.
function pixie(scene,x,c){
  const tiny=group()
  ball(tiny,c,0,.158,0,.394,.423,.331,11)
  ball(tiny,cream,0,.116,.117,.331,.306,.301,12)
  ball(tiny,c,0,-.212,-.023,.242,.286,.212,9)
  for(const side of sides){
    ball(tiny,ink,side*.125,.13,.394,.038,.055,.032,7)
    ball(tiny,rose,side*.218,.071,.341,.056,.038,.031,7)
    ball(tiny,cream,side*.273,-.183,0,.095,.098,.104,7)
    ball(tiny,c,side*.166,.501,.239,.153,.257,.092,8).rotation.z=side*.778
  }
  sprout(tiny,0,.458,.071,.644)
  cord(tiny,ink,[[-.057,.056,.412],[0,.013,.419],[.057,.056,.412]],.014)
  const fairy=batch(tiny),wings=sides.map(s=>{
    const w=group()
    ball(w,sky,s*.247,.183,0,.179,.376,.071,9).rotation.z=-s*.733
    ball(w,white,s*.22,-.123,0,.151,.209,.068,8).rotation.z=s*.936
    const wing=batch(w)
    wing.position.set(s*.19,.062,-.114)
    fairy.add(wing)
    return wing
  })
  scene.add(fairy)
  return t=>{
    const phase=2.349*t+x
    fairy.position.set(x+.324*cos(phase*.54),1.164+.194*sin(phase),-.198+.188*sin(phase*.826))
    fairy.rotation.set(-.261,.259*sin(phase*.664),.131*cos(phase*.88))
    for(let i=0;i<2;i++)wings[i].rotation.y=sides[i]*(.51+.49*sin(5*phase))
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

function tree(g,x,z,s,magic){
  const t=group(g,x,0,z)
  t.scale.setScalar(s)
  cyl(t,bark,0,1.735,0,.239,.449,3.47,9)
  if(magic){
    for(let j=-1;j<=1;j++){
      stick(t,wood,[0,1.33,0],[j,3,0],.239,.17,7)
      ball(t,j===0?0x40bb86:0x278573,j*1.234,4.152-.873*Math.abs(j),.158*j,1.667,1.651,1.419,9)
    }
  }else{
    for(let j=0;j<3;j++)ball(t,[jade,moss,lime][j],0,1.584+1.066*j,0,1.418-.22*j,1.31,1.31-.21*j,9)
  }
}

function palace(g,lights){
  const castle=group(g,0,0,-5.64)
  lathe(castle,wood,0,0,0,[[2.627,0],[2.132,.406],[1.873,1.163],[1.729,3.291],[2.238,5.178],[0,5.862]])
  for(let j=-3;j<=3;j++){
    const a=.537*j
    if(!j)continue
    const trunk=group(castle,0,0,0)
    trunk.rotation.y=a
    cord(trunk,j%2?0x914956:bark,[[0,0,2.819],[-.031,1.136,1.732],[.066,3.248,1.516],[.18,5.23,2.318]],.284)
  }
  door(castle,0,0,1.934,1.713,plum)
  for(const s of sides){
    const tower=group(castle,2.635*s,1.647,.412)
    stick(tower,bark,[-s*1.29,-1.101,-.352],[.073*s,.473,.042],.386,.591,9)
    cyl(tower,toast,0,.841,0,.943,.809,1.551,16)
    cyl(tower,plum,0,.115,0,1.139,1.127,.195,22)
    cyl(tower,gold,0,1.639,0,1.221,1.217,.152,21)
    lathe(tower,s===1?0xa64aca:0xbc55d2,0,1.673,0,[[1.228,0],[.996,.269],[.507,.942],[.132,1.898],[0,2.112]])
    ball(tower,gold,0,3.68,0,.17)
    windowPane(tower,0,.918,.917,.355,lemon)
    lights.push([2.635*s,2.58,-4.278,.946])
  }
  for(let j=0;j<15;j++){
    const a=TAU*j/15,x=3.679*sin(a),z=2.465*cos(a)-2.314
    ball(castle,[0x0a7258,jade,0x38af62,0x1c965d][j%4],x,6.357+.532*sin(a*4),z,2.33,1.43,2.08,9)
    if(z>-.474)sprout(castle,x,6.266,z+2.08,.889)
  }
  const crown=group(castle,0,3.266,1.776)
  ring(crown,gold,0,.42,0,.792,.112)
  star(crown,0,.422,.083,.647)
  for(const s of sides){
    for(let j=0;j<3;j++)ball(crown,[lime,moss,jade][j],s*(1.048+.214*j),.483-.184*j,.099,.197,.607,.109,8).rotation.z=-s*(.69+.364*j)
  }
  lights.push([0,3.68,-3.431,1.302])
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
        lights.push([x,y-.524,z+.182,1.09])
      }
    }
    cord(g,toast,rope,.029)
  }
}

function cottage(g,x,side){
  const h=group(g,x,0,-3.58)
  h.rotation.y=-side*.249
  box(h,cream,0,1.098,0,3.469,2.196,2.883,.136)
  lathe(h,side===1?coral:blue,0,1.896,0,[[0,0],[2.486,.018],[2.502,.171],[1.042,1.81],[0,2.247]])
  for(let j=-2;j<=2;j++){
    const a=j*.506
    ball(h,j%2?white:side>0?0xffaf61:mint,2.298*sin(a),2.077,2.298*cos(a),.643,.248,.284,9).rotation.y=a
  }
  door(h,0,0,1.468,1.071,side>0?teal:rose)
  for(const s of sides)windowPane(h,s*1.224,1.132,1.466,.322,sky)
  cyl(h,wood,.979,3.578,-.63,.312,.323,1.46,9)
  cyl(h,bark,.979,4.252,-.63,.407,.418,.226,9)
}
function windmill(g,scene){
  const base=group(g,0,0,-5.64)
  cyl(base,cream,0,2.359,0,1.427,2.059,4.712,27)
  for(const [c,y,r,h] of [[wood,.184,2.173,.363],[toast,2.359,1.816,.212],[coral,4.618,1.973,.328]]){
    cyl(base,c,0,y,0,r,r+.043,h,24)
  }
  lathe(base,0xe9414b,0,4.659,0,[[2.109,0],[1.933,.345],[.536,1.598],[.114,1.813],[0,1.83]])
  ball(base,gold,0,6.472,0,.192)
  door(base,0,0,1.991,1.192,teal)
  for(const s of sides){
    const ledge=group(base,s*1.562,1.199,.996)
    ledge.rotation.y=s*.971
    windowPane(ledge,0,0,0,.326,sky)
  }
  const mill=group()
  for(let j=0;j<4;j++){
    const vane=group(mill)
    vane.rotation.z=j*PI/2
    box(vane,bark,0,1.603,0,.178,3.336,.151,.049)
    box(vane,toast,.362,2.012,.035,.821,2.414,.108,.048)
    for(let i=0;i<6;i++)box(vane,i===5?coral:white,.364,1.033+i*.379,.093,.665,.318,.081,.038)
  }
  for(const [z,c,r] of [[.179,bark,.492],[.258,gold,.398],[.347,cream,.242]]){
    cyl(mill,c,0,0,z,r,r,.182,22).rotation.x=PI/2
  }
  const vanes=batch(mill)
  vanes.position.set(0,4.117,-3.21)
  scene.add(vanes)
  return vanes
}

function clouds(g,x,y,z,s){
  const cloud=group(g,x,y,z)
  cloud.scale.setScalar(s)
  for(let j=-2;j<=2;j++)ball(cloud,j%2?0xe5f2ff:white,1.079*j,.125*cos(j*3),0,1.467,1.526-.388*Math.abs(j),1.293,9)
}
function skyland(g,scene){
  const mill=windmill(g,scene)
  windFlowers(g)
  for(let i=0;i<6;i++){
    const arc=mesh(g,new T.TorusGeometry(8.083-i*.302,.172,8,44,PI),
      [0xff6b72,0xffb134,0xffef7a,0x69eaad,0x55c7fc,0xca8ff8][i],0,-3.346,-8.513)
    arc.rotation.x=.03
  }
  for(let j=0;j<21;j++){
    const a=j*TAU/21
    clouds(g,19.681*sin(a),-2.927+.756*sin(6*a),13.08*cos(a),1.029+.38*cos(a*7))
  }
  const sprites=sides.map(side=>{
    const bag=group()
    for(let j=0;j<10;j++){
      const a=j*TAU/10
      ball(bag,j%2?cream:side>0?rose:blue,.742*sin(a),1.794,.742*cos(a),.466,1.339,.534,9).rotation.y=a
    }
    for(const s of sides)stick(bag,wood,[s*.308,.109,.029],[s*.658,1.221,.018],.029,.028)
    cyl(bag,bark,0,.079,0,.474,.348,.58)
    cyl(bag,gold,0,.396,0,.507,.506,.141)
    const balloon=batch(bag)
    scene.add(balloon)
    return balloon
  })
  return t=>{
    mill.rotation.z=-t*.426
    sprites.forEach((balloon,i)=>{
      balloon.position.set(sides[i]*(6.677+1.85*sin(t*.16+i)),1.731+.293*sin(t*.98+i),-7.769)
      balloon.rotation.z=.09*sin(t*.79+i)
    })
  }
}

function village(g,scene,lights){
  palace(g,lights)
  const pixies=[pixie(scene,-7.579,0x7bd547),pixie(scene,7.631,mint)]
  const elf=createElf()
  elf.position.set(1.868,.025,-1.859)
  elf.scale.setScalar(1.066)
  scene.add(elf)
  const wings=[]
  for(const s of sides){
    const w=group()
    ball(w,sky,.446*s,.198,0,.512,.206,.094).rotation.z=.59*s
    ball(w,mint,.344*s,-.176,0,.344,.181,.093).rotation.z=-.439*s
    const wing=batch(w)
    wing.position.set(.228*s,.897,-.142)
    elf.add(wing)
    wings.push(wing)
  }
  return (t,hero)=>{
    for(const hover of pixies)hover(t)
    const dist=distance(hero,elf.position)
    elf.position.y=.17+.125*sin(t*2.762)
    elf.rotation.y=-.363+.128*sin(t*1.55)
    elf.userData.update(t,false,dist<4.1?(t%2.3)/2.3:0)
    for(let i=0;i<2;i++)wings[i].rotation.y=sides[i]*(.498+.458*sin(t*12))
  }
}

function shadows(scene){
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

function sparks(scene,lights,magic){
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
  const count=magic?99:24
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
      point(i,15.61*sin(phase)+.43*sin(tick),y,7.444*sin(3.531*i)+.34*cos(tick),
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

function character(scene,body,x,z,scale){
  const shadow=mesh(scene,new T.CircleGeometry(1,23),new T.MeshBasicMaterial({color:0x23474a,transparent:true,opacity:.289,depthWrite:false}))
  shadow.rotation.x=-PI/2
  shadow.scale.set(scale*.568,scale*.378,1)
  body.scale.setScalar(scale)
  scene.add(body)
  return {x,z,body,shadow,path:[]}
}
function walkModel(actor,dt,speed,t,rest,happy){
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

// Created on entry only. All GPU allocations belong to the current visit.
export function makeFarWorld(kind,onStar,petId='dog',outfit='none',quest={},equip=null){
  if(kind==='kingdom')return makeKingdomWorld(onStar,petId,outfit,quest,equip)
  const magic=kind==='kingdom',rng=randomSequence(magic?32:29)
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-10,10,7,-7,.1,95)
  scene.background=new T.Color(magic?0x326081:0x80d9ff)
  scene.fog=new T.Fog(magic?0x4a7a99:0xb5e8ff,34.4,54)
  const skyLight=new T.HemisphereLight(magic?0xddfaff:0xfffbec,magic?0xe9bcff:0xffd2b0,1.546)
  const sun=new T.DirectionalLight(0xffecb9,2.083)
  sun.position.set(-6,12,7)
  const fill=new T.DirectionalLight(magic?0x9ae6ff:0xfff9e2,1.159)
  fill.position.set(4,6,-7)
  scene.add(skyLight,sun,fill)
  const scenery=group(),lights=[]
  floor(scenery,magic,rng)
  shadows(scene)
  for(const s of sides){
    if(magic)mushroom(scenery,8.96*s,s<0)
    else cottage(scenery,8.96*s,s)
    planting(scenery,8.96*s,-3.58,magic,rng)
    for(let i=0;i<(magic?9:4);i++){
      const a=.272+i*(magic?.161:.291)
      tree(scenery,(magic?19.065:16.567)*s*sin(a),-(magic?11.527:10.34)*cos(a),magic?1.096+rng()*.776:.813+rng()*.241,magic)
    }
  }
  const updateVillage=magic?village(scenery,scene,lights):skyland(scenery,scene)
  const island=batch(scenery)
  island.name=kind
  scene.add(island)
  const girl=character(scene,createPlayer(),-.254,3.216,1.151)
  const pet=petId===null?null:character(scene,createPet(petId,outfit,null,equip),1.456,3.407,1.313)
  const route=makePaths(),twinkle=sparks(scene,lights,magic)
  const marker=mesh(scene,new T.RingGeometry(.288,.374,28),new T.MeshBasicMaterial({color:0xfff8ca}))
  marker.rotation.x=-PI/2
  marker.visible=false
  const prize=group()
  star(prize,0,0,0,1,true)
  const template=batch(prize)
  const stars=(magic?[[-12.91,-.942],[-4.864,-3.845],[9.896,2.684]]:[[12.96,-1.342],[4.81,-3.928],[-9.817,2.699]])
    .map(([x,z])=>{
      const model=template.clone()
      model.name='light-star'
      scene.add(model)
      return {x,z,model,at:null}
    })
  let cx=0,cz=-2.319,width=0,height=0,ww=0,hh=0,time=0,follow=0,happy=-1,count=0
  function go(target){
    if(!target)return false
    const path=route(girl,target)
    if(!path.length)return false
    girl.path=path
    const {x,z}=path.at(-1)
    marker.position.set(x,.108,z)
    return true
  }
  function findStar(){
    const next=stars.filter(s=>s.at===null).sort((a,b)=>distance(a,girl)-distance(b,girl))[0]
    return go(next)
  }
  function walk(px,py){
    if(!width||!height||!Number.isFinite(px+py))return false
    const x=cx+(px/width-.5)*ww,z=cz+(py/height-.5)*hh/up
    for(const s of stars){
      if(s.at!==null)continue
      const d=hypot(x-s.x,(z-s.z)*up+front*s.model.position.y)
      if(d<Math.max(1.08,ww*26/width))return go(s)
    }
    if((x/17.413)**2+(z/11.25)**2>1)return false
    const edge=Math.max(1,hypot(x/15.726,z/9.51))
    return go({x:x/edge,z:Math.max(-5.21,z/edge)})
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
      hh=Math.max(14.674,13.73/aspect)
      ww=hh*aspect
      Object.assign(camera,{left:-ww/2,right:ww/2,top:hh/2,bottom:-hh/2})
      camera.updateProjectionMatrix()
    }
    const moving=girl.path.length>0
    walkModel(girl,dt,4.823,t,.115,t<happy)
    const arrived=moving&&!girl.path.length
    if(pet&&((follow-=dt)<=0||arrived)){
      follow=.166
      if(girl.path.length){
        pet.path=distance(girl,pet)>1.659?route(pet,girl):[]
      }else if(arrived){
        const sign=pet.x<girl.x?-1:1
        for(const [dx,dz] of [[1.736,.218],[-1.736,.218],[1.24,1.276],[-1.24,1.276],[0,-1.69],[0,1.69]]){
          const spot={x:girl.x+dx*sign,z:girl.z+dz}
          if(open(spot.x,spot.z)&&clear(girl,spot)){pet.path=route(pet,spot);break}
        }
      }
    }
    if(pet)walkModel(pet,dt,5.267,t,pet.x>girl.x?-.155:.154,t<happy)
    marker.visible=girl.path.length>0
    marker.scale.setScalar(1+.126*sin(8*t))
    collect(t)
    updateVillage(t,girl)
    twinkle(t,stars)
    const ease=1-Math.exp(-dt*5)
    cx+=(clamp(girl.x*.879,-10.912,10.912)-cx)*ease
    cz+=(clamp(girl.z-(magic?5.638:6.456),-6.581,3.669)-cz)*ease
    camera.position.set(cx,30*up,cz+30*front)
    camera.lookAt(cx,0,cz)
    renderer.render(scene,camera)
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
    const dy=(.5+((pet.z-cz)*up-.89*front)/hh)*height-py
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
  return {draw,walk,findStar,dispose,petAt,pat,showCompanion}
}
