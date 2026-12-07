import { TOKEN_STORAGE_KEY } from '../constants'

export function getTokens() {
  try {
    const raw = localStorage.getItem(TOKEN_STORAGE_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export function setTokens({ access, refresh }) {
  const current = getTokens() || {}
  const next = {
    access: access ?? current.access,
    refresh: refresh ?? current.refresh,
  }
  localStorage.setItem(TOKEN_STORAGE_KEY, JSON.stringify(next))
  return next
}

export function clearTokens() {
  localStorage.removeItem(TOKEN_STORAGE_KEY)
}

export function getAccessToken() {
  return getTokens()?.access ?? null
}

export function getRefreshToken() {
  return getTokens()?.refresh ?? null
}
