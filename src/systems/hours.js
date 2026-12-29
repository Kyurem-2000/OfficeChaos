import { ADMIN_KEY, CLOSE_HOUR, OPEN_HOUR, UTC_OFFSET_HOURS } from '../data/catalog.js'

const hour = 3_600_000
const day = 24 * hour
export function shift(now, config) {
  const openHour = config?.openHour ?? OPEN_HOUR
  const closeHour = config?.closeHour ?? CLOSE_HOUR
  const timeOfDay = (now + UTC_OFFSET_HOURS * hour) % day
  const midnight = now - timeOfDay
  const opensAt = midnight + openHour * hour
  const open = now >= opensAt && now < midnight + closeHour * hour
  return { open, openHour, closeHour, opensAt }
}
// Active players are welcome at any hour. Idle and offline characters only stay during working hours,
// and an offline one only on the day its player left. The admin is never cleared for being idle.
export function present(record, player, now, config) {
  if (!record || !player) return false
  const today = shift(now, config)
  if (record.live) return today.open || record.status !== 2 || player.key === ADMIN_KEY
  return today.open && record.left >= today.opensAt
}
export function statusOf(record) {
  if (!record) return { color: 'off', label: 'At home' }
  if (!record.live) return { color: 'yellow', label: 'Working (offline)' }
  return [{ color: 'green', label: 'Online' }, { color: 'red', label: 'Gaming' }, { color: 'yellow', label: 'Idle' }][record.status] || { color: 'green', label: 'Online' }
}
export const officeTime = now => {
  const date = new Date(now + UTC_OFFSET_HOURS * hour)
  const h = date.getUTCHours()
  return `${h % 12 || 12}:${String(date.getUTCMinutes()).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`
}
export const hourLabel = h => h % 24 ? `${h % 12 || 12} ${h < 12 ? 'AM' : 'PM'}` : 'midnight'
