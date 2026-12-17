import {normalizeAvatar} from './avatar.js'

export function normalizeName(text) {
  const name = typeof text === 'string' ? text.normalize('NFKC').trim() : ''
  return /^[\p{L}\p{N}]{1,6}$/u.test(name) ? name : ''
}

export function normalizeProfile(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  return {...normalizeAvatar(value),name:normalizeName(value.name)||'小岛主'}
}

export function nameOf(s) { return normalizeName(s?.profile?.name) || '小岛主' }
export function islandName(profile) {
  const name = normalizeName(profile?.name)
  return name && name !== '小岛主' ? name+'的爪爪岛' : '爪爪岛'
}
