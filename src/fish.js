import * as T from 'three'
import { group, ball, mesh, batch, TAU } from './shapes.js'

const palettes = [
  [0xff7423, 0xf44a15, 0xffad32],
  [0xff4787, 0xdd2169, 0xff99b6],
  [0xffd62f, 0xff8e11, 0xffb51b]
]
const milk = 0xfff8e0

export function createFish(index = 0) {
  const [coat, fin, tip] = palettes[index] || palettes[0]
  const fish = group(), spine = group(fish), body = group()
  // Each stripe shares the neighbouring strip's latitude, with no overlapping shells.
  const bands = index === 0
    ? [[-.79,coat],[-.6,milk],[-.29,coat],[-.04,milk],[1,coat]]
    : index === 1
      ? [[-.69,coat],[-.53,milk],[1,coat]]
      : [[-.8,coat],[-.66,milk],[-.48,coat],[-.34,milk],[1,coat]]
  let start = Math.PI
  for (const [edge, color] of bands) {
    const end = Math.acos(edge)
    const g = new T.SphereGeometry(1,20,Math.max(2,Math.ceil((start-end)*8)),0,TAU,end,start-end)
    g.rotateZ(-Math.PI / 2)
    mesh(body,g,color,.124,0,0).scale.set(.5,.319,.28)
    start = end
  }
  ball(body,fin,-.031,.285,0,.173,.134,.059,14).rotation.z=-.33
  ball(body,tip,.078,.306,0,.106,.074,.052,12).rotation.z=.21
  ball(body,tip,-.075,-.25,0,.114,.104,.051,12).rotation.z=.48
  const wings = []
  for (const s of [-1,1]) {
    const eye = group(body,.385,.098,.223*s)
    eye.rotation.set(-.31*s,.35*s,0)
    ball(eye,milk,0,0,0,.108,.111,.057,16)
    ball(eye,0x36172b,.007,.001,.027*s,.092,.097,.053,16)
    ball(eye,0xffffff,-.014,.036,.076*s,.028,.029,.013,10)
    ball(eye,milk,.044,-.024,.073*s,.012)
    const cheek = ball(body,0xff806c,.325,-.045,.257*s,.056,.033,.016)
    cheek.rotation.y=.24*s
    const curve = new T.CatmullRomCurve3([
      new T.Vector3(.476,.018,s*.205), new T.Vector3(.537,-.014,s*.163),
      new T.Vector3(.599,.027,s*.09)
    ])
    mesh(body,new T.TubeGeometry(curve,9,.012,6),0x8a302b)
    if (index !== 0) {
      for (let i=0;i<3;i++) {
        ball(body,milk,.011+i*.076,.165+i%2*.044,s*(i%2 ? .213 : .223),.031)
      }
    }
    const wing = group(null,.107,-.016,.261*s)
    ball(wing,fin,-.074,-.033,0,.157,.085,.047,12).rotation.z=.41
    ball(wing,tip,-.135,-.039,.021*s,.085,.052,.032,10).rotation.z=.53
    wings.push(batch(wing))
  }
  const tailParts = group(null,-.313,0,0)
  for (const s of [-1,1]) {
    ball(tailParts,fin,-.152,.108*s,0,.215,.105,.076,14).rotation.z=-s*.644
    ball(tailParts,tip,-.2,.114*s,0,.136,.078,.08,12).rotation.z=-s*.47
  }
  const tail = batch(tailParts)
  spine.add(batch(body),tail,...wings)
  fish.userData.update = t => {
    const phase = t*6.1+index*2.31
    tail.rotation.y = Math.sin(phase)*.56
    spine.rotation.y = Math.sin(phase-.72)*.069
    spine.rotation.z = Math.cos(phase*.51)*.056
    for (let i=0;i<2;i++) wings[i].rotation.y = (i ? 1 : -1)*(.46+.29*Math.sin(phase*1.52))
  }
  fish.userData.update(0)
  return fish
}
