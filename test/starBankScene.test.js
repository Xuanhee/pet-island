import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {buildStarBank, STAR_BANK_ART, STAR_BANK_ROOF, STAR_BANK_DOORMAT, starBank} from '../src/starBankScene.js'
import {buildOwl, buildStarBankInterior, bankView, bankSpots} from '../src/starBankInterior.js'
import {floatingControls, atlas, alignDoors, alignLand} from '../src/atlas.js'
import {places} from '../src/journey.js'
import {starBankDoor, starBankLocal} from '../src/terrain.js'
import {newGame} from '../src/game.js'
import {closedForNight} from '../src/daylight.js'

const has=(html,act)=>html.includes('data-act="'+act+'"')

test('the roof and owl follow the confirmed low-saturation star-bank palette',()=>{
  assert.equal(STAR_BANK_ART.roof,0x4a4697)
  assert.equal(STAR_BANK_ART.roofDark,0x322e6c)
  assert.equal(STAR_BANK_ART.roofLight,0x8781d6)
  assert.equal(STAR_BANK_ART.cream,0xfff2cf)
  assert.equal(STAR_BANK_ART.honey,0xf6ac5d)
  assert.equal(STAR_BANK_ART.teal,0x167c70)
  assert.equal(STAR_BANK_ART.gold,0xffbb21)
  assert.equal(STAR_BANK_ART.coral,0xff6b52)
  // owl eyes: amber-gold iris, dark pupil, two white highlights
  assert.deepEqual(STAR_BANK_ART.owlEyes,[0xffb42b,0xffd052,0x2a1815,0xffffff])
  assert.equal(starBank.w,4.8)
  assert.equal(starBank.d,2.9)
  assert.equal(starBank.roofW,5.1)
  assert.equal(starBank.roofD,3.2)
  assert.ok(Math.abs(starBank.yaw+15*Math.PI/180)<1e-9,'the building root is turned -15° around y')
  assert.equal(STAR_BANK_ROOF.shape,'gable')
  assert.equal(STAR_BANK_ROOF.ridge,'z')
  assert.ok(STAR_BANK_ROOF.ridgeY>STAR_BANK_ROOF.eaveY+1.3,'the curved gable has a real rise')
})

test('the star bank stays open at night and is not in the closed-for-night list',()=>{
  assert.equal(closedForNight('bank',true),'')
  assert.equal(closedForNight('bank',false),'')
  assert.ok(closedForNight('library',true),'sanity: the library still closes at night')
  assert.ok(closedForNight('store',true),'sanity: the shop still closes at night')
})

test('the bank has a front-door control, map pin and bank-area entry using existing actions',()=>{
  const s=newGame()
  const controls=floatingControls(s)
  assert.equal((controls.match(/data-act="door:bank"/g)||[]).length,1)
  assert.equal((controls.match(/front-door/g)||[]).length,5,'five front doors: home, store, library, bank, paper')
  assert.ok(has(controls,'door:home')&&has(controls,'door:store')&&has(controls,'door:library')&&has(controls,'door:paper'))
  assert.ok(controls.includes('i-bank'),'the bank door uses the registered bank icon')
  const map=atlas(s)
  assert.ok(has(map,'go:bank'))
  assert.ok(map.includes('at-bank'))
  assert.ok(map.includes('星光时间银行'))
  assert.ok(map.includes('i-bank'),'the map pin uses the bank icon')
  assert.equal(places.bank.icon,'bank')
  // the in-bank room uses the agreed starBank actions + exit: the owl nudge,
  // task stand, achievement books, two ledger entries (button + hourglass) and exit.
  const bankActs=[...bankView().matchAll(/data-act="([^"]+)"/g)].map(m=>m[1])
  assert.deepEqual([...new Set(bankActs)],
    ['starBank:owl','starBank:tasks','starBank:achievements','starBank:ledger','outside'])
  assert.equal(bankActs.filter(a=>a==='starBank:ledger').length,2,'ledger opens from the button and the hourglass')
  const html=bankView()
  assert.ok(html.includes('星羽'),'the owl shows the plain 星羽 nameplate')
  assert.ok(!html.includes('猫头鹰管理员'),'the old administrator button label is gone')
  assert.ok(html.includes('今日任务'))
  assert.ok(html.includes('成就记录'))
  assert.ok(html.includes('星光时间银行'))
  assert.ok(html.includes('aria-label="摸摸星羽"'))
  assert.ok(html.includes('aria-label="打开星光流水"'))
  assert.ok(html.includes('aria-label="点击沙漏查看星光流水"'))
  assert.ok(html.includes('aria-label="查看今日星光任务"'))
  assert.ok(html.includes('aria-label="查看星光成就"'))
  // bank spots used by the overlay are all on the indoor floor or beside it
  assert.deepEqual(bankSpots.girl,[.15,3.5])
})

test('the fourth room can be reached from the bank map stop and the door is aligned in its own region',()=>{
  const s=newGame()
  const region=places.bank.land
  const host={dataset:{},style:{setProperty(){}},innerHTML:'',querySelectorAll:()=>[]}
  alignLand(host,{x:region[0],z:region[1]},s,false,false)
  assert.ok(host.innerHTML.includes('data-act="door:bank"'),'bank area offers the entry action')
  assert.ok(host.innerHTML.includes('进入星光时间银行'))
  assert.equal(host.hidden,false)
  // outside the bank area the action disappears again
  alignLand(host,{x:-.66,z:1.94},s,false,false)
  assert.ok(!host.innerHTML.includes('door:bank'))

  // the five doors are home, store, library, bank and paper; only the matching destination beckons
  const project=(x,y,z)=>[x*10,y*10,z]
  for(const [j,dest] of ['home','store','library','bank','paper'].entries()){
    const nodes=[0,1,2,3,4,5,6].map(()=>({classList:{on:false,toggle(c,v){if(c==='beckon')this.on=v}},style:{}}))
    alignDoors(nodes,project,dest)
    for(let k=0;k<5;k++)assert.equal(nodes[k+2].classList.on,k===j,dest+' door beckon '+k)
    for(let k=0;k<5;k++){
      assert.match(nodes[k+2].style.cssText,/left:-?\d/)
      assert.match(nodes[k+2].style.cssText,/width:\d/)
      assert.match(nodes[k+2].style.cssText,/height:\d/)
    }
  }
})

test('the bank door hit area is projected onto the rotated front wall',()=>{
  const project=(x,y,z)=>[x*10,y*10,z]
  const nodes=[0,1,2,3,4,5,6].map(()=>({classList:{on:false,toggle(c,v){if(c==='beckon')this.on=v}},style:{}}))
  alignDoors(nodes,project,'bank')
  const style=nodes[5].style.cssText
  const left=Number(style.match(/left:(-?[\d.]+)px/)[1]),top=Number(style.match(/top:(-?[\d.]+)px/)[1])
  // the hit area centre is the world door face: root + depth along the -15° front normal
  const doorX=starBank.x+starBankDoor.depth*Math.sin(starBankDoor.yaw)
  const doorZ=starBank.z+starBankDoor.depth*Math.cos(starBankDoor.yaw)
  assert.ok(Math.abs(left-doorX*10)<.01,'door hit area x follows the rotated door face')
  assert.ok(Math.abs(top-starBankDoor.y*10)<.01,'door hit area y sits on the door face')
  // the bank door anchor is the root position and its yaw is the root yaw
  assert.equal(starBankDoor.x,starBank.x); assert.equal(starBankDoor.z,starBank.z); assert.equal(starBankDoor.yaw,starBank.yaw)
  assert.ok(doorZ>starBank.z+1.4&&doorX<starBank.x-.3,'the door face is in front of / left of the turned root')
  // the rect is foreshortened by cos(15°) because it lies on the turned front wall
  const width=Number(style.match(/width:([\d.]+)px/)[1])
  assert.ok(Math.abs(width-10*starBankDoor.w*Math.cos(starBankDoor.yaw))<.01,'door hit area rotates with the wall')
  // and the landing sits just in front of that hit area (not inside the solid)
  assert.ok(Math.hypot(places.bank.land[0]-doorX,places.bank.land[1]-doorZ)<1.2,'landing lines up with the door face')
})

test('the bank map pin stays readable and clear of the garden and beach pins',()=>{
  const sin=Math.sin(.634),cos=Math.cos(.634)
  const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
  for(const [W,H] of [[1280,800],[1024,768],[768,1024],[390,844]]){
    const aspect=W/H,ww=Math.max(61,aspect*40),hh=ww/aspect
    const pin=point=>{
      const p=[(point[0]/ww+.5)*W,(.5+((point[2]+11.87)*sin-point[1]*cos)/hh)*H]
      p[0]=Math.min(W-46,Math.max(46,p[0]))
      p[1]=Math.max(101,Math.min(H-36,p[1]))
      return p
    }
    const b=pin(places.bank.point),g=pin(places.garden.point),s=pin(places.beach.point)
    assert.ok(dist(b,g)>=48,'bank/garden pins overlap at '+W+'×'+H+' ('+dist(b,g).toFixed(1)+'px)')
    assert.ok(dist(b,s)>=48,'bank/beach pins overlap at '+W+'×'+H+' ('+dist(b,s).toFixed(1)+'px)')
    assert.ok(b[0]<W-46,'bank pin should not need edge clamping at '+W+'×'+H)
    assert.ok(b[1]>101&&b[1]<H-36,'bank pin is inside the map safe area at '+W+'×'+H)
    assert.ok(b[0]>g[0]&&b[1]>g[1],'bank sits east/above the garden pin')
  }
})

test('the owl is a white, amber-eyed star-bank administrator with sleeping and waking states',()=>{
  const owl=buildOwl({zzz:false})
  owl.group.updateMatrixWorld(true)
  const box=new T.Box3().setFromObject(owl.group)
  assert.ok(box.max.y-box.min.y>2.4&&box.max.y-box.min.y<3.2,'plump owl silhouette')
  assert.ok(box.max.x-box.min.x>1.5,'two ear tufts / short wings give it width')
  const colors={}
  let meshes=0
  owl.group.traverse(o=>{if(o.isMesh){meshes++;const k=o.material.color.getHexString();colors[k]=(colors[k]||0)+1}})
  for(const c of ['ffb42b','ffd052','2a1815','ffffff','f3a23c','ffb19f','ffbb21']){
    assert.ok(colors[c]>0,'owl is missing the confirmed colour '+c)
  }
  assert.equal(colors.ffb42b,2,'two amber-gold irises')
  assert.equal(colors.ffffff,4,'two white highlights per eye')
  assert.equal(colors.ffb19f,2,'two coral blush cheeks')
  assert.equal(colors.f3a23c,1,'one honey beak')
  assert.equal(colors.ffbb21,1,'one gold star badge')
  assert.ok(meshes>40)

  // daylight → eyelids come down, then the lids hide the eyes
  const lid=()=>{let n=0;owl.group.traverse(o=>{if(o.isMesh&&o.material.color.getHexString()==='fff6e2'&&o.visible)n++});return n}
  const after=(t,night,steps=24,dt=.05)=>{for(let i=0;i<steps;i++)owl.update(t+i*dt,night,dt)}
  after(0,false)
  assert.ok(owl.state.open<.08,'daytime owl should doze')
  assert.equal(lid(),2,'both eyelids closed while dozing')
  // a click wakes the owl for a moment even in daylight
  owl.update(10,false,.016)
  owl.wake()
  after(10.1,false,20,.05)
  assert.ok(owl.state.open>.8,'wake() opens the eyes for a moment')
  assert.equal(lid(),0)
  // night → awake, blinking, then stable after a few frames
  after(20,true,30,.05)
  assert.ok(owl.state.open>.9,'night owl stays awake')
  assert.equal(lid(),0)
  // the animation only mutates existing parts/materials
  const before={m:meshes,g:new Set(),mat:new Set()}
  owl.group.traverse(o=>{if(o.isMesh){before.g.add(o.geometry.uuid);before.mat.add(o.material.uuid)}})
  after(30,true,60,.04)
  let m2=0;const g2=new Set(),mat2=new Set()
  owl.group.traverse(o=>{if(o.isMesh){m2++;g2.add(o.geometry.uuid);mat2.add(o.material.uuid)}})
  assert.equal(m2,before.m)
  assert.equal(g2.size,before.g.size)
  assert.equal(mat2.size,before.mat.size)
})

test('the star-bank interior builds as a static batched fourth room with an interactive owl',()=>{
  const scene=new T.Scene()
  const tick=buildStarBankInterior(scene)
  assert.equal(typeof tick,'function')
  assert.equal(typeof tick.wakeOwl,'function')
  const room=scene.getObjectByName('star-bank')
  assert.ok(room&&room.isMesh,'room interior is one batched mesh')
  let count=0
  scene.traverse(o=>{if(o.isMesh)count++})
  assert.ok(count>40,'interior geometry present')
  // tick with day/night and a click; nothing throws and nothing new is allocated
  tick(0,false,false,false)
  tick(1,false,false,true)
  tick.wakeOwl()
  tick(2,false,false,false)
  const geo=new Set(),mats=new Set()
  scene.traverse(o=>{if(o.isMesh){geo.add(o.geometry.uuid);if(o.material)mats.add(o.material.uuid)}})
  for(let i=0;i<40;i++)tick(3+i*.05,false,false,i%2===0)
  const geo2=new Set(),mats2=new Set()
  scene.traverse(o=>{if(o.isMesh){geo2.add(o.geometry.uuid);if(o.material)mats2.add(o.material.uuid)}})
  assert.equal(geo2.size,geo.size,'no geometry may be created per frame')
  assert.equal(mats2.size,mats.size,'no material may be created per frame')
})

test('the exterior builds a curved gable roof, glowing windows and an owl window without any pad or path overlay',()=>{
  const scene=new T.Scene()
  const bank=buildStarBank(scene)
  assert.equal(typeof bank.update,'function')
  assert.equal(typeof bank.wakeOwl,'function')
  // the root is turned -15° around y and sits on the island's normal lawn level
  assert.equal(bank.root.position.x,starBank.x)
  assert.equal(bank.root.position.z,starBank.z)
  assert.ok(Math.abs(bank.root.position.y)<1e-9,'bank root stands on the ground, not on a raised shelf')
  assert.ok(Math.abs(bank.root.rotation.y-starBank.yaw)<1e-9)

  // the old rounded pad, rim, shallows sheet and dirt ribbon are gone for good
  for(const name of ['star-shelf-top','star-shelf-rim','star-shelf-shallows','star-bank-front-path']){
    assert.equal(scene.getObjectByName(name),undefined,name+' overlay must be removed')
  }
  let meshCount=0
  scene.traverse(o=>{
    if(!o.isMesh)return
    meshCount++
    assert.ok(!/shelf|front[-_]?path|star-?pad/i.test(o.name||''),'no pad/path overlay mesh remains: '+(o.name||''))
  })
  assert.ok(meshCount>40,'exterior geometry present')

  const building=scene.getObjectByName('star-bank-building')
  assert.ok(building&&building.isMesh,'static masonry is batched in one mesh')
  building.geometry.computeBoundingBox()
  const bb=building.geometry.boundingBox
  assert.ok(bb.min.x>=-2.62&&bb.max.x<=2.62,'bargeboards/eaves stay inside the 5.1-wide outer footprint')
  assert.ok(bb.min.z>=-1.66,'back eave stays at the 3.2-deep outer footprint')
  assert.ok(bb.max.y>4.55,'star finial rises above the ridge')
  // curved gable wall: both end silhouettes rise above the eave line in an arch
  const bp=building.geometry.attributes.position
  let gableFront=0,gableBack=0,aboveShoulder=0
  for(let i=0;i<bp.count;i++){
    const y=bp.getY(i),z=bp.getZ(i)
    if(y>2.5&&y<3.72&&z>1.2)gableFront++
    if(y>2.5&&y<3.72&&z<-1.2)gableBack++
    if(y>3.0&&Math.abs(z)>1.2)aboveShoulder++
  }
  assert.ok(gableFront>200,'front gable field rises as an arch, got '+gableFront+' verts')
  assert.ok(gableBack>200,'back gable field closes the roof, got '+gableBack+' verts')
  assert.ok(aboveShoulder>100,'gable peaks stand well above the eave line')

  // a named curved gable roof: two slopes, ridge front-to-back (z), not a dome
  const roof=scene.getObjectByName('star-bank-roof')
  assert.ok(roof?.isMesh,'the roof surface is inspectable by name')
  assert.ok(roof.geometry.attributes.color,'the roof keeps a vertex-colour star palette')
  assert.equal(roof.material.vertexColors,true)
  roof.geometry.computeBoundingBox()
  const rb=roof.geometry.boundingBox
  assert.ok(Math.abs(rb.max.x-rb.min.x-5.1)<.06,'roof outer width is 5.1: '+(rb.max.x-rb.min.x).toFixed(2))
  assert.ok(Math.abs(rb.max.z-rb.min.z-3.2)<.06,'roof outer depth is 3.2: '+(rb.max.z-rb.min.z).toFixed(2))
  assert.ok(rb.min.y>2.2&&rb.max.y<3.9,'roof spans the eave→ridge height')
  const rp=roof.geometry.attributes.position
  let tx0=1e9,tx1=-1e9,tz0=1e9,tz1=-1e9,top=0
  for(let i=0;i<rp.count;i++){
    if(rp.getY(i)>3.70){top++;tx0=Math.min(tx0,rp.getX(i));tx1=Math.max(tx1,rp.getX(i));tz0=Math.min(tz0,rp.getZ(i));tz1=Math.max(tz1,rp.getZ(i))}
  }
  assert.ok(top>=20,'the roof crown has ridge vertices')
  assert.ok(tx1-tx0<.8,'the highest roof vertices sit near x=0 (a ridge, not a dome apex): '+(tx1-tx0).toFixed(2))
  assert.ok(tz1-tz0>2.8,'the ridge runs front-to-back along z: '+(tz1-tz0).toFixed(2))
  // both slopes carry the starry tile surface below the ridge
  let left=0,right=0
  for(let i=0;i<rp.count;i++){
    if(rp.getY(i)<3.4){if(rp.getX(i)<-1.2)left++;if(rp.getX(i)>1.2)right++}
  }
  assert.ok(left>20&&right>20,'both curved roof slopes are present: '+left+'/'+right)

  const stars=scene.getObjectByName('star-bank-roof-stars')
  assert.ok(stars?.isInstancedMesh,'roof stars are instanced')
  assert.ok(stars.count>=20,'enough static gold stars on the roof')
  // every star sits on the gable slopes inside the roof envelope (not over a dome)
  const m=new T.Matrix4(),v=new T.Vector3()
  let starLeft=0,starRight=0
  for(let i=0;i<stars.count;i++){
    stars.getMatrixAt(i,m);v.setFromMatrixPosition(m)
    assert.ok(v.x>-2.7&&v.x<2.7&&v.z>-1.7&&v.z<1.7,'roof star stays within the shallow gable: '+v.toArray())
    assert.ok(v.y>2.3&&v.y<3.95,'roof star follows the roof slope: '+v.y.toFixed(2))
    if(v.x<0)starLeft++;else starRight++
  }
  assert.ok(starLeft>=6&&starRight>=6,'stars are spread over both roof slopes')

  const basics=[]
  scene.traverse(o=>{if(o.isMesh&&o.material?.isMeshBasicMaterial)basics.push(o.material)})
  bank.update(1,0)
  const day=basics.map(m=>m.color.getHexString())
  const dayOpacity=basics.map(m=>m.opacity)
  const glow=basics.filter(m=>m.color.getHexString()==='ffd27a')
  assert.equal(glow.length,2,'one warm halo per round window')
  assert.ok(glow.every(m=>m.opacity===0),'halo is invisible in daylight')
  const geos=new Set(),mats=new Set()
  scene.traverse(o=>{if(o.isMesh){geos.add(o.geometry.uuid);if(o.material)mats.add(o.material.uuid)}})
  bank.update(2,.5)
  bank.update(3,1)
  const night=basics.map(m=>m.color.getHexString())
  const nightOpacity=basics.map(m=>m.opacity)
  assert.notDeepEqual(day,night,'window glass, backing and roof stars warm up at night')
  for(const warm of ['ffb95f','ffe3a0','fff0a4'])assert.ok(night.includes(warm),'night window should contain '+warm)
  assert.ok(glow.every(m=>m.opacity>.25),'night adds a warm window halo')
  assert.ok(dayOpacity.some(o=>Math.abs(o-.12)<1e-6)&&nightOpacity.some(o=>Math.abs(o-.25)<1e-6),'window glass gets brighter and warmer')
  // steady state: no geometry or material is created while the clock moves
  for(let i=0;i<30;i++)bank.update(4+i*.1,i%2)
  const geos2=new Set(),mats2=new Set()
  scene.traverse(o=>{if(o.isMesh){geos2.add(o.geometry.uuid);if(o.material)mats2.add(o.material.uuid)}})
  assert.equal(geos2.size,geos.size,'exterior update must not allocate geometry')
  assert.equal(mats2.size,mats.size,'exterior update must not allocate materials')
})

test('the golden star doormat clears the rotated bank footprint and the landing sits on it',()=>{
  const scene=new T.Scene()
  buildStarBank(scene)
  const mat=scene.getObjectByName('star-bank-doormat')
  assert.ok(mat?.isMesh,'the doormat is its own named batch for inspection')
  mat.geometry.computeBoundingBox()
  const bb=mat.geometry.boundingBox
  // local-footprint front (including the steps) ends at z=1.88; keep a visible gap
  assert.ok(bb.min.z>1.90,'the whole doormat clears the building and steps: min z='+bb.min.z.toFixed(3))
  assert.ok(bb.max.z<3.35,'the doormat stays on the landing, not hidden past it')
  assert.ok(bb.min.x>-STAR_BANK_DOORMAT.r-.08&&bb.max.x<STAR_BANK_DOORMAT.r+.08,'the mat is centred under the door axis')
  const [lx,lz]=starBankLocal(places.bank.land[0],places.bank.land[1])
  assert.ok(lx>bb.min.x&&lx<bb.max.x&&lz>bb.min.z&&lz<bb.max.z,'the arrival landing stands on the visible star')
})
