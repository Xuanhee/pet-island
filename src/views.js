import {nameOf} from './profile.js'
import {islandTime} from './daylight.js'
import {seaLife,seaMenu,seaDish,rarity} from './diving.js'
import {diveLine} from './diveLines.js'
import {icon} from './icons.js'
import {unicornCost} from './game.js'
import {animals,names,treasureValues,crops,cropLeft,snacks,cans,meals,toys,gear,equips,equipSlots,ingredients,resources,cost,shipPrice,recipes,cookSeconds,levels,today,playerRank,xpLimit,xpThresholds,skillCost,foodFullness,foodMood,toyXp,toyMood,moodValue,hungry,canGoOut,canSkill,skills,dailyStatus,dailyCaps,fishingLeft,fishingLimit,clamRounds,rewardLimits} from './game.js'
import {readQuestion} from './math.js'
import {readBook,allWords,progress,label} from './wordbook.js'
import {study, studyChoices, locale, localeChoices} from './locale.js'
import {deepUnlocked} from './deepSea.js'
import {THEMES,themeNames} from './theme.js'

export const i=icon
export function button(act,content,cls='',label='',disabled=false,attrs=''){
  return '<button type="button" data-act="'+act+'" class="'+cls+'"'+(label?' aria-label="'+label+'"':'')+(disabled?' disabled':'')+(attrs?' '+attrs:'')+'>'+content+'</button>'
}
export const ib=(act,id,label,cls='')=>button(act,i(id),'circle '+cls,label)
export const big=(act,id,title,cls='')=>button(act,(id?i(id):'')+'<span>'+title+'</span>','big '+cls)
const row=body=>'<div class="row">'+body+'</div>'
const grid=(body,cols=3,extra='')=>'<div class="grid cols'+cols+' '+extra+'">'+body+'</div>'
const coins=n=>'<span class="price">'+i('coin')+n+'</span>'
const qty=(id,n)=>'<span class="qty">'+i(id)+n+'</span>'
const owned=(s,k)=>s.bag[k]>0
const pet=s=>s.friends[s.active]
export const skillSpeech=[
  '小狗会寻宝。挖完三个沙坑，请它多找一枚贝壳！',
  '小猫是小老师。答题的时候，可以帮你去掉一个错答案。',
  '小兔会浇水。它能给所有的种子一起浇水！',
  '小狐狸会帮忙收菜。请它帮忙，能多收一个果实。',
  '小鹦鹉会加时间。采蘑菇的时候，可以多玩五秒！',
  '小企鹅会找朋友。每一盘连连看，都能多提示一次！',
  '彩虹独角兽每天可以召唤一次宝石，有一半的机会成功哦！'
]
const levelTag=n=>'<span class="rank-tag">'+i('star')+n+'级</span>'
function experience(r,detail=false){
  const text=r.next===null?'满级啦':detail?'再得 '+r.remaining+' 经验升到 '+(r.level+1)+' 级':'经验 '+(r.xp-r.base)+' / '+(r.next-r.base)
  return '<span class="experience"><b>'+text+'</b><span class="xp-track"><span style="width:'+r.progress*100+'%"></span></span></span>'
}
function skillLink(s){
  const p=pet(s),v=skills[s.active],m=moodValue(p)
  const meter=(id,label,n)=>'<span class="pet-meter">'+i(id)+'<b>'+label+'</b><span class="xp-track"><span style="width:'+n+'%"></span></span><strong>'+n+'</strong></span>'
  const stats=meter('satiety','饱食',p.fullness)+meter(m?'mood':'sad','心情',m)
  return button('skills:pets','<span class="next-skill">'+i(v.icon)+v.title+'</span>'+
    '<span class="pet-meters">'+stats+'</span>'+i('back'),'rank-link',p.name+'的本领，'+v.title+'，饱食度'+p.fullness+'，心情'+m)
}
function skillList(s){
  const list=Object.entries(skills).map(([k,v],index)=>{
    const p=s.friends[k],m=p&&moodValue(p)
    const status=p?'<span class="pet-stats"><span>'+i('satiety')+p.fullness+'</span><span>'+i(m?'mood':'sad')+m+'</span></span>':i('lock')
    const detail='<span class="skill-detail"><b>'+animals[k].species+' · '+v.title+'</b><span>'+v.help+'</span></span>'
    return button('skill:'+index,'<span class="skill-icon">'+i(k)+'</span>'+detail+'<span class="skill-state">'+status+'</span>'+i('speak'),
      'skill-row '+(k===s.active?'upcoming':p?'learned':''),skillSpeech[index])
  })
  return '<div class="skills">'+list.join('')+'</div><p class="details">每次用本领要 '+skillCost+' 点饱食。心情为 0，先喂食或陪玩吧！</p>'
}
function milestones(s){
  const r=playerRank(s)
  const head='<div class="rank-summary">'+i('player')+'<div><b>'+nameOf(s)+'</b>'+levelTag(r.level)+'<span>总经验 '+r.xp+'</span></div>'+experience(r,true)+'</div>'
  const list=[[10,'mermaid','海底世界','go:cove','北岸找美人鱼',r.level>=10],[20,'portal','精灵王国','go:woods',s.mushroom.invitation?'树屋二楼 · 已有邀请函':'树屋二楼 · 需要邀请函',r.level>=20&&s.mushroom.invitation],[30,'islands','岛外世界','go:mist','从西边的桥出发',r.level>=30],[30,'whale','深海秘境','go:deep',s.reefStars>0?'东滩海沟 · 海底谜题已解开':'东滩海沟 · 先解开一个美人鱼谜题',deepUnlocked(r.level,s.reefStars)]].map(([n,ico,title,go,where,known])=>{
    return button(go,'<span class="skill-icon">'+i(ico)+'</span><span class="skill-detail"><b>'+n+' 级 · '+title+'</b><span>'+where+'</span></span><span class="skill-state">'+i(known?'check':'lock')+xpThresholds[n-1]+' 经验</span>'+i('map'),'skill-row '+(known?'learned':''))
  })
  return head+'<div class="skills">'+list.join('')+'</div><div class="details">今天的经验 '+s.xpDay.count+' / '+xpLimit+'<br>答题 +5　喂食 +10　小游戏 +10　玩具 +5～10</div>'+row(big('skills','paw','伙伴本领','small gold'))
}
function petHint(s,q){
  if(!s||q.done||q.hint!=null||q.tried.length||!canSkill(s,'cat'))return ''
  return button('hint',i(s.active)+'帮帮我 '+i('satiety')+'−20','pet-help',pet(s).name+'，帮我去掉一个错答案')
}
export function growthTime(end,now=Date.now()){
  const seconds=Math.max(0,Math.ceil((end-now)/1000))
  const pair=n=>String(n).padStart(2,'0')
  return Math.floor(seconds/3600)+':'+pair(Math.floor(seconds/60)%60)+':'+pair(seconds%60)
}
export const gardenTip='点想帮忙的蔬菜。答对一题，就能让它提前一小时长大！'
export const noCropQuiz='今天的菜园题做完啦，明天再来吧！'
function dailyText(day,q){
  if(day.left)return '今日 '+day.used+' / '+day.limit
  return q.done&&q.reward.rewarded?'今日奖励已领完':'今日已领完 · 练习中'
}
const tabs=(group,entries,current)=>'<div class="tabs">'+entries.map(([id,ico,name])=>button(group+':'+id,i(ico)+name,id===current?'chosen':'')).join('')+'</div>'
function card(act,ico,title,bottom,cls='',badge=''){
  return button(act,'<span class="art">'+i(ico)+'</span><strong>'+title+'</strong>'+(bottom?'<span class="under">'+bottom+'</span>':'')+(badge?'<span class="badge">'+badge+'</span>':''),'card '+cls)
}
export function hud(s){
  const r=playerRank(s)
  const profile=button('levels','<span class="avatar">'+i('player')+levelTag(r.level)+'</span><span class="identity"><b>'+nameOf(s)+'</b><span class="xp-track"><span style="width:'+r.progress*100+'%"></span></span></span>','profile',nameOf(s)+'，'+r.level+'级，查看经验和新地区')
  // The "+" is a door to the purse, not a shortcut into a quiz. It used to fire
  // the quiz action, so a child tapping it to look at their coins was asked
  // "start answering?" instead of seeing what they had. It now opens the daily
  // coin panel, which is the one screen that shows today's progress and every
  // way left to earn more.
  const wallet=button('rewards',i('coin')+'<b>'+s.coins+'</b><span>'+i('plus')+'</span>','wallet','金币 '+s.coins+'，看看今天还能赚多少')
  const count=bookCount(s)
  const starTasks=s.starBank?.daily?.tasks||[]
  const starDone=starTasks.filter(task=>task.done).length
  const starTask=button('starTasks',i('star')+'<b class="star-task-count">'+starDone+'/'+starTasks.length+'</b>','circle star-task','今日星光任务，已完成 '+starDone+' / '+starTasks.length)
  const controls=starTask+button('wordbook',i('book')+(count?'<b class="word-count">'+count+'</b>':''),'circle wordbook-btn','我的单词本')+ib('audio',s.sound?'sound':'mute',s.sound?'静音':'打开声音')+ib('settings','settings','设置')
  const nav=[['home','回家'],['garden','菜园'],['math','答题'],['shop','商店'],['rewards','奖励'],['map','探险']]
  const bar=nav.map(([name,text])=>button(name,'<span>'+i(name==='home'?'house':name==='rewards'?'gift':name)+'</span><b>'+text+'</b>','dock-item dock-'+name,text)).join('')
  const p=pet(s)
  const low=hungry(p),sad=!moodValue(p)
  const text=(low?'饿了'+i('satiety')+p.fullness:'')+(sad?i('sad')+'想陪玩':'')
  // The tag is one line by design, and in English ("Biscuit Hungry 38 Wants to
  // play") it is wider than a phone. It used to be clipped at the screen edge,
  // so the second half of the sentence never appeared. The content is written
  // twice and the pair drifts left when it does not fit, which is the only way
  // to show the whole line without wrapping a pill into two rows. A short tag
  // stays still: only a tag that actually overflows is marked as scrolling.
  const line=i(s.active)+p.name+text
  const copies='<span class="tag-track"><span class="tag-copy">'+line+'</span><span class="tag-copy" aria-hidden="true">'+line+'</span></span>'
  const need=text?button('home','<span class="tag-window">'+copies+'</span>','hunger-tag',low?'回家喂'+p.name:'回家陪'+p.name+'玩'):''
  return '<div class="topbar"><div class="status">'+profile+wallet+need+'</div><div class="controls">'+controls+'</div></div><nav aria-label="小岛活动">'+bar+'</nav>'
}

export const cookingLine='锅里正在做饭，等一会儿就好啦！'
// The badge on the word-book button: a child who has never tapped anything
// should not see a zero, so an empty book stays quiet.
function bookCount(s){
  const n=progress(readBook(s)).known
  return n>0?n:0
}
export function cookingBar(cook,now=Date.now()){
  const {id,start,end}=cook,amount=Math.max(0,Math.min(1,(now-start)/(end-start)))
  return '<div class="pot-progress">'+i(id)+'<div><div><b>'+names[id]+'</b><span data-pot-left>'+Math.ceil((1-amount)*(end-start)/1000)+' 秒</span></div>'+
    '<progress data-pot-time value="'+amount+'" max="1" aria-label="烹饪进度"></progress></div></div>'
}
export function makePanel(s,page,sub,q,which){
  let title='',emblem=page,body='',read='',back='',cls='',wallet=false
  const p=pet(s),a=s.active,day=dailyStatus(s)
  const bag=k=>s.bag[k]||0
  const done=what=>'<span class="okay">'+i('check')+what+'</span>'
  const inventory=(list)=>'<div class="stock">'+list.map(k=>qty(k,bag(k))).join('')+'</div>'
  const category=(where,items)=>tabs(where,items,sub)
  if(page==='captain'||page==='orderShip'){
    title='海盗爷爷';emblem='ship';cls='narrow captain-offer'
    const ready=s.coins>=shipPrice,order=page==='orderShip'
    read=s.ownsShip?'准备好了吗？一起出海吧！':order||ready?'要用一万枚金币，买下这艘海盗船吗？':'小船长，你好呀！这艘海盗船要一万枚金币，慢慢攒吧！'
    const wanted=order?'确定买下海盗船？':'海盗船'
    const label=s.ownsShip?(canGoOut(p)?'带上'+p.name+'出海兜风？':nameOf(s)+'去出海兜风？'):wanted+'　'+coins(shipPrice)
    const start=s.ownsShip?big('sail','ship','确认出海','gold'):!ready?'':order?
      big('payShip','check','确认购买','gold'):big('orderShip','coin','购买','gold')
    body='<div class="portrait">'+i('ship')+'</div><div class="greeting">'+label+'</div>'+
      (!s.ownsShip?'<div class="details">我有 '+s.coins+' 枚金币'+(ready?'':' · 还差 '+(shipPrice-s.coins)+' 枚')+'</div>':'')+
      row(big('exit','back',start?'取消':'慢慢攒','small')+start)
  }else if(page==='poolAsk'){
    title='泳池连连看';emblem='duck';cls='narrow pool-invite'
    read='要玩泳池连连看吗？'
    body='<div class="invite-art">'+i('duck')+i('bubbles')+i('duck')+'</div>'+
      '<div class="greeting">'+read+'</div>'+
      row(big('exit','back','先不玩','small')+big('playPool','check','玩','gold'))
  }else if(page==='math'||page==='cropQuiz'){
    const crop=page==='cropQuiz'
    cls='quiz'
    if(crop){
      title='第 '+(q.plot+1)+' 块地'
      emblem=q.crop
      back='garden'
    }else title=day.left||q.reward?.rewarded?'金币宝箱':'练习时间'
    const {op,a,b,tried,answer,options}=q
    const plus=op==='+', max=plus?a+b:a
    const opmark=plus?'+':'−'
    const dots=Array.from({length:max<=20?max:0},(_,j)=>{
      let took=!plus&&j>=answer
      return button('count:'+j,i(plus&&j>=a?'apple':'berry'),'dot '+(took?'crossed':''),took?'拿走了':'数一数')
    })
    let line=''
    if(max<=20){
      line='<div class="countline '+(max>10?'double':'')+'">'+(max?dots.join(''):'<b>0</b>')+'</div>'
    }else{
      const tens=n=>'<div class="blocks">'+(n?'<div>'+'<b></b>'.repeat(Math.floor(n/10))+'</div><div>'+'<i></i>'.repeat(n%10)+'</div>':'0')+'</div>'
      line='<div class="tenframes">'+tens(a)+opmark+tens(b)+'</div>'
    }
    let status=q.done?'答对啦！':tried.length?'再试一次':'选一选'
    read=q.done?(q.reward.rewarded?'答对啦！得到'+q.reward.coins+'个金币。':'答对啦，继续加油！'):readQuestion(q,locale)
    if(crop){
      if(q.done){
        status=q.reward.ripe?'成熟啦！':'提前 1 小时！'
        read=q.reward.ripe?'答对啦！快去收菜吧！':'答对啦！这块地提前一小时啦！'
      }else if(!tried.length)status='答对，提前 1 小时'
    }
    const progress='<div class="progress daily">'+(crop?i('garden')+'今天还剩 '+cropLeft(s)+' / 5':i('gift')+dailyText(day,q))+'</div>'
    const sum='<div class="sum"><b>'+a+'</b><span>'+opmark+'</span><b>'+b+'</b><span>=</span><b class="result">'+(q.done?answer:'?')+'</b></div>'
    let bottom
    if(q.done&&crop){
      bottom=row(big('garden','garden','回菜园'))
    }else if(q.done){
      const prize=q.reward.rewarded?'<div class="earned">'+i('coin')+'+'+q.reward.coins+(q.reward.bonus?i('yarn')+'+1':'')+'</div>':'<span class="practice">'+i('star')+'练习成功</span>'
      bottom=row(prize+big('next','star','下一题'))
    }else{
      bottom='<div class="answers">'+options.map(n=>button('answer:'+n,n,'num '+(n===q.hint?'ruled-out':tried.includes(n)?'oops':''),'选 '+n,tried.includes(n)||n===q.hint)).join('')+'</div>'
    }
    body='<div class="quiz-tools">'+progress+petHint(s,q)+'</div>'+sum+line+'<div id="quiz-feedback" class="prompt">'+status+'</div>'+bottom
    wallet=!crop
  }else if(page==='pets'){
    title=p.name+'的家';emblem='house';cls='den'
    const homeTabs=[['food','corn','喂食'],['dress','bow','换装']]
    if(Object.values(equips).some(item=>item.pet===a))homeTabs.push(['gear','bag','装备'])
    else if(sub==='gear')sub='food'
    const fav=animals[a].fav
    const namebar=button('rename',p.name+' ✎','namebtn','改名字')
    const level='<div class="bond">'+i('heart')+'<b>'+p.affection+'</b></div>'
    const preview='<div class="room"><div id="model"></div><div class="room-top">'+namebar+level+'</div><div class="room-bottom">'+ib('love','heart','摸一摸','love-btn')+big('friends','paw','换伙伴','gold')+'</div></div>'
    let list='',footer=''
    if(sub!=='dress'&&sub!=='gear'){
      const have=[a+'Can',...meals,fav,...snacks.filter(k=>k!==fav)].filter(k=>owned(s,k))
      list=have.map(k=>card('feed:'+k,k,names[k],'×'+bag(k)+' <em>'+i('satiety')+'+'+foodFullness[k]+'</em>','pet-serving',k===fav?i('heart'):'')).join('')
      footer='<div class="food-tip">'+i('mood')+'喂食加 '+foodMood+' 心情，双击 伙伴选玩具</div>'+row(big('kitchen','kitchen','做饭','small')+big('shop:food','shop','买吃的','small gold'))
      read=have.some(k=>meals.includes(k))?'饭做好啦！点一点，喂给伙伴吧！':p.name+'最爱吃'+names[fav]+'。点食物，喂给它吧。'
    }else if(sub==='gear'){
      const wear=p.equip||{},cards=[]
      for(const [slot,label] of Object.entries(equipSlots)){
        const item=Object.keys(equips).find(k=>equips[k].slot===slot&&equips[k].pet===a)
        const on=wear[slot]||''
        const off=slot==='pack'?'不背背包':slot==='badge'?'不戴徽章':'不戴帽子'
        cards.push(card('equip:'+slot+':none','none',off,'',on?'':'selected',on?'':i('check')))
        if(item){
          const have=owned(s,item),worn=on===item
          cards.push(card(have?'equip:'+slot+':'+item:'shop:equip',item,names[item],
            worn?'穿戴中':have?'点一下穿上':coins(cost[item]),
            (worn?'selected ':'')+(have?'':'locked'),worn?i('check'):have?'':i('lock')))
        }
      }
      list=cards.join('')
      footer=row(big('shop:equip','shop','买装备','small gold'))
      read=p.name+'有专属的帽子、背包和徽章。点已拥有的装备，就能给它戴上。'
    }else{
      list=['none',...gear.filter(k=>owned(s,k))].map(k=>card('wear:'+k,k,names[k],'',k===p.outfit?'selected':'',k===p.outfit?i('check'):'')).join('')
      footer=row(big('shop:dress','shop','买衣服','small gold'))
      read='试试不同的衣服吧。喜欢的衣服，可以去商店买。'
    }
    if(hungry(p))read='伙伴饿啦，回家喂点好吃的吧！'
    const empty='<div class="empty">'+i('apple')+'去菜园摘一摘</div>'
    const used=s.kingdom.summoned===today()
    const summon=a==='unicorn'?button('summon',i('diamond')+(used?'今天已召唤':'宝石召唤 · 50%')+' '+i('satiety')+'−20','pet-help summon-gem','宝石召唤，每天一次',used):''
    body='<div class="pets-layout"><div class="pet-place">'+preview+skillLink(s)+summon+'</div><section>'+category('pets',homeTabs)+(list?grid(list,3,'mini'):empty)+footer+'</section></div>'
  }else if(page==='levels'){
    title=nameOf(s)+'的成长';emblem='star';cls='training'
    read=['喂伙伴，做算术，玩游戏，都能让'+nameOf(s)+'升级！','十级，海底世界。二十级，精灵王国。三十级，岛外世界。']
    body=milestones(s)
  }else if(page==='skills'){
    title='伙伴本领';back=sub==='pets'?'pets':'levels';emblem='paw';cls='training'
    read='彩虹独角兽每天可以召唤一次宝石，有一半的机会成功哦！'
    body=skillList(s)
  }else if(page==='rename'){
    title='起个名字';back='pets';emblem=a;cls='narrow'
    body='<div class="portrait">'+i(a)+'</div><input type="text" id="name" autocomplete="off" maxlength="6" value="'+p.name+'" aria-label="伙伴名字">'+row(big('saveName','check','就叫这个'))
    read='你想叫它什么名字呢？'
  }else if(page==='friends'){
    title='我的伙伴';emblem='paw';back='home';wallet=true;cls='friend-book'
    const outside=Object.keys(s.friends).filter(id=>!s.residents.includes(id))
    const away=outside[0]
    read=away?'家里可以住六只伙伴。点一下，就能换伙伴啦！':'点喜欢的伙伴，带它回家吧。'
    body=grid(Object.entries(animals).map(([id,v])=>{
      const old=s.friends[id],name=old?.name||v.name,active=a===id
      const sad=old&&!moodValue(old),low=old&&hungry(old)
      const tag=old?i(sad?'sad':low?'satiety':skills[id].icon):i('lock')
      const art='<span class="friend-art">'+i(id)+'<span class="badge">'+tag+'</span></span>'
      const label='<span class="friend-name"><strong>'+name+'</strong><small>'+v.species+'</small></span>'
      const visiting=old&&!s.residents.includes(id)
      const detail=visiting?'叫回家':low?(old.fullness<10?'太饿了':'饿了'):sad?'想陪玩':active?'在身边':old?'在家':id==='unicorn'?'找精灵女王兑换':v.price+' 金币'
      const action=old?(active?done(detail):visiting?i('swap')+detail:detail):id==='unicorn'?i('relic')+s.kingdom.relics+' / '+unicornCost:coins(v.price)
      return button((old?'choose:':'adopt:')+id,art+label+'<span class="friend-cost">'+action+'</span>',
        'friend-card friend-'+id+(active?' selected':''),v.species+' '+name+'，'+detail+(old?'，饱食'+old.fullness+'，心情'+moodValue(old):''))
    }).join(''),3,'adopt-list')+(away?'<p class="switch-note">'+i('swap')+' 叫'+outside.map(id=>s.friends[id].name).join('或')+'回家，换下'+p.name+'</p>':row(big('math','math',day.left?'去赚金币':'去练习','gold small')))
  }else if(page==='adopt'){
    const animal=animals[sub]
    title=animal.species;back='friends';emblem=sub;wallet=true;cls='narrow welcome-pet'
    const favorite='<span class="favorite">'+i('heart')+i(animal.fav)+names[animal.fav]+'</span>'
    const hello=ib('greet','paw','和'+animal.name+'打招呼','greet')
    body='<div class="meet-room"><div id="model" class="meet"></div>'+favorite+hello+'</div>'
    if(sub==='unicorn'){
      body+='<div class="greeting">'+i('relic')+' '+s.kingdom.relics+' / '+unicornCost+'　精灵秘宝</div>'+
        '<p class="details">去精灵王国找女王兑换<br>一天一次，答对 3 题得 1 个秘宝<br>彩虹会召唤宝石哦！</p>'
      read='你好呀，小伙伴'
    }else{
      body+='<div class="greeting">带'+animal.name+'回家吗？</div>'+row(big('choose:'+sub,'coin',animal.price+'　带回家','gold'))
      read='我是'+animal.species+animal.name+'！花'+animal.price+'个金币，带我回家吗？'
    }
  }else if(page==='garden'){
    title='大菜园'
    const left=cropLeft(s), now=Date.now(), growing=s.plots.some(plot=>plot?.end>now)
    const watering=canSkill(s,'bunny')&&s.plots.some(plot=>plot?.end===0)
    const helper=watering?button('waterAll',i(a)+'一起浇水'+i('satiety')+'−20','pet-help water-all',p.name+'，给所有种子浇水'):''
    read=watering?'点一下伙伴，它会帮你给所有种子浇水哦。':'点蔬菜收获。选一块空地，种下种子，再给它浇水。'
    if(growing&&!watering)read=left?gardenTip:noCropQuiz
    body=grid(s.plots.map((plot,j)=>{
      if(!plot)return card('seed:'+j,'seed','空地','播种','bed bare')
      if(!plot.end)return card('water:'+j,plot.kind,names[plot.kind],i('water')+' 浇水','bed dry')
      if(plot.end>now){
        const time='<span data-clock="'+plot.end+'">'+growthTime(plot.end,now)+'</span>'
        return card('crop:'+j,plot.kind,names[plot.kind]+time,left?i('book')+'答题 −1小时':'生长中','bed growing')
      }
      const harvest=card('pick:'+j,plot.kind,names[plot.kind],'收获 ×2','bed ready',i('star'))
      return canSkill(s,'fox')?'<div class="fox-crop">'+harvest+button('harvest:'+j,i('fox')+'收 3 个'+i('satiety')+'−20','fox-bonus')+'</div>':harvest
    }).join(''),3,'farm')+'<div class="harvest-stock">'+inventory(crops)+helper+'</div>'+row(big('home','house','回家喂食')+'<div class="progress crop-count">'+i('book')+'菜园题 · 今天还剩 '+left+' / 5</div>')
  }else if(page==='seed'){
    title='种什么？';back='garden';emblem='seed'
    read='胡萝卜，草莓，玉米，你想种哪一个？'
    body=grid(crops.map(k=>card('plant:'+k,k,names[k],'种下')).join(''),3,'farm')
  }else if(page==='shop'){
    title='宠物商店';emblem='robot';wallet=true;cls='catalog'
    body=category('shop',[['food',a+'Can','罐头'],['play','ball','玩具'],['dress','bee','宠物服饰'],['equip','bag','伙伴装备']])
    const list={food:cans,play:toys,dress:gear.slice().sort((a,b)=>cost[a]-cost[b]),equip:Object.keys(equips)}[sub]
    read='欢迎光临！看看罐头、玩具、宠物服饰和伙伴装备吧！'
    body+='<div class="stock-list">'+(list||[]).map(k=>{
      const can=cans.includes(k),item=equips[k],got=!can&&bag(k)
      const pets=can?[k.slice(0,-3)]:item?[item.pet]:Object.keys(animals)
      const fit=pets.map(id=>i(id)).join('')
      const count=can&&bag(k)?'<small>×'+bag(k)+'</small>':''
      const price=got?done('已有'):coins(cost[k])
      const kind=can?animals[pets[0]].species:item?animals[item.pet].name+'专属'+equipSlots[item.slot]:'所有伙伴'
      const label=names[k]+'，'+kind+'，'+(got?'已拥有':cost[k]+'金币')
      return button('offer:'+k,i(k)+'<b>'+names[k]+count+'</b><span class="fits">'+fit+'</span>'+price,
        'stock-line'+(got?' owned':'')+(can&&pets[0]===a?' favorite-can':''),label,!!got)
    }).join('')+'</div>'
  }else if(page==='offer'){
    title=names[sub];emblem='robot';back='shop:'+(cans.includes(sub)?'food':Object.hasOwn(equips,sub)?'equip':toys.includes(sub)?'play':'dress');cls='narrow dish confirm-buy'
    read='要花'+cost[sub]+'个金币，买'+names[sub]+'吗？'
    const effect=toys.includes(sub)?i('mood')+'心情 +'+toyMood[sub]+'　'+i('star')+nameOf(s)+'经验 +'+toyXp[sub]:
      cans.includes(sub)?i('satiety')+'饱食 +'+foodFullness[sub]+'　'+i('mood')+'心情 +'+foodMood:''
    body='<div class="portrait">'+i(sub)+'</div><div class="greeting">要买'+names[sub]+'吗？</div>'+
      (effect?'<div class="offer-effect">'+effect+'</div>':'')+
      '<div class="cost-check"><span>价格 '+coins(cost[sub])+'</span><span>我有 '+coins(s.coins)+'</span></div>'+
      row(big(back,'back','取消','small')+big('buy:'+sub,'check','确认购买','gold'))
  }else if(page==='cabinet'){
    title='宝石柜';emblem='diamond';cls='cabinet';back='home'
    read='这是你的宝藏。点一点，听听它的名字吧！'
    const keys=Object.keys(treasureValues)
    const count=keys.reduce((n,k)=>n+bag(k),0)
    const worth=keys.reduce((n,k)=>n+bag(k)*treasureValues[k],0)
    const cards=keys.map(k=>{
      const value=treasureValues[k],qty=bag(k)
      const info='<span class="gem-count">× '+qty+'</span>'+i(k)+'<b>'+names[k]+'</b>'+
        '<span class="gem-value">每件 '+coins(value)+'</span>'
      return button('gem:'+k,info,'gem-card'+(qty?' owned':''),names[k]+' '+qty+' 件，每件 '+value+' 金币')
    }).join('')
    body='<div class="gem-summary"><span>'+i('starwing')+'收藏 '+count+' 件</span><span>总价值 '+coins(worth)+'</span></div>'+
      '<div class="gem-tray">'+cards+button('go:fountain',i('fountain')+'<b>去喷泉</b>','gem-route')+'</div>'
  }else if(page==='sell'){
    title=names[sub];emblem='diamond';cls='narrow dish';back='cabinet'
    read=[names[sub]+'。','要换成金币吗？']
    body='<div class="portrait">'+i(sub)+'</div><div class="greeting">卖出 1 件'+names[sub]+'吗？</div>'+
      '<div class="details">共有 '+bag(sub)+' 件　·　总价值 '+(bag(sub)*treasureValues[sub])+' 金币</div>'+
      row(big('cabinet','back','留着','small')+big('sell:'+sub,'coin','换 '+treasureValues[sub]+' 金币','gold'))
  }else if(page==='treasure'){
    title='找到宝藏啦';emblem='starwing';cls='narrow dish treasure'
    read=['找到宝藏啦！',names[sub]+'。']
    body='<div class="portrait">'+i(sub)+'</div><div class="greeting">'+names[sub]+' +1</div>'+
      '<div class="gem-earn">价值 '+coins(treasureValues[sub])+'</div><div class="details">已放进家里的宝石柜</div>'+
      row(big('exit','check','收好','gold')+big('home','house','回家','small'))
  }else if(page==='rewards'){
    title='每日奖励';emblem='coin';cls='earnings'
    read='每天来玩，做算术，玩小游戏，都能得到金币！'
    const caps=dailyCaps(s)
    const progress=[['house','登录',day.login,caps.login],['math','答题',day.math,caps.math],['duck','小游戏',day.games,caps.games],
      ['fountain','祈福',day.prayer,caps.prayer]]
    // A row is complete when it filled its own cap. Prayer can end the day at
    // 0 of 0 after a snack-only wish, which is "nothing left to earn" rather
    // than "earned everything", so a zero cap never counts as full.
    const full=(value,cap)=>cap>0&&value>=cap
    // Every entry point earns from one of two shared purses: the chest quiz and
    // fishing both draw the arithmetic allowance, the pool and clam digging both
    // draw the games allowance. A button turns blue once its own purse is empty,
    // so the colour always answers "can I still earn coins here today?".
    // "spent" is deliberately not called "full": on the progress rows above,
    // "full" means the row is complete, which is the opposite of a dry purse.
    const purse=source=>source==='math'?full(day.math,caps.math):full(day.games,caps.games)
    const tone=source=>'small '+(purse(source)?'spent':'gold')
    body='<div class="cash-total">'+i('coin')+day.total+' / '+(caps.login+caps.math+caps.games+caps.prayer)+'</div>'+
      progress.map(([ico,label,value,cap])=>
      '<div class="cash-line'+(full(value,cap)?' full':'')+'">'+i(ico)+'<b>'+label+'</b><span><em style="width:'+(cap>0?Math.min(100,value*100/cap):0)+'%"></em></span><strong>'+value+' / '+cap+'</strong></div>').join('')+
      '<p class="cash-note">宝箱和钓鱼共用答题额度，连连看、挖蛤蜊、折纸、对战和深海秘境共用每天 '+caps.games+' 枚小游戏金币。<br>祈福每天一次，可能给 20 枚金币或一份食材；卖宝藏和卖鱼的金币另算。</p>'+
      row(big('math','math','答题',tone('math'))+big('fishing','fish','钓鱼',tone('math'))+big('go:pool','duck','连连看',tone('games'))+
        big('go:beach','shovel','挖蛤蜊',tone('games'))+
        big('go:fountain',s.blessing.surprise?'starwing':'fountain',s.blessing.surprise?'找宝藏':s.blessing.date===today()?'已祈福':'祈福','small '+(s.blessing.date===today()?'spent':'gold')))
  }else if(page==='basket'){
    title='食材篮';cls='pantry'
    read='这是你的食材篮。点一点，听听它叫什么吧！'
    const cells=ingredients.map(k=>card('ingredient:'+k,k,names[k],'× '+bag(k),
      'catch-'+k+(bag(k)?' stocked':' unseen'),i('speak'))).join('')
    const catches=seaMenu.map(a=>card('ingredient:'+a.id,a.id,a.name,'× '+bag(a.id)+'　'+coins(a.price),
      bag(a.id)?'stocked':'unseen',i('speak'))).join('')
    body=grid(cells,3,'pantry-items')+'<p class="stash-note">浅海收获 · 白天可卖给戴夫</p>'+grid(catches,4,'pantry-items dive-pantry')+'<p class="stash-note">小岛收藏</p>'+inventory(resources.filter(k=>k!=='leaf'||bag(k)))+
      row(big('kitchen','kitchen','去做饭','small')+big('dig','shovel',sub==='dig'?'接着挖':'去挖蛤蜊','gold small'))
  }else if(page==='kitchen'){
    title='小厨房';back='home';cls='kitchen-panel'
    read=s.cooking?cookingLine:'选一道菜，做给小伙伴吃吧！'
    const dishes=meals.map(id=>{
      const items=Object.entries(recipes[id])
      const ready=items.every(([k,n])=>bag(k)>=n)
      const needs=items.map(([k,n])=>'<span class="'+(bag(k)<n?'missing':'')+'">'+i(k)+'</span>').join('')
      return card('dish:'+id,id,names[id],needs,ready?'selected':'',ready?i('check'):'')
    })
    const marine=dishes.splice(meals.findIndex(id=>seaDish[id]))
    dishes.push(card('basket:kitchen','basket','食材篮','看一看'))
    const seaBlock='<p class="stash-note">浅海食谱</p>'+grid(marine.join(''),4,'dishes')
    const simple=grid(dishes.join(''),4,'dishes')
    body=(s.cooking?cookingBar(s.cooking):'')+(seaMenu.some(a=>bag(a.id))?seaBlock+'<p class="stash-note">小岛食谱</p>'+simple:simple+seaBlock)+row(big('garden','garden','收菜','small')+big('go:beach','shovel','去沙滩','small gold'))
  }else if(page==='dish'){
    const items=Object.entries(recipes[sub])
    title=names[sub];emblem='kitchen';back='kitchen';cls='narrow dish'
    const lacks=items.filter(([k,n])=>bag(k)<n)
    const sea=lacks.some(([k])=>seaLife[k])
    const beach=sea||lacks.some(([k])=>ingredients.includes(k))
    const action=lacks.length?beach?big('go:beach','shovel','去沙滩','gold'):big('garden','garden','去收菜','gold'):big('make:'+sub,'kitchen','开始做','gold')
    const details=items.map(([k,n])=>'<span class="'+(bag(k)<n?'missing':'')+'">'+i(k)+names[k]+'<small>'+bag(k)+' / '+n+'</small></span>').join('')
    body='<div class="portrait">'+i(sub)+'</div><div class="recipe-line">'+details+'</div>'+
      (s.cooking?cookingBar(s.cooking)+row(big('kitchen','back','回厨房')):'<div class="cook-estimate">需要 '+cookSeconds[sub]+' 秒</div>'+row(action))
    if(seaDish[sub])body='<div class="details">'+rarity[seaDish[sub].tier]+' · 饱食 +'+foodFullness[sub]+(sea?' · 白天找戴夫潜水':'')+'</div>'+body
    read=[title+'。',s.cooking?cookingLine:lacks.length?sea?diveLine.find:beach?'去沙滩，挖点食材吧！':'去菜园，摘点果子和蔬菜吧！':'食材齐啦，点锅做饭吧！']
  }else if(page==='cooking'){
    title='正在做饭';emblem='kitchen';back='kitchen';cls='narrow pot-panel'
    read='开始做饭啦！你可以先出去玩，做好了会帮你收好。'
    body='<div class="pot-art">'+i('kitchen')+'<b></b><b></b><b></b></div>'+cookingBar(s.cooking)+
      '<div class="details">做好后，自动放进喂食栏</div>'+row(big('home','house','回客厅','small')+big('outside','outside','出门玩','gold'))
  }else if(page==='meal'){
    title=names[sub];emblem='check';back='kitchen';cls='narrow dish'
    read='饭做好啦！点一点，喂给伙伴吧！'
    body='<div class="portrait fresh">'+i(sub)+'</div><div class="greeting">做好啦！</div>'+
      row(big('kitchen','basket','先收好','small')+big('feed:'+sub,a,'喂给'+p.name,'small gold'))
  }else if(page==='gift'){
    title='小岛信箱';emblem='gift';cls='narrow'
    const has=s.today===today()
    read=has?'明天还有礼物。':'给你准备了一份小礼物，打开看看吧。'
    body='<div class="portrait">'+i(has?'check':'gift')+'</div><div class="greeting">'+(has?'明天再来哟':'今天的礼物')+'</div>'+row(has?big('exit','check','好呀'):big('claim','gift','拆开','gold'))
  }else if(page==='wordbook'){
    // The word book is the visible half of touch-to-hear: every thing the child
    // has named, in the order the lexicon groups them, with the count so far.
    // Tapping a card says the word again rather than opening a lesson.
    const book=readBook(s),found=allWords(book),total=progress(book)
    title='我的单词本';emblem='book';cls='wordbook'
    const empty=!found.length
    read=empty?'点一点岛上的东西，听到的词就会收到这里来。':'你已经认识 '+total.known+' 个词啦。点一个，再听一遍。'
    // The card says the same name the island says when the thing is tapped, and
    // carries the study spelling as a small trailing badge. Putting the English
    // on top and glossing it below inverted the design: the sound leads, the
    // spelling follows, and the child reads the word they already know.
    const cells=found.map(id=>card('word:'+id,id,label(id,locale),'','word-card',study===locale?'':label(id,study))).join('')
    body=(empty?'<div class="wordbook-empty">'+i('book')+'<b>还没有单词</b><span>去岛上点一点吧</span></div>':
      '<div class="wordbook-total">'+i('book')+'<b>'+total.known+'</b><span>/ '+total.total+'</span></div>'+
      grid(cells,3,'word-grid'))+
      row(big('exit','close','合上','small')+(found.length?big('sayAll','speak','全部听一遍','gold small'):''))
  }else if(page==='settings'){
    title='小岛设置';cls='options'
    const time=islandTime(Date.now(),s.morningAt)
    read='这里可以打开或关闭声音，还可以切换节日主题。题目难度和每日奖励由家长后台设置。'
    const toggle=(key,label,val)=>button(key,label+'<span class="switch '+(val?'on':'')+'"></span>','toggle')
    // The study language is the one setting that changes what a tap is named
    // in, so it sits with the sound switches rather than in the parent panel.
    // The label says what the choice is, not what it does: "点东西时读" was a
    // verb, so the row read as an on/off switch and the two language buttons
    // under it looked like a second, conflicting way to turn reading on.
    const learn=studyChoices.map(c=>button('learn:'+c.id,c.label+(c.id===study?'<span class="switch on"></span>':'<span class="switch"></span>'),'toggle')).join('')
    // The island's own language is a separate choice from the one a tap is
    // named in, so a family can read the whole island in English while the word
    // book still teaches Chinese, or the other way round.
    const tongue=localeChoices.map(c=>button('lang:'+c.id,c.label+(c.id===locale?'<span class="switch on"></span>':'<span class="switch"></span>'),'toggle')).join('')
    // The festival theme is a look-only choice: it swaps the island's dressing
    // and never touches progress, so it sits beside the language rows.
    const themePick=THEMES.map(k=>button('theme:'+k,i(k==='christmas'?'snow':'outside')+themeNames[k],'mode '+(s.theme===k?'chosen':''),'',false,'aria-pressed="'+(s.theme===k)+'"')).join('')
    body='<div class="island-manage">'+button('customize',i('player')+'我的形象')+button('parents',i('lock')+'家长后台')+'</div>'+
    '<div class="day-state">'+i(time.night?'star':'outside')+(time.night?'夜晚':'白天')+'　'+time.changeAt+(time.night?' 天亮':' 天黑')+'</div><p class="rules">宝箱和钓鱼共用，今天还可领 '+day.left+' 次。<br>每天登录和小游戏各 '+day.maximum+' 金币，答题按每天 '+day.limit+' 题分完 '+day.maximum+' 金币，祈福每天一次可能给 20 金币。卖宝藏和卖鱼的金币另算。</p><div class="modes">'+toggle('audio','声音和朗读',s.sound)+toggle('music','背景音乐',s.music)+'</div>'+
    '<div class="modes"><span class="mode-label">点东西时读哪种语言</span>'+learn+'</div>'+
    '<div class="modes"><span class="mode-label">小岛说什么语言</span>'+tongue+'</div>'+
    '<p class="rules">点东西时读：点岛上的地标、菜篮子里的食材、宝石柜里的宝藏、单词本里的词，会先读这个语言，再读小岛的语言（两种一样时只读一遍）。地标只在第一次点的时候读，之后保持安静。</p>'+
    '<p class="rules">小岛说什么语言：面板说明、提示、题目，以及收菜、喂食、挖沙这类操作提示都用这个语言。两者可以不同，比如岛上说中文，点东西时读英文。</p>'+
    '<p class="rules">朗读需要设备上有对应语言的语音；如果没有，游戏会安静进行，其他声音不受影响。</p>'+
    '<h3>节日主题</h3><div class="modes themes">'+themePick+'</div><p class="rules">圣诞主题会给小岛和房间换上冬日装扮，随时可以换回来。</p>'+
    '<div class="details">完成 <b>'+s.total+'</b> 题　·　一次答对 <b>'+s.first+'</b> 题　·　收菜 <b>'+s.harvests+'</b> 次</div>'+
    row(big('recent','star','练习记录','small')+big('guide','map','怎么玩','small gold'))+
    '<div class="save">'+button('backup','导出进度')+button('restore','导入进度')+'</div>'
  }else if(page==='recent'){
    title='练习记录';emblem='star';back='settings'
    read='最近完成的十道题。'
    body='<div class="record">'+(s.recent.length?s.recent.map(k=>'<div><b>'+k.a+' '+(k.op==='+'?'+':'−')+' '+k.b+' = '+k.answer+'</b><span>'+i(k.ok?'star':'heart')+(k.ok?'一次答对':k.miss?'小鱼游走了':'再试成功')+'</span></div>').join(''):'还没有答题记录')+'</div>'+row(big('math','math','去答题','gold'))
  }else if(page==='restore'){
    title='导入进度';emblem='bag';back='settings';cls='narrow'
    read='替换当前游戏进度吗？导入以后，现在的进度就没有啦。'
    body='<div class="portrait">'+i('bag')+'</div><div class="greeting">替换进度、任务和星光余额？</div><div class="details">'+sub+'</div>'+row(big('confirm','check','确认导入')+big('settings','back','取消','gold'))
  }else if(page==='guide'){
    title='怎么玩';emblem='map';back='settings'
    const tips=[['math','点宝箱答题，每天前 '+s.limit+' 题有奖'],['garden','浇水后 2 小时成熟，点一块地答题，答对提前 1 小时，每天 5 题'],['home','点小屋门回家，喂食、换装'],['home','点一下摸摸伙伴，连点两下挑玩具','ball'],['home','饱食低于 40 会饿，低于 10 留在家','satiety'],['home','心情 7 天慢慢降到 0。心情为 0 会在家休息。喂食或陪玩就能恢复','mood'],['home','夜里点床，睡一觉就天亮啦','moon'],['shop','点店门进店，找机器人买东西'],['go:woods','点森林里的绿门，去树屋图书馆'],['go:woods','摇一摇橙色树，每天能捡 3 根木头','wood'],['go:garden','菜园旁的大苹果，每天能摘 3 个'],['kitchen','收菜、挖海鲜，进小屋做饭']]
    tips.push(['go:woods','森林每天采蘑菇 2 轮，过 6 关得 1 张券，攒 10 张白天找绿树叶换邀请函','elf'],['go:cove','找美人鱼，去海底解谜','mermaid'],['fishing','点鱼竿钓鱼，每天 '+fishingLimit+' 次'],['go:shipyard','船坞找海盗爷爷，看看海盗船','ship'],['go:pool','泳池连连看 30 关，每天免费提示 1 次'],['go:beach','找冒泡的小沙坑，挖 5～8 下，每天 '+clamRounds+' 轮'],['go:fountain','点女神像祈福，有机会跟星光蝶寻宝'],['go:paper','点纸艺工坊的门，先折一下再答对题目，折好的伙伴会跟着你散步','paper'],['go:paper','摘果、钓鱼、探险都可能找到卡纸和贴纸，也能用金币补买','sticker'],['brawlDex','在野外散步时小概率遇到野生小动物，走近点它头上的 PK。它抬爪子的时候赶紧答对，就能抢先出手。答错或来不及就被它打一下。每天前 5 场胜利有机会得到奖励，输了不丢东西','paw'])
    tips.push(['go:deep','达到 30 级并解开一个海底谜题，就能去海沟听故事、答题，收集深海图鉴','whale'],
      ['go:balloon','在地图上找到热气球，花 12 枚金币买票，绕岛飞一圈','hotair'],
      ['go:fountain','在喷泉附近找小丑，选一个喜欢的气球放飞','balloon'])
    tips.push(['go:beach','白天找戴夫，听英语得氧气瓶。潜水一次 5 分钟，最多带回 5 只，可以卖掉或给伙伴做饭。','goggles'])
    read='点门才能进屋哦。点宝箱答题，点地图去探险吧！'
    body='<div class="guide">'+tips.map(([k,t,ico])=>'<div class="guide-tip">'+i(ico||({fishing:'fish','go:woods':'book','go:garden':'apple','go:pool':'duck','go:beach':'shovel','go:fountain':'fountain'}[k]||k))+'<span>'+t+'</span></div>').join('')+'</div>'
  }
  const titlebar=(back?ib(back,'back','返回'):'')+'<h2>'+i(emblem)+title+'</h2><div class="tools">'+(wallet?button('math',coins(s.coins),'balance',day.left?'去答题赚金币':'去练习'):'')+ib('say','speak','读给我听','listen')+ib('exit','close','关闭','close')+'</div>'
  return {html:'<section role="dialog" aria-modal="true" aria-label="'+title+'" class="panel '+cls+'"><header>'+titlebar+'</header><div class="content">'+body+'</div></section>',read}
}

export function fishing(q,s){
  const math='<b>'+q.a+' '+(q.op==='+'?'+':'−')+' '+q.b+' = '+(q.done?q.answer:'?')+'</b>'
  const bar='<div class="route catch-sum">'+i('fish')+math+ib('say','speak','再听一遍')+ib('exit','close','回小岛')+'</div>'
  const day=dailyStatus(s)
  const left=fishingLeft(s)
  const daily='<div class="fish-daily">'+i('fish')+'还剩 '+left+' / '+fishingLimit+'<span>'+dailyText(day,q)+'</span></div>'
  const reward=q.reward?.miss?'小鱼游走啦':qty('fish','+1')+(q.reward?.rewarded?coins('+'+q.reward.coins)+(q.reward.bonus?qty('yarn','+1'):''):'')
  const actions=q.done?'<div class="catch-result">'+reward+(left?big('next','fish','再钓一次','small gold'):big('exit','outside','回小岛','small gold'))+'</div>':
    q.options.map((n,k)=>button('answer:'+n,'<span>'+n+'</span>','swimmer fish-'+k+(n===q.hint?' ruled-out':q.tried.includes(n)?' miss':''),'小鱼 '+n,q.tried.includes(n)||n===q.hint)).join('')
  const read=q.done?(q.reward.miss?'哎呀，小鱼游走啦！':'答对啦！得到一条小鱼。'):'找一找，哪条小鱼是答案？'+readQuestion(q,locale)
  return {read,html:bar+daily+actions+petHint(s,q)}
}
