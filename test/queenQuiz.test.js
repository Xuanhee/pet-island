import test from 'node:test'
import assert from 'node:assert/strict'
import {icon} from '../src/icons.js'
import {queenQuizForDay,startQueenQuiz} from '../src/queenQuiz.js'

function date(offset){
  const d=new Date(Date.UTC(2028,1,12+offset))
  return [d.getUTCFullYear(),d.getUTCMonth()+1,d.getUTCDate()].join('-')
}

test('50 calendar days across leap day offer 150 distinct questions with stable choices',()=>{
  const subjects=new Set(),kinds=new Set(),answers=new Set()
  for(let n=0;n<50;n++){
    const day=date(n),questions=queenQuizForDay(day)
    assert.deepEqual(queenQuizForDay(day),questions)
    assert.deepEqual(queenQuizForDay(date(n+50)),questions)
    assert.equal(questions.length,3)
    assert.match(questions[0].kind,/^(word|image)$/)
    assert.match(questions[1].kind,/^(character|pinyin)$/)
    assert.match(questions[2].kind,/^(complete|opposite)$/)
    for(const q of questions){
      assert.ok(q.prompt&&q.subject&&q.hint)
      assert.equal(q.choices.length,3)
      assert.equal(new Set(q.choices).size,3)
      assert.ok(q.choices.includes(q.answer))
      if(q.kind==='word')assert.match(icon(q.subject),new RegExp('i-'+q.subject+'"'))
      if(q.kind==='image')for(const id of q.choices)assert.match(icon(id),new RegExp('i-'+id+'"'))
      if(q.kind==='complete')assert.match(q.subject,/^\p{Script=Han}□$/u)
      if(q.kind==='complete'||q.kind==='opposite')for(const choice of q.choices)assert.match(choice,/^\p{Script=Han}$/u)
      subjects.add(q.kind+q.subject)
      kinds.add(q.kind)
    }
    answers.add(questions.map(q=>q.choices.indexOf(q.answer)).join(''))
  }
  assert.equal(subjects.size,150)
  assert.equal(kinds.size,6)
  assert.equal(answers.size,6)
})

function mount(index=0,save=()=>true){
  const day='2026-12-19',questions=queenQuizForDay(day)
  const listeners=new Map(),events=[]
  const surface={
    addEventListener:(name,fn)=>listeners.set(name,fn),
    removeEventListener:(name,fn)=>{if(listeners.get(name)===fn)listeners.delete(name)}
  }
  const view={...surface,setAttribute(){},remove(){this.innerHTML=''}}
  const host={ownerDocument:{...surface,createElement:()=>view},append(){}}
  const cleanup=startQueenQuiz(host,day,index,i=>{
    events.push(i)
    return save(i,cleanup)
  },()=>events.push('back'))
  const press=dataset=>listeners.get('click')?.({stopPropagation(){},target:{closest:()=>({dataset})}})
  const solve=i=>press({choice:questions[i].choices.indexOf(questions[i].answer)})
  return {questions,listeners,events,view,cleanup,press,solve}
}

test('wrong answers and hints leave progress untouched, correct answers save immediately and only once',t=>{
  t.mock.timers.enable({apis:['setTimeout']})
  const p=mount(0,(i,cleanup)=>{
    if(i===2)cleanup()
    return true
  })
  for(const [i,q] of p.questions.entries()){
    assert.match(p.view.innerHTML,new RegExp(q.prompt))
    p.press({choice:q.choices.findIndex(v=>v!==q.answer)})
    assert.ok(p.view.innerHTML.includes(q.hint))
    p.press({hint:''})
    assert.match(p.view.innerHTML,/qq-lit/)
    assert.equal(p.events.length,i)
    p.solve(i)
    p.solve(i)
    assert.equal(p.events.length,i+1)
    t.mock.timers.tick(1000)
  }
  assert.deepEqual(p.events,[0,1,2])
  assert.equal(p.listeners.size,0)
  assert.equal(p.view.innerHTML,'')
})

test('returning during feedback stops timers, reopening starts with the saved question',t=>{
  t.mock.timers.enable({apis:['setTimeout']})
  const p=mount()
  p.solve(0)
  p.press({back:''})
  t.mock.timers.tick(5000)
  assert.deepEqual(p.events,[0,'back'])
  assert.equal(p.view.innerHTML,'')
  const next=mount(1)
  assert.ok(next.view.innerHTML.includes(p.questions[1].subject))
  next.listeners.get('keydown')({key:'Escape',stopPropagation(){}})
  assert.deepEqual(next.events,['back'])
  assert.equal(next.listeners.size,0)
})

test('a rejected answer exits immediately even if the parent already removed the quiz',()=>{
  for(const removed of [false,true]){
    const p=mount(2,(_,cleanup)=>{
      if(removed)cleanup()
      return false
    })
    p.solve(2)
    p.cleanup()
    assert.deepEqual(p.events,removed?[2]:[2,'back'])
    assert.equal(p.listeners.size,0)
  }
})
