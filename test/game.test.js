import test from 'node:test'
import assert from 'node:assert/strict'
import {
  key as saveKey, newGame, validate, buy, adopt, startCooking, finishCooking, cookSeconds, love, feed, garden, digClam,
  remainingHarvest, gather, names, equips, equip, equipSlots,
  question, answer, cropLeft, cropQuestion, answerCrop, toys, gear, cost, animals, recipes, crops,
  meals, ingredients, resources, homeLimit, cans, food, foodFullness, hungry, canGoOut,
  playerRank, xpLimit, xpThresholds, xpLeft, addXp, canSkill, useSkill, skillCost, skills,
  waterAll, hint, dailyStatus, today, rewardLimits, login, redeemUnicorn, unicornCost
} from '../src/game.js'
import {
  STAR_BANK_VERSION, LEDGER_LIMIT, LEDGER_BYTE_LIMIT,
  completeTask, confirmAchievement, manualAdjustStars
} from '../src/starBank.js'
import {STAR_BANK_DEFAULTS} from '../src/starBankDefaults.js'

const reload = s => validate(JSON.parse(JSON.stringify(s)))
const hour = 3600000
const freshDay = () => ({date:today(),count:0,login:0,math:0,games:0,freeHint:true})

function withCompanion(id,extraCoins=0){
  const s=newGame()
  if(id==='unicorn'){
    s.xp=xpThresholds[19]
    s.mushroom.invitation=true
    s.kingdom.relics=unicornCost
    s.coins=extraCoins
    assert.ok(redeemUnicorn(s))
  }else{
    s.coins=animals[id].price+extraCoins
    assert.ok(adopt(s,id))
  }
  return s
}

function rejected(s, action, expected = false) {
  const before = structuredClone(s)
  assert.equal(action(), expected)
  assert.deepEqual(s, before, 'a rejected action must leave the save untouched')
}

test('the release starts fresh once, then retains progress and the daily login claim', () => {
  assert.equal(saveKey, 'paw-island.community.v1')
  const first = newGame()
  assert.equal(playerRank(first).level, 1)
  assert.equal(first.xp, 0)
  assert.equal(first.total, 0)
  assert.deepEqual(first.recent, [])
  assert.equal(first.pool.cleared, 0)
  assert.equal(first.reefStars, 0)
  assert.equal(first.mushroom.tickets, 0)
  assert.equal(first.ownsShip, false)
  assert.deepEqual(first.residents, ['dog'])
  assert.equal(first.friends.dog.name, '豆豆')
  login(first)
  assert.equal(first.coins, 40)
  const q = question(first)
  answer(first, q, q.answer)
  const resumed = reload(first)
  login(resumed)
  assert.equal(resumed.coins, first.coins)
  assert.equal(resumed.xp, 5)
  assert.equal(resumed.total, 1)
})

test('the player starts with a puppy, two ripe crops and an empty plot', () => {
  const s = newGame()
  assert.equal(s.active, 'dog')
  assert.deepEqual(Object.keys(s.friends), ['dog'])
  assert.equal(s.friends.dog.outfit, 'none')
  assert.equal(s.coins, 0)
  assert.deepEqual(reload(s), s)
  assert.ok(garden(s, 0, 'pick'))
  assert.ok(garden(s, 1, 'pick'))
  assert.deepEqual(s.plots, [null, null, null])
  assert.equal(s.bag.carrot, 2)
  assert.equal(s.bag.berry, 2)
  assert.equal(s.harvests, 2)
  assert.notDeepEqual(newGame(), s)
  assert.equal(newGame().plots[0].kind, 'carrot')
})

test('all thirty player levels start at their thresholds, with milestones at 300, 1200 and 3000 XP',()=>{
  assert.equal(xpThresholds.length,30)
  assert.deepEqual([1,10,20,30].map(n=>xpThresholds[n-1]),[0,300,1200,3000])
  let previous=0
  for (const [index, base] of xpThresholds.entries()) {
    const level = index + 1
    const next = xpThresholds[index + 1] ?? null
    if(next!==null){
      assert.ok(next-base>previous)
      previous=next-base
    }
    for (const xp of next===null?[base]:[base,base+1,next-1]) {
      assert.deepEqual(playerRank({xp}), {
        level, xp, base, next,
        progress: next === null ? 1 : (xp - base) / (next - base),
        remaining: next === null ? 0 : next - xp
      })
    }
  }
})

test('player XP follows the child across pets, with a separate 100 point budget and a lifetime ceiling',t=>{
  let now=new Date(2028,1,28,23,59,59).getTime()
  t.mock.method(Date,'now',()=>now)
  const s=newGame()
  assert.equal(xpLimit,100)
  assert.equal(xpLeft(s),100)
  assert.equal(playerRank(s).level,1)
  for(const n of [0,-1,.5,null,'10',NaN,Infinity])rejected(s,()=>addXp(s,n),0)
  assert.equal(addXp(s,5),5)
  assert.ok(feed(s,'corn'))
  assert.equal(s.xp,15)
  assert.equal(s.coins,0)
  assert.equal(playerRank(s).level,2)
  s.coins=animals.cat.price
  assert.ok(adopt(s,'cat'))
  assert.equal(xpLeft(s),85)
  assert.equal(addXp(s,84),84)
  assert.equal(addXp(s,10),1)
  assert.deepEqual(s.xpDay,{date:'2028-2-28',count:100})
  rejected(s,()=>addXp(s,5),0)
  assert.equal(xpLeft(reload(s)),0)
  assert.equal(solve(s).coins,2)
  assert.equal(s.xp,100)
  now+=1000
  assert.equal(xpLeft(s),100)
  assert.equal(addXp(s,10),10)
  assert.deepEqual(s.xpDay,{date:'2028-2-29',count:10})
  assert.equal(s.xp,110)
  assert.deepEqual(reload(s),s)
  s.xp=2997
  assert.equal(xpLeft(s),3)
  assert.equal(addXp(s,5),3)
  assert.equal(playerRank(s).level,30)
  assert.equal(addXp(s,5),0)
  assert.equal(s.xpDay.count,13)
  now+=24*hour
  assert.equal(xpLeft(s),0)
  assert.equal(addXp(s,10),0)
  assert.equal(s.xp,3000)
  assert.deepEqual(reload(s),s)
})

test('affection is personal, feeding raises fullness and only the player earns XP', () => {
  const s = newGame()
  assert.equal(s.friends.dog.fullness,80)
  assert.ok(!Object.hasOwn(s.friends.dog,'xp'))
  love(s)
  assert.equal(s.xp,0)
  feed(s, 'apple')
  assert.equal(s.friends.dog.fullness,100)
  feed(s, 'corn')
  love(s, 3)
  assert.equal(s.xp,20)
  assert.equal(s.friends.dog.affection,35)
  s.coins = animals.cat.price
  assert.ok(adopt(s, 'cat'))
  assert.equal(s.friends.cat.fullness,80)
  love(s)
  assert.equal(s.friends.cat.affection,26)
  assert.equal(s.friends.dog.affection,35)
  assert.equal(s.xp,20)
  assert.deepEqual(reload(s), s)
})

test('legacy pet XP and early affection convert once without spending the daily allowance', () => {
  const s = newGame()
  s.coins = animals.cat.price + animals.bunny.price
  adopt(s, 'cat')
  adopt(s, 'bunny')
  s.friends.dog.affection = 80
  s.friends.cat.affection = 12
  s.friends.bunny.affection = 50
  delete s.xp
  delete s.xpDay
  for(const pet of Object.values(s.friends))delete pet.fullness
  s.friends.bunny.xp=31
  s.friends.cat.xp=4
  const migrated = reload(s)
  assert.equal(migrated.version, 1)
  assert.equal(migrated.xp,90)
  assert.equal(xpLeft(migrated),100)
  assert.deepEqual(migrated.bag,s.bag)
  for(const [id,p] of Object.entries(migrated.friends)){
    assert.equal(p.fullness,80)
    assert.ok(!Object.hasOwn(p,'xp'))
    assert.equal(p.affection,s.friends[id].affection)
  }
  assert.deepEqual(reload(migrated), migrated)
  s.friends.bunny.xp=4000
  assert.equal(reload(s).xp,3000)
  for (const xp of [-1, 2.5, '5', null, NaN, Infinity]) {
    const invalid = structuredClone(migrated)
    invalid.friends.cat.xp = xp
    assert.throws(() => validate(invalid))
    assert.throws(()=>validate({...migrated,xp}))
  }
  assert.throws(()=>reload({...migrated,xp:3001}))
  for(const fullness of [101,-1,1.5,'1',null]){
    const invalid=structuredClone(migrated)
    invalid.friends.dog.fullness=fullness
    assert.throws(()=>reload(invalid))
  }
  for(const xpDay of [null,[],{},false,{date:'2028-2-30',count:1},{date:today()},
    ...[101,-1,1.5,'1',null].map(count=>({date:today(),count}))]){
    assert.throws(()=>reload({...migrated,xp:200,xpDay}))
  }
  assert.throws(()=>reload({...migrated,xpDay:{date:today(),count:91}}))
})

test('the hunger warning, going out and using a skill have distinct thresholds',()=>{
  const s=newGame(),p=s.friends.dog
  for(const fullness of [0,1,9,10,11,19,20,21,39,40,41,80,100]){
    p.fullness=fullness
    assert.equal(hungry(p),fullness<40)
    assert.equal(canGoOut(p),fullness>=10)
    assert.equal(canSkill(s,'dog'),fullness>=20)
    assert.equal(reload(s).friends.dog.fullness,fullness)
  }
  p.fullness=29
  assert.ok(useSkill(s,'dog'))
  assert.ok(hungry(p))
  assert.equal(canGoOut(p),false)
  assert.ok(feed(s,'corn'))
  assert.ok(canGoOut(p))
  assert.ok(hungry(p))
  assert.ok(feed(s,'apple'))
  assert.equal(hungry(p),false)
})

test('old saves initialize missing fullness only and preserve hungry partners across switches',()=>{
  const old=newGame()
  old.coins=animals.cat.price
  assert.ok(adopt(old,'cat'))
  delete old.friends.dog.fullness
  old.friends.cat.fullness=0
  const s=reload(old)
  assert.equal(s.friends.dog.fullness,80)
  assert.ok(hungry(s.friends.cat))
  assert.equal(canGoOut(s.friends.cat),false)
  assert.ok(adopt(s,'dog'))
  assert.ok(canGoOut(s.friends.dog))
  assert.equal(hungry(s.friends.dog),false)
  assert.equal(reload(s).friends.cat.fullness,0)
})

test('each food restores its own value, caps at 100 and can still be shared when full',()=>{
  assert.deepEqual(Object.keys(foodFullness).sort(),[...food].sort())
  assert.deepEqual(foodFullness,{
    carrot:15,berry:15,corn:15,fish:25,apple:20,cookie:20,
    salad:35,soup:40,rice:45,cake:45,noodles:55,royal:70,bento:75,
    dogCan:60,catCan:60,bunnyCan:60,foxCan:60,parrotCan:60,penguinCan:60,unicornCan:60,
    clownfishMeal:35,blueTangMeal:38,pufferMeal:40,butterflyfishMeal:45,squidMeal:48,
    seahorseMeal:50,lobsterMeal:60,dungenessMeal:65,mantaMeal:75,kingCrabMeal:85
  })
  for(const item of food){

    const id=cans.includes(item)?item.slice(0,-3):'dog'
    const s=withCompanion(id),xp=s.xp
    const p=s.friends[id]
    s.bag[item]=3
    p.fullness=0
    assert.ok(feed(s,item))
    assert.equal(p.fullness,foodFullness[item])
    p.fullness=99
    assert.ok(feed(s,item))
    assert.equal(p.fullness,100)
    assert.ok(feed(s,item))
    assert.equal(p.fullness,100)
    assert.equal(s.bag[item],0)
    assert.equal(p.fed,3)
    assert.equal(s.xp,xp+30)
    rejected(s,()=>feed(s,item),null)
    assert.deepEqual(reload(s),s)
  }
})

test('all seven companions spend only their own fullness and can recharge with food',()=>{
  assert.equal(skillCost,20)
  assert.deepEqual(Object.keys(skills),Object.keys(animals))
  for(const [id,{title,help,icon}] of Object.entries(skills)){
    assert.ok(title&&help&&icon)
    const s=withCompanion(id),xp=s.xp
    const other=id==='dog'?'cat':'dog'
    assert.equal(canSkill(s,other),false)
    rejected(s,()=>useSkill(s,other))
    for(const remaining of [60,40,20,0]){
      assert.ok(canSkill(s,id))
      assert.ok(useSkill(s,id))
      assert.equal(s.friends[id].fullness,remaining)
    }
    assert.equal(canSkill(s,id),false)
    rejected(s,()=>useSkill(s,id))
    assert.equal(s.xp,xp)
    assert.ok(feed(s,'corn'))
    assert.equal(s.friends[id].fullness,15)
    rejected(s,()=>useSkill(s,id))
    assert.ok(feed(s,'apple'))
    assert.equal(s.friends[id].fullness,35)
    assert.ok(useSkill(s,id))
    assert.equal(s.friends[id].fullness,15)
    rejected(s,()=>useSkill(s,id))
    assert.deepEqual(reload(s),s)
  }
})

test('the bunny waters all dry plots once without restarting timers or watering empty plots', () => {
  const s = newGame()
  const now = Date.now()
  s.plots = [null, null, null]
  for (const [i, crop] of crops.entries()) assert.ok(garden(s, i, crop, now))
  assert.ok(garden(s, 1, 'water', now - 5000))
  rejected(s, () => waterAll(s, now), 0)
  s.coins=animals.bunny.price
  assert.ok(adopt(s,'bunny'))
  rejected(s,()=>waterAll(s,NaN),0)
  assert.equal(waterAll(s, now), 2)
  assert.equal(s.friends.bunny.fullness,60)
  assert.deepEqual(s.plots.map(p => p.end), [now + 2*hour, now + 2*hour - 5000, now + 2*hour])
  rejected(s, () => waterAll(s, now + 1000), 0)
  assert.ok(garden(s, 0, 'pick', now + 2*hour))
  rejected(s, () => waterAll(s, now + 2*hour + 1), 0)
})

function finishPit(s, roll=0) {
  const {target,needed,taps} = s.sand
  let result
  for (let n=taps; n<needed; n++) result=digClam(s,target,()=>roll)
  return result
}

test('a round gives one shell and does not automatically spend the puppy’s treasure skill', () => {
  const s = newGame()
  assert.equal(skills.dog.title,'寻宝')
  assert.ok(skills.dog.help.includes('贝壳'))
  finishPit(s)
  finishPit(s)
  assert.equal(s.bag.shell, undefined)
  assert.equal(finishPit(s).shells, 1)
  assert.equal(s.bag.shell, 1)
  assert.equal(s.xp,10)
  finishPit(s)
  finishPit(s)
  assert.equal(s.bag.shell, 1)
  assert.equal(finishPit(s).shells, 1)
  assert.equal(s.bag.shell, 2)
  assert.equal(s.bag.clam, 6)
  assert.equal(s.xp,20)
  assert.equal(s.friends.dog.fullness,80)
  assert.equal(s.coins, 20)
  assert.deepEqual(reload(s), s)
})

test('changing pets never changes catches or automatic shell rewards', () => {
  const s = newGame()
  s.coins=animals.cat.price
  for (const pet of ['cat','dog']) {
    assert.ok(adopt(s,pet))
    assert.equal(finishPit(s,.98).kind,'miss')
    assert.equal(finishPit(s,.8055).item,'octopus')
    const result=finishPit(s,.98)
    assert.equal(result.shells,1)
    assert.equal(result.item,null)
    assert.equal(result.xp,10)
    assert.equal(canSkill(s,'dog'),pet==='dog')
  }
  assert.equal(s.bag.octopus,2)
  assert.equal(s.bag.shell,2)
  assert.equal(s.xp,20)
})

test('the cat excludes one wrong answer including zero without affecting first try credit', () => {
  const s = newGame()
  const q = Object.assign(question(s),{a:2,b:1,op:'-',answer:1,options:[0,1,2]})
  assert.equal(q.hint, null)
  rejected(s, () => hint(s, q), null)
  assert.equal(q.hint, null)
  s.coins=animals.cat.price
  assert.ok(adopt(s,'cat'))
  assert.equal(hint(s, q), 0)
  assert.equal(s.friends.cat.fullness,60)
  const before = structuredClone(s)
  assert.equal(q.hint, 0)
  assert.equal(hint(s, q), null)
  assert.equal(answer(s, q, 0), null)
  assert.deepEqual(s, before)
  assert.deepEqual(q.tried, [])
  assert.deepEqual(answer(s, q, 1), {bonus: false, coins: 2, rewarded: true})
  assert.equal(s.first, 1)
  assert.equal(s.recent[0].ok, true)
})

test('hints work once on each new question and never select a tried answer or a completed problem', () => {
  const s = newGame()
  s.coins=animals.cat.price
  assert.ok(adopt(s,'cat'))
  const q = question(s)
  const [first, second] = q.options.filter(n => n !== q.answer)
  assert.equal(answer(s, q, first), false)
  assert.equal(hint(s, q), second)
  assert.deepEqual(q.tried, [first])
  assert.equal(answer(s, q, second), null)
  assert.ok(answer(s, q, q.answer))
  assert.equal(s.first, 0)
  const done = question(s)
  assert.ok(answer(s, done, done.answer))
  assert.equal(hint(s, done), null)
  const next = question(s)
  const hidden = hint(s, next)
  assert.ok(next.options.includes(hidden))
  assert.notEqual(hidden, next.answer)
  assert.equal(hint(s, next), null)
  assert.equal(s.friends.cat.fullness,40)
  const tried=question(s)
  for(const n of tried.options)if(n!==tried.answer)assert.equal(answer(s,tried,n),false)
  rejected(s,()=>hint(s,tried),null)
})

test('the cat helps a growing plot and ignores stale or no longer useful questions',()=>{
  const s=growingGarden()
  s.coins=animals.cat.price
  assert.ok(adopt(s,'cat'))
  const old=cropQuestion(s,0),q=cropQuestion(s,1)
  rejected(s,()=>hint(s,old),null)
  const n=hint(s,q)
  assert.ok(q.options.includes(n)&&n!==q.answer)
  assert.equal(s.friends.cat.fullness,60)
  assert.equal(answerCrop(s,q,n),null)
  assert.ok(answerCrop(s,q,q.answer))
  const ripe=cropQuestion(s,0)
  s.plots[0].end=1
  rejected(s,()=>hint(s,ripe),null)
  const fresh=question(s)
  s.friends.cat.fullness=19
  rejected(s,()=>hint(s,fresh),null)
})

test('fox harvest is optional, costs fullness only on ripe plots and adds one item', () => {
  const s = newGame()
  rejected(s,()=>garden(s,0,'harvest'))
  s.coins = animals.fox.price
  assert.ok(adopt(s, 'fox'))
  assert.ok(garden(s, 0, 'pick'))
  assert.equal(s.bag.carrot, 2)
  assert.equal(s.friends.fox.fullness,80)
  rejected(s,()=>garden(s,0,'harvest'))
  assert.ok(garden(s,2,'corn'))
  rejected(s,()=>garden(s,2,'harvest'))
  assert.ok(garden(s,2,'water'))
  rejected(s,()=>garden(s,2,'harvest'))
  s.friends.fox.fullness=19
  rejected(s,()=>garden(s,1,'harvest'))
  s.friends.fox.fullness=20
  rejected(s,()=>garden(s,1,'harvest',Infinity))
  assert.ok(garden(s,1,'harvest'))
  assert.equal(s.friends.fox.fullness,0)
  assert.equal(s.bag.berry, 3)
  assert.equal(s.harvests, 2)
  assert.deepEqual(reload(s), s)
})

test('the shop stacks consumables, allows exact change and rejects unaffordable or unknown goods', () => {
  const s = newGame()
  s.coins = 2 * cost.dogCan
  for (const item of ['leaf', 'flower', 'unknown', 'constructor', 'ball', 'fish', 'apple', 'berry']) {
    rejected(s, () => buy(s, item))
  }
  assert.ok(buy(s, 'dogCan'))
  assert.ok(buy(s, 'dogCan'))
  assert.equal(s.bag.dogCan, 2)
  assert.equal(s.coins, 0)
  rejected(s, () => buy(s, 'dogCan'))
})

test('the shop sells toys, outfits, companion accessories and one kind of can per pet', () => {
  assert.deepEqual(cans, Object.keys(animals).map(id => id + 'Can'))
  assert.deepEqual(Object.keys(cost).sort(), [...toys, ...gear, ...cans, ...Object.keys(equips)].sort())
  for (const id of Object.keys(animals)) {
    const can = id + 'Can', s = withCompanion(id,cost[can])
    assert.ok(buy(s, can))
    assert.equal(s.coins, 0)
    if (id === 'dog') s.coins = animals.cat.price
    assert.ok(adopt(s, id === 'dog' ? 'cat' : 'dog'))
    rejected(s, () => feed(s, can), null)
    assert.ok(adopt(s, id))
    assert.deepEqual(feed(s, can), {amount:4,prize:false})
    assert.equal(s.bag[can], 0)
    assert.deepEqual(reload(s), s)
  }
})

test('every toy and outfit can be purchased only once, and outfits cannot be crafted', () => {
  assert.deepEqual(gear, ['scarf', 'bow', 'bee', 'flower', 'cape'])
  for (const item of [...toys, ...gear]) {
    const s = newGame()
    assert.ok(Number.isInteger(cost[item]) && cost[item] > 0)
    Object.assign(s.bag, {leaf: 5, wood: 5, shell: 5, yarn: 5})
    rejected(s, () => startCooking(s, item))
    s.coins = 2 * cost[item]
    assert.ok(buy(s, item))
    assert.equal(s.coins, cost[item])
    assert.equal(s.bag[item], 1)
    rejected(s, () => buy(s, item))
    if (gear.includes(item)) {
      s.friends.dog.outfit = item
      assert.equal(reload(s).friends.dog.outfit, item)
    }
  }
})

test('wrong answers can be retried without losing progress or collecting twice', () => {
  const s = newGame()
  const q = question(s)
  const mistakes = q.options.filter(n => n !== q.answer)
  assert.deepEqual(q.tried, [])
  assert.equal(q.done, false)
  rejected(s, () => answer(s, q, -1), null)
  for (const n of mistakes) {
    rejected(s, () => answer(s, q, n))
    rejected(s, () => answer(s, q, n), null)
  }
  assert.deepEqual(q.tried, mistakes)
  assert.deepEqual(answer(s, q, q.answer), {bonus: false, coins: 2, rewarded: true})
  assert.equal(q.done, true)
  assert.equal(s.first, 0)
  assert.equal(s.total, 1)
  assert.equal(s.xp,5)
  assert.equal(s.coins, 2)
  assert.deepEqual(s.last, {a: q.a, b: q.b, op: q.op})
  assert.deepEqual(s.recent, [{...s.last, answer: q.answer, ok: false}])
  rejected(s, () => answer(s, q, q.answer), null)
  assert.deepEqual(reload(s), s)
})

test('entering the island grants 40 coins once per local day, independent of the mailbox', t => {
  let now = new Date(2028, 0, 31, 23, 59, 59).getTime()
  t.mock.method(Date, 'now', () => now)
  let s = newGame()
  s.today = today()
  assert.equal(dailyStatus(s).login, 0)
  assert.equal(s.coins, 0)
  assert.equal(login(s), 40)
  assert.equal(dailyStatus(s).total, 40)
  assert.ok(buy(s, 'dogCan'))
  s = reload(s)
  rejected(s, () => login(s), 0)
  assert.equal(s.coins, 40-cost.dogCan)
  now += 1000
  assert.equal(login(s), 40)
  rejected(s, () => login(s), 0)
  assert.equal(s.coins, 80-cost.dogCan)
  assert.deepEqual(s.daily, {...freshDay(),login:40})
  assert.equal(s.today, '2028-1-31')
})

test('the first ten completions earn 20 coins, with yarn on the fifth and tenth', () => {
  let s = newGame()
  assert.equal(s.level, '50')
  assert.deepEqual(s.daily, freshDay())
  assert.deepEqual(dailyStatus(s), {used:0,limit:10,left:10,maximum:40,login:0,math:0,games:0,prayer:0,total:0,freeHint:true})
  s.level = 'plus'
  const recent = []
  for (let i = 1; i <= 12; i++) {
    const q = question(s)
    assert.equal(q.op, '+')
    assert.ok(q.answer <= 10)
    if (i === 5) assert.equal(answer(s, q, q.options.find(n => n !== q.answer)), false)
    const rewarded = i <= 10, bonus = rewarded && i % 5 === 0
    assert.deepEqual(answer(s, q, q.answer), {bonus, coins: rewarded ? 2 : 0, rewarded})
    rejected(s, () => answer(s, q, q.answer), null)
    assert.equal(dailyStatus(s).used,Math.min(i,10))
    recent.unshift({a: q.a, b: q.b, op: q.op, answer: q.answer, ok: i !== 5})
    s = reload(s)
    assert.deepEqual(s.recent, recent.slice(0, 10))
  }
  assert.equal(s.total, 12)
  assert.equal(s.first, 11)
  assert.equal(s.xp,60)
  assert.equal(s.coins, 20)
  assert.equal(s.bag.yarn, 3)
})

function solve(s) {
  const q = question(s)
  return answer(s, q, q.answer)
}

test('changing difficulty and switching pets never starts another reward allowance', () => {
  const s = newGame()
  s.limit = 5
  const levels = ['10','20','plus','50','100']
  for (const level of levels) {
    s.level = level
    assert.ok(solve(s).rewarded)
  }
  s.coins = animals.cat.price
  assert.ok(adopt(s,'cat'))
  const restored = reload(s)
  for (const level of levels) {
    restored.level = level
    assert.deepEqual(solve(restored), {coins:0,bonus:false,rewarded:false})
  }
  assert.equal(restored.total,10)
  assert.equal(restored.first,10)
  assert.equal(restored.coins,0)
  assert.equal(restored.bag.yarn,2)
  assert.deepEqual(dailyStatus(restored),{used:5,limit:5,left:0,maximum:40,login:0,math:10,games:0,prayer:0,total:10,freeHint:true})
})

test('practice after the cap keeps statistics and never accelerates crops', t => {
  const now = Date.now()
  t.mock.method(Date,'now',()=>now)
  const s = newGame()
  for (let j = 0; j < 10; j++) solve(s)
  assert.ok(garden(s,2,'corn'))
  assert.ok(garden(s,2,'water'))
  const before = structuredClone(s)
  const q = question(s)
  assert.equal(answer(s,q,q.options.find(n => n !== q.answer)),false)
  assert.deepEqual(answer(s,q,q.answer),{coins:0,bonus:false,rewarded:false})
  assert.equal(s.recent[0].ok,false)
  assert.equal(s.first,10)
  assert.equal(s.total,11)
  assert.equal(q.done,true)
  rejected(s,()=>answer(s,q,q.answer),null)
  for (let j = 0; j < 5; j++) solve(s)
  assert.equal(s.first,15)
  assert.equal(s.total,16)
  for (const key of ['coins','bag','plots','daily']) assert.deepEqual(s[key],before[key])
  assert.deepEqual(reload(s),s)
})

test('each question limit pays two coins per question and awards yarn every five questions', () => {
  for (const limit of [5, 10, 15, 20]) {
    const s = newGame()
    s.limit = limit
    for (let n=1; n<=limit; n++) {
      const before = s.coins
      const reward = solve(s)
      assert.equal(s.coins, 2*n)
      assert.deepEqual(reward,{coins:s.coins-before,bonus:n%5===0,rewarded:true})
      assert.equal(dailyStatus(s).math, s.coins)
    }
    assert.deepEqual(solve(s), {coins:0,bonus:false,rewarded:false})
    assert.equal(s.bag.yarn, 1+limit/5)
    assert.deepEqual(reload(s), s)
  }
})

test('changing the daily limit retains rewards earned earlier in the day', () => {
  let s = newGame()
  assert.deepEqual(rewardLimits,[5,10,15,20])
  for (let j = 0; j < 8; j++) solve(s)
  s.limit = 5
  s = reload(s)
  assert.deepEqual(dailyStatus(s),{used:8,limit:5,left:0,maximum:40,login:0,math:16,games:0,prayer:0,total:16,freeHint:true})
  assert.equal(solve(s).rewarded,false)
  s.limit = 10
  assert.deepEqual(dailyStatus(s),{used:8,limit:10,left:2,maximum:40,login:0,math:16,games:0,prayer:0,total:16,freeHint:true})
  assert.equal(solve(s).coins,2)
  assert.equal(solve(s).coins,2)
  assert.equal(solve(s).rewarded,false)
  s.limit = 15
  assert.deepEqual(dailyStatus(s),{used:10,limit:15,left:5,maximum:40,login:0,math:20,games:0,prayer:0,total:20,freeHint:true})
  for (let j = 0; j < 5; j++) solve(s)
  assert.equal(solve(s).rewarded,false)
  assert.equal(s.coins,30)
  assert.equal(s.bag.yarn,4)
  assert.deepEqual(reload(s),s)
})

test('switching limits midway never exceeds or loses any of the remaining coin allowance', () => {
  for (const from of rewardLimits) for (const to of rewardLimits) {
    for (let n=1; n<Math.min(from,to); n++) {
      let s = newGame()
      s.limit = from
      for (let j=0; j<n; j++) solve(s)
      s.limit = to
      s = reload(s)
      for (let j=n; j<to; j++) {
        const before = s.coins
        const result = solve(s)
        assert.equal(result.coins, s.coins-before)
        assert.equal(result.rewarded, result.coins>0)
        assert.ok(s.coins<=40)
      }
      assert.equal(s.coins,2*to)
      assert.equal(dailyStatus(s).left,0)
      assert.deepEqual(reload(s),s)
    }
  }
})

test('local midnight resets the allowance and bonus position without a reload', t => {
  let clock = new Date(2028,1,28,23,59,59).getTime()
  t.mock.method(Date,'now',()=>clock)
  const s = newGame()
  s.limit = 5
  s.today = today()
  assert.equal(today(),'2028-2-28')
  for (let j = 0; j < 7; j++) solve(s)
  assert.equal(dailyStatus(s).left,0)
  const pending = question(s)
  clock += 1000
  assert.equal(today(),'2028-2-29')
  assert.deepEqual(answer(s,pending,pending.answer),{coins:2,bonus:false,rewarded:true})
  assert.deepEqual(s.daily,{...freshDay(),count:1,math:2})
  assert.equal(s.today,'2028-2-28', 'gift history stays separate')
  for (let j=0; j<3; j++) assert.equal(solve(s).coins,2)
  assert.equal(solve(s).bonus,true)
  assert.equal(s.total,12)
  assert.equal(s.coins,20)
  clock += 24*60*60*1000
  assert.deepEqual(dailyStatus(reload(s)),{used:0,limit:5,left:5,maximum:40,login:0,math:0,games:0,prayer:0,total:0,freeHint:true})
})

test('older saves gain a fresh allowance and retain all unrelated progress', () => {
  const s = newGame()
  solve(s)
  delete s.daily
  delete s.limit
  const restored = reload(s)
  assert.deepEqual(restored,{...s,limit:10,daily:freshDay()})
  solve(restored)
  assert.deepEqual(reload(restored),restored)
})

test('legacy daily counters retain the wallet and credit prior 3 and 5 coin payments once', () => {
  for (const [count, math] of [[0,0],[1,3],[5,17],[10,34],[15,40]]) {
    const s = newGame()
    s.coins = 1234
    s.total = count
    s.limit = 15
    s.daily = {date:today(),count}
    const restored = reload(s)
    assert.equal(restored.coins,1234)
    assert.deepEqual(restored.daily,{...freshDay(),count,math})
    assert.deepEqual(reload(restored),restored)
    assert.equal(login(restored),40)
    for (let i=0;i<16;i++) solve(restored)
    const expected=Math.min(40,math+2*(15-count))
    assert.equal(dailyStatus(restored).math,expected)
    assert.equal(restored.coins,1234+40+expected-math)
  }
})

test('daily saves from before paid hints retain all earnings and gain the free hint', () => {
  const s = newGame()
  login(s)
  solve(s)
  const before = structuredClone(s)
  delete s.daily.freeHint
  assert.deepEqual(reload(s), before)
  for (const freeHint of [null,0,1,'true',[],{}]) {
    assert.throws(()=>reload({...s,daily:{...s.daily,freeHint}}))
  }
})

test('invalid reward settings and malformed daily counters are rejected on import', () => {
  const s = newGame()
  for (const limit of [null,0,1,6,11,16,10.5,'10',false]) {
    assert.throws(()=>validate({...s,limit}))
  }
  for (const daily of [null, 'today', [], {}, {date:today()}, {count:0}, {date:today(),count:1}]) {
    assert.throws(()=>validate({...s,daily}))
  }
  for (const date of [0,'','2026-13-1','2026-2-29','2026-4-31','2026-11-0','1/1/2026']) {
    assert.throws(()=>validate({...s,daily:{date,count:0}}))
  }
  for (const count of [-1,2.5,'3',null,21,NaN,Infinity]) {
    assert.throws(()=>validate({...s,total:20,daily:{date:today(),count}}))
  }
  for (const [key,values] of Object.entries({
    login:[-1,1,25,51,true,'50',null,undefined],
    games:[-10,1,45,60,'10',null,undefined],
    math:[-1,0,1.5,51,'5',null,undefined]
  })) {
    for (const value of values) {
      const daily={...freshDay(),count:1,math:5,[key]:value}
      assert.throws(()=>reload({...s,total:1,daily}))
    }
  }
  assert.throws(()=>reload({...s,daily:{...freshDay(),math:5}}))
})

test('switching to an easier level keeps previously completed harder problems', () => {
  const s = newGame()
  s.level = '100'
  const q = {a: 100, b: 28, op: '-', answer: 72, options: [72, 73, 82], tried: [], done: false}
  assert.ok(answer(s, q, 72))
  s.level = 'plus'
  const restored = reload(s)
  assert.equal(restored.recent[0].answer, 72)
  const next = question(restored)
  assert.equal(next.op, '+')
  assert.ok(next.answer <= 10)
})

test('adoption charges once and each pet remembers its name, food, clothing and affection', () => {
  const s = newGame()
  rejected(s, () => adopt(s, 'unknown'))
  s.coins = cost.scarf
  assert.ok(buy(s, 'scarf'))
  s.friends.dog.outfit = 'scarf'
  s.friends.dog.name = '黑豆'
  for (const id of ['cat','bunny','fox','parrot','penguin']) {
    const {price, fav} = animals[id]
    s.coins = price - 1
    rejected(s, () => adopt(s, id))
    s.coins++
    assert.ok(adopt(s, id))
    assert.equal(s.active, id)
    assert.equal(s.coins, 0)
    assert.equal(s.friends[id].outfit, 'none')
    s.bag[fav] = 1
    assert.deepEqual(feed(s, fav), {amount: 4, prize: false})
    assert.ok(adopt(s, 'dog'))
    assert.ok(adopt(s, id))
    assert.equal(s.friends[id].fed, 1)
    assert.equal(s.friends[id].affection, 29)
    assert.equal(s.coins, 0)
  }
  assert.ok(adopt(s, 'dog'))
  assert.equal(s.friends.dog.name, '黑豆')
  assert.equal(s.friends.dog.affection, 25)
  assert.equal(s.friends.dog.outfit, 'scarf')
  assert.deepEqual(reload(s), s)
})

test('all six friends share the home and switching back is always free', () => {
  let s = newGame()
  assert.equal(homeLimit, 6)
  assert.deepEqual(s.residents, ['dog'])
  const firstSix = ['dog', 'cat', 'bunny', 'fox', 'parrot', 'penguin']
  for (const id of firstSix.slice(1)) {
    s.coins = animals[id].price
    assert.ok(adopt(s, id))
    assert.deepEqual(s.residents, Object.keys(s.friends))
  }
  assert.deepEqual(s.residents, firstSix)
  assert.ok(adopt(s, 'fox'))
  assert.deepEqual(s.residents, firstSix)
  s.friends.fox.name = '小枫'
  s.coins = cost.cape
  assert.ok(buy(s, 'cape'))
  s.friends.fox.outfit = 'cape'
  love(s, 11)
  const fox = structuredClone(s.friends.fox)
  assert.deepEqual(s.residents, firstSix)
  assert.equal(Object.keys(s.friends).length, 6)
  assert.deepEqual(s.friends.fox, fox)
  assert.ok(feed(s, 'apple'))
  const friends = structuredClone(s.friends)
  s = reload(s)
  assert.ok(adopt(s, 'fox'))
  assert.equal(s.active, 'fox')
  assert.deepEqual(s.residents, firstSix)
  assert.deepEqual(s.friends, friends)
  assert.deepEqual(reload(s), s)
})

test('older saves keep every friend and reserve a home slot for the active pet', () => {
  const s = newGame()
  s.coins = 5000
  for (const id of ['cat', 'bunny', 'fox', 'parrot', 'penguin']) {
    assert.ok(adopt(s, id))
    love(s, 3)
    const old = structuredClone(s)
    delete old.residents
    const restored = reload(old)
    const {residents, ...previous} = restored
    assert.deepEqual(previous, old)
    assert.ok(residents.includes(id))
    assert.equal(new Set(residents).size, Math.min(Object.keys(s.friends).length, 6))
    assert.deepEqual(reload(restored), restored)
  }
})

test('invalid home rosters are rejected on import', () => {
  const s = newGame()
  s.coins = 5000
  assert.ok(adopt(s, 'cat'))
  for (const residents of [null, 'cat', {}, [], ['cat'], ['cat','cat'], ['cat','fox'], ['cat','constructor']]) {
    assert.throws(() => reload({...s, residents}))
  }
  for (const id of ['bunny', 'fox', 'parrot', 'penguin']) assert.ok(adopt(s, id))
  const all = Object.keys(s.friends)
  assert.deepEqual(all.length, 6)
  assert.throws(() => reload({...s, residents: [...all, 'dog']}))
  assert.throws(() => reload({...s, residents: all.filter(id => id !== s.active)}))
})

test('feeding consumes one food and affection awards yarn when crossing a multiple of ten', () => {
  const s = newGame()
  for (const item of ['fish', 'yarn', 'none']) rejected(s, () => feed(s, item), null)
  assert.deepEqual(feed(s, 'corn'), {amount: 4, prize: false})
  assert.equal(s.bag.corn, 0)
  rejected(s, () => feed(s, 'corn'), null)
  assert.deepEqual(feed(s, 'apple'), {amount: 2, prize: true})
  assert.equal(s.friends.dog.fed, 2)
  assert.equal(s.bag.yarn, 2)
  assert.equal(love(s), false)
  assert.equal(love(s, 3), false)
  assert.equal(s.friends.dog.affection, 35)
  assert.equal(s.bag.yarn, 2)
})

test('the kitchen uses six beach finds, ten diving catches and one garden recipe', () => {
  assert.deepEqual(recipes, {
    salad: {berry: 1, carrot: 1}, soup: {clam: 1, corn: 1}, rice: {crab: 1, carrot: 1},
    cake: {moonShell: 1, berry: 1}, noodles: {razor: 1, corn: 1},
    royal: {kingRazor: 1, carrot: 1, corn: 1}, bento: {octopus: 1, berry: 1, corn: 1},
    clownfishMeal:{clownfish:1,corn:1},blueTangMeal:{blueTang:1,carrot:1},pufferMeal:{puffer:1,corn:1},
    butterflyfishMeal:{butterflyfish:1,carrot:1},squidMeal:{squid:1,corn:1},seahorseMeal:{seahorse:1,berry:1},
    lobsterMeal:{lobster:1,corn:1},dungenessMeal:{dungeness:1,carrot:1},mantaMeal:{manta:1,berry:1},
    kingCrabMeal:{kingCrab:1,corn:1}
  })
  assert.deepEqual(meals, Object.keys(recipes))
  assert.deepEqual(Object.keys(cookSeconds),meals)
  assert.ok(meals.every(id=>Number.isInteger(cookSeconds[id])&&cookSeconds[id]>0&&cookSeconds[id]<=60))
  assert.equal(Object.values(cookSeconds).reduce((sum,n)=>sum+n,0)/meals.length,30)
  const s = newGame()
  s.coins = 500
  assert.deepEqual(resources, ['leaf', 'wood', 'shell', 'yarn'])
  for (const id of [...ingredients, ...resources]) {
    s.bag[id] = 3
    rejected(s, () => feed(s, id), null)
    rejected(s, () => buy(s, id))
    rejected(s, () => startCooking(s, id))
  }
  for (const id of meals) rejected(s, () => buy(s, id))
  assert.deepEqual(reload(s), s)
})

test('every dish uses ingredients on start, finishes once and adds four affection per meal', t => {
  let now=Date.now()
  t.mock.method(Date,'now',()=>now)
  for (const [item, materials] of Object.entries(recipes)) {
    let s = newGame()
    s.coins = animals.cat.price
    assert.ok(adopt(s, 'cat'))
    rejected(s, () => startCooking(s, 'unknown'))
    rejected(s, () => startCooking(s, item))
    const pets = structuredClone(s.friends)
    for (const [id, n] of Object.entries(materials)) s.bag[id] = n
    for (const id of Object.keys(materials)) {
      s.bag[id]--
      rejected(s, () => startCooking(s, item))
      s.bag[id]++
    }
    for (const count of [1,2]) {
      Object.assign(s.bag,materials)
      assert.ok(startCooking(s,item))
      const end=now+cookSeconds[item]*1000
      assert.deepEqual(s.cooking,{id:item,start:now,end})
      for (const id of Object.keys(materials)) assert.equal(s.bag[id], 0)
      assert.equal(s.bag[item]||0,count-1)
      s=reload(s)
      now=end-1
      rejected(s,()=>finishCooking(s),'')
      now=end
      assert.equal(finishCooking(s),item)
      assert.equal(s.cooking,null)
      assert.equal(s.bag[item],count)
      rejected(s,()=>finishCooking(s),'')
    }
    rejected(s, () => startCooking(s, item))
    assert.deepEqual(s.friends, pets)
    s = reload(s)
    assert.deepEqual(feed(s, item), {amount: 4, prize: false})
    assert.equal(s.bag[item], 1)
    assert.deepEqual(feed(s, item), {amount: 4, prize: true})
    assert.equal(s.bag[item], 0)
    rejected(s, () => feed(s, item), null)
    assert.deepEqual(s.friends.dog, pets.dog)
    assert.deepEqual(s.friends.cat, {...pets.cat, fullness:100, affection:33, fed:2, moodUntil:now+7*24*hour})
    assert.equal(s.xp,20)
    assert.deepEqual(reload(s), s)
  }
})

test('one occupied pot blocks other recipes and credits an overdue meal after offline play', t => {
  let now = new Date(2028,6,1,23,59,59).getTime()
  t.mock.method(Date,'now',()=>now)
  const s = newGame()
  s.bag={berry:4,carrot:4,corn:2,clam:2}
  assert.ok(startCooking(s,'salad'))
  rejected(s,()=>startCooking(s,'salad'))
  rejected(s,()=>startCooking(s,'soup'))
  now+=4*hour
  const restored=reload(s)
  // The three activity counters advance on load, not when cooking was started.
  assert.deepEqual(restored,{...s,
    paper:{...s.paper,daily:{date:today(),drops:0}},
    brawl:{...s.brawl,daily:{date:today(),wins:0}},
    deep:{...s.deep,day:{date:today(),count:0}}
  })
  assert.equal(finishCooking(restored),'salad')
  assert.deepEqual(restored.bag,{berry:3,carrot:3,corn:2,clam:2,salad:1})
  const collected=reload(restored)
  rejected(collected,()=>finishCooking(collected),'')
  assert.ok(startCooking(restored,'soup'))
  assert.equal(finishCooking(restored,now+20000),'soup')
  assert.deepEqual(restored.bag,{berry:3,carrot:3,corn:1,clam:1,salad:1,soup:1})
})

test('old inventories survive cooking migration and invalid pot saves or clocks cannot produce meals',t=>{
  const now=Date.now()
  t.mock.method(Date,'now',()=>now)
  const s=newGame()
  s.bag={...recipes.salad,salad:2}
  const old=structuredClone(s)
  delete old.cooking
  assert.deepEqual(reload(old),s)
  for(const id of ['constructor','__proto__','carrot',['salad'],null]) rejected(s,()=>startCooking(s,id))
  for(const clock of [null,NaN,Infinity,-1,now+.1,String(now)]) rejected(s,()=>startCooking(s,'salad',clock))
  assert.ok(startCooking(s,'salad',now))
  for(const clock of [null,NaN,Infinity,now+10000.5]) rejected(s,()=>finishCooking(s,clock),'')
  for(const cooking of [false,{},[],{...s.cooking,id:'dogCan'},{...s.cooking,id:['salad']},
    {id:'salad',start:now+1,end:now+10001},{...s.cooking,start:-1},{...s.cooking,start:String(now)},
    {id:'salad',start:now},{...s.cooking,end:now-50},{...s.cooking,end:now+10001}]){
    assert.throws(()=>reload({...s,cooking}))
  }
})

test('only a watered crop ripens after exactly two hours, and each plot pays out just once', () => {
  const now = Date.now()
  for (const kind of crops) {
    let s = newGame()
    for (const index of [-1, 3, 1.5, '2']) rejected(s, () => garden(s, index, kind, now))
    for (const action of ['water', 'pick', 'fish']) rejected(s, () => garden(s, 2, action, now))
    const inventory = s.bag[kind] || 0
    assert.ok(garden(s, 2, kind, now))
    rejected(s, () => garden(s, 2, kind, now))
    rejected(s, () => garden(s, 2, 'pick', now + 60000))
    assert.ok(garden(s, 2, 'water', now))
    s = reload(s)
    assert.equal(s.plots[2].end, now + 2*hour)
    rejected(s, () => garden(s, 2, 'water', now + 1))
    rejected(s, () => garden(s, 2, 'pick', now + 2*hour - 1))
    assert.ok(garden(s, 2, 'pick', now + 2*hour))
    assert.equal(s.bag[kind], inventory + 2)
    assert.equal(s.harvests, 1)
    rejected(s, () => garden(s, 2, 'pick', now + 2*hour + 1))
    assert.ok(garden(s, 2, kind, now + 2*hour + 2))
  }
})

test('ordinary quiz and fishing answers leave all crop timers untouched', t => {
  const now = Date.now()
  t.mock.method(Date, 'now', () => now)
  const s = newGame()
  s.plots = [null, null, null]
  for (const [i, kind] of crops.entries()) assert.ok(garden(s, i, kind))
  for (const i of [0, 2]) assert.ok(garden(s, i, 'water'))
  const q = question(s)
  rejected(s, () => answer(s, q, q.options.find(n => n !== q.answer)))
  assert.ok(answer(s, q, q.answer))
  for (let n=0;n<12;n++) solve(s)
  assert.deepEqual(s.plots.map(p => p.end), [now+2*hour, 0, now+2*hour])
  for (const i of [0,1,2]) rejected(s, () => garden(s, i, 'pick'))
  assert.equal(cropLeft(s),5)
})

function growingGarden() {
  const s=newGame()
  s.plots=[null,null,null]
  for (const [i,kind] of crops.entries()) {
    assert.ok(garden(s,i,kind))
    assert.ok(garden(s,i,'water'))
  }
  return s
}

test('one correct garden answer saves exactly an hour on one plot and records the retry without prizes', t => {
  let now=Date.now()
  t.mock.method(Date,'now',()=>now)
  const s=growingGarden()
  s.level='plus'
  const before=structuredClone(s)
  const q=cropQuestion(s,1)
  assert.equal(q.plot,1)
  assert.equal(q.crop,'berry')
  assert.equal(q.cropEnd,now+2*hour)
  assert.equal(q.op,'+')
  assert.ok(q.a+q.b<=10)
  rejected(s,()=>answer(s,q,q.answer),null)
  rejected(s,()=>answerCrop(s,q,-1),null)
  const wrong=q.options.find(n=>n!==q.answer)
  rejected(s,()=>answerCrop(s,q,wrong))
  assert.deepEqual(q.tried,[wrong])
  assert.equal(q.done,false)
  rejected(s,()=>answerCrop(s,q,wrong),null)
  assert.equal(s.xp,0)
  assert.equal(cropLeft(s),5)
  const end=now+hour
  now+=9000
  assert.deepEqual(answerCrop(s,q,q.answer),{ripe:false,end})
  assert.deepEqual(s.plots.map(p=>p.end),[before.plots[0].end,end,before.plots[2].end])
  assert.equal(q.done,true)
  rejected(s,()=>answerCrop(s,q,q.answer),null)
  assert.equal(cropLeft(s),4)
  assert.equal(s.total,1)
  assert.equal(s.first,0)
  assert.equal(s.xp,5)
  assert.deepEqual(s.last,{a:q.a,b:q.b,op:q.op})
  assert.deepEqual(s.recent,[{...s.last,answer:q.answer,ok:false}])
  for (const key of ['coins','daily','bag','friends','harvestToday']) assert.deepEqual(s[key],before[key])
  const next=cropQuestion(s,1)
  assert.deepEqual(answerCrop(s,next,next.answer),{ripe:true,end:now})
  assert.equal(s.total,2)
  assert.equal(s.first,1)
  assert.equal(s.recent[0].ok,true)
  assert.equal(cropLeft(s),3)
  assert.ok(garden(s,1,'pick'))
  assert.deepEqual(reload(s),s)
})

test('dry, empty, ripe, replaced and already accelerated plots reject stale garden questions', t => {
  // Anchor at local noon: the case advances the clock by an hour, and a real
  // wall clock would cross midnight and reset the daily garden count mid-test.
  const noon=new Date(); noon.setHours(12,0,0,0)
  let now=noon.getTime()
  t.mock.method(Date,'now',()=>now)
  const s=newGame()
  for (const i of [null,'0',-1,0,1,2,2.5,3]) rejected(s,()=>cropQuestion(s,i),null)
  assert.ok(garden(s,2,'corn'))
  rejected(s,()=>cropQuestion(s,2),null)
  assert.ok(garden(s,2,'water'))
  const ordinary=question(s)
  rejected(s,()=>answerCrop(s,ordinary,ordinary.answer),null)
  const old=cropQuestion(s,2)
  s.plots[2]={...s.plots[2]}
  rejected(s,()=>answerCrop(s,old,old.answer),null)
  const a=cropQuestion(s,2),b=cropQuestion(s,2)
  assert.ok(answerCrop(s,a,a.answer))
  rejected(s,()=>answerCrop(s,b,b.answer),null)
  const late=cropQuestion(s,2)
  now+=hour
  rejected(s,()=>answerCrop(s,late,late.answer),null)
  assert.ok(garden(s,2,'pick'))
  rejected(s,()=>answerCrop(s,late,late.answer),null)
  assert.equal(s.total,1)
  assert.equal(cropLeft(s),4)
})

test('five garden solves are independent of regular rewards and refresh at local midnight', t => {
  let now=new Date(2028,1,28,23,59,59).getTime()
  t.mock.method(Date,'now',()=>now)
  let s=growingGarden()
  s.limit=5
  for(let j=0;j<5;j++) solve(s)
  const before=structuredClone(s)
  for (const i of [0,0,1,1]) {
    const q=cropQuestion(s,i)
    assert.ok(answerCrop(s,q,q.answer))
    s=reload(s)
  }
  assert.equal(cropLeft(s),1)
  const fifth=cropQuestion(s,2)
  assert.ok(answerCrop(s,fifth,fifth.answer))
  assert.equal(s.total,10)
  assert.equal(s.first,10)
  assert.equal(s.xp,50)
  assert.equal(cropLeft(s),0)
  assert.deepEqual(s.cropDay,{date:'2028-2-28',count:5})
  assert.deepEqual(s.daily,before.daily)
  assert.deepEqual(s.bag,before.bag)
  assert.equal(s.coins,before.coins)
  assert.equal(cropLeft(reload(s)),0)
  rejected(s,()=>cropQuestion(s,2),null)
  now+=1000
  assert.equal(cropLeft(s),5)
  const next=cropQuestion(s,2)
  assert.deepEqual(answerCrop(s,next,next.answer),{ripe:true,end:now})
  assert.equal(s.total,11)
  assert.equal(s.recent.length,10)
  assert.deepEqual(s.cropDay,{date:'2028-2-29',count:1})
  assert.equal(dailyStatus(s).left,5)
  assert.deepEqual(reload(s),s)
})

test('an unfinished garden question cannot spend a sixth use after another plot finishes first', () => {
  const s=growingGarden()
  s.total=s.cropDay.count=4
  const a=cropQuestion(s,0),b=cropQuestion(s,1)
  assert.ok(answerCrop(s,a,a.answer))
  rejected(s,()=>answerCrop(s,b,b.answer),null)
  assert.equal(b.done,false)
  assert.equal(s.total,5)
})

test('old crop deadlines are preserved and invalid crop timers or daily counts are rejected', t => {
  const now=Date.now()
  t.mock.method(Date,'now',()=>now)
  const old=newGame()
  delete old.cropDay
  old.plots[2]={kind:'corn',end:now+30000}
  const s=reload(old)
  assert.deepEqual(s,{...old,cropDay:{date:today(),count:0}})
  const q=cropQuestion(s,2)
  assert.deepEqual(answerCrop(s,q,q.answer),{ripe:true,end:now})
  for(const cropDay of [null,[],{},false,{date:today()},{date:'2028-2-30',count:0},
    ...[null,-1,1.5,'1',6].map(count=>({date:today(),count}))]){
    assert.throws(()=>reload({...s,total:10,cropDay}))
  }
  assert.throws(()=>reload({...s,total:0,first:0,recent:[]}))
  for(const end of [-1,1.5,'0',now+2*hour+1]){
    assert.throws(()=>reload({...s,plots:[null,null,{kind:'corn',end}]}))
  }
})

test('old map history and inventory survive the switch to daily apples and wood', () => {
  const old = newGame()
  delete old.harvestToday
  old.taken = ['wood','shell']
  old.rounds = 7
  Object.assign(old.bag,{leaf:5,wood:3,shell:9,yarn:4})
  const s = reload(old)
  assert.equal(names.wood,'木头')
  assert.deepEqual(s,{...old,harvestToday:{date:today(),apple:0,wood:0}})
  assert.equal(gather(s,'wood'),1)
  assert.deepEqual(s.bag,{...old.bag,wood:4})
  assert.deepEqual(s.taken,old.taken)
  assert.equal(s.rounds,7)
  assert.deepEqual(reload(s),s)
})

test('apple and wood each have three daily pickups shared by all pets, with no level bonus', () => {
  let s = newGame()
  s.xp=3000
  s.coins = animals.cat.price
  const before = structuredClone(s)
  for (const id of ['apple','wood']) {
    for (let i=0; i<3; i++) {
      assert.equal(remainingHarvest(s,id),3-i)
      assert.equal(gather(s,id),1)
      assert.equal(s.bag[id],(before.bag[id]||0)+i+1)
      assert.ok(adopt(s,i===0?'cat':'dog'))
      s = reload(s)
    }
    assert.equal(remainingHarvest(s,id),0)
    rejected(s,()=>gather(s,id),0)
  }
  assert.deepEqual(s.harvestToday,{date:today(),apple:3,wood:3})
  assert.deepEqual(s.friends.dog,before.friends.dog)
  assert.deepEqual(s.daily,before.daily)
  assert.equal(s.harvests,before.harvests)
  for (const id of ['leaf','shell','yarn','constructor',null,['apple']]) {
    assert.equal(remainingHarvest(s,id),0)
    rejected(s,()=>gather(s,id),0)
  }
})

test('local midnight refreshes both harvests independently of the saved coin counters', t => {
  let now = new Date(2028,1,28,23,59,59).getTime()
  t.mock.method(Date,'now',()=>now)
  const s = newGame()
  gather(s,'apple')
  gather(s,'wood')
  gather(s,'wood')
  const old = reload(s)
  now+=1000
  assert.equal(remainingHarvest(s,'wood'),3)
  assert.equal(remainingHarvest(s,'apple'),3)
  assert.equal(gather(s,'wood'),1)
  assert.equal(s.bag.wood,3)
  assert.equal(s.harvestToday.date,'2028-2-29')
  old.daily.date=today()
  assert.equal(gather(old,'apple'),1)
  assert.equal(remainingHarvest(old,'apple'),2)
  assert.equal(remainingHarvest(old,'wood'),3)
  assert.equal(old.bag.apple,s.bag.apple+1)
})

test('invalid daily harvest records cannot replace the current inventory', () => {
  const s = newGame()
  for (const harvestToday of [null,[],{},false,{date:today(),apple:0},{date:'2028-2-30',apple:0,wood:0}]) {
    assert.throws(()=>reload({...s,harvestToday}))
  }
  for (const key of ['apple','wood']) for (const value of [null,-1,1.5,'1',4]) {
    assert.throws(()=>reload({...s,harvestToday:{...s.harvestToday,[key]:value}}))
  }
})

test('corrupt or incompatible saves are rejected before restoring', () => {
  const cases = [
    s => { s.version++ },
    s => { s.level = '999' },
    s => { s.coins = -1 },
    s => { s.coins = 2.5 },
    s => { s.sound = 'on' },
    s => { s.plots.pop() },
    s => { s.plots[0].kind = 'shell' },
    s => { s.plots[0].end = Date.now() + 3*hour },
    s => { s.bag.shell = -2 },
    s => { s.bag.unknown = 1 },
    s => { s.active = 'cat' },
    s => { delete s.friends.dog },
    s => { s.friends.dog.outfit = 'cape' },
    s => { s.friends.dog.name = '<b>' },
    s => { s.friends.dog.affection = -1 },
    s => { s.taken = ['wood', 'wood'] },
    s => { s.taken = ['fish'] },
    s => { s.recent = [{a: 1, b: 2, op: '*', answer: 2, ok: true}] }
  ]
  for (const corrupt of cases) {
    const s = newGame()
    corrupt(s)
    assert.throws(() => validate(s), Error, String(corrupt))
  }
  assert.throws(() => validate(null))
})

for (const [reason, corrupt] of [
  ['incorrect addition in a stored result', s => { s.recent[0].answer = 4 }],
  ['incorrect subtraction in a stored result', s => { s.recent[1].answer = 3 }],
  ['more first-try successes than completed questions', s => { s.first = s.total + 1 }],
  ['an oversized practice history', s => { s.recent.push({...s.recent[0]}) }],
  ['an invalid previous question', s => { s.last = 'invalid' }],
  ['an empty plot encoded as false', s => { s.plots[2] = false }],
  ['an empty plot encoded as zero', s => { s.plots[2] = 0 }],
  ['an empty plot encoded as an empty string', s => { s.plots[2] = '' }]
]) {
  test('save validation rejects ' + reason, () => {
    const s = newGame()
    for (let i = 0; i < 11; i++) {
      const q = i % 2 === 0
        ? {a: 1, op: '+', b: 1, answer: 2}
        : {a: 4, op: '-', b: 3, answer: 1}
      answer(s, {...q, tried: [], done: false, options: [1, 2, 3]}, q.answer)
    }
    assert.equal(s.recent.length, 10)
    assert.deepEqual(reload(s), s)
    corrupt(s)
    assert.throws(() => validate(s))
  })
}

// ---------------------------------------------------------------------------
// 星光时间银行（state.starBank）的存档接入 / 旧存档迁移
// ---------------------------------------------------------------------------

test('newGame includes a validated Star Bank with an empty wallet, default pools and today\'s tasks', () => {
  const s = newGame()
  const sb = s.starBank
  assert.ok(sb, 'newGame must include state.starBank')
  assert.equal(sb.version, STAR_BANK_VERSION)
  assert.equal(sb.balance, 0)
  assert.deepEqual(sb.ledger, [])
  assert.equal(sb.ledgerSeq, 1)
  assert.equal(sb.pending, null)
  assert.equal(sb.config.tasks.length, 7)
  assert.equal(sb.config.achievements.length, 4)
  assert.deepEqual(sb.config.fixedTaskIds, [])
  assert.equal(sb.config.defaultsVersion, STAR_BANK_DEFAULTS.version)
  assert.equal(sb.daily.date, today())
  assert.equal(sb.daily.tasks.length, 3)
  assert.equal(new Set(sb.daily.tasks.map(task => task.id)).size, 3)
  assert.ok(sb.daily.tasks.every(task => task.done === false && task.doneAt === null &&
    typeof task.desc === 'string' && task.desc.length > 0))
  assert.deepEqual(Object.keys(sb.achievements).sort(), STAR_BANK_DEFAULTS.achievements.map(item => item.id).sort())
  assert.deepEqual(reload(s), s)

  // 每个新存档都有独立的星 bank 对象，不与另一个存档或默认模块共享引用。
  const other = newGame()
  assert.notEqual(other.starBank, sb)
  assert.notEqual(other.starBank.daily.tasks, sb.daily.tasks)
  assert.notEqual(other.starBank.config.tasks, sb.config.tasks)
})

test('old saves without starBank migrate to an empty wallet with the default pools and today\'s three tasks', () => {
  const legacy = newGame()
  legacy.coins = 123
  legacy.total = 0
  delete legacy.starBank
  assert.equal(Object.hasOwn(legacy, 'starBank'), false)

  const migrated = validate(legacy)
  assert.ok(migrated.starBank, 'validate must add a Star Bank for old saves')
  assert.equal(migrated.starBank.version, STAR_BANK_VERSION)
  assert.equal(migrated.starBank.balance, 0)
  assert.deepEqual(migrated.starBank.ledger, [])
  assert.equal(migrated.starBank.config.tasks.length, 7)
  assert.equal(migrated.starBank.config.achievements.length, 4)
  assert.deepEqual(migrated.starBank.config.fixedTaskIds, [])
  assert.equal(migrated.starBank.daily.date, today())
  assert.equal(migrated.starBank.daily.tasks.length, 3)
  assert.equal(new Set(migrated.starBank.daily.tasks.map(task => task.id)).size, 3)
  assert.ok(migrated.starBank.daily.tasks.every(task => task.done === false && task.doneAt === null))
  // 旧存档原有进度保持合法且不变。
  assert.equal(migrated.coins, 123)
  assert.deepEqual(migrated.friends, legacy.friends)
  assert.deepEqual(migrated.bag, legacy.bag)
  assert.equal(migrated.daily.date, legacy.daily.date)
  assert.deepEqual(reload(migrated), migrated)
})

test('Star Bank progress round-trips through validate, stays independent from coins/XP, and corrupt fields are rejected', () => {
  const s = newGame()
  const date = today()
  const task = s.starBank.daily.tasks[0]
  assert.equal(completeTask(s.starBank, task.id, {date, now: 123456}).ok, true)
  assert.equal(confirmAchievement(s.starBank, 'ach_2', {date, now: 123457}).ok, true)
  assert.equal(manualAdjustStars(s.starBank, {direction:'add',amount:2,date, now: 123458, reason: '测试'}).ok, true)
  const before = {coins: s.coins, xp: s.xp, total: s.total, xpDay: structuredClone(s.xpDay)}
  assert.equal(s.starBank.balance, task.reward + 10 + 2)
  assert.equal(s.starBank.ledger.length, 3)

  const restored = reload(s)
  assert.deepEqual(restored.starBank, s.starBank)
  assert.equal(restored.starBank.balance, task.reward + 10 + 2)
  assert.equal(restored.starBank.daily.tasks[0].done, true)
  assert.equal(restored.starBank.ledger.length, 3)
  // 星光时间银行不改金币、经验、答题统计。
  assert.deepEqual({coins: restored.coins, xp: restored.xp, total: restored.total, xpDay: restored.xpDay}, before)

  for (const [reason, corrupt] of [
    ['negative balance', sb => { sb.balance = -1 }],
    ['only two daily tasks', sb => { sb.daily.tasks.pop() }],
    ['invalid daily date', sb => { sb.daily.date = '2026-2-30' }],
    ['tampered ledger balance', sb => { sb.ledger[0].balanceAfter += 1 }],
    ['fewer than 3 enabled tasks', sb => { for (const item of sb.config.tasks.slice(2)) item.enabled = false }],
    ['missing achievement record', sb => { delete sb.achievements.ach_2 }],
    ['daily done without a time', sb => { sb.daily.tasks[0].doneAt = null }]
  ]) {
    const bad = structuredClone(s)
    corrupt(bad.starBank)
    assert.throws(() => validate(bad), /星光时间银行记录不完整/, reason)
    assert.throws(() => reload(bad), /星光时间银行记录不完整/, reason)
  }
})

test('a trimmed Star Bank ledger keeps the full exported save under the original 80,000-byte size for default settings', () => {
  const saveBytes = state => Buffer.byteLength(JSON.stringify(state), 'utf8')

  // 普通流水：500 条 1 星手动调整。
  const typical = newGame()
  const date = today()
  for (let i = 0; i < 505; i++) {
    assert.equal(manualAdjustStars(typical.starBank, {direction:"add",amount:1,reason:"测试",date, now: 1766080000000 + i}).ok, true)
  }
  assert.equal(typical.starBank.balance, 505)
  assert.ok(typical.starBank.ledger.length <= LEDGER_LIMIT)
  assert.ok(typical.starBank.ledger.length < LEDGER_LIMIT, 'byte budget should bind before 500 entries')
  assert.ok(Buffer.byteLength(JSON.stringify(typical.starBank.ledger), 'utf8') <= LEDGER_BYTE_LIMIT)
  assert.ok(saveBytes(typical) < 80000, `exported save is ${saveBytes(typical)} bytes, must stay under 80,000`)
  assert.deepEqual(reload(typical), typical)

  // 长备注：更早裁剪，但整份存档同样不超过导入上限。
  const verbose = newGame()
  for (let i = 0; i < 300; i++) {
    assert.equal(manualAdjustStars(verbose.starBank, {direction:"add",amount:1,date, now: 1766080000000 + i, reason: '很长的备注'.repeat(20)}).ok, true)
  }
  assert.equal(verbose.starBank.balance, 300)
  assert.ok(verbose.starBank.ledger.length < 150)
  assert.ok(Buffer.byteLength(JSON.stringify(verbose.starBank.ledger), 'utf8') <= LEDGER_BYTE_LIMIT)
  assert.ok(saveBytes(verbose) < 80000, `exported save is ${saveBytes(verbose)} bytes, must stay under 80,000`)
  assert.deepEqual(reload(verbose), verbose)
})

test('all six island friends and their food survive a pre-equipment save upgrade',()=>{
  const s=newGame()
  s.coins=10000
  for(const id of ['dog','cat','bunny','fox','parrot','penguin']){
    assert.ok(adopt(s,id))
    assert.ok(buy(s,id+'Can'))
    delete s.friends[id].equip
  }
  s.friends.cat.name='小橘'
  for(const k of ['paper','brawl','deep','theme','balloons'])delete s[k]
  const migrated=reload(s)
  assert.equal(migrated.active,'penguin')
  assert.deepEqual(migrated.residents,s.residents)
  assert.deepEqual(migrated.bag,s.bag)
  assert.deepEqual(Object.keys(migrated.friends),Object.keys(s.friends))
  for(const [id,pet] of Object.entries(s.friends)){
    assert.deepEqual(migrated.friends[id],{...pet,equip:{hat:'',pack:'',badge:''}})
  }
  assert.deepEqual(reload(migrated),migrated)
})

test('each wearable is purchased once, tied to one pet and slot, and saved separately',()=>{
  assert.equal(Object.keys(equips).length,18)
  for(const [key,{pet,slot,price}] of Object.entries(equips)){
    const s=withCompanion(pet,price*2+animals.cat.price)
    rejected(s,()=>equip(s,slot,key))
    const before=s.coins
    assert.ok(buy(s,key))
    assert.equal(s.coins,before-price)
    rejected(s,()=>buy(s,key))
    for(const other of Object.keys(equipSlots)){
      if(other!==slot)rejected(s,()=>equip(s,other,key))
    }
    assert.ok(equip(s,slot,key))
    assert.equal(reload(s).friends[pet].equip[slot],key)
    const wrong=pet==='dog'?'cat':'dog'
    assert.ok(adopt(s,wrong))
    rejected(s,()=>equip(s,slot,key))
    const bad=structuredClone(s)
    bad.friends[wrong].equip[slot]=key
    assert.throws(()=>reload(bad))
    delete bad.bag[key]
    assert.throws(()=>reload(bad))
    assert.ok(adopt(s,pet))
    assert.ok(equip(s,slot,''))
    assert.equal(s.friends[pet].equip[slot],'')
    assert.equal(s.bag[key],1)
  }
})

test('wearable models keep the original animated joints and batch their geometry',async()=>{
  const {createPet}=await import('../src/characters.js')
  function measure(model){
    let meshes=0,vertices=0
    model.traverse(node=>{
      if(!node.isMesh)return
      meshes++
      vertices+=node.geometry.getAttribute('position').count
      node.geometry.computeBoundingSphere()
      assert.ok(Number.isFinite(node.geometry.boundingSphere.radius))
    })
    for(const progress of [0,.4,1])model.userData.update(1,true,false,progress)
    model.updateMatrixWorld(true)
    model.traverse(n=>assert.ok(n.matrixWorld.elements.every(Number.isFinite)))
    model.traverse(n=>{if(n.isMesh){n.geometry.dispose();n.material.dispose()}})
    return {meshes,vertices}
  }
  for(const id of Object.keys(animals).filter(id=>id!=='unicorn')){
    const set=Object.fromEntries(Object.entries(equips).filter(([,e])=>e.pet===id).map(([k,e])=>[e.slot,k]))
    assert.deepEqual(Object.keys(set),Object.keys(equipSlots))
    const plain=measure(createPet(id,'cape'))
    const dressed=measure(createPet(id,'cape',null,set))
    assert.equal(dressed.meshes,plain.meshes)
    assert.ok(dressed.vertices>plain.vertices)
  }
})
