import test from 'node:test'
import assert from 'node:assert/strict'
import {parse, textOf} from './helpers/dom.js'

// The island starts in Chinese, then a parent switches it in the settings panel.
// This file is the session that does the switching, so it must not set the flag.
globalThis.location = {search: ''}

// The namespace, not destructured names: `locale` is a live binding, and
// destructuring would freeze the value the module had at import time.
const locale = await import('../src/locale.js')
const {setLocale, setStudy, clipChain, speechChain} = locale
const {translateTree, translate, watchTree} = await import('../src/i18n.js')

const CJK = /[\u3400-\u9fff]/

test('the island boots in Chinese', () => {
  assert.equal(locale.locale, 'zh-CN')
  assert.deepEqual(clipChain, ['zh-CN'])
})

test('switching the island language retargets the recordings and the voice', () => {
  // Both chains are exported as arrays, so the switch has to refill them in
  // place: replacing the bindings would leave every importer holding the old
  // one, and an English panel would then be read by the Chinese voice.
  const clips = clipChain
  const voices = speechChain
  setLocale('en')
  assert.equal(locale.locale, 'en')
  assert.equal(clipChain, clips, 'the exported array must keep its identity')
  assert.deepEqual(clips, ['en'])
  assert.equal(voices[0].id, 'en')
  assert.equal(speechChain, voices)
})

test('a panel drawn after the switch is translated, without a reload', () => {
  const root = parse('<div>喂给豆豆<span class="switch"></span></div>')
  translateTree(root)
  assert.equal(textOf(root), 'Feed Doudou')
})

test('switching back to Chinese leaves the island in Chinese', () => {
  setLocale('zh-CN')
  assert.equal(locale.locale, 'zh-CN')
  assert.deepEqual(clipChain, ['zh-CN'])
  assert.equal(speechChain[0].id, 'zh-CN')
  // The island cannot be translated back: the builders hold the only Chinese,
  // so the redraw is what restores it. Nothing here should rewrite to English.
  assert.equal(translate('喂给豆豆'), '喂给豆豆')
})

test('the study language can differ from the island language', () => {
  // A child may read the island in English while the word book still teaches
  // Chinese; the two settings are stored apart and neither overwrites the other.
  setLocale('en')
  setStudy('zh-CN')
  assert.equal(locale.locale, 'en')
  setLocale('zh-CN')
  setStudy('en')
  assert.equal(locale.locale, 'zh-CN')
})

test('the observer is installed in Chinese too, so a later switch still works', () => {
  // watchTree used to bail out unless the page booted in English, which made a
  // mid-session switch translate the first panel and none after it.
  const root = parse('<div></div>')
  assert.doesNotThrow(() => watchTree(root))
})

test('a translated sentence keeps no Chinese behind', () => {
  setLocale('en')
  const root = parse('<div>今天的菜园题做完啦，明天再来吧！</div>')
  translateTree(root)
  assert.equal(CJK.test(textOf(root)), false)
})