import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Box3} from 'three'
import {createPet} from '../src/characters.js'
import {gear} from '../src/game.js'
import {icon} from '../src/icons.js'

test('the unicorn trots, jumps and lands in every outfit without changing its world pose',()=>{
  for(const outfit of ['none',...gear]){
    const pet=createPet('unicorn',outfit)
    pet.rotation.y=.41
    pet.position.set(2,0,-4)
    pet.updateMatrix()
    const placement=pet.matrix.clone()
    const pose=(t,walk,happy,progress)=>{
      pet.userData.update(t,walk,happy,progress)
      const bounds=new Box3().setFromObject(pet,true)
      assert(pet.matrix.equals(placement),outfit)
      assert(bounds.min.y>-.01&&bounds.max.y<2.1,outfit)
      return bounds
    }
    const standing=pose(0,false,false)
    assert(Math.abs(standing.min.y)<.005&&standing.max.y>1.45,outfit)
    for(let i=0;i<10;i++)assert(pose(i*.05,true,false).min.y<.04,outfit)
    assert(pose(.16,false,true).min.y>.09,outfit)
    for(const indoors of [true,false]){
      assert(pose(1.3,false,indoors,.5).min.y>.3,outfit)
      assert(pose(0,false,false,1).equals(standing),outfit)
    }
  }
})

test('kingdom icons have their own artwork and local gradient references',()=>{
  const ids=new Set()
  for(const name of ['unicorn','queen','relic','unicornCan','unicorn']){
    const svg=icon(name)
    assert(svg.includes('class="icon i-'+name+'"'))
    assert(!svg.includes('@'))
    const local=new Set()
    for(const [,id] of svg.matchAll(/id="([^"]+)"/g)){
      assert(!ids.has(id))
      local.add(id)
      ids.add(id)
    }
    assert(local.size>0)
    for(const [,ref] of svg.matchAll(/url\(#([^)]+)\)/g))assert(local.has(ref))
  }
})
