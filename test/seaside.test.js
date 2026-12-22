import test from 'node:test'
import assert from 'node:assert/strict'
import {
  newGame, validate, clearPool, digClam, holes, clamGoal, clamRounds, clamLeft, answer, question,
  adopt, dailyStatus, today, garden, ingredients, names, feed, login, poolHint, poolHintPrice, penguinHint
} from '../src/game.js'
import {createBoard, removePair, findPair, isCleared, isStuck, shuffleBoard} from '../src/link.js'
import {clamSpots} from '../src/beach.js'
import {walkable, region, places, pathTo} from '../src/journey.js'
import {shore, floorAt, coastLimit} from '../src/terrain.js'

const reload = s => validate(JSON.parse(JSON.stringify(s)))
const first = () => 0
const last = () => 1 - Number.EPSILON
function unchanged(s,action,expected=null) {
  const before=structuredClone(s)
  assert.deepEqual(action(),expected)
  assert.deepEqual(s,before)
}

function finish(board) {
  while (!isCleared(board)) {
    const pair=findPair(board)
    assert.ok(pair)
    assert.ok(removePair(board,...pair))
  }
  return board
}

const noRoll=()=>assert.fail('Only the last shovel stroke can roll for a find')
function digPit(s,rng=first) {
  const {target,taps,needed}=s.sand
  assert.ok([5,6,7,8].includes(needed))
  for(let n=taps+1;n<needed;n++){
    assert.deepEqual(digClam(s,target,noRoll),{kind:'digging'})
    assert.equal(s.sand.taps,n)
    assert.equal(s.sand.needed,needed)
    assert.equal(s.sand.target,target)
  }
  return digClam(s,target,rng)
}

function digRound(s,rng=first) {
  for(let i=0;i<clamGoal;i++) {
    const id=s.sand.target
    const result=digPit(s,rng)
    if(i===clamGoal-1) return result
    assert.equal(s.sand.open[i],id)
    assert.equal(s.sand.finds[i],result.item)
    assert.equal(s.sand.taps,0)
    assert.ok(!s.sand.open.includes(s.sand.target))
  }
}

function solve(s) {
  const q=question(s)
  return answer(s,q,q.answer)
}

test('old saves gain independent, empty seaside games without changing current progress',()=>{
  const old=newGame()
  old.friends.dog.name='豆豆'
  old.xp=31
  old.bag.shell=9
  old.taken=['wood']
  old.rounds=3
  old.limit=5
  solve(old)
  delete old.pool
  delete old.sand
  const migrated=reload(old)
  assert.deepEqual(migrated.pool,{cleared:0,board:null})
  assert.ok(Number.isInteger(migrated.sand.target) && migrated.sand.target>=0 && migrated.sand.target<holes)
  assert.ok([5,6,7,8].includes(migrated.sand.needed))
  assert.deepEqual(migrated.sand,{rounds:0,open:[],finds:[],target:migrated.sand.target,taps:0,needed:migrated.sand.needed})
  const {pool,sand,...rest}=migrated
  assert.deepEqual(rest,old)
  assert.deepEqual(reload(migrated),migrated)
  assert.notEqual(newGame().sand.open,sand.open)
})

test('the original version-1 saves migrate XP, daily limits, difficulty and mini-games together',()=>{
  const old=newGame()
  for(const key of ['pool','sand','daily','limit','rangeVersion']) delete old[key]
  delete old.xp
  delete old.xpDay
  delete old.friends.dog.fullness
  old.friends.dog.affection=41
  old.level='20'
  const s=reload(old)
  assert.equal(s.xp,16)
  assert.equal(s.friends.dog.fullness,80)
  assert.equal(s.level,'50')
  assert.equal(s.limit,10)
  assert.deepEqual(s.daily,{date:today(),count:0,login:0,math:0,games:0,freeHint:true})
  assert.deepEqual(s.pool,{cleared:0,board:null})
  assert.equal(s.sand.rounds,0)
  assert.deepEqual(reload(s),s)
})

test('pre-ingredient saves credit only current finds once and keep the first shovel stroke',()=>{
  for(const loose of [-1,2]){
    const old=newGame()
    old.sand={rounds:4,open:[3,0],target:2,loose}
    old.bag.shell=4
    const upgraded=reload(old)
    assert.deepEqual(upgraded.sand,{
      rounds:4,open:[3,0],finds:['clam','clam'],target:2,taps:loose===2?1:0,needed:upgraded.sand.needed
    })
    assert.deepEqual(upgraded.bag,{...old.bag,clam:2})
    const resumed=reload(upgraded)
    assert.deepEqual(resumed,upgraded)
    assert.deepEqual(digPit(resumed,last),{kind:'complete',item:null,shells:1,coins:10,xp:10,yarn:false})
    assert.equal(resumed.bag.clam,2)
    assert.equal(resumed.bag.shell,5)
    assert.equal(resumed.sand.rounds,5)
  }
})

test('pool and beach can both resume mid-action after saving',()=>{
  const s=newGame()
  s.pool.board=createBoard(1,first)
  const pair=findPair(s.pool.board)
  assert.ok(removePair(s.pool.board,...pair))
  s.sand.target=0
  assert.deepEqual(digPit(s),{kind:'found',item:'clam'})
  for(let i=0;i<4;i++)digClam(s,1,noRoll)
  const restored=reload(s)
  assert.deepEqual(restored,s)
  assert.deepEqual(restored.sand,{rounds:0,open:[0],finds:['clam'],target:1,taps:4,needed:5})
  assert.equal(restored.bag.clam,1)
  assert.deepEqual(digClam(restored,1,last),{kind:'miss',item:null})
  assert.deepEqual(restored.sand.open,[0,1])
  assert.deepEqual(restored.sand.finds,['clam',null])
  assert.equal(restored.bag.clam,1)
  assert.deepEqual(clearPool(restored,finish(restored.pool.board)),{coins:10,xp:10,yarn:false})
  assert.deepEqual(reload(restored),restored)
})

function blockedBoard(){
  const board=createBoard(1,first)
  const [a,b]=new Set(board.tiles)
  board.tiles.fill(null)
  board.tiles[0]=board.tiles[board.cols+1]=a
  board.tiles[1]=board.tiles[board.cols]=b
  return board
}

test('a blocked but valid saved board can be shuffled before finishing',()=>{
  let s=newGame()
  s.pool.board=blockedBoard()
  s=reload(s)
  assert.ok(isStuck(s.pool.board))
  s.pool.board=shuffleBoard(s.pool.board,first)
  assert.ok(clearPool(s,finish(s.pool.board)))
  assert.equal(s.pool.cleared,1)
})

test('invalid, finished and stuck boards never spend a free or a paid hint',()=>{
  const s=newGame()
  const blocked=blockedBoard()
  const board=createBoard(1,first)
  const junk=[null,{},blocked,finish(createBoard(1)),{...board,settled:true},{...board,tiles:[]}]
  for (const bad of junk) unchanged(s,()=>poolHint(s,bad))
  assert.ok(dailyStatus(s).freeHint)
  assert.deepEqual(poolHint(s,board),{kind:'hint',pair:findPair(board),coins:0})
  assert.equal(login(s),40)
  assert.equal(dailyStatus(s).freeHint,false)
  for (const bad of junk) unchanged(s,()=>poolHint(s,bad,true))
})

test('the penguin gives one extra hint per board, separate from daily and paid hints',()=>{
  let s=newGame()
  s.coins=150
  const board=s.pool.board=createBoard(1,first)
  unchanged(s,()=>penguinHint(s,board))
  assert.ok(adopt(s,'penguin'))
  assert.deepEqual(penguinHint(s,board),{kind:'hint',pair:findPair(board),coins:0})
  assert.equal(s.friends.penguin.fullness,60)
  assert.equal(s.coins,50)
  assert.equal(dailyStatus(s).freeHint,true)
  unchanged(s,()=>penguinHint(s,board))
  s=reload(s)
  assert.equal(s.pool.board.penguinUsed,true)
  s.pool.board=shuffleBoard(s.pool.board,first)
  unchanged(s,()=>penguinHint(s,s.pool.board))
  assert.equal(poolHint(s,s.pool.board).coins,0)
  assert.equal(poolHint(s,s.pool.board,true).coins,50)
  assert.equal(s.friends.penguin.fullness,60)
  assert.ok(clearPool(s,finish(s.pool.board)))
  s.pool.board=createBoard(2,last)
  assert.ok(penguinHint(s,s.pool.board))
  assert.equal(s.friends.penguin.fullness,40)
  assert.equal(dailyStatus(s).freeHint,false)
  assert.deepEqual(reload(s),s)
})

test('blocked, stale and locked boards cannot spend the penguin’s fullness',()=>{
  const s=newGame()
  s.coins=200
  assert.ok(adopt(s,'penguin'))
  for(const invalid of [null,{},blockedBoard(),finish(createBoard(1)),createBoard(2)]){
    unchanged(s,()=>penguinHint(s,invalid))
  }
  const board=s.pool.board=createBoard(1)
  unchanged(s,()=>penguinHint(s,structuredClone(board)))
  s.friends.penguin.fullness=19
  unchanged(s,()=>penguinHint(s,board))
  for(const invalid of [1,'true',null,[]]){
    board.penguinUsed=invalid
    assert.throws(()=>reload(s))
  }
})

test('one free hint is shared across pets and stages, then each valid hint needs 50 coins and confirmation',()=>{
  let s=newGame()
  assert.equal(poolHintPrice,50)
  const board=s.pool.board=createBoard(1,first)
  const before=structuredClone(board)
  const hint=poolHint(s,board)
  assert.deepEqual(hint,{kind:'hint',pair:findPair(board),coins:0})
  assert.deepEqual(board,before)
  assert.equal(s.coins,0)
  assert.ok(removePair(board,...hint.pair))
  assert.ok(clearPool(s,finish(board)))
  s.pool.board=createBoard(2,last)
  s=reload(s)
  assert.equal(login(s),40)
  s.coins=100
  assert.ok(adopt(s,'cat'))
  assert.equal(dailyStatus(s).freeHint,false)
  unchanged(s,()=>poolHint(s,s.pool.board),{kind:'poor'})
  unchanged(s,()=>poolHint(s,s.pool.board,true),{kind:'poor'})
  s.coins=50
  unchanged(s,()=>poolHint(s,s.pool.board),{kind:'confirm'})
  s.coins=49
  unchanged(s,()=>poolHint(s,s.pool.board,true),{kind:'poor'})
  s.coins=100
  for (const remaining of [50,0]){
    const stage=s.pool.board
    const pair=findPair(stage)
    unchanged(s,()=>poolHint(s,stage),{kind:'confirm'})
    unchanged(s,()=>poolHint(s,stage,1),{kind:'confirm'})
    const ledger=dailyStatus(s)
    assert.deepEqual(poolHint(s,stage,true),{kind:'hint',pair,coins:50})
    assert.equal(s.coins,remaining)
    assert.deepEqual(dailyStatus(s),ledger)
    assert.ok(removePair(stage,...pair))
  }
  unchanged(s,()=>poolHint(s,s.pool.board,true),{kind:'poor'})
  assert.deepEqual(reload(s),s)
})

test('a pending paid hint is free across local midnight, without a second free use that day',t=>{
  let now=new Date(2028,11,31,23,59,59).getTime()
  t.mock.method(Date,'now',()=>now)
  const s=newGame()
  const board=s.pool.board=createBoard(1,first)
  login(s)
  s.coins=50
  assert.equal(poolHint(s,board).coins,0)
  unchanged(s,()=>poolHint(s,board),{kind:'confirm'})
  now+=1000
  assert.deepEqual(poolHint(s,board,true),{kind:'hint',pair:findPair(board),coins:0})
  assert.equal(s.coins,50)
  assert.equal(dailyStatus(s).total,0)
  unchanged(s,()=>poolHint(s,board),{kind:'confirm'})
})

test('wrong matches, unfinished boards, stale frontier references and duplicate claims never pay out',()=>{
  const s=newGame()
  const board=s.pool.board=createBoard(1,first)
  const other=board.tiles.findIndex(tile=>tile!==board.tiles[0])
  unchanged(s,()=>removePair(board,0,0))
  unchanged(s,()=>removePair(board,0,other))
  unchanged(s,()=>clearPool(s,null))
  unchanged(s,()=>clearPool(s,board))
  unchanged(s,()=>clearPool(s,finish(createBoard(2,first))))
  finish(board)
  unchanged(s,()=>clearPool(s,structuredClone(board)))
  assert.deepEqual(clearPool(s,board),{coins:10,xp:10,yarn:false})
  assert.deepEqual(s.pool,{cleared:1,board:null})
  assert.equal(s.friends.dog.played,1)
  assert.equal(s.xp,10)
  unchanged(s,()=>clearPool(s,board))
  const frontier=s.pool.board=createBoard(2,last)
  unchanged(s,()=>clearPool(s,{level:1,cols:4,rows:3,tiles:[]}))
  unchanged(s,()=>clearPool(s,createBoard(1,first)))
  const replay=finish(createBoard(1,first))
  assert.deepEqual(clearPool(s,replay),{coins:10,xp:10,yarn:false})
  assert.equal(s.pool.board,frontier)
  assert.equal(s.friends.dog.played,1)
  assert.equal(s.xp,20)
  assert.equal(s.coins,20)
  unchanged(s,()=>clearPool(s,replay))
  unchanged(s,()=>clearPool(s,structuredClone(replay)))
  unchanged(s,()=>clearPool(s,structuredClone(board)))
  assert.deepEqual(reload(s),s)
})

test('thirty first clears respect the XP cap while affection and yarn continue',()=>{
  let s=newGame()
  for(let level=1;level<=30;level++){
    s.pool.board=createBoard(level,level%2?first:last)
    const beforeYarn=s.bag.yarn, beforeLove=s.friends.dog.affection
    const yarn=(beforeLove%10)+3>=10
    const board=finish(s.pool.board)
    assert.deepEqual(clearPool(s,board),{coins:level<=4?10:0,xp:level<=10?10:0,yarn})
    assert.equal(s.bag.yarn,beforeYarn+Number(yarn))
    assert.deepEqual(s.pool,{cleared:level,board:null})
    assert.equal(s.friends.dog.played,level)
    assert.equal(s.xp,Math.min(100,10*level))
    assert.equal(s.friends.dog.affection,beforeLove+3)
    unchanged(s,()=>clearPool(s,board))
    s=reload(s)
  }
  assert.equal(s.coins,40)
  assert.equal(s.bag.yarn,10)
  assert.equal(s.daily.count,0)
  unchanged(s,()=>clearPool(s,finish(createBoard(30))))
})

test('invalid, wrong and already-dug holes never consume progress or pay twice',()=>{
  const s=newGame()
  s.sand.target=0
  for(const id of [-1,holes,2.5,'0',null,false,NaN,Infinity,undefined]) unchanged(s,()=>digClam(s,id,noRoll))
  unchanged(s,()=>digClam(s,1,noRoll),{kind:'wrong'})
  assert.deepEqual(digClam(s,0,noRoll),{kind:'digging'})
  unchanged(s,()=>digClam(s,1,noRoll),{kind:'wrong'})
  assert.equal(s.sand.taps,1)
  assert.deepEqual(digPit(s),{kind:'found',item:'clam'})
  unchanged(s,()=>digClam(s,0,noRoll))
  assert.equal(s.bag.clam,1)
  assert.deepEqual(digPit(s,last),{kind:'miss',item:null})
  unchanged(s,()=>digClam(s,1,noRoll))
  assert.equal(s.bag.shell,undefined)
  assert.equal(s.xp,0)
})

test('the required 5 to 8 taps vary by pit, survive reloads and never pay early',()=>{
  for(const [roll,needed] of [[0,5],[.33,6],[.66,7],[last(),8]]){
    let s=newGame()
    digPit(s,()=>roll)
    assert.equal(s.sand.needed,needed)
    const before=structuredClone(s)
    for(let n=1;n<needed;n++){
      assert.deepEqual(digClam(s,s.sand.target,noRoll),{kind:'digging'})
      s=reload(s)
      assert.deepEqual(s,{...before,sand:{...before.sand,taps:n}})
    }
    assert.deepEqual(digClam(s,s.sand.target,first),{kind:'found',item:'clam'})
    assert.equal(s.bag.clam,(before.bag.clam||0)+1)
  }
})

test('one independent outcome per pit has the exact requested distribution over 1000 equal intervals',()=>{
  const counts={}
  for(let n=0;n<1000;n++){
    const s=newGame()
    const before={...s.bag}
    const {kind,item}=digPit(s,()=>(n+.5)/1000)
    assert.equal(kind,item===null?'miss':'found')
    assert.deepEqual(s.bag,item===null?before:{...before,[item]:1})
    assert.deepEqual(s.sand.finds,[item])
    counts[item??'miss']=(counts[item??'miss']||0)+1
  }
  assert.deepEqual(counts,{clam:600,crab:80,moonShell:80,razor:40,kingRazor:5,octopus:1,miss:194})
})

test('the rare finds occupy their own intervals and only raw ingredients go into storage',()=>{
  const edges=[0,.6,.68,.76,.8,.805,.806,1]
  assert.deepEqual(ingredients,['clam','crab','moonShell','razor','kingRazor','octopus'])
  assert.deepEqual(ingredients.map(id=>names[id]),['蛤蜊','小螃蟹','月亮贝','蛏子','蛏王','小章鱼'])
  for(const [i,item] of [...ingredients,null].entries()){
    for(const roll of [edges[i],edges[i+1]-Number.EPSILON]){
      const s=newGame()
      const before={...s.bag}
      let firstDraw=true
      const result=digPit(s,()=>{
        if(!firstDraw)return 0
        firstDraw=false
        return roll
      })
      assert.deepEqual(result,{kind:item?'found':'miss',item},'draw '+roll)
      assert.deepEqual(reload(s),s)
      assert.deepEqual(s.bag,item?{...before,[item]:1}:before)
      if(item)unchanged(s,()=>feed(s,item))
    }
  }
})

test('a mixed basket survives round resets and stacks repeated finds across sessions',()=>{
  let s=newGame()
  for(const roll of [.3,.63,.7,.77,.802,.8055,.8055]){
    digPit(s,()=>roll)
    s=reload(s)
  }
  assert.equal(s.sand.rounds,2)
  assert.equal(s.bag.shell,2)
  assert.deepEqual(s.sand.finds,['octopus'])
  assert.deepEqual(ingredients.map(id=>s.bag[id]),[1,1,1,1,1,2])
})

test('three distinct pits complete a round and grant a crafting shell even after misses',()=>{
  const s=newGame()
  assert.equal(clamGoal,3)
  s.sand.target=5
  s.friends.dog.affection=29
  assert.deepEqual(digRound(s,last),{kind:'complete',item:null,shells:1,coins:10,xp:10,yarn:true})
  assert.deepEqual(s.sand,{rounds:1,open:[],finds:[],target:5,taps:0,needed:8})
  assert.ok(ingredients.every(id=>!s.bag[id]))
  assert.equal(s.bag.shell,1)
  assert.equal(s.bag.yarn,2)
  assert.equal(s.friends.dog.affection,31)
  assert.equal(s.xp,10)
  assert.equal(s.friends.dog.played,1)
  assert.deepEqual(digRound(s,first),{kind:'complete',item:'clam',shells:1,coins:10,xp:10,yarn:false})
  assert.deepEqual(s.sand,{rounds:2,open:[],finds:[],target:0,taps:0,needed:5})
  assert.equal(s.bag.clam,3)
  assert.equal(s.bag.shell,2)
  assert.equal(s.bag.yarn,2)
  assert.equal(s.rounds,0)
  assert.deepEqual(s.taken,[])
  assert.deepEqual(reload(s),s)
})

test('only the active companion gets the seaside play credit',()=>{
  const s=newGame()
  s.coins=150
  const dog=structuredClone(s.friends.dog)
  assert.ok(adopt(s,'cat'))
  s.pool.board=createBoard(1,first)
  clearPool(s,finish(s.pool.board))
  digRound(s)
  assert.deepEqual(s.friends.dog,dog)
  assert.equal(s.xp,20)
  assert.equal(s.friends.cat.played,2)
  assert.equal(s.friends.cat.affection,30)
})

test('seaside rewards stay separate from the arithmetic cap before and after it is reached',t=>{
  const now=Date.now()
  t.mock.method(Date,'now',()=>now)
  const s=newGame()
  s.limit=5
  for(let i=0;i<4;i++) solve(s)
  assert.ok(garden(s,2,'corn'))
  assert.ok(garden(s,2,'water'))
  for(const level of [1,2]) {
    const before=structuredClone(s)
    s.pool.board=createBoard(level,first)
    assert.ok(clearPool(s,finish(s.pool.board)))
    assert.equal(digRound(s).kind,'complete')
    assert.equal(s.bag.shell,level)
    assert.equal(s.xp,before.xp+20)
    assert.deepEqual(s.daily,{...before.daily,games:before.daily.games+20})
    assert.equal(s.coins,before.coins+20)
    for(const key of ['limit','total','first','last','recent','plots','taken','rounds']){
      assert.deepEqual(s[key],before[key],key)
    }
    if(level===1){
      assert.equal(dailyStatus(s).left,1)
      assert.deepEqual(solve(s),{coins:2,bonus:true,rewarded:true})
    }else{
      assert.equal(dailyStatus(s).left,0)
      assert.deepEqual(solve(s),{coins:0,bonus:false,rewarded:false})
    }
    assert.equal(s.plots[2].end,now+7200000)
    unchanged(s,()=>garden(s,2,'pick'),false)
  }
  assert.equal(s.coins,50)
})

test('replays and completed digs share the game allowance, with a combined daily maximum of 40',t=>{
  let now=new Date(2028,5,30,23,59,59).getTime()
  t.mock.method(Date,'now',()=>now)
  let s=newGame()
  assert.equal(login(s),40)
  for(let i=0;i<12;i++)solve(s)
  s.pool.board=createBoard(1,first)
  assert.equal(clearPool(s,finish(s.pool.board)).coins,10)
  assert.equal(digRound(s).coins,10)
  assert.equal(clearPool(s,finish(createBoard(1))).coins,10)
  s=reload(s)
  assert.equal(login(s),0)
  assert.equal(clearPool(s,finish(createBoard(1))).coins,10)
  digPit(s)
  digPit(s)
  assert.equal(s.coins,100)
  assert.equal(digPit(s).coins,0)
  assert.equal(s.coins,100)
  const overCap=finish(createBoard(1))
  unchanged(s,()=>clearPool(s,overCap))
  assert.equal(s.xp,100)
  const clams=s.bag.clam
  assert.equal(digRound(s).coins,0)
  assert.equal(s.bag.clam,clams+3)
  assert.equal(s.xp,100)
assert.deepEqual(dailyStatus(s),{used:10,limit:10,left:0,maximum:40,login:40,math:20,games:40,prayer:0,total:100,freeHint:true})
  assert.equal(s.coins,100)
  s=reload(s)
  now+=1000
  unchanged(s,()=>clearPool(s,overCap))
  assert.deepEqual(clearPool(s,finish(createBoard(1))),{coins:10,xp:10,yarn:false})
  assert.equal(s.coins,110)
  assert.deepEqual(dailyStatus(s),{used:0,limit:10,left:10,maximum:40,login:0,math:0,games:10,prayer:0,total:10,freeHint:true})
  assert.equal(login(s),40)
  assert.equal(solve(s).coins,2)
  assert.equal(s.coins,152)
  assert.deepEqual(reload(s),s)
})

test('a replay still grants experience after the game coin limit and clips the final award',()=>{
  const s=newGame()
  for(let i=0;i<5;i++)digRound(s)
  s.pool.board=createBoard(1,first)
  assert.deepEqual(clearPool(s,finish(s.pool.board)),{coins:0,xp:10,yarn:false})
  for(let i=0;i<7;i++)solve(s)
  assert.equal(s.xp,95)
  const replay=finish(createBoard(1,first))
  assert.deepEqual(clearPool(s,replay),{coins:0,xp:5,yarn:false})
  unchanged(s,()=>clearPool(s,replay))
  assert.equal(digRound(s).xp,0)
  assert.equal(s.xpDay.count,100)
  assert.deepEqual(reload(s),s)
})

test('paid hints do not reopen daily reward allowances after the daily coins are collected',()=>{
  const s=newGame()
  login(s)
  for(let j=0;j<10;j++)solve(s)
  for(let j=0;j<5;j++)digRound(s)
  const board=s.pool.board=createBoard(1,first)
  assert.equal(s.coins,100)
  assert.equal(poolHint(s,board).coins,0)
  const ledger=dailyStatus(s)
  assert.equal(ledger.total,100)
  assert.equal(poolHint(s,board,true).coins,50)
  assert.equal(s.coins,50)
  assert.equal(login(s),0)
  assert.equal(solve(s).coins,0)
  assert.equal(clearPool(s,finish(board)).coins,0)
  assert.equal(s.coins,50)
  assert.deepEqual(dailyStatus(reload(s)),ledger)
})

test('legacy unfinished layouts restart only the current stage, retaining completed levels and the wallet',()=>{
  for(const [level,cols,rows,tile] of [[1,4,3,'dog'],[8,5,4,'berry'],[20,8,6,'bee']]){
    const s=newGame()
    login(s)
    solve(s)
    digPit(s)
    const tiles=Array(cols*rows).fill(null)
    tiles[0]=tiles[1]=tile
    s.pool={cleared:level-1,board:{level,cols,rows,tiles}}
    const restored=reload(s)
    assert.deepEqual(restored,{...s,pool:{cleared:level-1,board:null}})
    restored.pool.board=createBoard(level,first)
    assert.deepEqual(reload(restored),restored)
    assert.equal(clearPool(restored,finish(restored.pool.board)).xp,10)
    assert.equal(restored.pool.cleared,level)
  }
  const s=newGame()
  s.pool.cleared=20
  const restored=reload(s)
  restored.pool.board=createBoard(21,first)
  assert.equal(clearPool(restored,finish(restored.pool.board)).xp,10)
  assert.equal(restored.pool.cleared,21)
})

test('legacy boards still need matching progress, valid tile pairs and the original shape',()=>{
  const tiles=Array(12).fill(null)
  tiles[0]=tiles[1]='dog'
  const legacy={level:1,cols:4,rows:3,tiles}
  const s=newGame()
  assert.throws(()=>reload({...s,pool:{cleared:1,board:legacy}}))
  for(const board of [
    {...legacy,settled:true},{...legacy,cols:5},{...legacy,tiles:tiles.slice(1)},
    {...legacy,tiles:Array(12).fill(null)},{...legacy,tiles:['dog',...Array(11).fill(null)]},
    {...legacy,tiles:['bee','bee',...Array(10).fill(null)]}
  ])assert.throws(()=>reload({...s,pool:{cleared:0,board}}))
})

test('invalid pool stages, mismatched board progress and broken tile layouts are rejected',()=>{
  const board=createBoard(1,first)
  const badBoards=[
    {...board,settled:true},
    {...board,tiles:board.tiles.map(()=>null)},
    {...board,tiles:board.tiles.slice(1)},
    {...board,tiles:[null,...board.tiles.slice(1)]},
    {...board,tiles:board.tiles.map(()=>'unknown')},
    {...board,rows:999},createBoard(2),false,[],{}
  ]
  const badPools=[
    null,[],{},false,{cleared:0},{cleared:1,board},{cleared:30,board:createBoard(30)},
    ...[-1,.5,31,'1'].map(cleared=>({cleared,board:null})),
    ...badBoards.map(board=>({cleared:0,board}))
  ]
  for(const pool of badPools)assert.throws(()=>validate({...newGame(),pool}))
})

test('invalid legacy beach counters, duplicate holes, out-of-range targets and stale loose states are rejected',()=>{
  const valid={rounds:0,open:[0,1],target:2,loose:2}
  for(const sand of [null,[],{},false])assert.throws(()=>validate({...newGame(),sand}))
  for(const [key,bad] of Object.entries({
    rounds:[-1,1.5,'1',null],open:[null,'01',[1,1],[0,1,3],[6],[-1],[.2],['1']],
    target:[-1,0,1,6,2.5,'2'],loose:[0,1,3,6,-2,null,'2']
  })) {
    for(const value of bad)assert.throws(()=>validate({...newGame(),sand:{...valid,[key]:value}}))
  }
})

test('saved dead ends, invalid ingredient ids, mismatched finds and impossible tap counts are rejected',()=>{
  const s=newGame()
  s.bag.crab=1
  const valid={rounds:2,open:[0,4],finds:['crab',null],target:2,taps:7,needed:8}
  assert.deepEqual(reload({...s,sand:valid}).sand,valid)
  for(const [key,bad] of Object.entries({
    open:[[0,0],[0,6],[4,2]],target:[0,4,6,-1,'2'],
    finds:[undefined,null,'crab',[],[null],['crab',null,null],['shell',null],['unknown',null],[false,null]],
    taps:[undefined,-1,8,1.5,'1',null],needed:[undefined,4,7,9,7.5,'8',null],loose:[-1,2]
  })){
    for(const value of bad)assert.throws(()=>reload({...s,sand:{...valid,[key]:value}}),key+'='+JSON.stringify(value))
  }
  assert.throws(()=>reload({...s,sand:{...valid,taps:0,needed:4}}))
  for(const value of [null,'3',-1,.5])assert.throws(()=>reload({...s,bag:{octopus:value}}))
})

test('all six clam holes, including their rims, lie on dry sand reachable from the beach arrival',()=>{
  assert.equal(holes,6)
  assert.equal(clamSpots.length,holes)
  assert.equal(new Set(clamSpots.map(p=>p.join(','))).size,holes)
  for (const spot of clamSpots) {
    const [x,z]=spot
    assert.equal(region(x,z),'beach')
    assert.deepEqual(pathTo(...places.beach.land,x,z).at(-1),spot)
    // The widest pit ring has a radius of .605 with up to 7.1% jitter.
    for(let j=0;j<=24;j++) {
      const a=j*Math.PI/12
      const u=j?x+.65*Math.cos(a):x, v=j?z+.65*Math.sin(a):z
      const note='hole at '+spot+' sample '+j
      assert.equal(floorAt(u,v),-.18,note)
      assert.ok(shore(u,v)>.22 && shore(u,v)<coastLimit(u,v)-.17,note)
      assert.ok(walkable(u,v),note)
    }
  }
})

test('a day allows exactly fifteen clam rounds and the sixteenth is refused',()=>{
  assert.equal(clamRounds,15)
  const s=newGame()
  for(let n=1;n<=clamRounds;n++){
    assert.equal(clamLeft(s),clamRounds-n+1)
    assert.equal(digRound(s).kind,'complete')
    assert.equal(s.sandDay.count,n)
  }
  assert.equal(clamLeft(s),0)
  const before=structuredClone(s)
  // A stale pit cannot start a sixteenth round, and nothing is spent.
  assert.equal(digClam(s,s.sand.target,last),null)
  assert.deepEqual(s,before)
  // Reloading the same day keeps the exhausted counter instead of resetting it.
  assert.equal(clamLeft(reload(s)),0)
  // A new day restores the full allowance.
  s.sandDay.date='2000-01-01'
  assert.equal(clamLeft(s),clamRounds)
})
