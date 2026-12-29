import test from 'node:test'
import assert from 'node:assert/strict'
import {startWords,wordTitles,wordRound,wordLine,wordLines} from '../src/fairyWords.js'
import {icon} from '../src/icons.js'

const spoken=new Set(wordLines())
const options={0:[2,2,3,3,3,3,3,2,3,3],6:[2,2,3,3,2,2,3,2,2,3]}
const questionsPerRound={0:[2,3,3,3,3,3,3,2,2,3],6:[2,3,3,3,3,3,3,3,3,3]}
function allQuestions(id,level){
  const questions=new Map(),slots=new Set(),count=options[id][level]
  for(let n=0;n<30;n++){
    const round=wordRound(id,level,()=>n/30)
    assert.equal(round.length,questionsPerRound[id][level])
    const keys=round.map(q=>q.letter||q.title)
    assert.equal(new Set(keys).size,round.length)
    for(const [i,q] of round.entries()){
      questions.set(keys[i],q)
      for(const [part,s] of q.steps.entries()){
        assert.equal(s.choices.length,count)
        assert.equal(new Set(s.choices).size,count)
        assert.ok(s.choices.includes(s.answer))
        assert.ok(s.prompt&&s.clue&&!s.clue.includes('undefined'))
        assert.ok(spoken.has(wordLine(q,level,part)))
        assert.ok(spoken.has(s.clue+'。'))
        if(q.letter||q.mode==='chain')assert.ok(spoken.has((q.letter||q.second)+'。'))
        slots.add(s.choices.indexOf(s.answer))
      }
    }
  }
  assert.equal(slots.size,count)
  return questions
}

test('each teacher offers ten named short lessons with no hidden extra level',()=>{
  for(const id of [0,6]){
    assert.equal(wordTitles[id].length,10)
    assert.equal(new Set(wordTitles[id]).size,10)
    for(const title of wordTitles[id])assert.match(title,/^[\p{Script=Han}]{2,5}$/u)
    for(const level of [-1,10,0.5,'0'])assert.throws(()=>wordRound(id,level),RangeError)
  }
  assert.throws(()=>wordRound(1,0),RangeError)
  assert.ok(spoken.size>100)
  assert.ok(wordLines().every(s=>s.length>1&&!s.includes('undefined')))
})

test('rose garden starts with copying, adds tone and nasal finals, then combines two parts',()=>{
  const expected={
    兔:'tù',木:'mù',米:'mǐ',礼:'lǐ',狐:'hú',书:'shū',猫:'māo',狗:'gǒu',包:'bāo',泡:'pào',
    贝:'bèi',莓:'méi',心:'xīn',星:'xīng',饼:'bǐng',饭:'fàn',房:'fáng',章:'zhāng',篮:'lán',蜂:'fēng',汤:'tāng',苹:'píng'
  }
  const seen=new Set()
  for(let level=0;level<10;level++){
    for(const [letter,q] of allQuestions(0,level)){
      assert.equal(q.initial+q.final,expected[letter])
      assert.ok(q.word.includes(letter))
      assert.ok(icon(q.picture).includes('i-'+q.picture+'"'))
      assert.equal(!!q.guide,level===0||level===3)
      assert.deepEqual(q.steps.map(s=>s.part),level<3?['initial']:level<7?['final']:['initial','final'])
      if(level===3||level===7)assert.equal(q.final.length,1)
      if(level===4||level===8)assert.equal(q.final.length,2)
      if(level===5)assert.equal(new Set(q.steps[0].choices.map(c=>c.normalize('NFD').replace(/\p{Mark}/gu,''))).size,1)
      if(level===6||level===9)assert.match(q.final,/ng?$/)
      for(const step of q.steps){
        assert.equal(step.answer,q[step.part])
        for(const value of step.choices){
          if(step.part==='initial')assert.match(value,/^[a-z]+$/)
          else assert.equal(value.normalize('NFD').match(/\p{Mark}/gu)?.length,1)
        }
      }
      seen.add(letter)
    }
  }
  assert.deepEqual([...seen].sort(),Object.keys(expected).sort())
})

test('moon terrace teaches eight pictures before asking for characters and whole lines',()=>{
  const scenes=new Map(),filled=new Set(),finished=new Set()
  for(let level=0;level<10;level++){
    const rows=allQuestions(6,level)
    if(level<4)for(const [title,q] of rows)scenes.set(title,q)
    for(const [title,q] of rows){
      const s=q.steps[0]
      assert.equal(q.first.length,5)
      assert.equal(q.second.length,5)
      assert.equal(!!q.guide,level===4||level===7)
      assert.ok(scenes.has(title))
      if(level<4){
        assert.equal(q.mode,'scene')
        assert.equal(s.answer,title)
        assert.equal(s.clue,q.meaning)
        for(const option of s.choices)assert.ok(scenes.get(option).meaning)
      }else if(level<7){
        assert.equal(q.mode,'fill')
        assert.ok(q.second.includes(s.answer))
        assert.ok(s.clue.includes(q.second))
        filled.add(title)
      }else{
        assert.ok(filled.has(title))
        assert.equal(q.mode,'chain')
        assert.equal(s.answer,q.second)
        assert.ok(s.clue.includes(q.second[0]))
        assert.ok(!wordLine(q,level,0).includes(s.answer))
        finished.add(title)
      }
    }
  }
  assert.equal(scenes.size,8)
  assert.equal(filled.size,8)
  assert.equal(finished.size,8)
})

function mount(id,level){
  const played=[],speech=[],listeners=new Map()
  let wins=0
  const view={
    addEventListener:(key,handler)=>listeners.set(key,handler),
    removeEventListener:(key,handler)=>{if(listeners.get(key)===handler)listeners.delete(key)},
    remove(){this.innerHTML=''}
  }
  const host={ownerDocument:{createElement:()=>view},append(){}}
  const board=startWords(host,{id,level,win:()=>wins++,speak:text=>speech.push(text),play:sound=>played.push(sound)})
  const click=fw=>listeners.get('click')?.({stopPropagation(){},target:{closest:()=>({dataset:{fw}})}})
  const answer=()=>{
    board.hint()
    board.hint()
    return Number(view.innerHTML.match(/data-fw="(\d)" class="fw-help"/)[1])
  }
  return {played,speech,listeners,view,board,click,answer,wins:()=>wins}
}

test('each activity can be completed with hints, rejects double taps, and wins exactly once',t=>{
  t.mock.timers.enable({apis:['setTimeout']})
  for(const id of [0,6])for(let level=0;level<10;level++){
    const p=mount(id,level),n=questionsPerRound[id][level]*(id===0&&level>=7?2:1),count=options[id][level]
    assert.equal(p.speech.length,1)
    p.board.repeat()
    assert.equal(p.speech[0],p.speech[1])
    for(let i=0;i<n;i++){
      assert.equal(p.wins(),0)
      const html=p.view.innerHTML
      assert.equal(html.match(/data-fw=/g).length,count)
      assert.doesNotMatch(html,/undefined/)
      if(id===0)assert.equal(html.includes('fw-model'),level===0||level===3)
      if(id===6)assert.equal(html.match(/class="fw-picture"/g).length,level<4?count:1)
      const correct=p.answer()
      if(id===0)assert.match(p.view.innerHTML,/fw-model/)
      p.click((correct+1)%count)
      p.click(correct)
      assert.match(p.view.innerHTML,/fw-try/)
      assert.equal(p.played.at(-1),'retry')
      t.mock.timers.tick(500)
      p.click(correct)
      p.click(correct)
      assert.match(p.view.innerHTML,/fw-right/)
      assert.equal(p.played.length,2*i+2)
      if(id===0&&level>=7&&i%2===0){
        assert.equal(p.played.at(-1),'collect')
        assert.doesNotMatch(p.view.innerHTML,/fw-done/)
      }else assert.match(p.view.innerHTML,/fw-done/)
      t.mock.timers.tick(3000)
    }
    assert.equal(p.listeners.size,0)
    assert.equal(p.wins(),1)
    for(const text of p.speech)assert.ok(spoken.has(text),text)
    assert.equal(p.view.innerHTML,'')
  }
})

test('closing during feedback cancels pending narration and rewards, including on the last picture',t=>{
  t.mock.timers.enable({apis:['setTimeout']})
  const p=mount(6,2)
  for(let i=0;i<3;i++){
    p.click(p.answer())
    if(i<2)t.mock.timers.tick(3000)
  }
  p.board.dispose()
  p.board.dispose()
  const count=p.speech.length
  p.board.repeat()
  p.board.hint()
  t.mock.timers.tick(5000)
  assert.equal(p.speech.length,count)
  assert.equal(p.wins(),0)
  assert.equal(p.listeners.size,0)
  assert.equal(p.view.innerHTML,'')
})
