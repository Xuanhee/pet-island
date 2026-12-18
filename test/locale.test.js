import test from 'node:test'
import assert from 'node:assert/strict'

// The module reads the query flag and localStorage at import time, so each
// case gets a fresh module graph with its own globals.
async function load({search = '', stored = null} = {}) {
  globalThis.location = {search}
  globalThis.localStorage = {
    getItem: key => (key === 'paw-island.study.v1' ? stored : null),
    setItem: (key, value) => { globalThis.localStorage.written = {key, value} }
  }
  return import('../src/locale.js?' + Math.random())
}

test('the island keeps Chinese when nothing asks for another language', async () => {
  const {locale, study} = await load()
  assert.equal(locale, 'zh-CN')
  assert.equal(study, 'zh-CN')
})

test('an English study mode does not change the island voice', async () => {
  const {locale, study, chainOf} = await load({search: '?learn=en'})
  assert.equal(locale, 'zh-CN')
  assert.equal(study, 'en')
  // The English chain has no Chinese voice in it, so a Mandarin reader can
  // never be asked to pronounce "a clam".
  const chain = chainOf('en')
  assert.deepEqual(chain.clips, ['en'])
  assert.equal(chain.voices.some(v => String(v.lang).includes('zh')), false)
})

test('a remembered choice survives a reload without a query flag', async () => {
  const {study} = await load({stored: 'en'})
  assert.equal(study, 'en')
})

test('the query flag wins over the remembered choice', async () => {
  const {study} = await load({search: '?learn=zh-CN', stored: 'en'})
  assert.equal(study, 'zh-CN')
})

test('choosing a language writes it down for the next load', async () => {
  const mod = await load()
  assert.equal(mod.setStudy('en'), 'en')
  assert.deepEqual(globalThis.localStorage.written, {key: 'paw-island.study.v1', value: 'en'})
  // The live binding follows, so anything already holding the module sees it.
  assert.equal(mod.study, 'en')
})

test('an unknown language falls back to the island language', async () => {
  const {setStudy} = await load()
  assert.equal(setStudy('klingon'), 'zh-CN')
})

test('the settings panel can always offer a way back to Chinese', async () => {
  const {studyChoices} = await load({search: '?learn=en'})
  assert.deepEqual(studyChoices.map(c => c.id), ['zh-CN', 'en'])
})
