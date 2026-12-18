// Touch-to-hear. One tap on a thing names it, and the first naming files the
// word into the word book. This is the whole of the island's language lesson:
// nothing is drilled, nothing is scored, and the child never opens a "lesson".
//
// The module owns three decisions that must not be scattered through scenes:
//   what to say   the word in the study language, then in the island's own
//                 language when the two differ, so a Chinese island teaching
//                 English says "a clam" and then "蛤蜊".
//   what to file  the id, once. Filing is what makes the book grow, so it must
//                 happen on the same tap that speaks, not on a separate visit.
//   what to draw  the trailing chip that shows the English spelling, which is
//                 the only written English in the game and is deliberately
//                 small: the sound leads, the spelling follows.
import { wordSay, wordText, hasWord } from './lexicon.js'
import { phrase } from './phrases.js'
import { fileWord, knowsWord, readBook } from './wordbook.js'
import { locale, study } from './locale.js'
import { speakSeq } from './sound.js'

// Study and island language are separate so a Chinese island can teach English.
// When they match, the tap says the word once: repeating "蛤蜊。蛤蜊。" is noise.
function both(text, studyText) {
  if (!text) return studyText ? [{ text: studyText, lang: study }] : []
  if (!studyText || studyText === text) return [{ text, lang: study }]
  return [{ text: studyText, lang: study }, { text, lang: locale }]
}

// The line a tap produces, as segments the speaker can read in order. Kept
// separate from speaking so a test can assert the wording without a device.
export function wordSegments(id, { sentence = false } = {}) {
  if (!hasWord(id)) return []
  const said = wordSay(id, study)
  const own = wordSay(id, locale)
  if (sentence) {
    // Inside a sentence the word is the same, so the frame is filled per
    // language rather than translated: "这是 a clam。" would be wrong twice.
    const framed = phrase('isA', { id }, study === 'en' ? 'en' : 'zh-CN')
    const framedOwn = phrase('isA', { id }, locale === 'en' ? 'en' : 'zh-CN')
    return both(framedOwn, framed)
  }
  return both(own, said)
}

// Speak a tap and file the word. Returns true when the word was new, so a
// caller can play the "new word" chime without asking the book twice.
//
// `firstOnly` is for things met in passing: a landmark, a crop, a tree. The
// island should name a thing the first time a child touches it and then stay
// quiet, because a place you walk past ten times must not narrate itself ten
// times. Objects opened on purpose (an ingredient card, a gem in the cabinet)
// leave it off and speak on every tap.
export function touchWord(state, id, options = {}) {
  if (!hasWord(id)) return false
  // A save loaded from an older build may not carry a book yet, so the shape is
  // created here rather than assumed. Writing back through the same object
  // keeps the save format unchanged: the book lives at state.book and validate()
  // repairs it on the next load.
  if (!state.book || typeof state.book !== 'object' || Array.isArray(state.book)) {
    state.book = { ids: [], first: {} }
  }
  const book = readBook(state)
  const fresh = fileWord(book, id)
  state.book.ids = book.ids
  state.book.first = book.first
  if (options.firstOnly && !fresh) return false
  const segments = wordSegments(id, options)
  if (segments.length) speakSeq(segments)
  return fresh
}

// The same, but only the word and never the sentence: used by the word book,
// where the child has asked to hear one word rather than open a page.
export function sayWord(id) {
  const segments = wordSegments(id)
  if (segments.length) speakSeq(segments)
  return segments.length > 0
}

export function knows(state, id) {
  return knowsWord(readBook(state), id)
}

// The gloss under a word-book card. The card's title is already the study
// spelling, so this is the island's own name for the same thing: a child who
// reads "clam" also sees 蛤蜊 and knows what was filed. When the two languages
// match there is nothing to gloss, so the card stays one line.
//
// The languages are parameters so a caller (or a test) can ask about a pair
// other than the one this session happens to be running in.
export function wordMeaning(id, studyLang = study, ownLang = locale) {
  const own = wordText(id, ownLang)
  const shown = wordText(id, studyLang)
  if (!own || own === shown) return ''
  return own
}

// Counting a pile, which is where the two languages part company. The frame
// carries the grammar; the lexicon carries the measure word or the plural.
export function countSegments(id, n) {
  if (!hasWord(id)) return []
  const own = phrase('count', { id, n }, locale === 'en' ? 'en' : 'zh-CN')
  const taught = phrase('count', { id, n }, study === 'en' ? 'en' : 'zh-CN')
  return both(own, taught)
}

export function sayCount(id, n) {
  const segments = countSegments(id, n)
  if (segments.length) speakSeq(segments)
  return segments.length > 0
}