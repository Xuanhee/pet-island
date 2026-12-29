import {test} from 'node:test'
import assert from 'node:assert/strict'
import {snowPointSize,wrapSnow} from '../src/christmas.js'

test('snow point size converts world units to visible css pixels',()=>{
  const size=snowPointSize(46.4)
  assert.ok(size>=6,`expected at least 6px, got ${size}`)
  assert.ok(size<=14,`expected at most 14px, got ${size}`)
  assert.equal(snowPointSize(0),4)
  assert.ok(snowPointSize(92.8)>size)
})

test('wrapSnow keeps flakes inside a span around the camera focus',()=>{
  assert.equal(wrapSnow(5,0,24),5)
  assert.equal(wrapSnow(0,0,24),0)
  assert.equal(wrapSnow(25,0,24),1)
  assert.equal(wrapSnow(-25,0,24),-1)
  for(const [v,f] of [[100,10],[-100,-40],[13.5,0],[-12,0],[0,11.9],[30,-7]]){
    const out=wrapSnow(v,f,22)
    assert.ok(out>=f-11&&out<f+11,`${v} around ${f} -> ${out}`)
    const turns=(out-v)/22
    assert.ok(Math.abs(turns-Math.round(turns))<1e-9,`${v} -> ${out} moves by whole spans`)
  }
})
