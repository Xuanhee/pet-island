import assert from 'node:assert/strict'
import {test} from 'node:test'
import {
  BALLOON_RIDE, RIDE_SPAN, BALLOON_STOP, SELLER_SPOT, BALLOON_CENTER, BALLOON_R, BALLOON_ALT,
  ticketBalloon, balloonSpot, makeBalloon, makeSeller
} from '../src/balloonRide.js'
import {places, region, walkable} from '../src/journey.js'
import {starBank, shore} from '../src/terrain.js'
import {icon} from '../src/icons.js'
import {balloonRideView} from '../src/balloonRideUI.js'
import {readFileSync} from 'node:fs'

const TAU = Math.PI * 2

test('ticketBalloon charges twelve coins and refuses a short purse', () => {
  const rich = { coins: 12 }
  assert.equal(ticketBalloon(rich), true)
  assert.equal(rich.coins, 0)
  const short = { coins: 11 }
  assert.equal(ticketBalloon(short), false)
  assert.equal(short.coins, 11, 'a rejected ticket leaves the purse alone')
  assert.equal(ticketBalloon({ coins: 'x' }), false)
  assert.equal(ticketBalloon(null), false)
})

test('the flight closes the loop: start and end share the ground spot', () => {
  const a = balloonSpot(0)
  const b = balloonSpot(RIDE_SPAN)
  assert.equal(a.y, 0)
  assert.equal(b.y, 0)
  assert.ok(Math.abs(a.x - BALLOON_STOP[0]) < 1e-9, 'starts over the mooring post')
  assert.ok(Math.abs(a.z - BALLOON_STOP[1]) < 1e-9)
  assert.ok(Math.abs(a.x - b.x) < 1e-9 && Math.abs(a.z - b.z) < 1e-9, 'lands exactly where it took off')
})

test('the climb and descent are monotone and the cruise stays near H', () => {
  let last = -1
  for (let t = 0; t < BALLOON_RIDE.rise; t += .25) {
    const y = balloonSpot(t).y
    assert.ok(y >= last - 1e-9, 'the balloon never sinks while rising at t=' + t)
    last = y
  }
  last = Number.POSITIVE_INFINITY
  for (let t = BALLOON_RIDE.rise + BALLOON_RIDE.cruise; t <= RIDE_SPAN; t += .25) {
    const y = balloonSpot(Math.min(t, RIDE_SPAN)).y
    assert.ok(y <= last + 1e-9, 'the balloon never climbs while landing at t=' + t)
    last = y
  }
  for (let t = BALLOON_RIDE.rise + 2; t < BALLOON_RIDE.rise + BALLOON_RIDE.cruise - 2; t += 1) {
    const y = balloonSpot(t).y
    assert.ok(Math.abs(y - BALLOON_ALT) <= .5, 'cruise altitude stays near H at t=' + t + ' y=' + y)
  }
})

test('the cruise sweeps exactly one full circle', () => {
  const t0 = BALLOON_RIDE.rise, span = BALLOON_RIDE.cruise
  let total = 0, prev = null
  for (let i = 0; i <= 24; i++) {
    const s = balloonSpot(t0 + span * i / 24)
    const phi = Math.atan2(s.x - BALLOON_CENTER[0], s.z - BALLOON_CENTER[1])
    if (prev !== null) {
      let d = phi - prev
      if (d > Math.PI) d -= TAU
      if (d < -Math.PI) d += TAU
      total += d
    }
    prev = phi
  }
  assert.ok(Math.abs(total - TAU) < .05, 'the cruise turns ' + total.toFixed(3) + ' rad, expected 2π')
})

test('calm keeps the schedule and shrinks the sway', () => {
  const mid = BALLOON_RIDE.rise + BALLOON_RIDE.cruise / 2
  for (let t = mid - 4; t <= mid + 4; t += 1) {
    const s = balloonSpot(t)
    const c = balloonSpot(t, true)
    assert.ok(Math.abs(c.y - BALLOON_ALT) <= .35 * Math.abs(s.y - BALLOON_ALT) + 1e-6,
      'calm floats gentler at t=' + t + ' (' + (c.y - BALLOON_ALT).toFixed(3) + ' vs ' + (s.y - BALLOON_ALT).toFixed(3) + ')')
    assert.ok(Math.abs(c.tilt) <= .35 * Math.abs(s.tilt) + 1e-9, 'calm tilts gentler at t=' + t)
  }
  // The schedule itself never changes: same ground spot at the same lap times.
  assert.equal(Math.abs(balloonSpot(0, true).x - balloonSpot(0).x), 0)
})

test('every sampled spot is a finite number', () => {
  for (let t = 0; t <= RIDE_SPAN + 1e-9; t += .75) {
    const s = balloonSpot(Math.min(t, RIDE_SPAN))
    for (const k of ['x', 'y', 'z', 'yaw', 'tilt']) {
      assert.equal(Number.isFinite(s[k]), true, t.toFixed(2) + 's ' + k + ' is finite')
    }
  }
})

test('makeBalloon builds a striped envelope with a basket and rider slots', () => {
  const root = makeBalloon()
  assert.equal(root.isObject3D, true)
  const ud = root.userData
  for (const part of ['basket', 'girlSlot', 'lamp']) assert.ok(ud[part], part + ' exists')
  assert.ok(ud.girlSlot.position.y > 1.2, 'the basket rides high enough for a rider (' + ud.girlSlot.position.y + ')')
  assert.equal(ud.petSlot, undefined, 'no pet slot: the pet waits on the ground')
  assert.ok(ud.basket.children[0].geometry.parameters.width > 1.1, 'the basket grew wide enough for the rider')
  assert.equal(typeof ud.update, 'function')
  ud.update(0)
  ud.update(3.2, true)
  ud.update(9, false)
})

test('the envelope is lined in white cloth and sits clear of the basket', () => {
  // The seven bands cover only 74% of the circle; a full-round white lining
  // fills the slat gaps so the envelope never reads as see-through.
  const root = makeBalloon()
  const linings = []
  root.traverse(o => {
    if (o.isMesh && o.geometry.type === 'LatheGeometry' && o.geometry.parameters.phiLength === TAU) linings.push(o)
  })
  assert.equal(linings.length, 1, 'exactly one full-circle lining hides the slat gaps')
  assert.equal(linings[0].material.color.getHex(), 0xfff8ec, 'the lining reads as white cloth')
  const bands = linings[0].geometry.parameters.points
  const shell = []
  root.traverse(o => {
    if (o.isMesh && o.geometry.type === 'LatheGeometry' && o.geometry.parameters.phiLength !== TAU) shell.push(o)
  })
  assert.equal(shell.length, 7, 'all seven colored bands remain on top of the lining')
  const shrunk = bands.every((p, i) => p.x < shell[0].geometry.parameters.points[i].x)
  assert.ok(shrunk, 'the lining sits inside the colored bands')
  // Gap: the envelope rides even higher, ropes and lamp stretch along.
  const src = readFileSync(new URL('../src/balloonRide.js', import.meta.url), 'utf8')
  assert.ok(src.includes('group(root, 0, 4.76, 0)'), 'the envelope sits a further 0.8 off the basket')
  assert.ok(src.includes('[sx * .27, 5.82, sz * .27]'), 'the ropes stretch with the taller envelope')
  assert.ok(src.includes('group(root, 0, 5.66, 0)'), 'the lamp keeps hanging under the envelope mouth')
})

test('the basket and the seller are solid props the girl paths around', () => {
  // The wicker basket sits on the mooring: the girl may stand beside it but
  // never walk through it.
  assert.equal(walkable(25.3, -0.1), false, 'the basket itself is solid')
  assert.equal(walkable(25.9, -0.6), false, 'the basket rim blocks too')
  assert.equal(walkable(24.0, -0.1), true, 'the meadow beside the basket stays open')
  assert.equal(walkable(24.4, 0.8), true, 'her landing spot stays walkable')
  // The flight-master is a person, not a doorway.
  assert.equal(walkable(25.5, 1.1), false, 'the seller stands as a solid too')
  assert.equal(walkable(25.4, 1.8), true, 'the ground in front of the seller stays open')
  // The peek ring still reaches: near the basket or the seller pops the button.
  assert.ok(Math.hypot(24.4 - 25.3, 0.8 + 0.1) < 2.4, 'the landing spot sits inside the peek radius')
  // Since the basket is solid, a girl already standing beside it has no path to
  // its centre — riding must board her straight up instead of re-pathing.
  const src = readFileSync(new URL('../src/world.js', import.meta.url), 'utf8')
  assert.ok(src.includes('const near=Math.hypot(girl.position.x-sx,girl.position.z-sz)<1.35'), 'riding checks the near ring before pathing')
  assert.ok(src.includes('if(near){boardBalloon();return true}'), 'boarding straight up when she is already beside the basket')
})

test('makeSeller stands a panda flight-master with goggles and a mini balloon', () => {
  const seller = makeSeller()
  assert.equal(seller.isObject3D, true)
  let meshes = 0
  seller.traverse(o => { if (o.isMesh) meshes++ })
  assert.ok(meshes >= 12, 'the flight-master wears ' + meshes + ' details')
  assert.ok(seller.userData.pack, 'a mini balloon rides on her back')
  assert.ok(seller.userData.goggles, 'golden goggles perch on the cap')
  assert.equal(typeof seller.userData.update, 'function')
  seller.userData.update(0)
  seller.userData.update(2, true)
  seller.userData.update(5, false)
})

test('the mooring sits clear of the star bank and the lap stays over the village', () => {
  // The tilt camera projects screen x straight from world x, so the craft reads
  // beside the bank rather than behind it simply by standing further east.
  const c = Math.cos(starBank.yaw), s = Math.sin(starBank.yaw)
  const east = Math.max(...[[-2.43, -1.48], [2.43, -1.48], [-2.43, 1.48], [2.43, 1.48]]
    .map(([a, b]) => starBank.x + c * a - s * b))
  assert.ok(BALLOON_STOP[0] - .79 > east, 'the wicker basket clears the bank wall')
  assert.ok(SELLER_SPOT[0] - .5 > east, 'the seller is not tucked behind the bank either')
  // Circling the island's middle from an eastern mooring throws most of the lap
  // out over open water, so the centre is pulled towards the meadow instead.
  let grass = 0
  const t0 = BALLOON_RIDE.rise
  for (let i = 0; i < 72; i++) {
    const s2 = balloonSpot(t0 + BALLOON_RIDE.cruise * i / 72)
    if (shore(s2.x, s2.z) <= 0) grass++
  }
  assert.ok(grass / 72 >= .5, grass + ' of 72 cruise samples fly over the lawn')
  assert.ok(Math.abs(BALLOON_R - Math.hypot(BALLOON_STOP[0] - BALLOON_CENTER[0], BALLOON_STOP[1] - BALLOON_CENTER[1])) < 1e-9, 'the lap passes over the mooring post')
})

test('the balloon stop is walkable ground with a map place entry', () => {
  assert.equal(walkable(24.2, 0.1), true, 'the map landing sits beside the solid basket')
  assert.equal(region(24.2, 0.1), 'balloon', 'the shoreline meadow reads as balloon ground')
  assert.equal(region(13, 2.5), 'beach', 'the beach region starts past the mooring circle')
  assert.equal(region(-11, 6), 'harbor', 'the jetty keeps its fishing region')
  const place = places.balloon
  assert.ok(place, 'a balloon place exists')
  assert.equal(place.name, '热气球')
  assert.equal(place.icon, 'hotair')
  assert.deepEqual(place.land, [24.2, 0.1])
})

test('the hotair icon is registered', () => {
  const svg = icon('hotair')
  assert.ok(svg.startsWith('<svg'), 'a full svg is returned')
  assert.ok(svg.includes('i-hotair'), 'not the paw fallback')
})

test('the balloon panel names the price and gates the ride on coins', () => {
  const rich = balloonRideView({ coins: 120 })
  assert.ok(rich.html.includes('12 金币'), 'the fare is named')
  assert.ok(rich.html.includes('data-act="balloonRideGo"'), 'a go button exists')
  assert.ok(!rich.html.includes('disabled'), 'a rich rider may ride')
  const poor = balloonRideView({ coins: 4 })
  assert.ok(poor.html.includes('disabled'), 'a short purse cannot ride')
  assert.ok(poor.html.includes('金币不够'), 'a gentle nudge toward earning')
  assert.match(poor.html,/<button[^>]*data-act="exit"[^>]*>/)
  assert.ok(rich.html.includes('data-act="say"'))
  assert.ok(rich.read.includes('热气球'))
  assert.ok(rich.read.includes('12 金币'))
  assert.ok(rich.html.includes('class="panel ride-panel"'), 'the panel rides on the shared card frame')
  assert.ok(rich.html.includes('<h2>'), 'the panel carries a title row')
  assert.ok(rich.html.includes('等你回来'), 'the panel says the pet waits below')
  const css = readFileSync(new URL('../src/balloon.css', import.meta.url), 'utf8')
  for (const bit of ['.panel.ride-panel', '.ride-info', '.ride-poor']) assert.ok(css.includes(bit), 'balloon.css carries ' + bit)
})

test('the world wires the balloon ride, locks input and follows the basket', () => {
  const src = readFileSync(new URL('../src/world.js', import.meta.url), 'utf8')
  // wiring
  assert.ok(src.includes("import {BALLOON_STOP,SELLER_SPOT,RIDE_SPAN,balloonSpot,makeBalloon,makeSeller} from './balloonRide.js'"), 'the ride module is imported')
  assert.ok(src.includes('let riding=null'), 'a transient ride state exists')
  assert.ok((src.match(/'balloonWalkNpc'/g) || []).length >= 2, 'seller and balloon taps stroll, never sell')
  assert.ok(!src.includes("'balloonRideNpc'"), 'the world never sells directly; the peek button does')
  assert.ok(src.includes('setBalloonRide'), 'the ride API is exposed')
  assert.ok(src.includes('function balloonWalk()'), 'tapping the npc strolls the girl over')
  assert.ok(src.includes('balloonWalk,'), 'balloonWalk travels the world API')
  assert.ok(src.includes('function balloonNear()'), 'the world reports when the mooring is close')
  assert.ok(src.includes('balloonNear,'), 'balloonNear travels the world API')
  assert.ok(src.slice(src.indexOf('function balloonNear()')).includes('SELLER_SPOT'), 'the peek pops near the seller too')
  // input gates
  assert.ok(src.includes('get playing(){return !!play||!!wishing||!!riding}'), 'playing locks while riding')
  assert.ok(src.includes('||sailing||riding||play'), 'taps are ignored mid-flight')
  assert.ok(src.includes('digging||atlas||riding)return'), 'walk orders are ignored mid-flight')
  // boarding
  assert.ok(src.includes('stopTrick()'), 'tricks stop before boarding')
  assert.ok(src.includes('girlSlot.add(girl)'), 'the girl rides the basket slot')
  assert.ok(src.includes('girl.position.set(0,-.98,0)'), 'she settles into the taller basket')
  assert.ok(!src.includes('petSlot.add(pet)'), 'the pet never boards the balloon')
  assert.ok(!src.includes('pet.position.set(-12.2'), 'the pet keeps waiting where it stood')
  assert.ok(src.includes('seller.rotation.y=0'), 'the seller faces the main camera')
  assert.ok(src.includes('girl.position.set(24.4,floorAt(24.4,0.8),0.8)'), 'she lands beside the mooring, clear of the seller')
  assert.ok(src.includes('shadowGirl.visible=false'), 'ground shadows hide aloft')
  // flight
  assert.ok(src.includes('riding.t+=dt'), 'frame-accumulated clock (no jumps on tab restore)')
  assert.ok(src.includes('balloonSpot(riding.t'), 'the shared flight path drives the balloon')
  // camera and environment
  assert.ok(src.includes('const width=riding&&riding.fly?Math.max(26'), 'the aerial view widens once airborne')
  assert.ok(src.includes('focusX+=(bx-focusX)*k'), 'the camera trails the basket')
  const rideBranch = src.slice(src.indexOf('riding&&riding.fly'))
  assert.ok(rideBranch.includes('fireflies(elapsed,dark,focusX,focusZ,focusY)'), 'night rides carry fireflies up to the basket height')
  assert.ok(rideBranch.includes('treeFade(dt,sin,cos,tmpV'), 'tree fade gets the basket spot')
  assert.ok(rideBranch.includes('projection()'), 'the view is reprojected from aloft')
  assert.ok(rideBranch.includes('pet.userData.update('), 'the pet idles on the meadow below')
})

test('main.js routes the balloon ride end to end', () => {
  const src = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8')
  assert.ok(src.includes("import {balloonRideView} from './balloonRideUI.js'"), 'the panel is imported')
  assert.ok(src.includes("import {ticketBalloon,BALLOON_RIDE} from './balloonRide.js'"), 'the ticket logic is imported')
  assert.ok(src.includes("if(page==='balloonride'){"), 'the dialog page exists')
  assert.ok(src.includes("case 'balloonRideNpc':"), 'the peek button opens the panel')
  assert.ok(src.includes("case 'balloonWalkNpc':"), 'tapping the npc walks, never sells')
  assert.ok(src.includes('world.balloonWalk()'), 'the walk tap routes through the world')
  assert.ok(src.includes("case 'balloonRideGo':"), 'the go button starts the ride')
  const goCase = src.slice(src.indexOf("case 'balloonRideGo':"), src.indexOf("case 'balloonRideGo':") + 900)
  assert.ok(goCase.includes('ticketBalloon(s)'), 'the fare is charged')
  assert.ok(goCase.includes("world.setBalloonRide("), 'the ride starts')
  assert.ok(goCase.includes("play('balloonUp')"), 'the lift-off sound plays')
  assert.ok(src.includes('world.balloonNear()'), 'the tick polls the mooring distance')
  assert.ok(src.includes("'.ride-peek'"), 'a peek button parks at the screen bottom')
  assert.ok(src.includes("button('balloonRideNpc'"), 'the peek button opens the ticket panel')
  const style = readFileSync(new URL('../src/style.css', import.meta.url), 'utf8')
  for (const bit of ['.ride-peek', '.ride-peek button']) assert.ok(style.includes(bit), 'style.css carries ' + bit)
})
