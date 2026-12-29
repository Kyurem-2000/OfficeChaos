import { disconnect, patch, stamp, watch, write } from '../firebase/database.js'
import { deskFor } from '../world/maps.js'

// Keeps one character in the building in step with the database.
// Losing the connection seats the character at its own desk, shown as working.
// After hours that character is cleared instead (see present() in hours.js).
export function clockIn(uid, player, start, { onGone, onError }) {
  const base = `world/${uid}`
  const sid = Array.from(crypto.getRandomValues(new Uint8Array(6)), byte => byte.toString(36)).join('').slice(0, 12)
  const desk = deskFor(player.desk)
  const state = { floor: start.floor, x: start.x, y: start.y, dir: start.dir, status: 0 }
  let joined = false, stopped = false, timer, sent = 0, dirty = false
  const fail = error => { if (!stopped) onError(error) }
  const flush = () => {
    timer = undefined
    if (!dirty || stopped || !joined) return
    dirty = false; sent = Date.now()
    patch(base, state).catch(fail)
  }
  const queue = now => {
    dirty = true
    if (now) { clearTimeout(timer); timer = undefined; return flush() }
    timer ??= setTimeout(flush, Math.max(0, 240 - (Date.now() - sent)))
  }
  const stops = [
    watch('.info/connected', async connected => {
      if (stopped) return
      if (!connected) { joined = false; return }
      try {
        const { floor, x, y, dir } = desk
        // The rules only accept a disconnect entry for a record that already exists, so write it first.
        await write(base, { ...state, live: true, in: stamp(), sid })
        await disconnect(base).update({ floor, x, y, dir, status: 2, live: false, left: stamp(), in: stamp(), sid })
        if (stopped) return disconnect(base).cancel()
        joined = true
      } catch (error) {
        if (/permission.denied/i.test(`${error.code} ${error.message}`)) stop('removed')
        else fail(error)
      }
    }, fail),
    watch(base, record => {
      if (!joined || stopped) return
      if (!record) stop('removed')
      else if (record.sid !== sid) stop('elsewhere')
    }, fail),
  ]
  function stop(reason) {
    if (stopped) return
    stopped = true
    clearTimeout(timer)
    stops.forEach(end => end())
    disconnect(base).cancel().catch(() => {})
    if (reason) onGone(reason)
  }
  return {
    step(position, now) { Object.assign(state, position); queue(now) },
    status(value) { if (state.status !== value) { state.status = value; queue(true) } },
    async leave() { stop(); await write(base, null) },
    stop,
  }
}
