import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {newGame,dailyCaps,dailyStatus,login,pray,today} from '../src/game.js'
import {makePanel} from '../src/views.js'

const css=readFileSync(new URL('../src/style.css',import.meta.url),'utf8')

// Read the class attribute of one bottom-row button without parsing the DOM.
function tone(html,act){
  const tag=html.match(new RegExp('<button[^>]*data-act="'+act+'"[^>]*>'))
  assert.ok(tag,'missing button '+act)
  const cls=tag[0].match(/class="([^"]*)"/)
  assert.ok(cls,'missing class on '+act)
  return cls[1].split(/\s+/)
}

test('the five entry points turn blue only when their own purse is empty',()=>{
  const s=newGame()
  login(s)
  const caps=dailyCaps(s)
  assert.equal(caps.math,20,'a ten-question day caps arithmetic at twenty coins')
  assert.equal(caps.games,40)
  assert.equal(caps.login,40)

  // Nothing earned yet: every entry point is yellow.
  for(const act of ['math','fishing','go:pool','go:beach','go:fountain'])
    assert.ok(tone(makePanel(s,'rewards').html,act).includes('gold'),act+' starts yellow')

  // The arithmetic purse feeds both the chest quiz and fishing.
  s.daily.math=caps.math
  let html=makePanel(s,'rewards').html
  assert.ok(tone(html,'math').includes('spent'))
  assert.ok(tone(html,'fishing').includes('spent'))
  assert.ok(tone(html,'go:pool').includes('gold'),'the games purse is still open')
  assert.ok(tone(html,'go:beach').includes('gold'))

  // The games purse feeds both the pool and clam digging.
  s.daily.games=caps.games
  html=makePanel(s,'rewards').html
  assert.ok(tone(html,'go:pool').includes('spent'))
  assert.ok(tone(html,'go:beach').includes('spent'))
  assert.ok(tone(html,'math').includes('spent'))
})

test('a partially filled purse stays yellow and one coin short of the cap is not blue',()=>{
  const s=newGame()
  login(s)
  const {math,games}=dailyCaps(s)
  s.daily.math=math-2
  s.daily.games=games-10
  const html=makePanel(s,'rewards').html
  for(const act of ['math','fishing','go:pool','go:beach'])
    assert.ok(tone(html,act).includes('gold'),act+' is still earnable')
})

test('a shorter practice day caps arithmetic at its own limit, not the full forty',()=>{
  for(const limit of [5,10,15,20]){
    const s=newGame()
    s.limit=limit
    login(s)
    const caps=dailyCaps(s)
    assert.equal(caps.math,Math.min(40,limit*2))
    s.daily.math=caps.math
    assert.ok(tone(makePanel(s,'rewards').html,'math').includes('spent'),'limit '+limit)
  }
})

test('prayer has its own colour rule and never reads the coin purses',()=>{
  const s=newGame()
  login(s)
  const before=tone(makePanel(s,'rewards').html,'go:fountain')
  assert.ok(before.includes('gold'),'prayer is yellow before the visit')
  pray(s,()=>0.9)
  assert.equal(s.blessing.date,today())
  const after=tone(makePanel(s,'rewards').html,'go:fountain')
  assert.ok(after.includes('spent'),'prayer turns blue once used')
  // Spending every coin allowance must not repaint the prayer button.
  s.daily.math=dailyCaps(s).math
  s.daily.games=40
  assert.ok(tone(makePanel(s,'rewards').html,'go:fountain').includes('spent'))
})

test('the blue state is a real style, not the yellow one under another name',()=>{
  const rule=name=>{
    const found=css.match(new RegExp('\\.big\\.'+name+'\\{([^}]*)\\}'))
    assert.ok(found,'missing .big.'+name)
    return found[1]
  }
  const gold=rule('gold'),sky=rule('sky'),spent=rule('spent')
  assert.equal(spent,sky,'.spent must share the blue treatment')
  assert.notEqual(spent,gold,'.spent can no longer look like gold')
  assert.match(spent,/8fd8ff/,'the blue gradient is the visible difference')
})

test('prayer is a fourth progress row that fills only after the wish',()=>{
  const s=newGame()
  login(s)
  const rows=html=>[...html.matchAll(/<div class="cash-line[^"]*">([\s\S]*?)<\/div>/g)]
    .map(m=>m[1].replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim())
  const before=rows(makePanel(s,'rewards').html)
  assert.equal(before.length,4,'the panel shows login, answers, mini games and prayer')
  assert.equal(before[3],'祈福 0 / 20','prayer starts empty')
  pray(s,()=>0.1)
  const after=rows(makePanel(s,'rewards').html)
  assert.equal(after[3],'祈福 20 / 20','a paid wish fills the prayer row')
})

test('the prayer row drops to 0 of 0 when the wish only paid a snack',()=>{
  const s=newGame()
  login(s)
  pray(s,()=>0.9)
  assert.equal(s.blessing.coins,0)
  const day=dailyStatus(s)
  assert.equal(day.prayer,0,'a snack-only wish pays no coins')
  assert.equal(day.total,day.login+day.math+day.games,'so the total stays at the three purses')
  // The cap must follow what the wish actually paid: no coins are still
  // available from prayer today, so promising 20 would be a lie.
  const caps=dailyCaps(s)
  assert.equal(caps.prayer,0,'a spent snack wish leaves no coin cap')
  const html=makePanel(s,'rewards').html
  const rows=[...html.matchAll(/<div class="cash-line([^"]*)">([\s\S]*?)<\/div>/g)]
    .map(m=>({full:m[1].includes('full'),text:m[2].replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim()}))
  assert.equal(rows[3].text,'祈福 0 / 0','the prayer row reads 0 of 0, not 0 of 20')
  assert.equal(rows[3].full,false,'an empty cap is never painted as full')
  assert.ok(html.includes(day.total+' / '+(caps.login+caps.math+caps.games+caps.prayer)),
    'the maximum drops by the prayer prize the wish did not pay')
  assert.ok(html.includes('40 / 100'),'a fully claimed login day plus a snack wish tops out at 100')
})

test('a paid wish keeps the full prayer prize in both the row and the maximum',()=>{
  const s=newGame()
  login(s)
  pray(s,()=>0.1)
  assert.equal(s.blessing.coins,20)
  const caps=dailyCaps(s)
  assert.equal(caps.prayer,20,'a paid wish still reports its 20-coin cap')
  const day=dailyStatus(s)
  assert.equal(day.total,day.login+20)
  const html=makePanel(s,'rewards').html
  const rows=[...html.matchAll(/<div class="cash-line([^"]*)">([\s\S]*?)<\/div>/g)]
    .map(m=>({full:m[1].includes('full'),text:m[2].replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim()}))
  assert.equal(rows[3].text,'祈福 20 / 20','the row fills')
  assert.equal(rows[3].full,true,'and it is painted as complete')
  assert.ok(html.includes(day.total+' / 120'),'while the maximum stays at 120')
})

test('the reward panel still reports the same totals after the colour change',()=>{
  const s=newGame()
  login(s)
  const day=dailyStatus(s)
  const caps=dailyCaps(s)
  const html=makePanel(s,'rewards').html
  assert.ok(html.includes(day.total+' / '+(caps.login+caps.math+caps.games+caps.prayer)))
  assert.ok(html.includes('宝箱和钓鱼共用答题额度'))
})