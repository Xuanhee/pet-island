import test from 'node:test'
import assert from 'node:assert/strict'
import {stepper,sandAt,snowAt} from '../src/footprints.js'
import {animals} from '../src/game.js'
import {pathTo,trees,walkable} from '../src/journey.js'

test('sand excludes the water, grass, bridge, shipyard and both fishing piers',()=>{
  assert.ok(sandAt(11,8)&&sandAt(17,7)&&sandAt(0,6))
  for(const [x,z] of [[10,13],[13,0],[-2,2],[-27,-14.95],[-16.8,2],[-11,4],[-3.5,6.25]]){
    assert.equal(sandAt(x,z),false,[x,z].join(','))
  }
  const trail=[]
  const walk=stepper((...args)=>trail.push(args))
  walk('player',-4,1,3,1)
  walk('dog',-11,2.4,-11,7.3)
  walk('dog',8,15,14,15)
  assert.equal(trail.length,0)
  walk('player',10,3,10,14)
  assert.ok(trail.length>4)
  for(const [,x,z] of trail)assert.ok(sandAt(x,z)&&z>4&&z<12)
})

test('shoes and all seven pets leave alternating imprints aligned to the walk, never while still',()=>{
  for(const id of ['player',...Object.keys(animals)]){
    const trail=[]
    const walk=stepper((...args)=>trail.push(args))
    walk(id,10,8,10,8)
    assert.equal(trail.length,0)
    walk(id,10,8,17,8)
    assert.ok(trail.length>=8)
    for(const [i,[who,x,z,dx,dz,side,size]] of trail.entries()){
      assert.equal(id,who)
      assert.ok(x>=10&&x<=17&&side*(z-8)<0)
      assert.equal(side,i%2?-1:1)
      assert.equal(dx,1);assert.equal(dz,0)
      assert.ok(size>0&&size<.6)
    }
    const n=trail.length
    walk(id,17,8,17,8)
    assert.equal(trail.length,n)
    walk(id,17,8,16,8)
    assert.equal(trail.at(-1)[3],-1)
  }
})

test('frame rate and pauses between steps do not affect spacing',()=>{
  function trail(n){
    const out=[],walk=stepper((id,x,z)=>out.push([x.toFixed(4),z.toFixed(4)]))
    for(let j=0;j<n;j++)walk('dog',10+7*j/n,8,10+7*(j+1)/n,8)
    return out
  }
  assert.deepEqual(trail(7),trail(225))
})

test('winter snow takes prints inland while the surf line keeps sand prints',()=>{
  const ground=(x,z)=>sandAt(x,z)?'sand':snowAt(x,z)?'snow':null
  assert.ok(snowAt(-8,-12)&&snowAt(-4,1))
  // Decks stay bare boards and the beach stays dry sand.
  assert.ok(!snowAt(-11,4)&&!snowAt(-3.5,6.25)&&!snowAt(11,8))
  const trail=[]
  const walk=stepper((...args)=>trail.push(args),ground)
  walk('player',-8,-12,-2,-12)
  assert.ok(trail.length>4)
  for(const mark of trail)assert.equal(mark[7],'snow')
  trail.length=0
  walk('fox',10,6,10,11)
  assert.ok(trail.length>2)
  for(const mark of trail)assert.equal(mark[7],'sand')
})

test('without a winter theme the inland turf keeps no prints at all',()=>{
  const trail=[]
  const walk=stepper((...args)=>trail.push(args))
  walk('player',-8,-12,-2,-12)
  assert.equal(trail.length,0)
  walk('player',10,6,10,11)
  assert.ok(trail.length>2)
})

test('the orange tree and solid trunk sit on the grass beside the west road',()=>{
  const from=[-19.13,-10.6],to=[-17.3,-4.4]
  assert.ok(trees.some(([x,z])=>x< -20&&z> -7&&z< -5))
  assert.ok(walkable(-18.1,-7.26))
  assert.deepEqual(pathTo(...from,...to),[to])
  for(let j=0;j<=100;j++){
    const u=j/100,v=1-u
    const x=-16.73*v**3-3*17.5*u*v*v-3*20*u*u*v-19.6*u**3
    const z=-2.01*v**3-3*9*u*v*v-3*10*u*u*v-15*u**3
    assert.ok(walkable(x,z),'blocked road at '+[x,z])
  }
})
