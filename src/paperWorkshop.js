import * as T from 'three'
import {group,mesh,box,ball,cyl,stick,batch,TAU,randomSequence} from './shapes.js'
import {xmasTree,giftBox,wreath,xmasLights} from './christmas.js'
import {isChristmas} from './theme.js'

// Five shelf spots for folded paper companions. Lower row sits on the low
// cabinet, upper row on the middle shelf; the walking mate stands beside the girl.
export const paperDisplaySlots=[
  {x:6.48,y:.60,z:.46,rot:.14,shadowY:.534},
  {x:7.32,y:.60,z:.46,rot:-.14,shadowY:.534},
  {x:6.30,y:1.62,z:.46,rot:.16,shadowY:1.575},
  {x:6.90,y:1.62,z:.47,rot:0,shadowY:1.575},
  {x:7.50,y:1.62,z:.46,rot:-.16,shadowY:1.575}
]

const {PI,sin,cos,exp}=Math
const cream=0xfff4d9,card=0xfffbe9,milk=0xfffdf4,sand=0xffdfa6
const honey=0xffc13d,gold=0xf2a52e,butter=0xffe18d
const oak=0xc47a44,lightWood=0xe9a35b,wood=0xa85f37,caramel=0xd58a47,bark=0x8a4c2c
const jade=0x2fb59c,deepJade=0x1a8077,mint=0x8fe3cd
const berry=0xf46a5c,blush=0xff927d,coral=0xff855e
const sky=0x86d8ec,skyDeep=0x59b3d6
const leaf=0x7ac96a,leafDark=0x4fa94f,forest=0x2f8a4c,ink=0x34252f

function roundedShape(w,h,r){
  const s=new T.Shape(), x=w/2, y=h/2
  s.moveTo(-x+r,-y)
  s.lineTo(x-r,-y)
  s.absarc(x-r,-y+r,r,-PI/2,0,false)
  s.lineTo(x,y-r)
  s.absarc(x-r,y-r,r,0,PI/2,false)
  s.lineTo(-x+r,y)
  s.absarc(-x+r,y-r,r,PI/2,PI,false)
  s.lineTo(-x,-y+r)
  s.absarc(-x+r,-y+r,r,PI,PI*1.5,false)
  s.closePath()
  return s
}
function starShape(r,inner=r*.46){
  const s=new T.Shape()
  for(let i=0;i<10;i++){
    const a=-PI/2+i*PI/5, rr=i%2?inner:r
    i?s.lineTo(cos(a)*rr,sin(a)*rr):s.moveTo(cos(a)*rr,sin(a)*rr)
  }
  s.closePath()
  return s
}
function relief(parent,c,x,y,z,shape,depth,bevel=0){
  const geo=new T.ExtrudeGeometry(shape,{
    depth,curveSegments:8,bevelEnabled:!!bevel,bevelSegments:2,
    bevelSize:bevel,bevelThickness:bevel
  })
  return mesh(parent,geo,c,x,y,z)
}
// Flat cardstock piece lying in the XZ plane; y is the bottom face.
function sheet(parent,c,x,y,z,w,h,r=0,depth=.01,bevel=.002){
  const o=relief(parent,c,x,y,z,roundedShape(w,h,r),depth,bevel)
  o.rotation.x=-PI/2
  return o
}
function flatStrip(parent,c,x,y,z,w,h,rot=0,depth=.008,r=.025){
  const g=group(parent,x,y,z)
  g.rotation.y=rot
  sheet(g,c,0,0,0,w,h,r,depth,Math.min(.002,depth*.25))
  return g
}
function flatDisc(parent,c,x,y,z,r,h=0.01,n=18){
  return cyl(parent,c,x,y,z,r,r,h,n)
}
// Upright disc facing +z.
function faceDisc(parent,c,x,y,z,r,d=0.03,n=22){
  const o=cyl(parent,c,x,y,z,r,r,d,n)
  o.rotation.x=PI/2
  return o
}
function torus(parent,c,x,y,z,r,tube){
  return mesh(parent,new T.TorusGeometry(r,tube,8,24),c,x,y,z)
}
function starFace(parent,c,x,y,z,r,depth=.02,rot=0){
  const o=relief(parent,c,x,y,z,starShape(r),depth,.005)
  o.rotation.z=rot
  return o
}
function flatStar(parent,c,x,y,z,r,depth=.01,rot=0){
  const g=group(parent,x,y,z)
  g.rotation.y=rot
  const o=relief(g,c,0,0,0,starShape(r),depth,.003)
  o.rotation.x=-PI/2
  return g
}
function pawStamp(parent,c,x,y,z,r){
  const g=group(parent,x,y,z)
  g.scale.setScalar(r)
  ball(g,c,0,-.32,0,.62,.47,.13,10)
  for(const s of [-1,1]){
    ball(g,c,s*.66,.19,0,.21,.27,.11,8).rotation.z=-.44*s
    ball(g,c,s*.245,.58,0,.215,.28,.11,8).rotation.z=-.15*s
  }
  return g
}
function pawFlat(parent,c,x,y,z,r,rot=0){
  const o=group(parent,x,y,z)
  o.rotation.y=rot
  const p=pawStamp(o,c,0,0,0,r)
  p.rotation.x=-PI/2
  return o
}
function flowerStickerFace(parent,x,y,z,s,c=berry,center=honey){
  const f=group(parent,x,y,z)
  f.scale.setScalar(s)
  for(let i=0;i<5;i++){
    const a=i*TAU/5
    ball(f,c,sin(a)*.40,cos(a)*.40,0,.30,.36,.10,7)
  }
  ball(f,center,0,0,.07,.26,.26,.10,8)
  return f
}
function rosetteFace(parent,x,y,z,r){
  const p=group(parent,x,y,z)
  const cols=[berry,honey,card,jade,cream]
  for(let i=0;i<10;i++){
    const a=i*TAU/10
    const petal=box(p,cols[i%5],sin(a)*r*.50,cos(a)*r*.50,0,r*.36,r*.62,.028,.012)
    petal.rotation.z=-a
  }
  faceDisc(p,card,0,0,.03,r*.40,.04)
  faceDisc(p,jade,0,0,.055,r*.28,.035)
  faceDisc(p,honey,0,0,.075,r*.14,.03)
  return p
}
// Flat cut-paper animal prints for the blueprint wall.
function motif(parent,id,x,y,z,s=1){
  const p=group(parent,x,y,z)
  p.scale.setScalar(s)
  if(id==='bunny'){
    for(const d of [-1,1]){
      const ear=ball(p,card,d*.28,.68,.015,.14,.44,.09,8); ear.rotation.z=-d*.14
      const inner=ball(p,blush,d*.28,.69,.07,.068,.28,.045,7); inner.rotation.z=-d*.14
    }
    ball(p,card,0,-.12,.015,.50,.46,.11,12)
    ball(p,milk,0,-.20,.085,.32,.28,.06,10)
    ball(p,ink,-.18,.02,.095,.075,.085,.05,7)
    ball(p,ink,.18,.02,.095,.075,.085,.05,7)
    ball(p,berry,0,-.07,.115,.065,.05,.04,7)
    ball(p,blush,-.32,-.10,.07,.095,.065,.045,7)
    ball(p,blush,.32,-.10,.07,.095,.065,.045,7)
  }else if(id==='fox'){
    for(const d of [-1,1]){
      const ear=ball(p,coral,d*.38,.64,.015,.19,.28,.09,8); ear.rotation.z=-d*.32
      ball(p,ink,d*.45,.80,.015,.075,.075,.06,8)
      const inner=ball(p,card,d*.38,.62,.075,.09,.16,.045,7); inner.rotation.z=-d*.32
    }
    ball(p,coral,0,-.10,.015,.50,.44,.11,12)
    ball(p,milk,0,-.24,.08,.36,.24,.06,9)
    ball(p,ink,-.18,.02,.095,.075,.085,.05,7)
    ball(p,ink,.18,.02,.095,.075,.085,.05,7)
    ball(p,ink,0,-.11,.115,.07,.055,.04,7)
  }else if(id==='panda'){
    for(const d of [-1,1]) ball(p,ink,d*.40,.58,.015,.18,.18,.09,9)
    ball(p,milk,0,-.06,.015,.50,.48,.11,12)
    ball(p,ink,-.18,.06,.09,.13,.155,.05,8)
    ball(p,ink,.18,.06,.09,.13,.155,.05,8)
    ball(p,milk,-.18,.07,.12,.035,.04,.025,6)
    ball(p,milk,.18,.07,.12,.035,.04,.025,6)
    ball(p,ink,0,-.13,.115,.065,.05,.04,7)
    ball(p,blush,-.32,-.10,.085,.075,.05,.04,6)
    ball(p,blush,.32,-.10,.085,.075,.05,.04,6)
  }else if(id==='whale'){
    const t1=ball(p,skyDeep,-.50,.14,.015,.15,.22,.09,8); t1.rotation.z=.45
    const t2=ball(p,skyDeep,-.63,.26,.015,.11,.14,.08,8); t2.rotation.z=.3
    ball(p,skyDeep,0,-.20,.015,.52,.38,.11,12)
    ball(p,card,0,-.31,.075,.38,.17,.06,9)
    const fl=ball(p,sky,.06,-.02,.09,.16,.10,.06,8); fl.rotation.z=-.3
    ball(p,ink,-.26,-.08,.095,.065,.075,.045,7)
    ball(p,blush,-.36,-.16,.08,.07,.05,.04,6)
  }else{
    for(const [sx,sy,rot] of [[-.02,.48,0],[.26,.36,-.35],[-.18,.34,.25]]){
      const sp=ball(p,honey,sx,sy,.015,.112,.18,.08,8); sp.rotation.z=rot
    }
    ball(p,leaf,0,-.14,.015,.50,.44,.11,12)
    ball(p,card,0,-.26,.08,.32,.22,.055,9)
    const tail=ball(p,leafDark,.44,-.02,.02,.16,.22,.085,8); tail.rotation.z=-.45
    ball(p,ink,-.20,-.02,.095,.07,.08,.05,7)
    ball(p,blush,-.30,-.12,.08,.08,.055,.04,6)
  }
  return p
}

const shadeSpots=[
  [-6.72,.78,1.05,1.62,.55],[-6.28,2.62,.52,.52,.42],
  [6.90,.40,1.28,.62,.58],[6.62,3.12,.98,.86,.5],
  [-6.72,-4.36,1.3,.7,.5],[4.85,-4.36,1.3,.72,.46],
  [2.72,-4.48,1.1,.58,.46],[6.95,-4.3,.65,.62,.44],[-6.85,3.5,.62,.6,.44]
]
function warmth(x,z){
  let f=1-.37*exp(-Math.min(z+5,8-Math.abs(x))*4.2)
  for(const [cx,cz,rx,rz,st] of shadeSpots){
    const u=(x-cx)/rx,v=(z-cz)/rz
    if(Math.abs(u)<2.2&&Math.abs(v)<2.2)f*=1-st*exp(-1.7*(u*u+v*v))
  }
  return f
}
function floor(g){
  box(g,bark,0,-.17,0,16.32,.18,10.32,.05)
  box(g,caramel,0,-.11,0,16.24,.13,10.26,.04)
  box(g,oak,0,-.045,0,16.08,.09,10.08,.03)
  const tones=[0xffd7a0,0xfcd096,0xffdba8,0xf9c98d,0xfdd29b]
  const rng=randomSequence(91)
  for(let row=0;row<16;row++){
    const zc=-5+(row+.5)*.625
    const knotRow=row%3===1
    const kx=-6.4+((row*2.71)%11.8), kz=zc+(row%2?.08:-.1)
    for(let col=0;col<5;col++){
      const w=3.2, xc=-8+(col+.5)*w
      const geo=new T.PlaneGeometry(w-.016,.61,10,4)
      const p=geo.attributes.position, colors=[]
      for(let k=0;k<p.count;k++){
        const x=xc+p.getX(k), z=zc-p.getY(k)
        const kd=Math.hypot(x-kx,z-kz)
        const f=warmth(x,z)*(1+.036*cos(row*1.9+x*.7+z*.5))*(knotRow?.84+.16*Math.min(1,kd/.11):1)
        colors.push(f,f,f)
      }
      geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
      const o=mesh(g,geo,tones[(row+col*2+Math.floor(rng()*2))%tones.length],xc,.002,zc)
      o.rotation.x=-PI/2
    }
  }
  box(g,0xdd8f4a,0,-.055,5.06,16.3,.16,.16,.03)
  box(g,card,0,.005,5.15,16.32,.035,.07,.012)
  mat(g)
}
// Patchwork paper mat in the middle of the room.
function mat(g){
  const m=group(g,.05,.0075,1.95)
  sheet(m,deepJade,0,0,0,4.46,3.46,.16,.0018,.0006)
  sheet(m,jade,0,.0016,0,4.12,3.12,.14,.0018,.0006)
  sheet(m,honey,0,.0032,0,3.76,2.76,.12,.0018,.0006)
  sheet(m,cream,0,.0048,0,3.50,2.50,.10,.0018,.0006)
  sheet(m,0xf7e3b9,0,.0064,0,3.18,2.18,.08,.0018,.0006)
  sheet(m,0xfff9ec,0,.008,0,2.84,1.84,.07,.0018,.0006)
  for(let i=0;i<8;i++){
    const pet=group(m,0,0,0)
    pet.rotation.y=-i*TAU/8
    sheet(pet,i%2?blush:honey,.99,.011,0,.42,.24,.10,.0016,.0005)
  }
  const dots=[berry,cream,jade,honey]
  for(let i=0;i<26;i++){
    const a=i*TAU/26
    flatDisc(m,dots[i%4],cos(a)*1.92,.0118,sin(a)*1.40,.06,.0025,12)
  }
  flatDisc(m,honey,0,.0128,0,.78,.0032,26)
  flatDisc(m,cream,0,.014,0,.62,.0032,24)
  flatDisc(m,jade,0,.0152,0,.46,.0032,22)
  flatDisc(m,card,0,.0164,0,.32,.0028,20)
  flatDisc(m,berry,0,.0174,0,.18,.0028,18)
  flatDisc(m,gold,0,.0183,0,.085,.0026,16)
  const cornerCols=[honey,berry,jade,sky]
  let ci=0
  for(const sx of [-1,1])for(const sz of [-1,1]){
    flatStar(m,cornerCols[ci],sx*1.96,.0115,sz*1.46,.12,.002,ci*.4)
    ci++
  }
}

function windowView(){
  const v=group()
  const wx=-.55, wy=2.26
  box(v,0xcdf3fb,wx,wy-.52,-4.646,2.60,.50,.012,.004)
  ball(v,0xffe486,wx-.95,wy+.55,-4.628,.21,.21,.03,12)
  ball(v,0xfff0ad,wx-.95,wy+.55,-4.618,.125,.125,.02,10)
  for(const [dx,dy,sw] of [[.25,.58,.17],[.44,.54,.13],[.08,.50,.12],[-.30,.28,.11],[-.15,.25,.08]]){
    ball(v,0xffffff,wx+dx,wy+dy,-4.625,sw,sw*.62,.03,9)
  }
  ball(v,0x77cf8f,wx-.82,wy-.64,-4.63,.48,.28,.03,12)
  ball(v,0x8bd68a,wx+.02,wy-.62,-4.628,.72,.30,.03,12)
  ball(v,0x64c182,wx+.80,wy-.58,-4.63,.52,.36,.03,12)
  ball(v,0x4fb579,wx,wy-.84,-4.62,1.30,.12,.03,12)
  const pine=(tx,ty,s,c)=>{
    box(v,bark,tx,ty-.08*s,-4.605,.06*s,.18*s,.022,.008)
    cyl(v,c,tx,ty+.10*s,-4.605,0,.21*s,.32*s,8)
    cyl(v,0x2f8a4c,tx,ty+.26*s,-4.605,0,.155*s,.26*s,8)
  }
  pine(wx+.72,1.72,.9,0x3f9e68)
  pine(wx+.30,1.60,.62,0x2f8a5c)
  pine(wx+1.00,1.58,.5,0x4fa94f)
  return v
}
function patternWall(g){
  const p=group(g,-5.28,2.38,-4.80)
  box(p,wood,0,0,0,3.12,2.14,.12,.05)
  box(p,card,0,0,.055,2.94,1.96,.08,.03)
  box(p,0xfff2da,0,0,.10,2.80,1.82,.05,.02)
  const blueprints=[
    ['bunny',-.91,.46,-.07,gold,0xfff9e8],
    ['fox',0,.48,.05,berry,0xfffdf2],
    ['panda',.91,.45,-.05,jade,0xfff9e8],
    ['whale',-.47,-.47,.06,sky,0xfffdf2],
    ['dino',.47,-.46,-.04,honey,0xfff9e8]
  ]
  blueprints.forEach(([id,dx,dy,rot,pin,paper],i)=>{
    const bp=relief(p,paper,dx,dy,.135,roundedShape(.80,.86,.055),.022,.005)
    bp.rotation.z=rot
    for(const ly of [.17,-.17]){
      const crease=box(p,0xead8b4,dx,dy+ly,.16,.32,.018,.01,.004)
      crease.rotation.z=rot
    }
    const m=motif(p,id,dx,dy,.16,.46)
    m.rotation.z=rot
    for(const s of [-1,1]){
      const tape=box(p,[jade,berry,honey,sky,blush][i],dx+s*.33,dy+.41,.177,.20,.07,.014,.006)
      tape.rotation.z=rot+s*.5
    }
    ball(p,pin,dx,dy+.43,.185,.042,.042,.03,8)
    ball(p,0xfff8e8,dx-.012,dy+.442,.205,.014,.014,.01,6)
  })
  flowerStickerFace(p,1.32,.78,.16,.17,jade,honey)
  flowerStickerFace(p,-1.32,.76,.16,.15,berry,honey)
  flowerStickerFace(p,1.30,-.80,.16,.15,honey,berry)
  flowerStickerFace(p,-1.31,-.78,.16,.17,sky,honey)
}
function walls(g){
  // Back wall with printed stripes and folded paper wainscot.
  box(g,0xfff0d2,0,2.09,-5.09,16.1,4.18,.23,.06)
  for(let i=0;i<20;i++) box(g,0xfbe6bd,-7.5+i*.79,2.67,-4.966,.34,2.82,.02,.008)
  box(g,honey,0,.075,-4.94,16.06,.15,.09,.03)
  for(let i=0;i<24;i++){
    box(g,i%2?0xfff7e2:0xffefcf,-7.70+i*.67,.60,-4.92,.62,.90,.06,.02)
  }
  box(g,honey,0,1.075,-4.88,16.08,.09,.14,.03)
  box(g,card,0,1.155,-4.87,16.10,.075,.16,.02)
  box(g,wood,0,4.13,-4.90,16.12,.16,.30,.05)
  box(g,honey,0,4.225,-4.89,16.14,.07,.34,.03)
  // Low cutaway side walls with posts at the corners.
  for(const s of [-1,1]){
    box(g,honey,s*7.93,.075,.02,.14,.15,10.0,.03)
    for(let j=0;j<12;j++){
      box(g,j%2?0xfff7e2:0xffefcf,s*7.86,.60,-4.55+j*.83,.07,.90,.76,.02)
    }
    box(g,honey,s*7.82,1.075,.02,.16,.09,10.0,.03)
    box(g,card,s*7.80,1.155,.02,.16,.075,10.02,.02)
    box(g,wood,s*7.86,2.08,-4.86,.30,4.16,.30,.06)
    box(g,honey,s*7.86,1.15,-4.86,.33,.09,.33,.03)
    box(g,honey,s*7.86,3.95,-4.86,.33,.09,.33,.03)
    box(g,wood,s*7.86,.66,4.86,.30,1.32,.30,.06)
    box(g,honey,s*7.86,1.34,4.86,.34,.08,.34,.03)
    ball(g,honey,s*7.86,1.46,4.86,.15,.15,.15,10)
  }
  // Window frame and paper scenery.
  const wx=-.55, wy=2.26
  box(g,wood,wx,wy,-4.80,3.36,2.54,.16,.055)
  box(g,card,wx,wy,-4.755,3.18,2.36,.09,.04)
  box(g,skyDeep,wx,wy,-4.70,2.86,2.06,.06,.02)
  box(g,sky,wx,wy,-4.675,2.72,1.92,.04,.015)
  for(const dx of [-.95,0,.95]) box(g,card,wx+dx,wy,-4.60,.075,1.96,.05,.018)
  box(g,card,wx,wy+.06,-4.60,2.86,.075,.05,.018)
  box(g,lightWood,wx,.935,-4.44,3.34,.06,.32,.02)
  box(g,honey,wx,1.00,-4.46,3.56,.10,.46,.04)
  box(g,honey,wx,3.60,-4.66,3.72,.26,.22,.05)
  box(g,cream,wx,3.515,-4.62,3.60,.10,.16,.028)
  for(let i=0;i<9;i++){
    const px=wx-1.60+i*.40
    ball(g,i%2?berry:cream,px,3.415,-4.57,.135,.155,.06,8)
    ball(g,honey,px,3.365,-4.545,.05,.055,.035,6)
  }
  for(const s of [-1,1]){
    const cx=wx+s*1.72
    const cur=group(g,cx,2.26,-4.58)
    for(let j=0;j<3;j++) box(cur,j%2?mint:jade,-s*j*.15,.06,.02,.24,2.36,.11,.045)
    box(cur,honey,-s*.15,.10,.09,.56,.14,.14,.04)
    ball(cur,berry,-s*.13,.10,.17,.09,.09,.07,8)
  }
  patternWall(g)
  return windowView()
}

function stool(g){
  const p=group(g,-6.28,0,2.62)
  cyl(p,oak,0,.055,0,.30,.34,.11,18)
  cyl(p,oak,0,.22,0,.10,.12,.22,10)
  cyl(p,jade,0,.37,0,.34,.32,.10,18)
  cyl(p,cream,0,.46,0,.32,.32,.08,18)
  cyl(p,card,0,.515,0,.29,.30,.045,18)
  pawFlat(p,honey,0,.542,0,.10,.3)
}
function workTable(g){
  const p=group(g,-6.72,0,.78)
  for(const sx of [-1,1])for(const sz of [-1,1]){
    box(p,lightWood,sx*.58,.36,sz*1.10,.14,.68,.14,.05)
    box(p,honey,sx*.58,.035,sz*1.10,.18,.07,.18,.03)
  }
  box(p,oak,0,.665,1.10,1.30,.16,.10,.035)
  box(p,oak,0,.665,-1.10,1.30,.16,.10,.035)
  box(p,oak,-.69,.665,0,.10,.16,2.24,.035)
  box(p,oak,.69,.665,0,.10,.16,2.24,.035)
  box(p,lightWood,0,.19,0,1.26,.06,2.30,.02)
  box(p,oak,0,.735,0,1.52,.09,2.64,.04)
  box(p,card,0,.792,0,1.58,.04,2.70,.016)
  // Lower shelf storage: card stack with paper band and a small basket.
  box(p,card,-.28,.27,.15,.60,.09,.88,.022)
  box(p,berry,-.28,.27,.15,.10,.12,.90,.018)
  cyl(p,honey,.40,.30,-.52,.18,.15,.16,12)
  for(let i=0;i<3;i++){
    const x=.31+i*.09
    stick(p,[jade,berry,sky][i],[x,.36,-.52],[x+.02,.56,-.56+i*.04],.035)
  }
  // Cutting mat with printed grid.
  sheet(p,jade,.02,.814,.26,1.02,1.56,.10,.008,.002)
  for(const dx of [-.315,-.105,.105,.315]){
    sheet(p,mint,.02+dx,.824,.26,.024,1.40,.008,.003,.0008)
  }
  for(const dz of [-.52,-.26,0,.26,.52]){
    sheet(p,mint,.02,.824,.26+dz,.90,.024,.008,.003,.0008)
  }
  // Blueprint card with a flat paper bunny.
  const bp=group(p,-.06,.822,.06)
  bp.rotation.y=.10
  sheet(bp,card,0,0,0,.70,.86,.035,.006,.0015)
  for(const dz of [-.24,0,.24]){
    sheet(bp,gold,0,.0075,dz,.32,.018,.006,.002,.0006)
  }
  const lay=group(bp,0,.010,.04)
  lay.rotation.x=-PI/2
  motif(lay,'bunny',0,0,0,.24)
  // Scissors, tape, glue and paper scraps.
  flatStrip(p,0x8fb3c6,.27,.828,1.02,.07,.50,.42,.009,.03)
  flatStrip(p,0x8fb3c6,.42,.828,.99,.07,.50,-.42,.009,.03)
  flatDisc(p,berry,.155,.842,.75,.055,.02,14)
  flatDisc(p,berry,.525,.842,.72,.055,.02,14)
  flatDisc(p,gold,.30,.846,.91,.034,.024,14)
  const tape=torus(p,card,-.44,.846,1.10,.095,.038)
  tape.rotation.x=PI/2
  const core=torus(p,honey,-.44,.862,1.10,.058,.02)
  core.rotation.x=PI/2
  cyl(p,card,-.42,.90,.85,.055,.065,.16,12)
  cyl(p,honey,-.42,1.02,.85,.03,.045,.08,10)
  box(p,jade,-.42,.90,.915,.09,.07,.02,.008)
  flatStrip(p,berry,-.26,.826,1.22,.16,.12,.3,.004,.02)
  flatStrip(p,honey,-.08,.826,1.18,.16,.12,-.4,.004,.02)
  flatStrip(p,jade,-.36,.826,1.06,.14,.11,.7,.004,.02)
  // Pen cup with three colored pencils.
  cyl(p,honey,-.56,.897,.62,.085,.075,.17,14)
  stick(p,berry,[-.58,.94,.62],[-.64,1.18,.56],.018)
  stick(p,jade,[-.55,.95,.63],[-.52,1.20,.68],.018)
  stick(p,gold,[-.57,.94,.65],[-.62,1.16,.72],.018)
  // Paper roll rack at the back of the table.
  box(p,honey,0,.838,-1.02,1.24,.055,.26,.022)
  const rolls=[[jade,-.42,.62],[berry,-.14,.74],[sky,.14,.68],[honey,.42,.58]]
  for(const [c,dx,h] of rolls){
    const top=.8655+h
    cyl(p,c,dx,.8655+h/2,-1.02,.105,.105,h,14)
    flatDisc(p,cream,dx,top+.004,-1.02,.052,.012,14)
  }
  // Small paper star near the front edge.
  flatStar(p,honey,.50,.823,1.02,.11,.008,.35)
}

function friendShelf(g){
  const p=group(g,6.90,0,.40)
  box(p,oak,0,.06,0,1.96,.12,.72,.04)
  box(p,caramel,0,.30,0,1.88,.38,.66,.05)
  box(p,card,0,.30,.34,1.70,.32,.055,.022)
  for(const s of [-1,1]){
    box(p,lightWood,s*.43,.30,.375,.78,.24,.055,.022)
    ball(p,jade,s*.43,.30,.41,.055,.055,.04,8)
    starFace(p,s<0?honey:berry,s*.75,.32,.405,.055,.012)
  }
  box(p,honey,0,.505,0,1.96,.05,.70,.03)
  box(p,cream,0,.505,.355,2.00,.06,.055,.02)
  box(p,0xfff1d4,0,1.56,-.285,1.94,2.12,.07,.03)
  for(let i=0;i<4;i++) for(const s of [-1,1]){
    faceDisc(p,0xffe3b0,s*(.26+i*.12),2.22,-.245,.032,.014,10)
  }
  for(const s of [-1,1]){
    box(p,lightWood,s*.88,1.56,.04,.12,2.12,.62,.04)
    box(p,honey,s*.805,1.56,.05,.045,2.0,.60,.016)
  }
  box(p,honey,0,1.535,0,1.94,.07,.68,.03)
  box(p,cream,0,1.535,.355,1.98,.055,.055,.02)
  box(p,honey,0,2.55,0,1.96,.09,.72,.035)
  box(p,cream,0,2.60,0,2.00,.04,.76,.018)
  box(p,honey,0,2.84,-.02,1.22,.34,.16,.07)
  box(p,card,0,2.84,.065,1.02,.24,.05,.02)
  rosetteFace(p,0,2.84,.11,.19)
  starFace(p,honey,-.50,2.84,.105,.10,.02,0)
  starFace(p,berry,.50,2.84,.105,.10,.02,.2)
  for(let i=0;i<9;i++){
    const px=-.88+i*.22
    ball(p,i%2?berry:cream,px,2.45,.37,.105,.13,.06,8)
    ball(p,honey,px,2.405,.38,.045,.05,.035,6)
  }
  const mountCols=[jade,berry,honey,sky,leaf]
  paperDisplaySlots.forEach((slot,i)=>{
    const lx=slot.x-6.90, lz=slot.z-.40
    faceDisc(p,mountCols[i],lx,slot.y+.30,-.235,.27,.05)
    faceDisc(p,card,lx,slot.y+.30,-.205,.20,.03)
    const topY=slot.y+.003, baseY=slot.y>1?1.57:.53, h=topY-baseY
    if(h>.005){
      cyl(p,card,lx,baseY+h/2,lz,.175,.19,h,16)
      flatDisc(p,honey,lx,topY-.006,lz,.185,.012,16)
    }
  })
}

function basket(parent,x,y,z){
  const b=group(parent,x,y,z)
  const cols=[caramel,lightWood,caramel,lightWood,caramel]
  for(let i=0;i<5;i++){
    cyl(b,cols[i],0,.075+i*.122,0,.33+i*.027,.30+i*.027,.135,16)
  }
  flatDisc(b,0x9a5a32,0,.628,0,.36,.05,18)
  const rim=torus(b,honey,0,.675,0,.425,.04)
  rim.rotation.x=PI/2
  pawStamp(b,0xfff6e0,0,.29,.375,.10)
  const rolls=[
    [jade,[-.08,.58,.02],[-.34,1.06,.12]],
    [berry,[.02,.58,-.06],[.18,1.18,-.22]],
    [sky,[.10,.58,.04],[.42,1.00,.14]],
    [honey,[-.02,.60,.08],[-.08,1.14,.36]],
    [card,[.05,.58,.05],[.22,1.06,.34]]
  ]
  for(const [c,a,bp] of rolls){
    stick(b,c,a,bp,.085,.085,12)
    const mx=a[0]+(bp[0]-a[0])*.62, my=a[1]+(bp[1]-a[1])*.62, mz=a[2]+(bp[2]-a[2])*.62
    const bx=a[0]+(bp[0]-a[0])*.68, by=a[1]+(bp[1]-a[1])*.68, bz=a[2]+(bp[2]-a[2])*.68
    stick(b,0xfff6e0,[mx,my,mz],[bx,by,bz],.093,.093,12)
  }
}
function stickerJar(parent,x,y,z,s,cols){
  const j=group(parent,x,y,z)
  j.scale.setScalar(s)
  cyl(j,0xcdf2f0,0,.20,0,.20,.17,.40,16)
  cols.forEach((c,i)=>{
    const a=i*TAU/cols.length+.4
    ball(j,c,sin(a)*.155,.10+(i%3)*.085,cos(a)*.155,.055,.055,.04,7)
  })
  cyl(j,honey,0,.43,0,.215,.21,.08,16)
  cyl(j,cream,0,.475,0,.16,.17,.03,14)
  ball(j,berry,0,.50,0,.06,.05,.06,8)
  faceDisc(j,card,0,.20,.175,.115,.03,16)
  starFace(j,honey,0,.20,.196,.065,.015)
}
function paperStack(parent,x,y,z,s,rot,band){
  const g=group(parent,x,y,z)
  g.rotation.y=rot
  g.scale.setScalar(s)
  for(let i=0;i<4;i++){
    box(g,i%2?card:milk,0,.03+i*.05,0,.62,.045,.46,.016).rotation.y=(i%2?1:-1)*.04
  }
  box(g,band,0,.115,0,.11,.24,.50,.02)
  box(g,gold,0,.21,0,.24,.018,.05,.007)
}
function starSign(parent,x,y,z){
  const g=group(parent,x,y,z)
  g.rotation.y=-.22
  box(g,lightWood,0,.025,0,.36,.05,.16,.02)
  box(g,honey,0,.17,0,.05,.26,.06,.02)
  box(g,card,0,.42,.01,.42,.36,.06,.025)
  starFace(g,berry,0,.42,.05,.13,.02)
  ball(g,honey,-.10,.49,.065,.03,.03,.02,6)
  ball(g,honey,.10,.35,.065,.03,.03,.02,6)
}
function materialCorner(g){
  const p=group(g,6.62,0,3.12)
  flatDisc(p,deepJade,0,.008,0,.86,.006,28)
  flatDisc(p,jade,0,.011,0,.76,.005,26)
  flatDisc(p,mint,0,.0135,0,.62,.005,24)
  flatDisc(p,cream,0,.016,0,.48,.004,22)
  flatDisc(p,card,0,.018,0,.34,.004,20)
  basket(p,-.16,.020,-.12)
  stickerJar(p,-.58,.004,.52,.88,[berry,honey,jade,sky])
  stickerJar(p,.42,.004,.50,.72,[sky,berry,honey,leaf])
  paperStack(p,-.42,.003,-.82,.85,.18,jade)
  paperStack(p,.52,.003,-.64,.68,-.28,berry)
  starSign(p,-.06,.003,.66)
}

function lyingRoll(parent,c,x,y,z,len=.64,r=.10){
  const o=cyl(parent,c,x,y,z,r,r,len,14)
  o.rotation.x=PI/2
  faceDisc(parent,cream,x,y,z+len/2+.004,r*.55,.016,14)
  const band=cyl(parent,0xfff6e0,x,y,z+.10,r+.007,r+.007,.085,14)
  band.rotation.x=PI/2
}
function lowChest(g){
  const p=group(g,-6.72,0,-4.36)
  box(p,oak,0,.06,0,1.72,.12,.94,.04)
  box(p,caramel,0,.44,0,1.64,.68,.86,.05)
  box(p,card,0,.44,.435,1.46,.58,.055,.022)
  for(const s of [-1,1]){
    box(p,0xfff4dd,s*.36,.44,.47,.68,.54,.05,.02)
    ball(p,jade,s*.10,.45,.50,.05,.05,.04,8)
    starFace(p,s<0?honey:berry,s*.36,.66,.495,.06,.012)
  }
  box(p,cream,0,.81,0,1.74,.07,.94,.03)
  // Rolled cardstock stacked on top.
  for(let i=0;i<3;i++) lyingRoll(p,[jade,berry,honey][i],-.52+i*.52,.945,-.02)
  for(let i=0;i<2;i++) lyingRoll(p,[sky,cream][i],-.26+i*.52,1.118,-.02)
  // Slim folded card stack at the right end.
  for(let i=0;i<3;i++){
    box(p,i%2?card:milk,.73,.86+i*.045,.10,.20,.04,.56,.014).rotation.y=i%2?.08:-.08
  }
}
function origamiBench(g){
  const p=group(g,4.85,0,-4.36)
  box(p,oak,0,.055,0,1.78,.11,.86,.04)
  box(p,caramel,0,.31,0,1.68,.44,.78,.05)
  for(let i=0;i<9;i++){
    ball(p,i%2?jade:cream,-.72+i*.18,.50,.385,.085,.10,.06,8)
  }
  box(p,honey,0,.555,0,1.76,.05,.86,.03)
  box(p,cream,0,.595,0,1.72,.04,.82,.016)
  // Fan of folded origami squares.
  const stack=group(p,-.55,.615,.02)
  stack.rotation.y=.24
  const cols=[berry,honey,jade,sky,blush,cream]
  cols.forEach((c,i)=>{
    const turn=group(stack,0,0,0)
    turn.rotation.y=(i-2.5)*.09
    sheet(turn,c,0,.001+i*.0062,0,.30,.30,.035,.0065,.002)
  })
  flatStar(p,honey,-.28,.618,-.27,.12,.012,.3)
  ball(p,berry,-.15,.632,.26,.075,.03,.055,8)
  // Paper lantern.
  const lan=group(p,-.02,.615,-.02)
  cyl(lan,honey,0,.02,0,.16,.18,.04,14)
  ball(lan,0xffd768,0,.20,0,.20,.22,.20,12)
  cyl(lan,honey,0,.40,0,.10,.12,.05,12)
  ball(lan,berry,0,.455,0,.035,.03,.035,8)
  // Origami boat with a folded sail.
  const hull=new T.Shape()
  hull.moveTo(-.30,.18); hull.lineTo(.30,.18); hull.lineTo(.19,0); hull.lineTo(-.19,0); hull.closePath()
  relief(p,card,.55,.615,-.15,hull,.30,.012)
  box(p,jade,.55,.70,.15,.44,.035,.02,.008)
  const sail=new T.Shape()
  sail.moveTo(-.22,0); sail.lineTo(.22,0); sail.lineTo(0,.40); sail.closePath()
  relief(p,cream,.55,.785,-.015,sail,.03,.008)
  faceDisc(p,berry,.55,.90,.018,.035,.014,12)
}

function pottedPlant(g,x,y,z,s,potC=caramel,rimC=honey){
  const p=group(g,x,y,z)
  p.scale.setScalar(s)
  cyl(p,potC,0,.20,0,.26,.19,.40,14)
  cyl(p,rimC,0,.42,0,.29,.28,.07,14)
  flatDisc(p,0x6b4630,0,.455,0,.22,.02,14)
  for(let i=0;i<9;i++){
    const stem=group(p,0,.44,0)
    stem.rotation.order='YXZ'
    stem.rotation.set(i<6?.72:.26,i*2.4,0)
    const h=.30+.02*(i%4)
    ball(stem,[leaf,leafDark,forest][i%3],0,h,0,.12,h,.055,7)
  }
}
function supplyCabinet(g){
  const p=group(g,2.72,0,-4.46)
  box(p,oak,0,.05,0,1.42,.10,.62,.035)
  box(p,caramel,0,.32,0,1.34,.46,.56,.04)
  for(const s of [-1,1]){
    box(p,lightWood,s*.31,.32,.285,.58,.30,.055,.022)
    ball(p,jade,s*.31,.32,.325,.05,.05,.035,8)
  }
  box(p,honey,0,.595,0,1.42,.07,.64,.03)
  for(const s of [-1,1]){
    box(p,lightWood,s*.64,1.78,-.02,.13,2.36,.56,.04)
  }
  box(p,0xfff1d4,0,1.78,-.275,1.20,2.34,.06,.025)
  for(const y of [1.12,1.78,2.44]){
    box(p,honey,0,y,0,1.30,.055,.54,.02)
  }
  box(p,honey,0,2.94,0,1.46,.07,.64,.03)
  box(p,card,0,2.985,0,1.40,.03,.60,.012)
  // Bottom compartment: card stack and a mini roll basket.
  for(let i=0;i<4;i++){
    box(p,i%2?card:sky,-.30,.66+i*.045,0,.46,.04,.38,.014).rotation.y=(i%2?1:-1)*.05
  }
  cyl(p,honey,.30,.755,0,.18,.15,.24,12)
  for(let i=0;i<3;i++){
    const x=.22+i*.08
    stick(p,[jade,berry,honey][i],[x,.82,-.02],[x+.03,1.03,-.06+i*.05],.04,.04,10)
  }
  // Second shelf: upright paper rolls.
  const sheetCols=[jade,berry,sky,honey,cream]
  sheetCols.forEach((c,i)=>{
    const x=-.44+i*.22, top=1.1475+.46
    cyl(p,c,x,1.1475+.23,0,.095,.095,.46,14)
    flatDisc(p,0xfff6e0,x,top+.005,0,.05,.012,12)
  })
  // Third shelf: sticker jars.
  stickerJar(p,-.38,1.808,0,.85,[berry,honey,jade])
  stickerJar(p,0,1.808,0,.85,[sky,berry,leaf])
  stickerJar(p,.38,1.808,0,.85,[honey,blush,sky])
  // Top shelf: folded flowers and stars on cards.
  rosetteFace(p,-.38,2.64,.02,.17)
  starFace(p,0,2.66,.02,.15,.025,.15)
  flowerStickerFace(p,.38,2.64,.02,.19,berry,honey)
  // Cabinet top decorations.
  flatStar(p,honey,-.32,2.998,.04,.16,.014,.25)
  pottedPlant(p,.36,3.0,0,.32,jade,mint)
}

function bunting(g){
  const path=new T.QuadraticBezierCurve3(
    new T.Vector3(-7.45,3.98,-4.3),
    new T.Vector3(-.1,3.46,-4.06),
    new T.Vector3(7.45,3.98,-4.3)
  )
  mesh(g,new T.TubeGeometry(path,26,.022,6),wood)
  const shape=new T.Shape()
  shape.moveTo(-.17,0); shape.lineTo(.17,0); shape.lineTo(0,-.30); shape.closePath()
  const cols=[berry,cream,jade,honey,sky,blush]
  for(let i=0;i<27;i++){
    const u=.03+i*(.94/26)
    const pt=path.getPoint(u), tan=path.getTangent(u)
    const flag=relief(g,cols[i%6],pt.x,pt.y-.02,pt.z,shape,.024,.01)
    flag.rotation.z=Math.atan2(tan.y,tan.x)
  }
  return path
}
function hangingMobile(x,y,z,colors){
  const root=group(null,x,y,z)
  const g=group()
  stick(g,wood,[0,.04,0],[0,-.42,0],.012)
  stick(g,honey,[-.25,-.42,0],[.25,-.42,0],.022)
  for(let i=0;i<3;i++){
    const px=(i-1)*.23, drop=[.20,.28,.22][i]
    stick(g,card,[px,-.42,0],[px,-.42-drop,0],.008)
    starFace(g,colors[i],px,-.42-drop-.13,0,.13,.03,i%2?.16:-.12)
  }
  root.add(batch(g))
  return root
}
function pinwheel(scene,x,y,z){
  const root=group(scene,x,y,z)
  const g=group()
  flatDisc(g,caramel,0,.035,0,.20,.07,16)
  stick(g,honey,[0,.06,0],[0,.46,0],.022)
  root.add(batch(g))
  const tilt=group(root,0,.46,0)
  tilt.rotation.y=-.18
  const wheel=group(tilt,0,0,.03)
  const w=group()
  const blade=new T.Shape()
  blade.moveTo(0,0); blade.lineTo(-.03,.30); blade.lineTo(.24,.10); blade.closePath()
  const hi=new T.Shape()
  hi.moveTo(0,0); hi.lineTo(.24,.10); hi.lineTo(.10,.12); hi.closePath()
  for(let i=0;i<4;i++){
    const b=group(w,0,0,0)
    b.rotation.z=i*PI/2
    relief(b,[berry,jade,honey,sky][i],0,0,0,blade,.035,.008)
    relief(b,card,0,0,.037,hi,.012,.004)
  }
  faceDisc(w,gold,0,0,.052,.065,.04,14)
  wheel.add(batch(w))
  return wheel
}

export function buildWorkshop(scene){
  const room=group()
  floor(room)
  const view=walls(room)
  workTable(room)
  stool(room)
  friendShelf(room)
  materialCorner(room)
  lowChest(room)
  origamiBench(room)
  supplyCabinet(room)
  pottedPlant(room,6.95,0,-4.22,1.4,caramel,honey)
  pottedPlant(room,-6.85,0,3.52,1.12,jade,mint)
  pottedPlant(room,-1.9,1.05,-4.50,.42,berry,blush)
  const path=bunting(room)
  // Christmas overlay: a tree under the blueprint wall, presents at its foot,
  // a gift on the work table, a wreath beside the window and lights above it.
  const xg=group()
  xmasTree(xg,{x:-4.7,y:0,z:-3.6,scale:.55})
  giftBox(xg,{x:-3.98,y:0,z:-3.88,w:.3,h:.25,d:.3,color:0xe5324c,ribbon:0xffc654}).rotation.y=.35
  giftBox(xg,{x:-4.88,y:0,z:-2.98,w:.26,h:.22,d:.26,color:0x2f8f5b,ribbon:0xffc654}).rotation.y=-.3
  giftBox(xg,{x:-6.22,y:.812,z:.06,w:.26,h:.22,d:.26,color:0xffc654,ribbon:0xe5324c}).rotation.y=.2
  wreath(xg,{x:-2.98,y:2.35,z:-4.86,r:.36})
  const coords=[]
  const palette=[0xffdb70,0xfff6e8,0xff5062,0x3fa36a]
  ;[[-4.23,.25,-3.4],[-5.06,.41,-3.47],[-4.49,.58,-3.99],[-4.62,.74,-3.28],[-4.99,.91,-3.79],[-4.44,1.07,-3.64],[-4.85,1.24,-3.41],[-4.71,1.4,-3.76]]
    .forEach(([x,y,z],i)=>coords.push([x,y,z,palette[i%4]]))
  let prev=null
  for(let i=0;i<9;i++){
    const t=i/8,x=-2.3+3.5*t,y=3.76+.05*Math.sin(Math.PI*t),z=-4.48
    if(prev)stick(xg,0x2f8f5b,prev,[x,y,z],.026,.026,6)
    prev=[x,y,z]
    coords.push([x,y-.09,z+.03,[0xffdb70,0xfff6e8,0xff5062][i%3]])
  }
  const shop=batch(room)
  shop.name='paper workshop'
  const xmas=batch(xg)
  xmas.name='paper workshop christmas'
  xmas.visible=false
  scene.add(shop,xmas)
  if(view){
    const vm=batch(view)
    vm.castShadow=vm.receiveShadow=false
    scene.add(vm)
  }
  const p1=path.getPoint(.30), p2=path.getPoint(.86)
  const mobile1=hangingMobile(p1.x,p1.y-.02,p1.z,[jade,berry,honey])
  const mobile2=hangingMobile(p2.x,p2.y-.02,p2.z,[sky,blush,honey])
  scene.add(mobile1,mobile2)
  const spin=pinwheel(scene,.72,1.05,-4.48)
  const xmasGlow=xmasLights(scene,coords)
  function setTheme(theme){
    const on=isChristmas(theme)
    xmas.visible=on
    xmasGlow.node.visible=on
  }
  let last=0, spinPhase=0
  return {
    update(t,happy){
      const dt=Math.min(.1,Math.max(0,t-last))
      last=t
      spinPhase+=dt*(happy?7.5:2.5)
      spin.rotation.z=spinPhase
      for(const [m,ph] of [[mobile1,0],[mobile2,1.7]]){
        m.rotation.z=.055*sin(t*.92+ph)+(happy?.03*sin(t*5.5+ph):0)
        m.rotation.x=.036*sin(t*.71+ph*1.4)
      }
      xmasGlow.update(t)
    },
    setTheme
  }
}
