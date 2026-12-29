import test from 'node:test'
import assert from 'node:assert/strict'
import Module from 'node:module'
import {readFileSync} from 'node:fs'

// parents.js imports parents.css for Vite; strip stylesheets so the pure timer-hold
// helper can be exercised in Node without a bundler (same trick as starBankPolish.test.js).
function cssless(url, context, next) {
  return url.endsWith('.css') ? {format: 'module', source: '', shortCircuit: true} : next(url, context)
}
const hook = Module.registerHooks?.({load: cssless})
if (!hook) await Module.register('data:text/javascript,' + encodeURIComponent('export ' + cssless))
const {createFamilyTimerHold} = await import('../src/parents.js')
const {askParentPin} = await import('../src/parentPin.js')
hook?.deregister?.()

const source = readFileSync(new URL('../src/parents.js', import.meta.url), 'utf8').replace(/\r\n/g, '\n')
const css = readFileSync(new URL('../src/parents.css', import.meta.url), 'utf8').replace(/\r\n/g, '\n')

// ---------------------------------------------------------------------------
// 家长后台编辑态：hold('family') / release('family')
// ---------------------------------------------------------------------------

test('createFamilyTimerHold：进入编辑态 hold("family")，关闭/reset 时 release("family")，幂等且不碰其它 hold', () => {
  const calls = []
  const control = {
    hold(reason) { calls.push(['hold', reason]); return {paused: true} },
    release(reason) { calls.push(['release', reason]); return {paused: false} }
  }
  const timer = createFamilyTimerHold(control)
  assert.equal(timer.holding, false)
  assert.equal(timer.pause(), true)
  assert.equal(timer.holding, true)
  // 重复 pause 不会重复 hold
  assert.equal(timer.pause(), false)
  assert.deepEqual(calls, [['hold', 'family']])

  assert.equal(timer.resume(), true)
  assert.equal(timer.holding, false)
  assert.equal(timer.resume(), false)
  assert.deepEqual(calls, [['hold', 'family'], ['release', 'family']])

  // 再次进入编辑态可再次 hold；只使用 'family' 这个独立 pause 原因，不碰 task 等其它 hold
  assert.equal(timer.pause(), true)
  assert.equal(timer.resume(), true)
  assert.deepEqual(calls, [['hold', 'family'], ['release', 'family'], ['hold', 'family'], ['release', 'family']])
  assert.ok(calls.every(([kind, reason]) => (kind === 'hold' || kind === 'release') && reason === 'family'))
})

test('createFamilyTimerHold 兼容没有 hold/release 的 control stub，不抛错也不误触 release', () => {
  assert.equal(createFamilyTimerHold(undefined).pause(), false)
  assert.equal(createFamilyTimerHold(null).resume(), false)
  assert.equal(createFamilyTimerHold({}).pause(), false)

  let released = 0
  const onlyRelease = createFamilyTimerHold({release() { released++ }})
  assert.equal(onlyRelease.pause(), false)
  assert.equal(onlyRelease.resume(), false)
  assert.equal(released, 0)

  let holdCalls = 0
  let releaseCalls = 0
  const throwing = createFamilyTimerHold({
    hold() { holdCalls++; throw new Error('hold failed') },
    release() { releaseCalls++ }
  })
  assert.equal(throwing.pause(), false)
  assert.equal(throwing.holding, false)
  assert.equal(throwing.resume(), false)
  assert.equal(holdCalls, 1)
  assert.equal(releaseCalls, 0, 'hold 失败后不应 release 一个未建立的 hold')

  // hold 成功但没有 release 的 stub：resume 仍能清内部状态且不抛错
  const noRelease = createFamilyTimerHold({hold() {}})
  assert.equal(noRelease.pause(), true)
  assert.equal(noRelease.holding, true)
  assert.equal(noRelease.resume(), true)
  assert.equal(noRelease.holding, false)
})

// ---------------------------------------------------------------------------
// 源码接线断言：暂停只发生在 PIN 验证成功进入编辑态之后；reset/close 释放
// ---------------------------------------------------------------------------

test('家长后台接线：pause 只在 PIN 验证成功 render("edit") 后；reset 与 close 都 release', () => {
  assert.ok(source.includes('export function createFamilyTimerHold(control)'))
  assert.ok(source.includes("control.hold('family')"))
  assert.ok(source.includes("control.release('family')"))
  assert.ok(source.includes('const timerHold=createFamilyTimerHold(control)'))

  // 出现一次 pause：在 verifiedPin=pin → render('edit') 之后（不是 PIN 验证页 / 首次设置页）
  const pauseMatches = source.match(/timerHold\.pause\(\)/g) || []
  assert.equal(pauseMatches.length, 1, '只在进入编辑态时 pause 一次')
  const verifyIndex = source.indexOf('verifiedPin=pin')
  const editIndex = source.indexOf("render('edit')", verifyIndex)
  const pauseIndex = source.indexOf('timerHold.pause()')
  assert.ok(verifyIndex > 0 && editIndex > verifyIndex)
  assert.ok(pauseIndex > editIndex, 'pause 必须在 PIN 验证成功且 render("edit") 之后')
  const verifyingIndex = source.indexOf('if(verifying){')
  assert.ok(verifyingIndex > 0 && verifyingIndex < verifyIndex, 'pause 位于 PIN 验证成功的分支内')

  // 释放：reset（设置变更/回 PIN 或首次设置页）与 close（关闭/取消/保存后关闭都走它）
  const resumeMatches = source.match(/timerHold\.resume\(\)/g) || []
  assert.equal(resumeMatches.length, 2, 'reset 与 close 各 release 一次')
  const resetStart = source.indexOf('function reset(state){')
  const resetEnd = source.indexOf('\n  }', resetStart)
  const resetBody = source.slice(resetStart, resetEnd)
  assert.ok(resetBody.includes('base=state'))
  assert.ok(resetBody.indexOf('base=state') < resetBody.indexOf('timerHold.resume()'), '先设 base 再 release，避免 onChange→update 递归 reset')
  assert.ok(resetBody.includes('timerHold.resume()'))

  const closeStart = source.indexOf('function close(){')
  const closeEnd = source.indexOf('\n  }', closeStart)
  const closeBody = source.slice(closeStart, closeEnd)
  assert.ok(closeBody.includes('admin.close()'))
  assert.ok(closeBody.includes('timerHold.resume()'), '关闭家长后台时 release("family")')
  assert.ok(source.includes('closeButton.onclick=close'))
  assert.ok(source.includes("admin.addEventListener('cancel',ev=>{ev.preventDefault();close()})"))

  // hold 不会改变 changed() 对比的字段，因此不会触发 update → reset → 表单被重置
  const changedStart = source.indexOf('function changed(state){')
  const changedEnd = source.indexOf('\n  }', changedStart)
  const changedBody = source.slice(changedStart, changedEnd)
  assert.ok(changedBody.includes('state.limit'))
  assert.ok(changedBody.includes('state.cutoff'))
  assert.ok(changedBody.includes('state.allowStarBonus'))
  assert.equal(changedBody.includes('paused'), false)
  assert.equal(changedBody.includes('holds'), false)
  assert.equal(changedBody.includes('timerHold'), false)

  // 打开星光设置仍保持暂停，关闭家长后台时才恢复。
  assert.ok(source.includes("starSettings.onclick=()=>{if(!busy)onStarSettings()}"))
  assert.ok(!/onStarSettings\(\)[^\n]*timerHold/.test(source))
})

test('家长后台文案：星光时间银行设置入口；未残留旧名「星光银行」', () => {
  assert.ok(source.includes('星光时间银行设置'))
  assert.ok(source.includes('允许用星光加时'))
  assert.ok(source.includes("form.querySelector('#family-star-bonus')?.checked"))
  assert.ok(source.includes('state.allowStarBonus===true'))
  assert.ok(source.includes('newPin:next?.value,cutoff,allowStarBonus'))
  assert.ok(source.includes('aria-haspopup="dialog"'))
  assert.equal(source.includes('星光银行'), false)
  assert.equal(source.includes('星光时间时间银行'), false)
  assert.equal(css.includes('星光银行'), false)
})

test('家长验证只按纯文本显示自定义内容，成功后清除输入值', async t => {
  const nodes = new Map()
  const dialog = {
    querySelector(selector) {
      if (!nodes.has(selector)) nodes.set(selector, {focus(){}, addEventListener(type,fn){this[type]=fn}})
      return nodes.get(selector)
    },
    setAttribute(){}, addEventListener(){}, showModal(){this.open=true}, close(){this.open=false}, remove(){}
  }
  const saved = Object.getOwnPropertyDescriptor(globalThis, 'document')
  t.after(() => {
    if (saved) Object.defineProperty(globalThis, 'document', saved)
    else delete globalThis.document
  })
  globalThis.document = {createElement:()=>dialog, body:{append(){}}}
  const control = {snapshot:()=>({hasPin:true}), verify:async pin=>({ok:pin==='1234'})}
  const custom = {title:'确认<任务>',line:'请确认「<b>读书</b>」',confirmLabel:'好的 & 继续'}
  const outcome = askParentPin(control, custom)
  for (const [selector,field] of [['#parent-pin-title span','title'],['.parent-pin-line','line'],['button[type="submit"]','confirmLabel']]) {
    assert.equal(nodes.get(selector).textContent, custom[field])
    assert.equal(dialog.innerHTML.includes(custom[field]), false)
  }
  const input = nodes.get('#parent-pin-input')
  input.value = '1234'
  await nodes.get('form').submit({preventDefault(){}})
  assert.deepEqual(await outcome, {ok:true})
  assert.equal(input.value,'')
  assert.equal(dialog.open,false)
})

test('临时加时：统计下方入口、PIN 验证后才显示选项，支持多次与可选截止时间延长', () => {
  const statsIndex=source.indexOf('<div class="family-stats">')
  const tempIndex=source.indexOf('<div class="family-temp">')
  assert.ok(statsIndex>0&&tempIndex>statsIndex,'临时加时入口位于今日已玩/今日剩余统计下方')
  assert.ok(source.includes('临时增加今日时长'))
  assert.ok(source.includes('仅今天有效，不扣星光，不改每日固定时长'))
  assert.ok(source.includes('[5,10,15].map'))
  assert.ok(source.includes('data-temp-minutes'))
  assert.ok(source.includes('一并延长今日游玩截止时间 '))
  assert.ok(source.includes("if(mode!=='edit')"))
  assert.ok(source.includes('请先输入家长密码并进入设置，再临时增加今日时长'))
  assert.ok(source.includes('await control.addTemporaryTime(minutes,{extendCutoff,pin:verifiedPin,expectedDay:state.day})'))
  assert.ok(source.includes('tempPanel.hidden=true'))
  assert.ok(source.includes('tempCutoffInput.checked=false'))
  assert.ok(css.includes('.family-temp-toggle'))
  assert.ok(css.includes('.family-temp-options'))
  assert.ok(css.includes('.family-temp-cutoff'))
  assert.ok(css.includes('.family-temp-options{display:grid;grid-template-columns:repeat(3,minmax(0,1fr))'))
})

test('临时加时修订：入口仅编辑态显示；编辑提示改小字号并带清除链接与二次确认', () => {
  // 入口默认 hidden；render 只在 edit 态显示；非编辑态已有临时说明仍由 syncTempDisplay 保留。
  assert.ok(source.includes('class="family-temp-toggle" aria-expanded="false" aria-controls="family-temp-panel" hidden'))
  assert.ok(source.includes("tempToggle.hidden=next!=='edit'"))
  assert.ok(source.includes('tempRoot.hidden=tempToggle.hidden&&!hasTempInfo'))
  // 2026-12-25 进一步精简：不再显示“保存后立即生效…”；有临时时仅保留“您也可以「清除临时时长」”，无临时时整行隐藏。
  assert.ok(!source.includes('保存后立即生效'))
  assert.ok(source.includes('if(saveHint)saveHint.hidden=!hasClear'))
  assert.ok(css.includes('.family-save-hint[hidden]{display:none}'))
  assert.ok(source.includes('您也可以<span class="family-clear-temp-bracket">「</span><button type="button" class="family-clear-temp">清除临时时长</button><span class="family-clear-temp-bracket">」</span>'))
  assert.ok(source.includes("form.querySelector('.family-clear-temp-wrap')"))
  assert.ok(source.includes('tempClearWrap.hidden=!hasClear'))
  // 二次确认弹窗文案、按钮、动作接线。
  assert.ok(source.includes('确认要清除今日已增加的临时游玩时长吗？'))
  assert.ok(source.includes('清除临时时长</h2>'))
  assert.ok(source.includes('family-clear-cancel">取消</button>'))
  assert.ok(source.includes('family-clear-ok">'))
  assert.ok(source.includes('control.clearTemporaryTime'))
  assert.ok(source.includes("await control.clearTemporaryTime({pin:verifiedPin,expectedDay:state.day})"))
  assert.ok(source.includes('已清除今日临时加时，截止时间已还原。'))
  assert.ok(source.includes("clearDialog.addEventListener('cancel'"))
  // 字号：编辑提示与「今日已临时加时 +X 分钟」一致（.85em）；链接措辞与链接按钮样式。
  assert.match(css, /\.family-dialog p\.family-save-hint\{font-size:\.85em/)
  assert.match(css, /\.family-temp-total\{font-size:\.85em[^}]*text-align:center/)
  assert.ok(css.includes('.family-clear-temp-wrap[hidden]{display:none}'))
  assert.ok(css.includes('.family-clear-temp{'))
  assert.match(css, /\.family-temp\[hidden\],\.family-temp-toggle\[hidden\]\{display:none\}/)
  assert.ok(css.includes('.family-clear-actions'))
})

test('临时加时摘要精简：仅单行「今日已加时 X 分钟。截止时间已顺延至 HH:MM。」', () => {
  // 持久摘要只保留一段：无顺延仅第一句，有顺延追加第二句（不换行、不带旧括号/有效上限/成功长句）。
  assert.ok(source.includes("'今日已加时 '+total+' 分钟。'"))
  assert.ok(source.includes("'截止时间已顺延至 '+endLabel(state.effectiveCutoff)+'。'"))
  assert.ok(!source.includes('今日已临时加时'))
  assert.ok(!source.includes('并已顺延'))
  assert.ok(!source.includes('今日有效上限：'))
  assert.ok(!source.includes('今日截止已顺延至 '))
  assert.ok(!source.includes('已为今天增加 '))
  assert.ok(!source.includes('分钟（仅今天有效）'))
  assert.ok(!source.includes('family-temp-budget') && !source.includes('family-temp-cutoff-summary'))
  assert.ok(!css.includes('.family-temp-budget') && !css.includes('.family-temp-cutoff-summary'))
  // 锁定警告与清除成功提示保留为必要的独立反馈。
  assert.ok(source.includes('但今天仍不能继续玩'))
  assert.ok(!source.includes('（今日已临时加时 +'))
  assert.ok(source.includes('已清除今日临时加时，截止时间已还原。'))
})

test('临时加时摘要与编辑提示居中显示', () => {
  assert.match(css, /\.family-temp-total\{font-size:\.85em[^}]*text-align:center/)
  assert.match(css, /\.family-dialog p\.family-save-hint\{[^}]*text-align:center/)
  assert.match(css, /\.family-temp-msg\{[^}]*text-align:center/)
})
