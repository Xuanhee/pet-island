import {nameOf} from './profile.js'
import {button,ib,i,big} from './views.js'
import {moodValue,names,toys,toyXp,toyMood,xpLeft} from './game.js'

export const touchLine='轻轻点一下，摸摸伙伴。连点两下，一起玩玩具！'
export const sadLine='伙伴想你啦！回家喂点好吃的，或者陪它玩玩具吧！'
export function toyBox(s,id,shop=true){
  const pet=s.friends[id],m=moodValue(pet),left=xpLeft(s)
  const list=toys.filter(item=>s.bag[item]>0)
  const read=list.length?'选一个玩具，陪伙伴玩一玩吧！':'玩具箱还空着呢。可以去宠物商店买玩具哦！'
  const head='<header><h2>'+i(id)+'陪'+pet.name+'玩</h2><div class="tools">'+
    ib('toyVoice','speak','再听一遍','listen')+ib('closeToys','close','关闭','close')+'</div></header>'
  const stats='<div class="toy-mood">'+i(m?'mood':'sad')+'心情 <progress value="'+m+'" max="100"></progress> '+m+' / 100</div>'
  const cards=list.map(item=>{
    const xp=Math.min(left,toyXp[item])
    return button('play:'+item,'<span class="art">'+i(item)+'</span><strong>'+names[item]+'</strong>'+
      '<span>'+i('mood')+'心情 +'+toyMood[item]+'</span><span>'+i('star')+(xp?'经验 +'+xp:'经验已满')+'</span>',
      'card toy-'+item,'玩'+names[item]+'，心情加'+toyMood[item]+'，'+nameOf(s)+'经验加'+xp)
  }).join('')
  const empty='<div class="toy-empty">'+i('ball')+'玩具箱空空的</div>'+
    (shop?big('buyToys','shop','去买玩具','gold small'):'<p>可以去宠物商店买玩具</p>')
  return {read,html:'<section class="panel toy-box">'+head+stats+
    (cards?'<div class="toy-cards">'+cards+'</div>':empty)+'</section>'}
}
