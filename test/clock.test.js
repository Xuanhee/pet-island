import test from 'node:test'
import assert from 'node:assert/strict'
import {clockLabel,clockText,clockHandAngles,clockMarkup} from '../src/clock.js'

test('clock label uses zero-padded 24-hour time', () => {
  assert.equal(clockLabel(new Date(2026,11,15,9,5,7)),'09:05:07')
  assert.equal(clockLabel(new Date(2026,11,15,23,59,59)),'23:59:59')
})

test('clock text reads the current hour and minute in natural Chinese', () => {
  assert.equal(clockText(new Date(2026,11,15,9,0,0)),'现在是上午九点整。')
  assert.equal(clockText(new Date(2026,11,15,9,5,0)),'现在是上午九点零五分。')
  assert.equal(clockText(new Date(2026,11,15,15,25,0)),'现在是下午三点二十五分。')
  assert.equal(clockText(new Date(2026,11,15,0,30,0)),'现在是凌晨十二点三十分。')
})

test('cartoon clock hands follow real time continuously', () => {
  const noon=clockHandAngles(new Date(2026,11,15,12,0,0))
  assert.equal(noon.hour,0)
  assert.equal(noon.minute,0)
  // 分针每分钟 6 度，时针每分钟 0.5 度；带上秒数保证随时间平滑变化。
  const past=clockHandAngles(new Date(2026,11,15,12,10,30))
  assert.equal(past.minute,63)
  assert.equal(past.hour,5.25)
  const night=clockHandAngles(new Date(2026,11,15,23,30,0))
  assert.equal(night.hour,345)
  assert.equal(night.minute,180)
})

test('cartoon clock markup renders a dial with both moving hands and no digital time', () => {
  const markup=clockMarkup(new Date(2026,11,15,12,0,0))
  assert.match(markup,/class="clock-svg"/)
  assert.match(markup,/data-clock-hour/)
  assert.match(markup,/data-clock-minute/)
  assert.match(markup,/rotate\(0\.00 50 50\)/)
  assert.doesNotMatch(markup,/12:00|data-clock-time/)
  const other=clockMarkup(new Date(2026,11,15,12,15,0))
  assert.notEqual(markup,other)
})
