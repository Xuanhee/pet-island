import * as T from 'three'
import {group,mesh,box,ball,cyl,stick,batch,TAU,randomSequence} from './shapes.js'
import {xmasTree,giftBox,wreath,xmasLights} from './christmas.js'
import {isChristmas} from './theme.js'

export const librarySpots={
  girl:[-1.18,2.04],pet:[.68,2.94],elf:[.48,-.59],
  lock:[4.43,4.15,-.91,1.12,1.16],steps:[5.13,1.48,1.14,2.41,2.39]
}

const {PI,sin,cos,sqrt}=Math, sides=[-1,1]
const cream=0xfff0c9,milk=0xfff9e9,wheat=0xffce84,gold=0xffb427,lemon=0xffdb48
const oak=0xb66735,honey=0xe79b52,bark=0x743f2b,ink=0x442532,cedar=0x935032
const jade=0x25b79e,pine=0x16827a,sage=0x96d565,leaf=0x4bb45f,forest=0x238856
const coral=0xff7348,pink=0xff92a2,red=0xd84154,plum=0x9961c1

function oval(g,c,x,y,z,w,h,d,n=9){
  return ball(g,c,x,y,z,w,h,d,n)
}
function disc(g,c,x,y,z,w,h,d){
  const o=cyl(g,c,x,y,z,1,1,1,40)
  o.scale.set(w,h,d)
  return o
}
function trim(g,c,x,y,z,r,t,n=32){
  return mesh(g,new T.TorusGeometry(r,t,7,n),c,x,y,z)
}
function pipe(g,c,points,r,n=16){
  const path=new T.CatmullRomCurve3(points.map(x=>new T.Vector3(...x)))
  return mesh(g,new T.TubeGeometry(path,n,r,7),c)
}
function carving(g,c,shape,x,y,z,depth,bevel=.016){
  const geo=new T.ExtrudeGeometry(shape,{depth,bevelSize:bevel,bevelThickness:bevel,bevelSegments:2,curveSegments:10})
  return mesh(g,geo,c,x,y,z)
}
function sprout(g,x,y,z,s){
  for(const sign of sides){
    oval(g,sign<0?leaf:sage,x+sign*s*.25,y+.236*s,z,.195*s,.394*s,.124*s).rotation.z=-sign*.886
  }
}
function blossom(g,x,y,z,r,c=milk){
  const flower=group(g,x,y,z)
  for(let j=0;j<5;j++){
    const a=TAU*j/5
    oval(flower,c,.574*r*sin(a),.574*r*cos(a),0,r*.329,r*.503,r*.209,7).rotation.z=-a
  }
  ball(flower,gold,0,0,.117*r,r*.362)
  return flower
}
function pot(g,x,y,z,s,c=cream){
  const p=group(g,x,y,z)
  p.scale.setScalar(s)
  cyl(p,c,0,.191,0,.261,.179,.381,16)
  cyl(p,c,0,.367,0,.284,.281,.068,16)
  disc(p,bark,0,.411,0,.233,.01,.233)
  for(let i=0;i<9;i++){
    const stem=group(p,0,.39,0)
    stem.rotation.order='YXZ'
    stem.rotation.set(i<6?.715:.257,i*2.399,0)
    const h=.274+.017*i
    oval(stem,[sage,leaf,forest][i%3],0,h,0,.124,h,.056)
  }
}
function vine(g,x,y,z,len){
  for(let i=0;i<len;i++){
    const a=x+.063*sin(.892*i)
    const sign=i%2?1:-1
    oval(g,i%3?leaf:forest,a+sign*.069,y-.178*i,z,.128,.188,.087,7).rotation.z=-sign*.653
  }
}

const back=x=>9-sqrt(196-x*x)
const front=x=>5.257-.86*(x/8)**4-1.368*(x/8)**16
const shadows=[
  [-6.148,-2.66,1.724,.97],[-2.76,-3.37,1.629,.96],[.351,-3.862,1.552,.79],
  [-5.024,1.77,1.974,1.436],[-4.49,3.516,.684,.627],[-7.11,.652,.477,.683],
  [5.113,1.053,1.486,1.89],[4.92,-2.38,2.48,1.311]
]
function daylight(x,z){
  let f=.96-.362*Math.exp(-3*Math.max(0,z-back(x)))
  for(const [cx,cz,a,b] of shadows){
    const u=(x-cx)/a,v=(z-cz)/b
    if(Math.abs(u)<2&&Math.abs(v)<2)f*=1-.53*Math.exp(-.72*(u**4+v**4))
  }
  return f
}
function cabin(g){
  // Every floorboard is cut to the round wall and the curved front sill.
  const outline=new T.Shape()
  outline.moveTo(-8,-back(-8))
  for(let i=-16;i<=16;i++)outline.lineTo(i*.5,-back(i*.5))
  for(let i=16;i>=-16;i--)outline.lineTo(i*.5,-front(i*.5))
  outline.closePath()
  carving(g,oak,outline,0,-.406,0,.279,.097).rotation.x=-PI/2
  for(let i=0;i<26;i++){
    const x0=-8+i*16/26,x1=x0+16/26
    const cuts=[-6,-1.476+i%3*.692,1.156+i%3*.739,6]
    for(let j=0;j<3;j++){
      const geo=new T.PlaneGeometry(1,1,4,12)
      const p=geo.attributes.position,colors=[]
      for(let k=0;k<p.count;k++){
        const x=(x1+x0)/2+p.getX(k)*(x1-x0-.017)
        const z0=j===0?back(x):cuts[j]+.008,z1=j===2?front(x):cuts[j+1]-.008
        const z=.5*(z0+z1)-p.getY(k)*(z1-z0)
        p.setXYZ(k,x,-z,0)
        const f=daylight(x,z)
        colors.push(f,f,f)
      }
      geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
      mesh(g,geo,[0xffc578,0xf6b469,0xf9ba73,0xfdbf79][(i+3*j)%4]).rotation.x=-PI/2
    }
  }
  const edge=Array.from({length:39},(_,i)=>-8+16*i/38)
  for(const y of [-.057,-.28])pipe(g,y<-.1?bark:honey,edge.map(x=>[x,y,front(x)]),.074,48)
  const sweep=Math.asin(8/14)
  for(let i=0;i<32;i++){
    const a=sweep*((i+.5)/16-1),x=14*sin(a),z=back(x)
    const h=4.213+(z+5)*.548
    const p=group(g,x,0,z)
    p.rotation.y=-a
    box(p,[0xd78b4e,0xd5894c,0xe69c5a,0xe09152][i%4],0,h/2,-.104,.541,h,.338,.058)
    if(i%2===0)box(p,0xe8a25b,-.142,.54*h,.067,.042,h*.711,.012)
    for(const y of [.176,h-.14])box(p,y<1?oak:cedar,0,y,.064,.551,.263,.513,.072)
  }
  for(const s of sides){
    const x=s*7.924
    box(g,cedar,x,1.057,.192,.236,2.114,5.519,.069)
    box(g,honey,x,2.17,.192,.317,.16,5.682,.07)
    for(let j=0;j<6;j++){
      const post=group(g,x,0,-2.36+1.039*j)
      const h=j===0?5.364:2.32
      cyl(post,oak,0,h*.5,0,.186,.208,h,11)
      ball(post,honey,0,h,0,.198)
    }
  }
}
const spines=[0x2da595,coral,0x298d62,0x448fc2,pink,red,plum,gold,0x6cac3f]

function shelf(g,x,y,z,w,rows,angle,rng){
  const p=group(g,x,y,z)
  p.rotation.y=angle
  const h=.272+rows*.807
  box(p,bark,0,h/2,-.253,w,h,.17,.041)
  for(const side of sides){
    box(p,oak,side*(w/2-.073),h/2,0,.155,h,.754,.047)
    box(p,honey,side*(w/2-.073),h/2,.365,.105,h-.062,.074,.032)
  }
  for(let j=0;j<=rows;j++){
    const y=.201+.807*j
    box(p,j===rows?honey:oak,0,y,0,w+.129,.137,.817,.052)
    box(p,0xf7b967,0,y+.016,.416,w+.117,.057,.047,.023)
    if(j===rows)break
    let x=-w/2+.198
    const width=.178+rng()*.079
    const pile=rows>2 && j%2===1
    const count=Math.floor((w-.386)/width)-(pile?4:0)
    for(let i=0;i<count;i++){
      const c=spines[Math.floor(rng()*spines.length)],h=.423+.259*rng(),d=.275+rng()*.071
      const a=x+width*.5
      box(p,c,a,y+.072+h/2,d-.176,width-.011,h,.354,.021)
      box(p,i%3===0?lemon:cream,a,y+.151,d+.006,width*.873,.043,.019)
      if(i%3!==0)box(p,i%2?cream:gold,a,y+h*.81,d+.006,width*.893,.032,.021)
      if(i%4===1)ball(p,wheat,a,y+.131+h*.365,d+.009,width*.231,width*.231,.017,6)
      x+=width
    }
    if(pile)books(p,x+width*2,y+.071,.063,Math.min(.976,4*width))
  }
  for(const s of sides)beadCap(p,s*(w*.5-.084),h,.113)
  return p
}
function beadCap(g,x,y,r){
  ball(g,honey,x,y+.019,0,r)
  ball(g,gold,x,y+r*.842,0,r*.503)
}
function windowSeat(g,outside){
  const x=-2.69,y=2.627,z=-4.294,a=.19
  const frame=group(g,x,y,z),view=group(outside,x,y,z)
  frame.rotation.y=view.rotation.y=a
  function inset(parent,c,r,z){
    cyl(parent,c,0,0,z,r,r,.084,48).rotation.x=PI/2
  }
  inset(frame,bark,1.527,.01)
  trim(frame,honey,0,0,.119,1.426,.118,48)
  trim(frame,cream,0,0,.161,1.286,.06,48)
  inset(view,0x6adbf9,1.277,.152)
  oval(view,lemon,.621,.517,.218,.27,.27,.041,15)
  for(const [x,y] of [[-.62,.521],[.35,.042]]){
    for(let i=-1;i<=1;i++)oval(view,milk,x+i*.19,y-.073*Math.abs(i),.219,.207,.211-.089*Math.abs(i),.028)
  }
  oval(view,0x76ca46,.318,-.481,.242,.797,.415,.031,19)
  oval(view,0x3db975,-.378,-.553,.274,.714,.446,.038,19)
  oval(view,0x47aac4,.039,-.93,.292,.764,.326,.033,17)
  box(frame,cream,0,0,.337,2.59,.086,.087,.034)
  box(frame,cream,0,0,.334,.086,2.593,.093,.031)
  for(const s of sides)vine(frame,1.418*s,.597,.297,s<0?7:4)
  const seat=group(g,x,0,z+.843)
  seat.rotation.y=a
  box(seat,oak,0,.381,0,3.014,.736,1.135,.104)
  box(seat,honey,0,.75,0,3.242,.182,1.258,.088)
  box(seat,jade,0,.911,.051,3.061,.236,1.157,.114)
  for(const s of sides){
    box(seat,honey,.743*s,.384,.568,1.376,.473,.091,.044)
    ball(seat,cedar,.743*s,.384,.641,.079)
    const pillow=group(seat,.957*s,1.263,-.13)
    pillow.rotation.set(-.466,.026,.245*s)
    box(pillow,s<0?coral:lemon,0,0,0,.747,.723,.347,.172)
    blossom(pillow,0,0,.181,.234)
  }
}

function books(g,x,y,z,s){
  const p=group(g,x,y,z)
  p.scale.setScalar(s)
  for(const [i,c] of [red,jade,0xffce4d].entries()){
    const b=group(p,0,.088+.176*i,0)
    b.rotation.y=-.239+i*.171
    box(b,c,0,0,0,.908,.168,.604,.037)
    box(b,cream,.023,0,.017,.879,.084,.596,.021)
  }
}

function rug(g,x,z,w,d,c,trim){
  const r=group(g,x,0,z)
  for(const [inner,outer,shade] of [[.946,1,trim],[.902,.946,cream],[.764,.902,c],[.736,.764,cream],[0,.736,c]]){
    const geo=new T.RingGeometry(inner,outer,64,inner?2:12)
    geo.scale(w,d,1)
    const colors=[],p=geo.attributes.position
    for(let i=0;i<p.count;i++){
      const f=daylight(x+p.getX(i),z-p.getY(i))
      colors.push(f,f,f)
    }
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    mesh(r,geo,shade,0,.007,0).rotation.x=-PI/2
  }
  const stamp=new T.CircleGeometry(1,10)
  for(let j=0;j<38;j++){
    const a=j*TAU/38
    const leaf=mesh(r,stamp,j%2?cream:lemon,.832*w*sin(a),.009,.832*d*cos(a))
    leaf.rotation.order='YXZ'
    leaf.rotation.set(-PI/2,a+.697,0)
    leaf.scale.set(.117,.066,1)
  }
  return r
}

function reading(g){
  const t=group(g,-5.037,0,1.67)
  t.rotation.y=.146
  rug(g,-5.18,2.092,2.298,2.074,0xf48d69,0xc25444)
  for(const s of sides)for(const k of sides)
    stick(t,bark,[s*1.18,0,k*.674],[s*.986,1.27,k*.493],.099,.147)
  disc(t,oak,0,1.163,0,1.886,.228,1.26)
  disc(t,honey,0,1.304,0,1.917,.147,1.291)
  disc(t,wheat,0,1.381,0,1.754,.018,1.139)
  // One illustrated book, opened towards the reader.
  const pages=group(t,.013,1.416,.197)
  pages.rotation.y=-.082
  for(const s of sides){
    const page=group(pages)
    page.rotation.z=.117*s
    box(page,pine,s*.441,0,0,.892,.105,1.225,.041)
    box(page,cream,s*.431,.113,0,.825,.174,1.133,.069)
    box(page,milk,s*.429,.205,0,.807,.047,1.086,.021)
    for(let i=0;i<5;i++){
      box(page,0xde9959,s*.435,.239,.431-i*.112,.612-.044*(i%2),.016,.044)
    }
    if(s<0)blossom(page,-.45,.244,-.293,.193,pink).rotation.x=-PI/2
    else{
      oval(page,leaf,.423,.248,-.236,.179,.021,.127)
      oval(page,sage,.55,.249,-.298,.131,.021,.156)
    }
  }
  books(t,1.262,1.396,-.134,.834)
  const lamp=group(t,-1.212,1.403,-.185)
  disc(lamp,bark,0,.045,0,.318,.082,.311)
  cyl(lamp,gold,0,.379,0,.066,.094,.703)
  ball(lamp,cream,0,.712,0,.242)
  cyl(lamp,forest,0,.874,0,.239,.469,.401,22)
  trim(lamp,lemon,0,.676,0,.466,.036).rotation.x=PI/2
  sprout(lamp,0,1.076,0,.405)
  for(const [x,z,s] of [[-4.549,3.496,1],[-7.087,1.891,.913]]){
    const stool=group(g,x,0,z)
    stool.scale.setScalar(s)
    cyl(stool,oak,0,.315,0,.326,.49,.611,21)
    disc(stool,honey,0,.606,0,.599,.217,.567)
    oval(stool,jade,0,.745,0,.559,.189,.538,17)
    blossom(stool,0,.928,0,.171).rotation.x=-PI/2
  }
  pot(g,-7.092,0,.215,1.926,cream)
}
const loft=3.148
function landing(g,rng){
  const platform=group(g,4.909,loft,-2.09)
  box(platform,cedar,0,-.17,0,5.886,.327,2.858,.101)
  box(platform,honey,0,-.018,0,5.994,.116,2.912,.053)
  box(platform,gold,0,-.174,1.433,5.856,.062,.051,.023)
  for(let i=-7;i<=7;i++)box(platform,wheat,.368*i,.041,0,.357,.046,2.705,.021)
  for(const x of [-2.592,2.616]){
    cyl(platform,cedar,x,-1.636,1.119,.198,.232,3.044,14)
    cyl(platform,oak,x,-.426,1.119,.294,.257,.224,14)
    cyl(platform,honey,x,-3.047,1.119,.292,.365,.224,14)
    vine(platform,x,-.178,1.45,7)
  }
  shelf(g,3.52,loft+.047,-2.918,2.973,2,-.146,rng)
  shelf(g,6.311,loft+.047,-2.282,2.269,2,-.296,rng)
  pot(g,2.402,loft+.033,-1.64,1.109,cream)
  pot(g,3.891,0,-1.108,1.327,pine)
  books(g,3.089,.009,-.966,.889)
  for(const [a,b] of [[2.128,3.584],[5.278,7.619]]){
    const n=Math.ceil((b-a)/.394)
    for(let i=0;i<=n;i++){
      const x=a+(b-a)*i/n
      const thick=i===0||i===n
      cyl(g,thick?cedar:oak,x,loft+.481,-.917,thick?.112:.064,thick?.113:.067,.918,11)
      if(thick){
        ball(g,gold,x,loft+1.027,-.917,.151)
        sprout(g,x,loft+1.128,-.917,.318)
      }
    }
    box(g,honey,(a+b)/2,loft+.88,-.917,b-a+.186,.146,.183,.067)
  }
}

function gate(g){
  const [x,y,z]=librarySpots.lock
  const door=group(g,x,loft+.069,z)
  for(let i=-3;i<=3;i++){
    const h=1.572-.055*i*i
    box(door,i%2?pine:jade,i*.202,h/2,0,.199,h,.164,.072)
  }
  for(const h of [.137,.955])box(door,cedar,0,h,.111,1.439,.151,.097,.041)
  const lock=group(g,x,y,z+.27)
  lock.rotation.x=-.29
  const u=new T.CurvePath()
  const p=(x,y)=>new T.Vector3(x,y,0)
  u.add(new T.LineCurve3(p(-.283,-.046),p(-.283,.218)))
  u.add(new T.CubicBezierCurve3(p(-.283,.218),p(-.283,.614),p(.283,.614),p(.283,.218)))
  u.add(new T.LineCurve3(p(.283,.218),p(.283,-.046)))
  mesh(lock,new T.TubeGeometry(u,26,.084,10),gold)
  box(lock,0xbc591d,0,-.177,.036,1.038,.773,.334,.161)
  box(lock,gold,0,-.126,.063,1.036,.743,.361,.159)
  box(lock,lemon,0,-.095,.206,.927,.624,.155,.077)
  oval(lock,ink,0,-.036,.287,.116,.119,.036,14)
  const key=new T.Shape()
  key.moveTo(0,-.057);key.lineTo(.085,-.315);key.lineTo(-.085,-.315);key.closePath()
  carving(lock,ink,key,0,0,.283,.019,.007)
  box(lock,cream,-.275,.126,.293,.192,.048,.022,.011)
}

function leafPortal(scene){
  const [x,y,z]=librarySpots.lock
  const portal=group(scene,x,y,z+.091),frame=group()
  portal.rotation.x=-.284
  portal.scale.y=1.166
  trim(frame,forest,0,0,0,.785,.114,46)
  trim(frame,sage,0,0,.047,.787,.086,46)
  trim(frame,lemon,0,0,.089,.721,.028,46)
  for(const s of sides){
    for(let j=0;j<5;j++){
      const a=j*.294+.25
      oval(frame,j%2?sage:leaf,s*.787*sin(a),.791*cos(a),.136,.064,.155,.058,10).rotation.z=-s*(a+1.07)
    }
    sprout(frame,.644*s,-.726,.071,.68)
    blossom(frame,.667*s,-.538,.219,.14,s===1?cream:pink)
    blossom(frame,.533*s,-.695,.171,.079,lemon)
  }
  sprout(frame,0,.721,.021,.52)
  blossom(frame,0,.795,.196,.16,cream)
  portal.add(batch(frame))
  // Concentric rings recede into the opening. Raised ribbons rotate just above
  // that surface, so their paths visibly spiral away from the leafy frame.
  const bowl=new T.RingGeometry(.001,.732,48,13)
  const p=bowl.attributes.position
  const depth=r=>.409*r*r-.141
  for(let i=0;i<p.count;i++)p.setZ(i,depth(Math.hypot(p.getX(i),p.getY(i))))
  const clock={value:0}
  const whirl=new T.ShaderMaterial({
    uniforms:{clock},
    vertexShader:`varying vec2 pt;
    void main(){
      pt=position.xy/.732;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
    fragmentShader:`varying vec2 pt;uniform float clock;
    void main(){
      float r=length(pt);
      float a=atan(pt.y,pt.x)-clock*1.43;
      float strand=sin(3.*a-18.*r+.33*sin(clock*1.76+8.*r));
      float shine=smoothstep(.03,1.,strand);
      vec3 shade=mix(vec3(.004,.168,.083),vec3(.067,.992,.438),.284*r+.716*shine);
      shade+=vec3(.51,.91,.21)*smoothstep(.741,.992,r);
      shade+=vec3(.72,1.,.51)*(1.-smoothstep(.079,.29,r));
      gl_FragColor=vec4(shade,1.);
      #include <colorspace_fragment>
    }`
  })
  mesh(portal,bowl,whirl)
  const spires=group()
  for(let i=0;i<3;i++){
    const points=Array.from({length:24},(_,j)=>{
      const u=j/23,r=.157+.521*u,a=TAU*i/3+6*r+.45
      return [r*cos(a),r*sin(a),depth(r)+.064]
    })
    pipe(spires,0xcfff76,points,.023,28)
    ball(spires,milk,...points[23],.04)
    for(const j of [4,15,18])ball(spires,cream,...points[j],.027)
  }
  const spin=batch(spires)
  spin.castShadow=spin.receiveShadow=false
  spin.material.emissive.set(0x92e91a)
  portal.add(spin)
  const glow=mesh(portal,new T.PlaneGeometry(2.484,2.484),new T.ShaderMaterial({
    uniforms:{clock},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`varying vec2 pt;
    void main(){
      pt=position.xy;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
    fragmentShader:`varying vec2 pt;uniform float clock;
    void main(){
      float r=length(pt);
      float aura=1.-smoothstep(0.,.487,abs(r-.749));
      float glint=1.-smoothstep(.0,.29,.77*r+1.88*sqrt(abs(pt.x*pt.y)));
      gl_FragColor=vec4(.46,1.,.319,glint+.484*aura*aura*(.86+.14*sin(3.1*clock)));
    }`
  }),0,0,.217)
  glow.renderOrder=2
  portal.visible=false
  return (t,open)=>{
    portal.visible=open
    if(!open)return
    clock.value=t
    spin.rotation.z=1.43*t
    spin.position.z=.01*cos(t*3.13)
  }
}

function spiral(g){
  const centre=group(g,5.13,0,1.14)
  const start=-1.416,angle=5.063,n=18,step=angle/n
  const pos=(a,r,y)=>[r*sin(a),y,r*cos(a)]
  const flight=u=>pos(start+angle*u,2.033,.955+loft*u)
  // Each oak tread is a bevelled sector with a lighter nose. Its neighbours
  // meet on a radial riser and the handrail follows the same helix.
  for(let i=0;i<n;i++){
    const a=start+i*step,b=a+step
    const tread=new T.Shape()
    tread.absarc(0,0,2.062,a-PI/2,b-PI/2,false)
    tread.absarc(0,0,.429,b-PI/2,a-PI/2,true)
    tread.closePath()
    const y=loft*(i+1)/n
    carving(centre,i%2?honey:0xffbd67,tread,0,y-.174,0,.141,.02).rotation.x=-PI/2
    stick(centre,cedar,pos(a,.466,y-.079),pos(a,2.026,y-.079),.052,.058)
    stick(centre,cream,pos(a+.015,.596,y-.027),pos(a+.015,1.968,y-.027),.021)
    if(i===0 || (i%2===1&&i<16)){
      const base=pos(a+.063,2.016,y-.034),end=flight((i+.224)/n)
      stick(centre,cedar,base,end,i===0?.102:.046)
      const [x,h,z]=end
      ball(centre,i===0?gold:honey,x,h,z,i===0?.166:.095)
    }
  }
  const railEnd=(PI-.073-start)/angle
  const samples=Array.from({length:37},(_,i)=>railEnd*i/36)
  pipe(centre,bark,samples.map(flight),.071,42)
  pipe(centre,gold,samples.map(u=>pos(start+angle*u,2.031,1.014+loft*u)),.022,42)
  cyl(centre,cedar,0,1.462,0,.329,.47,2.919,19)
  for(let j=0;j<9;j++){
    const a=TAU*j/9
    cyl(centre,j%2?oak:0xa75a2f,.358*sin(a),1.453,.358*cos(a),.093,.141,2.906,9)
  }
  trim(centre,honey,0,2.847,0,.449,.069).rotation.x=PI/2
  cyl(centre,wheat,0,2.967,0,.449,.468,.11,24)
  pot(centre,0,3.026,0,.871,cream)
}

function pendant(g,x,y,z){
  const lamp=group(g,x,y,z)
  cyl(lamp,bark,0,.673,0,.025,.026,1.186,8)
  oval(lamp,lemon,0,-.096,0,.266,.388,.266,14)
  cyl(lamp,oak,0,.219,0,.151,.386,.198,14)
  cyl(lamp,honey,0,.311,0,.082,.187,.133,14)
  trim(lamp,gold,0,.119,0,.389,.04).rotation.x=PI/2
  trim(lamp,oak,0,-.407,0,.173,.04).rotation.x=PI/2
  for(let j=0;j<7;j++){
    const a=TAU*j/7
    oval(lamp,j%2?leaf:sage,.211*sin(a),.237,.211*cos(a),.112,.101,.156).rotation.y=a
  }
  ball(lamp,gold,0,-.521,0,.074)
}

function decor(g){
  const branch=[[-7.58,4.22,-2.25],[-6.764,4.526,-2.431],[-5.042,4.43,-3.128],[-3.709,4.312,-3.67],[-2.873,4.013,-3.861]]
  pipe(g,cedar,branch,.123)
  pipe(g,cedar,[[2.17,4.46,-3.93],[1.673,4.238,-3.517],[.188,4.074,-3.237],[-1.396,4.185,-3.801]],.103)
  for(const [x,y,z] of [...branch,[.188,4.075,-3.236],[-1.326,4.217,-3.816],[1.117,4.256,-3.437]]){
    for(let j=0;j<5;j++){
      const a=TAU*j/5
      oval(g,[forest,leaf,sage,leaf,forest][j],x+.23*sin(a),y+.061+.163*cos(a),z,.308,.167,.202,8).rotation.z=-a
    }
  }
  pendant(g,-4.703,3.464,-2.994)
  pendant(g,-.912,3.208,-3.32)
  for(const [x,y,z,n] of [[-7.414,4.232,-2.427,9],[-5.228,4.273,-3.001,5],[.449,4.196,-3.422,3],[1.644,4.078,-3.498,9]]){
    vine(g,x,y,z,n)
  }
}
function carpetEmblem(g){
  // Two embroidered leaves and a book echo the motifs on the reading desk.
  for(const s of sides){
    const path=new T.Shape()
    path.moveTo(.033*s,-.486)
    path.quadraticCurveTo(s*.427,-.201,s*.884,-.362)
    path.lineTo(.884*s,.694)
    path.quadraticCurveTo(s*.463,.839,s*.033,.564)
    path.closePath()
    mesh(g,new T.ShapeGeometry(path),0xc7e989,0,.011,.18).rotation.x=-PI/2
    const leaf=mesh(g,new T.CircleGeometry(1,18),0xa9e47b,.241*s,.011,-.924)
    leaf.rotation.order='YXZ'
    leaf.rotation.set(-PI/2,-.853*s,0)
    leaf.scale.set(.168,.361,1)
  }
}
function fairyLights(scene){
  const pixels=new Uint8Array(32*32*4)
  for(let k=0;k<1024;k++){
    const x=(k%32-15.5)/16,y=(Math.floor(k/32)-15.5)/16
    const w=Math.max(0,1-x*x-y*y)
    pixels.set([255,224,113,Math.round(182*w**3)],k*4)
  }
  const tex=new T.DataTexture(pixels,32,32)
  tex.magFilter=T.LinearFilter
  tex.needsUpdate=true
  const material=new T.SpriteMaterial({map:tex,depthWrite:false,blending:T.AdditiveBlending})
  const lamps=[[-4.703,3.446,-2.711],[-.912,3.186,-3.041],[-6.264,2.153,1.951]].map(pos=>{
    const halo=new T.Sprite(material)
    halo.position.set(...pos)
    scene.add(halo)
    return halo
  })
  const star=new T.Shape()
  star.moveTo(0,1)
  for(let i=1;i<8;i++){
    const r=i%2?.236:1,a=i*PI/4
    star.lineTo(sin(a)*r,cos(a)*r)
  }
  star.closePath()
  const sparks=new T.InstancedMesh(new T.ShapeGeometry(star),new T.MeshBasicMaterial({color:0xfff9b1,side:T.DoubleSide}),22)
  sparks.instanceMatrix.setUsage(T.DynamicDrawUsage)
  sparks.boundingSphere=new T.Sphere(new T.Vector3(0,2,0),10)
  scene.add(sparks)
  const tmp=new T.Object3D(),rng=randomSequence(193)
  const dust=Array.from({length:sparks.count},(_,i)=>{
    const x=i<2?4.43+(i-.5)*.848:rng()*13-6.5
    const z=i<2?-.119:rng()*4.171-1.647
    return {x,z,phase:rng()*TAU,y:i<2?4.348-.501*i:.56+rng()*2.7}
  })
  const update=t=>{
    lamps.forEach((light,i)=>light.scale.setScalar(1.679+.052*cos(t*2.249+i)))
    dust.forEach(({x,z,phase,y},i)=>{
      const fixed=i<2,u=t*1.722+phase
      tmp.position.set(x+(fixed?0:.196*sin(u*.47)),y+(fixed?0:.289*cos(u*.372)),z)
      const r=fixed?.136*Math.max(0,cos(t*2.717+i*PI))**4:.053*(.5+.5*sin(u))**2
      tmp.rotation.set(-.7,0,.086*sin(u))
      tmp.scale.set(r*.73,r,1)
      tmp.updateMatrix()
      sparks.setMatrixAt(i,tmp.matrix)
    })
    sparks.instanceMatrix.needsUpdate=true
  }
  update(0)
  return update
}

export function buildLibrary(scene){
  const g=group(),outside=group(),rng=randomSequence(3120)
  cabin(g)
  shelf(g,-5.926,0,-2.808,3.182,4,.461,rng)
  shelf(g,.417,0,-3.994,2.849,4,-.053,rng)
  windowSeat(g,outside)
  reading(g)
  const carpet=rug(g,-.126,1.444,2.736,2.971,0x75c480,forest)
  carpetEmblem(carpet)
  landing(g,rng)
  spiral(g)
  const entrance=group()
  gate(entrance)
  const locked=batch(entrance)
  decor(g)
  // Christmas overlay: a tree in the front-right corner, presents at its foot,
  // a wreath above the middle shelf and a gift beside the reading-desk book.
  const xg=group()
  xmasTree(xg,{x:6.55,y:0,z:3.55,scale:.62})
  giftBox(xg,{x:5.92,y:0,z:3.92,w:.34,h:.28,d:.34,color:0xe5324c,ribbon:0xffc654}).rotation.y=.3
  giftBox(xg,{x:7.02,y:0,z:2.98,w:.28,h:.24,d:.28,color:0x2f8f5b,ribbon:0xffc654}).rotation.y=-.4
  wreath(xg,{x:.417,y:3.86,z:-4.85,r:.28,rotY:-.053})
  giftBox(xg,{x:-3.69,y:1.39,z:1.9,w:.26,h:.22,d:.26,color:0xffc654,ribbon:0xe5324c}).rotation.y=.24
  const coords=[]
  const palette=[0xffdb70,0xfff6e8,0xff5062,0x3fa36a]
  const add=(list,off)=>list.forEach(([x,y,z],i)=>coords.push([x,y,z,palette[(i+off)%4]]))
  add([[7.08,.28,3.77],[6.12,.43,3.7],[6.81,.58,3.07],[6.66,.73,3.98],[6.27,.89,3.37],[6.93,1.04,3.49],[6.36,1.19,3.79],[6.53,1.34,3.33],[6.71,1.49,3.7],[6.4,1.64,3.55]],0)
  add([[-1.25,3.28,-4.26],[-1.59,3.75,-4.2],[-2.07,4.07,-4.11],[-2.63,4.18,-4],[-3.2,4.07,-3.89],[-3.68,3.75,-3.8],[-4.01,3.28,-3.73]],1)
  const room=batch(g)
  room.name='treehouse-library'
  const view=batch(outside)
  view.castShadow=view.receiveShadow=false
  const xmas=batch(xg)
  xmas.name='library christmas'
  xmas.visible=false
  scene.add(room,view,locked,xmas)
  const lights=fairyLights(scene),portal=leafPortal(scene)
  const xmasGlow=xmasLights(scene,coords)
  function setTheme(theme){
    const on=isChristmas(theme)
    xmas.visible=on
    xmasGlow.node.visible=on
  }
  return {
    update(t,happy,open=false){
      lights(t)
      locked.visible=!open
      portal(t,open)
      xmasGlow.update(t)
    },
    setTheme
  }
}
