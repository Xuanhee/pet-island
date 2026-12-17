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

function spoken(n) {
  const digit = '零一二三四五六七八九'
  if (n < 10) return digit[n]
  if (n === 100) return '一百'
  const tens = Math.floor(n / 10)
  return (tens === 1 ? '' : digit[tens]) + '十' + (n % 10 ? digit[n % 10] : '')
}

export function readQuestion({a, b, op}) {
  return spoken(a) + (op === '+' ? '加上' : '减去') + spoken(b) + '，等于几？'
}
