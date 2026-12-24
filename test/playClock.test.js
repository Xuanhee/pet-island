import test from 'node:test'
import assert from 'node:assert/strict'
import {CLOCK_MESSAGES, CLOCK_NOTICE_MS, clockLabel, finalNotice, playClockStage} from '../src/playClockRules.js'

test('remaining play time is shown in mm:ss, rounded up so the last second is honest',()=>{
  assert.equal(clockLabel(0),'00:00')
  assert.equal(clockLabel(-10),'00:00')
  assert.equal(clockLabel(1),'00:01')
  assert.equal(clockLabel(999),'00:01')
  assert.equal(clockLabel(1000),'00:01')
  assert.equal(clockLabel(1001),'00:02')
  assert.equal(clockLabel(59000),'00:59')
  assert.equal(clockLabel(60000),'01:00')
  assert.equal(clockLabel(5*60000),'05:00')
  assert.equal(clockLabel(60*60000),'60:00')
  assert.equal(clockLabel(120*60000),'120:00')
})

test('bubble stages turn on at 5, 3 and 1 minute and the last 10 seconds',()=>{
  assert.equal(playClockStage(5*60000+1),0)
  assert.equal(playClockStage(5*60000),1)
  assert.equal(playClockStage(3*60000+1),1)
  assert.equal(playClockStage(3*60000),2)
  assert.equal(playClockStage(60000+1),2)
  assert.equal(playClockStage(60000),3)
  assert.equal(playClockStage(10001),3)
  assert.equal(playClockStage(10000),4)
  assert.equal(playClockStage(1),4)
  for (const stage of [1, 2, 3]) {
    assert.match(CLOCK_MESSAGES[stage], /5 分钟|3 分钟|1 分钟/)
  }
  assert.equal(CLOCK_NOTICE_MS,3000)
})

test('the final bubble counts down from 10s to 1s in step with the clock',()=>{
  assert.equal(finalNotice(10000),'10s后进入休息')
  assert.equal(finalNotice(9999),'10s后进入休息')
  assert.equal(finalNotice(9000),'9s后进入休息')
  assert.equal(finalNotice(8999),'9s后进入休息')
  assert.equal(finalNotice(8000),'8s后进入休息')
  assert.equal(finalNotice(7001),'8s后进入休息')
  assert.equal(finalNotice(7000),'7s后进入休息')
  assert.equal(finalNotice(1000),'1s后进入休息')
  assert.equal(finalNotice(999),'1s后进入休息')
  assert.equal(finalNotice(0),'1s后进入休息')
  assert.equal(finalNotice(12000),'10s后进入休息')
})
