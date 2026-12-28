import {clipChain, chainOf} from './locale.js'

// Recorded lines live in src/audio/<locale>/<key>.mp3. Vite resolves them at
// build time, so a missing recording is known before playback and never
// becomes a failed network request at the moment a child taps the speaker.
//
// The call must be written plainly. Vite only rewrites a literal
// import.meta.glob(...) call; an optional call (import.meta.glob?.(...)) is
// left untouched in the bundle, which silently ships a game with no audio at
// all. The try/catch covers Node, where the helper does not exist.
const files=(()=>{
  try{
    return import.meta.glob('./audio/*/*.mp3',{query:'?url',import:'default',eager:true})||{}
  }catch{return {}}
})()

const registry=new Map()
for(const [path,url] of Object.entries(files)){
  const found=/^\.\/audio\/([^/]+)\/([^/]+)\.mp3$/.exec(path)
  if(!found||typeof url!=='string')continue
  const [,lang,key]=found
  if(!registry.has(lang))registry.set(lang,new Map())
  registry.get(lang).set(key,url)
}

// A stable name for one spoken line, so re-recording never renumbers clips.
export function clipKey(text){
  let hash=0x811c9dc5
  const value=String(text)
  for(let n=0;n<value.length;n++){
    hash^=value.charCodeAt(n)
    hash=Math.imul(hash,0x01000193)>>>0
  }
  return hash.toString(16).padStart(8,'0')
}

// `lang` names the language the line is written in. A Chinese recording must
// never answer an English line: the hash is taken over the spelling, so the two
// cannot collide, but asking for the wrong chain would still let a stale
// Chinese clip win over a correct English one.
export function clipUrl(text,lang){
  const key=clipKey(text)
  const chain=lang?chainOf(lang).clips:clipChain
  for(const id of chain){
    const url=registry.get(id)?.get(key)
    if(url)return url
  }
  return null
}

// True when a recording exists for this exact line, without asking the reader.
export function hasClip(text,lang){
  return !!clipUrl(text,lang)
}

// A question such as "十二加上七，等于几？" is assembled at runtime, so no
// recording of the whole line can exist: the numbers change every round. Every
// piece of it is baked, though, so the line is cut into the fewest recordings
// that still spell it exactly.
//
// Fewest is the point. A greedy scan from the left would happily take "十" out
// of "十二" and leave a "二" that no recording covers, turning a sentence we can
// say into one we cannot. The cut is therefore chosen from the right, where the
// fixed tail ("，等于几？") is found first and the number words must then fit in
// front of it. A piece is only accepted when a recording exists for it, so the
// result is always a sequence that can be played end to end.
//
// Returns null when any part of the line has no recording: a sentence half read
// by a recording and half by the device voice sounds broken, so the caller
// falls back to one voice for the whole line instead.
// Twelve characters covers any Chinese number word plus a short tail. English
// needs more: "seventy-three" is thirteen characters on its own, so the window
// is sized for the longest single word either language can produce.
//
// The window must also fit a whole English prompt, not just a word. A fishing
// question is spoken as "Which fish has the answer? twelve minus seven, equals
// what?" and its first piece is 26 characters: with a window of 24 the search
// never even tried it, so cutLine() returned null and the English line fell
// through to a device voice that most tablets do not have -- the numbers and
// the sum were silent. 32 leaves room for the longest baked prompt plus a
// margin, and costs nothing measurable: the scan is still linear in the line.
const MAX_PIECE=32
// The search itself takes the lookup as an argument so it can be tested without
// a build: under Node there is no import.meta.glob, so the registry is empty.
//
// English writes its words with spaces, Chinese does not. A recording is keyed
// on the word itself ("two"), so the space in front of it belongs to no clip and
// a cut that must cover every character finds nothing. Whitespace is therefore
// free: it is skipped rather than matched, and a piece may be recorded without
// the spaces that surround it. Chinese is unaffected, because it has none.
export function cutLine(text,has){
  const value=String(text)
  if(!value)return null
  if(has(value))return [value]
  // best[i] is the shortest piece list covering value.slice(i), or null. Filled
  // from the right, because that is where the fixed tail must be recognised
  // before the number words in front of it can be matched.
  const best=new Array(value.length+1).fill(null)
  best[value.length]=[]
  for(let start=value.length-1;start>=0;start--){
    // A gap between two words costs nothing, so the search steps over it.
    if(!value[start].trim()&&best[start+1]){
      best[start]=best[start+1]
      continue
    }
    for(let size=1;size<=MAX_PIECE&&start+size<=value.length;size++){
      const rest=best[start+size]
      if(!rest)continue
      const piece=value.slice(start,start+size)
      // The clip is recorded without the surrounding spaces, so a piece that
      // reaches into one is still the same recording.
      const clipped=piece.trim()
      if(!clipped||!has(clipped))continue
      if(!best[start]||rest.length+1<best[start].length)best[start]=[clipped,...rest]
    }
  }
  return best[0]
}

export function clipPieces(text,lang){
  return cutLine(text,piece=>!!clipUrl(piece,lang))
}

export function hasClips(){return registry.size>0}
export function clipLocales(){return [...registry.keys()]}

// Every recording the game can reach, in the order a session is likely to need
// them: the whole-line clips first, because those are the prompts a child hears
// within the first minute, then the fragments that only complete a sentence.
// The playback layer uses this to warm its cache, so it must stay cheap and
// side-effect free.
export function clipUrls(){
  const out=new Set()
  for(const table of registry.values())for(const url of table.values())out.add(url)
  return [...out]
}