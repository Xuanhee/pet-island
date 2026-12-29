import {icon} from './icons.js'
import './parents.css'

// A small parent-verification dialog used by star bank actions.
// Resolves {ok:true} only after playLimit.verify(pin) succeeds.
// Resolves {ok:false,cancelled:true} when the dialog is dismissed.
export function askParentPin(control, {
  title = '请家长确认',
  line = '请输入家长密码后再继续。',
  confirmLabel = '确认',
  iconName = 'lock'
} = {}) {
  return new Promise(resolve => {
    let snapshot
    try {
      snapshot = control.snapshot()
    } catch {
      resolve({ok: false, needsPinSetup: true, error: '请先让家长设置家长密码。'})
      return
    }
    if (!snapshot?.hasPin) {
      resolve({ok: false, needsPinSetup: true, error: '请先让家长设置家长密码。'})
      return
    }
    const dialog = document.createElement('dialog')
    dialog.className = 'family-dialog parent-pin'
    dialog.setAttribute('aria-labelledby', 'parent-pin-title')
    dialog.innerHTML =
      '<form novalidate>' +
        '<header><h2 id="parent-pin-title" tabindex="-1">' + icon(iconName) + '<span></span></h2></header>' +
        '<p class="parent-pin-line"></p>' +
        '<label class="family-row" for="parent-pin-input">家长密码' +
          '<input id="parent-pin-input" name="pin" type="password" inputmode="numeric" autocomplete="off" minlength="4" maxlength="6" placeholder="4～6 位数字" required></label>' +
        '<p class="family-error" role="alert"></p>' +
        '<div class="parent-pin-actions">' +
          '<button type="button" class="parent-pin-cancel">取消</button>' +
          '<button type="submit"></button>' +
        '</div>' +
      '</form>'
    const form = dialog.querySelector('form')
    const input = dialog.querySelector('#parent-pin-input')
    const error = dialog.querySelector('.family-error')
    const submit = dialog.querySelector('button[type="submit"]')
    const cancel = dialog.querySelector('.parent-pin-cancel')
    dialog.querySelector('#parent-pin-title span').textContent = title
    dialog.querySelector('.parent-pin-line').textContent = line
    submit.textContent = confirmLabel
    document.body.append(dialog)
    let settled = false

    const finish = value => {
      if (settled) return
      settled = true
      input.value = ''
      try { if (dialog.open) dialog.close() } catch {}
      dialog.remove()
      resolve(value)
    }

    dialog.addEventListener('cancel', ev => {
      ev.preventDefault()
      finish({ok: false, cancelled: true})
    })
    cancel.addEventListener('click', () => finish({ok: false, cancelled: true}))
    form.addEventListener('submit', async ev => {
      ev.preventDefault()
      if (settled || submit.disabled) return
      const pin = input.value.trim()
      if (!/^[0-9]{4,6}$/.test(pin)) {
        error.textContent = '请输入 4～6 位数字家长密码。'
        input.focus()
        return
      }
      error.textContent = ''
      submit.disabled = true
      cancel.disabled = true
      input.disabled = true
      let result
      try {
        result = await control.verify(pin)
      } catch {
        result = {ok: false, error: '暂时无法验证，请稍后再试。'}
      }
      if (result?.ok) {
        finish({ok: true})
        return
      }
      submit.disabled = false
      cancel.disabled = false
      input.disabled = false
      error.textContent = result?.error || '密码不正确，请再试一次。'
      input.value = ''
      input.focus()
    })

    dialog.showModal()
    input.focus()
  })
}
