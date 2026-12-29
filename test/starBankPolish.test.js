import test from 'node:test'
import assert from 'node:assert/strict'
import Module from 'node:module'
import {readFileSync} from 'node:fs'
import {askFirst} from '../src/confirm.js'

// playClock.js imports its stylesheet for Vite; load them CSS-less here
// (same trick as test/starBankInteriorRevision.test.js) so the pure UI wiring can
// be exercised without a bundler or new dependencies.
function cssless(url, context, next) {
  return url.endsWith('.css') ? {format: 'module', source: '', shortCircuit: true} : next(url, context)
}
const hook = Module.registerHooks?.({load: cssless})
if (!hook) Module.register('data:text/javascript,' + encodeURIComponent('export ' + cssless))
const {createPlayClock} = await import('../src/playClock.js')
hook?.deregister?.()

// 仓库里部分文件是 CRLF；统一成 LF 再做源码断言，避免换行符干扰。
const source = file => readFileSync(new URL('../src/' + file, import.meta.url), 'utf8').replace(/\r\n/g, '\n')

// ---------------------------------------------------------------------------
// 1) askFirst：默认仍朗读；{speak:false} 时彻底静默
// ---------------------------------------------------------------------------

const CANCEL_PROMPT = ['back', '要取消这个任务吗？', '取消后会回到今天的任务列表，任务下次还可以重新开始。', '取消任务']

function speechSpy() {
  const spoken = []
  const previous = {
    synth: Object.getOwnPropertyDescriptor(globalThis, 'speechSynthesis'),
    utterance: Object.getOwnPropertyDescriptor(globalThis, 'SpeechSynthesisUtterance')
  }
  class FakeUtterance {
    constructor(text) { this.text = text }
  }
  const synth = {
    getVoices: () => [{localService: true, lang: 'zh-CN', name: '小岛朗读'}],
    // 同步结束，避免 say() 的兜底计时器挂住测试进程。
    speak: utterance => { spoken.push(utterance.text); utterance.onend?.() },
    cancel: () => {},
    addEventListener: () => {},
    removeEventListener: () => {}
  }
  Object.defineProperty(globalThis, 'speechSynthesis', {value: synth, configurable: true, writable: true})
  Object.defineProperty(globalThis, 'SpeechSynthesisUtterance', {value: FakeUtterance, configurable: true, writable: true})
  return {
    spoken,
    restore() {
      if (previous.synth) Object.defineProperty(globalThis, 'speechSynthesis', previous.synth)
      else delete globalThis.speechSynthesis
      if (previous.utterance) Object.defineProperty(globalThis, 'SpeechSynthesisUtterance', previous.utterance)
      else delete globalThis.SpeechSynthesisUtterance
    }
  }
}

function promptBox() {
  const start = {disabled: false}
  return {
    innerHTML: '',
    open: false,
    attributes: {},
    setAttribute(name, value) { this.attributes[name] = value },
    querySelector() { return start },
    showModal() { this.open = true },
    close() { this.open = false }
  }
}

function tap(box, act) {
  box.onclick({stopPropagation() {}, target: {closest: () => ({dataset: {act}})}})
}

test('askFirst speaks by default, stays silent with {speak:false}, and other confirmations keep speaking', t => {
  const timers = new Map()
  let nextTimer = 1
  t.mock.method(globalThis, 'setTimeout', (fn, ms) => {
    const id = nextTimer++
    timers.set(id, {fn, ms})
    return id
  })
  t.mock.method(globalThis, 'clearTimeout', id => { timers.delete(id) })
  const speech = speechSpy()
  try {
    // 默认行为（其它 askFirst 调用）：朗读 line，并保留「再听一遍」。
    const box = promptBox()
    let accepted = 0
    askFirst(box, CANCEL_PROMPT, () => { accepted++ })
    assert.equal(box.open, true)
    assert.deepEqual(speech.spoken, [CANCEL_PROMPT[2]])
    assert.ok(box.innerHTML.includes('data-act="listenAsk"') && box.innerHTML.includes('再听一遍'))
    assert.ok(box.innerHTML.includes('data-act="acceptAsk"') && box.innerHTML.includes('data-act="cancelAsk"'))
    tap(box, 'listenAsk')
    assert.deepEqual(speech.spoken, [CANCEL_PROMPT[2], CANCEL_PROMPT[2]])
    const wait = [...timers.values()].find(item => item.ms === 400)
    assert.ok(wait, '默认模式保留 400ms 确认防抖')
    wait.fn()
    tap(box, 'acceptAsk')
    assert.equal(accepted, 1)
    assert.equal(box.open, false)

    // 静默模式（星光任务取消确认）：不朗读、不显示/响应「再听一遍」，流程不变。
    const quietBox = promptBox()
    let quietAccepted = 0
    speech.spoken.length = 0
    timers.clear()
    askFirst(quietBox, CANCEL_PROMPT, () => { quietAccepted++ }, {speak: false})
    assert.equal(quietBox.open, true)
    assert.deepEqual(speech.spoken, [], '静默模式不能调用 say()')
    assert.ok(!quietBox.innerHTML.includes('listenAsk'), '静默模式不渲染再听一遍按钮')
    assert.ok(!quietBox.innerHTML.includes('再听一遍'))
    assert.ok(quietBox.innerHTML.includes('data-act="acceptAsk"'))
    assert.ok(quietBox.innerHTML.includes('data-act="cancelAsk"'))
    // 即使残留的 listenAsk 事件误触，静默模式也不应朗读。
    tap(quietBox, 'listenAsk')
    assert.deepEqual(speech.spoken, [])
    const quietWait = [...timers.values()].find(item => item.ms === 400)
    assert.ok(quietWait)
    quietWait.fn()
    tap(quietBox, 'acceptAsk')
    assert.equal(quietAccepted, 1)
    assert.equal(quietBox.open, false)
  } finally {
    speech.restore()
  }
})

// ---------------------------------------------------------------------------
// 2) playClock 加号：可回调、无回调不渲染、随 root 显隐
// ---------------------------------------------------------------------------

function fakeDom() {
  const appended = []
  const documentListeners = []
  class Element {
    constructor(tag) {
      this.tagName = String(tag).toUpperCase()
      this.attributes = {}
      this.classList = (() => {
        const set = new Set()
        return {
          add(...names) { for (const name of names) set.add(name) },
          remove(...names) { for (const name of names) set.delete(name) },
          contains: name => set.has(name),
          toggle(name, force) {
            const next = force === undefined ? !set.has(name) : !!force
            if (next) set.add(name); else set.delete(name)
            return next
          }
        }
      })()
      this.hidden = false
      this.textContent = ''
      this.className = ''
      this.offsetWidth = 0
      this.listeners = {}
      this._html = ''
      this._queries = {}
    }
    set innerHTML(value) { this._html = String(value); this._queries = {} }
    get innerHTML() { return this._html }
    setAttribute(name, value) { this.attributes[name] = String(value) }
    getAttribute(name) { return Object.hasOwn(this.attributes, name) ? this.attributes[name] : null }
    addEventListener(type, listener) { (this.listeners[type] ||= []).push(listener) }
    querySelector(selector) {
      if (selector.startsWith('[data-clock-')) return null
      const name = selector.replace(/^\./, '')
      if (!new RegExp('class="[^"]*\\b' + name + '\\b').test(this._html)) return null
      if (!this._queries[selector]) {
        const node = new Element(name === 'play-clock-add' ? 'button' : 'span')
        if (name === 'play-bubble') node.hidden = true
        this._queries[selector] = node
      }
      return this._queries[selector]
    }
  }
  const document = {
    hidden: false,
    createElement: tag => new Element(tag),
    body: {append: node => { appended.push(node) }},
    addEventListener: (type, listener) => { documentListeners.push([type, listener]) },
    querySelector: () => null
  }
  return {document, appended, documentListeners}
}

test('playClock plus button calls onAddTime and hides together with the clock', () => {
  const dom = fakeDom()
  const before = {
    document: Object.getOwnPropertyDescriptor(globalThis, 'document'),
    raf: Object.getOwnPropertyDescriptor(globalThis, 'requestAnimationFrame'),
    caf: Object.getOwnPropertyDescriptor(globalThis, 'cancelAnimationFrame')
  }
  const frames = new Map()
  let nextFrame = 1
  Object.defineProperty(globalThis, 'document', {value: dom.document, configurable: true, writable: true})
  Object.defineProperty(globalThis, 'requestAnimationFrame', {
    value: fn => { const id = nextFrame++; frames.set(id, fn); return id }, configurable: true, writable: true
  })
  Object.defineProperty(globalThis, 'cancelAnimationFrame', {
    value: id => { frames.delete(id) }, configurable: true, writable: true
  })
  const restore = () => {
    if (before.document) Object.defineProperty(globalThis, 'document', before.document); else delete globalThis.document
    if (before.raf) Object.defineProperty(globalThis, 'requestAnimationFrame', before.raf); else delete globalThis.requestAnimationFrame
    if (before.caf) Object.defineProperty(globalThis, 'cancelAnimationFrame', before.caf); else delete globalThis.cancelAnimationFrame
  }
  try {
    // 不传 onAddTime：不渲染加号（没有可点的空按钮）。
    const bare = createPlayClock()
    assert.equal(dom.appended.at(-1), bare.root)
    assert.ok(!bare.root.innerHTML.includes('play-clock-add'))
    assert.equal(bare.root.querySelector('.play-clock-add'), null)
    assert.equal(typeof bare.update, 'function')

    // 传 onAddTime：小圆按钮 + 无障碍标签 + 点击 stopPropagation 后调用回调。
    let opened = 0, readings = 0
    const clock = createPlayClock({onAddTime: () => { opened++ }, onReadTime: () => { readings++ }})
    const chip = clock.root.querySelector('.play-clock-chip')
    chip.listeners.click[0]({stopPropagation() {}})
    assert.equal(readings, 1)
    const add = clock.root.querySelector('.play-clock-add')
    assert.ok(add, '加号按钮缺失')
    assert.match(clock.root.innerHTML, /<button type="button" class="play-clock-add" aria-label="用星光兑换游玩时间"/)
    assert.match(clock.root.innerHTML, /class="play-clock-add-face"[^>]*>＋<\/span>/)
    assert.equal(add.listeners.click.length, 1)
    let stopped = false
    add.listeners.click[0]({stopPropagation() { stopped = true }})
    assert.equal(opened, 1)
    assert.equal(stopped, true, '点击加号要 stopPropagation')

    // 与 root 一起显隐：初始隐藏 → 普通页/银行房间可见 → 标题/任务锁定/休息/存储异常隐藏。
    const state = {storageOk: true, locked: false, remainingMs: 60 * 60000, day: '2026-12-18', limit: 120}
    assert.equal(clock.root.hidden, true)
    clock.update(state, true)
    assert.equal(clock.root.hidden, false)
    assert.equal(clock.root.classList.contains('warning'), false)
    assert.equal(clock.root.classList.contains('final'), false)

    clock.update(state, false) // main.js: !opening && !state.paused → 标题 / 任务锁定时为 false
    assert.equal(clock.root.hidden, true)
    clock.update({...state, locked: true, lockedReason: 'exhausted'}, true) // 休息 / 锁定
    assert.equal(clock.root.hidden, true)
    clock.update({...state, locked: true, lockedReason: 'cutoff', canRedeem: false}, true)
    assert.equal(clock.root.hidden, true)
    clock.update({...state, storageOk: false}, true)
    assert.equal(clock.root.hidden, true)

    // 最后 10 秒：warning / final 仍照旧高亮，加号还在 root 里随之显隐。
    clock.update({...state, remainingMs: 30 * 1000}, true)
    assert.equal(clock.root.hidden, false)
    assert.equal(clock.root.classList.contains('warning'), true)
    assert.equal(clock.root.classList.contains('final'), false)
    clock.update({...state, remainingMs: 5 * 1000}, true)
    assert.equal(clock.root.classList.contains('final'), true)
    assert.equal(clock.root.querySelector('.play-clock-add'), add)
    clock.update(state, false)
    assert.equal(clock.root.hidden, true)
  } finally {
    restore()
  }
})

// ---------------------------------------------------------------------------
// 3) 源码 / CSS 静态约束
// ---------------------------------------------------------------------------

test('playClock plus is a 44px hit target with a 32px face, focus ring and pointer-events', () => {
  const js = source('playClock.js')
  const css = source('playClock.css')

  assert.match(js, /export function createPlayClock\(\{onAddTime, onReadTime\} = \{\}\)/)
  assert.match(js, /const canAddTime = typeof onAddTime === 'function'/)
  assert.ok(js.includes('aria-label="用星光兑换游玩时间"'))
  assert.ok(js.includes('type="button" class="play-clock-add"'))
  assert.ok(js.includes('ev.stopPropagation()'))
  assert.ok(js.includes('onAddTime()'))
  assert.ok(js.includes('const addButton = root.querySelector(\'.play-clock-add\')'))
  assert.ok(js.includes("if (addButton) {"))
  // 原有接口保留：update(state, show) / root / update 的可见性条件不变。
  assert.ok(js.includes('return {update, root}'))
  assert.ok(js.includes('visible = Boolean(show && state && state.storageOk && !state.locked)'))

  assert.match(css, /\.play-clock-row\{[^}]*display:inline-flex[^}]*pointer-events:none/s)
  assert.match(css, /\.play-clock-add\{[^}]*width:44px[^}]*height:44px[^}]*min-width:44px[^}]*min-height:44px/s)
  assert.match(css, /\.play-clock-add\{[^}]*pointer-events:auto/s)
  assert.match(css, /\.play-clock-add\{[^}]*border-radius:50%/s)
  assert.match(css, /\.play-clock-add-face\{[^}]*width:32px[^}]*height:32px/s)
  assert.match(css, /\.play-clock-add:focus-visible\{[^}]*outline:4px solid/s)
  assert.match(css, /\.play-clock\.final \.play-clock-add-face\{/)
  assert.match(css, /@media\(hover:hover\)\{[^}]*\.play-clock-add:hover:not\(:disabled\)/s)
})

test('main.js auto-speaks only the star-bank welcome and two intros, plus manual task/achievement speakers', () => {
  const main = source('main.js')

  // 2026-12-24：进入银行房间自动欢迎；只有任务/成就通用介绍自动读，其余星页面静默。
  assert.ok(main.includes("STAR_BANK_WELCOME, taskSpeech, achievementSpeech"))
  assert.ok(main.includes('read=STAR_BANK_WELCOME'))
  assert.ok(main.includes('let bankWelcomeDone=false'))
  assert.ok(main.includes("if(page!=='bank'&&room!=='bank')bankWelcomeDone=false"))
  assert.ok(main.includes("if(speak&&!bankWelcomeDone){say(read);bankWelcomeDone=true}"))
  assert.ok(main.includes("if(speak&&detail.autoRead)say(detail.autoRead)"))
  assert.ok(main.includes("if(speak&&(current!=='starBank'||previous!=='tasks')&&detail.autoRead)say(detail.autoRead)"))
  assert.ok(main.includes("if(speak&&!(current==='starBank'&&previous.startsWith('ach-'))&&detail.autoRead)say(detail.autoRead)"))
  assert.match(main,/previous\.startsWith\('ach-'\)[\s\S]{1,120}else if\(speak\)\{[^}]*hush\(\)/)
  assert.ok(!/read=detail\.read\s*\n\s*if\(speak\)say\(read\)/.test(main))
  // 单独点每条任务/成就的喇叭才读；静音时先开声音，再调用对应文本。
  assert.ok(main.includes("case 'taskSpeak':{"))
  assert.ok(main.includes("case 'achSpeak':{"))
  assert.ok(main.includes('say(taskSpeech(task))'))
  assert.ok(main.includes('say(achievementSpeech(achievement,today()))'))
  assert.ok(main.includes("if(act!=='taskFinish'&&act!=='taskSpeak')return"), '任务执行页也要允许手动喇叭动作')
  assert.ok(/case 'taskSpeak':\{[\s\S]*?if\(!s\.sound\)\{s\.sound=true;configureAudio\(s\);commit\(\)\}[\s\S]*?say\(taskSpeech\(task\)\)/.test(main))
  assert.ok(/case 'achSpeak':\{[\s\S]*?if\(!s\.sound\)\{s\.sound=true;configureAudio\(s\);commit\(\)\}[\s\S]*?say\(achievementSpeech\(achievement,today\(\)\)\)/.test(main))
  // 任务完成 / 成就 / 兑换成功（两处）不再带 voice 参数。
  assert.ok(!main.includes("'任务完成啦，星光 +'"))
  assert.ok(!main.includes("'成就达成啦，星光 +'"))
  assert.ok(!main.includes("'兑换成功，今天增加 '+minutes+' 分钟游玩时间。'"))
  assert.ok(main.includes("message('任务完成！星光 +'+result.reward,'star',2400)"))
  assert.ok(main.includes("message('成就达成！星光 +'+result.reward,'star',2500)"))
  assert.ok(main.includes("if(!quiet)message('兑换成功！今天增加 '+minutes+' 分钟游玩时间','star',2700)"))
  assert.ok(main.includes("message('兑换成功！今天增加 '+minutes+' 分钟游玩时间','star',2800)"))
  // 到达星光时间银行的到站提示同样不带 voice（其它地点仍保留 point.line 朗读）。
  assert.ok(main.includes("else if(k==='bank')message(point.name+'到啦！',point.icon,1750)"))
  assert.ok(main.includes("else message(k==='mist'?'30 级雾散':point.name,point.icon,1750,point.line)"))
  // 任务取消确认静默；其它 askFirst 仍按默认朗读。
  assert.ok(main.includes("askFirst(askBox,['back','要取消这个任务吗？','取消后会回到今天的任务列表，任务下次还可以重新开始。','取消任务'],()=>run('taskCancel',true),{speak:false})"))
  assert.ok(main.includes("askFirst(askBox,prompt,()=>run(value,true))"))
  assert.ok(main.includes("askFirst(askBox,confirmation(s,act,k,page),()=>run('play:'+k,true))"))
  // 旧的通用 say 动作仍不覆盖星光页面（新喇叭走 taskSpeak / achSpeak 专用动作）。
  assert.ok(main.includes("if(['bank','starTasks','taskLock','starBank'].includes(page))break"))
  assert.ok(!main.includes("if(room==='bank'||['bank','starTasks','taskLock','starBank'].includes(page))break"))
  // 音效 / 音乐 / 其它页面朗读保留。
  assert.ok((main.match(/play\('starEarn'\)/g) || []).length >= 3)
  assert.ok(main.includes("play('owl')"))
  assert.ok(main.includes('say(skillSpeech[Number(k)])'))
  assert.ok(main.includes("say('欢迎光临！点机器人，看看有什么好东西吧！')"))
  assert.ok(main.includes("say('出发啦！')"))
  // 语音审计修复：玩具箱「再听一遍」与确认弹窗「再听一遍」在静音时先开声音。
  assert.ok(main.includes("if(act==='toyVoice'){\n    if(!s.sound){s.sound=true;configureAudio(s);commit()}\n    say(toyRead);return\n  }"))
  const askBoxClick = main.indexOf('askBox.addEventListener(\'click\'')
  assert.ok(askBoxClick >= 0, 'askFirst listen button gets a capture handler that enables sound first')
  const askBoxChunk = main.slice(askBoxClick, askBoxClick + 320)
  assert.ok(askBoxChunk.includes("closest?.('[data-act=\"listenAsk\"]')"))
  assert.ok(askBoxChunk.includes('s.sound=true'))
  assert.ok(askBoxChunk.includes('configureAudio(s)'))
  assert.ok(askBoxChunk.includes('},true)'))
  // playClock 传入 onAddTime 回调；已有原生 dialog[open] 时忽略；不加回调的旧调用不再存在。
  assert.ok(main.includes('const playClock=createPlayClock({onAddTime:()=>{'))
  assert.ok(main.includes("if(document.querySelector('dialog[open]'))return"))
  assert.ok(main.includes('openRestExchange()'))
  assert.ok(!main.includes('createPlayClock()'))
})

test('confirm.js keeps askFirst backwards compatible and supports the silent option', () => {
  const confirm = source('confirm.js')
  assert.ok(confirm.includes('export function askFirst(box,prompt,accept,options={})'))
  assert.ok(confirm.includes('const speak=options?.speak!==false'))
  assert.ok(confirm.includes("(speak?ib('listenAsk','speak','再听一遍','listen'):'')"))
  assert.ok(confirm.includes("if(id==='listenAsk'){if(speak)say(line)}"))
  assert.ok(confirm.includes('if(speak)say(line)'))
  // 原签名三参调用仍成立（第四参数有默认值）。
  assert.match(confirm, /export function askFirst\(box,prompt,accept,options=\{\}\)\{\n  const speak=options\?\.speak!==false\n/)
})

test('only the authenticated family panel opens bank settings, with no debug gate', () => {
  assert.doesNotMatch(source('main.js') + source('parents.js'), /installGm|onGm|family-gm|clearTodayUsage/)
  assert.doesNotMatch(source('onboarding.js'), /openBankSettings|starSettings/)
  assert.equal(source('main.js').match(/starSettings\.open\(/g)?.length, 1)
})
