import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

// One language per process, because locale.js reads the flag at import time.
// The Chinese session is covered by diving.test.js / diveWords.test.js.
globalThis.location = {search: '?lang=en'}

const {locale} = await import('../src/locale.js')
const {translate} = await import('../src/i18n.js')
const {diveWords} = await import('../src/diveWords.js')
const {seaMenu, rarity} = await import('../src/diving.js')

const CJK = /[\u3000-\u303f\u3400-\u9fff\uff00-\uffef]/

// Every Chinese sentence the diving modules can put on screen or speak.
//
// A literal that is concatenated with "+" is only a fragment: "我的收获　" + total
// + " 只" is one sentence whose middle is a number, and a fragment has no
// English wording of its own because the island translates the assembled line.
// So the fragments are joined back into the sentence shapes they build, with a
// sample value standing in for each splice, and those shapes are what get
// checked. A sentence is then split at its tags, because the island translates
// a run of text rather than a string of HTML.
const MODULES = ['diveVisit', 'divePlay', 'diveGuide', 'diveWords', 'diveLines', 'diveReef', 'diving', 'diveScene']

// What a splice is replaced by. The rules key on numbers and on species names,
// so a count becomes 3 and a creature becomes the first one on the reef.
const SAMPLE_NUMBER = '3'
const SAMPLE_NAME = '小丑鱼'
const SAMPLE_WORD = 'clownfish'

// What a splice is replaced by. The rules key on numbers, on species names and
// on the English word the quiz is teaching, so the sample depends on what the
// splice reads: a creature's name, a quiz word, or a plain count.
function sampleFor(expression) {
  // A computed count — "(d.word+1)", "a.price" — is a number whatever it is
  // called; only a bare field is the thing itself.
  if (/\(/.test(expression)) return SAMPLE_NUMBER
  if (/\.name\b/.test(expression)) return SAMPLE_NAME
  if (/\.word\b/.test(expression)) return SAMPLE_WORD
  return SAMPLE_NUMBER
}

// A splice: the gap between two literals is one expression wrapped in "+", as
// in "'我的收获　'+total+' 只'". Parentheses are stripped before the gap is read,
// because a count can be computed in place ("+(3-d.hits)+"). Anything else means
// two widgets are being joined, which is not one sentence.
function spliceOf(gap) {
  let bare = gap
  for (let i = 0; i < 4 && /\([^()]*\)/.test(bare); i++) bare = bare.replace(/\([^()]*\)/g, '')
  bare = bare.trim()
  if (bare === '+') return 'join'
  if (/^\+[^+]*\+$/.test(bare)) return 'value'
  return null
}

// One line of source, turned into the sentences it renders. Literals separated
// by anything other than a splice are separate sentences; a splice at the head
// or the tail of a sentence is a value the sentence is built around, so a
// sample stands in there too.
function sentencesOf(line) {
  const found = new Set()
  const literals = [...line.matchAll(/'(?:[^'\\]|\\.)*'/g)]
    .map(m => ({value: m[0].slice(1, -1), start: m.index, end: m.index + m[0].length}))
  let sentence = null
  let previous = null
  const flush = () => {
    if (sentence == null) return
    for (const part of sentence.split(/<[^>]*>/)) {
      // The trailing space is kept: "已放入食材篮　共值 " only becomes a sentence
      // once the value after it is appended, and trimming it would hide that.
      let run = part
      // A run that opens with a dot is the tail of a name the line spliced in
      // before the string started ("…name+' · 连点收网'").
      const lead = run.length - run.trimStart().length
      if (/^[·，。]/.test(run.slice(lead))) run = SAMPLE_NAME + run
      // Only a run with a word in it is a sentence; a run of punctuation or a
      // lone spacer (" ＋ ", " / ") is a mark between two widgets.
      if (/[\u3400-\u9fff]/.test(run)) found.add(run)
    }
    sentence = null
  }
  for (const literal of literals) {
    const gap = previous ? line.slice(previous.end, literal.start) : null
    const splice = previous ? spliceOf(gap) : null
    if (splice === 'join' && sentence != null) {
      sentence += literal.value
    } else if (splice === 'value') {
      // A value in the middle, or one the sentence starts with: "· 连点收网"
      // is the tail of "小丑鱼 · 连点收网".
      sentence = (sentence ?? '') + sampleFor(gap) + literal.value
    } else if (previous && /^\s*\+\s*[^,;']*?:\s*$/.test(gap)) {
      // A value the sentence ends with, inside a ternary: "'已放入食材篮　共值 '
      // +coin(total):'下次再来探索吧！'". The literal is the branch that is taken
      // when there is a haul, so the count belongs at its end.
      sentence = (sentence ?? '') + sampleFor(gap)
      flush()
      sentence = literal.value
    } else {
      flush()
      sentence = literal.value
    }
    previous = literal
  }
  // A value the sentence ends with: "朗读 " + q.word, "已放入食材篮　共值 " +
  // coin(total). The tail is an expression up to the closing bracket, the comma
  // that ends the argument, or the ternary colon that starts the other branch.
  const tail = previous ? line.slice(previous.end) : ''
  const tailValue = /^\s*\+\s*([^,;:]*?)\s*[),;:]/.exec(tail)
  if (sentence != null && tailValue && !/'/.test(tailValue[1])) {
    sentence += sampleFor(tailValue[1])
  }
  flush()
  return [...found]
}

function diveSentences() {
  const found = new Set()
  for (const name of MODULES) {
    const text = fs.readFileSync(new URL('../src/' + name + '.js', import.meta.url), 'utf8')
    for (const line of text.split('\n')) {
      if (!CJK.test(line)) continue
      for (const sentence of sentencesOf(line)) found.add(sentence)
    }
  }
  return [...found]
}

test('the island is in English for this file', () => {
  assert.equal(locale, 'en')
})

test('every diving line has an English wording', () => {
  const missing = diveSentences().filter(line => translate(line) === line)
  assert.deepEqual(missing, [], 'untranslated: ' + missing.join(' | '))
})

test('no Chinese survives in the translated diving lines', () => {
  const left = diveSentences().map(line => translate(line)).filter(line => CJK.test(line))
  assert.deepEqual(left, [], 'Chinese left in: ' + left.join(' | '))
})

test('the word quiz teaches the English word, not the Chinese one', () => {
  // The quiz is the one place the Chinese is the answer key: a child hears the
  // English word and picks the picture, and the caption under each picture is
  // the word itself in the language being taught.
  for (const word of diveWords) {
    assert.match(word.word, /^[a-z]+$/)
    assert.equal(CJK.test(word.word), false, word.word)
    assert.equal(CJK.test(word.zh), true, word.zh)
  }
  assert.equal(diveWords.length, 150)
})

test('every sea creature and its dish is named in English', () => {
  for (const animal of seaMenu) {
    for (const name of [animal.name, animal.dishName]) {
      const english = translate(name)
      assert.notEqual(english, name, 'untranslated: ' + name)
      assert.equal(CJK.test(english), false, 'Chinese left in: ' + english)
    }
  }
  assert.equal(seaMenu.length, 10)
})

test('the four rarity labels are in English', () => {
  for (const label of rarity) {
    const english = translate(label)
    assert.notEqual(english, label, 'untranslated: ' + label)
    assert.equal(CJK.test(english), false)
  }
})