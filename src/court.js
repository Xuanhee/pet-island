import * as T from 'three'
import {batch,group,mesh,ball,cyl,TAU} from './shapes.js'

const {sin,cos,PI}=Math
const sides=[-1,1],skin=0xffc18e,ink=0x28142c,cream=0xfff6db,white=0xfffefb
const gold=0xffb225,lemon=0xffec86,leaf=0x69c543
// Shadow, hair, silk, highlight and wing membrane.
const colors=[
  [0x9b183e,0xd92c45,0xff536b,0xffa6a4,0xffc3c9],
  [0xbd4f22,0xf5791d,0xff9123,0xffce57,0xffe0a8],
  [0xa55a15,0xf3ad1b,0xffd321,0xffed63,0xfff6a9],
  [0x137452,0x259d4c,0x63c636,0xb5e851,0xd5fc90],
  [0x07777d,0x05bca9,0x2de3c7,0xa4ffe3,0xb9fff6],
  [0x243898,0x355adc,0x338df6,0x79d7ff,0xc0eaff],
  [0x502582,0x8041b9,0xb76af6,0xe398fa,0xe5c2ff],
  [0x095f73,0x118e91,0x56dcc1,0xffdc74,0xffffe0]
]
function oval(g,c,x,y,z,w,h=w,d=w,n=8){
  return ball(g,c,x,y,z,w,h,d,n)
}
function profile(g,c,points,depth=1,n=16){
  const geo=new T.LatheGeometry(points.map(p=>new T.Vector2(...p)),n)
  return mesh(g,geo.scale(1,1,depth),c)
}
function line(g,c,r,points){
  const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
  return mesh(g,new T.TubeGeometry(curve,7,r,5),c)
}
function gem(g,c,x,y,z,r){
  oval(g,gold,x,y,z,r*1.24,r*1.59,r*.661)
  oval(g,c,x,y,z+r*.39,r,r*1.27,r*.58)
  oval(g,white,x-r*.26,y+r*.48,z+r*.91,r*.24)
}
function flower(g,x,y,z,r,c,pollen=gold,n=6){
  const f=group(g,x,y,z)
  for(let i=0;i<n;i++){
    const a=TAU*i/n
    oval(f,c,r*.574*sin(a),r*.574*cos(a),0,r*.34,r*.515,r*.22,6).rotation.z=-a
  }
  oval(f,pollen,0,0,r*.21,r*.419,r*.419,r*.239)
}
function star(g,c,x,y,z,r){
  const path=new T.Shape()
  path.moveTo(0,1)
  for(let i=1;i<10;i++){
    const a=PI*i/5,k=i%2?.48:1
    path.lineTo(k*sin(a),k*cos(a))
  }
  path.closePath()
  mesh(g,new T.ShapeGeometry(path),c,x,y,z).scale.setScalar(r)
}
function bow(g,x,y,z,size,c){
  const b=group(g,x,y,z)
  b.scale.setScalar(size)
  for(const s of sides){
    oval(b,c,s*.57,0,0,.533,.453,.22).rotation.z=s*.384
    oval(b,c,s*.389,-.464,-.092,.198,.476,.098).rotation.z=s*.57
  }
  oval(b,lemon,0,0,.135,.294)
}
function crown(g){
  const base=group(g,0,.288,.034)
  base.rotation.x=-.165
  profile(base,gold,[[.277,0],[.389,.035],[.378,.088],[.357,.13],[.369,.165],[.31,.166]],.95,24)
  profile(base,lemon,[[.38,.079],[.392,.095],[.381,.109]],.95,24)
  for(let j=0;j<10;j++){
    const a=j*TAU/10
    const tine=group(base)
    tine.rotation.y=a
    const h=j===0?.394:j%2?.189:.289
    const point=group(tine,0,.142,.33)
    point.rotation.x=.262
    profile(point,gold,[[.129,0],[.056,h*.614],[.021,h]],.55,9)
    oval(point,j%2?white:lemon,0,h,0,.049)
    if(j%2===0)gem(point,0x29dfcd,0,h*.32,.051,j===0?.061:.041)
  }
  gem(base,0x12d9b1,0,.062,.377,.091)
}

function hair(g,i,[dark,hue,silk,shine]){
  const queen=i===7
  const low=queen?0xcd7a30:dark,base=queen?0xffba51:hue,high=queen?0xffe590:silk
  oval(g,low,0,-.05,-.122,.471,.418,.36,14)
  oval(g,base,0,.125,-.066,.495,.391,.437,18)
  for(const s of sides){
    oval(g,base,s*.391,.06,.167,.108,.235,.121,10).rotation.z=.346*s
    if(i===0){
      // Cherry buns with a rosette and a little leaf on each side.
      oval(g,low,s*.407,.309,-.112,.233,.227,.234,12)
      oval(g,base,s*.413,.362,-.112,.198,.191,.22,11)
      oval(g,leaf,s*.463,.385,.144,.056,.149,.046).rotation.z=-s*.504
      flower(g,s*.405,.265,.225,.127,shine)
    }else if(i===2){
      for(let j=0;j<4;j++){
        oval(g,j%2?high:base,s*(.379+.067*sin(j*1.32)),.162-j*.165,-.106,.164,.19,.188,10)
      }
      flower(g,.346*s,.231,.264,.148,lemon,0x9d4c1e,9)
    }else if(i===3){
      for(let j=0;j<5;j++){
        const x=s*(.405+.059*sin(j*.72)),y=-.17-.103*j,r=.125-.009*j
        oval(g,j%2?base:low,x,y,-.043-j*.025,r,r*1.21,r).rotation.z=s*(j%2?.56:-.56)
      }
      bow(g,s*.427,-.634,-.097,.089,gold)
    }else if(i===4||queen){
      const len=queen?.777:.624
      for(let j=0;j<3;j++){
        oval(g,j===1?high:base,s*(.327-.076*j),queen?-.448:-.291,-.271-j*.046,.176,len-.092*j,.168,10).rotation.z=.093*s
      }
      oval(g,high,s*.444,-.118,.131,.075,.241,.094,10).rotation.set(.542,0,-s*.174)
      for(let j=0;j<4;j++){
        oval(g,cream,s*(.42-.064*j),.187+.066*j,.255+j*.026,.051-.004*j)
      }
    }else if(i===5){
      oval(g,base,s*.37,-.143,-.166,.168,.246,.215,11).rotation.z=s*.124
      oval(g,high,s*.45,-.098,-.135,.109,.234,.121).rotation.z=-s*.36
    }
  }
  // The fringe sweeps from one temple to the other. Blunt bangs on
  // the blue fairy leave room for her crystal snowflake.
  if(i===5){
    for(let j=-2;j<=2;j++)oval(g,j%2?base:high,j*.142,.233+.017*j*j,.332-.027*j*j,.119,.137,.103,9)
    const snow=group(g,-.34,.255,.363)
    for(let j=0;j<3;j++)oval(snow,white,0,0,0,.031,.176,.021,6).rotation.z=j*PI/3
    gem(snow,shine,0,0,.027,.046)
  }else{
    oval(g,high,-.182,.274,.291,.237,.145,.119,13).rotation.set(-.36,-.314,.544)
    oval(g,high,.195,.24,.282,.218,.131,.122,12).rotation.set(-.448,.303,-.519)
    oval(g,queen?high:shine,-.056,.26,.338,.228,.094,.094,12).rotation.set(-.422,-.028,.673)
    oval(g,cream,-.104,.298,.425,.049,.016,.012).rotation.z=.619
  }
  if(i===1){
    oval(g,base,.52,.043,-.165,.186,.461,.189,13).rotation.z=.356
    oval(g,high,.654,-.188,-.153,.121,.243,.124,11).rotation.z=.608
    bow(g,.369,.338,.177,.244,cream)
  }else if(i===3){
    line(g,dark,.019,[[0,.439,0],[.038,.548,0],[.016,.613,0]])
    for(const s of sides)oval(g,s<0?shine:high,.131*s,.592,.016,.079,.193,.042,9).rotation.z=-s*1.141
    flower(g,-.362,.23,.298,.113,white)
  }else if(i===4){
    const shell=group(g,.367,.227,.281)
    for(let j=-2;j<=2;j++){
      const a=j*.447
      oval(shell,j%2?0xffc5ac:cream,.079*sin(a),.079*cos(a),0,.053,.108,.045).rotation.z=-a
    }
    oval(shell,white,0,0,.061,.065)
  }else if(i===6){
    oval(g,low,.081,.453,-.103,.235,.226,.228,13)
    oval(g,base,.069,.485,-.073,.213,.212,.213,12)
    const moon=new T.Shape()
    moon.moveTo(.086,.148)
    moon.bezierCurveTo(-.184,.193,-.249,-.159,.024,-.181)
    moon.quadraticCurveTo(.109,-.175,.16,-.088)
    moon.bezierCurveTo(-.054,-.15,-.102,.079,.086,.148)
    mesh(g,new T.ShapeGeometry(moon),lemon,-.337,.278,.342)
    star(g,cream,-.259,.325,.35,.067)
    star(g,shine,.356,.208,.324,.077)
  }else if(queen)crown(g)
}

function face(i,palette){
  const head=group(),eyes=group(),smile=group()
  const [dark,,silk,shine]=palette
  oval(head,skin,0,-.013,.027,.461,.402,.395,20)
  hair(head,i,palette)
  for(const s of sides){
    const ear=group(head,s*.403,-.115,.049)
    ear.rotation.z=-s*1.023
    profile(ear,skin,[[0,-.055],[.108,.056],[.099,.16],[.057,.225],[0,.304]],.62,10)
    oval(ear,0xfe916b,0,.128,.047,.058,.118,.023).rotation.x=-.139
    oval(head,gold,.507*s,-.154,.111,.035)
    oval(head,i===7?silk:cream,.507*s,-.219,.111,.036,i===7?.093:.056,.034)
    const cheek=group(head,.281*s,-.142,.315)
    cheek.rotation.set(.243,s*.616,0)
    oval(cheek,0xff8469,0,0,0,.085,.042,.015)
    if(i===3)for(let j=-1;j<=1;j++)oval(cheek,0xffdda1,j*.041,j?.019:.005,.016,.011)
    else oval(cheek,0xffc29c,-.028,.013,.015,.023,.01,.009)
    oval(head,i===7?0xb86934:dark,.173*s,.084,.388,.064,.016,.013).rotation.set(0,s*.347,s*.087)
    const eye=group(eyes,s*.167,0,0)
    eye.rotation.set(.107,s*.31,0)
    oval(eye,cream,0,-.007,-.005,.083,.104,.031,12)
    oval(eye,ink,0,0,0,.077,.098,.033,13)
    oval(eye,dark,0,-.016,.013,.062,.073,.026,11)
    oval(eye,0x211427,0,.011,.023,.058,.068,.019,11)
    oval(eye,white,-.023,.035,.046,.024,.026,.009)
    oval(eye,shine,.026,-.034,.042,.013,.011,.005)
    oval(eye,ink,s*.072,.048,.005,.011,.037,.012).rotation.z=-s*.945
    line(smile,ink,.014,[[.098*s,-.077,.426],[.171*s,-.034,.405],[.238*s,-.073,.373]])
  }
  oval(head,0xf18d63,0,-.118,.416,.029,.024,.021)
  line(head,0x9b3d36,.012,[[-.062,-.171,.392],[0,-.199,.381],[.062,-.171,.392]])
  oval(smile,0x912e3a,0,-.196,.396,.067,.053,.019).rotation.x=.36
  oval(smile,0xff8791,0,-.22,.402,.042,.02,.012).rotation.x=.36
  const model=batch(head),open=batch(eyes),happy=batch(smile)
  open.position.set(0,-.043,.391)
  model.add(open,happy)
  return {model,open,happy}
}

function skirt(g,i,[,hue,silk,shine]){
  const queen=i===7
  if(queen){
    profile(g,cream,[[0,.028],[.565,.03],[.587,.104],[.43,.399],[.281,.837],[.201,1.011]],.873,24)
    profile(g,gold,[[.574,.051],[.596,.088],[.58,.123]],.878,24)
    for(const s of sides){
      const cape=group(g,.304*s,.61,-.073)
      cape.rotation.z=s*.31
      oval(cape,hue,0,0,0,.231,.604,.392,12)
      oval(cape,silk,-s*.005,.025,.272,.123,.557,.143,11)
      oval(cape,gold,-s*.128,0,.319,.026,.511,.031)
      star(g,0xf6a12b,s*.126,.185,.479,.068)
    }
    gem(g,silk,0,.297,.449,.066)
    return
  }
  const radius=[.369,.312,.354,.347,.359,.307,.387][i]
  const length=i===5?.411:.329
  profile(g,i===2?cream:hue,[[0,length],[radius,length],[radius+.012,length+.041],[.276,.543],[.181,.606]],.89,18)
  profile(g,i===5?white:shine,[[radius,length-.008],[radius+.015,length+.027],[radius+.008,length+.054]],.902,18)
  if(i===5){
    for(let j=-1;j<=1;j++)oval(g,white,j*.142,.476,.261-.039*j*j,.024)
    return
  }
  for(let j=0;j<10;j++){
    const panel=group(g,0,.576,0)
    panel.rotation.y=TAU*j/10
    const length=i===3||i===4?.221:.165
    const c=i===3||i===2||i===4?(j%2?shine:silk):silk
    oval(panel,c,0,-.102,.26,.104,length,.063,8).rotation.x=-.599
    if(i===6||i===0)oval(panel,i===0?cream:gold,0,-.207,.363,.029)
  }
}

function outfit(i,palette){
  const g=group(),[dark,hue,silk,shine]=palette,queen=i===7
  const top=group(g,0,queen?.465:0,0)
  skirt(g,i,palette)
  profile(top,i===5||queen?dark:silk,[[.231,.504],[.194,.604],[.211,.774],[.176,.846],[0,.899]],.88)
  profile(top,i===5?white:gold,[[.216,.551],[.218,.578],[.21,.617]],.907)
  oval(top,skin,0,.912,0,.118,.144,.109)
  for(const s of sides){
    if(!queen){
      const leg=group(g,.124*s,.424,0)
      leg.rotation.x=s*.053
      oval(leg,skin,0,-.158,0,.076,.168,.073)
      cyl(leg,i===5?dark:cream,0,-.247,0,.086,.085,.172,10)
      oval(leg,dark,0,-.348,.036,.109,.074,.143,10)
      oval(leg,hue,0,-.329,.054,.111,.084,.144,9)
      oval(leg,i===5?white:gold,0,-.291,.165,.041,.032,.031)
    }
    const c=i===3?shine:i===6?0xceb3ff:cream
    oval(top,c,.091*s,.814,.119,.122,.066,.064).rotation.z=s*.539
  }
  if(i===0)flower(top,0,.756,.201,.087,0xb6193a)
  else if(i===1)bow(top,0,.707,.213,.132,cream)
  else if(i===2)flower(top,0,.723,.183,.107,cream,0x9c532b)
  else if(i===3){
    line(top,0x935436,.015,[[-.176,.815,.121],[-.079,.699,.188],[.139,.552,.147]])
    oval(top,0xf79624,.151,.546,.175,.073,.096,.061)
    oval(top,0x984321,.151,.602,.174,.087,.049,.071)
  }else if(i===5){
    for(const h of [.72,.645])oval(top,white,0,h,.192,.023)
    bow(top,0,.795,.196,.086,shine)
  }else if(i===6)star(top,lemon,0,.749,.193,.098)
  else gem(top,i===4?cream:silk,0,.759,.197,.067)
  if(queen){
    gem(top,silk,0,.569,.197,.061)
    line(top,lemon,.018,[[-.179,.792,.136],[0,.677,.203],[.179,.792,.136]])
  }
  return g
}

// The arm on the left of the screen is fixed around the queen's staff.
function staff(g){
  const rod=group(g,-.521,.038,.146)
  rod.rotation.z=.042
  cyl(rod,gold,0,.857,0,.028,.032,1.702,9)
  for(const y of [.055,.749,1.592,1.679])oval(rod,lemon,0,y,0,.057)
  const finial=group(rod,0,1.911,0)
  finial.rotation.x=-.318
  mesh(finial,new T.TorusGeometry(.213,.024,6,24),gold)
  star(finial,lemon,0,0,.029,.244)
  gem(finial,0x37dfcf,0,0,.066,.061)
  for(const s of sides)oval(finial,0x46dbc0,s*.109,-.206,0,.049,.118,.041).rotation.z=-s*.778
}
function arms(root,i,[,hue,silk,shine]){
  const queen=i===7,shoulder=queen?1.248:.783
  const l=group(),r=group(),elbow=group()
  for(const s of sides){
    const a=s<0?l:r
    const joint=s<0?group(a,s*.212,shoulder,0):a
    const hand=s<0?group(joint,0,-.203,0):elbow
    if(s<0){
      joint.rotation.set(queen?-.38:-.164,0,queen?-1.14:-.482)
      hand.rotation.set(queen?-.42:-.13,0,queen?-.124:.174)
    }
    oval(joint,skin,0,-.133,0,.063,.126,.067)
    oval(joint,queen?cream:silk,0,-.049,0,.109,.117,.116)
    cyl(joint,i===5?cream:shine,0,-.128,0,.096,.089,.056,10)
    oval(hand,skin,0,-.062,0,.064,.118,.061)
    cyl(hand,queen?gold:i===5?white:hue,0,-.103,0,.072,.076,.046,9)
    oval(hand,skin,0,-.178,0,.085,.101,.078)
    oval(hand,skin,-s*.059,-.154,.032,.045,.053,.047)
  }
  if(queen)staff(l)
  const upper=batch(r),lower=batch(elbow)
  upper.position.set(.212,shoulder,0)
  lower.position.y=-.219
  upper.add(lower)
  root.add(l)
  return {upper,lower}
}

// Length, width and elevation of each wing lobe. The second wing mirrors
// a single baked mesh, including its veins and pearls.
const shapes=[
  [[.976,.236,.596],[.699,.197,-.411]],
  [[1.02,.159,.397],[.802,.212,-.302]],
  [[.899,.192,.799],[.901,.157,.192],[.649,.139,-.361]],
  [[1.069,.204,.602],[.731,.156,-.26]],
  [[1.143,.131,.336],[1.021,.103,-.16]],
  [[1.022,.149,.641],[.936,.144,.158],[.782,.109,-.269]],
  [[1.09,.219,.764],[.985,.144,.189],[.811,.145,-.481]],
  [[1.296,.217,.853],[1.286,.197,.393],[1.039,.162,-.077],[.903,.159,-.538]]
]
function wings(root,i,[,,silk,shine,membrane]){
  const fairy=group()
  shapes[i].forEach(([h,w,a],j)=>{
    const part=group(fairy,0,0,-.024*j)
    part.rotation.z=a-PI/2
    const taper=i===3||i===5||i===7
    const lobe=[[0,0],[w*.5,.257*h],[w,.629*h],[w*.82,h*.819],[taper?0:w*.49,h*.951],[0,h]]
    profile(part,i===7?gold:silk,lobe,.22,10)
    const pane=group(part,0,h*.06,.022)
    pane.scale.set(.85,.887,.836)
    profile(pane,membrane,lobe,.22,10)
    line(part,i===7?gold:white,.012,[[0,.17*h,.034],[-.227*w,.54*h,.063],[0,.87*h,.046]])
    if(i===7||i===6)star(part,i===7?gold:shine,w*.207,.669*h,.075,.072)
    else oval(part,white,w*.278,.72*h,.067,.033,.059,.016,6)
  })
  const right=batch(fairy),left=right.clone()
  left.scale.x=-1
  left.position.set(-.127,i===7?1.188:.747,-.166)
  right.position.set(.127,left.position.y,-.166)
  root.add(left,right)
  return [left,right]
}

export function createFairy(index){
  const palette=colors[index],queen=index===7
  const root=group(),dress=outfit(index,palette)
  const {model,open,happy}=face(index,palette)
  const {upper,lower}=arms(dress,index,palette)
  const body=batch(dress)
  const pair=wings(body,index,palette)
  root.add(body)
  body.add(model,upper)
  root.userData.update=(t,greeting=0)=>{
    const {smoothstep}=T.MathUtils
    const phase=t*(queen?1.73:2.35)+index*1.733
    const lift=smoothstep(greeting,0,.247)*(1-smoothstep(greeting,.723,1))
    const wave=sin(greeting*PI*(queen?6:10))
    body.position.y=(queen?-.027:0)+(queen?.023:.049)*(1+sin(phase))+lift*(queen?.014:.085)
    model.position.y=(queen?1.759:1.326)+.009*sin(phase+.4)
    model.rotation.set(-.371+.028*cos(phase)+lift*(queen?.211:-.051),.092*sin(phase*.69),.046*sin(phase*.78)+lift*.113)
    happy.visible=greeting>.167&&greeting<.804
    open.visible=!happy.visible
    open.scale.y=1-.931*Math.max(0,1-10*Math.abs((t+.596*index)%3.87-2.69))
    upper.position.x=.212+.034*lift
    upper.position.z=.018+.111*lift
    upper.rotation.set(-.17+.354*lift,0,.427+.049*sin(phase)+lift*1.516)
    lower.rotation.set(-.134-.315*lift,0,-.047+lift*(.572+.411*wave),'ZXY')
    for(let i=0;i<2;i++){
      const a=phase*(queen?2.21:3.76)
      pair[i].rotation.set(.016,sides[i]*(.383+.292*cos(a)),sides[i]*(.051*sin(a)+lift*.102))
    }
  }
  root.userData.update(0)
  return root
}
