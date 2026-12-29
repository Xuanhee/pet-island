// The plaza balloon clown's seven balloons: releases are free, and the bunch
// refills the moment the last balloon flies. Pure data and functions: no
// three.js, no DOM, safe to unit test in node.

// Fixed order: 赤 橙 黄 绿 青 蓝 紫.
export const BALLOONS = [
  { key: 'red', name: '红色', color: 0xff5649, css: '#ff5649' },
  { key: 'orange', name: '橙色', color: 0xff9a3c, css: '#ff9a3c' },
  { key: 'yellow', name: '黄色', color: 0xffd23f, css: '#ffd23f' },
  { key: 'green', name: '绿色', color: 0x54c353, css: '#54c353' },
  { key: 'cyan', name: '青色', color: 0x41dfc4, css: '#41dfc4' },
  { key: 'blue', name: '蓝色', color: 0x368cd6, css: '#368cd6' },
  { key: 'purple', name: '紫色', color: 0xa58cea, css: '#a58cea' }
]

export function balloonByKey(key) {
  return BALLOONS.find(b => b.key === key) || null
}

// Same unpadded Y-M-D shape as game.js today(), so a save rolls over with the calendar.
export function todayKey(now = new Date(Date.now())) {
  return [now.getFullYear(), now.getMonth() + 1, now.getDate()].join('-')
}

export function newBalloonState(date = '') {
  return { date, released: [] }
}

function realDate(text) {
  if (typeof text !== 'string') return false
  const m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(text)
  if (!m) return false
  const y = Number(m[1]), mo = Number(m[2]), d = Number(m[3])
  const probe = new Date(y, mo - 1, d)
  return probe.getFullYear() === y && probe.getMonth() === mo - 1 && probe.getDate() === d
}

export function normalizeBalloon(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return newBalloonState()
  const date = realDate(raw.date) ? raw.date : ''
  const released = []
  if (Array.isArray(raw.released)) {
    for (const key of raw.released) {
      if (balloonByKey(key) && !released.includes(key)) released.push(key)
    }
  }
  return { date, released }
}

export function syncBalloons(s, day = todayKey()) {
  const cur = s.balloons
  if (!cur || typeof cur !== 'object' || Array.isArray(cur) || cur.date !== day) {
    s.balloons = { date: day, released: [] }
  } else if (!Array.isArray(cur.released) || cur.released.length >= BALLOONS.length ||
    cur.released.some((key, i) => !balloonByKey(key) || cur.released.indexOf(key) !== i)) {
    const {released} = normalizeBalloon(cur)
    cur.released = released.length === BALLOONS.length ? [] : released
  }
  return s.balloons
}

export function remainingBalloons(s, day = todayKey()) {
  const { released } = syncBalloons(s, day)
  return BALLOONS.map(b => b.key).filter(k => !released.includes(k))
}

export function releaseBalloon(s, key, day = todayKey()) {
  if (!balloonByKey(key)) return { ok: false, reason: 'color' }
  const state = syncBalloons(s, day)
  if (state.released.includes(key)) return { ok: false, reason: 'gone' }
  state.released.push(key)
  const left = BALLOONS.length - state.released.length
  // Releasing the last balloon refills the whole bunch on the spot.
  if (left === 0) s.balloons = newBalloonState(day)
  return { ok: true, key, left }
}

// Sleeping until morning starts a fresh clown day: all seven balloons come back,
// even when the island's light cycle shifts inside the same calendar day.
export function resetBalloonDay(s, day = todayKey()) {
  s.balloons = newBalloonState(day)
  return s.balloons
}
