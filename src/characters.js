import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { getAvatar, normalizeAvatar, skins, hairs, outfits } from './avatar.js'

// A joint is one draw call, including all the different-coloured pieces sewn onto it.
const tau = Math.PI * 2
const sides = [-1, 1]
const cream = 0xfff3d8, honey = 0xffba32, coral = 0xe53942, ink = 0x2b1422
const sphereBases = new Map()
const batches = new WeakMap()
function joint(parent, x = 0, y = 0, z = 0) {
  const j = new THREE.Group()
  j.position.set(x, y, z)
  if (parent) parent.add(j)
  batches.set(j, [])
  return j
}

function paint(j, g, color, x, y, z, rx, ry, rz) {
  const c = new THREE.Color(color)
  const a = g.attributes.position
  const colors = new Float32Array(a.count * 3)
  for (let i = 0; i < a.count; i++) c.toArray(colors, 3 * i)
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3))
  g.deleteAttribute('uv')
  if (rx || ry || rz) g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)))
  g.translate(x, y, z)
  batches.get(j).push(g)
}

function oval(j, c, x, y, z, w, h = w, d = w, rx = 0, ry = 0, rz = 0) {
  const size = Math.max(w,h,d)*j.scale.x
  const n = size > .37 ? 24 : size > .15 ? 14 : size > .058 ? 12 : 8
  if (!sphereBases.has(n)) sphereBases.set(n, new THREE.SphereGeometry(1,n,Math.round(.66*n)))
  paint(j, sphereBases.get(n).clone().scale(w,h,d), c, x,y,z, rx,ry,rz)
}

// Revolve a rounded profile, from bottom to top.
function form(j, c, x,y,z, profile, depth = 1, rx = 0, ry = 0, rz = 0, n = 24) {
  const g = new THREE.LatheGeometry(profile.map(([r,h]) => new THREE.Vector2(r,h)),n)
  paint(j, g.scale(1,1,depth), c, x,y,z, rx,ry,rz)
}

function cord(j,c,r,points,segments = 10) {
  const path = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)))
  paint(j,new THREE.TubeGeometry(path,segments,r,6),c,0,0,0)
}

function seal(root, update) {
  const material = new THREE.MeshStandardMaterial({ vertexColors:true, roughness:.84 })
  root.traverse(j => {
    const pieces = batches.get(j)
    if (!pieces?.length) return
    const mesh = new THREE.Mesh(mergeGeometries(pieces),material)
    mesh.castShadow = true
    j.add(mesh)
    batches.delete(j)
  })
  root.userData.update = update
  update(0,false,false)
  return root
}

// Small details are modelled so the characters remain readable when turned around.
function daisy(j, x,y,z, s, color = cream, rx = 0, ry = 0) {
  const flower = joint(j,x,y,z)
  flower.rotation.set(rx,ry,0)
  for (let i=0; i<6; i++) {
    const a = i*tau/6
    oval(flower,color,-s*.55*Math.sin(a),s*.55*Math.cos(a),0,s*.27,s*.44,s*.18,0,0,a)
  }
  oval(flower,honey,0,0,s*.13,s*.37,s*.37,s*.25)
  weld(j, flower)
}

function weld(parent, part) {
  part.updateMatrix()
  for (const g of batches.get(part)) batches.get(parent).push(g.applyMatrix4(part.matrix))
  parent.remove(part)
  batches.delete(part)
}

function eyes(head, x,y,z, size, human = false, style = 0) {
  const pair = joint(head,0,y,z), smile = joint(head,0,y,z)
  for (const side of sides) {
    const eye = joint(pair,side*x,0,0)
    eye.scale.set(size,human ? size*1.29 : size*1.06,size)
    eye.rotation.set(.12,side*.29,0)
    if (style === 1) {
      oval(eye,ink,0,0,0,.83,.66,.46)
      oval(eye,0xffffff,-.23,.21,.43,.23,.17,.09)
    } else if (style === 2) {
      const center = side*x
      cord(pair,ink,.016,[[center-side*.06,-.012,.04],[center,.026,.018],[center+side*.06,-.012,-.013]])
      oval(pair,ink,center-side*.06,-.012,.04,.016)
      oval(pair,ink,center+side*.06,-.012,-.013,.016)
    } else {
      // Dark limbal ring with amber iris, pupil and two catchlights.
      if (human) oval(eye,cream,0,-.05,-.08,1.13,1.05,.39)
      oval(eye,0x261521,0,0,0,1,1,.43)
      oval(eye,0x995139,0,-.21,.085,.82,.75,.38)
      oval(eye,0x1c121b,0,.12,.23,.79,.81,.32)
      oval(eye,0xffffff,-.27,.41,.52,.28,.26,.10)
      oval(eye,0xffefd5,.37,-.33,.47,.13,.12,.075)
    }
    weld(pair,eye)
    const center=side*x
    cord(smile,0x190f19,.015,[
      [center-side*.061,-.022,.036], [center,.025,.014], [center+side*.061,-.022,-.018]
    ])
  }
  return {pair,smile}
}

function blink({pair,smile},t,happy,offset = 0) {
  smile.visible = !!happy
  pair.visible = !happy
  const phase = ((t+offset) % 3.9) - 2.92
  pair.scale.y = 1 - .94 * Math.max(0, 1-Math.abs(phase)*10)
}

function sunhat(head) {
  const hat = joint(head,0,.342,-.057)
  hat.rotation.set(-.12,0,-.062)
  // A rolled brim, a straw crown and a fabric band.
  form(hat,0xf0ab42,0,0,0,[[0,-.02],[.42,-.025],[.63,-.067],[.681,-.065],[.694,-.048],[.685,-.03],[.49,.03],[0,.03]],.97)
  form(hat,0xffd570,0,0,0,[[.679,-.045],[.684,-.025],[.659,-.008],[.52,.036],[.421,.059],[0,.059]],.97)
  form(hat,0xffcd61,0,0,0,[[.445,.01],[.434,.115],[.417,.194],[.381,.261],[.317,.305],[.212,.33],[0,.337]],.97)
  for (const [r,y] of [[.412,.208],[.374,.267],[.293,.312],[.588,.018]]) {
    form(hat,0xf8b94f,0,y,0,[[r-.012,-.015],[r+.002,-.003],[r+.002,.005],[r-.015,.008]],.97)
  }
  form(hat,coral,0,0,0,[[.442,.033],[.458,.054],[.44,.147],[.429,.162],[.413,.152]],.97)
  oval(hat,0x70ad52,.245,.109,.382,.11,.045,.027,0,.45,-.4)
  daisy(hat,.316,.14,.331,.135,cream,0,.76)
  return hat
}

function sailorHat(head) {
  const hat = joint(head,0,.343,-.055)
  hat.rotation.set(-.11,0,-.07)
  const blue = 0x227bc1
  form(hat,cream,0,0,0,[[0,-.026],[.48,-.031],[.562,.088],[.558,.158],[.522,.211],[.451,.262],[.32,.294],[0,.302]],.97)
  form(hat,blue,0,0,0,[[.457,-.046],[.49,-.046],[.507,-.018],[.5,.071],[.459,.09]],.97)
  form(hat,0x164c88,0,0,0,[[.488,-.047],[.504,-.038],[.508,-.011],[.5,-.001]],.97)
  // Raised anchor on the crown.
  cord(hat,honey,.017,[[-.089,.127,.54],[-.055,.09,.549],[0,.071,.543],[.055,.09,.549],[.089,.127,.54]])
  cord(hat,honey,.017,[[0,.071,.549],[0,.127,.55],[0,.183,.543]])
  oval(hat,honey,0,.151,.55,.066,.015,.015)
  oval(hat,honey,0,.195,.54,.04,.04,.021)
  oval(hat,cream,0,.195,.558,.017,.017,.009)
  return hat
}

function forestCap(head) {
  const hat = joint(head,0,.302,-.053)
  hat.rotation.set(-.155,0,-.066)
  form(hat,0x50be7b,0,0,0,[[0,-.035],[.489,-.031],[.516,.009],[.5,.105],[.437,.219],[.319,.301],[.177,.345],[0,.36]],.97)
  form(hat,0x1a8265,0,0,0,[[.455,-.033],[.508,-.021],[.518,.018],[.508,.059],[.483,.061]],.97)
  oval(hat,0x187459,0,-.029,.435,.461,.052,.235,.16)
  oval(hat,0x2ca77d,0,-.004,.437,.46,.048,.233,.16)
  for(const s of sides) {
    cord(hat,0x25936a,.012,[[0,.355,0],[s*.165,.315,.224],[s*.243,.194,.392],[s*.25,.061,.432]])
  }
  oval(hat,honey,0,.36,0,.059,.039,.061)
  oval(hat,0xffdc54,0,.136,.468,.115,.06,.025,-.34,0,.56)
  cord(hat,0xce8623,.01,[[-.11,.077,.524],[-.048,.118,.507],[.035,.159,.48]])
  return hat
}

function playerHead(head, profile) {
  const {gender, outfit, eyes:style} = profile
  const skin = skins[profile.skin], hair = hairs[profile.hair]
  const shade = new THREE.Color(hair).multiplyScalar(.63)
  const shine = new THREE.Color(hair).multiplyScalar(1.2)
  const blush = profile.skin === 2 ? 0xd4614a : 0xff846f
  const nose = profile.skin === 2 ? 0x873b2d : 0xf2946b
  const lips = profile.skin === 2 ? 0x661e24 : 0x923f36
  oval(head,shade,0,.046,-.09,.528,.487,.456)
  oval(head,skin,0,-.011,.031,.48,.433,.416)
  for (const s of sides) {
    oval(head,skin,s*.459,-.101,.019,.08,.104,.076)
    oval(head,nose,s*.484,-.1,.073,.039,.056,.028)
    oval(head,blush,s*.312,-.123,.323,.085,.048,.021,.25,s*.62,0)
    oval(head,0xffcfad,s*.32,-.118,.345,.018,.012,.007,0,s*.6,0)
    oval(head,hair,s*.191,.09,.38,.072,.018,.022,0,s*.35,-s*.18)
    if (gender === 'girl') {
      oval(head,hair,s*.423,.123,.146,.091,.251,.104,-.1,0,s*.31)
      oval(head,shine,s*.308,.264,.238,.149,.188,.117,0,s*.54,s*.36)
      oval(head,outfits[outfit].color,s*.453,-.138,-.115,.111,.078,.103,0,0,s*.34)
      oval(head,hair,s*.51,-.262,-.12,.15,.151,.156,0,0,s*.41)
      oval(head,hair,s*.517,-.384,-.093,.118,.13,.108,0,0,-s*.26)
      oval(head,shade,s*.546,-.463,-.055,.075,.092,.074,0,0,s*.37)
      oval(head,honey,s*.526,-.173,.006,.066,.054,.044)
    } else {
      // Short side curls and flicks behind each ear.
      oval(head,hair,s*.425,.125,.153,.098,.188,.103,-.16,0,s*.14)
      oval(head,hair,s*.363,.205,.217,.124,.136,.096,0,s*.44,s*.35)
      oval(head,shade,s*.48,.067,-.083,.055,.131,.091,0,0,s*.85)
      oval(head,hair,s*.479,.111,-.015,.057,.117,.085,0,0,s*1.1)
      oval(head,hair,s*.367,-.138,-.288,.108,.165,.098,0,0,s*.52)
    }
  }
  if (gender === 'girl') {
    oval(head,shine,-.136,.272,.326,.234,.148,.098,0,-.32,.39)
    oval(head,hair,.148,.266,.322,.208,.135,.106,0,.33,-.49)
  } else {
    oval(head,hair,-.209,.25,.306,.204,.112,.099,0,-.36,.46)
    oval(head,hair,.196,.255,.321,.229,.105,.103,0,.37,-.6)
    oval(head,shine,-.014,.225,.374,.175,.096,.079,0,.1,-.51)
    oval(head,shine,-.185,.217,.348,.128,.071,.067,0,-.31,.74)
  }
  oval(head,nose,0,-.123,.433,.039,.03,.031)
  cord(head,lips,.013,[[-.066,-.186,.413],[0,-.217,.409],[.066,-.186,.413]])
  const hat = [sunhat,sailorHat,forestCap][outfit]
  return {hat:hat(head),...eyes(head,.189,-.039,.416,.076,true,style)}
}

function uniform(body, profile, color, dress) {
  const navy = 0x1c5180
  if (dress) {
    form(body,color,0,0,0,[[0,-.084],[.292,-.084],[.322,-.057],[.325,-.018],[.266,.108],[.227,.24],[.204,.296],[0,.338]],.86)
    form(body,0xff9c69,0,0,0,[[.311,-.052],[.326,-.041],[.329,-.014],[.313,-.004]],.86)
    oval(body,0xdf342e,0,.124,.224,.125,.088,.042,.34)
    daisy(body,0,.136,.273,.071,cream,-.29)
    return
  }
  const shorts = profile.outfit === 2 ? 0xac5a2e : profile.outfit === 1 ? navy : color
  oval(body,shorts,0,.019,0,.243,.15,.183)
  if (profile.outfit === 0) {
    oval(body,color,0,.156,.053,.215,.165,.153)
    oval(body,0xda312b,0,.155,.187,.119,.079,.042)
    daisy(body,0,.159,.227,.061)
  } else if (profile.outfit === 1) {
    // Woven horizontal stripes with a knotted red neckerchief.
    form(body,cream,0,0,0,[[0,.04],[.251,.04],[.26,.067],[.232,.287],[.206,.356],[0,.434]],.81)
    for (const y of [.071,.158,.245]) {
      const r=.263-.127*(y-.067)
      form(body,color,0,y,0,[[r-.02,-.008],[r,.001],[r-.003,.044],[r-.023,.05]],.815)
    }
    for(const s of sides) {
      oval(body,navy,s*.094,.366,.146,.069,.131,.052,.09,0,-s*.75)
      oval(body,coral,s*.047,.239,.211,.035,.073,.023,0,0,s*.4)
    }
    oval(body,coral,0,.295,.212,.065,.054,.044)
  } else {
    // Field jacket with a contrasting zip, bright scarf and twin pockets.
    form(body,color,0,0,0,[[0,.02],[.222,.02],[.261,.058],[.246,.301],[.182,.417],[0,.452]],.855)
    oval(body,0xffdf7a,0,.194,.216,.013,.154,.013)
    for (const s of sides) {
      oval(body,0x157657,s*.136,.127,.169,.083,.077,.044,0,s*.38)
      oval(body,0x73ba5d,s*.135,.162,.187,.079,.04,.031,0,s*.38)
      oval(body,honey,s*.135,.15,.22,.017)
      oval(body,honey,s*.09,.368,.168,.07,.142,.054,.12,0,-s*.81)
    }
    oval(body,honey,.021,.288,.224,.042,.088,.038,0,0,.4)
  }
}

// Keep a stable world transform and fishing target when changing clothes.
export function playerRig(disposeModel) {
  const rig=new THREE.Group()
  let body
  const refresh=()=>{
    if(body){rig.remove(body);disposeModel(body)}
    body=createPlayer()
    rig.add(body)
    rig.userData=body.userData
  }
  refresh()
  return {rig,refresh}
}

export function createPlayer(profile = getAvatar()) {
  const avatar = normalizeAvatar(profile)
  const {outfit} = avatar
  const dress = avatar.gender === 'girl' && outfit === 0
  const color = outfits[outfit].color
  const skin = skins[avatar.skin]
  const root = joint(), body = joint(root,0,.5), head = joint(body,0,.911,0)
  const face = playerHead(head, avatar)
  const legs = [], arms = [], elbows = [], hands = []
  const lids = joint(head,0,-.039,.416)
  oval(body,outfit === 2 ? color : cream,0,.301,0,.236,.238,.181)
  oval(body,skin,0,.495,0,.126,.135,.134)
  uniform(body, avatar, color, dress)
  oval(body,0xb56824,0,.201,-.202,.281,.301,.164)
  oval(body,0xf9ae45,0,.254,-.266,.272,.188,.12)
  oval(body,0x9a4f1a,0,.132,-.351,.055,.087,.028)
  oval(body,0xffda5a,0,.132,-.379,.03)
  for (const s of sides) {
    const leg = joint(body,s*.138,0,0), arm = joint(body,s*.221,.36,0)
    legs.push(leg)
    arms.push(arm)
    oval(leg,skin,0,-.155,0,.09,.172,.092)
    if (!dress) {
      const shorts = [color,0x1c5180,0xac5a2e][outfit]
      oval(leg,shorts,0,-.053,0,.132,.142,.144)
      oval(leg,[0xff9657,0x366ba0,0xd58d43][outfit],0,-.126,0,.128,.039,.135)
    }
    oval(leg,cream,0,-.278,0,.089,.121,.095)
    oval(leg,0xfff7dd,0,-.215,0,.101,.042,.106)
    oval(leg,0xaf3829,0,-.413,.041,.125,.083,.153)
    oval(leg,0xffda98,0,-.444,.041,.125,.055,.159)
    oval(leg,color,0,-.393,.037,.123,.082,.154)
    oval(leg,cream,0,-.404,.129,.109,.067,.086)
    oval(leg,color,0,-.353,-.002,.114,.062,.117)
    const elbow = joint(arm,0,-.17,0), hand = joint(elbow,0,-.133,.019)
    elbows.push(elbow)
    hands.push(hand)
    oval(arm,skin,0,-.121,0,.078,.119,.078)
    oval(arm,outfit === 2 ? color : cream,0,-.044,0,.121,.132,.123)
    if (outfit !== 0) oval(arm,outfit === 2 ? 0x227e5e : color,0,-.126,0,.107,.051,.108)
    oval(elbow,skin,0,-.045,0,.077,.114,.077)
    oval(hand,skin,0,0,0,.089,.103,.096)
    oval(hand,skin,-s*.054,.019,.065,.043,.055,.04)
    cord(lids,ink,.014,[[s*.118,.005,.029],[s*.177,-.03,.015],[s*.231,-.022,-.005],[s*.266,.009,-.022]])
    oval(lids,ink,s*.118,.005,.029,.014)
    oval(lids,ink,s*.266,.009,-.022,.014)
    if (outfit === 0) {
      oval(body,coral,s*.138,.337,.1,.042,.166,.059,-.45,0,s*.07)
      oval(body,honey,s*.138,.279,.166,.033,.032,.023)
      oval(body,cream,s*.088,.443,.128,.089,.066,.054,0,0,s*.47)
    }
  }
  // Wrist angles compensate for shoulder and elbow flexion so the two palms
  // meet upright, just under the chin. The fingers point slightly inward.
  const folded = sides.map(s => {
    const shoulder = new THREE.Euler(-1.2,0,-s*.18)
    const elbow = new THREE.Euler(-.864,0,-s*.793)
    const palm = new THREE.Euler(-.2,0,s*(Math.PI+.115))
    const wrist = new THREE.Quaternion().setFromEuler(shoulder)
      .multiply(new THREE.Quaternion().setFromEuler(elbow))
      .invert().multiply(new THREE.Quaternion().setFromEuler(palm))
    return {shoulder,elbow,wrist}
  })
  // Return the elf's greeting with the hand nearest him.
  root.userData.suitJoints={head,body,legs,hat:face.hat}
  root.userData.wave = (progress,side) => {
    const lift=THREE.MathUtils.smoothstep(progress,.13,.34)*(1-THREE.MathUtils.smoothstep(progress,.81,1))
    if(!lift)return
    const k=side<0?0:1,arm=arms[k],swish=Math.sin(progress*23)
    head.rotation.y+=side*.29*lift
    head.rotation.z-=side*.14*lift
    arm.rotation.x+=(-2.33-arm.rotation.x)*lift
    arm.rotation.z+=(side*(.97+.23*swish)-arm.rotation.z)*lift
    elbows[k].rotation.x=-.68*lift
    if(lift>.78)blink(face,progress,true)
  }
  // Apply after the gait. The pole takes its position from the gripping palm.
  root.userData.fish = (t,lift,miss) => {
    const breath=Math.sin(t*2.486),flex=Math.sin(t*6.71)*miss
    body.rotation.x=.052-.173*lift+.033*miss
    body.rotation.z=.039+.043*lift+.012*flex
    head.rotation.set(-.258+.019*breath-.127*lift,-.189-.037*lift,.057-.048*lift+.062*miss)
    arms[0].rotation.set(-1.064-.542*lift+.028*breath+.047*flex,0,-.649-.164*lift)
    elbows[0].rotation.set(-.662-.243*lift,0,-.169)
    hands[0].rotation.set(.743,0,.258)
    arms[1].rotation.set(-.601-.147*lift,0,.364+.439*lift)
    elbows[1].rotation.set(-1.071-.496*lift,0,-.459)
    if(lift>.74)blink(face,t,true)
    return hands[0]
  }
  root.userData.pray = (progress,t = 0) => {
    const {smoothstep} = THREE.MathUtils
    const lift = smoothstep(progress,0,.24) * (1-smoothstep(progress,.77,1))
    const bow = smoothstep(progress,.135,.32) * (1-smoothstep(progress,.69,.865))
    const closed = smoothstep(progress,.1,.15) * (1-smoothstep(progress,.76,.81))
    const breath = Math.sin(t*3)*bow
    body.position.y += breath*.009
    head.rotation.x += bow*.24 + breath*.009
    head.rotation.y *= 1-lift
    head.rotation.z *= 1-lift
    face.pair.scale.y *= 1-closed
    face.pair.visible = closed<.86
    lids.visible = !face.pair.visible
    face.smile.visible = false
    for (let i=0;i<2;i++) {
      const {shoulder,elbow,wrist}=folded[i], arm=arms[i], hand=hands[i]
      arm.rotation.x += (shoulder.x-arm.rotation.x)*lift
      arm.rotation.z += (shoulder.z-arm.rotation.z)*lift
      elbows[i].rotation.set(elbow.x*lift,0,elbow.z*lift)
      hand.position.set(0,-.133-.041*lift,.019*(1-lift))
      hand.scale.set(1-.28*lift,1+.215*lift,1-.12*lift)
      hand.quaternion.slerp(wrist,lift)
    }
  }
  // Optional opening-scene pose, applied after the normal gait.
  root.userData.stroke = (amount,phase,smiling,t) => {
    body.position.y -= amount*.115
    body.rotation.x = .18*amount
    head.rotation.x += amount*(.183+.029*Math.sin(phase))
    head.rotation.z += amount*.047*Math.cos(.5*phase)
    for (let i=0;i<2;i++) {
      const s = sides[i]
      legs[i].rotation.x -= .989*amount
      const hand = arms[i].rotation
      hand.z += (s*(.724+.128*Math.sin(phase+s*.54)) - hand.z)*amount
      hand.x += (-1.889+.146*Math.cos(phase+s*.54)-hand.x)*amount
    }
    blink(face,t,smiling)
  }
  return seal(root,(t,walking,happy) => {
    const stride = walking ? Math.sin(t*11)*Number(walking) : 0
    const hop = happy ? Math.max(0,Math.sin(t*9)) : 0
    body.position.y = .5 + Math.abs(stride)*.047 + hop*.20
    body.rotation.x = 0
    lids.visible = false
    body.rotation.y = stride*.105
    body.rotation.z = happy ? Math.sin(t*9)*.071 : stride*.028
    head.position.y = .911 + .014*Math.sin(3*t)
    head.rotation.set(-.414 + .016*Math.cos(t*3)-.061*hop, -.075*stride + .065*Math.sin(t*1.6), .043*Math.sin(t*1.8))
    for (let i=0;i<2;i++) {
      const s = sides[i]
      legs[i].rotation.x = s*stride*.61
      arms[i].rotation.x = -.07 - s*stride*.68
      arms[i].rotation.z = s*(.38 + .033*Math.cos(t*3) + (happy ? .88+.15*hop : 0))
      elbows[i].rotation.set(0,0,0)
      hands[i].position.set(0,-.133,.019)
      hands[i].scale.setScalar(1)
      hands[i].quaternion.identity()
    }
    blink(face,t,happy)
  })
}


const coats = {
  dog:   {fur:0x292638, ear:0x1b1927, inner:0x904743, sock:0xe89b46, bib:0xffdda1, nose:0x211b24},
  cat:   {fur:0xffb04b, ear:0xf99b38, inner:0xff8679, sock:0xffefd8, bib:0xffefd8, nose:0xb54b46},
  bunny: {fur:0xfff2e3, ear:0xfff6e7, inner:0xff979c, sock:0xffe8e3, bib:0xffffff, nose:0xdf6173},
  fox:   {fur:0xf47628, ear:0x562328, inner:0xffab66, sock:0x5d2720, bib:0xffecce, nose:0x281821}
}

function petEar(e, id, s, c) {
  if (id === 'dog') {
    oval(e,c.ear,s*.056,-.066,.005,.134,.232,.093,.24,-s*.39,s*.49)
    oval(e,c.ear,s*.005,.014,-.017,.145,.179,.099,-.13,-s*.42,s*.46)
  } else if (id === 'bunny') {
    oval(e,c.ear,0,.12,0,.107,.307,.088)
    oval(e,c.inner,0,.143,.053,.064,.211,.042)
  } else {
    form(e,c.ear,0,0,0,[[0,-.127],[.155,-.055],[.166,.01],[.138,.14],[.073,.24],[.034,.281],[0,.286]],.76,0,0,0,14)
    oval(e,c.inner,0,.103,.072,.089,.128,.055,-.2,0,0)
    if (id === 'fox') oval(e,c.fur,0,-.006,.05,.168,.103,.104)
  }
}

function petHead(head,id,c) {
  const ears = []
  const dog = id === 'dog', fox = id === 'fox'
  oval(head,c.fur,0,0,0,.445,.388,.373)
  if (id === 'cat') {
    for (let i=-1;i<=1;i++) oval(head,c.stripe ?? 0xe3772b,.12*i,.262,.248,.043,.132,.043,-.69,i*.1,.12*i)
  }
  for (const s of sides) {
    const e = joint(head,s*(dog ? .366 : id === 'bunny' ? .172 : .261),dog ? .158 : .246,dog ? -.008 : -.027)
    ears.push(e)
    petEar(e,id,s,c)
    if (dog) {
      // The pup's two little yellow eyebrows are deliberately oversized at island scale.
      oval(head,c.brow ?? 0xffbc38,s*.158,.137,.329,.069,.054,.024,-.31,s*.31,s*.15)
    } else if (fox) {
      oval(head,c.bib,s*.229,-.157,.236,.181,.09,.067,.36,s*.65,s*.33)
      oval(head,c.bib,s*.169,.13,.321,.068,.029,.022,-.3,s*.27,-s*.23)
    }
    if (id === 'cat') {
      for (let k=0;k<2;k++) {
        oval(head,c.stripe ?? 0xd87226,s*.37,.061-k*.087,.19,.097,.024,.017,0,s*.94,s*.1)
        cord(head,0x8d4b35,.007,[[s*.264,-.132-k*.055,.286],[s*.37,-.127-k*.083,.254],[s*.452,-.11-k*.119,.221]],5)
      }
    }
    oval(head,dog ? 0xeb786a : 0xff8678,s*.263,-.127,.278,.068,.038,.016,.32,s*.603,s*.06)
  }
  if (dog) {
    oval(head,ink,0,-.215,.34,.076,.072,.037,.21)
    oval(head,0xff6277,0,-.247,.367,.052,.056,.028,.36)
    oval(head,0xea3554,0,-.231,.393,.006,.025,.005,.36)
  }
  for (const s of sides) {
    oval(head,c.bib,s*.063,-.155,.334,.108,.092,.082,.22,s*.15,0)
    cord(head,0x864238,.008,[[0,-.15,.413],[s*.048,-.188,.408],[s*.092,-.168,.414]],7)
  }
  const nr = dog || fox ? .063 : .045
  oval(head,c.nose,0,-.114,.414,nr,nr*.716,nr*.65)
  oval(head,dog || fox ? 0x917377 : 0xffbab2,-nr*.195,-.098,.414+nr*.6,nr*.32,nr*.14,nr*.089)
  return {ears,face:eyes(head,.181,-.005,.342,.074)}
}

function petTail(j,id,c) {
  if (id === 'dog') {
    const arc = new THREE.CatmullRomCurve3([
      [0,0,0],[.019,.071,-.141],[.076,.235,-.223],[.136,.341,-.12],[.154,.318,-.014]
    ].map(v=>new THREE.Vector3(...v)))
    const curl = new THREE.TubeGeometry(arc,20,.066,9)
    paint(j,curl,c.fur,0,0,0)
    const tip = new THREE.Color(c.sock)
    const colors = curl.attributes.color
    for (let i=160;i<colors.count;i++) colors.setXYZ(i,tip.r,tip.g,tip.b)
    oval(j,c.sock,.154,.318,-.014,.066)
  } else if (id === 'bunny') {
    oval(j,0xfffcf6,0,.025,-.045,.133,.131,.135)
  } else if (id === 'fox') {
    oval(j,c.fur,.072,.164,-.186,.15,.301,.15,-.785,0,-.31)
    oval(j,c.bib,.137,.327,-.317,.115,.191,.122,-.573,0,-.33)
  } else {
    const path = [[0,0,0],[.07,.033,-.176],[.134,.151,-.283],[.204,.391,-.286],[.259,.462,-.214]]
    cord(j,c.fur,.054,path)
    oval(j,0xe47e31,.205,.392,-.282,.058,.053,.057)
    oval(j,c.bib,.261,.46,-.217,.057,.057,.069)
  }
}

function star(j,x,y,z,r,tilt=0) {
  const shape = new THREE.Shape()
  for (let i=0;i<10;i++) {
    const a=tau*i/10
    const radius = r*(i%2 ? .446 : .874)
    const px=-Math.sin(a)*radius, py=Math.cos(a)*radius
    if (i===0) shape.moveTo(px,py)
    else shape.lineTo(px,py)
  }
  shape.closePath()
  const g = new THREE.ExtrudeGeometry(shape,{depth:r*.111,bevelSize:r*.074,bevelThickness:r*.103,bevelSegments:2})
  g.setIndex(Array.from({length:g.attributes.position.count},(_,i)=>i))
  paint(j,g,0xffbf28,x,y,z,tilt,0,0)
}

// The six island companions each wear a local motif. Sew the details into
// the existing head and body batches so walking, flying and rolling animate
// the accessories without introducing a draw call for each small piece.
const accessoryColors={
  dog:[0xf39823,0x99462a],cat:[0x42c7a1,0x087d75],bunny:[0xfa8ca7,0xb8396a],
  fox:[0xe7593b,0x982944],parrot:[0x49c2f0,0x2072c7],penguin:[0x6074d9,0x333e91]
}

function petMotif(j,id,x,y,z,size){
  const motif=joint(j,x,y,z)
  const light=id==='fox'?honey:cream
  if(id==='bunny'){
    daisy(motif,0,0,0,.092,cream)
  }else if(id==='parrot'){
    for(const side of [-1,0,1])oval(motif,light,.05*side,side?-.015:.011,0,.049,side?.036:.056,.017)
  }else if(id==='penguin'){
    for(let k=0;k<3;k++)oval(motif,light,0,0,0,.014,.093,.01,0,0,k*tau/6)
  }else if(id==='fox'){
    for(let k=-2;k<=2;k++){
      const angle=k*.6
      oval(motif,light,Math.sin(angle)*.046,Math.cos(angle)*.046-.017,0,.024,.053,.012,0,0,-angle)
    }
    oval(motif,light,0,-.05,0,.009,.041,.009)
  }else if(id==='cat'){
    for(const side of sides)oval(motif,light,.037*side,.008,0,.033,.065,.013,0,0,-.74*side)
    oval(motif,light,0,-.042,0,.009,.032,.009)
  }else{
    oval(motif,cream,0,-.019,0,.009,.072,.01)
    oval(motif,cream,0,.062,0,.02,.03,.012)
    for(const side of sides)for(let k=0;k<2;k++)
      oval(motif,cream,side*.03,.024-k*.048,0,.016,.034,.013,0,0,-.77*side)
  }
  motif.scale.setScalar(size)
  weld(j,motif)
}

function dressAccessories(body,head,id,outfit,equip){
  if(!equip||!accessoryColors[id])return
  const [tone,shade]=accessoryColors[id]
  const bird=id==='penguin'||id==='parrot'
  const suffix=id[0].toUpperCase()+id.slice(1)
  if(equip.hat==='hat'+suffix){
    const cap=joint(head,id==='bunny'?0:-.066,.353,id==='bunny'?.125:.068)
    cap.rotation.set(-.23,0,id==='bunny'?0:.135)
    // A small beret leaves the ears, parrot's crest and the eyes visible.
    cap.scale.setScalar(id==='bunny'?.7:id==='dog'?1:.87)
    oval(cap,shade,0,.006,0,.231,.057,.209)
    oval(cap,tone,-.008,.052,0,.255,.102,.236)
    oval(cap,shade,-.039,.142,-.022,.038,.026,.036)
    oval(cap,shade,.014,.046,.222,.078,.074,.019)
    petMotif(cap,id,.014,.046,.244,.66)
    weld(head,cap)
  }
  if(equip.pack==='pack'+suffix){
    const bag=joint(body,0,bird?.43:.532,bird?-.317:-.266)
    bag.rotation.x=bird?.08:-.75
    if(outfit==='cape'||outfit==='bee')bag.position.z-=.095
    for(const side of sides){
      oval(bag,shade,side*.18,0,0,.069,.145,.11)
      oval(bag,tone,side*.19,-.016,-.04,.068,.092,.093)
      oval(bag,cream,side*.217,.008,-.066,.044,.016,.074)
    }
    oval(bag,shade,0,-.012,0,.22,.2,.145)
    oval(bag,tone,0,-.02,-.017,.218,.191,.155)
    oval(bag,shade,0,.049,-.099,.203,.118,.088)
    oval(bag,cream,0,-.064,-.178,.043,.039,.017)
    petMotif(bag,id,0,.063,-.19,.91)
    weld(body,bag)
  }
  if(equip.badge==='badge'+suffix){
    const y=bird?.39:.302
    const badge=joint(body,0,y,.347)
    oval(badge,honey,0,0,0,.101,.101,.022)
    oval(badge,shade,0,0,.013,.085,.085,.018)
    petMotif(badge,id,0,0,.033,.73)
    weld(body,badge)
  }
}

function dressPet(body,head,outfit,id) {
  const hasScarf = outfit === 'scarf', cape = outfit === 'cape'
  const band = hasScarf ? 0xf73740 : cape ? 0x459ae7 : outfit === 'bee' ? 0xf9a919 : 0x2eacbc
  oval(body,band,0,.409,.168,.259,.084,.155,.17)
  if (hasScarf) {
    // A loose triangular neckerchief with two tails tied off on one side.
    form(body,band,0,.281,.273,[[0,-.098],[.04,-.091],[.147,-.016],[.222,.073],[.245,.127],[0,.137]],.333,.1)
    oval(body,0xd51832,.251,.367,.134,.099,.077,.093)
    oval(body,coral,.36,.33,.067,.069,.159,.065,.555,0,1.179)
    oval(body,0xff504c,.334,.284,.182,.073,.147,.067,0,0,.51)
    oval(body,cream,0,.277,.34,.033,.026,.012)
    for (let i=-1;i<=1;i++) oval(body,cream,i*.033,.321-.012*i*i,.354,.013,.016,.009)
  } else if (cape) {
    form(body,0x419beb,0,.428,-.218,[[0,-.26],[.349,-.237],[.36,-.218],[.289,.042],[.211,.165],[0,.209]],.97,.545)
    form(body,0x92dffc,0,.428,-.218,[[.346,-.233],[.365,-.213],[.359,-.191]],.97,.545)
    oval(body,0x419beb,0,.322,.268,.157,.111,.075,.29)
    star(body,0,.312,.353,.107)
    if(id==='unicorn')star(body,0,.614,-.448,.105,.85)
    else star(body,0,.532,-.55,.103,.34)
  } else if (outfit === 'bee') {
    const bird=id==='parrot'||id==='penguin'
    if(bird){
      // Winged friends stand upright, so the stripes wrap around their tummy.
      oval(body,honey,0,.34,0,.308,.337,.279)
      for(const y of [-.202,-.053]){
        const belt=[-.044,-.022,0,.022,.044].map(d=>[.314*Math.sqrt(1-((y+d)/.341)**2),y+d])
        form(body,0x492134,0,.34,0,belt,.91)
      }
    }else{
      oval(body,honey,0,.383,-.091,.285,.265,.37)
      for (const z of [-.228,-.032]) {
        const radius = (offset) => .293*Math.sqrt(1-((z+.091+offset)/.373)**2)
        form(body,0x492134,0,.383,z,[[0,-.052],[radius(-.052),-.052],[radius(0),0],[radius(.052),.052],[0,.052]],.94,Math.PI/2)
      }
    }
    for (const s of sides) {
      oval(body,0xccf7ff,s*(bird ? .335 : .257),bird ? .437 : .594,-.18,.118,.196,.075,-.36,0,-s*.85)
      oval(body,0xe9faff,s*(bird ? .262 : .215),bird ? .392 : .55,-.286,.103,.153,.068,-.82,0,-s*.87)
      cord(head,0x472335,.017,[[s*.09,.318,.124],[s*.12,.456,.179],[s*.191,.531,.181]])
      oval(head,0xffbb26,s*.195,.542,.181,.061)
    }
  } else if (outfit === 'bow') {
    const bow = joint(head,.207,.303,.213)
    bow.rotation.set(-.41,.48,-.28)
    for (const s of sides) {
      oval(bow,0xeb3061,s*.073,-.081,-.028,.053,.103,.036,0,0,s*.44)
      oval(bow,0xff5889,s*.112,.019,0,.107,.105,.052,0,0,s*.43)
      oval(bow,0xc91d55,s*.071,.006,.036,.043,.018,.012,0,0,s*.25)
      oval(bow,0xffcad6,s*.14,.071,.044,.021,.022,.011)
      oval(bow,0xffcad6,s*.158,-.021,.045,.016,.016,.008)
    }
    oval(bow,0xff4167,0,0,.04,.066,.066,.052)
    weld(head,bow)
  } else if (outfit === 'flower') {
    for (let i=-2;i<=2;i++) {
      const a=i*.45
      oval(head,0x52ad4d,.397*Math.sin(a),.289-i*i*.015,.285*Math.cos(a),.138,.042,.035,-.4,a,i*.33)
      daisy(head,.409*Math.sin(a),.306-i*i*.017,.318*Math.cos(a),i===0 ? .111 : .089,i%2 ? 0xff77a2 : 0xfffcee,-.583,a)
    }
  }
  if (!cape && !hasScarf) {
    oval(body,0xfcb01a,0,.329,.303,.06,.065,.04)
    oval(body,0xffdd66,-.012,.339,.333,.031,.032,.012)
  }
}

// A curved bib follows the ellipsoid all the way to the cheeks. Building one
// continuous patch avoids seams where the two sides of the face meet.
function plumage(part,color,center,radii,outline) {
  const border = new THREE.CatmullRomCurve3(outline.map(([u,v])=>new THREE.Vector3(u,v,0)),true)
  const steps=48, rings=6
  const [rx,ry,rz]=radii
  const verts=[0,0,rz], index=[]
  for(let row=0;row<rings;row++){
    const start=1+row*steps
    for(let k=0;k<steps;k++){
      const {x,y}=border.getPoint(k/steps).multiplyScalar((row+1)/rings)
      verts.push(rx*x,ry*y,rz*Math.sqrt(Math.max(0,1-x*x-y*y)))
      const a=start+k,b=start+(k+1)%steps
      if(!row)index.push(0,a,b)
      else index.push(a-steps,a,b,b,b-steps,a-steps)
    }
  }
  const patch=new THREE.BufferGeometry()
  patch.setAttribute('position',new THREE.Float32BufferAttribute(verts,3))
  patch.setIndex(index)
  patch.computeVertexNormals()
  paint(part,patch,color,...center)
}

// Rounded, overhanging upper bill with a narrow hooked tip in profile.
function parrotBill(head) {
  const sections=[
    [.004,-.206,.010,.504],[.034,-.184,.025,.494],[.069,-.145,.054,.462],
    [.101,-.103,.093,.423],[.105,-.068,.089,.414],[.091,-.035,.072,.404],
    [.061,-.011,.049,.392],[0,.001,0,.382]
  ]
  const g=new THREE.LatheGeometry(sections.map(([r,y])=>new THREE.Vector2(r,y)),20)
  const p=g.attributes.position
  for(let k=0;k<p.count;k++){
    const [r,,d,z]=sections[k%sections.length]
    p.setZ(k,z+(r ? d*p.getZ(k)/r : 0))
  }
  g.computeVertexNormals()
  paint(head,g,0xff6342,0,0,0)
  oval(head,0xffb479,-.034,-.046,.484,.024,.011,.007,-.27,-.26,.3)
}

function birdHead(head,parrot,c) {
  oval(head,c.fur,0,0,0,.443,.394,.378)
  const faceShape=parrot
    ? [[0,.66],[-.52,.605],[-.85,.28],[-.9,-.12],[-.73,-.46],[-.4,-.66],[0,-.78],
       [.4,-.66],[.73,-.46],[.9,-.12],[.85,.28],[.52,.605]]
    : [[0,.285],[-.324,.575],[-.626,.511],[-.814,.211],[-.843,-.193],[-.706,-.509],
       [-.371,-.788],[0,-.895],[.371,-.788],[.706,-.509],[.843,-.193],[.814,.211],[.626,.511],[.324,.575]]
  plumage(head,c.face,[0,0,0],[.451,.403,.385],faceShape)
  const tuft=joint(head,0,.35,-.064)
  if(parrot){
    oval(tuft,0x119d84,.024,.053,-.076,.069,.159,.062,-.72,0,-.44)
    oval(tuft,0x96e85f,-.071,.042,-.056,.052,.129,.045,-.91,0,.63)
    oval(tuft,0x34d798,-.019,.087,.007,.056,.151,.052,-.59,0,.13)
    parrotBill(head)
  }else{
    oval(tuft,0x324c82,-.025,.022,-.017,.051,.096,.047,-.88,0,.71)
    oval(tuft,0x263b69,.05,.024,-.033,.047,.083,.043,-.9,0,-.59)
    oval(head,0xff9d19,0,-.092,.409,.113,.059,.101,-.081)
    oval(head,0xffd867,-.034,-.066,.485,.030,.009,.011,-.44,-.24,.14)
  }
  const jaw=joint(head,0,parrot?-.135:-.109,.382)
  oval(jaw,0x963235,0,0,.036,.079,.036,.072)
  oval(jaw,parrot?0xfd8036:0xff7922,0,-.028,.031,.083,.045,.076)
  for(const s of sides){
    oval(head,parrot ? 0xff9141 : 0xfa9190,s*.257,-.116,.294,.067,.04,.017,.27,s*.6,s*.075)
    oval(head,parrot ? 0xffcc70 : 0xffb6ac,s*.269,-.108,.307,.022,.010,.008,.21,s*.53)
    if(parrot){
      oval(head,0x0f9777,s*.409,-.019,-.098,.025,.054,.107,-.46,s*.32)
      oval(head,0x98ef94,s*.392,.042,-.145,.023,.039,.101,-.42,s*.43)
    }
  }
  const face=eyes(head,.176,.001,.356,.074)
  return {tuft,jaw,face}
}

function wingFeathers(wing,parrot,c,s) {
  if(parrot){
    // Staggered turquoise flight feathers with a lighter leading edge.
    for(let j=0;j<3;j++){
      oval(wing,[0x197aae,0x059cb8,0x06b5b7][j],s*(.01+j*.017),-.19+j*.01,-.165+j*.085,
        .065,.232-j*.022,.064,.665-j*.166,0,s*.056)
    }
    oval(wing,0x0bb992,s*.031,-.098,-.054,.097,.196,.135,.49)
    for(let j=-1;j<=1;j++){
      oval(wing,0x66e88b,s*(.107-.023*j*j),-.061+j*.042,-.044-j*.068,.022,.062,.035,.44)
    }
  }else{
    form(wing,c.fur,0,0,0,[[0,-.374],[.043,-.344],[.078,-.238],[.092,-.121],
      [.077,-.019],[.052,.045],[0,.072]],1.46,.169,0,0,16)
    oval(wing,c.face,-s*.047,-.157,.032,.046,.162,.087,.213)
  }
}

function createBird(parrot,outfit,colors,equip){
  const palette=parrot
    ? {fur:0x42d79b,face:0xffeb62,bib:0xfff5a4,sock:0xf18a34}
    : {fur:0x22365e,face:0xfff8e8,bib:0xfff8e8,sock:0xff8d1b}
  const c={...palette,...colors}
  const root=joint(),body=joint(root),head=joint(body,0,.855,.045)
  const {tuft,jaw,face}=birdHead(head,parrot,c)
  const wings=[],feet=[],tail=joint(body,0,.31,-.161)
  const bee=outfit==='bee'
  if(!bee){
    oval(body,c.fur,0,.406,0,.306,.337,.278)
    plumage(body,c.bib,[0,.406,0],[.314,.346,.286],
      [[0,.287],[-.48,.237],[-.733,.043],[-.631,-.426],[-.352,-.8],[0,-.906],
       [.352,-.8],[.631,-.426],[.733,.043],[.48,.237]])
  }
  if(outfit!=='cape'){
    if(parrot){
      for(let j=-1;j<=1;j++)
        oval(tail,j?0x0abcaf:0x1488c1,j*.069,-.013,-.215,.077,.056,j?.255:.328,-.14,-j*.176)
    }else oval(tail,c.fur,0,-.049,-.132,.119,.076,.139,-.213)
  }
  for(const s of sides){
    const wing=joint(body,s*.263,.532,0)
    wingFeathers(wing,parrot,c,s)
    const foot=joint(root,s*.124,.132,.005)
    oval(foot,c.sock,0,-.005,0,.058,.097,.063)
    oval(foot,c.sock,0,-.066,.048,.116,.064,.136)
    for(let k=-1;k<=1;k++){
      oval(foot,0xffab2b,k*.066,-.075,.144-.011*k*k,.051,.047,.073,0,k*.177)
    }
    wings.push(wing);feet.push(foot)
  }
  const attire=joint(body,0,.066,0)
  dressPet(attire,head,outfit,parrot?'parrot':'penguin')
  weld(body,attire)
  dressAccessories(body,head,parrot?'parrot':'penguin',outfit,equip)
  // Performance offsets sit on top of the ordinary pose. The root belongs
  // to the island, which steers the flight and supplies the ground height.
  function fly(u,weight){
    const phase=12*tau*u
    const stroke=Math.sin(phase)
    const pitch=.48+.045*Math.cos(phase)
    // Pitch about the breast, keeping the eyes facing the flight direction.
    body.position.z-=weight*.406*Math.sin(pitch)
    body.position.y+=weight*.406*(1-Math.cos(pitch))
    body.rotation.x+=weight*pitch
    head.rotation.x-=weight*(pitch-.087)
    tuft.rotation.x-=weight*(.36+.08*stroke)
    tail.rotation.x-=weight*(.38+.148*stroke)
    jaw.rotation.x+=weight*(.304+.157*Math.sin(phase*.5))
    for(let i=0;i<2;i++){
      const s=sides[i]
      wings[i].rotation.x-=weight*(pitch+.156*Math.cos(phase))
      wings[i].rotation.y+=s*weight*(.062-.206*Math.cos(phase))
      wings[i].rotation.z+=s*weight*(1.156+.735*stroke)
      // Feet trail behind the belly in flight, extending before touchdown.
      feet[i].position.y+=weight*.093+.09*Math.sin(Math.PI*weight)
      feet[i].position.z-=weight*.154
      feet[i].rotation.x+=weight*(2.24+.079*stroke)
    }
    return u<.23||u>.77
  }

  function dance(u,weight){
    const phase=3*tau*u
    const rock=Math.sin(phase),beat=rock*rock
    const flutter=Math.sin(phase*3-.54)
    body.rotation.z+=weight*.238*rock
    body.rotation.y-=weight*.26*Math.sin(phase-.36)
    body.position.y+=weight*.046*beat
    head.rotation.z+=weight*.071*Math.sin(phase-.74)
    head.rotation.x+=weight*.108*Math.cos(phase*2-.57)
    tuft.rotation.x+=weight*.249*beat
    jaw.rotation.x+=weight*(.265+.25*beat)
    tail.rotation.y+=weight*.517*rock
    for(let i=0;i<2;i++){
      const s=sides[i],kick=Math.max(0,s*rock)*weight
      // Tilt towards the planted foot and swing the raised foot forward.
      feet[i].position.y+=kick*.094
      feet[i].position.z+=kick*.098
      feet[i].rotation.x-=kick*.455
      wings[i].rotation.x-=weight*(.313+.234*flutter)
      wings[i].rotation.z+=s*weight*(.946+.433*flutter-.254*s*rock)
    }
    return beat>.12
  }
  return seal(root,(t,walking,happy,progress=false)=>{
    const moving=Number(walking)||0
    const cycle=t*(parrot?15:12)
    const stride=moving*Math.sin(cycle)
    const hop=happy?Math.max(0,Math.sin(t*9.15)):0
    const breath=Math.sin(t*3.2)
    const lift=(parrot ? .072 : .042)*Math.abs(stride)
    const sway=stride*(parrot ? .048 : .135)+.012*Math.sin(t*2)
    body.position.set(-sway*.33,lift+.154*hop+.004*breath,0)
    body.rotation.set(.063*moving,.103*stride,sway)
    head.position.y=.855+.009*breath
    head.rotation.set(-.402+.029*breath-.103*hop,.125*Math.sin(t*1.64)-.071*stride,.074*Math.sin(t*1.8)-sway*.41)
    tuft.rotation.x=.096*Math.sin(t*4.1)+hop*.29-lift
    jaw.rotation.x=happy ? .48+.126*Math.sin(17*t) : .015*breath
    tail.rotation.set(.064*Math.sin(t*5)+.27*hop,.21*Math.sin(t*4.6),0)
    for(let i=0;i<2;i++){
      const s=sides[i],step=stride*s
      const flap=parrot ? moving*(.74+.64*Math.cos(cycle*1.35)) : .123*Math.abs(stride)
      const stretch=happy ? .65+.684*hop : flap
      wings[i].rotation.set(.089+.22*step,-s*.133,s*(.242+.031*breath+stretch))
      const foot=feet[i],raise=Math.max(0,-s*Math.cos(cycle))*moving
      foot.position.set(s*.124,.132+.074*raise+.119*hop,.005+.088*step)
      foot.rotation.set(-.216*step+.255*hop,s*.134,s*.116*hop)
    }
    // Intro poses still use a boolean fourth argument. Only a numeric
    // progress in (0,1) adds a trick, with zero offset at both endpoints.
    let smiling=happy||progress===true
    if(Number.isFinite(progress)&&progress>0&&progress<1){
      const edge=Math.min(1,progress*9,(1-progress)*9)
      const weight=edge*edge*(3-2*edge)
      const grin=parrot ? fly(progress,weight) : dance(progress,weight)
      if(grin&&weight>.35)smiling=true
    }
    blink(face,t,smiling,parrot ? .37 : 1.55)
  })
}

// All tricks are in pet-local coordinates. The world still owns placement and heading.
function petEase(p,a,b) {
  const u=THREE.MathUtils.clamp((p-a)/(b-a),0,1)
  return u*u*(3-2*u)
}

function petJump(p,a,b) {
  const u=THREE.MathUtils.clamp((p-a)/(b-a),0,1)
  return 4*u*(1-u)
}

const rainbow=[0xff609c,0xff9a5e,0xffda52,0x55e6ba,0x56c5ff,0xaa83ff]

// Each lock starts under the coat, swells into a soft curl and tapers to a tip.
function hairLock(part,color,radius,points) {
  const path=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)))
  const g=new THREE.TubeGeometry(path,16,radius,8)
  const v=g.attributes.position,point=new THREE.Vector3()
  for(let i=0;i<=16;i++){
    const t=i/16,center=path.getPointAt(t)
    const size=Math.sqrt(Math.max(0,1-((t-.4)/.6)**2))
    for(let j=i*9;j<i*9+9;j++){
      point.fromBufferAttribute(v,j).sub(center).multiplyScalar(size).add(center)
      v.setXYZ(j,point.x,point.y,point.z)
    }
  }
  g.computeVertexNormals()
  paint(part,g,color,0,0,0)
}

function unicornHead(head,fur,ears) {
  oval(head,fur,0,0,0,.442,.393,.379)
  oval(head,0xffdee6,0,-.166,.348,.196,.127,.139,.15)
  for(const s of sides){
    const ear=joint(head,s*.245,.249,-.034)
    ears.push(ear)
    form(ear,fur,0,0,0,[[0,-.076],[.105,-.023],[.119,.068],[.097,.164],
      [.052,.251],[.019,.282],[0,.286]],.72,0,0,0,16)
    oval(ear,0xff92b4,0,.138,.045,.069,.104,.039,-.191)
    oval(head,0xff87a9,s*.275,-.109,.275,.067,.036,.018,.28,s*.67)
    oval(head,0xffd6cf,s*.285,-.101,.288,.019,.01,.008,.28,s*.67)
    oval(head,0xb6617a,s*.084,-.149,.472,.017,.026,.011,-.13,s*.27,-s*.38)
  }
  cord(head,0x8e465e,.01,[[-.064,-.202,.474],[0,-.231,.469],[.064,-.202,.474]])
  // The forelock sweeps across the brow, leaving room for the horn and bow.
  for(const [i,color] of rainbow.entries()){
    const k=i-2.5
    hairLock(head,color,.069,[
      [k*.044,.316,.084],[k*.073,.403-.01*k*k,-.095],
      [k*.077+.029,.273-.008*k*k,-.311],[k*.068-.024,.012,-.406+.006*k*k],
      [k*.064-.071,-.185,-.371+.007*k*k],[k*.045+.037,-.322,-.316]
    ])
  }
  hairLock(head,rainbow[0],.093,[[.023,.311,.058],[-.136,.349,.14],[-.288,.246,.18],[-.376,.156,.151],[-.404,.064,.201]])
  hairLock(head,rainbow[1],.071,[[.005,.301,.108],[-.125,.306,.234],[-.263,.213,.238],[-.347,.143,.239]])
  hairLock(head,rainbow[2],.057,[[.021,.305,.15],[-.064,.254,.294],[-.167,.174,.31],[-.268,.154,.294]])
  hairLock(head,rainbow[3],.051,[[.06,.322,.144],[.026,.248,.294],[-.026,.184,.353],[-.131,.118,.368]])
  hairLock(head,rainbow[4],.069,[[.013,.307,.119],[.093,.267,.268],[.174,.206,.29],[.268,.146,.285]])
  hairLock(head,rainbow[5],.077,[[.005,.314,.079],[.153,.314,.182],[.27,.238,.223],[.359,.12,.238]])
  const pin=joint(head,-.293,.218,.281)
  pin.rotation.set(-.4,-.63,.24)
  star(pin,0,0,0,.081)
  oval(pin,0xfff6ae,0,0,.014,.024,.024,.009)
  weld(head,pin)
  const horn=joint(head,0,.337,.181)
  horn.rotation.x=.37
  form(horn,0xffd544,0,0,0,[[0,-.043],[.092,-.022],[.093,.025],[.064,.147],[.024,.285],[.012,.317],[0,.321]])
  const spiral=[]
  for(let i=0;i<=40;i++){
    const t=i/40,a=t*tau*2.6,r=.091-.071*t
    spiral.push([r*Math.sin(a),.025+.254*t,r*Math.cos(a)])
  }
  cord(horn,0xf59e24,.011,spiral,48)
  oval(horn,0xffb628,0,.002,0,.115,.041,.115)
  weld(head,horn)
  return eyes(head,.185,-.004,.348,.079,false,0x9672df)
}

function createUnicorn(outfit,colors) {
  const fur=colors?.fur??0xfffbff
  const root=joint(),body=joint(root),head=joint(body,0,.842,.161)
  const tail=joint(body,0,outfit==='cape'?.356:.453,-.397),ears=[],wings=[],legs=[]
  const face=unicornHead(head,fur,ears)
  oval(body,fur,0,.371,-.081,.271,.251,.372)
  oval(body,fur,0,.463,.125,.188,.244,.168,-.115)
  for(const [i,color] of rainbow.entries()){
    const k=i-2.5
    hairLock(tail,color,.059,[
      [k*.018,0,0],[k*.054+.018,.106-.006*k*k,-.159],
      [k*.062-.034,.054,-.302+.008*k*k],[k*.061+.012,-.132,-.393+.009*k*k],
      [k*.045+.094,-.214+.009*k,-.425],[k*.031+.157,-.184+.012*k,-.522]
    ])
  }
  for(const s of sides){
    if(outfit!=='bee'){
      const wing=joint(body,s*.216,.393,-.134)
      wings.push(wing)
      for(let i=0;i<3;i++){
        oval(wing,[fur,0xe2f8ff,0xe2daff][i],0,.257-i*.068,-.105-i*.067,
          .072,.278-i*.028,.081,-.35-i*.346)
      }
      oval(wing,fur,s*.03,.113,-.086,.079,.17,.106,-.625)
      oval(wing,honey,s*.096,.111,-.078,.022,.057,.057)
      oval(wing,0xff86c0,s*.113,.111,-.078,.014,.034,.034)
    }
    for(const front of sides){
      const leg=joint(body,s*.141,.332,front*.217-.054)
      legs.push(leg)
      oval(leg,fur,0,-.099,0,.098,.196,.103)
      form(leg,0xb299f6,0,-.323,.014,[[0,-.008],[.093,-.008],[.104,.005],[.092,.077],[0,.095]],1.118,0,0,0,16)
      oval(leg,0xffc032,0,-.239,.009,.102,.027,.107)
    }
  }
  // The thick forelock sits further forward than the other pets' fur.
  const accessories=joint(head,0,.036,.081)
  dressPet(body,accessories,outfit,'unicorn')
  weld(head,accessories)
  return seal(root,(t,walking,happy,progress)=>{
    // A pat prompts a little wing-assisted pirouette. Keep the world transform
    // untouched so the pony lands in the same spot in every room.
    const p=Number.isFinite(progress)&&progress>0&&progress<1 ? progress : 0
    const stride=p?0:Math.sin(t*13)*(Number(walking)||0)
    const hop=p?petJump(p,.083,.891):happy?Math.max(0,Math.sin(t*10)):0
    const turn=tau*petEase(p,.131,.829),breath=Math.sin(t*3.1)
    body.position.y=.046*Math.abs(stride)+hop*(p?.416:.182)
    body.rotation.set(-.136*hop,turn,.045*stride+.107*hop*Math.sin(turn),'YXZ')
    head.position.y=.842+.012*breath
    head.rotation.set(-.393+.025*breath-.05*hop,.083*Math.sin(t*2)+.19*hop,.062*Math.sin(t*1.87)+.03*stride)
    tail.rotation.set(.097*Math.sin(t*4.3)+.31*hop,.312*Math.sin(t*3.2)+.66*hop,.094*Math.cos(t*4))
    for(let i=0;i<2;i++){
      const s=sides[i]
      ears[i].rotation.z=-s*(.361+.043*breath+.116*hop+.058*Math.abs(stride))
      if(wings[i]){
        const flap=hop*(.32+.514*Math.sin(t*19))+.109*Math.abs(stride)
        wings[i].rotation.set(-.414,0,-s*(.932+.065*breath+flap))
      }
      legs[i*2].rotation.x=.535*stride*s+.316*hop
      legs[i*2+1].rotation.x=-.535*stride*s-.581*hop
    }
    blink(face,t,p?hop>.29:happy||progress===true,.59)
  })
}

// The puppy's ears, hat and paws can all support its weight while rolling.
// Check their actual vertices instead of lifting the whole rig by a fixed offset.
function floorContact() {
  const stack=[]
  function lowest(part,skip=null,depth=0) {
    if (!part.visible || part===skip) return Infinity
    part.updateMatrix()
    const m=stack[depth] ??= new THREE.Matrix4()
    if (depth) m.multiplyMatrices(stack[depth-1],part.matrix)
    else m.copy(part.matrix)
    let low=Infinity
    if (part.isMesh) {
      const p=part.geometry.attributes.position.array, e=m.elements
      for (let i=0;i<p.length;i+=3) {
        const y=e[1]*p[i]+e[5]*p[i+1]+e[9]*p[i+2]+e[13]
        if (y<low) low=y
      }
    }
    for (const child of part.children) low=Math.min(low,lowest(child,skip,depth+1))
    return low
  }
  return lowest
}

function puppyRoll(body,head,ears,tail,paws,c,outfit,coat) {
  const belly=joint(body,0,.18,-.107)
  oval(belly,c.bib,0,0,0,.211,.139,.321)
  const pads=paws.map(paw=>{
    const sole=joint(paw)
    oval(sole,0xec8174,0,-.318,.005,.052,.014,.044)
    for(let i=-1;i<=1;i++)oval(sole,0xff9a88,.047*i,-.304,.083-.012*i*i,.021,.015,.022)
    return sole
  })
  if (outfit==='cape') petTail(tail,'dog',c)
  const lowest=floorContact(), inv=new THREE.Quaternion(), offset=new THREE.Vector3()
  return p=>{
    if(!p) {
      belly.visible=false
      tail.visible=outfit!=='cape'
      if(coat) {
        coat.position.y=0
        coat.scale.y=1
      }
      for(let j=0;j<4;j++){
        pads[j].visible=false
        paws[j].position.set(j<2 ? -.141 : .141,.324,j%2===1 ? .162 : -.27)
      }
      return
    }
    const turning=petEase(p,0,.208)*(1-petEase(p,.824,1))
    const lying=petEase(p,.044,.267)*(1-petEase(p,.745,.958))
    const roll=petEase(p,.086,.301)*(1-petEase(p,.734,.94))
    const kick=petEase(p,.231,.318)*(1-petEase(p,.688,.788))
    const phase=tau*p*5.3
    const yaw=1.616*turning+.053*kick*Math.cos(phase)
    const tilt=-2.65*roll+.118*kick*Math.sin(phase)
    const centerX=-.154*turning+.034*kick*Math.sin(phase)
    const centerZ=-.081+.077*turning
    body.rotation.set(0,yaw,tilt,'YXZ')
    offset.set(0,.37,-.081).applyQuaternion(body.quaternion)
    body.position.set(centerX,.37,centerZ).sub(offset)
    // The cloth and soft costume wings flatten against the back on contact.
    if(coat) {
      const fold=petEase(roll,.31,.91)*(outfit==='cape' ? .494 : .566)
      coat.scale.y=1-fold
      coat.position.y=.387*fold
    }
    belly.visible=roll>.07
    belly.scale.y=petEase(roll,.07,.39)
    for(let j=0;j<4;j++) {
      const s=j<2 ? -1 : 1
      const front=j%2===1
      const paddle=(front ? -s : s)*Math.sin(phase+(front ? .28 : 0))
      const paw=paws[j]
      pads[j].visible=roll>.12
      paw.position.set(s*(.141+.042*roll),.324+.026*roll,
        front ? .162-.086*roll : -.27-.054*roll)
      paw.rotation.set((front ? -.11 : .183)*lying+.438*kick*paddle,0,
        s*(.353*roll+.113*kick*Math.cos(phase+s)))
    }
    tail.visible=outfit!=='cape'||roll>.18
    tail.rotation.set(-.31*lying+.198*kick*Math.sin(phase*1.5),THREE.MathUtils.lerp(tail.rotation.y,.849*Math.sin(p*53),turning),
      tail.rotation.z-tilt,'ZYX')
    body.position.y+=.002*turning-lowest(body,head)

    // The head rests on its own cheek while the torso rocks underneath it.
    const length=.207+.447*lying
    const y=THREE.MathUtils.lerp(head.position.y,.403,lying)
    head.position.set(centerX+length*Math.sin(yaw),y,centerZ+length*Math.cos(yaw))
    head.rotation.set(head.rotation.x-.201*lying,THREE.MathUtils.lerp(head.rotation.y,.237,turning)+.462*Math.sin(roll*Math.PI),
      head.rotation.z-.932*lying+.048*Math.cos(phase)*kick,'YXZ')
    for(let i=0;i<2;i++)ears[i].rotation.z+=sides[i]*lying*(.151+.104*Math.sin(phase))
    head.position.y+=Math.max(0,.004-lowest(head))
    inv.copy(body.quaternion).invert()
    head.position.sub(body.position).applyQuaternion(inv)
    head.quaternion.premultiply(inv)
  }
}

export function createPet(id='dog', outfit='none', colors=null, equip=null) {
  if(id==='parrot'||id==='penguin')return createBird(id==='parrot',outfit,colors,equip)
  if(id==='unicorn')return createUnicorn(outfit,colors)
  if (!Object.hasOwn(coats,id)) id='dog'
  const c=colors ? {...coats[id], ...colors} : coats[id]
  const root = joint(), body = joint(root), head = joint(body,0,.807,.126)
  const {ears,face} = petHead(head,id,c)
  const tail = joint(body,0,.406,-.356)
  if (outfit !== 'cape' || id==='fox') petTail(tail,id,c)
  const paws = []
  oval(body,c.fur,0,.37,-.081,.269,.251,.363)
  oval(body,c.bib,0,.355,.147,.175,.205,.146)
  for (const s of sides) {
    for (const front of sides) {
      const paw = joint(body,s*.141,.324,front*.216-.054)
      paws.push(paw)
      oval(paw,c.fur,0,-.096,0,.098,.173,.106)
      oval(paw,c.sock,0,-.232,.021,.105,.092,.121)
    }
  }
  const coat=id==='dog' && (outfit==='cape'||outfit==='bee') ? joint(body) : null
  dressPet(coat||body,head,outfit,id)
  dressAccessories(coat||body,head,id,outfit,equip)
  const rollOver=id==='dog' ? puppyRoll(body,head,ears,tail,paws,c,outfit,coat) : null
  return seal(root,(t,walking,happy,progress) => {
    // The opening scene also uses the fourth argument, as a boolean for smiling.
    const performing=typeof progress==='number' && progress>0 && progress<1
    const p=performing ? progress : 0
    const relaxed=progress===true
    if(id==='fox'&&outfit==='cape')tail.visible=performing
    if(performing) walking=happy=false
    const stride = walking ? Math.sin(t*15)*Number(walking) : 0
    const bounce = happy ? Math.max(0,Math.sin(t*10)) : 0
    body.position.set(0,Math.abs(stride)*.035 + .176*bounce,0)
    body.rotation.set(0,0,.045*stride,'XYZ')
    head.position.set(0,.807 + .012*Math.sin(t*3.34),.126)
    head.rotation.set(-.422+.038*Math.cos(t*3.34)-.11*bounce,.085*Math.sin(t*2),.081*Math.sin(t*1.8)+stride*.041,'XYZ')
    tail.rotation.set(0,Math.sin(t*(happy ? 16 : 8))*(happy ? .89 : .59),.18*Math.sin(t*4.1)-.23,'XYZ')
    for (let i=0;i<2;i++) {
      const s=sides[i]
      const flop = .048*Math.cos(t*3.34) + .143*bounce + Math.abs(stride)*.122
      ears[i].rotation.z = id==='dog' ? s*flop : -s*((id==='bunny' ? .318 : .44)+flop)
      ears[i].rotation.x = id==='bunny' && i===1 ? .291 : -.064
      paws[i*2].rotation.set(.61*stride*s + bounce*.27,0,0)
      paws[i*2+1].rotation.set(-.61*stride*s - bounce*.64,0,0)
    }
    let smile=happy||relaxed
    if(rollOver) {
      rollOver(p)
      if(performing)smile=p>.219&&p<.445||p>.614&&p<.782
    } else if(performing) {
      const energy=petEase(p,0,.119)*(1-petEase(p,.871,1))
      if(id==='bunny') {
        const hop=petJump(p,.108,.328)+1.32*petJump(p,.373,.642)+petJump(p,.695,.916)
        body.position.y=.369*hop
        body.position.x=.123*Math.sin(3*Math.PI*p)*energy
        head.rotation.x-=.104*hop
        for(let i=0;i<2;i++){
          ears[i].rotation.x+=.465*Math.sin(p*35+i)*energy
          ears[i].rotation.z-=sides[i]*energy*(.216+.383*Math.sin(p*46+i*.691))
          paws[i*2].rotation.x=.392*hop
          paws[i*2+1].rotation.x=-.565*hop
        }
        smile=hop>.592
      } else {
        const chasing=id==='fox'
        const angle=tau*(chasing ? 2 : 1)*petEase(p,.038,.958)
        const step=Math.sin(p*tau*(chasing?6:4))*energy
        const hop=chasing ? .069*Math.abs(step) : .283*petJump(p,.124,.769)
        const radius=chasing ? .253*energy : 0
        body.position.set(-radius*Math.cos(angle),hop+.043*energy,radius*Math.sin(angle))
        body.rotation.set(0,angle,energy*(chasing ? -.17 : .099*step),'YXZ')
        head.rotation.y+=energy*(chasing ? .898 : .342)
        tail.rotation.y=THREE.MathUtils.lerp(tail.rotation.y,chasing ? -1.045+.15*step : -.612,energy)
        for(let i=0;i<2;i++){
          paws[i*2].rotation.x=.54*sides[i]*step
          paws[i*2+1].rotation.x=-.54*sides[i]*step
        }
        smile=p>.71&&p<.939
      }
    }
    blink(face,t,smile,.88)
  })
}

