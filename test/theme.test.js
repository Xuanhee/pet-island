import {test} from 'node:test'
import assert from 'node:assert/strict'
import {THEMES,themeNames,normalizeTheme,isChristmas,themeLabel,snowAmount,lightPreset} from '../src/theme.js'
import {newGame,validate} from '../src/game.js'
import {makePanel} from '../src/views.js'
import {icon} from '../src/icons.js'
const reload=state=>validate(JSON.parse(JSON.stringify(state)))

test('theme helpers normalise unknown values to normal',()=>{
  assert.deepEqual(THEMES,['normal','christmas'])
  assert.deepEqual(themeNames,{normal:'正常',christmas:'圣诞'})
  assert.equal(normalizeTheme('christmas'),'christmas')
  assert.equal(normalizeTheme('normal'),'normal')
  for(const bad of [undefined,null,'','CHRISTMAS','xmas',42,{},[]])assert.equal(normalizeTheme(bad),'normal')
  assert.equal(isChristmas('christmas'),true)
  assert.equal(isChristmas('normal'),false)
  assert.equal(isChristmas(undefined),false)
  assert.equal(themeLabel('christmas'),'圣诞')
  assert.equal(themeLabel('weird'),'正常')
  assert.equal(snowAmount('christmas'),1)
  assert.equal(snowAmount('normal'),0)
  assert.equal(snowAmount(undefined),0)
})

test('normal light preset keeps the existing island and room baselines',()=>{
  const dayIsland={sun:{intensity:2.176,color:0xfff0d1},sky:{intensity:1.516,color:0xfffbf5,ground:0xffdfc3},rim:{intensity:.88},lamp:0,background:0x57ccd9}
  const nightIsland={sun:{intensity:0,color:0xfff0d1},sky:{intensity:.94,color:0x969dff,ground:0x7779b5},rim:{intensity:0},lamp:0,background:0x57ccd9}
  assert.deepEqual(lightPreset('normal',false),dayIsland)
  assert.deepEqual(lightPreset('normal',true),nightIsland)
  assert.deepEqual(lightPreset('normal',false,'island'),dayIsland)
  const homeDay={sun:{intensity:2.176,color:0xfff0d1},sky:{intensity:1.516,color:0xfffbf5,ground:0xffdfc3},rim:{intensity:.88},lamp:0,background:0xf5c692}
  const homeNight={sun:{intensity:.58,color:0xb2ceff},sky:{intensity:.69,color:0x809dfc,ground:0xffdfc3},rim:{intensity:.88},lamp:6,background:0x454466}
  assert.deepEqual(lightPreset('normal',false,'home'),homeDay)
  assert.deepEqual(lightPreset('normal',true,'home'),homeNight)
  assert.deepEqual(lightPreset('normal',true,'store'),homeDay)
  assert.deepEqual(lightPreset('normal',true,'library'),{...homeDay,background:0xb7d989})
  assert.deepEqual(lightPreset('normal',true,'paper'),{...homeDay,background:0xffe4b2})
})

test('christmas light preset tweaks daylight and night lamp while keeping island night blue',()=>{
  const day=lightPreset('christmas',false,'island')
  assert.deepEqual(day,{sun:{intensity:2.176,color:0xfff3e2},sky:{intensity:1.516,color:0xf4f9ff,ground:0xe6eef8},rim:{intensity:.88},lamp:0,background:0x57ccd9})
  assert.deepEqual(lightPreset('christmas',true,'island'),lightPreset('normal',true,'island'))
  const homeDay=lightPreset('christmas',false,'home')
  assert.equal(homeDay.sun.color,0xfff4e4)
  assert.equal(homeDay.sky.color,0xf6fbff)
  assert.equal(homeDay.background,0xf5c692)
  const homeNight=lightPreset('christmas',true,'home')
  assert.equal(homeNight.lamp,7)
  assert.equal(homeNight.background,0x3c3b5c)
  assert.equal(homeNight.sun.color,0xb2ceff)
  for(const room of ['store','library','paper'])assert.deepEqual(lightPreset('christmas',true,room),lightPreset('christmas',false,room))
  assert.equal(lightPreset('christmas',false,'store').background,0xf5c692)
  assert.equal(lightPreset('christmas',false,'library').background,0xb7d989)
  assert.equal(lightPreset('christmas',false,'paper').background,0xffe4b2)
  assert.deepEqual(lightPreset('christmas',false,'unknown'),day)
})

test('theme is validated and defaults safely for old saves',()=>{
  assert.equal(newGame().theme,'normal')
  assert.equal(reload(newGame()).theme,'normal')
  assert.equal(reload({...newGame(),theme:'christmas'}).theme,'christmas')
  const old=newGame();delete old.theme
  assert.equal(reload(old).theme,'normal')
  for(const bad of [42,null,'','spring','CHRISTMAS',{},[]])assert.equal(reload({...newGame(),theme:bad}).theme,'normal')
  const clean=reload({...newGame(),theme:'christmas',mystery:1})
  assert.equal(clean.theme,'christmas')
  assert.equal(Object.hasOwn(clean,'mystery'),false)
})

test('settings panel offers the festival theme switch with pressed state',()=>{
  const normal=makePanel({...newGame(),theme:'normal'},'settings')
  assert.equal((normal.html.match(/data-act="theme:normal"/g)||[]).length,1)
  assert.equal((normal.html.match(/data-act="theme:christmas"/g)||[]).length,1)
  assert.match(normal.html,/data-act="theme:normal"[^>]*class="mode chosen"[^>]*aria-pressed="true"/)
  assert.match(normal.html,/data-act="theme:christmas"[^>]*class="mode "[^>]*aria-pressed="false"/)
  assert.ok(normal.read.includes('节日主题'))
  const xmas=makePanel({...newGame(),theme:'christmas'},'settings')
  assert.match(xmas.html,/data-act="theme:christmas"[^>]*class="mode chosen"[^>]*aria-pressed="true"/)
  assert.match(xmas.html,/data-act="theme:normal"[^>]*class="mode "[^>]*aria-pressed="false"/)
  assert.ok(icon('snow').includes('icon i-snow'))
})
