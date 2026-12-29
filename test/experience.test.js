import test from 'node:test'
import assert from 'node:assert/strict'
import {treasureValues, newGame, question, answer, answerFishing, animals, adopt, cost, names, validate, gear, meals, ingredients, recipes, cans, toys, buy, feed, login, dailyStatus} from '../src/game.js'
import {makePanel, hud, fishing, skillSpeech} from '../src/views.js'
import {places} from '../src/journey.js'
import {lines} from '../src/sound.js'
import {readQuestion} from '../src/math.js'
import {redeemUnicorn,unicornCost,xpThresholds} from '../src/game.js'

function invite(s,id){
  if(id!=='unicorn')return adopt(s,id)
  s.xp=xpThresholds[19]
  s.mushroom.invitation=true
  s.kingdom.relics=unicornCost
  return redeemUnicorn(s)
}

function checkSpeech(line){
  const prompts=lines(line)
  assert.ok(prompts.length>0,'Empty speech prompt')
  for(const prompt of prompts){
    assert.ok(prompt.trim())
    assert.doesNotMatch(prompt,/<[^>]*>|undefined|null|NaN/)
  }
}

test('all sums and differences through 100 have full Mandarin questions',()=>{
  for(let a=0;a<=100;a++)for(let b=0;b<=a;b++){
    for(const q of [{op:'-',a,b},{op:'+',a:a-b,b}]){
      const prompt=readQuestion(q)
      checkSpeech(prompt)
      assert.deepEqual(lines(prompt),[prompt])
      assert.match(prompt,/^[零一二三四五六七八九十百]+(加上|减去)[零一二三四五六七八九十百]+，等于几？$/)
      assert.ok(prompt.includes(q.op==='+'?'加上':'减去'))
    }
  }
})

test('travel, growth, rewards and shopping have plain text prompts',()=>{
  for(const p of Object.values(places))checkSpeech(p.line)
  for(const text of skillSpeech)checkSpeech(text)
  for(const id in cost)checkSpeech('买到'+names[id]+'啦。')
  for(const text of ['奖励领完啦，明天再来吧！','答对啦，继续加油！','答对啦！得到5个金币。','答对啦！得到一条小鱼。','答对啦！得到3个金币。'])checkSpeech(text)
})

test('the adoption page shows each species, reads coin prices and directs unicorn exchanges to the queen',()=>{
  const s=newGame(), list=makePanel(s,'friends').html
  assert.deepEqual(Object.keys(animals),['dog','cat','bunny','fox','parrot','penguin','unicorn'])
  for(const [id,v] of Object.entries(animals)){
    assert.ok(list.includes('i-'+id),id+' portrait')
    assert.ok(list.includes(v.species),id+' species')
    assert.ok(Number.isFinite(v.heartY))
    if(id==='dog')continue
    const visit=makePanel(s,'adopt',id)

    assert.ok(visit.html.includes(names[v.fav]))
    if(id==='unicorn'){
      assert.ok(!visit.html.includes('choose:unicorn'))
      assert.ok(visit.html.includes('0 / '+unicornCost))
      assert.ok(visit.html.includes('女王')&&visit.html.includes('精灵秘宝'))
      assert.ok(!visit.html.includes('undefined'))
    }else{
      assert.ok(visit.html.includes('choose:'+id))
      assert.ok(visit.read.includes(v.name)&&visit.read.includes(v.price+'个金币'))
    }
    checkSpeech(visit.read)
  }
})

test('existing fox keeps its custom name, progress and clothes when birds join',()=>{
  const s=newGame()
  s.coins=1000
  adopt(s,'fox')
  s.bag.flower=1
  s.xp=29
  Object.assign(s.friends.fox,{name:'火苗',outfit:'flower',fullness:40,affection:54,played:4})
  const old=structuredClone(s.friends.fox)
  assert.ok(adopt(s,'parrot'))
  assert.ok(adopt(s,'penguin'))
  assert.equal(s.coins,700)
  const loaded=validate(JSON.parse(JSON.stringify(s)))
  assert.ok(adopt(loaded,'fox'))
  assert.deepEqual(loaded.friends.fox,old)
  assert.equal(loaded.coins,700)
  assert.equal(loaded.xp,29)
  assert.equal(loaded.friends.parrot.fullness,80)
  assert.equal(loaded.friends.penguin.fullness,80)
  assert.ok(Object.values(loaded.friends).every(p=>!Object.hasOwn(p,'xp')))
  assert.equal(loaded.daily.count,0)
})

test('changing a nickname does not require a remote voice service',()=>{
  const s=newGame()
  s.coins=1000
  for(const id in animals){
    assert.ok(invite(s,id))
    for(const nickname of [animals[id].name,'团团123']){
      s.friends[id].name=nickname
      checkSpeech('你好呀，'+nickname)
      for(const tab of ['food','dress'])checkSpeech(makePanel(s,'pets',tab).read)
    }
  }
})

for(const limit of [5,10,15])test('final reward and practice state are distinct for limit '+limit,()=>{
  const s=newGame()
  s.limit=limit
  let pond
  for(let i=1;i<=limit+1;i++){
    if(i===limit)pond=structuredClone(s)
    const q=question(s)
    q.reward=answer(s,q,q.answer)
    const panels=[makePanel(s,'math','',q)]
    if(i>limit)assert.ok(panels[0].html.includes('练习成功'))
    if(pond){
      const fish=question(pond)
      fish.reward=answerFishing(pond,fish,fish.answer)
      const view=fishing(fish,pond)
      assert.ok(view.html.includes('</svg>+1</span>'))
      assert.ok(!view.html.includes('练习成功'))
      panels.push(view)
    }
    for(const {read,html} of panels){
      checkSpeech(read)
      if(i===limit){
        assert.ok(html.includes('今日奖励已领完'))
        assert.ok(!html.includes('练习中'))
      }else if(i>limit){
        assert.ok(html.includes('练习中'))
      }
    }
  }
  assert.equal(pond.bag.fish,2)
  assert.equal(pond.coins,2*limit)
  assert.equal(s.coins,2*limit)
  for(const [page,sub] of [['shop','food'],['friends',''],['garden','']]){
    const {html}=makePanel(s,page,sub)
    assert.ok(!html.includes('赚金币')&&!html.includes('答题催熟'))
  }
})

test('indoor cooking, storage and clothes have the correct actions and Mandarin prompts',()=>{
  const s=newGame()
  assert.ok(hud(s).includes('data-act="home"'))
  assert.ok(!hud(s).includes('data-act="kitchen"'))
  assert.ok(!hud(s).includes('手工'))
  assert.ok(!makePanel(s,'pets','dress').html.includes('自己做'))
  const shop=makePanel(s,'shop','dress')
  checkSpeech(shop.read)
  for(const id of gear)assert.ok(shop.html.includes('data-act="offer:'+id+'"'))
  const menu=makePanel(s,'kitchen')
  checkSpeech(menu.read)
  const basket=makePanel(s,'basket','kitchen')
  checkSpeech(basket.read)
  for(const id of ingredients){
    assert.ok(basket.html.includes('ingredient:'+id))
    checkSpeech(names[id]+'。')
    checkSpeech('挖到'+names[id]+'啦！')
    s.bag[id]=1
  }
  for(const id of meals){
    assert.ok(menu.html.includes('data-act="dish:'+id+'"'))
    s.bag={}
    const missing=makePanel(s,'dish',id)
    missing.read.forEach(checkSpeech)
    assert.ok(!missing.html.includes('data-act="make:'))
    s.bag={...recipes[id]}
    const ready=makePanel(s,'dish',id)
    ready.read.forEach(checkSpeech)
    assert.ok(ready.html.includes('data-act="make:'+id+'"'))
    s.bag[id]=1
    assert.ok(makePanel(s,'pets','food').html.includes('data-act="feed:'+id+'"'))
    const dish=makePanel(s,'meal',id)
    checkSpeech(dish.read)
    assert.ok(dish.html.includes('data-act="feed:'+id+'"'))
  }
  for(const clip of ['欢迎回家！点一点伙伴，和它一起玩吧！','这次没挖到，没关系！','找一找，哪个沙坑在冒小泡泡？点它，挖五到八下吧！','三个沙坑都挖完啦！送你一枚贝壳！'])checkSpeech(clip)
})

test('all six friends live at home so the panel offers no swap',()=>{
  // homeLimit is 6 on this island, so every animal fits at home at once. The
  // upstream branch raises the cap to 5 to make room for a visiting pair; here
  // there is no visitor slot, and the panel must not offer a swap it cannot do.
  const s=newGame()
  s.coins=1000
  for(const id of Object.keys(animals))adopt(s,id)
  const {read,html}=makePanel(s,'friends')
  checkSpeech(read)
  assert.equal(html.match(/叫回家<\/span>/g),null)
  assert.ok(html.includes('choose:parrot'))
  assert.ok(html.includes('choose:penguin'))
})

test('care tabs show mood and fullness while play starts directly on the pet',()=>{
  const s=newGame()
  s.bag.ball=1
  const care=makePanel(s,'pets','food').html
  assert.ok(care.includes('i-mood')&&care.includes('i-satiety'))
  assert.ok(care.includes('pets:food')&&care.includes('pets:dress'))
  assert.ok(!care.includes('pets:play')&&!care.includes('data-act="play:'))
  assert.ok(!hud(s).includes('hunger-tag'))
  s.friends.dog.moodUntil=0
  assert.ok(hud(s).includes('想陪玩'))
  assert.ok(makePanel(s,'friends').html.includes('想陪玩'))
  assert.ok(makePanel(s,'skills').html.includes('i-sad'))
  s.friends.dog.fullness=9
  assert.ok(hud(s).includes('饿了')&&hud(s).includes('想陪玩'))
  assert.ok(makePanel(s,'friends').html.includes('太饿了'))
  const toy=makePanel(s,'offer','frisbee').html
  assert.ok(toy.includes('心情 +40')&&toy.includes('小岛主经验 +10'))
})

test('the vendor offers labelled, species-specific cans and shared toys and clothing',()=>{
  const s=newGame()
  s.coins=12000
  const list=makePanel(s,'shop','food')
  for(const id of Object.keys(animals)){
    const k=id+'Can'
    assert.ok(cans.includes(k)&&cost[k]>=10&&cost[k]<=12)
    assert.ok(list.html.includes('data-act="offer:'+k+'"'))
    assert.ok(!list.html.includes('data-act="buy:'))
    assert.ok(list.html.includes('i-'+id+'"'))
    assert.ok(buy(s,k))
    assert.ok(invite(s,id))
    const menu=makePanel(s,'pets','food').html
    assert.ok(menu.includes('feed:'+k))
    for(const alt of cans)if(alt!==k){
      assert.ok(!menu.includes('feed:'+alt))
      assert.equal(feed(s,alt),null)
    }
    assert.equal(feed(s,k).amount,4)
  }
  for(const id of [...cans,...toys,...gear]){
    if(!cans.includes(id))assert.equal(Math.ceil(cost[id]/150),toys.includes(id)?2:7)
    const {html,read}=makePanel(s,'offer',id)
    assert.ok(html.includes('data-act="buy:'+id+'"'))
    assert.ok(html.includes('确认购买')&&html.includes('取消'))
    assert.ok(read.includes(names[id])&&read.includes(String(cost[id])))
    checkSpeech(read)
  }
})

test('daily overview and spoken rewards agree with amounts for each practice length',()=>{
  for(const limit of [5,10,15]){
    const s=newGame()
    s.limit=limit
    login(s)
    for(let j=0;j<limit;j++){
      const q=question(s)
      q.reward=answer(s,q,q.answer)
      checkSpeech(makePanel(s,'math','',q).read)
    }
    const info=makePanel(s,'rewards')
    assert.equal(dailyStatus(s).total,40+2*limit)
    assert.ok(info.html.includes((40+2*limit)+' / '+(100+2*limit)))
    checkSpeech(info.read)
  }
})

test('speaker prompts and door navigation match the new rooms and pool',()=>{
  const s=newGame()
  for(const id of ['home','shop','rewards'])assert.ok(hud(s).includes('data-act="'+id+'"'))
  const tips=makePanel(s,'guide')
  assert.ok(tips.html.includes('30 关'))
  assert.ok(!tips.html.includes('20 关'))
  checkSpeech(tips.read)
  for(const text of [
    '三十关全都通过啦！你真厉害！','今天的免费提示用过啦。要花五十个金币，请伙伴帮忙吗？',
    '今天的免费提示用过啦。还需要五十个金币哦。','欢迎回来！送你五十个金币！',
    '点右边的门，进宠物商店吧！','点左边的门，回家啦！','欢迎光临！点机器人，看看有什么好东西吧！',
    '算术金币领完啦，明天再来吧！'
  ])checkSpeech(text)
})

test('the cabinet counts each treasure and shows its price and the whole collection value',()=>{
  const s=newGame()
  const empty=makePanel(s,'cabinet')
  assert.ok(empty.html.includes('收藏 0 件'))
  checkSpeech(empty.read)
  const entries=Object.entries(treasureValues)
  let total=0
  for(const [j,[id,value]] of entries.entries()){
    s.bag[id]=j+1
    total+=value*(j+1)
  }
  const view=makePanel(s,'cabinet')
  assert.ok(view.html.includes('收藏 28 件'))
  assert.ok(view.html.includes('</svg>'+total+'</span>'))
  assert.ok(view.html.includes('data-act="go:fountain"'))
  assert.ok(!view.html.includes('data-act="sell:'))
  for(const [id,value] of entries){
    assert.ok(view.html.includes(names[id]+' '+s.bag[id]+' 件，每件 '+value+' 金币'))
    assert.ok(view.html.includes('i-'+id+'"'))
    const sale=makePanel(s,'sell',id)
    assert.ok(sale.html.includes('data-act="sell:'+id+'"'))
    assert.ok(sale.html.includes('换 '+value+' 金币'))
    assert.ok(sale.html.includes('总价值 '+value*s.bag[id]+' 金币'))
    sale.read.forEach(checkSpeech)
    const find=makePanel(s,'treasure',id)
    assert.ok(find.html.includes(names[id]+' +1'))
    find.read.forEach(checkSpeech)
  }
})

test('the fountain and treasure trail have local voice guidance',()=>{
  for(const text of ['今天已经许过愿啦，明天再来吧！','送你二十个金币！','送你一份食材！',
    '哇，星光蝶！点一点它，跟着它去找宝藏吧！','点一点星光蝶！','找到宝箱啦，打开看看吧！',
    '换到金币啦！','跟着星光蝶去找宝藏吧！'])checkSpeech(text)
})

