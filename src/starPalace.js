import * as T from 'three'
import {group,mesh,ball,box,cyl,stick,batch,TAU,randomSequence} from './shapes.js'
import {createPlayer,createPet} from './characters.js'

const {PI,sin,cos,atan2,hypot}=Math
const {clamp,smoothstep}=T.MathUtils
const sides=[-1,1],pitch=.59,up=sin(pitch),front=cos(pitch)
const gold=0xffb445,honey=0xffda77,cream=0xfff4c9,bark=0x6c3541
const marble=0xfffbff,lavender=0xb1b7ee
const pine=0x08545b,jade=0x0caa81,mint=0x69e498,night=0x132549
const flowers=[
  {x:-3.94,z:-1.67,colors:[0xf64281,0xff8aa9,0xffd5d8]},
  {x:0,z:-2.02,colors:[0xff8c12,0xffd023,0xfff5a7]},
  {x:3.94,z:-1.67,colors:[0x2868ed,0x43bcff,0xa0f6ff]}
]

function pipe(g,c,r,points,n=16){
  const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
  return mesh(g,new T.TubeGeometry(curve,n,r,7),c)
}
function ring(g,c,x,y,z,r,d){
  return mesh(g,new T.TorusGeometry(r,d,7,44),c,x,y,z)
}
function star(g,c,x,y,z,r,n=4){
  const s=new T.Shape()
  s.moveTo(0,1)
  for(let j=1;j<2*n;j++){
    const a=PI*j/n,w=j%2?(n===5?.49:.31):1
    s.lineTo(w*sin(a),w*cos(a))
  }
  s.closePath()
  const o=mesh(g,new T.ShapeGeometry(s),c,x,y,z)
  o.scale.setScalar(r)
  return o
}
function moon(g,c,x,y,z,r){
  const path=new T.Shape()
  path.moveTo(.34,.94)
  path.bezierCurveTo(-1.45,1.17,-1.34,-1.42,.43,-.9)
  path.quadraticCurveTo(.79,-.73,.96,-.28)
  path.bezierCurveTo(-.22,-.73,-.61,.68,.34,.94)
  mesh(g,new T.ShapeGeometry(path),c,x,y,z).scale.setScalar(r)
  star(g,c,x+.45*r,y+.36*r,z,r*.37,5).rotation.z=-.22
}

// Stained glass stays luminous behind the marble and gold tracery.
function roseWindow(g,light,x,z,center){
  const frame=group(g,x,2.91,z),glass=group(light,x,2.91,z)
  frame.rotation.x=glass.rotation.x=-.14
  const arch=new T.Shape()
  arch.moveTo(-1.56,-2.27)
  arch.lineTo(-1.56,0)
  arch.absarc(0,0,1.56,PI,0,true)
  arch.lineTo(1.56,-2.27)
  arch.closePath()
  mesh(glass,new T.ShapeGeometry(arch),center?0x503ea6:0x304faa)

  // Leaded panes continue down to the sill below the rose.
  for(let i=-3;i<3;i++){
    const u=.52*i
    mesh(glass,new T.PlaneGeometry(.52,2.25),[0x4673cc,0x4851b1,0x6145a8,0x6145a8,0x4851b1,0x4673cc][i+3],u+.26,-1.13,.012)
    stick(frame,honey,[u,0,.027],[u,-2.27,.027],.016)
    const jewel=mesh(glass,new T.PlaneGeometry(.3,.3),i%2?0x64ceff:0xebafff,u+.26,-1.68,.026)
    jewel.rotation.z=PI/4
    star(glass,cream,u+.26,-1.68,.033,.12)
  }
  for(const [r,d,c] of [[1.67,.19,lavender],[1.61,.14,marble],[1.47,.044,gold],[1.39,.022,honey]]){
    const depth=c===lavender?-.016:.096
    mesh(frame,new T.TorusGeometry(r,d,7,40,PI),c,0,0,depth)
    for(const k of sides)cyl(frame,c,k*r,-1.13,depth,d,d,2.26,8)
  }
  // Keep the moon high enough to peek over the fully opened centre flower.
  const rim=group(frame,0,.317),rose=group(glass,0,.317)
  rim.scale.set(.819,.819,1)
  rose.scale.copy(rim.scale)
  for(const [r,d,c] of [[1.31,.042,honey],[.91,.044,gold],[.83,.019,cream]])ring(rim,c,0,0,.091,r,d)
  mesh(rose,new T.CircleGeometry(.93,40),center?0x34278c:0x233d93,0,0,.048)
  for(let j=0;j<16;j++){
    const a=j*PI/8
    const c=[0x54dfef,0x4a95ff,0x9e80ff,0xffa9df,0xa688ff,0x5baaff][j%6]
    mesh(rose,new T.RingGeometry(.9,1.31,4,1,a,PI/8),c,0,0,.051)
    stick(rim,honey,[.9*cos(a),.9*sin(a),.079],[1.31*cos(a),1.31*sin(a),.079],.018)
    if(j%2===0)ball(rim,cream,1.31*sin(a),1.31*cos(a),.137,.062,.062,.062,7)
    if(j%3===1)star(rose,cream,.71*cos(a),.71*sin(a),.071,j%2?.072:.044)
  }
  if(center)moon(rose,0xffee94,-.033,.085,.087,.59)
  else{
    star(rose,0xffdf79,0,.06,.079,.599,5).rotation.z=x*.04
    star(rose,cream,0,.06,.091,.421,5).rotation.z=x*.04
  }
}

function pillar(g,x,z,side){
  const p=group(g,x,0,z)
  cyl(p,marble,0,1.66,0,.245,.307,2.76,16)
  for(const [y,r,h,c] of [[.14,.49,.28,lavender],[.31,.465,.11,gold],[.44,.387,.17,marble],
    [2.82,.298,.072,honey],[2.98,.372,.208,marble],[3.115,.465,.075,gold],[3.23,.502,.164,marble]]){
    cyl(p,c,0,y,0,r,r,h,14)
  }
  for(let j=-2;j<=2;j++){
    const a=j*.61
    stick(p,marble,[.3*sin(a),.46,.3*cos(a)],[.25*sin(a),2.83,.25*cos(a)],.041,.039,6)
  }
  const vine=[]
  for(let j=0;j<=15;j++){
    const a=side*(j*.52-.69),y=.48+j*.154
    const u=.34*sin(a),v=.34*cos(a)
    vine.push([u,y,v])
    if(v<-.12)continue
    const sign=j%2?1:-1
    ball(p,j%3?jade:mint,u+sign*.096,y+.082,v,.084,.17,.048,7).rotation.z=-.84*sign
    if(j%4!==1)continue
    for(let i=0;i<5;i++){
      const b=i*TAU/5
      ball(p,j%8===1?0xff97c3:0xc8a4ff,u+.124*sin(b),y+.124*cos(b),v+.047,.085,.112,.064,6).rotation.z=-b
    }
    ball(p,honey,u,y,v+.111,.082,.082,.066,6)
  }
  pipe(p,jade,.029,vine,24)
}

function vault(g,light,lamps){
  box(g,lavender,0,2.4,-4.24,26,4.8,.54)
  const rng=randomSequence(873)
  for(let i=0;i<156;i++){
    star(light,i%3?cream:0x8fdfff,26*rng()-13,4.69+10*rng(),-4.27,.029+.091*rng()**3)
  }
  for(let j=-2;j<=2;j++){
    const x=j*3.94,z=-3.6+Math.abs(j)*.14
    roseWindow(g,light,x,z,j===0)
    for(const [y,c,h] of [[.25,marble,.5],[.54,gold,.079],[.635,marble,.113]]){
      box(g,c,x,y,z+.37,3.94,h,.66)
    }
  }
  for(const s of sides){
    for(let j=0;j<3;j++){
      const x=s*(1.97+3.94*j),z=-3.03+j*.14
      pillar(g,x,z,s)
      const lamp=group(g,x,2.29+.17*j,z+.63)
      const pos=lamp.position
      lamps.push([x,pos.y,pos.z+.34,2.16])
      stick(g,gold,[x,3.36,z],[x,3.76,pos.z],.044)
      cyl(lamp,gold,0,.88-.085*j,0,.019,.019,1.21-.17*j,7)
      ball(light,0xffe17a,x,pos.y,pos.z,.224,.389,.224,12)
      for(let i=0;i<7;i++){
        const a=TAU*i/7
        ball(lamp,i%2?honey:gold,.196*sin(a),.289,.196*cos(a),.128,.226,.069,8).rotation.set(-.54,a,0,'YXZ')
      }
      ring(lamp,gold,0,-.298,0,.144,.04).rotation.x=PI/2
      ball(lamp,honey,0,-.461,0,.062,.137,.064)
    }
    // Tall screens reveal the night sky between the ribs of the vaulted roof.
    for(const r of [5.91,9.85]){
      const path=[[s*r,3.22,-3.3],[s*r*.92,5.42,-3.36],[s*r*.49,7.64,-3.49],[0,8.74,-3.55]]
      pipe(g,marble,.211,path,26)
      pipe(g,gold,.043,path.map(([x,y,z])=>[x,y,z+.206]),26)
    }
    for(let row=0;row<2;row++){
      const points=[]
      for(let i=0;i<=12;i++){
        const x=s*i*.55,y=6.8+1.23*row-1.22*sin(i*PI/12)
        points.push([x,y,-1.97])
        if(i%2!==row||(i===0&&s<0))continue
        const d=i%4?.376:.645
        stick(g,gold,[x,y,-1.97],[x,y-d,-1.97],.017)
        star(light,cream,x,y-d,-1.936,.166,5)
        lamps.push([x,y-d,-1.9,1.31])
      }
      pipe(g,gold,.021,points)
    }
  }
  ring(g,honey,0,8.48,-3.08,.62,.055)
  star(light,0xffdf91,0,8.48,-3.07,.93,8)
  star(light,cream,0,8.48,-3.04,.54,8)
}

function garden(g,light,lamps,x,z,scale){
  const p=group(g,x,0,z)
  p.scale.setScalar(scale)
  ball(p,pine,0,.21,0,1.07,.46,.78)
  for(let i=0;i<12;i++){
    const a=i*2.399
    ball(p,[jade,0x149b75,0x55c968][i%3],.77*sin(a),.41+.11*sin(3*a),.58*cos(a),.194,.529,.11,8)
      .rotation.set(.93,a,0,'YXZ')
  }
  for(let i=-1;i<=1;i++){
    const h=1.18-.29*i*i+.12*i,u=.437*i
    cyl(p,honey,u,h*.5,0,.053,.123,h,9)
    ball(light,i?0x86ffe9:0xffdd84,x+scale*u,h*scale,z,.159*scale,.274*scale,.161*scale)
    lamps.push([x+scale*u,h*scale,z+.16,1.4*scale])
    for(const k of sides)ball(p,i?mint:gold,u+k*.16,h-.119,.054,.092,.211,.074,7).rotation.z=-k*.63
  }
}

function floor(g,light,lamps){
  const rng=randomSequence(74)
  box(g,lavender,0,-.43,1.1,23,.78,10.68)
  for(let i=0;i<4;i++){
    const step=group(g,0,-.29*i,6.34+.57*i)
    const w=4.68+i*.52
    box(step,marble,0,-.214,0,w,.34,.72,.069)
    box(step,gold,0,-.117,.347,w,.062,.026)
    box(step,0x3c448e,0,-.039,0,2.72,.16,.717)
    for(const s of sides)box(step,honey,s*1.294,-.03,0,.06,.164,.735)
  }
  // Blue stained-glass reflections and soft contact shadows on the marble.
  for(let j=-8;j<=8;j++)for(let k=0;k<8;k++){
    const cx=j*1.35,cz=1.1+(k-3.5)*1.333
    const geo=new T.PlaneGeometry(1.335,1.318,7,7)
    const p=geo.attributes.position,colors=[]
    for(let i=0;i<p.count;i++){
      const x=cx+p.getX(i),z=cz-p.getY(i)
      const vein=.063*Math.abs(sin(4*x+2*z+1.24*sin(3*z+x)))**8
      const edge=.46*smoothstep(Math.abs(x),4,8)+.31*smoothstep(Math.abs(z-1),3,5.3)
      let f=1-edge-vein
      for(const flower of flowers)f*=1-.91*Math.exp(-.64*((x-flower.x)**2+(z-flower.z)**2))
      colors.push(f*.94,f*.96,f+.16*edge)
    }
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    mesh(g,geo,(j+k)%2?0xece6ff:0xd2dcff,cx,0,cz).rotation.x=-PI/2
  }
  const rug=group(g,0,.013,2.32)
  rug.rotation.x=-PI/2
  for(const [a,b,c] of [[.985,1,0x786fbe],[.958,.985,honey],[.803,.958,0x33377c],[.784,.803,gold],[.739,.784,0x5865b6],[.731,.739,honey],[0,.731,0x3c448e]]){
    mesh(rug,new T.RingGeometry(a,b,96),c).scale.set(4.74,3.28,1)
  }
  for(let i=0;i<44;i++){
    const a=i*TAU/44
    star(rug,i%2?0xb6f1ff:honey,4.17*sin(a),2.9*cos(a),.005,i%2?.083:.173).rotation.z=-a
  }
  for(const k of sides){
    const motif=group(rug,2.45*k,0,.005)
    motif.scale.set(-k,1.46,1)
    moon(motif,0xecbb69,0,0,0,.54)
    for(let j=-1;j<=1;j+=2)star(motif,honey,.58,j*.64,0,.117)
    for(let j=0;j<6;j++)garden(g,light,lamps,k*(6.91+.58*sin(j)),j*1.3-1.22,1.04+.41*rng())
    for(let j=0;j<4;j++)garden(g,light,lamps,k*(3.14+j*1.42),6.19,.85+.23*j)
  }
  for(const [a,b,c] of [[.83,.85,0x5793b2],[.93,.978,0x5793b2]])mesh(rug,new T.RingGeometry(a,b,48),c,0,0,.003).scale.y=1.47
  star(rug,0x6495b1,0,0,.008,.75,8).scale.y=1.11
}

function dais(g,{x,z,colors},index){
  const p=group(g,x,0,z)
  for(const [r,h,y,c] of [[1.18,.14,.073,lavender],[1.13,.069,.167,gold],[1.029,.372,.36,marble],[1.088,.073,.567,honey],[1,.115,.657,lavender]]){
    cyl(p,c,0,y,0,r,r,h,34)
  }
  const badge=group(p,0,.466,1.084)
  badge.rotation.x=-pitch
  cyl(badge,night,0,0,0,.38,.38,.115,32).rotation.x=PI/2
  ring(badge,honey,0,0,.05,.394,.052)
  const number=[
    [[-.101,.089],[.02,.175],[.02,-.166]],
    [[-.12,.09],[-.062,.166],[.071,.166],[.118,.073],[-.106,-.148],[.13,-.155]],
    [[-.113,.128],[.02,.181],[.116,.114],[.083,.03],[-.014,0],[.094,-.033],[.112,-.122],[.005,-.181],[-.131,-.144]]
  ][index]
  pipe(badge,cream,.047,number.map(([a,b])=>[a,b,.083]),24)
  for(let i=-2;i<=2;i++)if(i){
    const a=i*.577
    ball(p,colors[1],1.03*sin(a),.38,1.03*cos(a),.093,.127,.084,8)
  }
  cyl(p,jade,0,1.31,0,.07,.12,1.3)
  for(let j=0;j<10;j++){
    const a=TAU*j/10
    ball(p,[pine,mint,jade][j%3],.54*sin(a),.88+.102*cos(j*PI),.54*cos(a),.241,.593,.139)
      .rotation.set(j%2?1.29:.89,a,0,'YXZ')
  }
  for(const s of sides){
    const leaf=group(p,s*.54,1.237,.08)
    leaf.rotation.z=-s*.918
    ball(leaf,jade,0,0,0,.271,.648,.15)
    ball(leaf,mint,0,0,.131,.028,.492,.043)
  }
}

// A single petal bends outwards and curls back at its tip. All three flowers
// share the geometry and unfold around a tilted axis, showing their centres.
function blooms(scene,mask){
  const geometry=new T.SphereGeometry(1,14,14)
  const p=geometry.attributes.position,colors=[]
  for(let i=0;i<p.count;i++){
    const u=(1+p.getY(i))*.5
    p.setXYZ(i,p.getX(i)*(.35+.19*u),1.29*u,.14*p.getZ(i)+.35*sin(PI*u)-.16*u)
    const f=.69+.81*u
    colors.push(f,f,f)
  }
  geometry.computeVertexNormals()
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  const petals=new T.InstancedMesh(geometry,new T.MeshStandardMaterial({vertexColors:true}),36)
  petals.instanceMatrix.setUsage(T.DynamicDrawUsage)
  petals.frustumCulled=false
  scene.add(petals)
  const center=group()
  ball(center,gold,0,0,0,.498,.498,.19,18)
  star(center,0xffec63,0,0,.204,.55,5)
  for(const k of sides){
    ball(center,0x643135,.127*k,.014,.229,.044,.063,.029)
    ball(center,0xff8261,.196*k,-.063,.224,.054,.029,.023)
  }
  pipe(center,bark,.016,[[-.057,-.064,.224],[0,-.109,.224],[.057,-.064,.224]],8)
  const face=batch(center)
  const buds=flowers.map(({x,z,colors},index)=>{
    const core=face.clone()
    scene.add(core)
    for(let j=0;j<12;j++){
      const c=new T.Color(colors[j<6?0:1])
      if(j%2)c.lerp(new T.Color(colors[j<6?1:2]),.51)
      petals.setColorAt(12*index+j,c)
    }
    const open=(mask>>index)&1
    return {x,z,core,open,target:open,age:2}
  })
  const pivot=group(),petal=group(pivot)
  function update(dt,t){
    buds.forEach((b,i)=>{
      b.open+=clamp(b.target-b.open,-dt,dt)
      b.age+=dt
      const u=smoothstep(b.open,0,1),tilt=.086+u*(PI/2-pitch-.086)
      pivot.position.set(b.x,1.445+u*.992+.047*sin(t*2+i),b.z+u*.5)
      pivot.rotation.x=tilt
      const size=u*(1+.24*sin(PI*b.open))
      b.core.visible=size>0
      b.core.rotation.x=tilt-PI/2
      b.core.position.copy(pivot.position)
      b.core.position.y+=.41*cos(tilt)
      b.core.position.z+=.41*sin(tilt)
      b.core.scale.setScalar(size)
      for(let j=0;j<12;j++){
        const inner=j>=6,a=TAU*j/6+(inner?PI/6:0)+.11*sin(t*.97+i)
        const opening=smoothstep(b.open,inner?.21:0,inner?1:.797)
        const radius=inner?.16:.258
        petal.position.set(radius*sin(a),inner?.093:0,radius*cos(a))
        petal.rotation.set((inner?1.15:1.52)*opening,a,.073*(1-opening),'YXZ')
        petal.scale.setScalar(inner?.798+.045*opening:1)
        petal.updateWorldMatrix(true,false)
        petals.setMatrixAt(12*i+j,petal.matrixWorld)
      }
    })
    petals.instanceMatrix.needsUpdate=true
  }
  function setMask(value){
    buds.forEach((b,i)=>{
      const done=(value>>i)&1
      if(done&&!b.target)b.age=0
      b.target=done
    })
  }
  return {buds,update,setMask}
}

function lightEffects(scene,lamps,buds){
  const mapSize=64,pixels=new Uint8Array(mapSize*mapSize*4)
  for(let j=0;j<mapSize*mapSize;j++){
    const x=(j%64-31.5)/32,y=(Math.floor(j/64)-31.5)/32,r=hypot(x,y)
    const f=Math.max(0,1-r)
    const shine=Math.max(0,1-r-9*Math.sqrt(Math.abs(x*y)))
    pixels.set([255,255,255,Math.min(255,(.59*f*f+shine)*255)],4*j)
  }
  const map=new T.DataTexture(pixels,mapSize,mapSize)
  map.needsUpdate=true
  map.magFilter=map.minFilter=T.LinearFilter
  const material=new T.MeshBasicMaterial({map,depthWrite:false,transparent:true,blending:T.AdditiveBlending})
  const count=49
  const glow=new T.InstancedMesh(new T.PlaneGeometry(),material,lamps.length+count+3*17)
  glow.instanceMatrix.setUsage(T.DynamicDrawUsage)
  glow.frustumCulled=false
  scene.add(glow)
  const temp=new T.Object3D(),color=new T.Color()
  temp.rotation.x=-pitch
  let n
  function point(x,y,z,size,c){
    temp.position.set(x,y,z)
    temp.scale.setScalar(size)
    temp.updateMatrix()
    glow.setMatrixAt(n,temp.matrix)
    glow.setColorAt(n++,color.set(c))
  }
  return t=>{
    n=0
    for(const [x,y,z,size] of lamps)point(x,y,z,size*(1+.14*sin(3*t+x)),0xffb32f)
    for(let j=0;j<count;j++){
      const a=t*.65+j*2.61
      const u=(j*.618+t*.063)%1
      point(7.57*cos(j*2.194)+.36*cos(a),u*5,-3+6.71*sin(j*9.2),(.41+.26*sin(3*a))*sin(u*PI),cream)
    }
    buds.forEach(({x,z,open,age},i)=>{
      const c=flowers[i].colors[1]
      point(x,2.067,z-.16,3.39+.66*open+.33*sin(t*2+i),c)
      for(let j=0;j<16;j++){
        const burst=age<1.94
        const u=burst?clamp((age-.033*j)/1.4,0,1):(t*.246+j*.382)%1
        const a=TAU*(j*.618+u*.71)
        const r=burst?.55+1.376*u:.64+open*.594+.163*sin(7*a)
        point(x+r*cos(a),1.32+2.116*u,z+r*sin(a),sin(u*PI)*(burst?1.34:.56),j%2?cream:c)
      }
    })
    glow.instanceMatrix.needsUpdate=glow.instanceColor.needsUpdate=true
  }
}

function actor(scene,model,x,z,scale){
  const shadow=mesh(scene,new T.CircleGeometry(1,24),new T.MeshBasicMaterial({
    color:0x07122b,transparent:true,opacity:.43,depthWrite:false}))
  shadow.rotation.x=-PI/2
  shadow.scale.set(.589*scale,.417*scale,1)
  model.scale.setScalar(scale)
  scene.add(model)
  return {x,z,model,shadow}
}
function move(body,target,speed,t,dt,rest,happy){
  const dx=target.x-body.x,dz=target.z-body.z
  const d=hypot(dx,dz),u=Math.min(1,speed*dt/(d||1))
  const moving=d>speed*dt
  body.x+=dx*u
  body.z+=dz*u
  const {model,shadow,x,z}=body
  model.position.set(x,.028,z)
  shadow.position.set(x,.026,z)
  const turn=(moving?atan2(dx,dz):rest)-model.rotation.y
  model.rotation.y+=atan2(sin(turn),cos(turn))*(1-Math.exp(-dt*13))
  model.userData.update(t,moving,happy)
  return moving
}

export function makeStarPalace(petId='dog',outfit='none',mask=0,onBloom,equip=null){
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-8,8,5,-5,.1,68)
  scene.background=new T.Color(0x202958)
  const sky=new T.HemisphereLight(0xe8ffff,0xf1b4e2,1.59)
  const sun=new T.DirectionalLight(0xffe5b8,2.19)
  const rim=new T.DirectionalLight(0x8bdeff,1.65)
  sun.position.set(-5,9,7)
  rim.position.set(4,7,-6)
  scene.add(sky,sun,rim)

  const g=group(),light=group(),lamps=[]
  vault(g,light,lamps)
  floor(g,light,lamps)
  flowers.forEach((f,i)=>dais(g,f,i))
  const room=batch(g),glass=batch(light)
  room.name='star-palace'
  glass.material.dispose()
  glass.material=new T.MeshBasicMaterial({vertexColors:true})
  scene.add(room,glass)
  const {buds,update,setMask}=blooms(scene,mask)
  const glow=lightEffects(scene,lamps,buds)
  const marker=mesh(scene,new T.RingGeometry(.234,.302,28),new T.MeshBasicMaterial({color:cream}))
  marker.rotation.x=-PI/2
  const girl=actor(scene,createPlayer(),-.59,2.52,1.044)
  const pet=petId===null?null:actor(scene,createPet(petId,outfit,null,equip),.995,2.731,1.148)
  let time=0,happy=-1,width=0,height=0,unit=0,aim=0,edge=0,limit=0
  let target={x:girl.x,z:girl.z},pending=-1,side=1

  function go(x,z,index=-1){
    target={x,z}
    pending=index
    marker.position.set(x,.039,z)
    if(pet)side=x>edge-1.609?-1:x<1.609-edge?1:pet.x>x?1:-1
    return true
  }
  function visit(i){
    if(!Number.isInteger(i)||!flowers[i])return false
    return go(flowers[i].x+(i===0?.963:-.963),1.431,i)
  }
  function walk(px,py){
    if(!unit||!Number.isFinite(px+py))return false
    const x=(px-width/2)/unit,v=(py-height/2)/unit-aim
    for(const [i,f] of flowers.entries()){
      const y=v-f.z*up
      if(hypot(x-f.x,y+1.79)<1.49||Math.abs(x-f.x)<1.144&&y>=-1.16&&y<.636)return visit(i)
    }
    const z=v/up
    if(z<-.69||z>6.44||Math.abs(x)>6.74)return false
    return go(clamp(x,-edge,edge),clamp(z,.15,limit))
  }
  function draw(renderer,t,w,h){
    const dt=clamp(t-time,0,.08)
    time=t
    if(w!==width||h!==height){
      width=w
      height=h
      unit=Math.min(w/11.75,h/9.16)
      const W=w/unit,H=h/unit
      aim=1.41
      edge=Math.min(5.41,W/2-.823)
      limit=clamp((H/2-Math.min(105,h*.222)/unit-aim)/up,1.82,4.97)
      girl.z=Math.min(girl.z,limit)
      if(pet)pet.z=Math.min(pet.z,limit)
      target.x=clamp(target.x,-edge,edge)
      target.z=Math.min(limit,target.z)
      Object.assign(camera,{left:-W/2,right:W/2,top:H/2,bottom:-H/2})
      camera.position.set(0,26*up,26*front-aim/up)
      camera.lookAt(0,0,-aim/up)
      camera.updateProjectionMatrix()
    }
    const moving=move(girl,target,4.2,t,dt,.12,t<happy)
    if(pet){
      const follow={x:clamp(girl.x+1.585*side,-edge,edge),z:Math.min(girl.z+.211,limit)}
      move(pet,follow,4.79,t,dt,-side*.18,t<happy)
    }
    marker.visible=moving
    marker.scale.setScalar(1+.149*sin(7*t))
    if(!moving&&pending>=0){
      const i=pending
      pending=-1
      onBloom?.(i)
    }
    update(dt,t)
    glow(t)
    renderer.render(scene,camera)
  }
  function petAt(px,py){
    if(!pet?.model.visible||!unit)return
    const dx=px-width/2-pet.x*unit
    const dy=py-height/2-(aim+pet.z*up-.783*front)*unit
    if(Math.abs(dx)<Math.max(24,.785*unit)&&Math.abs(dy)<Math.max(25,.887*unit))return petId
  }
  function pat(){
    if(!pet?.model.visible)return false
    happy=time+1.65
    return true
  }
  function showCompanion(show){
    if(pet)pet.model.visible=pet.shadow.visible=show
  }
  function dispose(){
    const items=new Set()
    scene.traverse(o=>{
      if(!o.isMesh)return
      if(o.isInstancedMesh)o.dispose()
      items.add(o.geometry)
      items.add(o.material)
      if(o.material.map)items.add(o.material.map)
    })
    for(const obj of items)obj.dispose()
    scene.clear()
  }
  return {draw,walk,petAt,pat,showCompanion,dispose,setMask,visit}
}
