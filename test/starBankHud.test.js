import {test} from 'node:test'
import assert from 'node:assert/strict'
import {newGame} from '../src/game.js'
import {hud} from '../src/views.js'
import {icon} from '../src/icons.js'

test('the HUD star-task entry shows today progress and opens the task dialog',()=>{
  const s=newGame()
  let html=hud(s)
  assert.match(html,/data-act="starTasks"/)
  assert.match(html,/class="circle star-task"/)
  assert.match(html,/star-task-count">0\/3</)
  assert.match(html,/aria-label="今日星光任务，已完成 0 \/ 3"/)
  s.starBank.daily.tasks[0].done=true
  s.starBank.daily.tasks[1].done=true
  html=hud(s)
  assert.match(html,/star-task-count">2\/3</)
  assert.match(html,/aria-label="今日星光任务，已完成 2 \/ 3"/)
})

test('the new star bank and owl icons are registered locally',()=>{
  const bank=icon('bank'), owl=icon('owl')
  assert.match(bank,/class="icon i-bank"/)
  assert.match(owl,/class="icon i-owl"/)
  assert.match(bank,/linearGradient/)
  assert.match(owl,/linearGradient/)
  assert.doesNotMatch(bank+owl,/<img|https?:\/\/(?!www\.w3\.org)/)
})
