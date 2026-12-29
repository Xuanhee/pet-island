import test from 'node:test'
import assert from 'node:assert/strict'
import {newGame,key} from '../src/game.js'
import {progressBytes,saveFile,readProgressFile,replaceProgress} from '../src/progress.js'
import {manualAdjustStars} from '../src/starBank.js'

test('star bank settings and long histories survive a UTF-8 backup round trip',async()=>{
  const s=newGame()
  const {tasks}=s.starBank.config
  while(tasks.length<100){
    const n=tasks.length
    tasks.push({id:'extra_'+n,name:'任务'+n,desc:'读'.repeat(300),reward:1,enabled:true,order:n})
  }
  for(let i=0;i<360;i++){
    const result=manualAdjustStars(s.starBank,{direction:'add',amount:1,reason:'奖励'.repeat(50),date:s.starBank.daily.date,now:100+i})
    assert.ok(result.ok)
  }
  const file=saveFile(s)
  assert.ok(file.size>80000&&file.size<=progressBytes)
  assert.deepEqual(await readProgressFile(file),s)
  await assert.rejects(readProgressFile({size:progressBytes+1,text(){throw Error('must not read')}}),RangeError)
  assert.throws(()=>saveFile({text:'a'.repeat(progressBytes)}),RangeError)
})

test('a v0.9 save without a bank migrates without losing rewards',async()=>{
  const s=newGame()
  delete s.starBank
  s.limit=5
  s.total=s.first=1
  s.daily.count=1
  s.coins=s.daily.math=10
  const next=await readProgressFile(saveFile(s))
  assert.deepEqual(next.daily,s.daily)
  assert.equal(next.starBank.balance,0)
  assert.equal(next.starBank.daily.tasks.length,3)
})

test('restoring tasks requires family approval and an active preview; family state stays separate',async()=>{
  const writes=[]
  const state={storageOk:true,hasPin:true,locked:false}
  const request={next:newGame(),currentProfile:null,control:{snapshot:()=>({...state})},
    active:()=>true,authorize:async()=>({ok:false}),storage:{setItem:(k,v)=>writes.push([k,v])}}
  assert.equal((await replaceProgress(request)).ok,false)
  request.authorize=async()=>({ok:true})
  assert.equal((await replaceProgress({...request,active:()=>false})).ok,false)
  assert.equal((await replaceProgress({...request,storage:{setItem(){throw Error('quota')}}})).ok,false)
  assert.equal(writes.length,0)
  assert.equal((await replaceProgress(request)).ok,true)
  assert.deepEqual(writes,[[key,JSON.stringify(request.next)]])
  state.hasPin=false
  request.authorize=async()=>{throw Error('does not require a PIN')}
  assert.equal((await replaceProgress(request)).ok,true)
})
