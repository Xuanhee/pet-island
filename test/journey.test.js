import test from 'node:test'
import assert from 'node:assert/strict'
import {places, mathChest, region, pathTo, walkable} from '../src/journey.js'
import {trailStops} from '../src/starlight.js'
import {floorAt, shore, coastLimit, spring, center, rx, rz, captainSite, starBank, starBankLand, starBankDoor, starBankLocal, inStarBank, onBankLawn, starPathSamples} from '../src/terrain.js'

const destinations = Object.entries(places)

// The avatar walks continuously between waypoints. A route with only valid
// corners can still clip a tree, a wall or the inside of a bend along the coast.
function checkRoute(start, route, label) {
  assert.ok(route.length, label + ' has no route')
  let [x, z] = start
  for (const [u, v] of route) {
    assert.ok(Number.isFinite(u) && Number.isFinite(v), label + ' has a non-finite waypoint')
    assert.ok(walkable(u, v), label + ' has a blocked waypoint at ' + [u, v])
    const steps = Math.ceil(Math.hypot(u-x, v-z) / .025)
    for (let j = 1; j < steps; j++) {
      const px = x + (u-x)*j/steps, pz = z + (v-z)*j/steps
      if (!walkable(px, pz)) {
        assert.fail(label + ' crosses an obstacle at ' + [px.toFixed(3), pz.toFixed(3)] +
          ' on the segment from ' + [x,z] + ' to ' + [u,v])
      }
    }
    x = u
    z = v
  }
}

test('each map destination has a walkable landing in its own region', () => {
  for (const id of ['plaza','fountain','woods','garden','harbor','shipyard','pool','beach','bank','mist']) {
    assert.ok(places[id], 'missing destination ' + id)
  }
  for (const [id, {land}] of destinations) {
    assert.ok(walkable(...land), id + ' has a blocked landing')
    assert.equal(region(...land), id)
  }
})

for (const [from, {land:start}] of destinations) {
  for (const [to, {land:end}] of destinations) {
    if (from === to) continue
    const label = from + ' → ' + to
    test('walk ' + label, () => {
      const route = pathTo(...start, ...end)
      assert.deepEqual(route.at(-1), end, label + ' must reach the exact landing')
      checkRoute(start, route, label)
    })
  }
}

test('the former plots by the house are open for walking while the main garden still has three beds', () => {
  for (const x of [3.47, 4.56, 5.65]) {
    const point = [x, 2.59]
    assert.equal(region(...point), 'plaza')
    assert.ok(walkable(...point))
    const route = pathTo(...places.plaza.land, ...point)
    assert.deepEqual(route.at(-1), point)
    checkRoute(places.plaza.land, route, 'former plot at ' + point)
  }
  for (const x of [12, 14, 16]) {
    assert.equal(region(x, -6.6), 'garden')
    assert.equal(walkable(x, -6.6), false)
  }
})

test('the mist bridge heads due west and stops all travel at the fog', () => {
  const z = center
  assert.equal(places.mist.icon,'lock')
  assert.ok(places.mist.land[0] < -29 && Math.abs(places.mist.land[1]-z) < .2)
  for (let x = -23; x >= -30; x -= .25) {
    assert.equal(region(x,z),'mist')
    assert.ok(walkable(x,z), 'bridge blocked too early at ' + x)
    assert.ok(floorAt(x,z) > 0, 'expected a raised deck')
  }
  for (const offset of [-1.5,1.5]) assert.equal(walkable(-30,z+offset), false)
  for (const x of [-30.5,-32,-34,-37]) {
    assert.ok(floorAt(x,z) > 0, 'the deck should continue visibly into the fog')
    assert.equal(walkable(x,z), false, 'must not walk into the fog')
    const start = places.plaza.land
    const route = pathTo(...start, x, z)
    checkRoute(start, route, 'bridge approach')
    const [u,v] = route.at(-1)
    assert.ok(Math.abs(v-z) < 1.2 && u <= -29.5 && u >= -30.25, 'stop at the west end of the open bridge')
  }
})

test('the shipyard replaces the old south bridge and keeps the fishing pier separate', () => {
  const [x,z]=places.shipyard.land
  assert.ok(Math.abs(places.shipyard.point[0]-places.harbor.point[0])>8)
  for(const point of [[-16.8,0],[-16.8,2],[-16.8,6],[x,z],[x+1.59,z+.192],[-19.85,5],[-15.13,5.5]]) {
    assert.equal(region(...point),'shipyard')
    assert.ok(floorAt(...point)>0)
    assert.ok(walkable(...point))
    const route=pathTo(...places.harbor.land,...point)
    assert.deepEqual(route.at(-1),point)
    checkRoute(places.harbor.land,route,'shipyard ' + point)
  }
  assert.equal(region(...captainSite),'shipyard')
  assert.equal(walkable(...captainSite),false)
  for(const water of [[-16.8,7.5],[-16.8,12],[-23.45,5.3],[-13.6,5.5]]) {
    assert.equal(walkable(...water),false)
    assert.ok(floorAt(...water)<0)
  }
  const route=pathTo(x,z,-23.45,5.3)
  checkRoute([x,z],route,'moored ship')
  assert.ok(route.at(-1)[0]<-19)
})

test('the two fishing piers remain open beyond the natural shoreline', () => {
  for (const end of [[-11,7.9],[-3.72,7.9]]) {
    assert.ok(shore(...end) > 0)
    assert.ok(floorAt(...end) > 0)
    const route = pathTo(...places.plaza.land,...end)
    assert.deepEqual(route.at(-1), end)
    checkRoute(places.plaza.land,route,'pier at ' + end)
  }
})

test('tapping a blocked landmark stops outside its footprint', () => {
  for (const target of [[-4.5,-3.3],mathChest,[14,-6.6],[-12.4,-20.25]]) {
    assert.equal(walkable(...target),false)
    const route=pathTo(...places.plaza.land,...target)
    checkRoute(places.plaza.land,route,'landmark at ' + target)
    const [x,z]=route.at(-1)
    assert.ok(Math.hypot(target[0]-x,target[1]-z) < 4, 'should approach the landmark')
  }
})

test('the expanded pool blocks walking through the water but has a reachable southern edge',()=>{
  for(const point of [[5,-21],[15,-21],[10,-24.9],[10,-17]])assert.equal(walkable(...point),false)
  const route=pathTo(...places.plaza.land,10,-20)
  checkRoute(places.plaza.land,route,'pool edge')
  const [x,z]=route.at(-1)
  assert.equal(x,10)
  assert.ok(z>=-16.36&&z< -15.86)
})

test('the expanded meadow covers at least seven times the original area', () => {
  // Measure the actual rippled coastline, independent of the camera zoom.
  const oldArea = Math.PI * 9.45 * 7.45
  const step = .25
  let grass = 0, accessible = 0
  for (let z = -39; z < 12; z += step) {
    for (let x = -30; x < 30; x += step) {
      if (shore(x,z) < 0) grass++
      if (walkable(x,z)) accessible++
    }
  }
  assert.ok( grass * step**2 >= 7 * oldArea, 'too little land')
  assert.ok( accessible * step**2 >= 7 * oldArea, 'too little accessible ground')
})

test('the fountain blocks the water but permits the walk from prayer to the hidden chest',()=>{
  assert.equal(walkable(...spring),false)
  let start=places.fountain.land
  for(const [j,[x,z]] of trailStops.entries()){
    const end=j===trailStops.length-1?[x+1.59,z+.55]:[x,z]
    const route=pathTo(...start,...end)
    assert.deepEqual(route.at(-1),end)
    checkRoute(start,route,'star butterfly '+j)
    start=end
  }
})

test('the north-east headland is real coast: lawn, continuous sand ring and sea share one shore',()=>{
  // The bank and its front yard sit on the extended lawn (not a raised overlay).
  for(const [x,z] of [[21,.9],[19,3.4],[23.2,1.6],[20.34,3.36],[24.6,1.0]]){
    assert.ok(shore(x,z)<-1,'expected grass at '+[x,z]+' (shore '+shore(x,z).toFixed(2)+')')
    assert.ok(Math.abs(floorAt(x,z))<1e-9,'headland lawn is at the island ground level at '+[x,z])
  }
  // The old rounded shelf geometry is gone: its centre and its former eastern
  // rim (x 26.3, z .6) are now ordinary lawn, with flat wet sand just beyond
  // on the same continuous slope as the rest of the beach.
  assert.ok(shore(21.8,.6)<-2)
  assert.ok(shore(26.3,.6)<-.4,'old shelf east edge is now part of the lawn')
  assert.ok(Math.abs(floorAt(26.3,.6))<1e-9)
  assert.ok(shore(27.4,1.5)>.3&&shore(27.4,1.5)<1,'sand lies beyond the old shelf east edge')
  assert.equal(floorAt(27.4,1.5),-.18)
  assert.ok(walkable(27.4,1.5))
  // A walkable dry-sand ring wraps the whole headland and the shared sea shader
  // reaches water just beyond it. March outwards on rays around the cape.
  for(let d=34;d<=62;d+=2){
    const a=d*Math.PI/180
    let grass=null,sand=null,water=null
    for(let q=.8;q<1.95;q+=.002){
      const x=rx*q*Math.cos(a),z=center+rz*q*Math.sin(a),s=shore(x,z)
      if(grass===null&&s<0)grass=[x,z]
      if(s>.35&&s<.8&&sand===null)sand=[x,z]
      if(s>coastLimit(x,z)+.5&&water===null)water=[x,z]
    }
    assert.ok(grass&&sand&&water,'coastal profile missing at '+d+'°')
    assert.ok(walkable(...sand),'sand ring is walkable at '+d+'° '+sand)
    assert.equal(floorAt(...sand),-.18,'sand shares the island beach level at '+d+'°')
    assert.equal(walkable(...water),false,'sea blocks walking just past the sand at '+d+'° '+water)
  }
  // The extension is real land, not a painted patch: the old sea footprint of
  // the shelf is grass/sand and the lawn reaches well beyond the old 9 × 6.6 box.
  assert.ok(shore(25.8,1.8)<0,'new lawn reaches beyond the old shelf east edge')
  assert.ok(shore(21.8,4.4)<0,'new lawn reaches north of the old shelf')
  assert.ok(shore(22.6,-2.3)<0,'new lawn reaches south of the old shelf')
  // the old shelf's straight/rounded rectangle edges must not survive as walls:
  // neighbouring points inside and outside the old outline are both normal land
  for(const p of [[17.32,.6],[17.28,.6],[26.27,.6],[26.34,.6]])assert.ok(walkable(...p),'no old shelf rim at '+p)
})

test('the star-bank landing, rotated door, map pin and painted road are in sync',()=>{
  assert.ok(places.bank)
  assert.equal(places.bank.name,'星光时间银行')
  assert.equal(places.bank.icon,'bank')
  assert.deepEqual(places.bank.land,starBankLand)
  assert.equal(region(...places.bank.land),'bank')
  assert.ok(walkable(...places.bank.land))
  assert.ok(onBankLawn(...places.bank.land),'landing is on the headland lawn')
  assert.equal(places.bank.land[1],starBank.front,'landing z matches the bank front')
  // the landing is centred on the rotated door and clear of the front steps
  const [lx,lz]=starBankLocal(...places.bank.land)
  assert.ok(Math.abs(lx)<.02,'landing is centred in front of the rotated door')
  assert.ok(lz>2.3&&lz<2.9,'landing sits just beyond the steps: '+lz.toFixed(2))
  assert.ok(!inStarBank(...places.bank.land,.55),'landing keeps .55 clear of the step collision box')
  // the door face is 1.58 along the rotated front normal: slightly left of the
  // root and in front of the front wall, exactly where the atlas hit area goes.
  const doorX=starBank.x+starBankDoor.depth*Math.sin(starBank.yaw)
  const doorZ=starBank.z+starBankDoor.depth*Math.cos(starBank.yaw)
  assert.ok(doorX<starBank.x-.3&&doorZ>starBank.z+1.4,'rotated door face is left/front of the root')
  assert.ok(Math.abs(doorX-starBankLand[0])<.4,'door and landing line up on x: '+doorX.toFixed(2))
  assert.ok(doorZ<starBankLand[1],'landing is in front of the door face')
  // map pin still floats above the headland / bank, not over the old shelf centre
  assert.ok(places.bank.point[0]>starBank.x&&places.bank.point[1]>1,'pin label floats above the cape')
  assert.ok(places.bank.point[2]>starBank.z-1&&places.bank.point[2]<starBank.front+2.5,'pin stays over the bank lawn')
  // every map stop can walk to the bank landing; routes finish in the front yard
  for(const [id,{land}] of destinations){
    if(id==='bank')continue
    const route=pathTo(...land,...places.bank.land)
    assert.deepEqual(route.at(-1),places.bank.land,id+' must reach the bank landing')
    checkRoute(land,route,id+' → bank')
    let yard=false,[px,pz]=land
    for(const [u,v] of route){
      const n=Math.ceil(Math.hypot(u-px,v-pz)/.05)
      for(let j=0;j<=n;j++){
        const x=px+(u-px)*j/n,z=pz+(v-pz)*j/n
        if(Math.hypot(x-places.bank.land[0],z-places.bank.land[1])<1.25)yard=true
      }
      px=u;pz=v
    }
    assert.ok(yard,id+' should finish at the bank front yard')
  }
  // the painted connector is entirely on the new lawn with room for its width,
  // starts at the beach path and ends exactly on the landing
  const samples=starPathSamples(80)
  assert.deepEqual(samples[0],[11.85,2.52])
  assert.deepEqual(samples.at(-1),places.bank.land)
  for(const [x,z] of samples){
    assert.ok(walkable(x,z),'connector path sample blocked at '+[x,z])
    assert.ok(shore(x,z)<-1,'connector centre needs the lawn for its paint edge at '+[x,z]+' (shore '+shore(x,z).toFixed(2)+')')
  }
  assert.equal(region(...samples[0]),'beach')
  assert.equal(region(...samples.at(-1)),'bank')
  assert.ok(samples.some(([x,z])=>x<17.3&&x>14),'connector crosses the old beach stretch on the new lawn')
  assert.ok(samples.some(([x,z])=>x>19&&x<20.5&&z>2.8),'connector reaches the front yard')
})

test('the rotated 4.8 × 2.9 bank keeps clear of the garden and east loop, and the old loop stays open',()=>{
  assert.deepEqual([starBank.w,starBank.d,starBank.roofW,starBank.roofD],[4.8,2.9,5.1,3.2])
  assert.ok(Math.abs(starBank.yaw+15*Math.PI/180)<1e-9,'root is turned -15° around y')
  const c=Math.cos(starBank.yaw),s=Math.sin(starBank.yaw)
  const rectDist=(px,pz,hx,hz)=>{
    const dx=px-starBank.x,dz=pz-starBank.z
    const lx=c*dx-s*dz,lz=s*dx+c*dz
    return Math.hypot(Math.max(Math.abs(lx)-hx,0),Math.max(Math.abs(lz)-hz,0))
  }
  // nearest fixed east-loop centre line (cubic (20,-10)→(20,-5)→(18,-2)→(13,-2))
  let loop=Infinity
  for(let i=0;i<=400;i++){
    const t=i/400,u=1-t
    const x=u*u*u*20+3*u*u*t*20+3*u*t*t*18+t*t*t*13
    const z=u*u*u*-10+3*u*u*t*-5+3*u*t*t*-2+t*t*t*-2
    loop=Math.min(loop,rectDist(x,z,starBank.roofW/2,starBank.roofD/2))
  }
  assert.ok(loop>2.1&&loop<3.2,'clearance to the fixed east loop: '+loop.toFixed(2))
  // nearest garden bed (west of the bank), roof edge to bed edge
  let garden=Infinity
  for(let i=0;i<=400;i++){
    const t=i/400
    for(const [lx,lz] of [[-starBank.roofW/2,-starBank.roofD/2+starBank.roofD*t],[starBank.roofW/2,-starBank.roofD/2+starBank.roofD*t],[-starBank.roofW/2+starBank.roofW*t,-starBank.roofD/2],[-starBank.roofW/2+starBank.roofW*t,starBank.roofD/2]]){
      const px=starBank.x+c*lx+s*lz,pz=starBank.z-s*lx+c*lz
      garden=Math.min(garden,Math.hypot(Math.max(10.75-px,0,px-17.24),Math.max(-8.58-pz,0,pz+4.63)))
    }
  }
  assert.ok(garden>=3.0,'garden clearance too small: '+garden.toFixed(2))
  // the solid footprint follows the -15° turn: root, body interior and front
  // steps are blocked; spots just outside the roof/step rectangle are open.
  for(const p of [[21,.9],[19.2,2.2],[19,-.2],[21.6,2.7],[22.2,2.2],[19.5,.6]]){
    assert.ok(inStarBank(...p),'inside rotated bank footprint: '+p)
    assert.equal(walkable(...p),false,'bank footprint is solid at '+p)
  }
  for(const p of [[20.34,3.36],[24.2,2.8],[18.2,3.9],[22.6,-2.2],[25,1.2]]){
    assert.ok(!inStarBank(...p),'outside rotated bank footprint: '+p)
    assert.ok(walkable(...p),'front/side yard around the bank is walkable at '+p)
  }
  // the front landing is blocked only by the solid steps further back than .55
  assert.ok(!inStarBank(...starBankLand,.55))
  // the old loop where it passes the bank stays walkable (not swallowed by the new lawn)
  for(const [x,z] of [[17.2,-3.05],[16.6,-2.85],[15.6,-2.34],[14.8,-2.15]])assert.ok(walkable(x,z),'old east loop blocked at '+[x,z])
  // the cape lawn is walkable right around the bank, including its east and south side
  for(const p of [[18.4,3.7],[22.4,4],[24.6,1.4],[23.6,3.2],[22.4,-2.4],[24.2,-1.2]])assert.ok(walkable(...p),'headland lawn blocked at '+p)
})
