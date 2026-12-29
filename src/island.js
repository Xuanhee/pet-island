import * as T from 'three'
import {trees,mathChest} from './journey.js'
import {ground,shore,floorAt} from './terrain.js'
import {group,ball,cyl,box,stick,TAU,batch,randomSequence} from './shapes.js'
import {cottage,shop} from './buildings.js'
import {paperCottage,paperSite} from './paperHouse.js'
import {buildIslandChristmas,snowCap} from './christmas.js'
import {normalizeTheme} from './theme.js'

const flowers=[0xffecf1,0xff708c,0xffbc20,0xfffbda,0xfca0f1,0xfee548]
const wood=0xb36839, pale=0xfbeeaf

export function island(scene) {
  const r=randomSequence(53),root=group(), terrain=ground(scene)
  const caps=[]
  const pick=list=>list[Math.floor(r()*list.length)]
  const shade=terrain.shade
  function plant(x,z,size=1){
    const p=group(root,x,0,z)
    for(let i=0;i<5;i++){
      const a=i*2.4,s=.085+r()*.065
      const c=ball(p,pick([0x4cab45,0x6cb839,0x469f3a,0x80c335]),.107*Math.cos(a),.08,.107*Math.sin(a),s*.62,s*1.78,s*.48,6)
      c.rotation.order='YXZ';c.rotation.set(.38+r()*.69,Math.PI/2-a,0)
    }
    p.scale.setScalar(size);shade(x,z,.37*size,.36*size,'#3b60186b')
  }
  function bloom(x,z,s=1,color=pick(flowers)){
    const p=group(root,x,0,z)
    cyl(p,0x578f2e,0,.14,0,.017,.023,.29,5)
    for(let d of [-1,1])ball(p,0x54aa37,d*.068,.087,0,.1,.04,.05,6).rotation.z=d*.62
    const b=group(p,0,.29,0)
    b.rotation.x=-.45-r()*.87;b.rotation.y=(r()-.5)*.9
    for(let i=0;i<5;i++){
      const a=i*TAU/5
      ball(b,color,Math.sin(a)*.106,Math.cos(a)*.106,0,.073,.089,.046,6).rotation.z=-a
    }
    ball(b,0xffaa11,0,0,.042,.074,.075,.045,7)
    p.scale.setScalar(s);shade(x,z,.25,.24,'#4f710977')
  }
  function bush(x,z,s=1,c=0x5bc340){
    const y=floorAt(x,z)
    const p=group(root,x,y,z);p.scale.setScalar(s)
    const cc=new T.Color(c)
    for(let i=0;i<7;i++){
      const a=i*2.33,d=i<6?.39:0,k=.34+r()*.14
      ball(p,cc.clone().multiplyScalar(i===6?1.16:.81+r()*.22),Math.cos(a)*d,.24+(i===6?.23:0),Math.sin(a)*d,k,k*.93,k,8)
    }
    for(let i=0;i<7;i++){
      const a=i*2.33,x1=.39*Math.cos(a),z1=.39*Math.sin(a)
      ball(p,i%2?0xaee553:0x90d344,x1,.744+r()*.06,z1,.071,.044,.13,6).rotation.y=a
    }
    shade(x,z,1.16*s,.95*s)
  }
  function tree(x,z,s,fruit=false,tone=0){
    const t=group(null,x,0,z)
    t.scale.setScalar(s);shade(x,z,1.9*s,1.48*s,'#52782188');shade(x,z,.84*s,.7*s)
    cyl(t,0x91512c,0,.85,0,.196,.301,1.82,9)
    for(let i=0;i<5;i++){
      const a=i*TAU/5
      stick(t,i%2?0x92532e:0x9d5730,[.43*Math.cos(a),.025,.43*Math.sin(a)],[0,.64,0],.123,.16)
    }
    for(let d of [-1,1])stick(t,wood,[0,.82,.03],[.69*d,1.77,.14],.155,.124)
    const palette=[[0x419f45,0x57b833,0x77c938,0x9fd934],[0x258a54,0x39ac4c,0x58bc43,0x85d044],[0x739e19,0x8abc32,0xa6d52e,0xbede3b]][tone]
    const spin=r()*TAU
    ball(t,palette[0],0,2.02,0,1.22,1.01,1.17,12)
    for(let i=0;i<8;i++){
      const a=i*TAU/8+spin
      const b=.62+.16*r()
      ball(t,palette[i%3?1:0],.709*Math.cos(a),1.99+.17*r(),.709*Math.sin(a),b,b*.95,b,10)
    }
    for(let i=0;i<6;i++){
      const a=i*TAU/6+spin+.4
      ball(t,palette[2],.546*Math.cos(a),2.585+.15*r(),.546*Math.sin(a),.667,.66,.67,10)
    }
    ball(t,palette[3],-.04,2.996,0,.85,.69,.8,12)
    for(let i=0;i<23;i++){
      const a=i*2.4,d=.23+r()*1.01
      const leaf=ball(t,palette[(i%3===2)?1:3],Math.cos(a)*d,3.664-.696*d*d,Math.sin(a)*d,.099,.054,.17,6)
      leaf.rotation.order='YXZ';leaf.rotation.set(.44*d,Math.PI/2-a,.17)
    }
    if(fruit)for(let [u,v,w] of [[-.71,2.45,1.04],[.57,2.04,1.24],[.38,2.99,.953],[-1.18,2.18,.49],[1.17,2.4,.48]]){
      const a=group(t,u,v,w)
      const c=fruit===2?0xff990e:0xf84130
      ball(a,c,-.046,.023,0,.176,.202,.21)
      ball(a,c,.046,.019,0,.179,.2,.214)
      stick(a,wood,[0,.183,0],[.026,.34,0],.025)
      ball(a,0x398e2a,-.078,.288,.017,.146,.06,.077,7).rotation.z=-.42
      ball(a,0xffde92,-.073,.123,.164,.04,.045,.023,6)
    }
    // Keep one batch per tree so a single crown can fade independently.
    const model=batch(t)
    model.userData.tree=true
    const cap=snowCap()
    cap.visible=false
    model.add(cap)
    caps.push(cap)
    scene.add(model)
  }
  function rail(x,z,num,angle=0,white=true){
    const g=group(root,x,0,z);g.rotation.y=angle
    const main=white?0xffefbd:0xc68443,bar=white?0xf9d993:0xa26330
    for(let k=0;k<=num;k++){
      const c=group(g,k*.55,0,0)
      box(c,main,0,.362,0,.235,.68,.145,.035)
      cyl(c,main,0,.747,0,.01,.163,.16,4).rotation.y=Math.PI*.25
    }
    for(let y of [.248,.54])box(g,bar,.275*num,y,-.088,.55*num+.14,.109,.1,.018)
  }

  // Architectural center, a grassy lane and a string of hand-sewn pennants.
  const house=cottage(),store=shop(),paper=batch(paperCottage())
  root.add(house,store)
  // Keep the workshop separate so its roof can fade over the garden path.
  paper.userData.occluder='paper'
  scene.add(paper)
  house.position.set(-4.56,0,-3.08);house.rotation.y=.19
  store.position.set(4.73,0,-3.03);store.rotation.y=-.18
  paper.position.set(paperSite.x,0,paperSite.z);paper.rotation.y=paperSite.angle
  for(const [x,z] of [[-4.56,-3.08],[4.73,-3.03]]){
    shade(x,z,3.9,3.2,'#584115ac');shade(x,z+.4,3.2,2.25,'#55361aa6')
  }
  shade(paperSite.x,paperSite.z,3.7,3.05,'#584115ac');shade(paperSite.x,paperSite.z+.42,3.1,2.2,'#55361aa6')
  for(let d of [-1,1]){
    cyl(root,wood,.32+1.95*d,1.27,-4.84,.073,.101,2.54,9)
    ball(root,0xffb52f,.32+1.95*d,2.57,-4.84,.12)
  }
  let pt
  for(let i=0;i<=10;i++){
    const x=-1.63+.39*i,y=2.48-.632*(1-Math.pow(i/5-1,2))
    if(pt)stick(root,0x915735,pt,[x,y,-4.84],.018)
    pt=[x,y,-4.84]
    if(i>0&&i<10){
      const f=cyl(root,[0xe55c3d,0xffc21d,0x30bcba,0xfffcdf,0xfa7582][i%5],x,y-.186,-4.84,.203,.015,.413,3)
      f.scale.z=.16;f.rotation.z=(i-5)*.123
    }
  }
  // Wooden direction sign.
  const sign=group(root,-.807,0,-2.64)
  sign.rotation.y=.21
  cyl(sign,wood,0,.68,0,.085,.128,1.36)
  box(sign,0xc57932,0,1.188,.03,1.12,.45,.15,.06)
  box(sign,0xffce68,.01,1.216,.067,1.1,.395,.127,.049)
  box(sign,wood,.087,1.215,.144,.464,.072,.032)
  for(let i of [-1,1])box(sign,wood,-.128,1.215+i*.056,.146,.206,.076,.03).rotation.z=i*.685
  shade(-.8,-2.6,.52,.36)
  rail(-8,-.67,3,.19);rail(-3.08,-1.12,3,.32)
  rail(1.91,-1.19,2,.29)
  rail(6.42,-.71,3,-.17)
  // Old red postbox.
  const post=group(root,-5.97,0,-.36)
  post.rotation.y=.13;cyl(post,wood,0,.41,0,.088,.12,.88)
  box(post,wood,0,.849,0,.656,.126,.71,.038)
  box(post,0xc9372a,0,1.113,0,.565,.486,.65,.119)
  box(post,0xf85337,0,1.1,.304,.565,.492,.12,.056)
  box(post,0x712e15,0,1.147,.367,.389,.071,.025)
  box(post,0xffe7a2,0,1.018,.374,.192,.071,.033)
  stick(post,wood,[.285,1.09,0],[.285,1.545,0],.023)
  box(post,0xffcb1f,.362,1.49,0,.181,.127,.053,.02)
  shade(-5.97,-.36,.61,.45)

  for(const args of [[-7.84,-2.86,1.04,true,1],[-6.43,-5.61,1.15,false,2],[-5.64,-6.87,.991],[-4.53,-5.87,1.04,2,1],[-3.9,-8.42,.74,false,2],[3.27,-7.93,1.07,1],[4.75,-6.32,.883,false,1],[6.85,-5.32,1.18,1],[8.11,-1.56,1.012,2,0],[-7.88,2.02,1.178,1,0],[-6.37,4.42,.911,false,1],[7.62,3.28,1.07,1,1]]) tree(...args)
  for(const [x,z,s] of [[-6.95,-.89,.876],[-2.22,-1.48,.7],[-1.46,-4.09,.97],[2.48,-3.79,.91],[2.83,-1.67,.74],[7.02,-.88,.978],[6.96,.06,.67],[-5.07,3.88,.76],[-6.08,3.59,.95],[-7.39,2.63,.817],[6.43,3.97,1.049],[5.66,4.63,.79],[1.15,-7.56,.63],[-2.96,-6,.89],[1.35,-6.62,.73],[-5.82,1.94,.62]])bush(x,z,s,pick([0x55b637,0x4aa938,0x6ec937]))
  for(let [x,z,count] of [[-5.64,.73,5],[-2.16,-1.04,4],[2.44,-.71,4],[6.65,.74,4],[-4.76,3.61,5],[5.57,4.1,5],[-1.12,4.31,4],[1.84,3.65,4],[-1.13,-3.08,3],[-6.68,2.22,3],[.14,-5.59,3],[-4.24,2.76,3],[3.2,1.12,2]]){
    const c=pick(flowers)
    for(let i=0;i<count;i++) bloom(x+(i-count/2)*.34,z+(r()-.5)*.61,.75+r()*.69,i%2?c:pick(flowers))
  }
  for(let i=0;i<108;i++) {
    const x=r()*17-8.5,z=r()*10-5
    if(shore(x,z)>-.17 || (Math.abs(x)<3.1&&z>-.7&&z<3.6) || (Math.abs(x)>2&&z<.47) || Math.abs(x)<1.61 || (x<0&&x>-4.16&&z>2.67))continue
    plant(x,z,r()*.62+.42)
  }
  // Leave the meadow in front of the shop open for walking and playing.
  for(const [x,z] of [[5.83,1.38],[6.14,1.19],[5.61,1.24],[4.42,3.83],[4.11,3.74]]){
    bloom(x,z,.85,pick(flowers))
  }
  // A little pirate chest for sums.
  const [chestX,chestZ]=mathChest
  const chest=group(root,chestX,.012,chestZ);chest.rotation.y=.216
  shade(chestX,chestZ,1.23,.76,'#574118bd')
  box(chest,0x944022,0,.37,0,1.47,.69,.9,.078)
  box(chest,0xb85125,0,.719,0,1.453,.56,.921,.164)
  for(let y of [.16,.38,.578,.814])box(chest,0xe1772f,0,y,.45,1.37,.179,.053,.021)
  for(let x of [-.563,.563]){
    box(chest,0xffbb17,x,.423,0,.135,.836,.966,.031)
    box(chest,0xffce27,x,.719,0,.164,.664,.994,.075)
    for(let y of [.208,.495,.856])ball(chest,0xffed8e,x,y,.508,.038,.039,.02,7)
  }
  box(chest,0xffbd20,0,.651,0,1.534,.123,.991,.034)
  box(chest,0xffdc49,0,.568,.543,.373,.391,.109,.06)
  ball(chest,0x863b18,0,.615,.605,.076,.076,.02,9)
  box(chest,0x863b18,0,.525,.604,.078,.115,.023)
  for(let i=0;i<9;i++){
    const x=chestX+.49+.534*r(),z=chestZ+.426+r()*.48
    cyl(root,0xffb718,x,.039,z,.129,.133,.072,11)
    cyl(root,0xffdf38,x,.076,z,.102,.103,.014,11)
  }
  // Beach, weathered jetty, shells and sea stars.
  const jetty=group(root,-3.346,0,4.879);jetty.rotation.y=-.12
  for(let i=0;i<9;i++){
    let z=i*.421
    box(jetty,pick([0xcd8843,0xe8a65a,0xeab467]),0,.006,z,2.056+r()*.057,.172,.41,.032).rotation.y=r()*.046-.023
    for(let d of [-1,1])cyl(jetty,0x81563b,d*.768,.097,z,.034,.031,.016,6)
  }
  for(let z of [.31,1.92,3.351])for(let d of [-1,1]){
    cyl(jetty,wood,d*.99,-.007,z,.142,.15,.967)
    cyl(jetty,0xf3c784,d*.99,.481,z,.125,.127,.031)
    for(let j=0;j<3;j++)cyl(jetty,pale,d*.99,.29+.042*j,z,.155,.155,.037)
  }
  for(let i=0;i<146;i++){
    const a=r()*TAU
    const x=10.62*Math.cos(a),z=-2.35+8.43*Math.sin(a)
    if(shore(x,z)<.25||shore(x,z)>1.34)continue
    const s=.018+r()*.068
    ball(root,pick([0xe4aa61,0xffedb1,0xfff6dd]),x,-.164,z,s,.023,s*.793,6)
  }
  for(let [x,z,s] of [[-7.47,5.65,.94],[-5.34,5.6,.86],[6.67,5.34,.72],[.9,6.49,.562],[-9.45,4.72,.56],[3.97,5.85,.616]]){
    for(let j=0;j<4;j++){
      const k=(.567-j*.1)*s
      ball(root,pick([0xb3a092,0xa79584,0x9e9481,0xccb594]),x+.39*s*Math.cos(1.9*j),-.27,z+.53*s*Math.sin(1.9*j),k,k*(.84+r()*.33),k*.93,7)
    }
  }
  for(const [x,z] of [[1.68,5.89],[4.44,5.57],[-1.47,5.915],[-5.49,5.45],[7.039,5.36],[.277,5.79]]){
    const s=group(root,x,floorAt(x,z)+.014,z)
    for(let i=0;i<5;i++){
      const a=i*TAU/5
      const part=ball(s,0xff7448,Math.sin(a)*.128,0,Math.cos(a)*.128,.077,.07,.165,7)
      part.rotation.y=a
      ball(s,0xffbc70,Math.sin(a)*.139,.067,Math.cos(a)*.139,.026,.012,.026,6)
    }
    s.rotation.y=r()*TAU
  }
  // Outside the village, trees are distributed in groves with clear paths between them.
  const outer=group()
  for(const [x,z,s] of trees.slice(12)){
    const count=root.children.length
    tree(x,z,Math.min(1.14,s+.065),r()>.56?pick([1,2]):0,pick([0,1,2]))
    if(r()>.31)bush(x-.761,z+.273,.641,0x5cba47)
    for(let k=0;k<3;k++)bloom(x+.827-.323*k,z+.756+.15*r(),.79+r()*.52)
    while(root.children.length>count)outer.add(root.children[count])
  }
  for(const [x,z] of [[-3.9,-11.6],[1.16,-17.46],[-13.3,-8],[-6.61,-9.9],[17.6,-15.41],[4.04,-14.18],[15,-1.99],[-15.34,-3.55],[-10,-3.64],[-13.81,.28],[-5.9,-26.54],[-2.21,-30.72],[18.81,-22],[22.1,-11.81]]){
    bush(x,z,.79,0x53b847)
    for(let j=0;j<4;j++)bloom(x-.864+.41*j,z+.594+r()*.287,1.27)
  }
  scene.add(batch(outer))
  terrain.finish()
  const merged=batch(root);scene.add(merged)
  const xmas=buildIslandChristmas(scene,{house:[-4.56,-3.08,.19],store:[4.73,-3.03,-.18],paper})
  function setTheme(theme){
    const on=normalizeTheme(theme)==='christmas'
    terrain.setSeason(on?'christmas':'normal')
    for(const cap of caps)cap.visible=on
    xmas.setTheme(theme)
  }
  return {time:terrain.time,setTheme,update:(t)=>xmas.update(t)}
}

export function makeCrop(kind,stage){
  const root=group()
  for(let z of [-.48,.396]){
    const p=group(root,0,.174,z)
    p.scale.setScalar([.24,.611,1][stage])
    if(kind==='berry'){
      for(let i=0;i<7;i++){
        const a=i*TAU/7
        ball(p,i%2?0x399935:0x6abe32,Math.cos(a)*.17,.19,Math.sin(a)*.17,.189,.111,.185,8)
      }
      if(stage>0)for(let i=0;i<3;i++){
        const a=i*TAU/3
        ball(p,0xfd3734,Math.sin(a)*.196,.325,Math.cos(a)*.19,.137,.151,.144,9)
        ball(p,0x71be37,Math.sin(a)*.196,.467,Math.cos(a)*.19,.106,.058,.108,7)
      }
    }else{
      const corn=kind==='corn'
      if(stage>0)ball(p,corn?0xffc411:0xff7f1a,0,.166,0,.237,corn?.56:.289,.239)
      for(let i=0;i<5;i++){
        const a=i*TAU/5
        const stem=ball(p,i%2?0x52ae31:0x75d633,Math.sin(a)*.162,corn?.24:stage===0?.3:.589,Math.cos(a)*.162,.096,.29,.1,7)
        stem.rotation.order='YXZ';stem.rotation.set(.68, a,0)
      }
    }
  }
  return batch(root)
}
