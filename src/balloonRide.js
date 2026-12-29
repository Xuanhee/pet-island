// The village's tethered sightseeing balloon: ticketing, the flight path, and the
// balloon/seller models themselves (three.js, same paper-toy forms as the clown).
import * as T from 'three'
import {batch,group,mesh,ball,cyl,stick} from './shapes.js'
import {BALLOONS} from './balloon.js'

export const BALLOON_RIDE = { price: 12, rise: 8, cruise: 30, fall: 7 }
export const RIDE_SPAN = BALLOON_RIDE.rise + BALLOON_RIDE.cruise + BALLOON_RIDE.fall

// The mooring meadow on this island's east lawn, by the shore just east of the
// star bank: far enough right that the bank's roof no longer covers the basket
// on screen, and verified walkable with nothing inside its skirt.
export const BALLOON_STOP = [25.3, -0.1]
// The seller stands a step south of the basket, between it and the camera, so
// neither the star bank nor the wicker basket ever covers her.
export const SELLER_SPOT = [25.5, 1.1]
// The lap circles a point pulled east of the island's centre (terrain.js center)
// at the radius that passes exactly over the mooring post, so take-off and
// landing stay vertical. Keeping the centre on the island would stretch the
// circle out over open ocean; nudging it towards the mooring keeps most of the
// flight above the village the ride is meant to show off.
export const BALLOON_CENTER = [6.5, -9.5]
export const BALLOON_R = Math.hypot(BALLOON_STOP[0] - BALLOON_CENTER[0], BALLOON_STOP[1] - BALLOON_CENTER[1])
export const BALLOON_ALT = 15

const TAU = Math.PI * 2
const theta0 = Math.atan2(BALLOON_STOP[0] - BALLOON_CENTER[0], BALLOON_STOP[1] - BALLOON_CENTER[1])
// The balloon lifts off facing the seller, and comes back down facing her too.
const restYaw = Math.atan2(SELLER_SPOT[0] - BALLOON_STOP[0], SELLER_SPOT[1] - BALLOON_STOP[1])
const cruiseYaw = th => Math.atan2(Math.cos(th), -Math.sin(th))
const turn = (from, to, u) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * u
const easeInOutCubic = u => u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2

export function ticketBalloon(s) {
  if (!Number.isSafeInteger(s?.coins) || s.coins < BALLOON_RIDE.price) return false
  s.coins -= BALLOON_RIDE.price
  return true
}

// Position, heading and bank at t seconds into the flight. calm (prefers-reduced-motion)
// keeps the exact schedule but shrinks every sway to a third.
export function balloonSpot(t, calm = false) {
  const sway = calm ? .3 : 1
  const { rise, cruise, fall } = BALLOON_RIDE
  t = Math.min(Math.max(t, 0), RIDE_SPAN)
  if (t < rise) {
    const u = t / rise
    // Buoyancy: a slow uncramping lift that eases out into a gentle hover.
    return spot(BALLOON_STOP[0], BALLOON_ALT * Math.sin(u * Math.PI / 2), BALLOON_STOP[1],
      turn(restYaw, cruiseYaw(theta0), u * u * (3 - 2 * u)), 0)
  }
  if (t < rise + cruise) {
    const u = (t - rise) / cruise
    // The sway window is zero at both ends of the lap so the orbit closes exactly.
    const w = Math.sin(Math.PI * u)
    const th = theta0 + TAU * u
    const r = BALLOON_R + .4 * Math.sin(.5 * t) * w * sway
    return spot(
      BALLOON_CENTER[0] + r * Math.sin(th),
      BALLOON_ALT + .3 * Math.sin(.9 * t) * w * sway,
      BALLOON_CENTER[1] + r * Math.cos(th),
      cruiseYaw(th) + .04 * Math.sin(2.1 * t) * w * sway,
      .02 * Math.sin(1.3 * t) * w * sway
    )
  }
  const u = (t - rise - cruise) / fall
  // Letting gas go: a steady descent that slows to a soft touchdown.
  return spot(BALLOON_STOP[0], BALLOON_ALT * (1 - easeInOutCubic(u)), BALLOON_STOP[1],
    turn(cruiseYaw(theta0), restYaw, u), 0)
}

function spot(x, y, z, yaw, tilt) {
  return { x, y, z, yaw, tilt }
}

// ---- 3D models ----

const wicker = 0xb98a5c, wickerDeep = 0x9a6f43, twine = 0xd8b089
const skin = 0xffc79a, blush = 0xff8a6e, ink = 0x2a1822, cream = 0xfff6dd, honey = 0xffbe25
const navy = 0x36618f, vest = 0xc65b3f, red = 0xe8533f, sky = 0x9adcf0
const sides = [-1, 1]

// The tethered balloon: a seven-band rainbow envelope, a wicker basket with rider
// slots, and a warm little lamp that only means anything after dark.
export function makeBalloon() {
  const root = new T.Group()
  // The whole craft is scaled 1.32x over the first draft so girl and pet share
  // the basket comfortably; every length below is the original times 1.32.
  // The envelope rides high above the basket so the rim never crowds a rider's face.
  const envelope = group(root, 0, 4.76, 0)
  // The same profile seven times, fanned around the vertical:赤 橙 黄 绿 青 蓝 紫 bands.
  const bands = [[.3, 0], [1.02, .5], [1.14, 1.05], [1.08, 1.6], [.86, 2.05], [.5, 2.42], [.22, 2.62], [.16, 2.72]]
    .map(([r, h]) => new T.Vector2(r * 1.32, h * 1.32))
  for (let i = 0; i < 7; i++) {
    const g = new T.LatheGeometry(bands, 8, TAU * i / 7, TAU / 7 * .74)
    mesh(envelope, g, BALLOONS[i].color, 0, 1.39, 0)
  }
  // White cloth lining: a full-round lathe just inside the bands fills the
  // slat gaps so the envelope never reads as see-through.
  mesh(envelope, new T.LatheGeometry(bands.map(v => new T.Vector2(v.x * .93, v.y)), 8, 0, TAU), 0xfff8ec, 0, 1.39, 0)
  const basket = group(root, 0, .82, 0)
  mesh(basket, new T.BoxGeometry(1.2, .82, 1.2), wicker, 0, 0, 0)
  mesh(basket, new T.BoxGeometry(.99, .13, .99), wickerDeep, 0, .4, 0)
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    stick(root, twine, [sx * .56, 1.4, sz * .56], [sx * .27, 5.82, sz * .27], .034, .024, 6)
  }
  const girlSlot = group(root, -.19, 1.39, -.11)
  const lamp = group(root, 0, 5.66, 0)
  ball(lamp, 0xffd9a0, 0, 0, 0, .15, .17, .15, 10)
  lamp.add(new T.PointLight(0xffcf9a, .55, 12, 1.6))
  lamp.visible = false
  root.userData.update = (t, riding = false) => {
    // At her mooring the envelope just breathes; aloft it sways against the
    // basket in a lazy counter-beat, like gas shifting over the burner.
    envelope.position.y = Math.sin(t * .9) * (riding ? .06 : .02)
    envelope.rotation.z = Math.sin(t * 1.25) * (riding ? .05 : .02)
    envelope.scale.setScalar(1.32 + .005 * Math.sin(t * 1.1))
  }
  root.userData.basket = basket
  root.userData.girlSlot = girlSlot
  root.userData.lamp = lamp
  return root
}

// The balloon seller is a panda flight-master: cream face, dark ears and eye
// patches, a red aviator cap with golden goggles pushed up, a scarf, and a
// mini hot-air balloon strapped to her back. One arm stays free to wave.
export function makeSeller() {
  const root = new T.Group()
  const head = group(root, 0, 1.16, 0)
  ball(head, cream, 0, 0, 0, .42, .38, .37, 22)
  for (const s of sides) {
    ball(head, ink, s * .4, .2, -.02, .12, .11, .07, 12)
    ball(head, ink, s * .17, -.01, .3, .115, .15, .05, 12).rotation.z = s * .42
    ball(head, cream, s * .12, .03, .335, .045, .05, .02, 8)
    ball(head, blush, s * .27, -.15, .26, .075, .05, .017, 10)
  }
  ball(head, ink, 0, -.12, .36, .075, .055, .05, 10)
  // The red aviator cap sits low over the ears, goggles pushed up on the brim.
  const cap = group(head, 0, .22, -.03)
  cyl(cap, red, 0, .1, 0, .27, .3, .16, 16)
  mesh(cap, new T.CylinderGeometry(.4, .42, .05, 16), red, 0, .02, 0)
  const goggles = group(cap, 0, .1, .24)
  for (const s of sides) {
    mesh(goggles, new T.TorusGeometry(.1, .032, 6, 14), honey, s * .16, 0, 0)
    ball(goggles, sky, s * .16, 0, .014, .085, .085, .02, 12)
  }
  stick(goggles, ink, [-.16, 0, -.01], [.16, 0, -.01], .034)
  root.userData.goggles = goggles
  // A puffy scarf wraps the neck; its loose tail flutters when she waves.
  cyl(root, red, 0, .84, 0, .21, .22, .12, 14)
  const scarf = group(root, .13, .74, .13)
  ball(scarf, red, 0, -.06, .02, .07, .14, .035, 10)
  // Navy flight suit with the panda belly showing through.
  ball(root, navy, 0, .62, 0, .3, .3, .28, 16)
  ball(root, cream, 0, .54, .16, .18, .18, .12, 12)
  ball(root, honey, 0, .66, .27, .05, .05, .03, 10)
  // The pack balloon: two milk stripes over red, a tiny wicker basket below.
  const pack = group(root, -.17, .84, -.27)
  ball(pack, red, 0, .17, 0, .12, .145, .12, 14)
  mesh(pack, new T.TorusGeometry(.09, .012, 5, 14), cream, 0, .13, 0).rotation.x = Math.PI / 2
  mesh(pack, new T.TorusGeometry(.07, .012, 5, 14), cream, 0, .2, 0).rotation.x = Math.PI / 2
  stick(pack, twine, [-.045, .05, 0], [-.015, .115, 0], .012, .009, 5)
  stick(pack, twine, [.045, .05, 0], [.015, .115, 0], .012, .009, 5)
  ball(pack, wicker, 0, .015, 0, .055, .045, .055, 8)
  root.userData.pack = pack
  const legs = sides.map(s => {
    const leg = group(root, s * .13, .3, 0)
    ball(leg, ink, 0, -.1, 0, .1, .13, .1, 12)
    ball(leg, cream, 0, .04, 0, .13, .13, .13, 12)
    ball(leg, ink, 0, -.2, .04, .11, .07, .16, 12)
    return batch(leg)
  })
  const arms = sides.map(s => {
    const arm = group(root, s * .34, .78, 0)
    ball(arm, navy, 0, -.1, 0, .1, .16, .1, 12)
    ball(arm, ink, 0, -.26, 0, .08, .12, .08, 12)
    return batch(arm)
  })
  root.userData.update = (t, waving = false) => {
    arms[1].rotation.x = waving ? -.6 - .45 * Math.sin(t * 7) : .06 * Math.sin(t * 1.4)
    arms[0].rotation.x = -.12 + .05 * Math.sin(t * 1.2)
    legs.forEach((leg, i) => { leg.rotation.x = .04 * Math.sin(t * 1.1 + i * Math.PI) })
    head.rotation.y = .07 * Math.sin(t * .8)
    pack.rotation.z = .1 * Math.sin(t * 1.05)
    scarf.rotation.x = -.14 - (waving ? .22 : .07) * Math.abs(Math.sin(t * 5.2))
  }
  return root
}
