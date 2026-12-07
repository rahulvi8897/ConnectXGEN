import { format, isToday, isYesterday } from 'date-fns'

export function formatMessageTime(dateString) {
  if (!dateString) return ''
  return format(new Date(dateString), 'h:mm a')
}

export function formatDateSeparator(dateString) {
  const date = new Date(dateString)
  if (isToday(date)) return 'Today'
  if (isYesterday(date)) return 'Yesterday'
  return format(date, 'MMMM d, yyyy')
}

export function formatLastSeen(dateString) {
  if (!dateString) return 'Offline'
  const date = new Date(dateString)
  if (isToday(date)) return `last seen today at ${format(date, 'h:mm a')}`
  if (isYesterday(date)) return `last seen yesterday at ${format(date, 'h:mm a')}`
  return `last seen ${format(date, 'MMM d, yyyy h:mm a')}`
}

export function formatCallTime(dateString) {
  if (!dateString) return ''
  const date = new Date(dateString)
  if (isToday(date)) return `Today, ${format(date, 'h:mm a')}`
  if (isYesterday(date)) return `Yesterday, ${format(date, 'h:mm a')}`
  return format(date, 'MMM d, h:mm a')
}

export function formatDuration(totalSeconds) {
  const m = Math.floor(totalSeconds / 60)
  const s = totalSeconds % 60
  if (m === 0) return `${s}s`
  return `${m}m ${s}s`
}

export function getInitials(name = '') {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('')
}

export function formatFileSize(bytes) {
  if (!bytes) return ''
  const units = ['B', 'KB', 'MB', 'GB']
  let size = bytes
  let unitIndex = 0
  while (size >= 1024 && unitIndex < units.length - 1) {
    size /= 1024
    unitIndex += 1
  }
  return `${size.toFixed(1)} ${units[unitIndex]}`
}
