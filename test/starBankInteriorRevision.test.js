import test from 'node:test'
import assert from 'node:assert/strict'
import Module from 'node:module'
import {readFileSync} from 'node:fs'
import * as T from 'three'
import * as Bank from '../src/starBankInterior.js'
import {
  buildOwl, buildStarBankInterior, bankView, bankSpots, bankLayout, bankHotspots, bankCounterItems,
  archiveClockTimes, clockAngles, clockStrings, minutesToHM,
  GLASS_FONT, GLASS_CLOCKS, GLASS_COLORS, GLASS_STYLE, GLASS_SPECS, pickBoxTimes
} from '../src/starBankInterior.js'
import {indoorFloor, roomTilt} from '../src/indoorWalk.js'

// home.js imports its stylesheet with Vite in the app; load it CSS-less here so
// the pure lighting recipe can be checked in Node.
function cssless(url,context,next){
  return url.endsWith('.css')?{format:'module',source:'',shortCircuit:true}:next(url,context)
}
const hook=Module.registerHooks?.({load:cssless})
if(!hook)Module.register('data:text/javascript,'+encodeURIComponent('export '+cssless))
const {interiorLighting,STORE_DAY_LIGHT,interiorHasLamp}=await import('../src/home.js')
hook?.deregister?.()
// world.js imports home.js (and its stylesheet) too; use the same css-less hook once more.
const hook2=Module.registerHooks?.({load:cssless})
const {createBankEntryGate}=await import('../src/world.js')
hook2?.deregister?.()

const sin=Math.sin(roomTilt),cos=Math.cos(roomTilt)
const unit=(w,h)=>Math.min(w/17.4,h/11.6)
const screen=(x,y,z,w,h)=>({x:w/2+x*unit(w,h),y:h/2+(z*sin-(y-1.55)*cos)*unit(w,h)})
const luminance=([r,g,b])=>0.2126*r+0.7152*g+0.0722*b
const close=(a,b,t=1e-6)=>Math.abs(a-b)<=t

// Parse the anchored .at-home divs of bankView() in document order.
function spotAnchors(html){
  const out=[]
  for(const m of html.matchAll(/class="at-home (spot-[a-z]+)" style="--x:([-\d.]+);--y:([-\d.]+);--w:([-\d.]+);--h:([-\d.]+)"><button[^>]*data-act="([^"]+)"/g)){
    out.push({cls:m[1],act:m[6],x:+m[2],y:+m[3],w:+m[4],h:+m[5]})
  }
  return out
}
function bbox(obj){
  obj.updateWorldMatrix(true,true)
  return new T.Box3().setFromObject(obj)
}
function vec(obj){
  obj.updateWorldMatrix(true,true)
  return obj.getWorldPosition(new T.Vector3())
}
// Count vertices whose colour has the same chroma as `hex` (batch() only
// multiplies every base colour by a grey shade, so the hue ratios survive).
// An optional [x0,x1,y0,y1,z0,z1] box restricts the count to a region.
function chromaCount(room,hex,tol=.008,box=null){
  const attr=room.geometry.attributes.color
  const p=room.geometry.attributes.position
  const c=new T.Color(hex),n=c.r+c.g+c.b,nb=[c.r/n,c.g/n,c.b/n]
  let count=0
  for(let i=0;i<attr.count;i++){
    if(box){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);if(x<box[0]||x>box[1]||y<box[2]||y>box[3]||z<box[4]||z>box[5])continue}
    const r=attr.getX(i),g=attr.getY(i),b=attr.getZ(i),s=r+g+b
    if(s<=0)continue
    if(Math.abs(r/s-nb[0])+Math.abs(g/s-nb[1])+Math.abs(b/s-nb[2])<tol)count++
  }
  return count
}
// Vertices of the single batched room mesh inside an axis-aligned box.
function vertsIn(room,x0,x1,y0,y1,z0,z1){
  const p=room.geometry.attributes.position
  const out=[]
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
    if(x>=x0&&x<=x1&&y>=y0&&y<=y1&&z>=z0&&z<=z1)out.push([x,y,z])
  }
  return out
}
const dozeOwl=(owl,n=24,dt=.05)=>{for(let i=0;i<n;i++)owl.update(i*dt,false,dt)}
const rectAt=(st,vW,vH)=>{
  const u=unit(vW,vH),cx=vW/2+st.x*u,cy=vH/2+st.y*u
  const w=Math.max(44,st.w*u),h=Math.max(44,st.h*u)
  return {l:cx-w/2,r:cx+w/2,t:cy-h/2,b:cy+h/2}
}
const overlapRect=(p,q)=>p.l<q.r&&q.l<p.r&&p.t<q.b&&q.t<p.b
const containsRect=(a,b,tol=1)=>a.l<=b.l+tol&&a.r>=b.r-tol&&a.t<=b.t+tol&&a.b>=b.b-tol

// ---- ink-glass helpers: all 26 numeral clocks are textured glass faces now ----
const glassGroup=(scene,id)=>{const g=scene.getObjectByName('bank-digital-'+id);assert.ok(g?.isGroup,'glass clock group '+id+' exists');return g}
const glassText=(scene,id)=>glassGroup(scene,id).userData.text
function assertGlassMeta(f,label){
  assert.equal(f.style,GLASS_CLOCKS,label+' is an ink-glass clock')
  assert.ok(f.font.includes('Arial Rounded MT Bold'),label+' uses the bold rounded system font stack')
  assert.ok(f.font.includes('sans-serif'),label+' font stack ends in sans-serif')
  assert.equal(f.colors.gold,'#ffe2a0');assert.equal(f.colors.mint,'#b8f3dc');assert.equal(f.colors.colon,'#f6d488')
  assert.ok(['gold','mint','mixed'].includes(f.tone),label+' carries a digit tone')
}

// Actual projected extent of the visible owl (all vertices above the counter's
// back edge) at one viewport — used to prove the hotspot covers the whole owl.
function visibleOwlBounds(scene,W,H){
  const og=scene.children.find(o=>o.userData?.owl)
  assert.ok(og,'the owl group is in the interior scene')
  og.updateMatrixWorld(true)
  const back=screen(0,bankLayout.counter.top,bankLayout.counter.back,W,H).y
  let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity
  const v=new T.Vector3()
  og.traverse(o=>{
    if(!o.isMesh)return
    const p=o.geometry.attributes.position
    for(let i=0;i<p.count;i++){
      v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld)
      const s=screen(v.x,v.y,v.z,W,H)
      if(s.y<=back+1){if(s.x<x0)x0=s.x;if(s.x>x1)x1=s.x;if(s.y<y0)y0=s.y;if(s.y>y1)y1=s.y}
    }
  })
  return {x0,x1,y0,y1,back}
}

test('the clock hall has no old window, striped wall, gallery, jar shelf, task board, pendant, or owl bow tie',()=>{
  for(const k of ['window','stripes','shelf','achievementWall','wallStars','wallDots','medals'])assert.equal(k in bankLayout,false,'old layout block "'+k+'" is gone')
  assert.equal(bankLayout.pendant,false,'the pendant flag stays off')
  assert.equal(bankSpots.piggy,undefined,'the old piggy/shelf spot is gone')
  const scene=new T.Scene()
  buildStarBankInterior(scene,{reducedMotion:true})
  const room=scene.getObjectByName('star-bank')
  assert.ok(room?.isMesh,'the batched star-bank room mesh exists')
  assert.equal(room.userData.bankLayout,bankLayout)
  for(const n of ['star-bank-sky','star-bank-window-glass','star-bank-window-light','star-bank-window-sun','star-bank-window-halo','star-bank-window-night'])assert.equal(scene.getObjectByName(n),undefined,'old window object '+n+' is gone')
  scene.traverse(o=>{if(o.name)assert.ok(!/window|sky/i.test(o.name),'no window/sky object remains: '+o.name)})
  for(const c of [0x78caf5,0x1a214d,0xd9f0fb,0xcdebe6,0xf0b878,0xf7c58a,0xf2b97c])assert.equal(chromaCount(room,c),0,'old token '+c.toString(16)+' no longer exists')
  assert.equal(vertsIn(room,.05,.9,3.6,5.1,.05,1.2).length,0,'old pendant zone is empty')
  assert.equal(chromaCount(room,0xffe9b0),0,'the old brass 01–32 number digits are gone')
  assert.equal(chromaCount(room,0x2a221c),0,'the old dark number plates are gone')
  // no cream flip / seven-segment residue in metadata, names or batch colours
  assert.equal(bankLayout.flipClocks,undefined,'the old cream flipClocks list is gone')
  assert.equal(room.userData.flipClocks,undefined,'room.userData.flipClocks is gone')
  assert.equal(Bank.FLIP_FONT,undefined,'no cream flip style export remains')
  for(const c of [0xf8eedb,0xfff8ea,0xe8d7bb,0x3a281b,0xbca98a,0x2b1c13])assert.equal(chromaCount(room,c),0,'old cream flip token '+c.toString(16)+' is gone')
  scene.traverse(o=>{if(o.name)assert.ok(!/flip|cream/i.test(o.name),'no flip/cream object remains: '+o.name)})
  let lights=0,points=0
  scene.traverse(o=>{if(o.isLight)lights++;if(o.isPointLight)points++})
  assert.equal(lights,0,'buildStarBankInterior adds no lights of its own')
  assert.equal(points,0,'no bank point light')
  // the old dark-indigo bow tie is completely gone from the owl
  const owl=buildOwl({zzz:false}),ud=owl.group.userData.owl
  assert.equal(ud.bowtie,undefined,'no bow tie group is exposed any more')
  assert.equal(ud.bowStar,undefined,'no bow tie star button any more')
  const oc={}
  owl.group.traverse(o=>{if(o.isMesh){const k=o.material.color.getHexString();oc[k]=(oc[k]||0)+1}})
  for(const c of ['2b3358','3d4a76','1d2543','1f5a57','ffd766'])assert.equal(oc[c]||0,0,'no bow tie colour token '+c+' remains')
})

test('the owl is scaled to .80 (about the girl\'s size), keeps no bow tie, and its gold star badge is centred on the chest',()=>{
  const L=bankLayout.owl
  assert.ok(L.scale>=.78&&L.scale<=.82,'bankLayout.owl.scale is about .80 (got '+L.scale+')')
  const scene=new T.Scene()
  const tick=buildStarBankInterior(scene,{reducedMotion:true})
  const og=scene.children.find(o=>o.userData?.owl)
  assert.ok(og,'the seated owl is in the interior scene')
  assert.equal(og.scale.x,.8,'interior owl is scaled to .80')
  assert.equal(og.position.x,0,'owl stays centred on the counter')
  assert.ok(og.position.z<bankLayout.counter.back,'owl stands behind the counter')
  const raw=bbox(buildOwl({zzz:false}).group),scaled=bbox(og)
  const w=scaled.max.x-scaled.min.x,h=scaled.max.y-scaled.min.y
  assert.ok(w>=1.45&&w<=1.57,'owl is ~1.51 wide at .80 (got '+w.toFixed(2)+')')
  assert.ok(h>=2.1&&h<=2.22,'owl is ~2.15 tall including ear tufts at .80 (got '+h.toFixed(2)+')')
  assert.ok(h>2.38*.85&&h<2.38*1.05,'owl height is in the girl-with-hat range (2.38)')
  assert.ok((raw.max.x-raw.min.x)*.8>=1.45&&(raw.max.y-raw.min.y)*.8<=2.22,'geometry matches the scaled anchor')
  const ud=og.userData.owl
  assert.ok(ud.badgeStar?.isMesh&&ud.badgeRing?.isMesh,'gold star badge + ring still exist')
  assert.equal(ud.badgeStar.material.color.getHexString(),'ffbb21','star badge keeps the gold token')
  const bs=bbox(ud.badgeStar)
  assert.ok(Math.abs((bs.min.x+bs.max.x)/2)<.03,'badge is centred on the chest x=0 (centre '+(bs.min.x+bs.max.x)/2+')')
  assert.ok(bs.max.y<bbox(ud.beak).min.y+.02,'badge sits under the beak with clear air')
  assert.ok(bs.min.y>bbox(ud.torso).min.y+.1,'badge is pinned on the chest, not at the feet')
  // projected badge centre is visible above the counter back edge at 1280×800
  const bw=vec(ud.badgeStar)
  const bp=screen(bw.x,bw.y,bw.z,1280,800)
  const backEdge=screen(0,bankLayout.counter.top,bankLayout.counter.back,1280,800).y
  assert.ok(bp.y<backEdge-4,'the badge centre sits above the counter line ('+bp.y.toFixed(0)+' < '+backEdge.toFixed(0)+')')
  assert.ok(Math.abs(bp.x-640)<3,'badge is horizontally centred on screen')
  assert.equal(Object.values(ud).filter(v=>v&&v.isGroup&&v.name&&/bow/i.test(v.name)).length,0)
})

test('the full-length deep-brown wood-grain counter spans wall to wall and seals the customer floor from the staff side',()=>{
  const C=bankLayout.counter,W=bankLayout.wall
  assert.equal(C.x,0,'counter is centred')
  assert.ok(C.length>=12.8&&C.length<=13.2,'counter spans the room (length '+C.length+')')
  assert.ok(C.x1<=-W.side+.1&&C.x2>=W.side-.1,'both ends meet the side walls (no wrap-around gap)')
  assert.ok(C.x1<-6.3&&C.x2>6.3,'counter reaches beyond the inner wall line')
  assert.ok(C.depth>=.8&&C.depth<=1.0,'counter has a deep top surface')
  assert.equal(C.top,1.0,'counter top is at y=1.0')
  assert.ok(C.back===-.36&&C.front===.56,'front/back planes are explicit')
  assert.equal('outerRadius' in C,false,'the old curved counter is gone')
  assert.equal('angle' in C,false,'the old arc angle is gone')
  const scene=new T.Scene()
  buildStarBankInterior(scene,{reducedMotion:true})
  const room=scene.getObjectByName('star-bank')
  assert.ok(vertsIn(room,-6.45,6.45,.9,1.01,-.4,.6).length>2500,'the top slab runs wall to wall')
  assert.ok(vertsIn(room,-6.45,6.45,.1,.9,.48,.63).length>5000,'the front face runs wall to wall')
  assert.ok(vertsIn(room,-6.5,-6.2,.2,1.0,-.3,.6).length>500,'left end meets the wall')
  assert.ok(vertsIn(room,6.2,6.5,.2,1.0,-.3,.6).length>500,'right end meets the wall')
  // deep brown walnut body + many warm grain/panel tones + brass edging
  assert.ok(chromaCount(room,0x9f7a62)>3000,'a walnut panel tone is present')
  assert.ok(chromaCount(room,0x97725a)>800,'a walnut grain/trim tone is present')
  assert.ok(chromaCount(room,0xd9ae5d)>1000,'brass edging is present')
  const deep=[0x9f7a62,0x97725a,0x8a6248,0x7d5c47].map(h=>luminance(new T.Color(h).toArray()))
  assert.ok(Math.max(...deep)<.42,'the counter body stays a deep brown wood (max channel luma '+Math.max(...deep).toFixed(2)+')')
  assert.ok(chromaCount(room,0xefdfbe)<1500,'the old light-beige counter colour is gone')
  // the counter seals the room: every x on the staff side is solid, customer floor is open
  for(let x=-5.4;x<=5.4;x+=.45){
    assert.equal(indoorFloor('bank',x,0),false,'staff side is sealed at x='+x.toFixed(1))
    assert.equal(indoorFloor('bank',x,.5),false,'counter body is solid at x='+x.toFixed(1))
    assert.equal(indoorFloor('bank',x,-1.5),false,'no walking behind the counter at x='+x.toFixed(1))
    assert.ok(indoorFloor('bank',x,2.6),'customer floor is open at x='+x.toFixed(1))
  }
  for(const x of [-6.1,6.1])assert.equal(indoorFloor('bank',x,.6),false,'the strip stops short of the walls, so there is no side gap at x='+x)
  for(const p of [[-3.3,-1.2],[4.4,-1.2],[0,.8]])assert.equal(indoorFloor('bank',...p),false,'the old rear/wing walkway is sealed: '+p)
  // girl + pet + both walk goals stay in the customer area in front of the counter
  for(const [name,p] of [['girl',bankSpots.girl],['pet',bankSpots.pet],['left',bankSpots.left],['right',bankSpots.right]]){
    assert.ok(p[1]>C.front,'bankSpots.'+name+' is in the customer area')
    assert.ok(indoorFloor('bank',...p),'bankSpots.'+name+' is walkable')
  }
})

test('the long counter carries the eight items in the same left → right order; the task stand and book group hug the owl; the ends hold pocket watches, mini hourglasses and a desk clock',()=>{
  const ids=['hourglass','deskClock','scroll','tasks','books','quill','seal','starJar']
  assert.deepEqual(bankCounterItems.map(i=>i.id),ids,'eight items in the confirmed order')
  assert.equal(bankLayout.counterItems,bankCounterItems)
  const it=bankLayout.counterItems,C=bankLayout.counter,ol=bankLayout.owl
  for(let i=1;i<it.length;i++)assert.ok(it[i].x>it[i-1].x,'item '+it[i].id+' sits right of '+it[i-1].id)
  for(const o of it){
    assert.ok(o.x>C.x1+.4&&o.x<C.x2-.4,'item '+o.id+' stays on the counter top')
    assert.ok(o.z>C.back+.12&&o.z<C.front-.12,'item '+o.id+' sits on the surface, not the lip')
    assert.equal(o.z,.10,'items share the same staging depth')
  }
  const tasks=it[3],books=it[4]
  assert.ok(tasks.x<ol.x&&tasks.x>ol.x-1.7,'task stand is close on the owl\'s left (dx '+tasks.x+')')
  assert.ok(books.x>ol.x&&books.x<ol.x+1.7,'achievement books are close on the owl\'s right (dx '+books.x+')')
  assert.ok(close(tasks.x,-books.x)&&tasks.z===books.z,'the two stands mirror around the owl')
  assert.deepEqual(bankSpots.tasks,[tasks.x,tasks.z],'task spot follows the counter stand')
  assert.deepEqual(bankSpots.achievements,[books.x,books.z],'achievement spot follows the book group')
  assert.equal(indoorFloor('bank',...bankSpots.tasks),false,'countertop task stand is not walkable floor')
  assert.equal(indoorFloor('bank',...bankSpots.achievements),false,'countertop book group is not walkable floor')
  assert.ok(it[7].x-it[0].x>7.5,'the decorative pieces are spread along the longer counter')
  assert.ok(it[2].x<it[3].x-.8&&it[4].x<it[5].x-.8,'a clear gap separates the interactive stands from the scroll / quill')
  for(const [W,H] of [[1280,800],[390,844]]){
    const xs=it.map(o=>screen(o.x,1.3,o.z,W,H).x)
    for(let i=1;i<xs.length;i++)assert.ok(xs[i]>xs[i-1]+2,'screen order left → right at '+W+'×'+H)
    assert.ok(screen(tasks.x,1.3,tasks.z,W,H).x<W/2&&screen(books.x,1.3,books.z,W,H).x>W/2)
  }
  const scene=new T.Scene()
  buildStarBankInterior(scene,{reducedMotion:true})
  const room=scene.getObjectByName('star-bank')
  // dynamic glass pieces follow the moved items
  const hgGlass=scene.getObjectByName('archive-hourglass-glass'),hgStream=scene.getObjectByName('archive-hourglass-stream')
  assert.ok(hgGlass?.isMesh&&hgGlass.material.transparent&&hgGlass.material.opacity<.6,'transparent glass hourglass shell exists')
  assert.ok(Math.abs(hgGlass.position.x-it[0].x)<.01,'glass hourglass sits at the far-left main item')
  assert.ok(hgStream?.isMesh&&hgStream.material.transparent,'thin golden sand stream exists')
  assert.equal(scene.children.filter(o=>o.name==='archive-hourglass-mote').length,7,'seven fine sand motes')
  const jarGlass=scene.getObjectByName('archive-starlight-glass')
  assert.ok(jarGlass?.isMesh&&jarGlass.material.transparent,'starlight jar has a glass sleeve')
  assert.ok(Math.abs(jarGlass.position.x-it[7].x)<.01,'starlight jar sits at the far-right main item')
  assert.ok(scene.getObjectByName('archive-starlight-glow'),'starlight dust has a soft inner glow')
  // palette evidence for the individual items / five coloured books
  for(const c of [0x2b7f7a,0xd9ae5d,0xfff1c8,0xb0563f,0x256e6a,0x3a4f73,0xd2a13c,0x7a4d62])assert.ok(chromaCount(room,c)>40,'item colour token '+c.toString(16)+' present')
  for(const c of [0x256e6a,0xb0563f,0x3a4f73,0xd2a13c,0x7a4d62])assert.ok(chromaCount(room,c)>120,'book spine colour '+c.toString(16)+' present')
  // counter-end brass pocket watches, mini hourglasses and the desk digital clock
  const D=bankLayout.decor
  assert.equal(D.pocketWatches.length,2);assert.equal(D.miniHourglasses.length,2)
  for(const [x,z] of D.pocketWatches)assert.ok(vertsIn(room,x-.22,x+.22,.95,1.45,z-.18,z+.3).length>400,'pocket watch geometry at '+x)
  for(const [x,z] of D.miniHourglasses)assert.ok(vertsIn(room,x-.18,x+.18,.95,1.42,z-.2,z+.3).length>600,'mini hourglass geometry at '+x)
  assert.ok(vertsIn(room,-5.64,-4.24,.95,1.72,-.15,.43).length>800,'desk ink-glass clock casing sits at the left counter end')
  assert.ok(scene.getObjectByName('bank-digital-deskHM'),'desk digital clock has live digits')
})

test('the 24 archive boxes are ink-glass HH:MM clocks (all distinct), capsules are unnumbered, and ten analog + one centred wall HH:MM:SS + desk glass clock remain',()=>{
  const A=bankLayout.archive
  assert.equal('firstNumber' in A,false,'the old 01–32 numbering metadata is gone')
  assert.equal('lastNumber' in A,false)
  assert.equal(archiveClockTimes.length,24)
  assert.equal(new Set(archiveClockTimes).size,24,'24 distinct random times')
  assert.ok(archiveClockTimes.every(t=>/^([01]\d|2[0-3]):[0-5]\d$/.test(t)),'every box shows a valid 24h HH:MM')
  assert.notDeepEqual(archiveClockTimes,[...archiveClockTimes].sort(),'the times are not sequential')
  const nowHM=clockStrings(new Date()).hm
  assert.ok(!archiveClockTimes.includes(nowHM),'no box shows the current local minute ('+nowHM+')')
  assert.equal(A.boxClocks.length,24)
  assert.deepEqual(A.boxClocks.map(c=>c.time),archiveClockTimes,'layout maps the same 24 random times in reading order')
  assert.equal(new Set(A.boxClocks.map(c=>c.time)).size,24)
  const scene=new T.Scene()
  const tick=buildStarBankInterior(scene,{reducedMotion:true,now:()=>new Date(2026,11,18,9,7,5)})
  const room=scene.getObjectByName('star-bank')
  // ---- all 26 numeral clocks are ink-glass faces ----
  const gc=room.userData.glassClocks
  assert.equal(gc.length,26,'26 ink-glass clocks: 24 archive boxes + 2 live')
  assert.equal(gc.filter(f=>f.kind==='box').length,24)
  assert.equal(gc.filter(f=>f.live).length,2)
  for(const f of gc)assertGlassMeta(f,f.id)
  assert.equal(bankLayout.glassClocks.length,26,'bankLayout.glassClocks lists 26')
  assert.equal(bankLayout.flipClocks,undefined,'no old cream flip list exists')
  const archGlass=scene.getObjectByName('bank-glass-archive')
  assert.ok(archGlass?.isGroup,'the 24 static glass faces live in bank-glass-archive')
  assert.equal(archGlass.children.length,24)
  for(let i=0;i<24;i++){
    const m=archGlass.children[i],bc=A.boxClocks[i]
    assert.ok(m.isMesh,'box '+i+' face is a mesh')
    assert.equal(m.name,'bank-glass-box-'+String(i+1).padStart(2,'0'))
    assert.equal(m.userData.text,bc.time,'box '+i+' text is its current HH:MM')
    assert.equal(m.userData.style,'ink-glass')
    assert.equal(m.userData.live,false)
    assert.equal(m.userData.tone,i<12?'gold':'mint','left cabinet warm gold / right cabinet mint')
    assert.equal(m.geometry.type,'PlaneGeometry')
    assert.ok(Math.abs(m.geometry.parameters.width-A.screenW)<1e-6&&Math.abs(m.geometry.parameters.height-A.screenH)<1e-6,'box face is .98×.40')
    assert.ok(Math.abs(m.position.x-bc.x)<1e-6&&Math.abs(m.position.y-bc.y)<1e-6)
    assert.ok(m.position.z>-4.0&&m.position.z<-3.94,'glass face sits in front of the box/case')
    assert.ok(m.material.map&&(m.material.map.isDataTexture||m.material.map.isCanvasTexture),'box face has a texture map (Node: DataTexture fallback)')
    assert.equal(m.material.toneMapped,false)
    assert.equal(m.material.map.colorSpace,T.SRGBColorSpace,'texture is sRGB')
    assert.equal(m.material.map.magFilter,T.LinearFilter,'linear magnification')
  }
  // warm-gold left cabinet (12) vs mint right cabinet (12)
  assert.equal(gc.filter(f=>f.kind==='box'&&f.tone==='gold').length,12)
  assert.equal(gc.filter(f=>f.kind==='box'&&f.tone==='mint').length,12)
  // casing geometry around each face; 4 wider columns that still do not collide
  assert.equal(A.boxW,1.05);assert.equal(A.boxH,.54);assert.equal(A.screenW,.98);assert.equal(A.screenH,.40)
  for(const bc of A.boxClocks)assert.ok(vertsIn(room,bc.x-.53,bc.x+.53,bc.y-.27,bc.y+.27,-4.06,-3.95).length>400,'box casing geometry at '+bc.x.toFixed(2)+','+bc.y.toFixed(2))
  const cols=[-1.645,-.548,.548,1.645]
  for(let i=1;i<cols.length;i++)assert.ok(cols[i]-cols[i-1]>A.boxW+.02,'4 box columns do not collide (gap '+(cols[i]-cols[i-1]-A.boxW).toFixed(3)+')')
  assert.ok(1.645+A.boxW/2<2.175,'outer box column stays inside the cabinet')
  // the old seven-segment blocks are gone: each live group is one textured plane
  for(const id of ['wallHMS','deskHM']){
    const g=glassGroup(scene,id)
    assert.equal(g.children.length,1,'live clock '+id+' is one textured face, not segment blocks')
    assert.equal(g.children[0].geometry.type,'PlaneGeometry')
    assert.equal(g.children[0].name,'glass-face')
    assert.equal(g.userData.style,'ink-glass')
    assert.equal(g.userData.segmented,undefined,'no seven-segment metadata remains')
    assert.ok(!('segmentCount' in g.userData))
  }
  for(const c of [0x262a36,0x1a1e27,0x171b23])assert.equal(chromaCount(room,c),0,'old dark digital-screen token '+c.toString(16)+' is gone from the batch')
  assert.equal(chromaCount(room,0xffe9b0),0,'old brass number token is gone')
  // ---- only ONE top wall clock (HH:MM:SS, centred) + the desk HH:MM remain ----
  const byId=Object.fromEntries(bankLayout.digitalClocks.map(d=>[d.id,d]))
  assert.deepEqual(bankLayout.digitalClocks.map(d=>d.id),['wallHMS','deskHM'],'only the centred wall HH:MM:SS + the desk HH:MM remain')
  assert.equal(byId.wallHM,undefined,'the old top HH:MM clock is removed')
  assert.equal(scene.getObjectByName('bank-digital-wallHM'),undefined,'no top HH:MM group exists')
  for(const [id,w,h,cw,ch] of [['wallHMS',2.16,.66,1024,322],['deskHM',1.2,.48,640,256]]){
    const d=byId[id]
    assert.ok(Math.abs(d.w-w)<.02&&Math.abs(d.h-h)<.02,id+' face is '+w+'×'+h+' (got '+d.w+'×'+d.h+')')
    assert.equal(d.canvasW,cw);assert.equal(d.canvasH,ch)
    assert.ok(d.canvasW>=512,'live texture is high-resolution ('+d.canvasW+'px wide)')
  }
  assert.ok(byId.wallHMS.w>=2.0&&byId.wallHMS.w<=2.2&&byId.wallHMS.h>=.66&&byId.wallHMS.h<=.70,'the single wall clock is about 2.0–2.2 × .66–.70')
  assert.ok(byId.deskHM.w>=1.15&&byId.deskHM.w<=1.25&&byId.deskHM.h>=.46&&byId.deskHM.h<=.50,'the desk clock is about 1.2 × .48')
  assert.equal(byId.wallHMS.x,0,'the single wall HH:MM:SS clock is centred at x=0')
  assert.equal(byId.wallHMS.tone,'mixed','wall clock: warm-gold HH:MM + mint seconds')
  assert.equal(byId.deskHM.tone,'gold','desk HH:MM is warm gold')
  assert.equal(GLASS_SPECS.box.w,.98);assert.equal(GLASS_SPECS.box.h,.40);assert.ok(GLASS_SPECS.box.canvasW>=512)
  // capsules (top tier): geometry kept but no number plate / digits
  assert.ok(vertsIn(room,-6.0,-1.5,2.95,3.5,-4.3,-3.9).length>5000,'left top capsule tier geometry exists')
  assert.ok(vertsIn(room,1.5,6.0,2.95,3.5,-4.3,-3.9).length>5000,'right top capsule tier geometry exists')
  assert.equal(chromaCount(room,0xffe9b0,.008,[-6.05,6.05,2.95,3.45,-4.1,-3.92]),0,'no old brass digits remain in the capsule tier')
  // static: the 24 box glass faces carry the current random list and never follow the live time
  assert.deepEqual(archGlass.children.map(m=>m.userData.text),archiveClockTimes,'the 24 face planes carry the current random HH:MM list')
  const faceTextsBefore=archGlass.children.map(m=>m.userData.text).join('|')
  tick(.5,false,false,false);tick(1.5,false,false,false)
  assert.equal(archGlass.children.map(m=>m.userData.text).join('|'),faceTextsBefore,'archive box glass texts stay fixed (not linked to the clock)')
  // ten analog wall clocks: unchanged
  const cl=bankLayout.clocks
  assert.equal(cl.length,10,'ten analog wall clocks')
  assert.deepEqual(cl.slice(0,6),[{x:-4.60,y:4.14,r:.34},{x:-2.92,y:4.18,r:.2},{x:-5.82,y:4.18,r:.16},{x:4.60,y:4.14,r:.34},{x:2.92,y:4.18,r:.2},{x:5.82,y:4.18,r:.16}],'the original six wall clocks are kept')
  assert.deepEqual(cl.slice(6).map(c=>c.x),[-3.75,3.75,-2.18,2.18],'four new clocks keep their staggered spots (small ones at ±2.18)')
  assert.ok(new Set(cl.map(c=>c.r)).size>=4,'clocks come in several sizes')
  assert.ok(cl.every(c=>c.y>3.7&&c.y<4.5),'all wall clocks hang above the cabinets')
  for(const c of cl)assert.ok(vertsIn(room,c.x-c.r-.07,c.x+c.r+.07,c.y-c.r-.07,c.y+c.r+.07,-4.56,-4.28).length>2000,'clock geometry at '+c.x+','+c.y)
  // the single big centred HH:MM:SS clock keeps a wide clear gap to the ±2.18 analog clocks
  assert.ok((2.18-.15)-(byId.wallHMS.x+byId.wallHMS.w/2+.04)>.8,'the centred wall clock leaves a wide gap to the ±2.18 analog clocks ('+((2.18-.15)-(byId.wallHMS.x+byId.wallHMS.w/2+.04)).toFixed(2)+')')
  assert.ok(vertsIn(room,-1.16,1.16,3.93,4.71,-4.47,-4.22).length>500,'centred wall HH:MM:SS glass case exists')
  for(const id of ['wallHMS','deskHM'])assert.ok(scene.getObjectByName('bank-digital-'+id),'live glass clock '+id+' exists')
  assert.ok(typeof tick.rerollClocks==='function','the interior tick exposes rerollClocks')
})

test('the portal centre holds a big local-time analog clock that bobs with 14 floating stars (2.8s, ±.07), while the rim glow and beads still drift',()=>{
  const PC=bankLayout.portal.clock,PB=bankLayout.portal.bob
  assert.ok(PC.r>=.5&&PC.r<=.6,'portal clock is big (r '+PC.r+')')
  assert.ok(PC.y>1.4&&PC.y<1.9)
  assert.ok(PB.amp>=.06&&PB.amp<=.08,'bob amplitude is ±.06–.08 (got '+PB.amp+')')
  assert.ok(PB.period>=2.6&&PB.period<=3.0,'bob period is 2.6–3.0 s (got '+PB.period+')')
  assert.ok(PB.stars>=12&&PB.stars<=16,'12–16 floating stars (got '+PB.stars+')')
  let fake=new Date(2026,11,18,9,7,5)
  const scene=new T.Scene()
  const tick=buildStarBankInterior(scene,{reducedMotion:false,now:()=>fake})
  const pclk=scene.getObjectByName('bank-portal-clock')
  const hour=scene.getObjectByName('portal-clock-hour'),minute=scene.getObjectByName('portal-clock-minute'),second=scene.getObjectByName('portal-clock-second')
  assert.ok(pclk?.isGroup,'portal clock group exists');assert.ok(hour&&minute&&second,'three portal-clock hands exist')
  assert.ok(scene.getObjectByName('portal-clock-dial')?.isMesh,'portal clock dial exists')
  assert.ok(hour.parent===pclk&&minute.parent===pclk&&second.parent===pclk,'hands live inside the bobbing clock group')
  const stars=scene.children.filter(o=>o.name==='portal-star')
  assert.equal(stars.length,PB.stars,'floating portal stars exist')
  assert.equal(scene.children.filter(o=>o.name==='archive-portal-bead').length,12,'the old 12 rim beads remain')
  assert.ok(scene.getObjectByName('archive-portal-glow')&&scene.getObjectByName('archive-portal-haze'),'old portal glow/haze remain')
  tick(0,false,false,false)
  let a=clockAngles(fake)
  assert.ok(close(hour.rotation.z,-a.hour,1e-6)&&close(minute.rotation.z,-a.minute,1e-6)&&close(second.rotation.z,-a.second,1e-6),'portal clock hands match local time')
  assert.ok(close(pclk.position.y,PC.y,.002),'at t=0 the clock is at its centre height')
  const hw0=vec(hour).y
  tick(PB.period/4,false,false,false)
  assert.ok(close(pclk.position.y,PC.y+PB.amp,1e-6),'at T/4 the whole clock group is at +amp ('+pclk.position.y.toFixed(3)+' vs '+(PC.y+PB.amp).toFixed(3)+')')
  assert.ok(close(vec(hour).y-hw0,PB.amp,1e-6),'the hands ride along with the bobbing group')
  for(const st of stars)assert.ok(close(st.position.y-st.userData.by,PB.amp,1e-6),'every star rises with the same rhythm')
  const opTop=stars[0].material.opacity
  assert.ok(opTop>.7,'stars are bright at the top of the bob')
  tick(3*PB.period/4,false,false,false)
  assert.ok(close(pclk.position.y,PC.y-PB.amp,1e-6),'at 3T/4 the clock is at −amp')
  for(const st of stars)assert.ok(close(st.position.y-st.userData.by,-PB.amp,1e-6),'every star falls with the same rhythm')
  assert.ok(opTop-stars[0].material.opacity>.2,'stars dim at the bottom of the bob')
  // second hand steps once per second, driven by device local time
  fake=new Date(2026,11,18,9,7,6)
  tick(2.2,false,false,1)
  a=clockAngles(fake)
  assert.ok(close(second.rotation.z,-a.second,1e-6),'second hand advances to the new local second')
  assert.ok(close(minute.rotation.z,-a.minute,1e-6)&&close(hour.rotation.z,-a.hour,1e-6),'minute/hour hands follow the local time')
  // old bead flow still animates
  const bead=scene.children.find(o=>o.name==='archive-portal-bead')
  tick(2.6,false,false,1);const bp0=bead.position.clone();tick(4.0,false,false,1)
  assert.ok(bp0.distanceTo(bead.position)>.01,'rim beads still drift along the arch')

  // ---- reduced motion: bob and star drift frozen, hands keep ticking on local time ----
  let rfake=new Date(2026,11,18,10,20,30)
  const rs=new T.Scene()
  const rt=buildStarBankInterior(rs,{reducedMotion:true,now:()=>rfake})
  const rp=rs.getObjectByName('bank-portal-clock'),rs2=rs.getObjectByName('portal-clock-second')
  const rstars=rs.children.filter(o=>o.name==='portal-star')
  rt(.7,false,false,false)
  const rpY=rp.position.y,rsY=rstars.map(s=>s.position.y),rsOp=rstars[0].material.opacity
  assert.ok(Math.abs(rpY-PC.y)<1e-9,'reduced motion: clock does not bob')
  rt(2.1,false,false,false)
  assert.equal(rp.position.y,rpY,'reduced motion: clock height is frozen')
  assert.deepEqual(rstars.map(s=>s.position.y),rsY,'reduced motion: stars do not drift')
  assert.equal(rstars[0].material.opacity,rsOp,'reduced motion: stars do not flicker')
  assert.ok(close(rs2.rotation.z,-clockAngles(rfake).second,1e-6),'reduced motion: second hand still shows local time')
  rfake=new Date(2026,11,18,10,20,31);rt(2.2,false,false,false)
  assert.ok(close(rs2.rotation.z,-clockAngles(rfake).second,1e-6),'reduced motion: the second hand still ticks')
})

test('the grandfather clock by the owl\'s right runs on local time with three hands and a slow pendulum',()=>{
  const P=bankLayout.pendulumClock
  assert.ok(P.height>=1.6&&P.height<=2.0,'grandfather clock is 1.6–2.0 tall (declared '+P.height+')')
  assert.ok(P.x>bankLayout.owl.x+1.5,'it stands to the right of the owl')
  assert.ok(P.z<bankLayout.counter.back,'it stands behind the counter')
  assert.ok(P.dialY>bankLayout.counter.top+.3,'the dial is above the counter top')
  assert.ok(P.amp>=.1&&P.amp<=.2,'pendulum swing is restrained')
  let fake=new Date(2026,11,18,9,7,5)
  const scene=new T.Scene()
  const tick=buildStarBankInterior(scene,{reducedMotion:false,now:()=>fake})
  const pend=scene.getObjectByName('bank-pendulum-clock')
  assert.ok(pend?.isGroup,'the grandfather clock group exists')
  const b=bbox(pend)
  assert.ok(b.max.y-b.min.y>=1.6&&b.max.y-b.min.y<=2.0,'built grandfather clock is 1.6–2.0 tall (got '+(b.max.y-b.min.y).toFixed(2)+')')
  assert.ok(b.min.y>-.1&&b.min.y<.12,'it stands on the floor behind the counter')
  const hour=scene.getObjectByName('pendulum-hour'),minute=scene.getObjectByName('pendulum-minute'),second=scene.getObjectByName('pendulum-second'),bob=scene.getObjectByName('pendulum-bob')
  assert.ok(hour&&minute&&second&&bob,'three hands and the pendulum bob are exposed')
  tick(0,false,false,false)
  let a=clockAngles(fake)
  assert.ok(close(hour.rotation.z,-a.hour,1e-6)&&close(minute.rotation.z,-a.minute,1e-6)&&close(second.rotation.z,-a.second,1e-6),'hands match the local time')
  assert.ok(close(bob.rotation.z,0,1e-6),'pendulum is centred at t=0')
  tick(P.period/4,false,false,false)
  assert.ok(close(bob.rotation.z,P.amp,1e-6),'pendulum swings to +amp at T/4')
  tick(3*P.period/4,false,false,false)
  assert.ok(close(bob.rotation.z,-P.amp,1e-6),'pendulum swings to −amp at 3T/4')
  // seconds step per second, minute/hour follow
  fake=new Date(2026,11,18,9,7,6)
  tick(2.2,false,false,false)
  a=clockAngles(fake)
  assert.ok(close(second.rotation.z,-a.second,1e-6),'second hand advances one step')
  assert.ok(close(minute.rotation.z,-a.minute,1e-6)&&close(hour.rotation.z,-a.hour,1e-6),'minute/hour hands link to local time')
  // sits to the right of the books and not hidden behind the owl
  const bookRight=screen(1.5+.40,1.3,.1,1280,800).x
  const pendLeft=screen(P.x-.26,1.2,-1.55,1280,800).x
  assert.ok(pendLeft>bookRight,'the case clears the book group on screen ('+pendLeft.toFixed(0)+' > '+bookRight.toFixed(0)+')')
  const owlRight=screen(.9,1.2,-.6,1280,800).x
  assert.ok(pendLeft>owlRight,'it is well to the right of the owl on screen')
  // reduced motion: bob frozen, hands still tick with local time
  let rfake=new Date(2026,11,18,10,20,30)
  const rs=new T.Scene()
  const rt=buildStarBankInterior(rs,{reducedMotion:true,now:()=>rfake})
  const rb=rs.getObjectByName('pendulum-bob'),rsec=rs.getObjectByName('pendulum-second')
  rt(P.period/4,false,false,false)
  assert.equal(rb.rotation.z,0,'reduced motion: pendulum is frozen')
  rt(3*P.period/4,false,false,false)
  assert.equal(rb.rotation.z,0,'reduced motion: pendulum stays frozen at the other extreme')
  assert.ok(close(rsec.rotation.z,-clockAngles(rfake).second,1e-6),'reduced motion: second hand still shows local time')
  rfake=new Date(2026,11,18,10,20,31);rt(2.2,false,false,false)
  assert.ok(close(rsec.rotation.z,-clockAngles(rfake).second,1e-6),'reduced motion: second hand still ticks')
})

test('26 ink-glass clocks: the 2 live faces follow device local time every second, the 24 box faces stay fixed, and Node builds without a canvas',()=>{
  // ---- metadata / font / colours / sizes for all 26 ink-glass clocks ----
  assert.equal(typeof document,'undefined','Node test env has no document; the build must not depend on a browser canvas')
  assert.equal(GLASS_CLOCKS,'ink-glass')
  assert.ok(GLASS_FONT.includes('Arial Rounded MT Bold')&&GLASS_FONT.includes('sans-serif'),'bold rounded system font stack')
  assert.equal(GLASS_STYLE.font,GLASS_FONT)
  assert.equal(GLASS_COLORS.gold,'#ffe2a0');assert.equal(GLASS_COLORS.mint,'#b8f3dc');assert.equal(GLASS_COLORS.colon,'#f6d488')
  assert.equal(GLASS_COLORS.glass,'#0b1e1b');assert.equal(GLASS_COLORS.wood,'#3a261b');assert.equal(GLASS_COLORS.brass,'#c99c55')
  const allSpecs=bankLayout.glassClocks
  assert.equal(allSpecs.length,26,'bankLayout.glassClocks lists 26 ink-glass clocks')
  assert.equal(allSpecs.filter(f=>f.live).length,2)
  assert.equal(allSpecs.filter(f=>!f.live).length,24)
  for(const f of allSpecs){assertGlassMeta(f,f.id);assert.equal(f.digits,f.seconds?6:4)}
  assert.deepEqual(allSpecs.filter(f=>f.live).map(f=>f.id),['wallHMS','deskHM'])
  const staticSpec=allSpecs.filter(f=>!f.live)
  for(const f of staticSpec){
    assert.equal(f.w,.98);assert.equal(f.h,.40);assert.equal(f.canvasW,512);assert.equal(f.canvasH,209)
    assert.ok(archiveClockTimes.includes(f.text),'static glass text is one of the current random times')
  }
  assert.deepEqual(staticSpec.map(f=>f.text),archiveClockTimes,'static glass metadata is in the fixed reading order')
  assert.deepEqual(allSpecs.filter(f=>f.live).map(f=>[f.id,f.tone]),[['wallHMS','mixed'],['deskHM','gold']])

  let fake=new Date(2026,11,18,9,7,5)
  const scene=new T.Scene()
  const tick=buildStarBankInterior(scene,{reducedMotion:false,now:()=>fake})
  tick(0,false,false,false)
  const room=scene.getObjectByName('star-bank')
  // the build seeds the current local time immediately, before any tick
  const seeded=new T.Scene();buildStarBankInterior(seeded,{reducedMotion:true,now:()=>new Date(2026,11,18,9,7,5)})
  assert.equal(glassText(seeded,'wallHMS'),'09:07:05');assert.equal(glassText(seeded,'deskHM'),'09:07')
  // text is exposed on group.userData.text, mesh.userData.text and room.userData.glassClocks
  assert.equal(glassText(scene,'wallHMS'),'09:07:05','centred wall HH:MM:SS shows local time')
  assert.equal(glassText(scene,'deskHM'),'09:07','desk HH:MM shows local time')
  assert.deepEqual(tick.clockText(),{hm:'09:07',hms:'09:07:05'})
  for(const id of ['wallHMS','deskHM']){
    const g=glassGroup(scene,id),m=g.children[0],entry=room.userData.glassClocks.find(f=>f.id===id)
    assert.equal(m.userData.text,g.userData.text,'mesh mirrors group text')
    assert.equal(entry.text,g.userData.text,'room glass list mirrors group text')
    assert.equal(entry.live,true)
    assert.equal(g.userData.canvas,false,'Node build did not create a canvas');assert.equal(g.userData.fallback,true)
    assert.ok(m.material.map.isDataTexture,'Node fallback material uses a DataTexture, not a canvas')
    assert.equal(m.material.map.colorSpace,T.SRGBColorSpace)
    assert.equal(m.material.toneMapped,false)
    assert.equal(m.geometry.parameters.width,g.userData.w)
    const d=bankLayout.digitalClocks.find(x=>x.id===id)
    assert.ok(Math.abs(m.position.z-d.z)<1e-9)
    assert.ok(g.userData.canvasW>=512,'high-res canvas width metadata')
  }
  // +1 s: the wall HH:MM:SS advances; the desk HH:MM is unchanged
  fake=new Date(2026,11,18,9,7,6);tick(1,false,false,false)
  assert.equal(glassText(scene,'wallHMS'),'09:07:06')
  assert.equal(glassText(scene,'deskHM'),'09:07')
  assert.equal(room.userData.glassClocks.find(f=>f.id==='wallHMS').text,'09:07:06','room glass list text advances')
  // the 24 static box faces are untouched by the live ticks
  assert.deepEqual(scene.getObjectByName('bank-glass-archive').children.map(m=>m.userData.text),archiveClockTimes,'static box faces stay fixed after live ticks')
  // minute + hour + midnight rollovers
  fake=new Date(2026,11,18,10,58,0);tick(2,false,false,false)
  assert.equal(glassText(scene,'wallHMS'),'10:58:00')
  assert.equal(glassText(scene,'deskHM'),'10:58')
  fake=new Date(2026,11,18,23,59,59);tick(3,false,false,1)
  assert.equal(glassText(scene,'wallHMS'),'23:59:59')
  fake=new Date(2026,11,19,0,0,0);tick(4,false,false,1)
  assert.equal(glassText(scene,'wallHMS'),'00:00:00','midnight rolls over correctly')
  assert.equal(glassText(scene,'deskHM'),'00:00')
  fake=new Date(2026,11,18,15,30,45);tick(5,false,false,false)
  assert.equal(glassText(scene,'wallHMS'),'15:30:45')
  assert.equal(glassText(scene,'deskHM'),'15:30')
  assert.deepEqual(tick.clockText(),{hm:'15:30',hms:'15:30:45'})
  // repeated ticks inside the same second do not change the text
  tick(5.2,false,false,false);tick(5.6,false,false,false)
  assert.equal(glassText(scene,'wallHMS'),'15:30:45')
  // reduced motion: the glass clocks still tick with local time
  let rfake=new Date(2026,11,18,8,4,9)
  const rs=new T.Scene()
  const rt=buildStarBankInterior(rs,{reducedMotion:true,now:()=>rfake})
  rt(0,false,false,false)
  assert.equal(glassText(rs,'wallHMS'),'08:04:09')
  assert.equal(glassText(rs,'deskHM'),'08:04')
  rfake=new Date(2026,11,18,8,4,10);rt(1,false,false,0.5)
  assert.equal(glassText(rs,'wallHMS'),'08:04:10','reduced motion: glass-clock seconds still tick')
  assert.equal(glassText(rs,'deskHM'),'08:04')
  // default (no opts.now) uses the real device local time
  const before=clockStrings(new Date())
  const sc2=new T.Scene()
  const t2=buildStarBankInterior(sc2,{reducedMotion:true})
  t2(0,false,false,false)
  const after=clockStrings(new Date())
  const got=t2.clockText()
  assert.ok(got.hms===before.hms||got.hms===after.hms,'default glass clocks read the live device clock')
  assert.ok(glassText(sc2,'wallHMS')===before.hms||glassText(sc2,'wallHMS')===after.hms,'the visible glass text matches the real local time')
  assert.ok(glassText(sc2,'deskHM')===before.hm||glassText(sc2,'deskHM')===after.hm)
})

test('pickBoxTimes builds 24 unique valid HH:MM strings, skips the excluded minute and never repeats the previous set',()=>{
  const prev=Array.from({length:24},(_,i)=>minutesToHM((i*37+5)%1440))
  let seed=7
  const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}
  const a=pickBoxTimes(prev,'09:07',rnd)
  assert.equal(a.length,24)
  assert.equal(new Set(a).size,24,'24 unique times')
  assert.ok(a.every(t=>/^([01]\d|2[0-3]):[0-5]\d$/.test(t)),'all strings are valid 24h HH:MM')
  assert.ok(!a.includes('09:07'),'never picks the excluded current minute')
  assert.notDeepEqual([...a].sort(),[...prev].sort(),'set differs from the previous set')
  const b=pickBoxTimes(a,'09:07',rnd)
  assert.equal(new Set(b).size,24)
  assert.notDeepEqual([...b].sort(),[...a].sort(),'each call differs from the immediately previous set')
  // degenerate (constant) random source still yields a valid, different, unique set
  const c=pickBoxTimes(a,'09:07',()=>0.5)
  assert.equal(c.length,24);assert.equal(new Set(c).size,24)
  assert.ok(!c.includes('09:07'))
  assert.notDeepEqual([...c].sort(),[...a].sort(),'fallback set differs from the previous set')
})

test('rerollClocks gives 24 fresh unique HH:MM glass clocks, updates every text metadata surface, and leaves the live clocks alone',()=>{
  let fake=new Date(2026,11,18,9,7,5)
  let seed=0xC0FFEE
  const rng=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}
  const scene=new T.Scene()
  const tick=buildStarBankInterior(scene,{reducedMotion:false,now:()=>fake,random:rng})
  tick(0,false,false,false)
  const room=scene.getObjectByName('star-bank')
  const archGlass=scene.getObjectByName('bank-glass-archive')
  const times=()=>bankLayout.archive.boxClocks.map(c=>c.time)
  const initial=times()
  assert.equal(initial.length,24);assert.equal(new Set(initial).size,24)
  assert.ok(initial.every(t=>/^([01]\d|2[0-3]):[0-5]\d$/.test(t)))
  assert.ok(!initial.includes('09:07'),'no archive box shows the excluded current local minute')
  assert.deepEqual(initial,archiveClockTimes)
  const liveBefore=[glassText(scene,'wallHMS'),glassText(scene,'deskHM')]
  const next=tick.rerollClocks(rng)
  assert.equal(next.length,24)
  assert.equal(new Set(next).size,24,'24 unique times after reroll')
  assert.ok(next.every(t=>/^([01]\d|2[0-3]):[0-5]\d$/.test(t)),'rerolled set is valid 24h HH:MM')
  assert.ok(!next.includes('09:07'),'rerolled set also avoids the current local minute')
  assert.notDeepEqual([...next].sort(),[...initial].sort(),'the rerolled set differs from the previous set')
  // every metadata surface follows the new set
  assert.deepEqual(times(),next,'bankLayout.archive.boxClocks times updated')
  assert.deepEqual(archiveClockTimes,next,'archiveClockTimes updated in place')
  assert.deepEqual(archGlass.children.map(m=>m.userData.text),next,'mesh.userData.text updated')
  assert.deepEqual(room.userData.glassClocks.filter(f=>f.kind==='box').map(f=>f.text),next,'room.userData.glassClocks updated')
  assert.deepEqual(bankLayout.glassClocks.filter(f=>f.kind==='box').map(f=>f.text),next,'bankLayout.glassClocks updated')
  assert.ok(bankView().includes('data-glass-clocks="'+next.join(',')+'"'),'bankView exposes the new archive times for e2e')
  // live clocks are untouched by the reroll
  assert.equal(glassText(scene,'wallHMS'),liveBefore[0]);assert.equal(glassText(scene,'deskHM'),liveBefore[1])
  // ticks between rerolls keep the new box times; the live clock still advances with fake now
  tick(1.0,false,false,false)
  assert.deepEqual(times(),next,'archive times stay fixed between rerolls')
  fake=new Date(2026,11,18,9,7,6);tick(2.0,false,false,false)
  assert.equal(glassText(scene,'wallHMS'),'09:07:06')
  assert.equal(glassText(scene,'deskHM'),'09:07')
  // a second reroll (default opts.random source) gives yet another unique set
  const again=tick.rerollClocks()
  assert.equal(again.length,24);assert.equal(new Set(again).size,24)
  assert.notDeepEqual([...again].sort(),[...next].sort(),'second reroll also changes the set')
  assert.deepEqual(times(),again)
  // opts.random injection: a seeded random source drives tick.rerollClocks() deterministically
  const mkRng=()=>{let sd=99;return ()=>{sd=(sd*1664525+1013904223)>>>0;return sd/4294967296}}
  const prevForInj=times()
  const expected=pickBoxTimes(prevForInj,'09:07',mkRng())
  assert.deepEqual(pickBoxTimes(prevForInj,'09:07',mkRng()),expected,'same seed + same previous set → same set')
  const injScene=new T.Scene()
  const injTick=buildStarBankInterior(injScene,{reducedMotion:true,now:()=>new Date(2026,11,18,9,7,5),random:mkRng()})
  const injected=injTick.rerollClocks()
  assert.deepEqual(injected,expected,'opts.random drives rerollClocks() deterministically')
  assert.deepEqual(times(),expected)
  assert.equal(new Set(injected).size,24)
  assert.notDeepEqual([...injected].sort(),[...prevForInj].sort())
  // degenerate (constant) random source: still a valid unique set different from the previous one
  const prev=times()
  const fallback=tick.rerollClocks(()=>0.5)
  assert.equal(fallback.length,24);assert.equal(new Set(fallback).size,24)
  assert.ok(!fallback.includes('09:07'))
  assert.notDeepEqual([...fallback].sort(),[...prev].sort(),'constant random still yields a different valid set')
})

test('the bank entry gate fires exactly on entering room bank (first entry, re-entry, after another room) and never for in-room panel toggles / night / redraws',()=>{
  const gate=createBankEntryGate()
  assert.equal(gate.room,null)
  assert.equal(gate.enter(null,'bank'),false,'state=null is a leave, never a trigger')
  assert.equal(gate.enter({},'bank'),true,'first real entry into room bank fires')
  assert.equal(gate.room,'bank')
  // in the bank: opening the owl/tasks/achievement/lock panels, closing them again,
  // night updates, redraw() and commit() all call setHome with the same room → no trigger.
  for(let i=0;i<8;i++)assert.equal(gate.enter({},'bank'),false,'staying in room bank does not fire (panel open/close/night/redraw)')
  assert.equal(gate.room,'bank')
  assert.equal(gate.enter(null,'bank'),false,'leaving to the island resets the gate')
  assert.equal(gate.room,null)
  assert.equal(gate.enter({},'bank'),true,'re-entering the bank fires again')
  assert.equal(gate.enter({},'bank'),false)
  // leaving to another room then entering bank directly also fires exactly once
  assert.equal(gate.enter(null,'bank'),false)
  assert.equal(gate.enter({},'home'),false,'entering another room never fires the bank hook')
  assert.equal(gate.enter({},'home'),false)
  assert.equal(gate.enter({},'bank'),true,'bank after another room fires once')
  for(let i=0;i<3;i++)assert.equal(gate.enter({},'bank'),false)
})

test('world.setHome and home.rerollBankClocks wire the entry gate to tick.rerollClocks (source + gate sequence)',()=>{
  const worldSrc=readFileSync(new URL('../src/world.js',import.meta.url),'utf8')
  assert.ok(worldSrc.includes('const bankEntryGate=createBankEntryGate()'),'world tracks the entered room with the gate')
  assert.ok(worldSrc.includes('if(bankEntryGate.enter(state,room))inside.rerollBankClocks?.()'),'setHome calls rerollBankClocks only when entering room bank')
  assert.ok(worldSrc.includes('bankEntryGate.enter(null,room)'),'leaving (state=null) resets the gate')
  const homeSrc=readFileSync(new URL('../src/home.js',import.meta.url),'utf8')
  assert.ok(homeSrc.includes('rerollBankClocks(){if(bank)tick?.rerollClocks?.()}'),'home exposes rerollBankClocks forwarding to tick.rerollClocks (bank only)')
  assert.ok(homeSrc.includes('nudgeOwl(){if(bank)tick?.nudgeOwl?.()}'),'home exposes nudgeOwl forwarding to tick.nudgeOwl (bank only)')
  assert.ok(homeSrc.includes('wakeOwl(){if(bank)tick?.wakeOwl?.()},nudgeOwl(){if(bank)tick?.nudgeOwl?.()},rerollBankClocks(){if(bank)tick?.rerollClocks?.()}'),'nudgeOwl + rerollBankClocks are part of the returned home API')
  assert.ok(worldSrc.includes('nudgeOwl:()=>inside?.nudgeOwl?.(),'),'world exposes nudgeOwl to main (inside only)')
  // mirror the real sequence of setHome calls through the exported gate
  const gate=createBankEntryGate();let rerolls=0
  const setHome=(state,room)=>{if(gate.enter(state,room))rerolls++}
  setHome(null,'bank')                 // still on the island (leave path)
  setHome({},'bank')                   // door:bank → first entry
  setHome({},'bank')                   // open owl panel (starTasks) — same room
  setHome({},'bank')                   // open achievements (starBank) — same room
  setHome({},'bank')                   // task lock page — same room
  setHome({},'bank')                   // close panel back to room bank — same room
  setHome({},'bank')                   // commit()/redraw()/night update — same room
  assert.equal(rerolls,1,'exactly one reroll for the first bank visit')
  setHome(null,'bank')                 // outside → island
  setHome({},'bank')                   // re-enter
  assert.equal(rerolls,2,'a second visit rerolls once more')
  setHome({},'bank');setHome({},'bank')
  assert.equal(rerolls,2,'in-bank panels never add rerolls')
})

test('bankView: 星羽 nameplate, owl light-hit area, ledger button+hourglass hotspot — action order/aria and all rects at 1280×800 & 390×844',()=>{
  const html=bankView()
  assert.ok(html.includes('data-glass-clocks="'+bankLayout.archive.boxClocks.map(c=>c.time).join(',')+'"'),'bankView exposes the current archive-box times for e2e (invisible data attribute)')
  // ---- action order: owl (nudge-only hit area), tasks, achievements, ledger (button),
  //      ledger (hourglass hotspot), outside exit ----
  assert.deepEqual([...html.matchAll(/data-act="([^"]+)"/g)].map(m=>m[1]),
    ['starBank:owl','starBank:tasks','starBank:achievements','starBank:ledger','starBank:ledger','outside'],
    'owl → tasks → achievements → ledger(button) → ledger(hourglass) → outside')
  const visible=html.replace(/<style>[\s\S]*?<\/style>/g,'')
  assert.ok(!html.includes('猫头鹰管理员'),'the old 猫头鹰管理员 button/label is gone')
  assert.ok(!visible.includes('和猫头鹰管理员办理星光银行'),'old owl-panel aria is gone')
  assert.ok(visible.includes('星羽'))
  assert.ok(visible.includes('星光时间银行'),'the room sign says 星光时间银行')
  assert.ok(!visible.includes('>星光银行<'),'the old short bank name is no longer shown')
  assert.ok(visible.includes('今日任务'),'the daily-task label stays recognisable')
  assert.ok(visible.includes('成就记录'),'the achievement label is the record book stand')
  assert.ok(visible.includes('星光流水'),'the ledger button text is 星光流水')
  assert.ok(!visible.includes('成就墙'),'the old "achievement wall" name is gone from the UI')
  assert.ok(visible.includes('aria-label="摸摸星羽"'),'the owl hit area has the gentle-touch aria')
  assert.ok(visible.includes('aria-label="查看今日星光任务"'))
  assert.ok(visible.includes('aria-label="查看星光成就"'))
  assert.ok(visible.includes('aria-label="打开星光流水"'),'ledger button aria')
  assert.ok(visible.includes('aria-label="点击沙漏查看星光流水"'),'hourglass hotspot aria')

  // ---- 星羽 nameplate: pure text, NO icon, NOT a button, no data-act/tabindex, pointer-events:none ----
  const np=visible.match(/<div class="owl-nameplate" style="--x:0;--y:([-\d.]+)" aria-hidden="true">([^<]*)<\/div>/)
  assert.ok(np,'the 星羽 nameplate is a plain div (no button/data-act/tabindex)')
  assert.equal(np[2],'星羽','nameplate is exactly the text 星羽')
  assert.ok(!np[0].includes('button')&&!np[0].includes('data-act')&&!np[0].includes('tabindex')&&!np[0].includes('svg'),'nameplate has no button, data-act, tabindex or icon')
  assert.ok(html.includes('.bank-world .owl-nameplate{')&&html.includes('pointer-events:none'),'nameplate CSS disables pointer events')
  assert.ok(html.includes('user-select:none'),'nameplate text is not selectable')
  assert.ok(close(Math.abs(+np[1]-(-.42*sin-(3.18-1.55)*cos)),1e-3)||Math.abs(+np[1]-(-.42*sin-(3.18-1.55)*cos))<.002,'nameplate anchor sits above the owl head')
  // ---- owl hit area: empty transparent button, old label/icon removed ----
  const owlHit=visible.match(/class="at-home spot-owl" style="[^"]+"><button type="button" data-act="starBank:owl" class="" aria-label="摸摸星羽"><\/button><\/div>/)
  assert.ok(owlHit,'the owl hotspot is an empty transparent button (no text, no icon)')
  assert.ok(!html.includes('.spot-owl .furniture span'),'no old owl label-placement CSS')
  assert.ok(html.includes('.bank-world .spot-owl button{background:transparent}'))
  // ---- ledger button: visible light pill with the book icon + text; hourglass hotspot: transparent ----
  assert.ok(visible.includes('<button type="button" data-act="starBank:ledger" class="furniture ledger-btn" aria-label="打开星光流水"><span><svg'),'ledger pill uses the same .furniture span wrapper as 宝石柜 / 今日任务 / 成就记录 and carries the book icon')
  assert.ok(visible.includes('i-book'),'book icon is used for 星光流水')
  assert.ok(!html.includes('.bank-world .spot-ledger .ledger-btn{'),'no separate oversized ledger pill CSS remains')
  assert.ok(html.includes('.bank-world .spot-tasks .furniture span{transform:translateX(calc(.58 * var(--u)))}')&&html.includes('.bank-world .spot-ach .furniture span{transform:translateX(calc(-.58 * var(--u)))}'),'task/achievement pills remain furniture spans')
  assert.ok(!html.includes('font-size:10px'),'phones must not shrink bank pills below the 宝石柜 pill (12px / 23.5px high)')
  assert.ok(visible.includes('class="" aria-label="点击沙漏查看星光流水"'),'hourglass hotspot is an invisible button')
  assert.ok(html.includes('.bank-world .spot-owl button{background:transparent}'))

  // ---- anchors match bankHotspots (5 .at-home anchors) ----
  const anchors=spotAnchors(html)
  assert.equal(anchors.length,5,'5 anchored touch targets: owl, tasks, achievements, ledger button, hourglass hotspot')
  const byCls=Object.fromEntries(anchors.map(a=>[a.cls,a]))
  assert.deepEqual(anchors.map(a=>a.cls),['spot-owl','spot-tasks','spot-ach','spot-ledger','spot-hourglass'])
  assert.deepEqual(anchors.filter(a=>a.act==='starBank:ledger').map(a=>a.cls),['spot-ledger','spot-hourglass'],'the ledger action appears on the button and the hourglass hotspot')
  for(const [cls,st] of [['spot-owl',bankHotspots.owl],['spot-tasks',bankHotspots.tasks],['spot-ach',bankHotspots.achievements],['spot-ledger',bankHotspots.ledger],['spot-hourglass',bankHotspots.hourglass]]){
    const el=byCls[cls]
    assert.ok(el,'anchor for '+cls)
    assert.ok(close(el.x,st.x,1e-4),cls+' anchor x matches bankHotspots')
    assert.ok(close(el.y,st.z*sin-(st.y-1.55)*cos,1e-4),cls+' anchor y is derived from y/z')
    assert.ok(close(el.w,st.w,1e-4)&&close(el.h,st.h,1e-4),cls+' box size matches bankHotspots')
  }
  assert.ok(html.includes('.bank-world .spot-tasks .furniture span{transform:translateX(calc(.58 * var(--u)))}'))
  assert.ok(html.includes('.bank-world .spot-ach .furniture span{transform:translateX(calc(-.58 * var(--u)))}'))
  assert.ok(html.includes('.bank-world .spot-ledger{top:calc(50% + var(--y)*var(--u) - .371 * var(--u))}'),'the desktop ledger hotspot lifts its pill onto the task/achievement pill top row')
  assert.ok(html.includes('.bank-world .spot-ledger{width:max(44px,4.2 * var(--u));left:calc(50% + var(--x)*var(--u) - 2.20 * var(--u));top:calc(50% + var(--y)*var(--u) - .73 * var(--u))}'),'the phone layout shifts the ledger pill onto the same top row, left of 今日任务')
  assert.ok(html.includes('.bank-world .spot-hourglass{top:calc(50% + var(--y)*var(--u) - .30 * var(--u))}'),'the phone hourglass hotspot lifts slightly so the larger task pill no longer touches it')

  const scene=new T.Scene()
  buildStarBankInterior(scene,{reducedMotion:true})
  const it=bankLayout.counterItems
  const items={
    tasks:{x0:it[3].x-.35,x1:it[3].x+.35,yTop:1.60,yBase:1.0,z:it[3].z},
    achievements:{x0:it[4].x-.40,x1:it[4].x+.40,yTop:1.57,yBase:1.0,z:it[4].z}
  }
  // DOM-measured ground truth from the real build at the two target viewports (tolerance ±3px).
  // Visible pills now share 宝石柜's .furniture span recipe: 1280 = 27.2px high,
  // 390 = 23.5px high. 4-character bank pills are 100px / 85.1px wide.
  // All three pill tops sit on one row: 1280 y≈472.4; 390 y≈437.0–437.1.
  const measured={
    1280:{owl:[585,312,110,102],tasks:[430,382,138,97],achievements:[712,382,138,97],ledger:[313.8,430.4,110.3,48],hourglass:[321,349,69,86],nameplate:[612,282,55,28],taskLabel:[488.6,472.4,100,27.2],achLabel:[691.4,472.4,100,27.2],ledgerLabel:[319,472.6,100,27.2]},
    390:{owl:[173,388,44,44],tasks:[127,410,45,44],achievements:[219,410,45,44],ledger:[10.5,409.6,94.1,44],hourglass:[81,391,44,44],nameplate:[172,362,46,24],taskLabel:[106.5,437.1,85.1,23.5],achLabel:[198.4,437.1,85.1,23.5],ledgerLabel:[15,437,85.1,23.5]}
  }
  for(const [vW,vH] of [[1280,800],[390,844]]){
    const u=unit(vW,vH),mobile=vW<=640
    const R={
      owl:rectAt(byCls['spot-owl'],vW,vH),
      tasks:rectAt(byCls['spot-tasks'],vW,vH),
      achievements:rectAt(byCls['spot-ach'],vW,vH),
      // ledger hotspot: desktop top −.371u; phone top −.73u and left −2.20u, width 4.2u
      ledger:(()=>{const st=bankHotspots.ledger,ay=st.z*sin-(st.y-1.55)*cos,cx=vW/2+st.x*u-(mobile?2.20*u:0),cy=vH/2+ay*u-(mobile?.73*u:.371*u),w=Math.max(44,(mobile?4.2:st.w)*u),h=Math.max(44,st.h*u);return {l:cx-w/2,r:cx+w/2,t:cy-h/2,b:cy+h/2}})(),
      // the phone hourglass hotspot is lifted .30u so it clears the 23.5px task/achievement pills
      hourglass:(()=>{const st=bankHotspots.hourglass,ay=st.z*sin-(st.y-1.55)*cos,cx=vW/2+st.x*u,cy=vH/2+ay*u-(mobile?.30*u:0),w=Math.max(44,st.w*u),h=Math.max(44,st.h*u);return {l:cx-w/2,r:cx+w/2,t:cy-h/2,b:cy+h/2}})()
    }
    const M=measured[vW],box=a=>({l:a[0],r:a[0]+a[2],t:a[1],b:a[1]+a[3]})
    R.nameplate=box(M.nameplate);R.taskLabel=box(M.taskLabel);R.achLabel=box(M.achLabel);R.ledgerLabel=box(M.ledgerLabel)
    // nameplate + the three visible pills use the DOM-measured ground truth above
    // (same recipe as 宝石柜: 27.2px / 23.5px high, 14.24px / 12px type).
    for(const [k,r] of Object.entries(R)){
      assert.ok(r.l>=0&&r.r<=vW&&r.t>=0&&r.b<=vH,k+' rect is inside '+vW+'×'+vH+' ('+JSON.stringify(r)+')')
    }
    for(const k of ['owl','tasks','achievements','ledger','hourglass']){
      const r=R[k]
      assert.ok(r.r-r.l>=44&&r.b-r.t>=44,k+' touch target is at least 44px at '+vW+'×'+vH)
    }
    const hs=['owl','tasks','achievements','ledger','hourglass']
    // After lifting the ledger pill to the task top row, its hotspot overlaps the
    // hourglass hotspot slightly. Both carry the same starBank:ledger action, so
    // that overlap is harmless; every other pair of touch targets stays separate.
    const sameLedgerPair=(a,b)=>(a==='ledger'&&b==='hourglass')||(a==='hourglass'&&b==='ledger')
    for(let i=0;i<hs.length;i++)for(let j=i+1;j<hs.length;j++){
      if(sameLedgerPair(hs[i],hs[j]))continue
      assert.ok(!overlapRect(R[hs[i]],R[hs[j]]),hs[i]+' and '+hs[j]+' hotspots stay separate at '+vW+'×'+vH)
    }
    assert.ok(overlapRect(R.ledger,R.hourglass),'ledger + hourglass hotspots overlap (same action) after top alignment')
    const tops=[R.taskLabel.t,R.achLabel.t,R.ledgerLabel.t]
    assert.ok(Math.max(...tops)-Math.min(...tops)<=.5,'the three visible pills are top-aligned at '+vW+'×'+vH+' ('+tops.map(n=>n.toFixed(1)).join(', ')+')')
    const ls=['nameplate','taskLabel','achLabel','ledgerLabel']
    for(let i=0;i<ls.length;i++)for(let j=i+1;j<ls.length;j++)assert.ok(!overlapRect(R[ls[i]],R[ls[j]]),ls[i]+' and '+ls[j]+' labels stay separate at '+vW+'×'+vH)
    const own={taskLabel:'tasks',achLabel:'achievements',ledgerLabel:'ledger'}
    for(const l of ls)for(const hk of hs){if(own[l]===hk)continue;assert.ok(!overlapRect(R[l],R[hk]),l+' label never overlaps the '+hk+' hotspot at '+vW+'×'+vH)}
    // nameplate is directly above the owl's head: above the owl box, horizontally centred, small gap
    assert.ok(R.nameplate.b<=R.owl.t-1,'nameplate sits above the owl hit area (bottom '+R.nameplate.b.toFixed(1)+' ≤ owl top '+R.owl.t.toFixed(1)+')')
    assert.ok(R.nameplate.b<=R.owl.t-1&&Math.abs((R.nameplate.l+R.nameplate.r)/2-vW/2)<1,'nameplate is centred over the owl')
    // the owl box still covers every visible owl pixel (all vertices above the counter edge)
    const ob=visibleOwlBounds(scene,vW,vH)
    assert.ok(R.owl.l<=ob.x0+1.5,'owl box reaches the left edge of the visible owl at '+vW+'×'+vH+' ('+R.owl.l.toFixed(1)+' ≤ '+ob.x0.toFixed(1)+')')
    assert.ok(R.owl.r>=ob.x1-1.5,'owl box reaches the right edge of the visible owl at '+vW+'×'+vH)
    assert.ok(R.owl.t<=ob.y0+2,'owl box starts at the ear-tuft line at '+vW+'×'+vH+' ('+R.owl.t.toFixed(1)+' ≤ '+ob.y0.toFixed(1)+')')
    assert.ok(R.owl.b>=ob.y1-2,'owl box reaches the bottom of the visible owl at '+vW+'×'+vH)
    // the hourglass hotspot really covers the 3D hourglass (glass body 3.93 ± .29 world, y 1.0..1.9)
    const hgi=it[0]
    const hgx0=screen(hgi.x-.29,1.5,hgi.z,vW,vH).x,hgx1=screen(hgi.x+.29,1.5,hgi.z,vW,vH).x
    const hgy0=screen(hgi.x,1.9,hgi.z,vW,vH).y,hgy1=screen(hgi.x,1.0,hgi.z,vW,vH).y
    const hgBox={l:Math.min(hgx0,hgx1),r:Math.max(hgx0,hgx1),t:Math.min(hgy0,hgy1),b:Math.max(hgy0,hgy1)}
    assert.ok(containsRect(R.hourglass,hgBox,3),'hourglass hotspot covers the 3D hourglass at '+vW+'×'+vH+' ('+JSON.stringify(hgBox)+' vs '+JSON.stringify(R.hourglass)+')')
    // the ledger pill stays below the hourglass visually; its hotspot now starts
    // a little above the hourglass hotspot's bottom edge (same action, allowed).
    assert.ok(R.ledgerLabel.t>R.hourglass.b,'the ledger pill is below the hourglass hotspot at '+vW+'×'+vH)
    assert.ok(R.ledgerLabel.t>screen(hgi.x,1.0,hgi.z,vW,vH).y,'the ledger pill is below the 3D hourglass on screen')
    // each counter stand's screen rect is inside its hotspot
    for(const k of ['tasks','achievements']){
      const I=items[k]
      const xs=[I.x0,I.x1].map(x=>screen(x,1.3,I.z,vW,vH).x)
      const ys=[screen(I.x0,I.yTop,I.z,vW,vH).y,screen(I.x0,I.yBase,I.z,vW,vH).y]
      const rr={l:Math.min(...xs),r:Math.max(...xs),t:Math.min(...ys),b:Math.max(...ys)}
      assert.ok(containsRect(R[k],rr,2.5),k+' hotspot covers its stand at '+vW+'×'+vH+' ('+JSON.stringify(rr)+' vs '+JSON.stringify(R[k])+')')
    }
    // lock the DOM-measured rects: css/markup regressions should show up as >3px drift
    for(const [k,exp] of Object.entries(measured[vW])){
      const r=R[k]
      assert.ok(Math.abs(r.l-exp[0])<=3.5&&Math.abs(r.t-exp[1])<=3.5&&Math.abs((r.r-r.l)-exp[2])<=4.5&&Math.abs((r.b-r.t)-exp[3])<=4.5,k+' rect matches DOM ground truth at '+vW+'×'+vH+' (got '+[r.l,r.t,r.r-r.l,r.b-r.t].map(n=>Math.round(n)).join(',')+' expected '+exp.join(','))+')'
    }
    // anchors stay close to their props
    const ax=screen(bankHotspots.tasks.x,1.3,bankHotspots.tasks.z,vW,vH).x
    const bx=screen(bankHotspots.achievements.x,1.3,bankHotspots.achievements.z,vW,vH).x
    const taskX=screen(it[3].x,1.3,it[3].z,vW,vH).x,bookX=screen(it[4].x,1.3,it[4].z,vW,vH).x
    assert.ok(Math.abs(ax-taskX)<45,'task anchor stays within 45px of the task stand at '+vW+'×'+vH)
    assert.ok(Math.abs(bx-bookX)<45,'achievement anchor stays within 45px of the book group at '+vW+'×'+vH)
  }
})

test('nudgeOwl: a short .75s light blink + small hop/sway that recovers, is repeatable, and never changes awake/wake state',()=>{
  const scene=new T.Scene()
  const tick=buildStarBankInterior(scene,{reducedMotion:false,now:()=>new Date(2026,11,18,10,0,0)})
  assert.equal(typeof tick.nudgeOwl,'function','tick.nudgeOwl exists')
  assert.equal(typeof tick.owlState,'function','tick.owlState metadata exists')
  assert.equal(typeof tick.wakeOwl,'function','wakeOwl is kept')
  let t=0
  for(let i=0;i<40;i++){t+=.05;tick(t,false,false,false)}
  const base=tick.owlState()
  assert.equal(base.awake,false,'daytime owl is dozing before the nudge')
  assert.equal(base.nudging,false)
  assert.ok(base.open<.08,'eyes nearly closed before the nudge (open '+base.open.toFixed(3)+')')
  const wokeBefore=base.wokeUntil
  const geoSet=()=>{const s=new Set();scene.traverse(o=>{if(o.isMesh)s.add(o.geometry.uuid)});return s}
  const matSet=()=>{const s=new Set();scene.traverse(o=>{if(o.isMesh&&o.material)s.add(o.material.uuid)});return s}
  const g0=geoSet().size,m0=matSet().size
  // ---- one nudge ----
  tick.nudgeOwl()
  let maxOpen=0,maxHop=0,maxSway=0,maxRoll=0
  for(let i=0;i<34;i++){t+=.05;tick(t,false,false,false);const st=tick.owlState();maxOpen=Math.max(maxOpen,st.open);maxHop=Math.max(maxHop,st.torsoY-.98);maxSway=Math.max(maxSway,Math.abs(st.headTilt));maxRoll=Math.max(maxRoll,Math.abs(st.torsoRoll))}
  assert.ok(maxOpen>.35,'the dozing owl peeks its eyes open during the nudge (max open '+maxOpen.toFixed(2)+')')
  assert.ok(maxHop>.04,'a small hop lifts the torso during the nudge (max '+maxHop.toFixed(3)+')')
  assert.ok(maxHop<.13,'the hop stays small and gentle')
  assert.ok(maxSway>.05,'the head sways side to side during the nudge (max '+maxSway.toFixed(3)+')')
  assert.ok(maxSway<.25,'the sway stays light')
  assert.ok(maxRoll>.02,'a gentle body roll accompanies the hop (max '+maxRoll.toFixed(3)+')')
  const last=tick.owlState()
  assert.equal(last.nudging,false,'nudge ended within the short window (1.7s later)')
  assert.equal(last.awake,false,'the nudge never wakes the owl / never enters persistent awake')
  assert.equal(last.wokeUntil,wokeBefore,'nudge does not touch wokeUntil')
  assert.ok(last.open<.25,'eyes settle back toward doze after the nudge (open '+last.open.toFixed(2)+')')
  assert.ok(Math.abs(last.torsoY-.98)<.035,'torso settles back after the nudge ('+last.torsoY.toFixed(3)+')')
  assert.ok(Math.abs(last.torsoRoll)<.02,'body roll settles back after the nudge')
  assert.ok(Math.abs(last.headTilt)<.09,'head settles back after the nudge')
  assert.equal(last.nudgeCount,1)
  assert.equal(geoSet().size,g0,'no geometry allocated during nudge frames')
  assert.equal(matSet().size,m0,'no material allocated during nudge frames')
  // ---- rapid repeated clicks: repeatable, no throw, still no persistent wake ----
  for(let i=0;i<6;i++){tick.nudgeOwl();t+=.05;tick(t,false,false,false)}
  assert.ok(tick.owlState().nudgeCount>=7,'repeated clicks accumulate nudge requests')
  for(let i=0;i<40;i++){t+=.05;tick(t,false,false,false)}
  const afterRapid=tick.owlState()
  assert.equal(afterRapid.nudging,false,'repeated nudges end cleanly')
  assert.equal(afterRapid.awake,false,'rapid nudges never leave the owl awake')
  assert.ok(Math.abs(afterRapid.torsoY-.98)<.035,'torso settles after rapid nudges')
  // ---- wakeOwl() still has its old 2.6 s awake window (independent of nudge) ----
  tick.wakeOwl();t+=.05;tick(t,false,false,false)
  assert.equal(tick.owlState().awake,true,'wakeOwl still wakes the owl')
  assert.ok(tick.owlState().open>.25,'wakeOwl opens the eyes')
  for(let i=0;i<30;i++){t+=.05;tick(t,false,false,false)}
  assert.equal(tick.owlState().awake,true,'wakeOwl keeps the owl awake for its ~2.6s window')
  for(let i=0;i<30;i++){t+=.05;tick(t,false,false,false)}
  assert.equal(tick.owlState().awake,false,'wakeOwl window expires normally')
  // ---- at night the owl stays awake through a nudge (nudge never flips the night awake state off) ----
  let nt=t
  for(let i=0;i<20;i++){nt+=.05;tick(nt,false,false,true);assert.equal(tick.owlState().awake,true)}
  tick.nudgeOwl()
  let nightOpenMax=0
  for(let i=0;i<20;i++){nt+=.05;tick(nt,false,false,true);const st=tick.owlState();nightOpenMax=Math.max(nightOpenMax,st.open);assert.equal(st.awake,true,'nudge does not disturb the night awake state')}
  assert.ok(nightOpenMax>.9,'the night owl stays awake through the nudge')
})

test('the bank stays lamp-free on the store-level daylight recipe day and night; night now only wakes the owl and lifts the portal haze',()=>{
  const store={sun:2.176,sunColor:0xfff0d1,hemi:1.516,hemiSky:0xfffbf5,hemiGround:null,rim:null,rimColor:null,lamp:0,background:0xf5c692}
  assert.deepEqual(STORE_DAY_LIGHT,store)
  assert.deepEqual(interiorLighting('store',false),store)
  assert.deepEqual(interiorLighting('bank',false),store,'bank daytime = store recipe')
  assert.deepEqual(interiorLighting('bank',true),store,'bank night lighting is still the same bright store recipe')
  assert.deepEqual(interiorLighting('store',true),store,'store stays on its daylight recipe too')
  assert.equal('bankLighting' in Bank,false,'the custom bankLighting overrides were removed')
  assert.equal(interiorHasLamp('bank'),false,'no bank pendant point light')
  assert.equal(interiorHasLamp('store'),true,'store keeps its (zero-intensity) lamp object as before')
  assert.equal(interiorHasLamp('home'),true,'home keeps its warm lamp')
  assert.equal(interiorHasLamp('library'),true,'library keeps its warm lamp')
  assert.deepEqual(interiorLighting('home',false),store)
  assert.deepEqual(interiorLighting('home',true),{sun:.58,sunColor:0xb2ceff,hemi:.69,hemiSky:0x809dfc,hemiGround:null,rim:null,rimColor:null,lamp:6,background:0x454466})
  assert.equal(interiorLighting('library',false).background,0xb7d989)
  assert.equal(interiorLighting('library',true).background,0xb7d989,'library still closes at night')

  const scene=new T.Scene()
  const tick=buildStarBankInterior(scene)
  assert.equal(bankLayout.pendant,false)
  let lights=0,points=0
  scene.traverse(o=>{if(o.isLight)lights++;if(o.isPointLight)points++})
  assert.equal(lights,0,'buildStarBankInterior adds no lights of its own')
  assert.equal(points,0,'the bank has no pendant point light')
  const room=scene.getObjectByName('star-bank')
  assert.equal(vertsIn(room,.05,.9,3.6,5.1,.05,1.2).length,0,'no cord / shade / bulb hangs over the aisle')
  const owlGroup=scene.children.find(o=>o.userData?.owl)
  assert.ok(owlGroup,'the seated owl is in the interior scene')
  const ud=owlGroup.userData.owl

  for(let i=0;i<30;i++)tick(i*.05,false,false,false)
  assert.equal(tick.dark(),0,'daytime dark token is 0')
  assert.ok(ud.eyelids.every(l=>l.visible),'daytime owl dozes with its eyelids down')
  assert.equal(ud.globes.filter(g=>g.visible).length,0,'daytime iris stack tucked behind the lids')
  const hazeMesh=scene.getObjectByName('archive-portal-haze')
  const hazeBase=t=>.07+.05*Math.sin(t*.72+.8)

  for(let i=0;i<50;i++)tick(1.5+i*.05,false,false,true)
  assert.equal(tick.dark(),1,'night dark token reaches 1 (no window, still the night state)')
  assert.equal(ud.eyelids.filter(l=>l.visible).length,0,'night owl is awake (lids up) though the room stays bright')
  assert.ok(ud.rims.every(r=>r.visible),'night owl eyes are open')
  const tNight=1.5+49*.05
  assert.ok(hazeMesh.material.opacity-hazeBase(tNight)>.025,'night adds a faint lift to the portal haze (residual '+(hazeMesh.material.opacity-hazeBase(tNight)).toFixed(3)+')')
  const geoSet=()=>{const s=new Set();scene.traverse(o=>{if(o.isMesh)s.add(o.geometry.uuid)});return s}
  const matSet=()=>{const s=new Set();scene.traverse(o=>{if(o.isMesh&&o.material)s.add(o.material.uuid)});return s}
  const g0=geoSet().size,m0=matSet().size
  for(let i=0;i<70;i++)tick(4+i*.05,false,false,false)
  assert.equal(tick.dark(),0,'day clears the dark token')
  assert.ok(Math.abs(hazeMesh.material.opacity-hazeBase(4+69*.05))<.012,'day removes the night haze lift again')
  assert.equal(ud.eyelids.filter(l=>l.visible).length,2,'daytime owl dozes again')
  assert.equal(geoSet().size,g0,'no geometry created per frame by day/night')
  assert.equal(matSet().size,m0,'no material created per frame by day/night')
})


test('the beak is a bigger, sharper, forward-hooked bird bill with a soft upper highlight; eyes, lids, ears and layered wings stay put',()=>{
  const owl=buildOwl({zzz:false})
  assert.equal(owl.group?.isGroup,true)
  assert.equal(typeof owl.update,'function')
  assert.equal(typeof owl.wake,'function')
  assert.equal(typeof owl.state.open,'number')
  assert.ok(owl.state.open>=0&&owl.state.open<=1,'state.open is kept as the 0..1 openness token')
  const ud=owl.group.userData.owl
  assert.ok(ud&&ud.eyes.length===2&&ud.eyelids.length===2&&ud.arcs.length===2&&ud.earTufts.length===2,'owl part refs exposed for geometry checks')

  dozeOwl(owl)
  const whole=bbox(owl.group)
  assert.ok(whole.max.y-whole.min.y>2.4&&whole.max.y-whole.min.y<3.2,'owl keeps its ~2.7-tall silhouette')
  assert.ok(whole.max.x-whole.min.x>1.5,'owl keeps its two-tuft / wing width')
  const colors={}
  let meshes=0
  owl.group.traverse(o=>{if(o.isMesh){meshes++;const k=o.material.color.getHexString();colors[k]=(colors[k]||0)+1}})
  for(const c of ['ffb42b','ffd052','2a1815','ffffff','f3a23c','ffb19f','ffbb21','fff6e2'])assert.ok(colors[c]>0,'missing owl colour token '+c)
  assert.equal(colors.ffb42b,2,'two amber-gold irises')
  assert.equal(colors.ffd052,2,'two golden iris rings')
  assert.equal(colors.ffffff,4,'two white highlights per eye')
  assert.equal(colors.ffb19f,2,'two coral blush cheeks')
  assert.equal(colors.f3a23c,1,'exactly one honey upper-beak mesh is kept')
  assert.equal(colors.ffbb21,1,'one gold star badge')
  assert.equal(colors.fff6e2,2,'only the two eyelids use the lid cream')
  assert.ok(meshes>60)

  // anchor-friendly proportions for the exterior round-window owl at .46 scale
  const headPos=vec(ud.head),eyePos=vec(ud.eyes[0])
  assert.ok(Math.abs(headPos.y-1.85)<.02,'head centre stays at y≈1.85 for the window anchor')
  assert.ok(Math.abs(eyePos.y-1.885)<.03,'eye line stays at y≈1.885 for the window anchor')

  // ---- the old bow tie is gone; the gold star badge is back, centred on the chest ----
  assert.equal(ud.bowtie,undefined,'the old bow tie group is gone')
  assert.equal(ud.bowStar,undefined,'the old bow tie star button is gone')
  assert.ok(ud.badgeRing?.isMesh&&ud.badgeStar?.isMesh,'centred gold star badge + ring are exposed')
  const badgeBox=bbox(ud.badgeStar)
  assert.ok(Math.abs((badgeBox.min.x+badgeBox.max.x)/2)<.02,'badge is centred on the chest')
  assert.ok(badgeBox.min.y>.9&&badgeBox.max.y<1.25,'badge sits on the chest below the beak')
  // ---- layered wing plumage: 3–4 staggered feather blades per wing, subtle cream-to-cream tones ----
  assert.ok(Array.isArray(ud.wingFeathers)&&ud.wingFeathers.length>=6,'layered wing feathers are exposed (got '+ud.wingFeathers.length+')')
  assert.equal(ud.wingFeathers.length,8,'four feather blades per wing')
  const featherColors=[...new Set(ud.wingFeathers.map(f=>f.material.color.getHexString()))]
  assert.ok(featherColors.length>=3,'at least three cream tones give subtle light/dark layering')
  const fl=featherColors.map(h=>luminance(new T.Color('#'+h).toArray())).sort((a,b)=>a-b)
  assert.ok(fl[fl.length-1]-fl[0]>.015,'feather layers differ subtly in brightness')
  for(const f of ud.wingFeathers){
    assert.equal(f.geometry.type,'ExtrudeGeometry','wing feather is a shaped blade')
    assert.equal(f.name,'owl-wing-feather')
    assert.ok(!['f3a23c','ffbb21','ffffff','fff6e2','ffb42b','ffd052','2a1815','ffb19f'].includes(f.material.color.getHexString()),'wing feathers use their own cream tones, not a protected eye/bow/badge token')
  }
  for(const [i,w] of ud.wings.entries()){
    const f=w.children.filter(c=>c.isMesh&&c.name==='owl-wing-feather')
    assert.ok(f.length>=3,'wing '+i+' has at least three feather blades (got '+f.length+')')
    const lengths=f.map(c=>{c.geometry.computeBoundingBox();const b=c.geometry.boundingBox;return b.max.y-b.min.y}).sort((a,b)=>a-b)
    assert.ok(lengths[lengths.length-1]>lengths[0]*1.4,'feather blades are staggered in length')
    const wb=bbox(w)
    assert.ok(wb.max.y-wb.min.y>.45,'wing keeps a real shoulder-to-tip height')
    assert.ok(new Set(f.map(c=>c.material.color.getHexString())).size>=3,'each wing mixes at least three tones')
  }

  // ---- the new beak: larger than the old cone (0.29 wide x 0.25 long), pointed, hooked ----
  const beak=ud.beak
  assert.ok(beak&&beak.isMesh,'the upper bill mesh is exposed')
  assert.equal(beak.material.color.getHexString(),'f3a23c','the main bill stays honey orange #f3a23c')
  assert.equal(beak.geometry.type,'BirdBeakGeometry','the bill is a sculpted geometry, not a plain cone')
  const bg=beak.geometry
  bg.computeBoundingBox()
  const bb=bg.boundingBox
  const size=bb.getSize(new T.Vector3())
  const OLD={width:.29,length:.25}
  assert.ok(size.x>=OLD.width*1.12,'bill is clearly wider than the old cone (+12%+)')
  assert.ok(size.y>=OLD.length*1.12,'bill is clearly longer than the old cone (+12%+)')
  assert.ok(size.x>=.32&&size.x<=.4,'bill only grows modestly in width (measured '+size.x.toFixed(3)+')')
  assert.ok(size.y>=.28&&size.y<=.36,'bill only grows modestly in length (measured '+size.y.toFixed(3)+')')
  assert.ok(size.z>=.24,'bill keeps real depth (3D, not a flat cut-out)')
  // sample the bill rings: root-side third widest -> sharp point -> tip swept forward and down
  const p=bg.attributes.position,h=bb.max.y-bb.min.y
  let rootHalf=0,midHalf=0,tipHalf=0,maxHalf=0,maxU=0,bottomY=Infinity,bottomZ=0,rootZSum=0,rootN=0
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i),u=(bb.max.y-y)/h
    if(u<.15)rootHalf=Math.max(rootHalf,Math.abs(x))
    if(u>.45&&u<.6)midHalf=Math.max(midHalf,Math.abs(x))
    if(u>.9)tipHalf=Math.max(tipHalf,Math.abs(x))
    if(Math.abs(x)>maxHalf){maxHalf=Math.abs(x);maxU=u}
    if(y<bottomY){bottomY=y;bottomZ=z}
    if(u<.06){rootZSum+=z;rootN++}
  }
  assert.ok(rootHalf>=.10,'bill has a broad root side (half width '+rootHalf.toFixed(3)+')')
  assert.ok(maxHalf>=.155,'bill is wide enough to read as a beak ('+(maxHalf*2).toFixed(3)+' max width)')
  assert.ok(maxU>=.15&&maxU<=.45,'widest part of the bill sits in the root-side third (u='+maxU.toFixed(2)+')')
  assert.ok(midHalf<maxHalf,'bill pinches inward below the widest ring')
  assert.ok(tipHalf<=.02,'the tip is a sharp point (max half width '+tipHalf.toFixed(3)+')')
  assert.ok(bottomY<=-.28,'bill reaches clearly below the face')
  assert.ok(bottomZ-rootZSum/rootN>=.1,'the tip sweeps forward of the root ('+(bottomZ-rootZSum/rootN).toFixed(3)+')')
  assert.ok(beak.position.y<-.05&&beak.position.z>.55,'bill sits on the lower face')
  // soft upper-ridge highlight + small lower mandible (extra beak pieces use their own honey tints)
  assert.ok(ud.sheen&&ud.sheen.isMesh,'upper-ridge sheen exists')
  assert.equal(ud.sheen.material.color.getHexString(),'ffd37a')
  assert.ok(luminance(ud.sheen.material.color.toArray())>luminance(beak.material.color.toArray()),'the sheen is lighter than the bill')
  assert.ok(ud.lowerBeak&&ud.lowerBeak.isMesh,'a small lower mandible / throat shadow adds 3D depth')
  assert.ok(!['f3a23c','ffbb21','ffffff','fff6e2'].includes(ud.lowerBeak.material.color.getHexString()),'lower mandible uses its own honey tint so old token counts hold')
  const nares=[]
  owl.group.traverse(o=>{if(o.isMesh&&o.material.color.getHexString()==='c27c38')nares.push(o)})
  assert.equal(nares.length,2,'two tiny nares sit on the bill root')

  // ---- eyes / eyelids / lash arcs: same geometry + behaviour as the first-round revision ----
  const faceBox=bbox(ud.faceMask)
  const optics=new T.Box3()
  ud.eyes[0].traverse(o=>{if(o.isMesh&&['ffb42b','ffd052','2a1815','ffffff'].includes(o.material.color.getHexString()))optics.expandByObject(o)})
  assert.ok(optics.max.z>faceBox.max.z+.06,'iris/pupil/highlights project in front of the face mask')
  assert.ok(optics.min.z>faceBox.max.z-.07,'the iris stack is not half buried in the face')
  assert.ok(eyePos.z-headPos.z>.6,'eye groups stay well forward on the face')
  assert.ok(owl.state.open<.08,'daytime owl dozes with eyes nearly closed')
  assert.equal(ud.eyelids.filter(l=>l.visible).length,2,'both eyelids are down while dozing')
  assert.equal(ud.rims.filter(r=>r.visible).length,0,'dark rims hide under closed lids')
  assert.equal(ud.globes.filter(g=>g.visible).length,0,'iris/pupil/highlight stack tucks behind the closed lids')
  assert.equal(ud.arcs.filter(a=>a.visible).length,2,'both closed-eye lash arcs show while dozing')
  const lidBox=bbox(ud.eyelids[0]),rimBox=bbox(ud.rims[0]),arcBox=bbox(ud.arcs[0])
  assert.ok(lidBox.max.x-lidBox.min.x<=(rimBox.max.x-rimBox.min.x)*1.04,'upper lid fits the eye socket width')
  assert.ok(lidBox.max.y-lidBox.min.y<=(rimBox.max.y-rimBox.min.y)*1.07,'upper lid fits the eye socket height')
  const lidAspect=(lidBox.max.x-lidBox.min.x)/(lidBox.max.y-lidBox.min.y)
  assert.ok(lidAspect>.85&&lidAspect<1.2,'lid is a fitted oval, not a stretched long ellipse')
  assert.ok(lidBox.max.z>optics.max.z+.02,'closed lid is in front of the iris stack')
  const arcGeo=ud.arcs[0].geometry
  assert.equal(arcGeo.type,'TorusGeometry')
  assert.ok(close(arcGeo.parameters.arc,Math.PI,.001),'lash arc is a half-arc')
  assert.ok(arcBox.max.x-arcBox.min.x>=(rimBox.max.x-rimBox.min.x)*.75,'closed-eye arc spans the socket')
  assert.ok(arcBox.max.y-arcBox.min.y<=(arcBox.max.x-arcBox.min.x)*.65,'lash arc is a shallow curve, not an oval')

  // wake() during the day opens the eyes; night stays awake and blinks
  owl.update(10,false,.016)
  owl.wake()
  for(let i=0;i<20;i++)owl.update(10.1+i*.05,false,.05)
  assert.ok(owl.state.open>.8,'wake() opens the eyes during daytime')
  assert.equal(ud.eyelids.filter(l=>l.visible).length,0,'lids lift when awake')
  assert.equal(ud.rims.filter(r=>r.visible).length,2,'eyes/rims show when awake')
  assert.equal(ud.globes.filter(g=>g.visible).length,2,'optical stack returns with the open eyes')
  assert.equal(ud.arcs.filter(a=>a.visible).length,0)
  for(let i=0;i<30;i++)owl.update(20+i*.05,true,.05)
  assert.ok(owl.state.open>.9,'night owl stays awake')
  assert.equal(ud.eyelids.filter(l=>l.visible).length,0)
  let minOpen=1,lidFrames=0,arcFrames=0,rimHiddenFrames=0
  for(let i=0;i<320;i++){
    owl.update(25+i*.016,true,.016)
    minOpen=Math.min(minOpen,owl.state.open)
    if(ud.eyelids[0].visible&&ud.eyelids[1].visible)lidFrames++
    if(ud.arcs[0].visible&&ud.arcs[1].visible)arcFrames++
    if(!ud.rims[0].visible)rimHiddenFrames++
  }
  assert.ok(minOpen<.15,'night owl blinks its eyes nearly shut')
  assert.ok(lidFrames>=3&&arcFrames>=2&&rimHiddenFrames>=2,'the blink uses the fitted lids + lash arcs')
  assert.ok(owl.state.open>.9,'eyes open again after the blink')

  // ---- ear tufts: unchanged short swept-back feather clusters ----
  const headTop=headPos.y+.64
  for(const [i,tuft] of ud.earTufts.entries()){
    const tb=bbox(tuft)
    const feathers=tuft.children.filter(c=>c.isMesh&&c.geometry.type==='ExtrudeGeometry')
    assert.ok(feathers.length>=3,'each ear is a cluster of '+feathers.length+' feathers')
    assert.equal(tuft.children.some(c=>c.isMesh&&/Cone/i.test(c.geometry.type)),false,'ear tufts are not cones')
    assert.ok(tb.max.y-headTop>.12&&tb.max.y-headTop<.3,'tuft is short: '+(tb.max.y-headTop).toFixed(3)+' above the head')
    assert.ok(tb.max.y-tb.min.y<.6,'tuft stays short (not a tall cone)')
    let topY=-Infinity,topZ=0,topX=0
    tuft.traverse(o=>{
      if(!o.isMesh)return
      const pp=o.geometry.attributes.position
      for(let k=0;k<pp.count;k++){
        const v=new T.Vector3().fromBufferAttribute(pp,k).applyMatrix4(o.matrixWorld)
        if(v.y>topY){topY=v.y;topZ=v.z;topX=v.x}
      }
    })
    assert.ok(topY>headTop+.12,'feather tip rises above the head')
    assert.ok(topZ<headPos.z-.03,'feather tip sweeps backwards (tip z '+topZ.toFixed(3)+')')
    assert.ok(Math.abs(topX)>.45,'tuft fans outward on its own side')
  }

  // per-frame update only mutates existing parts/materials
  const beforeM=meshes,gs=new Set(),ms=new Set()
  owl.group.traverse(o=>{if(o.isMesh){gs.add(o.geometry.uuid);ms.add(o.material.uuid)}})
  for(let i=0;i<80;i++)owl.update(40+i*.03,true,.03)
  let afterM=0
  const gs2=new Set(),ms2=new Set()
  owl.group.traverse(o=>{if(o.isMesh){afterM++;gs2.add(o.geometry.uuid);ms2.add(o.material.uuid)}})
  assert.equal(afterM,beforeM)
  assert.equal(gs2.size,gs.size,'no geometry created per frame on the owl')
  assert.equal(ms2.size,ms.size,'no material created per frame on the owl')
})
