import {hasMusicScene,scoreStep} from './musicScore.js'
import {speechChain,chainOf,locale} from './locale.js'
import {clipUrl,clipPieces,clipUrls} from './clips.js'
import {t} from './i18n.js'
let sound = true, music = false, unlocked = false
let context, effectsBus, musicBus, musicTimer
let musicScene='intro',trackBus=null
let narration, stopWaiting
// macOS Chromium's speech service can wedge for the whole browser process if
// cancel() is followed by speak() in the same tick. Keep a short gap between
// interrupting an utterance and starting the next one; a token makes only the
// newest prompt survive when several arrives during that gap.
export const SPEECH_CANCEL_COOLDOWN_MS = 120
export const SPEECH_VOICE_WAIT_MS = 3000
let lastCancelAt = 0
let speechToken = 0, listening = false
let nextStep = 0, step = 0, lastTap = -1

const hidden = () => !!globalThis.document?.hidden
const hz = key => 440 * 2 ** ((key - 69) / 12)

function fade(bus, level, seconds=.023) {
  const t = context.currentTime
  bus.gain.cancelScheduledValues(t)
  bus.gain.setTargetAtTime(level, t, seconds)
}

// Only the outgoing track fades. Voices, sound effects and the incoming
// track all keep their independent gain envelopes during a doorway transition.
function leaveTrack(){
  if(!trackBus)return
  const old=trackBus
  trackBus=null
  fade(old,0,.081)
  setTimeout(()=>old.disconnect(),642)
}

export function setMusicScene(id){
  if(id===musicScene||!hasMusicScene(id))return
  leaveTrack()
  musicScene=id
  step=0
  mix()
}

function mix() {
  if (!context) return
  const awake = !hidden()
  const effects = sound && awake
  // 录音聆听（listenForChimes）期间让出音乐，免得盖住孩子的声音。
  const score = music && awake && !listening
  fade(effectsBus, effects ? (narration ? .46 : .73) : 0)
  fade(musicBus, score ? (narration ? .18 : .52) : 0)
  if (score) {
    if(!trackBus){
      const initial=musicScene==='intro'&&!musicTimer&&step===0
      trackBus=context.createGain()
      trackBus.connect(musicBus)
      if(!initial){
        trackBus.gain.value=0
        fade(trackBus,1,.107)
      }
      nextStep=context.currentTime+.04
      schedule()
    }
    if(!musicTimer)musicTimer=setInterval(schedule,160)
  } else {
    if(musicTimer)clearInterval(musicTimer)
    musicTimer=null
    leaveTrack()
  }
}

export function unlockAudio() {
  unlocked = true
  if ((!sound && !music) || hidden()) return
  try {
    if (!context) {
      const Audio = globalThis.AudioContext || globalThis.webkitAudioContext
      if (!Audio) return
      const ctx = new Audio()
      effectsBus = ctx.createGain()
      musicBus = ctx.createGain()
      effectsBus.gain.value = musicBus.gain.value = 0
      effectsBus.connect(ctx.destination)
      musicBus.connect(ctx.destination)
      context = ctx
      mix()
      // The first tap is the earliest moment a recording can be fetched and
      // decoded: the audio context now exists, and the child is already
      // interacting. Warming here means the first prompt of the session is
      // spoken in the child voice instead of the device reader.
      warmClips(clipUrls())
    }
    if (context.state === 'suspended' || context.state === 'interrupted') {
      context.resume()?.catch(() => {})
    }
  } catch { /* Some browsers disable Web Audio until a later tap. */ }
}

export function configureAudio(options = {}) {
  if (typeof options.sound === 'boolean') sound = options.sound
  if (typeof options.music === 'boolean') music = options.music
  if (!sound) hush()
  if (unlocked && (sound || music)) unlockAudio()
  mix()
}

globalThis.document?.addEventListener('visibilitychange', () => {
  if (hidden()) hush()
  else if (unlocked) unlockAudio()
  mix()
})

// Soft attack, quick strike, long decay. Pitch curves drive slides and pet calls.
function note(bus, at, frequency, seconds, volume, wave = 'sine', attack = .009) {
  const osc = context.createOscillator()
  const env = context.createGain()
  osc.type = wave
  if (Array.isArray(frequency)) {
    osc.frequency.setValueAtTime(frequency[0], at)
    for (let i = 1; i < frequency.length; i++) {
      osc.frequency.exponentialRampToValueAtTime(frequency[i], at + i * seconds / (frequency.length - 1))
    }
  } else osc.frequency.setValueAtTime(frequency, at)
  env.gain.setValueAtTime(0, at)
  env.gain.linearRampToValueAtTime(volume, at + attack)
  env.gain.exponentialRampToValueAtTime(volume * .62, at + seconds * .31)
  env.gain.exponentialRampToValueAtTime(.0001, at + seconds)
  osc.connect(env)
  env.connect(bus)
  osc.start(at)
  osc.stop(at + seconds + .01)
}

function pluck(bus, at, key, duration, volume) {
  const pitch = hz(key)
  note(bus, at, pitch, duration, volume)
  note(bus, at, pitch * 2.008, duration * .52, volume * .23)
  note(bus, at, pitch * 3.018, duration * .31, volume * .067)
}

// Inharmonic overtones give each room its own timbre. Partial triples are
// frequency ratio, relative decay length and gain, with a soft sine foundation.
const timbres={
  marimba:[.004,[3.986,.378,.138],[7.921,.163,.029]],
  ukulele:[.006,[2.004,.691,.337],[3.013,.42,.178],[4.008,.261,.056]],
  felt:[.022,[2.001,.751,.161],[3.007,.383,.047]],
  box:[.009,[2.781,.529,.117],[5.37,.251,.022]],
  harp:[.011,[2.002,.806,.204],[3.016,.342,.068]],
  piano:[.013,[2.001,.76,.279],[3.004,.541,.117],[4.009,.263,.052]],
  pizz:[.005,[1.997,.651,.246],[3.012,.317,.121]],
  velvet:[.253,[1.004,.921,.527],[1.998,.956,.112]]
}
function instrument(at,kind,key,seconds,volume,delay){
  const f=hz(key),t=at+delay
  const tone=(freq,len,amp,wave='sine',attack=.008)=>note(trackBus,t,freq,len,amp,wave,attack)
  switch(kind){
    case 'bass':
      tone(f,seconds,volume,'triangle',.031)
      tone(2*f,seconds*.674,volume*.224,'sine',.019)
      return
    case 'wood':
      tone([f*1.217,f*.869],seconds,volume,'triangle',.003)
      return
    case 'bird':
      tone([f*1.481,f*2.176,f*1.988,f*1.854],seconds,volume,'sine',.027)
      return
    case 'robot':
      tone([f*.924,f,f*1.008,f],seconds,volume*.833)
      tone(f*2,seconds*.578,volume*.137,'triangle')
      return
    default:{
      const [attack,...partials]=timbres[kind]
      tone(f,seconds,volume,'sine',attack)
      for(const [ratio,decay,gain] of partials)tone(f*ratio,seconds*decay,volume*gain,'sine',attack)
    }
  }
}

// An original sixteen-bar instrumental. Melody rests leave room for spoken hints.
const chords = [
  [48,55,64,71], [43,55,62,69], [45,52,60,67], [41,53,60,69],
  [38,53,60,65], [43,55,62,67], [48,55,64,69], [43,53,62,67],
  [41,53,60,69], [40,52,60,67], [38,53,60,65], [43,55,62,69],
  [45,52,60,67], [41,53,60,69], [43,55,62,67], [48,55,64,67]
]
const tune = [
  [76,0,79,0,81,79], [74,0,0,0,71,0,74], [72,0,76,0,79,0,76], [69,0,0,0,0,0,72,74],
  [77,0,76,0,74], [71,0,0,74,0,79], [76,0,74,0,72], [],
  [69,0,72,0,76,0,77], [76,0,0,0,72], [69,0,74,0,77,76], [74,0,0,0,71,0,74],
  [76,0,79,0,81,79], [77,0,0,76,0,72], [74,0,71,0,67,0,71], [72]
]
function schedule() {
  if (!trackBus || context.state !== 'running') return
  const now = context.currentTime
  if (nextStep < now) nextStep = now + .025
  while (nextStep < now + .38) {
    if(musicScene!=='intro'){
      const at=nextStep
      nextStep+=scoreStep(musicScene,step++,(...event)=>instrument(at,...event))
      continue
    }
    const bar = Math.floor(step / 8) % chords.length, beat = step % 8
    const chord = chords[bar]
    const at = nextStep + (beat % 2 ? .031 : 0)
    const key = tune[bar][beat]
    if (key) pluck(trackBus, at, key, 1.18, .091)
    if (beat === 0 || beat === 4) {
      note(trackBus, at, hz(beat === 0 ? chord[0] : chord[1] - 12), 1.23, .095, 'triangle', .025)
    }
    if (beat === 2 || beat === 6 || beat === 7) {
      const i = beat === 2 ? 1 : beat === 6 ? 2 : 3
      pluck(trackBus, at, chord[i], .91, .056)
    }
    nextStep += 30 / 82
    step++
  }
}

export function listenForChimes(enabled){
  listening=enabled
  mix()
}
export function windChime(frequency,duration=1){
  if(!sound||!unlocked||hidden()||!Number.isFinite(frequency)||frequency<80||frequency>2400)return
  if(!context||context.state!=='running')unlockAudio()
  if(!context||context.state==='closed')return
  const t=context.currentTime+.004
  const length=Number.isFinite(duration)?Math.min(2,Math.max(.28,duration)):1
  note(effectsBus,t,frequency,length,.176,'sine',.013)
  note(effectsBus,t,frequency*2.008,length*.57,.049,'sine',.008)
  note(effectsBus,t,frequency*3.974,length*.33,.015,'sine',.004)
}

// A short grace period covers the speech engine's cancel cooldown.
export function afterSpeech(fn){
  let timer
  const check=()=>{
    if(narration||stopWaiting)timer=setTimeout(check,80)
    else fn()
  }
  timer=setTimeout(check,SPEECH_CANCEL_COOLDOWN_MS+10)
  return ()=>clearTimeout(timer)
}

export function play(name) {
  if (!sound || hidden() || !unlocked) return
  if (!context || context.state !== 'running') unlockAudio()
  if (!context || context.state === 'closed') return
  const t = context.currentTime + .003
  const chime = (keys, spacing = .085, strength = .155) => keys.forEach((key,i) =>
    pluck(effectsBus,t + spacing * i,key,.58,strength))
  const chirp = (pitch, seconds, volume, delay = 0, wave = 'sine') =>
    note(effectsBus, t + delay, pitch, seconds, volume, wave)
  switch (name) {
    case 'tap':
      if (t-lastTap < .052) return
      lastTap = t
      chirp([590,424],.089,.097)
      break
    case 'seaSong':
      // The mermaid hums a wordless tune, including on devices without a reader.
      for(const [i,k] of [76,79,83,81,79,76].entries()){
        const at=t+i*.31,pitch=hz(k),duration=i===5?1.08:.47
        note(effectsBus,at,[pitch*.987,pitch,pitch*1.003,pitch],duration,.095,'sine',.07)
        note(effectsBus,at,pitch*2,duration,.018,'sine',.08)
      }
      break
    case 'wish':
      chime([69,76,81,83,88],.16,.073)
      for(const [n,k] of [74,78,81,86,90].entries())pluck(effectsBus,t+1.65+n*.19,k,1.7,.089)
      break
    case 'flutter': chime([83,88,90,95],.075,.072);break
    case 'open': chime([64,69,72],.053,.093); break
    case 'buy': chime([76,83,88],.071,.119); break
    case 'correct': chime([72,76,79,84],.101); break
    case 'remind': chime([79,76],.19,.07); break
    case 'retry': chime([67,64,67],.123,.106); break
    case 'collect': chime([79,86],.072,.137); break
    case 'starEarn': chime([79,84,88],.12,.09); break
    case 'owl':
      chirp([330,294,262],.32,.09,0,'sine')
      chirp([294,262,247],.4,.07,.34,'sine')
      break
    case 'love': chime([76,79,81,88],.092,.115); break
    case 'grow':
      for (let i=0; i<3; i++) chirp([315+90*i,533+115*i,611+145*i],.162,.15,.095*i)
      break
    case 'jump': chirp([352,665,810],.221,.15); break
    case 'throw': chirp([773,499,259],.19,.108); break
    case 'bark':
      for (const d of [0,.217]) {
        const f = d ? 323 : 372
        chirp([f,f*1.29,f*.81,f*.64],.172,.174,d,'triangle')
        chirp([f*2.01,f*2.58,f*1.62,f*1.28],.123,.067,d)
      }
      break
    case 'meow':
      chirp([515,698,668,501,401],.487,.151,0,'triangle')
      chirp([1030,1396,1336,1002,802],.487,.041)
      break
    case 'fox':
      for(const d of [0,.127,.272]){
        const f=d<.2?590:495
        chirp([f*.83,f*1.36,f*.91,f*.7],.118,.078,d,'triangle')
        chirp([f*1.78,f*2.65,f*1.38],.096,.026,d)
      }
      break
    case 'parrot':
      chirp([931,1396,1280],.135,.078)
      chirp([1108,1661,1318,1440],.182,.081,.151)
      chirp([987,1220,812],.194,.069,.369)
      break
    case 'penguin':
      for(const d of [0,.208]){
        const f=d?317:381
        chirp([f*.85,f,f*1.17,f*.77],.189,.105,d,'triangle')
        chirp([f*1.75,f*2.12,f*2.25,f*1.56],.153,.049,d+.014)
      }
      break
    case 'pair':
      chirp([491,946],.123,.088)
      chirp([793,1260],.189,.077,.092)
      break
    case 'dig':
      chirp([210,95],.119,.104,0,'triangle')
      chirp([389,240],.077,.055,.054)
      break
    case 'bubble':
      chirp([382,917],.122,.108)
      chirp([623,1059],.164,.084,.09)
      break
    case 'duck':
      for (const d of [0,.156]) {
        chirp([380,515,350],.139,.128,d,'triangle')
        chirp([989,1218,927],.107,.049,d,'triangle')
      }
      break
    case 'fold':
      chirp([760,1380],.088,.082,0,'triangle')
      chirp([320,1100],.112,.066,.055,'triangle')
      chirp([1560,1940],.061,.033,.09)
      break
    case 'paperLift':
      chirp([420,920],.105,.06,0,'triangle')
      chirp([1040,1420],.072,.032,.045)
      break
    case 'paperPop':
      chirp([720,1180],.09,.07)
      chirp([1320,1760],.068,.038,.05)
      break
    case 'balloonUp':
      chime([72,76,79,84,88],.075,.105)
      chirp([620,930,1240],.16,.07,.03,'triangle')
      break
    case 'brawlOpen':
      chime([67,71,74],.07,.115)
      chirp([440,660],.11,.07,.04,'triangle')
      break
    case 'brawlMeet':
      chirp([660,990,880],.12,.095,0,'triangle')
      chirp([990,1320],.09,.05,.09)
      break
    case 'brawlHit':
      chirp([300,120],.12,.14,0,'triangle')
      chirp([600,260],.07,.06,.01)
      break
    case 'brawlMiss':
      chirp([520,360,300],.16,.085)
      break
    case 'brawlGuard':
      chime([64,67],.06,.1)
      chirp([392,523],.13,.06,.03,'triangle')
      break
    case 'brawlWin':
      chime([72,76,79,84,88],.085,.13)
      chirp([660,880,1100],.18,.06,.1,'triangle')
      break
    case 'brawlLose':
      chime([67,64,60],.11,.095)
      chirp([420,330],.16,.05,.05)
      break
    case 'brawlCounter':
      chirp([880,1320,1760],.09,.07,0,'triangle')
      chirp([1760,1180],.07,.04,.07)
      break
    case 'brawlTick':
      chirp([620,520],.05,.045,0,'square')
      break
  }
}

export function playingAudio(){return context?.state==='running'}

// True when the device can read the island's language without a network voice.
export function hasLocalVoice(){
  try{
    const synth=globalThis.speechSynthesis
    if(!synth?.getVoices)return false
    return synth.getVoices().some(v=>v.localService!==false&&
      speechChain.some(({lang})=>lang.test(v.lang)))
  }catch{return false}
}

// Questions already contain the number words of their own language, including
// the full equation, so a line is never assembled from digits here.
export function lines(text){
  if(Array.isArray(text))return text.flatMap(lines)
  return typeof text==='string'&&text.trim()?[text.trim()]:[]
}

// A voice must be installed on the device so a line never depends on the
// network. Mobile Safari never fills in localService, so only an explicit
// false marks a network voice; treating a missing flag as remote silences
// every phone.
//
// The chain is the set of languages allowed to read this line. English is
// never read by a Mandarin voice: a wrong-language voice is not a fallback,
// it is a different sentence, so a missing English voice stays silent and
// lets the cue tone report that new text appeared.
function localVoice(synth,chain=speechChain){
  const voices=synth.getVoices().filter(v=>v.localService!==false)
  for(const {lang,region} of chain){
    const matches=voices.filter(v=>lang.test(v.lang))
    if(matches.length)return matches.find(v=>v.localService===true&&region.test(v.lang))
      ||matches.find(v=>v.localService===true)||matches.find(v=>region.test(v.lang))||matches[0]
  }
  return null
}

// Phones only allow speech that starts inside a real tap. An empty utterance is
// dropped by iOS without touching the engine, so the primer speaks one real
// syllable at zero volume: it is inaudible, yet it opens the speech channel for
// every later prompt that arrives from a timer or a callback.
//
// The primer only works inside a gesture. A load-time call therefore warms the
// voice list but must not latch anything: latching there spends the single
// chance the first tap gives us, and every later prompt is swallowed in
// silence while the engine still reports success. Until a spoken line has
// actually started, each tap re-primes, capped so a device with no reader
// cannot pile up silent utterances.
let voiceConfirmed=false,primeTries=0,lastPrime=-Infinity
export function primeVoice(tapped=false){
  if(voiceConfirmed||primeTries>=3)return
  try{
    const synth=globalThis.speechSynthesis,Utterance=globalThis.SpeechSynthesisUtterance
    if(!synth?.speak||!Utterance)return
    // Reading the list is safe outside a gesture and starts the async voice
    // load on Android, so it runs even when the primer has to wait for a tap.
    synth.getVoices?.()
    if(!tapped)return
    // One tap fires pointerdown and touchend; priming twice would queue two
    // silent lines ahead of the first real prompt and burn the retry budget.
    const now=Date.now()
    if(now-lastPrime<800)return
    lastPrime=now
    primeTries++
    const lang=speechChain[0]?.id||'zh-CN'
    // The primer must be written in the language it declares, or some engines
    // skip it as unreadable and the channel never opens.
    const primer=new Utterance(lang==='en'?'a':'啊')
    primer.volume=0
    primer.rate=2
    primer.lang=lang
    synth.speak(primer)
  }catch{}
}

// Devices without a Chinese reader still answer each prompt with a short
// two-note cue, so the child always hears that new text appeared.
let lastCue=-1
function voiceCue(){
  if(!sound||hidden()||!context||context.state!=='running')return
  const t=context.currentTime
  if(t-lastCue<.9)return
  lastCue=t
  note(effectsBus,t,880,.16,.05,'sine')
  note(effectsBus,t+.17,1174,.22,.045,'sine')
}

// One decoded recording is kept so a repeated line starts without a fetch.
const decoded=new Map()
// A sentence that only exists at runtime ("十二加上七，等于几？") is baked as
// its pieces, because the whole line is assembled from number words. The queue
// plays those pieces back to back with no gap, so a child hears one sentence
// rather than four clips. Only a sentence whose every piece has a recording
// takes this path; one missing piece falls back to the device reader, which
// still says the whole thing correctly.
// A decode that is already running for this url is not started twice: a line
// repeated while its first play is still downloading would otherwise stack
// identical requests.
const decoding=new Map()
function prefetchClip(url){
  if(decoded.has(url)||decoding.has(url))return null
  const job=globalThis.fetch?.(url).then(res=>res.ok?res.arrayBuffer():null).then(data=>
    data?context?.decodeAudioData(data):null).then(audio=>{
    if(audio)decoded.set(url,audio)
    return audio||null
  }).catch(()=>null).finally(()=>decoding.delete(url))
  if(job)decoding.set(url,job)
  return job
}

// The cache starts empty, so the first time any line is spoken the recording is
// still downloading and the child hears the device reader instead: exactly the
// robotic voice the recordings exist to replace. Warming the cache at the first
// tap removes that window. It runs in the background, a few clips at a time, and
// never blocks a tap.
//
// Order matters as much as the work itself. The first lines a session speaks are
// short prompts, so they are fetched first; a clip the game is about to need
// jumps the queue through warmClip().
let warming=null
const warmQueue=[]
// Decoded audio is held in memory, so the queue is capped: the first few hundred
// recordings cover every prompt a session reaches early, and the rest are fetched
// on demand by warmClip() the moment a line needs them.
const WARM_LIMIT=320
// Warming the whole library is thousands of recordings, and doing it back to
// back on the first tap held the main thread long enough that the tab froze for
// seconds -- most visibly when a child tapped an animal in the deep sea right
// after arriving. The work is therefore spread over idle time and stops while
// the page is hidden; a line the game actually needs still jumps the queue
// through warmClip(), so nothing the child is waiting for is delayed.
function idle(){
  return new Promise(resolve=>{
    const run=()=>resolve()
    if(typeof globalThis.requestIdleCallback==='function')globalThis.requestIdleCallback(run,{timeout:400})
    else setTimeout(run,32)
  })
}
export function warmClips(urls){
  for(const url of urls||[]){
    if(warmQueue.length>=WARM_LIMIT)break
    if(!decoded.has(url)&&!decoding.has(url)&&!warmQueue.includes(url))warmQueue.push(url)
  }
  if(warming||!warmQueue.length)return
  // Three at a time: a phone decodes on one thread, and a wider burst only makes
  // the first needed clip wait behind clips nobody has asked for yet.
  warming=(async()=>{
    while(warmQueue.length){
      if(hidden()){await new Promise(r=>setTimeout(r,250));continue}
      const batch=warmQueue.splice(0,3)
      await Promise.all(batch.map(prefetchClip))
      await idle()
    }
    warming=null
  })()
}

function warmClip(url){
  if(decoded.has(url)||decoding.has(url))return
  // A needed clip goes to the front, so a tap during the warm-up is not queued
  // behind the whole set.
  warmQueue.unshift(url)
  warmClips([])
}

// Playback is held for a moment rather than handed to the device reader: a line
// whose recording is a few hundred milliseconds away should arrive in the child
// voice slightly late, not immediately in the robotic one. The wait is bounded,
// so a recording that never arrives still ends the line with a cue instead of
// leaving the game silent and the narration queue stuck.
const CLIP_WAIT=1400
function playClips(urls,onDone,onFail){
  if(!context||context.state!=='running')return false
  const start=()=>{
    // Read the cache at the moment of playing, not when the line was asked
    // for: a sentence that had to wait for its recordings must use the ones
    // that arrived during the wait, and a decode that failed leaves a hole
    // that must stop the line rather than start it half-silent.
    const buffers=urls.map(url=>decoded.get(url))
    if(buffers.some(buffer=>!buffer))return false
    try{
      const sources=buffers.map(buffer=>{
        const source=context.createBufferSource()
        source.buffer=buffer
        source.connect(effectsBus)
        return source
      })
      const current={clips:sources}
      narration=current
      mix()
      let index=0
      const next=()=>{
        if(narration!==current)return
        if(index>=sources.length){
          narration=null
          mix()
          onDone?.()
          return
        }
        const source=sources[index++]
        source.onended=next
        source.start()
      }
      next()
      return true
    }catch{return false}
  }
  if(urls.every(url=>decoded.has(url)))return start()
  // Every piece is loading or about to be: wait for them instead of speaking the
  // line in the wrong voice. warmClip() puts them at the head of the queue, so a
  // tap during the warm-up is served before clips nobody has asked for.
  for(const url of urls)if(!decoded.has(url))warmClip(url)
  const current={pending:true}
  narration=current
  mix()
  let settled=false
  const finish=played=>{
    if(settled||narration!==current)return
    settled=true
    clearTimeout(current.timer)
    narration=null
    mix()
    // A decode that failed or ran out of time hands the line back to the caller,
    // which reads it with the device voice. Staying silent would be worse: the
    // child tapped something and must hear an answer.
    if(played&&start())return
    if(onFail)onFail()
    else{voiceCue();onDone?.()}
  }
  current.timer=setTimeout(()=>finish(false),CLIP_WAIT)
  // All pieces, not just the first: a sentence started on a half-decoded set
  // would stop after the piece that happened to be ready.
  Promise.all(urls.map(url=>decoded.has(url)?null:prefetchClip(url)||decoding.get(url)))
    .then(()=>finish(true))
  return true
}

// A queue of short segments, each with its own language. It exists because a
// tapped thing is named and then explained: "a clam." then "你找到了蛤蜊！".
// Both must be heard, and the second is written in the island's language while
// the first is written in the language being learned, so they cannot be joined
// into one string and read by one voice.
let sequence=null
function finishSequence(){
  const done=sequence
  sequence=null
  done?.onDone?.()
}
function nextInSequence(){
  const seq=sequence
  if(!seq)return
  seq.index++
  if(seq.index>=seq.items.length){finishSequence();return}
  speakOne(seq.items[seq.index],seq.token)
}

export function hush(){
  stopWaiting?.()
  sequence=null
  speechToken++
  if(!narration)return
  const old=narration
  narration=null
  clearTimeout(old.timer)
  lastCancelAt=Date.now()
  try{old.synth?.cancel()}catch{}
  // A line being played is a chain of sources, one per recording, and only the
  // one currently sounding is running. Stopping just the first would leave the
  // rest of the sentence queued: the new prompt would then be drowned out by
  // the tail of the old one.
  try{for(const source of old.clips||[])source.stop()}catch{}
  mix()
}

// Speak several lines in order, each in its own language. Consecutive lines in
// the same language are joined into one utterance, because a reader that is
// stopped and restarted between two halves of a sentence stumbles; only a
// change of language starts a new segment. A line with no recording and no
// voice for its language is skipped rather than read by the wrong voice.
export function speakSeq(segments,onDone){
  const raw=(segments||[])
    .map(seg=>typeof seg==='string'?{text:seg}:seg)
    .filter(seg=>seg&&typeof seg.text==='string'&&seg.text.trim())
  const items=[]
  for(const seg of raw){
    const text=seg.text.trim()
    const last=items[items.length-1]
    if(last&&last.lang===seg.lang)last.text+=' '+text
    else items.push({text,lang:seg.lang})
  }
  if(!items.length)return false
  if(!sound||hidden())return false
  if(!context||context.state!=='running')unlockAudio()
  hush()
  const token=speechToken
  const begin=()=>{
    if(token!==speechToken||!sound||hidden())return
    sequence={items,index:0,onDone,token}
    speakOne(items[0],token)
  }
  // hush() 刚刚取消过一句时先让语音服务喘口气（macOS Chromium 在同一 tick
  // 内 cancel + speak 会把整个进程的语音服务卡死）。冷却期内若有更新的
  // say()/hush()，token 变化会让这次延迟启动变成空操作。
  const sinceCancel=lastCancelAt?Date.now()-lastCancelAt:Infinity
  if(sinceCancel<SPEECH_CANCEL_COOLDOWN_MS){
    // 冷却期内不挂 sequence：hush() 会把 token 推走，begin() 自然作废，
    // 残留的队列反而会让 nextInSequence() 推进一个并不存在的句子。
    setTimeout(begin,SPEECH_CANCEL_COOLDOWN_MS-sinceCancel)
    return true
  }
  begin()
  return true
}

// A spoken line is the same string the panel shows, so it goes through the same
// table the panel goes through. That is the whole reason display and narration
// cannot drift: there is one wording, translated once, and the two paths only
// differ in where the result is sent.
//
// A caller that names a language is teaching a word rather than narrating the
// island ("tap the clam" while the island speaks Chinese), and that line must
// stay in the language it was asked for.
export async function say(text,lang){
  const spoken=lines(text)
  return speakSeq((lang?spoken:spoken.map(line=>t(line))).map(line=>({text:line,lang})))
}

// A line written only in Latin letters and spaces is an English word or
// sentence even when the caller did not name a language: the diving vocabulary
// teaches "clownfish" while the island still narrates in Chinese, and a
// Mandarin voice reading that word is noise. Detecting it here keeps every
// caller from having to remember to pass the language for a single word.
const looksEnglish=phrase=>/^[a-z]+(?:[ -][a-z]+)*[.!?]?$/i.test(phrase)

function speakOne(segment,token){
  const phrase=segment.text
  const lang=segment.lang||(looksEnglish(phrase)?'en':undefined)
  if(phrase==='海之歌'){play('seaSong');nextInSequence();return}
  // A recording always wins: it carries the island's language and needs no
  // speech engine. Devices without one still hear every line.
  //
  // A line built at runtime has no recording of its own, but its pieces do:
  // "十二加上七，等于几？" is four clips played back to back, so the question is
  // still read in the child voice instead of the tablet's robotic one.
  //
  // playClips() waits for a recording that is still decoding rather than falling
  // through to the reader, and only gives up after CLIP_WAIT. When it gives up,
  // the reader takes over: a late line in the child voice is worth a short wait,
  // but a line that never arrives must still be spoken.
  try{
    const pieces=clipPieces(phrase,lang)
    if(pieces){
      const urls=pieces.map(piece=>clipUrl(piece,lang))
      // onFail returns the line to the reader below, so a recording that never
      // arrives is still spoken rather than replaced by a cue tone.
      if(playClips(urls,nextInSequence,()=>readAloud(phrase,lang,token)))return
    }
  }catch{}

  readAloud(phrase,lang,token)
}

// The device reader, used only when no recording exists or its decode failed.
// Never let the platform choose its default voice: it may be a network service.
// Some browsers publish the voice list asynchronously after the first tap.
function readAloud(phrase,lang,token){
  const chain=lang?chainOf(lang).voices:speechChain
  try{
    const synth=globalThis.speechSynthesis,Utterance=globalThis.SpeechSynthesisUtterance
    if(!synth?.getVoices||!Utterance){voiceCue();nextInSequence();return}
    function attempt(){
      if(token!==speechToken||!sound||hidden())return false
      const voice=localVoice(synth,chain)
      if(!voice)return false
      stopWaiting?.()
      const utterance=new Utterance(phrase)
      utterance.voice=voice
      utterance.lang=voice.lang
      utterance.rate=.91
      utterance.volume=.94
      const current={synth,utterance}
      // A started line proves the channel is open, so later taps stop priming.
      // Phones drop a blocked utterance without firing onstart, which is exactly
      // how a swallowed prompt stays distinguishable from a spoken one.
      utterance.onstart=()=>{voiceConfirmed=true}
      utterance.onend=utterance.onerror=()=>{
        if(narration!==current)return
        clearTimeout(current.timer)
        narration=null
        mix()
        nextInSequence()
      }
      narration=current
      mix()
      // Recover the music even if a suspended speech engine never sends onend.
      current.timer=setTimeout(()=>{
        if(narration===current)hush()
      },Math.max(9000,phrase.length*700))
      // Clear an externally paused global queue (we never call pause()
      // ourselves — on macOS Chromium that is the other process-wide wedge).
      try{ if(synth.paused&&typeof synth.resume==='function')synth.resume() }catch{}
      synth.speak(utterance)
      return true
    }
    if(attempt())return
    if(!synth.addEventListener){voiceCue();nextInSequence();return}
    // Android and iOS both publish the voice list after the page loads, and the
    // event is unreliable on phones: one may never fire, another fires before
    // any voice is usable. So poll the list as well and keep trying for longer
    // than the old single 1.4 s window.
    const ready=()=>{
      if(stopWaiting!==cancel||token!==speechToken||!sound||hidden())return
      try{if(attempt())cancel(false)}catch{hush()}
    }
    const cancel=expired=>{
      if(stopWaiting!==cancel)return
      stopWaiting=null
      clearTimeout(timeout)
      clearInterval(poll)
      synth.removeEventListener('voiceschanged',ready)
      if(expired){voiceCue();nextInSequence()}
    }
    let polls=0
    const poll=setInterval(()=>{
      if(++polls>16)return
      ready()
    },250)
    const timeout=setTimeout(()=>cancel(true),SPEECH_VOICE_WAIT_MS)
    stopWaiting=cancel
    synth.addEventListener('voiceschanged',ready)
  }catch{hush()}
}
