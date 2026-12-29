import './brawl.css'
import {playerRank} from './game.js'
import {dailyCoins} from './gameRewards.js'
import {i,ib,button,big} from './views.js'
import {wildOrder,wildCritters,wildZones,wildHabitats,zoneNames,traits,brawlDailyLimit,dailyWins,availableAllies,turnFx,intentLabels} from './brawl.js'

const materialNames={paper:'卡纸',sticker:'贴纸'}

const starsHtml=n=>{
  const s=Math.max(0,Math.min(3,Math.trunc(Number(n)||0)))
  return '<span class="brawl-stars" role="img" aria-label="'+s+' 颗星">'+'★'.repeat(s)+'<span class="off">'+'★'.repeat(3-s)+'</span></span>'
}
const chips=u=>'<span class="brawl-chips">'+
  '<span class="brawl-chip">体力 <b>'+u.hp+'</b></span>'+
  '<span class="brawl-chip">攻击 <b>'+u.atk+'</b></span>'+
  '<span class="brawl-chip">速度 <b>'+u.spd+'</b></span></span>'

function frame(s,{title,emblem,cls='',back='',body}){
  const tools=ib('say','speak','读给我听','listen')+ib('exit','close','关闭','close')
  return '<section role="dialog" aria-modal="true" aria-label="'+title+'" class="panel brawl-panel '+cls+'">'+
    '<header>'+(back?ib(back,'back','返回'):'')+'<h2>'+i(emblem)+title+'</h2><div class="tools">'+tools+'</div></header>'+
    '<div class="content">'+body+'</div></section>'
}

function pick(s,{wild,allyId,animatePick}){
  const trait=traits[wild.trait]||{name:'',desc:''}
  const allies=availableAllies(s)
  const chosen=allies.some(a=>a.id===allyId)?allyId:(allies[0]?.id||'')
  const wins=dailyWins(s),left=brawlDailyLimit-wins
  const allyCards=allies.map(a=>{
    const on=a.id===chosen
    return button('brawlPick:'+a.id,
      '<span class="brawl-ally-art">'+i(a.icon)+'</span><strong>'+a.name+'</strong>'+
      '<span class="brawl-ally-stats"><span>体力 '+a.hp+'</span><span>攻击 '+a.atk+'</span><span>速度 '+a.spd+'</span></span>',
      'brawl-ally'+(on?' chosen':''),
      a.name+'，'+a.species+'，体力 '+a.hp+'，攻击 '+a.atk+'，速度 '+a.spd+(on?'，已选中':'，点一下选它出战'),
      false,
      'aria-pressed="'+on+'"')
  }).join('')
  const body='<div class="brawl-pick">'+
    '<div class="brawl-standee'+(animatePick?' animate':'')+' brawl-wild-card">'+
      '<span class="brawl-art">'+i(wild.species)+'</span>'+
      '<div class="brawl-meta"><strong>'+wild.name+'</strong>'+starsHtml(wild.stars)+
        '<span class="brawl-trait">'+trait.name+' · '+trait.desc+'</span>'+chips(wild)+'</div>'+
      '<span class="brawl-wild-badge">野生</span>'+
    '</div>'+
    '<p class="brawl-pick-hint">'+i('paw')+'选一只伙伴出战</p>'+
    '<div class="brawl-allies">'+allyCards+'</div>'+
    '<div class="brawl-loot-line">'+i('gift')+'今日胜场奖励 <b>'+wins+'</b> / '+brawlDailyLimit+(left?'':'　今日已领满，仍可切磋')+'</div>'+
    '<div class="row brawl-actions">'+button('brawlDex',i('book')+'图鉴','big small brawl-dex-link','查看大乱斗图鉴')+big('brawlStart','paw','开始 PK','gold')+'</div>'+
    '<p class="brawl-zero">'+i('heart')+'输了也不会掉任何东西</p>'+
  '</div>'
  return {
    html:frame(s,{title:'宠物大乱斗',emblem:'paw',cls:'brawl-pick-panel',body}),
    read:'遇到了'+wild.name+'，'+wild.stars+'颗星，'+trait.name+'。选一只伙伴，点开始 PK 吧！它抬爪子时答对就能抢先出手，输了也不会掉任何东西。'
  }
}

function hpBar(unit,side,last){
  let delta=0
  if(last)for(const e of last.events){
    if(e.side===side){if(e.kind==='guard')delta+=e.heal}
    else delta-=e.damage
  }
  const prev=Math.max(0,Math.min(unit.maxHp,unit.hp-delta))
  const ratio=unit.maxHp?Math.max(0,Math.min(1,unit.hp/unit.maxHp)):0
  const from=unit.maxHp?Math.max(0,Math.min(1,prev/unit.maxHp)):0
  const anim=prev!==unit.hp?' draining':''
  const low=ratio<=.35?' low':''
  return '<div class="brawl-hp'+low+'" role="img" aria-label="体力 '+unit.hp+' / '+unit.maxHp+'">'+
    '<span class="brawl-hp-fill'+anim+'" style="--hp:'+ratio.toFixed(3)+';--from:'+from.toFixed(3)+'"></span>'+
    '<b aria-hidden="true">'+unit.hp+' / '+unit.maxHp+'</b></div>'
}

function fight(s,{wild,battle,last,busy,quiz}){
  const a=battle.ally,f=battle.foe
  const events=last?last.events:[]
  const animate=!last
  const fx=turnFx(events)
  // The clock owns --charge and data-phase on this element; here we only plant it
  // above the foe's head so the meter reads as a claw about to come down.
  const chargeBar=()=>{
    if(!battle.intent||!battle.limitMs)return ''
    const label=intentLabels[battle.intent]||''
    return '<span class="brawl-charge" data-intent="'+battle.intent+'">'+
      '<i class="brawl-charge-fill" aria-hidden="true"></i>'+
      (label?'<em>'+label+'</em>':'')+'</span>'
  }
  // Stacks the damage float against whatever else this side earned, so two floats never
  // print on one another. The quiz duel only ever fills the hitTaken branch today — the
  // heal and miss branches stay because they belong to the event shape, not this rules set.
  const floats=k=>{
    const x=fx[k],out=[]
    if(x.heal>0)out.push('<span class="brawl-float heal" aria-hidden="true" style="--fx:-26px;animation-delay:0ms">+'+x.heal+'</span>')
    if(x.hitTaken>0)out.push('<span class="brawl-float'+(x.critTaken?' crit':'')+(x.heavy?' heavy':'')+' hit" aria-hidden="true" style="--fx:'+(x.heal>0||x.miss?'26px':'0px')+';animation-delay:140ms">'+(x.critTaken?'暴击 -':'-')+x.hitTaken+'</span>')
    if(x.miss)out.push('<span class="brawl-float miss" aria-hidden="true" style="--fx:'+(x.hitTaken>0?'-26px':'0px')+';animation-delay:60ms">扑空</span>')
    return out.join('')
  }
  const side=(k,unit,icon,name,sub)=>{
    const x=fx[k]
    const cls=['brawl-side',k]
    if(animate)cls.push('enter')
    if(x.strike)cls.push('striking')
    if(x.hitTaken>0)cls.push('struck')
    if(x.critTaken)cls.push('crit-struck')
    if(x.heavy)cls.push('heavy-struck')
    if(x.counter)cls.push('countered')
    if(x.miss)cls.push('missed')
    if(x.guard)cls.push('guarding')
    if(x.ko)cls.push('ko')
    // The foe leans back and loads only while the answer window is open.
    if(quiz&&k==='foe'&&!busy&&!battle.over)cls.push('winding')
    if(battle.over&&battle.winner===k)cls.push('won')
    return '<div class="'+cls.join(' ')+'">'+
      floats(k)+
      (k==='foe'?chargeBar():'')+
      '<div class="brawl-actor">'+
        (x.guard?'<span class="brawl-guard-tag">'+i('shield')+'防守中</span>':'')+
        '<span class="brawl-actor-art">'+i(icon)+'</span>'+
      '</div>'+
      '<div class="brawl-plate">'+
        '<div class="brawl-plate-head"><strong>'+name+'</strong><span class="brawl-plate-sub">'+sub+'</span></div>'+
        hpBar(unit,k,last)+
        '<span class="brawl-plate-stats">攻击 '+unit.atk+' · 速度 '+unit.spd+'</span>'+
      '</div>'+
    '</div>'
  }
  const log=events.length
    ? events.slice(-2).map((e,idx)=>'<span class="brawl-event '+e.side+' '+e.kind+'" style="animation-delay:'+(idx*60)+'ms">'+e.text+'</span>').join('')
    : '<span class="brawl-event hint">第 '+battle.turn+' 回合，答对就能抢先出手！</span>'
  const MINUS='−'
  const stemOf=q=>q.a+' '+(q.op==='+'?'+':MINUS)+' '+q.b+' = ?'
  const spokenOf=q=>q.a+' '+(q.op==='+'?'加':'减')+' '+q.b
  const quizBlock=box=>{
    const q=box.question
    const options=q.options.map((v,idx)=>{
      const gone=(box.elim||[]).includes(idx)
      // The drawer stays on screen after the round is spent, so it carries the
      // feedback itself: which card they pressed, and which one was right. A timeout
      // pressed nothing, but the answer is exactly what that child is missing.
      const spent=box.picked!=null||busy
      const mark=v===q.answer?(idx===box.picked?' was-right':(spent?' reveal':'')):(idx===box.picked?' was-wrong':'')
      return button('brawlAnswer:'+idx,'<b>'+v+'</b>',
        'brawl-option'+(gone?' eliminated':'')+mark,
        spokenOf(q)+' 等于 '+v+'，第 '+(idx+1)+' 个选项',
        busy||gone)
    }).join('')
    const seconds=Math.max(0,Math.round((battle.limitMs||0)/1000))
    return '<div class="brawl-quiz">'+
      '<p class="brawl-stem">'+stemOf(q)+'</p>'+
      '<div class="brawl-options">'+options+'</div>'+
      '<div class="brawl-quiz-foot">'+
        '<span class="brawl-time" role="timer" aria-live="off">'+(busy?'结果来啦！':'还剩 '+seconds+' 秒')+'</span>'+
        button('brawlHint',i('star')+'伙伴提醒','big small brawl-hint','伙伴提醒，去掉一个不对的答案',box.hintUsed||busy)+
      '</div>'+
    '</div>'
  }
  const prompt=quiz?quizBlock(quiz):''
  const body='<div class="brawl-fight">'+
    '<div class="brawl-stage">'+
      side('ally',a,a.icon,a.name,a.species)+
      '<span class="brawl-vs'+(animate?' animate':'')+'" aria-hidden="true">VS</span>'+
      side('foe',f,f.icon||wild.species,f.name,starsHtml(f.stars??wild.stars)+'<span>'+(wild.traitName||'')+'</span>')+
      // Only the timeout blow is heavy, and it is the one frame the whole duel is teaching
      // against, so the stage itself flinches rather than only the numbers moving.
      (fx.ally.heavy?'<span class="brawl-counter-flash" aria-hidden="true"></span>':'')+
    '</div>'+
    '<div class="brawl-turnbar">第 <b>'+battle.turn+'</b> 回合</div>'+
    '<div class="brawl-log" role="status" aria-live="polite">'+log+'</div>'+
    prompt+
    '<div class="row brawl-fight-row">'+button('exit',i('back')+'先不打，回小岛','big small brawl-flee','先不打，回小岛')+'</div>'+
  '</div>'
  const read=events.length
    ? events.map(e=>e.text).join('。')
    : a.name+' 对战 '+f.name+'，第 '+battle.turn+' 回合。'+
      (quiz?spokenOf(quiz.question)+'，等于几？':'答对就能抢先出手！')
  return {
    html:frame(s,{title:'对战 '+wild.name,emblem:wild.species,cls:'brawl-fight-panel',body}),
    read
  }
}

function result(s,{wild,finished}){
  const win=finished.win
  const gainedXp=win&&!finished.capped?Math.max(0,Number(finished.xp)||0):0
  const xpCap=playerRank(s).next===null?'已达到最高等级':'今日经验已领满'
  let loot=''
  if(win){
    loot=finished.capped
      ?'<p class="brawl-capped">'+i('star')+'今日战利品已领满，这场是切磋</p>'
      :'<div class="brawl-rewards">'+
        (finished.coins?'<span class="brawl-loot coin" style="animation-delay:0ms">'+i('coin')+'+'+finished.coins+'</span>':'<span class="brawl-capped">今日小游戏金币已领满</span>')+
        (gainedXp>0?'<span class="brawl-loot xp" style="animation-delay:70ms">'+i('star')+'经验 +'+gainedXp+'</span>':'')+
        (finished.material?'<span class="brawl-loot mat" style="animation-delay:140ms">'+
          i(finished.material.item)+(materialNames[finished.material.item]||'材料')+' ×'+finished.material.n+'</span>':'')+
      '</div>'+
      (gainedXp===0?'<p class="brawl-capped">'+i('star')+xpCap+'</p>':'')
  }
  const notes=[]
  if(finished.foundNew)notes.push('<span class="brawl-note">'+i('book')+'图鉴新收录 '+wild.name+'</span>')
  if(win&&finished.newBest)notes.push('<span class="brawl-note gold">'+i('star')+'最高战胜 '+finished.best+'★</span>')
  const notesHtml=notes.length?'<div class="brawl-notes">'+notes.join('')+'</div>':''
  const title=win?'赢啦！':'没关系'
  const body='<div class="brawl-result'+(win?' win':' lose')+'">'+
    '<div class="brawl-result-art">'+i(wild.species)+'</div>'+
    '<div class="greeting">'+(win?'打败了 '+wild.name+'！':wild.name+'太厉害了，这次没打赢。')+'</div>'+
    (win?loot:'<p class="brawl-zero">'+i('heart')+'没有任何损失，下次再来挑战吧！</p>')+
    notesHtml+
    '<div class="row brawl-actions">'+button('brawlDex',i('book')+'图鉴','big small brawl-dex-link','查看大乱斗图鉴')+big('brawlDone','outside','回小岛','gold')+'</div>'+
  '</div>'
  const mat=finished.material?'，还有一份'+(materialNames[finished.material.item]||'材料'):''
  const xpNote=gainedXp>0?'，'+gainedXp+'点经验':''
  const read=win
    ?'赢啦！打败了'+wild.name+'。'+(finished.capped?'今天战利品已经领满，这场是切磋。':(finished.coins?'得到'+finished.coins+'个金币':'今天的小游戏金币已经领满了')+xpNote+mat+'。'+(gainedXp===0?xpCap+'。':''))
    :'这次没打赢'+wild.name+'，不过没有任何损失。图鉴记下了这次相遇，下次再来挑战吧！'
  return {html:frame(s,{title,emblem:wild.species,cls:'brawl-result-panel',body}),read}
}

function dex(s){
  const brawl=s.brawl||{}
  const found=Array.isArray(brawl.found)?brawl.found:[]
  const defeated=Array.isArray(brawl.defeated)?brawl.defeated:[]
  const best=brawl.best||{}
  const seen=wildOrder.filter(id=>found.includes(id)).length
  const won=wildOrder.filter(id=>defeated.includes(id)).length
  const home=id=>wildZones.filter(z=>wildHabitats[z].includes(id)).map(z=>zoneNames[z]).join('·')
  const cards=wildOrder.map(id=>{
    const name=wildCritters[id].name
    const zones='<span class="brawl-dex-home">'+home(id)+'</span>'
    if(!found.includes(id)){
      return '<div class="brawl-dex-card locked"><span class="brawl-dex-art">'+i(id)+
        '<b class="brawl-dex-q" aria-hidden="true">?</b></span><strong>？？？</strong>'+zones+
        '<span class="brawl-dex-tag">'+i('lock')+'还没遇见</span></div>'
    }
    const beaten=defeated.includes(id)
    const record=beaten&&Number.isInteger(best[id])?'最高 ★'+best[id]:'还没打赢过'
    return '<div class="brawl-dex-card seen'+(beaten?' defeated':'')+'"><span class="brawl-dex-art">'+i(id)+'</span><strong>'+name+'</strong>'+zones+
      '<span class="brawl-dex-tag">'+i(beaten?'star':'paw')+record+'</span></div>'
  }).join('')
  const body='<div class="brawl-dex">'+
    '<div class="brawl-dex-top"><span>已遇见 <b>'+seen+'</b> / '+wildOrder.length+'</span><span>已战胜 <b>'+won+'</b> / '+wildOrder.length+'</span></div>'+
    '<div class="brawl-dex-grid">'+cards+'</div>'+
    '<p class="details brawl-dex-tip">'+i('paw')+'森林、沙滩、礁石、码头、船坞、雾桥、菜园和泳池里，住着不同的野生小动物。散步时小概率遇到，走近它，点头上的 PK 就能挑战。它抬爪子时答对就能抢先出手，答错或来不及会被打一下。每天前 5 次获胜可得奖励，小游戏每天共用 '+dailyCoins+' 金币，输了不丢东西。</p>'+
  '</div>'
  return {
    html:frame(s,{title:'大乱斗图鉴',emblem:'book',cls:'brawl-dex-panel',back:'exit',body}),
    read:'大乱斗图鉴。已遇见 '+seen+' 种，共 '+wildOrder.length+' 种，已战胜 '+won+' 种。'+
      (seen<wildOrder.length?'不同的区域住着不同的野生小动物，散步时小概率遇到，走近它，点头上的 PK 就能挑战，抬爪子时答对就能抢先出手。':'全部 '+wildOrder.length+' 种野生小动物都遇见啦！')
  }
}

export function brawlPanel(s,view={}){
  const stage=view.stage||'pick'
  if(stage==='dex')return dex(s)
  if(!view.wild)return dex(s)
  if(stage==='fight'&&view.battle)return fight(s,view)
  if(stage==='result'&&view.finished)return result(s,view)
  return pick(s,view)
}
