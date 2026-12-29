import {icon} from './icons.js'
import './parents.css'

function familyDialog(type,html){
  const dialog=document.createElement('dialog')
  dialog.className='family-dialog family-'+type
  dialog.setAttribute('aria-labelledby','family-'+type+'-title')
  dialog.innerHTML=html
  dialog.addEventListener('keydown',ev=>ev.stopPropagation())
  document.body.append(dialog)
  return dialog
}

function restPage(){
  const dialog=familyDialog('rest',
    '<div class="family-sky" aria-hidden="true">'+icon('moon')+icon('star')+icon('star')+
      '<svg class="family-puppy" viewBox="0 0 220 128" fill="none" stroke-linecap="round" stroke-linejoin="round">'+
        '<ellipse cx="110" cy="109" rx="99" ry="14" fill="#284573" opacity=".32"/>'+
        '<path d="M14 99 Q-1 74 33 74H181Q217 71 207 101Q206 117 182 118H42Q16 118 14 99" fill="#55bbaa" stroke="#286274" stroke-width="4"/>'+
        '<rect x="10" y="70" width="200" height="36" rx="18" fill="#a0f3d7" stroke="#edfff7" stroke-width="3"/>'+
        '<path d="M89 63Q114 23 159 33Q191 37 190 77C188 93 134 102 106 90" fill="#35324a" stroke="#211e33" stroke-width="4"/>'+
        '<path d="M113 42Q140 16 177 34Q211 48 194 83Q182 97 145 92Q149 55 113 42" fill="#ffc454" stroke="#a55833" stroke-width="4"/>'+
        '<path d="M139 32Q165 50 157 91M164 31Q194 53 178 88" stroke="#ffefae" stroke-width="7"/>'+
        '<g fill="#302d43" stroke="#211e33" stroke-width="4">'+
          '<path d="M71 38Q16 14 21 79Q21 97 44 91M108 37Q135 18 150 53Q168 90 138 88L120 81"/>'+
          '<path d="M39 77C39 12 133 9 138 73Q138 99 89 98Q40 98 39 77Z"/>'+
          '<ellipse cx="57" cy="95" rx="17" ry="12"/><ellipse cx="121" cy="95" rx="17" ry="12"/>'+
        '</g><path d="M53 40Q66 26 84 28" stroke="#666077" stroke-width="4"/>'+
        '<path d="M65 53l6-2m33 0 6 2" stroke="#ffc041" stroke-width="9"/>'+
        '<path d="M58 66q7 9 15 0m29 0q7 9 15 0" stroke="#130f22" stroke-width="4"/>'+
        '<path d="M53 76h6m57 0h6" stroke="#ec9778" stroke-width="6"/>'+
        '<ellipse cx="88" cy="83" rx="21" ry="15" fill="#ffe5bc"/>'+
        '<path d="M78 84q6 7 10-2q5 9 10 2" stroke="#4c2840" stroke-width="3"/>'+
        '<ellipse cx="88" cy="77" rx="7" ry="5" fill="#221c29"/>'+
        '<path d="M124 9h11l-10 12h11m17-17h7l-6 8h7" stroke="#fffde3" stroke-width="3.6"/>'+
      '</svg></div>'+
    '<h2 id="family-rest-title" tabindex="-1" autofocus></h2><p></p>'+
    '<div class="family-rest-actions">'+
      '<button type="button" data-family="exchange" hidden>'+icon('star')+'用星光兑换时间</button>'+
      '<button type="button" data-family="admin">'+icon('lock')+'家长后台</button>'+
    '</div>')
  dialog.addEventListener('cancel',ev=>ev.preventDefault())
  return dialog
}

function pinField(id,label){
  return '<label class="family-row" for="family-'+id+'">'+label+
    '<input id="family-'+id+'" type="password" inputmode="numeric" autocomplete="off" minlength="4" maxlength="6" placeholder="4～6 位数字" required></label>'
}

function hhmm(minutes){
  return String(Math.floor(minutes/60)).padStart(2,'0')+':'+String(minutes%60).padStart(2,'0')
}

function limitFields(state={}){
  const unlimited=state.cutoff==null
  return '<div class="family-limit">'+
    '<label for="family-limit">每日上限 <input type="number" id="family-limit" required inputmode="numeric" min="0" max="120" step="1"> 分钟</label>'+
    '<div class="family-presets" role="group" aria-label="快速选择分钟数">'+
      [0,30,60,90,120].map(n=>'<button type="button" data-minutes="'+n+'">'+(n||'暂停')+'</button>').join('')+
    '</div><small>设为 0 分钟会暂停游戏。每日基础时长最多 120 分钟。</small>'+
    '<div class="family-cutoff">'+
      '<div class="family-cutoff-title"><label for="family-cutoff">每日游玩截止时间</label>'+
        '<label class="family-cutoff-unlimited"><input type="checkbox" id="family-cutoff-unlimited"'+(unlimited?' checked':'')+'> 不限制</label></div>'+
      '<label class="family-cutoff-time"><input type="time" id="family-cutoff" step="60" value="'+hhmm(state.cutoff??1200)+'" aria-label="每日游玩截止时间"> 到点休息</label>'+
      '<small>到点后不能游玩或兑换星光加时。家长可以单独顺延今天的截止时间。</small>'+
    '</div>'+
    '<div class="family-bonus">'+
      '<label for="family-star-bonus"><input type="checkbox" id="family-star-bonus" aria-describedby="family-bonus-help"'+(state.allowStarBonus===true?' checked':'')+'> 允许用星光加时</label>'+
      '<small id="family-bonus-help">开启后每天可兑换一次，额外增加 5、10 或 15 分钟，不超过截止时间。关闭后仍可积攒星光，今天已兑换的时间保留。</small>'+
    '</div></div>'
}

const levelChoices=[['plus','10 以内加法'],['10','10 以内加减'],['20','20 以内加减'],['50','50 以内加减'],['100','100 以内加减']]
const rewardChoices=[5,10,15,20]

function adminFields(){
  return '<div class="family-tuning">'+
    '<label class="family-row" for="family-level">数学难度<select id="family-level">'+
      levelChoices.map(([k,label])=>'<option value="'+k+'">'+label+'</option>').join('')+
    '</select></label>'+
    '<label class="family-row" for="family-rewards">每天有奖 '+
      '<select id="family-rewards">'+rewardChoices.map(n=>'<option value="'+n+'">'+n+' 题</option>').join('')+'</select></label>'+
    '<label class="family-row" for="family-exp">经验值 <input type="number" id="family-exp" inputmode="numeric" min="0" max="3000" step="1"></label>'+
    '<label class="family-row" for="family-coins">金币 <input type="number" id="family-coins" inputmode="numeric" min="0" max="9999999" step="1"></label>'+
    '<label class="family-row" for="family-tickets">邀请券 <input type="number" id="family-tickets" inputmode="numeric" min="0" max="9999" step="1"></label>'+
    '<small>调整后立即同步到游戏存档，可以随时改回来。</small></div>'
}


function time(seconds){
  return Math.floor(seconds/60)+'分'+String(seconds%60).padStart(2,'0')+'秒'
}

// 家长后台编辑态的倒计时暂停：
// - 正确输入家长 PIN 进入编辑态后 hold('family')；关闭家长后台、退出编辑态（reset 回 PIN / 首次设置页）时 release('family')。
// - hold 不改变 started / 其它 hold（task 等），也不改变 changed() 看的设置字段，所以不会触发 update/reset 递归或重置表单。
// - 对没有 hold/release 的 control stub 保持兼容（旧测试或降级环境）。
export function createFamilyTimerHold(control){
  let holding=false
  const canHold=typeof control?.hold==='function'
  const canRelease=typeof control?.release==='function'
  return {
    get holding(){return holding},
    pause(){
      if(holding||!canHold)return false
      try{
        control.hold('family')
        holding=true
        return true
      }catch{
        holding=false
        return false
      }
    },
    resume(){
      if(!holding)return false
      holding=false
      if(canRelease){
        try{control.release('family')}catch{}
      }
      return true
    }
  }
}

// `player` is the island's tuning bridge: read() returns the numbers the panel
// edits (level, rewards, exp, coins, tickets) and write() applies them back.
// It is optional so old callers and tests can still build the panel alone.
export function familyPanel(control,{onStarSettings,onStarExchange,player}={}){
  // Older call sites passed the bridge as the second positional argument.
  if(player===undefined&&onStarSettings&&typeof onStarSettings.read==='function')player=onStarSettings
  const rest=restPage()
  const admin=familyDialog('admin',
    '<header><h2 id="family-admin-title" tabindex="-1" autofocus>'+icon('lock')+'家长后台</h2>'+
      '<button type="button" class="family-close" aria-label="关闭">'+icon('close')+'</button></header>'+
    '<div class="family-stats"><span>今天已玩<b></b></span><span>今天还剩<b></b></span>'+
      '<div class="family-track" aria-hidden="true"><i></i></div></div>'+
    '<div class="family-temp">'+
      '<button type="button" class="family-temp-toggle" aria-expanded="false" aria-controls="family-temp-panel" hidden>'+
        icon('clock')+'临时增加今日时长</button>'+
      '<div class="family-temp-panel" id="family-temp-panel" hidden>'+
        '<p class="family-temp-note">仅今天有效，不扣星光，不改每日固定时长。</p>'+
        '<div class="family-temp-options" role="group" aria-label="临时增加分钟数">'+
          [5,10,15].map(n=>'<button type="button" class="family-temp-option" data-temp-minutes="'+n+'" aria-pressed="false">+'+n+' 分钟</button>').join('')+
        '</div>'+
        '<label class="family-temp-cutoff" hidden><input type="checkbox" class="family-temp-cutoff-input"> <span class="family-temp-cutoff-text"></span></label>'+
        '<div class="family-temp-actions">'+
          '<button type="button" class="family-temp-confirm" disabled>确认增加</button>'+
          '<button type="button" class="family-temp-cancel">取消</button>'+
        '</div>'+
      '</div>'+
      '<div class="family-temp-foot"><span class="family-temp-total" hidden></span>'+
        '<span class="family-temp-msg" role="status" aria-live="polite"></span></div>'+
    '</div>'+
    '<form novalidate autocomplete="off"></form>'+
    '<small>设置仅保存在本机的当前浏览器中。每天零点重新计时。</small>')
  const clearDialog=familyDialog('clear',
    '<header><h2 id="family-clear-title" tabindex="-1">'+icon('clock')+'清除临时时长</h2>'+
      '<button type="button" class="family-close clear-close" aria-label="关闭清除确认">'+icon('close')+'</button></header>'+
    '<p class="family-clear-question">确认要清除今日已增加的临时游玩时长吗？</p>'+
    '<div class="family-error clear-error" role="alert"></div>'+
    '<div class="family-clear-actions">'+
      '<button type="button" class="family-clear-cancel">取消</button>'+
      '<button type="button" class="family-clear-ok">'+icon('check')+'确认清除</button>'+
    '</div>')
  const stats=admin.querySelector('.family-stats')
  const [used,left]=stats.querySelectorAll('b')
  const meter=stats.querySelector('i')
  const tempRoot=admin.querySelector('.family-temp')
  const tempToggle=admin.querySelector('.family-temp-toggle')
  const tempPanel=admin.querySelector('.family-temp-panel')
  const tempOptions=[...admin.querySelectorAll('.family-temp-option')]
  const tempCutoffRow=admin.querySelector('.family-temp-cutoff')
  const tempCutoffInput=admin.querySelector('.family-temp-cutoff-input')
  const tempCutoffText=admin.querySelector('.family-temp-cutoff-text')
  const tempConfirm=admin.querySelector('.family-temp-confirm')
  const tempCancel=admin.querySelector('.family-temp-cancel')
  const tempTotal=admin.querySelector('.family-temp-total')
  const tempMsg=admin.querySelector('.family-temp-msg')
  const clearError=clearDialog.querySelector('.clear-error')
  const clearClose=clearDialog.querySelector('.clear-close')
  const clearCancel=clearDialog.querySelector('.family-clear-cancel')
  const clearOk=clearDialog.querySelector('.family-clear-ok')
  let tempSelected=0
  let tempDay=''
  let tempClearWrap=null
  let tempClearLink=null
  let saveHint=null
  let clearBusy=false
  const form=admin.querySelector('form')
  const closeButton=admin.querySelector('.family-close')
  let mode,base,verifiedPin='',busy=false
  const timerHold=createFamilyTimerHold(control)

  function endLabel(minutes){
    return minutes>=1440?'次日 00:00':hhmm(minutes)
  }

  function syncTempOptions(state={}){
    for(const button of tempOptions)button.setAttribute('aria-pressed',String(Number(button.dataset.tempMinutes)===tempSelected))
    tempConfirm.disabled=busy||!tempSelected
    const cutoff=state.cutoff??null
    const effective=state.effectiveCutoff??cutoff
    if(cutoff===null||effective===null){
      tempCutoffRow.hidden=true
      tempCutoffInput.checked=false
      tempCutoffInput.disabled=true
      return
    }
    if(effective>=1440){
      tempCutoffRow.hidden=false
      tempCutoffInput.checked=false
      tempCutoffInput.disabled=true
      tempCutoffText.textContent='今日截止时间已至 24:00，不能再延长'
      return
    }
    tempCutoffRow.hidden=false
    tempCutoffInput.disabled=busy||!tempSelected
    if(!tempSelected){
      tempCutoffText.textContent='一并延长今日游玩截止时间（选择时长后显示）'
      return
    }
    const from=Math.max(0,Math.min(1440,Math.round(effective)))
    const to=Math.min(1440,from+tempSelected)
    tempCutoffText.textContent='一并延长今日游玩截止时间 '+endLabel(from)+'→'+endLabel(to)
  }

  function syncTempDisplay(state={}){
    const total=state.temporaryMinutes??Math.round((state.temporaryMs??0)/60000)
    const nextDay=state.day||''
    if(tempDay&&nextDay&&tempDay!==nextDay){
      tempMsg.textContent=''
      tempMsg.classList.remove('warn')
    }
    if(nextDay)tempDay=nextDay
    const extensionMinutes=Math.round((state.cutoffExtensionMs??0)/60000)
    const hasExtendedCutoff=state.cutoff!=null&&state.effectiveCutoff!=null&&extensionMinutes>0
    const hasTemp=total>0
    // One concise line replaces the former cutoff/budget/total/success paragraphs.
    tempTotal.hidden=!hasTemp
    tempTotal.textContent=hasTemp
      ?'今日已加时 '+total+' 分钟。'+(hasExtendedCutoff?'截止时间已顺延至 '+endLabel(state.effectiveCutoff)+'。':'')
      :''
    const hasClear=total>0||extensionMinutes>0
    if(tempClearWrap)tempClearWrap.hidden=!hasClear
    if(saveHint)saveHint.hidden=!hasClear
    const hasTempInfo=hasTemp||hasExtendedCutoff||tempMsg.textContent.trim().length>0
    tempRoot.hidden=tempToggle.hidden&&!hasTempInfo
    syncTempOptions(state)
  }

  function resetTempChooser(){
    closeTempChooser()
    tempMsg.textContent=''
    tempMsg.classList.remove('warn')
  }

  function closeTempChooser(){
    tempSelected=0
    tempPanel.hidden=true
    tempToggle.setAttribute('aria-expanded','false')
    tempCutoffInput.checked=false
    tempCutoffInput.disabled=true
    tempConfirm.disabled=true
    for(const button of tempOptions)button.setAttribute('aria-pressed','false')
    syncTempOptions(control.snapshot())
  }

  function openClearConfirm(){
    if(busy||clearBusy||!admin.open||mode!=='edit'||!tempClearLink||tempClearWrap.hidden)return
    clearError.textContent=''
    clearOk.disabled=false
    clearCancel.disabled=false
    clearClose.disabled=false
    clearDialog.showModal()
    clearCancel.focus()
  }

  function closeClearConfirm(){
    if(!clearDialog.open)return
    clearDialog.close()
    const target=tempClearLink&&!tempClearLink.hidden&&tempClearLink.isConnected!==false?tempClearLink:tempToggle
    if(target&&!target.hidden)target.focus?.({preventScroll:true})
  }

  clearCancel.onclick=()=>{if(!clearBusy)closeClearConfirm()}
  clearClose.onclick=()=>{if(!clearBusy)closeClearConfirm()}
  clearDialog.addEventListener('cancel',ev=>{ev.preventDefault();if(!clearBusy)closeClearConfirm()})
  clearDialog.addEventListener('click',ev=>{if(ev.target===clearDialog&&!clearBusy)closeClearConfirm()})
  clearOk.onclick=async()=>{
    if(busy||clearBusy||!admin.open||!clearDialog.open||mode!=='edit')return
    const state=control.snapshot()
    if(changed(state)){update(state);return}
    clearBusy=true
    clearOk.disabled=true
    clearCancel.disabled=true
    clearClose.disabled=true
    clearError.textContent=''
    let result
    try{result=await control.clearTemporaryTime({pin:verifiedPin,expectedDay:state.day})}
    catch{result={ok:false,error:'暂时无法清除，请稍后重试。'}}
    clearBusy=false
    clearOk.disabled=false
    clearCancel.disabled=false
    clearClose.disabled=false
    if(!result.ok){
      if(result.code==='unauthorized'||result.code==='day_changed'){
        reset(control.snapshot())
        return error(result.error)
      }
      clearError.textContent=result.error||'暂时无法清除，请稍后重试。'
      return
    }
    const latest=result.state||control.snapshot()
    clearDialog.close()
    update(latest)
    tempMsg.classList.remove('warn')
    tempMsg.textContent='已清除今日临时加时，截止时间已还原。'
    tempToggle.focus?.({preventScroll:true})
  }

  function update(state){
    if(state.locked){
      const reason=!state.storageOk?'storage':state.lockedReason||(!state.limit?'parent_paused':'exhausted')
      const [title,tip]=reason==='storage'
        ? ['请家长来帮忙','暂时保存不了游玩时间，请家长检查浏览器设置。']
        : reason==='parent_paused'
          ? ['小岛休息中','家长暂停了游戏。和小狗一起伸个懒腰吧！']
          : reason==='cutoff'
            ? ['今天到休息时间啦','到每日截止时间啦，明天再来小岛玩吧！']
            : ['今天的游玩时间用完啦',state.canRedeem?'让眼睛休息一下，或者用星光兑换今天的游玩时间。':'让眼睛休息一下，明天再来小岛玩！']
      const heading=rest.querySelector('h2')
      heading.textContent=title
      rest.querySelector('p').textContent=tip
      rest.querySelector('[data-family="exchange"]').hidden=!(reason==='exhausted'&&state.canRedeem)
      if(!rest.open){
        // Preserve the parent's form and keep it above a newly opened rest page.
        const focus=admin.open?document.activeElement:null
        if(focus)admin.close()
        rest.showModal()
        if(focus){admin.showModal();focus.focus({preventScroll:true})}
      }
    }else if(rest.open)rest.close()
    if(!admin.open)return
    stats.hidden=!state.storageOk
    if(state.storageOk){
      used.textContent=time(Math.floor(state.usedMs/1000))
      left.textContent=time(Math.ceil(state.remainingMs/1000))
      const total=state.effectiveLimitMs??state.limit*60000
      const fraction=total?state.usedMs/total:0
      meter.style.width=Math.min(100,fraction*100)+'%'
    }
    syncTempDisplay(state)
    if(!busy&&!clearBusy&&changed(state))reset(state)
  }

  function changed(state){
    return state.day!==base.day||state.storageOk!==base.storageOk||state.hasPin!==base.hasPin||state.limit!==base.limit||
      state.cutoff!==base.cutoff||state.allowStarBonus!==base.allowStarBonus
  }

  function reset(state){
    if(clearDialog.open)clearDialog.close()
    verifiedPin=''
    // 先把 base 指向新状态：resume() 触发的 onChange → update 会对比 base，不会再次 reset 形成递归。
    base=state
    timerHold.resume()
    render(!state.storageOk?'storage':state.hasPin?'verify':'setup')
  }

  function render(next){
    mode=next
    tempToggle.hidden=next!=='edit'
    resetTempChooser()
    const setup=mode==='setup',verify=mode==='verify',storage=mode==='storage',editing=mode==='edit'
    const hint=storage?'请允许此网站保存本地数据，检查可用空间后重试。':
      verify?'请输入家长密码，查看和调整每日上限。':
      setup?'首次使用，请家长设置密码、每日时长和截止时间，并记好密码。':''
    const action=storage?'重试':verify?'进入设置':setup?'设置密码并保存':'保存设置'
    const clearMarkup=editing
      ?'<span class="family-clear-temp-wrap" hidden>您也可以<span class="family-clear-temp-bracket">「</span><button type="button" class="family-clear-temp">清除临时时长</button><span class="family-clear-temp-bracket">」</span></span>'
      :''
    form.innerHTML='<p'+(editing?' class="family-save-hint"':'')+'>'+hint+clearMarkup+'</p>'+
      (setup||verify?pinField('pin',setup?'设置密码':'家长密码'):'')+
      (setup?pinField('confirm','确认密码'):'')+
      (setup||mode==='edit'?limitFields(base)+adminFields():'')+
      (mode==='edit'?'<button type="button" class="family-change" aria-expanded="false">更改家长密码</button><div class="family-new"></div>':'')+
      (mode==='edit'&&typeof onStarSettings==='function'?'<button type="button" class="family-star-settings" aria-haspopup="dialog">'+icon('bank')+'星光时间银行设置</button>':'')+
      '<div class="family-error" role="alert"></div>'+
      '<button type="submit">'+icon(verify?'lock':'check')+action+'</button>'
    tempClearWrap=form.querySelector('.family-clear-temp-wrap')
    tempClearLink=form.querySelector('.family-clear-temp')
    saveHint=form.querySelector('.family-save-hint')
    if(tempClearLink)tempClearLink.onclick=openClearConfirm
    syncTempDisplay(base)
    const limit=form.querySelector('#family-limit')
    if(!limit)return
    const presets=form.querySelectorAll('[data-minutes]')
    const highlight=()=>{
      for(const button of presets)button.setAttribute('aria-pressed',String(button.dataset.minutes===limit.value))
    }
    limit.value=base.limit
    limit.oninput=highlight
    limit.onfocus=()=>limit.select()
    for(const button of presets)button.onclick=()=>{limit.value=button.dataset.minutes;highlight()}
    highlight()
    const cutoff=form.querySelector('#family-cutoff')
    const unlimited=form.querySelector('#family-cutoff-unlimited')
    if(cutoff&&unlimited){
      cutoff.value=hhmm(base.cutoff??1200)
      unlimited.checked=base.cutoff==null
      const syncCutoff=()=>{cutoff.disabled=unlimited.checked}
      unlimited.onchange=syncCutoff
      syncCutoff()
    }
    const tuning=player?.read?.()
    if(tuning){
      const level=form.querySelector('#family-level'),rewards=form.querySelector('#family-rewards')
      const exp=form.querySelector('#family-exp'),coins=form.querySelector('#family-coins')
      const tickets=form.querySelector('#family-tickets')
      if(level)level.value=tuning.level
      if(rewards)rewards.value=String(tuning.rewards)
      if(exp)exp.value=tuning.exp
      if(coins)coins.value=tuning.coins
      if(tickets)tickets.value=tuning.tickets
    }
    const change=form.querySelector('.family-change')
    if(change)change.onclick=()=>{
      const expand=change.getAttribute('aria-expanded')!=='true'
      change.setAttribute('aria-expanded',String(expand))
      change.textContent=expand?'取消更改密码':'更改家长密码'
      form.querySelector('.family-new').innerHTML=expand?pinField('new-pin','新密码')+pinField('confirm','确认密码'):''
      form.querySelector('.family-error').textContent=''
      if(expand)form.querySelector('#family-new-pin').focus()
    }
    const starSettings=form.querySelector('.family-star-settings')
    if(starSettings)starSettings.onclick=()=>{if(!busy)onStarSettings()}
  }

  tempToggle.onclick=()=>{
    if(busy)return
    if(mode!=='edit'){
      tempMsg.textContent=mode==='storage'
        ? '暂时保存不了游玩时间，请检查浏览器设置后再试。'
        : mode==='setup'
        ? '请先设置家长密码并进入设置，再临时增加今日时长。'
        : '请先输入家长密码并进入设置，再临时增加今日时长。'
      tempMsg.classList.remove('warn')
      const pin=form.querySelector('#family-pin')
      if(pin){pin.focus();pin.select?.()}
      return
    }
    if(!tempPanel.hidden){closeTempChooser();return}
    tempMsg.textContent=''
    tempMsg.classList.remove('warn')
    tempSelected=0
    tempCutoffInput.checked=false
    tempPanel.hidden=false
    tempToggle.setAttribute('aria-expanded','true')
    syncTempOptions(control.snapshot())
  }

  for(const button of tempOptions){
    button.onclick=()=>{
      if(busy)return
      tempSelected=Number(button.dataset.tempMinutes)||0
      tempMsg.textContent=''
      tempMsg.classList.remove('warn')
      syncTempOptions(control.snapshot())
    }
  }

  tempCancel.onclick=()=>{if(!busy)closeTempChooser()}

  tempConfirm.onclick=async()=>{
    if(busy||clearBusy||!admin.open||mode!=='edit'||tempPanel.hidden||!tempSelected)return
    const state=control.snapshot()
    if(changed(state)){
      update(state)
      tempMsg.textContent='设置已更新，请重新输入。'
      return
    }
    const minutes=tempSelected
    const extendCutoff=tempCutoffInput.checked&&state.cutoff!==null
    busy=true
    tempToggle.disabled=true
    tempConfirm.disabled=true
    tempCancel.disabled=true
    tempCutoffInput.disabled=true
    for(const el of tempOptions)el.disabled=true
    let result
    try{result=await control.addTemporaryTime(minutes,{extendCutoff,pin:verifiedPin,expectedDay:state.day})}
    catch{result={ok:false,error:'暂时无法保存，请稍后重试。'}}
    busy=false
    tempToggle.disabled=false
    tempCancel.disabled=false
    for(const el of tempOptions)el.disabled=false
    if(!result.ok){
      const latest=control.snapshot()
      if(result.code==='unauthorized'||result.code==='day_changed'){
        reset(latest)
        return error(result.error)
      }
      update(latest)
      tempMsg.textContent=result.error||'暂时无法保存，请稍后重试。'
      tempMsg.classList.add('warn')
      return
    }
    const latest=result.state||control.snapshot()
    closeTempChooser()
    update(latest)
    const stillLocked=!latest.storageOk||latest.locked
    tempMsg.classList.toggle('warn',stillLocked)
    if(stillLocked){
      const why=latest.lockedReason==='cutoff'
        ? '延长后的截止时间仍未晚于当前时间，还需继续延长才能游玩。'
        : latest.lockedReason==='parent_paused'
          ? '当前已暂停游戏，恢复固定上限后才能游玩。'
          : '今天已用时长仍达到有效上限，还需继续增加时长或调高固定上限。'
      tempMsg.textContent='已记录 '+result.minutes+' 分钟，但今天仍不能继续玩：'+why
    }else tempMsg.textContent=''
  }

  function open(){
    if(admin.open)return
    const state=control.snapshot()
    reset(state)
    admin.showModal()
    update(state)
  }

  function close(){
    if(busy||clearBusy||!admin.open)return
    if(clearDialog.open)clearDialog.close()
    verifiedPin=''
    form.replaceChildren()
    admin.close()
    // 先关家长后台再恢复计时：若剩余为 0，release 触发的 update 会按既有规则打开休息页。
    timerHold.resume()
  }

  function error(message,input){
    form.querySelector('.family-error').textContent=message
    if(input){input.focus();input.select()}
  }

  form.onsubmit=async ev=>{
    ev.preventDefault()
    if(busy)return
    const state=control.snapshot()
    if(changed(state)||mode==='storage'){
      update(state)
      if(mode==='storage')error('仍然无法保存，请检查浏览器设置后再试。')
      else error('设置已更新，请重新输入。')
      return
    }
    const verifying=mode==='verify'
    const primary=form.querySelector('#family-pin')
    const confirm=form.querySelector('#family-confirm')
    const next=form.querySelector('#family-new-pin')
    const limit=form.querySelector('#family-limit')
    const cutoffInput=form.querySelector('#family-cutoff')
    const cutoffUnlimited=form.querySelector('#family-cutoff-unlimited')
    const allowStarBonus=form.querySelector('#family-star-bonus')?.checked
    const pin=primary?.value??verifiedPin
    if(!/^[0-9]{4,6}$/.test(pin))return error('请填写 4～6 位数字密码。',primary)
    if(next&&!/^[0-9]{4,6}$/.test(next.value))return error('新密码需要 4～6 位数字。',next)
    if(confirm&&confirm.value!==(next?.value??pin))return error('两次输入的密码不同，请再试一次。',confirm)
    if(limit&&(!limit.validity.valid||!Number.isInteger(limit.valueAsNumber)))
      return error('请选择 0～120 之间的整数分钟。',limit)
    let cutoff
    if(limit){
      if(cutoffUnlimited.checked)cutoff=null
      else{
        const m=/^([01]\d|2[0-3]):([0-5]\d)$/.exec(cutoffInput.value)
        if(!m)return error('请选择有效的截止时间，或勾选“不限制”。',cutoffInput)
        cutoff=Number(m[1])*60+Number(m[2])
      }
    }
    const level=form.querySelector('#family-level'),rewards=form.querySelector('#family-rewards')
    const exp=form.querySelector('#family-exp'),coins=form.querySelector('#family-coins')
    const tickets=form.querySelector('#family-tickets')
    for(const input of [exp,coins,tickets])
      if(input&&(!input.validity.valid||!Number.isInteger(input.valueAsNumber)))
        return error('经验值需要 0～3000，金币需要 0～9999999，邀请券需要 0～9999 的整数。',input)
    error('')
    busy=true
    closeButton.disabled=true
    for(const el of form.elements)el.disabled=true
    const tuning=level?{level:level.value,rewards:Number(rewards.value),exp:exp.valueAsNumber,coins:coins.valueAsNumber,tickets:tickets.valueAsNumber}:null
    let result
    try{
      result=verifying?await control.verify(pin):
        await control.configure({pin,limit:limit.valueAsNumber,newPin:next?.value,cutoff,allowStarBonus,...tuning})
    }catch{
      result={ok:false,error:'暂时无法保存，请稍后重试。'}
    }finally{
      busy=false
      closeButton.disabled=false
      for(const el of form.elements)el.disabled=false
      if(cutoffInput)cutoffInput.disabled=!!cutoffUnlimited?.checked
    }
    const latest=control.snapshot()
    if(!result.ok){
      if(!primary||changed(latest))reset(latest)
      update(latest)
      return error(result.error,form.querySelector('#family-pin'))
    }
    if(tuning)player?.write?.(tuning)
    if(verifying){
      if(changed(latest))return update(latest)
      verifiedPin=pin
      render('edit')
      // 只有通过家长 PIN 进入编辑态才暂停倒计时；PIN 验证页 / 首次设置页不暂停。
      timerHold.pause()
      admin.querySelector('h2').focus()
    }else close()
    update(latest)
  }
  admin.addEventListener('cancel',ev=>{ev.preventDefault();close()})
  closeButton.onclick=close
  rest.querySelector('[data-family="admin"]').onclick=open
  rest.querySelector('[data-family="exchange"]').onclick=()=>onStarExchange?.()
  return {open,update}
}
