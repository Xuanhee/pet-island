import * as T from 'three'
import {group, box, ball, mesh, cyl, stick, batch, TAU} from './shapes.js'
import {xmasTree, giftBox, xmasLights} from './christmas.js'
import {isChristmas} from './theme.js'

const milk = '#fff6d6', maple = '#df9454', oak = '#b56c3b', honey = '#ffc654'
const coral = '#ff7865', jade = '#40b8ab', leaf = '#71bc64', pine = '#329a64'
const back = -1.48, floor = -.046
const sides = [-1,1]

function loop(parent, color, x,y,z, radius, wire, segments=32) {
  return mesh(parent,new T.TorusGeometry(radius,wire,8,segments),color,x,y,z)
}

function oval(parent, color, x,y,z, w,h,d, n=40) {
  const disk = cyl(parent,color,x,y,z,1,1,1,n)
  disk.scale.set(w,h,d)
  return disk
}

function star(parent,x,y,z,r,color) {
  const s = new T.Shape()
  for (let i=0; i<10; i++) {
    const radius = r * (i%2 ? .57 : 1)
    const a = i * Math.PI / 5
    const px = Math.sin(a)*radius, py = Math.cos(a)*radius
    if (i) s.lineTo(px,py)
    else s.moveTo(px,py)
  }
  s.closePath()
  return mesh(parent,new T.ExtrudeGeometry(s,{depth:r*.20,bevelSize:r*.13,bevelThickness:r*.19,bevelSegments:3}),color,x,y,z)
}

// Tints on the floorboards bake in the contact shadows and window light.
// This keeps the pet preview independent of a second real-time shadow map.
function boards(g) {
  box(g,'#b97849',0,floor-.037,.96,9,.058,5.04)
  const shades = ['#ffd69a','#ffcc90','#ffd397','#ffda9e','#ffcf8d']
  const spots = [
    [-1.37,-.66,.77,.52,.65], [1.449,-1,.849,.512,.68],
    [2.39,-.60,.344,.315,.57], [.025,.135,1.16,.977,.65],
    [1.12,.79,.216,.18,.58], [-1.83,.441,.26,.233,.59]
  ]
  for (let row=0; row<10; row++) {
    const z = back + .236 + row*.472
    for (let col=-2; col<=2; col++) {
      const x = col*1.86 + (row%3-1)*.57
      const detailed = Math.abs(x)<3.4 && z<1.55
      const tile = detailed ? new T.PlaneGeometry(1.854,.465,21,6) : new T.PlaneGeometry(1.854,.465)
      const a = tile.attributes.position, tint = []
      for (let i=0;i<a.count;i++) {
        const u = x + a.getX(i), v = z - a.getY(i)
        let exposure = 1 - .34*Math.exp(-8*(v-back))
        for (const [px,pz,w,d,strength] of spots) {
          const dist = ((u-px)/w)**2 + ((v-pz)/d)**2
          exposure *= 1-strength*Math.exp(-dist*dist*.56)
        }
        const light = .24*Math.exp(-((u+1.13-.32*v)**2/.48+v*v/1.56))
        tint.push(exposure+light,exposure+light,exposure+light*.7)
      }
      tile.setAttribute('color',new T.Float32BufferAttribute(tint,3))
      mesh(g,tile,shades[(row+col*3+10)%5],x,floor,z).rotation.x = -Math.PI/2
    }
  }
}

function rug(g) {
  // Keep the centre level with the pet's paws at y=0.
  const r = group(g,0,0,.117)
  const layers = [
    [1.198,-.034,'#d18649'], [1.164,-.025,'#ffb746'],
    [1.102,-.019,milk], [1.050,-.014,'#ffc34d'],
    [.996,-.008,milk],[.95,-.004,'#ffdf84']
  ]
  for(const [radius,y,c] of layers) oval(r,c,0,y,0,radius,.008,radius*.847,54)
  for(let i=0;i<32;i++) {
    const a = i*TAU/32
    const stitch = ball(r,milk,Math.sin(a)*1.139,-.016,Math.cos(a)*.966,.051,.007,.011,6)
    stitch.rotation.y = a
  }
}

function windowSeat(g) {
  const w = group(g,-1.256,1.026,back+.047)
  const circle = (color,z,r) => {
    const o = cyl(w,color,0,0,z,r,r,.035,40)
    o.rotation.x = Math.PI/2
  }
  circle(oak,0,.541)
  circle('#76daff',.027,.47)
  loop(w,maple,0,0,.038,.495,.052,40)
  loop(w,milk,0,0,.068,.444,.031,40)
  // A tiny island view in the round window.
  for (const [x,y,r] of [[-.31,.088,.07],[-.227,.13,.084],[-.129,.088,.056]]) {
    ball(w,'#ffffff',x,y,.047,r,r*.76,.02)
  }
  ball(w,'#ffe667',.208,.201,.048,.094,.094,.022,14)
  ball(w,'#8ad977',.098,-.217,.048,.269,.138,.011,16)
  ball(w,'#77ce84',-.136,-.223,.054,.236,.127,.013,16)
  ball(w,'#39c9bc',0,-.317,.060,.307,.102,.013,16)
  box(w,milk,0,0,.087,.044,.865,.039,.014)
  box(w,milk,0,.02,.087,.865,.044,.040,.014)
  box(w,maple,0,-.506,.081,.961,.071,.229,.031)
  for(const s of sides) {
    const side = group(w,s*.504,0,.114)
    for(let i=-1;i<2;i++) {
      const c = i===0 ? '#66dacf' : jade
      const pleat = ball(side,c,(i*.065-.037)*s,.179,i===0?.04:0,.078,.414,.066)
      pleat.rotation.z = s*.165
      const tail = ball(side,c,i*.073*s,-.328,i===0?.04:0,.074,.224,.06)
      tail.rotation.z = i*s*.165
    }
    ball(side,honey,.008*s,-.168,.032,.143,.052,.103)
    ball(side,honey,-.053*s,-.172,.129,.043)
  }
  box(w,oak,0,.554,.129,1.407,.042,.046,.019)
  for(const s of sides) ball(w,honey,s*.711,.554,.129,.055)
}

function basket(g) {
  const b = group(g,-1.387,floor,-.646)
  b.rotation.y = .232
  const base = cyl(b,oak,0,.118,0,.582,.522,.217,36)
  base.scale.z = .72
  for(const [height,r,c] of [[.053,.539,maple],[.114,.56,'#f4b86b'],[.175,.58,maple]]) {
    const braid = loop(b,c,0,height,0,r,.035)
    braid.rotation.x = Math.PI/2
    braid.scale.y = .72
  }
  // Lower the front lip where the pet climbs into the basket.
  const rim = loop(b,coral,0,.268,0,.546,.103,36)
  rim.rotation.x = Math.PI/2
  rim.scale.y = .73
  const pos = rim.geometry.attributes.position
  for(let i=0;i<pos.count;i++) pos.setZ(i,pos.getZ(i)+.119*pos.getY(i))
  rim.geometry.computeVertexNormals()
  ball(b,'#ffd19d',0,.221,0,.489,.106,.341,20)
  ball(b,'#ff9c8e',-.183,.394,-.096,.257,.192,.11,16).rotation.z = -.226
  star(b,.086,.396,.01,.166,'#ffdc48').rotation.z = -.213
  const patch = group(b,0,.199,.473)
  patch.rotation.x=-.18
  ball(patch,milk,0,-.018,0,.042,.027,.012)
  for(const s of sides) {
    ball(patch,milk,s*.017,.038,0,.014,.019,.011)
    ball(patch,milk,s*.047,.014,0,.013,.017,.009)
  }
}

function plant(parent,x,y,z,scale,c) {
  const p = group(parent,x,y,z)
  p.scale.setScalar(scale)
  cyl(p,c,0,.126,0,.153,.114,.248,20)
  cyl(p,milk,0,.221,0,.167,.163,.052,20)
  cyl(p,oak,0,.249,0,.139,.139,.012,20)
  for(let i=0;i<7;i++) {
    const a = i*TAU/7
    const sprig=group(p,0,.253,0)
    sprig.rotation.y=a
    const size=i%2?.137:.19
    const stem=ball(sprig,i%2?leaf:pine,0,.104,.123,.078,size,.044)
    stem.rotation.x = .94
  }
  ball(p,'#9cdb5e',.016,.399,0,.084,.205,.075).rotation.z = -.275
}

function cabinet(g) {
  const c = group(g,1.423,floor,-1.05)
  for(const s of sides) {
    box(c,oak,.564*s,.082,.121,.104,.161,.101,.022).rotation.z = .098*s
    box(c,maple,.627*s,.354,0,.094,.513,.503,.027)
  }
  box(c,oak,0,.345,0,1.221,.482,.441,.023)
  box(c,'#ffd699',0,.125,.008,1.314,.076,.526,.03)
  box(c,'#ffc175',0,.612,.014,1.431,.108,.571,.039)
  for (const s of sides) {
    const x = s*.291
    box(c,'#ffda99',x,.372,.239,.562,.39,.064,.029)
    box(c,milk,x,.372,.281,.506,.343,.052,.023)
    ball(c,maple,x,.38,.332,.056,.052,.048)
  }
  oval(c,'#e8a560',-.402,.666,.007,.145,.004,.142)
  plant(c,-.402,.665,.007,1.111,'#63c8bd')
  const books = ['#ff8e75','#62c5d1','#ffc952']
  for(let i=0;i<3;i++) {
    const h = .254+i*.048
    const x = .035+.108*i
    box(c,books[i],x,.665+h*.5,.012,.098,h,.209,.011)
    box(c,milk,x,.715,.119,.092,.024,.014)
  }
  const leaning=group(c,.406,.83,-.004)
  leaning.rotation.z=.374
  box(leaning,jade,0,0,0,.088,.328,.214,.011)
  box(leaning,milk,0,-.069,.108,.083,.024,.011)
  const picture = group(g,1.72,1.241,back+.019)
  picture.rotation.z = -.062
  box(picture,oak,0,0,0,.682,.577,.063,.029)
  box(picture,maple,0,.012,.034,.681,.563,.066,.031)
  box(picture,milk,0,.012,.071,.589,.469,.026,.012)
  box(picture,'#ffc794',0,.012,.09,.521,.398,.019,.009)
  // A little flower print.
  for(let i=0;i<6;i++) {
    const a = TAU*i/6
    ball(picture,milk,.1*Math.sin(a),.011+.1*Math.cos(a),.105,.046,.076,.019,8).rotation.z=-a
  }
  ball(picture,'#ffad27',0,.011,.132,.069,.069,.024)
}

function bunting(g) {
  const colors=[jade,coral,honey,'#68bfdf',coral,honey,jade]
  const path = new T.QuadraticBezierCurve3(new T.Vector3(-.781,1.768,back+.05),
    new T.Vector3(.274,1.224,back+.083), new T.Vector3(1.36,1.756,back+.053))
  mesh(g,new T.TubeGeometry(path,16,.012,5),oak)
  colors.forEach((color,i)=>{
    const t = (i+.5)/colors.length, at=path.getPoint(t)
    const p = group(g,at.x,at.y,at.z)
    const tangent = path.getTangent(t)
    p.rotation.z = Math.atan2(tangent.y,tangent.x)
    const shape = new T.Shape()
    shape.moveTo(-.099,0)
    shape.lineTo(.099,0)
    shape.lineTo(0,-.146)
    shape.closePath()
    mesh(p,new T.ExtrudeGeometry(shape,{depth:.016,bevelSize:.007,bevelThickness:.006,bevelSegments:1}),color)
  })
}

function toys(g) {
  const duck = group(g,1.123,floor,.789)
  duck.rotation.y = -.72
  ball(duck,'#ffbf23',0,.126,0,.175,.129,.205,14)
  ball(duck,'#ffdc3d',0,.266,.073,.14,.145,.146,16)
  ball(duck,'#ff7a22',0,.238,.216,.096,.045,.079,12)
  for(const s of sides) {
    ball(duck,'#51281e',s*.066,.292,.198,.023)
    ball(duck,'#ffa925',s*.148,.137,-.012,.043,.075,.113)
  }
  const toy = group(g,-1.828,floor+.175,.438)
  toy.rotation.z = .56
  ball(toy,jade,0,0,0,.179,.179,.179,16)
  ball(toy,milk,0,0,0,.182,.102,.182,16)
  ball(toy,coral,0,0,0,.184,.063,.184,16)
}

export function bedroom() {
  const g = group()
  boards(g)
  const plaster = new T.PlaneGeometry(9,2.62,96,30)
  const pos = plaster.attributes.position, tint = []
  for(let i=0;i<pos.count;i++) {
    const x=pos.getX(i), y=pos.getY(i)+1.21
    const daylight = Math.exp(-((x+1.25)**2+(y-1)**2))
    const underFrame = Math.exp(-(((x-1.744)/.395)**4+((y-1.202)/.351)**4))
    const shade = 1.37 + .30*daylight - .46*underFrame - .23*Math.exp(-15*Math.abs(y-.35))
    tint.push(shade,shade*1.035,shade*1.085)
  }
  plaster.setAttribute('color',new T.Float32BufferAttribute(tint,3))
  mesh(g,plaster,'#fff2d4',0,1.21,back)
  box(g,'#ffe1a1',0,.151,back+.033,9,.391,.082)
  for(let i=-11;i<=11;i++) {
    box(g,'#fff0c3',i*.364,.153,back+.081,.354,.376,.033,.013)
  }
  box(g,'#efad69',0,.358,back+.065,9,.067,.124,.027)
  box(g,maple,0,.001,back+.067,9,.091,.116,.022)
  rug(g)
  windowSeat(g)
  basket(g)
  cabinet(g)
  plant(g,2.397,floor,-.611,1.883,'#ff9d6c')
  bunting(g)
  toys(g)
  // Christmas overlay: a small tree in the nook beside the window, presents, stockings
  // across the cabinet, a swag of lights and a snowy scene inside the round window.
  const xg = group()
  xmasTree(xg, { x: -.3, y: floor, z: -1.0, scale: .44 })
  ball(xg, 0xfffdf4, -.3, floor + .02, -1.0, .43, .03, .41, 12)
  giftBox(xg, { x: -.56, y: floor, z: -.56, w: .24, h: .2, d: .24, color: 0xe5324c, ribbon: 0xffc654 }).rotation.y = .28
  giftBox(xg, { x: -.66, y: floor, z: -1.12, w: .22, h: .18, d: .22, color: 0x2f8f5b, ribbon: 0xffc654 }).rotation.y = -.34
  giftBox(xg, { x: .22, y: 0, z: -.68, w: .19, h: .16, d: .19, color: 0xffc654, ribbon: 0xe5324c }).rotation.y = -.22
  for (const [sx, c] of [[.96, 0xe5324c], [1.42, 0x2f8f5b], [1.875, 0xe5324c]]) {
    box(xg, 0xfff6e8, sx, .355, -.712, .19, .075, .075, .03)
    box(xg, c, sx, .24, -.714, .16, .21, .06, .028)
    ball(xg, c, sx + .052, .13, -.708, .1, .068, .055, 8)
  }
  const coords = []
  const palette = [0xffdb70, 0xff5062, 0xfff6e8, 0x3fa36a]
  let prev = null
  for (let i = 0; i <= 8; i++) {
    const t = i / 8, sx = .78 + 1.3 * t, y = .615 - .05 * Math.sin(Math.PI * t), z = -.705
    if (prev) stick(xg, 0x2f8f5b, prev, [sx, y, z], .022, .022, 6)
    prev = [sx, y, z]
    coords.push([sx, y - .06, z + .02, palette[i % 4]])
  }
  const win = group(xg, -1.256, 1.026, back + .047)
  ball(win, 0xfffdf4, .098, -.238, .066, .235, .078, .008, 12)
  ball(win, 0xfff6e8, -.136, -.243, .067, .205, .068, .008, 12)
  ball(win, 0xfffdf4, 0, -.332, .066, .275, .052, .008, 12)
  ball(win, 0xfff6e8, -.235, -.145, .069, .05, .047, .01, 8)
  ball(win, 0xfffdf4, -.235, -.082, .069, .035, .034, .009, 8)
  box(win, 0xe5324c, -.235, -.05, .07, .062, .026, .012, .006)
  ball(win, 0xff9a3c, -.2, -.078, .073, .02, .01, .007, 6)
  for (const [fx, fy, fs] of [[-.06, -.06, .011], [.25, -.07, .01], [-.345, .005, .01], [.12, .075, .009]])
    ball(win, 0xfffdf4, fx, fy, .073, fs, fs, .006, 6)
  const room = group()
  room.name = 'bedroom'
  room.add(batch(g))
  const xmas = batch(xg)
  xmas.name = 'xmas'
  xmas.visible = false
  room.add(xmas)
  const xmasGlow = xmasLights(room, coords)
  room.userData.setTheme = theme => {
    const on = isChristmas(theme)
    xmas.visible = on
    xmasGlow.node.visible = on
  }
  room.userData.update = t => xmasGlow.update(t)
  return room
}
