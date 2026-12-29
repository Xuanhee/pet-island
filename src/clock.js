// 顶部卡通时钟：SVG 表盘配时针 / 分针，指针随设备真实时间转动。
// 点击后朗读当前时分（不读秒）。中文按"上午九点零五分"的口语读，
// 英文按"It is nine oh five in the morning."读，两边都不用数字缩写，
// 因为孩子听到的是话，不是电子表。
import {locale} from './locale.js'
const digits = '零一二三四五六七八九'
const spoken = n => {
  if (n < 10) return digits[n]
  if (n === 10) return '十'
  if (n < 20) return '十' + digits[n % 10]
  const tens = Math.floor(n / 10)
  return digits[tens] + '十' + (n % 10 ? digits[n % 10] : '')
}
const period = hour => hour < 6 ? '凌晨' : hour < 12 ? '上午' : hour < 13 ? '中午' : hour < 18 ? '下午' : '晚上'

// 英文口语：0-19 单独成词，整十与复合数按连字符拼，分钟不足十分读 "oh five"。
const EN_ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine',
  'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen']
const EN_TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty']
const enNumber = n => n < 20 ? EN_ONES[n] : EN_TENS[Math.floor(n / 10)] + (n % 10 ? '-' + EN_ONES[n % 10] : '')
const enPeriod = hour => hour < 6 ? 'at night' : hour < 12 ? 'in the morning' : hour < 13 ? 'at noon' : hour < 18 ? 'in the afternoon' : 'in the evening'

function enClockText(date) {
  const hour = date.getHours(), minute = date.getMinutes()
  const h = hour % 12 || 12
  // 整点说 "nine o'clock"；不足十分说 "nine oh five"；其余 "nine twenty-five"。
  const tail = minute === 0 ? " o'clock" : minute < 10 ? ' oh ' + EN_ONES[minute] : ' ' + enNumber(minute)
  return 'It is ' + enNumber(h) + tail + ' ' + enPeriod(hour) + '.'
}

// 保留文本格式用于无障碍与测试；界面本身只显示指针表盘。
export function clockLabel(date = new Date()) {
  const pad = n => String(n).padStart(2, '0')
  return pad(date.getHours()) + ':' + pad(date.getMinutes()) + ':' + pad(date.getSeconds())
}

export function clockText(date = new Date()) {
  if (locale === 'en') return enClockText(date)
  const hour = date.getHours(), minute = date.getMinutes()
  const h = hour % 12 || 12
  const minutes = minute === 0 ? '整' : minute < 10 ? '零' + digits[minute] + '分' : spoken(minute) + '分'
  return '现在是' + period(hour) + spoken(h) + '点' + minutes + '。'
}

// 指针角度（度）：0 度指向正上方。分针带上秒、时针带上分，保证随时间连续变化。
export function clockHandAngles(date = new Date()) {
  const seconds = date.getSeconds() + date.getMilliseconds() / 1000
  const minutes = date.getMinutes() + seconds / 60
  const hours = (date.getHours() % 12) + minutes / 60
  return {hour: hours * 30, minute: minutes * 6}
}

const ticks = Array.from({length: 12}, (_, i) => {
  const a = i * Math.PI / 6
  const x1 = 50 + Math.sin(a) * 35, y1 = 50 - Math.cos(a) * 35
  const x2 = 50 + Math.sin(a) * 39, y2 = 50 - Math.cos(a) * 39
  return '<line x1="' + x1.toFixed(1) + '" y1="' + y1.toFixed(1) + '" x2="' + x2.toFixed(1) +
    '" y2="' + y2.toFixed(1) + '" stroke="#d9a441" stroke-width="' + (i % 3 === 0 ? 2.6 : 1.4) + '" stroke-linecap="round"/>'
}).join('')

// 完整表盘。指针组带 data 属性，由 playClock.js 每秒 更新 transform。
export function clockMarkup(date = new Date()) {
  const {hour, minute} = clockHandAngles(date)
  return '<svg class="clock-svg" viewBox="0 0 100 100" aria-hidden="true">' +
    '<defs><radialGradient id="pawClockFace" cx="35%" cy="28%" r="78%">' +
      '<stop offset="0" stop-color="#fffef8"/><stop offset="1" stop-color="#ffe9a8"/>' +
    '</radialGradient></defs>' +
    '<circle class="clock-body" cx="50" cy="50" r="47"/>' +
    '<circle class="clock-plate" cx="50" cy="50" r="42"/>' +
    ticks +
    '<text class="clock-num" x="50" y="22">12</text>' +
    '<text class="clock-num" x="78" y="50">3</text>' +
    '<text class="clock-num" x="50" y="78">6</text>' +
    '<text class="clock-num" x="22" y="50">9</text>' +
    '<g data-clock-hour transform="rotate(' + hour.toFixed(2) + ' 50 50)">' +
      '<line class="clock-hour" x1="50" y1="55" x2="50" y2="31"/>' +
    '</g>' +
    '<g data-clock-minute transform="rotate(' + minute.toFixed(2) + ' 50 50)">' +
      '<line class="clock-minute" x1="50" y1="57" x2="50" y2="17"/>' +
    '</g>' +
    '<circle class="clock-pin" cx="50" cy="50" r="4.2"/>' +
  '</svg>'
}
