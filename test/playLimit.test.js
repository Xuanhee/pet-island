import test from 'node:test'
import assert from 'node:assert/strict'
import {pbkdf2Sync,webcrypto} from 'node:crypto'
import {createPlayLimit} from '../src/playLimit.js'

const min=60000,pin='067523'
function device(at=new Date(2026,0,10,8).getTime()){
  const db=new Map()
  const storage={getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,v)}
  function tab(options={}){
    const doc=new EventTarget(),win=new EventTarget(),events=[]
    const control=createPlayLimit({storage,now:()=>at,doc,win,autoTick:false,
      onChange:state=>events.push(state),...options})
    function visibility(hidden){
      doc.hidden=hidden
      doc.dispatchEvent(new Event('visibilitychange'))
    }
    return {...control,visibility,win,events}
  }
  return {tab,db,storage,advance:ms=>{at+=ms}}
}

test('only foreground play accrues; repeat starts, hiding, page cache and reload keep elapsed time',()=>{
  const d=device(),c=d.tab()
  d.advance(min)
  assert.equal(c.snapshot().usedMs,0)
  assert.equal(c.start().limit,120)
  d.advance(707)
  assert.equal(c.start().usedMs,707)
  d.advance(194)
  c.visibility(true)
  d.advance(8*min)
  assert.equal(c.snapshot().usedMs,901)
  c.visibility(false)
  d.advance(100)
  c.win.dispatchEvent(new Event('pagehide'))
  d.advance(13*min)
  assert.equal(c.snapshot().usedMs,1001)
  c.win.dispatchEvent(new Event('pageshow'))
  d.advance(200)
  assert.equal(c.pause().usedMs,1201)
  d.advance(5*min)
  c.start()
  d.advance(350)
  c.dispose()
  d.advance(60*min)
  c.visibility(false)
  assert.equal(d.tab().start().usedMs,1551)
})

test('a delayed update stops at the limit, raising or cutting minutes never refunds time',async()=>{
  const d=device(),c=d.tab()
  c.start()
  d.advance(17*min)
  assert.ok((await c.configure({pin,limit:20})).ok)
  d.advance(3*min-1)
  assert.equal(c.snapshot().remainingMs,1)
  d.advance(1)
  assert.equal(c.snapshot().locked,true)
  d.advance(20*min)
  assert.ok((await c.configure({pin,limit:30})).ok)
  assert.equal(c.snapshot().remainingMs,10*min)
  d.advance(5*min)
  assert.ok((await c.configure({pin,limit:0})).ok)
  assert.equal(c.snapshot().usedMs,25*min)
  assert.equal(c.snapshot().locked,true)
  assert.ok((await c.configure({pin,limit:24})).ok)
  assert.equal(c.snapshot().locked,true)
  assert.ok((await c.configure({pin,limit:26})).ok)
  assert.equal(c.snapshot().remainingMs,min)
  d.advance(15*min)
  assert.equal(c.snapshot().usedMs,26*min)
  assert.equal(c.snapshot().locked,true)
  assert.equal(c.events.at(-1).locked,false) // snapshot is a synchronous read without UI callbacks.
  assert.equal(c.pause().locked,true)
  assert.equal(c.events.at(-1).locked,true)
})

test('120-minute maximum is enforced without any parent setup, even after a reload',()=>{
  const d=device(),c=d.tab()
  c.start()
  d.advance(121*min)
  assert.deepEqual(c.snapshot(),{
    day:'2026-1-10',limit:120,remainingMs:0,usedMs:120*min,locked:true,hasPin:false,storageOk:true,
    level:null,rewards:null,exp:null,coins:null,tickets:null
  })
  c.dispose()
  assert.equal(d.tab().start().locked,true)
})

test('tick schedules the last partial second and notifies at expiry',t=>{
  let timer
  t.mock.method(globalThis,'setTimeout',(fn,ms)=>{timer={fn,ms};return timer})
  t.mock.method(globalThis,'clearTimeout',()=>{timer=null})
  const d=device(),c=d.tab({autoTick:true})
  c.start()
  assert.equal(timer.ms,1000)
  d.advance(120*min-83)
  timer.fn()
  assert.equal(timer.ms,83)
  assert.equal(c.events.at(-1).remainingMs,83)
  d.advance(83)
  timer.fn()
  assert.equal(c.events.at(-1).locked,true)
  c.dispose()
  assert.equal(timer,null)
})

test('adjacent, overlapping and out-of-order intervals are counted as the union of active tabs',()=>{
  const d=device(),a=d.tab(),b=d.tab()
  a.start()
  d.advance(314)
  b.start()
  d.advance(50)
  b.pause()
  d.advance(87)
  b.start()
  d.advance(142)
  b.pause()
  d.advance(31)
  assert.equal(a.pause().usedMs,624)
  d.advance(1000)
  b.start()
  d.advance(500)
  a.start()
  d.advance(400)
  assert.equal(b.pause().usedMs,624+900)
  d.advance(160)
  assert.equal(a.pause().usedMs,624+1060)
  assert.equal(d.tab().snapshot().usedMs,1684)
})

test('another tab can change the limit at rest without changing game progress',async()=>{
  const d=device(),a=d.tab(),b=d.tab()
  const check=()=>a.win.dispatchEvent(new Event('storage'))
  d.storage.setItem('game-progress','one')
  a.start()
  d.advance(10*min)
  a.snapshot()
  assert.ok((await b.configure({pin,limit:10})).ok)
  check()
  assert.equal(a.events.at(-1).locked,true)
  assert.equal(d.storage.getItem('game-progress'),'one')
  d.storage.setItem('game-progress','new')
  d.advance(20*min)
  assert.ok((await b.configure({pin,limit:11})).ok)
  check()
  assert.equal(a.events.at(-1).remainingMs,min)
  d.advance(min)
  assert.equal(a.snapshot().locked,true)
})

test('midnight uses local calendar boundaries and does not reset a zero budget or the PIN',async()=>{
  const d=device(new Date(2026,11,31,23,59,58).getTime()),c=d.tab()
  assert.ok((await c.configure({pin,limit:22})).ok)
  c.start()
  d.advance(1100)
  assert.equal(c.snapshot().usedMs,1100)
  d.advance(2200)
  assert.deepEqual(c.snapshot(),{
    day:'2027-1-1',limit:22,usedMs:1300,remainingMs:22*min-1300,locked:false,hasPin:true,storageOk:true,
    level:null,rewards:null,exp:null,coins:null,tickets:null
  })
  assert.ok((await c.configure({pin,limit:0})).ok)
  d.advance(24*60*min)
  assert.equal(c.snapshot().locked,true)
  assert.equal(c.snapshot().usedMs,0)
  assert.ok((await c.configure({pin,limit:1})).ok)
  d.advance(2*min)
  assert.equal(c.snapshot().locked,true)
  d.advance(24*60*min)
  assert.equal(c.snapshot().remainingMs,min)
})

test('PIN setup, authenticated changes and recovery from ordinary HTTP use the same salted KDF',async()=>{
  const d=device(),normal=d.tab({crypto:webcrypto})
  const http=d.tab({crypto:{getRandomValues:a=>webcrypto.getRandomValues(a)}})
  assert.equal((await normal.verify(pin)).ok,false)
  for(const bad of [1,'abcde','1 234','000','1234567','1234\n','']){
    assert.equal((await normal.configure({pin:bad,limit:12})).ok,false)
  }
  for(const bad of [null,121,-1,0.1,'0',true,undefined]){
    assert.equal((await normal.configure({pin,limit:bad})).ok,false)
  }
  assert.deepEqual(await http.configure({pin,limit:5}),{ok:true})
  const data=JSON.parse(d.storage.getItem('paw.public.family.v1'))
  assert.deepEqual(Object.keys(data).sort(),['digest','limit','salt'])
  assert.equal(data.digest,pbkdf2Sync(pin,Buffer.from(data.salt,'hex'),100000,32,'sha256').toString('hex'))
  assert.ok((await normal.verify(pin)).ok)
  assert.equal((await normal.configure({pin:'1234',limit:120})).ok,false)
  assert.equal((await normal.configure({pin,newPin:'abcd',limit:120})).ok,false)
  assert.equal(normal.snapshot().limit,5)
  assert.ok((await normal.configure({pin,newPin:'0888',limit:11})).ok)
  assert.notEqual(data.salt,JSON.parse(d.storage.getItem('paw.public.family.v1')).salt)
  assert.equal((await normal.verify(pin)).ok,false)
  assert.ok((await http.verify('0888')).ok)
  assert.equal(http.snapshot().limit,11)
})

test('parent settings can also carry difficulty, reward count, experience and coins',async()=>{
  const d=device(),c=d.tab()
  assert.deepEqual(await c.configure({pin,limit:30,level:'20',rewards:15,exp:120,coins:340}),{ok:true})
  const state=c.snapshot()
  assert.equal(state.limit,30)
  assert.equal(state.level,'20')
  assert.equal(state.rewards,15)
  assert.equal(state.exp,120)
  assert.equal(state.coins,340)
  const saved=JSON.parse(d.storage.getItem('paw.public.family.v1'))
  assert.equal(saved.level,'20')
  assert.equal(saved.exp,120)
  for(const level of ['30','',null,1])
    assert.equal((await c.configure({pin,limit:30,level})).ok,false)
  for(const rewards of [0,7,25,'10',null])
    assert.equal((await c.configure({pin,limit:30,rewards})).ok,false)
  for(const tickets of [-1,1.5,'9',null,10000])
    assert.equal((await c.configure({pin,limit:30,tickets})).ok,false)
  assert.ok((await c.configure({pin,limit:30,tickets:5})).ok)
  assert.equal(c.snapshot().tickets,5)
  for(const exp of [-1,1.5,'10',null,1000000])
    assert.equal((await c.configure({pin,limit:30,exp})).ok,false)
  for(const coins of [-5,2.5,'9',null,10000000])
    assert.equal((await c.configure({pin,limit:30,coins})).ok,false)
  assert.equal(c.snapshot().exp,120)
  assert.ok((await c.configure({pin,limit:31})).ok)
  assert.equal(c.snapshot().exp,120)
  assert.ok((await c.configure({pin,limit:31,exp:0,coins:0})).ok)
  assert.equal(c.snapshot().exp,0)
  assert.equal(c.snapshot().coins,0)
})

test('unavailable, corrupt or full storage never grants unlimited play',async()=>{
  const d=device()
  const bad=d.tab({storage:{getItem(){throw Error()}}})
  assert.equal(bad.start().storageOk,false)
  assert.equal((await bad.configure({pin,limit:88})).ok,false)
  d.storage.setItem('paw.public.family.v1','{}')
  assert.equal(d.tab().start().locked,true)
  d.db.clear()
  d.storage.setItem('paw.public.minutes.v1','broken')
  assert.equal(d.tab().start().storageOk,false)
  d.db.clear()
  const c=d.tab()
  c.start()
  d.storage.setItem=()=>{throw Error()}
  d.advance(1)
  assert.equal(c.snapshot().locked,true)
})

test('an outstanding authorization cannot overwrite an updated password',async()=>{
  const d=device(),a=d.tab(),b=d.tab()
  assert.ok((await a.configure({pin,limit:5})).ok)
  let resume
  const gate=new Promise(resolve=>{resume=resolve})
  const slow=d.tab({crypto:{
    getRandomValues:bytes=>webcrypto.getRandomValues(bytes),
    subtle:{
      async importKey(...args){await gate;return webcrypto.subtle.importKey(...args)},
      deriveBits:(...args)=>webcrypto.subtle.deriveBits(...args)
    }
  }})
  const older=slow.configure({pin,newPin:'3111',limit:100})
  assert.ok((await b.configure({pin,newPin:'9167',limit:1})).ok)
  resume()
  assert.equal((await older).ok,false)
  assert.equal(a.snapshot().limit,1)
  assert.ok((await a.verify('9167')).ok)
})

