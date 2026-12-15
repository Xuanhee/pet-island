import {test} from 'node:test'
import assert from 'node:assert/strict'
import pkg from '../package.json' with {type:'json'}
import {versionLabel} from '../src/version.js'
import {newGame} from '../src/game.js'
import {makePanel} from '../src/views.js'

test('public release number matches the package without changing save format',()=>{
  assert.equal(versionLabel,'v'+pkg.version)
  const game=newGame()
  assert.equal(game.version,1)
  assert.ok(!makePanel(game,'settings').html.includes(versionLabel))
})
