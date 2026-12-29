import * as THREE from 'three'
import { mesh as part, group, box, ball, cyl } from './shapes.js'

// The open lawn east of the plaza, kept in sync with journey.js blocks and the atlas door.
export const paperSite = { x: 13.5, z: 0, angle: -.14 }

const cream = '#fff4d0', card = '#fffbe9', plaster = '#ffe6ad'
const honey = '#ffc13d', gold = '#ee9f30', lightWood = '#e9a35b', wood = '#b2653e', caramel = '#d58a47'
const jade = '#2fb59c', deepJade = '#1a8077', mint = '#8fe3cd'
const berry = '#f46a5c', blush = '#ff927d'
const sky = '#86d8ec', skyDeep = '#59b3d6'
const leaf = '#7ac96a', leafDark = '#4fa94f'
const roofC = '#f4a454', roofPrint = '#ffd88c', roofLine = '#dd8637'
const brick = '#ea8e5a', brickLight = '#ffb677'

function disc(parent, c, x, y, z, r, d) {
  const face = cyl(parent, c, x, y, z, r, r, d, 24)
  face.rotation.x = Math.PI / 2
  return face
}
function discX(parent, c, x, y, z, r, d) {
  const face = cyl(parent, c, x, y, z, r, r, d, 22)
  face.rotation.z = Math.PI / 2
  return face
}
function ring(parent, c, x, y, z, r, tube) {
  return part(parent, new THREE.TorusGeometry(r, tube, 7, 22), c, x, y, z)
}
function relief(parent, c, x, y, z, shape, depth, bevel = 0) {
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth, curveSegments: 10, bevelEnabled: !!bevel, bevelSegments: 2,
    bevelSize: bevel, bevelThickness: bevel,
  })
  return part(parent, geo, c, x, y, z)
}
// Flat printed paw stamp, cut from the same cardstock as the building.
function pawStamp(parent, x, y, z, radius, color) {
  const g = group(parent, x, y, z)
  g.scale.setScalar(radius)
  ball(g, color, 0, -.32, 0, .62, .47, .13, 10)
  for (const s of [-1, 1]) {
    ball(g, color, .66 * s, .19, 0, .21, .27, .11, 8).rotation.z = -.44 * s
    ball(g, color, .245 * s, .58, 0, .215, .28, .11, 8).rotation.z = -.15 * s
  }
  return g
}
function arch(parent, color, w, z, depth, bevel = 0) {
  const s = new THREE.Shape()
  s.moveTo(-w, .22)
  s.lineTo(-w, 1.36)
  s.absarc(0, 1.36, w, Math.PI, 0, true)
  s.lineTo(w, .22)
  s.closePath()
  relief(parent, color, 0, 0, z, s, depth, bevel)
}

// A folded cardstock roof: printed slope panels, white cut edges and scalloped eaves.
function roof(parent) {
  const slope = Math.atan2(3.30 - 2.42, 1.76), zc = -.05
  for (const s of [-1, 1]) {
    const g = group(parent, s * .86, 2.89, zc)
    g.rotation.z = -s * slope
    box(g, card, 0, -.028, 0, 2.04, .068, 2.72, .024)
    box(g, roofC, 0, .022, 0, 1.96, .056, 2.58, .022)
    // Printed stripes run down the fold; a faint crease marks the middle of each sheet.
    for (const z of [-.78, -.26, .26, .78]) box(g, roofPrint, 0, .054, z, 1.86, .012, .145, .006)
    box(g, roofLine, 0, .054, 0, 1.9, .008, .03)
    for (const z of [-.52, .52]) for (const x of [-.6, 0, .6]) {
      ball(g, card, x, .052, z, .055, .012, .055, 8)
    }
    // Folded scallops hang just below the eave edge like paper bunting.
    for (let i = 0; i < 9; i++) {
      const z = -1.24 + i * .31
      ball(g, i % 2 ? berry : blush, s * .985, -.034, z, .085, .16, .155, 8)
      ball(g, card, s * .985, -.092, z, .055, .05, .045, 6)
    }
  }
  box(parent, card, 0, 3.345, zc, .25, .12, 2.78, .05)
  box(parent, honey, 0, 3.415, zc, .13, .055, 2.68, .024)
}

function gables(parent) {
  for (const z of [.88, -1.24]) {
    const cut = new THREE.Shape()
    cut.moveTo(-1.50, 2.58); cut.lineTo(1.50, 2.58); cut.lineTo(0, 3.28); cut.closePath()
    relief(parent, card, 0, 0, z, cut, .10, .028)
    const face = new THREE.Shape()
    face.moveTo(-1.43, 2.60); face.lineTo(1.43, 2.60); face.lineTo(0, 3.20); face.closePath()
    relief(parent, cream, 0, 0, z + .05, face, .10, .028)
  }
}

// A pleated paper rosette tucked under the ridge.
function rosette(parent) {
  for (let i = -4; i <= 4; i++) {
    const a = i * .34, c = i % 3 === 0 ? berry : i % 3 === 1 ? honey : card
    box(parent, c, Math.sin(a) * .17, 2.80 + Math.cos(a) * .17, 1.062 + (i % 2 ? .018 : -.018),
      .135, .34, .03, .012).rotation.z = -a
  }
  disc(parent, card, 0, 2.80, 1.10, .115, .05)
  disc(parent, jade, 0, 2.80, 1.135, .065, .04)
  disc(parent, honey, 0, 2.80, 1.162, .028, .03)
}

// Hanging paper-and-scissors shop sign.
function sign(parent) {
  for (const s of [-1, 1]) box(parent, honey, s * .42, 2.62, 1.10, .06, .20, .08, .02)
  const g = group(parent, 0, 2.30, 1.14)
  g.rotation.x = -.08
  box(g, wood, 0, 0, 0, 1.22, .56, .11, .055)
  box(g, card, 0, 0, .058, 1.13, .48, .07, .045)
  box(g, '#fff0c4', 0, 0, .092, 1.03, .42, .045, .035)
  // Folded card with printed lines.
  const sheet = group(g, -.26, .01, .118)
  sheet.rotation.z = -.12
  box(sheet, '#ffffff', 0, 0, 0, .30, .34, .028, .035)
  box(sheet, jade, -.02, .06, .02, .17, .035, .012, .006)
  box(sheet, berry, -.04, -.02, .02, .13, .035, .012, .006)
  box(sheet, honey, .095, .125, .02, .085, .085, .014, .008).rotation.z = -.5
  // Crossed scissors.
  const cut = group(g, .27, .01, .12)
  box(cut, '#5e8ea3', 0, .05, 0, .055, .36, .028, .018).rotation.z = .38
  box(cut, '#5e8ea3', 0, .05, .01, .055, .36, .028, .018).rotation.z = -.38
  for (const s of [-1, 1]) ring(cut, berry, s * .065, -.16, .005, .058, .024)
  ball(cut, honey, 0, .02, .03, .045, .045, .035, 8)
}

function door(parent) {
  arch(parent, card, .585, 1.00, .085, .03)
  arch(parent, honey, .545, 1.045, .075, .025)
  arch(parent, deepJade, .485, 1.085, .065, .02)
  arch(parent, jade, .435, 1.12, .06, .02)
  // Printed creases, kick plate and paw seal.
  for (const s of [-1, 1]) box(parent, mint, s * .13, .78, 1.184, .016, .92, .012)
  box(parent, deepJade, 0, .38, 1.186, .76, .17, .014, .03)
  disc(parent, gold, 0, 1.33, 1.19, .245, .045)
  disc(parent, card, 0, 1.33, 1.225, .20, .04)
  pawStamp(parent, 0, 1.30, 1.26, .155, jade)
  disc(parent, gold, .30, .82, 1.19, .10, .045)
  ball(parent, honey, .30, .82, 1.245, .085, .085, .07, 10)
  // Paper doormat with rounded steps.
  box(parent, caramel, 0, .06, 1.36, 1.66, .12, .62, .05)
  box(parent, '#ffe9bf', 0, .155, 1.28, 1.40, .13, .52, .045)
  box(parent, jade, 0, .248, 1.32, .92, .026, .34, .01)
  box(parent, card, 0, .263, 1.32, .84, .012, .26, .008)
  const mat = group(parent, 0, .272, 1.32)
  mat.rotation.x = -Math.PI / 2
  pawStamp(mat, 0, 0, 0, .10, jade)
}

function paperBloom(parent, x, y, z, color) {
  for (let i = 0; i < 5; i++) {
    const a = i * Math.PI * 2 / 5
    ball(parent, color, x + Math.sin(a) * .06, y + Math.cos(a) * .06, z, .052, .066, .035, 7).rotation.z = -a
  }
  ball(parent, honey, x, y, z + .022, .045, .045, .03, 6)
}

function windowUnit(parent, x) {
  box(parent, card, x, 1.43, 1.045, .70, .82, .06, .055)
  box(parent, honey, x, 1.43, 1.06, .64, .76, .07, .05)
  box(parent, skyDeep, x, 1.43, 1.085, .54, .66, .05, .035)
  box(parent, sky, x, 1.43, 1.10, .48, .60, .04, .028)
  // Printed daytime scene: a little sun, cloud and green hill.
  ball(parent, '#fff5c2', x - .12, 1.60, 1.125, .075, .075, .02, 9)
  ball(parent, '#ffffff', x + .09, 1.54, 1.125, .085, .05, .018, 8)
  ball(parent, '#ffffff', x + .03, 1.565, 1.126, .06, .045, .018, 8)
  ball(parent, leaf, x + .02, 1.20, 1.126, .20, .085, .02, 9)
  box(parent, card, x, 1.43, 1.14, .052, .62, .025, .012)
  box(parent, card, x, 1.43, 1.14, .50, .052, .025, .012)
  // Hinged paper awning.
  const aw = group(parent, x, 1.93, 1.05)
  aw.rotation.x = -.60
  for (let i = 0; i < 4; i++) {
    const c = i % 2 ? berry : cream, lx = (i - 1.5) * .175
    box(aw, c, lx, -.145, 0, .176, .29, .048, .022)
    ball(aw, c, lx, -.292, 0, .086, .07, .16, 8)
  }
  // Window box with folded paper flowers.
  box(parent, card, x, .93, 1.09, .76, .20, .28, .05)
  box(parent, lightWood, x, .93, 1.10, .68, .16, .24, .04)
  box(parent, honey, x, 1.012, 1.13, .72, .045, .22, .02)
  for (const [dx, c] of [[-.22, leaf], [-.02, leafDark], [.19, leaf]]) {
    ball(parent, c, x + dx, 1.06, 1.16, .07, .07, .05, 7)
  }
  paperBloom(parent, x - .2, 1.13, 1.19, honey)
  paperBloom(parent, x, 1.16, 1.2, berry)
  paperBloom(parent, x + .2, 1.12, 1.19, card)
}

function sideWindow(parent, s) {
  const x = s * 1.43
  discX(parent, card, x, 1.66, -.18, .40, .08)
  discX(parent, honey, x + s * .035, 1.66, -.18, .34, .07)
  discX(parent, skyDeep, x + s * .06, 1.66, -.18, .27, .06)
  discX(parent, sky, x + s * .075, 1.66, -.18, .22, .05)
  box(parent, card, x + s * .105, 1.66, -.18, .03, .50, .05, .01)
  box(parent, card, x + s * .105, 1.66, -.18, .03, .05, .50, .01)
  box(parent, lightWood, x + s * .02, .42, -.12, .09, .34, 2.02, .04)
  box(parent, card, x + s * .035, .61, -.12, .07, .05, 2.04, .02)
}

function chimney(parent) {
  const g = group(parent, -.84, 3.02, -.58)
  box(g, card, 0, 0, 0, .54, .96, .54, .045)
  box(g, brick, 0, 0, 0, .46, .90, .46, .035)
  for (let i = -1; i <= 1; i++) box(g, brickLight, 0, i * .23, .24, .47, .07, .045, .018)
  box(g, card, 0, .52, 0, .62, .14, .62, .045)
  box(g, honey, 0, .595, 0, .44, .05, .44, .02)
}

function cardStack(parent) {
  const g = group(parent, -1.06, .25, 1.17)
  g.rotation.y = .12
  box(g, card, 0, 0, 0, .48, .04, .36, .025)
  box(g, skyDeep, .01, .035, .01, .44, .045, .32, .022)
  box(g, card, .02, .075, 0, .46, .05, .34, .024)
  box(g, berry, -.02, .125, .01, .42, .045, .31, .022)
  box(g, card, -.03, .17, .02, .42, .05, .32, .024)
  box(g, honey, -.02, .215, .015, .38, .04, .28, .02)
  ball(g, jade, .04, .243, .01, .05, .022, .05, 8)
}

export function paperCottage() {
  const house = new THREE.Group()
  house.name = 'paper-workshop'
  roof(house)
  gables(house)
  // Layered paper base, cream card walls and honey corner strips.
  box(house, caramel, 0, .11, 0, 3.18, .22, 2.52, .055)
  box(house, card, 0, .225, 0, 3.28, .045, 2.62, .022)
  box(house, plaster, 0, 1.42, -.12, 2.82, 2.4, 2.12, .06)
  box(house, cream, 0, 1.42, .965, 2.86, 2.42, .10, .045)
  for (const s of [-1, 1]) {
    box(house, honey, s * 1.39, 1.42, 1.0, .12, 2.38, .14, .04)
    box(house, lightWood, s * 1.39, 1.42, -1.16, .12, 2.38, .12, .04)
  }
  // Printed base band with little cream dots.
  box(house, lightWood, 0, .42, 1.03, 2.80, .32, .12, .045)
  box(house, card, 0, .60, 1.045, 2.84, .055, .10, .02)
  box(house, card, 0, .245, 1.04, 2.88, .05, .10, .02)
  for (let i = 0; i < 10; i++) ball(house, card, -1.3 + i * .29, .42, 1.096, .034, .034, .022, 6)
  chimney(house)
  for (const s of [-1, 1]) {
    windowUnit(house, s * .98)
    sideWindow(house, s)
  }
  door(house)
  sign(house)
  rosette(house)
  cardStack(house)
  return house
}
