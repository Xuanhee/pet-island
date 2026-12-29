import test from 'node:test'
import assert from 'node:assert/strict'
import {chimesForLevel,createIce,turnIce,iceHint,startLogic,logicLines,logicTitles} from '../src/fairyLogic.js'

test('both sets have ten short titles and the text hints stay available',()=>{
  for(const titles of Object.values(logicTitles)){
    assert.equal(new Set(titles).size,10)
    assert.ok(titles.every(name=>name.length>=2&&name.length<=5))
  }
  assert.ok(logicLines().every(text=>text.trim()))
})

test('chime phrases vary and never put the same bell on two consecutive beats',()=>{
  for(let level=0;level<10;level++){
    const tunes=new Set()
    for(let k=0;k<48;k++){
      const {bells,sequence}=chimesForLevel(level,()=>k/48)
      assert.equal(new Set(bells).size,[2,2,3,3,3,3,4,4,4,5][level])
      assert.equal(sequence.length,[1,2,2,2,3,3,3,4,4,4][level])
      assert.equal(new Set(sequence).size,[1,2,2,2,2,3,3,3,4,4][level])
      sequence.forEach((bell,i)=>{
        assert.ok(bell>=0&&bell<bells.length)
        assert.notEqual(sequence[i-1],bell)
      })
      tunes.add(sequence.join(''))
    }
    assert.ok(tunes.size>=(level<2?2:6))
  }
})

// Exercise the actual demo, replay, hint and input timers without requiring audio.
function bells(t,level=9){
  t.mock.timers.enable({apis:['setTimeout']})
  const shape=chimesForLevel(level)
  const keys=Array.from({length:shape.bells.length},(_,i)=>({
    dataset:{bell:i},classList:{flags:new Set(),add(name){this.flags.add(name)},
      remove(...names){names.forEach(name=>this.flags.delete(name))}},
    closest(){return this}
  }))
  const slots=Array.from({length:shape.sequence.length},()=>({}))
  const view={
    addEventListener(name,f){this[name]=f},removeEventListener(name){delete this[name]},remove(){},
    querySelector(){return {}},querySelectorAll(q){return q==='.fl-bell'?keys:slots}
  }
  const host={ownerDocument:{createElement:()=>view},append(){}}
  const log={wins:0,tones:[],effects:[]}
  const board=startLogic(host,{level,id:1,win(){log.wins++},play:name=>log.effects.push(name),
    speak(){},tone:hz=>log.tones.push(hz)})
  const marked=cls=>keys.findIndex(key=>key.classList.flags.has(cls))
  return {board,slots,keys,log,marked,click:i=>view.click({target:keys[i]}),tick:ms=>t.mock.timers.tick(ms)}
}

for(let level=0;level<10;level++)test('chimes '+(level+1)+': touch at your own pace, with early icon and light guides',t=>{
  const {board,slots,keys,log,marked,click,tick}=bells(t,level)
  tick(2150)
  const sequence=slots.map(()=>{
    const i=marked('fl-ring')
    assert.ok(i>=0)
    tick(960)
    return i
  })
  tick(60000)
  assert.ok(keys.every(key=>!key.disabled))
  for(const [k,i] of sequence.entries()){
    assert.equal(marked('fl-clue'),level<2?i:-1)
    assert.equal(String(slots[k].innerHTML).startsWith('<svg'),level<3)
    if(k>0)assert.equal(slots[k-1].className,'fl-hit')
    board.hint()
    assert.equal(marked('fl-clue'),i)
    click(i)
    tick(1000)
  }
  assert.equal(log.wins,1)
  assert.deepEqual(log.tones.slice(sequence.length),log.tones.slice(0,sequence.length))
  board.dispose()
})

test('the visual demo matches the sound, locks early taps and preserves progress on retries and replay',t=>{
  const {board,slots,keys,log,marked,click,tick}=bells(t)
  click(2)
  assert.equal(log.tones.length,0)
  tick(2150)
  const phrase=[]
  for(let k=0;k<4;k++){
    phrase.push(marked('fl-ring'))
    assert.ok(phrase[k]>=0)
    assert.ok(keys.every(key=>key.disabled))
    assert.match(slots[k].innerHTML,/<svg/)
    tick(960)
  }
  const demo=log.tones.slice()
  assert.equal(demo.length,4)
  assert.ok(keys.every(key=>!key.disabled))
  assert.ok(slots.every((s,i)=>s.innerHTML===i+1))
  click(phrase[0])
  click(phrase[1])
  assert.equal(log.tones.length,5)
  tick(500)
  click(phrase[0])
  assert.deepEqual(log.effects,['retry'])
  tick(580)
  assert.equal(marked('fl-clue'),phrase[1])
  board.repeat()
  tick(360)
  for(let i=0;i<4;i++)tick(960)
  assert.deepEqual(log.tones.slice(-4),demo)
  assert.match(slots[0].innerHTML,/<svg/)
  for(let i=1;i<4;i++){
    board.hint()
    assert.equal(marked('fl-clue'),phrase[i])
    click(phrase[i])
    tick(500)
  }
  click(phrase[0])
  board.repeat()
  tick(4000)
  assert.equal(log.wins,1)
  assert.deepEqual(log.tones.slice(-3),demo.slice(1))
  board.dispose()
})
test('leaving during a wind chime demo cancels the remaining notes',t=>{
  const {board,log,tick}=bells(t)
  tick(2150)
  board.dispose()
  tick(5000)
  assert.equal(log.tones.length,1)
  assert.equal(log.wins,0)
})

// Check connected tiles from the rabbit independently with reciprocal edges.
function verifyIce({cells,path,lit,solved,cols}){
  const edges=cells.map((cell,i)=>{
    if(!cell)return []
    if(cell.fixed)return i===path[0]?[1]:[3]
    const start=cell.turn%4
    return [start,cell.straight?(start+2)%4:(start+1)%4]
  })
  const reached=[path[0]]
  for(const i of reached)for(const dir of edges[i]){
    const j=i+[-cols,1,cols,-1][dir]
    if(Math.abs(i%cols-j%cols)>1||reached.includes(j))continue
    if(edges[j]?.includes((dir+2)%4))reached.push(j)
  }
  assert.deepEqual(lit,reached)
  assert.equal(solved,reached.includes(path.at(-1)))
}

test('ten stages progress from one to nine taps and all routes recover after extra rotations',()=>{
  let seed=31
  const random=()=>((seed=seed*16807%2147483647)/2147483647)
  for(let level=0;level<10;level++){
    const layouts=new Set()
    for(let trial=0;trial<100;trial++){
      const b=createIce(level,random)
      layouts.add(b.path.join(','))
      assert.equal(b.solved,false)
      assert.equal(b.path.length,[3,4,5,5,6,7,7,7,9,10][level])
      assert.equal(new Set(b.path).size,b.path.length)
      assert.ok(b.cols<=6&&b.rows<=3)
      assert.equal(b.path[0]%b.cols,0)
      assert.equal(b.path.at(-1)%b.cols,b.cols-1)
      for(const i of [-1,0.5,NaN,b.path[0],b.path.at(-1),b.cells.indexOf(null),b.cells.length])
        assert.equal(turnIce(b,i),false)
      verifyIce(b)
      if(trial%2)for(let k=0;k<20;k++){
        turnIce(b,Math.floor(random()*b.cells.length))
        verifyIce(b)
      }
      let pieces=0,taps=0
      while(!b.solved){
        assert.ok(++pieces<=b.path.length-2)
        const {index,times}=iceHint(b)
        assert.ok(times>=1&&times<=3)
        if(trial%2===0)assert.ok(times<=2)
        taps+=times
        for(let left=times;left>0;left--){
          assert.deepEqual(iceHint(b),{index,times:left})
          assert.ok(turnIce(b,index))
          verifyIce(b)
        }
      }
      if(trial%2===0){
        assert.equal(pieces,[1,2,2,3,3,4,4,5,5,6][level])
        assert.equal(taps,[1,2,2,3,4,5,6,7,8,9][level])
      }
      assert.equal(iceHint(b),null)
      assert.deepEqual(b.lit,b.path)
      assert.equal(turnIce(b,b.path[1]),false)
    }
    assert.equal(layouts.size,[1,1,4,4,4,4,4,4,2,4][level])
  }
})
