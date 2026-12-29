import {islandTime} from './daylight.js'
import {i,ib,big} from './views.js'
import {cropLeft,canSkill,names,today} from './game.js'
import {partners} from './paper.js'
import {play,say,hush} from './sound.js'

export function confirmation(s,act,k,page){
  switch(act){
    case 'rest':if(page==='home'&&islandTime(Date.now(),s.morningAt).night)return ['moon','要睡到天亮吗？','要睡到天亮吗？','睡觉'];break
    case 'upstairs':return ['portal','去精灵王国？','要从传送门去精灵王国吗？','出发']
    case 'mist':return ['islands','去岛外世界？','要过桥去岛外世界吗？','出发']
    case 'mermaid':return ['mermaid','一起去海底世界？','要跟我一起去海底世界探险吗？','一起去']
    case 'reef':{
      const index=Number(k)-1,place=['珊瑚花园','沉船','水晶洞'][index]
      if(place)return [['clam','ship','amethyst'][index],place+' · 开始解谜？','要去'+place+'解谜吗？']
      break
    }
    case 'deep':return ['whale','去深海秘境？','要潜进深海秘境，认识海洋动物吗？','出发']
    case 'resetReef':return ['swap','重新开始这一关？','要重新开始这一关吗？','重新开始']
    case 'math':if(page!=='math')return ['book','开始答题？','要开始答题吗？'];break
    case 'fishing':return ['fish','去钓数字小鱼？','要去钓数字小鱼吗？']
    case 'dig':return ['shovel','去挖蛤蜊？','要在沙滩挖蛤蜊吗？']
    case 'repeat':if(page==='dig')return ['shovel','再挖一次？','要再挖一次吗？'];break
    case 'play':return [k,'一起玩'+names[k]+'？','要和伙伴一起玩玩具吗？']
    case 'startLevel':if(page==='pool')return ['duck','开始第 '+k+' 关？','要开始这一关吗？'];break
    case 'pray':if(s.blessing.date!==today())return ['fountain','今天要祈福吗？','要向女神祈福吗？每天可以祈福一次哦。','确认祈福'];break
    case 'pick':case 'crop':case 'harvest':{
      const plot=s.plots[k]
      if(page!=='garden'||!plot?.end)return
      if(act==='harvest'&&canSkill(s,'fox'))return ['fox','收获'+names[plot.kind]+' × 3 · 饱食 −20','要请狐狸帮忙，多收一个果实吗？','确认收菜']
      const n=2
      if(act==='pick'&&plot.end<=Date.now())return [plot.kind,'收获'+names[plot.kind]+' × '+n+'？','要收下这块地的蔬菜吗？','确认收菜']
      if(act==='crop'&&plot.end>Date.now()&&cropLeft(s))
        return [plot.kind,'第 '+(Number(k)+1)+' 块地 · 答对提前 1 小时','要帮这块地答题吗？答对了，就能提前一小时！']
    }
    case 'paperUnlock':{
      const p=partners[k]
      if(page==='paperShelf'&&p&&!s.paper.unlocked.includes(k)&&s.coins>=p.unlockCost)
        return ['paper','解锁'+p.name+'？','要花 '+p.unlockCost+' 金币解锁'+p.name+'的图纸吗？','确认解锁']
      break
    }
  }
}

// Keep the current screen intact, including a half-played board or a ripe plot.
// 第四参数可选：{speak:false} 时不朗读、也不显示「再听一遍」按钮
// （供星光任务取消确认等“星光相关语音全部关闭”的流程使用）；其它调用保持默认朗读。
export function askFirst(box,prompt,accept,options={}){
  const speak=options?.speak!==false
  const [icon,title,line,label='确认开始']=prompt
  box.innerHTML='<section class="panel narrow activity-ask"><header><h2>'+i(icon)+'确认一下</h2><div class="tools">'+
    (speak?ib('listenAsk','speak','再听一遍','listen'):'')+ib('cancelAsk','close','关闭','close')+'</div></header>'+
    '<div class="portrait">'+i(icon)+'</div><div class="greeting">'+title+'</div><div class="row">'+
    big('cancelAsk','back','取消','small')+big('acceptAsk','check',label,'gold')+'</div></section>'
  box.setAttribute('aria-label',title)
  const start=box.querySelector('[data-act="acceptAsk"]')
  start.disabled=true
  setTimeout(()=>{start.disabled=false},400)
  function close(){
    hush()
    box.close()
    box.innerHTML=''
    box.onclick=box.oncancel=null
  }
  box.onclick=ev=>{
    ev.stopPropagation()
    const id=ev.target.closest('button')?.dataset.act
    if(id==='listenAsk'){if(speak)say(line)}
    else if(id==='cancelAsk'||ev.target===box){play('tap');close()}
    else if(id==='acceptAsk'&&!start.disabled){close();accept()}
  }
  box.oncancel=ev=>{ev.preventDefault();close()}
  box.showModal()
  if(speak)say(line)
}
