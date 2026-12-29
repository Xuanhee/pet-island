import test from 'node:test'
import assert from 'node:assert/strict'
import {randomSequence} from '../src/shapes.js'
import {terrain} from '../src/farWorld.js'
import {court,deckHeight,riverZ,span} from '../src/realm.js'
import {warrens} from '../src/meadowWildlife.js'
import {createHopper} from '../src/meadowMotion.js'

const ground=terrain(true)
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const far={x:31,z:24}
function dry(rabbit,bank){
  const {x,z,lift,phase,activity,alert,yaw}=rabbit
  assert.ok(ground.open(x,z))
  assert.ok((z-riverZ(x))*bank>span)
  assert.equal(deckHeight(x,z),0)
  assert.ok(court.every(f=>distance(f,rabbit)>1.17))
  assert.ok(Number.isFinite(yaw)&&lift>=0&&lift<=.361)
  assert.ok([phase,activity,alert].every(n=>n>=0&&n<=1))
}

test('wild rabbits first sit facing the plaza, then browse in short hopping bursts',()=>{
  const hero={x:-.254,z:3.216}
  for(const [x,z] of warrens){
    const rabbit=createHopper(ground,x,z,randomSequence(42))
    assert.ok(Math.cos(rabbit.yaw)>0)
    for(let i=0;i<32;i++)rabbit.update(.05,hero)
    assert.equal(distance({x,z},rabbit),0)
    let peaks=0,pauses=0
    for(let i=0;i<500;i++){
      rabbit.update(.05,hero)
      dry(rabbit,Math.sign(z-riverZ(x)))
      assert.ok(distance({x,z},rabbit)<3.4)
      if(rabbit.lift>.19)peaks++
      if(rabbit.activity<.02)pauses++
    }
    assert.ok(peaks>5&&pauses>20)
  }
})
test('a visitor interrupts rest immediately, including a visitor standing on the same spot',()=>{
  for(const [x,z] of warrens){
    const rabbit=createHopper(ground,x,z,randomSequence(1))
    rabbit.update(.04,{x:x+3.5,z})
    assert.equal(rabbit.lift,0)
    const hero={x:x+3.3,z}
    rabbit.update(.04,hero)
    assert.ok(rabbit.lift>0&&rabbit.alert>.3)
    for(let i=0;i<32;i++)rabbit.update(.04,hero)
    assert.ok(distance(hero,rabbit)>5)
    const overlap={x:rabbit.x,z:rabbit.z}
    for(let i=0;i<36;i++)rabbit.update(.04,overlap)
    assert.ok(distance(overlap,rabbit)>3.4)
  }
})
test('rabbits dodge repeated pursuit without cutting through scenery and find their way home',()=>{
  for(const [x,z] of warrens)for(let k=0;k<4;k++){
    const rabbit=createHopper(ground,x,z,randomSequence(k*124123))
    const hero={x:x+2*Math.sin(k),z:z+2*Math.cos(k)}
    const bank=Math.sign(z-riverZ(x))
    let travelled=0
    for(let i=0;i<480;i++){
      if(i>15){
        const step=Math.min(1,7.6*.044/distance(hero,rabbit))
        hero.x+=(rabbit.x-hero.x)*step
        hero.z+=(rabbit.z-hero.z)*step
      }
      const previous={x:rabbit.x,z:rabbit.z}
      rabbit.update(.044,hero)
      dry(rabbit,bank)
      assert.ok(ground.clear(previous,rabbit))
      const delta=distance(rabbit,previous)
      assert.ok(delta<.41)
      travelled+=delta
    }
    assert.ok(travelled>40)
    for(let i=0;i<1250;i++)rabbit.update(.08,far)
    assert.ok(distance(rabbit,{x,z})<3.4)
    assert.ok(rabbit.alert<.01)
  }
})
