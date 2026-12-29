import {i,ib,button,big} from './views.js'
import {askFirst} from './confirm.js'
import {hush,play,say,configureAudio} from './sound.js'
import {canGoOut,addXp} from './game.js'
import {awardWord,issueGear,rarity,seaLife,seaMenu,sellCatch,waterEntry} from './diving.js'
import {diveLine as line} from './diveLines.js'
import {diveQuestion,choiceCaption} from './diveWords.js'
import {explore} from './divePlay.js'
import {locale} from './locale.js'

const coin=n=>'<span class="dv-coin">'+i('coin')+n+'</span>'
const tank=n=>'<span class="dv-coin">'+i('oxygen')+'× '+n+'</span>'
const nav=(id,icon,text,sub,cls='')=>button(id,i(icon)+'<span>'+text+'<small>'+sub+'</small></span>','dv-choice '+cls)
export function diveVisit({host,world,s,askBox,save,commit,burst,close,night,message}){
  let tab='',q=null,voice='',timer,sea=null,closed=false,busy=false
  const d=s.diving
  function panel(name,title,html,read,listen=true){
    clearTimeout(timer);hush();busy=false;tab=name;voice=read
    host.innerHTML='<div class="dv-back dv-'+name+'"><section role="dialog" class="dv-sheet"><header>'+
      (name==='market'||name==='words'?ib('dHome','back','返回'):'')+
      '<h2>'+i('diveGuide')+title+'</h2>'+(listen?ib('dSpeak','speak','再听一次'):'')+ib('exit','close','关闭')+'</header>'+
      '<div class="dv-content">'+html+'</div></section></div>'
    if(read)say(read)
  }
  function lobby(quiet=false){
    if(closed||night()){close();return}
    world.setOutfitting(true);world.suit(d.gear)
    const total=seaMenu.reduce((sum,a)=>sum+(s.bag[a.id]||0),0)
    const start=d.tanks>0
    panel('lobby','潜水员戴夫',d.gear?
      '<div class="dv-wallet">'+tank(d.tanks)+coin(s.coins)+'</div>'+
      nav('dSwim','goggles','浅海潜水',start?'5 分钟 · 最多 5 只':'先来领氧气吧',start?'dv-gold':'dv-empty')+
      nav('dQuiz','oxygen','听英语，选图片','答对 3 题换 1 瓶　'+d.hits+' / 3',start?'':'dv-gold')+
      nav('dShop','basket','卖给戴夫','我的收获　'+total+' 只'):
      '<div class="dv-gift">'+i('goggles')+' ＋ '+i('oxygen')+'</div><p>来一起潜水吧！</p>'+big('dEquip','gift','领装备','gold'),
      quiet?'':!d.gear?line.hello:start?line.ready:line.more)
    if(quiet)voice=start?line.ready:line.more
  }
  function market(quiet=false){
    const cards=seaMenu.map(a=>{
      const n=s.bag[a.id]||0
      return button('dSell:'+a.id,'<span>×'+n+'</span>'+i(a.id)+'<b>'+a.name+'</b><small>'+rarity[a.tier]+'</small>'+coin(a.price),
        'dv-item tier-'+a.tier,'出售一只'+a.name+'，'+a.price+'金币',!n)
    }).join('')
    panel('market','海鲜小铺','<div class="dv-wallet"><b>每次卖 1 只</b>'+coin(s.coins)+'</div>'+
      '<div class="dv-goods">'+cards+'</div><p>卖鱼收入不占每天 150 枚金币的额度</p>',quiet?'':line.sell)
    voice=line.sell
  }
  function words(){
    q=diveQuestion(d.word)
    // The three pictures are the answer sheet, so the caption decides whether
    // the round is a listening test; see choiceCaption for why English keeps the
    // picture bare.
    const cards=q.choices.map((a,j)=>button('dPick:'+j,'<span>'+a.icon+'</span>'+choiceCaption(a,locale),'dv-card'+(locale==='en'?' dv-pic':''),'','')).join('')
    panel('words','听英语，选图片','<div class="dv-wallet"><b>单词 '+(d.word+1)+' / 150</b><div class="dv-dots">'+
      [0,1,2].map(j=>'<span class="'+(j<d.hits?'on':'')+'">'+i('star')+'</span>').join('')+i('oxygen')+'</div></div>'+
      button('dSpeak',i('speak')+q.word,'dv-word','朗读 '+q.word)+
      '<div class="dv-cards">'+cards+'</div><p role="status">再答对 '+(3-d.hits)+' 题，领 1 瓶氧气</p>',q.word,false)
  }
  function answer(index){
    if(busy||!q?.choices[index]||tab!=='words')return
    const item=host.querySelector('[data-act="dPick:'+index+'"]')
    if(item.disabled)return
    item.disabled=true
    if(q.choices[index].word!==q.word){
      play('retry');say(q.word);host.querySelector('p').textContent='再听听看';return
    }
    if(!awardWord(s,d.word))return
    if(d.hits)save()
    busy=true
    item.classList.add('right');play('correct')
    host.querySelectorAll('.dv-dots span')[d.hits?d.hits-1:2].classList.add('on')
    if(!d.hits){
      addXp(s,5);commit()
      say(line.tank);burst('star',9)
      host.querySelector('p').innerHTML='得到 1 瓶氧气！'
      timer=setTimeout(()=>{if(!closed)lobby(true)},1850)
    }else{
      host.querySelector('p').textContent=q.word+' · '+q.zh+' ✓'
      timer=setTimeout(()=>{if(!closed)words()},950)
    }
  }
  function checkOut(id){
    if(!Object.hasOwn(seaLife,id)||!(s.bag[id]>0))return
    const a=seaLife[id]
    askFirst(askBox,[id,'卖出 1 只'+a.name+'，得 '+a.price+' 金币？',line.sale,'卖出'],()=>{
      if(closed||night()||tab!=='market')return
      const paid=sellCatch(s,id)
      if(!paid)return
      commit();market(true);play('collect');burst('coin',6)
      message('金币 +'+paid,'coin',1450,line.sold)
    })
  }
  function summary(reason,haul){
    sea=null;world.setDive(null);world.setOutfitting(false);world.suit(false)
    const full=reason==='full',rest=night()
    const header=full?'鱼篓装满啦':reason==='empty'?'氧气用完啦':'安全上岸'
    const list=haul.map(id=>'<span>'+i(id)+seaLife[id].name+'</span>').join('')
    const total=haul.reduce((n,id)=>n+seaLife[id].price,0)
    panel('result',header,'<div class="dv-wallet"><b>收获 '+haul.length+' / 5</b>'+tank(d.tanks)+'</div>'+
      '<div class="dv-haul">'+(list||i('goggles'))+'</div><p>'+ (haul.length?'已放入食材篮　共值 '+coin(total):'下次再来探索吧！')+'</p>'+
      '<div class="row">'+big('exit','back','回沙滩','small')+(rest?'':haul.length?big('dShop','coin','去卖鱼','small gold'):big('dHome','diveGuide','找戴夫','small gold'))+'</div>',line[reason])
    if(full){play('correct');burst('star',11)}
    if(haul.length){addXp(s,2*haul.length);commit()}
  }
  function enter(){
    if(night()||!d.gear||d.tanks<1||closed||tab!=='lobby')return
    tab='walk';hush();world.suit(true)
    host.innerHTML='<div class="dv-enter"><div>'+i('goggles')+'准备入水</div></div>'
    world.moveTo(...waterEntry,()=>{
      if(closed||night())return
      host.firstElementChild.classList.add('splash')
      play('bubble')
      timer=setTimeout(()=>{
        if(closed||night())return
        const p=s.friends[s.active]
        try{
          sea=explore({host,s,pet:canGoOut(p)?{id:s.active,outfit:p.outfit,equip:p.equip}:null,save,finish:summary,burst,askBox})
          if(!sea){lobby();return}
          tab='sea';world.setDive(sea)
        }catch(err){
          console.error(err)
          lobby(true);message('浅海暂时打不开，请再试一次','goggles')
        }
      },450)
    })
  }
  function handle(act,k){
    if(closed)return
    if(sea)return sea.action(act)
    if(act==='exit'){close();return}
    if(act==='dSpeak'){
      if(!s.sound){s.sound=true;configureAudio(s);save()}
      if(voice)say(voice)
      return
    }
    if(night()||tab==='walk')return
    if(act==='dHome'){lobby();return}
    if(act==='dEquip'&&tab==='lobby'&&issueGear(s)){
      commit();lobby();burst('star',11);play('collect');return
    }
    if(!d.gear)return
    if(act==='dPick')answer(Number(k))
    if(act==='dShop')market()
    if(act==='dSell'&&tab==='market')checkOut(k)
    if(tab!=='lobby')return
    if(act==='dQuiz'||act==='dSwim'&&!d.tanks)
      askFirst(askBox,['oxygen','答对 3 题，领 1 瓶氧气',line.words,'开始答题'],()=>{if(!closed&&!night())words()})
    else if(act==='dSwim')
      askFirst(askBox,['goggles','消耗 1 瓶氧气，潜水 5 分钟？',line.go,'下海'],enter)
  }
  function dispose(){
    closed=true
    clearTimeout(timer);sea?.dispose();world.setDive(null);world.setOutfitting(false);world.suit(false)
  }
  lobby()
  return {handle,dispose,tick(){
    sea?.expire()
    if(!night()||closed||sea)return
    if(tab==='result'){
      host.querySelector('[data-act="dShop"],[data-act="dHome"]')?.remove()
      return
    }
    if(askBox.open)askBox.querySelector('[data-act="cancelAsk"]')?.click()
    close();message('戴夫休息啦，白天再来','moon',2550,line.rest)
  }}
}
