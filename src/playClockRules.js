// Pure rules for the remaining-play-time HUD. Kept free of DOM so the
// schedule can be covered by node --test.
//
// The wording follows the island's language, because these lines are written
// straight into the bubble rather than through the panel builder, so the DOM
// translation pass never sees them.
import {locale} from './locale.js'

export const CLOCK_NOTICE_MS = 3000
export const CLOCK_FINAL_MS = 10 * 1000

const ZH_MESSAGES = {
  1: '今天还剩不到 5 分钟',
  2: '今天还剩不到 3 分钟',
  3: '今天只剩最后 1 分钟'
}
const EN_MESSAGES = {
  1: 'Less than 5 minutes left today',
  2: 'Less than 3 minutes left today',
  3: 'Only 1 minute left today'
}
// Getters rather than a snapshot, because the island can switch language in
// place (locale is a live binding) and the next notice must follow it.
export const CLOCK_MESSAGES = {
  get 1() { return (locale === 'en' ? EN_MESSAGES : ZH_MESSAGES)[1] },
  get 2() { return (locale === 'en' ? EN_MESSAGES : ZH_MESSAGES)[2] },
  get 3() { return (locale === 'en' ? EN_MESSAGES : ZH_MESSAGES)[3] }
}

// The last-ten-second bubble counts down with the clock: 10s, 9s, ... 1s.
export function finalNotice(remainingMs) {
  const seconds = Math.min(10, Math.max(1, Math.ceil(remainingMs / 1000)))
  return locale === 'en' ? 'Break in ' + seconds + 's' : seconds + 's后进入休息'
}

// The chip's own label: "剩余 27:30" / "Left 27:30".
export function clockChipText(remainingMs) {
  return (locale === 'en' ? 'Left ' : '剩余 ') + clockLabel(remainingMs)
}

// The chip's accessible name, which also says what tapping it does.
export function clockChipLabel(remainingMs, canReadTime) {
  const text = clockLabel(remainingMs)
  if (locale === 'en') {
    return (canReadTime ? 'Read the time now, ' : '') + text + ' of play time left today'
  }
  return (canReadTime ? '朗读现在的时间，' : '') + '今天剩余游玩时间 ' + text
}

// The two button titles on the widget. They are written into the markup before
// the widget is appended to <body>, so the DOM translation pass never sees them.
export const CLOCK_UI = {
  get readTime() { return locale === 'en' ? 'Read the time now' : '朗读现在的时间' },
  get addTime() { return locale === 'en' ? 'Trade starlight for play time' : '用星光兑换游玩时间' }
}

// Stages get more urgent as the remaining time shrinks:
// 0: more than 5 minutes, 1: <= 5 min, 2: <= 3 min, 3: <= 1 min, 4: <= 10 s.
export function playClockStage(remainingMs) {
  if (remainingMs <= CLOCK_FINAL_MS) return 4
  if (remainingMs <= 60 * 1000) return 3
  if (remainingMs <= 3 * 60 * 1000) return 2
  if (remainingMs <= 5 * 60 * 1000) return 1
  return 0
}

// mm:ss, rounded up so "10 s" really covers the last ten seconds. Minutes can
// exceed 59 (the daily limit goes up to 120), e.g. "120:00".
export function clockLabel(remainingMs) {
  const total = Math.max(0, Math.ceil(remainingMs / 1000))
  const minutes = Math.floor(total / 60)
  const seconds = total % 60
  return String(minutes).padStart(2, '0') + ':' + String(seconds).padStart(2, '0')
}
