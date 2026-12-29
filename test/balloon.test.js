import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {
  BALLOONS, balloonByKey, todayKey, newBalloonState,
  normalizeBalloon, syncBalloons, remainingBalloons, releaseBalloon, resetBalloonDay
} from '../src/balloon.js'
import {balloonPanel} from '../src/balloonUI.js'
import {newGame, validate, dailyStatus, today} from '../src/game.js'
import {createClown} from '../src/clown.js'
import {walkable, region} from '../src/journey.js'
import {clownCircuit} from '../src/roaming.js'
import {floatingControls, alignNeighbors} from '../src/atlas.js'

const keys = ['red', 'orange', 'yellow', 'green', 'cyan', 'blue', 'purple']

test('seven balloons in rainbow order', () => {
  assert.deepEqual(BALLOONS.map(b => b.key), keys)
  assert.deepEqual(BALLOONS.map(b => b.name), ['红色', '橙色', '黄色', '绿色', '青色', '蓝色', '紫色'])
  assert.deepEqual(BALLOONS.map(b => b.css), ['#ff5649', '#ff9a3c', '#ffd23f', '#54c353', '#41dfc4', '#368cd6', '#a58cea'])
  assert.deepEqual(BALLOONS.map(b => b.color), [0xff5649, 0xff9a3c, 0xffd23f, 0x54c353, 0x41dfc4, 0x368cd6, 0xa58cea])
  assert.equal(balloonByKey('cyan').name, '青色')
  assert.equal(balloonByKey('pink'), null)
})

test('the day key matches the game save format without zero padding', () => {
  assert.equal(todayKey(new Date(2026, 11, 5)), '2026-12-5')
  assert.equal(todayKey(new Date(2026, 0, 1)), '2026-1-1')
  assert.match(todayKey(), /^\d{4}-\d{1,2}-\d{1,2}$/)
})

test('new balloon states start empty and independent', () => {
  const a = newBalloonState('2026-12-20'), b = newBalloonState()
  assert.deepEqual(a, { date: '2026-12-20', released: [] })
  assert.deepEqual(b, { date: '', released: [] })
  a.released.push('red')
  assert.deepEqual(b.released, [])
})

test('normalizeBalloon repairs every kind of damaged save', () => {
  assert.deepEqual(normalizeBalloon(null), { date: '', released: [] })
  assert.deepEqual(normalizeBalloon('x'), { date: '', released: [] })
  assert.deepEqual(normalizeBalloon(5), { date: '', released: [] })
  assert.deepEqual(normalizeBalloon([]), { date: '', released: [] })
  const junk = normalizeBalloon({ date: '2026-2-30', released: ['red', 'pink', 'red'], extra: true })
  assert.deepEqual(junk, { date: '', released: ['red'] })
  assert.deepEqual(Object.keys(junk), ['date', 'released'])
  assert.deepEqual(normalizeBalloon({ date: '2026-12-5', released: 'red' }), { date: '2026-12-5', released: [] })
  assert.deepEqual(normalizeBalloon({ date: '2026-12-5', released: [...keys, ...keys] }), { date: '2026-12-5', released: keys })
  assert.equal(normalizeBalloon({ date: '2024-2-29', released: [] }).date, '2024-2-29')
  assert.equal(normalizeBalloon({ date: '2026-2-29', released: [] }).date, '')
})

test('syncBalloons fills gaps, keeps the same day and resets across days', () => {
  const s = { coins: 20 }
  assert.deepEqual(syncBalloons(s, '2026-12-20'), { date: '2026-12-20', released: [] })
  s.balloons.released.push('red')
  assert.deepEqual(syncBalloons(s, '2026-12-20'), { date: '2026-12-20', released: ['red'] })
  assert.deepEqual(syncBalloons(s, '2026-12-21'), { date: '2026-12-21', released: [] })
  s.balloons.released.push('blue')
  assert.deepEqual(syncBalloons(s, '2026-12-21'), { date: '2026-12-21', released: ['blue'] })
  const broken = { balloons: { date: '2026-12-20', released: 'red' } }
  assert.deepEqual(syncBalloons(broken, '2026-12-20'), { date: '2026-12-20', released: [] })
})

test('remainingBalloons keeps rainbow order and refills on a new day', () => {
  const s = { coins: 20, balloons: { date: '2026-12-20', released: [] } }
  assert.deepEqual(remainingBalloons(s, '2026-12-20'), keys)
  assert.equal(releaseBalloon(s, 'yellow', '2026-12-20').ok, true)
  assert.deepEqual(remainingBalloons(s, '2026-12-20'), ['red', 'orange', 'green', 'cyan', 'blue', 'purple'])
  assert.deepEqual(remainingBalloons(s, '2026-12-21'), keys)
})

test('a loaded completed bunch refills and damaged duplicate colors cannot block release',()=>{
  const day='2026-12-20'
  const s={balloons:{date:day,released:[...keys]}}
  assert.deepEqual(remainingBalloons(s,day),keys)
  s.balloons.released=['red','red','pink']
  assert.deepEqual(releaseBalloon(s,'green',day),{ok:true,key:'green',left:5})
  assert.deepEqual(s.balloons.released,['red','green'])
})

test('releaseBalloon is free, one flight per color, and the last one refills at once', () => {
  const s = { coins: 35, xp: 9, balloons: { date: '2026-12-20', released: [] } }
  const before = JSON.stringify({ ...s, coins: 0, balloons: null })
  assert.deepEqual(releaseBalloon(s, 'cyan', '2026-12-20'), { ok: true, key: 'cyan', left: 6 })
  assert.equal(s.coins, 35, 'balloons fly free now')
  assert.deepEqual(s.balloons, { date: '2026-12-20', released: ['cyan'] })
  assert.equal(JSON.stringify({ ...s, coins: 0, balloons: null }), before, 'xp and everything else stay put')
  assert.deepEqual(releaseBalloon(s, 'red', '2026-12-20'), { ok: true, key: 'red', left: 5 })
  assert.deepEqual(releaseBalloon(s, 'pink', '2026-12-20'), { ok: false, reason: 'color' })
  assert.deepEqual(releaseBalloon(s, 'cyan', '2026-12-20'), { ok: false, reason: 'gone' })
  for (const k of ['orange', 'yellow', 'green', 'blue', 'purple']) assert.equal(releaseBalloon(s, k, '2026-12-20').ok, true)
  assert.deepEqual(s.balloons, { date: '2026-12-20', released: [] }, 'the last balloon refills the bunch on the spot')
  assert.deepEqual(remainingBalloons(s, '2026-12-20'), keys)
  assert.deepEqual(releaseBalloon(s, 'red', '2026-12-20'), { ok: true, key: 'red', left: 6 }, 'a refilled color can fly again right away')
})

test('a rejected release never changes the save', () => {
  const s = { coins: 4, xp: 9, balloons: { date: '2026-12-20', released: ['cyan'] } }
  const snapshot = structuredClone(s)
  assert.deepEqual(releaseBalloon(s, 'cyan', '2026-12-20'), { ok: false, reason: 'gone' })
  assert.deepEqual(releaseBalloon(s, 'pink', '2026-12-20'), { ok: false, reason: 'color' })
  assert.deepEqual(s, snapshot, 'rejected releases leave the save untouched')
})

const openTag=(html,act)=>{const m=html.match(new RegExp('<button[^>]*data-act="'+act+'"[^>]*>'));return m?m[0]:''}
const fullBtn=(html,act)=>{const m=html.match(new RegExp('<button[^>]*data-act="'+act+'"[^>]*>[\\s\\S]*?</button>'));return m?m[0]:''}
const isDisabled=t=>/\sdisabled(?=\s|>)/.test(t)
const fresh=(coins=20,released=[])=>({coins,balloons:{date:'2026-12-20',released}})

test('the balloon panel offers seven color cards and a gated release button', () => {
  const {html,read}=balloonPanel(fresh())
  assert.ok(html.includes('class="panel balloon-panel"'))
  assert.ok(html.includes('role="dialog"')&&html.includes('aria-modal="true"')&&html.includes('aria-label="放飞气球"'))
  assert.ok(html.includes('data-act="say"')&&html.includes('data-act="exit"'))
  assert.ok(html.includes('手里还有 7 个气球 · 免费放飞'))
  assert.deepEqual([...html.matchAll(/data-act="balloonPick:(\w+)"/g)].map(m=>m[1]),keys)
  for(const k of keys){
    const tag=openTag(html,'balloonPick:'+k)
    assert.ok(tag.includes('class="balloon-card"'),k+' is a plain card')
    assert.ok(tag.includes('aria-pressed="false"'),k+' starts unpressed')
    assert.ok(!isDisabled(tag),k+' is choosable')
    assert.ok(tag.includes('style="--c:#'),k+' is tinted by its css color')
  }
  const go=openTag(html,'balloonRelease')
  assert.ok(go.includes('class="big balloon-go gold"'))
  assert.ok(isDisabled(go),'nothing is selected yet')
  assert.ok(fullBtn(html,'balloonRelease').includes('先选一个气球'))
  assert.ok(!html.includes('金币不够啦'))
  assert.ok(read.includes('小丑手里还有 7 个气球')&&read.includes('放飞是免费的'))
})

test('choosing a color marks one card pressed and unlocks the release button', () => {
  const {html,read}=balloonPanel(fresh(),{pick:'cyan'})
  const cyan=openTag(html,'balloonPick:cyan')
  assert.ok(cyan.includes('chosen')&&cyan.includes('aria-pressed="true"'))
  assert.ok(!isDisabled(cyan))
  assert.ok(fullBtn(html,'balloonPick:cyan').includes('已选中'))
  for(const k of keys.filter(k=>k!=='cyan')){
    assert.ok(!openTag(html,'balloonPick:'+k).includes('chosen'),k+' is not chosen')
  }
  const go=openTag(html,'balloonRelease')
  assert.ok(!isDisabled(go))
  assert.ok(go.includes('aria-label="放飞青色气球"'))
  assert.ok(fullBtn(html,'balloonRelease').includes('放飞青色气球'))
  assert.ok(read.includes('小丑手里还有 7 个气球'))
  for(const bad of ['pink','']){
    const other=balloonPanel(fresh(),{pick:bad})
    assert.ok(!openTag(other.html,'balloonPick:red').includes('chosen'),'bad pick '+JSON.stringify(bad)+' selects nothing')
    assert.ok(isDisabled(openTag(other.html,'balloonRelease')))
  }
  const gone=balloonPanel(fresh(20,['cyan']),{pick:'cyan'})
  assert.ok(isDisabled(openTag(gone.html,'balloonPick:cyan')))
  assert.ok(isDisabled(openTag(gone.html,'balloonRelease')),'a released pick cannot unlock the button')
})

test('released colors sit disabled with their own words and stay out of the count', () => {
  const {html,read}=balloonPanel(fresh(20,['red','blue']))
  for(const k of ['red','blue']){
    const tag=openTag(html,'balloonPick:'+k)
    assert.ok(isDisabled(tag),k+' is gone for today')
    assert.ok(fullBtn(html,'balloonPick:'+k).includes('飞走啦'))
    assert.ok(tag.includes('今天已经飞走啦'))
  }
  assert.ok(!isDisabled(openTag(html,'balloonPick:green')))
  assert.ok(html.includes('手里还有 5 个气球 · 免费放飞'))
  assert.ok(read.includes('小丑手里还有 5 个气球'))
})

test('a save with all seven gone still shows a friendly refill note', () => {
  const {html,read}=balloonPanel(fresh(20,keys.slice()))
  assert.ok(html.includes('手里的气球刚飞完，小丑马上就补满新的 7 个气球啦！'))
  const go=openTag(html,'balloonRelease')
  assert.ok(isDisabled(go))
  assert.ok(go.includes('aria-label="小丑正在补满新的气球"'))
  assert.ok(fullBtn(html,'balloonRelease').includes('先歇一下哦'))
  assert.ok(html.includes('手里还有 0 个气球 · 免费放飞'))
  assert.ok(!html.includes('金币不够啦'))
  assert.equal(read,'手里的气球刚飞完，小丑马上就补满新的 7 个气球啦！')
  for(const k of keys)assert.ok(isDisabled(openTag(html,'balloonPick:'+k)))
  const bare=balloonPanel({})
  assert.ok(bare.html.includes('手里还有 7 个气球'))
})

test('balloon styles keep the cozy panel look, touch targets and motion limits', () => {
  const css=readFileSync(new URL('../src/balloon.css',import.meta.url),'utf8')
  for(const bit of ['.balloon-panel','repeat(7','max-width:560px','repeat(4','@keyframes balloon-chosen','.balloon-card:disabled','prefers-reduced-motion','.roaming-clown','.roaming-clown[hidden]{display:none}','min-height:112px','min-width:44px']){
    assert.ok(css.includes(bit),'balloon.css carries '+bit)
  }
  assert.ok(css.indexOf('@media(hover:hover)')<css.indexOf('.balloon-card:hover'),'hover lift only runs on hover-capable screens')
  for (const line of css.split('\n').filter(l => l.includes(':hover'))) {
    assert.ok(line.includes('@media(hover:hover)'), 'hover styles stay on hover-capable screens: ' + line.slice(0, 52))
  }
  assert.doesNotMatch(css,/transition:[^;}]*\ball\b/,'transitions stay on transform/opacity/filter')
})

test('a new save carries a fresh balloon state and old saves grow one', () => {
  assert.deepEqual(newGame().balloons, { date: today(), released: [] })
  const legacy = newGame(); delete legacy.balloons
  assert.deepEqual(validate(legacy).balloons, { date: '', released: [] })
  const junk = newGame(); junk.balloons = { date: '2026-2-30', released: ['red', 'pink', 'red'], extra: true }
  const fixed = validate(junk)
  assert.deepEqual(fixed.balloons, { date: '', released: ['red'] })
  assert.deepEqual(Object.keys(fixed.balloons), ['date', 'released'])
  const broken = newGame(); broken.balloons = 'oops'
  assert.deepEqual(validate(broken).balloons, { date: '', released: [] })
})

test('the daily rollover refills the clown balloons with the other daily counters', () => {
  const s = newGame(); s.balloons = { date: '2020-1-1', released: ['red', 'blue'] }
  dailyStatus(s)
  assert.deepEqual(s.balloons, { date: today(), released: [] })
  const same = newGame(); same.balloons = { date: today(), released: ['green'] }
  dailyStatus(same)
  assert.deepEqual(same.balloons, { date: today(), released: ['green'] })
})

test('sleeping until morning starts a fresh clown day even inside the same calendar day', () => {
  const s = newGame(); s.balloons = { date: today(), released: ['red', 'purple'] }
  resetBalloonDay(s)
  assert.deepEqual(s.balloons, { date: today(), released: [] })
  assert.deepEqual(remainingBalloons(s), keys, 'all seven are back in the clown\'s hand')
  const same = newGame(); same.balloons = { date: today(), released: ['green'] }
  resetBalloonDay(same, '2026-1-2')
  assert.deepEqual(same.balloons, { date: '2026-1-2', released: [] })
})

test('the bedtime flow refills the balloons right after the morning shift', () => {
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8')
  assert.ok(main.includes("releaseBalloon,resetBalloonDay} from './balloon.js'"), 'the bedtime module imports the refill helper')
  assert.ok(main.includes('resetBalloonDay(s)'), 'bedtime hands the clown a fresh day as the light shifts')
})

test('the clown carries seven visible balloons in rainbow order and can wave', () => {
  const root = createClown()
  assert.equal(root.isObject3D, true)
  assert.ok(Math.abs(root.scale.x - 1.02) < 1e-6)
  for (const fn of ['update', 'release', 'setBalloons', 'visibleBalloons']) assert.equal(typeof root.userData[fn], 'function')
  assert.deepEqual(root.userData.visibleBalloons(), keys)
  root.userData.update(0)
  root.userData.update(.5, .5)
  root.userData.update(1, 0)
})

test('releasing one balloon flies it up once and hides it without disturbing the rest', () => {
  const root = createClown()
  root.userData.update(0)
  let done = 0
  assert.equal(root.userData.release('pink'), false, 'unknown colors do nothing')
  assert.equal(root.userData.release('red', () => done++), true)
  assert.equal(root.userData.release('red'), false, 'a second tap cannot release the same balloon twice')
  root.userData.update(.9)
  assert.equal(done, 0, 'the flight still runs after .9s')
  assert.ok(root.userData.visibleBalloons().includes('red'), 'the flying balloon stays visible while it rises')
  root.userData.setBalloons(['orange'])
  const during = root.userData.visibleBalloons()
  assert.ok(during.includes('red') && during.includes('orange'), 'syncing mid-flight leaves the flying balloon alone')
  assert.ok(!during.includes('yellow') && !during.includes('purple'), 'the rest follow the remaining list')
  root.userData.update(3.5)
  assert.equal(done, 1, 'the flight calls done exactly once')
  assert.ok(!root.userData.visibleBalloons().includes('red'), 'the balloon disappears when it leaves')
  root.userData.update(4)
  assert.equal(done, 1, 'done is never called twice')
})

test('a new day brings the released balloon back ready to fly again', () => {
  const root = createClown()
  root.userData.update(0)
  let done = 0
  assert.equal(root.userData.release('red', () => done++), true)
  root.userData.update(3.5)
  assert.equal(done, 1)
  root.userData.setBalloons(keys)
  assert.deepEqual(root.userData.visibleBalloons(), keys, 'all seven refill')
  assert.equal(root.userData.release('red'), true, 'the refilled balloon can fly again')
  root.userData.update(7)
  root.userData.setBalloons([])
  assert.deepEqual(root.userData.visibleBalloons(), [], 'an empty list hides every balloon')
  assert.equal(root.userData.release('purple'), false, 'a hidden balloon cannot be released')
})

test('the clown paces a walkable loop around the fountain stall', () => {
  for (const { stops } of clownCircuit) for (const [x, z] of stops) {
    assert.equal(walkable(x, z), true, `the stop ${x},${z} is open ground`)
    assert.equal(region(x, z), 'fountain', `the stop ${x},${z} stays in the fountain quarter`)
  }
  assert.deepEqual(clownCircuit[0].stops[0], [-3.45, -12], 'the loop keeps the fountain-southwest stall as its home stop')
  for (const { stops } of clownCircuit) {
    const [x, z] = stops[0]
    assert.ok(Math.hypot(x + 1.44, z + 9.96) > 2.2, 'no stop crowds the prayer landing spot')
  }
})

test('the world walks the clown around and walks up to wherever he stands', () => {
  const world = readFileSync(new URL('../src/world.js', import.meta.url), 'utf8')
  assert.ok(world.includes('createClownRoamer()'), 'the fountain stall roamer drives the clown')
  assert.ok(!world.includes('const clownHome'), 'the fixed home spot is gone')
  assert.ok(world.includes('clownWaitUntil=elapsed+6'), 'the clown freezes in place when the child calls him over')
  assert.ok(world.includes('const cx=clown.position.x,cz=clown.position.z'), 'the child walks up beside wherever the clown now stands')
  assert.ok(world.includes('walkClown(dt)'), 'the frame loop drives the clown walk')
  const roaming = readFileSync(new URL('../src/roaming.js', import.meta.url), 'utf8')
  assert.ok(roaming.includes('loop=circuit'), 'the roamer takes a custom loop')
  const clown = readFileSync(new URL('../src/clown.js', import.meta.url), 'utf8')
  assert.ok(clown.includes('walking=false'), 'the clown can stride as he walks')
})

test('the plaza offers a balloon-clown bubble without disturbing the other cues', () => {
  const html = floatingControls(newGame())
  assert.ok(html.includes('data-act="clownNpc"'))
  assert.ok(html.includes('class="roaming-clown"'))
  assert.ok(html.includes('aria-label="找小丑放气球"'))
  assert.ok(html.includes('i-balloon'))
  const elfAt = html.indexOf('roaming-elf'), clownAt = html.indexOf('roaming-clown'), wildAt = html.indexOf('roaming-wild')
  assert.ok(elfAt > -1 && elfAt < clownAt && clownAt < wildAt, 'clown bubble sits with the other plaza cues')
  const named = floatingControls(newGame(), '小丑阿福')
  assert.ok(named.includes('小丑阿福'))
  assert.ok(named.includes('aria-label="找小丑阿福放气球"'))
})

test('the clown bubble floats above the balloon bunch and hides when absent', () => {
  const cue = {style: {}, hidden: true}
  const land = {querySelector: selector => selector === '.roaming-clown' ? cue : {style: {}}}
  const project = (x, y, z) => [x * 10, 100 - y * 10]
  const pos = {x: 0, z: 0}
  alignNeighbors(land, project, pos, null, null)
  assert.equal(cue.hidden, true, 'no clown means no bubble')
  alignNeighbors(land, project, pos, null, null, {x: -1.6, y: 0, z: .35})
  assert.equal(cue.hidden, false)
  assert.equal(cue.style.cssText, 'left:-16px;top:84.5px;width:19px;height:28.5px')
  alignNeighbors(land, project, pos, null, null)
  assert.equal(cue.hidden, true)
})

test('the camera can ride the released balloon until it is gone', () => {
  const root = createClown()
  root.userData.setBalloons(['cyan'])
  assert.equal(root.userData.flyingFocus(), null, 'no flight, no camera aim')
  let done = 0
  assert.equal(root.userData.release('cyan', () => done++), true)
  root.userData.update(.5)
  const low = root.userData.flyingFocus()
  root.userData.update(1.1)
  const mid = root.userData.flyingFocus()
  root.userData.update(3.1)
  const high = root.userData.flyingFocus()
  assert.ok(low && mid && high, 'the flying balloon offers an aim point mid-flight')
  assert.ok(low.y > 3, 'the aim starts above the raised hand')
  assert.ok(mid.y > low.y && high.y > mid.y, 'the aim climbs while the balloon rises')
  assert.ok(high.y > 15, 'the balloon climbs far above the plaza before it is gone')
  root.userData.update(3.5)
  assert.equal(root.userData.flyingFocus(), null, 'the aim lets go once the balloon is gone')
  assert.equal(done, 1, 'the landing callback still fires exactly once')
})

test('the released balloon climbs nose-up with the string hanging below', () => {
  const root = createClown()
  root.userData.setBalloons(['red'])
  assert.equal(root.userData.release('red', () => {}), true)
  // The bunch fans out from the hand at .62 rad, so a physical release swings the
  // balloon upright as it climbs and settles near vertical, string hanging below.
  root.userData.update(.5)
  const startTilt = root.userData.flyingTilt()
  root.userData.update(2.2)
  const midTilt = root.userData.flyingTilt()
  root.userData.update(3.2)
  const endTilt = root.userData.flyingTilt()
  assert.ok(typeof startTilt === 'number' && typeof midTilt === 'number' && typeof endTilt === 'number', 'the flight exposes its tilt while aloft')
  assert.ok(Math.abs(startTilt) <= .62 + 1e-9, 'the tilt leaves from the fan angle, never past it')
  assert.ok(Math.abs(midTilt) < .22, 'the balloon swings upright early in the climb')
  assert.ok(Math.abs(endTilt) < .12, 'the balloon stays near vertical, string hanging below')
  root.userData.update(3.5)
  assert.equal(root.userData.flyingTilt(), null, 'no flight, no tilt')
})

test('the camera rides the balloon up and hands the view back to the child', () => {
  const world = readFileSync(new URL('../src/world.js', import.meta.url), 'utf8')
  for (const bit of ['const fly=clown.userData.flyingFocus()', 'camera.lookAt(focusX,focusY,focusZ)', '(y-focusY)*cos', 'focusY*cos)/sin', 'focusY+=(flyY-focusY)', 'Math.min(fly.y*.62,8.6)']) {
    assert.ok(world.includes(bit), 'world.js rides the balloon: ' + bit)
  }
})

test('opening the balloon panel re-syncs the clown model with a day-fresh save', () => {
  // A midnight refill can land between the last tick and opening the panel: show('balloon')
  // normalises the save, so the 3D bunch must follow or releasing a freshly refilled
  // balloon finds its pivot hidden and skips the flight and toast.
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8')
  const at = main.indexOf("if(page==='balloon'){")
  const end = main.indexOf("if(page==='mushroomRound')", at)
  assert.ok(at > -1 && end > at, 'the balloon page branch exists')
  const branch = main.slice(at, end)
  assert.ok(branch.includes('syncBalloons(s)'), 'the panel refreshes the balloon save first')
  assert.ok(branch.includes('world.setClownBalloons(remainingBalloons(s))'), 'the clown model follows the refreshed save')
})

test('the wiring keeps one line ending per file and hooks the clown into the island', () => {
  // .gitattributes pins eol=lf, so a checkout is LF on every platform. What the
  // island needs is that a file is not half of each: mixed endings shift the
  // patch context and make two edits of the same line collide on merge.
  for (const f of ['main.js', 'world.js', 'atlas.js', 'game.js']) {
    const lines = readFileSync(new URL('../src/' + f, import.meta.url), 'utf8').split('\n')
    const crlf = lines.slice(0, -1).filter(l => l.endsWith('\r')).length
    const total = lines.length - 1
    assert.ok(crlf === 0 || crlf === total, f + ' keeps one line ending, not ' + crlf + '/' + total)
  }
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8')
  for (const bit of ["case 'clownNpc'", "case 'balloonPick'", "case 'balloonRelease'", 'world.releaseClownBalloon', 'world.setClownBalloons', "if(page==='balloon')", "act!=='balloonRelease'", 'restoreBalloonFocus', "import './balloon.css'"]) {
    assert.ok(main.includes(bit), 'main.js wires ' + bit)
  }
  const world = readFileSync(new URL('../src/world.js', import.meta.url), 'utf8')
  for (const bit of ['createClown', 'clownWalker', 'approachClown', 'greetClown', 'setClownBalloons', 'releaseClownBalloon', 'clown.userData.update']) {
    assert.ok(world.includes(bit), 'world.js wires ' + bit)
  }
})
