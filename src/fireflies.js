import * as T from 'three'
import {floorAt,shore,coastLimit} from './terrain.js'
import {randomSequence} from './shapes.js'

const {sin,cos,hypot}=Math
const {clamp,smoothstep}=T.MathUtils
const amber=[1,.638,.147],honey=[1,.838,.236],lime=[.797,1,.328],cream=[1,.938,.551]

// The small colonies stay in world space. Leave the middle of the digging
// area clear so the glows cannot be mistaken for bubbles in the sand.
const places=[
  [-6.09,.686],[-4.628,3.069],[-1.322,-.561],[2.783,.218],[5.936,1.42],
  [.658,4.397],[-3.587,7.533],[.689,-4.938],[-7.799,-.117],
  [-10.906,1.521],[-10.817,6.865],[-16.767,1.136],[-18.55,5.724],
  [-11.552,-4.789],[-16.596,-4.873],[-20.076,-9.122],
  [-28.643,-14.743],[-23.363,-14.952],[-19.376,-14.461],
  [-15.834,-15.707],[-11.621,-11.461],[-11.26,-17.239],[-8.322,-14.283],
  [-5.272,-10.548],[-5.194,-17.816],[-.404,-8.328],[2.482,-12.378],
  [-2.615,-13.922],[-.309,-18.73],[-6.109,-23.327],[-12.451,-25.587],
  [-3.237,-28.175],[-8.064,-31.214],[-4.635,-34.783],[.712,-33.458],
  [6.424,-15.819],[13.962,-15.266],[4.96,-21.894],[14.673,-19.692],
  [12.408,-24.687],[6.364,-24.881],[8.506,-29.673],[18.956,-18.661],
  [19.535,-13.31],[10.328,-12.269],[7.564,-7.966],[12.069,-3.546],
  [16.548,-2.129],[18.55,-8.063],[9.854,.443],[7.967,3.673],
  [13.936,4.466],[8.84,6.728],[17.993,6.879],[12.377,11.658]
]

function surface(x,z){
  const a=Math.abs(x-10),b=Math.abs(z+20.9)
  if(a<5.64&&b<4.08&&hypot(Math.max(0,a-4.02),Math.max(0,b-2.47))<1.728)return .122
  const y=floorAt(x,z)
  if(y<0&&shore(x,z)>coastLimit(x,z)+.31)return -.308
  return y
}

// One quad per glow, batched in two passes. The winged lights face the
// camera even at the steeper angle used for the pool. Their reflected
// light lies flat on the actual ground, boardwalk or water surface.
function layer(parent,capacity,ground){
  const geometry=new T.InstancedBufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3))
  geometry.setIndex([0,1,2,0,2,3])
  const data=()=>new T.InstancedBufferAttribute(new Float32Array(capacity*4),4).setUsage(T.DynamicDrawUsage)
  const center=data(),color=data()
  geometry.setAttribute('centerSize',center)
  geometry.setAttribute('lightTint',color)
  const material=new T.ShaderMaterial({
    uniforms:{time:{value:0},night:{value:0}},
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    vertexShader:`
      uniform float time;
      attribute vec4 centerSize, lightTint;
      varying vec2 uvLight;
      varying vec4 tint;
      varying float flap;
      void main(){
        uvLight=position.xy;
        tint=lightTint;
        vec3 p=centerSize.xyz;
        flap=sin(time*21.+p.x*3.+p.z);
        ${ground?`
          p.xz+=vec2(position.x,-position.y)*centerSize.w;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
        `:`
          vec4 v=modelViewMatrix*vec4(p,1.);
          v.xy+=position.xy*centerSize.w;
          gl_Position=projectionMatrix*v;
        `}
      }`,
    fragmentShader:`
      uniform float night;
      varying vec2 uvLight;
      varying vec4 tint;
      varying float flap;
      void main(){
        vec2 q=uvLight;
        float d=dot(q,q);
        float rim=max(0.,1.-d);
        ${ground?`
          float power=rim*rim*rim*(.41+.59*rim*rim*rim);
          vec3 c=tint.rgb;
        `:`
          float inner=exp(-d*59.);
          float core=1.-smoothstep(.001,.009,d);
          vec2 wing=vec2(abs(q.x),q.y)-vec2(.086,.084+.031*flap);
          float spot=dot(wing,vec2(.67,-.74));
          float wings=exp(-224.*dot(wing,wing)-552.*spot*spot);
          float power=rim*rim*rim*(.142+.113*rim*rim)+.58*inner+core+.52*wings;
          vec3 c=mix(tint.rgb,vec3(1.,1.,.822),max(core,wings*.65));
        `}
        gl_FragColor=vec4(c,min(1.,power*tint.a)*night);
      }`
  })
  const lights=new T.Mesh(geometry,material)
  lights.name=ground?'firefly-light-pools':'firefly-swarms'
  lights.frustumCulled=false
  lights.renderOrder=ground?1:2
  parent.add(lights)
  let index=0
  return {
    add(x,y,z,size,tint,power){
      center.setXYZW(index,x,y,z,size)
      color.setXYZW(index,tint[0],tint[1],tint[2],power)
      index++
    },
    flush(t,night){
      geometry.instanceCount=index
      center.needsUpdate=color.needsUpdate=true
      material.uniforms.time.value=t
      material.uniforms.night.value=night
      index=0
    }
  }
}

export function buildFireflies(scene){
  const root=new T.Group()
  root.name='fireflies'
  root.visible=false
  scene.add(root)
  const random=randomSequence(681)
  const groups=places.map(([x,z],i)=>{
    const tint=[honey,lime,honey,amber,cream][i%5],y=surface(x,z)
    return {x,z,y,tint,phase:random()*6.283,speed:.41+.266*random(),count:i%3?4:6}
  })
  // Only the two local swarms need real lamps. The others use soft
  // additive pools, with no extra light sources or shadow passes.
  const guides=[-1,1].map(side=>{
    const lamp=new T.PointLight(side<0?0xffd378:0xffe599,0,8.27,1.766)
    root.add(lamp)
    return {side,lamp,x:0,z:0}
  })
  const lights=layer(root,groups.length*6+10,false)
  const pools=layer(root,groups.length+2,true)
  let last=null
  return function update(t,night,focusX=0,focusZ=0,focusY=null){
    const strength=clamp(Number(night)||0,0,1)
    root.visible=strength>0
    if(!root.visible){
      last=null
      for(const guide of guides)guide.lamp.intensity=0
      return
    }
    const dt=last===null?0:clamp(t-last,0,.125)
    // Keep faces free of bright pinpoints and preserve the subtle clues
    // on the sand. These distances are measured in the camera plane.
    const pool=smoothstep(2-hypot(focusX-10.62,focusZ+21.32),0,1.64)
    const beach=smoothstep(2-hypot(focusX-13.25,focusZ-8.29),0,1.64)
    const game=Math.max(pool,beach)
    function fly(x,y,z,size,tint,power){
      const dx=x-focusX,dz=z-focusZ
      const center=Math.abs(dx)
      let fade=1
      if(center<2.04&&Math.abs(dz)<5.20){
        const screenZ=dz-1.36*y
        const clearance=Math.max(center-1.237,Math.abs(screenZ-.818)-1.003)
        fade=.081+.919*smoothstep(clearance,0,.792)
      }
      if(beach){
        const pz=z-.979*y
        const clearance=Math.max(8.262-x,x-17.686,5.71-pz,pz-10.907)
        fade*=1-beach*(1-smoothstep(clearance,0,.64))
      }
      if(pool&&x<7.128){
        const pz=z-.716*y
        const clearance=Math.min(Math.abs(pz+20.086),Math.abs(pz+16.883))
        fade*=1-pool*(1-smoothstep(clearance,.923,1.642))
      }
      lights.add(x,y,z,size*(1-.206*game),tint,power*fade*(1-.205*game))
    }
    for(const {x,z,y,tint,phase,speed,count} of groups){
      const a=speed*t+phase,u=x+.318*sin(a),v=z+.268*cos(a*1.23)
      const ebb=.526+.474*cos(1.863*a)
      pools.add(u,y+.029,v,2.31+.419*ebb,tint,(.117+.082*ebb)*(1-.421*game))
      for(let j=0;j<count;j++){
        const angle=a*(.893+j*.087)+2.392*j
        const radius=.321+.245*j+.157*sin(angle*2.2)
        const px=u+radius*sin(angle),pz=v+radius*.776*cos(angle)
        const py=y+.572+.184*j+.293*sin(angle*1.466)+.111*cos(a*3.119)
        const pulse=.5+.5*sin(1.726*t+j*1.61+phase+.51*sin(angle))
        fly(px,py,pz,.294+.067*(j%3)+.307*pulse,j%3?tint:honey,.281+.798*pulse)
      }
    }
    // Ease towards the visible path rather than teleporting between light
    // sources as the player passes a house. Keep the puzzle centres open.
    for(const guide of guides){
      const {lamp,side}=guide
      const angle=t*.591+side*1.877
      const x=focusX+side*(2.94+2.052*game)+(.86-.58*game)*sin(angle)
      const z=focusZ+2.73+(side<0 ? .654:-1.38)*beach+(side<0?1.265:-.842)*pool+(.947-.59*game)*cos(angle*.699+side)
      const blend=last===null||hypot(guide.x-x,guide.z-z)>6?1:1-Math.exp(-dt*3.41)
      guide.x+=(x-guide.x)*blend
      guide.z+=(z-guide.z)*blend
      const u=guide.x,v=guide.z
      // Aloft (the balloon ride passes the basket height): the guides orbit the
      // basket instead of chasing its shadow along the ground, and their glow
      // pools stay home on the meadow.
      const aloft=Number.isFinite(focusY)
      const y=aloft?focusY:surface(u,v)
      const pulse=.5+.5*sin(t*2.347+side*2.16)
      const h=y+1.843+.561*game+.281*sin(angle*2.1)
      lamp.position.set(u,h,v)
      lamp.intensity=(6.22+1.033*pulse)*strength*(1-.296*game)
      if(!aloft)pools.add(u,y+.031,v,2.659+.314*pulse,honey,.092+.058*pulse)
      fly(u,h,v,.948+.161*pulse,amber,1.06)
      for(let j=0;j<4;j++){
        const a=t*(.88+.098*j)+j*1.629+side
        const glow=.5+.5*sin(a*1.916)
        const radius=(.782+.243*j)*(1-.52*game)
        fly(u+radius*sin(a),h-.266+.601*cos(a*1.56),v+.77*radius*cos(a),
          .386+.28*glow,j%2?lime:honey,.364+.619*glow)
      }
    }
    last=t
    lights.flush(t,strength)
    pools.flush(t,strength)
  }
}
