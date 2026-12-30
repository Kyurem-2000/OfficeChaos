import { key, patch, stamp, watch, write } from '../firebase/database.js'
import { slotFor } from '../games/table.js'
import { games, results } from './games.js'

const room = code => `rooms/${code}`
export async function startMatch(code, type, state, now) {
  const game = games[type]
  if (!game) throw new Error('Choose a game first.')
  const eligible = Object.entries(state.members).filter(([id, player]) => state.presence[id] && (player.ready || id === state.host))
    .sort(([a], [b]) => Number(b === state.host) - Number(a === state.host)).slice(0, game.maximum || 8)
  if (eligible.length < game.minimum) throw new Error(`${game.title} needs ${game.minimum} ready players.`)
  const roster = Object.fromEntries(eligible.map(([id, { name }]) => [id, { name }]))
  const id = key(`${room(code)}/matches`)
  const starts = now + 5000
  const setup = game.setup?.(roster)
  const match = { type, roster, count: eligible.length, starts, ends: starts + game.duration, ...(setup?.secret ? setup.data : setup) }
  const changes = { [`matches/${id}/game`]: match, active: { id, ends: match.ends } }
  if (setup?.secret) changes[`secrets/${id}`] = setup.secret
  await patch(room(code), changes)
}

export function watchMatch(code, id, uid, onChange, error) {
  const base = `${room(code)}/matches/${id}`
  const state = { game: null, actions: {}, moves: {}, result: null, role: null, reveal: null, loaded: false }
  const pending = new Set(['game', 'actions', 'moves', 'result'])
  const stops = [...pending].map(field => watch(`${base}/${field}`, value => {
    state[field] = value ?? (['actions', 'moves'].includes(field) ? {} : null)
    pending.delete(field)
    state.loaded = !pending.size
    onChange(state)
  }, error))
  const secret = `${room(code)}/secrets/${id}`
  let revealed = false
  stops.push(watch(`${secret}/${uid}`, value => {
    state.role = value
    onChange(state)
  }, error))
  return {
    state,
    reveal() {
      if (revealed) return
      revealed = true
      stops.push(watch(`${secret}/reveal`, value => { state.reveal = value; onChange(state) }, error))
    },
    send: (slot, payload) => write(`${base}/actions/${uid}/${slot}`, { ...payload, at: stamp() }),
    // Turn-based games: take the next number in the list. The database refuses it if someone else was first.
    move: (n, text) => write(`${base}/moves/${slotFor(n)}`, { by: uid, n, text, at: stamp() }),
    stop: () => stops.forEach(stop => stop()),
    finish(scores) {
      const { game, actions, reveal, moves } = state
      const { ranked, winner } = results(game, actions, reveal, moves)
      const result = { points: Object.fromEntries(ranked.map(({ id, points }) => [id, points])), winner, at: stamp() }
      if (reveal) result.reveal = reveal
      return patch(room(code), {
        [`matches/${id}/result`]: result,
        ...Object.fromEntries(ranked.map(({ id, points }) => [`scores/${id}`, (scores[id] || 0) + points])),
      })
    },
  }
}

export function dismissMatch(code, host, members) {
  return patch(room(code), {
    active: null,
    ...Object.fromEntries(Object.keys(members).filter(id => id !== host).map(id => [`members/${id}/ready`, false])),
  })
}
