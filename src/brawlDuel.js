// The quiz duel clock. It owns one thing: turning wall time into a number the
// charge bar can draw, and stopping that count whenever the child is not really
// looking at the fight. Time is accumulated frame by frame instead of subtracting
// a start stamp, so a backgrounded tab or a confirm dialog opened mid-round costs
// at most one frame rather than the whole window.

export function chargePhase(elapsedMs, limitMs) {
  if (!(limitMs > 0) || !(elapsedMs >= 0)) return 'idle'
  if (elapsedMs >= limitMs) return 'locked'
  return elapsedMs >= limitMs * 0.7 ? 'urgent' : 'winding'
}

const realClock = {
  now: () => performance.now(),
  frame: cb => requestAnimationFrame(cb),
  cancel: id => cancelAnimationFrame(id)
}

export function createDuel({
  host, limitMs, onPhase = () => {}, onExpire = () => {},
  paused = () => false, clock = realClock
}) {
  let total = 0, lastTick = 0, raf = 0, running = false, fired = false, lastPhase = 'idle', held = false
  const blocked = () => held || paused()
  const elapsed = () => running && !blocked() ? total + (clock.now() - lastTick) : total
  const paint = () => {
    const ms = elapsed()
    const phase = chargePhase(ms, limitMs)
    if (host && host.style && typeof host.style.setProperty === 'function') {
      const ratio = limitMs > 0 ? Math.min(1, Math.max(0, ms / limitMs)) : 0
      host.style.setProperty('--charge', ratio.toFixed(3))
      if (host.dataset) host.dataset.phase = phase
    }
    if (phase !== lastPhase) {
      lastPhase = phase
      onPhase(phase)
    }
    if (phase === 'locked' && !fired) {
      fired = true
      onExpire()
    }
  }
  const step = () => {
    if (!running) return
    const now = clock.now()
    if (!blocked()) total += now - lastTick
    lastTick = now
    paint()
    if (running && !fired) raf = clock.frame(step)
  }
  // Freeze the reading and drop the frame queue, so a restart can never leave
  // a second chain accumulating behind the first one.
  const halt = () => {
    if (!running) return
    const now = clock.now()
    if (!blocked()) total += now - lastTick
    lastTick = now
    running = false
    clock.cancel(raf)
  }
  return {
    start() {
      halt()
      total = 0
      fired = false
      lastPhase = 'idle'
      lastTick = clock.now()
      running = true
      paint()
      if (running && !fired) raf = clock.frame(step)
    },
    elapsed,
    remaining: () => Math.max(0, limitMs - elapsed()),
    phase: () => chargePhase(elapsed(), limitMs),
    setPaused(value) {
      if (held === !!value) return
      // Browsers can suspend animation frames for the entire hidden interval.
      // On resume, start a fresh interval, even if no frame ran while hidden.
      const now = clock.now()
      if (running && !blocked()) total += now - lastTick
      lastTick = now
      held = !!value
      if (running) paint()
    },
    attach(el) {
      host = el
      if (running) paint()
    },
    stop() {
      halt()
    }
  }
}
