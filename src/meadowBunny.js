import {TAU,group,ball,batch} from './shapes.js'

const coats=[
  [0xfff6e8,0xffddcb,0xff8597],
  [0xf0b47d,0xc68052,0xff918b],
  [0xffd1d9,0xf9a6b4,0xee788d]
]
const cream=0xfff9e9,ink=0x402134,sides=[-1,1]
const {sin,cos,max,abs}=Math

// The walking controller owns the heading, ground contact and hop height.
// Each moving part is a single opaque mesh, including its markings.
export function createMeadowBunny(variant=0){
  const [fur,tip,pink]=coats[variant%coats.length]||coats[0]
  const root=group()
  root.name='meadow-bunny'
  let material
  function part(parent,x,y,z,build){
    const shapes=group()
    build(shapes)
    const mesh=batch(shapes)
    material??=mesh.material
    mesh.material=material
    mesh.position.set(x,y,z)
    parent.add(mesh)
    return mesh
  }

  const chest=part(root,0,.28,-.071,g=>{
    ball(g,fur,0,0,0,.229,.221,.31,12)
    ball(g,cream,0,-.036,.17,.189,.172,.153)
    for(const s of sides)ball(g,fur,.146*s,-.068,-.085,.122,.17,.169)
    ball(g,cream,0,.068,-.326,.105,.103,.097)
  })
  const fore=part(root,0,.245,.103,g=>{
    for(const s of sides){
      ball(g,fur,.113*s,-.074,.039,.076,.146,.075,8).rotation.x=-.23
      ball(g,cream,.113*s,-.179,.097,.078,.066,.107,8)
    }
  })
  const hind=part(root,0,.204,-.175,g=>{
    for(const s of sides){
      ball(g,fur,.174*s,-.081,.012,.088,.123,.106,8)
      ball(g,cream,.174*s,-.136,.062,.093,.068,.146,8)
    }
  })
  const head=part(root,0,.533,.178,g=>{
    ball(g,fur,0,0,0,.302,.255,.246,16)
    for(const s of sides){
      ball(g,pink,.186*s,-.058,.183,.049,.025,.014,8).rotation.set(.24,.61*s,0)
      ball(g,cream,.042*s,-.072,.222,.071,.056,.051,9)
      ball(g,ink,.018*s,-.08,.271,.019,.007,.006,6).rotation.z=.25*s
    }
    ball(g,0xd85875,0,-.051,.274,.031,.022,.017,8)
    ball(g,0xffc4be,-.006,-.045,.289,.01,.006,.005,6)
    // Soft little cowlick against the silhouette between the ears.
    ball(g,fur,.013,.224,.069,.045,.063,.044,8).rotation.z=-.6
  })
  const eyes=part(head,0,.018,0,g=>{
    for(const s of sides){
      ball(g,ink,.119*s,0,.222,.046,.059,.024,10).rotation.y=.37*s
      ball(g,0xfffdf9,.123*s-.009,.019,.243,.015,.016,.009,7)
      ball(g,0xf9b887,.126*s,-.032,.24,.011,.007,.007,6)
    }
  })
  const ears=sides.map(s=>part(head,.113*s,.18,-.055,g=>{
    ball(g,fur,0,.167,0,.092,.253,.072,12)
    ball(g,tip,0,.321,0,.073,.103,.059,9)
    ball(g,pink,0,.188,.047,.055,.172,.034,10)
  }))

  function pose(t,phase,activity,alert){
    const clock=t+variant*1.79
    const air=sin(Math.PI*phase)*activity
    const stride=sin(TAU*phase)*activity
    const rest=(1-activity)*(1-alert)
    const breath=sin(clock*3.9)*rest
    const nibble=max(0,sin(clock*1.51))**3*rest
    const dip=nibble*(.108+.014*sin(clock*19))
    chest.rotation.x=-.19*stride+.16*nibble
    chest.scale.y=1+.022*breath+.063*alert
    head.position.set(0,.533+.009*breath+.046*alert-dip-.038*activity,.178+.038*nibble+.031*air)
    head.rotation.set(-.36+.41*nibble-.09*alert-.11*stride,.136*sin(clock*1.7)*rest,.064*sin(clock*2.28)*rest)
    const blink=abs((clock+1.63)%3.83-1.915)
    eyes.scale.y=.09+.91*Math.min(1,blink/.082)
    for(let i=0;i<2;i++){
      const flick=max(0,sin(clock*2.1+i*2.7))**13
      ears[i].rotation.set(-.03-.47*air+.17*stride+.11*alert-.17*flick,
        sides[i]*.11,-sides[i]*(.28+.053*sin(clock*3+i)+.14*flick-.17*alert))
    }
    // Thrust from both rear feet, then bring them under the haunches.
    // The front paws reach ahead just before touchdown.
    fore.rotation.x=-.39*air+.27*stride
    fore.position.y=.245+.05*air
    hind.rotation.x=.55*air+.43*stride
    hind.position.y=.204+.057*air+.022*max(0,stride)
  }
  pose(0,0,0,0)
  return {root,pose}
}
