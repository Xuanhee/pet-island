import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {buildTreeFade} from '../src/treeFade.js'
import {buildForest,woodTree} from '../src/forest.js'
import {buildPool} from '../src/pool.js'
import {buildBeach} from '../src/beach.js'
import {buildMermaid} from '../src/mermaid.js'
import {paperCottage,paperSite} from '../src/paperHouse.js'
import {batch} from '../src/shapes.js'
import {places} from '../src/journey.js'

const pos=(x,z,y=0)=>new T.Vector3(x,y,z)
const tick=(step,girl,pet,n=1)=>{
  for(let i=0;i<n;i++)step(.04,Math.sin(.634),Math.cos(.634),girl,pet)
}

test('the workshop reveals a player standing on the garden landing and recovers on approach',()=>{
  const scene=new T.Scene(),roof=batch(paperCottage())
  roof.position.set(paperSite.x,0,paperSite.z)
  roof.rotation.y=paperSite.angle
  roof.userData.occluder='paper'
  scene.add(roof)
  const step=buildTreeFade(scene)
  tick(step,pos(...places.garden.land),null,7)
  assert.ok(step.faded('paper'))
  assert.ok(roof.material.opacity<.25)
  tick(step,pos(...places.paper.land),null,15)
  assert.equal(step.faded('paper'),false)
})

test('a front tree fades gradually for either companion and recovers after both leave',()=>{
  const scene=new T.Scene()
  const geo=new T.SphereGeometry(1.45,14,10),solid=new T.MeshStandardMaterial()
  function tree(x,z){
    const mesh=new T.Mesh(geo,solid)
    mesh.position.set(x,2.08,z)
    mesh.userData.tree=true
    scene.add(mesh)
    return mesh
  }
  const a=tree(0,0),b=tree(4,0),back=tree(0,-5.5),neighbor=tree(8,0)
  const step=buildTreeFade(scene)
  tick(step,pos(0,-2.6),pos(4,-2))
  assert.ok(a.material.opacity<1&&a.material.opacity>.32)
  tick(step,pos(0,-2.6),pos(4,-2),6)
  assert.equal(a.material.opacity,.32)
  assert.equal(b.material.opacity,.32)
  assert.equal(neighbor.material,solid)
  assert.equal(back.material,solid)
  assert.equal(solid.opacity,1)
  assert.equal(solid.transparent,false)
  tick(step,pos(-6,2),pos(0,-2.6),9)
  assert.equal(a.material.opacity,.32)
  assert.equal(b.material,solid)
  tick(step,pos(-6,2),null)
  assert.ok(a.material.opacity>.32&&a.material.opacity<1)
  tick(step,pos(0,2),null,10)
  assert.equal(a.material,solid)
  assert.equal(a.children[0].visible,false)
  tick(step,pos(0,-8.5),pos(4,-2,5),8)
  assert.equal(a.material,solid,'clear vertical gap')
  assert.equal(b.material,solid,'flying above tree')
})

test('animated log tree keeps its remaining dots and drops, palms respect pool coordinates',()=>{
  const scene=new T.Scene(),forest=buildForest(scene)
  buildPool(scene)
  buildBeach(scene)
  const step=buildTreeFade(scene),trees=[]
  scene.traverse(o=>{if(o.userData.tree)trees.push(o)})
  assert.equal(trees.length,11)
  const [x,z]=woodTree
  forest(0,3)
  const maple=trees.find(o=>o.userData.tree==='wood')
  const drops=scene.getObjectByName('log-tree').children.filter(c=>c.isGroup&&c!==maple)
  forest(1,2)
  forest(1.4,2)
  tick(step,pos(x,z-2),null,6)
  assert.equal(step.faded('wood'),true)
  assert.equal(step.faded('library'),false)
  assert.ok(maple.children.every(c=>c.material.opacity===.32))
  assert.equal(maple.children.filter(c=>!c.visible).length,1)
  assert.ok(drops.some(c=>c.visible&&c.children[0].material.opacity===1))
  const palms=trees.filter(o=>o.userData.tree===true&&o.getWorldPosition(new T.Vector3()).x>0)
  assert.equal(palms.length,4)
  for(const palm of palms){
    const p=palm.getWorldPosition(new T.Vector3())
    tick(step,null,pos(p.x,p.z-2),10)
    assert.equal(palm.material.opacity,.32)
    tick(step,null,null,10)
    assert.equal(palm.material.transparent,false)
  }
  assert.equal(step.faded('wood'),false)
})

test('the mermaid and her tail scale around the seat while the reef stays put at night',()=>{
  const scene=new T.Scene(),animate=buildMermaid(scene)
  const [rock,visitor]=scene.children[0].children
  for(const night of [false,true,false]){
    animate(2.3,night)
    assert.equal(visitor.visible,!night)
    assert.deepEqual(visitor.scale.toArray(),[.9,.9,.9])
    assert.ok(Math.abs(visitor.position.y+1.029*visitor.scale.y-1.029)<1e-8)
    assert.deepEqual(rock.scale.toArray(),[1,1,1])
    assert.ok(rock.visible)
  }
})
