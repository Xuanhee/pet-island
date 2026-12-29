import './seaside.css'
import {i,button,ib,big} from './views.js'
import {give,canGoOut,canSkill,useSkill,penguinHint,names,animals,clearPool,poolHint,poolHintPrice,dailyStatus,digClam,clamGoal,clamLeft,clamRounds,digRefusal,digFullness} from './game.js'
import {clamSpots} from './beach.js'
import {linkLevels,createBoard,removePair,findPair,isStuck,isCleared,shuffleBoard} from './link.js'
import {play,say,hush} from './sound.js'

const speech={
  "pairStart": "点两个一样的图案，把它们连起来吧！",
  "pairRule": "连线不能穿过图案，最多可以拐两个弯。",
  "pairStuck": "这两个连不上，换一对试试吧！",
  "pairHelp": "看看这两个亮晶晶的图案！",
  "pairShuffle": "换个位置，再试试看！",
  "poolClear": "真棒，过关啦！",
  "poolDone": "三十关全都通过啦！你真厉害！",
  "paidHint": "今天的免费提示用过啦。要花五十个金币，请伙伴帮忙吗？",
  "poorHint": "今天的免费提示用过啦。还需要五十个金币哦。",
  "digStart": "找一找，哪个沙坑在冒小泡泡？点它，挖五到八下吧！",
  "digAgain": "再挖一下！",
  "digMore": "继续挖这个沙坑吧！",
  "digMiss": "这次没挖到，没关系！",
  "digWrong": "找一找，哪里在冒泡泡？",
  "digDone": "三个沙坑都挖完啦！送你一枚贝壳！",
  "choosePool": "选一关，和伙伴一起玩吧！"
}
const lastLevel=linkLevels.length
const controls=()=>ib('say','speak','再听一遍')+ib('exit','close','回小岛','close')
const remaining=board=>board.tiles.filter(Boolean).length/2
const labels={water:'浇水壶',seed:'种子',garden:'菜园',math:'宝箱',map:'地图',shop:'商店',paw:'爪印',star:'星星',heart:'爱心',coin:'金币',house:'小屋',gift:'礼物',bag:'背包',basket:'食材篮',bubbles:'泡泡',shovel:'铲子',kitchen:'汤锅',bed:'小床',outside:'小树',robot:'机器人'}
const tileLabel=id=>names[id]||animals[id]?.name||labels[id]||id

// Each visit has its own callbacks. Leaving while a pair fades or a clam pops
// cannot open a result card over a different game, or pay the reward twice.
export function seaside(mode,{host,s,world,save,commit,burst,craftDrop}){
  const tasks=new Set()
  function later(ms,fn){
    const timer=setTimeout(()=>{tasks.delete(timer);fn()},ms)
    tasks.add(timer)
  }
  function cancel(){
    for(const t of tasks)clearTimeout(t)
    tasks.clear()
  }
  let view,board,selected=-1,locked=false,model,holes=[],lastReward
  const get=selector=>host.querySelector(selector)
  const cell=n=>get('[data-act="tile:'+n+'"]')
  const instructions=()=>view==='dig'?(model.taps?speech.digMore:speech.digStart):view==='stages'?speech.choosePool:
    view==='win'?mode==='dig'?(lastReward?.shells===2?'三个沙坑都挖完啦！伙伴又找到一枚，一共两枚贝壳！':speech.digDone):board.level===lastLevel?speech.poolDone:speech.poolClear:
    [speech.pairStart,speech.pairRule]
  function cheer(reward,drop){
    world.celebrate();play('correct')
    burst('star',16)
    if(reward||drop)commit()
  }
  function result(reward,repeat=false,drop=null){
    view='win';cancel()
    lastReward=reward
    const dig=mode==='dig'
    const all=!dig&&board.level===lastLevel
    const title=dig?'三个沙坑挖完啦！':all?lastLevel+' 关全过啦！':'第 '+board.level+' 关通过啦！'
    const catches=dig?'<div class="round-finds">'+model.finds.map(id=>
      '<span class="'+(id?'got':'missed')+'">'+i(id||'bubbles')+(id?names[id]:'没挖到')+'</span>').join('')+'</div>':''
    const earned=reward?.coins?i('coin')+'+'+reward.coins:'小游戏金币已领完'
    const prize='<div class="sea-bonus">'+earned+(dig?i('shell')+'贝壳 +'+reward.shells:'')+
      (reward?.xp?i('heart')+'经验 +'+reward.xp:'')+(reward?.yarn?i('yarn')+'+1':'')+
      (drop?i(drop.item)+names[drop.item]+' +'+(drop.n||1):'')+'</div>'
    const bonus=dig&&reward.shells===1&&canSkill(s,'dog')?button('dogShell',i('dog')+'寻宝 +1 '+i('satiety')+'−20','sea-tool dog-bonus'):''
    const choices=dig?(clamLeft(s)?big('repeat','shovel','再挖一次','gold'):'')+big('exit','house','回沙滩','small'):
      big('stages','stages','选关','small')+(all?big('exit','duck','回泳池','gold'):big('startLevel:'+(board.level+1),'next','下一关','gold'))
    host.innerHTML='<div class="sea-curtain"><section class="sea-card won-card" role="dialog" aria-label="'+title+'">'+
      ib('exit','close','回小岛','close')+'<div class="sea-crown">'+i('star')+i(dig?'basket':canGoOut(s.friends[s.active])?s.active:'duck')+i('star')+'</div><h2>'+title+'</h2>'+catches+prize+bonus+
      '<div class="sea-actions">'+choices+'</div></section></div>'
    if(repeat){hush();return}
    play('love')
    if(!document.querySelector('#toast.upgrade.show'))say(instructions())
  }
  function choose(){
    view='stages';cancel()
    const levels=linkLevels.map(({level})=>{
      const done=level<=s.pool.cleared,available=level<=s.pool.cleared+1
      const badge=done?i('star'):available?i(s.active):i('lock')
      return button('startLevel:'+level,'<b>'+level+'</b>'+badge,'sea-stage '+(done?'finished':available?'current':'locked'),
        '第 '+level+' 关'+(done?'，已通过':available?'':'，未解锁'),!available)
    }).join('')
    host.innerHTML='<div class="sea-curtain"><section class="sea-card stage-card" role="dialog" aria-label="泳池选关">'+
      '<div class="sea-heading">'+i('duck')+'<b>泳池连连看</b>'+i('star')+s.pool.cleared+' / '+lastLevel+ib('resume','close','返回本关','close')+
      '</div><div class="sea-stages">'+levels+'</div></section></div>'
    say(speech.choosePool)
  }
  const hintLabel=()=>i(canGoOut(s.friends[s.active])?s.active:'star')+'宠物提示'+(dailyStatus(s).freeHint?
    '<span class="hint-cost">免费 1 次</span>':'<span class="hint-cost">'+i('coin')+poolHintPrice+'</span>')
  function start(level,announce=true,resume=false){
    if(!Number.isInteger(level)||level<1||level>lastLevel||level>s.pool.cleared+1)return
    cancel();view='pool';selected=-1;locked=false
    document.querySelector('#toast.upgrade')?.classList.remove('show')
    if(!resume||!board||board.level!==level||isCleared(board)){
      board=s.pool.board?.level===level?s.pool.board:createBoard(level)
    }
    if(isStuck(board))board=shuffleBoard(board)
    const extra=canSkill(s,'penguin')&&!board.penguinUsed?button('penguinHint',i('penguin')+'找一对 '+i('satiety')+'−20','sea-tool penguin-bonus'):''
    if(level>s.pool.cleared){s.pool.board=board;save()}
    const {cols,rows}=board
    host.innerHTML='<div class="sea-play">'+
      '<div class="sea-heading sea-top">'+i('duck')+'<b>连连看</b>'+
      button('stages',i('stages')+'第 '+level+' 关','stage-open','选关，第 '+level+' 关')+
      '<div class="sea-count">'+i('star')+'<b id="pair-score">'+score()+'</b></div>'+controls()+'</div>'+
      '<div class="link-grid" style="--cols:'+cols+';--rows:'+rows+'">'+
      board.tiles.map((id,n)=>id?button('tile:'+n,i(id),'water-tile',tileLabel(id)+' '+(n+1)):'<span class="cleared"></span>').join('')+
      '<svg class="pair-lines" viewBox="0 0 '+cols*100+' '+rows*100+'" aria-hidden="true"></svg></div>'+
      '<div class="sea-bottom">'+button('pairHint',hintLabel(),'sea-tool hint-tool')+extra+button('shuffle',i('shuffle')+'换一换','sea-tool')+'</div></div>'
    if(announce)say(level===2?instructions():speech.pairStart)
  }
  function score(){const total=board.tiles.length/2;return (total-remaining(board))+' / '+total}
  function clearMarks(){
    host.querySelectorAll('.selected,.glowing,.bump').forEach(el=>el.classList.remove('selected','glowing','bump'))
    selected=-1
  }
  function refreshHint(){
    const hint=get('[data-act="pairHint"]')
    if(hint)hint.innerHTML=hintLabel()
  }
  function dismissPrice(){
    get('.hint-price')?.remove()
    get('.sea-play').inert=false
    view='pool'
    hush()
  }
  function help(confirmed=false,skill=false){
    if(locked)return
    const result=skill?penguinHint(s,board):poolHint(s,board,confirmed)
    if(skill&&result)get('.penguin-bonus')?.remove()
    if(!result){if(isStuck(board))reorder();return}
    if(result.kind!=='hint'){
      const canPay=result.kind==='confirm'
      view='hint'
      get('.sea-play').inert=true
      const choices=canPay?big('cancelHint','back','取消','small')+big('payHint','coin','确认花 '+poolHintPrice+' 枚','gold'):big('cancelHint','back','再找找','small')
      host.insertAdjacentHTML('beforeend','<div class="sea-curtain hint-price"><section class="sea-card" role="dialog" aria-modal="true" aria-label="提示确认">'+
        '<div class="sea-crown">'+i(s.active)+'</div><h2>'+(canPay?'花 '+poolHintPrice+' 金币请伙伴帮忙？':'金币还不够')+'</h2>'+
        '<div class="hint-amount">今天的免费提示已用完<br>我的金币 '+i('coin')+s.coins+'</div>'+
        '<div class="sea-actions">'+choices+'</div></section></div>')
      say(canPay?speech.paidHint:speech.poorHint)
      return
    }
    commit()
    clearMarks()
    for(const n of result.pair)cell(n).classList.add('glowing')
    refreshHint()
    play('bubble');say(speech.pairHelp)
  }
  function reorder(){
    board=shuffleBoard(board)
    start(board.level,false,true)
    const grid=get('.link-grid')
    grid.classList.add('shuffled')
    later(400,()=>grid.classList.remove('shuffled'))
    play('grow');say(speech.pairShuffle)
  }
  function trail(path){
    const points=path.map(point=>point.map((n,j)=>{
      const end=j?board.rows:board.cols
      return Math.max(-22,Math.min(end*100+22,n*100+50))
    }).join(',')).join(' ')
    const line=document.createElementNS('http://www.w3.org/2000/svg','g')
    line.innerHTML='<polyline points="'+points+'"/><polyline points="'+points+'"/>'
    get('.pair-lines').append(line)
    later(480,()=>line.remove())
  }
  function pick(n){
    if(locked||!board.tiles[n])return
    const previous=selected,item=cell(n)
    if(n===previous){clearMarks();return}
    if(previous===-1){
      if(!item.classList.contains('glowing'))clearMarks()
      item.classList.add('selected');selected=n
      return
    }
    const same=board.tiles[n]===board.tiles[previous]
    const path=removePair(board,previous,n)
    clearMarks()
    if(!path){
      item.classList.add('selected')
      selected=n
      const before=cell(previous)
      before.classList.add('bump')
      later(390,()=>before.classList.remove('bump'))
      play('retry')
      if(same)say(speech.pairStuck)
      return
    }
    trail(path)
    for(const b of [item,cell(previous)]){
      b.disabled=true;b.classList.add('popped')
      later(430,()=>b.replaceWith(Object.assign(document.createElement('span'),{className:'cleared'})))
    }
    get('#pair-score').textContent=score()
    play('pair');world.celebrate()
    if(isCleared(board)){
      locked=true
      const reward=clearPool(s,board)
      const drop=craftDrop?craftDrop('pool'):null
      cheer(reward,drop)
      later(620,()=>result(reward,false,drop))
    }else{
      if(board===s.pool.board)save()
      if(isStuck(board)){locked=true;later(520,reorder)}
    }
  }
  // A card for the two ways the shore can turn a partner away: no rounds left
  // today, or not enough fullness to swing the shovel. Both are dead ends, so
  // they must explain themselves instead of leaving a blank beach behind.
  function notice(title,crown,line,actions,voice){
    view='refuse';cancel();locked=false
    host.innerHTML='<div class="sea-curtain"><section class="sea-card" role="dialog" aria-label="'+title+'">'+
      ib('exit','close','回小岛','close')+'<div class="sea-crown">'+crown+'</div>'+
      '<h2>'+title+'</h2><div class="hint-amount">'+line+'</div>'+
      '<div class="sea-actions">'+actions+'</div></section></div>'
    say(voice||line.replace(/<br>/g,'，'))
  }
  // Reached from the basket shortcut or a stale page: the island gate already
  // refused, but this view still has to say why instead of showing bare sand.
  function refused(){
    const refusal=digRefusal(s.friends[s.active])
    if(!refusal)return false
    notice(refusal.title,i('satiety')+i(s.active)+i('shovel'),
      '挖蛤蜊要 '+digFullness+' 点饱食度<br>现在只有 '+refusal.fullness+' 点，回家喂点东西吧',
      big('exit','house','回小岛','gold'),
      refusal.voice)
    return true
  }
  function digStart(){
    if(!clamLeft(s)){
      notice('今天挖满 '+clamRounds+' 轮啦',i('shovel')+i(s.active)+i('basket'),
        '每天可以挖 '+clamRounds+' 轮蛤蜊<br>明天再来吧',
        big('exit','house','回小岛','gold'),
        '今天已经挖了'+clamRounds+'轮蛤蜊，明天再来吧！')
      return
    }
    if(refused())return
    view='dig';cancel();locked=false
    document.querySelector('#toast.upgrade')?.classList.remove('show')
    model={...s.sand,last:-1,since:2}
    world.setSeaside('dig',model)
    host.innerHTML='<div class="sea-play digging">'+
      '<div class="sea-heading sea-top">'+i('shovel')+'<b>挖蛤蜊</b><div class="clam-count"></div>'+
      ib('basket:dig','basket','食材篮','open-basket')+controls()+'</div>'+
      clamSpots.map((_,j)=>button('scoop:'+j,'','sand-hole','小沙坑 '+(j+1))).join('')+
      '<div class="sea-bottom dig-tools"><div class="dig-tip" role="status"></div>'+
      button('digHint',i(canGoOut(s.friends[s.active])?s.active:'shovel')+'帮帮我','sea-tool hint-tool')+'</div></div>'
    holes=Array.from(host.querySelectorAll('.sand-hole'))
    digStatus()
    say(instructions())
  }
  function digStatus(){
    const {open,finds,taps,needed,target}=model
    const total=open.length,finished=total===clamGoal
    get('.clam-count').innerHTML=Array.from({length:clamGoal},(_,k)=>{
      const item=finds[k],state=k>=total?'':item?'filled':'dry'
      return '<span class="'+state+'">'+i(item||(state?'bubbles':'shovel'))+'</span>'
    }).join('')+'<b>'+total+' / '+clamGoal+'</b><b>今天还剩 '+clamLeft(s)+' 轮</b>'
    const digging=taps>0&&!finished
    const meter=Array.from({length:needed},(_,k)=>'<em class="'+(k<taps?'dug':'')+'"></em>').join('')
    get('.dig-tip').innerHTML=digging?i('shovel')+'<span class="scoop-meter">'+meter+'</span> '+taps+' / '+needed:
      i('bubbles')+'找小泡泡'
    get('.dig-tools .hint-tool').hidden=digging||finished
    holes.forEach((button,k)=>{
      const active=k===target&&!finished,index=open.indexOf(k),done=index!==-1
      button.classList.toggle('bubbling',active)
      button.disabled=done||finished
      const label=done?(names[finds[index]]||'空沙坑'):active?'冒泡的沙坑':'小沙坑'
      button.setAttribute('aria-label',label+' '+(k+1))
      button.querySelector('.spade-hint')?.remove()
    })
  }
  function digHint(){
    if(locked)return
    const target=get('.bubbling')
    if(!target||target.querySelector('.spade-hint'))return
    target.insertAdjacentHTML('beforeend','<span class="spade-hint">'+i('shovel')+'</span>')
    const hint=target.querySelector('.spade-hint')
    later(2500,()=>hint.remove())
    say(model.taps?speech.digMore:speech.digWrong)
  }
  function scoop(n){
    if(locked)return
    const round=s.sand,hit=digClam(s,n)
    // The gate can close between two pits: fullness drains on the clock, and a
    // finished round starts the next one on the very next tap. Say why instead
    // of leaving the child tapping a hole that no longer answers.
    if(!hit){
      if(!clamLeft(s))notice('今天挖满 '+clamRounds+' 轮啦',i('shovel')+i(s.active)+i('basket'),
        '每天可以挖 '+clamRounds+' 轮蛤蜊<br>明天再来吧',big('exit','house','回小岛','gold'),
        '今天已经挖了'+clamRounds+'轮蛤蜊，明天再来吧！')
      else refused()
      return
    }
    if(hit.kind==='wrong'){
      const pit=holes[n]
      pit.classList.add('bump')
      later(370,()=>pit.classList.remove('bump'))
      play('bubble');say(model.taps?speech.digMore:speech.digWrong)
      return
    }
    Object.assign(model,round,{last:n,since:0})
    const spade=document.createElement('span')
    spade.className='dig-spade';spade.innerHTML=i('shovel')
    holes[n].querySelector('.dig-spade')?.remove()
    holes[n].append(spade)
    later(450,()=>spade.remove())
    play('dig');digStatus()
    if(hit.kind==='digging'){
      save()
      if(model.taps===1)hush()
      if(model.taps===model.needed-1)say(speech.digAgain)
      return
    }
    const {item}=hit,finished=hit.kind==='complete'
    const announcement=item?'挖到'+names[item]+'啦！':speech.digMiss
    const drop=finished&&craftDrop?craftDrop('dig'):null
    if(finished){
      get('.open-basket').disabled=true
      commit(announcement)
    }else save()
    locked=true
    const tip=get('.dig-tip')
    get('.dig-tools .hint-tool').hidden=true
    tip.innerHTML=item?i(item)+names[item]+' +1 '+i('basket'):i('bubbles')+'这次没挖到'
    if(item){
      world.celebrate()
      play(item==='kingRazor'||item==='octopus'?'correct':'collect')
      const rect=holes[n].getBoundingClientRect()
      burst('star',item==='kingRazor'||item==='octopus'?16:6,rect.x+rect.width/2,rect.y+rect.height/2)
    }else play('bubble')
    say(announcement)
    if(finished)later(2230,()=>result(hit,false,drop))
    else{
      // The next pit is playable as soon as the sand settles. Keep the catch
      // label up a little longer if the player is still looking for bubbles.
      later(480,()=>{locked=false})
      later(2150,()=>{if(!locked&&model.last===n)digStatus()})
    }
  }
  function align(project){
    if(view!=='dig')return
    const width=(project(2,0,0)[0]-project(0,0,0)[0])
    for(const [j,[x,z]] of clamSpots.entries()){
      const el=holes[j], [a,b]=project(x,.13,z)
      el.style.cssText='left:'+a+'px;top:'+b+'px;width:'+width+'px'
    }
  }
  function press(act,n){
    if(act==='say'){say(instructions());return}
    if(view==='hint'){
      if(act==='payHint'||act==='cancelHint'){
        dismissPrice()
        if(act==='payHint')help(true)
      }
      return
    }
    if(view==='win'&&mode==='dig'&&act==='dogShell'&&lastReward.shells===1&&useSkill(s,'dog')){
      lastReward.shells++
      give(s,'shell')
      commit();result(lastReward,true);play('collect');say(instructions())
      return
    }
    if(view==='pool'&&act==='penguinHint'){help(false,true);return}
    if(view==='win'&&act==='repeat'&&mode==='dig'){
      if(!clamLeft(s)){
        notice('今天挖满 '+clamRounds+' 轮啦',i('shovel')+i(s.active)+i('basket'),
          '每天可以挖 '+clamRounds+' 轮蛤蜊<br>明天再来吧',
          big('exit','house','回小岛','gold'),
          '今天已经挖了'+clamRounds+'轮蛤蜊，明天再来吧！')
        return
      }
      if(refused())return
      digStart();return
    }
    if(view==='dig'&&act==='digHint'){digHint();return}
    if(view==='dig'&&act==='scoop'){scoop(n);return}
    if(mode!=='pool')return
    if(view==='stages'){
      if(act==='resume'){
        if(isCleared(board))result(lastReward,true)
        else{hush();start(board.level,false,true)}
      }
      if(act==='startLevel')start(n,true,true)
    }else if(view==='win'||!locked){
      if(act==='stages')choose()
      else if(view==='win'&&act==='startLevel')start(n)
      else if(view==='pool'&&act==='tile')pick(n)
      else if(view==='pool'&&act==='pairHint')help()
      else if(view==='pool'&&act==='shuffle')reorder()
    }
  }
  if(mode==='pool'){
    world.setSeaside('pool')
    start(Math.min(s.pool.cleared+1,lastLevel))
  }else digStart()
  return {press,align,refreshHint,dispose(){cancel();hush()}}
}

