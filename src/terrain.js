import * as T from 'three'
import {TAU,randomSequence, mesh} from './shapes.js'
import {normalizeTheme} from './theme.js'

// The grass ellipse is 7.67 times the original playable meadow.
export const center=-14.95, rx=26.4, rz=20.45
export const spring=[-.32,-12.35]
export const westBridge={x:-23.15,z:center,from:-.65,to:15,stop:7.1}
export const shipyard={left:-20.4,right:-14.5,back:2.35,front:7.1,entry:-16.8,start:-.65}
export const captainSite=[-15.75,3.65]

// -------- star bank headland --------
// The bank sits on a real extension of the island's north-east shore: the
// radial grass edge below is pushed out into a rounded cape and the sand,
// shallows, walkable edge and ocean shader all follow that same coastline.
// There is no separate pad, rim, shallow sheet or ribbon any more.
export const starBank={x:21.0,z:.9,w:4.8,d:2.9,roofW:5.1,roofD:3.2,yaw:-15*Math.PI/180,front:3.36}
// Centre of the bank's front landing, directly in front of the (rotated) door.
export const starBankLand=[20.34,3.36]
// The door face on the rotated front wall: world point after `depth` along
// the front normal. Shared by the map/atlas hit area and the walkthrough.
export const starBankDoor={x:starBank.x,z:starBank.z,yaw:starBank.yaw,depth:1.58,y:1.22,w:1.62,h:2.24}
// Local (unrotated) coordinates of a world point relative to the bank root.
export function starBankLocal(x,z){
  const dx=x-starBank.x,dz=z-starBank.z,c=Math.cos(starBank.yaw),s=Math.sin(starBank.yaw)
  return [c*dx-s*dz,s*dx+c*dz]
}
// Solid footprint: body, plinth and the little front steps, in root-local
// space. `pad` widens it for approach/landing clearance checks.
export function inStarBank(x,z,pad=0){
  const [lx,lz]=starBankLocal(x,z)
  return Math.abs(lx)<=2.43+pad&&lz>=-1.48-pad&&lz<=1.88+pad
}
// The headland lawn is what makes the east side feel like part of the island;
// it is also the map region that offers the bank entry action.
export function onBankLawn(x,z){return x>16.8&&z>-2.7&&shore(x,z)<-.05}
// Painted connector road, cubic segments shared by the lawn texture and the
// walkthrough tests: it leaves the beach path at (11.85, 2.52) and runs over
// the new lawn to the front landing in front of the rotated door.
export const starPath=[[11.85,2.52],[12.9,2.82,14.1,2.5,15.5,2.18],[16.5,2.18,17.25,2.28,18.0,2.48],[18.75,2.64,19.5,2.84,19.9,3.06],[20.06,3.16,20.24,3.28,20.34,3.36]]
export function starPathSamples(n=64){
  const out=[],segments=starPath.length-1
  for(let k=0;k<n;k++){
    const u=k/(n-1)*segments,j=Math.min(segments-1,Math.floor(u)),t=u-j
    const p0=starPath[j],seg=starPath[j+1],v=1-t
    const c1x=seg[0],c1y=seg[1],c2x=seg[2],c2y=seg[3],p1x=seg[4],p1y=seg[5]
    out.push([
      v*v*v*p0[0]+3*v*v*t*c1x+3*v*t*t*c2x+t*t*t*p1x,
      v*v*v*p0[1]+3*v*v*t*c1y+3*v*t*t*c2y+t*t*t*p1y
    ])
  }
  return out
}

// The visible boardwalks and their inset walking lanes share one footprint.
export function onBridge(x,z,inset=0){
  const {x:origin,z:axis,from,to}=westBridge
  return Math.abs(z-axis)<1.58-inset && x>origin-to && x<origin-from
}
export function onShipyard(x,z,inset=0){
  const {left,right,back,front,entry,start}=shipyard
  if(z<=back+inset)return z>start&&Math.abs(x-entry)<1.58-inset
  return x>left+inset && x<right-inset && z<front-inset
}
const radius=23
function ripple(a){return 1+Math.min(1,Math.max(0,.85-Math.sin(a)))*(.032*Math.cos(4*a+.8)+.035*Math.sin(7*a)+.024*Math.cos(9*a))}
// The north-east headland. A smooth angular lift added to the radial grass
// edge around the bank (plateau ~38°–47°, with a soft north shoulder so the
// connector road stays on the lawn). The sand width (beachDepth), the walkable
// sand edge (coastLimit), the ground rings and the ocean shader all reuse the
// same lift, so grass → beach → shallows stay one continuous coast.
const capeAmp=.30, capeIn=31, capeRise=38, capeFall=47, capeOut=65, toDeg=180/Math.PI
function cape(a){
  const d=a*toDeg, t=Math.min(1,Math.max(0,(d-capeIn)/(capeRise-capeIn))), u=Math.min(1,Math.max(0,(d-capeFall)/(capeOut-capeFall)))
  return capeAmp*(t*t*(3-2*t))*(1-u*u*(3-2*u))
}
export function grassRadius(a){return ripple(a)+cape(a)}
// Shared by the sand mesh, the walkable edge, and the sea's fragment shader.
// The gentler eastern taper lets the broad beach curve back towards the palms.
const beachDepth=8.0, beachLeft=4.2, beachRight=22.7, westSlope=4.31, eastSlope=8.6
function beach(a){
  const x=rx*Math.cos(a)
  if(Math.sin(a)<.36)return 0
  const k=Math.min(1,Math.max(0,(x-beachLeft)/westSlope),Math.max(0,(beachRight-x)/eastSlope))
  return beachDepth*k*k*(3-2*k)
}
export function shore(x,z){
  const a=Math.atan2((z-center)/rz,x/rx)
  return (Math.hypot(x/rx,(z-center)/rz)-grassRadius(a))*radius
}
export function coastLimit(x,z){return 1.24+beach(Math.atan2((z-center)/rz,x/rx))}
export function floorAt(x,z) {
  if(onBridge(x,z)||onShipyard(x,z))return .113
  if(Math.abs(x+11)<1.58&&z>2.24&&z<8.69)return .105
  if(z>4.73&&z<8.48&&Math.abs(x+3.346+(z-4.88)*.12)<1.05)return .097
  return -(Math.min(.18,Math.max(0,(shore(x,z)+.18)*.48)))
}

// Cached per season: the snow lawn is a different canvas, not a re-skin.
const lawns=new Map()
function lawnTexture(snow=false) {
  if(lawns.has(snow))return lawns.get(snow)
  const r=randomSequence(6)
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=3072
  const ctx=canvas.getContext('2d')
  ctx.scale(48,48);ctx.translate(32,46)
  ctx.fillStyle=snow?'#f4f8ff':'#a4d959';ctx.fillRect(-32,-46,64,64)
  function spot(x,z,a,b,c,rot=0) {
    ctx.beginPath();ctx.ellipse(x,z,a,b,rot,0,TAU);ctx.fillStyle=c;ctx.fill()
  }
  function haze(x,z,w,d,c){
    ctx.save(); ctx.translate(x,z); ctx.scale(w,d)
    let shade=ctx.createRadialGradient(0,0,.15,0,0,1)
    shade.addColorStop(0,c);shade.addColorStop(1,'transparent')
    ctx.fillStyle=shade;ctx.fillRect(-1,-1,2,2);ctx.restore()
  }
  // Meadow color variation, little sprigs and clover.
  for(let i=0;i<970;i++){
    haze(r()*54-27,r()*44-37,1+r()*2,1+r()*1.5,r()<.58?(snow?'#cfe2f7cc':'#34b9683b'):(snow?'#ffffffaa':'#dff94455'))
  }
  for(let i=0;i<33500;i++){
    let x=r()*54-27,z=r()*44-37,w=.018+.07*r(),c=r()>.55?(snow?'#dbe9fa':'#80c3418a'):(snow?'#ffffffcc':'#ddf577a3')
    if(i%5===2){
      for(let j=-1;j<2;j++)spot(x+w*j*.97,z+Math.abs(j)*w*.62,w*.37,w*1.18,c,j*.76)
    } else if(i%3){
      spot(x,z,w,w*.55,c)
    } else {
      ctx.beginPath();ctx.moveTo(x-w,z+w*.5);ctx.lineTo(x+w,z+w*.5);ctx.lineTo(x-.1*w,z-w);ctx.fillStyle=c;ctx.fill()
    }
  }
  // Willow forest has cooler, dappled turf. The farm gets a sunnier meadow.
  if(snow){
    // Snow keeps the same layout but swaps turf for cream snow with pale blue drifts.
    haze(-12,-19,14,14,'#bdd3e9a0')
    haze(-9,-15,9,10,'#c9dbee88')
    haze(14,-9,9,7,'#fff1c070')
  }else{
    haze(-12,-19,14,14,'#18854d99')
    haze(-9,-15,9,10,'#2f914666')
    haze(14,-9,9,7,'#ffec5a52')
  }
  const dirt='#f5d48a'
  function paths(edge,c){
    ctx.lineWidth=1.42+edge;ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle=c
    ctx.beginPath();ctx.moveTo(-3.38,5.5);ctx.bezierCurveTo(-3.1,3.4,.1,3.5,-.12,1.15)
    ctx.bezierCurveTo(.1,-2.3,2.9,-2.75,.28,-6.48)
    ctx.bezierCurveTo(-.68,-7.5,-.6,-10,-.6,-10);ctx.stroke()
    ctx.lineWidth=1.32+edge
    ctx.beginPath();ctx.moveTo(-4.4,-2.12);ctx.bezierCurveTo(-4.18,.18,-2.65,-.34,-.9,.88)
    ctx.bezierCurveTo(1.47,1.88,4.5,.18,4.45,-1.58);ctx.stroke()
    for(const line of [
      [[-.6,-9.8],[-1.2,-14,-7,-12,-11,-15.3]],
      [[-.6,-9.2],[1,-15,6,-14,10,-15.58],[13,-16,20,-16,20,-10],[20,-5,18,-2,13,-2],[10,-2,8,-.4,4.05,-.56]],
      [[-4.14,-.53],[-6,.94,-10,1.08,-11,2.82]],
      [[-30,.92],[-11,-5,-9,-6,-11,-11.4],[-11.5,-12.8,-11,-14.18,-11,-15]],
      [[-11,.2],[-13,-3.98,-16.8,-4.76,-16.8,.12]],
      [[-16.73,-2.01],[-17.5,-9,-20,-10,-19.6,-15],[-20.8,-15.4,-22.05,center,-23.4,center]],
      [[13,-2],[11,-.46,11.85,1.62,12,3.83]],
      [[-9.58,-14.48],[-3,-17,-10,-28,-5,-28.9],[.3,-31,1.7,-26.3,3,-24.34]],
      [[-.2,-13.6],[.45,-22,-5,-21.8,-4.8,-28.2]],
      // Connector to the star bank: the same paint, edge strokes, pebbles and
      // grass lip as every other island path — no separate ribbon mesh.
      starPath
    ]){
      ctx.beginPath();ctx.moveTo(...line[0]);for(const seg of line.slice(1))ctx.bezierCurveTo(...seg);ctx.stroke()
    }
    spot(...spring,3.23+edge*.5,3.23+edge*.5,c)
    spot(-.1,1.59,2.28+edge*.5,1.66+edge*.5,c,.13)
    spot(20.55,3.03,1.08,.62,c)
  }
  // Snow on a walked route is not a paint job: it piles along the kerb, thins to a
  // bare trodden track down the middle, and only bridges the road in quiet stretches.
  function roadSnowdrifts(isRoad,isPath){
    const step=.09,kerb=[],sheet=[],track=[]
    const reach=(x,z,d)=>{
      for(let k=0;k<8;k++){
        const a=k*TAU/8
        if(!isPath(x+Math.cos(a)*d,z+Math.sin(a)*d))return false
      }
      return true
    }
    // Two crossing sines give slow along-the-road variation instead of noise.
    const drift=(x,z)=>.5+.5*Math.sin(x*.36+z*.23)*Math.sin(x*.12-z*.31)
    for(let x=-27;x<27;x+=step)for(let z=-37;z<7;z+=step){
      if(!isPath(x,z))continue
      const p=[x,z,drift(x,z)]
      if(reach(x,z,.34))track.push(...p)
      else if(reach(x,z,.22))sheet.push(...p)
      else kerb.push(...p)
    }
    // 1. Kerb drifts: cool blue shading under a rounded crest leaning off the road.
    for(let i=0;i<kerb.length;i+=3){
      const x=kerb[i],z=kerb[i+1],d=kerb[i+2]
      if(r()>.32+d*.64)continue
      const w=.15+r()*.19+d*.13
      spot(x-.035,z+.055,w*1.52,w*1.14,r()<.5?'#c2d5efb8':'#ccdcf0ae',r()*TAU)
      spot(x+.02,z-.012,w,w*.86,r()<.45?'#ffffff':'#f6faff',r()*TAU)
    }
    // 2. Sheets: half-cover with a soft edge, so the road keeps reading as a route.
    for(let i=0;i<sheet.length;i+=3){
      const x=sheet[i],z=sheet[i+1],d=sheet[i+2]
      if(r()>.26+d*.48)continue
      const w=.1+r()*.15
      spot(x-.02,z+.035,w*1.3,w,r()<.5?'#cadcf3a8':'#d8e7f7a0',r()*TAU)
      spot(x,z-.01,w,w*.8,r()<.5?'#fdfefe':'#f1f7ff',r()*TAU)
    }
    // 3. The trodden centre stays warm sand, just dusted where the drift closes in.
    for(let i=0;i<track.length;i+=3){
      const x=track[i],z=track[i+1],d=track[i+2]
      if(r()>.08+d*.3)continue
      const w=.07+r()*.11
      spot(x,z,w,w*.76,'#f4f9ffd8',r()*TAU)
    }
    // 4. Loose grains and the dull sheen of packed snow over the exposed sand.
    for(let i=0;i<9000;i++){
      const x=r()*54-27,z=r()*44-37
      if(!isRoad(x,z))continue
      spot(x,z,.015+.04*r(),.015+.03*r(),r()<.72?'#ffffffb0':'#d9c49a88',r()*TAU)
    }
  }
  paths(.24,'#bfdc5a');paths(.13,'#eacc79');paths(0,dirt)
  // Add pebbles only to the actual paths.
  const px=ctx.getImageData(0,0,3072,3072).data
  const channel=(x,z)=>px[(Math.floor((x+32)*48)+Math.floor((z+46)*48)*3072)*4]
  const isRoad=(x,z)=>channel(x,z)===245
  // The kerb ring paints as 234; together with the sandy body it is "walked surface".
  const isPath=(x,z)=>{const c=channel(x,z);return c===245||c===234}
  if(snow)roadSnowdrifts(isRoad,isPath)
  if(!snow){
    for(let i=0;i<56000;i++){
      let x=r()*50-21.5,z=r()*37-31,w=.02+.065*r()
      if(isRoad(x,z)){
        spot(x,z,w,w*.64,r()<.46?'#ffe5a3':'#eac279',r())
      }
    }
  }
  for(const [x,z,a] of [[-3.95,-.54,.4],[-3.52,-.05,1.6],[-2.95,.16,.15],[3.86,-.22,1.8],[3.31,.24,.16],[-2.76,4.08,.6],[-2.21,3.65,-.1],[1.35,-2.9,-.3],[1.14,-2.17,.38],[1.34,-3.49,1.1]]){
    // Same tread marks, dressed for winter: a cool dip with a firm snow lip.
    if(snow){
      spot(x,z+.055,.34,.25,'#bfd3ec99',a);spot(x,z+.01,.3,.21,'#f8fcff',a)
    }else{
      spot(x,z+.045,.33,.24,'#d6ae68',a);spot(x,z,.34,.25,'#ffe8b0',a)
    }
  }
  let map
  function finish(){
    if(!map){
      map=new T.CanvasTexture(canvas)
      map.flipY=false;map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;map.needsUpdate=true
    }
    return map
  }
  const out={haze,finish}
  lawns.set(snow,out)
  return out
}

// The harbor and the water share one animation value per island.
const seaLevels=new WeakMap()
export const lighthouseSite=[-13.96,-1.2]
export function seaNight(scene){
  if(!seaLevels.has(scene))seaLevels.set(scene,{value:0})
  return seaLevels.get(scene)
}

export function ground(scene) {
  const lawn=lawnTexture(false)
  const {haze,finish}=lawn
  let snowLawn=null,texNormal=null,texSnow=null
  const time={value:0}
  // Add a few extra spokes just on the curving ends of the broad sandy point.
  const angles=[]
  for(let i=0;i<342;i++){
    const a=i/342*TAU
    const steps=a>.5&&a<1.44 ? 4 : 1
    for(let j=0;j<steps;j++)angles.push((i+j/steps)/342*TAU)
  }
  // Concentric rings give the shore its rounded grass lip and sloping beach.
  function layer(profile,mat){
    const pos=[],uv=[],colors=[],index=[],N=angles.length
    profile.forEach(([extra,y,color],j)=>{
      for(let i=0;i<N;i++){
        const a=angles[i],rad=Math.max(.0001,grassRadius(a)+(extra+(extra>.25?beach(a):0))/radius)
        const x=rad*rx*Math.cos(a),z=rad*rz*Math.sin(a)+center
        pos.push(x,y,z);uv.push((x+32)/64,(z+46)/64)
        const c=new T.Color(color);colors.push(c.r,c.g,c.b)
        if(j){let k=(j-1)*N+i,l=(j-1)*N+(i+1)%N;index.push(k,l,k+N,k+N,l,l+N)}
      }
    })
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    geo.setIndex(index);geo.computeVertexNormals()
    const obj=mesh(scene,geo,mat);obj.receiveShadow=true;return obj
  }
  const grass=new T.MeshStandardMaterial({vertexColors:true,roughness:1})
  layer([[-30,0,0xffffff],[-.4,0,0xffffff],[-.18,0,0xffffff],[-.035,-.04,0xfffae7],[.04,-.15,0xc7dbac],[.05,-.22,0xacb985]],grass)
  layer([[-30,-.19,0xffdb8d],[.06,-.18,0xe6ae5c],[.22,-.18,0xffdc8e],[1.15,-.18,0xffdfa0],[1.34,-.24,0xfacd79],[1.68,-.36,0xf2b061],[2.15,-.6,0xc1c685]],new T.MeshStandardMaterial({vertexColors:true}))
  // Sea bands follow the actual coastline. Glints and foam move independently.
  // These helpers mirror ripple/cape/beach/grassRadius above one-for-one; the
  // grass edge, sand width, walkable limit and shallow-water band therefore
  // share a single headland coastline.
  const coastGLSL=`
    float rippleRadius(float a){return 1.+clamp(.85-sin(a),0.,1.)*(.032*cos(4.*a+.8)+.035*sin(7.*a)+.024*cos(9.*a));}
    float cape(float a){
      float d=a*${toDeg.toFixed(6)};
      float t=clamp((d-${capeIn.toFixed(1)})/${(capeRise-capeIn).toFixed(1)},0.,1.);
      float u=clamp((d-${capeFall.toFixed(1)})/${(capeOut-capeFall).toFixed(1)},0.,1.);
      return ${capeAmp.toFixed(2)}*(t*t*(3.-2.*t))*(1.-u*u*(3.-2.*u));
    }
    float grassRadius(float a){return rippleRadius(a)+cape(a);}
    float beachW(float a){
      if(sin(a)<.36)return 0.;
      float x=${rx.toFixed(1)}*cos(a);
      float k=min(1.,min(max(0.,(x-${beachLeft.toFixed(1)})/${westSlope.toFixed(2)}),max(0.,(${beachRight.toFixed(1)}-x)/${eastSlope.toFixed(2)})));
      return ${beachDepth.toFixed(1)}*k*k*(3.-2.*k);
    }
  `
  const oceanMat=new T.ShaderMaterial({
    uniforms:{time,night:seaNight(scene)},vertexShader:`
    varying vec2 p;
    void main(){ p=position.xz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader:`
    uniform float time,night; varying vec2 p;
    vec3 palette(vec3 day,vec3 moon){return mix(day,moon,night);}
    float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.545);}
    ${coastGLSL}
    void main(){
      vec2 q=(p-vec2(0.,-14.95))/vec2(26.4,20.45);
      float a=atan(q.y,q.x);
      float coast=grassRadius(a);
      float extra=beachW(a);
      float shore=(length(q)-coast)*23.-extra;
      float d=shore+.041*sin(a*46.+time)+.036*sin(a*15.-time)+.042*cos(time*1.5);
      vec3 shallows=palette(vec3(.28,.86,.69),vec3(.008,.153,.225));
      vec3 lagoon=palette(vec3(.01,.56,.68),vec3(.005,.055,.151));
      vec3 deep=palette(vec3(.012,.34,.61),vec3(.004,.017,.072));
      vec3 c=mix(shallows,lagoon,smoothstep(1.5,3.65,d));
      c=mix(c,deep,smoothstep(3.,9.,d+.22*sin(p.x*1.1+time*.5)));
      float sea=smoothstep(1.57,1.69,d);
      c=mix(palette(vec3(.97,1.,.87),vec3(.105,.377,.524)),c,sea);
      float foam=(1.-smoothstep(.018,.06,abs(d-1.89-.05*cos(time*1.6))))*smoothstep(-.4,.5,sin(23.*a+.3*sin(time)));
      c+=palette(vec3(.24,.15,.13),vec3(.035,.192,.263))*foam;
      float swell=sin(p.x*.825+p.y*.2+sin(p.y*.62+time*.4))*cos(p.y*1.11+sin(p.x*.82+time*.35));
      c+=palette(vec3(.018,.045,.04),vec3(.001,.008,.021))*swell;
      float crest=sin(2.7*p.y+.77*sin(p.x*1.76+time*.5)+swell+time*.78);
      c+=palette(vec3(.08,.05,.02),vec3(.003,.015,.032))*(1.-smoothstep(.8,.95,crest))*max(0.,swell);
      vec2 grid=vec2(1.02*p.x+time*.06+.45*sin(p.y*2.),p.y*1.92+.16*sin(p.x*3.6+time));
      vec2 cell=floor(grid);
      float rand=hash(cell);
      vec2 f=fract(grid)-.5+vec2(.18*sin(rand*14.6),.3*cos(hash(cell+3.11)*12.));
      float l=length(f*vec2(.321+rand*.18,1.));
      float glint=(1.-smoothstep(.016,.073,l))*smoothstep(.42,.76,rand)*(.69+.31*sin(2.*time+30.*rand));
      c+=palette(vec3(.58,.51,.48),vec3(.055,.232,.327))*glint;
      if(rand>.91){
        float flash=max(0.,sin(time*2.37+30.*rand));
        float star=abs(f.x*f.y)*33.+length(f*vec2(1.4,1.));
        c+=palette(vec3(.965,.97,.94),vec3(.155,.413,.619))*(1.-smoothstep(.0,.29*flash+.002,star))*flash;
      }
      if(night>0.){
        // Cool wave tops ring the beach. Break the reflected lantern into
        // short horizontal ripples in the narrow channel between the piers.
        c+=vec3(.004,.061,.087)*night*smoothstep(.65,1.,crest)*(1.-smoothstep(1.8,3.8,d));
        vec2 lamp=p-vec2(${lighthouseSite[0]},${lighthouseSite[1]});
        float lane=(1.-smoothstep(.063,.711,abs(lamp.x+.14*swell)))*smoothstep(3.2,5.,lamp.y)*(1.-smoothstep(5.,10.,lamp.y));
        float ripple=sin(12.*p.y+time*1.6+2.4*swell+crest);
        c+=vec3(.247,.122,.028)*night*lane*(.09+.91*smoothstep(.55,.99,ripple));
      }
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`
  })
  const water=new T.PlaneGeometry(480,480);water.rotateX(-Math.PI/2)
  mesh(scene,water,oceanMat,0,-.31,0)
  return {time, shade:(x,z,w,d,color='#54491677')=>haze(x,z,w,d,color), finish(){if(!texNormal)texNormal=finish();grass.map=texNormal}, setSeason(theme){
    if(normalizeTheme(theme)==='christmas'){
      if(!snowLawn)snowLawn=lawnTexture(true)
      if(!texSnow)texSnow=snowLawn.finish()
      grass.map=texSnow
    }else{
      if(!texNormal)texNormal=finish()
      grass.map=texNormal
    }
    grass.needsUpdate=true
  }}
}
