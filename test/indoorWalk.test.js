import test from 'node:test'
import assert from 'node:assert/strict'
import {indoorFloor,indoorPath,createIndoorWalk,floorPoint,roomTilt} from '../src/indoorWalk.js'
import {girlSpot,petSpots} from '../src/cottage.js'
import {guestSpot,palSpot} from '../src/petstore.js'
import {librarySpots} from '../src/library.js'
import {bankSpots} from '../src/starBankInterior.js'

const rooms=[
  ['home',girlSpot,petSpots,[-2.38,-1.7],[4.66,-2.3]],
  ['store',guestSpot,[palSpot],[-5.22,-1.25],[5.22,-1.25]],
  ['library',librarySpots.girl,[librarySpots.pet],[-5,-1.22],[5.5,4.05]],
  ['bank',bankSpots.girl,[bankSpots.pet],bankSpots.left,bankSpots.right]
]
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
function seeded(){
  let seed=17
  return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
}

test('room touch projection is reversible on landscape and portrait tablets',()=>{
  for(const [w,h] of [[1366,768],[1024,768],[768,1024],[384,790]]){
    const u=Math.min(w/17.4,h/11.6)
    assert.equal(floorPoint(w/2,0,w,h),null)
    assert.equal(floorPoint(w/2,h,w,h),null)
    for(const [,spot,pets,left,right] of rooms)for(const [x,z] of [spot,...pets,left,right]){
      const p=floorPoint(w/2+x*u,h/2+(z*Math.sin(roomTilt)+1.55*Math.cos(roomTilt))*u,w,h)
      assert.ok(distance(p,{x,z})<1e-8)
    }
  }
})

test('floor excludes solid furniture, the cashier, the elf, stairs and walls',()=>{
  for(const [room,points] of Object.entries({
    home:[[-5.76,-2.7],[-3,-3.81],[.93,-1.8],[-.69,-1.73],[-5.8,1.9],[5,-4],[6.7,.62],[5.83,3.07],[3.9,2.55]],
    store:[[0,-.47],[0,-1.8],[5.53,1.72],[-5.53,1.72],[5.4,-3.82]],
    library:[[-5,1.67],[-4.55,3.5],[-2.7,-3.45],librarySpots.elf,[5.13,1.14],[3.1,1.52]],
    bank:[[1.25,.5],bankSpots.owl,bankSpots.tasks,bankSpots.achievements,[0,0],[0,.5],[2.2,-1.55],[-4.9,-2.2],[5.5,-2]]
  })){
    for(const point of [...points,[0,5],[0,-5],[8,0],[-8,0]])assert.equal(indoorFloor(room,...point),false)
  }
})

test('the full-length star bank counter seals the staff side: only the customer floor is walkable',()=>{
  for(const p of [bankSpots.girl,bankSpots.pet,bankSpots.left,bankSpots.right,[.15,2.5],[.15,2.2],[-3.3,2.0],[3.3,2.0],[0,3],[-5.5,1.0],[5.5,1.0],[-5.5,3.8],[5.5,3.8]]){
    assert.ok(indoorFloor('bank',...p),'walkable customer point '+p)
  }
  // the full-length counter, its two countertop stands, the owl, the pendulum
  // clock and the whole archive side behind it are solid / unreachable.
  for(const p of [bankSpots.owl,bankSpots.tasks,bankSpots.achievements,[2.2,-1.55],[0,-1],[0,0],[0,.5],[-3.3,-1.2],[4.4,-1.2],[-5.5,-2],[5.5,-2],[-3.3,.4],[3.3,.4],[0,.8],[-6.1,.6],[6.1,.6],[0,4.05]]){
    assert.equal(indoorFloor('bank',...p),false,'sealed bank point '+p)
  }
  // no wrap-around gap: at every x the counter body is solid and the whole
  // area behind it is unreachable (the old left/right wings are gone)
  for(let x=-5.6;x<=5.6;x+=.4){
    assert.equal(indoorFloor('bank',x,.5),false,'counter body is solid at x='+x.toFixed(1))
    assert.equal(indoorFloor('bank',x,-1.5),false,'staff side behind the counter is sealed at x='+x.toFixed(1))
    assert.ok(indoorFloor('bank',x,2.6),'customer floor is open at x='+x.toFixed(1))
  }
  // every customer goal is reachable, and every route stays on the customer floor
  for(const from of [bankSpots.girl,[.15,2.2],[-3.35,2.55],[4.25,2.6]]){
    for(const to of [[.15,2.2],bankSpots.left,bankSpots.right,bankSpots.girl]){
      const path=indoorPath('bank',{x:from[0],z:from[1]},{x:to[0],z:to[1]})
      assert.ok(path.length,'no bank route from '+from+' to '+to)
      let a={x:from[0],z:from[1]}
      for(const b of path){
        for(let k=0;k<50;k++)assert.ok(indoorFloor('bank',a.x+(b.x-a.x)*k/50,a.z+(b.z-a.z)*k/50),'route stays on the customer floor')
        a=b
      }
      assert.deepEqual([a.x,a.z],to)
    }
  }
})

test('the companion follows through the bank and settles beside the girl',()=>{
  const sim=createIndoorWalk('bank',bankSpots.girl,seeded())
  sim.sync(['dog'],[bankSpots.pet])
  const pet=sim.pets.get('dog')
  for(const goal of [bankSpots.left,bankSpots.right,bankSpots.girl]){
    assert.ok(sim.walk(...goal))
    for(let i=0;i<200;i++){
      sim.update(.04)
      assert.ok(indoorFloor('bank',sim.girl.x,sim.girl.z))
      assert.ok(indoorFloor('bank',pet.x,pet.z))
    }
    assert.equal(pet.moving,false)
    assert.ok(distance(sim.girl,pet)>1.05&&distance(sim.girl,pet)<2.2,'pet rests by the girl at '+goal)
  }
})

for(const [room,start,spots,left,right] of rooms){
  test(room+' paths turn around furniture and every point stays on the floor',()=>{
    for(const spot of [start,...spots,left,right])assert.ok(indoorFloor(room,...spot))
    const random=seeded()
    let from={x:left[0],z:left[1]}
    for(let i=0;i<300;i++){
      const goal=i?{x:random()*16-8,z:random()*10-5}:{x:right[0],z:right[1]}
      const steps=indoorPath(room,from,goal)
      assert.ok(steps.length>0)
      if(!i&&room!=='bank')assert.ok(steps.length>1)   // the bank customer floor is one open strip: left→right is a straight walk
      if(indoorFloor(room,goal.x,goal.z))assert.deepEqual(steps.at(-1),goal)
      for(const next of steps){
        for(let k=0;k<60;k++){
          assert.ok(indoorFloor(room,from.x+(next.x-from.x)*k/60,from.z+(next.z-from.z)*k/60))
        }
        from=next
      }
    }
  })
}

test('five residents explore independently, keep their progress across menus and avoid each other',()=>{
  const ids=['dog','cat','fox','penguin','parrot']
  const sim=createIndoorWalk('home',girlSpot,seeded())
  sim.sync(ids,petSpots)
  const pets=[...sim.pets.values()],travel=pets.map(()=>0)
  for(let i=0;i<3600;i++){
    if(i===105)sim.sync([...ids].reverse(),petSpots)
    const old=pets.map(p=>({x:p.x,z:p.z}))
    sim.update(1/30)
    for(const [j,pet] of pets.entries()){
      assert.equal(pet,sim.pets.get(ids[j]))
      assert.ok(indoorFloor('home',pet.x,pet.z))
      const step=distance(pet,old[j])
      assert.ok(step<=2.75/30+1e-8)
      travel[j]+=step
      for(const other of pets.slice(j+1))assert.ok(distance(pet,other)>.95)
    }
  }
  assert.ok(travel.every(d=>d>5))
  assert.deepEqual([sim.girl.x,sim.girl.z],girlSpot)
  sim.sync(['dog'],petSpots)
  assert.equal(sim.pets.size,1)
  assert.equal(sim.pets.get('dog'),pets[0])
})

for(const [room,start,spots,left,right] of rooms.slice(1)){
  test(room+' companion follows new directions around corners, then rests beside the girl',()=>{
    const sim=createIndoorWalk(room,start,seeded())
    sim.sync(['dog'],spots)
    const pet=sim.pets.get('dog')
    for(let i=0;i<250;i++)sim.update(.04)
    assert.deepEqual([pet.x,pet.z],spots[0])
    for(const destination of [left,right,start]){
      sim.walk(0,3)
      sim.update(.045)
      sim.walk(...destination)
      for(let i=0;i<180;i++){
        const before={x:pet.x,z:pet.z}
        sim.update(.04)
        for(const body of [sim.girl,pet])assert.ok(indoorFloor(room,body.x,body.z))
        assert.ok(distance(before,pet)<=4.11*.04+1e-8)
      }
      assert.deepEqual([sim.girl.x,sim.girl.z],destination)
      assert.equal(pet.moving,false)
      assert.ok(distance(sim.girl,pet)>1.09&&distance(sim.girl,pet)<2.15)
    }
  })
}
