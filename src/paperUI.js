import './paper.css'
import {i,ib,button,big} from './views.js'
import {readQuestion} from './math.js'
import {partnerOrder,partners,materialNames,materialPrice,dropLimit,dayKey} from './paper.js'
import {roomTilt} from './indoorWalk.js'

const sin=Math.sin(roomTilt),cos=Math.cos(roomTilt)
const anchor=(x,y,z,w,h)=>{
  const cx=x,cy=z*sin-(y-1.55)*cos
  return 'style="--x:'+cx+';--y:'+cy+';--w:'+w+';--h:'+h+'"'
}
const price=n=>'<span class="price">'+i('coin')+n+'</span>'
const bagOf=(s,k)=>s.bag[k]||0
const dropsToday=s=>{
  const d=s.paper.daily
  return d&&d.date===dayKey()?d.drops:0
}
// Hotspots are anchored over the workshop furniture built in paperWorkshop.js.
const spots={
  table:[-6.72,1.0,0.78,1.9,1.45],
  friends:[6.9,1.5,0.40,1.9,2.0],
  shop:[6.45,0.78,3.12,1.6,1.25]
}

export function paperView(s){
  const zone=(key,act,ico,text,label)=>{
    const [x,y,z,rx,ry]=spots[key]
    return '<div class="at-home paper-zone" '+anchor(x,y,z,rx*2,ry*2)+'>'+
      button(act,'<span>'+i(ico)+text+'</span>','paper-spot paper-'+key,label)+'</div>'
  }
  return '<div class="home-world">'+
    zone('table','paperShelf','paper','图纸桌','图纸桌，选图纸开始折纸')+
    zone('friends','paperFriends','paw','伙伴架','伙伴架，看看折好的纸艺伙伴')+
    zone('shop','paperShop','sticker','材料篮','材料篮，补买卡纸和贴纸')+
    '</div>'+
    '<div class="home-sign">'+i('paper')+'<b>纸艺工坊</b><span>'+i('paper')+bagOf(s,'paper')+i('sticker')+bagOf(s,'sticker')+'</span></div>'+
    '<div class="home-exit">'+big('outside','outside','出门','small')+'</div>'+
    '<div class="home-nav">'+big('paperShelf','paper','图纸桌','gold small')+big('paperFriends','paw','伙伴架','small')+big('paperShop','sticker','材料篮','small')+'</div>'
}

function frame(s,{title,emblem,cls='',back='exit',body}){
  const tools='<div class="tools">'+
    button('math','<span class="price">'+i('coin')+s.coins+'</span>','balance','金币 '+s.coins+'，去答题')+
    ib('say','speak','读给我听','listen')+ib('exit','close','关闭','close')+'</div>'
  return '<section role="dialog" aria-modal="true" aria-label="'+title+'" class="panel paper-panel '+cls+'">'+
    '<header>'+(back?ib(back,'back','返回'):'')+'<h2>'+i(emblem)+title+'</h2>'+tools+'</header>'+
    '<div class="content">'+body+'</div></section>'
}

function stockBar(s){
  return '<div class="paper-stock">'+
    '<span class="paper-count">'+i('paper')+'卡纸 <b>'+bagOf(s,'paper')+'</b></span>'+
    '<span class="paper-count">'+i('sticker')+'贴纸 <b>'+bagOf(s,'sticker')+'</b></span>'+
    '<span class="paper-daily">'+i('star')+'今天已找到 '+dropsToday(s)+' / '+dropLimit+'</span></div>'
}

const need=(s,cost)=>['paper','sticker'].map(k=>
  '<span class="need-item'+(bagOf(s,k)<cost[k]?' lack':'')+'">'+i(k)+'×'+cost[k]+'</span>').join('')

function blueprint(s,id){
  const p=partners[id]
  const folded=s.paper.folded.includes(id),active=s.paper.active===id
  const step=s.paper.progress[id],doing=Number.isInteger(step)
  const open=s.paper.unlocked.includes(id)
  const lack=['paper','sticker'].some(k=>bagOf(s,k)<p.cost[k])
  let act='paperStart:'+id,cls='paper-blueprint',line='',tag='',label=''
  if(folded){
    act='paperFollow:'+id;cls+=' folded'+(active?' following':'')
    line='<span class="paper-line">'+i('check')+'折好啦</span>'
    tag=active?'跟着你':'带它散步'
    label=p.name+'，已经折好啦，'+(active?'正在跟着你':'点一下带它去散步')
  }else if(doing){
    act='paperContinue:'+id;cls+=' doing'
    line='<span class="paper-line">'+i('scissors')+'第 '+(step+1)+' / '+p.steps+' 折</span>'
    tag='继续折'
    label=p.name+'，折到第 '+(step+1)+' 折，共 '+p.steps+' 折，点一下继续'
  }else if(open){
    cls+=' ready'+(lack?' short':'')
    line='<span class="paper-line">'+need(s,p.cost)+'</span>'
    tag=lack?'还差材料':'开始折'
    label=p.name+'，需要卡纸 '+p.cost.paper+' 张、贴纸 '+p.cost.sticker+' 张，'+(lack?'材料还不够':'点一下开始折')
  }else{
    act='paperUnlock:'+id;cls+=' locked'
    const short=s.coins<p.unlockCost
    line='<span class="paper-line">'+price(p.unlockCost)+'</span>'
    tag=short?'还差 '+(p.unlockCost-s.coins)+' 金币':'点一下解锁'
    label=p.name+'，还没解锁，需要 '+p.unlockCost+' 金币，'+(short?'金币还不够':'点一下解锁')
  }
  return button(act,
    '<span class="paper-art">'+i(id)+'</span>'+
    '<strong>'+p.name+'</strong>'+
    line+
    '<span class="paper-tag">'+tag+'</span>',
    cls,label)
}

function shelf(s){
  const body=stockBar(s)+
    '<div class="paper-blueprints">'+partnerOrder.map(id=>blueprint(s,id)).join('')+'</div>'+
    '<p class="details paper-tip">'+i('scissors')+'先折一下，答对弹出的题目，就能折好一下！折好的伙伴会跟着你散步。</p>'+
    '<div class="row">'+big('paperFriends','paw','伙伴架','small')+big('paperShop','sticker','材料篮','small gold')+'</div>'
  return {
    html:frame(s,{title:'图纸桌',emblem:'paper',cls:'paper-shelf',body}),
    read:'选一张图纸，开始折纸吧！先折一下，答对弹出的题目，就能折好一下。'
  }
}

function fold(s,id,q,anim,phase='ready'){
  const p=partners[id]
  if(!p)return shelf(s)
  const folded=s.paper.folded.includes(id),active=s.paper.active===id
  const step=s.paper.progress[id]
  if(folded){
    const next=partnerOrder[partnerOrder.indexOf(id)+1]
    const nextLine=next?'<p class="details paper-next">'+i(next)+(s.paper.unlocked.includes(next)?
      '下一张图纸 '+partners[next].name+' 可以折啦！':'下一张图纸：'+partners[next].name)+'</p>':''
    const body='<div class="paper-done">'+
      '<div class="paper-done-art">'+i(id)+'</div>'+
      '<div class="greeting">'+p.name+'折好啦！</div>'+
      '<div class="paper-reward"><span>'+i('check')+'已加入伙伴架</span></div>'+
      nextLine+'</div>'+
      '<div class="row">'+big('paperFollow:'+id,'paw',active?'它正跟着你':'带它去散步','gold')+big('paperShelf','paper','回图纸桌','small')+'</div>'
    return {
      html:frame(s,{title:p.name,emblem:id,cls:'paper-fold',back:'paperShelf',body}),
      read:p.name+'折好啦！'+(active?'它正跟着你散步呢。':'点带它去散步，它就会跟着你哦。')
    }
  }
  if(!Number.isInteger(step)){
    const lack=['paper','sticker'].some(k=>bagOf(s,k)<p.cost[k])
    const body='<div class="paper-done"><div class="paper-done-art">'+i(id)+'</div>'+
      '<div class="greeting">'+p.name+'</div><div class="paper-recipe">'+need(s,p.cost)+'</div></div>'+
      '<div class="row">'+big('paperStart:'+id,'scissors',lack?'材料还不够':'开始折','gold')+'</div>'
    return {
      html:frame(s,{title:p.name,emblem:id,cls:'paper-fold',back:'paperShelf',body}),
      read:'需要卡纸 '+p.cost.paper+' 张，贴纸 '+p.cost.sticker+' 张。'
    }
  }
  const total=p.steps,pct=step/total,quiz=phase==='quiz'&&q
  const layers=Array.from({length:total},(_,j)=>{
    const state=j<step?'done':j===step?'now':'todo'
    return '<span class="fold-layer '+state+(j===anim?' fold-in':'')+(j===step&&quiz?' lifted':'')+'" style="--j:'+j+'"></span>'
  }).join('')
  const progress='<div class="paper-progress">'+Array.from({length:total},(_,j)=>
    '<span class="'+(j<step?'done':j===step?'now':'')+'"></span>').join('')+
    '<b>第 '+(step+1)+' / '+total+' 折</b></div>'
  let prompt=''
  if(quiz){
    const tried=q.tried||[]
    prompt='<div class="paper-question">'+
      '<div class="sum"><b>'+q.a+'</b><span>'+(q.op==='+'?'+':'−')+'</span><b>'+q.b+'</b><span>=</span><b class="result">'+(q.done?q.answer:'?')+'</b></div>'+
      '<div id="quiz-feedback" class="prompt" aria-live="polite">'+(q.done?'答对啦！':tried.length?'再试一次':'答对题目，就能折好这一下！')+'</div>'+
      '<div class="answers">'+q.options.map(n=>button('paperAnswer:'+n,n,'num '+(tried.includes(n)?'oops':''),'选 '+n,tried.includes(n)||q.done)).join('')+'</div>'+
      '</div>'
  }else{
    prompt='<div class="paper-ready">'+
      '<p class="paper-fold-hint">'+i('scissors')+'先折一下，折到一半会弹出小题目哦！</p>'+
      big('paperFoldNow','paper','折一下','gold paper-fold-now')+'</div>'
  }
  const stageCls='paper-stage'+(quiz?' armed':'')+(anim>=0?' grow':'')
  const body='<div class="paper-fold-body">'+
    '<div class="'+stageCls+'" aria-hidden="true" style="--n:'+total+';--mid:'+((total-1)/2)+'">'+layers+
    '<div class="paper-stage-art" style="--art-opacity:'+(.5+.5*pct).toFixed(2)+';--art-scale:'+(.84+.16*pct).toFixed(2)+'">'+i(id)+'</div>'+
    (quiz?'<span class="paper-lift-tag">折到一半啦！</span>':'')+'</div>'+
    progress+prompt+'</div>'+
    '<div class="row paper-fold-row">'+big('paperShelf','back','先收好','small')+'</div>'
  const base='第 '+(step+1)+' 折，共 '+total+' 折。'
  const read=quiz
    ?'折到一半啦！'+readQuestion(q)+'答对题目，就能折好这一下。'
    :base+'点“折一下”，看看会弹出什么小题目吧！'
  return {
    html:frame(s,{title:p.name,emblem:id,cls:'paper-fold',back:'paperShelf',body}),
    read
  }
}

function friends(s){
  const folded=s.paper.folded
  const cards=partnerOrder.map(id=>{
    const p=partners[id],made=folded.includes(id),active=s.paper.active===id
    if(made){
      return button(active?'paperRest':'paperFollow:'+id,
        '<span class="paper-art">'+i(id)+'</span><strong>'+p.name+'</strong>'+
        '<span class="paper-tag">'+i(active?'check':'paw')+(active?'跟着你':'带它散步')+'</span>',
        'paper-friend folded'+(active?' following':''),
        active?p.name+'正在跟着你，点一下让它留在工坊休息':p.name+'，点一下带它去散步')
    }
    const open=s.paper.unlocked.includes(id),step=s.paper.progress[id]
    const state=Number.isInteger(step)?'第 '+(step+1)+' / '+p.steps+' 折':open?'还没折好':'还没解锁'
    return button('paperShelf',
      '<span class="paper-art">'+i(id)+'</span><strong>'+p.name+'</strong>'+
      '<span class="paper-tag">'+i(open&&!Number.isInteger(step)?'paper':'lock')+state+'</span>',
      'paper-friend idle',p.name+'，'+state+'，点一下去图纸桌')
  }).join('')
  const tip=folded.length
    ?'<p class="details paper-tip">'+i('paw')+'小宠物和纸艺伙伴会一左一右陪着你。点“跟着你”的伙伴，可以让它留下休息。</p>'
    :'<p class="details paper-tip">'+i('paper')+'还没有折好的伙伴，去图纸桌折一只吧！</p>'
  const body=stockBar(s)+'<div class="paper-friends-grid">'+cards+'</div>'+tip+
    '<div class="row">'+big('paperShelf','paper','图纸桌','gold small')+big('paperShop','sticker','材料篮','small')+'</div>'
  return {
    html:frame(s,{title:'伙伴架',emblem:'paw',cls:'paper-friends-panel',body}),
    read:'折好的纸艺伙伴，会跟着你在小岛上散步。点一只，带它出门吧！'
  }
}

function shop(s){
  const hints={
    paper:'探索小岛时（摘果子、钓鱼、探险等）都可能找到卡纸。',
    sticker:'探索小岛时（挖贝壳、消消乐、探险等）也可能找到贴纸。'
  }
  const cards=['paper','sticker'].map(item=>{
    const cost=materialPrice[item],short=s.coins<cost
    return '<div class="paper-buy-card">'+
      '<span class="paper-buy-art">'+i(item)+'</span>'+
      '<strong>'+materialNames[item]+'</strong>'+
      '<span class="paper-have">背包里有 <b>'+bagOf(s,item)+'</b> 张</span>'+
      '<span class="paper-hint">'+hints[item]+'</span>'+
      button('paperBuy:'+item,price(cost)+'<span>买一张</span>','big gold small paper-buy'+(short?' short':''),
        '花 '+cost+' 金币买一张'+materialNames[item]+(short?'，金币还不够':''))+
      '</div>'
  }).join('')
  const body=stockBar(s)+'<div class="paper-buy-grid">'+cards+'</div>'+
    '<p class="details paper-tip">'+i('star')+'每天探索小岛，最多能找到 '+dropLimit+' 份材料。买来的材料另算。</p>'+
    '<div class="row">'+big('paperShelf','paper','去图纸桌','gold small')+big('paperFriends','paw','伙伴架','small')+'</div>'
  return {
    html:frame(s,{title:'材料篮',emblem:'sticker',cls:'paper-shop-panel',body}),
    read:'探索小岛时，有机会找到卡纸和贴纸。也可以用金币补买哦！'
  }
}

export function paperPanel(s,page,sub,q,anim=-1,phase='ready'){
  if(page==='paperFold')return fold(s,sub,q,anim,phase)
  if(page==='paperFriends')return friends(s)
  if(page==='paperShop')return shop(s)
  return shelf(s)
}
