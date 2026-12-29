import {icon} from './icons.js'
import {openAvatarEditor} from './avatarEditor.js'
import {levels} from './game.js'
import './parents.css'
import './onboarding.css'

let running = null

function escapeBlocked(dialog) {
  dialog.addEventListener('cancel', ev => ev.preventDefault())
  dialog.addEventListener('keydown', ev => ev.stopPropagation())
}

function removeDialog(dialog) {
  try { if (dialog.open) dialog.close() } catch {}
  dialog.remove()
}

function welcomeDialog() {
  return new Promise(resolve => {
    const dialog = document.createElement('dialog')
    dialog.className = 'family-dialog onboarding-dialog onboarding-welcome'
    dialog.setAttribute('aria-labelledby', 'onboarding-welcome-title')
    dialog.innerHTML =
      '<form>' +
        '<header><h2 id="onboarding-welcome-title" tabindex="-1">' + icon('star') + '欢迎来到爪爪岛</h2></header>' +
        '<p>第一次上岛，请家长陪小朋友一起完成下面几步设置：</p>' +
        '<ol class="onboarding-steps">' +
          '<li><b>形象和昵称</b><span>给小岛主起个名字，挑一身喜欢的打扮。</span></li>' +
          '<li><b>家长密码和游玩时间</b><span>设置家长密码、每日时长和游玩截止时间。</span></li>' +
          '<li><b>题目难度</b><span>选一个合适的数学题难度。</span></li>' +
          '<li><b>星光时间银行</b><span>完成小任务攒星光，家长可以选择是否允许加时。</span></li>' +
        '</ol>' +
        '<small>设置只保存在本机的这个浏览器里。完成后就可以上岛玩啦。</small>' +
        '<button type="submit">' + icon('check') + '开始设置</button>' +
      '</form>'
    escapeBlocked(dialog)
    const form = dialog.querySelector('form')
    form.addEventListener('submit', ev => {
      ev.preventDefault()
      removeDialog(dialog)
      resolve()
    })
    document.body.append(dialog)
    dialog.showModal()
    dialog.querySelector('h2').focus()
  })
}

function editProfile(s) {
  return new Promise(resolve => {
    openAvatarEditor({
      profile: s.profile,
      first: true,
      onSave(profile) { resolve(profile) }
    })
  })
}

function parentSetupDialog(playLimit) {
  return new Promise(resolve => {
    const dialog = document.createElement('dialog')
    dialog.className = 'family-dialog onboarding-dialog onboarding-parent'
    dialog.setAttribute('aria-labelledby', 'onboarding-parent-title')
    dialog.innerHTML =
      '<form novalidate autocomplete="off">' +
        '<header><h2 id="onboarding-parent-title" tabindex="-1">' + icon('lock') + '家长设置</h2></header>' +
        '<p>请家长设置家长密码和每天的游玩时间。家长密码用来确认任务、成就和设置修改，请记牢并保管好。</p>' +
        '<label class="family-row" for="onboarding-pin">设置家长密码' +
          '<input id="onboarding-pin" type="password" inputmode="numeric" autocomplete="off" minlength="4" maxlength="6" placeholder="4～6 位数字" required></label>' +
        '<label class="family-row" for="onboarding-confirm">确认家长密码' +
          '<input id="onboarding-confirm" type="password" inputmode="numeric" autocomplete="off" minlength="4" maxlength="6" placeholder="再输入一次" required></label>' +
        '<div class="family-limit">' +
          '<label for="onboarding-limit">每日上限 <input type="number" id="onboarding-limit" required inputmode="numeric" min="0" max="120" step="1" value="120"> 分钟</label>' +
          '<div class="family-presets" role="group" aria-label="快速选择分钟数">' +
            [0, 30, 60, 90, 120].map(n => '<button type="button" data-minutes="' + n + '">' + (n || '暂停') + '</button>').join('') +
          '</div><small>设为 0 分钟会暂停游戏；每天最多 120 分钟。</small>' +
          '<div class="family-cutoff">' +
            '<div class="family-cutoff-title"><label for="onboarding-cutoff">每日游玩截止时间</label>' +
              '<label class="family-cutoff-unlimited"><input type="checkbox" id="onboarding-cutoff-unlimited" checked> 不限制</label></div>' +
            '<label class="family-cutoff-time"><input type="time" id="onboarding-cutoff" step="60" value="20:00" aria-label="每日游玩截止时间"> 到点休息</label>' +
            '<small>到截止时间后不能继续玩，也不能再兑换星光时间；不限制则每天零点结束。</small>' +
          '</div>' +
        '</div>' +
        '<p class="family-error" role="alert"></p>' +
        '<button type="submit">' + icon('check') + '保存并继续</button>' +
        '<button type="button" class="onboarding-later">稍后由家长设置</button>' +
      '</form>'
    escapeBlocked(dialog)
    const form = dialog.querySelector('form')
    const pin = dialog.querySelector('#onboarding-pin')
    const confirm = dialog.querySelector('#onboarding-confirm')
    const limit = dialog.querySelector('#onboarding-limit')
    const cutoff = dialog.querySelector('#onboarding-cutoff')
    const unlimited = dialog.querySelector('#onboarding-cutoff-unlimited')
    const error = dialog.querySelector('.family-error')
    const submit = dialog.querySelector('button[type="submit"]')
    let busy = false

    dialog.querySelector('.onboarding-later').onclick = () => {
      if (busy) return
      removeDialog(dialog)
      resolve()
    }
    const highlight = () => {
      for (const b of dialog.querySelectorAll('[data-minutes]')) {
        b.setAttribute('aria-pressed', String(Number(b.dataset.minutes) === limit.valueAsNumber))
      }
    }
    for (const b of dialog.querySelectorAll('[data-minutes]')) {
      b.addEventListener('click', () => { limit.value = b.dataset.minutes; highlight() })
    }
    limit.addEventListener('input', highlight)
    limit.addEventListener('focus', () => limit.select())
    const syncCutoff = () => { cutoff.disabled = unlimited.checked }
    unlimited.addEventListener('change', syncCutoff)
    syncCutoff()
    highlight()

    form.addEventListener('submit', async ev => {
      ev.preventDefault()
      if (busy) return
      const pinValue = pin.value.trim()
      if (!/^[0-9]{4,6}$/.test(pinValue)) return fail('请填写 4～6 位数字家长密码。', pin)
      if (confirm.value.trim() !== pinValue) return fail('两次输入的家长密码不同，请再试一次。', confirm)
      if (!limit.validity.valid || !Number.isInteger(limit.valueAsNumber) || limit.valueAsNumber < 0 || limit.valueAsNumber > 120) {
        return fail('请选择 0～120 之间的整数分钟。', limit)
      }
      let cutoffValue = null
      if (!unlimited.checked) {
        const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(cutoff.value)
        if (!m) return fail('请选择有效的截止时间，或勾选“不限制”。', cutoff)
        cutoffValue = Number(m[1]) * 60 + Number(m[2])
      }
      error.textContent = ''
      busy = true
      submit.disabled = true
      for (const el of form.elements) el.disabled = true
      let result
      try {
        result = await playLimit.configure({pin: pinValue, limit: limit.valueAsNumber, cutoff: cutoffValue})
      } catch {
        result = {ok: false, error: '暂时无法保存，请稍后再试。'}
      }
      busy = false
      submit.disabled = false
      for (const el of form.elements) el.disabled = false
      cutoff.disabled = unlimited.checked
      if (!result?.ok) {
        error.textContent = result?.error || '保存失败，请再试一次。'
        pin.focus()
        pin.select()
        return
      }
      removeDialog(dialog)
      resolve()
    })

    function fail(message, input) {
      error.textContent = message
      input?.focus()
      input?.select?.()
    }

    document.body.append(dialog)
    dialog.showModal()
    pin.focus()
  })
}

function difficultyDialog(s, commit) {
  return new Promise(resolve => {
    const dialog = document.createElement('dialog')
    dialog.className = 'family-dialog onboarding-dialog onboarding-difficulty'
    dialog.setAttribute('aria-labelledby', 'onboarding-difficulty-title')
    const current = Object.hasOwn(levels, s.level) ? s.level : '50'
    dialog.innerHTML =
      '<form>' +
        '<header><h2 id="onboarding-difficulty-title" tabindex="-1">' + icon('math') + '选择题目难度</h2></header>' +
        '<p>选一个现在做起来刚刚好的难度。之后可以在岛上的设置里调整。</p>' +
        '<div class="onboarding-levels" role="radiogroup" aria-label="题目难度">' +
          Object.entries(levels).map(([key, label]) =>
            '<label class="onboarding-level">' +
              '<input type="radio" name="onboarding-level" value="' + key + '"' + (key === current ? ' checked' : '') + '>' +
              '<span>' + label + '</span>' +
            '</label>'
          ).join('') +
        '</div>' +
        '<button type="submit">' + icon('check') + '用这个难度</button>' +
      '</form>'
    escapeBlocked(dialog)
    const form = dialog.querySelector('form')
    form.addEventListener('submit', ev => {
      ev.preventDefault()
      const picked = dialog.querySelector('input[name="onboarding-level"]:checked')?.value
      if (!Object.hasOwn(levels, picked)) return
      s.level = picked
      commit?.()
      removeDialog(dialog)
      resolve()
    })
    document.body.append(dialog)
    dialog.showModal()
    dialog.querySelector('input[name="onboarding-level"]:checked')?.focus()
  })
}

function finishDialog() {
  return new Promise(resolve => {
    const dialog = document.createElement('dialog')
    dialog.className = 'family-dialog onboarding-dialog onboarding-finish'
    dialog.setAttribute('aria-labelledby', 'onboarding-finish-title')
    dialog.innerHTML =
      '<form>' +
        '<header><h2 id="onboarding-finish-title" tabindex="-1">' + icon('star') + '都设置好啦！</h2></header>' +
        '<p>每天有 3 个星光任务，完成后请家长确认。家长可以在「设置 → 家长后台」自定义任务和成就。星光加时默认关闭。</p>' +
        '<button type="submit">' + icon('paw') + '上岛玩</button>' +
      '</form>'
    escapeBlocked(dialog)
    const form = dialog.querySelector('form')
    form.addEventListener('submit', ev => {
      ev.preventDefault()
      removeDialog(dialog)
      resolve()
    })
    document.body.append(dialog)
    dialog.showModal()
    dialog.querySelector('button[type="submit"]').focus()
  })
}

/**
 * Run the first-run onboarding after the title's PLAY button.
 * Existing profile / parent settings are reused when the flow is resumed after
 * an interruption; completed steps are never asked for twice.
 * Returns a Promise that resolves once the player is ready to enter the island.
 */
export function runOnboarding({getState, playLimit, commit, onProfile, onComplete}) {
  if (running) return running
  running = (async () => {
    try {
      await welcomeDialog()
      let s = getState()
      if (!s.profile?.name) {
        const profile = await editProfile(s)
        onProfile?.(profile)
        s = getState()
      }
      if (!playLimit.snapshot().hasPin) await parentSetupDialog(playLimit)
      await difficultyDialog(s, commit)
      await finishDialog()
      onComplete?.()
    } finally {
      running = null
    }
  })()
  return running
}
