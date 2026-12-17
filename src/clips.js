import {clipChain} from './locale.js'

// Recorded lines live in src/audio/<locale>/<key>.mp3. Vite resolves them at
// build time, so a missing recording is known before playback and never
// becomes a failed network request at the moment a child taps the speaker.
const files=(()=>{
  try{
    return import.meta.glob?.('./audio/*/*.mp3',{query:'?url',import:'default',eager:true})||{}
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

export function clipUrl(text){
  const key=clipKey(text)
  for(const lang of clipChain){
    const url=registry.get(lang)?.get(key)
    if(url)return url
  }
  return null
}

export function hasClips(){return registry.size>0}
export function clipLocales(){return [...registry.keys()]}