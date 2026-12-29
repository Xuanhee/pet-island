import * as T from 'three'

// The island has an orthographic camera which tilts around X. Test tree
// vertices against two discs in its image plane (head and body). The depth
// check keeps branches behind the actor solid. Only nearby trees get scanned.
const vertex=new T.Vector3()
function overlaps(entry,pos,isPet,sin,cos){
  if(!pos)return false
  const {min,max}=entry.box
  if(pos.x<min.x-1||pos.x>max.x+1||pos.z>max.z+.1||
    (min.z-pos.z)*sin>(max.y-pos.y)*cos+.25)return false
  const head=isPet?1.07:1.67,body=.54
  const pad=entry.blocked?.09:0
  const wide=(isPet?.72:.77)+pad,low=(isPet?.54:.48)+pad
  entry.root.updateWorldMatrix(true,true)
  for(const {mesh} of entry.parts){
    if(!mesh.visible)continue
    const points=mesh.geometry.attributes.position
    for(let i=0;i<points.count;i++){
      vertex.fromBufferAttribute(points,i).applyMatrix4(mesh.matrixWorld)
      const dx=vertex.x-pos.x
      if(Math.abs(dx)>wide)continue
      const dy=vertex.y-pos.y,dz=vertex.z-pos.z
      const y=dy*cos-dz*sin,depth=dy*sin+dz*cos
      if(depth>head*sin+.15&&dx*dx+(y-head*cos)**2<wide*wide)return true
      if(depth>body*sin+.13&&dx*dx+(y-body*cos)**2<low*low)return true
    }
  }
  return false
}

// Draw the nearest tree surface just once, even through many overlapping
// leaf clusters. Reuse the geometry and keep shared opaque materials intact.
function fadePart(part,alpha,depthMaterial){
  const {mesh,solid,order}=part
  if(alpha===1){
    mesh.material=solid
    mesh.renderOrder=order
    if(part.depth)part.depth.visible=false
    return
  }
  if(!part.depth){
    const depth=new T.Mesh(mesh.geometry,depthMaterial)
    depth.renderOrder=.25
    depth.raycast=()=>{}
    mesh.add(depth)
    part.depth=depth
    part.translucent=solid.clone()
    part.translucent.transparent=true
    part.translucent.depthWrite=false
  }
  part.depth.visible=true
  mesh.renderOrder=.5
  mesh.material=part.translucent
  mesh.material.opacity=alpha
}

export function buildTreeFade(scene){
  const trees=[]
  const depth=new T.MeshBasicMaterial({transparent:true,colorWrite:false,depthWrite:true})
  scene.traverse(root=>{
    if(!root.userData.tree&&!root.userData.occluder)return
    const parts=[]
    root.traverse(mesh=>{
      if(mesh.isMesh&&!mesh.material.transparent)parts.push({mesh,solid:mesh.material,order:mesh.renderOrder})
    })
    root.updateWorldMatrix(true,true)
    const box=new T.Box3().setFromObject(root)
    trees.push({root,parts,box,alpha:1,blocked:false})
  })
  function update(dt,sin,cos,girl,pet){
    for(const tree of trees){
      tree.blocked=overlaps(tree,girl,false,sin,cos)||overlaps(tree,pet,true,sin,cos)
      const minimum=tree.root.userData.occluder ? .18 : .32
      const alpha=tree.blocked?Math.max(minimum,tree.alpha-dt*5):Math.min(1,tree.alpha+dt*2.5)
      if(tree.alpha===alpha)continue
      tree.alpha=alpha
      for(const part of tree.parts)fadePart(part,alpha,depth)
    }
  }
  update.faded=id=>trees.some(tree=>(tree.root.userData.tree||tree.root.userData.occluder)===id&&tree.alpha<1)
  return update
}
