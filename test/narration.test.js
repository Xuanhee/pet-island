import test from 'node:test'
import assert from 'node:assert/strict'
import {normalizeLocale,locale,clipChain,speechChain} from '../src/locale.js'
import {clipKey,clipUrl,hasClips,cutLine} from '../src/clips.js'

test('narration picks a language from the document and falls back to Chinese',()=>{
  assert.equal(normalizeLocale('zh-Hans'),'zh-CN')
  assert.equal(normalizeLocale('cmn-Hans-CN'),'zh-CN')
  assert.equal(normalizeLocale('zh_TW'),'zh-CN')
  assert.equal(normalizeLocale('en'),'en')
  assert.equal(normalizeLocale('en-GB'),'en')
  assert.equal(normalizeLocale('fr-FR'),'zh-CN')
  assert.equal(normalizeLocale(undefined),'zh-CN')
  assert.equal(locale,'zh-CN')
  assert.deepEqual(clipChain,['zh-CN'])
  assert.equal(speechChain.length,1)
  assert.match('zh-CN',speechChain[0].lang)
  assert.match('zh-Hans-CN',speechChain[0].region)
})

test('every spoken line has one stable clip name that never renumbers',()=>{
  const key=clipKey('今天已经挖了十五轮蛤蜊，明天再来吧！')
  assert.match(key,/^[0-9a-f]{8}$/)
  assert.equal(key,clipKey('今天已经挖了十五轮蛤蜊，明天再来吧！'))
  assert.notEqual(key,clipKey('今天已经钓了十次鱼，明天再来吧！'))
  assert.equal(clipKey(''),'811c9dc5')
})

test('a line without a recording resolves to nothing instead of a broken request',()=>{
  assert.equal(hasClips(),false)
  assert.equal(clipUrl('要开始答题吗？'),null)
  assert.equal(clipUrl(''),null)
})

// A whole question is never recorded, because its numbers change every round.
// Its pieces are, so the line is cut into recordings that spell it exactly.
test('a runtime question is cut into the fewest recorded pieces',()=>{
  const baked=new Set(['十二','七','加上','减去','，等于几？','零','一百','九十九','十','二'])
  const has=text=>baked.has(text)
  assert.deepEqual(cutLine('十二加上七，等于几？',has),['十二','加上','七','，等于几？'])
  assert.deepEqual(cutLine('一百减去九十九，等于几？',has),['一百','减去','九十九','，等于几？'])
})

test('a whole recording is used as one piece instead of being cut',()=>{
  const baked=new Set(['十二加上七，等于几？','十二','加上','七','，等于几？'])
  assert.deepEqual(cutLine('十二加上七，等于几？',text=>baked.has(text)),['十二加上七，等于几？'])
})

// The cut must never take "十" out of "十二" when "二" has no recording: that
// leaves a piece the game cannot say, and the sentence stops being sayable.
test('a cut never leaves a piece that has no recording',()=>{
  const baked=new Set(['十','，等于几？'])
  assert.equal(cutLine('十二，等于几？',text=>baked.has(text)),null)
  assert.deepEqual(cutLine('十，等于几？',text=>baked.has(text)),['十','，等于几？'])
})

test('a line with any unrecorded part falls back to one voice for the whole line',()=>{
  assert.equal(cutLine('完全没录音的句子。',()=>false),null)
  assert.equal(cutLine('',()=>true),null)
})

// English writes words with spaces, so a cut that had to cover every character
// found no recording for the space and gave up on the whole line: an English
// arithmetic question then fell to the device reader, which on a tablet has no
// local English voice and stays silent. The spaces are free, and a piece is
// looked up without them.
test('an English line is cut on words, not on the spaces between them',()=>{
  const baked=new Set(['twelve','plus','seven',', equals what?'])
  assert.deepEqual(cutLine('twelve plus seven, equals what?',text=>baked.has(text)),
    ['twelve','plus','seven',', equals what?'])
})

// A long English number word is one piece: "seventy-three" is thirteen
// characters, longer than any Chinese number word the cut was first sized for.
test('a long English number word is still one piece',()=>{
  const baked=new Set(['seventy-three','plus','two',', equals what?'])
  assert.deepEqual(cutLine('seventy-three plus two, equals what?',text=>baked.has(text)),
    ['seventy-three','plus','two',', equals what?'])
})