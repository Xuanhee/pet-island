import test from 'node:test'
import assert from 'node:assert/strict'
import {hasMusicScene,scoreStep} from '../src/musicScore.js'

const rooms=[
  ['island',8,98,['marimba','ukulele','bird']],
  ['home',6,68,['felt','harp','box','velvet']],
  ['store',8,114,['pizz','robot','wood']],
  ['library',8,67,['piano','harp','box']]
]
for(const [id,size,bpm,voices] of rooms){
  test(id+' score stays in time with finite pitches, rests and varied repeats',()=>{
    assert(hasMusicScene(id))
    const instruments=new Set(),passes=[]
    for(let pass=0;pass<4;pass++){
      const events=[]
      let t=0
      for(let j=0;j<size*32;j++){
        const dt=scoreStep(id,j+pass*size*32,(kind,key,len,volume,delay)=>{
          assert(Number.isInteger(key)&&key>=36&&key<=90)
          assert(len>.06&&len<5)
          assert(volume>0&&volume<.12)
          assert(delay>=0&&delay<1.1)
          instruments.add(kind)
          events.push([t+delay,kind,key,len])
        })
        assert(dt>.21&&dt<.47)
        t+=dt
      }
      assert(Math.abs(t-32*size*30/bpm)<1e-6)
      assert(events.length>120&&events.length<510)
      passes.push(events)
    }
    for(const kind of voices)assert(instruments.has(kind))
    assert.notDeepEqual(passes[0],passes[1])
  })
}

// Record Web Audio routing and automation without opening a speaker.
function audioHarness(t){
  const instances=[],intervals=new Map(),timeouts=new Map()
  let listener,handle=0
  const doc={hidden:false,addEventListener(event,fn){if(event==='visibilitychange')listener=fn}}
  const env=(key,value)=>{
    const old=Object.getOwnPropertyDescriptor(globalThis,key)
    Object.defineProperty(globalThis,key,{value,configurable:true})
    t.after(()=>old?Object.defineProperty(globalThis,key,old):delete globalThis[key])
  }
  function param(){
    const targets=[]
    return {
      targets,value:1,
      setValueAtTime(value,time){assert(Number.isFinite(value+time));this.value=value},
      setTargetAtTime(value,time,fade){targets.push({value,time,fade})},
      cancelScheduledValues(){},
      linearRampToValueAtTime(value,time){assert(Number.isFinite(value+time))},
      exponentialRampToValueAtTime(value,time){assert(value>0&&Number.isFinite(value+time))}
    }
  }
  const node=()=>({
    connect(dest){this.dest=dest},
    disconnect(){this.dest=null},
    start(at){this.at=at},
    stop(at){this.until=at}
  })
  class Audio{
    constructor(){
      this.destination={}
      this.state='running'
      this.currentTime=0
      this.gains=[]
      this.osc=[]
      instances.push(this)
    }
    createGain(){
      const g={...node(),gain:param()}
      this.gains.push(g)
      return g
    }
    createOscillator(){
      const o={...node(),frequency:param()}
      this.osc.push(o)
      return o
    }
  }
  env('AudioContext',Audio)
  env('document',doc)
  const synth=Object.assign(new EventTarget(),{
    voices:[{lang:'zh-CN',localService:true}],calls:[],cancelled:0,
    getVoices(){return this.voices},
    speak(u){this.calls.push(u)},
    cancel(){this.cancelled++}
  })
  env('speechSynthesis',synth)
  env('SpeechSynthesisUtterance',class{constructor(text){this.text=text}})
  t.mock.method(globalThis,'setInterval',cb=>{intervals.set(++handle,cb);return handle})
  t.mock.method(globalThis,'clearInterval',id=>intervals.delete(id))
  t.mock.method(globalThis,'setTimeout',(cb,ms=0)=>{timeouts.set(++handle,{cb,ms:Number(ms)||0});return handle})
  t.mock.method(globalThis,'clearTimeout',id=>timeouts.delete(id))
  return {
    instances,intervals,synth,
    hide(flag){doc.hidden=flag;listener()},
    tick(){for(const fn of intervals.values())fn()},
    finish(){for(const [id,t] of [...timeouts])if(timeouts.delete(id))t.cb()},
    advance(ms=0){for(const [id,t] of [...timeouts])if(t.ms<=ms&&timeouts.delete(id))t.cb()}
  }
}

test('only local Chinese voices read complete prompts and old callbacks cannot interrupt a new one',async t=>{
  const env=audioHarness(t)
  const {synth}=env
  const preferred={lang:'zh-CN',localService:true}
  synth.voices=[
    {lang:'zh-CN',localService:false},{lang:'zh-CN'},
    {lang:'en-US',localService:true},{lang:'zh-TW',localService:true},preferred
  ]
  const {configureAudio,say,SPEECH_CANCEL_COOLDOWN_MS}=await import('../src/sound.js?local')
  configureAudio({music:true})
  const prompt='一百减去七十六，等于几？'
  await say(prompt)
  const [first]=synth.calls
  assert.equal(first.text,prompt)
  assert.equal(first.voice,preferred)
  assert.equal(first.lang,'zh-CN')
  const second=say(['算对啦！','再来一次吧！'])
  assert.equal(synth.cancelled,1)
  assert.equal(synth.calls.length,1,'the next prompt waits for the cancel cooldown')
  env.advance(SPEECH_CANCEL_COOLDOWN_MS)
  await second
  assert.equal(synth.calls[1].text,'算对啦！ 再来一次吧！')
  const [,music]=env.instances[0].gains
  first.onerror()
  assert.equal(music.gain.targets.at(-1).value,.18)
  synth.calls[1].onend()
  assert.equal(music.gain.targets.at(-1).value,.52)
  env.finish()
  assert.equal(synth.cancelled,1)
})

test('a cancelled prompt waits one cooldown and only the newest prompt survives',async t=>{
  const env=audioHarness(t)
  const {synth}=env
  const {say,hush,SPEECH_CANCEL_COOLDOWN_MS}=await import('../src/sound.js?cooldown')
  await say('第一句')
  assert.equal(synth.calls.length,1)
  const second=say('第二句')
  assert.equal(synth.cancelled,1)
  assert.equal(synth.calls.length,1,'no same-tick cancel → speak on macOS Chromium')
  const third=say('第三句')
  env.advance(SPEECH_CANCEL_COOLDOWN_MS)
  await Promise.all([second,third])
  assert.deepEqual(synth.calls.map(u=>u.text),['第一句','第三句'],'only the newest prompt survives')
  hush()
})

test('a page-change hush also cools down and a paused speech queue is resumed',async t=>{
  const env=audioHarness(t)
  const {synth}=env
  const {say,hush,SPEECH_CANCEL_COOLDOWN_MS}=await import('../src/sound.js?page-cooldown')
  await say('上一页')
  hush()
  const next=say('新页面')
  assert.equal(synth.calls.length,1,'hush() in show() also defers the next speak')
  synth.paused=true
  let resumed=0
  synth.resume=()=>{synth.paused=false;resumed++}
  env.advance(SPEECH_CANCEL_COOLDOWN_MS)
  await next
  assert.equal(resumed,1,'an externally paused global queue is resumed before speak')
  assert.deepEqual(synth.calls.map(u=>u.text),['上一页','新页面'])
  hush()
})

test('slow voice startup survives beyond the old 1400ms cutoff',async t=>{
  const env=audioHarness(t)
  const {synth}=env
  synth.voices=[]
  const {say,hush}=await import('../src/sound.js?slow-voices')
  say('慢一点也有声音')
  env.advance(1500)
  assert.equal(synth.calls.length,0,'still waiting for a local voice')
  synth.voices=[{lang:'zh-CN',localService:true}]
  synth.dispatchEvent(new Event('voiceschanged'))
  assert.deepEqual(synth.calls.map(u=>u.text),['慢一点也有声音'],'the delayed voice still reads the latest prompt')
  hush()
})

test('missing local voices leave effects available without a network request or default voice',async t=>{
  const env=audioHarness(t)
  const {synth}=env
  synth.voices=[{lang:'zh-CN',localService:false},{lang:'zh-Hans',localService:false},{lang:'fr',localService:true}]
  const fetch=t.mock.method(globalThis,'fetch',async ()=>{})
  const {unlockAudio,play,say}=await import('../src/sound.js?no-reader')
  unlockAudio()
  const [ctx]=env.instances
  await say('要开始答题吗？')
  env.finish()
  synth.voices.push({lang:'zh',localService:true})
  synth.dispatchEvent(new Event('voiceschanged'))
  delete globalThis.speechSynthesis
  await say('要去钓数字小鱼吗？')
  play('tap')
  const count=ctx.osc.length
  assert.ok(count>0)
  await say('海之歌')
  assert.ok(ctx.osc.length>count)
  assert.equal(synth.calls.length,0)
  assert.equal(fetch.mock.callCount(),0)
})

test('late voice discovery respects hush, mute, hidden tabs and the latest prompt',async t=>{
  const env=audioHarness(t)
  const {synth}=env
  const {configureAudio,say,hush}=await import('../src/sound.js?late')
  for(const cancel of [hush,()=>env.hide(true),()=>configureAudio({sound:false})]){
    synth.voices=[]
    await say('开始吧！')
    cancel()
    env.hide(false)
    configureAudio({sound:true})
    synth.voices=[{lang:'zh-TW',localService:true}]
    synth.dispatchEvent(new Event('voiceschanged'))
    assert.equal(synth.calls.length,0)
  }
  synth.voices=[]
  await say('开始吧！')
  await say('准备好了吗？')
  synth.voices=[{lang:'cmn-Hans-CN',localService:true}]
  synth.dispatchEvent(new Event('voiceschanged'))
  synth.dispatchEvent(new Event('voiceschanged'))
  assert.deepEqual(synth.calls.map(u=>u.text),['准备好了吗？'])
  env.hide(true)
  assert.equal(synth.cancelled,1)
})

test('speech errors and stalled engines restore normal music volume',async t=>{
  const env=audioHarness(t)
  const {synth}=env
  const {configureAudio,say,SPEECH_CANCEL_COOLDOWN_MS}=await import('../src/sound.js?restore')
  configureAudio({music:true})
  await say('出发吧！')
  const [,music]=env.instances[0].gains
  synth.calls[0].onerror()
  assert.equal(music.gain.targets.at(-1).value,.52)
  await say('再试一次吧！')
  env.finish()
  assert.equal(synth.cancelled,1)
  assert.equal(music.gain.targets.at(-1).value,.52)
  synth.speak=()=>{throw Error('unavailable')}
  // env.finish() above ran the narration watchdog → hush(), so the next say
  // waits out the same cancel cooldown as a real interruption.
  const last=say('又见面啦！')
  env.advance(SPEECH_CANCEL_COOLDOWN_MS)
  await last
  assert.equal(music.gain.targets.at(-1).value,.52)
})

test('intro, crossfades, ducking, mute, visibility and scene reuse share one audio clock',async t=>{
  const env=audioHarness(t)
  const {configureAudio,unlockAudio,setMusicScene,say,hush,play}=await import('../src/sound.js')
  configureAudio({music:true})
  assert.equal(env.instances.length,0)
  unlockAudio()
  const [ctx]=env.instances
  assert.equal(env.intervals.size,1)
  const [effects,music]=ctx.gains
  // The opening E5 pluck still sounds before the first scene change.
  assert(Math.abs(ctx.osc[0].frequency.value-659.255)<.01)
  const intro=ctx.osc[0].dest.dest
  assert.equal(intro.dest,music)
  ctx.currentTime=.57
  setMusicScene('island')
  const island=ctx.osc.at(-1).dest.dest
  assert.notEqual(island,intro)
  assert.equal(island.dest,music)
  assert.equal(intro.gain.targets.at(-1).value,0)
  assert.equal(island.gain.targets.at(-1).value,1)
  const count=ctx.osc.length
  setMusicScene('island')
  setMusicScene('constructor')
  assert.equal(ctx.osc.length,count)
  assert.equal(env.intervals.size,1)
  env.finish()
  assert.equal(intro.dest,null)
  play('tap')
  assert.equal(ctx.osc.at(-1).dest.dest,effects)
  await say('答对啦！得到3个金币。')
  assert.equal(env.synth.calls.length,1)
  assert.equal(env.synth.calls[0].text,'答对啦！得到3个金币。')
  assert.equal(music.gain.targets.at(-1).value,.18)
  setMusicScene('home')
  assert.equal(music.gain.targets.at(-1).value,.18)
  assert.equal(env.synth.cancelled,0)
  hush()
  assert.equal(env.synth.cancelled,1)
  assert.equal(music.gain.targets.at(-1).value,.52)
  configureAudio({music:false})
  assert.equal(env.intervals.size,0)
  const idle=ctx.osc.length
  setMusicScene('store')
  env.tick()
  assert.equal(ctx.osc.length,idle)
  play('tap')
  assert.equal(ctx.osc.length,idle) // tap debounce at the same timestamp
  ctx.currentTime+=.63
  play('tap')
  assert.equal(ctx.osc.length,idle+1)
  configureAudio({music:true})
  assert.equal(env.intervals.size,1)
  env.hide(true)
  assert.equal(env.intervals.size,0)
  const hiddenCount=ctx.osc.length
  setMusicScene('library')
  play('open')
  assert.equal(ctx.osc.length,hiddenCount)
  env.hide(false)
  assert.equal(env.intervals.size,1)
  const library=ctx.osc.at(-1).dest.dest
  for(let i=0;i<120;i++){ctx.currentTime+=.16;env.tick()}
  assert.equal(ctx.osc.at(-1).dest.dest,library)
  assert(ctx.osc.every(o=>Number.isFinite(o.until)&&o.until>o.at))
  configureAudio({sound:false})
  // Narration and effects mute on their own; the score keeps its own switch.
  assert.equal(env.intervals.size,1)
  assert.equal(music.gain.targets.at(-1).value,.52)
  assert.equal(effects.gain.targets.at(-1).value,0)
  configureAudio({music:false})
  assert.equal(env.intervals.size,0)
  assert.equal(music.gain.targets.at(-1).value,0)
  configureAudio({sound:true})
  assert.equal(env.intervals.size,0)
  assert.equal(effects.gain.targets.at(-1).value,.73)
  assert.equal(env.instances.length,1)
  env.finish()
})

test('the first tap primes speech with a real silent syllable, not an empty line',async t=>{
  const env=audioHarness(t)
  const {synth}=env
  const {primeVoice}=await import('../src/sound.js?prime')
  primeVoice(true)
  assert.equal(synth.calls.length,1,'the primer must reach the engine')
  const primer=synth.calls[0]
  assert.ok(primer.text.trim().length>0,'iOS drops an empty utterance without opening the channel')
  assert.equal(primer.volume,0,'the primer stays inaudible')
  assert.equal(primer.lang,'zh-CN')
  // Priming is idempotent: later taps must not stack silent utterances.
  primeVoice(true)
  primeVoice(true)
  assert.equal(synth.calls.length,1)
})

test('a load-time call warms the voice list without spending the first tap',async t=>{
  const env=audioHarness(t)
  const {synth}=env
  const {primeVoice}=await import('../src/sound.js?warm')
  // start() runs before any gesture. The engine would discard a primer here,
  // so nothing may be spoken and, above all, nothing may latch.
  primeVoice()
  assert.equal(synth.calls.length,0,'no primer outside a gesture')
  // The first real tap must still get a working primer.
  primeVoice(true)
  assert.equal(synth.calls.length,1,'the tap still primes after a load-time call')
  assert.ok(synth.calls[0].text.trim().length>0)
})

test('one tap that fires pointerdown and touchend primes only once',async t=>{
  const env=audioHarness(t)
  const {synth}=env
  const {primeVoice}=await import('../src/sound.js?debounce')
  primeVoice(true)
  primeVoice(true)
  primeVoice(true)
  assert.equal(synth.calls.length,1,'a doubled event must not queue extra silent lines')
})

test('a swallowed primer is retried on the next tap, capped so it cannot pile up',async t=>{
  const env=audioHarness(t)
  const {synth}=env
  const {primeVoice,say}=await import('../src/sound.js?retry')
  // The tap debounce reads the wall clock, so pin it before the first call.
  t.mock.timers.enable({apis:['Date'],now:0})
  // Nothing ever reports onstart, so the channel is never confirmed.
  primeVoice(true)
  assert.equal(synth.calls.length,1)
  // Waiting out the tap debounce lets the next tap try again.
  t.mock.timers.tick(900)
  primeVoice(true)
  assert.equal(synth.calls.length,2,'an unconfirmed primer is retried')
  t.mock.timers.tick(900)
  primeVoice(true)
  assert.equal(synth.calls.length,3)
  t.mock.timers.tick(900)
  primeVoice(true)
  assert.equal(synth.calls.length,3,'retries stop so a voiceless device stays quiet')
  // A spoken line confirms the channel and ends priming for good.
  synth.voices=[{lang:'zh-CN',localService:true}]
  await say('我们去沙滩挖蛤蜊吧！')
  const line=synth.calls.at(-1)
  assert.ok(line.text.includes('蛤蜊'))
  line.onstart()
  t.mock.timers.tick(900)
  primeVoice(true)
  assert.equal(synth.calls.length,4,'a confirmed channel stops priming')
})

test('a phone that publishes its voice list late still reads the prompt',async t=>{
  const env=audioHarness(t)
  const {synth}=env
  const {say}=await import('../src/sound.js?poll')
  synth.voices=[]
  await say('我们去沙滩挖蛤蜊吧！')
  assert.equal(synth.calls.length,0,'nothing to read yet')
  // The event never fires; only the poll can discover the voice.
  synth.voices=[{lang:'zh-CN',localService:true}]
  env.tick()
  assert.deepEqual(synth.calls.map(u=>u.text),['我们去沙滩挖蛤蜊吧！'])
  // The poll stops once the prompt has been delivered.
  env.tick()
  assert.equal(synth.calls.length,1)
})

test('a phone with no Chinese reader still gets the fallback cue, once',async t=>{
  const env=audioHarness(t)
  const {synth}=env
  const {say}=await import('../src/sound.js?cue')
  synth.voices=[]
  await say('该睡觉啦！')
  for(let i=0;i<20;i++)env.tick()
  env.finish()
  assert.equal(synth.calls.length,0)
  assert.equal(env.instances.length,1,'the cue needs a live audio context')
  assert.ok(env.instances[0].osc.length>0,'a two-note cue replaces the missing voice')
})

test('the soft reminder chime is registered and emits notes when unlocked',async t=>{
  const env=audioHarness(t)
  const {configureAudio,unlockAudio,play}=await import('../src/sound.js?remind')
  configureAudio({sound:true,music:false})
  unlockAudio()
  const [ctx]=env.instances
  const before=ctx.osc.length
  play('remind')
  const added=ctx.osc.length-before
  assert.ok(added>=4,'remind should play its two soft notes')
  const unknown=ctx.osc.length
  play('not-a-sound')
  assert.equal(ctx.osc.length,unknown,'unknown sound names stay silent')
})

test('diving words use only a local English voice, even when remote voices appear first',async t=>{
  const {synth}=audioHarness(t)
  const local={lang:'en-US',localService:true}
  synth.voices=[{lang:'en-GB',localService:false},{lang:'zh-CN',localService:true}]
  const {say,hush}=await import('../src/sound.js?diving-words')
  await say('clownfish')
  assert.equal(synth.calls.length,0)
  synth.voices.push(local)
  synth.dispatchEvent(new Event('voiceschanged'))
  assert.equal(synth.calls.length,1)
  assert.equal(synth.calls[0].voice,local)
  assert.equal(synth.calls[0].text,'clownfish')
  hush()
})
