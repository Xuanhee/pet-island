import test from 'node:test'
import assert from 'node:assert/strict'
import {newGame,playerRank} from '../src/game.js'
import {dailyCoins} from '../src/gameRewards.js'
import {saveFile,readProgressFile} from '../src/progress.js'
import {activePartner,setActivePartner,startFold,advanceFold} from '../src/paper.js'
import {answerDeep,makeDeepQuestion,deepUnlocked} from '../src/deepSea.js'
import {allyStats,rollWild,createBattle,startRound,resolveQuiz,finishBattle} from '../src/brawl.js'
import {paperRestSpot,places,walkable} from '../src/journey.js'

test('an old save keeps its pet and shares one coin allowance across folding, deep sea and battles',async()=>{
  const old=newGame()
  for(const key of ['paper','deep','balloons','brawl','theme'])delete old[key]
  delete old.friends.dog.equip
  old.friends.dog.name='年糕'
  old.xp=3000
  old.reefStars=1
  const s=await readProgressFile(saveFile(old))
  assert.equal(allyStats(s,'pet:dog').name,'年糕')
  assert.equal(s.theme,'normal')
  assert.ok(deepUnlocked(playerRank(s).level,s.reefStars))
  s.bag.paper=3
  s.bag.sticker=1
  assert.ok(startFold(s,'bunny').ok)
  for(let i=0;i<2;i++)assert.equal(advanceFold(s,'bunny').done,false)
  assert.equal(advanceFold(s,'bunny').rewards.coins,10)
  assert.equal(activePartner(s),'bunny')
  const catchCrab=state=>{
    const q=makeDeepQuestion('crab')
    return answerDeep(state,q,q.answer).coins
  }
  assert.equal(catchCrab(s),10)
  const battle=createBattle(allyStats(s,'paper:bunny'),rollWild(()=>.1))
  for(let i=0;i<24&&!battle.over;i++){
    startRound(battle,s.level)
    resolveQuiz(battle,{outcome:'correct',elapsedMs:100})
  }
  assert.equal(finishBattle(s,battle).coins,10)
  assert.equal(s.daily.games,30)
  const restored=await readProgressFile(saveFile(s))
  assert.equal(activePartner(restored),'bunny')
  assert.equal(restored.friends.dog.name,'年糕')
  assert.ok(setActivePartner(restored,''))
  assert.equal(activePartner(restored),'')
  assert.ok(setActivePartner(restored,'bunny'))
  // Three catches already sit in the shared allowance (30 of it). The island's
  // allowance is 40 coins, so exactly one more 10-coin catch fits and the rest
  // are refused; deriving the expectation keeps this honest if the economy moves.
  const left=dailyCoins-restored.daily.games
  const paid=Math.min(3,Math.floor(left/10))
  const purse=restored.coins
  const catches=[catchCrab(restored),catchCrab(restored),catchCrab(restored)]
  assert.deepEqual(catches,[10,10,0].slice(0,paid).concat([0,0,0].slice(paid)))
  assert.equal(restored.coins,purse+paid*10)
  assert.equal(restored.daily.games,30+paid*10)
  assert.equal(restored.daily.math,0)
  assert.equal(restored.daily.login,0)
})

test('the paper companion has a separate landing spot even with a wild animal nearby',()=>{
  for(const place of [places.plaza,places.paper,places.garden,places.bank,places.balloon,places.deep]){
    const [x,z]=place.land
    const px=x+(x>1.32?-1.47:1.59),pz=z+.192
    const [a,b]=paperRestSpot(x,z,px,pz)
    assert.ok(walkable(a,b)&&Math.hypot(a-px,b-pz)>1.1&&Math.hypot(a-x,b-z)>.9,place.name)
    const [c,d]=paperRestSpot(x,z,px,pz,{x:a,z:b})
    assert.ok(walkable(c,d)&&Math.hypot(c-px,d-pz)>1.1&&Math.hypot(c-a,d-b)>1.25,place.name)
  }
})
