// Narration is chosen by locale so a future English island can ship its own
// recorded lines and voices without touching gameplay code.
//
// Two languages are tracked, and they are not the same thing:
//   locale  the language the island itself speaks. It follows the document.
//   study   the language a tapped thing is named in, which is what the word
//           book teaches. It follows the island by default, and can be set to
//           English while the island keeps talking Chinese, so a child hears
//           "a clam" and "欢迎光临" in the same session without either one
//           being read by the wrong voice.
const supported = {zh: 'zh-CN', en: 'en'}

export function normalizeLocale(tag) {
  const raw = String(tag || '').toLowerCase().replace('_', '-')
  if (/^(zh|cmn)(-|$)/.test(raw)) return 'zh-CN'
  if (/^en(-|$)/.test(raw)) return 'en'
  return 'zh-CN'
}

// A query flag is the only way to switch language without a rebuild, so a
// half-finished translation can be shown to a parent on a real device.
function flag(name) {
  const search = globalThis.location?.search
  if (!search) return ''
  const found = new RegExp('[?&]' + name + '=([^&]*)').exec(search)
  if (!found) return ''
  try { return decodeURIComponent(found[1]) } catch { return found[1] }
}

// The document language is the only source, so a page that never declares one
// keeps the original Chinese behaviour instead of guessing from the browser.
export const locale = normalizeLocale(flag('lang') || globalThis.document?.documentElement?.lang)

// A parent who wants the island to teach English should not have to edit a URL
// on a tablet, so the choice is remembered next to the save. The query flag
// still wins, because it is how a half-finished translation is inspected.
const STUDY_KEY = 'paw-island.study.v1'
function rememberedStudy() {
  try {
    const raw = globalThis.localStorage?.getItem(STUDY_KEY)
    return raw ? normalizeLocale(raw) : ''
  } catch {
    return ''
  }
}

// The language a tapped thing is named in. `?learn=en` teaches English words
// while the island keeps its own voice; without either the two match.
export let study = flag('learn') ? normalizeLocale(flag('learn')) : (rememberedStudy() || locale)

// Changing the language mid-session would leave half the panel in one language
// and half in the other, so the caller reloads. Persisting here means the
// reload lands on the new choice rather than reverting to the old one.
export function setStudy(lang) {
  const next = normalizeLocale(lang)
  try { globalThis.localStorage?.setItem(STUDY_KEY, next) } catch {}
  study = next
  return next
}

// What the settings panel offers. The island's own language is always a choice,
// so a parent can turn the lesson off again without clearing site data.
export const studyChoices = [
  {id: 'zh-CN', label: '中文'},
  {id: 'en', label: 'English'}
]

// One chain per language: the recordings to try, and the voices allowed to
// read it. Chinese is never offered as a fallback for English text, because a
// Mandarin voice reading "a clam" is noise rather than narration, and a
// recording keyed by the English spelling cannot be a Chinese line either.
export function chainFor(lang) {
  if (lang === 'en') return {
    clips: ['en'],
    voices: [{id: 'en', lang: /^en([-_]|$)/i, region: /^en[-_]us([-_]|$)/i}]
  }
  return {
    clips: ['zh-CN'],
    voices: [{id: 'zh-CN', lang: /^(zh|cmn)([-_]|$)/i, region: /^(zh|cmn)[-_](cn|hans)([-_]|$)/i}]
  }
}

// Recorded clips fall back to Chinese before the device reader speaks, so a
// half-translated island still has sound for every line.
export const clipChain = chainFor(locale).clips

// Ordered language preference for the device reader. The first language with a
// usable voice wins; the region hint only breaks ties inside that language.
export const speechChain = chainFor(locale).voices

// The chain for one spoken segment. An unknown language falls back to the
// island's own, which is what a partially translated build should do.
export function chainOf(lang) {
  return chainFor(lang === 'en' ? 'en' : lang === 'zh-CN' ? 'zh-CN' : locale)
}

export {supported}
