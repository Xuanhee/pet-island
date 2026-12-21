// Pick the two parts first. Their sum is the largest number in either
// addition or subtraction, so every exercise stays within the selected range.
function parts(limit, pick) {
  const roll = pick(1, 100)
  if (roll <= 4) return [pick(1, limit), 0]
  if (limit >= 50) {
    // Mix whole tens, a two-digit number and a small number, two larger
    // numbers, and a few familiar exercises from the level below.
    if (roll <= 20) {
      const tens = pick(1, limit / 10 - 1)
      return [10 * tens, 10 * pick(1, limit / 10 - tens)]
    }
    if (roll <= 60) {
      const units = pick(1, 9)
      return [pick(11, limit - units), units]
    }
    if (roll <= 90) {
      const total = pick(22, limit)
      const first = pick(10, total - 10)
      return [first, total - first]
    }
    return parts(20, pick)
  }
  // Within 20, mix small facts, bridging ten, and a teen plus a small number.
  if (limit === 20 && roll > 60) {
    const total = pick(11, 18)
    const first = pick(total - 9, 9)
    return [first, total - first]
  }
  if (limit === 20 && roll > 27) {
    const first = pick(10, 19)
    return [first, pick(1, 20 - first)]
  }
  const total = pick(2, 10)
  const first = pick(1, total - 1)
  return [first, total - first]
}

function choices(answer, limit, pick) {
  // Make both distractors plausible, including carrying/borrowing mistakes.
  const offsets = limit >= 20 && pick(1, 3) === 1 ? [10, -10] : [2, -2, 3, -3]
  const nearby = steps => {
    const possible = steps.map(d => answer + d).filter(n => n >= 0 && n <= limit)
    return possible[pick(0, possible.length - 1)]
  }
  const options = [answer, nearby([1, -1]), nearby(offsets)]
  for (let i = options.length - 1; i > 0; i--) {
    const j = pick(0, i)
    const tmp = options[i]
    options[i] = options[j]
    options[j] = tmp
  }
  return options
}

export function nextQuestion(level = '50', previous = null, rng = Math.random) {
  const limit = level === 'plus' || level === '10' ? 10 : level === '20' ? 20 : level === '100' ? 100 : 50
  const pick = (low, high) => Math.min(high, low + Math.floor(rng() * (high - low + 1)))
  const op = level === 'plus' || pick(0, 1) === 0 ? '+' : '-'
  let [first, b] = parts(limit, pick)
  if (pick(0, 1) && (op === '+' || first <= 20 || b === 0)) [first, b] = [b, first]

  const sameOrder = previous && previous.b === b && (op === '+' ? previous.a === first : previous.a === first + b)
  const reversed = previous && op === '+' && previous.a === b && previous.b === first
  if (previous?.op === op && (sameOrder || reversed)) {
    // Vary the total instead of retrying indefinitely with a fixed random source.
    if (first + b < limit) first++
    else if (first > 0) first--
    else b--
  }
  const a = op === '+' ? first : first + b
  const answer = op === '+' ? first + b : first
  return {a, b, op, answer, options: choices(answer, limit, pick)}
}

const zhDigit = '零一二三四五六七八九'
function spokenZh(n) {
  if (n < 10) return zhDigit[n]
  if (n === 100) return '一百'
  const tens = Math.floor(n / 10)
  return (tens === 1 ? '' : zhDigit[tens]) + '十' + (n % 10 ? zhDigit[n % 10] : '')
}

// English counts in words up to one hundred, which is the widest level here.
// "twenty-one" keeps the hyphen a reader pauses on, so a child hears two words
// rather than a run-together number.
const enOnes = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten',
  'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen']
const enTens = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety']
function spokenEn(n) {
  if (n < 20) return enOnes[n]
  if (n === 100) return 'one hundred'
  const tens = Math.floor(n / 10), rest = n % 10
  return enTens[tens] + (rest ? '-' + enOnes[rest] : '')
}

export function spoken(n, lang = 'zh-CN') {
  return lang === 'en' ? spokenEn(n) : spokenZh(n)
}

// The question is written in the language that will read it, never translated
// word by word: English puts the operator between the numbers as a word and
// asks "equals what", Chinese asks "等于几". "How much" was wrong here because
// it asks for a quantity of something, not for the result of a sum.
export function readQuestion({a, b, op}, lang = 'zh-CN') {
  if (lang === 'en') {
    return spokenEn(a) + (op === '+' ? ' plus ' : ' minus ') + spokenEn(b) + ', equals what?'
  }
  return spokenZh(a) + (op === '+' ? '加上' : '减去') + spokenZh(b) + '，等于几？'
}
