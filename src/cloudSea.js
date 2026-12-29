import * as T from 'three'
import {ball,batch,cyl,group,mesh,randomSequence,TAU} from './shapes.js'
import {realm} from './realm.js'

const pitch=.64,up=Math.sin(pitch)
const vanilla=0xfff3da,honey=0xffd26c,blossom=0xffa7cb,lilac=0xbb98fc,mint=0x8ff2df

// Bake a pearl-coloured rim and the soft blue shade beneath the clouds.
// The distant scenery keeps its colours even beyond the village fog.
function painted(root){
  const model=batch(root)
  const {color,normal}=model.geometry.attributes
  const shade=new T.Color(0x9d88dd),light=new T.Color(0xfff4e2),tint=new T.Color()
  for(let i=0;i<color.count;i++){
    const sun=normal.getY(i)*.82-normal.getX(i)*.47+normal.getZ(i)*.31
    tint.fromBufferAttribute(color,i)
    tint.lerp(shade,Math.max(0,.24-.37*sun))
    tint.lerp(light,.3*Math.max(0,sun)**2)
    color.setXYZ(i,tint.r,tint.g,tint.b)
  }
  model.geometry.deleteAttribute('normal')
  model.material.dispose()
  model.material=new T.MeshBasicMaterial({vertexColors:true,fog:false})
  model.castShadow=model.receiveShadow=false
  return model
}

function dawn(parent){
  const sky=new T.PlaneGeometry(1,1,24,16),p=sky.attributes.position
  const violet=new T.Color(0x8c81df),blue=new T.Color(0x83c8ff),pink=new T.Color(0xffbedb)
  const colors=[],tint=new T.Color()
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i)+.5+.072*Math.sin(8*x)
    tint.copy(blue).lerp(violet,T.MathUtils.smoothstep(y,.35,1))
    tint.lerp(pink,.85*(1-T.MathUtils.smoothstep(y,0,.58)))
    colors.push(tint.r,tint.g,tint.b)
  }
  sky.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  const skybox=mesh(parent,sky,new T.MeshBasicMaterial({vertexColors:true,fog:false}),0,0,-60)
  skybox.renderOrder=5
  return skybox
}

function cloud(back){
  const puff=group()
  const top=back?0xf4dbff:0xfffafa,base=back?0xd2c4fa:0xe8e1ff
  ball(puff,base,0,-.28,0,2.7,.59,.83,10)
  ball(puff,top,-.42,.35,0,1.17,1.26,1,10)
  ball(puff,base,.84,.22,-.15,1,.91,.95,9)
  ball(puff,top,-1.58,.02,.03,.87,.73,.82,9)
  ball(puff,top,1.69,-.03,.11,.72,.62,.77,9)
  ball(puff,top,.21,-.02,.51,.84,.63,.7,9)
  return puff
}

// Reuse one puff on a whole bank. Only send visible copies to the GPU.
function cloudBank(parent,rng,back){
  const puff=painted(cloud(back)),n=back?28:24
  const layer=new T.InstancedMesh(puff.geometry,puff.material,n)
  const puffs=[]
  for(let i=0;i<n;i++){
    const a=TAU*(i+(back?0:.47))/n
    const x=(back?28+rng()*6:35+rng()*3)*Math.sin(a)
    const y=(back?16+rng()*3:17.2+rng()*1.7)*Math.cos(a)
    const s=back?.84+rng()*.91:.62+rng()*.71
    puffs.push({x,y,s,matrix:new T.Matrix4().makeScale(s,s,s).setPosition(x,y,0)})
  }
  layer.instanceMatrix.setUsage(T.DynamicDrawUsage)
  layer.frustumCulled=false
  parent.add(layer)
  return (dx,dy,ww,hh)=>{
    layer.position.set(dx,dy,back?-45:-29)
    layer.count=0
    for(const {x,y,s,matrix} of puffs){
      if(Math.abs(x+dx)>ww/2+2.7*s||Math.abs(y+dy)>hh/2+1.65*s)continue
      layer.setMatrixAt(layer.count++,matrix)
    }
    layer.visible=layer.count>0
    layer.instanceMatrix.needsUpdate=true
  }
}

function tower(root,roof){
  cyl(root,vanilla,0,.83,0,.49,.6,1.7,12)
  cyl(root,honey,0,1.65,0,.71,.67,.14,12)
  cyl(root,roof,0,2.37,0,.04,.79,1.38,12)
  ball(root,honey,0,3.1,0,.14)
  for(const a of [-.66,.66]){
    const ledge=group(root)
    ledge.rotation.y=a
    ball(ledge,0x8566c9,0,.93,.54,.17,.34,.055,8)
    ball(ledge,honey,0,.94,.575,.115,.25,.048,8)
  }
}

function garden(root,x,y,s,k){
  const g=group(root,x,y)
  g.rotation.x=pitch
  g.scale.setScalar(s)
  const fruit=[blossom,lilac,mint][k%3]
  cyl(g,0x9282ce,0,-.87,0,1.53,.25,1.49,8)
  ball(g,0xbca5ed,0,-.27,0,1.8,.55,1.41,10)
  ball(g,mint,0,0,0,1.75,.39,1.37,10)
  const crystal=new T.OctahedronGeometry(.32)
  for(const side of [-1,1]){
    const gem=mesh(g,crystal,side>0?mint:blossom,side*.82,-1.14,.27)
    gem.scale.y=side>0?1.65:2.2
    for(let j=0;j<3;j++){
      ball(g,j%2?vanilla:fruit,side*(.31+j*.4),.34,1.16-.19*j,.19,.22,.18,6)
    }
  }
  if(k%2===0)tower(group(g,.29,.21,-.14),fruit)
  const tree=group(g,k%2?-.23:-.93,.16,-.18)
  tree.scale.setScalar(k%2?1.21:.68)
  cyl(tree,0xab79a3,0,.73,0,.11,.2,1.37,7)
  for(let j=-1;j<=1;j++){
    ball(tree,j===1?blossom:fruit,j*.51,1.85-.49*j*j,0,.66,.75,.66,9)
    ball(tree,vanilla,j*.46,2.14-.49*j*j,.54,.092,.092,.092,6)
  }
  mesh(g,crystal,honey,0,-1.87,0).scale.set(.71,1.38,.71)
}

function glints(parent,rng){
  const shape=new T.Shape()
  shape.moveTo(0,1)
  for(let i=1;i<=8;i++){
    const a=i*TAU/8,r=i%2?.29:1
    shape.lineTo(.68*r*Math.sin(a),r*Math.cos(a))
  }
  const stars=new T.InstancedMesh(new T.ShapeGeometry(shape),
    new T.MeshBasicMaterial({color:0xfffbd8,fog:false}),164)
  const spots=[],point=new T.Object3D()
  for(let j=0;j<stars.count;j++){
    const a=rng()*TAU,r=.56+.81*rng()
    spots.push([realm.x*r*Math.sin(a),realm.z*up*r*Math.cos(a),.08+.23*rng()**2])
  }
  stars.instanceMatrix.setUsage(T.DynamicDrawUsage)
  stars.frustumCulled=false
  parent.add(stars)
  return t=>{
    for(let i=0;i<spots.length;i++){
      const [x,y,r]=spots[i]
      point.position.set(x,y,-51)
      point.scale.setScalar(r*(.77+.42*Math.sin(1.74*t+i*3.7)))
      point.updateMatrix()
      stars.setMatrixAt(i,point.matrix)
    }
    stars.instanceMatrix.needsUpdate=true
  }
}

export function cloudSea(scene){
  const rng=randomSequence(5981),sky=group(scene)
  sky.name='cloud-sea'
  // Coordinates in the tilted plane are screen-space world units. A layer
  // with travel k also has its ellipse scaled by k to keep the shore clear.
  sky.rotation.x=-pitch
  const skybox=dawn(sky),glintLayer=group(sky),twinkle=glints(glintLayer,rng)
  const far=cloudBank(sky,rng,true),islets=group()
  const jewel=new T.OctahedronGeometry(.36)
  for(let j=0;j<16;j++){
    const a=TAU*(j+.19)/16
    garden(islets,(31+rng()*1.2)*Math.sin(a),(18+rng()*1.4)*Math.cos(a),.6+rng()*.48,j)
    const b=a+TAU/32
    const cluster=group(islets,34*Math.sin(b),21*Math.cos(b),-5)
    const gem=mesh(cluster,jewel,j%2?mint:blossom,j%2?.44:-.44,0)
    gem.scale.y=1.83
    gem.rotation.set(.16,.42,.17)
    mesh(cluster,jewel,honey,0,-.74).scale.set(.41,.75,.41)
    mesh(cluster,jewel,vanilla,0,.49).scale.set(.33,.58,.33)
  }
  const gardens=painted(islets),near=cloudBank(sky,rng,false)
  sky.add(gardens)
  return (t,cx,cz,ww,hh)=>{
    const cy=cz*up
    sky.visible=Math.hypot((Math.abs(cx)+ww/2)/realm.x,(Math.abs(cy)+hh/2)/(realm.z*up))>.99
    if(!sky.visible)return
    sky.position.set(cx,0,cz)
    skybox.scale.set(ww,hh,1)
    glintLayer.position.set(-cx*.54,cy*.54,0)
    far(-cx*.61+.72*Math.sin(t*.13),cy*.61,ww,hh)
    gardens.position.set(-cx*.8,cy*.8+.16*Math.sin(t*.72),-36)
    near(-cx*.94+.53*Math.cos(t*.24),cy*.94,ww,hh)
    twinkle(t)
  }
}
