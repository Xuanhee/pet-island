import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync, readdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {clipKey} from '../src/clips.js'

// The island prefers a recording over the device reader, and its reader only
// accepts a *local* voice -- while on most tablets the English voice is a
// network voice. An English line without a recording therefore ends in a cue
// tone rather than in words: "tapping things in English is silent". These
// checks pin the recordings themselves, because no runtime test can see them
// (import.meta.glob does not exist under Node, so the clip registry is empty).

const EN = fileURLToPath(new URL('../src/audio/en/', import.meta.url))

const baked = name => existsSync(EN + clipKey(name) + '.mp3')

test('English recordings ship with the game', () => {
  assert.ok(existsSync(EN), 'src/audio/en must exist')
  const files = readdirSync(EN).filter(name => name.endsWith('.mp3'))
  // The Chinese set is 420 lines; English covers the same table plus the word
  // cards, every frame filled with every word, and the arithmetic questions.
  assert.ok(files.length > 1000, 'expected the full English set, found ' + files.length)
})

test('the lines a tap produces are recorded, so a tap is never silent', () => {
  // A word card, the sentence frame around it, and the counting frame: the
  // three shapes touchWord() can speak.
  for (const line of ['a clam', 'This is a clam.', 'two clams.', 'go fishing', "Let's go fishing!"]) {
    assert.ok(baked(line), 'missing recording: ' + line)
  }
  // The nouns and the actions are different words, and both are spoken.
  assert.ok(baked('a fish'), 'missing recording: a fish')
  assert.notEqual(clipKey('a fish'), clipKey('go fishing'))
})

test('the arithmetic questions are recorded whole, so no voice is needed', () => {
  for (const line of ['twelve plus one, equals what?', 'thirty minus one, equals what?']) {
    assert.ok(baked(line), 'missing recording: ' + line)
  }
})

// A real round is not "n plus one": both numbers are drawn independently, so
// the whole-sentence pass above never covers it. The pieces must be recorded, or
// the question falls to the device reader and an English tap goes silent.
test('the pieces a question is cut into are recorded', () => {
  for (const piece of ['twelve', 'seven', 'seventy-three', 'plus', 'minus', ', equals what?']) {
    assert.ok(baked(piece), 'missing recording: ' + piece)
  }
})

test('narration lines in both languages are recorded', () => {
  for (const line of [
    'This device has no English voice. A chime will mark new text instead.',
    'This device has no Chinese voice. A chime will mark new text instead.'
  ]) {
    assert.ok(baked(line), 'missing recording: ' + line)
  }
})