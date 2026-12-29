import test from 'node:test'
import assert from 'node:assert/strict'
import {parseAction} from '../src/action.js'

test('keep the whole participant ID and both equipment parameters from button actions',()=>{
  assert.deepEqual(parseAction('exit'),['exit',undefined])
  assert.deepEqual(parseAction('answer:0'),['answer','0'])
  assert.deepEqual(parseAction('brawlPick:pet:dog'),['brawlPick','pet:dog'])
  assert.deepEqual(parseAction('brawlPick:paper:bunny'),['brawlPick','paper:bunny'])
  const [action,payload]=parseAction('equip:hat:hatDog')
  assert.equal(action,'equip')
  assert.deepEqual(parseAction(payload),['hat','hatDog'])
})
