import test from 'node:test'
import assert from 'node:assert/strict'
import {wordIds, wordSay, wordText, hasWord, article} from '../src/lexicon.js'
import {phrase, pluralize} from '../src/phrases.js'
import {readBook, fileWord, knowsWord, allWords, progress} from '../src/wordbook.js'
import {wordMeaning} from '../src/touchWord.js'
import {newGame, validate} from '../src/game.js'

test('every word carries both languages, because a tap reads both', () => {
  assert.ok(wordIds.length >= 70)
  for (const id of wordIds) {
    const own = wordText(id, 'zh-CN')
    const taught = wordText(id, 'en')
    assert.ok(own && own.trim(), id + ' needs a Chinese name')
    assert.ok(taught && taught.trim(), id + ' needs an English name')
    // What is spoken carries the article even where the spelling does not, so
    // the count frame can say "two clams" without re-deriving the noun.
    assert.ok(wordSay(id, 'en').trim(), id + ' needs an English spoken form')
  }
})

test('an article is only added where the spoken form has none', () => {
  // Every English noun in the lexicon already carries its article, so the
  // helper returns nothing rather than stacking "a a clam".
  assert.equal(article('clam', 'en'), '')
  assert.equal(article('apple', 'en'), '')
  assert.equal(article('octopus', 'en'), '')
  // A dish is named without one, so a frame has to supply it.
  assert.equal(article('soup', 'en'), 'a')
  // Chinese has no article at all, whatever the word.
  assert.equal(article('clam', 'zh-CN'), '')
})

test('an unknown id is absent rather than silently invented', () => {
  assert.equal(hasWord('dragon'), false)
  assert.equal(hasWord('clam'), true)
  assert.equal(wordSay('dragon', 'en'), '')
  assert.equal(wordText('dragon', 'zh-CN'), '')
})

test('counting fills the measure word in Chinese and the plural in English', () => {
  assert.match(phrase('count', {id: 'clam', n: 1}, 'zh-CN'), /一只蛤蜊/)
  assert.match(phrase('count', {id: 'clam', n: 3}, 'zh-CN'), /三只蛤蜊/)
  assert.match(phrase('count', {id: 'clam', n: 2}, 'en'), /two clams/)
  assert.match(phrase('count', {id: 'clam', n: 1}, 'en'), /one clam/)
  // Two is the only place Mandarin changes the number word.
  assert.match(phrase('count', {id: 'fish', n: 2}, 'zh-CN'), /两条小鱼/)
  assert.match(phrase('count', {id: 'fish', n: 2}, 'en'), /two fish/)
})

test('a count never repeats the measure word the lexicon already said', () => {
  // The lexicon's spoken form is "一只蛤蜊"; the frame must not add a second 只.
  const said = phrase('count', {id: 'clam', n: 3}, 'zh-CN')
  assert.equal((said.match(/只/g) || []).length, 1)
})

test('English plurals handle the irregular and the measured', () => {
  assert.equal(pluralize('a fish'), 'fish')
  assert.equal(pluralize('a berry'), 'berries')
  assert.equal(pluralize('a duck'), 'ducks')
  assert.equal(pluralize('an ear of corn'), 'ears of corn')
  assert.equal(pluralize('a box'), 'boxes')
})

test('a sentence frame is built per language rather than translated', () => {
  assert.match(phrase('isA', {id: 'clam'}, 'en'), /clam/)
  assert.match(phrase('isA', {id: 'clam'}, 'zh-CN'), /蛤蜊/)
  // The Chinese frame must not smuggle an English article into the line.
  assert.doesNotMatch(phrase('isA', {id: 'clam'}, 'zh-CN'), /\ba\b/)
})

test('filing a word happens once and the first time is remembered', () => {
  const book = {ids: [], first: {}}
  assert.equal(fileWord(book, 'clam', 1000), true)
  assert.equal(fileWord(book, 'clam', 2000), false)
  assert.deepEqual(book.ids, ['clam'])
  assert.equal(book.first.clam, 1000)
  assert.equal(knowsWord(book, 'clam'), true)
  assert.equal(knowsWord(book, 'crab'), false)
  // An unknown id is refused rather than stored, so a typo cannot reach the book.
  assert.equal(fileWord(book, 'dragon', 3000), false)
  assert.equal(book.ids.includes('dragon'), false)
})

test('the book is read in lexicon order, not tap order', () => {
  const book = {ids: ['crab', 'clam'], first: {crab: 1, clam: 2}}
  const ordered = allWords(book)
  assert.deepEqual(ordered, wordIds.filter(id => id === 'clam' || id === 'crab'))
  assert.equal(ordered[0], 'clam')
  assert.deepEqual(progress(book), {known: 2, total: wordIds.length})
})

test('a save without a book loads, and a damaged book is repaired', () => {
  const legacy = JSON.parse(JSON.stringify(newGame()))
  delete legacy.book
  assert.deepEqual(validate(legacy).book, {ids: [], first: {}})

  const dirty = JSON.parse(JSON.stringify(newGame()))
  dirty.book = {ids: ['clam', 'clam', 'dragon', 7, 'crab'], first: {clam: 5, crab: 'x'}}
  const fixed = validate(dirty).book
  assert.deepEqual(fixed.ids, ['clam', 'crab'])
  assert.equal(fixed.first.clam, 5)
  assert.equal(fixed.first.crab, 0)

  const wrong = JSON.parse(JSON.stringify(newGame()))
  wrong.book = ['clam']
  assert.deepEqual(validate(wrong).book, {ids: [], first: {}})
})

test('reading a book is safe before anything has been filed', () => {
  assert.deepEqual(readBook(undefined), {ids: [], first: {}})
  assert.deepEqual(readBook({}), {ids: [], first: {}})
  assert.deepEqual(readBook({book: {ids: ['dragon'], first: {}}}), {ids: [], first: {}})
})
test('a word card shows the study spelling above the island meaning', () => {
  // The book is read in the island's language by default, so there is nothing
  // to gloss and the card stays a single line.
  assert.equal(wordMeaning('clam', 'zh-CN', 'zh-CN'), '')
  // An English study mode files "clam" and glosses it with 蛤蜊, which is the
  // whole point of a bilingual book: the child sees both halves of the word.
  assert.equal(wordMeaning('clam', 'en', 'zh-CN'), '蛤蜊')
  // An unknown word has nothing to say in either column.
  assert.equal(wordMeaning('dragon', 'en', 'zh-CN'), '')
})
