// Sentence frames. A frame is written once per language, never translated at
// runtime: Chinese and English differ in word order, measure words and articles,
// so a machine word-for-word swap reads wrong ("一只 clam"). Each frame declares
// its own slots and each language fills them its own way.
//
// Frames exist so a scene never builds a sentence by gluing strings together.
// The bake script can therefore walk every frame, fill it with every word, and
// know exactly which audio files the finished game needs.
import { wordSay, wordText, wordKind, hasWord } from './lexicon.js'

// A slot is filled with a word id, a number, or plain text. `{word}` is the
// spoken form of a noun, so English already carries its article ("a clam").
const FRAMES = {
  // The core of the touch-to-hear loop: name the thing that was tapped.
  name: {
    zh: '{word}。',
    en: '{word}.'
  },
  // A short sentence for the same tap, used when the word book is open so the
  // child hears the word inside a sentence as well as alone.
  isA: {
    zh: '这是{word}。',
    en: 'This is {word}.'
  },
  found: {
    zh: '你找到了{word}！',
    en: 'You found {word}!'
  },
  // Counting, where the two languages diverge most: Chinese rebuilds the phrase
  // from a bare noun plus one measure word, English pluralises the head noun.
  count: {
    zh: '{n}{measure}{bare}。',
    en: '{n} {plural}.'
  },
  // Places, where English needs the definite article and Chinese does not.
  goTo: {
    zh: '去{word}看看。',
    en: "Let's go to {place}."
  },
  // Actions, which are verbs rather than nouns. The Chinese frame is just
  // "{word}吧！" because the word already carries its own verb phrase ("在喷泉
  // 祈福", "一起玩"): prefixing 来 turned that into "来在喷泉祈福吧！", which is
  // not something anyone says.
  doAction: {
    zh: '{word}吧！',
    en: "Let's {word}!"
  },
  // A pet reacting, so a companion's name can be spoken inside a frame.
  petSays: {
    zh: '{name}说：{line}',
    en: '{name} says: {line}'
  },
  // Rewards, where the amount and the noun both vary. Chinese builds the phrase
  // from a bare noun plus the measure word, exactly as `count` does: the word's
  // spoken form already carries a measure word ("一枚月亮贝"), so filling it
  // into a frame that also writes one produced "得到一枚一枚月亮贝。"
  earn: {
    zh: '得到{n}{measure}{bare}。',
    en: 'You got {n} {plural}.'
  }
}

// Chinese measure words belong to the noun, not to the number, so the lexicon's
// spoken form already carries one ("一只蛤蜊"). A frame that needs the bare noun
// strips it back off rather than inventing a second table.
const MEASURE = /^(一|两|三|四|五|六|七|八|九|十|几|半)?(只|条|个|颗|枚|块|片|团|碗|份|根|罐|件|张|把|朵|座|艘|粒|滴|束|顶)/
function bareZh(said) {
  return said.replace(MEASURE, '')
}
function measureZh(said) {
  const found = MEASURE.exec(said)
  return found ? found[2] : '个'
}

// English plurals are regular enough for this vocabulary, and the irregular
// ones are listed rather than guessed. The table is keyed on the bare noun,
// because every entry in the lexicon carries its article ("a fish").
const IRREGULAR = { fish: 'fish', 'razor clam': 'razor clams', 'king razor clam': 'king razor clams', 'clam soup': 'clam soup', noodles: 'noodles', yarn: 'yarn', silver: 'silver', gold: 'gold', wood: 'wood' }

// Materials are not counted directly in English: a child sees "some yarn" and
// "a piece of wood", so counting them needs a container noun. Everything else
// in the vocabulary is a countable object and takes a plain plural.
const MASS = { yarn: ['ball', 'balls'], silver: ['piece', 'pieces'], gold: ['piece', 'pieces'], wood: ['piece', 'pieces'] }
export function pluralize(phrase) {
  // Drop a leading article first: "a clam" counts as "clams", not "a clams",
  // and "a fish" must reach the irregular table rather than become "a fishes".
  const bare = phrase.replace(/^(a|an|some|the)\s+/i, '')
  const lower = bare.toLowerCase()
  if (Object.hasOwn(IRREGULAR, lower)) return IRREGULAR[lower]
  // "an ear of corn" pluralises the measure noun, not the material: "ears of corn".
  const ofMatch = /^(.+?)\s+of\s+(.+)$/i.exec(bare)
  if (ofMatch) return pluralize(ofMatch[1]) + ' of ' + ofMatch[2]
  if (/(s|x|ch|sh|z)$/i.test(bare)) return bare + 'es'
  if (/[^aeiou]y$/i.test(bare)) return bare.slice(0, -1) + 'ies'
  return bare + 's'
}

function fillNumber(n, lang) {
  if (lang === 'en') {
    const words = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten',
      'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty']
    return words[n] ?? String(n)
  }
  // Chinese counts objects with 两 before a measure word, never 二: a child
  // hears "两个苹果", not "二个苹果". The written numeral stays 2 everywhere.
  if (n === 2) return '两'
  const digit = '零一二三四五六七八九'
  if (n < 10) return digit[n]
  if (n === 100) return '一百'
  const tens = Math.floor(n / 10)
  return (tens === 1 ? '' : digit[tens]) + '十' + (n % 10 ? digit[n % 10] : '')
}

// A frame is written for one part of speech. "This is {word}" only reads as a
// sentence when the word is a thing: an action filled into it produced "This is
// go fishing." and "You found water the plants!", which is a bug a child hears
// rather than sees. The frame is therefore chosen by what the word is, not by
// what the caller hoped it was.
//
// The noun frames have a verb counterpart, and counting an action is not a
// thing anyone says, so a count of an action is just the action named once.
const ACTION_FRAME = { isA: 'doAction', found: 'doAction', count: 'name', earn: 'name' }

// A place is a thing, so "This is the woods." reads correctly, but nobody counts
// one: "two woodses" came out of the plural table, which only knows nouns that
// are counted. A place is therefore named rather than counted.
const PLACE_FRAME = { count: 'name', earn: 'name' }

// The frame that actually fits this word, or the one asked for when the word is
// a thing (or has no id at all, which means the slot holds plain text).
function frameFor(key, params, lang) {
  if (!params.id || !hasWord(params.id)) return key
  const kind = wordKind(params.id, lang === 'en' ? 'en' : 'zh-CN')
  if (kind === 'action') return ACTION_FRAME[key] || key
  if (kind === 'place') return PLACE_FRAME[key] || key
  return key
}

// Fill one frame. Unknown slots are left visible instead of silently dropped,
// so a missing word shows up in the bake report rather than in a silent line.
export function phrase(key, params = {}, lang = 'zh-CN') {
  const chosen = frameFor(key, params, lang)
  const frame = FRAMES[chosen]
  if (!frame) return ''
  const template = frame[lang] || frame.zh
  return template.replace(/\{(\w+)\}/g, (whole, slot) => {
    if (slot === 'word') {
      const id = params.id
      return id ? wordSay(id, lang === 'en' ? 'en' : 'zh-CN') : (params.word ?? whole)
    }
    if (slot === 'place') {
      const id = params.id
      if (!id) return params.place ?? whole
      const said = wordSay(id, lang === 'en' ? 'en' : 'zh-CN')
      return lang === 'en' ? said.replace(/^(a|an|some)\s+/i, 'the ') : said
    }
    if (slot === 'plural') {
      const id = params.id
      if (!id) return params.plural ?? whole
      const n = Number(params.n ?? 1)
      // Materials are counted through a container noun: "two balls of yarn",
      // never "two yarns". The container is chosen by the word, not the number.
      const said = wordSay(id, 'en')
      const bare = said.replace(/^(a|an|some|the)\s+/i, '')
      const mass = MASS[bare.toLowerCase()]
      if (mass) return n === 1 ? mass[0] + ' of ' + bare : mass[1] + ' of ' + bare
      // Counting one is the singular case, and English never says "one clams".
      // The bare noun keeps a measure noun intact: "one ear of corn", not "one corn".
      if (n === 1) return bare
      return pluralize(said)
    }
    if (slot === 'measure') {
      const id = params.id
      return id ? measureZh(wordSay(id, 'zh-CN')) : (params.measure ?? '个')
    }
    if (slot === 'bare') {
      const id = params.id
      return id ? bareZh(wordSay(id, 'zh-CN')) : (params.bare ?? whole)
    }
    if (slot === 'n') return fillNumber(Number(params.n ?? 1), lang === 'en' ? 'en' : 'zh-CN')
    return params[slot] ?? whole
  })
}

export const frameKeys = Object.keys(FRAMES)

// Every frame in every language, for the bake manifest and for a test that
// catches a frame that was added to one language only.
export function allFrames() {
  return frameKeys.flatMap(key =>
    Object.keys(FRAMES[key]).map(lang => ({ key, lang, template: FRAMES[key][lang] })))
}