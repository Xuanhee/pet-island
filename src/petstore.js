import * as T from 'three'
import {group,mesh,box,ball,cyl,stick,batch,TAU} from './shapes.js'
import {xmasTree,giftBox,wreath,xmasLights} from './christmas.js'
import {isChristmas} from './theme.js'

// Hit target uses camera-plane radii, just like the furniture in the cottage.
export const robotSpot=[0,2.48,-1.80,1.86,1.62]
export const guestSpot=[-1.04,2.72]
export const palSpot=[1.03,2.86]

const {sin,cos,PI}=Math, sides=[-1,1]
const vanilla=0xfff2cf, milk=0xfffdf6, sand=0xffd695, honey=0xf6ac5d, maple=0xc4763b, cocoa=0x924724
const sea=0x278f94, mint=0x68dbbf, jade=0x2db9a8, ice=0xb2f4dd, sky=0x66c4ef, blue=0x307cc0
const gold=0xffbb21, lemon=0xffe956, tangerine=0xfc7a24, coral=0xff6b52, cherry=0xd93b46
const rose=0xff83a3, blush=0xffc2c0, violet=0xab8ee8, lime=0x8ad253, leaf=0x3ca263
const panel=0x182946, ink=0x432530

function wheel(g,c,x,y,z,r,h,n=24){
  return cyl(g,c,x,y,z,r,r,h,n)
}
function loop(g,c,x,y,z,r,w,n=24){
  return mesh(g,new T.TorusGeometry(r,w,6,n),c,x,y,z)
}
function badge(g,c,x,y,z,r,h=.065){
  const b=wheel(g,c,x,y,z,r,h)
  b.rotation.x=PI/2
  return b
}
function patch(g,c,x,y,z,coords,depth=.036,edge=.02){
  const shape=new T.Shape(coords.map(([u,v])=>new T.Vector2(u,v)))
  shape.closePath()
  const geo=new T.ExtrudeGeometry(shape,{depth,bevelThickness:edge,bevelSize:edge,bevelSegments:1})
  return mesh(g,geo,c,x,y,z)
}
function star(g,c,x,y,z,r){
  return patch(g,c,x,y,z,Array.from({length:10},(_,i)=>{
    const a=i*PI/5,d=r*(i%2 ? .55 : 1)
    return [d*sin(a),d*cos(a)]
  }),r*.13,r*.075)
}
function heart(g,c,x,y,z,s){
  const pts=[[0,.21],[.17,.37],[.36,.36],[.48,.22],[.48,.04],[.37,-.12],[0,-.45]]
  return patch(g,c,x,y,z,[...pts,...pts.slice(1,-1).reverse().map(([u,v])=>[-u,v])]
    .map(([u,v])=>[u*s,v*s]),s*.16,s*.069)
}
function paw(g,c,x,y,z,r){
  const b=group(g,x,y,z)
  ball(b,c,0,-.16*r,0,.49*r,.37*r,.088*r,12)
  for(let i=0;i<4;i++){
    const a=(i-1.5)*.619
    ball(b,c,.697*r*sin(a),(.738*cos(a)-.09)*r,0,.163*r,.227*r,.077*r,8).rotation.z=-a*.77
  }
  return b
}
function bow(g,x,y,z,r,c=coral){
  const b=group(g,x,y,z)
  b.scale.setScalar(r)
  for(const s of sides){
    const left=group(b,s*.07,0,0)
    left.rotation.z=s*.22
    cyl(left,c,s*.49,0,0,.48,.16,.93,12).rotation.z=-s*PI/2
    ball(left,c,s*.89,0,0,.199,.48,.476)
    ball(left,milk,s*1.025,.155,.17,.046,.104,.113,7)
  }
  ball(b,gold,0,0,.16,.32,.32,.302)
  return b
}
function fern(g,x,y,z,s){
  const pot=group(g,x,y,z)
  pot.scale.setScalar(s)
  cyl(pot,coral,0,.29,0,.425,.325,.58,18)
  wheel(pot,vanilla,0,.55,0,.454,.153,18)
  wheel(pot,cocoa,0,.629,0,.376,.021,18)
  paw(pot,vanilla,0,.28,.387,.22).rotation.x=-.16
  for(let i=0;i<12;i++){
    const a=i*2.40, stem=group(pot,0,.592,0)
    stem.rotation.order='YXZ'
    stem.rotation.set(i<7?.91+.15*sin(i*7):.387,a,0)
    const h=i<7?.53:.72
    ball(stem,[lime,leaf,0x55c67b][i%3],0,h,0,.196,h,.093,8)
  }
}

// Vertex tints give the fixtures soft contact shadows, even without shadow maps.
function floor(g){
  box(g,cocoa,0,-.303,0,16.27,.291,10.24,.106)
  box(g,honey,0,-.163,0,16.32,.23,10.31,.081)
  box(g,sand,0,-.066,0,16.13,.107,10.14,.049)
  const spots=[[0,-.648,3.03,1.02,.52],[0,2.378,3.26,2.075,.34]]
  for(const s of sides){
    spots.push([5.47*s,-3.76,2.29,1.17,.55],[5.52*s,1.693,1.79,1.69,.54],[7.15*s,-.886,.665,.64,.55])
  }
  for(let i=0;i<16;i++){
    for(let j=0;j<10;j++){
      const x=i-7.5,z=j-4.5
      const tile=new T.PlaneGeometry(.983,.983,5,5)
      const pos=tile.attributes.position,hues=[]
      for(let k=0;k<pos.count;k++){
        const u=x+pos.getX(k),v=z-pos.getY(k)
        let light=1-.26*Math.exp(-4*Math.min(8-Math.abs(u),5+v))
        for(const [a,b,w,d,amount] of spots){
          const r=((u-a)/w)**2+((v-b)/d)**2
          if(r<3)light*=1-amount*Math.exp(-r*r*.84)
        }
        hues.push(light,light,light*.994)
      }
      tile.setAttribute('color',new T.Float32BufferAttribute(hues,3))
      mesh(g,tile,(i+j)%2?0xffdfa9:0xffedca,x,0,z).rotation.x=-PI/2
    }
  }
  const rug=group(g,0,0,2.32)
  for(const [i,c] of [cherry,coral,vanilla,coral,0xff9471].entries()){
    const f=[1,.988,.94,.918,.889][i]
    const mat=wheel(rug,c,0,.002+i*.004,0,1,.005,64)
    mat.scale.set(3.279*f,1,2.17*f)
  }
  for(let i=0;i<40;i++){
    const a=TAU*i/40
    ball(rug,vanilla,3.15*sin(a),.012,2.098*cos(a),.09,.004,.019,6).rotation.y=a
  }
  for(const s of sides){
    for(const dir of sides){
      const print=paw(rug,0xffc49b,s*2.202,.021,dir*.633,.349)
      print.rotation.order='YXZ'
      print.rotation.set(-PI/2,s*dir*.44,0)
      print.scale.z=.06
    }
  }
}

function walls(g){
  box(g,0xd4f6de,0,2.085,-5.093,16.1,4.18,.228)
  for(let i=-15;i<=15;i++)box(g,0xb3ecda,i*.523,2.68,-4.969,.249,3.02,.026)
  box(g,jade,0,.582,-4.88,16,1.164,.202)
  for(const y of [.14,1.16])box(g,ice,0,y,-4.764,16,.134,.137,.029)
  box(g,maple,0,4.146,-5.03,16.363,.214,.385,.078)
  box(g,honey,0,4.248,-5.03,16.372,.151,.394,.06)
  for(const s of sides){
    box(g,honey,s*7.94,2.12,-4.92,.312,4.263,.424,.07)
    box(g,sea,s*7.992,.458,0,.224,.915,10.035)
    for(let i=-9;i<=9;i++)box(g,jade,s*7.852,.48,i*.514,.085,.807,.495,.038)
    box(g,honey,s*7.972,.934,0,.396,.17,10.224,.062)
    box(g,vanilla,s*7.972,.846,0,.312,.105,10.133,.023)
    for(let i=0;i<5;i++){
      const print=paw(g,0x7ad9ba,s*(3.472+i*.946),3.483+.205*(i%2),-4.911,.241)
      print.rotation.z=i%2?.323:-.323
    }
  }
  const w=group(g,0,2.353,-4.807)
  box(w,maple,0,0,0,6.097,2.969,.218,.067)
  box(w,vanilla,0,0,.082,5.961,2.822,.151,.059)
  // Keep the seascape sunlit under the awning.
  const view=group(null,...w.position.toArray())
  box(view,0x8de8ff,0,0,.172,5.686,2.577,.035)
  for(const s of sides){
    ball(view,lime,2.105*s,-.629,.254,.715,.526,.061,14)
    ball(view,leaf,1.482*s,-.718,.282,.86,.453,.057,14)
    for(let i=-1;i<=1;i++)ball(view,milk,(1.899+i*.236)*s,.103,.224,.224,i===0 ? .176 : .119,.037)
    box(w,vanilla,1.271*s,0,.328,.094,2.635,.129,.027)
  }
  box(view,0x41d1df,0,-.955,.341,5.691,.646,.039)
  for(let i=-4;i<=4;i++){
    ball(view,ice,i*.599,-.871+.091*sin(i*4),.374,.166,.021,.012,8)
  }
  box(w,sand,0,-1.342,.226,6.259,.146,.529,.046)
  // Striped canopy with a soft scalloped hem.
  for(let i=-5;i<=5;i++){
    const x=i*.542,c=i%2?coral:milk
    box(w,c,x,1.362,.46,.546,.174,1.068,.047).rotation.x=.56
    box(w,c,x,1.009,.88,.544,.278,.179,.053)
    ball(w,c,x,.926,.876,.274,.196,.089,12)
  }
  return batch(view)
}

function tin(g,x,y,z,c,s=1){
  const can=group(g,x,y,z)
  can.scale.setScalar(s)
  wheel(can,c,0,.295,0,.336,.51,16)
  for(const h of [.055,.567])wheel(can,vanilla,0,h,0,.353,.077,16)
  wheel(can,0xb9ced1,0,.612,0,.314,.019,16)
  const ring=loop(can,milk,0,.639,.043,.09,.025,10)
  ring.rotation.x=-PI/2
  ring.scale.y=1.387
  ball(can,milk,.035,.31,.337,.155,.097,.021,8)
  patch(can,milk,-.122,.31,.335,[[-.083,.079],[0,0],[-.083,-.079]],.012,.009)
  ball(can,ink,.105,.335,.362,.019)
}
function food(g,x,y,z,c,s){
  const bag=group(g,x,y,z)
  bag.scale.setScalar(s)
  box(bag,c,0,.484,0,.861,.968,.577,.136)
  box(bag,vanilla,0,.794,0,.873,.156,.438,.066)
  box(bag,c,0,1.005,0,.889,.166,.218,.062)
  badge(bag,milk,0,.465,.283,.29,.048)
  paw(bag,c,0,.453,.313,.252)
  box(bag,honey,0,.113,.22,.764,.092,.123,.038)
}
function shirt(g,x,y,z,c,skirt=false){
  const t=group(g,x,y,z)
  loop(t,maple,0,.82,0,.131,.034,12)
  for(const s of sides)stick(t,maple,[0,.697,0],[s*.413,.437,0],.04)
  patch(t,c,0,0,0,[[0,.4],[-.218,.557],[-.622,.266],[-.486,.019],[-.334,.096],
    [-.38,-.521],[.38,-.521],[.334,.096],[.486,.019],[.622,.266],[.218,.557]],.155,.049)
  for(const s of sides){
    stick(t,vanilla,[s*.629,.266,.094],[s*.486,.013,.094],.063)
    stick(t,vanilla,[s*.193,.586,.181],[0,.466,.181],.069)
  }
  if(skirt){
    const ruffle=cyl(t,c,0,-.345,.078,.343,.568,.506,16)
    ruffle.scale.z=.555
    const hem=wheel(t,vanilla,0,-.603,.078,.575,.078,16)
    hem.scale.z=.552
    bow(t,0,.176,.218,.204,cherry)
  }else{
    box(t,vanilla,0,-.492,.072,.855,.117,.272,.049)
    star(t,lemon,0,.003,.212,.236).rotation.z=.14
  }
}
function shelf(g,s){
  const rack=group(g,5.439*s,0,-3.821)
  rack.rotation.y=-s*.076
  const trim=s===1?coral:jade,back=s===1?0xffd6bc:0xbcebd3
  box(rack,maple,0,1.49,-.465,4.215,2.941,.233,.089)
  box(rack,back,0,1.646,-.324,3.984,2.616,.149,.052)
  for(const d of sides)box(rack,honey,d*2.045,1.575,0,.199,3.074,1.288,.07)
  box(rack,honey,0,.354,0,4.292,.626,1.364,.083)
  for(let i=-1;i<2;i++){
    box(rack,sand,i*1.348,.374,.705,1.305,.491,.127,.049)
    ball(rack,trim,i*1.348,.383,.822,.101,.088,.074)
  }
  for(const h of s<0?[.681,1.864,3.122]:[.681,3.122]){
    box(rack,sand,0,h,.099,4.416,.183,1.526,.06)
    box(rack,trim,0,h-.018,.833,4.319,.113,.089,.039)
  }
  if(s<0){
    const cans=[coral,coral,gold,sky,sky]
    cans.forEach((c,i)=>tin(rack,(i-2)*.76,.769,.498,c,1.026))
    const bags=[jade,coral,tangerine,sky]
    bags.forEach((c,i)=>food(rack,(i-1.5)*.932,1.952,.438,c,.886))
    for(const d of sides)tin(rack,d*1.622,3.21,.21,d<0?sky:coral,.861)
  }else{
    stick(rack,maple,[-2,2.848,.529],[2,2.848,.529],.061)
    shirt(rack,-1.286,2.006,.535,sky)
    shirt(rack,0,2.006,.535,rose,true)
    shirt(rack,1.286,2.006,.535,jade)
    for(const [i,c] of [blue,cherry,sea].entries()){
      const x=(i-1)*1.249
      box(rack,c,x,.872,.355,1.009,.185,.694,.087)
      box(rack,[sky,rose,mint][i],x,1.049,.36,.983,.191,.697,.089)
    }
    for(const d of sides)bow(rack,d*1.599,3.414,.349,.324,d<0?rose:violet).rotation.x=-.38
  }
  const sign=group(rack,0,3.459,.245)
  sign.rotation.x=-.433
  box(sign,trim,0,0,0,1.836,.767,.247,.123)
  box(sign,vanilla,0,0,.101,1.664,.635,.104,.052)
  if(s<0){
    ball(sign,tangerine,.114,0,.162,.412,.218,.071,14)
    patch(sign,tangerine,-.264,0,.156,[[-.244,.184],[.03,0],[-.244,-.184]],.043,.035)
    ball(sign,ink,.331,.023,.227,.05,.05,.023)
  }else bow(sign,0,0,.215,.422,rose)
}
function duck(g,x,y,z,s){
  const b=group(g,x,y,z)
  b.scale.setScalar(s)
  b.rotation.y=-.341
  ball(b,gold,0,.399,-.056,.613,.437,.657,16)
  ball(b,lemon,0,.799,-.481,.169,.272,.115).rotation.x=-.665
  ball(b,0xffd41a,0,.921,.184,.521,.499,.512,18)
  ball(b,tangerine,0,.85,.675,.341,.109,.287,16)
  for(const d of sides){
    ball(b,ink,d*.244,1.041,.625,.065,.083,.051)
    ball(b,milk,d*.244-.018,1.071,.674,.021)
    ball(b,coral,d*.327,.915,.583,.076,.044,.032)
    ball(b,lemon,d*.544,.438,-.099,.129,.247,.331,12).rotation.x=-.37
  }
}
function toyBall(g,x,y,z,c,r,a){
  const toy=group(g,x,y+r,z)
  toy.rotation.set(-.38,0,a)
  ball(toy,c,0,0,0,r,r,r,18)
  ball(toy,gold,0,0,0,r*1.016,r*.622,r*1.016,18)
  ball(toy,milk,0,0,0,r*1.027,r*.363,r*1.027,18)
  ball(toy,milk,-.366*r,.654*r,.659*r,.118*r,.122*r,.047*r)
}
function parcel(g,x,y,z,s,c,ribbon){
  const gift=group(g,x,y,z)
  gift.scale.setScalar(s)
  box(gift,c,0,.408,0,.957,.816,.918,.071)
  box(gift,c,0,.744,0,1.027,.218,.99,.053)
  box(gift,ribbon,0,.442,0,.175,.875,1.01,.044)
  box(gift,ribbon,0,.857,0,1.022,.054,.182,.021)
  bow(gift,0,.948,0,.313,ribbon).rotation.x=-.765
  return gift
}

function display(g,s){
  const stand=group(g,5.535*s,0,1.719)
  const accent=s<0?jade:coral
  for(const [y,r,h,c] of [[.121,1.413,.233,maple],[.386,1.485,.481,accent],[.65,1.581,.153,honey],
    [.747,1.625,.134,sand],[.824,1.466,.038,vanilla]]){
    wheel(stand,c,0,y,0,r,h,36)
  }
  for(const n of [-3,-2,-1,0,1,2,3]){
    const a=n*.402
    ball(stand,vanilla,1.493*sin(a),.411,1.493*cos(a),.153,.152,.043,8).rotation.y=a
  }
  wheel(stand,honey,0,1.059,-.467,.946,.423,32)
  wheel(stand,accent,0,1.256,-.467,.982,.137,32)
  wheel(stand,vanilla,0,1.334,-.467,.91,.044,32)
  if(s<0){
    duck(stand,0,1.344,-.458,1.291)
    toyBall(stand,-.934,.837,.505,coral,.473,-.384)
    toyBall(stand,-.138,.844,.93,sky,.415,.58)
    for(let i=0;i<3;i++){
      const c=[coral,gold,blue][i]
      const disk=group(stand,.822,.913+i*.171,.591)
      ball(disk,c,0,0,0,.562,.111,.562,20)
      loop(disk,i===2?sky:c,0,.038,0,.459,.071).rotation.x=PI/2
      star(disk,lemon,0,.117,0,.252).rotation.x=-PI/2
    }
  }else{
    // Cat-shaped hat stand with a wide ribbon sunhat.
    const head=group(stand,0,2.046,-.456)
    head.rotation.order='YXZ'
    head.rotation.set(-.285,.182,0)
    ball(head,vanilla,0,0,0,.827,.679,.702,20)
    for(const d of sides){
      const ear=group(head,d*.594,.395,.076)
      ear.rotation.z=-d*.428
      cyl(ear,vanilla,0,.114,0,.094,.284,.485,10)
      ball(head,ink,d*.328,-.042,.637,.069,.101,.058)
      ball(head,rose,d*.441,-.158,.57,.093,.049,.042)
    }
    ball(head,cherry,0,-.117,.693,.082,.054,.039)
    bow(head,0,-.567,.367,.319,jade)
    const hat=group(head,.179,.624,.131)
    hat.rotation.z=-.246
    ball(hat,gold,0,0,0,.905,.107,.867,24)
    ball(hat,0xffda61,0,.132,0,.575,.418,.528,20)
    wheel(hat,cherry,0,.167,0,.554,.173)
    bow(hat,.292,.173,.476,.22,coral)
    parcel(stand,-.921,.837,.658,.732,sky,lemon).rotation.y=.183
    parcel(stand,.805,.837,.628,.851,rose,vanilla).rotation.y=-.251
    parcel(stand,-.124,.837,1.073,.505,violet,lemon)
  }
}

function checkout(g){
  const desk=group(g,0,0,-.476)
  box(desk,sea,0,.168,0,5.622,.293,1.415,.146)
  box(desk,jade,0,.65,0,5.758,1.015,1.51,.248)
  for(let i=-6;i<=6;i++){
    box(desk,i%2?mint:0x8be6c5,i*.394,.653,.733,.389,.891,.103,.051)
  }
  box(desk,maple,0,1.123,0,5.94,.195,1.701,.083)
  box(desk,sand,0,1.23,0,6.046,.193,1.777,.089)
  box(desk,vanilla,0,1.309,0,5.935,.075,1.661,.039)
  badge(desk,sea,0,.641,.828,.575,.165)
  badge(desk,vanilla,0,.641,.916,.489,.084)
  paw(desk,coral,0,.608,.969,.476)
  for(const s of sides)star(desk,vanilla,s*.977,.651,.799,.171).rotation.z=.244*s
  // A tiny till with a receipt, oversized keys and a green screen.
  const till=group(desk,-2.235,1.338,.107)
  till.rotation.y=.245
  box(till,sea,0,.193,0,1.031,.392,.933,.085)
  box(till,mint,0,.315,0,1.039,.223,.949,.076)
  box(till,vanilla,0,.658,-.214,1.04,.544,.431,.089).rotation.x=-.145
  box(till,panel,0,.678,.004,.875,.333,.058,.029).rotation.x=-.145
  for(let i=0;i<3;i++)box(till,ice,i*.191-.174,.674,.048,.103,.173,.019)
  box(till,milk,-.173,.966,-.219,.482,.183,.043).rotation.z=.11
  for(let i=-1;i<=1;i++){
    for(let j=0;j<2;j++)box(till,i===1?coral:milk,.214*i,.457,.119+j*.201,.156,.093,.131,.038)
  }
  const bell=group(desk,2.236,1.345,.178)
  wheel(bell,cocoa,0,.059,0,.371,.123)
  wheel(bell,tangerine,0,.122,0,.365,.066)
  ball(bell,gold,0,.143,0,.326,.276,.326,16)
  ball(bell,milk,-.141,.291,.185,.065,.069,.046)
  wheel(bell,cocoa,0,.447,0,.046,.107)
  ball(bell,cherry,0,.522,0,.133,.067,.133)
}

function clerk(scene){
  const [x,y,z]=robotSpot
  const robot=group(scene,x,y,z),face=group(robot)
  const body=group()
  ball(body,vanilla,0,-1.078,.124,.758,.857,.584,18)
  ball(body,jade,0,-1.256,.236,.747,.781,.607,18)
  bow(body,0,-.914,.694,.291,coral).rotation.x=-.464
  robot.add(batch(body))
  // Tilt the visor toward the camera. The ears and mittens have their own pivots.
  const helmet=group()
  box(helmet,sea,0,.018,-.119,2.373,1.625,1.269,.588)
  box(helmet,milk,0,0,.084,2.458,1.728,1.392,.618)
  box(helmet,jade,0,.011,.618,2.11,1.361,.596,.285)
  box(helmet,panel,0,.003,.699,2.004,1.258,.546,.271)
  for(const s of sides){
    ball(helmet,coral,s*.672,-.227,.974,.144,.066,.031,12)
    ball(helmet,blush,s*.638,-.199,.995,.059,.022,.013,8)
    ball(helmet,sky,s*1.108,.046,.045,.256,.46,.425,14)
  }
  // The smile and eyes keep their colour as the head turns.
  const lit=new T.MeshBasicMaterial({color:0x79ffef})
  const smile=new T.QuadraticBezierCurve3(new T.Vector3(-.16,-.151,.982),
    new T.Vector3(0,-.38,.982),new T.Vector3(.16,-.151,.982))
  mesh(face,new T.TubeGeometry(smile,10,.036,6,false),lit)
  face.add(batch(helmet))
  const heartLight=group()
  wheel(heartLight,sea,0,.132,0,.052,.342,10)
  ball(heartLight,gold,0,.04,0,.146,.086,.137)
  heart(heartLight,cherry,0,.405,0,.401)
  ball(heartLight,blush,-.104,.478,.088,.05,.031,.017)
  const antenna=batch(heartLight)
  antenna.position.set(0,.827,.016)
  face.add(antenna)
  const eyes=group(face,0,.069,.973),cheer=group(face,0,.052,.976)
  const limbs=sides.map(s=>{
    const upper=ball(robot,sea,0,0,.347,.554,.225,.221,14)
    upper.castShadow=upper.receiveShadow=true
    const eye=group()
    ball(eye,ice,s*.411,0,0,.128,.211,.053,14)
    ball(eye,milk,s*.411-.027,.072,.047,.056,.062,.018,10)
    const screen=batch(eye)
    screen.material.emissive.setHex(0x338981)
    eyes.add(screen)
    const arc=new T.QuadraticBezierCurve3(new T.Vector3(s*.444-.171,-.066,0),
      new T.Vector3(s*.444,.299,0),new T.Vector3(s*.444+.171,-.066,0))
    mesh(cheer,new T.TubeGeometry(arc,10,.053,6,false),lit)
    const ear=group()
    ball(ear,sea,s*.121,-.161,0,.258,.559,.321,14)
    ball(ear,jade,s*.148,-.147,.05,.267,.537,.327,14)
    ball(ear,lemon,s*.204,-.164,.354,.061,.128,.052)
    const flap=batch(ear)
    flap.position.set(s*1.145,.156,.049)
    face.add(flap)
    const arm=group()
    ball(arm,sea,s*.134,.062,.042,.342,.219,.217,12)
    ball(arm,mint,s*.283,.103,.106,.176,.244,.249,12)
    ball(arm,milk,s*.524,.188,.221,.302,.311,.312,14)
    for(let k=-1;k<=1;k++)ball(arm,milk,s*(.546+.163*k),.414,.231,.106,.151,.112)
    paw(arm,rose,s*.535,.16,.518,.226)
    const mitten=batch(arm)
    mitten.rotation.order='XZY'
    robot.add(mitten)
    return {s,flap,upper,mitten}
  })
  return function update(t,happy){
    const bob=sin(t*2.83),wave=Math.max(0,sin(t*1.741))**2
    robot.position.y=y+.058*bob+(happy ? .156+.114*sin(t*11) : 0)
    face.rotation.set(-.476+.047*sin(t*2.81),.088*sin(t*1.61),.073*sin(t*2.186))
    antenna.rotation.z=.149*sin(t*3.383)
    eyes.visible=!happy
    cheer.visible=!!happy
    eyes.scale.y=1-.95*Math.max(0,cos(t*2.112+.83))**126
    for(const {s,flap,upper,mitten} of limbs){
      flap.rotation.z=s*(.365+.092*bob+(happy ? .231+.215*sin(t*11) : 0))
      const raise=happy ? 1 : s>0 ? wave : 0
      const greeting=raise*(.607+.433*sin((happy?14:11)*t+s))
      upper.position.set(s*(.767+.305*raise),-1.04+.154*raise,.347)
      upper.rotation.z=s*.282*raise
      mitten.position.set(s*(.948+.549*raise),-1.05+.303*raise,.435)
      mitten.rotation.set(-.406,-s*.08,s*(.036+.081*sin(t*3.39+s)+greeting))
    }
  }
}

export function buildStore(scene){
  const room=group()
  floor(room)
  const view=walls(room)
  view.castShadow=view.receiveShadow=false
  for(const s of sides){
    shelf(room,s)
    display(room,s)
    fern(room,s*7.068,0,-.854,1.206)
  }
  checkout(room)
  // Christmas overlay: a tree and presents in the front-left corner, wreaths on the
  // window and desk, a tabletop tree on the counter and a string along the sill.
  const xg=group()
  xmasTree(xg,{x:-5.15,y:0,z:4.1,scale:.65})
  giftBox(xg,{x:-4.38,y:0,z:4.24,w:.4,h:.33,d:.38,color:0xe5324c,ribbon:0xffc654}).rotation.y=.32
  giftBox(xg,{x:-5.86,y:0,z:4.42,w:.34,h:.28,d:.34,color:0x2f8f5b,ribbon:0xffc654}).rotation.y=-.28
  giftBox(xg,{x:-4.36,y:.33,z:4.25,w:.24,h:.2,d:.24,color:0xffc654,ribbon:0xe5324c}).rotation.y=.5
  xmasTree(xg,{x:1.35,y:1.3465,z:-.726,scale:.32})
  giftBox(xg,{x:.86,y:1.3465,z:-.6,w:.22,h:.18,d:.22,color:0xe5324c,ribbon:0xffc654}).rotation.y=.3
  wreath(xg,{x:0,y:2.15,z:-4.5,r:.56})
  for(const s of sides)wreath(xg,{x:s*1.48,y:.66,z:.37,r:.23})
  const coords=[]
  const palette=[0xffdb70,0xfff6e8,0xff5062,0x3fa36a]
  const add=(list,off)=>list.forEach(([x,y,z],i)=>coords.push([x,y,z,palette[(i+off)%4]]))
  add([[1.62,1.49,-.61],[1.16,1.61,-.66],[1.45,1.73,-.92],[1.4,1.86,-.52],[1.23,1.98,-.81],[1.47,2.1,-.75]],0)
  add([[-4.6,.29,4.33],[-5.6,.45,4.26],[-4.88,.61,3.59],[-5.03,.77,4.55],[-5.45,.93,3.91],[-4.75,1.09,4.03],[-5.35,1.25,4.35],[-5.17,1.4,3.87],[-4.98,1.56,4.26],[-5.31,1.72,4.1]],1)
  let prev=null
  for(let i=0;i<11;i++){
    const t=i/10,x=-3+6*t,y=1.14-.06*Math.sin(Math.PI*t),z=-4.28
    if(prev)stick(xg,0x2f8f5b,prev,[x,y,z],.026,.026,6)
    prev=[x,y,z]
    coords.push([x,y-.07,z+.03,[0xffdb70,0xfff6e8,0xff5062][i%3]])
  }
  const shop=batch(room)
  shop.name='pet store'
  const xmas=batch(xg)
  xmas.name='pet store christmas'
  xmas.visible=false
  scene.add(shop,view,xmas)
  const xmasGlow=xmasLights(scene,coords)
  function setTheme(theme){
    const on=isChristmas(theme)
    xmas.visible=on
    xmasGlow.node.visible=on
  }
  const run=clerk(scene)
  return {update(t,happy){run(t,happy);xmasGlow.update(t)},setTheme}
}
