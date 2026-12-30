import { Illegal, replay, slotFor } from '../games/table.js'
import { SOLO_MAX } from '../data/catalog.js'
import { games, results } from './games.js'

// A match against CPU players. It runs on this device only: no room, no waiting, nothing on the leaderboard.
const NAMES = ['CPU Mei', 'CPU Raj', 'CPU Ben']
const THINK_MS = 1100
const COUNTDOWN_MS = 3000
const PAY = [SOLO_MAX, 12, 6, 3] // Points for each place.

const slot = (uid, type) => `solo:${uid}:${type}`
export function savedSolo(uid, type) {
  try { const saved = JSON.parse(localStorage.getItem(slot(uid, type))); return saved?.game?.roster?.[uid] && saved.moves ? saved : null } catch { return null }
}
// The same key always gives the same number from 0 to 1 within one match.
export function luckOf(seed) {
  return key => { let hash = 2166136261; for (const char of `${seed}:${key}`) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619); hash = Math.imul(hash ^ hash >>> 15, 2246822507); return ((hash ^ hash >>> 13) >>> 0) / 2 ** 32 }
}
export function soloGame(type, uid, name, cpus, now) {
  const { duration, turns, setup } = games[type], starts = now + (turns ? 0 : COUNTDOWN_MS)
  const roster = { [uid]: { name }, ...Object.fromEntries(NAMES.slice(0, cpus).map((cpu, i) => [`cpu${i + 1}`, { name: cpu }])) }
  return { type, solo: true, roster, count: cpus + 1, starts, ends: starts + duration, ...setup?.(roster) }
}
// The next move of a CPU player in a turn-based game. If its idea isn't allowed, the game plays for it.
export function cpuMove(engine, game, moves, id, at) {
  const table = replay(engine, game, moves)
  const text = engine.bot(table.state, id)
  try { table.play(id, text, at); return text } catch (error) { if (!(error instanceof Illegal)) throw error; return 'auto' }
}
// Your place decides the points. Alone against the Blackjack dealer, it is how many chips you leave with.
export function soloPay(game, ranked, uid, chips) {
  if (game.count === 1) return chips >= 1500 ? SOLO_MAX : chips > 1000 ? 18 : chips === 1000 ? 10 : chips > 0 ? 5 : 0
  const { points } = ranked.find(({ id }) => id === uid)
  return points ? PAY[ranked.filter(other => other.points > points).length] || 0 : 0
}

// Draws the match into root and calls done({ game, ranked, winner, pay }) when it ends. Returns a stop function.
export function runSolo(root, { type, uid, name, cpus, saved, report, chime, onFrame, done }) {
  const rules = games[type], { engine, turns } = rules, now = () => Date.now()
  const game = saved?.game || soloGame(type, uid, name, cpus, now()), ids = Object.keys(game.roster).filter(id => id !== uid), luck = luckOf(game.starts)
  let moves = saved?.moves || {}, actions = {}, table, seen, think = now() + THINK_MS, ended = 0
  const current = () => { if (seen !== moves) { table = replay(engine, game, moves); seen = moves } return table }
  const save = value => { if (turns) try { value ? localStorage.setItem(slot(uid, type), JSON.stringify(value)) : localStorage.removeItem(slot(uid, type)) } catch { /* Storage can be full or blocked. The match still works. */ } }
  function add(by, text) {
    const n = current().count
    moves = { ...moves, [slotFor(n)]: { by, n, text, at: now() } }
    think = now() + THINK_MS
    save({ game, moves })
  }
  function act(id, name, payload) {
    if (name !== 'progress' && actions[id]?.[name]) return
    actions = { ...actions, [id]: { ...actions[id], [name]: { ...payload, at: now() } } }
  }
  const mounted = rules.mount(root, {
    game, uid, report, chime,
    send: async (name, payload) => act(uid, name, payload),
    move: async (n, text) => { if (n !== current().count) throw new Error('The table changed. Try again.'); if (text !== 'timeout') add(uid, text) },
  })
  function cpuTurn(time) {
    const { state } = current(), aside = ids.length ? engine.aside?.(state, ids, time) : undefined
    if (aside === 'wait') return
    if (aside) return add(aside.id, aside.text)
    const id = time >= think && engine.waiting(state).find(other => other !== uid)
    if (id) add(id, cpuMove(engine, game, moves, id, time))
  }
  function finish() {
    stop(); save(null)
    const { ranked, winner } = results(game, actions, null, moves)
    const chips = turns ? current().state.chips?.[uid] : 0
    done({ game, ranked, winner, chips, pay: soloPay(game, ranked, uid, chips) })
  }
  function tick() {
    const time = now(), live = time >= game.starts
    if (!ended) {
      if (turns) {
        cpuTurn(time)
        const { state } = current()
        if (state.over || state.out?.includes(uid)) ended = time + 3500 // A moment to see how it ended.
      } else {
        if (live && time < game.ends) for (const id of ids) { const move = rules.bot({ game, actions, id, now: time, luck: key => luck(`${id}:${key}`) }); if (move) { const { slot: name, ...payload } = move; act(id, name, payload) } }
        if (time >= game.ends || rules.over?.(game, actions, uid, time)) ended = time + 300
      }
    } else if (time >= ended) return finish()
    mounted({ game, moves, actions, now: time, live: live && !ended })
    onFrame?.({ game, now: time })
  }
  const timer = setInterval(tick, 120)
  const stop = () => clearInterval(timer)
  tick()
  return stop
}
