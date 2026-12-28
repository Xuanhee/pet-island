import * as T from 'three'
import {group, ball, mesh, stick, batch, TAU} from './shapes.js'

const milk=0xfff9e2, pearl=0xffffff, ink=0x211936, coral=0xff787e
const sides=[-1,1], sin=Math.sin, cos=Math.cos

// A loft through elliptic ribs. Adjacent colour bands meet on a single skin.
// The optional warp bends the bands and the optional tint follows the flank.
function shell(g,rows,n=18,warp=null,tint=null){
  const xyz=[],rgb=[],idx=[],c=new T.Color()
  for(let i=0;i<rows.length;i++){
    const [x,y,h,d,colour]=rows[i]
    for(let j=0;j<n;j++){
      const a=TAU*j/n,v=cos(a),z=sin(a),k=i*n+j,l=i*n+(j+1)%n
      xyz.push(x+(warp?warp(x,v,z):0),y+h*v,d*z)
      c.setHex(tint?tint(x,v,z,colour):colour)
      rgb.push(c.r,c.g,c.b)
      if(i)idx.push(k-n,l-n,k,l-n,l,k)
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  return mesh(g,geo,pearl)
}

function curve(g,colour,r,pts,steps=9){
  const line=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)))
  mesh(g,new T.TubeGeometry(line,steps,r,5),colour)
}

// A joint is batched once about its local pivot. All rotations are evaluated
// from absolute time, so an animal can be culled, paused or sped up at will.
function rig(){
  const body=group(),joints=[]
  function joint(x,y,z,move){
    const shape=group(null,x,y,z)
    joints.push([shape,move])
    return shape
  }
  function eyes(y){
    return joint(0,y,0,(o,t)=>{
      const v=(t+.45)%4.15
      o.scale.y=v<.18?1-.91*sin(v*Math.PI/.18):1
    })
  }
  return {body,joint,eyes,joints}
}
function eye(g,x,z,r,yaw){
  const e=group(g,x,0,z)
  e.rotation.y=yaw
  ball(e,milk,0,0,0,r,r*1.06,r*.66,12)
  ball(e,ink,0,.01*r,.24*r,.86*r,.925*r,.6*r,12)
  ball(e,pearl,-.24*r,.31*r,.78*r,.25*r,.25*r,.105*r,8)
  ball(e,0xb8edff,.31*r,-.33*r,.756*r,.108*r,.108*r,.09*r,7)
}
function fishFace(r,x,y,d,size,mouth){
  const eyes=r.eyes(y)
  for(const s of sides){
    eye(eyes,x,s*d,size,s===1?.43:Math.PI-.43)
    const blush=ball(r.body,coral,x-.018,y-size*1.23,(d+.013)*s,size*.67,size*.36,.009,9)
    blush.rotation.y=.32*s
  }
  if(mouth)curve(r.body,0x722735,.008,mouth)
}
function tail(r,x,height,coat,edge,inner,split=false){
  const fin=r.joint(x,0,0,(o,t)=>{o.rotation.y=.47*sin(7*t);o.rotation.z=.067*cos(7*t)})
  const h=height
  // Rounded fan tails or forked tails, with a bright ray in each lobe.
  for(const s of sides){
    const g=group(fin)
    g.rotation.z=-(split?.55:.37)*s
    ball(g,edge,-.111,0,0,.167,h,.031,12)
    ball(g,coat,-.099,0,0,.145,h*.83,.041,12)
    ball(g,inner,-.135,.02*s,0,.072,.009,.042,8).rotation.z=-.22*s
  }
}
function flippers(r,x,y,d,colour,tip){
  for(const s of sides){
    const g=r.joint(x,y,s*d,(o,t)=>{
      o.rotation.y=s*(.36+.32*sin(8*t))
      o.rotation.z=.28+.19*cos(8*t)
    })
    ball(g,tip,-.06,0,0,.112,.056,.023,10)
    ball(g,colour,-.04,.005,0,.097,.047,.025,10)
  }
}

function clown(r){
  const o=0xff711e,b=0x322032,g=r.body
  shell(g,[
    [-.365,0,.002,.001,b],[-.34,0,.05,.032,o],[-.285,0,.068,.053,o],
    [-.28,0,.071,.056,b],[-.265,0,.08,.062,b],[-.261,0,.083,.065,milk],
    [-.22,0,.109,.08,milk],[-.217,0,.111,.082,b],[-.202,0,.12,.086,b],
    [-.198,0,.123,.088,o],[-.107,0,.173,.124,o],[-.104,0,.174,.125,b],
    [-.091,0,.18,.129,b],[-.087,0,.182,.13,milk],[-.009,0,.205,.146,milk],
    [-.005,0,.206,.147,b],[.009,0,.209,.149,b],[.013,0,.21,.15,o],
    [.093,0,.213,.157,o],[.096,0,.213,.157,b],[.11,0,.212,.157,b],
    [.114,0,.211,.157,milk],[.16,0,.201,.149,milk],[.164,0,.2,.148,b],
    [.176,0,.196,.145,b],[.18,0,.194,.144,o],[.247,0,.156,.118,o],
    [.291,0,.11,.09,o],[.317,0,.066,.053,o],[.326,0,.001,.001,o]
  ],20,(x,v,z)=>x<.19?(x>-.18&&x<.08?.046*z*z:.012*v):0)
  ball(g,b,-.034,.169,0,.168,.105,.04,14).rotation.z=.25
  ball(g,o,-.026,.166,0,.15,.09,.044,14).rotation.z=.25
  ball(g,b,-.066,-.162,0,.107,.076,.034,10).rotation.z=.13
  ball(g,o,-.062,-.159,0,.099,.068,.036,10).rotation.z=.13
  tail(r,-.312,.098,o,b,0xffb335)
  flippers(r,.06,-.041,.148,o,b)
  fishFace(r,.224,.042,.13,.059,[[.297,.003,-.086],[.317,-.033,-.041],[.324,-.041,0],[.317,-.033,.041],[.297,.003,.086]])
}

function tang(r){
  const g=r.body,c=0x2474fb,a=0x34ccff,b=0x172555,y=0xffdf26
  shell(g,[
    [-.357,0,.002,.002,y],[-.31,0,.043,.031,y],[-.241,0,.075,.05,b],
    [-.172,0,.149,.085,b],[-.072,0,.205,.113,b],[.042,0,.224,.138,c],
    [.132,0,.21,.127,c],[.207,0,.176,.108,c],[.282,0,.11,.068,a],[.337,0,.065,.039,a],[.36,0,.001,.001,a]
  ],28,null,(x,v,z,k)=>{
    if(x<-.29)return y
    if(v>.7&&x<.2||v>.19&&x<-.055||x<-.195&&v>-.54)return b
    return v<-.55?a:k===b?c:k
  })
  for(const s of sides){
    ball(g,a,-.091,.077,.102*s,.084,.042,.019,11).rotation.y=-.23*s
    curve(g,b,.017,[[-.21,.002,.069*s],[-.131,.022,.1*s],[-.008,.048,.128*s],[.087,.109,.112*s],[.162,.095,.115*s]])
    ball(g,b,.104,.097,.117*s,.045,.05,.016,10)
  }
  ball(g,b,-.024,.166,0,.213,.099,.032,14).rotation.z=.22
  ball(g,c,-.024,.166,0,.183,.082,.042,12).rotation.z=.22
  ball(g,b,-.06,-.154,0,.175,.08,.029,12).rotation.z=-.36
  tail(r,-.293,.071,y,b,0xffff8f,true)
  flippers(r,.084,-.042,.127,c,y)
  fishFace(r,.195,.067,.105,.054,[[.303,.002,-.064],[.339,-.024,-.036],[.354,-.032,0],[.339,-.024,.036],[.303,.002,.064]])
}

function butterfly(r){
  const g=r.body,c=0xffd92b,f=0xff9c18,b=0x302042
  shell(g,[
    [-.339,0,.001,.001,f],[-.29,0,.053,.03,f],[-.242,0,.085,.051,c],
    [-.17,.009,.185,.08,c],[-.092,.019,.257,.105,c],[-.088,.019,.259,.106,milk],
    [-.028,.014,.272,.119,milk],[-.024,.014,.272,.12,c],[.084,0,.243,.122,c],
    [.088,0,.242,.12,milk],[.128,0,.217,.114,milk],[.134,0,.212,.112,b],
    [.197,-.004,.161,.09,b],[.203,-.005,.155,.087,milk],[.225,-.007,.137,.079,milk],
    [.232,-.009,.133,.077,c],[.274,-.024,.081,.049,c],[.321,-.044,.046,.032,c],[.355,-.046,.002,.001,f]
  ],20,(x,v)=>x>-.15&&x<.229?-.043*v:0)
  ball(g,f,-.099,.232,0,.2,.067,.028,14).rotation.z=-.44
  ball(g,c,-.092,.214,0,.192,.073,.033,14).rotation.z=-.44
  curve(g,milk,.012,[[-.113,.297,0],[-.239,.367,0],[-.337,.367,0],[-.423,.326,0]])
  ball(g,f,-.108,-.201,0,.175,.085,.033,12).rotation.z=.46
  for(const s of sides){
    ball(g,milk,-.154,.099,.078*s,.064,.07,.017,12).rotation.y=-.32*s
    ball(g,b,-.154,.099,.094*s,.05,.055,.017,12).rotation.y=-.32*s
  }
  tail(r,-.291,.075,c,f,milk)
  flippers(r,.057,-.058,.106,f,milk)
  fishFace(r,.166,.045,.1,.054)
  ball(g,coral,.34,-.045,0,.027,.025,.033,9)
  ball(g,0x983339,.355,-.044,0,.014,.012,.023,8)
}

function golden(r){
  const g=r.body,y=0xffcf2d,o=0xff8f21
  shell(g,[
    [-.315,0,.001,.001,o],[-.28,0,.071,.062,y],[-.22,0,.162,.14,y],
    [-.134,0,.236,.202,y],[-.013,0,.276,.241,y],[.1,0,.273,.24,y],
    [.212,0,.223,.19,y],[.293,0,.15,.128,y],[.336,0,.077,.066,y],[.35,0,.001,.001,y]
  ],24,null,(x,v,z,c)=>v<-.2?milk:v>.61?0xffae1c:c)
  for(const s of sides){
    for(const [x,h,z,radius] of [[-.138,.1,.183,.027],[-.049,.145,.198,.033],[.048,.139,.212,.023],[-.045,.045,.232,.022]]){
      ball(g,milk,x,h,z*s,radius,radius,radius*.64,8)
    }
  }
  ball(g,o,-.106,.23,0,.127,.091,.045,10).rotation.z=.44
  tail(r,-.265,.109,y,o,milk)
  flippers(r,.053,-.039,.231,o,0xffbd30)
  fishFace(r,.209,.047,.19,.078)
  ball(g,coral,.339,-.014,0,.043,.045,.061,11)
  ball(g,0x993133,.367,-.011,0,.02,.023,.039,10)
}

function squid(r){
  const g=r.body,v=0x9c59e6,l=0xd68dff,p=0xffb6e3
  const mantle=r.joint(.041,.013,0,(o,t)=>{
    const pulse=sin(t*4.8)
    o.scale.set(1+.04*pulse,1-.047*pulse,1-.047*pulse)
  })
  shell(mantle,[
    [-.531,0,.001,.001,v],[-.477,0,.074,.082,v],[-.349,0,.146,.138,l],
    [-.176,0,.189,.176,l],[-.056,0,.175,.171,p],[.003,0,.152,.149,milk],[.031,0,.001,.001,milk]
  ])
  for(const s of sides){
    ball(mantle,v,-.341,.111*s,0,.161,.093,.058,11).rotation.z=s*.54
    for(let i=0;i<3;i++)ball(mantle,milk,-.385+.089*i,.043+.029*(i%2),s*(.121+i*.022),.022, .028,.017,8)
  }
  ball(g,p,.1,0,0,.192,.18,.186,15)
  fishFace(r,.147,.047,.175,.073,[[.267,.002,-.099],[.285,-.051,0],[.267,.002,.099]])
  for(const s of sides){
    const arms=r.joint(.189,-.082,0,(o,t)=>{o.rotation.z=.18*sin(t*4.8+s*.68);o.rotation.y=.08*s*cos(t*4.8)})
    for(let i=0;i<4;i++){
      const z=s*(.019+.032*i),x=.334-i*.053,h=.048-i*.06
      curve(arms,i%2?p:l,.025,[[0,0,z],[x*.32,-.031+h*.52,z*1.2],[x*.73,h-.061,z*1.34],[x,h-.015,z*1.2]],7)
      ball(arms,i%2?p:l,x,h-.015,z*1.2,i?.028:.051,.031,.03,8)
      if(!i)ball(arms,milk,x+.009,h-.024,z*1.2+s*.024,.023,.016,.012,7)
    }
  }
}

function horse(r){
  const g=r.body,c=0xffaa2a,fin=0xf86d4a,y=0xffce38
  ball(g,c,0,-.073,0,.151,.231,.114,15).rotation.z=.21
  ball(g,milk,.068,-.09,0,.106,.168,.101,12).rotation.z=.14
  for(let i=0;i<3;i++)ball(g,y,.016,.017-.068*i,0,.039,.012,.12,8).rotation.z=-.16
  ball(g,c,-.034,.128,0,.088,.205,.082,11).rotation.z=.31
  ball(g,y,.035,.246,0,.163,.137,.137,14)
  for(let i=0;i<3;i++){
    const x=-.117+.092*i,h=.373+(i%2)*.048
    stick(g,fin,[.009,.296,0],[x,h,0],.05,.024,7)
    ball(g,c,x,h,0,.031,.031,.031,8)
  }
  stick(g,c,[.135,.24,0],[.316,.192,0],.075,.037)
  ball(g,fin,.313,.194,0,.032,.05,.053,10)
  ball(g,0x8f3039,.333,.193,0,.021,.026,.033,9)
  fishFace(r,.08,.263,.125,.057)
  const tail=r.joint(-.019,-.223,0,(o,t)=>{o.rotation.z=.127*sin(3.8*t)})
  curve(tail,c,.051,[[0,0,0],[-.022,-.108,0],[.054,-.202,0],[.173,-.196,0],[.206,-.116,0],[.161,-.074,0],[.122,-.115,0]],25)
  ball(tail,y,.121,-.115,0,.048,.048,.048,8)
  const fan=r.joint(-.109,.042,0,(o,t)=>{o.rotation.y=.56*sin(10*t)})
  for(const i of [-1,0,1])ball(fan,fin,-.041,i*.052,0,.092,.045,.026,9).rotation.z=-i*.55
  for(const s of sides){
    const f=r.joint(-.021,.006,s*.093,(o,t)=>{o.rotation.y=s*(.37+.27*sin(8*t))})
    ball(f,fin,-.023,-.016,0,.062,.036,.02,9).rotation.z=.62
  }
}

// Local +Z is the direction of each pincer.
function pincer(arm,s,c,tip){
  ball(arm,c,0,0,.051,.097,.078,.111,10)
  ball(arm,c,0,.02,.107,.089,.068,.091,10).rotation.x=-.22
  ball(arm,tip,-s*.052,.029,.204,.035,.038,.086,9).rotation.y=s*.28
  ball(arm,tip,s*.069,.027,.18,.026,.037,.067,9).rotation.y=-s*.36
  for(let i=0;i<2;i++)ball(arm,milk,s*(.021+i*.03),.079,.067+i*.031,.012,.011,.013,6)
}
function limb(g,p,q,end,w,c,tip){
  stick(g,c,p,q,w,w*.77,6)
  ball(g,tip,...q,w*.88,w*.9,w*.86,7)
  stick(g,c,q,end,w*.76,.006,6)
}
function lobster(r){
  const g=r.body,c=0xff4b28,d=0xcd2831,o=0xff9c3d
  ball(g,c,.085,0,0,.244,.137,.147,14)
  ball(g,o,.095,-.049,0,.224,.098,.136,12)
  const eyes=r.eyes(.092)
  const tail=r.joint(-.104,0,0,(obj,t)=>{obj.rotation.z=.155*sin(3.3*t)})
  for(let i=0;i<4;i++){
    const w=.128-i*.013
    ball(tail,i%2?c:d,-.083*i,.008-i*.004,0,.097,w*.79,w,11)
    ball(tail,o,-.083*i-.049,.005-i*.004,0,.023,w*.737,w*.93,10)
  }
  for(let i=-1;i<=1;i++)ball(tail,i?c:o,-.387,i*.009,i*.083,.115,.032,.065,10).rotation.y=i*.56
  for(const s of sides){
    eye(eyes,.263,s*.091,.048,s===1?.81:Math.PI-.81)
    const arm=r.joint(.227,-.031,s*.175,(obj,t)=>{
      obj.rotation.y=Math.PI*.5-s*(.284+.24*sin(3.9*t+s))
      obj.rotation.z=.18*s
      obj.rotation.x=-.15-.158*sin(3.9*t+s)
    })
    stick(g,d,[.125,-.055,s*.08],[.265,-.028,s*.19],.04,.057)
    pincer(arm,-s,c,o)
    const feeler=r.joint(.246,.094,s*.042,(obj,t)=>{
      obj.rotation.y=.139*sin(3.8*t+s)
      obj.rotation.z=.078*sin(4.7*t+s)
    })
    curve(feeler,c,.008,[[0,0,0],[.106,.132,.031*s],[.257,.162,.139*s],[.437,.078,.329*s]])
    ball(feeler,o,.435,.077,.329*s,.013,.013,.013,7)
    for(let i=0;i<4;i++){
      const x=.09-i*.081
      limb(g,[x,-.043,s*.081],[x-.053,-.026,s*(.235-.012*i)],[x-.118,-.152,s*(.271-.009*i)],.028,c,o)
      ball(g,milk,x+.03,.086,s*(.114-i*.016),.015,.013,.016,7)
    }
  }
  curve(g,ink,.007,[[.315,.012,-.053],[.329,-.011,0],[.315,.012,.053]])
}
function crab(r,king){
  const g=r.body,c=king?0xe8363c:0xf59637,d=king?0xbc1831:0xc95327,tip=king?0xffaa40:milk
  const w=king?.217:.279,h=king?.14:.168
  ball(g,c,0,0,0,w,h,.214,16)
  ball(g,king?0xff904a:0xffdb91,0,-.044,0,w*.97,h*.82,.214,14)
  const eyes=r.eyes(.129)
  for(const s of sides){
    stick(g,c,[.094*s,.063,.108],[.096*s,.14,.152],.031,.026)
    eye(eyes,.096*s,.157,.056,.206*s)
    ball(g,coral,.133*s,.024,.165,.041,.018,.018,8)
    for(let i=0;i<5;i++){
      const z=.122-i*.066,x=w*Math.sqrt(1-(z/.218)**2)*.938
      ball(g,d,x*s,.019,z,.034,.047,.048,8)
      ball(g,tip,x*.89*s,.071,z,.02,.021,.021,7)
    }
    stick(g,d,[s*.134,-.053,.131],[s*.246,.014,.198],.04,.059,7)
    const arm=r.joint(s*.236,.009,.179,(o,t)=>{
      o.rotation.x=-.46-.32*sin(t*3.2+s)
      o.rotation.y=s*(.17+.22*cos(3.2*t+s))
      o.rotation.z=s*.45
    })
    pincer(arm,s,c,tip)
  }
  curve(g,ink,.009,[[-.05,.037,.21],[0,.006,.214],[.05,.037,.21]])
  for(let i=0;i<2;i++){
    const legs=r.joint(0,-.055,0,(o,t)=>{
      o.rotation.z=(i?-1:1)*.038*sin(10*t)
      o.rotation.y=(i?-1:1)*.052*cos(10*t)
    })
    for(const s of sides)for(let k=0;k<4;k++){
      if((k+(s===1?1:0))%2!==i)continue
      const z=.114-k*.092,x=(king?.435:.364)-.018*Math.abs(1-k)
      const knee=[x*s,(king?.178:.073)-k*.012,z*1.41]
      limb(legs,[w*.59*s,0,z],knee,[(x+(king?.107:.073))*s,-.15,z*1.89],.039,c,tip)
      if(king){
        stick(legs,tip,knee,[s*(x+.019),knee[1]+.069,knee[2]],.023,.001,6)
        stick(legs,milk,[(x+.022)*s,knee[1]-.071,knee[2]+z*.11],[(x+.034)*s,knee[1]-.099,knee[2]+z*.15],.025,.024,7)
      }
    }
  }
  if(king){
    for(let i=0;i<7;i++){
      const x=.125*sin(i*2.4),z=.13*cos(i*2.4),y=.085
      stick(g,tip,[x,y,z],[x*1.28,.162,z*1.28],.041,.003,7)
    }
    stick(g,tip,[0,.133,0],[0,.225,0],.04,.002)
  }else{
    for(const s of sides)for(let j=0;j<3;j++)ball(g,milk,s*(.079+.049*j),.154-.014*j,.02-.027*j,.027,.014,.025,8)
  }
}

function ray(r){
  const g=r.body,blue=0x3453a6,turquoise=0x20dbdd
  shell(g,[[-.194,0,.001,.001,blue],[-.094,0,.061,.089,blue],[.063,0,.095,.153,blue],[.164,0,.089,.157,blue],[.236,0,.052,.119,blue],[.256,0,.001,.001,blue]],18,null,(x,v)=>v<-.04?milk:blue)
  const eyes=r.eyes(.023)
  const tail=r.joint(-.138,0,0,(o,t)=>{o.rotation.z=.13*sin(t*3.2);o.rotation.y=.19*cos(3.2*t)})
  curve(tail,blue,.012,[[0,0,0],[-.101,.034,0],[-.311,.014,0],[-.443,-.012,0]],12)
  ball(tail,turquoise,-.438,-.011,0,.029,.017,.018,8)
  for(const s of sides){
    eye(eyes,.185,s*.124,.039,s===1?.67:Math.PI-.67)
    ball(g,blue,.244,-.014,.099*s,.099,.032,.036,11).rotation.z=.28
    ball(g,milk,.256,-.031,.099*s,.092,.019,.036,10).rotation.z=.28
    // Deform the whole fin, including its spots and edge, as a travelling
    // wave. Tangent slopes at the shoulder stay shallow as the tip rises.
    let orig,normal
    const wing=r.joint(0,0,0,(o,t)=>{
      const {position:p,normal:n}=o.geometry.attributes
      if(!orig){orig=p.array.slice();normal=n.array.slice()}
      for(let i=0;i<p.count;i++){
        const k=i*3,z=orig[k+2],u=Math.max(0,Math.abs(z)-.072)
        const a=t*3.66-u*4,dy=u*u*.87*sin(a)
        p.array[k+1]=orig[k+1]+dy
        n.array[k+2]=normal[k+2]-s*normal[k+1]*u*.87*(2*sin(a)-4*u*cos(a))
      }
      n.needsUpdate=p.needsUpdate=true
    })
    const shape=shell(wing,[
      [.047,0,.043,.118,blue],[.144,.011,.052,.175,blue],[.228,.017,.046,.138,blue],
      [.323,.014,.035,.1,blue],[.442,.008,.029,.057,blue],[.519,.026,.017,.034,turquoise],
      [.581,.053,.001,.001,turquoise]
    ],14,null,(x,v,z,c)=>v<-.12?milk:c)
    shape.rotation.y=-s*Math.PI/2
    for(const [x,y,z,a] of [[.072,.059,.179,.024],[.005,.062,.229,.031],[-.053,.05,.297,.018],[.008,.042,.362,.014]]){
      ball(wing,turquoise,x,y,z*s,a,.011,a,8)
    }
  }
  curve(g,ink,.006,[[.248,-.007,-.058],[.253,-.019,0],[.248,-.007,.058]])
}

const makers={
  clownfish:clown, blueTang:tang, butterflyfish:butterfly,
  puffer:golden, squid, seahorse:horse, lobster,
  dungeness:r=>crab(r,false), kingCrab:r=>crab(r,true), manta:ray
}

// Forward is +X except for the crabs (+Z). Only descendants are animated,
// leaving the returned group free for navigation, scaling and ray picking.
export function makeDiveAnimal(id){
  if(!Object.hasOwn(makers,id))throw new RangeError('Unknown dive animal: '+id)
  const r=rig(),root=group(),animal=group(root)
  makers[id](r)
  const skin=batch(r.body)
  animal.add(skin)
  const moving=r.joints.map(([g,move])=>{
    const o=batch(g)
    o.material=skin.material
    o.castShadow=o.receiveShadow=false
    animal.add(o)
    return [o,move]
  })
  skin.castShadow=skin.receiveShadow=false
  skin.material.roughness=.63
  const walk=id==='kingCrab'||id==='dungeness'
  function swim(t,speed=1){
    t*=speed
    for(const [o,move] of moving)move(o,t)
    animal.rotation.y=.04*sin(t*(walk?5:3.5))
    animal.rotation.z=(id==='squid'?-.5:0)+(walk?.016:.039)*sin(t*(walk?10:3.9))
    animal.position.y=(walk?.004:.017)*sin(t*(walk?10:3.1))
  }
  swim(0)
  const size=new T.Box3().setFromObject(animal,true).getSize(new T.Vector3())
  animal.scale.setScalar(1/Math.max(size.x,size.y,size.z))
  root.name=id
  root.userData.swim=swim
  return root
}
