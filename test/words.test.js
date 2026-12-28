import test from 'node:test'
import assert from 'node:assert/strict'
import {wordIds, wordSay, wordText, hasWord, article, inBook, wordKind} from '../src/lexicon.js'
import {phrase, pluralize} from '../src/phrases.js'
import {readBook, fileWord, knowsWord, allWords, progress} from '../src/wordbook.js'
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
  assert.equal(progress(book).known, 2)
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
test('the book counts only the words a child can reach', () => {
  // The lexicon also names dishes, buildings and actions that are spoken in a
  // sentence but never tapped, so its size is not the size of the book. A
  // denominator taken from every entry would promise a total nobody can fill.
  const book = {ids: [], first: {}}
  const empty = progress(book)
  assert.ok(empty.total > 0)
  assert.ok(empty.total < wordIds.length)
  // Everything counted must be a word that touching actually files.
  const reachable = wordIds.filter(id => inBook(id))
  assert.equal(empty.total, reachable.length)
  // A word outside the book is not listed and does not count as known, even if
  // an older save carries it, so the two numbers always agree with the cards.
  const withStray = {ids: ['clam', 'carrot'], first: {}}
  assert.equal(progress(withStray).known, 1)
  assert.deepEqual(allWords(withStray), ['clam'])
})

test('every word the island files is marked in the lexicon', () => {
  // The mark is what keeps the count honest, so a word that a scene taps must
  // carry it, and the ones that are only spoken must not.
  for (const id of ['clam', 'crab', 'octopus', 'gold', 'fountain', 'garden', 'shop', 'play']) {
    assert.equal(inBook(id), true, id + ' is tapped, so it belongs in the book')
  }
  for (const id of ['soup', 'cottage', 'cook', 'dog']) {
    assert.equal(inBook(id), false, id + ' is never tapped, so it must not be counted')
  }
  assert.equal(inBook('dragon'), false)
})

test('an action is spoken as a verb, never as a thing', () => {
  // A tap on a tool names what the child does with it. Filling an action id into
  // the noun frame produced "This is go fishing." and "You found water the
  // plants!", so the frame is chosen by the word's kind rather than the caller.
  assert.equal(phrase('isA', {id: 'fishAction'}, 'en'), "Let's go fishing!")
  assert.equal(phrase('found', {id: 'fishAction'}, 'en'), "Let's go fishing!")
  assert.equal(phrase('isA', {id: 'water'}, 'en'), "Let's water the plants!")
  // Counting an action is not something anyone says, so the action is just named.
  assert.equal(phrase('count', {id: 'fishAction', n: 2}, 'en'), 'go fishing.')
  assert.equal(phrase('earn', {id: 'fishAction', n: 1}, 'en'), 'go fishing.')
})

test('a Chinese action keeps its own verb phrase and drops the stray 来', () => {
  // The lexicon already says "在喷泉祈福", so a 来 in front turned the frame into
  // "来在喷泉祈福吧！", which nobody says.
  const line = phrase('isA', {id: 'pray', n: 1}, 'zh-CN')
  assert.equal(line, '在喷泉祈福吧！')
  assert.doesNotMatch(line, /来在/)
  // The kind is a property of the word, not of the column that spells it, so a
  // Chinese action must not fall back to the noun frame.
  assert.equal(wordKind('fishAction', 'zh-CN'), 'action')
  assert.equal(wordKind('fishAction', 'en'), 'action')
})

test('a place is named rather than counted or awarded', () => {
  // "two woodses" and "You got the woods" came out of frames written for
  // countable things, so a place is spoken the way a child points at it.
  assert.equal(phrase('count', {id: 'fountain', n: 2}, 'en'), 'the fountain.')
  assert.equal(phrase('earn', {id: 'fountain', n: 3}, 'en'), 'the fountain.')
  // A thing is still counted and awarded as before.
  assert.match(phrase('count', {id: 'clam', n: 2}, 'en'), /two clams/)
  assert.match(phrase('earn', {id: 'clam', n: 3}, 'en'), /three clams/)
})

test('a reward never repeats the measure word the lexicon already said', () => {
  // The spoken form is "一枚月亮贝", so a frame that also wrote 一枚 produced
  // "得到一枚一枚月亮贝。"
  const line = phrase('earn', {id: 'moonShell', n: 1}, 'zh-CN')
  assert.equal(line, '得到一枚月亮贝。')
  assert.equal((line.match(/枚/g) || []).length, 1)
  assert.equal(phrase('earn', {id: 'moonShell', n: 3}, 'zh-CN'), '得到三枚月亮贝。')
})

test('a plain-text slot is left to the caller, not re-kinded', () => {
  // Narration passes literal text with no id; it must not be routed through the
  // word-kind table and silently changed into a different frame.
  assert.equal(phrase('isA', {word: 'a sunny day'}, 'en'), 'This is a sunny day.')
})
