import * as T from 'three'
import {group, mesh, ball, box, cyl, stick, batch, TAU, randomSequence} from './shapes.js'
import {roomTilt} from './indoorWalk.js'
import {icon} from './icons.js'

// Where the girl, her companion and the clickable spots live in the fourth
// indoor room. Coordinates use the same 17.4 × 11.6 room space as the cottage,
// store and library, so floorPoint() and the camera need no special case.
// The bank is now a vintage "time bank archive": a centred curved counter with
// the owl behind it (x=0). `tasks` and `achievements` sit on the counter's
// two inner stands (left / right of the owl); `left` / `right` stay on the
// walkable side wings so the room walk still has two side goals.
// Deep ink-green glass digital clocks shared by the 26 numeral clocks. No external
// font: a bold rounded system stack is drawn into a high-res canvas (browser) or a
// small DataTexture fallback (Node). Warm-gold main digits, mint seconds / right
// cabinet, brass-gold colons, wide letter + group spacing (see drawGlassFace).
export const GLASS_FONT='"Arial Rounded MT Bold","Avenir Next","Trebuchet MS","Segoe UI",Arial,sans-serif'
export const GLASS_CLOCKS='ink-glass'
export const GLASS_COLORS={gold:'#ffe2a0',mint:'#b8f3dc',colon:'#f6d488',glass:'#0b1e1b',glassTop:'#143b34',glassDeep:'#050d0b',wood:'#3a261b',brass:'#c99c55'}
export const GLASS_STYLE={style:GLASS_CLOCKS,font:GLASS_FONT,...GLASS_COLORS}
export const GLASS_SPECS={
  wallHMS:{w:2.16,h:.66,canvasW:1024,canvasH:322},
  deskHM:{w:1.2,h:.48,canvasW:640,canvasH:256},
  box:{w:.98,h:.40,canvasW:512,canvasH:209}
}

// 24 fixed random HH:MM times for the archive boxes: a fixed seed gives the
// same list on every visit; they are all distinct, never sorted, and never the
// local minute at load time (nor the following minute). They are static and
// never follow the real clock.
export function minutesToHM(mins){
  return String(Math.floor(mins/60)).padStart(2,'0')+':'+String(mins%60).padStart(2,'0')
}
export const archiveClockTimes=(()=>{
  const rng=randomSequence(0x51A7C0DE)
  const fmt=d=>String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')
  const t0=new Date(),skip=new Set([fmt(t0),fmt(new Date(t0.getTime()+60000))])
  const out=[],seen=new Set()
  while(out.length<24){
    const mins=Math.floor(rng()*1440),t=minutesToHM(mins)
    if(seen.has(mins)||skip.has(t))continue
    seen.add(mins);out.push(t)
  }
  return out
})()

// Where the girl, her companion and the clickable spots live in the fourth
// indoor room. The clock hall is now split in two by a full-length counter:
// the entrance side (z > counter front) is the customer floor; the owl, the
// pendulum clock and the archive wall behind it are staff-only and unreachable.
export const bankSpots={
  girl:[.15,3.5],
  pet:[-1.55,3.42],
  owl:[0,-1.15],
  tasks:[-1.5,.1],
  achievements:[1.5,.1],
  left:[-4.6,2.4],
  right:[4.6,2.4]
}

// The eight counter items in the exact left → right order requested:
// hourglass · brass clock · time-contract scroll · daily-task stand ·
// achievement books · silver quill · brass seal · starlight jar.
// On the long straight counter the six decorative pieces are spread out a
// little; the two interactive stands stay near the owl (left / right).
export const bankCounterItems=[
  {id:'hourglass',x:-3.93,z:.10},
  {id:'deskClock',x:-3.33,z:.10},
  {id:'scroll',x:-2.70,z:.10},
  {id:'tasks',x:-1.50,z:.10},
  {id:'books',x:1.50,z:.10},
  {id:'quill',x:2.70,z:.10},
  {id:'seal',x:3.33,z:.10},
  {id:'starJar',x:3.93,z:.10}
]

// Layout shared by the built clock hall and the revision tests.
export const bankLayout={
  wall:{back:-4.64,side:6.56,top:4.7,wainscotTop:1.08},
  // full-length deep-brown wood-grain counter: 13.0 wide, wall to wall, top y=1.0,
  // z from -.36 to .56. It seals the customer floor from the staff area.
  counter:{x:0,z:.10,depth:.92,length:13.0,x1:-6.5,x2:6.5,top:1.0,back:-.36,front:.56},
  owl:{x:0,y:.08,z:-1.15,scale:.80},
  counterItems:bankCounterItems,
  archive:{
    cabinets:[{x1:-6.05,x2:-1.42,top:3.72},{x1:1.42,x2:6.05,top:3.72}],
    tiers:4,itemsPerTier:4,boxes:24,capsules:8,boxW:1.05,boxH:.54,screenW:.98,screenH:.40,screenZ:-3.963,
    shelfY:[.48,1.28,2.08,2.88],tierY:[.79,1.59,2.39,3.19],
    // 24 random HH:MM for the metal archive boxes, in reading order: left
    // cabinet (top box row → bottom), then right cabinet. Capsules stay unnumbered.
    boxClocks:(()=>{
      const out=[]
      for(const cab of [{x1:-6.05,x2:-1.42},{x1:1.42,x2:6.05}]){
        const cx=(cab.x1+cab.x2)/2
        for(const ty of [2.39,1.59,.79])for(const dx of [-1.645,-.548,.548,1.645])out.push({x:cx+dx,y:ty})
      }
      return out.map((o,i)=>({...o,time:archiveClockTimes[i]}))
    })()
  },
  // faint blue spacetime portal arch in the middle of the back wall. Its centre
  // now holds a big analog local-time clock; the clock and 14 floating stars bob
  // together (amp .07 world, 2.8 s period). The old rim beads still drift.
  portal:{x:0,bottom:.2,spring:2.66,outerHalf:1.34,innerHalf:.96,top:4.0,
    glowInner:.985,glowOuter:1.065,beads:12,beadSpeed:.052,
    clock:{x:0,y:1.62,r:.56},bob:{amp:.07,period:2.8,stars:14}},
  // six original round wall clocks + four new staggered ones = ten analog clocks
  clocks:[{x:-4.60,y:4.14,r:.34},{x:-2.92,y:4.18,r:.2},{x:-5.82,y:4.18,r:.16},
    {x:4.60,y:4.14,r:.34},{x:2.92,y:4.18,r:.2},{x:5.82,y:4.18,r:.16},
    {x:-3.75,y:4.13,r:.26},{x:3.75,y:4.13,r:.26},{x:-2.18,y:4.18,r:.15},{x:2.18,y:4.18,r:.15}],
  // two live local-time numeral clocks: ONE centred wall HH:MM:SS (warm gold HH:MM +
  // mint seconds) above the portal, plus the desk HH:MM at the left counter end.
  // (The old top wall HH:MM was removed in the deep-glass round.)
  digitalClocks:[
    {id:'wallHMS',kind:'wall',x:0,y:4.33,z:-4.26,w:2.16,h:.66,digits:6,seconds:true,canvasW:1024,canvasH:322,tone:'mixed'},
    {id:'deskHM',kind:'desk',x:-4.93,y:1.33,z:.40,w:1.2,h:.48,digits:4,seconds:false,canvasW:640,canvasH:256,tone:'gold'}
  ],
  // grandfather clock to the owl's right, behind the counter, local time +
  // slow pendulum (amp .14 rad, 2.4 s). Decorative: no hotspot, no sound.
  pendulumClock:{x:2.2,z:-1.55,height:1.95,dialY:1.57,dialR:.28,amp:.14,period:2.4,bobLen:.58,bobR:.105},
  floor:{tile:.68,cols:19,rows:13,colors:[0xfbf4e3,0xe4f0ec],medallion:{x:0,z:2.65,r:1.5}},
  cornerHourglasses:[[-5.95,3.35],[5.95,3.35]],
  // little extras at the counter ends (decorative only; no hotspots, no sound)
  decor:{pocketWatches:[[-6.05,.14],[6.05,.14]],miniHourglasses:[[-5.70,.16],[5.70,.16]]},
  pendant:false
}

// 26 ink-glass clock descriptors (2 live + 24 archive boxes): text, tone, size,
// canvas and colour metadata readable in Node without any canvas.
const glassTone=(tone)=>({tone,colors:{gold:GLASS_COLORS.gold,mint:GLASS_COLORS.mint,colon:GLASS_COLORS.colon}})
bankLayout.glassClocks=[
  ...bankLayout.digitalClocks.map(d=>({id:d.id,kind:d.kind,live:true,style:GLASS_CLOCKS,text:'',w:d.w,h:d.h,canvasW:d.canvasW,canvasH:d.canvasH,font:GLASS_FONT,digits:d.digits,seconds:d.seconds,...glassTone(d.tone)})),
  ...bankLayout.archive.boxClocks.map((c,i)=>({id:'box-'+String(i+1).padStart(2,'0'),kind:'box',live:false,style:GLASS_CLOCKS,text:c.time,w:GLASS_SPECS.box.w,h:GLASS_SPECS.box.h,canvasW:GLASS_SPECS.box.canvasW,canvasH:GLASS_SPECS.box.canvasH,font:GLASS_FONT,digits:4,seconds:false,...glassTone(i<12?'gold':'mint'),x:c.x,y:c.y}))
]

// Hotspot boxes for bankView(): the owl's head+chest, the task stand on the
// counter's left inner side, and the achievement books on its right.
// The task/book boxes sit just outside the owl's box at both target viewports
// (so they may overlap it vertically but never intersect), and each covers
// its countertop prop. CSS moves their labels under the props (see bankView).
export const bankHotspots={
  owl:{x:0,y:1.9,z:-.42,w:1.6,h:1.48},
  tasks:{x:-2.05,y:1.066,z:.10,w:2.0,h:1.4},
  achievements:{x:2.05,y:1.066,z:.10,w:2.0,h:1.4},
  // the transparent hit area over the 3D hourglass (clicking it opens the ledger too)
  hourglass:{x:-4.12,y:1.78,z:.10,w:1.0,h:1.25},
  // the visible "星光流水" book button right under the hourglass (mobile CSS drops it
  // below the task/achievement label row and widens it for its text)
  ledger:{x:-3.93,y:.117,z:.10,w:1.6,h:.66}
}

// The bank room's touch targets, reusing home.css's .home-world / .at-home /
// .furniture / .home-sign / .home-exit classes. Five touch targets:
//  - starBank:owl        transparent hit area over the owl (light nudge only, no panel)
//  - starBank:tasks      today's task stand (unchanged)
//  - starBank:achievements  achievement books (unchanged)
//  - starBank:ledger ×2  the book-icon "星光流水" button under the hourglass AND
//                        the transparent hit area over the 3D hourglass itself
//  - outside             exit (unchanged)
// Plus one NON-interactive text nameplate "星羽" above the owl's head: plain div,
// no icon, no button, no data-act, no tabindex, pointer-events:none.
export function bankView(){
  const sn=Math.sin(roomTilt),cs=Math.cos(roomTilt)
  const anchor=(x,y,z,w,h)=>{
    const cx=x,cy=z*sn-(y-1.55)*cs
    return 'style="--x:'+cx+';--y:'+cy+';--w:'+w+';--h:'+h+'"'
  }
  const button=(act,content,cls,label)=>'<button type="button" data-act="'+act+'" class="'+cls+'" aria-label="'+label+'">'+content+'</button>'
  const spot=(act,ico,label,aria,x,y,z,w,h,cls)=>'<div class="at-home spot-'+cls+'" '+anchor(x,y,z,w,h)+'>'+
    button(act,'<span>'+icon(ico)+label+'</span>','furniture',aria)+'</div>'
  const big=(act,id,title)=>button(act,icon(id)+'<span>'+title+'</span>','big small','出门')
  const o=bankHotspots.owl,t=bankHotspots.tasks,a=bankHotspots.achievements,hg=bankHotspots.hourglass,l=bankHotspots.ledger
  // - The "星羽" nameplate is anchored above the owl's head via --x/--y (same
  //   anchor math as .at-home). It is a plain div with pointer-events:none; on
  //   phones its top is nudged a little higher so it still clears the 44px owl box.
  // - The old "猫头鹰管理员" button+icon is gone. The owl hit area is an empty
  //   transparent .at-home button (starBank:owl, aria "摸摸星羽").
  // - The ledger button sits just below the hourglass. Its visible pill uses the
  //   same .furniture span recipe as 宝石柜 / 今日任务 / 成就记录 (same font,
  //   padding, border, shadow and icon ratio) and its top edge is lifted to the
  //   same row as the task/achievement pills. On phones it also shifts left so
  //   the three 85px pills fit in one row; its hotspot overlaps only the
  //   hourglass hotspot (the same starBank:ledger action).
  const npY=(-.42*sn-(3.18-1.55)*cs).toFixed(4)
  const css='<style>'+
    '.bank-world .spot-tasks .furniture span{transform:translateX(calc(.58 * var(--u)))}'+
    '.bank-world .spot-ach .furniture span{transform:translateX(calc(-.58 * var(--u)))}'+
    '.bank-world .spot-ledger{top:calc(50% + var(--y)*var(--u) - .371 * var(--u))}'+
    '.bank-world .spot-owl button{background:transparent}'+
    '.bank-world .owl-nameplate{position:absolute;left:calc(50% + var(--x)*var(--u));top:calc(50% + var(--y)*var(--u));translate:-50% -50%;z-index:4;pointer-events:none;user-select:none;-webkit-user-select:none;white-space:nowrap;font-weight:800;font-size:clamp(13px,1.9vmin,18px);line-height:1.2;letter-spacing:.06em;color:#633720;background:#fff8daee;border:2px solid white;border-radius:100px;padding:.16em .62em .2em;box-shadow:0 3px 1px #834b3540}'+
    '@media(max-width:640px){'+
      '.bank-world .at-home{width:max(44px,var(--w)*var(--u));height:max(44px,var(--h)*var(--u))}'+
      '.bank-world .spot-tasks .furniture span,.bank-world .spot-ach .furniture span{transform:none}'+
      '.bank-world .owl-nameplate{top:calc(50% + var(--y)*var(--u) - .634 * var(--u));font-size:13px;padding:.14em .55em .18em}'+
      '.bank-world .spot-ledger{width:max(44px,4.2 * var(--u));left:calc(50% + var(--x)*var(--u) - 2.20 * var(--u));top:calc(50% + var(--y)*var(--u) - .73 * var(--u))}'+
      '.bank-world .spot-hourglass{top:calc(50% + var(--y)*var(--u) - .30 * var(--u))}'+
    '}</style>'
  return css+
    '<div class="home-world bank-world" data-glass-clocks="'+bankLayout.archive.boxClocks.map(c=>c.time).join(',')+'">'+
    '<div class="at-home spot-owl" '+anchor(o.x,o.y,o.z,o.w,o.h)+'>'+button('starBank:owl','','','摸摸星羽')+'</div>'+
    '<div class="owl-nameplate" style="--x:0;--y:'+npY+'" aria-hidden="true">星羽</div>'+
    spot('starBank:tasks','star','今日任务','查看今日星光任务',t.x,t.y,t.z,t.w,t.h,'tasks')+
    spot('starBank:achievements','star','成就记录','查看星光成就',a.x,a.y,a.z,a.w,a.h,'ach')+
    '<div class="at-home spot-ledger" '+anchor(l.x,l.y,l.z,l.w,l.h)+'>'+button('starBank:ledger','<span>'+icon('book')+'星光流水</span>','furniture ledger-btn','打开星光流水')+'</div>'+
    '<div class="at-home spot-hourglass" '+anchor(hg.x,hg.y,hg.z,hg.w,hg.h)+'>'+button('starBank:ledger','','','点击沙漏查看星光流水')+'</div>'+
    '</div>'+
    '<div class="home-sign">'+icon('bank')+'<b>星光时间银行</b></div>'+
    '<div class="home-exit">'+big('outside','outside','出门')+'</div>'
}

const wood=0xc47c48, bark=0x8f5738, teal=0x167c70, pine=0x1b877b, mint=0x79e0c6, mintLight=0xa9efdc
const gold=0xffbb21, goldLight=0xffdc62, coral=0xff6b52
const {sin,cos,PI}=Math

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
// A round coin facing +z: used for window frames, the door medallion and the
// star coins on the counter.
function disc(parent,color,x,y,z,r,depth=.05,n=28){
  const m=mesh(parent,new T.CylinderGeometry(r,r,depth,n),color,x,y,z)
  m.rotation.x=PI/2
  return m
}
function ring(parent,color,x,y,z,r,tube,n=28){
  return mesh(parent,new T.TorusGeometry(r,tube,7,n),color,x,y,z)
}
function arcShape(cx,cz,r1,r2,a0,a1,seg=26){
  const s=new T.Shape()
  for(let i=0;i<=seg;i++){
    const a=a0+(a1-a0)*i/seg,x=cx+sin(a)*r2,z=cz+cos(a)*r2
    if(i)s.lineTo(x,z);else s.moveTo(x,z)
  }
  for(let i=seg;i>=0;i--){
    const a=a0+(a1-a0)*i/seg,x=cx+sin(a)*r1,z=cz+cos(a)*r1
    s.lineTo(x,z)
  }
  s.closePath();return s
}
// Extrude a shape drawn in the room's x/z plane, standing upright.
function arcSlab(parent,color,shape,h,y,bevel=.04){
  const geo=new T.ExtrudeGeometry(shape,{depth:h,bevelEnabled:!!bevel,bevelSize:bevel,bevelThickness:bevel,bevelSegments:2,curveSegments:4})
  geo.rotateX(PI/2)
  const m=mesh(parent,geo,color,0,y,0)
  return m
}

// Rounded arch standing in the x/y plane: flat jambs from `bottom` up to
// `spring`, then a semicircle of radius `halfWidth` around (cx, spring).
function archPath(cx,halfWidth,bottom,spring){
  const s=new T.Shape()
  s.moveTo(cx-halfWidth,bottom)
  s.lineTo(cx-halfWidth,spring)
  s.absarc(cx,spring,halfWidth,PI,0,true)
  s.lineTo(cx+halfWidth,bottom)
  s.closePath()
  return s
}
// A frame ring for the arched window: outer arch minus a smaller arch hole.
function archRingPath(cx,outerW,innerW,bottom,spring){
  const s=archPath(cx,outerW,bottom,spring)
  const h=new T.Path()
  h.moveTo(cx-innerW,bottom)
  h.lineTo(cx-innerW,spring)
  h.absarc(cx,spring,innerW,PI,0,true)
  h.lineTo(cx+innerW,bottom)
  h.closePath()
  s.holes.push(h)
  return s
}
function archFrame(parent,color,cx,outerW,innerW,bottom,spring,z,depth){
  const geo=new T.ExtrudeGeometry(archRingPath(cx,outerW,innerW,bottom,spring),{depth,bevelEnabled:true,bevelSize:.018,bevelThickness:.016,bevelSegments:2,curveSegments:14})
  return mesh(parent,geo,color,0,0,z)
}

// A soft radial falloff for the daylight pool on the floor. Guarded so the
// interior still builds headlessly in Node (no document) — the pool then
// simply relies on its flat opacity.
let glowTex
function softGlowTexture(){
  if(glowTex!==undefined)return glowTex
  if(typeof document==='undefined'){glowTex=null;return null}
  const c=document.createElement('canvas');c.width=c.height=128
  const x=c.getContext('2d')
  const g=x.createRadialGradient(64,64,3,64,64,64)
  g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.48,'rgba(255,255,255,.58)');g.addColorStop(1,'rgba(255,255,255,0)')
  x.fillStyle=g;x.fillRect(0,0,128,128)
  glowTex=new T.CanvasTexture(c)
  return glowTex
}

let zTex
function sleepTexture(){
  if(zTex)return zTex
  const c=document.createElement('canvas');c.width=c.height=96
  const x=c.getContext('2d')
  x.font='700 74px "Comic Sans MS","Segoe UI",sans-serif';x.textAlign='center';x.textBaseline='middle'
  x.lineWidth=12;x.lineJoin='round';x.strokeStyle='#c9822b';x.strokeText('z',48,53)
  x.fillStyle='#fff4b8';x.fillText('z',48,53)
  zTex=new T.CanvasTexture(c);zTex.colorSpace=T.SRGBColorSpace
  return zTex
}

// A soft feather silhouette with a rounded point, extruded a little so it
// still catches the room light. Used for the owl's short swept-back ear tufts.
function featherMesh(parent,color,len,w,depth=.05){
  const s=new T.Shape()
  s.moveTo(0,0)
  s.bezierCurveTo(-w*.56,len*.15,-w*.64,len*.58,-w*.34,len*.85)
  s.quadraticCurveTo(-w*.16,len*1.01,0,len)
  s.quadraticCurveTo(w*.16,len*1.01,w*.34,len*.85)
  s.bezierCurveTo(w*.64,len*.58,w*.56,len*.15,0,0)
  const geo=new T.ExtrudeGeometry(s,{depth,bevelEnabled:true,bevelSize:.016,bevelThickness:.012,bevelSegments:1,curveSegments:5})
  geo.translate(0,0,-depth/2)
  return mesh(parent,geo,color,0,0,0)
}

// A sculpted bird bill: a cone-like blank whose rings are re-shaped into a
// wide root that pinches quickly to a sharp tip, sweeps forward (+z) and hooks
// gently down (-y). One geometry/material for the upper mandible keeps the
// f3a23c token count at one. Local origin = centre of the root ring, the bill
// points down -y and forward +z.
function birdBeakGeometry({width=.34,depth=.27,length=.26,forward=.17,hook=.04}={}){
  const geo=new T.ConeGeometry(1,1,18,10,false)
  const pos=geo.attributes.position
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i)
    const u=Math.max(0,Math.min(1,y+.5))
    const rad=Math.hypot(x,z)
    const dx=rad>1e-6?x/rad:0,dz=rad>1e-6?z/rad:0
    // A teardrop bill profile: a small hidden root between the eyes swells to
    // its widest at u≈.33 and then tapers smoothly to a sharp point. The sine
    // is linear near both ends so the root merges into the face and the tip
    // stays acute (no flat cone cap, no wide "wings" at the root).
    const taper=Math.sin(Math.PI*Math.pow(u,.62))
    pos.setXYZ(i,dx*(width/2)*taper,-length*u-hook*Math.pow(u,3),dz*(depth/2)*taper+forward*Math.pow(u,2.1))
  }
  geo.computeVertexNormals()
  geo.computeBoundingBox();geo.computeBoundingSphere()
  geo.type='BirdBeakGeometry'
  return geo
}

export function buildOwl({zzz=false}={}){
  const root=group()
  // feet and tail: mostly hidden, but they keep the silhouette grounded
  for(const s of [-1,1]){
    ball(root,0xf0a441,s*.27,.075,.17,.16,.075,.21,10)
    for(let j=-1;j<=1;j++)ball(root,0xf0a441,s*.27+j*.09,.062,.29,.05,.052,.075,8)
  }
  ball(root,0xffedc4,-.18,.41,-.44,.15,.28,.15,10).rotation.x=.36
  ball(root,0xffedc4,0,.43,-.47,.16,.30,.16,10).rotation.x=.4
  ball(root,0xffedc4,.18,.41,-.44,.15,.28,.15,10).rotation.x=.36

  const torso=group(root,0,.98,0)
  ball(torso,0xfffaf0,0,0,0,.70,.86,.57,22)
  ball(torso,0xfff0ce,0,-.05,.34,.47,.58,.25,18)
  // fluffy chest tufts
  for(const [x,y,z,w] of [[0,.25,.54,.13],[-.17,.10,.50,.11],[.17,.10,.50,.11],[0,-.10,.56,.11],[-.16,-.27,.49,.10],[.16,-.27,.49,.10]]){
    ball(torso,0xfff8e6,x,y,z,w,w*1.25,w*.62,10)
  }
  // Layered wing plumage: a soft shoulder plus three-to-four staggered feather
  // blades per wing (cream tones only slightly apart so the layering reads as
  // downy texture, not a hard pattern).
  const wings=[],wingFeathers=[]
  for(const s of [-1,1]){
    const w=group(torso,s*.64,.12,.02)
    w.rotation.z=-s*.30;w.rotation.x=.12
    ball(w,0xfff1d4,0,-.03,0,.185,.46,.31,14)
    const blades=[
      {len:.46,w:.17,color:0xffe8c8,x:s*.07,y:.34,z:-.035,rz:s*.24,rx:.05},
      {len:.38,w:.15,color:0xfff3de,x:s*.03,y:.30,z:.02,rz:s*.10,rx:.02},
      {len:.31,w:.13,color:0xffe0b2,x:-s*.03,y:.27,z:.06,rz:-s*.04,rx:0},
      {len:.24,w:.10,color:0xfff9ef,x:-s*.08,y:.23,z:.095,rz:-s*.16,rx:.03}
    ]
    for(const b of blades){
      const f=featherMesh(w,b.color,b.len,b.w,.055)
      f.position.set(b.x,b.y,b.z)
      f.rotation.set(b.rx,0,PI+b.rz)
      f.name='owl-wing-feather'
      wingFeathers.push(f)
    }
    wings.push(w)
  }
  // golden star badge pinned at the centre of the chest (the old dark bow tie
  // is gone for good; the badge is back at its full, centred chest size).
  const badgeRing=ring(torso,0xfff0b0,0,.08,.66,.155,.032,22)
  const badgeStar=starMesh(torso,gold,0,.08,.665,.135,.045)
  ball(torso,0xfff3b4,0,.152,.715,.045,.045,.035,9)

  const head=group(torso,0,.87,.06)
  ball(head,0xfffcf5,0,0,0,.74,.64,.62,22)
  // soft face mask: flatter than before so the eye fronts can sit on top of it
  const faceMask=ball(head,0xfff2da,0,-.02,.44,.565,.49,.225,18)
  // soft cheek fluff and forehead tufts
  for(const s of [-1,1])ball(head,0xfff6e3,s*.40,-.23,.37,.17,.125,.075,12)
  for(const [x,y,w] of [[-.14,.47,.10],[.03,.52,.115],[.19,.46,.095]])ball(head,0xfff5e0,x,y,.24,w,w*1.05,.11,10)

  // ear tufts: short pointed-round feather clusters, swept outward and back
  const earTufts=[]
  for(const s of [-1,1]){
    const tuft=group(head,s*.47,.47,.01)
    tuft.name=s<0?'owl-ear-L':'owl-ear-R'
    tuft.rotation.z=-s*.36
    tuft.rotation.x=-.4
    const add=(len,w,color,x,y,z,rz,rx,ry)=>{
      const f=featherMesh(tuft,color,len,w,.055)
      f.position.set(x,y,z)
      f.rotation.set(rx,ry,rz)
      f.name='owl-ear-feather'
      return f
    }
    add(.29,.15,0xffedc9,s*.055,-.035,-.055,-s*.17,.05,s*.34)
    add(.37,.15,0xfff7e4,0,0,-.015,-s*.05,.02,0)
    add(.27,.125,0xfffdf4,-s*.055,0,.045,s*.17,-.06,-s*.16)
    add(.19,.095,0xffedc9,s*.10,.015,.02,s*.34,.06,s*.4)
    ball(tuft,0xfff2d6,0,.025,0,.11,.10,.105,10)
    earTufts.push(tuft)
  }

  const eyes=[],eyelids=[],arcs=[],rims=[],globes=[]
  for(const s of [-1,1]){
    const eye=group(head,s*.29,.035,.645)
    eye.name=s<0?'owl-eye-L':'owl-eye-R'
    // The whole optical stack (socket rim, iris, pupil, highlights) lives in
    // one group so it can tuck away behind the closed upper lid. The rim only
    // tucks into the face at its back edge; the iris stack is entirely in
    // front of the cheek surface at this point.
    const globe=group(eye)
    // A soft cream socket, not a dark circular frame: the open eye reads as a
    // big amber owl eye rather than a pair of round spectacles.
    const rim=disc(globe,0xffe6bd,0,0,0,.245,.07,28)
    rim.name='owl-eye-rim-'+(s<0?'L':'R')
    rims.push(rim)
    disc(globe,0xffb42b,0,0,.036,.216,.04,28)
    disc(globe,0xffd052,0,0,.055,.166,.028,24)
    disc(globe,0x2a1815,0,0,.070,.114,.028,24)
    ball(globe,0xffffff,-.074,.086,.093,.054,.06,.024,10)
    ball(globe,0xffffff,.078,-.06,.089,.027,.031,.017,9)
    // socket-fitted upper lid: at rest it tucks above the eye; closing slides
    // it down over the iris and covers the socket rim so a dozing owl reads
    // as a soft closed lid with a lash arc, never as a pair of spectacles.
    const lid=ball(eye,0xfff6e2,0,.23,.11,.25,.252,.066,20)
    lid.name='owl-lid-'+(s<0?'L':'R')
    lid.userData.baseY=.252
    lid.visible=false
    // closed-eye lash arc across the lower lid (the sleepy smile)
    const arc=mesh(eye,new T.TorusGeometry(.2,.022,6,18,PI),0x6b3a27,0,.105,.168)
    arc.rotation.z=PI;arc.visible=false
    arc.name='owl-lash-'+(s<0?'L':'R')
    eyes.push(eye);eyelids.push(lid);arcs.push(arc);globes.push(globe)
  }
  // sculpted honey beak: wide root, pinched sharp tip, forward sweep and a
  // soft down-hook. The upper mandible stays one f3a23c mesh so the old
  // palette count still reads "one honey beak".
  const beak=mesh(head,birdBeakGeometry({width:.34,depth:.27,length:.25,forward:.14,hook:.05}),0xf3a23c,0,-.09,.635)
  beak.name='owl-beak'
  const lowerBeak=ball(head,0xe2a046,0,-.275,.665,.072,.052,.052,12)
  lowerBeak.name='owl-beak-lower'
  // soft sheen along the upper ridge + a root glint, and two tiny nares
  const sheen=ball(head,0xffd37a,0,-.225,.79,.03,.062,.018,10)
  sheen.rotation.x=.2;sheen.name='owl-beak-sheen'
  ball(head,0xffe6b4,0,-.158,.79,.042,.024,.018,10)
  for(const sd of [-1,1])ball(head,0xc27c38,sd*.052,-.16,.777,.016,.012,.01,8)
  // coral blush
  for(const s of [-1,1])ball(head,0xffb19f,s*.545,-.195,.445,.135,.082,.055,12)
  // tiny freckle dots on the cheeks
  for(const s of [-1,1])for(const j of [-1,1])ball(head,0xff8e7e,s*(.475+.06*j),-.125+.05*j,.50,.021,.021,.018,7)

  root.userData.owl={torso,head,faceMask,eyes,eyelids,arcs,rims,globes,earTufts,wings,wingFeathers,badgeRing,badgeStar,beak,lowerBeak,sheen}

  let zzzGroup=null,zzzMats=null
  if(zzz&&typeof document!=='undefined'){
    zzzGroup=group(root)
    const map=sleepTexture()
    // orthographic room camera: sprite size attenuation would blow the little
    // "z" letters up to the viewport height, so keep them in world units.
    zzzMats=[0,1,2].map(()=>new T.SpriteMaterial({map,transparent:true,opacity:0,depthWrite:false,sizeAttenuation:false}))
    zzzGroup.userData.sprites=zzzMats.map((m,i)=>{
      const s=new T.Sprite(m);zzzGroup.add(s);return s
    })
  }

  const state={open:0,wokeUntil:-1,phase:.7,now:0,awake:false,nudgeStart:-1,nudgeCount:0,nudging:false,headTilt:0,torsoY:.98,torsoRoll:0}
  const NUDGE=.75
  function update(t,night,dt=.016,motion=1){
    state.now=t
    const awake=!!night||t<state.wokeUntil
    state.awake=awake
    // nudge: a short (.75 s) light blink + small sway / hop; it never changes awake state
    const nu=state.nudgeStart>=0?(t-state.nudgeStart)/NUDGE:-1
    const nudging=nu>=0&&nu<1
    state.nudging=nudging
    const nudgeEnv=nudging?Math.sin(PI*nu):0
    // A sleepy owl blinks slowly; the awake one blinks every few seconds.
    const cycle=(t+.9)%(awake?4.6:5.8)
    let target=awake?1:0
    if(awake&&cycle<.15)target=0
    if(!awake&&cycle<.1)target=.62
    if(nudging){
      // one light blink: an awake owl closes then reopens; a dozing owl peeks then settles
      const blink=Math.sin(PI*Math.min(1,Math.max(0,(nu-.08)/.42)))
      target=awake?1-.86*blink:.86*blink
    }
    state.open+=(target-state.open)*Math.min(1,dt*(awake?15:6))
    if(target===0&&state.open<.035)state.open=0
    const open=state.open
    const cover=Math.max(0,Math.min(1,1-open))
    for(const lid of eyelids){
      lid.visible=cover>.025
      if(lid.visible){
        lid.scale.y=lid.userData.baseY*Math.max(.035,cover)
        lid.position.y=.23*(1-cover)
      }
    }
    const sleeping=!awake||open<.5
    for(const globe of globes)globe.visible=cover<.72
    for(const rim of rims)rim.visible=cover<.72
    for(const arc of arcs)arc.visible=sleeping&&cover>.72
    // gentle breathing while dozing, a small tilt when awake
    const breath=Math.sin(t*1.55+state.phase)
    const sleep=Math.max(0,1-open)
    // nudge motion: a small hop (torso lift) + gentle body roll + head sway + wing nudge.
    // `motion` (4th arg) lets reduced-motion scale the movement down; the blink still runs.
    const hop=nudging?.085*motion*Math.pow(Math.sin(PI*nu),2):0
    const sway=nudging?.13*motion*nudgeEnv*Math.sin(nu*PI*2.5):0
    const roll=nudging?.055*motion*nudgeEnv*Math.sin(nu*PI*2.5):0
    torso.scale.y=1+.018*breath*sleep
    torso.position.y=.98+.01*breath*sleep+hop
    torso.rotation.z+=(roll-torso.rotation.z)*Math.min(1,dt*10)
    const tilt=(awake?(t<state.wokeUntil?.13*Math.sin((t-state.wokeUntil+2.6)*3.4):.06*Math.sin(t*.92)):.025*Math.sin(t*.6))+sway
    head.rotation.z+=(tilt-head.rotation.z)*Math.min(1,dt*6)
    head.rotation.x+=((awake?-.02:.06)-head.rotation.x)*Math.min(1,dt*3)
    for(const [i,w] of wings.entries()){
      const side=i?1:-1
      const rest=side*.30
      const flap=awake?(t<state.wokeUntil?.34*Math.max(0,Math.sin((t-state.wokeUntil+2.6)*7)):.035*Math.sin(t*1.3)):0
      const nFlap=nudging?.10*motion*nudgeEnv*Math.sin(nu*PI*2.5):0
      w.rotation.z=-(rest+flap+nFlap)*side
      w.rotation.x=.12+flap*.25
    }
    state.headTilt=head.rotation.z;state.torsoY=torso.position.y;state.torsoRoll=torso.rotation.z
    if(zzzGroup){
      const show=!awake&&cover>.35
      zzzGroup.visible=show
      if(show)for(const [i,s] of zzzGroup.userData.sprites.entries()){
        const f=(t*.24+i*.31+state.phase*.13)%1
        s.position.set(.62+i*.13+.11*Math.sin(t*.8+i*1.9),2.27+f*.82,.28)
        const k=.26+.24*f
        s.scale.set(k,k,1)
        zzzMats[i].opacity=(1-f)*Math.min(1,f*5)*.94
      }
    }
  }
  function wake(){state.wokeUntil=state.now+2.6}
  // nudge: short delighted blink + tiny sway/hop; repeatable; does NOT wake the owl persistently
  function nudge(){state.nudgeStart=state.now;state.nudgeCount=(state.nudgeCount||0)+1}
  return {group:root,update,wake,nudge,state}
}

// ---------------- the fourth indoor room: vintage time-bank archive ----------------
// No interior window any more: the back wall is a dark walnut archive cabinet
// wall with a faintly glowing spacetime portal arch at its centre, round wall
// clocks above, a light checkered tile floor, a centred light-beige curved
// counter carrying the eight ordered items, and two small floor hourglasses in
// the front corners. Lighting stays exactly the store's STORE_DAY_LIGHT (handled
// by home.js) — the dark cabinets are kept mid-walnut so the room stays bright.

// ---------------------------------------------------------------------------
// Ink-glass digital clocks (all 26 numeral clocks): a procedural high-res canvas
// texture drawn in the browser. Deep ink-green → near-black glass, faint inner
// glow + top sheen + bevel highlight, brass hairline, then wide-spaced warm-gold
// digits (#ffe2a0), mint seconds / right-cabinet digits (#b8f3dc) and brass-gold
// colon dots (#f6d488). No external fonts or images. Node skips the canvas: a
// small deep-green DataTexture + fully inspectable text/tone metadata remain.
// ---------------------------------------------------------------------------
function glassRoundRect(ctx,x,y,w,h,r){
  ctx.beginPath()
  ctx.moveTo(x+r,y);ctx.lineTo(x+w-r,y);ctx.quadraticCurveTo(x+w,y,x+w,y+r)
  ctx.lineTo(x+w,y+h-r);ctx.quadraticCurveTo(x+w,y+h,x+w-r,y+h)
  ctx.lineTo(x+r,y+h);ctx.quadraticCurveTo(x,y+h,x,y+h-r)
  ctx.lineTo(x,y+r);ctx.quadraticCurveTo(x,y,x+r,y);ctx.closePath()
}
// Paint one 'HH:MM' / 'HH:MM:SS' ink-glass face. tone: 'gold' | 'mint' | 'mixed'
// ('mixed' = warm-gold HH:MM + mint SS, for the top wall clock).
function drawGlassFace(ctx,W,H,text,tone='gold'){
  ctx.clearRect(0,0,W,H)
  const rad=Math.max(4,Math.min(W,H)*.075)
  ctx.save();glassRoundRect(ctx,0,0,W,H,rad);ctx.clip()
  // deep ink-green → near-black glass
  const bg=ctx.createLinearGradient(0,0,W*.12,H)
  bg.addColorStop(0,GLASS_COLORS.glassTop);bg.addColorStop(.40,'#0d2722');bg.addColorStop(.78,'#081815');bg.addColorStop(1,GLASS_COLORS.glassDeep)
  ctx.fillStyle=bg;ctx.fillRect(0,0,W,H)
  // soft inner glow behind the digits (restrained, no scanline / flicker)
  const rg=ctx.createRadialGradient(W*.5,H*.44,H*.05,W*.5,H*.52,W*.66)
  rg.addColorStop(0,'rgba(92,164,136,.22)');rg.addColorStop(.55,'rgba(52,108,89,.10)');rg.addColorStop(1,'rgba(0,0,0,0)')
  ctx.fillStyle=rg;ctx.fillRect(0,0,W,H)
  // gentle diagonal glass sheen near the top-left
  const sh=ctx.createLinearGradient(0,0,W*.75,H*.85)
  sh.addColorStop(0,'rgba(225,255,242,.14)');sh.addColorStop(.28,'rgba(225,255,242,.045)');sh.addColorStop(.55,'rgba(225,255,242,0)')
  ctx.fillStyle=sh;ctx.fillRect(0,0,W,H)
  // bottom shade for depth
  const bs=ctx.createLinearGradient(0,H*.6,0,H);bs.addColorStop(0,'rgba(0,0,0,0)');bs.addColorStop(1,'rgba(0,0,0,.35)')
  ctx.fillStyle=bs;ctx.fillRect(0,H*.6,W,H*.4)
  ctx.restore()
  // soft bevel highlight edge
  const hi=Math.max(2,Math.round(H*.03))
  ctx.strokeStyle='rgba(205,245,228,.16)';ctx.lineWidth=Math.max(1.5,H*.018)
  glassRoundRect(ctx,hi,hi,W-2*hi,H-2*hi,rad*.8);ctx.stroke()
  // brass hairline inset (+ a fainter double line just inside for a glass bevel)
  const bd=Math.max(5,Math.round(H*.075)),bd2=bd+Math.max(3,H*.022)
  ctx.strokeStyle='rgba(201,156,85,.82)';ctx.lineWidth=Math.max(1.2,H*.012)
  glassRoundRect(ctx,bd,bd,W-2*bd,H-2*bd,rad*.72);ctx.stroke()
  ctx.strokeStyle='rgba(246,212,136,.22)';ctx.lineWidth=Math.max(1,H*.006)
  glassRoundRect(ctx,bd2,bd2,W-2*bd2,H-2*bd2,rad*.6);ctx.stroke()

  // ---- wide spacing layout: 0.15em between the two digits of a pair, each colon
  // zone = 0.30em clearance + 0.24em brass colon + 0.30em clearance, thick padding ----
  ctx.font='700 100px '+GLASS_FONT
  const emW=Math.max(.32,ctx.measureText('0').width/100)
  const groups=text.split(':'),nG=groups.length,nD=nG*2
  const pairGap=.15,clear=.30,colonW=.24
  const units=nD*emW+nG*pairGap+(nG-1)*(2*clear+colonW)
  const pad=Math.round(W*.035)
  const fs=Math.max(10,Math.floor((W-2*pad)/units))
  ctx.font='700 '+fs+'px '+GLASS_FONT
  ctx.textAlign='center';ctx.textBaseline='alphabetic'
  const m=ctx.measureText('0'),asc=m.actualBoundingBoxAscent||fs*.72,desc=m.actualBoundingBoxDescent||0
  const cy=H/2,base=cy+(asc-desc)/2,dw=emW*fs
  let x=pad
  for(let g=0;g<nG;g++){
    const col=tone==='mint'?GLASS_COLORS.mint:(tone==='mixed'?(g<2?GLASS_COLORS.gold:GLASS_COLORS.mint):GLASS_COLORS.gold)
    ctx.fillStyle=col
    for(let k=0;k<2;k++){
      ctx.fillText(groups[g][k],x+dw/2,base)
      x+=dw
      if(k===0)x+=pairGap*fs
    }
    if(g<nG-1){
      x+=clear*fs
      const cx=x+colonW*fs/2,rr=Math.max(2,fs*.105)
      ctx.fillStyle=GLASS_COLORS.colon
      for(const sy of [-1,1]){ctx.beginPath();ctx.arc(cx,cy+sy*fs*.17,rr,0,Math.PI*2);ctx.fill()}
      x+=colonW*fs+clear*fs
    }
  }
  return {fs,emW,groups:nG}
}
// Get a 2D canvas (injectable factory → browser document → null in Node).
function glassCanvas(factory,w,h){
  if(typeof factory==='function'){
    const c=factory(w,h)
    if(c&&typeof c.getContext==='function'){c.width=w;c.height=h;return c}
  }
  if(typeof document!=='undefined'){
    const c=document.createElement('canvas');c.width=w;c.height=h;return c
  }
  return null
}
// Build the texture for one ink-glass face. Returns {canvas,ctx,tex}; in Node
// (or without a canvas) `ctx` is null and the material gets a 2×2 deep-green
// DataTexture while the text/tone metadata stays fully inspectable.
function makeGlassTexture(factory,W,H,text,tone){
  const canvas=glassCanvas(factory,W,H)
  if(canvas){
    const ctx=canvas.getContext('2d')
    drawGlassFace(ctx,W,H,text,tone)
    const tex=new T.CanvasTexture(canvas)
    tex.colorSpace=T.SRGBColorSpace
    tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter
    tex.generateMipmaps=true;tex.anisotropy=8;tex.needsUpdate=true
    return {canvas,ctx,tex}
  }
  const data=new Uint8Array(2*2*4)
  for(let i=0;i<4;i++){data[i*4]=11;data[i*4+1]=30;data[i*4+2]=27;data[i*4+3]=255}
  const tex=new T.DataTexture(data,2,2,T.RGBAFormat)
  tex.colorSpace=T.SRGBColorSpace;tex.minFilter=T.LinearFilter;tex.magFilter=T.LinearFilter;tex.needsUpdate=true
  return {canvas:null,ctx:null,tex}
}
function glassPlane(tex,w,h,x,y,z){
  const geo=new T.PlaneGeometry(w,h)
  const mat=new T.MeshBasicMaterial({map:tex,toneMapped:false})
  const m=new T.Mesh(geo,mat)
  m.position.set(x,y,z);m.name='glass-face';m.renderOrder=4
  return m
}
// Pick a fresh set of 24 unique valid HH:MM strings: none equals the excluded
// current minute, and the set differs from the previous set. `rand` is injectable
// (opts.random / rerollClocks(random)); Math.random is the default.
export function pickBoxTimes(prev,excludeHM,rand=Math.random){
  const prevKey=[...prev].sort().join(',')
  const rnd=typeof rand==='function'?rand:Math.random
  for(let attempt=0;attempt<80;attempt++){
    const set=new Set(),out=[];let guard=0
    while(out.length<24&&guard<4000){
      guard++
      const r=Number(rnd())
      const v=Math.floor((Number.isFinite(r)?Math.abs(r)%1:Math.random())*1440)
      const hm=minutesToHM(v)
      if(hm===excludeHM||set.has(hm))continue
      set.add(hm);out.push(hm)
    }
    if(out.length===24&&[...out].sort().join(',')!==prevKey)return out
  }
  // deterministic fallback for degenerate random sources: shift the previous set
  for(let shift=17;shift<1440;shift+=17){
    const out=prev.map(t=>{const [h,m]=t.split(':').map(Number);return minutesToHM((h*60+m+shift)%1440)})
    if(new Set(out).size===24&&out.includes(excludeHM)===false&&[...out].sort().join(',')!==prevKey)return out
  }
  return prev.slice()
}

// Local wall-clock angles (radians, clockwise from 12). The second hand steps
// once a second; minute and hour hands follow (continuous, so they move with it).
export function clockAngles(date){
  const h=date.getHours(),m=date.getMinutes(),s=date.getSeconds()
  return {hour:((h%12)+m/60+s/3600)*Math.PI/6,minute:(m+s/60)*Math.PI/30,second:s*Math.PI/30}
}
export function clockStrings(date){
  const p=n=>String(n).padStart(2,'0')
  const hm=p(date.getHours())+':'+p(date.getMinutes())
  return {hm,hms:hm+':'+p(date.getSeconds())}
}

export function buildStarBankInterior(scene,opts={}){
  const g=group(),rng=randomSequence(914)
  const sysReduced=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches
  const reduced=opts.reducedMotion===undefined?sysReduced:!!opts.reducedMotion
  const L=bankLayout
  const PI=Math.PI,sin=Math.sin,cos=Math.cos

  // ---- light checkered tile floor (replaces the honey planks) ----
  box(g,0xc9bda2,0,-.012,-.05,13.2,.04,9.0)
  {
    const F=L.floor,t=F.tile
    const x0=-(F.cols*t)/2,z0=-4.5
    const even=[0xfffdf8,0xfffbf3,0xfffffc],odd=[0xf7fcfa,0xf2f9f6,0xf9fdfb]
    for(let r=0;r<F.rows;r++)for(let c=0;c<F.cols;c++){
      const pal=(r+c)%2===0?even:odd
      box(g,pal[(r*3+c*5)%3],x0+(c+.5)*t,.012,z0+(r+.5)*t,t-.024,.03,t-.024,.012)
    }
    // a round "time-bank compass" medallion inlaid in the entrance hall
    const M=F.medallion
    cyl(g,0x2c7f7a,M.x,.034,M.z,M.r,M.r,.02,44)
    cyl(g,0xe6c67e,M.x,.041,M.z,M.r-.07,M.r-.07,.02,44)
    cyl(g,0xfdf5e3,M.x,.047,M.z,M.r-.14,M.r-.14,.02,44)
    cyl(g,0xd9ebe4,M.x,.053,M.z,M.r-.3,M.r-.3,.012,40)
    for(let i=0;i<12;i++){const a=i*PI/6;ball(g,0xd8ad58,M.x+sin(a)*(M.r-.42),.064,M.z+cos(a)*(M.r-.42),.055,.03,.055,8)}
    for(let i=0;i<8;i++){const a=i*PI/4+PI/8;starMesh(g,0xe4b45a,M.x+sin(a)*.92,.069,M.z+cos(a)*.92,.115,.012,0).rotation.x=-PI/2}
    starMesh(g,gold,M.x,.079,M.z,.52,.014,0).rotation.x=-PI/2
    ring(g,0xd8ad58,M.x,.064,M.z,.34,.032,24).rotation.x=PI/2
  }

  // ---- walls: warm plaster above a dark walnut wainscot (no stripes) ----
  const plaster=0xfff9ee
  box(g,plaster,0,2.35,-4.64,13.1,4.7,.18,.06)
  for(const s of [-1,1])box(g,plaster,s*6.56,2.35,-.15,.18,4.7,8.85,.06)
  box(g,0xb59270,0,.58,-4.52,12.95,1.05,.09,.035)
  for(const s of [-1,1])box(g,0xb59270,s*6.44,.58,-.15,.09,1.05,8.6,.035)
  box(g,0xd7b372,0,1.115,-4.5,13.0,.075,.12,.03)
  for(const s of [-1,1])box(g,0xd7b372,s*6.42,1.115,-.15,.12,.075,8.65,.03)
  box(g,0x987a60,0,.16,-4.49,13.02,.18,.12,.03)
  for(const s of [-1,1])box(g,0x987a60,s*6.41,.16,-.15,.12,.18,8.65,.03)
  for(let x=-5.52;x<=5.55;x+=.92)box(g,0xd2b18c,x,.6,-4.46,.055,.82,.045,.02)
  box(g,0xb29072,0,4.6,-4.49,12.98,.2,.2,.045)
  box(g,0xd6bd93,0,4.49,-4.505,13.0,.055,.14,.03)
  for(const s of [-1,1])box(g,0xb29072,s*6.42,4.6,-.15,.16,.2,8.8,.04)
  for(const s of [-1,1])for(const z of [-4.52,4.30])box(g,0xb29072,s*6.46,2.35,z,.17,4.62,.17,.04)
  for(const s of [-1,1])box(g,0xb29072,s*6.46,2.35,-.12,.16,4.62,.15,.04)

  // ---- the tall dark archive cabinets (left and right of the portal) ----
  const CAB=L.archive
  const boxTones=[0xefb79c,0x98d2cc,0xaac5e2,0xeacf9b,0xe1bcca,0xc7ddcf,0xf7d6a8,0xafcbdb,0xf9ecd7,0xf2dcc0]
  const boxLight=[0xf1d9ae,0xaee3db,0xbbd0e6,0xe6cc95,0xdec0cb,0xc0d8c3,0xf2d3a5,0xbdd4de,0xf9edcf,0xf3e2c2]
  function archiveBox(x,y,time,idx){
    // wider/taller box (1.05×.54) so the .98×.40 glass screen clears its neighbours
    const w=1.05,h=.54,d=.27,i=idx%boxTones.length
    box(g,boxTones[i],x,y,-4.14,w,h,d,.035)
    box(g,boxLight[i],x,y+.255,-3.998,w-.10,.018,.022,.007)
    // ink-glass case: dark-wood mat + brass hairline frame + corner pins.
    // The glass face is a CanvasTexture plane added after batch() (one per box).
    box(g,0x3a261b,x,y+.004,-4.0,1.03,.49,.032,.02)
    box(g,0xc99c55,x,y+.004,-3.985,1.0,.44,.03,.016)
    for(const sx of [-1,1])for(const sy of [-1,1])ball(g,0xd9ae5d,x+sx*.507,y+sy*.242,-3.974,.014,.014,.012,7)
  }
  function timeCapsule(x,y,idx){
    const shell=[0x2f6f6d,0x9a6b3f,0x475b7c,0x7c5a3c][idx%4]
    cyl(g,shell,x,y-.02,-4.14,.13,.13,.38,18)
    cyl(g,0xe1b768,x,y+.185,-4.14,.15,.135,.07,18)
    cyl(g,0xb98b42,x,y-.19,-4.14,.145,.15,.055,18)
    ball(g,0xf1cd7c,x,y+.235,-4.14,.05,.045,.05,10)
    // little arched glass window with a rolled parchment visible inside
    box(g,0xfff1c8,x,y+.035,-4.006,.135,.18,.028,.035)
    box(g,0x6b4a2d,x,y+.125,-4.004,.16,.025,.03,.008)
    box(g,0x6b4a2d,x,y-.05,-4.004,.16,.025,.03,.008)
    // time capsules are UNNUMBERED now: just a small star + hourglass-dot emblem
    starMesh(g,0xffd86a,x,y-.105,-4.0,.05,.012,0)
    for(const sx of [-1,1])ball(g,0xffd86a,x+sx*.065,y-.165,-4.0,.018,.018,.014,8)
    ball(g,0xffd86a,x,y-.195,-4.0,.016,.016,.014,8)
    // brass shoulder ring
    ring(g,0xe1b768,x,y+.15,-4.14,.142,.018,18)
  }
  let boxIdx=0,capIdx=0
  for(const cab of CAB.cabinets){
    const cx=(cab.x1+cab.x2)/2,w=cab.x2-cab.x1,top=cab.top
    box(g,0xb48f73,cx,(top+.2)/2,-4.42,w-.2,top-.1,.07,.02)
    box(g,0xae896c,cx,.22,-4.17,w,.38,.44,.03)
    box(g,0xe0bc78,cx,.405,-3.945,w-.06,.035,.035,.008)
    for(const sx of [cab.x1+.11,cab.x2-.11])box(g,0xd2ae8d,sx,top/2+.12,-4.24,.2,top-.1,.45,.035)
    box(g,0xd2ae8d,cx,top+.02,-4.24,w+.06,.16,.5,.04)
    box(g,0xd9b870,cx,top-.075,-3.985,w-.12,.032,.05,.01)
    for(const y of CAB.shelfY)box(g,0xe9d0b4,cx,y,-4.24,w-.28,.075,.42,.02)
    box(g,0xe9d0b4,cx,top-.115,-4.24,w-.28,.075,.42,.02)
    // centre mullion + brass corner studs
    box(g,0xc2a287,cx,top/2+.1,-4.31,.09,top-.5,.06,.015)
    for(const sx of [cab.x1+.03,cab.x2-.03])for(const y of [.45,top-.15])ball(g,0xe1b768,sx,y,-4.0,.03,.03,.025,8)
    for(const ty of [...CAB.tierY].reverse()){
      const xs=[-1.55,-.52,.52,1.55]
      for(const dx of xs){
        if(ty===CAB.tierY[3])timeCapsule(cx+dx,ty,capIdx++)
        else archiveBox(cx+dx,ty,archiveClockTimes[boxIdx],boxIdx++)
      }
    }
  }

  // ---- centre: the glowing spacetime portal arch (decorative, not a doorway) ----
  const P=L.portal
  archFrame(g,0xf2e6cc,P.x,P.outerHalf,P.glowOuter+.02,P.bottom,P.spring,-4.52,.14)
  archFrame(g,0xd8b266,P.x,P.glowOuter+.02,P.glowInner-.015,P.bottom,P.spring,-4.37,.085)
  {
    // nested tunnel arches, dark navy at the rim to pale teal in the centre
    const fills=[[.96,0x48618e,-4.44],[.80,0x5578a4,-4.43],[.64,0x6596bb,-4.42],[.48,0x7cb0cf,-4.41],[.33,0x95cde1,-4.40],[.19,0xb9e9f2,-4.39]]
    for(const [hw,c,z] of fills){
      const geo=new T.ShapeGeometry(archPath(P.x,hw,P.bottom+.02,P.spring),20)
      mesh(g,geo,c,0,0,z)
    }
    // a soft "distant hourglass" of light inside the tunnel: arcs + little stars
    const cx=0,cy=1.62
    for(const [r,t,c,arc,rz] of [[.68,.028,0x9fe4f2,PI*1.3,.3],[.78,.024,0x74bcd8,PI*1.1,1.3],[.88,.02,0x4d94b8,PI*1.2,2.4],[.94,.016,0x3a7399,PI*.8,.5]]){
      const t2=mesh(g,new T.TorusGeometry(r,t,6,26,arc),c,cx,cy,-4.375);t2.rotation.z=rz
    }
    for(const [x,y,s,c] of [[-.42,1.15,.06,0xffe39a],[.38,1.05,.05,0xbdf3ff],[.05,2.28,.07,0xffe39a],[-.52,2.05,.045,0xbdf3ff],[.56,1.92,.05,0xffe39a],[.0,1.28,.035,0xffffff],[-.22,1.78,.035,0xffe39a],[.28,2.42,.04,0xbdf3ff],[-.62,1.55,.035,0xffe39a],[.62,1.38,.03,0xbdf3ff]]){
      if(c===0xffffff)ball(g,c,x,y,-4.37,s*.5,s*.5,.02,8)
      else starMesh(g,c,x,y,-4.37,s,.014,0)
    }
    // brass keystone star on the arch crown + side studs
    starMesh(g,0xffd76a,0,3.98,-4.27,.105,.032,0)
    for(const s of [-1,1])ball(g,0xe1b768,s*1.19,2.0,-4.30,.05,.05,.04,9)
  }

  // ---- round wall clocks above the cabinets (static hands, varied sizes) ----
  const clockTimes=[[10,10],[2,35],[7,50],[4,40],[9,15],[1,25]]
  L.clocks.forEach((c,i)=>{
    const zc=-4.50
    ring(g,0x8b6650,c.x,c.y,zc,c.r+.03,.05,30)
    ring(g,0xf0cc80,c.x,c.y,zc+.03,c.r-.01,.038,30)
    disc(g,0xfffbf0,c.x,c.y,zc+.01,c.r-.045,.05,32)
    disc(g,0xf1e3c2,c.x,c.y,zc+.035,c.r*.66,.014,24)
    for(let k=0;k<12;k++){
      const tg=group(g,c.x,c.y,zc+.055);tg.rotation.z=k*PI/6
      box(tg,0x7d604b,0,c.r*.79,0,k%3===0?.05:.028,k%3===0?.16:.09,.02,.008)
    }
    const [hh,mm]=clockTimes[i%clockTimes.length]
    const hg=group(g,c.x,c.y,zc+.07);hg.rotation.z=-(hh%12)*PI/6-mm*PI/360
    box(hg,0x3d2e24,0,c.r*.25,0,.06,c.r*.52,.022,.012)
    const mg=group(g,c.x,c.y,zc+.08);mg.rotation.z=-mm*PI/30
    box(mg,0x3d2e24,0,c.r*.36,0,.036,c.r*.74,.02,.01)
    ball(g,0xd6a548,c.x,c.y,zc+.09,.045,.045,.025,10)
    ball(g,0xfff0c0,c.x-.02,c.y+.02,zc+.105,.014,.014,.012,7)
  })

  // ---- the one centred wall ink-glass clock case: dark wood + brass hairline bezel ----
  for(const d of L.digitalClocks){
    if(d.kind!=='wall')continue
    box(g,0x3a261b,d.x,d.y,d.z-.105,d.w+.08,d.h+.08,.12,.03)     // dark wood case (top meets the 4.70 wall edge)
    box(g,0xc99c55,d.x,d.y,d.z-.05,d.w+.04,d.h+.04,.05,.02)      // thin brass frame
    for(const sx of [-1,1])for(const sy of [-1,1])ball(g,0xd9ae5d,d.x+sx*(d.w/2+.028),d.y+sy*(d.h/2+.028),d.z-.03,.02,.02,.016,8)
  }

  // ---- full-length deep-brown wood-grain counter (seals customer floor from staff area) ----
  const C=L.counter
  const cz=C.z,zf=C.front,zb=C.back,Lc=C.length
  box(g,0x4c392b,0,.07,cz,Lc,.14,C.depth+.12,.03)                          // shadowed toe kick
  box(g,0x6b5140,0,.12,zf+.035,Lc,.16,.06,.02)                            // dark base plinth lip
  box(g,0x8a6248,0,.53,cz,Lc,.72,C.depth-.02,.035)                        // deep walnut body
  // long horizontal grain bands across the front
  for(const [y,h,c] of [[.22,.03,0x9c7458],[.30,.018,0x64483a],[.70,.02,0xa57c5c],[.80,.028,0x64483a]])box(g,c,0,y,zf+.008,Lc-.16,h,.018,.006)
  // nine slim pilasters + eight recessed walnut panels (procedural grain / knots)
  for(const x of [-6.02,-4.50,-3.0,-1.5,0,1.5,3.0,4.50,6.02]){
    box(g,0x97725a,x,.52,zf+.012,.12,.62,.035,.016)
    box(g,0x6b5140,x,.80,zf+.026,.16,.035,.03,.01)
    box(g,0x6b5140,x,.24,zf+.026,.16,.035,.03,.01)
    if(Math.abs(x)<5.5)starMesh(g,0xd9ae5d,x,.52,zf+.035,.052,.014,0)
  }
  for(const x of [-5.26,-3.75,-2.25,-.75,.75,2.25,3.75,5.26]){
    box(g,0x7d5c47,x,.52,zf+.018,1.29,.50,.03,.016)
    box(g,0x97705a,x,.53,zf+.034,1.20,.40,.02,.012)
    box(g,0x6f5443,x,.60,zf+.046,1.02,.012,.012,.004)
    box(g,0x9f7a62,x,.47,zf+.046,.86,.014,.012,.004)
    box(g,0x6f5443,x,.37,zf+.046,.62,.01,.012,.004)
  }
  // walnut knots: concentric warm/cool rings at a few spots on the front
  for(const [x,y,r] of [[-5.75,.68,.11],[-2.78,.38,.085],[-.42,.68,.095],[2.62,.37,.08],[5.55,.68,.105]]){
    for(const [rr,c] of [[r,0x6f5443],[r*.72,0x9a7760],[r*.45,0x584237]])ring(g,c,x,y,zf+.052,rr,.018,18)
    ball(g,0x584237,x,y,zf+.055,.02,.02,.02,8)
  }
  // brass edging: top rail, waist line, bottom rail, end caps with studs
  box(g,0xd9ae5d,0,.885,zf+.028,Lc,.055,.05,.014)
  box(g,0xe0bc78,0,.855,zf+.048,Lc,.018,.03,.006)
  box(g,0xe0bc78,0,.205,zf+.045,Lc,.03,.04,.01)
  for(const s of [-1,1]){
    box(g,0x6b5140,s*6.40,.52,cz,.20,1.02,C.depth+.10,.03)
    box(g,0xd9ae5d,s*6.40,.96,cz,.22,.05,C.depth+.12,.02)
    for(const yy of [.25,.55,.85])ball(g,0xd9ae5d,s*6.40,yy,zf+.065,.045,.045,.03,8)
  }
  // top: dark walnut slab with brass inlay + long grain strips (surface at y=1.0)
  box(g,0x866249,0,.905,cz,Lc+.04,C.depth+.14,.06,.03)
  box(g,0xa57c5c,0,.955,cz,Lc,C.depth+.06,.09,.035)
  for(const [z,w,c] of [[-.28,.05,0x8d6a50],[0,.03,0xb58c6b],[.24,.045,0x8d6a50],[.44,.025,0xb58c6b]])box(g,c,0,1.0005,z,Lc-.16,.008,w,.004)
  for(const x of [-5.3,-3.9,-2.5,-1.1,.3,1.7,3.1,4.5,5.9])box(g,0x6b5140,x,1.0005,cz,.022,.008,C.depth-.14,.004)
  box(g,0xd9ae5d,0,1.002,zb+.075,Lc-.18,.012,.035,.006)
  box(g,0xd9ae5d,0,1.002,zf-.075,Lc-.18,.012,.035,.006)
  // brass clock medallion centred on the counter front
  {
    const p=group(g,0,.53,zf+.06)
    disc(p,0xd9ae5d,0,0,0,.235,.06,28)
    disc(p,0x53402f,0,0,.035,.20,.045,28)
    disc(p,0xfff3d6,0,0,.065,.155,.035,24)
    ring(p,0xe0bc78,0,0,.085,.165,.018,24)
    for(let k=0;k<12;k++){const tg=group(p,0,0,.09);tg.rotation.z=k*PI/6;box(tg,0x7d604b,0,.125,0,k%3===0?.028:.016,k%3===0?.065:.036,.014,.006)}
    const hg=group(p,0,0,.10);hg.rotation.z=-PI*.22
    box(hg,0x7d604b,0,.05,0,.028,.11,.018,.008)
    const mg=group(p,0,0,.105);mg.rotation.z=PI*.32
    box(mg,0x7d604b,0,.085,0,.02,.17,.014,.008)
    ball(p,0xd6a548,0,0,.115,.028,.028,.02,10)
    for(const s of [-1,1])ball(p,0xd9ae5d,s*.27,.02,.01,.03,.03,.02,8)
  }

  // ---- the eight counter items, strictly left → right ----
  const top=1.0
  // ① big transparent glass hourglass with thin golden sand
  const hgItem=L.counterItems[0]
  {
    const x=hgItem.x,z=hgItem.z
    // wooden/brass stand: round plinth + cap, four slim posts
    cyl(g,0xb59270,x,top+.035,z,.27,.29,.07,20)
    cyl(g,0xe1b768,x,top+.08,z,.24,.25,.028,20)
    cyl(g,0xb59270,x,top+.955,z,.22,.24,.06,20)
    cyl(g,0xe1b768,x,top+.985,z,.19,.22,.03,20)
    ball(g,0xe1b768,x,top+1.025,z,.05,.045,.05,10)
    for(const [dx,dz] of [[-.235,-.035],[.235,-.035],[-.16,.19],[.16,.19]]){
      box(g,0xdbb069,x+dx,top+.52,z+dz,.04,.86,.04,.016)
    }
    // static sand: a funnel in the top bulb, a mound + a thin stream in the lower one
    cyl(g,0xf1c86a,x,top+.80,z,.095,.015,.12,14)
    cyl(g,0xf1c86a,x,top+.30,z,.018,.115,.11,14)
    ball(g,0xf1c86a,x,top+.245,z,.10,.06,.10,12)
    // (the glass shell, stream and falling motes are added as dynamic meshes below)
  }
  // ② small brass desk clock with twin bells
  const dkItem=L.counterItems[1]
  {
    const x=dkItem.x,z=dkItem.z
    box(g,0xb98a43,x,top+.04,z,.4,.08,.26,.035)
    for(const s of [-1,1])ball(g,0xd8ae55,x+s*.16,top+.02,z+.09,.055,.04,.055,9)
    const p=group(g,x,top+.28,z+.0)
    disc(p,0xd6a84c,0,0,0,.255,.085,28)
    ring(p,0xf0cf7e,0,0,.05,.235,.028,28)
    disc(p,0xfff5d8,0,0,.05,.195,.03,28)
    for(let k=0;k<12;k++){const tg=group(p,0,0,.07);tg.rotation.z=k*PI/6;box(tg,0x7d604b,0,.155,0,k%3===0?.035:.02,k%3===0?.08:.045,.012,.006)}
    const hg=group(p,0,0,.085);hg.rotation.z=-PI*.55
    box(hg,0x3d2e24,0,.05,0,.035,.12,.02,.008)
    const mg=group(p,0,0,.095);mg.rotation.z=PI*.35
    box(mg,0x3d2e24,0,.08,0,.025,.17,.018,.008)
    ball(p,0xd6a84c,0,0,.11,.03,.03,.02,9)
    for(const s of [-1,1]){ball(p,0xe6b956,s*.21,.28,.0,.075,.07,.06,12);ball(p,0xb98b42,s*.21,.345,.0,.03,.025,.03,8)}
    box(p,0xdbb069,0,.245,0,.16,.035,.04,.015)
  }
  // ③ rolled old parchment time-contract scroll with ribbon + wax seal
  {
    const x=L.counterItems[2].x,z=L.counterItems[2].z
    const p=group(g,x,top+.14,z);p.rotation.y=.22
    const roll=mesh(p,new T.CylinderGeometry(.105,.105,.62,18),0xf0e0b8,0,0,0);roll.rotation.z=PI/2
    for(const sx of [-1,1]){
      const cap=disc(p,0xe4d2a8,sx*.315,0,.0,.105,.03,18);cap.rotation.y=PI/2
      const core=disc(p,0xcdb88a,sx*.333,0,.0,.05,.02,14);core.rotation.y=PI/2
    }
    // peeking parchment flap with a few ink dashes
    box(p,0xf6e9c8,0,.09,.045,.46,.05,.21,.02).rotation.x=-.25
    for(let i=0;i<3;i++)box(p,0x8a6a45,-.1+i*.07,.118,.09,.1-i*.015,.012,.055,.008).rotation.x=-.25
    starMesh(p,0xdbb069,.13,.12,.085,.045,.012,0).rotation.x=-PI/2
    // teal ribbon tie + red wax seal
    box(p,0x1f6f6a,0,0,.108,.08,.155,.02,.012)
    ring(p,0x1f6f6a,0,0,.125,.105,.025,18)
    ball(p,0xb54a3d,.13,-.055,.12,.062,.062,.03,12)
    starMesh(p,0xffd76a,.13,-.055,.148,.03,.008,0)
    // two loose parchment curls at the ends
    ball(p,0xf6e9c8,-.33,-.02,.02,.05,.075,.075,10)
    ball(p,0xf6e9c8,.33,-.03,.03,.045,.07,.07,10)
  }
  // ④ daily-task stand (interactive): tiny easel with checkbox / dash / dot placeholders
  {
    const x=L.counterItems[3].x,z=L.counterItems[3].z
    box(g,0xb59270,x,top+.045,z,.66,.065,.34,.025)
    box(g,0xe1b768,x,top+.085,z,.61,.028,.3,.012)
    const p=group(g,x,top+.32,z-.01);p.rotation.x=-.13
    // wooden frame + cream paper
    box(p,0xb98b42,0,0,0,.69,.52,.075,.03)
    box(p,0xfdf6e0,0,0,.04,.6,.43,.03,.018)
    // teal header strip with a star and three dots
    box(p,0x2b7f7a,0,.155,.058,.5,.062,.02,.012)
    starMesh(p,0xffd76a,-.185,.155,.066,.045,.012,0)
    for(let i=0;i<3;i++)ball(p,0xfff2c0,-.06+i*.07,.155,.066,.02,.02,.014,8)
    // three placeholder rows: checkbox + dash + dot
    for(let i=0;i<3;i++){
      const yy=.065-i*.115
      box(p,0xdbb877,-.205,yy,.058,.07,.07,.022,.012)
      box(p,0x2b7f7a,-.205,yy,.071,.042,.042,.012,.008)
      box(p,0x8a7a5c,-.02,yy,.058,.24,.032,.018,.008)
      ball(p,0xdbb069,.2,yy,.06,.027,.027,.014,8)
    }
    // little brass easel legs behind
    for(const s of [-1,1])stick(g,0x9f7a3e,[x+s*.24,top+.03,z-.14],[x+s*.25,top+.43,z-.12],.028,.028,8)
    box(g,0xe1b768,x,top+.09,z+.14,.3,.035,.035,.01)
  }
  // ⑤ achievement-record book group between brass bookends (interactive)
  {
    const x=L.counterItems[4].x,z=L.counterItems[4].z
    const p=group(g,x,top,z)
    p.rotation.y=-.1
    box(p,0xb59270,0,.03,0,.8,.06,.34,.02)
    // five books, varying height / thickness / colour, spines toward the door
    const books=[
      {w:.115,h:.43,d:.26,c:0x256e6a,dx:-.26},
      {w:.095,h:.50,d:.27,c:0xb0563f,dx:-.14},
      {w:.135,h:.39,d:.25,c:0x3a4f73,dx:-.015},
      {w:.105,h:.47,d:.26,c:0xd2a13c,dx:.115},
      {w:.125,h:.41,d:.25,c:0x7a4d62,dx:.235}
    ]
    for(const [i,b] of books.entries()){
      const bx=b.dx
      box(p,b.c,bx,.06+b.h/2,0,b.w,b.h,b.d,.014)
      // spine bands + star
      for(const yy of [.06+b.h*.22,.06+b.h*.82])box(p,0xf3d68a,bx,yy,b.d/2+.006,b.w*.82,.028,.014,.005)
      starMesh(p,i%2?0xfff0b8:0xffd76a,bx,.06+b.h*.52,b.d/2+.012,.048,.014,0)
      box(p,i%2?0xfff0b8:0xffd76a,bx,.06+b.h*.66,b.d/2+.006,b.w*.45,.025,.012,.004)
    }
    // brass bookends on both ends: L plate + a little round knob
    for(const s of [-1,1]){
      box(p,0xe1b768,s*.345,.16,0,.045,.32,.27,.02)
      box(p,0xe1b768,s*.345,.04,.12,.13,.045,.28,.015)
      ball(p,0xf0cf7e,s*.345,.35,-.02,.055,.055,.045,10)
      ring(p,0xb9863b,s*.345,.16,.132,.13,.018,20)
    }
    // a tiny open ledger card leaning in front (records feel)
    box(p,0xfff3d0,.0,.075,.205,.34,.1,.02,.012).rotation.x=.25
    for(let i=0;i<2;i++)box(p,0xb39a6a,-.06+i*.12,.098,.222,.08,.012,.014,.005).rotation.x=.25
  }
  // ⑥ silver feather quill in a small inkwell
  {
    const x=L.counterItems[5].x,z=L.counterItems[5].z
    cyl(g,0x2a3550,x,top+.09,z,.105,.085,.18,16)
    cyl(g,0xe1b768,x,top+.185,z,.075,.095,.04,16)
    cyl(g,0x1b2440,x,top+.213,z,.062,.062,.012,14)
    ball(g,0xf2f6f8,x-.02,top+.22,z+.02,.04,.02,.04,10)
    const q=group(g,x,top+.2,z);q.rotation.z=-.22;q.rotation.x=-.12
    stick(q,0xe9eef2,[0,0,0],[.06,.62,.04],.026,.034,8)
    const f=featherMesh(q,0xd5dee7,.34,.18,.055);f.position.set(.032,.34,.02);f.rotation.z=-.26;f.rotation.x=.04
    const f2=featherMesh(q,0xf3f8fb,.24,.115,.045);f2.position.set(.048,.3,.045);f2.rotation.z=-.32;f2.rotation.x=.04
    for(let i=0;i<4;i++)ball(q,0xb5c1cd,.035+i*.014,.3+i*.075,.05,.016,.03,.012,8)
    // small silver nib
    ball(q,0x9aa9b8,.0,-.02,.0,.03,.07,.03,10)
  }
  // ⑦ tiny brass seal stamp + its little ink pad
  {
    const x=L.counterItems[6].x,z=L.counterItems[6].z
    box(g,0x8a4a44,x-.16,top+.035,z+.03,.24,.065,.22,.035)
    box(g,0xe1b768,x-.16,top+.072,z+.03,.18,.02,.16,.012)
    starMesh(g,0xffd76a,x-.16,top+.09,z+.03,.05,.012,0).rotation.x=-PI/2
    cyl(g,0xb98b42,x+.07,top+.035,z,.11,.12,.06,18)
    ring(g,0xf0cf7e,x+.07,top+.07,z,.09,.022,18)
    cyl(g,0xe1b768,x+.07,top+.11,z,.065,.08,.09,14)
    ball(g,0xe9c46c,x+.07,top+.19,z,.085,.09,.085,14)
    box(g,0xdbb069,x+.07,top+.29,z,.045,.055,.045,.02)
    ball(g,0xf1d78b,x+.07,top+.335,z,.035,.03,.035,10)
    // a little red wax star beside the stamp
    ball(g,0xa94b3e,x+.24,top+.025,z-.02,.07,.03,.07,12)
    starMesh(g,0xffd76a,x+.24,top+.058,z-.02,.04,.01,0).rotation.x=-PI/2
  }
  // ⑧ glass jar filled with starlight dust
  {
    const x=L.counterItems[7].x,z=L.counterItems[7].z
    cyl(g,0xe1b768,x,top+.035,z,.225,.24,.07,22)
    cyl(g,0xb59270,x,top+.085,z,.205,.215,.035,22)
    cyl(g,0xb98b42,x,top+.7,z,.13,.14,.07,18)
    ball(g,0xf0cf7e,x,top+.75,z,.06,.05,.06,10)
    // a satin ribbon around the neck
    ring(g,0x2f6f6d,x,top+.655,z,.14,.028,20)
    ball(g,0x2f6f6d,x+.19,top+.58,z+.02,.065,.05,.05,10)
    // starlight contents: tiny gold / pale dots and stars (drawn inside the glass)
    const pts=[[0,.24,.0],[.07,.31,.02],[-.06,.36,.03],[.09,.45,.01],[-.08,.5,.02],[.02,.56,.03],[-.1,.6,.0],[.07,.62,.03],[.0,.42,.05],[-.03,.3,.05]]
    for(const [dx,dy,dz] of pts){ if((Math.round(dy*100))%3===0)starMesh(g,0xffe38a,x+dx,top+dy,z+dz,.045,.014,0); else ball(g,0xffe38a,x+dx,top+dy,z+dz,.024,.024,.02,8) }
    for(const [dx,dy] of [[.05,.26],[-.04,.47],[.03,.52]])ball(g,0xffffff,x+dx,top+dy,z+.02,.015,.015,.012,7)
    // decorative star tag hanging from the lid
    starMesh(g,0xffd76a,x+.2,top+.33,z+.03,.055,.016,0)
  }

  // ---- counter ends: two brass pocket watches, two mini hourglasses + a desk digital clock ----
  function pocketWatch(x,z){
    const p=group(g,x,top,z)
    cyl(p,0x6b5140,0,.02,0,.16,.18,.04,18)
    cyl(p,0xd9ae5d,0,.047,0,.155,.165,.022,18)
    disc(p,0xd9ae5d,0,.175,.0,.155,.055,24)
    ring(p,0xf1cf7e,0,.175,.035,.14,.02,24)
    disc(p,0xfff5dc,0,.175,.036,.118,.022,24)
    for(let k=0;k<12;k++){const tg=group(p,0,.175,.052);tg.rotation.z=k*PI/6;box(tg,0x7d604b,0,.095,0,k%3===0?.022:.012,k%3===0?.05:.028,.012,.005)}
    const hg=group(p,0,.175,.058);hg.rotation.z=-PI*.35
    box(hg,0x3d2e24,0,.03,0,.022,.075,.014,.007)
    const mg=group(p,0,.175,.064);mg.rotation.z=PI*.28
    box(mg,0x3d2e24,0,.05,0,.016,.115,.012,.006)
    ball(p,0xd9ae5d,0,.175,.072,.025,.025,.018,9)
    ball(p,0xd9ae5d,0,.357,.01,.05,.045,.045,10)
    ring(p,0xd9ae5d,0,.415,.0,.045,.014,16)
    for(const [dx,dy,dz] of [[-.19,.06,.08],[-.24,.045,.1],[-.2,.035,.125]])ball(p,0xd9ae5d,dx,dy,dz,.03,.03,.025,8)
    starMesh(p,0xffd76a,0,.175,.065,.04,.012,0)
  }
  for(const [x,z] of L.decor.pocketWatches)pocketWatch(x,z)
  function miniHourglass(x,z){
    const p=group(g,x,top,z)
    cyl(p,0x6b5140,0,.015,0,.125,.14,.03,16)
    cyl(p,0xd9ae5d,0,.033,0,.105,.115,.015,16)
    cyl(p,0x6b5140,0,.36,0,.10,.11,.028,16)
    ball(p,0xd9ae5d,0,.39,0,.035,.03,.035,9)
    for(const s of [-1,1])box(p,0xe0bc78,s*.10,.2,0,.025,.33,.025,.01)
    ball(p,0xcdeee8,0,.26,0,.075,.095,.075,12)
    ball(p,0xcdeee8,0,.115,0,.075,.095,.075,12)
    cyl(p,0xf0c462,0,.275,0,.045,.006,.04,12)
    cyl(p,0xf0c462,0,.10,0,.006,.052,.038,12)
    ball(p,0xf0c462,0,.078,0,.046,.025,.046,10)
    ring(p,0xd9ae5d,0,.185,0,.037,.014,14)
    ball(p,0xffffff,-.025,.275,.045,.014,.024,.01,7)
  }
  for(const [x,z] of L.decor.miniHourglasses)miniHourglass(x,z)
  {
    const d=L.digitalClocks[1],x=d.x,cy=d.y,z=d.z
    // enlarged 1.2×.48 ink-glass face: dark wood mantel case + brass bezel.
    // The plane sits at z=.40, in front of every case part (bezel front .39).
    box(g,0x3a261b,x,top+.025,z-.19,1.14,.05,.48,.022)              // foot
    box(g,0xd9ae5d,x,top+.055,z-.19,1.08,.018,.42,.008)             // brass base line
    box(g,0x4a2f20,x,cy,z-.20,1.32,.52,.30,.035)                    // dark wood case body
    box(g,0x6b4a34,x,cy,z-.19,1.25,.48,.26,.022)                    // front walnut panel
    box(g,0x3a261b,x,cy+.29,z-.20,1.34,.06,.40,.025)                // top cap
    box(g,0xd9ae5d,x,cy+.329,z-.20,1.16,.018,.32,.008)              // brass top line
    box(g,0xc99c55,x,cy,z-.035,d.w+.055,d.h+.055,.05,.022)          // thin brass bezel (front .39)
    box(g,0x1c120c,x,cy,z-.070,d.w+.03,d.h+.03,.03,.012)            // shadow lip behind the brass
    for(const s of [-1,1])ball(g,0xd9ae5d,x+s*(d.w/2+.045),cy,z-.03,.026,.026,.02,8)
    for(const s of [-1,1])ball(g,0xd9ae5d,x+s*.59,top+.075,z-.20,.025,.025,.02,8)
    starMesh(g,0xffd86a,x,cy+.36,z-.20,.05,.014,0)
  }

  // ---- two small floor hourglasses in the front corners ----
  for(const [x,z] of L.cornerHourglasses){
    cyl(g,0xd2ae8d,x,.06,z,.29,.32,.12,20)
    cyl(g,0xe1b768,x,.135,z,.255,.26,.035,20)
    cyl(g,0xd2ae8d,x,1.0,z,.24,.26,.1,20)
    ball(g,0xe1b768,x,1.08,z,.075,.055,.075,10)
    for(let i=0;i<3;i++){const a=i*TAU/3+.5;box(g,0xdbb069,x+sin(a)*.22,.57,z+cos(a)*.22,.05,.84,.05,.022)}
    ball(g,0xcdeee8,x,.79,z,.155,.2,.155,16)
    ball(g,0xcdeee8,x,.375,z,.155,.2,.155,16)
    cyl(g,0xf0c462,x,.82,z,.10,.015,.085,14)
    cyl(g,0xf0c462,x,.32,z,.015,.115,.075,14)
    ball(g,0xf0c462,x,.265,z,.10,.05,.10,12)
    ring(g,0xe1b768,x,.585,z,.078,.028,16)
    ball(g,0xffffff,x-.055,.84,z+.095,.03,.045,.02,8)
    starMesh(g,0xffd76a,x,.0,z+.31,.07,.02,0).rotation.x=-PI/2
  }

  // ---- owl behind the counter, facing the door ----
  const owl=buildOwl({zzz:true})
  owl.group.position.set(L.owl.x,L.owl.y,L.owl.z)
  owl.group.scale.setScalar(L.owl.scale)
  const room=batch(g)
  room.name='star-bank'
  room.userData.bankLayout=bankLayout
  scene.add(room,owl.group)

  // ---- dynamic pieces: hourglass glass + falling sand, portal glow + beads ----
  // All of these are pre-built; update() only moves existing objects / edits
  // existing material opacities, so no geometry or material is allocated per frame.
  const hg0=L.counterItems[0]
  const hgGlassMat=new T.MeshStandardMaterial({color:0xd6f6ff,transparent:true,opacity:.4,roughness:.12,metalness:0,depthWrite:false,side:T.DoubleSide})
  const hgProfile=[[.035,0],[.10,.05],[.165,.14],[.19,.25],[.165,.36],[.10,.47],[.045,.52],[.04,.55],[.045,.58],[.10,.63],[.165,.74],[.19,.85],[.165,.96],[.10,1.05],[.035,1.10]]
  const hgGlass=new T.Mesh(new T.LatheGeometry(hgProfile.map(p=>new T.Vector2(p[0],p[1])),22),hgGlassMat)
  hgGlass.position.set(hg0.x,top+.095,hg0.z);hgGlass.scale.set(.80,.74,.80)
  hgGlass.name='archive-hourglass-glass';hgGlass.renderOrder=2
  scene.add(hgGlass)
  // starlight jar: a clear glass sleeve around the batched stars + a faint warm glow
  const jar0=L.counterItems[7]
  const jarGlassMat=new T.MeshStandardMaterial({color:0xe8fbff,transparent:true,opacity:.28,roughness:.12,metalness:0,depthWrite:false,side:T.DoubleSide})
  const jarGlass=new T.Mesh(new T.CylinderGeometry(.205,.185,.53,22,1,true),jarGlassMat)
  jarGlass.position.set(jar0.x,top+.385,jar0.z);jarGlass.name='archive-starlight-glass';jarGlass.renderOrder=2;scene.add(jarGlass)
  const jarGlowMat=new T.MeshBasicMaterial({color:0xffe9a0,transparent:true,opacity:.13,blending:T.AdditiveBlending,depthWrite:false})
  const jarGlow=new T.Mesh(new T.SphereGeometry(1,12,10),jarGlowMat)
  jarGlow.position.set(jar0.x,top+.4,jar0.z);jarGlow.scale.set(.13,.2,.13);jarGlow.name='archive-starlight-glow';jarGlow.renderOrder=3;scene.add(jarGlow)
  const streamMat=new T.MeshBasicMaterial({color:0xffdd85,transparent:true,opacity:.85})
  const stream=new T.Mesh(new T.CylinderGeometry(.011,.008,.22,8),streamMat)
  stream.position.set(hg0.x,1.385,hg0.z);stream.name='archive-hourglass-stream'
  scene.add(stream)
  const moteGeo=new T.SphereGeometry(1,8,6)
  const motes=[]
  for(let i=0;i<7;i++){
    const mm=new T.MeshBasicMaterial({color:i%2?0xffe69c:0xffd46e,transparent:true,opacity:.8})
    const m=new T.Mesh(moteGeo,mm);m.name='archive-hourglass-mote'
    scene.add(m);motes.push(m)
  }
  // portal: a slowly drifting pale-blue glow ring + soft inner haze + 12 light beads
  const glowRingMat=new T.MeshBasicMaterial({color:0xa9ecff,transparent:true,opacity:.34,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide})
  const glowRing=new T.Mesh(new T.ShapeGeometry(archRingPath(0,P.glowOuter,P.glowInner,P.bottom,P.spring),26),glowRingMat)
  glowRing.position.z=-4.272;glowRing.name='archive-portal-glow';glowRing.renderOrder=3;scene.add(glowRing)
  const hazeMat=new T.MeshBasicMaterial({color:0x79d6ff,transparent:true,opacity:.085,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide})
  const haze=new T.Mesh(new T.ShapeGeometry(archPath(0,.93,P.bottom+.03,P.spring),22),hazeMat)
  haze.position.z=-4.382;haze.name='archive-portal-haze';haze.renderOrder=2;scene.add(haze)
  const beadGeo=new T.SphereGeometry(1,10,8)
  const beads=[]
  for(let i=0;i<P.beads;i++){
    const bm=new T.MeshBasicMaterial({color:i%3===0?0xfff2c0:0xc9f5ff,transparent:true,opacity:.7,blending:T.AdditiveBlending,depthWrite:false})
    const b=new T.Mesh(beadGeo,bm);b.name='archive-portal-bead';b.scale.setScalar(.04);scene.add(b);beads.push(b)
  }
  const beadR=(P.glowInner+P.glowOuter)/2
  function placeBead(b,s){
    const jamb=P.spring-.5,arcLen=PI*beadR,total=2*jamb+arcLen,d=s*total
    let x,y
    if(d<jamb){x=-beadR;y=.5+d}
    else if(d<jamb+arcLen){const a=PI-(d-jamb)/beadR;x=sin(a)*beadR;y=P.spring+cos(a)*beadR}
    else{x=beadR;y=P.spring-(d-jamb-arcLen)}
    b.position.set(x,y,-4.258)
  }

  // ---- ink-glass digital clocks: 24 archive faces + 2 live local-time clocks ----
  const nowFn=typeof opts.now==='function'?opts.now:()=>new Date()
  const canvasFactory=opts.createCanvas
  const randomSrc=typeof opts.random==='function'?opts.random:Math.random
  const glassMetas=[]
  const boxDisplays=[]
  {
    const archGlass=group();archGlass.name='bank-glass-archive';scene.add(archGlass)
    archGlass.userData={style:GLASS_CLOCKS,count:24,static:true}
    for(let i=0;i<L.archive.boxClocks.length;i++){
      const bc=L.archive.boxClocks[i],time=bc.time,tone=i<12?'gold':'mint'
      const {tex,ctx,canvas}=makeGlassTexture(canvasFactory,GLASS_SPECS.box.canvasW,GLASS_SPECS.box.canvasH,time,tone)
      const m=glassPlane(tex,GLASS_SPECS.box.w,GLASS_SPECS.box.h,bc.x,bc.y,L.archive.screenZ)
      m.name='bank-glass-box-'+String(i+1).padStart(2,'0')
      const meta={id:m.name,kind:'box',live:false,static:true,style:GLASS_CLOCKS,text:time,w:GLASS_SPECS.box.w,h:GLASS_SPECS.box.h,canvasW:GLASS_SPECS.box.canvasW,canvasH:GLASS_SPECS.box.canvasH,font:GLASS_FONT,digits:4,seconds:false,tone,colors:{gold:GLASS_COLORS.gold,mint:GLASS_COLORS.mint,colon:GLASS_COLORS.colon},x:bc.x,y:bc.y}
      m.userData=meta
      archGlass.add(m);glassMetas.push(meta)
      boxDisplays.push({mesh:m,meta,tex,ctx,canvas})
    }
  }
  // two live clocks: the centred wall HH:MM:SS (warm-gold HH:MM + mint SS) and the desk HH:MM (gold)
  const glassLives=L.digitalClocks.map(d=>{
    const grp=group();grp.name='bank-digital-'+d.id;scene.add(grp)
    const initial=d.seconds?'00:00:00':'00:00'
    const {tex,ctx,canvas}=makeGlassTexture(canvasFactory,d.canvasW,d.canvasH,initial,d.tone)
    const mesh=glassPlane(tex,d.w,d.h,d.x,d.y,d.z)
    grp.add(mesh)
    const meta={id:d.id,kind:d.kind,live:true,static:false,style:GLASS_CLOCKS,text:initial,w:d.w,h:d.h,canvasW:d.canvasW,canvasH:d.canvasH,font:GLASS_FONT,digits:d.digits,seconds:d.seconds,tone:d.tone,colors:{gold:GLASS_COLORS.gold,mint:GLASS_COLORS.mint,colon:GLASS_COLORS.colon},canvas:!!canvas,fallback:!canvas}
    grp.userData=meta;mesh.userData=meta
    glassMetas.push(meta)
    return {d,grp,mesh,meta,tex,ctx,canvas:canvas||null}
  })
  room.userData.glassClocks=glassMetas
  room.userData.glassClockStyle=GLASS_STYLE
  glassLives.sort((a,b)=>(a.d.kind==='wall'?0:1)-(b.d.kind==='wall'?0:1))
  function setDisplays(txt){
    for(const disp of glassLives){
      const text=disp.d.seconds?txt.hms:txt.hm
      if(disp.meta.text===text)continue
      disp.meta.text=text;disp.grp.userData.text=text;disp.mesh.userData.text=text
      // browser: repaint the one canvas & flag its texture; Node fallback: metadata only
      if(disp.ctx){drawGlassFace(disp.ctx,disp.d.canvasW,disp.d.canvasH,text,disp.d.tone);disp.tex.needsUpdate=true}
    }
  }
  // seed the current local time immediately (before the first update() tick)
  setDisplays(clockStrings(nowFn()))

  // ---- archive-box reroll: called by world/home once whenever the girl truly enters room='bank' ----
  const layoutBoxGlass=bankLayout.glassClocks.filter(g=>g.kind==='box')
  function rerollClocks(random){
    const prev=L.archive.boxClocks.map(c=>c.time)
    const next=pickBoxTimes(prev,clockStrings(nowFn()).hm,typeof random==='function'?random:randomSrc)
    for(let i=0;i<next.length;i++){
      const t=next[i],bc=L.archive.boxClocks[i],dd=boxDisplays[i]
      bc.time=t
      dd.meta.text=t;dd.mesh.userData.text=t
      layoutBoxGlass[i].text=t
      // repaint all 24 glass textures (browser only; Node fallback keeps metadata only)
      if(dd.ctx){drawGlassFace(dd.ctx,dd.canvas.width,dd.canvas.height,t,dd.meta.tone);dd.tex.needsUpdate=true}
    }
    for(let i=0;i<next.length;i++)archiveClockTimes[i]=next[i]
    return next.slice()
  }

  // portal centre: big analog local-time clock. The dial, rim and hands all sit
  // in one group that bobs vertically with the 14 stars behind it.
  const PC=L.portal.clock, PB=L.portal.bob
  const pclock=group();pclock.name='bank-portal-clock';pclock.position.set(PC.x,PC.y,-4.33);scene.add(pclock)
  disc(pclock,0x151b2a,0,0,0,PC.r,.05,44).name='portal-clock-dial'
  ring(pclock,0xe1b768,0,0,.02,PC.r+.015,.04,44)
  ring(pclock,0xe0bc78,0,0,.035,PC.r-.045,.014,40)
  ring(pclock,0x8c6a35,0,0,.04,PC.r-.10,.008,40)
  for(let k=0;k<12;k++){
    const tg=group(pclock,0,0,.045);tg.rotation.z=k*PI/6
    box(tg,k%3===0?0xffe9b0:0xe1c88a,0,PC.r-.135,0,k%3===0?.06:.03,k%3===0?.12:.065,.022,.008)
    const tm=group(pclock,0,0,.045);tm.rotation.z=(k+.5)*PI/6
    box(tm,0xc9b07a,0,PC.r-.07,0,.018,.035,.016,.006)
  }
  for(const a of [PI/4,3*PI/4,5*PI/4,7*PI/4])ball(pclock,0xd9ae5d,Math.sin(a)*(PC.r-.07),Math.cos(a)*(PC.r-.07),.055,.022,.022,.018,8)
  const pclkHour=group(pclock,0,0,.07);pclkHour.name='portal-clock-hour'
  box(pclkHour,0xfff1c9,0,.12,0,.07,.24,.026,.012)
  const pclkMinute=group(pclock,0,0,.082);pclkMinute.name='portal-clock-minute'
  box(pclkMinute,0xfff1c9,0,.18,0,.045,.36,.022,.01)
  const pclkSecond=group(pclock,0,0,.095);pclkSecond.name='portal-clock-second'
  box(pclkSecond,0x9df2d8,0,.21,0,.026,.42,.02,.008)
  ball(pclkSecond,0x9df2d8,0,-.06,0,.035,.035,.018,8)
  ball(pclock,0xe1b768,0,0,.11,.045,.045,.028,10)

  // 14 floating stars inside the arch, sharing the clock's bob rhythm
  const portalStarMats=[new T.MeshBasicMaterial({color:0xffe08a,transparent:true,opacity:.85,depthWrite:false,blending:T.AdditiveBlending}),new T.MeshBasicMaterial({color:0x9fe8ff,transparent:true,opacity:.85,depthWrite:false,blending:T.AdditiveBlending})]
  const portalStars=[]
  {
    const sg=new T.ExtrudeGeometry(starShape(1,.45),{depth:.022,bevelEnabled:false});sg.translate(0,0,-.011)
    const pos=[[-.86,1.50,.07],[-.82,2.05,.055],[-.68,2.55,.065],[-.42,2.92,.05],[0,3.10,.075],[.42,2.92,.055],[.68,2.55,.06],[.82,2.05,.07],[.86,1.50,.055],[.76,1.02,.065],[.42,.84,.055],[0,.76,.07],[-.42,.84,.05],[-.76,1.02,.06]]
    for(let i=0;i<pos.length;i++){
      const [x,y,sz]=pos[i],m=new T.Mesh(sg,portalStarMats[i%2])
      m.name='portal-star';m.position.set(x,y,-4.386);m.scale.setScalar(sz);m.userData={bx:x,by:y,bs:sz};m.renderOrder=2;scene.add(m);portalStars.push(m)
    }
  }

  // grandfather clock to the owl's right, behind the counter: deep wood case,
  // cream dial with three live hands and a slowly swinging brass pendulum.
  const Pend=L.pendulumClock
  const pend=group();pend.name='bank-pendulum-clock';scene.add(pend)
  {
    const px=Pend.x,pz=Pend.z,py=Pend.dialY
    box(pend,0x2e1d14,px,.10,pz,.70,.20,.48,.04)
    box(pend,0xd9ae5d,px,.207,pz,.64,.024,.44,.012)
    box(pend,0x7d5c47,px,.66,pz,.52,.90,.34,.035)
    box(pend,0x4a3022,px,.66,pz+.165,.40,.74,.045,.02)
    box(pend,0x1b110c,px,.66,pz+.192,.34,.62,.03,.02)
    for(const sx of [-1,1])box(pend,0xd9ae5d,px+sx*.19,.66,pz+.205,.038,.66,.04,.012)
    for(const yy of [.35,.97])box(pend,0xd9ae5d,px,yy,pz+.205,.42,.038,.04,.012)
    box(pend,0x4a3022,px,1.15,pz,.66,.10,.42,.03)
    box(pend,0x5a3c2a,px,1.45,pz,.66,.50,.40,.04)
    for(const sx of [-1,1]){
      cyl(pend,0xd9ae5d,px+sx*.30,1.44,pz+.17,.033,.033,.46,10)
      ball(pend,0xd9ae5d,px+sx*.30,1.66,pz+.17,.05,.04,.05,10)
      ball(pend,0xd9ae5d,px+sx*.30,1.22,pz+.17,.05,.04,.05,10)
    }
    box(pend,0x7d5c47,px,1.72,pz,.74,.09,.46,.035)
    disc(pend,0x4a3022,px,1.68,pz,.22,.28,20)
    ball(pend,0xd9ae5d,px,1.895,pz,.04,.04,.04,10)
    starMesh(pend,0xffd86a,px,1.885,pz+.04,.05,.014,0)
    disc(pend,0xd9ae5d,px,py,pz+.20,Pend.dialR+.03,.05,30)
    ring(pend,0xf1cf7e,px,py,pz+.225,Pend.dialR-.005,.022,30)
    disc(pend,0xfff4d8,px,py,pz+.215,Pend.dialR-.02,.04,30)
    disc(pend,0xf1e3c2,px,py,pz+.24,Pend.dialR*.62,.012,24)
    for(let k=0;k<12;k++){
      const tg=group(pend,px,py,pz+.255);tg.rotation.z=k*PI/6
      box(tg,0x7d604b,0,Pend.dialR*.80,0,k%3===0?.045:.028,k%3===0?.11:.06,.02,.008)
    }
    const ph=group(pend,px,py,pz+.27);ph.name='pendulum-hour'
    box(ph,0x3d2e24,0,Pend.dialR*.26,0,.055,.15,.022,.01)
    const pm=group(pend,px,py,pz+.28);pm.name='pendulum-minute'
    box(pm,0x3d2e24,0,Pend.dialR*.36,0,.04,.21,.02,.008)
    const ps=group(pend,px,py,pz+.29);ps.name='pendulum-second'
    box(ps,0xb0563f,0,Pend.dialR*.43,0,.022,.26,.018,.006)
    ball(pend,0xd9ae5d,px,py,pz+.30,.035,.035,.024,10)
    // pendulum: pivot at the top of the recess; brass rod + bob
    const pb=group(pend,px,1.08,pz+.225);pb.name='pendulum-bob'
    box(pb,0xd9ae5d,0,-Pend.bobLen/2,0,.026,Pend.bobLen,.026,.01)
    disc(pb,0xe1b768,0,-Pend.bobLen,0,Pend.bobR,.06,24)
    disc(pb,0xffe7a8,0,-Pend.bobLen,.036,Pend.bobR*.58,.03,18)
    ball(pb,0xf1cf7e,0,-Pend.bobLen-.07,0,.03,.03,.03,8)
    pend.userData.hands={hour:ph,minute:pm,second:ps,bob:pb}
  }
  const pendHands=pend.userData.hands

  let last=0,darkNow=0,clockText={hm:'',hms:''}
  function update(t,happy=false,open=false,night=false){
    const dt=Math.min(.08,Math.max(0,t-last))||.016
    last=t
    const target=night?1:0
    darkNow+=(target-darkNow)*Math.min(1,dt*3.6)
    if(Math.abs(target-darkNow)<.002)darkNow=target
    owl.update(t,night,dt,reduced?.45:1)

    // Device-local time drives the pendulum clock, the portal clock and the
    // three digital clocks. It keeps ticking under reduced motion; only the
    // pendulum swing and the portal bob / star drift are frozen.
    const now=nowFn(), ang=clockAngles(now), txt=clockStrings(now)
    pclkHour.rotation.z=-ang.hour;pclkMinute.rotation.z=-ang.minute;pclkSecond.rotation.z=-ang.second
    pendHands.hour.rotation.z=-ang.hour;pendHands.minute.rotation.z=-ang.minute;pendHands.second.rotation.z=-ang.second
    setDisplays(txt)
    clockText={hm:txt.hm,hms:txt.hms}
    const phase=2*PI*t/PB.period
    const bob=reduced?0:PB.amp*Math.sin(phase)
    pclock.position.y=PC.y+bob
    const starA=reduced?.85:.58+.32*Math.sin(phase)
    portalStarMats[0].opacity=starA;portalStarMats[1].opacity=starA
    for(const st of portalStars){
      const {bx,by,bs}=st.userData
      st.position.x=bx;st.position.y=by+bob
      st.scale.setScalar(reduced?bs:bs*(1+.16*Math.sin(phase)))
    }
    pendHands.bob.rotation.z=reduced?0:Pend.amp*Math.sin(2*PI*t/Pend.period)

    const tt=reduced?0:t
    // portal rim + haze breathe slowly; beads drift up the left jamb, over the
    // arch and down the right jamb in a quiet 19 s loop (no hard flashing).
    glowRingMat.opacity=.30+.16*Math.sin(tt*.9)
    hazeMat.opacity=.07+.05*Math.sin(tt*.72+.8)+.035*darkNow
    for(let i=0;i<beads.length;i++){
      const b=beads[i]
      const s=reduced?(i/beads.length+.04)%1:(t*P.beadSpeed+i/beads.length)%1
      placeBead(b,s)
      const f=Math.sin(PI*(reduced?.5:s))
      b.material.opacity=reduced?.55:.15+.75*Math.pow(Math.max(0,Math.sin(PI*s)),1.4)
      b.scale.setScalar(reduced?.04:.028+.022*Math.max(0,f))
    }
    // hourglass: thin stream + a few tiny motes falling from the neck into the mound
    streamMat.opacity=reduced?.8:.58+.28*Math.sin(tt*2.1)
    stream.scale.y=reduced?1:.9+.12*Math.sin(tt*1.7)
    for(let i=0;i<motes.length;i++){
      const m=motes[i]
      if(reduced){
        m.position.set(hg0.x+.012*Math.sin(i*1.9),1.46-i*.028,hg0.z+.012*Math.cos(i*1.7))
        m.scale.setScalar(.011+.003*Math.sin(i*1.3));m.material.opacity=.55
      } else {
        const f=(tt*.42+i/motes.length)%1
        m.position.set(hg0.x+.014*Math.sin(tt*1.3+i*1.9),1.47-f*.215,hg0.z+.012*Math.cos(tt*1.1+i*1.7))
        m.scale.setScalar(.008+.008*Math.max(0,Math.sin(PI*f)))
        m.material.opacity=.12+.8*Math.max(0,Math.sin(PI*f))
      }
    }
  }
  update.dark=()=>darkNow
  update.wakeOwl=()=>owl.wake()
  update.nudgeOwl=()=>owl.nudge()
  // read-only animation metadata for tests / e2e (no state change): blink openness,
  // awake token, nudge window and the current owl motion measurements.
  update.owlState=()=>({open:owl.state.open,awake:owl.state.awake,wokeUntil:owl.state.wokeUntil,nudging:!!owl.state.nudging,nudgeStart:owl.state.nudgeStart,nudgeCount:owl.state.nudgeCount||0,headTilt:owl.state.headTilt||0,torsoY:owl.state.torsoY||0,torsoRoll:owl.state.torsoRoll||0})
  update.reduced=reduced
  update.clockText=()=>({...clockText})
  update.clockNow=()=>nowFn()
  update.rerollClocks=rerollClocks
  return update
}
