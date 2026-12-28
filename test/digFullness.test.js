import test from 'node:test'
import assert from 'node:assert/strict'
import {
  newGame, validate, digClam, digCheck, digRefusal, digFullness, clamGoal, clamLeft, holes
} from '../src/game.js'

const reload = s => validate(JSON.parse(JSON.stringify(s)))
const first = () => 0
const noRoll = () => assert.fail('Only the last shovel stroke can roll for a find')

function digPit(s, rng = first) {
  const { target, taps, needed } = s.sand
  for (let n = taps + 1; n < needed; n++) {
    assert.deepEqual(digClam(s, target, noRoll), { kind: 'digging' })
  }
  return digClam(s, target, rng)
}

test('the digging line is twenty points and both sides of it are exact', () => {
  assert.equal(digFullness, 20)
  for (const [fullness, reason] of [[0, 'empty'], [1, 'low'], [19, 'low'], [20, ''], [80, ''], [100, '']]) {
    const check = digCheck({ fullness })
    assert.equal(check.reason, reason, 'fullness ' + fullness)
    assert.equal(check.ok, reason === '')
    assert.equal(check.need, digFullness)
  }
  // A missing or unusable value counts as no fullness at all, never as enough.
  for (const bad of [undefined, null, NaN, -5]) {
    assert.equal(digCheck({ fullness: bad }).reason, 'empty')
    assert.equal(digCheck({ fullness: bad }).ok, false)
  }
})

test('no fullness and not enough fullness are refused with different words', () => {
  const empty = digRefusal({ name: '小狗', fullness: 0 })
  const low = digRefusal({ name: '小狗', fullness: 12 })
  assert.equal(empty.reason, 'empty')
  assert.equal(low.reason, 'low')
  assert.notEqual(empty.title, low.title)
  assert.notEqual(empty.voice, low.voice)
  // The child hears the actual shortfall, not a generic "can't dig".
  assert.ok(low.voice.includes('12') && low.voice.includes('20'))
  assert.ok(empty.voice.includes('小狗') && low.voice.includes('小狗'))
  assert.equal(empty.icon, 'satiety')
  assert.equal(low.icon, 'satiety')
  // A fed partner has nothing to explain.
  assert.equal(digRefusal({ name: '小狗', fullness: 20 }), null)
  assert.equal(digRefusal({ name: '小狗', fullness: 100 }), null)
})

test('a starving partner cannot start a round and nothing is spent', () => {
  for (const fullness of [0, 1, 19]) {
    const s = newGame()
    s.friends.dog.fullness = fullness
    const before = structuredClone(s)
    for (const id of [s.sand.target, 0, 1, holes - 1]) {
      assert.equal(digClam(s, id, noRoll), null, 'fullness ' + fullness + ', hole ' + id)
    }
    assert.deepEqual(s, before)
    assert.equal(clamLeft(s), 15)
  }
})

test('a fed partner digs normally, and the gate survives a reload', () => {
  const s = newGame()
  s.friends.dog.fullness = digFullness
  assert.deepEqual(digPit(s, first), { kind: 'found', item: 'clam' })
  assert.equal(s.sand.open.length, 1)
  assert.equal(reload(s).sand.open.length, 1)
  // Reloading does not hand a starving save a free round either.
  s.friends.dog.fullness = 0
  const restored = reload(s)
  assert.equal(digCheck(restored.friends[restored.active]).ok, false)
})

test('a round already under way is never cut off halfway', () => {
  const s = newGame()
  s.friends.dog.fullness = digFullness
  const target = s.sand.target
  assert.deepEqual(digClam(s, target, noRoll), { kind: 'digging' })
  // The clock ticks the partner below the line mid-pit.
  s.friends.dog.fullness = 3
  for (let n = s.sand.taps; n < s.sand.needed; n++) {
    const result = digClam(s, target, first)
    assert.notEqual(result, null)
  }
  assert.equal(s.sand.open.length, 1)
  // The rest of the same round is still playable: one round is the unit the
  // gate guards, so a child who already started is never stranded mid-way.
  for (let n = 1; n < clamGoal; n++) digPit(s, first)
  assert.equal(s.sandDay.count, 1)
  assert.equal(s.bag.shell, 1)
  // The next round is a fresh start, so the gate applies again.
  s.friends.dog.fullness = 3
  const before = structuredClone(s)
  assert.equal(digClam(s, s.sand.target, noRoll), null)
  assert.deepEqual(s, before)
})

test('a full round can be finished and the result still pays out', () => {
  const s = newGame()
  s.friends.dog.fullness = digFullness
  for (let n = 0; n < clamGoal; n++) digPit(s, first)
  assert.equal(s.sandDay.count, 1)
  assert.equal(s.bag.shell, 1)
  assert.equal(clamLeft(s), 14)
})