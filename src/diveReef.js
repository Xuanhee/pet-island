import * as T from 'three'
import {group,mesh,ball,stick,batch,TAU,randomSequence} from './shapes.js'

const {PI,sin,cos,hypot}=Math
const water=0x26b1d9
const seaLevel=7.8
const sites=[
  [-3.8,2.4,1.55,2.65],[3.65,1.8,1.6,2.3],[-6.6,-2.3,2,3.15],[6.55,-3.2,2.1,3.4],
  [-2.5,-5.15,1.65,2.25],[2.35,-7.9,2.1,3.3],[-7.9,-8.4,2.2,3.8],[-10.25,2.9,2.15,2.9],
  [-6.8,8.45,2.25,3.3],[.3,10.55,1.95,2.3],[7.15,7.9,2.1,3.4],[10.25,1.2,1.85,2.65]
]
const ground=(x,z)=>.046*sin(.86*x+.47*z)+.037*cos(1.31*z-.22*x)+.052*sin(.28*x-.63*z)

// Bake one seamless tile. R stores a web of light focused between water ripples,
// GB the slowly varying refraction field, and A the tiny grains of sand.
function rippleTile(){
  const rng=randomSequence(7039),n=256,cells=6
  const seeds=Array.from({length:cells*cells},()=>[rng()*.84+.08,rng()*.84+.08])
  const data=new Uint8Array(n*n*4)
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const u=x/n*TAU,v=y/n*TAU
    const a=.6*sin(v*2+sin(u*3))+.4*cos(u*3-v)
    const b=.52*cos(u*2+v+.9*sin(u-v*2))+.48*sin(v*3-u)
    const px=x*cells/n+.18*a,pz=y*cells/n+.18*b
    const ix=Math.floor(px),iz=Math.floor(pz)
    let d1=10,d2=10
    for(let j=iz-1;j<=iz+1;j++)for(let i=ix-1;i<=ix+1;i++){
      const p=seeds[(j+cells)%cells*cells+(i+cells)%cells]
      const dx=px-i-p[0],dz=pz-j-p[1],d=dx*dx+dz*dz
      if(d<d1){d2=d1;d1=d}
      else if(d<d2)d2=d
    }
    const border=Math.sqrt(d2)-Math.sqrt(d1)
    const k=(y*n+x)*4
    data[k]=Math.round(255/(1+215*border*border))
    data[k+1]=128+125*a
    data[k+2]=128+125*b
    data[k+3]=255*rng()
  }
  const map=new T.DataTexture(data,n,n)
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.magFilter=T.LinearFilter
  map.minFilter=T.LinearMipmapLinearFilter
  map.generateMipmaps=true
  map.needsUpdate=true
  return map
}

// Soft contact shadows share a small single-channel map. They stay attached to
// shells and rock pools while the bright caustic pattern moves over them.
function shadeMap(){
  const n=512,scale=n/48
  const data=new Uint8Array(n*n).fill(255)
  const texture=new T.DataTexture(data,n,n,T.RedFormat)
  texture.magFilter=texture.minFilter=T.LinearFilter
  texture.needsUpdate=true
  function shade(x,z,rad,alpha=.51,aspect=.85){
    const u=(x+24)*scale,v=(z+24)*scale
    const rx=Math.max(1.8,rad*scale),rz=rx*aspect
    for(let j=Math.max(0,Math.floor(v-rz));j<Math.min(n,v+rz);j++)
      for(let i=Math.max(0,Math.floor(u-rx));i<Math.min(n,u+rx);i++){
        const d=((i+.5-u)/rx)**2+((j+.5-v)/rz)**2
        if(d<1)data[j*n+i]*=1-alpha*(1-d)**2
      }
  }
  return {texture,shade}
}

const wetVertex=`
  varying vec3 p,n,tint;
  uniform float time;
  void main(){
    p=(modelMatrix*vec4(position,1.)).xyz;
    n=mat3(modelMatrix)*normal;
    tint=color;
    #ifdef REEF
      // Only supple coral tips and leaves feel the current.
      p.x+=smoothstep(.65,2.4,p.y)*.043*sin(time*1.48+p.z*1.8+p.x*.84);
    #endif
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  }
`
const wetFragment=`
  varying vec3 p,n,tint;
  uniform float time;
  uniform sampler2D waves;
  uniform sampler2D shadowMap;
  uniform vec3 water;
  void main(){
    vec3 view=cameraPosition-p;
    float d=length(view);
    vec3 N=normalize(n);
    vec2 uv=(p.xz+vec2(.48,.24)*p.y)*.143;
    vec2 drift=vec2(time*.011,-.009*time);
    vec2 warp=texture2D(waves,uv*.74+drift).gb-.5;
    vec4 glass=texture2D(waves,uv+.133*warp-.67*drift);
    float shine=glass.r*(.42+.72*glass.g);
    vec3 base;
    #ifdef REEF
      float sun=max(dot(N,vec3(-.423,.88,-.212)),0.);
      float rim=1.-abs(dot(N,normalize(view)));
      vec3 ambient=mix(vec3(.29,.33,.47),vec3(.87,.97,1.),.5+.5*N.y);
      base=tint*(ambient+vec3(.65,.57,.47)*sun+.54*shine*sun);
      base+=vec3(.22,.32,.39)*rim*rim*(.27+.65*sun);
      base*=.80+.20*smoothstep(-.05,.58,p.y);
    #else
      float ao=smoothstep(.23,1.,texture2D(shadowMap,p.xz/48.+.5).r);
      float grit=texture2D(waves,p.xz*.86).a;
      float ridge=sin(10.*p.z+2.3*p.x+3.5*glass.g+sin(p.x*2.));
      vec3 sand=mix(vec3(.34,.59,.63),vec3(1.,.81,.49),.63+.37*ao);
      sand*=.89+.17*grit+.035*ridge+.03*glass.b;
      base=sand*mix(vec3(.16,.40,.64),vec3(1.),ao);
      base+=vec3(.52,.60,.64)*shine*ao;
    #endif
    float fog=1.-exp(-.0025*d*d);
    #ifdef REEF
      fog*=.59+.41*fog;
    #endif
    base*=exp(-vec3(.018,.006,.002)*d);
    gl_FragColor=vec4(mix(base,water,fog),1.);
    #include <colorspace_fragment>
  }
`

function sandBed(scene,uniforms){
  const geo=new T.PlaneGeometry(84,84,106,106).rotateX(-PI/2)
  const pos=geo.attributes.position
  for(let i=0;i<pos.count;i++)pos.setY(i,ground(pos.getX(i),pos.getZ(i)))
  geo.computeVertexNormals()
  const sand=new T.ShaderMaterial({
    uniforms,vertexColors:true,vertexShader:wetVertex,fragmentShader:wetFragment
  })
  mesh(scene,geo,sand).name='dive-sand'
}

function surface(scene,uniforms){
  const mat=new T.ShaderMaterial({
    uniforms,
    vertexShader:`
      varying vec3 p;
      void main(){
        p=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }
    `,
    fragmentShader:`
      varying vec3 p;
      uniform sampler2D waves;
      uniform float time;
      uniform vec3 water;
      void main(){
        vec3 v=normalize(p-cameraPosition);
        vec2 a=p.xz*.097;
        vec2 flow=vec2(time*.015,time*-.012);
        vec4 wind=texture2D(waves,a+flow);
        vec4 ripple=texture2D(waves,a*2.36-flow+wind.gb*.12);
        vec2 grad=(wind.gb+.63*ripple.gb-.815)*.36;
        float facing=dot(v,normalize(vec3(grad.x,1.,grad.y)));
        float sky=smoothstep(.52,.82,facing);
        vec3 c=mix(vec3(.013,.31,.60),vec3(.14,.86,.94),clamp(.24+facing,0.,1.));
        c=mix(c,vec3(.70,.96,1.),sky);
        float glitter=smoothstep(.2,.85,wind.r*ripple.g+ripple.r*.5);
        c+=vec3(.62,.94,.98)*glitter;
        vec3 sunRay=normalize(v+vec3(grad.x,.0,grad.y)*.46);
        float sun=max(0.,dot(sunRay,normalize(vec3(-.38,.57,-1.))));
        c+=vec3(1.,.97,.78)*(.42*pow(sun,11.)+.75*pow(sun,76.));
        float mist=smoothstep(10.,32.,distance(p,cameraPosition));
        gl_FragColor=vec4(mix(c,water,mist),1.);
        #include <colorspace_fragment>
      }
    `
  })
  const sheet=mesh(scene,new T.PlaneGeometry(94,94),mat,0,seaLevel,0)
  sheet.rotation.x=PI/2
  sheet.name='dive-surface'
}

// The light paths are anchored to the sand, not the screen. Each strip turns
// around its slanted axis as the swimmer turns, so it never looks paper-thin.
function sunShafts(scene,time,rng){
  const pos=[],tex=[],strength=[],indices=[]
  function beam(x,z,w,alpha){
    const base=pos.length/3
    for(const y of [0,1])for(const edge of [-1,1]){
      pos.push(x,y*seaLevel,z)
      tex.push(edge,y)
      strength.push(w,alpha)
    }
    indices.push(base,base+1,base+2,base+2,base+1,base+3)
  }
  const pools=[[-1.8,-4],[3.8,-1],[6,-9],[-7,-5],[-8,0],[-5,7],[5,7],[10,1],[1,11]]
  for(const [x,z] of pools){
    beam(x,z,1.7,.086)
    beam(x-.45,z-.2,.37+rng()*.48,.121)
    beam(x+.54,z-.3,.12+rng()*.14,.092)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(tex,2))
  geo.setAttribute('shaft',new T.Float32BufferAttribute(strength,2))
  geo.setIndex(indices)
  const mat=new T.ShaderMaterial({
    uniforms:{time},depthWrite:false,transparent:true,side:T.DoubleSide,
    blending:T.AdditiveBlending,forceSinglePass:true,
    vertexShader:`
      uniform float time;
      attribute vec2 shaft;
      varying vec3 rays;
      void main(){
        vec3 p=position;
        vec2 dv=p.xz-cameraPosition.xz;
        float d=length(dv);
        vec2 side=vec2(dv.y,-dv.x)/max(d,.01);
        float wobble=sin(.57*time+.62*p.z+2.85*p.x);
        float w=shaft.x*(1.-uv.y*.58)*(.94+.14*wobble);
        p.xz+=side*(uv.x*w+.085*wobble)-vec2(.48,.24)*p.y;
        float alpha=shaft.y*(.88+.22*wobble)*smoothstep(1.4,4.8,d)*(1.-smoothstep(10.,22.,d));
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
        rays=vec3(uv,alpha*smoothstep(.25,2.2,gl_Position.w));
      }
    `,
    fragmentShader:`
      varying vec3 rays;
      void main(){
        float lit=(1.-smoothstep(.02,1.,abs(rays.x)))*(.14+rays.y);
        gl_FragColor=vec4(.72,1.,.95,lit*rays.z);
      }
    `
  })
  const shafts=mesh(scene,geo,mat)
  shafts.name='dive-light-shafts'
  shafts.frustumCulled=false
  shafts.renderOrder=-3
}

function drift(scene,time,rocks,rng){
  const points=[],particles=[]
  for(let i=0;i<470;i++){
    const a=TAU*rng(),r=Math.sqrt(rng())*18
    points.push(r*cos(a),rng()*seaLevel,r*sin(a))
    particles.push(0,rng(),rng()*TAU)
  }
  for(const {x,z,h} of rocks)for(let i=0;i<10;i++){
    points.push(x+.42,h,z)
    particles.push(1,rng(),rng()*TAU)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
  geo.setAttribute('particle',new T.Float32BufferAttribute(particles,3))
  const mat=new T.ShaderMaterial({
    uniforms:{time},transparent:true,depthWrite:false,
    vertexShader:`
      uniform float time;
      attribute vec3 particle;
      varying vec2 v;
      void main(){
        vec3 p=position;
        float k=particle.x;
        float seed=particle.z;
        float speed=particle.y;
        if(k>.5){
          p.y*=.59;
          p.y+=(7.8-p.y)*fract(time*(.051+speed*.07)+seed);
          p.x+=.17*sin(time*1.7+seed)+.26*sin(seed*6.14);
          p.z+=.22*cos(time+seed);
        }else{
          p.x+=.21*sin(.59*time+p.z);
          p.y=mod(p.y+(.029+.055*speed)*time,7.8);
        }
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
        float d=max(.1,gl_Position.w);
        gl_PointSize=clamp((1.+speed)*mix(10.,38.,k)/d,1.,30.);
        float a=smoothstep(.32,1.8,d)*(1.-smoothstep(8.,15.,d));
        v=vec2(k,a*(.77+.2*sin(1.71*time+seed)));
      }
    `,
    fragmentShader:`
      varying vec2 v;
      void main(){
        vec2 point=gl_PointCoord.xy*2.-1.;
        float r=length(point);
        float rim=smoothstep(.46,.89,r)*(1.-smoothstep(.89,1.,r));
        float gleam=1.-smoothstep(.11,.32,length(point+vec2(.33,.32)));
        float alpha=mix(.69*(1.-smoothstep(.03,1.,r)),.55*rim+gleam,v.x);
        gl_FragColor=vec4(.88,1.,1.,alpha*v.y);
      }
    `
  })
  const sparkles=new T.Points(geo,mat)
  sparkles.name='dive-drift'
  sparkles.frustumCulled=false
  sparkles.renderOrder=-2
  scene.add(sparkles)
}

// Profiles and plant variants are generated once, then baked into the reef's
// indexed batches. A bright lip and a dark cavity keep each sponge readable.
function profiles(){
  function lathe(points,colors,count){
    const geo=new T.LatheGeometry(points.map(([x,y])=>new T.Vector2(x,y)),count)
    const tint=colors.map(c=>new T.Color(c)),data=[]
    for(let i=0;i<geo.attributes.position.count;i++)data.push(...tint[i%colors.length].toArray())
    geo.setAttribute('color',new T.Float32BufferAttribute(data,3))
    return geo
  }
  const sponge=lathe([[.12,0],[.22,.53],[.20,.89],[.212,.96],[.178,1],[.14,.977],[.125,.88],[.08,.66],[0,.65]],
    [0x935093,0xffc9eb,0xfff4cb,0xfffbed,0xfffdea,0xffd9ce,0x98416f,0x521569,0x57216e],10)
  const lettuce=lathe([[0,0],[.73,.09],[1,.26],[1,.34],[.75,.27],[0,.23]],
    [0x7b82c4,0xabb4dc,0xffeeb2,0xfffeeb,0xffebca,0xfed3bb],30)
  const leaves=[]
  const p=lettuce.attributes.position
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i),a=Math.atan2(x,z)
    const edge=1+.089*sin(a*5)+.065*cos(a*8)
    p.setXYZ(i,x*edge,p.getY(i)+.11*sin(a*5)*hypot(x,z),z*edge)
  }
  lettuce.computeVertexNormals()
  for(const phase of [0,1.8,3.6]){
    const geo=new T.SphereGeometry(1,5,8)
    const pos=geo.attributes.position,tints=[]
    for(let i=0;i<pos.count;i++){
      const t=(pos.getY(i)+1)*.5
      const w=.099*(1+.28*sin(t*14.5))
      const x=w*pos.getX(i)+.105*t*sin(t*7+phase)
      pos.setXYZ(i,x,t,.044*pos.getZ(i)+t*t*.16)
      tints.push(.26+.74*t,.48+.52*t,.88+.12*t)
    }
    geo.setAttribute('color',new T.Float32BufferAttribute(tints,3))
    geo.computeVertexNormals()
    leaves.push(geo)
  }
  const stones=[0,1,2].map(index=>{
    const geo=new T.IcosahedronGeometry(1,1)
    const pos=geo.attributes.position
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i)
      const d=1+.09*sin(3*x+4*y+5*z+index*2.1)
      pos.setXYZ(i,x*d,Math.min(y*d,.83),z*d)
    }
    return geo
  })
  return {sponge,lettuce,leaves,stones}
}

// One continuous, tapered stalk instead of rigid cylinders at each fork.
// The bud narrows into the stem and each opening points up towards the sun.
function shoot(g,from,to,r,start,tip,bend,round=false){
  const [x,y,z]=from,[dx,dy,dz]=[to[0]-x,to[1]-y,to[2]-z]
  const length=hypot(dx,dy)
  const phi=Math.atan2(dx,dy)
  const pos=[],index=[],tint=[]
  const base=new T.Color(start),cap=new T.Color(tip)
  const rings=round?[[-.12,.84,0],[.28,.87,.08],[.68,1,.31],[.84,1.21,.75],[.96,.81,1],[1.015,.16,1]]
    :[[-.08,1.04,0],[.3,.98,.14],[.82,.80,.88],[1,.73,1],[1+.58*r/length,.14,1]]
  for(let i=0;i<rings.length;i++){
    const [t,w,fade]=rings[i]
    const color=base.clone().lerp(cap,fade)
    const a=phi+bend*(2*t-1)
    const lateral=length*bend*t*(t-1)
    const cx=x+t*dx+lateral*cos(phi),cy=y+t*dy-lateral*sin(phi)
    for(let j=0;j<6;j++){
      const u=j*TAU/6,d=w*r*cos(u)
      pos.push(cx+d*cos(a),cy-d*sin(a),z+t*dz+w*r*sin(u))
      tint.push(color.r,color.g,color.b)
      if(i){
        const k=i*6+j,next=i*6+(j+1)%6
        index.push(k-6,k,next-6,k,next,next-6)
      }
    }
  }
  const n=pos.length/3
  for(let j=1;j<5;j++)index.push(n-6,n-5+j,n-6+j)
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(tint,3))
  geo.setIndex(index)
  geo.computeVertexNormals()
  mesh(g,geo,0xffffff)
}

function fan(root,x,y,z,scale,colors,rng){
  const plant=group(root,x,y,z)
  plant.rotation.y=rng()*.67-.32
  plant.scale.setScalar(scale)
  function branch(point,a,length,r,level){
    const [x,y,z]=point
    const end=[x+length*sin(a),y+length*cos(a),z+length*(rng()-.5)*.55]
    const terminal=level===2
    shoot(plant,point,end,r,colors[level],terminal?0xffefd1:colors[level+1],
      (rng()-.5)*.74-.45*a,terminal)
    if(terminal)return
    const turn=.36+rng()*.25
    branch(end,a*.64-turn+.14,length*(.75+.24*rng()),r*.73,level+1)
    branch(end,a*.64+turn-.12,length*(.62+.21*rng()),r*.71,level+1)
  }
  shoot(plant,[0,-.13,0],[0,.22,0],.102,colors[0],colors[0],.15)
  for(let i=-2;i<=2;i++){
    branch([0,.131+rng()*.08,0],i*.508+rng()*.25-.12,.33+rng()*.098,.065,0)
  }
  for(const s of [-1,1])branch([0,.045,0],s*1.1,.27,.055,1)
}

function anemone(root,x,y,z,scale,colors,rng){
  const g=group(root,x,y,z)
  g.scale.setScalar(scale)
  ball(g,colors[0],0,.02,0,.38,.18,.37)
  for(let j=0;j<24;j++){
    const angle=j*2.4
    const r=Math.sqrt((j+.2)/24)
    const x=sin(angle)*r,z=cos(angle)*r
    shoot(g,[x*.31,.025,z*.28],[x*.66+.05,.99-.49*r*r+.12*rng(),z*.48],.079,
      colors[0],j%3?colors[2]:0xffec98,(rng()-.5)*.81,true)
  }
}

function grass(root,models,x,y,z,length,rng,n=6){
  const stalks=group(root,x,y,z)
  stalks.rotation.y=(rng()-.5)*1.4
  stalks.scale.setScalar(length)
  const hues=[0x20dbc0,0x9cf765,0x4ede8d,0x46d2b3,0xb6ee6f,0x5ce1a6]
  for(let j=0;j<n;j++){
    const u=j/(n-1)-.5
    const leaf=mesh(stalks,models.leaves[j%3],hues[j%6],u*.155,0,(rng()-.5)*.1)
    leaf.rotation.set(rng()*.57-.39,rng()*.75-.4,-u*1.26)
    leaf.scale.y=.93+rng()*.24-.66*Math.abs(u)
  }
}

function vase(root,models,x,y,z,length,hue,rng){
  const bunch=group(root,x,y,z)
  bunch.scale.setScalar(length)
  for(let i=0;i<5;i++){
    const a=i*2.34,d=i?.23:0
    const stem=mesh(bunch,models.sponge,hue,d*sin(a),0,d*cos(a))
    stem.rotation.set(cos(a)*d,.4,-sin(a)*d)
    stem.scale.setScalar(i?.52+.23*rng():1)
  }
}

function frill(root,models,x,y,z,size,hue,rng){
  const shelf=group(root,x,y,z)
  shelf.scale.setScalar(size)
  shelf.rotation.set(.16,rng(),rng()*.36-.18)
  ball(shelf,hue,0,-.21,0,.48,.88,.47,7)
  for(let tier=0;tier<3;tier++){
    const layer=mesh(shelf,models.lettuce,hue,.11*sin(tier*4),tier*.23,.1*cos(tier*4))
    layer.rotation.y=tier*1.56
    layer.scale.setScalar(1-tier*.213)
  }
}

function stone(root,models,x,y,z,w,h,d,hue,index){
  const o=mesh(root,models.stones[index%3],hue,x,y,z)
  o.rotation.y=index*4.3
  o.scale.set(w,h,d)
}

// From the lower branches to the glowing tips, followed by the two companion
// species on the ledges. Alternating layouts make good landmarks for swimming.
const reefs=[
  [0xf33459,0xff6058,0xffab73,0xffbb35,0xb489ff],
  [0x9346dc,0xd863ff,0xffbeee,0xff8c30,0xff6077],
  [0xff7242,0xff9b34,0xffeb81,0xff6091,0x75f0c3],
  [0xee415b,0xff5d86,0xffc09a,0xffd32f,0x61dbff],
  [0xeb6373,0xff8c6c,0xffdd9f,0xaa80ff,0x36f4bc],
  [0x8958de,0xcf84ff,0xffcae3,0xff9876,0xffcf58]
]
const basalt=[0x346ca4,0x4294af,0x517fb1,0x4eb2bd,0x62bdba]
function garden(root,models,{x,z,r,h},index,rng,shade){
  const palette=reefs[index%reefs.length]
  const side=index%2?-1:1
  const g=group(root,x,ground(x,z),z)
  g.rotation.y=Math.atan2(-x,3-z)+.19*sin(index*2.5)
  g.scale.set(r,h/1.50,r)
  shade(x+.34*h,z+.16*h,r*2.17,.62)
  shade(x,z,r*1.69,.93,.99)
  stone(g,models,0,-.04,0,.94,.39,.85,0x456797,index)
  stone(g,models,-.21*side,.13,-.18,.62,.51,.55,0x528cac,index+1)
  stone(g,models,.42*side,.134,.17,.46,.31,.45,0x52b8b9,index+2)
  for(let k=0;k<9;k++){
    const a=k*TAU/9+.53,b=.12+rng()*.16
    stone(g,models,.77*sin(a),.026,.73*cos(a),b*1.25,b,b,basalt[k%5],index+k)
  }
  const kind=[0,1,2,0,1,0,2,1,0,2,1,0][index]
  if(kind===0)fan(g,-.18*side,.46,-.165,.99,palette,rng)
  if(kind===1)anemone(g,-.18*side,.48,-.165,1.03,palette,rng)
  if(kind===2)vase(g,models,-.2*side,.35,-.134,1.15,palette[1],rng)
  grass(g,models,.46*side,.08,-.39,kind===0?1.18:1.29,rng,8)
  grass(g,models,-.68*side,.035,.18,kind===2?1.24:.84,rng)
  if(kind===2)fan(g,.44*side,.30,.26,.64,reefs[3],rng)
  else vase(g,models,.43*side,.22,.19,kind===0?.66:.74,palette[3],rng)
  frill(g,models,-.39*side,.21,.37,.344,palette[4],rng)
  if(kind===1)grass(g,models,.05,.094,.59,.55,rng)
  else frill(g,models,.058,.186,.57,.266,palette[3],rng)
  // A reverse face for swimmers returning to shore.
  frill(g,models,-.31,.22,-.52,.31,palette[4],rng)
  vase(g,models,.17,.05,-.65,.46,palette[1],rng)
  for(let i=0;i<12;i++){
    const a=i*TAU/12+.24
    const d=.68+rng()*.09,s=.06+.07*rng()
    ball(g,[0xff949e,0xd47afd,0xffec96,0x64f4bb][i%4],sin(a)*d,.156,cos(a)*d,s,.91*s,s,6)
  }
}

function star(root,x,z,r,hue,shade){
  const g=group(root,x,ground(x,z)+.027,z)
  g.scale.setScalar(r)
  g.rotation.y=x*23
  shade(x+.034,z+.035,r*1.57,.70)
  ball(g,hue,0,.067,0,.47,.23,.47,8)
  for(let j=0;j<5;j++){
    const arm=group(g)
    arm.rotation.y=j*TAU/5
    ball(arm,hue,0,.058,.53,.21,.15,.61,7).rotation.x=.05
    for(const d of [.34,.68])ball(arm,0xffefa7,0,.259-.147*d,d,.059,.048,.059,5)
  }
}

function shell(root,x,z,r,hue,shade){
  const g=group(root,x,ground(x,z)+.038,z)
  g.scale.setScalar(r)
  g.rotation.y=x*19
  shade(x+.023,z+.02,r*1.73,.75)
  ball(g,0xffdad9,0,.073,0,.89,.21,.82,9)
  for(let j=-4;j<=4;j++){
    const lobe=group(g,0,0,-.62)
    lobe.rotation.y=j*.288
    const d=.86-.075*Math.abs(j)
    ball(lobe,j%2?hue:0xffead3,0,.151,d,.156,.182,d,7)
  }
}

function shallows(root,models,rng,rocks,shade){
  star(root,-1.71,2.08,.323,0xff673e,shade)
  shell(root,1.99,1.64,.194,0xff8ba2,shade)
  shell(root,-1.31,2.29,.103,0xff9979,shade)
  for(let i=0;i<130;i++){
    const a=rng()*TAU,r=Math.sqrt(rng())*14
    const x=r*cos(a),z=r*sin(a)
    if(rocks.some(p=>hypot(p.x-x,p.z-z)<p.r*.97))continue
    if(i%17===0)star(root,x,z,.19+.14*rng(),i%2?0xff9061:0xff637a,shade)
    else if(i%13===0)shell(root,x,z,.12+.08*rng(),0xffb681,shade)
    else if(i%8===0&&Math.abs(x)>1.8){
      grass(root,models,x,ground(x,z)-.045,z,.21+rng()*.38,rng,4)
      shade(x,z,.45,.43)
    }else{
      for(let j=0;j<3;j++){
        const w=.033+rng()*.094,b=x+.47*rng(),d=z+.37*rng()
        ball(root,[0xe4ab89,0xfff9c3,0x62bcbe,0xffbc97,0xf9e5bc][(i+j)%5],
          b,ground(b,d),d,w,w*.61,w*.79,5)
        shade(b+.017,d+.023,w*2.36,.67)
      }
    }
  }
}

function skyline(root,models,rng){
  // A distant basalt arch beyond the sand channel, open in the middle.
  for(let j=0;j<=12;j++){
    const a=j*PI/12
    stone(root,models,5.45*cos(a),4.88*sin(a),-17+.39*sin(2*a),
      1.41+.64*Math.abs(cos(a)),1.28,1.91,basalt[j%3],j)
  }
  for(let i=0;i<38;i++){
    const a=TAU*i/38
    const r=15.9+rng()*2.8,x=r*sin(a),z=r*cos(a)
    const height=1.72+rng()*3.62
    stone(root,models,x,-.09,z,2.43,1.25,2.63,basalt[i%3],i)
    if(z<-11&&Math.abs(x)<5)continue
    stone(root,models,x,0,z,1.38+rng(),height,1.82,basalt[(i+2)%5],i+2)
    ball(root,basalt[i%3],x*.94,height*.24,z*.94,1.62,height*.66,1.55,7)
    stone(root,models,x*1.35,0,z*1.35,4.8,height*1.45,4.7,basalt[i%3],i+3)
    if(i%4===0)frill(root,models,x*.91,.93,z*.91,.98,reefs[i%6][4],rng)
    else grass(root,models,x*.86,.53,z*.86,height*.76,rng,4)
  }
}

export function makeDiveReef(scene){
  const rng=randomSequence(16704),time={value:0}
  const rocks=sites.map(([x,z,r,h])=>({x,z,r,h}))
  scene.background=new T.Color(water)
  scene.fog=new T.FogExp2(water,.051)
  const sun=new T.DirectionalLight(0xfff7d6,2.33)
  sun.position.set(-4.8,10,-2.4)
  const bounce=new T.DirectionalLight(0xa1efff,1.05)
  bounce.position.set(3,4,7)
  scene.add(sun,bounce,new T.HemisphereLight(0xe5ffff,0xd3ccff,1.86))
  const {texture,shade}=shadeMap()
  const uniforms={time,water:{value:scene.background},waves:{value:rippleTile()},shadowMap:{value:texture}}
  const models=profiles()
  const mat=new T.ShaderMaterial({
    defines:{REEF:1},uniforms,vertexColors:true,vertexShader:wetVertex,fragmentShader:wetFragment
  })
  function add(name,build){
    const root=new T.Group()
    build(root)
    const patch=batch(root)
    patch.material=mat
    patch.name=name
    scene.add(patch)
    return patch
  }
  rocks.forEach((rock,i)=>{
    const patch=add('dive-garden-'+i,g=>garden(g,models,rock,i,rng,shade))
    patch.geometry.computeBoundingBox()
    rock.h=patch.geometry.boundingBox.max.y
  })
  add('dive-shells',g=>shallows(g,models,rng,rocks,shade))
  add('dive-skyline',g=>skyline(g,models,rng))
  sandBed(scene,uniforms)
  surface(scene,uniforms)
  sunShafts(scene,time,rng)
  drift(scene,time,rocks,rng)
  // Camera position and orientation are bound by Three for each view.
  return {
    rocks,
    update(t){time.value=t},
    dispose(){uniforms.waves.value.dispose();texture.dispose()}
  }
}
