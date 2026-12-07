export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000/api'
export const WS_BASE_URL = import.meta.env.VITE_WS_BASE_URL || 'ws://127.0.0.1:8000/ws'

export const TOKEN_STORAGE_KEY = 'connectxgen_tokens'
export const THEME_STORAGE_KEY = 'connectxgen_theme'

export const MESSAGE_TYPES = {
  TEXT: 'text',
  IMAGE: 'image',
  VIDEO: 'video',
  AUDIO: 'audio',
  VOICE: 'voice',
  DOCUMENT: 'document',
  SYSTEM: 'system',
}

export const CONVERSATION_TYPES = {
  DIRECT: 'direct',
  GROUP: 'group',
}

export const DELIVERY_STATUS = {
  SENT: 'sent',
  DELIVERED: 'delivered',
  READ: 'read',
}

export const EMOJI_QUICK_REACTIONS = ['👍', '❤️', '😂', '😮', '😢', '🙏']

export const BRAND_COLOR = '#0E7C5A'
export const BRAND_COLOR_DARK = '#075E45'
export const BRAND_COLOR_LIGHT = '#12B886'
export const BRAND_ACCENT = '#34D399'
export const BRAND_MINT = '#A7F3D0'
export const BRAND_GRADIENT = 'linear-gradient(135deg, #064E3B 0%, #0E7C5A 42%, #12B886 100%)'
export const BRAND_GRADIENT_SOFT = 'linear-gradient(135deg, #ECFDF5 0%, #D1FAE5 55%, #A7F3D0 100%)'
export const CHAT_WALLPAPER =
  'radial-gradient(circle at 18% 12%, rgba(18, 184, 134, 0.16), transparent 34%), radial-gradient(circle at 82% 8%, rgba(52, 211, 153, 0.14), transparent 30%), radial-gradient(circle at 50% 100%, rgba(6, 95, 70, 0.12), transparent 42%)'
export const DISAPPEARING_OPTIONS = [
  { value: 0, label: 'Off' },
  { value: 86400, label: '24 hours' },
  { value: 604800, label: '7 days' },
  { value: 7776000, label: '90 days' },
]
