import * as T from 'three'
import {group} from './shapes.js'
import {createMeadowBunny} from './meadowBunny.js'
import {createHopper} from './meadowMotion.js'

// The first two graze beside the plaza. Leave room at the bridgeheads and
// outside every fairy's door so approaching a rabbit is just a ground tap.
export const warrens=[
  [-4.78,4.42,0],[4.38,4.23,1],
  [-14,-2,2],[14,-2.1,0],[-17.6,11.7,1],[17.9,11.9,2],
  [-8.2,-12.9,0],[9.7,-12.8,1],[3.64,14.4,2]
]
export function meadowWildlife(scene,ground,random=Math.random){
  const field=group(scene)
  field.name='meadow-wildlife'
  const shadows=new T.InstancedMesh(new T.CircleGeometry(1,18),
    new T.MeshBasicMaterial({color:0x295350,transparent:true,opacity:.27,depthWrite:false}),warrens.length)
  shadows.frustumCulled=false
  shadows.instanceMatrix.setUsage(T.DynamicDrawUsage)
  field.add(shadows)
  const stamp=new T.Object3D()
  stamp.rotation.x=-Math.PI/2
  const locals=warrens.map(([x,z,coat],i)=>{
    const motion=createHopper(ground,x,z,random)
    const {root,pose}=createMeadowBunny(coat)
    const size=1.11+(i*7%5)*.026
    root.scale.setScalar(size)
    field.add(root)
    return {root,pose,motion,size}
  })
  return (t,dt,hero,cx,cz,ww,hh)=>{
    shadows.count=0
    for(const [i,{root,pose,motion,size}] of locals.entries()){
      motion.update(dt,hero)
      const {x,z,yaw,phase,lift,activity,alert}=motion
      root.visible=Math.abs(x-cx)<ww/2+1&&Math.abs(z-cz)<hh*.84+3
      if(!root.visible)continue
      root.position.set(x,.082+lift,z)
      root.rotation.y=yaw
      pose(t+i*.93,phase,activity,alert)
      const width=size*(1-.65*lift)
      stamp.scale.set(.332*width,.439*width,1)
      stamp.rotation.z=yaw
      stamp.position.set(x,.094,z+.015)
      stamp.updateMatrix()
      shadows.setMatrixAt(shadows.count++,stamp.matrix)
    }
    shadows.visible=shadows.count>0
    shadows.instanceMatrix.needsUpdate=true
  }
}
