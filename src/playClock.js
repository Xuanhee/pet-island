import {clockMarkup, clockHandAngles} from './clock.js'
import {CLOCK_MESSAGES, CLOCK_NOTICE_MS, CLOCK_UI, clockChipLabel, clockChipText, finalNotice, playClockStage} from './playClockRules.js'
import {play as playSound} from './sound.js'
import './playClock.css'

// Countdown under the top-left avatar and its speech-bubble notices.
// update(state, visible) is driven by main.js#syncLimit, once per playLimit tick.
// The whole widget lives at the end of <body> as a manual popover, so it sits in
// the browser's top layer above page masks and panels.
// onAddTime（可选）：chip 旁小 ＋ 按钮的回调，用来打开星光兑换窗口；
// 不传时不会渲染该按钮。按钮在 root 内，随 update(state, show) 一起隐藏。
export function createPlayClock({onAddTime, onReadTime} = {}) {
  const canReadTime = typeof onReadTime === 'function'
  const canAddTime = typeof onAddTime === 'function'
  const root = document.createElement('div')
  root.className = 'play-clock'
  root.hidden = true
  const hasPopover = typeof root.showPopover === 'function'
  if (hasPopover) root.setAttribute('popover', 'manual')
  root.innerHTML =
    '<div class="play-clock-row">' +
      (canReadTime
        ? '<button type="button" class="play-clock-chip" title="' + CLOCK_UI.readTime + '">'
        : '<span class="play-clock-chip" role="timer" aria-live="off">') +
        clockMarkup() + '<span class="play-clock-text"></span>' +
      (canReadTime ? '</button>' : '</span>') +
      (canAddTime
        ? '<button type="button" class="play-clock-add" aria-label="' + CLOCK_UI.addTime + '" title="' + CLOCK_UI.addTime + '">' +
            '<span class="play-clock-add-face" aria-hidden="true">＋</span></button>'
        : '') +
    '</div>' +
    '<div class="play-bubble" role="status" aria-live="polite" hidden></div>'
  document.body.append(root)

  const chip = root.querySelector('.play-clock-chip')
  const label = root.querySelector('.play-clock-text')
  const bubble = root.querySelector('.play-bubble')
  const hourHand = root.querySelector('[data-clock-hour]')
  const minuteHand = root.querySelector('[data-clock-minute]')
  if (canReadTime) {
    chip.addEventListener('click', ev => {
      ev.stopPropagation()
      onReadTime()
    })
  }
  const addButton = root.querySelector('.play-clock-add')
  if (addButton) {
    addButton.addEventListener('click', ev => {
      ev.stopPropagation()
      onAddTime()
    })
  }

  let key = ''
  let stage = -1
  let timer = 0
  let kind = ''
  let visible = false
  let baseRemaining = 0
  let baseAt = 0
  let raf = 0
  let shownText = ''
  let shownRoot = false
  let popoverOpen = false

  // Re-entering the top layer last puts the clock above any dialog/backdrop
  // that was opened after it. Manual popovers do not light-dismiss.
  function promote() {
    if (!hasPopover) return
    try {
      if (popoverOpen) root.hidePopover()
      root.showPopover()
      popoverOpen = true
    } catch { popoverOpen = false }
  }

  // The hunger pill (`.hunger-tag`) hangs below `.status` and used to land on
  // top of this clock. Rather than hard-coding its height — which changes with
  // the locale, the pet's name and the viewport — measure it and push the clock
  // down by exactly that much. Re-runs on resize, on locale switch and whenever
  // the pill appears, disappears or re-wraps.
  const GAP = 8
  let liftObserver = null
  let lastTag = null
  let lastLift = -1
  function syncLift() {
    // A hidden element has no box, so measuring it would yield a bogus lift.
    // update() re-runs this right after the clock is shown.
    if (root.hidden) return
    const tag = document.querySelector('.hunger-tag')
    if (!tag) {
      if (lastLift !== 0) {
        lastLift = 0
        root.style.setProperty('--clock-lift', '0px')
      }
      lastTag = null
      return
    }
    // To find the clock's natural top we have to zero the lift first.
    root.style.setProperty('--clock-lift', '0px')
    const baseTop = root.getBoundingClientRect().top
    const tagBottom = tag.getBoundingClientRect().bottom
    const lift = Math.max(0, Math.round(tagBottom + GAP - baseTop))
    if (lift === lastLift && tag === lastTag) {
      root.style.setProperty('--clock-lift', lift + 'px')
      return
    }
    lastLift = lift
    lastTag = tag
    root.style.setProperty('--clock-lift', lift + 'px')
  }
  function watchLift() {
    if (typeof ResizeObserver !== 'function') return
    if (liftObserver) return
    liftObserver = new ResizeObserver(() => syncLift())
    const status = document.querySelector('.status')
    if (status) liftObserver.observe(status)
    const tag = document.querySelector('.hunger-tag')
    if (tag) liftObserver.observe(tag)
  }
  // A wider viewport changes --hud, so the clock's natural top moves even when
  // the pill's own box does not. Listen from the start so a resize that lands
  // before the first tick is still honoured.
  addEventListener('resize', syncLift, {passive: true})

  function setRootShown(show) {
    if (show === shownRoot) return
    shownRoot = show
    if (show) {
      root.hidden = false
      promote()
      syncLift()
      watchLift()
    } else {
      if (hasPopover && popoverOpen) {
        try { root.hidePopover() } catch {}
        popoverOpen = false
      }
      root.hidden = true
    }
  }

  function hideBubble() {
    if (timer) { clearTimeout(timer); timer = 0 }
    bubble.hidden = true
    bubble.classList.remove('show', 'final')
    bubble.textContent = ''
    kind = ''
  }

  function showNotice(text, nextKind) {
    if (timer) { clearTimeout(timer); timer = 0 }
    playSound('remind')
    bubble.textContent = text
    bubble.hidden = false
    bubble.classList.toggle('final', nextKind === 'final')
    // Restart the pop/shake animation even when a later stage replaces the bubble.
    bubble.classList.remove('show')
    void bubble.offsetWidth
    bubble.classList.add('show')
    promote()
    kind = nextKind
    if (nextKind === 'milestone') {
      timer = setTimeout(() => {
        timer = 0
        if (kind === 'milestone') hideBubble()
      }, CLOCK_NOTICE_MS)
    }
  }

  function paint(remaining) {
    const text = clockChipText(remaining)
    if (text !== shownText) {
      shownText = text
      label.textContent = text
      chip.setAttribute('aria-label', clockChipLabel(remaining, canReadTime))
    }
    root.classList.toggle('warning', remaining <= 60 * 1000)
    root.classList.toggle('final', remaining <= 10 * 1000)
  }

  function apply(remaining) {
    paint(remaining)
    const next = playClockStage(remaining)
    if (next > stage) {
      stage = next
      if (next === 4) showNotice(finalNotice(remaining), 'final')
      else if (next > 0) showNotice(CLOCK_MESSAGES[next], 'milestone')
    } else if (next < stage) {
      stage = next
      hideBubble()
    } else if (next === 4 && kind === 'final') {
      // Update the digits every second without restarting the pop-in or chime.
      // If a dialog was opened meanwhile, re-enter the top layer so the bubble
      // stays above its backdrop.
      const text = finalNotice(remaining)
      if (bubble.textContent !== text) {
        bubble.textContent = text
        if (document.querySelector('dialog[open]')) promote()
      }
    }
  }

  // The playLimit store only ticks about once a second. Estimate between ticks
  // with rAF so the last-ten-seconds digits step 10, 9, 8 ... without skipping.
  function loop() {
    raf = 0
    if (!visible) return
    const remaining = Math.max(0, baseRemaining - (performance.now() - baseAt))
    apply(remaining)
    raf = requestAnimationFrame(loop)
  }

  function stopLoop() {
    if (raf) { cancelAnimationFrame(raf); raf = 0 }
  }

  function reset() {
    stage = -1
    hideBubble()
  }

  // A dialog opening later would otherwise sit above the popover. Dialogs fire
  // `toggle` when their open state changes; re-enter the top layer last.
  document.addEventListener('toggle', ev => {
    const target = ev.target
    if (shownRoot && target?.tagName === 'DIALOG' && target.open) promote()
  }, true)

  function update(state, show) {
    visible = Boolean(show && state && state.storageOk && !state.locked)
    if (!visible) {
      setRootShown(false)
      stopLoop()
      if (key || stage !== -1) { key = ''; reset() }
      return
    }
    setRootShown(true)
    // The local clock and the play allowance are independent. Only move the
    // hands on the ~1 s store tick, never on each animation frame.
    const {hour, minute} = clockHandAngles()
    hourHand?.setAttribute('transform', 'rotate(' + hour.toFixed(2) + ' 50 50)')
    minuteHand?.setAttribute('transform', 'rotate(' + minute.toFixed(2) + ' 50 50)')
    baseRemaining = Math.max(0, state.remainingMs)
    baseAt = performance.now()
    const nextKey = (state.day || '') + '|' + (state.limit ?? '')
    if (nextKey !== key) {
      key = nextKey
      reset()
    }
    apply(baseRemaining)
    // The pill can appear or vanish mid-session (the pet gets hungry, or gets
    // fed), and the store tick is the cheapest place to notice that.
    syncLift()
    watchLift()
    if (!raf) raf = requestAnimationFrame(loop)
  }

  return {update, root}
}
