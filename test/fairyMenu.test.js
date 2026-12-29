import test from 'node:test'
import assert from 'node:assert/strict'
import {newGame,finishLesson,validate} from '../src/game.js'
import {lessonIntro,pearlBar} from '../src/fairyLessons.js'

function visit(){
  const s=newGame()
  s.xp=1200
  s.mushroom.invitation=true
  return s
}
function menu(s,id,group){
  const html=lessonIntro(s,id,'','',group)
  const choices=[...html.matchAll(/data-act="chooseLesson:(\d+)" class="([^"]+)" aria-label="([^"]+)"/g)]
  assert.equal(choices.length,10)
  assert.doesNotMatch(html,/undefined/)
  assert.deepEqual(choices.map(m=>Number(m[1])),[0,1,2,3,4,5,6,7,8,9])
  return {html,passed:choices.filter(m=>m[2].includes('passed')).map(m=>+m[1]),
    next:choices.filter(m=>m[2].includes('next')).map(m=>+m[1])}
}

test('all seven menus keep every level playable and recommend only one unplayed level',()=>{
  const s=visit()
  for(let id=0;id<7;id++){
    for(let n=0;n<10;n++){
      const m=menu(s,id)
      assert.equal(m.passed.length,n)
      assert.deepEqual(m.next,[n])
      assert.equal(finishLesson(s,id,n),true)
    }
    const done=menu(s,id)
    assert.equal(done.passed.length,10)
    assert.deepEqual(done.next,[])
    assert.match(done.html,/宝珠已收好/)
    assert.ok(pearlBar(s).includes('>'+ (id+1)+'/7<'))
  }
})
test('castle chapter recommendations, gap filling, and the old pearl badge stay distinct',()=>{
  const s=visit()
  delete s.kingdom.keptPearls
  s.kingdom.lessons=7
  validate(s)
  assert.match(menu(s,0).html,/宝珠已收好/)
  assert.deepEqual(menu(s,0).next,[3])
  for(const [chapter,first] of [0,3,6].entries()){
    assert.deepEqual(menu(s,2,chapter).next,[first])
    finishLesson(s,2,first)
    assert.deepEqual(menu(s,2,chapter).next,[first+1])
  }
  finishLesson(s,2,8)
  assert.deepEqual(menu(s,2,2).passed,[0,3,6,8])
  assert.deepEqual(menu(s,2,2).next,[7])
  assert.deepEqual(menu(s,2).next,[1])
})
