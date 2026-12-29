import * as T from 'three'
import {group,box,ball,cyl,stick,mesh,batch,TAU,randomSequence} from './shapes.js'
import {xmasTree,giftBox,wreath,xmasLights} from './christmas.js'
import {isChristmas} from './theme.js'

export const girlSpot=[-.53,1.3]
export const petSpots=[[1.0,1.91],[-2.37,-.88],[4.28,.16],[-3.29,3.52],[2.55,3.85]]
// World-space centre, followed by the half extents in the camera plane.
export const furniture={
  bed:[-5.765,1.17,-2.77,1.53,1.769],
  cabinet:[-3.024,1.49,-3.53,1.15,1.35],
  sofa:[-5.78,.73,2.23,1.95,1.57],
  table:[.93,.79,-1.8,2.01,1.39],
  kitchen:[4.94,1.69,-4.06,2.99,1.82],
  nest:[5.66,1.19,2.42,2.187,2.22]
}

const {PI,sin,cos}=Math, sides=[-1,1]
const cream=0xfff4d9, milk=0xfffbed, butter=0xffd16f, gold=0xffae26
const pink=0xff8898, rose=0xe74862, blush=0xffc2b3, coral=0xf56c4e
const mint=0x70d4bb, jade=0x2ba9a1, teal=0x227677, blue=0x6abbe3
const bark=0x9d5333, oak=0xc57843, honey=0xe9a460, pine=0xffc681
const leaf=0x7dbf50, fern=0x299762, ink=0x492734, purple=0xb891de

function ring(g,c,x,y,z,r,d,n=24){
  return mesh(g,new T.TorusGeometry(r,d,6,n),c,x,y,z)
}
function disk(g,c,x,y,z,w,h,d,n=32){
  const a=cyl(g,c,x,y,z,1,1,1,n)
  a.scale.set(w,h,d)
  return a
}
function oval(g,c,x,y,z,w,h,d,n=10){
  return ball(g,c,x,y,z,w,h,d,n)
}
function star(g,c,x,y,z,r){
  const outline=new T.Shape()
  for(let i=0;i<10;i++){
    const a=i*PI/5,d=r*(i%2 ? .568 : 1)
    if(i)outline.lineTo(sin(a)*d,cos(a)*d)
    else outline.moveTo(0,d)
  }
  outline.closePath()
  return mesh(g,new T.ExtrudeGeometry(outline,{depth:r*.12,bevelSize:r*.081,bevelThickness:r*.114,bevelSegments:2}),c,x,y,z)
}
function flower(g,x,y,z,r,c=milk,a=0){
  const bloom=group(g,x,y,z)
  bloom.rotation.x=a
  for(let i=0;i<6;i++){
    const theta=TAU*i/6
    oval(bloom,c,.596*r*sin(theta),.596*r*cos(theta),0,r*.297,r*.485,r*.166,8).rotation.z=-theta
  }
  oval(bloom,gold,0,0,.12*r,r*.377,r*.377,r*.219)
  return bloom
}
function paw(g,c,x,y,z,r,a=0){
  const p=group(g,x,y,z)
  p.rotation.x=a
  oval(p,c,0,-.17*r,0,r*.544,r*.397,.082*r)
  for(let j=0;j<4;j++){
    const angle=(j-1.5)*.629
    oval(p,c,.751*r*sin(angle),.786*r*cos(angle)-.094*r,0,.172*r,.244*r,.083*r,7).rotation.z=-angle*.74
  }
}
function plant(g,x,y,z,s,c=cream){
  const p=group(g,x,y,z)
  p.scale.setScalar(s)
  cyl(p,c,0,.19,0,.257,.188,.38,18)
  cyl(p,c,0,.354,0,.28,.276,.079,18)
  cyl(p,bark,0,.398,0,.237,.237,.024,16)
  for(let n=0;n<9;n++){
    const a=n*2.399
    const b=group(p,0,.366,0)
    b.rotation.order='YXZ'
    b.rotation.y=a
    b.rotation.x=n<6 ? .735+.157*cos(a*3) : .307
    const h=n<6 ? .321 : .42
    oval(b,n%3===0?fern:n%3===1?leaf:0x56b964,0,h,0,.134,h,.068)
  }
}
function books(g,x,y,z,size=1){
  const pile=group(g,x,y,z)
  pile.scale.setScalar(size)
  const covers=[jade,coral,butter]
  covers.forEach((c,i)=>{
    const b=group(pile,0,.069+.138*i,0)
    b.rotation.y=.093*i-.137
    box(b,c,0,0,0,.625,.136,.413,.028)
    box(b,cream,.018,0,.013,.604,.074,.41)
  })
}

// Diffuse shadows stay under furniture even on tablets with shadow maps off.
const shadeSpots=[
  [-5.76,-2.736,1.64,1.93,.56],[-3.024,-3.81,1.22,.853,.51],
  [-5.78,1.91,2.02,1.02,.55],[-5.57,3.927,1.07,.66,.35],
  [-7.18,.14,.62,.6,.47],
  [.93,-1.8,1.47,1.06,.38],[-.69,-1.73,.54,.65,.45],[2.54,-1.73,.54,.65,.45],
  [4.94,-4.08,3.01,.96,.52],[6.79,.52,.95,1.0,.5],[5.62,3.01,1.45,1.01,.62],
  [3.9,2.49,.68,.47,.26]
]
function warmth(x,z){
  const wall=Math.min(z+5,8-Math.abs(x))
  let f=1-.37*Math.exp(-Math.max(wall,0)*4)
  for(const [cx,cz,w,d,v] of shadeSpots){
    const u=Math.abs((x-cx)/w),q=Math.abs((z-cz)/d)
    if(u<2&&q<2)f*=1-v*Math.exp(-.95*(u**4+q**4))
  }
  return f
}

function shell(g){
  // Staggered warm pine boards over a cutaway foundation.
  box(g,bark,0,-.279,0,16.24,.264,10.26,.097)
  box(g,honey,0,-.164,0,16.3,.24,10.32,.093)
  box(g,oak,0,-.061,0,16,.09,10)
  const tile=[0xf8bc7c,0xf6bb78,0xfbc17d,0xffcb87,0xfcc383]
  const rng=randomSequence(82),grain=new T.CircleGeometry(1,12)
  for(let row=0;row<16;row++){
    const z=-5+(row+.5)*.625
    for(let col=-1;col<5;col++){
      const left=-8+3.2*col+(row%3)*1.0667
      const x0=Math.max(-8,left),x1=Math.min(8,left+3.2)
      if(x1-x0<.1)continue
      const x=(x0+x1)/2
      const geo=new T.PlaneGeometry(x1-x0-.016,.61,16,4)
      const p=geo.attributes.position,colors=[]
      for(let i=0;i<p.count;i++){
        const px=x+p.getX(i),pz=z-p.getY(i)
        const s=warmth(px,pz)+.044*cos(pz*44+.7*sin(px*2.26+pz*2))
        colors.push(s,s,s*.97)
      }
      geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
      mesh(g,geo,tile[(row*7+col*3+5)%5],x,0,z).rotation.x=-PI/2
      if(x1-x0>2.5){
        const dx=x+.648*(rng()*2-1),dz=z+.216*(rng()*2-1)
        for(let j=0;j<2;j++){
          const knot=mesh(g,grain,j?0xffcf92:0xf1b170,dx+.177*j,.003,dz-.052*j)
          knot.scale.set(.32+.15*j,.016,1)
          knot.rotation.x=-PI/2
        }
      }
    }
  }
  box(g,0xef9b56,0,-.034,5.017,16.19,.096,.107,.034)
  box(g,0xffe8c1,0,2.088,-5.103,16,.24+3.95,.241)
  for(let k=-18;k<=18;k++)box(g,0xffdbac,k*.446,2.647,-4.977,.222,3.118,.019)
  box(g,0xfab36a,0,.537,-4.922,16,1.082,.13)
  for(let i=-17;i<=17;i++)box(g,0xffdf9d,i*.456,.567,-4.844,.439,.946,.09,.043)
  for(const y of [.113,1.063])box(g,honey,0,y,-4.807,16,.127,.18,.043)
  box(g,bark,0,4.126,-5.013,16.074,.112,.433,.043)
  box(g,honey,0,4.207,-5.03,16.211,.167,.446,.071)
  for(const s of sides){
    const x=s*7.998
    box(g,oak,x,.483,0,.228,.975,10.063,.066)
    box(g,honey,x,1.009,0,.325,.153,10.107,.065)
    box(g,oak,x,2.104,-4.927,.321,4.241,.449,.076)
    box(g,honey,x,2.101,-4.779,.348,4.136,.24,.087)
    box(g,honey,x,2.086,-4.3,.232,4.124,1.324,.102)
    for(let j=0;j<3;j++){
      box(g,honey,x,1.736-j*.454,-3.367+.45*j,.277,3.474-j*.901,.663,.092)
    }
    box(g,oak,x,.49,4.91,.328,1.118,.337,.049)
    ball(g,pine,x,1.112,4.91,.16)
  }
}

function windowView(g,daylight){
  const w=group(g,-.554,2.51,-4.901)
  box(w,oak,0,0,0,3.18,2.422,.175,.073)
  box(w,cream,0,0,.084,3.07,2.33,.142,.067)
  const sky=group(daylight,w.position.x,w.position.y,w.position.z)
  box(sky,0x75d9ff,0,0,.166,2.861,2.088,.075,.036)
  // The little rolling hills are framed by a pair of tied scalloped drapes.
  oval(sky,0xffdc52,.618,.494,.209,.265,.265,.035,17)
  for(const [cx,cy] of [[-.641,.411],[.33,.066]]){
    for(let i=-1;i<=1;i++)oval(sky,milk,cx+.211*i,cy-.103*Math.abs(i),.217,.231,.208-.096*Math.abs(i),.029)
  }
  box(sky,0x31c7bc,0,-.77,.226,2.785,.55,.051)
  oval(sky,0x88cd56,-.48,-.65,.236,.977,.471,.033,19)
  oval(sky,0x59bc61,.544,-.677,.257,.827,.513,.037,19)
  oval(sky,0x2eb783,-.261,-.848,.276,1.0,.239,.034,18)
  for(const dx of [-1.431,0,1.431])box(w,milk,dx,0,.298,.104,2.19,.101,.038)
  box(w,milk,0,.021,.301,2.923,.092,.112,.029)
  box(w,honey,0,-1.14,.314,3.347,.132,.59,.054)
  stick(w,oak,[-1.966,1.32,.425],[1.966,1.32,.425],.047)
  for(const s of sides){
    ball(w,butter,s*1.978,1.32,.425,.096)
    for(let i=0;i<4;i++){
      const u=i-1.5,dx=s*(1.338+.142*u),c=i%2 ? 0x42bda9 : mint
      oval(w,c,dx-.082*s,.588,.361+.06*cos(u*3),.198,.852,.135).rotation.z=.227*s
      oval(w,c,dx,-.658,.435+.058*cos(u*3),.178,.472,.161).rotation.z=s*.156*u
    }
    oval(w,butter,s*1.383,-.178,.459,.364,.101,.159)
    flower(w,s*1.284,-.183,.648,.141)
  }
  for(let j=-5;j<=5;j++){
    oval(w,j%2 ? 0x42bda9 : mint,j*.274,1.154,.513,.192,.222,.135)
  }
  plant(w,-.774,-1.063,.456,.61,pink)
}
function bunting(g){
  const colors=[coral,cream,jade,pink,butter,blue,cream,rose,jade]
  const path=new T.QuadraticBezierCurve3(
    new T.Vector3(-7.69,3.95,-4.622),new T.Vector3(-5.21,2.883,-4.449),new T.Vector3(-2.766,3.871,-4.622))
  mesh(g,new T.TubeGeometry(path,20,.021,6),bark)
  colors.forEach((c,i)=>{
    const u=(i+.5)/colors.length,p=path.getPoint(u)
    const b=group(g,p.x,p.y,p.z)
    b.rotation.z=Math.atan2(path.getTangent(u).y,path.getTangent(u).x)
    const s=new T.Shape()
    s.moveTo(-.207,0);s.lineTo(.207,0);s.lineTo(0,-.404);s.closePath()
    mesh(b,new T.ExtrudeGeometry(s,{depth:.024,bevelSize:.009,bevelThickness:.01,bevelSegments:1}),c)
  })
  const clock=group(g,-2.997,2.587,-4.851)
  for(const [c,r,z] of [[bark,.498,0],[coral,.471,.042],[cream,.394,.082]]){
    cyl(clock,c,0,0,z,r,r,.088,30).rotation.x=PI/2
  }
  for(let i=0;i<12;i++){
    const a=i*TAU/12
    ball(clock,i%3 ? honey : bark,.313*sin(a),.313*cos(a),.126,i%3 ? .021 : .036)
  }
  stick(clock,ink,[0,0,.142],[.174,.138,.142],.026)
  stick(clock,ink,[0,0,.142],[-.128,.108,.142],.027)
  ball(clock,coral,0,0,.149,.054)
  // Two pendant stars over the head of the bed.
  for(const [x,y,r] of [[-7.089,2.641,.272],[-4.517,2.496,.217]]){
    stick(g,honey,[x,3.687,-4.718],[x,y,-4.718],.023)
    star(g,gold,x,y,-4.663,r).rotation.z=.14*x
  }
}

function bed(g){
  const b=group(g,-5.765,0,-2.736)
  b.scale.z=.96
  for(const s of sides)for(const k of sides){
    box(b,oak,s*1.312,.318,k*1.63,.214,.631,.221,.053)
  }
  box(b,bark,0,.294,0,2.766,.195,3.561,.085)
  box(b,honey,0,.46,0,2.951,.37,3.632,.118)
  box(b,milk,0,.691,0,2.79,.473,3.463,.209)
  // A bunny headboard with soft ears.
  box(b,honey,0,1.053,-1.693,2.937,1.237,.278,.133)
  oval(b,honey,0,1.537,-1.693,1.419,.597,.139,18)
  for(const s of sides){
    const ear=group(b,s*.486,2.029,-1.715)
    ear.rotation.z=-s*.228
    oval(ear,cream,0,.22,0,.227,.434,.14,14)
    oval(ear,blush,0,.253,.112,.113,.301,.061,13)
  }
  oval(b,cream,0,1.557,-1.608,1.122,.513,.162,21)
  for(const s of sides){
    oval(b,ink,s*.226,1.792,-1.457,.062,.079,.039)
    oval(b,pink,s*.406,1.691,-1.468,.088,.041,.039)
  }
  oval(b,rose,0,1.708,-1.436,.075,.046,.042)
  for(const s of sides){
    const cushion=group(b,s*.601,1.059,-.987)
    cushion.rotation.set(-.34,-.018,-s*.079)
    box(cushion,blush,0,0,0,1.259,.428,.835,.207)
    box(cushion,milk,0,.053,.005,1.212,.47,.82,.216)
  }
  // Puffy quilt and folded top hem.
  box(b,rose,0,.764,.531,2.938,.537,2.316,.213)
  box(b,pink,0,.868,.518,2.896,.506,2.298,.229)
  box(b,0xffbec1,0,1.089,-.403,2.849,.216,.351,.101)
  for(let i=-4;i<=4;i++)oval(b,cream,i*.287,1.109,-.227,.17,.032,.089)
  for(let i=-1;i<=1;i++)for(let j=0;j<2;j++)
    flower(b,i*.805+.155*(j-.5),1.126,.207+.77*j,.212,cream,-PI/2)
  box(b,honey,0,.549,1.743,2.992,.454,.192,.071)
  for(const s of sides){
    box(b,pine,s*1.389,.528,1.742,.224,.656,.238,.063)
    ball(b,honey,s*1.389,.909,1.741,.142)
    const shoe=group(b,1.982+s*.204,.051,1.369)
    shoe.rotation.y=.334+s*.103
    oval(shoe,rose,0,0,0,.153,.049,.259)
    oval(shoe,pink,0,.053,-.103,.154,.098,.166)
    flower(shoe,0,.151,-.109,.072,milk,-PI/2)
  }
  star(b,butter,1.029,1.371,-.642,.331).rotation.set(-.487,.053,-.241)
}

// The crown and bevel are separate faces, with bright and dark cuts that
// stay legible when an individual jewel is only a few pixels wide.
function jewel(g,x,y,color,w,h,n,angle=0){
  const vertices=[],tints=[]
  const pt=(i,r,z)=>[w*r*sin(i*TAU/n+angle),h*r*cos(i*TAU/n+angle),z]
  function facet(a,b,c,f){
    vertices.push(...a,...b,...c)
    for(let j=0;j<3;j++)tints.push(f,f,f)
  }
  for(let i=0;i<n;i++){
    const a=pt(i,1,0),b=pt(i+1,1,0),c=pt(i,.57,.091),d=pt(i+1,.57,.091)
    facet(a,c,b,i%2 ? .69 : 1.72)
    facet(b,c,d,i%2 ? 1.45 : .86)
    facet(d,c,[0,0,.107],1.38)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(tints,3))
  geo.computeVertexNormals()
  mesh(g,geo,color,x,y,.059)
  oval(g,milk,x-w*.34,y+h*.325,.166,.041,.024,.014,7).rotation.z=.64
}

function gemCabinet(g,scene){
  const stand=group(g,furniture.cabinet[0],0,-3.81)
  for(const s of sides)box(stand,bark,s*.922,.166,.489,.17,.33,.185,.04)
  box(stand,honey,0,.368,0,2.212,.397,1.482,.092)
  box(stand,cream,0,.364,.726,2.063,.295,.103,.048)
  for(const s of sides)ball(stand,oak,s*.643,.364,.807,.073)
  box(stand,oak,0,1.133,-.308,2.196,1.249,.854,.066)
  box(stand,pine,0,1.792,-.275,2.287,.133,1.022,.065)
  const tray=group(stand,0,1.165,.364)
  tray.rotation.x=-.366
  box(tray,honey,0,0,-.1,2.238,1.394,.31,.111)
  box(tray,butter,0,0,.049,2.14,1.299,.076,.036)
  box(tray,0x323960,0,0,.086,2.055,1.218,.052,.025)
  box(tray,pine,0,-.005,.154,2.084,.057,.158,.025)
  const display=group(tray,0,0,.066)
  const items={}
  const slot=id=>items[id]=group(display)
  jewel(slot('amethyst'),-.755,.296,0xa450ff,.153,.264,6)
  jewel(slot('emerald'),-.261,.297,0x13cf83,.213,.216,8,PI/8)
  jewel(slot('ruby'),.25,.297,0xff2056,.211,.214,11)
  jewel(slot('catseye'),.753,.298,0xffb40b,.184,.229,14)
  oval(items.catseye,0x914022,.753,.298,.172,.027,.144,.012)
  jewel(slot('diamond'),0,-.297,0x32ceff,.291,.261,4)
  for(const s of sides){
    const metal=slot(s<0?'silver':'gold')
    const bar=mesh(metal,new T.CylinderGeometry(.266,.365,.212,4),s<0?0xc2daed:gold,s*.618,-.313,.165)
    bar.geometry.rotateY(PI/4).scale(1,1,.674)
    bar.rotation.x=.315
    box(metal,s<0?milk:butter,s*.618,-.218,.292,.342,.031,.024,.01)
    star(items.diamond,cream,s*.295,-.163,.151,.064)
  }
  // Leave a muted impression in unfilled slots so finding the first of
  // each treasure lights up its own position in the room.
  const gems=Object.entries(items).map(([id,g])=>{
    const gem=batch(g)
    g.matrixWorld.decompose(gem.position,gem.quaternion,gem.scale)
    scene.add(gem)
    return [id,gem.material]
  })
  display.removeFromParent()
  function updateDisplay(bag){
    for(const [id,mat] of gems){
      const owned=bag[id]>0
      mat.color.set(owned?0xffffff:0x3f476a)
      mat.emissive.set(owned?0x000000:0x484c6e)
    }
  }
  // Mushroom reading lamp.
  const lamp=group(stand,-.727,1.861,-.203)
  lamp.scale.setScalar(.803)
  disk(lamp,oak,0,.048,0,.289,.082,.283)
  cyl(lamp,cream,0,.33,0,.115,.188,.544,14)
  oval(lamp,butter,0,.553,0,.397,.122,.384,17)
  mesh(lamp,new T.SphereGeometry(.422,20,10,0,TAU,0,PI/2),coral,0,.569,0).scale.y=.85
  for(let i=0;i<6;i++){
    const a=i*TAU/6
    ball(lamp,milk,.326*sin(a),.755,.326*cos(a),.082)
  }
  books(stand,.059,1.863,-.073,.798)
  plant(stand,.733,1.86,-.255,.725,jade)
  return {lamp,updateDisplay}
}

function kitchen(g){
  const k=group(g,4.15,0,-4.053)
  // Glazed square tiles above the worktop.
  box(k,0x8ac9b2,0,2.097,-.637,4.524,1.984,.204)
  for(let j=-4;j<=4;j++)for(let i=0;i<4;i++)
    box(k,j%3===i%2?0xfff3cd:0xe3f8e8,.491*j,1.514+i*.454,-.518,.468,.438,.082,.033)
  box(k,teal,0,.23,0,4.314,.354,1.422,.086)
  box(k,jade,0,.758,0,4.39,1.144,1.478,.064)
  for(const [x,w] of [[-1.824,.66],[-1.107,.674],[-.363,.712],[1.821,.652]]){
    box(k,mint,x,.744,.746,w,.976,.102,.046)
    box(k,0x91e5bf,x,.744,.803,w-.163,.772,.037,.017)
    ball(k,gold,x,1.022,.844,.067)
  }
  box(k,honey,0,1.312,0,4.525,.184,1.616,.073)
  box(k,cream,0,1.399,0,4.573,.116,1.632,.053)
  // Enamel basin and curved gooseneck tap.
  box(k,teal,-1.28,1.458,.14,1.414,.057,.839,.028)
  box(k,0x92dfea,-1.28,1.486,.144,1.184,.041,.643,.02)
  const pipe=new T.CatmullRomCurve3([
    new T.Vector3(-1.38,1.44,-.295),new T.Vector3(-1.38,1.989,-.295),
    new T.Vector3(-1.321,2.11,-.12),new T.Vector3(-1.24,2.014,.074),new T.Vector3(-1.24,1.893,.081)])
  mesh(k,new T.TubeGeometry(pipe,14,.048,7),0x528c9b)
  for(const s of sides){
    cyl(k,0x93cfcf,-1.389+s*.277,1.524,-.272,.074,.074,.123)
    ball(k,s<0 ? coral : blue,-1.389+s*.277,1.621,-.272,.074)
  }
  plant(k,-.293,1.461,-.135,.772,butter)
  // Oven door, chunky knobs and a tomato-red casserole.
  box(k,cream,.735,.741,.737,1.391,1.104,.16,.069)
  box(k,ink,.735,.625,.827,1.233,.669,.079,.036)
  box(k,0x65444b,.735,.61,.865,.969,.406,.053,.025)
  box(k,oak,.735,.931,.941,1.05,.084,.106,.034)
  for(const x of [.237,.487,.982,1.232]){
    cyl(k,teal,x,1.154,.849,.081,.081,.088,14).rotation.x=PI/2
    box(k,milk,x,1.183,.895,.022,.067,.02)
  }
  box(k,0x55414f,.844,1.488,.074,1.584,.065,1.073,.03)
  for(const [x,z,r] of [[.598,.038,.446],[1.344,-.194,.194],[1.344,.305,.175]]){
    disk(k,ink,x,1.523,z,r,.041,r)
    ring(k,0x866277,x,1.546,z,r*.754,.024).rotation.x=PI/2
  }
  const pot=group(k,.598,1.561,.055)
  cyl(pot,rose,0,.259,0,.449,.374,.485,23)
  ring(pot,coral,0,.486,0,.442,.04).rotation.x=PI/2
  for(const s of sides)box(pot,coral,.458*s,.362,0,.333,.1,.184,.046)
  oval(pot,coral,0,.531,0,.454,.16,.449,20)
  oval(pot,ink,0,.727,0,.129,.086,.129)
  flower(pot,0,.248,.421,.128)
  // Dishes and spice jars.
  box(k,honey,-1.138,2.813,-.319,2.173,.13,.606,.058)
  for(let i=0;i<4;i++)
    cyl(k,[cream,blush,milk,cream][i],-1.693,2.92+.067*i,-.287,.302,.24,.089,21)
  for(let i=0;i<3;i++){
    const x=-1.181+.399*i,h=[.51,.356,.416][i]
    cyl(k,[pink,butter,jade][i],x,2.874+h/2,-.324,.166,.171,h,16)
    cyl(k,oak,x,2.918+h,-.324,.187,.187,.08,16)
    box(k,cream,x,2.91+h*.484,-.157,.191,.129,.038,.017)
  }
  box(k,teal,.865,3.56,-.417,.869,.764,.456,.06)
  const hood=new T.CylinderGeometry(.613,1.134,.541,4)
  hood.rotateY(PI/4).scale(1,1,.58)
  mesh(k,hood,mint,.865,3.201,-.327)
  box(k,jade,.865,2.933,-.344,1.726,.166,1.014,.067)
  for(let i=0;i<3;i++)ball(k,[coral,cream,butter][i],1.13+i*.146,2.938,.173,.036)
  // Retro freezer with tiny souvenir magnets.
  const fridge=group(g,7.078,0,-4.02)
  box(fridge,0x2ca79f,0,1.539,0,1.477,2.994,1.476,.207)
  box(fridge,teal,0,1.483,.548,1.446,2.811,.426,.122)
  box(fridge,0x8ee5c5,0,1.032,.734,1.478,1.796,.351,.159)
  box(fridge,0x8ee5c5,0,2.475,.734,1.478,1.021,.351,.157)
  for(const y of [1.407,2.462])box(fridge,milk,-.464,y,.937,.094,.526,.125,.043)
  box(fridge,cream,.16,2.382,.918,.584,.536,.045,.02).rotation.z=.154
  flower(fridge,.171,2.357,.939,.166,coral)
  ball(fridge,gold,.106,2.618,.96,.071)
  star(fridge,butter,.277,1.554,.918,.193).rotation.z=.154
  paw(fridge,pink,-.139,1.073,.925,.207)
  plant(fridge,.179,3.047,-.141,.845,cream)
}

function mug(g,x,y,z,c){
  cyl(g,c,x,y+.136,z,.151,.131,.266,16)
  disk(g,bark,x,y+.269,z,.119,.01,.119,16)
  ring(g,c,x+.137,y+.147,z,.091,.028,14)
}
function dining(g){
  const t=group(g,.93,0,-1.76)
  for(const s of sides)for(const k of sides)
    stick(t,oak,[s*.812,0,k*.536],[s*.716,1.029,k*.396],.073,.104)
  disk(t,oak,0,1.011,0,1.333,.164,.941,44)
  disk(t,pine,0,1.109,0,1.368,.092,.984,44)
  for(const s of sides){
    const chair=group(t,1.656*s,0,.092)
    chair.rotation.y=-s*1.172
    for(const side of sides){
      for(const k of sides)stick(chair,oak,[side*.346,.016,.352*k],[side*.298,.63,.298*k],.061,.079)
      stick(chair,honey,[side*.314,.489,-.313],[side*.342,1.377,-.434],.059,.077)
    }
    box(chair,honey,0,.556,0,.869,.163,.841,.08)
    box(chair,mint,0,.668,0,.765,.16,.694,.078)
    box(chair,pine,0,1.275,-.437,.892,.389,.161,.072)
    flower(chair,0,1.281,-.344,.121)
    disk(t,coral,s*.769,1.164,.057,.404,.017,.397)
    disk(t,cream,s*.769,1.19,.057,.352,.051,.341)
    ring(t,butter,s*.769,1.218,.057,.274,.014).rotation.x=PI/2
    mug(t,.613*s,1.156,-.522,s<0?milk:jade)
  }
  box(t,cream,0,1.163,0,.691,.024,1.869,.01)
  for(const s of sides)box(t,coral,.269*s,1.179,0,.049,.014,1.861)
  cyl(t,jade,0,1.288,.067,.357,.196,.216,20)
  ring(t,cream,0,1.395,.067,.35,.037).rotation.x=PI/2
  for(let i=0;i<4;i++){
    const a=i*PI/2,x=i===3?0:.194*sin(a),y=i===3?1.64:1.441,z=.067+(i===3?0:.191*cos(a))
    ball(t,[gold,coral,leaf,rose][i],x,y,z,.172)
    stick(t,bark,[x,y+.108,z],[x+.037,y+.228,z],.019)
    oval(t,fern,x-.037,y+.196,z,.094,.032,.043).rotation.z=-.503
  }
}
function rug(g,x,z,w,d,c,trim){
  const mat=group(g,x,0,z)
  for(const [r0,r1,color] of [[.962,1,trim],[.85,.962,c],[.818,.85,cream],[0,.818,c]]){
    const geo=new T.RingGeometry(r0,r1,54,r0?1:11)
    geo.scale(w,d,1)
    const p=geo.attributes.position,tint=[]
    for(let i=0;i<p.count;i++){
      const s=warmth(x+p.getX(i),z-p.getY(i))
      tint.push(s,s,s)
    }
    geo.setAttribute('color',new T.Float32BufferAttribute(tint,3))
    mesh(mat,geo,color,0,.007,0).rotation.x=-PI/2
  }
  for(let i=0;i<36;i++){
    const a=i*TAU/36
    oval(mat,cream,.916*w*sin(a),.009,.916*d*cos(a),.054,.003,.023,6).rotation.y=a
  }
  return mat
}

function living(g){
  rug(g,-5.456,2.848,2.038,1.752,0xffac68,0xdc7e4d)
  const couch=group(g,-5.766,0,1.895)
  couch.scale.y=.967
  couch.rotation.y=.105
  for(const s of sides)for(const k of sides)
    stick(couch,bark,[s*1.476,0,.608*k],[s*1.416,.388,.532*k],.086,.121)
  box(couch,teal,0,.426,0,3.725,.522,1.576,.251)
  box(couch,jade,0,1.068,-.514,3.748,1.475,.567,.268)
  for(const s of sides){
    box(couch,0x5bdbbb,s*.774,1.313,-.424,1.536,1.129,.55,.269).rotation.x=-.125
    box(couch,mint,s*.754,.802,.261,1.49,.404,1.186,.194)
    box(couch,jade,s*1.677,.86,.041,.461,.946,1.704,.227)
    const cushion=group(couch,s*1.013,1.275,.058)
    cushion.rotation.set(-.458,-s*.165,s*.286)
    box(cushion,s<0 ? pink : butter,0,0,0,.722,.743,.336,.162)
    if(s<0)flower(cushion,0,0,.174,.267)
    else paw(cushion,cream,0,0,.176,.321)
  }
  const table=group(g,-5.57,0,3.927)
  for(const s of sides)for(const k of sides)
    stick(table,oak,[s*.611,0,k*.337],[s*.509,.663,k*.226],.059,.083)
  disk(table,oak,0,.603,0,1.045,.165,.64)
  disk(table,pine,0,.697,0,1.081,.095,.673)
  books(table,-.366,.747,.058,.933)
  mug(table,.479,.741,.169,rose)
  plant(g,-7.19,0,.274,1.576,blush)
}

function petCorner(g){
  rug(g,5.724,2.604,1.996,1.891,0x79cacc,0x25989d)
  const tree=group(g,6.731,0,.62)
  box(tree,honey,0,.113,0,1.982,.217,1.649,.099)
  for(const [x,z,h] of [[-.512,.19,1.428],[.372,-.249,2.648],[.547,.386,.805]]){
    cyl(tree,pine,x,h/2,z,.129,.129,h,13)
    for(let i=.262;i<h-.04;i+=.12)ring(tree,cream,x,i,z,.125,.019,11).rotation.x=PI/2
    disk(tree,honey,x,h,z,.596,.143,.51)
    disk(tree,butter,x,h+.073,z,.557,.057,.478)
  }
  box(tree,pine,.194,1.724,-.241,1.087,.973,.93,.174)
  cyl(tree,bark,.194,1.693,.218,.347,.347,.038,21).rotation.x=PI/2
  cyl(tree,ink,.194,1.693,.229,.303,.303,.037,21).rotation.x=PI/2
  stick(tree,bark,[.717,2.615,.067],[.717,2.12,.067],.017)
  ball(tree,pink,.717,2.087,.067,.126)
  paw(tree,cream,.372,2.758,-.249,.334,-PI/2)
  // Padded basket with dipped front lip.
  const nest=group(g,5.831,0,3.072)
  nest.rotation.y=-.166
  disk(nest,oak,0,.198,0,1.29,.31,.89)
  for(let i=0;i<4;i++){
    const braid=ring(nest,i%2?pine:honey,0,.133+i*.094,0,1.211+.02*i,.071,33)
    braid.rotation.x=PI/2
    braid.scale.y=.716
  }
  const rim=ring(nest,coral,0,.612,0,1.203,.173,34)
  rim.rotation.x=PI/2
  rim.scale.y=.731
  const p=rim.geometry.attributes.position
  for(let i=0;i<p.count;i++)p.setZ(i,p.getZ(i)+.178*p.getY(i))
  rim.geometry.computeVertexNormals()
  oval(nest,butter,0,.409,.006,1.109,.238,.789,24)
  const pillow=group(nest,.232,.873,-.439)
  pillow.rotation.set(-.321,.048,-.193)
  box(pillow,blush,0,0,0,1.087,.622,.366,.166)
  paw(pillow,rose,0,0,.186,.331)
  star(nest,milk,-.504,.958,-.191,.333).rotation.set(-.479,.021,.219)
  const mat=group(g,3.909,0,2.547)
  mat.rotation.y=-.184
  box(mat,teal,0,.039,0,1.368,.064,.763,.03)
  for(const s of sides){
    const x=.32*s
    cyl(mat,s>0?blue:coral,x,.168,0,.253,.303,.206,22)
    ring(mat,milk,x,.26,0,.253,.034).rotation.x=PI/2
    disk(mat,s>0?0x50cbeb:bark,x,.268,0,.227,.024,.221,17)
    if(s<0)for(let i=0;i<8;i++)ball(mat,i%2?honey:oak,x+.134*sin(i*2.293),.308,.12*cos(i*2.293),.072)
  }
  const toy=group(g,3.926,.229,3.912)
  toy.rotation.z=.533
  ball(toy,rose,0,0,0,.226)
  oval(toy,cream,0,0,0,.234,.142,.234,13)
  oval(toy,jade,0,0,0,.241,.107,.241,13)
}

function eveningSky(){
  const g=group()
  const sky=group(g,-.554,2.51,-4.901)
  box(sky,0x373775,0,0,.166,2.861,2.088,.075,.036)
  const moon=new T.Shape()
  moon.moveTo(.104,.212)
  moon.bezierCurveTo(-.223,.37,-.42,-.187,-.037,-.245)
  moon.quadraticCurveTo(.167,-.272,.229,-.071)
  moon.bezierCurveTo(-.024,-.148,-.138,.087,.104,.212)
  mesh(sky,new T.ShapeGeometry(moon),0xffed95,.589,.438,.228)
  for(const [x,y,r] of [[-.701,.387,.088],[-.336,.61,.048],[-.274,.166,.068],[.861,.604,.046],[.266,.309,.042]]){
    star(sky,cream,x,y,.212,r)
  }
  box(sky,0x235684,0,-.77,.226,2.785,.55,.051)
  oval(sky,0x447290,-.48,-.65,.236,.977,.471,.033,19)
  oval(sky,0x225663,.544,-.677,.257,.827,.513,.037,19)
  oval(sky,0x204065,-.261,-.848,.276,1,.239,.034,18)
  const view=batch(g)
  view.castShadow=view.receiveShadow=false
  view.material=new T.MeshBasicMaterial({vertexColors:true})
  return view
}

// Soft halo around the little bedside light without a post-processing pass.
function nightLight(lamp){
  const size=48,pixels=new Uint8Array(size*size*4)
  for(let k=0;k<size*size;k++){
    const x=(k%size+.5)/size-.5,y=(Math.floor(k/size)+.5)/size-.5
    pixels.set([255,237,195,Math.round(143*Math.max(0,1-4*(x*x+y*y))**3)],k*4)
  }
  const halo=new T.DataTexture(pixels,size,size)
  halo.magFilter=T.LinearFilter
  halo.needsUpdate=true
  const glow=new T.Sprite(new T.SpriteMaterial({map:halo,color:0xffac4b,depthWrite:false,blending:T.AdditiveBlending}))
  glow.position.copy(lamp.position)
  glow.position.y+=.764
  glow.position.z+=.388
  glow.scale.set(3.05,3.05,1)
  return glow
}

export function buildCottage(scene){
  const room=group()
  shell(room)
  const daylight=group()
  windowView(room,daylight)
  const sky=batch(daylight)
  sky.castShadow=sky.receiveShadow=false
  const dusk=eveningSky()
  bunting(room)
  bed(room)
  const {lamp,updateDisplay}=gemCabinet(room,scene),bulb=batch(lamp)
  lamp.getWorldPosition(bulb.position)
  lamp.removeFromParent()
  const glow=nightLight(bulb)
  kitchen(room)
  dining(room)
  living(room)
  petCorner(room)
  const mat=rug(room,-.261,2.179,2.638,2.217,0xffcc5b,0xe59b31)
  const patch=group(mat,0,.011,.48)
  const stamp=(x,z,w,d,a)=>{
    const print=mesh(patch,new T.CircleGeometry(1,20),0xffdf84,x,0,z)
    print.scale.set(w,d,1)
    print.rotation.order='YXZ'
    print.rotation.set(-PI/2,a,0)
  }
  stamp(0,.21,.67,.491,0)
  for(let j=0;j<4;j++){
    const a=(j-1.5)*.629
    stamp(.927*sin(a),.114-.973*cos(a),.214,.304,-a*.74)
  }
  for(let i of [-2,-1,0,1,2]){
    const daisy=flower(mat,1.777*sin(i*1.221),.013,1.504*cos(i*1.221),.194,cream,-PI/2)
    daisy.scale.z=.042
  }
  // Christmas overlay: a little tree under the window, stockings on the footboard,
  // wreaths on the wall and small presents on the table and counter.
  const xg=group()
  xmasTree(xg,{x:.95,y:0,z:-4.02,scale:.55})
  giftBox(xg,{x:.42,y:0,z:-3.7,w:.28,h:.23,d:.28,color:0xe5324c,ribbon:0xffc654}).rotation.y=.32
  giftBox(xg,{x:1.44,y:0,z:-3.66,w:.24,h:.2,d:.24,color:0x2f8f5b,ribbon:0xffc654}).rotation.y=-.36
  wreath(xg,{x:1.5,y:2.62,z:-4.9,r:.3})
  wreath(xg,{x:-3.02,y:2.75,z:-4.9,r:.34})
  for(let i=0;i<3;i++){
    const sx=-6.35+i*.585,c=[0xff5062,0x2f8f5b,0xe5324c][i]
    box(xg,0xfff6e8,sx,.7,-.92,.27,.13,.1,.035)
    box(xg,c,sx,.55,-.915,.22,.3,.075,.028)
    ball(xg,c,sx+.055,.395,-.91,.155,.105,.08,8)
  }
  giftBox(xg,{x:1.35,y:1.155,z:-1.04,w:.3,h:.26,d:.3,color:0x2f8f5b,ribbon:0xffc654}).rotation.y=.4
  giftBox(xg,{x:5.93,y:1.457,z:-3.93,w:.34,h:.28,d:.34,color:0xe5324c,ribbon:0xffc654}).rotation.y=.3
  const coords=[]
  const palette=[0xffdb70,0xff5062,0xfff6e8,0x3fa36a]
  const mini=[[1.42,.25,-3.82],[.59,.41,-3.89],[1.16,.58,-4.41],[1.03,.74,-3.7],[.66,.91,-4.21],[1.21,1.07,-4.06],[.8,1.24,-3.83],[.94,1.4,-4.18]]
  mini.forEach(([x,y,z],i)=>coords.push([x,y,z,palette[i%4]]))
  let prev=null
  for(let i=0;i<9;i++){
    const t=i/8,x=-2.05+3*t,y=3.84+.08*Math.sin(Math.PI*t),z=-4.23
    if(prev)stick(xg,0x2f8f5b,prev,[x,y,z],.026,.026,6)
    prev=[x,y,z]
    coords.push([x,y-.1,z+.02,[0xffdb70,0xfff6e8,0xff5062][i%3]])
  }
  const house=batch(room)
  house.name='cottage'
  const xmas=batch(xg)
  xmas.name='cottage christmas'
  xmas.visible=false
  scene.add(house,sky,dusk,bulb,glow,xmas)
  const xmasGlow=xmasLights(scene,coords)
  function setTheme(theme){
    const on=isChristmas(theme)
    xmas.visible=on
    xmasGlow.node.visible=on
  }
  function setNight(night,bag={}){
    updateDisplay(bag)
    glow.visible=dusk.visible=night
    sky.visible=!night
    bulb.material.emissive.set(night?0xf13b0c:0)
  }
  setNight(false)
  return {setNight,setTheme,update(t){xmasGlow.update(t)}}
}
