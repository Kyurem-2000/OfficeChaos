// Shared by the turn-based card and board games.
// The database keeps one numbered list of moves per match. Every browser replays that list from the same
// seed, so all players see the same table and a move that breaks the rules is ignored by everyone.
import { $, esc, random } from '../utils/ui.js'

export class Illegal extends Error {}
export const need = (ok, message = 'That move isn’t allowed.') => { if (!ok) throw new Illegal(message) }
export const whole = text => /^\d{1,7}$/.test(text ?? '') ? Number(text) : NaN
export const numbers = text => !text || text === '-' ? [] : text.split(',').map(whole)

// Returns pick(n): a whole number from 0 to n - 1, always the same sequence for the same seed.
export function generator(seed) {
  let a = seed >>> 0
  return n => {
    a = a + 0x6D2B79F5 | 0
    let t = Math.imul(a ^ a >>> 15, 1 | a)
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t
    return Math.floor(((t ^ t >>> 14) >>> 0) / 2 ** 32 * n)
  }
}
export function mix(cards, pick) {
  const result = [...cards]
  for (let i = result.length - 1; i > 0; i--) { const j = pick(i + 1); [result[i], result[j]] = [result[j], result[i]] }
  return result
}

const AWAY_AFTER = 2 // Missed turns in a row before the game plays quickly for someone who left.
const AWAY_MS = 3500
export const slotFor = n => `m${1000 + n}`

export function replay(engine, game, moves) {
  const ids = Object.keys(game.roster).sort(), pick = generator(game.seed)
  const names = Object.fromEntries(ids.map(id => [id, game.roster[id].name]))
  const state = engine.init(mix(ids, pick), names, pick)
  const missed = Object.fromEntries(ids.map(id => [id, 0]))
  const table = { state, missed, since: game.starts, count: 0 }
  const away = id => missed[id] >= AWAY_AFTER
  table.away = away
  table.limit = () => engine.waiting(state).every(away) ? AWAY_MS : engine.limit(state)
  table.play = (id, text, at) => {
    need(!state.over, 'The game is over.')
    if (text === 'timeout') {
      need(at >= table.since + table.limit(), 'There is still time left.')
      const counts = !engine.optional?.(state)
      for (const late of engine.waiting(state)) {
        if (state.over || !engine.waiting(state).includes(late)) continue
        const gone = away(late)
        if (counts) missed[late]++
        engine.auto(state, late, gone, at)
      }
    } else if (text === 'auto' && game.solo) engine.auto(state, id, true, at) // Only on your own device, if a CPU player gets stuck.
    else { engine.apply(state, id, text.split(' '), at); missed[id] = 0 }
    table.since = at
  }
  for (const slot of Object.keys(moves || {}).sort()) {
    const { by, text, at } = moves[slot]
    table.count++
    try { if (game.roster[by]) table.play(by, text, at) } catch (error) { if (!(error instanceof Illegal)) console.warn(error) }
  }
  return table
}

// Turns final standings into points. Equal results share the better place, and players who left get nothing.
export function placing(values, prizes, away = () => false) {
  const all = Object.values(values)
  return Object.fromEntries(Object.entries(values).map(([id, value]) => [id, away(id) ? 0 : prizes[all.filter(other => other > value).length] || 0]))
}

export const seat = (state, id) => state.ids.indexOf(id)
export const seated = (state, text) => { const id = state.ids[whole(text)]; need(id, 'Choose a player.'); return id }
export const note = (state, text) => { state.log.push(text); if (state.log.length > 40) state.log.shift() }
export const logView = (state, count = 5) => `<div class="table-log" role="log">${state.log.slice(-count).reverse().map(line => `<p>${esc(line)}</p>`).join('')}</div>`
export const button = (label, move, { kind = 'secondary', off = false, title = '' } = {}) => `<button type="button" class="button ${kind}" data-move="${esc(move)}" ${off ? 'disabled' : ''} ${title ? `title="${esc(title)}"` : ''}>${esc(label)}</button>`
export const people = (state, uid, waiting, describe, away) => `<div class="seats">${state.ids.map(id => `<div class="seat ${waiting.includes(id) ? 'turn' : ''}"><b>${esc(state.names[id])}${id === uid ? ' <small>(you)</small>' : ''}</b>${describe(id)}${away(id) ? '<small>Away</small>' : ''}</div>`).join('')}</div>`

export function tableGame({ engine, view, prizes }) {
  // The same list of moves is asked about several times a second, so remember its result.
  const cache = new WeakMap()
  const read = (game, moves) => {
    if (!moves) return replay(engine, game, moves)
    const known = cache.get(moves)
    if (known?.seed === game.seed) return known.table
    const table = replay(engine, game, moves)
    cache.set(moves, { seed: game.seed, table })
    return table
  }
  return {
    engine, prizes, turns: true,
    setup: () => ({ seed: random(2 ** 31) }),
    // When the last move ended the game, or 0 while it is still going.
    finishedAt: (game, moves) => { const { state, since } = read(game, moves); return state.over ? since : 0 },
    score: game => { const { state, away } = read(game, game.moves); return placing(engine.values(state), prizes, away) },
    mount(root, { game, uid, move, report, chime = () => {} }) {
      root.innerHTML = '<div class="table-top"><p class="table-turn" role="status" data-turn></p><b class="turn-clock" data-turn-clock></b></div><div data-table></div>'
      const body = $('[data-table]', root), turn = $('[data-turn]', root), timer = $('[data-turn-clock]', root)
      const ids = Object.keys(game.roster).sort()
      let ui = {}, frame, table, drawn, sending = false, mine = false, retry = 0
      const draw = () => {
        const waiting = table.state.over ? [] : engine.waiting(table.state)
        const { action, key } = document.activeElement?.closest?.('[data-table]') ? { action: document.activeElement.dataset.move || document.activeElement.dataset.ui, key: document.activeElement.dataset.move ? 'move' : 'ui' } : {}
        const scroll = [...body.querySelectorAll('[data-scroll]')].map(element => element.scrollLeft)
        body.innerHTML = view({ state: table.state, uid, ui, waiting, live: frame.live && !sending, away: table.away, now: frame.now, since: table.since })
        body.querySelectorAll('[data-scroll]').forEach((element, i) => { element.scrollLeft = scroll[i] || 0 })
        if (!frame.live || sending) body.querySelectorAll('[data-move]').forEach(element => { element.disabled = true })
        if (action) body.querySelector(`[data-${key}="${CSS.escape(action)}"]`)?.focus({ preventScroll: true })
        const names = waiting.map(id => id === uid ? 'you' : game.roster[id].name)
        turn.textContent = table.state.over ? 'Game over' : waiting.includes(uid) ? engine.prompt?.(table.state, uid) || 'Your turn' : `Waiting for ${names.length > 2 ? `${names.length} players` : names.join(' and ')}`
        turn.classList.toggle('mine', waiting.includes(uid))
      }
      async function submit(text) {
        if (sending || !frame?.live) return
        sending = true
        body.querySelectorAll('[data-move]').forEach(element => { element.disabled = true })
        try {
          // Someone else may take the next number first. Look again, and retry while the move still makes sense.
          for (let attempt = 0; ; attempt++) {
            replay(engine, game, frame.moves).play(uid, text, frame.now)
            try { await move(table.count, text); break }
            catch (error) { if (attempt >= 3) throw error; await new Promise(resolve => setTimeout(resolve, 250)) }
          }
          ui = {}
        } catch (error) { report(error) } finally { sending = false; drawn = undefined }
      }
      root.onclick = event => {
        const target = event.target.closest('[data-move],[data-ui]')
        if (!target || target.disabled || !table || !drawn) return
        if (target.dataset.move) return void submit(target.dataset.move)
        const [name, value = ''] = target.dataset.ui.split(':')
        ui = view.ui[name](ui, value, table.state, uid) || ui
        draw()
      }
      root.oninput = event => { const { field } = event.target.dataset; if (field) ui[field] = event.target.type === 'checkbox' ? event.target.checked : event.target.value }
      root.onsubmit = event => {
        event.preventDefault()
        const text = view.submit?.(event.target.dataset.form, ui, table.state, uid)
        if (text) void submit(text)
      }
      return next => {
        frame = next
        table = read(game, next.moves)
        const key = `${table.count}:${table.since}:${next.live}:${sending}:${view.ticks?.(table.state, next.now) || ''}`
        if (drawn !== key) { const fresh = drawn?.split(':')[0] !== String(table.count); drawn = key; if (fresh && view.keep) ui = view.keep(ui, table.state, uid) || {}; draw() }
        if (table.state.over) { timer.textContent = ''; return }
        const left = table.since + table.limit() - next.now, waiting = engine.waiting(table.state)
        if (next.live && waiting.includes(uid) !== mine) { mine = !mine; if (mine) chime() }
        if (game.solo) return // Nobody is waiting for you, so there is no turn timer.
        timer.textContent = next.live ? `${Math.max(0, Math.ceil(left / 1000))}s` : ''
        timer.classList.toggle('low', left < 8000)
        // Time is up: any browser at the table may say so. They take turns trying, in case one has left.
        if (next.live && left < -400 - ids.indexOf(uid) * 900 && next.now > retry) { retry = next.now + 2500; move(table.count, 'timeout').catch(() => {}) }
      }
    },
  }
}
