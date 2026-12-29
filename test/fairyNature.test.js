import test from 'node:test'
import assert from 'node:assert/strict'
import {startNature,natureLines,natureTitles} from '../src/fairyNature.js'

const bank=new Set(natureLines())

function open(t,id,level){
  const events=[],voice=[],listeners=new Map()
  const view={
    addEventListener:(k,f)=>listeners.set(k,f),
    removeEventListener(k,f){if(listeners.get(k)===f)listeners.delete(k)},
    remove(){this.innerHTML=''}
  }
  const host={ownerDocument:{createElement:()=>view},append(){}}
  const board=startNature(host,{id,level,play:s=>events.push(s),speak:s=>voice.push(s),win:()=>events.push('win')})
  const click=dataset=>listeners.get('click')?.({stopPropagation(){},target:{closest:()=>({dataset})}})
  const send=n=>click({send:String(n)})
  const choices=()=>Array.from(view.innerHTML.matchAll(/data-pick="([^"]+)"/g),m=>m[1])
  function choose(value){
    assert.ok(choices().includes(String(value)),'available choice '+value)
    click({pick:String(value)})
  }
  function finish(){
    assert.equal(view.innerHTML,'')
    assert.equal(listeners.size,0)
    const count=voice.length
    board.hint()
    board.repeat()
    board.dispose()
    t.mock.timers.tick(4000)
    assert.equal(count,voice.length)
    assert.equal(events.at(-1),'win')
    assert.equal(events.filter(s=>s==='win').length,1)
    for(const text of voice)assert.ok(bank.has(text),'missing recording '+text)
  }
  assert.ok(voice[0])
  board.repeat()
  assert.equal(voice[0],voice[1])
  return {board,view,events,voice,choices,send,choose,finish}
}

test('there are ten named stages per fairy and no unplayable level can open',()=>{
  for(const id of [3,4]){
    assert.equal(new Set(natureTitles[id]).size,10)
    assert.ok(natureTitles[id].every(title=>title.length>=2&&title.length<=5))
    for(const level of [-1,.5,'1',10,NaN,null])assert.throws(()=>startNature({}, {id,level}),RangeError)
  }
  for(const line of bank)assert.ok(line&&!line.includes('undefined'))
})

test('seed, water, light and a pollinator teach two actions at a time with retry protection',t=>{
  t.mock.timers.enable({apis:['setTimeout']})
  for(const [level,steps] of [['seed','water'],['sun','bee']].entries()){
    const p=open(t,3,level)
    p.choose(level===0?'shell':'moon')
    p.choose(steps[0])
    assert.deepEqual(p.events,['retry'])
    t.mock.timers.tick(1000)
    assert.ok(p.view.innerHTML.includes('fn-glow" data-pick="'+steps[0]+'"'))
    for(const [n,choice] of steps.entries()){
      p.choose(choice)
      p.choose(choice)
      assert.equal(p.events.filter(e=>e==='correct').length,n+1)
      assert.match(p.view.innerHTML,/fn-cheer/)
      if(choice==='bee')assert.match(p.view.innerHTML,/i-berry/)
      t.mock.timers.tick(3000)
    }
    p.finish()
  }
})

test('food, homes, reverse matching, strawberry life and a mixed garden revisit have visual and spoken hints',t=>{
  t.mock.timers.enable({apis:['setTimeout']})
  for(const [level,expected] of [
    [2,['carrot','fish','flower']],[3,['hive','burrow','nest']],[4,['bee','bunny','parrot']],
    [5,['sprout','bloom','fruit']],[9,['pond','bloom','bee','夏天']]
  ]){
    const p=open(t,3,level),seen=[]
    for(let i=0;i<expected.length;i++){
      assert.equal(p.choices().length,level===2?2:3)
      p.board.hint()
      const target=p.view.innerHTML.match(/fn-glow" data-pick="([^"]+)"/)[1]
      seen.push(target)
      assert.ok(p.view.innerHTML.includes(p.voice.at(-1)))
      p.choose(target)
      if(level<5)assert.match(p.view.innerHTML,/fn-heart/)
      t.mock.timers.tick(2000)
    }
    assert.deepEqual(level<5?seen.sort():seen,level<5?expected.sort():expected)
    p.finish()
  }
})

test('observe each season, then go forward and backward across the year boundary',t=>{
  t.mock.timers.enable({apis:['setTimeout']})
  const seasons=['春天','夏天','秋天','冬天']
  for(const [level,delta] of [[6,0],[7,1],[8,-1]]){
    const p=open(t,3,level),seen=new Set()
    for(let n=0;n<4;n++){
      const from=Number(p.view.innerHTML.match(/fn-season-(\d)/)[1])
      seen.add(from)
      const to=(from+delta+4)%4
      assert.equal(p.choices().length,3)
      p.choose(seasons[to])
      assert.ok(p.view.innerHTML.includes('fn-season-'+to))
      t.mock.timers.tick(3000)
    }
    assert.equal(seen.size,4)
    p.finish()
  }
})

test('tiny sets of bubbles start at one, give counting clues and never exceed five',t=>{
  t.mock.timers.enable({apis:['setTimeout']})
  for(const level of [0,1]){
    const p=open(t,4,level)
    for(let i=0;i<3;i++){
      const count=p.view.innerHTML.match(/class="fn-pearl"/g).length
      assert.ok(count>=1&&count<=(level===0?3:5))
      assert.equal(p.choices().length,2+level)
      p.choose(p.choices().find(n=>Number(n)!==count))
      assert.equal(p.events.at(-1),'retry')
      t.mock.timers.tick(1000)
      p.board.hint()
      for(let j=1;j<=count;j++)assert.ok(p.view.innerHTML.includes('>'+j+'</i>'))
      p.choose(count)
      t.mock.timers.tick(2000)
    }
    p.finish()
  }
})

function solveSplit(t,p){
  const total=p.view.innerHTML.match(/class="fn-pearl"/g).length
  const target=Number(p.view.innerHTML.match(/<b>0 \/ (\d+)<\/b>/)[1])
  assert.ok(total<=10&&target>=1&&target<=4)
  p.board.hint()
  for(let i=0;i<target;i++){
    p.send(0)
    p.send(0)
    assert.ok(p.view.innerHTML.includes('<b>'+(i+1)+' / '+target+'</b>'))
    assert.equal(p.view.innerHTML.match(/class="fn-pearl"/g).length,total)
    t.mock.timers.tick(600)
  }
  assert.ok(p.view.innerHTML.includes(total+' ＝ ？ ＋ '+target))
  p.board.hint()
  p.choose(total-target)
  assert.ok(p.view.innerHTML.includes(total+' ＝ '+(total-target)+' ＋ '+target))
  t.mock.timers.tick(3000)
  return target
}
test('send one, then send several, preserving the sum and asking what remains',t=>{
  t.mock.timers.enable({apis:['setTimeout']})
  for(const [level,gifts] of [[2,[1,1]],[3,[2,2,3]]]){
    const p=open(t,4,level)
    for(const n of gifts)assert.equal(solveSplit(t,p),n)
    p.finish()
  }
})

function solveFrame(t,p,total){
  const gaps=p.view.innerHTML.match(/fn-empty/g).length
  assert.ok(p.view.innerHTML.includes('＝ '+total))
  const bad=p.choices().find(n=>Number(n)!==gaps)
  p.choose(bad)
  assert.ok(p.view.innerHTML.includes(Number(bad)>gaps?'多了':'还差'))
  t.mock.timers.tick(1000)
  p.board.hint()
  p.choose(gaps)
  assert.doesNotMatch(p.view.innerHTML,/fn-empty/)
  assert.equal(p.view.innerHTML.match(/fn-added/g).length,gaps)
  t.mock.timers.tick(2000)
  return gaps
}
test('fill one row, then two, and give bigger complements after practising small gaps',t=>{
  t.mock.timers.enable({apis:['setTimeout']})
  for(const level of [4,5,6]){
    const p=open(t,4,level)
    for(let i=0;i<3;i++){
      const gaps=solveFrame(t,p,level===4?5:10)
      assert.ok(level===6?gaps>=5:gaps<5)
    }
    p.finish()
  }
})

function solveShare(t,p,groups){
  const total=Number(p.view.innerHTML.match(/剩 (\d+)/)[1])
  const count=p.view.innerHTML.match(/data-send/g).length
  assert.equal(count,groups)
  assert.ok(total<=10)
  const size=total/count
  p.board.hint()
  for(let j=0;j<count;j++){
    for(let n=0;n<size;n++){
      p.send(j)
      t.mock.timers.tick(600)
    }
    if(!j){
      p.send(j)
      assert.ok(p.view.innerHTML.includes('剩 '+(total-size)))
      assert.equal(p.events.at(-1),'retry')
      t.mock.timers.tick(1000)
    }
  }
  assert.ok(p.view.innerHTML.includes(total+' ÷ '+count+' ＝ ？'))
  p.choose(size+1)
  t.mock.timers.tick(1000)
  p.board.hint()
  p.choose(size)
  assert.ok(p.view.innerHTML.includes(total+' ÷ '+count+' ＝ '+size))
  t.mock.timers.tick(3000)
}
test('share with two and three friends, never overfill a tray and match groups to division',t=>{
  t.mock.timers.enable({apis:['setTimeout']})
  for(const level of [7,8]){
    const p=open(t,4,level)
    for(let i=0;i<2;i++)solveShare(t,p,level===7?2:3)
    p.finish()
  }
})

test('the final bubble party combines gifts, ten-frame and sharing',t=>{
  t.mock.timers.enable({apis:['setTimeout']})
  const p=open(t,4,9)
  solveSplit(t,p)
  solveFrame(t,p,10)
  solveShare(t,p,2)
  p.finish()
})

test('leaving during a transition cancels pending actions and speech',t=>{
  t.mock.timers.enable({apis:['setTimeout']})
  for(const id of [3,4]){
    const p=open(t,id,id===3?0:2)
    if(id===3)p.choose('seed')
    else p.send(0)
    const spoken=p.voice.length
    p.board.dispose()
    p.board.repeat()
    p.board.hint()
    t.mock.timers.tick(4000)
    assert.equal(p.voice.length,spoken)
    assert.equal(p.view.innerHTML,'')
    assert.ok(!p.events.includes('win'))
  }
})
