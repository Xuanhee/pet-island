// Narration is chosen by locale so a future English island can ship its own
// recorded lines and voices without touching gameplay code.
const supported={zh:'zh-CN',en:'en'}

export function normalizeLocale(tag){
  const raw=String(tag||'').toLowerCase().replace('_','-')
  if(/^(zh|cmn)(-|$)/.test(raw))return 'zh-CN'
  if(/^en(-|$)/.test(raw))return 'en'
  return 'zh-CN'
}

// The document language is the only source, so a page that never declares one
// keeps the original Chinese behaviour instead of guessing from the browser.
export const locale=normalizeLocale(globalThis.document?.documentElement?.lang)

// Recorded clips fall back to Chinese before the device reader speaks, so a
// half-translated island still has sound for every line.
export const clipChain=locale==='zh-CN'?['zh-CN']:[supported[locale],'zh-CN']

// Ordered language preference for the device reader. The first language with a
// usable voice wins; the region hint only breaks ties inside that language.
export const speechChain=clipChain.map(id=>({
  id,
  lang:id==='en'?/^en([-_]|$)/i:/^(zh|cmn)([-_]|$)/i,
  region:id==='en'?/^en[-_]us([-_]|$)/i:/^(zh|cmn)[-_](cn|hans)([-_]|$)/i
}))