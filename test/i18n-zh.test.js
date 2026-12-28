import test from 'node:test'
import assert from 'node:assert/strict'
import {parse, serialize, textOf} from './helpers/dom.js'

// The language is read when locale.js is first imported, so the Chinese cases
// live in their own file: a single process can only boot one language.
globalThis.location = {search: ''}

const {locale} = await import('../src/locale.js')
const {translateTree, translate} = await import('../src/i18n.js')

test('nothing asks for English, so the island stays Chinese', () => {
  assert.equal(locale, 'zh-CN')
})

test('a Chinese session renders byte-identical markup', () => {
  // The translation layer must be a no-op here, not a rewrite that happens to
  // look the same: the Chinese game is the reference behaviour.
  const source = '<div>喂给豆豆<span class="switch"></span>完成 <b>3</b> 题</div>'
  const root = parse(source)
  translateTree(root)
  // parse() wraps the fragment in its own container, so the comparison is on
  // the fragment itself rather than on the harness's outer div.
  assert.equal(serialize(root.childNodes[0]), source)
})

test('a Chinese line is returned as it was written', () => {
  assert.equal(translate('声音和朗读'), '声音和朗读')
  assert.equal(translate('还剩 3 / 5'), '还剩 3 / 5')
})

test('the island language can be switched at runtime without a stale copy', async () => {
  const {setLocale} = await import('../src/locale.js')
  const written = {}
  globalThis.localStorage = {setItem: (key, value) => { written[key] = value }}
  assert.equal(setLocale('en'), 'en')
  assert.equal(written['paw-island.lang.v1'], 'en')
  // i18n holds a live binding, so the switch is visible without a reload.
  assert.equal(translate('声音和朗读'), 'Sound and reading')
  setLocale('zh-CN')
  assert.equal(translate('声音和朗读'), '声音和朗读')
})