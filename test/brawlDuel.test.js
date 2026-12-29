import test from 'node:test'
import assert from 'node:assert/strict'
import {chargePhase, createDuel} from '../src/brawlDuel.js'

const fakeClock = () => {
  let t = 0, queue = []
  return {
    now: () => t,
    frame: cb => { queue.push(cb); return queue.length },
    cancel: () => { queue = [] },
    pending: () => queue.length,
    suspendFrames: ms => { t += ms },
    advance: ms => { t += ms; const batch = queue; queue = []; batch.forEach(cb => cb()) }
  }
}
const stubHost = () => ({style: {writes: [], setProperty(k, v) { this.writes.push([k, v]) }}, dataset: {}})

test('chargePhase walks winding → urgent → locked', () => {
  assert.equal(chargePhase(0, 0), 'idle')
  assert.equal(chargePhase(-5, 10000), 'idle')
  assert.equal(chargePhase(100, 10000), 'winding')
  assert.equal(chargePhase(6999, 10000), 'winding')
  assert.equal(chargePhase(7000, 10000), 'urgent')
  assert.equal(chargePhase(9999, 10000), 'urgent')
  assert.equal(chargePhase(10000, 10000), 'locked')
})

test('the duel drives the charge bar and reports each phase once', () => {
  const clock = fakeClock(), host = stubHost(), seen = []
  const duel = createDuel({host, limitMs: 10000, clock, onPhase: p => seen.push(p)})
  duel.start()
  clock.advance(5000)
  assert.equal(duel.phase(), 'winding')
  assert.equal(host.style.writes.at(-1)[1], '0.500')
  clock.advance(3000)
  clock.advance(2000)
  assert.deepEqual(seen, ['winding', 'urgent', 'locked'])
  assert.equal(duel.elapsed(), 10000)
  assert.equal(duel.remaining(), 0)
  duel.stop()
  clock.advance(5000)
  assert.equal(duel.elapsed(), 10000, 'a stopped duel stops accumulating')
})

test('pausing freezes the window so a backgrounded tab never loses the round', () => {
  const clock = fakeClock(), duel = createDuel({host: stubHost(), limitMs: 10000, clock})
  duel.start()
  clock.advance(3000)
  duel.setPaused(true)
  clock.advance(60000)                    // 孩子切去别的标签页一分钟
  assert.equal(duel.elapsed(), 3000)
  assert.equal(duel.phase(), 'winding')
  duel.setPaused(true)                    // 重复暂停不加时间
  duel.setPaused(false)
  clock.advance(2000)
  duel.setPaused(false)                   // 重复恢复不减时间
  assert.equal(duel.elapsed(), 5000)
})

test('expiry fires exactly once and a re-attached host repaints immediately', () => {
  const clock = fakeClock(), first = stubHost(), late = stubHost(), expired = []
  const duel = createDuel({host: first, limitMs: 4000, clock, onExpire: () => expired.push(1)})
  duel.start()
  clock.advance(4500)
  assert.deepEqual(expired, [1])
  clock.advance(4500)
  assert.deepEqual(expired, [1], 'no double timeout')
  duel.attach(late)
  assert.deepEqual(late.style.writes.at(-1), ['--charge', '1.000'])
  assert.equal(late.dataset.phase, 'locked')
})

test('an external paused() predicate freezes the window too', () => {
  const clock = fakeClock()
  let modalOpen = false
  const duel = createDuel({host: stubHost(), limitMs: 10000, clock, paused: () => modalOpen})
  duel.start()
  clock.advance(2000)
  modalOpen = true                       // 孩子误点导航，确认框弹在战斗上方
  clock.advance(30000)
  assert.equal(duel.elapsed(), 2000, 'the modal must not eat the round')
  modalOpen = false
  clock.advance(1000)
  assert.equal(duel.elapsed(), 3000)
})

test('restarting a running duel leaves a single frame chain behind', () => {
  const clock = fakeClock(), phases = []
  const duel = createDuel({host: stubHost(), limitMs: 10000, clock, onPhase: p => phases.push(p)})
  duel.start()
  clock.advance(3000)
  duel.start()                           // HMR 或换回合忘了 stop 就重开
  assert.equal(duel.elapsed(), 0, 'the window restarts from zero')
  clock.advance(1000)
  assert.equal(clock.pending(), 1, 'the previous frame chain was cancelled')
  assert.equal(duel.elapsed(), 1000, 'only one chain is accumulating')
  assert.deepEqual(phases, ['winding', 'winding'])
})

test('a missing frame queue during background sleep does not consume thinking time',()=>{
  const clock=fakeClock(),duel=createDuel({host:stubHost(),limitMs:10000,clock})
  duel.start()
  clock.advance(1250)
  duel.setPaused(true)
  clock.suspendFrames(90000)
  duel.setPaused(false)
  clock.advance(250)
  assert.equal(duel.elapsed(),1500)
  clock.advance(8500)
  assert.equal(duel.phase(),'locked')
  assert.equal(clock.pending(),0)
})
