import test from 'node:test'
import assert from 'node:assert/strict'
import {startBloomPuzzle,bloomTitles,bloomLines} from '../src/bloomPuzzle.js'

function mount(level){
  const events=[],listeners=new Map(),voice=[]
  const view={
    style:{setProperty(){}},setAttribute(){},remove(){this.innerHTML=''},
    addEventListener:(type,fn)=>listeners.set(type,fn),
    removeEventListener:(type,fn)=>{if(listeners.get(type)===fn)listeners.delete(type)}
  }
  const host={ownerDocument:{createElement:()=>view},append(){}}
  const board=startBloomPuzzle(host,{level,play(){},speak:s=>voice.push(s),win:()=>events.push('win')})
  function click(dataset){
    listeners.get('click')?.({stopPropagation(){},target:{closest:()=>({dataset})}})
  }
  function pick(text){
    const item=Array.from(view.innerHTML.matchAll(/data-choice="(\d+)">([^<]+)/g)).find(m=>m[2]===String(text))
    assert.ok(item,'answer available: '+text)
    click({choice:item[1]})
  }
  return {events,view,listeners,click,pick,board,voice}
}
const routes=[
  [2], [2,4], ['fill',4], [2,6], ['fill','3 + 3',6], ['fill','3 + 3 + 3',9],
  ['2 + 2','2 × 2',4], ['fill','3 × 2',6], ['fill','3 × 3',9], ['fill','4 × 3',12]
]
test('ten star gardens teach counting, grouping, then multiplication without hidden stars',t=>{
  t.mock.timers.enable({apis:['setTimeout']})
  assert.equal(new Set(bloomTitles).size,10)
  for(const [level,route] of routes.entries()){
    const p=mount(level)
    const goal=route.at(-1)
    assert.equal(p.view.innerHTML.match(/class="bloom-star /g).length,goal)
    for(const answer of route){
      const line=p.voice.at(-1)
      p.board.repeat()
      assert.equal(p.voice.at(-1),line)
      p.board.hint()
      if(answer==='fill'){
        assert.match(p.view.innerHTML,/bloom-thirsty/)
        let count=0
        while(p.view.innerHTML.includes('data-flower')){
          const index=p.view.innerHTML.match(/data-flower="(\d+)"/)[1]
          const before=p.view.innerHTML.match(/bloom-empty/g).length
          p.click({flower:index})
          assert.equal((p.view.innerHTML.match(/bloom-empty/g)||[]).length,before-1)
          assert.ok(++count<=3)
        }
      }else{
        p.board.hint()
        const highlighted=p.view.innerHTML.match(/class="bloom-help" data-choice="\d+">([^<]+)/)?.[1]
        assert.equal(highlighted,String(answer))
        const choices=Array.from(p.view.innerHTML.matchAll(/data-choice="\d+">([^<]+)/g),m=>m[1])
        assert.ok(choices.length>=2&&choices.length<=3)
        assert.equal(new Set(choices).size,choices.length)
        p.pick(choices.find(v=>v!==String(answer)))
        p.pick(answer)
      }
    }
    assert.ok(p.board.complete)
    assert.match(p.view.innerHTML,new RegExp('一共 '+goal+' 颗星'))
    if(level<6)assert.doesNotMatch(p.view.innerHTML,/×/)
    else assert.ok(p.view.innerHTML.includes(route.at(-2)+' = '+goal))
    p.click({choice:'0'})
    assert.deepEqual(p.events,[])
    t.mock.timers.tick(3000)
    assert.deepEqual(p.events,['win'])
    assert.ok(p.voice.every(line=>bloomLines().includes(line)))
    p.board.dispose()
    assert.equal(p.listeners.size,0)
    assert.equal(p.view.innerHTML,'')
  }
})
test('leaving clears pending timers and replay starts with fresh petals',t=>{
  t.mock.timers.enable({apis:['setTimeout']})
  const p=mount(0)
  p.pick(2)
  p.board.dispose()
  t.mock.timers.tick(3000)
  assert.deepEqual(p.events,[])
  for(let i=0;i<2;i++){
    const fresh=mount(5)
    assert.equal(fresh.view.innerHTML.match(/bloom-empty/g).length,3)
    fresh.click({flower:'1'})
    assert.equal(fresh.view.innerHTML.match(/bloom-empty/g).length,2)
    fresh.board.dispose()
  }
  assert.throws(()=>mount(10))
})
