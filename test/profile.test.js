import {test} from 'node:test'
import assert from 'node:assert/strict'
import {nameOf,islandName,normalizeProfile,normalizeName} from '../src/profile.js'
import {validate,newGame} from '../src/game.js'
import {makePanel,hud} from '../src/views.js'
import {setAvatar} from '../src/avatar.js'

test('the public game starts unnamed and always offers a family dashboard',()=>{
  const s=newGame()
  assert.equal(s.profile,null)
  assert.equal(nameOf(s),'小岛主')
  assert.equal(islandName(s.profile),'爪爪岛')
  assert.equal(islandName({name:'小岛主'}),'爪爪岛')
  const settings=makePanel(s,'settings').html
  for(const id of ['parents','customize'])assert.ok(settings.includes('data-act="'+id+'"'))
})

test('a nickname, face and outfit survive a progress round trip and drive the island UI',()=>{
  const s=newGame()
  s.profile={name:'小海星',gender:'boy',skin:1,hair:2,eyes:2,outfit:1}
  const back=validate(JSON.parse(JSON.stringify(s)))
  assert.deepEqual(back.profile,s.profile)
  assert.equal(islandName(back.profile),'小海星的爪爪岛')
  const original=hud(s)
  setAvatar(back.profile)
  const updated=hud(back)
  assert.notEqual(original,updated)
  assert.ok(updated.includes('小海星'))
  assert.ok(makePanel(back,'levels').html.includes('小海星的成长'))
  setAvatar(null)
})

test('nicknames are plain text and extra profile fields and family data are discarded',()=>{
  assert.equal(normalizeName(' 小岛０１ '),'小岛01')
  for(const name of [null,'','七个字就太长了','a b','<img>','"','＆','\u200b',{}])assert.equal(normalizeName(name),'')
  const s=newGame()
  s.profile={name:'<i>',gender:'g',skin:3,hair:-1,eyes:null,outfit:0,extra:'x'}
  s.family={limit:999}
  s.playLimit=0
  const validated=validate(s)
  assert.deepEqual(validated.profile,normalizeProfile({}))
  assert.equal(validated.profile.name,'小岛主')
  assert.equal('family' in validated,false)
  assert.equal('playLimit' in validated,false)
})
