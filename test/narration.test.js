import test from 'node:test'
import assert from 'node:assert/strict'
import {normalizeLocale,locale,clipChain,speechChain} from '../src/locale.js'
import {clipKey,clipUrl,hasClips} from '../src/clips.js'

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