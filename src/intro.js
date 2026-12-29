import * as T from 'three'
import { createPlayer, createPet } from './characters.js'
import { bedroom } from './room.js'
import { contact, randomSequence, mesh, box, group, batch } from './shapes.js'

const duration = 5.8
const clamp = x => Math.max(0,Math.min(1,x))
const lerp = (a,b,t) => a + (b-a)*t
function ease(t,a,b) {
  const u=clamp((t-a)/(b-a))
  return u*u*(3-2*u)
}
// A mostly even walking pace followed by a short deceleration.
function travel(t,a,b) {
  const u=clamp((t-a)/(b-a))
  return u<.8 ? u/.9 : 1-(1-u)**2/.36
}
function jump(t,a,b,height) {
  const phase=clamp((t-a)/(b-a))
  return 4*phase*(1-phase)*height
}

const companions = [
  ['dog','scarf',null,.656],
  ['cat','bow',null,.629],
  ['dog','cape',{fur:0xd07841,ear:0x763626,sock:0xffe5b6,bib:0xffe8c4,brow:0xffd196},.818],
  ['cat','flower',{fur:0xb0bfce,ear:0x878da8,stripe:0x67637d,sock:0xffffff,bib:0xfff5e9},.754],
  ['dog','none',{fur:0xffe7b9,ear:0xc88a56,sock:0xfff6df,bib:0xffffea,brow:0xbc7449},.647]
]

function heartGeometry() {
  const shape=new T.Shape()
  shape.moveTo(0,-.94)
  shape.bezierCurveTo(-.4,-.58,-1.13,-.087,-.928,.506)
  shape.bezierCurveTo(-.79,.971,-.29,.947,0,.55)
  shape.bezierCurveTo(.29,.947,.79,.971,.928,.506)
  shape.bezierCurveTo(1.13,-.087,.4,-.58,0,-.94)
  const g=new T.ExtrudeGeometry(shape,{depth:.161,curveSegments:8,bevelSegments:3,bevelSize:.09,bevelThickness:.145})
  g.center()
  return g
}

// Extend the wall and the foreground floorboards for tall portrait screens.
function extensions() {
  const extra=group()
  const plaster=new T.PlaneGeometry(9,4,16,4)
  const tint=[], p=plaster.attributes.position
  for(let i=0;i<p.count;i++) {
    const exposure=1.37-.191*(p.getY(i)+2)
    tint.push(exposure,exposure*1.035,exposure*1.085)
  }
  plaster.setAttribute('color',new T.Float32BufferAttribute(tint,3))
  mesh(extra,plaster,0xfff2d4,0,4.517,-1.482)
  box(extra,0xffd795,0,2.522,-1.462,9,.042,.05,.009)
  box(extra,0xb97849,0,-.084,7,9,.056,7.8)
  const shades=[0xffd69a,0xffcc90,0xffd397,0xffda9e,0xffcf8d]
  const tile=new T.PlaneGeometry(1.854,.465)
  for(let row=10;row<23;row++)for(let col=-2;col<=2;col++) {
    const z=-1.244+row*.472, x=col*1.86+(row%3-1)*.57
    mesh(extra,tile,shades[(row+col*3+10)%5],x,-.046,z).rotation.x=-Math.PI/2
  }
  return batch(extra)
}

export function makeIntro(theme='normal') {
  const scene=new T.Scene()
  scene.background = new T.Color(0xffdeb1)
  const cam = new T.OrthographicCamera(-4,4,2,-2,.1,36)
  const pitch=.467, c=Math.cos(pitch), s=Math.sin(pitch)
  const ambient=new T.HemisphereLight(0xfff9ee,0xffd7b6,1.842)
  const key=new T.DirectionalLight(0xfff2dd,2.018)
  key.position.set(-3,5,4)
  const rim=new T.DirectionalLight(0xfff1db,.681)
  rim.position.set(2,3,-5)
  const room=bedroom()
  room.add(extensions())
  room.userData.setTheme?.(theme)
  const girl=createPlayer()
  scene.add(ambient,key,rim,room,girl)
  const shadow=contact(scene,1.31,.924,.49)
  const friends=companions.map(([id,outfit,colors,scale])=>{
    const animal=createPet(id,outfit,colors)
    scene.add(animal)
    return {animal,shadow:contact(scene,1.41*scale,1.11*scale,.52),scale}
  })
  const hearts=[], geo=heartGeometry()
  const colors=[0xf94163,0xff7996,0xff5c4d].map(color=>new T.MeshStandardMaterial({color,roughness:.43}))
  for(let i=0;i<6;i++) {
    const heart=new T.Mesh(geo,colors[i%3])
    scene.add(heart)
    hearts.push(heart)
  }
  // A few little flecks in the sunlight near the window, all drawn together.
  const motes=[],rnd=randomSequence(73)
  for(let i=0;i<34;i++)motes.push(-.9-rnd()*2.52,.12+rnd()*2.663,-1.5+rnd()*2.445)
  const dust=new T.Points(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(motes,3)),
    new T.PointsMaterial({size:2.3,color:0xfffeca,transparent:true,opacity:.685,depthWrite:false}))
  scene.add(dust)

  let W,H,S
  const floor=(x,z)=>-.046*S*ease(Math.hypot(x/S,(z/S-.117)/.847),.959,1.22)
  const atDepth=fraction=>(fraction-.629)*H/s
  const setShadow=(o,x,z,lift)=>{
    o.position.set(x,floor(x,z)+.016,z)
    o.material.opacity=.53-.67*lift
    o.scale.setScalar(1-lift*.49)
  }

  function render(renderer,t,width,height) {
    const aspect=Math.max(.2,width/Math.max(1,height))
    W=Math.max(4.36,aspect*4.824)
    H=W/aspect
    S=Math.max(1.197,.132*H,.179*W,Math.min(W*.213,1.413))
    room.scale.setScalar(S)
    const look=.129*H/c
    cam.position.set(0,look+17*s,17*c)
    cam.lookAt(0,look,0)
    Object.assign(cam,{left:-W/2,right:W/2,top:H/2,bottom:-H/2})
    cam.updateProjectionMatrix()
    dust.position.set(.104*Math.cos(t*.74),.074*Math.sin(t*.92),0)
    dust.material.size=Math.max(1.5,height*.003)
    room.userData.update?.(t)

    const walkIn=travel(t,.03,2.113)
    const aside=ease(t,4.49,5.635)
    const petting=ease(t,2.779,3.147)*(1-ease(t,4.106,4.624))
    const reach=t>3.035&&t<4.309
    const portrait=1-ease(aspect,.816,1.147)
    const x=lerp(-.5*W-.75,0,walkIn)-aside*W*(.25+.024*portrait)
    const z=.049+Math.sin(walkIn*Math.PI)*.197+aside*.281
    const walking=1-ease(walkIn,.884,1)+ease(aside,0,.148)*(1-ease(aside,.856,1))
    const turnIn=1.293*(1-ease(t,1.656,2.195))
    const turnOut=-1.159*ease(t,4.435,4.877)*(1-ease(t,5.166,5.677))
    girl.position.set(x,floor(x,z),z)
    girl.rotation.y=turnIn+turnOut
    girl.userData.update(t,walking,false)
    girl.userData.stroke(petting,(t-3.03)*10.4,reach,t)
    setShadow(shadow,x,z,0)

    // The first two arrive just in front of her hands. The others run around the rug.
    for(let i=0;i<friends.length;i++) {
      const {animal,shadow:shade,scale}=friends[i]
      const primary=i<2
      const side=i===0||i===4 ? -1 : 1
      const start=[.372,.693,1.274,1.684,2.026][i]
      const stop=[2.529,2.863,3.49,3.909,3.538][i]
      const progress=travel(t,start,stop)
      const scatter=ease(t,4.437+.113*i,5.617+.06*i)
      const endX=W*[-.197,.203,.233+.038*portrait,.382,-.398][i]
      const endZ=Math.max(-.367,atDepth([.903,.905,.592,.778+.018*portrait,.819][i]))
      const centerX=primary ? .441*side : i===2 ? Math.max(1.252,W*.231) : W*(i===3 ? .358 : -.279)
      const centerZ=primary ? .268 : [0,0,.038,1.687,.887][i]
      const out=primary || i===4 ? scatter : ease(t,3.81,5.105)
      const x0=lerp(-W/2-.781,centerX,progress)
      const px=lerp(x0,endX,out)
      const lane=[.617,1.302,2.176,2.917,.871][i]
      const approach=ease(progress,[.736,.801,.776,.797,.691][i],.994)
      const pz=lerp(lerp(lane,centerZ,approach),endZ,out)
      const running=1-ease(progress,.885,1)+ease(out,0,.125)*(1-ease(out,.873,1))
      let lift=0
      for(let j=0;j<3;j++){
        const first=start+.186+j*.512
        lift+=jump(t,first,Math.min(first+.316,stop),j===1 ? .241 : .148)
      }
      if(!primary)lift+=jump(t,3.574+.128*i,3.951+.128*i,.21)
      lift+=jump(t,4.731+.123*i,5.212+.123*i,.244)
      if(t>6.1){
        const cyc=(t-6.1+1.578*i)%9.161
        lift+=jump(cyc,.32,.744,.137)
      }
      const size=scale*(primary ? 1+out*.237 : 1)
      const fond=primary&&t>3.07&&t<4.208
      animal.scale.setScalar(size)
      animal.position.set(px,floor(px,pz)+lift,pz)
      const yaw=lerp(1.31,-side*(primary ? .113 : .48),ease(progress,.732,1))
      animal.rotation.y=lerp(yaw,-side*.126,out)+side*.537*Math.sin(out*Math.PI)
      animal.rotation.x=-.366*lift
      animal.userData.update(t*1.033+i*.687,running,false,fond||lift>.206)
      setShadow(shade,px,pz,lift)
    }

    for(let i=0;i<hearts.length;i++) {
      const heart=hearts[i], side=i%2 ? 1 : -1
      const u=clamp((t-3.098-.185*i)/.971)
      heart.visible=u>0&&u<1
      if(!heart.visible)continue
      heart.position.set(side*(.753+.318*u+.065*Math.sin(8*u+i)),.898+.994*u,.443)
      heart.rotation.set(-.343,.238*Math.cos(t*4+i),side*(-.363+.138*Math.cos(u*7)))
      heart.scale.setScalar((i<2 ? .132 : .088)*ease(u,0,.17)*(1-ease(u,.654,1)))
    }
    renderer.render(scene,cam)
  }
  function dispose() {
    const materials=new Set(),geometries=new Set()
    scene.traverse(o=>{
      if(o.material)materials.add(o.material)
      if(o.geometry)geometries.add(o.geometry)
    })
    materials.forEach(m=>m.dispose())
    geometries.forEach(g=>g.dispose())
    scene.clear()
  }
  function setTheme(value){room.userData.setTheme?.(value)}
  return {render,duration,dispose,setTheme}
}
