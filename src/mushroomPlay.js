import {i,ib,button,big} from './views.js'
import {mushroomArt,passArt} from './mushroomArt.js'
import {createMushroomGame,mushroomColors,mushroomLevels} from './mushroom.js'
import {playerRank,canSkill,useSkill,invitationCost,mushroomLeft,mushroomLimit,canContinueGrove} from './game.js'
import {play,say} from './sound.js'

const colors=['红','黄','蓝','紫','绿']
const tomorrow='今天已经玩了两次，明天再来采蘑菇吧！'
export function exchangeLink(progress){
  return button('exchange',passArt(progress.invitation)+(progress.invitation?'邀请函':'换邀请函')+
    (progress.invitation?'':' '+progress.tickets+' / '+invitationCost),'exchange-link')
}

export function grovePanel(s,page,result,night=false){
  const {level,tickets,invitation}=s.mushroom
  const {target,seconds}=mushroomLevels[level-1]
  const ask='要在这里采蘑菇吗？快点冒头的小蘑菇吧！'
  const explain='集齐十张蘑菇邀请券，就能找绿树叶换邀请函啦！'
  const exchange='要用十张蘑菇邀请券，换一封精灵王国邀请函吗？'
  const open=playerRank(s).level>=20
  const have=open?'邀请函收好啦！点楼梯，去精灵王国吧！':'邀请函收好啦！二十级就能去精灵王国啦！'
  const count='<div class="ticket-count">'+passArt()+'蘑菇邀请券 '+tickets+' / '+invitationCost+(invitation?passArt(true):'')+'</div>'
  const row=actions=>'<div class="row">'+actions+'</div>'
  const shelf='<div class="shroom-family">'+[3,1,0,2,4].map(mushroomArt).join('')+'</div>'
  const left=mushroomLeft(s)
  const won=page==='mushroomResult'&&canContinueGrove(s,result)
  const done=!left&&!won
  const notice=won?'<b>下一关不扣次数</b>':done?'<b>明天再来吧！</b>':''
  const rounds='<div class="grove-rounds"><span>'+mushroomArt(4)+'今天还剩 '+left+' / '+mushroomLimit+' 轮</span>'+notice+'</div>'
  let title='采蘑菇',main='',read=ask,emblem=i('leaf')
  if(page==='exchange'){
    title='精灵王国邀请函'
    emblem=i('elf')
    const ready=tickets>=invitationCost&&!invitation
    read=invitation?have:ready?exchange:explain
    const label=invitation?(open?'已收藏 · 从树屋二楼出发':'已收藏 ·  20 级可进入'):ready?'用 10 张蘑菇邀请券兑换？':'再集 '+(invitationCost-tickets)+' 张就能换啦'
    const nav=ready?big('exit','back','先等等','small')+big('redeem','check','确认兑换','gold'):big('exit','check','知道啦')
    main='<div class="ticket-art">'+passArt(true)+'</div>'+count+'<div class="greeting">'+label+'</div>'+row(nav)
  }else if(page==='mushroomResult'&&result.ticket){
    title='六关全过啦！'
    read=['六关都通过啦！送你一张蘑菇邀请券！']
    if(!invitation)read.push(night?'白天再找绿树叶，换邀请函吧！':explain)
    if(done)read.push(tomorrow)
    main='<div class="ticket-art">'+passArt()+'</div><div class="greeting">蘑菇邀请券 +1</div>'+count+
      '<div class="details">'+(invitation?'精灵王国邀请函已收藏':night?'攒 10 张，白天找绿树叶换邀请函':'攒 10 张，找绿树叶换邀请函')+'</div>'+
      rounds+row(big('exit','leaf','回森林',night?'gold':'small')+(night?'':big('findLeaf','elf','找绿树叶','gold')))
  }else{
    const retry=result?.status==='lost'
    if(done){
      title='今天玩完啦！'
      read=tomorrow
    }else if(won||retry){
      title=won?'第 '+result.level+' 关通过啦！':'再试一次吧！'
      read=won?'真棒！下一关，继续采蘑菇吧！':'时间到啦，再试一次吧！'
    }
    const levelMark='<div class="grove-stages">'+mushroomLevels.map(t=>'<b class="'+(t.level<level?'won':t.level===level?'here':'')+'">'+(t.level<level?i('check'):t.level)+'</b>').join('')+'</div>'
    const nav=done?big('exit','leaf','回森林','gold'):big('exit','back','先不玩','small')+
      big('startGrove','check',won?'开始下一关':retry?'再试一次':'确认开始','gold')
    main=shelf+levelMark+'<div class="greeting">'+(retry?'得了 '+result.score+' 分 · ':'')+'第 '+level+' 关 · '+seconds+' 秒拿 '+target+' 分</div>'+
      count+rounds+row(nav)
  }
  return {html:'<section role="dialog" aria-label="'+title+'" class="panel grove-ask"><header><h2>'+emblem+title+'</h2><div class="tools">'+ib('say','speak','读给我听','listen')+ib('exit','close','关闭','close')+'</div></header><div class="content">'+main+'</div></section>',read}
}

export function playGrove(host,s,finished,save,commit){
  const g=createMushroomGame(s)
  const flowers=[[5,9],[7,12],[34,18],[65,7],[93,16],[3,52],[34,63],[62,37],[95,83],[66,91]].map(([x,y])=>'<i style="--x:'+x+'%;--y:'+y+'%"></i>').join('')
  const cells=g.holes.map((_,n)=>button('pluck:'+n,'<span class="hole-rim"></span><span class="hole-pop"></span>','grove-hole','小洞 '+(n+1))).join('')
  const extra=canSkill(s,'parrot')?button('groveTime',i('parrot')+'+5 秒 '+i('satiety')+'−20','time-skill'):''
  host.innerHTML='<section class="grove-board" aria-label="采蘑菇"><header><h2>'+mushroomArt(0)+'第 '+g.level+' 关</h2>'+extra+
    '<div class="tools">'+ib('say','speak','读给我听','listen')+ib('exit','close','回森林','close')+'</div></header>'+
    '<div class="grove-meter"><div>'+i('star')+'<strong>0</strong> / '+g.target+'</div><progress max="'+g.target+'" value="0" aria-label="采蘑菇分数"></progress>'+
    '<b class="grove-time"></b></div><div class="grove-meadow">'+flowers+cells+'</div></section>'
  const nodes=[...host.querySelectorAll('.grove-hole')]
  const time=host.querySelector('.grove-time'),score=host.querySelector('strong'),meter=host.querySelector('progress')
  const seen=Array(9).fill(null)
  let before=performance.now(),frame,timer,closed=false,lastSecond=0
  function paint(){
    const sec=Math.ceil(g.remaining)
    if(sec!==lastSecond){time.textContent=sec+' 秒';time.classList.toggle('urgent',sec<=5);lastSecond=sec}
    if(meter.value!==g.score){meter.value=g.score;score.textContent=g.score}
    for(const [n,m] of g.holes.entries()){
      if(seen[n]===m)continue
      seen[n]=m
      const el=nodes[n],color=m?mushroomColors.indexOf(m.color):0
      el.querySelector('.hole-pop').innerHTML=m?mushroomArt(color):''
      el.setAttribute('aria-label',m?colors[color]+'蘑菇':'小洞 '+(n+1))
      el.dataset.act='pluck:'+n+'-'+(m?.id||0)
      el.classList.toggle('ripe',!!m)
    }
    if(g.status!=='playing'&&!closed){
      closed=true
      if(g.status==='won')save()
      cancelAnimationFrame(frame)
      timer=setTimeout(()=>finished(g),300)
    }
  }
  function advance(){
    const now=performance.now()
    if(!document.hidden)g.update((now-before)/1000)
    before=now
  }
  function resetClock(){before=performance.now()}
  function tick(){
    advance()
    paint()
    if(!closed)frame=requestAnimationFrame(tick)
  }
  document.addEventListener('visibilitychange',resetClock)
  tick()
  return {
    extraTime(){
      if(closed)return
      advance()
      if(canSkill(s,'parrot')&&g.extend()){
        useSkill(s,'parrot')
        commit()
        host.querySelector('.time-skill')?.remove()
        play('flutter')
        say('多了五秒，快采蘑菇吧！')
      }
      paint()
    },
    hit(key){
      if(closed)return
      advance()
      const [index,id]=key.split('-').map(Number)
      const points=g.hit(index,id)
      if(points){
        play('collect')
        const label=document.createElement('b')
        label.className='grove-points'
        label.textContent='+'+points
        nodes[index].append(label)
        label.onanimationend=()=>label.remove()
      }
      paint()
    },
    dispose(){
      closed=true
      document.removeEventListener('visibilitychange',resetClock)
      clearTimeout(timer)
      cancelAnimationFrame(frame)
    }
  }
}
