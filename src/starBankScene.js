import * as T from 'three'
import {group, mesh, ball, box, cyl, stick, batch, TAU, randomSequence} from './shapes.js'
import {starBank} from './terrain.js'
import {buildOwl} from './starBankInterior.js'

export {starBank}

// The low-saturation star roof and the cream / honey / teal house palette
// confirmed in REQ-20261217-star-bank.md §3.13.
export const STAR_BANK_ART={
  roof:0x4a4697, roofDark:0x322e6c, roofLight:0x8781d6,
  cream:0xfff2cf, milk:0xfffdf6, honey:0xf6ac5d, teal:0x167c70,
  mint:0x68dbbf, gold:0xffbb21, coral:0xff6b52, brown:0x663a24,
  owlEyes:[0xffb42b,0xffd052,0x2a1815,0xffffff]
}

// Roof language shared with the island cottages: an arched gable profile, a
// front-to-back ridge and two curved slopes. `halfW` / `halfZ` are the eave
// overhang (5.1 × 3.2 overall); the ridge sits along z over the 4.8 × 2.9 body.
export const STAR_BANK_ROOF={shape:'gable',ridge:'z',halfW:2.55,halfZ:1.60,eaveY:2.30,ridgeY:3.80}

// The golden star mat sits on the landing, fully in front of the rotated
// footprint (which ends at local z=1.88, including the steps). Keep the back
// point clear of the building so the whole five-pointed star stays visible.
export const STAR_BANK_DOORMAT={x:0,z:2.62,r:.62}

const {sin,cos,PI}=Math
const cream=0xfff2cf, milk=0xfffdf6, honey=0xf6ac5d, honeyDeep=0xd9883f, honeyWood=0xe2a054
const wood=0xb96d3b, bark=0x7a432b, teal=0x167c70, pine=0x1b877b, mint=0x68dbbf, mintLight=0xa9efda
const gold=0xffbb21, goldLight=0xffdc62, coral=0xff6b52
const roof=0x4a4697, roofDark=0x322e6c, roofLight=0x8781d6

const clamp01=t=>Math.min(1,Math.max(0,t))
const smooth=t=>{t=clamp01(t);return t*t*(3-2*t)}
// Height of the curved gable / roof surface at a local x (0 = ridge, ±halfW = eave).
const roofY=x=>{const r=STAR_BANK_ROOF;return r.eaveY+(r.ridgeY-r.eaveY)*(1-smooth(Math.abs(x)/r.halfW))}
const gableTop=x=>roofY(x)-.055
// Outward unit normal of the roof at slope parameter t (0 ridge → 1 eave).
function roofNormal(side,t){
  const rise=STAR_BANK_ROOF.ridgeY-STAR_BANK_ROOF.eaveY
  const nx=side*rise*6*t*(1-t),ny=STAR_BANK_ROOF.halfW,l=Math.hypot(nx,ny)
  return [nx/l,ny/l,0]
}

function starShape(r,inner=.46){
  const s=new T.Shape()
  for(let i=0;i<10;i++){
    const a=PI/2+i*PI/5,rr=i%2?r*inner:r,x=cos(a)*rr,y=sin(a)*rr
    if(i)s.lineTo(x,y);else s.moveTo(x,y)
  }
  s.closePath();return s
}
function starMesh(parent,color,x,y,z,r,depth=.06,rot=0,inner=.46){
  const geo=new T.ExtrudeGeometry(starShape(r,inner),{depth,bevelEnabled:true,bevelSize:Math.min(.022,r*.11),bevelThickness:Math.min(.018,r*.11),bevelSegments:1,curveSegments:3})
  const m=mesh(parent,geo,color,x,y,z);m.rotation.z=rot;return m
}
function disc(parent,color,x,y,z,r,depth=.05,n=28){
  const m=mesh(parent,new T.CylinderGeometry(r,r,depth,n),color,x,y,z)
  m.rotation.x=PI/2
  return m
}
function ring(parent,color,x,y,z,r,tube,n=28){
  return mesh(parent,new T.TorusGeometry(r,tube,7,n),color,x,y,z)
}
// A soft radial alpha falloff for the night window bloom. A DataTexture is
// procedural (no DOM/canvas needed) and can also be built in the node tests.
let glowTex
function softGlow(){
  if(glowTex)return glowTex
  const n=64,data=new Uint8Array(n*n*4)
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const dx=(x+.5)/n*2-1,dy=(y+.5)/n*2-1,d=Math.min(1,Math.hypot(dx,dy))
    const a=1-d,s=a*a*(3-2*a),k=(y*n+x)*4
    data[k]=255;data[k+1]=255;data[k+2]=255;data[k+3]=Math.round(255*s)
  }
  glowTex=new T.DataTexture(data,n,n,T.RGBAFormat)
  glowTex.magFilter=T.LinearFilter;glowTex.minFilter=T.LinearFilter;glowTex.needsUpdate=true
  return glowTex
}

// -------- roof: curved gable, front-to-back ridge, two starry slopes --------
// The roof is one named mesh so the exterior can be inspected (and batched
// separately from the masonry). Its vertex colours keep the confirmed
// #4a4697 / #322e6c / #8781d6 star palette; the gold stars are instanced.
function buildRoof(root){
  const {halfW,halfZ,eaveY,ridgeY}=STAR_BANK_ROOF
  const rise=ridgeY-eaveY,courses=7,cols=14
  const cBase=new T.Color(roof),cDark=new T.Color(roofDark),cLight=new T.Color(roofLight)
  const tileColor=(side,t,j)=>{
    const c=cBase.clone()
    c.lerp(cLight,Math.max(0,1-t*2.2)*.66)          // lit crown near the ridge
    c.lerp(cDark,Math.max(0,(t-.55)/.45)*.72)         // deeper eave skirt
    c.multiplyScalar((j%2?.945:1)*(side<0?.965:1))    // soft tile-course banding
    return c
  }
  const pos=[],col=[],idx=[]
  for(const side of [-1,1]){
    for(let j=0;j<courses;j++){
      const t0=j/courses,t1=(j+1)/courses,start=pos.length/3
      for(let k=0;k<2;k++){
        // The lower edge of each tile course lifts a touch along the normal,
        // so the eave-ward lip of one course overlaps the next like shingles.
        const t=k?t1:t0,lift=k?.032:0,n=roofNormal(side,t)
        for(let i=0;i<=cols;i++){
          const u=i/cols,z=-halfZ+2*halfZ*u,x=side*halfW*t
          pos.push(x+n[0]*lift,roofY(x)+n[1]*lift,z)
          const c=tileColor(side,t,j);col.push(c.r,c.g,c.b)
        }
      }
      for(let i=0;i<cols;i++){
        const a=start+i,b=a+1,c=a+cols+1,d=c+1
        if(side>0)idx.push(a,b,c,b,d,c);else idx.push(a,c,b,b,c,d)
      }
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(col,3))
  geo.setIndex(idx);geo.computeVertexNormals()
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.84})
  const roofMesh=new T.Mesh(geo,mat)
  roofMesh.name='star-bank-roof'
  roofMesh.castShadow=roofMesh.receiveShadow=true
  root.add(roofMesh)

  // Roof stars are instanced, luminous and never rebuilt per frame.
  const rng=randomSequence(912)
  const items=[]
  for(let i=0;i<18;i++)items.push([i%2?1:-1,.14+rng()*.76,(rng()*2-1)*1.28,.12+rng()*.14])
  for(let i=0;i<8;i++)items.push([i%2?1:-1,.12+rng()*.8,(rng()*2-1)*1.36,.042+rng()*.045])
  const starGeo=new T.ShapeGeometry(starShape(1,.47),1)
  const roofStarMat=new T.MeshBasicMaterial({color:0xffd15a})
  const roofStars=new T.InstancedMesh(starGeo,roofStarMat,items.length)
  const m=new T.Matrix4(),q=new T.Quaternion(),p=new T.Vector3(),n=new T.Vector3(),zAxis=new T.Vector3(0,0,1)
  const spin=new T.Quaternion(),k=new T.Vector3()
  items.forEach(([side,t,z,s],i)=>{
    const x=side*halfW*t,normal=roofNormal(side,t)
    n.set(normal[0],normal[1],normal[2]).normalize()
    p.set(x,roofY(x),z).addScaledVector(n,.055)
    q.setFromUnitVectors(zAxis,n)
    spin.setFromAxisAngle(zAxis,(i%2?-1:1)*(.2+.4*((i*7)%5)/5))
    q.multiply(spin)
    m.compose(p,q,k.set(s,s,s))
    roofStars.setMatrixAt(i,m)
  })
  roofStars.instanceMatrix.needsUpdate=true
  roofStars.frustumCulled=false
  roofStars.name='star-bank-roof-stars'
  root.add(roofStars)
  return {roofMesh,roofStarMat,roofStars}
}

// -------- star bank building --------
function buildBuilding(scene){
  const root=group(scene,starBank.x,0,starBank.z)
  root.rotation.y=starBank.yaw
  const staticRoot=group(root)
  const g=staticRoot
  const W=2.40,front=1.45,back=-1.45,y0=.18,y1=2.26
  const wx=1.55,wy=1.58,wr=.50

  // arched gable wall silhouette: rectangle up to the shoulders, then the same
  // smooth arch as the roof so the front reads as a curved gable (not a dome).
  function wallShape(holes){
    const sh=new T.Shape()
    sh.moveTo(-W,y0);sh.lineTo(W,y0);sh.lineTo(W,gableTop(W))
    const n=32
    for(let i=1;i<=n;i++){const x=W-2*W*i/n;sh.lineTo(x,gableTop(x))}
    sh.lineTo(-W,y0);sh.closePath()
    if(holes)for(const sx of [-1,1]){
      const hole=new T.Path()
      hole.absarc(sx*wx,wy,wr,0,TAU,true)
      sh.holes.push(hole)
    }
    return sh
  }

  // plinth, wall panels and honey timber frame
  box(g,wood,0,.11,0,4.86,.22,2.96,.08)
  box(g,0xffe2ac,0,.235,0,4.82,.07,2.92,.035)
  // front wall (with two real round window openings) and the arched gable field
  mesh(g,new T.ExtrudeGeometry(wallShape(true),{depth:.16,bevelEnabled:false,curveSegments:20}),cream,0,0,front-.16)
  // back gable wall (closed, same silhouette) so the roof is filled from behind
  mesh(g,new T.ExtrudeGeometry(wallShape(false),{depth:.16,bevelEnabled:false,curveSegments:20}),cream,0,0,back)
  for(const s of [-1,1])box(g,cream,s*(W-.09),1.22,0,.18,2.08,2.72,.05)
  // corner posts, base boards, frieze
  for(const s of [-1,1]){
    box(g,honeyWood,s*(W-.07),1.23,front+.01,.25,2.12,.27,.07)
    box(g,honeyWood,s*(W-.08),1.23,back+.02,.24,2.12,.24,.07)
  }
  box(g,honeyWood,0,.32,front+.02,4.76,.24,.12,.04)
  // honey frieze just under the gable shoulders
  box(g,0xffdc96,0,2.16,front+.025,4.8,.07,.11,.03)
  box(g,honeyWood,0,2.245,front+.032,4.84,.115,.17,.045)
  // little vertical timber pins
  for(const s of [-1,1])for(const y of [.62,1.48])ball(g,0xffe7a9,s*(W-.15),y,front+.085,.058,.058,.035,8)
  // plaster patch line around the middle (a soft storybook seam)
  box(g,0xffe7b1,0,1.12,front+.015,4.5,.07,.05,.025)

  // round windows: deep teal backing, jar / owl inside, glass & chunky frames
  const glassMats=[],backMats=[],glowMats=[]
  const windowState=[]
  for(const sx of [-1,1]){
    const x=sx*wx
    // the frame rings sit in front of the wall opening
    ring(g,cream,x,wy,front+.02,.605,.085,30)
    ring(g,honey,x,wy,front+.055,.54,.065,30)
    ring(g,goldLight,x,wy,front+.09,.495,.026,30)
    for(let k=0;k<8;k++){
      const a=k*TAU/8+PI/8
      ball(g,k%2?goldLight:cream,x+cos(a)*.605,wy+sin(a)*.605,front+.065,.045,.045,.035,8)
    }
    // sill and its little brackets
    box(g,honeyWood,x,wy-wr-.16,front+.14,1.2,.085,.26,.035)
    box(g,0xffe2a0,x,wy-wr-.12,front+.22,1.06,.04,.17,.02)
    // little star crest above the window, on the gable field
    starMesh(g,gold,x,wy+wr+.29,front+.055,.085,.03)
    // backing disc, glow and glass (dynamic materials)
    const backMat=new T.MeshBasicMaterial({color:0x2e365f})
    const back=mesh(root,new T.CylinderGeometry(.56,.56,.035,30),backMat,x,wy,.81)
    back.rotation.x=PI/2
    backMats.push(backMat)
    const glassMat=new T.MeshBasicMaterial({color:0xcdeef4,transparent:true,opacity:.14,depthWrite:false})
    const glass=mesh(root,new T.CylinderGeometry(.515,.515,.02,30),glassMat,x,wy,front-.035)
    glass.rotation.x=PI/2;glass.renderOrder=2
    glassMats.push(glassMat)
    // warm halo (only visible at night)
    const glowMat=new T.MeshBasicMaterial({map:softGlow(),color:0xffd27a,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending})
    const glow=mesh(root,new T.PlaneGeometry(2,2),glowMat,x,wy,front+.145)
    glow.scale.set(1.02,.82,1);glow.renderOrder=4
    glowMats.push(glowMat)
    windowState.push({x,backMat,glassMat,glowMat})
  }
  // left window: a little star jar on a shelf, drawn inside the round pane
  {
    const x=-wx,lx=x
    box(g,honeyWood,lx,1.26,1.17,.76,.07,.22,.025)
    const jar=group(g,lx,1.33,1.17);jar.scale.setScalar(.58)
    ball(jar,0xfff5dc,0,.2,0,.29,.27,.25,16)
    cyl(jar,0xffe9b3,0,.43,0,.155,.215,.12,14)
    cyl(jar,honey,0,.505,0,.19,.2,.07,14)
    ball(jar,goldLight,0,.55,0,.05,.045,.05,9)
    starMesh(jar,gold,0,.23,.242,.11,.028)
    for(const [dx,dy,s] of [[-.28,.3,.055],[.3,.34,.04],[.25,.58,.05],[-.3,.6,.04]])ball(g,goldLight,lx+dx,1.33+dy*1.3,1.2,s,s,s*.7,7)
  }
  // right window: the full owl peeks through the round pane
  const windowOwl=buildOwl({zzz:false})
  windowOwl.group.scale.setScalar(.46)
  windowOwl.group.position.set(wx,wy-1.85*.46,1.115)
  root.add(windowOwl.group)

  // ---- arched honey door with a golden star-coin medallion ----
  {
    const arch=(color,r,z,depth)=>{
      const s=new T.Shape()
      s.moveTo(-r,.2);s.lineTo(-r,1.32);s.absarc(0,1.32,r,PI,0,true);s.lineTo(r,.2);s.closePath()
      const geo=new T.ExtrudeGeometry(s,{depth,bevelEnabled:true,bevelSize:.03,bevelThickness:.025,bevelSegments:2,curveSegments:14})
      return mesh(g,geo,color,0,0,z)
    }
    arch(honeyDeep,.67,front-.01,.12)
    arch(cream,.60,front+.03,.11)
    arch(teal,.53,front+.07,.09)
    arch(pine,.46,front+.105,.045)
    // door planks
    for(let i=-2;i<=2;i++)box(g,0x0f6d64,i*.155,.9,front+.156,.026,1.25,.018,.01)
    // round star-coin badge on the door
    disc(g,gold,0,1.37,front+.185,.27,.07,28)
    ring(g,0xfff0a4,0,1.37,front+.205,.25,.035,28)
    starMesh(g,cream,0,1.37,front+.24,.18,.045)
    ball(g,goldLight,0,1.37,front+.29,.04,.04,.03,8)
    for(let k=0;k<8;k++){const a=k*TAU/8;ball(g,0xffe98a,cos(a)*.34,1.37+sin(a)*.34,front+.19,.032,.032,.025,7)}
    // knob
    disc(g,honeyDeep,.345,.93,front+.185,.095,.06,20)
    ball(g,goldLight,.345,.93,front+.225,.075,.075,.06,11)
    // tiny star sill above the arch
    starMesh(g,gold,0,2.16,front+.075,.115,.045)
    for(const s of [-1,1])ball(g,cream,s*.23,2.12,front+.06,.06,.085,.045,9).rotation.z=s*.5
  }
  // low honey steps at the door (in front of the rotated wall)
  box(g,honeyWood,0,.075,1.57,2.05,.15,.25,.055)
  box(g,0xffdc9a,0,.082,1.57,1.95,.07,.22,.03)
  box(g,honeyWood,0,.04,1.69,1.62,.08,.13,.03)
  // the golden star doormat pointing out towards the landing; it is kept as
  // its own named batch so tests can verify it clears the building footprint
  {
    const dm=group()
    starMesh(dm,0xfff0b0,STAR_BANK_DOORMAT.x,.022,STAR_BANK_DOORMAT.z,STAR_BANK_DOORMAT.r,.02).rotation.x=-PI/2
    starMesh(dm,gold,STAR_BANK_DOORMAT.x,.032,STAR_BANK_DOORMAT.z,.49,.02).rotation.x=-PI/2
    starMesh(dm,0xfff4c8,STAR_BANK_DOORMAT.x,.043,STAR_BANK_DOORMAT.z,.27,.018).rotation.x=-PI/2
    const mat=batch(dm)
    mat.name='star-bank-doormat'
    root.add(mat)
  }

  // ---- curved gable roof details (bargeboards, ridge, scallops, chimney) ----
  {
    const {halfW,halfZ,eaveY,ridgeY}=STAR_BANK_ROOF
    // curved bargeboard following the arch on both gable ends
    const ext=halfW+.02,n=40,band=new T.Shape()
    for(let i=0;i<=n;i++){const x=-ext+2*ext*i/n,y=roofY(Math.max(-halfW,Math.min(halfW,x)))-.015;if(!i)band.moveTo(x,y);else band.lineTo(x,y)}
    for(let i=n;i>=0;i--){const x=-ext+2*ext*i/n,y=roofY(Math.max(-halfW,Math.min(halfW,x)))-.21;band.lineTo(x,y)}
    band.closePath()
    const bandGeo=new T.ExtrudeGeometry(band,{depth:.14,bevelEnabled:false,curveSegments:4})
    mesh(g,bandGeo,honey,0,0,halfZ-.14)
    mesh(g,bandGeo,honey,0,0,-halfZ)
    // cream highlight strip tucked inside the arch
    const inner=new T.Shape()
    for(let i=0;i<=n;i++){const x=-ext+.08+2*(ext-.08)*i/n,y=roofY(Math.max(-halfW,Math.min(halfW,x)))-.19;if(!i)inner.moveTo(x,y);else inner.lineTo(x,y)}
    for(let i=n;i>=0;i--){const x=-ext+.08+2*(ext-.08)*i/n,y=roofY(Math.max(-halfW,Math.min(halfW,x)))-.255;inner.lineTo(x,y)}
    inner.closePath()
    const innerGeo=new T.ExtrudeGeometry(inner,{depth:.07,bevelEnabled:false,curveSegments:4})
    mesh(g,innerGeo,0xfff0b8,0,0,halfZ-.055)
    mesh(g,innerGeo,0xfff0b8,0,0,-halfZ)
    // gable medallion: a golden star on a cream disc at the front peak
    disc(g,cream,0,3.05,front+.018,.35,.06,24)
    ring(g,honey,0,3.05,front+.048,.36,.052,24)
    starMesh(g,gold,0,3.05,front+.08,.23,.05)
    starMesh(g,0xfff2b0,0,3.05,front+.12,.12,.035)
    for(const s of [-1,1])ball(g,goldLight,s*.98,2.55,front+.055,.05,.05,.04,8)
    // ridge cap running front to back, with gold end studs
    const cap=mesh(g,new T.CylinderGeometry(.085,.085,2*halfZ+.06,10),roofLight,0,ridgeY+.015,0)
    cap.rotation.x=PI/2
    for(const s of [-1,1])ball(g,gold,0,ridgeY+.02,s*(halfZ-.09),.115,.115,.085,10)
    // side eave trim + cream scalloped valance along both slopes
    for(const s of [-1,1]){
      box(g,honeyWood,s*(halfW-.055),2.265,0,.13,.105,2*halfZ+.06,.045)
      box(g,0xfff0b8,s*(halfW-.10),2.215,0,.10,.055,2*halfZ,.03)
      for(let i=0;i<=12;i++){
        const z=-1.5+i*.25
        ball(g,i%2?cream:0xfff0b8,s*(halfW-.145),2.135,z,.135,.115,.095,10).rotation.z=s*.12
      }
    }
    // chimney with starry puffs, seated on the back-left slope
    const ch=group(g,-1.18,3.02,-.62)
    box(ch,0xd58a45,0,0,0,.42,.86,.42,.06)
    box(ch,cream,0,.42,0,.55,.16,.55,.05)
    box(ch,roofDark,0,.58,0,.6,.12,.6,.06)
    for(const [dx,dy,s] of [[0,.92,.13],[-.15,1.12,.17],[.08,1.34,.12]])ball(ch,0xfff8e8,dx,dy,.02,s,s*.94,s,11)
    // finial: gold star on a little pole at the ridge
    cyl(g,honeyDeep,0,ridgeY+.14,.55,.05,.085,.36,10)
    ball(g,gold,0,ridgeY+.31,.55,.15,.15,.14,14)
    ring(g,goldLight,0,ridgeY+.31,.55,.19,.045,22)
    starMesh(g,gold,0,ridgeY+.53,.55,.32,.09)
    starMesh(g,0xfff2b0,0,ridgeY+.53,.62,.17,.035)
  }

  // roof mesh + instanced stars (kept out of the masonry batch so the gable
  // surface can be inspected by name and keeps its vertex-colour tiles).
  const {roofStarMat}=buildRoof(root)

  // batch all static masonry into one mesh for a single draw call
  const merged=batch(staticRoot)
  merged.name='star-bank-building'
  root.add(merged)
  // The batch copies the origin transform; staticRoot stays empty at root origin.
  root.remove(staticRoot)

  const dayBack=new T.Color(0x30396a),nightBack=new T.Color(0xffb95f)
  const dayGlass=new T.Color(0xcdeef4),nightGlass=new T.Color(0xffe3a0)
  const dayStar=new T.Color(0xffd15a),nightStar=new T.Color(0xfff0a4)
  let last=0
  function update(t,dark=0){
    const dt=Math.min(.08,Math.max(0,t-last))||.016
    last=t
    const night=dark>.5
    for(const {backMat,glassMat,glowMat} of windowState){
      backMat.color.copy(dayBack).lerp(nightBack,dark)
      glassMat.color.copy(dayGlass).lerp(nightGlass,dark)
      glassMat.opacity=.12+.13*dark
      glowMat.opacity=.46*dark
    }
    roofStarMat.color.copy(dayStar).lerp(nightStar,dark)
    windowOwl.update(t,night,dt)
  }
  return {root,update,wakeOwl:()=>windowOwl.wake()}
}

export function buildStarBank(scene){
  const bank=buildBuilding(scene)
  return {root:bank.root,update:bank.update,wakeOwl:bank.wakeOwl}
}
