// The balloon clown's release panel: one card per color, a gold release button,
// and a read-aloud line that follows the remaining balloons.
import {i,ib,button} from './views.js'
import {BALLOONS} from './balloon.js'

const art='<span class="balloon-art" aria-hidden="true"><span class="balloon-body"></span><span class="balloon-knot"></span><span class="balloon-string"></span></span>'

export function balloonPanel(s,{pick=''}={}){
  const released=Array.isArray(s.balloons?.released)?s.balloons.released:[]
  const left=BALLOONS.filter(b=>!released.includes(b.key))
  const picked=left.some(b=>b.key===pick)?pick:''
  const allGone=left.length===0
  const chosen=left.find(b=>b.key===picked)
  const info='<p class="balloon-info">'+i('balloon')+'手里还有 '+left.length+' 个气球 · 免费放飞</p>'
  const cards=BALLOONS.map(b=>{
    const out=released.includes(b.key)
    const on=!out&&b.key===picked
    const cls='balloon-card'+(on?' chosen':'')+(out?' gone':'')
    const label=out?b.name+'气球，今天已经飞走啦':on?b.name+'气球，已选中，点放飞':b.name+'气球，点一下选它'
    const state=out?'飞走啦':on?'已选中':''
    return button('balloonPick:'+b.key,art+'<strong>'+b.name+'</strong><span class="balloon-state">'+state+'</span>',cls,label,out,'style="--c:'+b.css+'" aria-pressed="'+on+'"')
  }).join('')
  let footer
  if(allGone){
    footer='<p class="balloon-done">手里的气球刚飞完，小丑马上就补满新的 7 个气球啦！</p>'+
      button('balloonRelease',i('check')+'<span>先歇一下哦</span>','big balloon-go gold','小丑正在补满新的气球',true)
  }else{
    const goTitle=chosen?'放飞'+chosen.name+'气球':'先选一个气球'
    footer=button('balloonRelease',i('balloon')+'<span>'+goTitle+'</span>','big balloon-go gold',goTitle,!chosen)
  }
  const read=allGone?'手里的气球刚飞完，小丑马上就补满新的 7 个气球啦！'
    :'小丑手里还有 '+left.length+' 个气球，放飞是免费的哦。点一个颜色，再按放飞，气球就会飞上天。'
  const tools=ib('say','speak','读给我听','listen')+ib('exit','close','关闭','close')
  return {
    html:'<section role="dialog" aria-modal="true" aria-label="放飞气球" class="panel balloon-panel"><header><h2>'+i('balloon')+'气球小丑</h2><div class="tools">'+tools+'</div></header><div class="content">'+info+'<div class="balloon-cards">'+cards+'</div><div class="row balloon-actions">'+footer+'</div></div></section>',
    read
  }
}
