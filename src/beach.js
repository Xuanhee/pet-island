import * as T from 'three'
import {group, mesh, box, ball, cyl, stick, batch, TAU, randomSequence} from './shapes.js'
import {palm, parasol} from './pool.js'
import {shore, coastLimit} from './terrain.js'
import {clamGoal} from './game.js'

export const clamSpots=[
  [10.97,7.82],[13.84,7.45],[16.66,6.75],
  [11.12,10.42],[13.97,10.02],[16.88,9.31]
]

const sand=0xf7bd63, sunny=0xffd789, top=0xffe7ae, ochre=0xd18a44
const dark=0x99512e, brown=0xb3733d, wet=0xe0a050, ink=0x3c2534
const coral=0xff523e, red=0xe93439, lemon=0xffc51a, jade=0x20c3b6, blue=0x2291d2
const white=0xfff6da, cream=0xffdc89, pink=0xff7589, blush=0xffb0a6, ground=-.18
const {sin,cos,PI}=Math

function bead(g,c,x,y,z,r,w=r,d=r){
  return ball(g,c,x,y,z,r,w,d,7)
}

function ring(g,c,x,y,z,r,width,angle=TAU){
  return mesh(g,new T.TorusGeometry(r,width,6,20,angle),c,x,y,z)
}

function fanShell(root,x,z,a,scale,c){
  const g=group(root,x,ground+.045,z)
  g.rotation.y=a
  g.scale.setScalar(scale)
  const fan=group(g,0,.018,0)
  fan.rotation.x=.34
  for(let j=-4;j<=4;j++){
    const rad=j*.236
    const l=.217-.00251*j*j
    const side=group(fan,0,.012,.129)
    side.rotation.y=rad
    bead(side,j%2?blush:c,0,.036,-l,.069,.075,l+.035)
    bead(side,j%2?white:0xffddae,0,.06,-l*1.83,.064,.046,.071)
  }
  bead(g,c,0,.047,.092,.156,.075,.124)
  ball(g,0xfffdf8,0,.164,.048,.092,.092,.092,11)
}

function starfish(root,x,z,size,c){
  const g=group(root,x,ground+.037,z)
  g.rotation.y=x*4.73
  g.scale.setScalar(size)
  for(let k=0;k<5;k++){
    const s=group(g)
    s.rotation.y=k*TAU/5
    bead(s,c,0,.032,.106,.082,.061,.178)
    bead(s,white,0,.089,.135,.019)
    bead(s,white,0,.071,.214,.012)
  }
  bead(g,c,0,.048,0,.136,.083,.136)
  bead(g,lemon,0,.126,0,.039,.018,.039)
}

function arch(g,x,y,z,w,h,c){
  const shape=new T.Shape()
  shape.moveTo(-w/2,0)
  shape.lineTo(w/2,0)
  shape.lineTo(w/2,h-w/2)
  shape.absarc(0,h-w/2,w/2,0,PI,false)
  shape.closePath()
  return mesh(g,new T.ShapeGeometry(shape,7),c,x,y,z)
}

function turret(base,x,z,height,radius){
  const g=group(base,x,.071,z), h=height,r=radius
  cyl(g,sand,0,h/2,0,.86*r,1.043*r,h,20)
  cyl(g,ochre,0,.073,0,1.02*r,1.12*r,.144,20)
  cyl(g,sunny,0,.157,0,1.035*r,1.081*r,.099,20)
  cyl(g,wet,0,h-.166,0,.974*r,.942*r,.072,20)
  cyl(g,sunny,0,h-.079,0,r,.974*r,.11,20)
  cyl(g,top,0,h-.021,0,r,1.036*r,.048,20)
  cyl(g,ochre,0,h+.004,0,r*.694,r*.7,.02,18)
  cyl(g,sand,0,h+.017,0,r*.577,r*.601,.031,18)
  for(let i=0;i<8;i++){
    const a=i*TAU/8
    const b=box(g,sunny,.785*r*sin(a),h+.068,.785*r*cos(a),r*.431,.167,r*.38,.031)
    b.rotation.y=a
  }
  for(const a of [-.96,.12,.985]){
    const window=group(g)
    window.rotation.y=a
    const y=h-.594,w=r*.326
    arch(window,0,y,r*.975,w*1.26,.316,ochre)
    arch(window,0,y+.026,r*.98,w,.247,dark)
    box(window,top,0,y,r*.96,w*1.54,.048,.096,.023)
  }
  return g
}

function fort(root){
  const g=group(root,12,ground,5.56)
  g.rotation.y=.35
  ball(g,wet,0,.012,0,1.49,.071,.962,22)
  ball(g,sunny,0,.035,0,1.356,.112,.833,20)
  box(g,sand,0,.383,-.06,1.873,.656,.797,.115)
  box(g,sunny,0,.655,.046,1.771,.115,.817,.045)
  for(let i=-2;i<=2;i++)box(g,sunny,.33*i,.766,.287,.179,.177,.168,.031)
  turret(g,0,-.252,1.49,.481)
  for(const k of [-1,1])turret(g,k*.886,.061,1.015,.349)

  // An inset entrance surrounded by little sandstone blocks.
  const gate=group(g,0,.109,.363)
  box(gate,sunny,0,.244,0,1.086,.516,.393,.038)
  cyl(gate,sunny,0,.478,0,.543,.543,.393,20).rotation.x=PI/2
  arch(gate,0,0,.197,.637,.727,ochre)
  arch(gate,0,0,.204,.535,.68,dark)
  arch(gate,0,0,.211,.479,.591,0x753b27)
  for(let i=0;i<9;i++){
    const a=(i-4)*.36
    box(gate,i%2?sunny:top,.39*sin(a),.426+.39*cos(a),.222,.127,.163,.105,.018).rotation.z=-a
  }
  for(const side of [-1,1]){
    for(let j=0;j<3;j++)box(gate,j%2?sunny:top,.383*side,.059+.132*j,.222,.161,.122,.09,.012)
  }
  for(let i=0;i<3;i++){
    box(g, i%2?sunny:top,0,.091-.033*i,.616+.115*i,.536+.135*i,.061,.193,.019)
  }
  const rng=randomSequence(921)
  for(let i=0;i<42;i++){
    const a=rng()*TAU, r=.022+rng()*.043
    const x=1.385*cos(a),z=.874*sin(a)
    bead(g,i%3?sunny:ochre,x,.035,z,r,r*.687,r*1.37)
  }
  const poles=[]
  for(const [x,y,z,c] of [[0,1.558,-.252,coral],[-.886,1.085,.061,jade],[.886,1.085,.061,lemon]]){
    const h=x ? .576 : .738
    cyl(g,brown,x,y+h/2,z,.021,.026,h,7)
    bead(g,lemon,x,y+h,z,.054)
    const origin=g.localToWorld(new T.Vector3(x,y+h-.072,z))
    poles.push({origin,c,size:x ? .78 : 1})
  }
  return poles
}

// All three pennants share a single mesh. Only the cloth vertices move.
function pennants(scene,poles){
  const vertices=[],colors=[],indices=[],points=[]
  for(const {origin,c,size} of poles){
    const tint=new T.Color(c)
    const start=points.length
    for(let j=0;j<=7;j++){
      const u=j/7
      for(const edge of [0,1]){
        const x=origin.x+size*.525*u
        const y=origin.y-size*.293*(u*.5+(1-u)*edge)
        const z=origin.z-size*.074*u
        vertices.push(x,y,z)
        points.push({y,z,u})
        colors.push(...tint.toArray())
      }
      if(j>0){
        const k=start+(j-1)*2
        indices.push(k,k+1,k+2,k+2,k+1,k+3)
      }
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3).setUsage(T.DynamicDrawUsage))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  const flags=mesh(scene,geo,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide}))
  const pos=geo.attributes.position
  return t=>{
    for(let i=0;i<points.length;i++){
      const {y,z,u}=points[i],phase=3.5*t-5*u+z
      pos.setY(i,y+.057*sin(phase)*u)
      pos.setZ(i,z+.089*cos(phase)*u)
    }
    pos.needsUpdate=true
  }
}
function pail(root,x,z,c,rim){
  const g=group(root,x,ground,z)
  cyl(g,c,0,.249,0,.311,.236,.49,18)
  cyl(g,rim,0,.061,0,.248,.249,.064,18)
  ring(g,rim,0,.482,0,.309,.039).rotation.x=PI/2
  const handle=ring(g,rim,0,.412,0,.346,.026,PI)
  handle.rotation.x=-.48
  for(const side of [-1,1]){
    bead(g,rim,side*.323,.41,0,.068)
    bead(g,white,side*.367,.41,0,.036)
  }
  // A contrasting paw badge on the front of each bucket.
  const badge=group(g,0,.257,.263)
  badge.rotation.x=.172
  bead(badge,white,0,-.041,0,.077,.054,.023)
  for(let i=-1;i<=1;i++)bead(badge,white,.069*i,.056-.028*Math.abs(i),0,.034,.043,.02)
  return g
}

function toys(root){
  const left=pail(root,10.47,6.36,coral,lemon)
  left.rotation.y=.32
  ball(left,sunny,0,.485,0,.293,.124,.293,12)
  const spade=group(left,-.032,.53,.014)
  spade.rotation.z=.31
  box(spade,blue,0,.061,0,.169,.227,.05,.021)
  cyl(spade,jade,0,.331,0,.032,.034,.433,8)
  ring(spade,lemon,0,.586,0,.109,.031)
  box(spade,lemon,0,.684,0,.199,.045,.064,.022)
  const right=pail(root,13.37,5.84,jade,cream)
  right.scale.setScalar(.78)
  right.rotation.y=-.29
  cyl(right,blue,0,.494,0,.272,.272,.017,20)
  cyl(right,0x175e97,0,.508,0,.231,.231,.015,20)
  const scoop=group(root,13.75,ground+.066,5.617)
  scoop.rotation.y=-1.13
  box(scoop,pink,0,.023,.255,.296,.057,.304,.028)
  for(const s of [-1,1])box(scoop,coral,.123*s,.075,.255,.039,.116,.288,.018)
  stick(scoop,lemon,[0,.032,.122],[0,.035,-.253],.028,.031)
  ring(scoop,coral,0,.04,-.35,.093,.029).rotation.x=PI/2
}

function picnic(root){
  // The east headland lawn now covers the old picnic spot; the blanket moved
  // north onto the still-continuous beach, clear of every clam hole.
  const g=group(root,15.0,ground,5.6)
  g.rotation.y=.545
  parasol(g,.313,-.286,2.014,1.173,0xffa312)
  const rug=group(g,-.355,.019,.185)
  rug.rotation.y=-.117
  const palette=[jade,0x61dece,white,white,0x61dece,jade]
  for(let i=0;i<12;i++){
    box(rug,palette[i%6],0,0,(i-5.5)*.133,.944,.032,.135)
  }
  for(const sign of [-1,1]){
    box(rug,blue,0,.019,.726*sign,.944,.012,.042)
    for(let i=0;i<12;i++)box(rug,white,(i-5.5)*.078,.004,.836*sign,.035,.026,.094)
  }
  // A ribboned straw sunhat and a pair of little sandals.
  const hat=group(rug,0,.039,-.316)
  cyl(hat,0xffc862,0,.026,0,.402,.386,.056,24)
  cyl(hat,cream,0,.157,0,.186,.243,.24,18)
  cyl(hat,pink,0,.114,0,.224,.241,.082,18)
  ball(hat,cream,0,.266,0,.188,.054,.188,14)
  for(let i=0;i<5;i++)bead(hat,white,.055*cos(i*TAU/5),.146+.055*sin(i*TAU/5),.229,.04)
  bead(hat,lemon,0,.146,.264,.041)
  for(const side of [-1,1]){
    const shoe=group(g,.477+.121*side,.029,.433)
    shoe.rotation.y=-.37
    ball(shoe,coral,0,0,0,.112,.029,.241,10)
    for(const d of [-1,1])stick(shoe,white,[0,.081,.121],[d*.09,.024,-.068],.018)
    bead(shoe,lemon,0,.082,.114,.044)
  }
}

function crabModel(animated){
  const actor=group(),body=group(),arms=[]
  ball(body,coral,0,.221,0,.315,.212,.244,12)
  ball(body,blush,0,.176,.135,.236,.123,.138,10)
  for(const s of [-1,1]){
    for(let j=0;j<3;j++){
      const tip=[s*(.406-j*.021),.031,-.19+.184*j]
      const mid=[s*(.334-j*.016),.129,-.145+.139*j]
      stick(body,coral,[s*.165,.19,0],mid,.041)
      stick(body,red,mid,tip,.045,.026)
    }
    const arm=group()
    stick(arm,red,[0,0,0],[s*.171,.071,.021],.048)
    bead(arm,coral,.215*s,.132,.031,.131,.119,.113)
    bead(arm,coral,.28*s,.205,.034,.072,.126,.079).rotation.z=.19*s
    bead(arm,coral,.128*s,.216,.034,.051,.095,.062).rotation.z=.356*s
    const pincer=animated ? batch(arm) : arm
    pincer.position.set(s*.241,.222,.008)
    actor.add(pincer)
    arms.push(pincer)
    stick(body,red,[s*.098,.305,.044],[s*.132,.458,.079],.034)
    ball(body,white,s*.132,.458,.109,.113,.124,.102,10)
    bead(body,ink,s*.132,.482,.184,.061,.074,.054)
    bead(body,white,s*.132-.017,.504,.229,.021)
    bead(body,pink,s*.177,.266,.204,.047,.029,.035)
  }
  const smile=ring(body,ink,0,.288,.243,.054,.013,PI)
  smile.rotation.z=PI
  actor.add(animated ? batch(body) : body)
  return {actor,arms}
}

function littleCrab(scene){
  const {actor,arms}=crabModel(true)
  scene.add(actor)
  return t=>{
    const w=sin(t*1.03)
    actor.position.set(14.0+.344*w,ground+.017+.03*Math.abs(sin(5*t)),4.84-.135*w)
    actor.rotation.y=-.22+.18*cos(t)
    actor.rotation.z=.057*sin(5*t)
    arms[0].rotation.z=-.15-.29*cos(4*t)
    arms[1].rotation.z=.24+.33*sin(4*t)
  }
}

export function buildBeach(scene){
  const still=group()
  palm(scene,9.72,3.52,.798,-.327)
  palm(scene,16.16,.64,.873,.28)
  const poles=fort(still)
  toys(still)
  picnic(still)
  fanShell(still,13.92,4.48,-.212,1.19,0xfb7186)
  fanShell(still,8.274,5.871,.39,1.12,0xd88ee4)
  fanShell(still,15.94,4.79,-.352,.814,0xf75c48)
  starfish(still,12.83,6.33,.95,0xfc7045)
  starfish(still,7.91,7.32,1.087,coral)
  starfish(still,14.414,4.118,.83,pink)
  // Relocated from the old (now grassy) connector: starfish + blue fan shell
  // sit on the new sand ring north of the bank, and two small finds keep the
  // east cape apron feeling like beach.
  starfish(still,17.3,5.5,.767,0xff8b32)
  fanShell(still,18.32,8.84,-.438,1.036,0xf9967a)
  fanShell(still,20.9,6.1,.127,.787,0x6abdf6)
  starfish(still,12.3,11.294,.746,0xf98439)
  starfish(still,18.233,6.176,.918,0xff7c9d)
  starfish(still,20.173,7.432,.861,0xcc85e3)
  fanShell(still,27.05,1.66,.35,.82,0x6abdf6)
  starfish(still,26.55,2.35,.7,0xff7c9d)
  const rng=randomSequence(808)
  const grain=new T.CircleGeometry(1,7)
  // The scallop range now follows the whole sand crescent, including the new
  // east headland apron (the shore filter keeps grains on dry sand only).
  for(let i=0;i<1000;i++){
    const x=6.872+rng()*22.6, z=-2.2+rng()*14.6
    const inland=shore(x,z)
    if(inland<.307 || coastLimit(x,z)-inland<.142)continue
    if(clamSpots.some(([cx,cz])=>(cx-x)**2+(cz-z)**2<.516))continue
    const r=.011+.039*rng()
    const dot=mesh(still,grain,i%3 ? 0xefac56 : 0xffefcc,x,ground+.006,z)
    dot.rotation.x=-PI/2
    dot.scale.set(r,r*.694,1)
    if(i%12===1){
      bead(still,0xe9a850,x+.07,ground+.014,z+.017,.068,.024,.043)
      bead(still,top,x-.066,ground+.021,z+.065,.042,.026,.041)
    }
  }
  scene.add(batch(still))
  const breeze=pennants(scene,poles)
  const crab=littleCrab(scene)
  let game
  function updateBeach(t,digging=null){
    breeze(t)
    crab(t)
    if(digging && !game)game=diggingSite(scene)
    if(game)game(t,digging)
  }
  updateBeach(0)
  return updateBeach
}

// Profile of a shallow pit. The interior is shaded by the lip of damp sand.
function hollow(index,rng){
  const pit=group()
  const rings=[
    [.605,.004,0xe5a557],[.54,.042,0xeaab56],[.443,.112,0xffd780],
    [.398,.123,0xffe59e],[.357,.103,0xf7bd65],[.312,.052,0xc67b3c],
    [.256,.036,0x9b5429],[.181,.026,0x71392c],[0,.022,0x61302b]
  ]
  const pos=[],colors=[],indices=[],n=24
  rings.forEach(([r,h,c],j)=>{
    const color=new T.Color(c)
    for(let i=0;i<n;i++){
      const a=TAU*i/n
      const jitter=1+.042*sin(4*a+index)+.029*cos(7*a+index)
      pos.push(sin(a)*jitter*r,h*(1+.062*cos(3*a+index)),cos(a)*jitter*r*.96)
      colors.push(...color.toArray())
      if(j){
        const u=(j-1)*n+i, v=(j-1)*n+(i+1)%n
        indices.push(u,v,u+n,v,v+n,u+n)
      }
    }
  })
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  mesh(pit,geo,0xffffff)
  for(let i=0;i<17;i++){
    const angle=TAU*i/17, d=.463+.224*rng()
    const radius=.027+rng()*.062
    bead(pit,i%4===0 ? top : i%3 ? sand : wet,d*cos(angle),d<.525 ? .056 : .011,
      d*sin(angle),radius,radius*.64,radius*.93)
  }
  return batch(pit)
}

function littleClam(){
  const edge=0xe85e7e,tint=0xff9cab
  const g=group()
  // The fluted top valve tilts away to show the little pearl's face.
  const cap=group(g,0,.107,-.071)
  cap.rotation.x=-.34
  for(let i=-4;i<=4;i++){
    const a=i*.254, height=.742-.0171*i*i
    const r=group(cap)
    r.rotation.z=a
    const shade=i%2===0 ? edge : tint
    ball(r,shade,0,height*.486,0,.122,height*.549,.102,10)
    ball(r,shade,0,height*.913,0,.111,.104,.097,9)
    bead(r,0xfff2bc,0,height*.933,.077,.051,.054,.031)
    bead(r,white,0,height*.798,.102,.018,.037,.012)
  }
  const face=group(g,0,.396,.044)
  face.rotation.x=-.498
  ball(face,0xfff1ce,0,0,0,.319,.263,.258,18)
  for(const s of [-1,1]){
    ball(face,ink,s*.116,.016,.234,.052,.071,.036,11)
    bead(face,0xffffff,s*.116-.011,.041,.269,.019)
    bead(face,pink,s*.187,-.056,.203,.051,.031,.017).rotation.y=s*.485
  }
  const smile=ring(face,ink,0,-.033,.253,.048,.011,PI)
  smile.rotation.z=PI
  ball(g,edge,0,.161,.071,.417,.116,.335,14)
  for(let i=-3;i<=3;i++){
    const a=i*.384
    bead(g,i%2===0 ? tint : edge,.298*sin(a),.201,.211*cos(a)+.085,.109,.074,.11)
  }
  bead(g,white,0,.208,.378,.056,.046,.044)
  return batch(g)
}

function moonShell(){
  const g=group(),cap=group(g,0,.483,0)
  cap.rotation.x=-.733
  // Blue, ridged valves frame a golden crescent and a small white pearl.
  for(let j=-4;j<=4;j++){
    const rib=group(cap,0,-.227,0)
    rib.rotation.z=.277*j
    const h=.395-.008*j*j
    ball(rib,j%2 ? 0x68dbff : 0x378be3,0,h*.88,0,.131,h,.129,11)
    bead(rib,white,0,h*1.66,.085,.037)
  }
  ball(cap,0x196bcc,0,.062,.119,.33,.307,.075,17)
  const moon=new T.Shape()
  moon.moveTo(.113,.226)
  moon.bezierCurveTo(-.304,.389,-.386,-.25,.007,-.25)
  moon.quadraticCurveTo(.207,-.25,.249,-.062)
  moon.bezierCurveTo(-.014,-.179,-.141,.147,.113,.226)
  const crescent=new T.ExtrudeGeometry(moon,{depth:.023,bevelThickness:.015,bevelSize:.016,bevelSegments:2,curveSegments:10})
  mesh(cap,crescent,0xffd64d,0,.067,.189)
  bead(cap,0xffea91,.112,.144,.211,.052)
  ball(cap,0x1869c4,0,-.257,.081,.437,.156,.169,15)
  for(let i=-3;i<=3;i++)bead(cap,0x58def6,.113*i,-.334+.013*i*i,.142,.079,.079,.109)
  ball(cap,0xffeeee,0,-.258,.245,.128,.128,.128,14)
  bead(cap,0xffffff,-.045,-.209,.338,.044)
  return batch(g)
}

function razorClam(king){
  const g=group(),body=group(g,0,king ? .602 : .536,0)
  body.rotation.set(-.608,0,king ? .127 : -.173)
  const edge=king ? 0xd06a13 : 0x138e87,mid=king ? 0xffaf1f : 0x40c3ae
  const light=king ? 0xffdf67 : 0x94f7d6
  const r=king ? .268 : .226
  // Two tall curved shells, with a pale tip and fluted ridges.
  ball(body,white,0,-.313,0,r*.729,.219,r*.635,11)
  cyl(body,edge,0,-.066,0,r,r*.932,.722,15)
  for(let j=-3;j<=3;j++){
    const a=.478*j
    const h=.36+.017*Math.abs(j)
    const stripe=group(body,0,-.092,0)
    stripe.rotation.y=a
    ball(stripe,j%2 ? mid : light,0,0,r*.849,.086,h,.062,10)
  }
  for(const y of [-.415,.237]){
    ring(body,light,0,y,0,r*.936,.032).rotation.x=PI/2
  }
  ball(body,white,0,.221,0,r*.886,.158,.166,14)
  const face=group(body,0,-.02,r)
  for(const s of [-1,1]){
    ball(face,ink,s*.093,.017,.016,.042,.061,.042,10)
    bead(face,white,s*.093-.011,.036,.055,.014)
    bead(face,blush,s*.151,-.05,-.027,.041,.028,.029).rotation.y=.61*s
  }
  ring(face,ink,0,-.023,.042,.042,.012,PI).rotation.z=PI
  if(!king){
    for(const s of [-1,1]){
      const feeler=group(body,.078*s,.322,0)
      feeler.rotation.z=-.226*s
      ball(feeler,white,0,.087,0,.073,.13,.077,10)
      bead(feeler,blush,0,.207,0,.051,.023,.053)
    }
  }else{
    const crown=group(body,0,.341,.012)
    ring(crown,lemon,0,.017,0,.201,.038).rotation.x=PI/2
    cyl(crown,0xffb821,0,.06,0,.21,.185,.094,12)
    for(let j=0;j<5;j++){
      const point=group(crown)
      point.rotation.y=TAU*j/5
      stick(point,0xffca32,[0,.091,.153],[0,.265,.242],.11,.018)
      bead(point,lemon,0,.265,.242,.04)
    }
    bead(crown,red,0,.074,.22,.053,.066,.042)
  }
  return batch(g)
}

function octopus(){
  const g=group(),cap=group(g,0,.487,0)
  cap.rotation.x=-.615
  for(let j=0;j<8;j++){
    const arm=group(g,0,.153,0)
    arm.rotation.y=TAU*j/8+.393
    bead(arm,0x8537bc,0,-.01,.279,.139,.107,.224)
    bead(arm,0xa961db,0,.031,.386,.13,.124,.154)
    bead(arm,0xffafe3,0,.018,.513,.066,.043,.036)
  }
  ball(cap,0xbb75ea,0,0,0,.406,.42,.38,18)
  for(const s of [-1,1]){
    ball(cap,ink,.153*s,-.038,.338,.048,.073,.041,10)
    bead(cap,white,.153*s-.011,-.013,.377,.017)
    bead(cap,0xffafc0,s*.235,-.111,.286,.055,.034,.034)
  }
  for(const [x,y,r] of [[-.171,.223,.064],[-.079,.272,.038],[.168,.26,.048]]){
    bead(cap,0xffadea,x,y,.38*Math.sqrt(1-(x*x+y*y)/.17),r,r,.026)
  }
  ball(cap,0xff95ca,0,-.124,.358,.109,.103,.09,11)
  bead(cap,ink,0,-.124,.438,.062,.067,.018)
  ring(cap,0xff95ca,0,-.124,.441,.074,.025)
  return batch(g)
}

function catchModel(id){
  switch(id){
    case 'crab':{
      const {actor}=crabModel(false)
      const pivot=group()
      actor.rotation.x=-.442
      actor.position.set(0,.122,.092)
      pivot.add(actor)
      return batch(pivot)
    }
    case 'moonShell':return moonShell()
    case 'razor':return razorClam(false)
    case 'kingRazor':return razorClam(true)
    case 'octopus':return octopus()
    case 'clam':return littleClam()
  }
}

function airBubble(){
  const g=group()
  ball(g,0x27bddd,0,0,0,.088,.087,.087,11)
  ball(g,0x86f3ff,0,.011,.012,.073,.076,.076,11)
  bead(g,0xffffff,-.031,.062,.047,.026)
  const bubble=batch(g)
  bubble.castShadow=false
  return bubble
}

// A tap scatters the loose sand on ballistic arcs, all in a single draw call.
function flyingSand(root){
  const matrix=new T.Object3D(), rng=randomSequence(410)
  const spray=new T.InstancedMesh(new T.SphereGeometry(1,7,5),new T.MeshStandardMaterial({roughness:.9}),16)
  spray.frustumCulled=false
  spray.instanceMatrix.setUsage(T.DynamicDrawUsage)
  root.add(spray)
  const grains=[]
  for(let i=0;i<spray.count;i++){
    const a=i*TAU/spray.count
    grains.push([cos(a),sin(a),.457+.657*rng(),.337+rng()*.462,.041+rng()*.055,.368+rng()*.21])
    spray.setColorAt(i,new T.Color(i%3 ? sand : i%2 ? ochre : top))
  }
  return (last,since)=>{
    const spot=clamSpots[last]
    spray.visible=!!spot&&since>=0&&since<.578
    if(!spray.visible)return
    spray.position.set(spot[0],ground,spot[1])
    for(let i=0;i<grains.length;i++){
      const [x,z,d,h,r,duration]=grains[i]
      const u=Math.min(1,since/duration), span=.166+u*d
      matrix.position.set(x*span,.124*(1-u)+4*h*u*(1-u),z*span)
      matrix.scale.setScalar(r*Math.min(1,4*(1-u)))
      matrix.updateMatrix()
      spray.setMatrixAt(i,matrix.matrix)
    }
    spray.instanceMatrix.needsUpdate=true
  }
}

function diggingSite(scene){
  const root=group(scene),rng=randomSequence(188)
  root.name='clam-digging'
  const pits=clamSpots.map(([x,z],index)=>{
    const pit=hollow(index,rng)
    pit.position.set(x,ground,z)
    root.add(pit)
    return {pit,prize:null}
  })
  // Lazy, shared geometry, even when two or three pits yield the same find.
  const models=new Map()
  function reveal(slot,id){
    if(!models.has(id))models.set(id,catchModel(id))
    const model=models.get(id)
    if(!slot.prize){
      slot.prize=model.clone()
      root.add(slot.prize)
    }else{
      slot.prize.geometry=model.geometry
      slot.prize.material=model.material
    }
    slot.prize.name=id
    return slot.prize
  }
  const burst=flyingSand(root)
  const focus=group(root), bubble=airBubble()
  const drops=[bubble,bubble.clone(),bubble.clone()]
  focus.add(...drops)

  return (t,state)=>{
    root.visible=!!state
    if(!state)return
    const {open,finds,target,taps,needed,last,since}=state
    const active=open.length<clamGoal&&!open.includes(target)
    focus.visible=active
    if(active){
      const [x,z]=clamSpots[target]
      focus.position.set(x,ground,z)
      drops.forEach((drop,i)=>{
        const u=(t*.843+i/3)%1
        drop.position.set(.116*(i-1)+.06*cos(u*6+i),.102+.558*u,-.071*u)
        drop.scale.setScalar((.705+.185*i)*Math.min(1,7*u,6-6*u))
      })
    }

    pits.forEach((slot,i)=>{
      const index=open.indexOf(i),id=finds[index]
      const depth=index>=0 ? 1 : i===target ? taps/needed : 0
      const bumped=i===last&&since<.26 ? sin(PI*since/.26) : 0
      const spread=.875+.414*depth+.058*bumped
      slot.pit.scale.set(spread,.74+1.09*depth+.25*bumped,spread)
      if(!id){
        if(slot.prize)slot.prize.visible=false
        return
      }
      const prize=slot.prize?.name===id ? slot.prize : reveal(slot,id)
      prize.visible=true
      const u=last===i ? Math.min(1,since/.514) : 1
      const rise=1-(1-u)**3, lifted=4*u*(1-u)
      const y=.099*rise+.348*lifted+.017*sin(3.1*t+i)
      const [x,z]=clamSpots[i]
      prize.position.set(x,ground+y,z+.14*(1-rise))
      prize.scale.setScalar(rise+.091*lifted)
      prize.rotation.z=.064*sin(t*3.543+i)+.145*lifted
      prize.rotation.y=.151*cos(t*2.035+i)
    })
    burst(last,since)
  }
}
