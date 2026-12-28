import test from 'node:test'
import assert from 'node:assert/strict'

// One language per process, because locale.js reads the flag at import time.
// The Chinese session is covered by clock.test.js / playClock.test.js.
globalThis.location = {search: '?lang=en'}

const {locale} = await import('../src/locale.js')
const {clockText} = await import('../src/clock.js')
const {CLOCK_MESSAGES, CLOCK_UI, clockChipLabel, clockChipText, finalNotice} = await import('../src/playClockRules.js')

const CJK = /[\u3400-\u9fff]/

test('the clock speaks English when the island is in English', () => {
  assert.equal(locale, 'en')
  assert.equal(clockText(new Date(2026, 11, 15, 9, 0, 0)), "It is nine o'clock in the morning.")
  assert.equal(clockText(new Date(2026, 11, 15, 9, 5, 0)), 'It is nine oh five in the morning.')
  assert.equal(clockText(new Date(2026, 11, 15, 15, 25, 0)), 'It is three twenty-five in the afternoon.')
  assert.equal(clockText(new Date(2026, 11, 15, 0, 30, 0)), 'It is twelve thirty at night.')
  assert.equal(clockText(new Date(2026, 11, 15, 19, 45, 0)), 'It is seven forty-five in the evening.')
})

test('no Chinese survives in the English clock wording', () => {
  for (const hour of [0, 6, 11, 12, 13, 17, 18, 23]) {
    for (const minute of [0, 7, 15, 40]) {
      const line = clockText(new Date(2026, 11, 15, hour, minute, 0))
      assert.equal(CJK.test(line), false, 'Chinese left in: ' + line)
    }
  }
})

test('the countdown notices are in English too', () => {
  assert.equal(CLOCK_MESSAGES[1], 'Less than 5 minutes left today')
  assert.equal(CLOCK_MESSAGES[2], 'Less than 3 minutes left today')
  assert.equal(CLOCK_MESSAGES[3], 'Only 1 minute left today')
  for (const stage of [1, 2, 3]) assert.equal(CJK.test(CLOCK_MESSAGES[stage]), false)
  assert.equal(finalNotice(10000), 'Break in 10s')
  assert.equal(finalNotice(1000), 'Break in 1s')
  assert.equal(CJK.test(finalNotice(5000)), false)
})

test('the chip text and its accessible name are in English', () => {
  assert.equal(clockChipText(27 * 60000 + 30000), 'Left 27:30')
  assert.equal(clockChipLabel(27 * 60000 + 30000, true), 'Read the time now, 27:30 of play time left today')
  assert.equal(clockChipLabel(27 * 60000 + 30000, false), '27:30 of play time left today')
  assert.equal(CJK.test(clockChipText(60000)), false)
  assert.equal(CJK.test(clockChipLabel(60000, true)), false)
})

test('the widget button titles are in English', () => {
  assert.equal(CLOCK_UI.readTime, 'Read the time now')
  assert.equal(CLOCK_UI.addTime, 'Trade starlight for play time')
  assert.equal(CJK.test(CLOCK_UI.readTime), false)
  assert.equal(CJK.test(CLOCK_UI.addTime), false)
})