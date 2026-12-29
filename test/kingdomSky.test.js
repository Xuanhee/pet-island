import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {kingdomRainbow,rainbowLight} from '../src/kingdomRainbow.js'
import {makeFarWorld} from '../src/farWorld.js'
import {warrens} from '../src/meadowWildlife.js'

test('rainbow has a soft entrance, clear sky, then reappears without flashing',()=>{
  assert.equal(rainbowLight(0),0)
  assert.equal(rainbowLight(4),1)
  assert.equal(rainbowLight(18),0)
  assert.equal(rainbowLight(30),1)
  for(let i=1;i<=1040;i++){
    const t=i/20,p=rainbowLight(t)
    assert.ok(p>=0&&p<=1)
    assert.ok(Math.abs(p-rainbowLight(t-.05))<.03)
  }
})
test('the plaza and the southern arch share the light without obscuring a walker',()=>{
  const scene=new T.Scene(),update=kingdomRainbow(scene)
  const [castle,meadow]=scene.children
  const hero={x:0,z:3.216}
  const draw=t=>update(200+t,.06,hero,null,hero.x,hero.z-5.93,25,17.59)
  draw(0)
  assert.ok(!castle.visible&&!meadow.visible)
  draw(4)
  assert.ok(castle.visible&&!meadow.visible)
  const arc=castle.getObjectByName('spectrum')
  assert.ok(arc.material.opacity>.8&&arc.material.transparent&&arc.material.depthTest&&!arc.material.depthWrite)
  const c=arc.geometry.getAttribute('color')
  const colors=new Set()
  for(let j=0;j<c.count;j++)if(c.getW(j)>.95)colors.add([c.getX(j),c.getY(j),c.getZ(j)].join())
  assert.equal(colors.size,7)
  hero.z=17
  for(let i=0;i<22;i++)draw(5+i*.06)
  assert.ok(!castle.visible&&meadow.visible)
  const mat=meadow.getObjectByName('spectrum').material
  assert.ok(mat.opacity>.8)
  hero.z=13
  for(let i=0;i<22;i++)draw(7+i*.06)
  assert.ok(mat.opacity<.15)
  draw(20)
  assert.ok(!castle.visible&&!meadow.visible)
})

test('walking toward the plaza rabbit makes it escape, without starting a task',()=>{
  const triggered=[]
  const world=makeFarWorld('kingdom',n=>triggered.push(n),null,'none',{onFairy:i=>triggered.push(i)})
  let scene,camera,time=0
  const draw=()=>world.draw({render(s,c){scene=s;camera=c}},time+=.045,1180,820)
  for(let j=0;j<16;j++)draw()
  const rabbits=scene.getObjectByName('meadow-wildlife').children.filter(c=>c.name==='meadow-bunny')
  assert.equal(rabbits.length,warrens.length)
  const [bunny]=rabbits
  const origin=bunny.position.clone()
  camera.updateMatrixWorld()
  const point=origin.clone().project(camera)
  assert.ok(world.walk(590*(1+point.x),410*(1-point.y)))
  let height=0
  for(let j=0;j<33;j++){
    draw()
    height=Math.max(height,bunny.position.y)
  }
  assert.ok(height>.35)
  assert.ok(origin.distanceTo(bunny.position)>4.6)
  assert.deepEqual(triggered,[])
  assert.equal(world.pat(),false)
  const released=[]
  for(const o of [bunny.children[0],scene.getObjectByName('spectrum')]){
    o.geometry.addEventListener('dispose',()=>released.push('geometry'))
    o.material.addEventListener('dispose',()=>released.push('material'))
  }
  world.dispose()
  assert.equal(released.length,4)
  const outside=makeFarWorld('outside',null,null)
  outside.draw({render(s){
    assert.ok(!s.getObjectByName('meadow-bunny'))
    assert.ok(!s.getObjectByName('kingdom-rainbow'))
  }},0,768,1024)
  outside.dispose()
})
