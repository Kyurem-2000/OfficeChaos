export const $ = (selector, root = document) => root.querySelector(selector)
export const $$ = (selector, root = document) => [...root.querySelectorAll(selector)]
export const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[char])

export const nick = player => esc(player?.name || 'Former coworker')
export const seconds = ms => Math.max(0, Math.ceil(ms / 1000))
export const clock = ms => {
  const s = seconds(ms)
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}
export const random = length => {
  const range = 2 ** 32
  const limit = range - (range % length)
  const buffer = new Uint32Array(1)
  do { globalThis.crypto.getRandomValues(buffer) } while (buffer[0] >= limit)
  return buffer[0] % length
}
export const shuffled = values => {
  const result = [...values]
  for (let i = result.length - 1; i > 0; i--) {
    const j = random(i + 1)
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}
