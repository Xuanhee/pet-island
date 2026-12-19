// The word book is the part of the island that remembers what a child has
// touched. A word is filed the first time its owner is tapped, and from then on
// the book can replay it in either language, which is what makes the island
// teach without setting a lesson.
//
// It stores ids only, never text: the spelling of a word can be corrected or
// translated later without touching a save file.
import { bookIds, inBook, hasWord, wordText } from './lexicon.js'

// A save may carry a word book from an older build whose ids have since been
// renamed. Unknown ids are dropped on read rather than kept as blanks.
export function readBook(state) {
  const raw = state?.book
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return { ids: [], first: {} }
  const ids = Array.isArray(raw.ids) ? raw.ids.filter(id => hasWord(id)) : []
  const first = {}
  for (const id of ids) {
    const at = raw.first?.[id]
    first[id] = Number.isFinite(at) ? at : 0
  }
  return { ids, first }
}

// Filing a word is idempotent: touching the same shell twice must not move it
// to the front of the book or rewrite the date it was learned.
export function fileWord(book, id, now = Date.now()) {
  if (!hasWord(id)) return false
  if (book.ids.includes(id)) return false
  book.ids.push(id)
  book.first[id] = now
  return true
}

export function knowsWord(book, id) {
  return book.ids.includes(id)
}

export function bookSize(book) {
  return book.ids.length
}

// Newest first, so the book opens on what the child just discovered.
export function recentWords(book, limit = 12) {
  return book.ids.slice(-limit).reverse()
}

// A stable order for the full list: the order the lexicon declares, which groups
// catch beside catch and meal beside meal instead of scattering them by date.
// Only words the island can actually file are listed, so the book never opens
// on a card the child could not have found.
export function allWords(book) {
  const known = new Set(book.ids)
  return bookIds.filter(id => known.has(id))
}

// The count under the title. `total` is the number of words a child can reach
// by tapping, not the size of the lexicon: a denominator that never fills is a
// promise the island cannot keep, and it reads as a bug rather than a target.
export function progress(book) {
  const known = book.ids.filter(inBook).length
  return { known, total: bookIds.length }
}

// The label a button shows. Falls back to the id so a missing entry is visible
// in the UI instead of rendering an empty card.
export function label(id, lang) {
  return wordText(id, lang) || id
}