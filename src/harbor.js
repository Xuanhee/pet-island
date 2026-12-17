import * as T from 'three'
import { group, mesh, ball, box, stick, cyl, batch, randomSequence, TAU } from './shapes.js'
import {westBridge,shipyard,lighthouseSite,seaNight} from './terrain.js'

const timber=0xaa5d36, bark=0x774128, rope=0xffd790
const coral=0xf44a34, milk=0xfff4d5, sun=0xffc226, brass=0xe98b20
const ink=0x264058, teal=0x146981, mint=0x26bfbd, ocean=0x268cbc
const pi=Math.PI, sides=[-1,1]

function hoop(g,c,x,y,z,r,d,flat=false,segments=22,arc=TAU) {
  const o=mesh(g,new T.TorusGeometry(r,d,6,segments,arc),c,x,y,z)
  if(flat) o.rotation.x=-pi/2
  return o
}
function twine(g,c,points,r=.034,n=10) {
  const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
  return mesh(g,new T.TubeGeometry(curve,n,r,5),c)
}
function lifeRing(g,x,y,z,r) {
  const ring=group(g,x,y,z)
  hoop(ring,coral,0,0,0,r,r*.28)
  for(let k=0;k<4;k++){
    const band=hoop(ring,milk,0,0,0,r,r*.308,false,4,.44)
    band.rotation.z=k*pi/2-.22
  }
  return ring
}
function barrel(g,x,y,z) {
  const b=group(g,x,y,z)
  const staves=[[.324,0],[.376,.19],[.39,.42],[.377,.646],[.333,.811]]
  mesh(b,new T.LatheGeometry(staves.map(([r,h])=>new T.Vector2(r,h)),16),0xc87839)
  for(let i=0;i<12;i++){
    const a=i*TAU/12
    twine(b,i%2===1 ? 0xe79b55:timber,staves.map(([r,h])=>[r*Math.cos(a),h,r*Math.sin(a)]),.009,5)
  }
  for(const [r,h] of [[.356,.091],[.397,.409],[.366,.729]])cyl(b,teal,0,h,0,r,r,.071,16)
  cyl(b,0xf2b065,0,.811,0,.327,.327,.038,16)
  hoop(b,bark,0,.827,0,.321,.024,true,16)
  for(let j=0;j<3;j++)hoop(b,rope,0,.858,.01,.229-.056*j,.027,true,16)
  twine(b,rope,[[.08,.858,.225],[.23,.83,.248],[.32,.739,.235],[.333,.53,.235]],.024)
}
function marker(g,x,z,open) {
  const sign=group(g,x,0,z)
  sign.rotation.y=pi/2+.201
  cyl(sign,bark,0,1,0,.082,.105,1.49)
  box(sign,bark,0,1.566,0,1.08,1,.178,.113)
  box(sign,open?teal:0xd28644,0,1.57,.065,.987,.896,.144,.092)
  for(const s of sides)for(const j of sides)
    ball(sign,rope,s*.392,1.57+j*.343,.141,.04,.04,.022,7)
  if(open){
    const arrow=new T.Shape()
    arrow.moveTo(-.349,0);arrow.lineTo(-.04,.251);arrow.lineTo(-.04,.096)
    arrow.lineTo(.316,.096);arrow.lineTo(.316,-.096);arrow.lineTo(-.04,-.096)
    arrow.lineTo(-.04,-.251);arrow.closePath()
    mesh(sign,new T.ExtrudeGeometry(arrow,{depth:.036,bevelSize:.026,bevelThickness:.022,bevelSegments:2}),0xffeb65,0,1.571,.144)
    return
  }
  hoop(sign,milk,0,1.646,.168,.165,.055,false,15,pi)
  for(const s of sides)cyl(sign,milk,.165*s,1.609,.168,.055,.055,.096,8)
  box(sign,brass,0,1.487,.173,.536,.357,.112,.067)
  box(sign,sun,0,1.502,.224,.531,.338,.064,.061)
  ball(sign,bark,0,1.527,.256,.062,.062,.017,10)
  cyl(sign,bark,0,1.459,.255,.026,.042,.095,8)
}
function lantern(g,x,y,z) {
  cyl(g,teal,x,y+.061,z,.103,.127,.079,10)
  ball(g,0xffda62,x,y+.21,z,.134,.167,.134,10)
  cyl(g,teal,x,y+.355,z,.059,.151,.096,12)
  ball(g,brass,x,y+.423,z,.041)
}

// Only the outer rails are occupied. The centre and landing area stay open for visitors.
function jetty(isBridge) {
  const g=group(), rnd=randomSequence(isBridge?16:11)
  const x=isBridge?0:-11, from=isBridge?westBridge.from:2.3, to=isBridge?westBridge.to:8.6
  const length=to-from, count=isBridge?32:13
  const woods=isBridge?[0xbf7542,0xce864e,0xd78d4e,0xc17d47]:[0xe59448,0xf0ae64,0xe9a454,0xe99b55]
  for(const s of sides)box(g,bark,x+s*1.189,-.16,from+length/2,.22,.239,length-.04)
  for(let i=0;i<count;i++) {
    const z=from+(i+.5)*length/count
    const plank=group(g,x+.012*rnd(),.006,z)
    plank.rotation.y=(rnd()-.5)*.009
    box(plank,woods[Math.floor(rnd()*4)],0,0,0,3.161+.067*rnd(),.188,length/count-.017,.031)
    for(const s of sides){
      cyl(plank,0x93522e,s*1.12,.097,.03-.06*rnd(),.038,.046,.012,7)
      if(rnd()<.63){
        const w=.16+rnd()*.51
        ball(plank,0xf4b674,s*(.4+rnd()*.53),.094,.154-rnd()*.309,w,.005,.014,6)
      }
    }
  }
  const slots=isBridge?9:4
  for(const s of sides){
    const u=x+s*1.491
    for(let i=0;i<=slots;i++){
      const z=from+.195+i*(length-.39)/slots
      const top=isBridge ? .994 : (i===slots ? .511 : .704)
      cyl(g,bark,u,(top-.58)/2,z,.119,.133,top+.58,11)
      cyl(g,0xc2733b,u,top-.266,z,.127,.125,.54,11)
      cyl(g,0xf0b673,u,top+.013,z,.13,.13,.025,11)
      cyl(g,isBridge?teal:coral,u,top-.111,z,.136,.136,.118,11)
      for(const h of [.205,.254])cyl(g,rope,u,top-h,z,.14,.14,.037,11)
      if(isBridge && i<slots && i%3===0)lantern(g,u,top,z)
      if(i && (isBridge || i<slots)){
        const gap=(length-.39)/slots
        const h=top-.203
        twine(g,rope,[[u,h,z-gap],[u+s*.024,h-.222,z-.5*gap],[u,h,z]],.036,10)
        if(isBridge)twine(g,0xe4ad68,[[u,h-.302,z-gap],[u,h-.452,z-.5*gap],[u,h-.302,z]],.023,8)
      }
    }
  }
  if(isBridge){
    g.position.set(westBridge.x,0,westBridge.z)
    g.rotation.y=-pi/2
    lifeRing(g,1.59,.784,.801,.266).rotation.y=pi/2

  } else {
    barrel(g,-12.073,.101,3.031)
    const ring=lifeRing(g,-12.154,.416,3.46,.25)
    ring.rotation.set(-.29,.155,.163)


    const bucket=group(g,-9.906,.102,4.052)
    cyl(bucket,ocean,0,.197,0,.215,.156,.394,14)
    cyl(bucket,teal,0,.393,0,.211,.211,.02,14)
    hoop(bucket,milk,0,.399,0,.212,.023,true,14)
    hoop(bucket,teal,0,.37,0,.211,.017,false,14,pi)
    stick(bucket,timber,[0,.06,0],[.357,1.64,-.34],.042,.022)
    twine(bucket,milk,[[.357,1.64,-.34],[.508,1.232,-.306],[.53,.762,-.271]],.009)
    ball(bucket,coral,.53,.744,-.271,.062,.095,.062)
    cyl(bucket,milk,.53,.752,-.271,.064,.064,.048)
    twine(g,rope,[[-9.509,.28,6.96],[-9.27,.033,6.75],[-8.91,.159,6.57]],.027)
  }
  return batch(g)
}

function bridgeSigns(scene) {
  const closed=group(),open=group(),guide=group(scene,westBridge.x,0,westBridge.z)
  for(const g of [closed,open]){
    g.position.copy(guide.position)
    g.rotation.y=-pi/2
    marker(g,-1.37,4.85,g===open)
  }
  const lock=batch(closed),sign=batch(open)
  scene.add(lock,sign)
  // Two flights of luminous chevrons follow the centre of the existing deck.
  const chevron=new T.Shape()
  chevron.moveTo(-.31,0);chevron.lineTo(.017,.518);chevron.lineTo(.293,.518)
  chevron.lineTo(-.026,0);chevron.lineTo(.293,-.518);chevron.lineTo(.017,-.518)
  chevron.closePath()
  const arrows=new T.InstancedMesh(
    new T.ExtrudeGeometry(chevron,{depth:.032,bevelSegments:2,bevelSize:.024,bevelThickness:.016}),
    new T.MeshBasicMaterial(),6
  )
  const flare=new T.Shape()
  flare.moveTo(0,1)
  for(let j=1;j<8;j++){
    const a=j*pi/4,r=j%2?.236:1
    flare.lineTo(Math.sin(a)*r,Math.cos(a)*r)
  }
  flare.closePath()
  const glints=new T.InstancedMesh(new T.ShapeGeometry(flare),new T.MeshBasicMaterial({color:0xfffb98}),24)
  for(const o of [arrows,glints]){
    o.instanceMatrix.setUsage(T.DynamicDrawUsage)
    o.boundingSphere=new T.Sphere(new T.Vector3(-9.5,.83,0),6.16)
    guide.add(o)
  }
  const hue=new T.Color(),seed=new T.Object3D()
  return (t,enabled)=>{
    lock.visible=!enabled
    sign.visible=guide.visible=enabled
    if(!enabled)return
    for(let i=0;i<6;i++){
      const pulse=.5+.5*Math.cos(t*4.46-i*1.231)
      seed.rotation.set(-pi/2,0,0)
      seed.position.set(-7.497-.921*i-(i>=3?1.216:0),.143+.063*pulse,0)
      seed.scale.setScalar(.862+.181*pulse)
      seed.updateMatrix()
      arrows.setMatrixAt(i,seed.matrix)
      arrows.setColorAt(i,hue.setRGB(.626+pulse*.374,.782+pulse*.218,.209+pulse*.579))
    }
    for(let i=0;i<glints.count;i++){
      const a=i*2.381
      const pulse=.5+.5*Math.sin(a+3.652*t)
      const r=.036+.126*pulse*pulse
      const near=i<4
      seed.position.set(near?-4.85+.627*Math.sin(a):-(7.1+(i*.346+t*.903)%7.384),
        near?1.682+.589*Math.cos(a):.247+pulse*.729,near?-1.118:(i%2?1:-1)*(.767+.211*Math.sin(a)))
      seed.rotation.set(-.634,0,.132*Math.sin(a+t))
      seed.scale.set(.774*r,r,1)
      seed.updateMatrix()
      glints.setMatrixAt(i,seed.matrix)
    }
    glints.instanceMatrix.needsUpdate=true
    arrows.instanceMatrix.needsUpdate=arrows.instanceColor.needsUpdate=true
  }
}

function boatyard() {
  const g=group(),rnd=randomSequence(114)
  const {left,right,entry,start,back,front}=shipyard
  const boards=[0xd78342,0xdd8c4d,0xf3ae68,0xe99c58,0xea9650]
  function deck(x,w,from,to,rows) {
    const depth=(to-from)/rows
    box(g,bark,x,-.13,(from+to)/2,w-.06,.215,to-from-.04,.044)
    for(let i=0;i<rows;i++){
      const z=from+depth*(i+.5)
      box(g,boards[Math.floor(rnd()*boards.length)],x,.01,z,w,.18,depth-.016,.033)
      for(const s of sides){
        cyl(g,bark,x+s*(w*.5-.31),.101,z,.043,.049,.012,7)
        // Two uneven strands of heartwood, sometimes circling a knot.
        const u=x+s*w*(.14+rnd()*.12)
        for(const j of sides)ball(g,j===1?0xffc37b:0xc6743b,u,.1,z+j*.103,w*(.058+rnd()*.112),.004,.014,7)
        if(rnd()<.43){
          ball(g,0xffbd75,u,.101,z,.212,.005,.063,9)
          ball(g,0xb86737,u,.104,z,.128,.005,.043,8)
        }
      }
    }
  }
  deck(entry,3.16,start,back,7)
  deck((left+right)/2,right-left,back,front,11)

  // Two open sections in the rope fence lead to the shore and the moored ship.
  const a=left+.145,b=right-.145,c=back+.145,d=front-.145
  const l=entry-1.44,r=entry+1.44
  function rail(points) {
    let prev
    for(const [x,z,lamp] of points) {
      const h=lamp?1.01:.83
      cyl(g,bark,x,(h-.59)*.5,z,.145,.169,h+.59,12)
      cyl(g,timber,x,h-.331,z,.15,.15,.647,12)
      cyl(g,teal,x,h-.081,z,.164,.163,.145,12)
      cyl(g,0xf4b564,x,h+.016,z,.164,.164,.047,12)
      for(const drop of [.211,.258,.305])cyl(g,rope,x,h-drop,z,.162,.162,.042,12)
      if(lamp)lantern(g,x,h+.022,z)
      const here=[x,h-.25,z]
      if(prev){
        const mid=[(prev[0]+x)/2,(h-.25+prev[1])/2-.18,(prev[2]+z)/2]
        twine(g,rope,[prev,mid,here],.046,8)
        stick(g,teal,[prev[0],.215,prev[2]],[x,.215,z],.048)
      }
      prev=here
    }
  }
  rail([[a,3.97],[a,c,1],[l,c],[l,1],[l,start+.15,1]])
  rail([[r,start+.15,1],[r,1],[r,c],[b,c],[b,3.97],[b,5.46],[b,d,1],
    [b-1.87,d],[a+1.87,d],[a,d],[a,5.91]])
  // Brass-capped cleats flank the boarding gap. A barrel carries spare line.
  for(const z of [4.31,5.57]){
    box(g,ink,a,.15,z,.213,.088,.36,.03)
    cyl(g,teal,a,.229,z,.062,.079,.118)
    box(g,brass,a,.291,z,.116,.089,.441,.043)
  }
  barrel(g,-19.6,.101,3.02)


  lifeRing(g,b-1.87,.554,d+.197,.29)
  // A carved anchor badge and alternating signal flags on the seaward fascia.
  const badge=group(g,a+1.87,.53,d+.19)
  cyl(badge,brass,0,0,0,.384,.384,.11,18).rotation.x=pi/2
  cyl(badge,teal,0,0,.04,.334,.334,.097,18).rotation.x=pi/2
  hoop(badge,milk,0,.164,.108,.059,.024,false,12)
  stick(badge,milk,[0,.125,.108],[0,-.19,.108],.028)
  stick(badge,milk,[-.113,.04,.108],[.113,.04,.108],.022)
  twine(badge,milk,[[-.19,-.053,.108],[0,-.17,.108],[.19,-.053,.108]],.028)
  for(const u of [a,a+1.87,b-1.87]){
    for(let j=1;j<=3;j++){
      const flag=cyl(g,[mint,sun,coral][j-1],u+j*.467,.278+.05*Math.abs(j-2),d+.058,.14,.008,.217,3)
      flag.scale.z=.16
    }
  }
  return batch(g)
}

function lighthouse(scene) {
  const [x,z]=lighthouseSite
  const g=group(null,x,0,z),glass=group(g)
  g.rotation.y=.214
  cyl(g,0xc39467,0,.04,0,1.031,1.121,.139,22)
  cyl(g,milk,0,.172,0,1.001,1.057,.155,24)
  cyl(g,teal,0,.297,0,.969,.99,.154,24)
  cyl(g,milk,0,1.386,0,.621,.957,2.089,26)
  cyl(g,coral,0,1.554,0,.713,.811,.567,26)
  cyl(g,0xdb3b26,0,2.311,0,.662,.69,.078,26)
  // Rounded door, brass knob, and round windows.
  const door=group(g,0,.368,.89)
  door.rotation.x=-.161
  for(const [r,h,z,c] of [[.386,.548,0,timber],[.326,.538,.052,teal],[.284,.512,.084,mint]]) {
    box(door,c,0,h/2,z,r*2,h,.102)
    cyl(door,c,0,h,z,r,r,.103,22).rotation.x=pi/2
  }
  ball(door,sun,.18,.317,.165,.046)
  hoop(door,milk,0,.562,.152,.135,.026)
  cyl(door,teal,0,.562,.144,.136,.136,.014,18).rotation.x=pi/2
  box(g,0xf6ca82,0,.146,1.132,.923,.272,.375,.061)
  for(const a of [-1.103,1.103,0]) {
    const holder=group(g)
    holder.rotation.y=a
    const p=group(holder,0,a?1.091:2.071,a ? .833 : .679)
    p.rotation.x=-.153
    hoop(p,teal,0,0,0,.193,.046)
    const pane=cyl(p,0x50bed6,0,0,.006,.174,.174,.047,20)
    pane.rotation.x=pi/2
    glass.attach(pane)
    ball(p,0xedffff,-.037,.057,.042,.073,.026,.014).rotation.z=.68
  }
  // A little lantern room above a railed observation deck.
  cyl(g,teal,0,2.463,0,.889,.656,.16,24)
  cyl(g,milk,0,2.56,0,.894,.894,.087,24)
  hoop(g,teal,0,2.799,0,.821,.028,true,26)
  for(let i=0;i<14;i++){
    const a=i*TAU/14
    cyl(g,teal,.82*Math.cos(a),2.71,.82*Math.sin(a),.024,.024,.215,6)
  }
  cyl(g,teal,0,2.681,0,.549,.609,.163,20)
  cyl(glass,0xffcc47,0,3.012,0,.49,.49,.556,16)
  cyl(glass,0xffef92,0,3.018,0,.497,.497,.298,16)
  for(let i=0;i<8;i++){
    const a=(i+.5)*TAU/8
    cyl(g,teal,.501*Math.cos(a),3.027,.501*Math.sin(a),.041,.041,.597,7)
  }
  cyl(g,teal,0,3.31,0,.682,.569,.081,20)
  cyl(g,0xd33526,0,3.395,0,.711,.714,.109,23)
  const roof=[[.719,3.423],[.695,3.494],[.49,3.568],[.311,3.652],[.123,3.813],[0,3.891]]
  mesh(g,new T.LatheGeometry(roof.map(v=>new T.Vector2(...v)),24),coral)
  ball(g,sun,0,3.849,0,.117)
  cyl(g,teal,0,4.038,0,.024,.027,.442,8)
  ball(g,sun,0,4.281,0,.051)
  const flag=new T.Shape()
  flag.moveTo(0,4.222); flag.lineTo(.534,4.131); flag.lineTo(0,3.984); flag.closePath()
  mesh(g,new T.ExtrudeGeometry(flag,{depth:.034,bevelEnabled:false}),sun)
  const buoy=lifeRing(g,-.696,.548,.735,.221)
  buoy.rotation.y=-.716
  // Only the glass emits light. Keep the roof, railings and window frames
  // in the opaque tower batch so the lantern silhouette remains crisp.
  g.remove(glass)
  const tower=batch(g),windows=batch(glass)
  windows.material.emissive.set(0xffbd55)
  tower.add(windows)
  scene.add(tower)
  const size=48,pixels=new Uint8Array(size*size*4)
  for(let i=0;i<size*size;i++){
    const u=(i%size+.5)*2/size-1,v=(Math.floor(i/size)+.5)*2/size-1
    const strength=Math.max(0,1-Math.hypot(u,v))**2
    pixels.set([255,255,255,Math.round(255*strength)],i*4)
  }
  const halo=new T.DataTexture(pixels,size,size)
  halo.magFilter=halo.minFilter=T.LinearFilter
  halo.needsUpdate=true
  const glow=new T.Sprite(new T.SpriteMaterial({
    map:halo,color:0xffb851,blending:T.AdditiveBlending,depthWrite:false
  }))
  // Offset toward the camera just enough to clear the glass, keeping depth
  // testing on for passing characters and foreground scenery.
  glow.position.set(x,3.46,z+.61)
  glow.scale.set(4.15,3.67,1)
  scene.add(glow)
  function updateBeacon(t,night){
    const light=night*(.965+.035*Math.sin(t*1.28))
    windows.material.color.setRGB(1,1-.46*night,1-.94*night)
    windows.material.emissiveIntensity=.83*light
    glow.visible=night>0
    glow.material.opacity=.46*light
  }
  // Include the lantern glass but leave its much wider glow untappable.
  updateBeacon.hit=ray=>ray.intersectObject(tower,true).length>0
  return updateBeacon
}

function sailboat() {
  const g=group()
  // Curved hull, coaming, and warm timber seats.
  function hull(c,y0,y1,w0,w1) {
    const geo=new T.CylinderGeometry(w1,w0,y1-y0,24)
    const p=geo.attributes.position
    for(let i=0;i<p.count;i++){
      const x=p.getX(i)
      p.setXYZ(i,x,p.getY(i)+.099*x*x,p.getZ(i)*(.466-.077*x))
    }
    geo.computeVertexNormals()
    mesh(g,geo,c,0,(y0+y1)/2,0)
  }
  hull(0xd6352b,-.176,.169,.819,1.101)
  hull(milk,.167,.237,1.101,1.155)
  hull(ocean,.232,.462,1.155,1.226)
  hull(milk,.451,.515,1.237,1.236)
  hull(0xcc7a3e,.511,.526,1.065,1.065)
  for(const s of sides){
    box(g,0xf4b964,s*.457,.581,0,.235,.068,.877,.029)
    for(let i=0;i<2;i++) {
      ball(g,teal,s*(.586+i*.198),.393,.444-(s>0 ? .062 : .007),.074,.073,.026)
    }
  }
  lifeRing(g,-.236,.398,.586,.185)
  cyl(g,timber,.077,1.366,0,.031,.047,1.88,10)
  ball(g,sun,.077,2.333,0,.067)
  stick(g,timber,[-1.066,.763,0],[1.079,.763,0],.023)
  // Bowed sail panels meet at the same seams, even across coloured stripes.
  function panel(left,right,start,end,c) {
    const pos=[],indices=[]
    for(let j=0;j<=4;j++){
      const v=start+(end-start)*j/4
      for(let i=0;i<=7;i++){
        const u=i/7, k=j*8+i
        const x=(left+(right-left)*u)*(1-v)+.077*v
        pos.push(x,.802+1.297*v+.051*u*(1-u),.051+.175*(1-v)*Math.sin(u*pi)+.079*Math.sin(v*pi))
        if(i&&j)indices.push(k-9,k-8,k,k-9,k,k-1)
      }
    }
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    geo.setIndex(indices);geo.computeVertexNormals()
    mesh(g,geo,c)
  }
  panel(-1.021,.001,0,.109,coral)
  panel(-1.021,.001,.109,.219,milk)
  panel(-1.021,.001,.219,.329,coral)
  panel(-1.021,.001,.329,.984,milk)
  panel(.16,1.028,0,.753,sun)
  const pennant=new T.Shape()
  pennant.moveTo(.09,2.279);pennant.lineTo(-.454,2.201);pennant.lineTo(.09,2.064);pennant.closePath()
  mesh(g,new T.ExtrudeGeometry(pennant,{depth:.031,bevelEnabled:false}),coral)
  return batch(g)
}

function buoy() {
  const g=group()
  ball(g,coral,0,.066,0,.276,.258,.276,14)
  cyl(g,milk,0,.129,0,.258,.281,.102,16)
  cyl(g,teal,0,.31,0,.102,.111,.108,12)
  hoop(g,brass,0,.404,0,.064,.021,false,12)
  hoop(g,0xa3f4ed,0,.022,0,.395,.023,true,20,4.18)
  return batch(g)
}

// The mist is a single translucent mesh. Layers are stored far-to-near so soft
// edges overlap consistently, without a separate draw call per little cloud.
function cloudBank() {
  const rnd=randomSequence(1625)
  const pos=[],uv=[],params=[],indices=[]
  function puff(distance,y,z,w,h,opacity,drift=.22) {
    const phase=rnd()*TAU, first=pos.length/3
    // Slide each card towards the lens without rotating it with the bridge.
    const depth=distance>8.32?2.45:0
    for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
      pos.push(-distance+a*w,y+b*h*.806+depth*.592,z-b*h*.592+depth*.806)
      uv.push(a,b)
      params.push(phase,drift,opacity)
    }
    indices.push(first,first+1,first+2,first,first+2,first+3)
  }
  // Gradually cover the deck beyond the lock, leaving the arrival lane clear.
  for(let j=-2;j<=2;j++){
    const z=j*1.33,edge=Math.abs(j)===2
    if(edge)puff(7.99,.391,z,1.031,.739,.532)
    puff(12.648,.275,z,5.2,1.267,edge ? .53 : .978,.12)
    for(let k=0;k<6;k++) {
      const d=9.18+k*1.523+.32*(rnd()-.5)
      const h=.62+rnd()*.49
      puff(d,.21+rnd()*.39,z+.46*rnd(),1.183+.573*rnd(),h,edge ? .675 : .931,.14+.202*rnd())
    }
  }
  for(let i=0;i<19;i++){
    const d=8.326+8.233*rnd(), radius=.099+.167*rnd()
    puff(d,1.201+rnd()*.527,(rnd()-.5)*5.913,radius*.803,radius,-1,.109)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setAttribute('motion',new T.Float32BufferAttribute(params,3))
  g.setIndex(indices)
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    uniforms:{clock:{value:0}},
    vertexShader:`
      uniform float clock;
      attribute vec3 motion;
      varying vec2 p;
      varying float opacity;
      varying float pulse;
      void main(){
        p=uv;
        opacity=motion.z;
        pulse=.5+.5*sin(clock*1.753+motion.x);
        vec3 pt=position;
        pt.x+=motion.y*sin(clock*.39+motion.x);
        pt.y+=.091*cos(clock*.57+motion.x);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(pt,1.);
      }`,
    fragmentShader:`
      varying vec2 p;
      varying float opacity;
      varying float pulse;
      void main(){
        float r=length(p);
        if(r>1.) discard;
        if(opacity<0.){
          float star=2.7*sqrt(abs(p.x*p.y))+.76*r;
          float a=1.-smoothstep(.021,.977,star);
          gl_FragColor=vec4(vec3(1.,.684,.168),a*pulse*pulse);
        }else{
          float a=opacity*(1.-smoothstep(.46,1.,r));
          float t=smoothstep(-.88,.961,p.y-.119*p.x+.133*pulse);
          vec3 low=vec3(.319,.561,.94);
          vec3 high=vec3(1.,.995,.973);
          vec3 c=mix(low,high,t);
          c+=vec3(.091,.067,.058)*(1.-r);
          gl_FragColor=vec4(c,a);
        }
        #include <colorspace_fragment>
      }`
  })
  const clouds=new T.Mesh(g,material)
  clouds.position.set(westBridge.x,0,westBridge.z)
  clouds.renderOrder=2
  return clouds
}

export function buildHarbor(scene) {
  const boat=sailboat(), float=buoy(), fog=cloudBank(),signs=bridgeSigns(scene)
  const nightMix=seaNight(scene),beacon=lighthouse(scene)
  scene.add(jetty(false),jetty(true),boatyard(),boat,float,fog)
  function updateHarbor(t,fishing,open=false,night=0) {
    nightMix.value=T.MathUtils.clamp(night,0,1)
    beacon(t,nightMix.value)
    boat.position.set(-7.851,-.319+.037*Math.sin(t*1.832),6.93+.035*Math.cos(t*1.572))
    boat.rotation.set(.031*Math.cos(t*1.751),-.307+.018*Math.sin(t*.64),.037*Math.sin(t*1.411))
    float.position.set(-13.361+.04*Math.cos(t*1.058),-.302+.043*Math.sin(t*2.231),6.172)
    float.rotation.set(.135*Math.cos(t*1.933),t*.41,.152*Math.sin(t*1.608))
    fog.visible=!open
    fog.material.uniforms.clock.value=t
    signs(t,open)
  }
  updateHarbor(0)
  updateHarbor.hitLighthouse=beacon.hit
  return updateHarbor
}
