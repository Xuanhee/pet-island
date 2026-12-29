import test from 'node:test'
import assert from 'node:assert/strict'
import {makeFarWorld,terrain} from '../src/farWorld.js'
import {gardenGuide} from '../src/gardenRoutes.js'
import {makeStarPalace} from '../src/starPalace.js'
import {realm,court,royalRoads,porch,bridges,deckHeight,span,inStream,riverZ} from '../src/realm.js'
import {rx,rz} from '../src/terrain.js'

const renderer={render(){}}
test('every road clears the scenery and all pairs of hosts have a guided route',()=>{
  const land=terrain(true),guide=gardenGuide(land)
  for(const road of royalRoads)for(const [x,z] of road)assert.ok(land.open(x,z),[x,z].join(','))
  const hosts=porch.map(([x,z])=>({x,z}))
  for(const from of hosts)for(const to of hosts){
    const steps=guide(from,to)
    assert.deepEqual(steps?.at(-1),to)
    let last=from
    for(const p of steps){
      assert.ok(land.clear(last,p))
      last=p
    }
  }
})

test('the stream can be crossed on all five arched bridges, including the pet path',()=>{
  const land=terrain(true)
  assert.equal(bridges.length,5)
  for(const {x,z} of bridges){
    assert.ok(deckHeight(x,z)>.4)
    assert.ok(deckHeight(x,z+span)<.0001)
    for(const dx of [-.84,0,.84]){
      assert.ok(land.clear({x:x+dx,z:z-span},{x:x+dx,z:z+span}))
    }
    const off=x+2.23
    assert.ok(inStream(off,riverZ(off)))
    assert.ok(!land.open(off,riverZ(off)))
    assert.ok(!land.clear({x:off,z:-4},{x:off,z:15}))
  }
})

test('the player and the dog go over the bridge together and step back onto land',()=>{
  const world=makeFarWorld('kingdom',null,'dog')
  const saw=new Set()
  let t=0
  const sample={render(scene){
    // The two horizontal circles are attached to the walkers as ground shadows.
    const shadows=scene.children.filter(o=>o.geometry?.type==='CircleGeometry'&&o.material.transparent)
    assert.equal(shadows.length,2)
    shadows.forEach(({position:{x,y,z}},i)=>{
      assert.ok(!inStream(x,z))
      assert.ok(Math.abs(y-.097-deckHeight(x,z))<.0001)
      if(y>.48)saw.add(i)
    })
  }}
  world.visit(6)
  for(let j=0;j<113;j++)world.draw(sample,t+=.057,1180,820)
  assert.equal(saw.size,2)
  world.dispose()
})
function clock(scene){
  let t=0
  return (frames,w=1024,h=768)=>{
    for(let f=0;f<frames;f++)scene.draw(renderer,t+=.078,w,h)
  }
}

test('each fairy and the queen can be reached in one continuous walk without a pet',()=>{
  assert.ok(realm.walkX>rx&&realm.walkZ>rz)
  assert.equal(court.length,8)
  assert.equal(new Set(court.map(f=>f.name)).size,8)
  assert.ok(court[3].line.includes('绿树叶的姐姐'))
  const met=[]
  const scene=makeFarWorld('kingdom',null,null,'none',{onFairy:i=>met.push(i)})
  const step=clock(scene)
  for(let j=0;j<8;j++){
    assert.ok(scene.visit(j))
    step(130)
    assert.deepEqual(met,Array.from({length:j+1},(_,k)=>k))
  }
  assert.ok(scene.visit(6))
  scene.cancel()
  step(90)
  assert.equal(met.length,8)
  assert.equal(scene.pat(),false)
  scene.dispose()
})

test('the kingdom resumes individual stars and the other island keeps all three',()=>{
  for(const [kind,mask,count] of [['kingdom',2,2],['outside',0,3]]){
    const found=[]
    const scene=makeFarWorld(kind,(n,i)=>found.push([n,i]),'unicorn','cape',{mask})
    const step=clock(scene)
    step(3)
    assert.ok(scene.pat())
    for(let j=0;j<3;j++){
      if(!scene.findStar())break
      step(180,768,1024)
    }
    assert.equal(found.length,count)
    assert.equal(new Set(found.map(([,i])=>i)).size,count)
    assert.equal(found.at(-1)[0],3)
    assert.ok(!scene.findStar())
    scene.dispose()
  }
})

test('flower taps stay aligned on rotation, and a change of destination cancels a prompt',()=>{
  const requests=[]
  const palace=makeStarPalace('unicorn','none',0,i=>requests.push(i))
  const step=clock(palace)
  for(const [w,h] of [[1180,820],[768,1024]]){
    step(1,w,h)
    const u=Math.min(w/11.75,h/9.16)
    palace.visit(2)
    palace.walk(w/2,h/2+u*2)
    step(32,w,h)
    for(const dx of [-3.94,0,3.94]){
      assert.ok(palace.walk(w/2+dx*u,h/2-1.13*u))
      step(40,w,h)
    }
    palace.setMask(7)
  }
  assert.deepEqual(requests,[0,1,2,0,1,2])
  palace.dispose()
})
