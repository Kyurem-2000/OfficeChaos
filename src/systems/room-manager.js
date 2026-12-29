import { disconnect, key, read, stamp, watch, write } from '../firebase/database.js'
import { random } from '../utils/ui.js'

const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
export const roomCodePattern = /^[A-HJ-NP-Z2-9]{6}$/
const location = code => `rooms/${code}`
const member = profile => ({ name: profile.name, ready: false })

export async function createRoom(uid, profile, game, now) {
  for (let attempt = 0; attempt < 5; attempt++) {
    const code = Array.from({ length: 6 }, () => alphabet[random(alphabet.length)]).join('')
    try {
      await write(location(code), { created: now, host: uid, game, members: { [uid]: member(profile) } })
      return code
    } catch (error) {
      if (!/permission.denied/i.test(`${error.code} ${error.message}`)) throw error
    }
  }
  throw new Error('Could not reserve a room code. Check Firebase rules or try again.')
}

export async function joinRoom(input, uid, profile) {
  const code = input.trim().toUpperCase()
  if (!roomCodePattern.test(code)) throw new Error('That invite link isn’t valid.')
  const own = `${location(code)}/members/${uid}`
  if (await read(own)) return code
  try { await write(own, member(profile)) }
  catch (error) {
    if (!/permission.denied/i.test(`${error.code} ${error.message}`)) throw error
    throw new Error('That table is busy. Wait for the current match to finish.')
  }
  return code
}

export function openRoom(code, uid, change, error) {
  const base = location(code)
  const state = { host: null, game: null, members: {}, presence: {}, active: null, scores: {}, loaded: false }
  const pending = new Set(['host', 'game', 'members', 'presence', 'active', 'scores'])
  const connection = `${base}/presence/${uid}/${key(`${base}/presence/${uid}`)}`
  let closed = false
  let ticket = 0
  const cleanup = [...pending].map(field => watch(`${base}/${field}`, value => {
    state[field] = value ?? (['host', 'game', 'active'].includes(field) ? null : {})
    pending.delete(field)
    state.loaded = !pending.size
    change(state)
  }, error))
  cleanup.push(watch('.info/connected', async connected => {
    const generation = ++ticket
    if (!connected || closed) return
    try {
      await disconnect(connection).remove()
      if (!closed && generation === ticket) await write(connection, true)
    } catch (cause) {
      if (!closed && generation === ticket) error(cause)
    }
  }, error))
  return {
    state,
    ready: value => write(`${base}/members/${uid}/ready`, value),
    claimHost: () => write(`${base}/host`, uid),
    async close(leave = false) {
      closed = true
      cleanup.forEach(stop => stop())
      if (leave && Object.keys(state.presence[uid] || {}).length <= 1) {
        // Keep an active roster's members so an explicit leave doesn't invalidate round results.
        const next = Object.keys(state.presence).find(id => id !== uid && state.members[id])
        if (state.host === uid && next) {
          try { await write(`${base}/host`, next) } catch { /* A new host can claim after disconnect. */ }
        }
        if (!state.active && (state.host !== uid || next)) {
          try { await write(`${base}/members/${uid}`, null) } catch { /* A concurrent start keeps the roster. */ }
        }
      }
      await write(connection, null)
      await disconnect(connection).cancel()
    },
  }
}

// Everyone who walks up to the same machine lands at the same table.
export async function sitAtCabinet(game, uid, profile, now) {
  const table = await read(`cabinets/${game}`)
  if (table && table.at > now - 12 * 3_600_000) {
    try {
      const code = await joinRoom(table.code, uid, profile)
      await write(`cabinets/${game}`, { code, at: stamp() })
      return code
    } catch { /* Mid-match or gone: open a fresh table below. */ }
  }
  const code = await createRoom(uid, profile, game, now)
  await write(`cabinets/${game}`, { code, at: stamp() })
  return code
}
