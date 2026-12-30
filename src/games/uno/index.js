import { esc } from '../../utils/ui.js'
import { button, logView, mix, need, note, people, tableGame } from '../table.js'

// Cards: a colour letter then 0-9, s (skip), v (reverse) or d (draw two). w is a wild, wf a wild draw four.
export const colors = { r: 'Red', y: 'Yellow', g: 'Green', b: 'Blue' }
const HAND = 7
const CATCH_MS = 2500 // A head start to call UNO before anyone can catch you.
const wild = card => card[0] === 'w'
const faces = { s: 'Skip', v: 'Reverse', d: '+2' }
const cardName = card => card === 'w' ? 'Wild' : card === 'wf' ? 'Wild +4' : `${colors[card[0]]} ${faces[card[1]] || card[1]}`
const worth = card => wild(card) ? 50 : /\d/.test(card[1]) ? Number(card[1]) : 20
export const deck = [
  ...Object.keys(colors).flatMap(color => [`${color}0`, ...[...'123456789svd'].flatMap(face => [color + face, color + face])]),
  ...Array(4).fill('w'), ...Array(4).fill('wf'),
]
const top = state => state.pile.at(-1)
export const fits = (state, card) => wild(card) || card[0] === state.color || (!wild(top(state)) && card[1] === top(state)[1])
function take(state, id, count) {
  const cards = []
  for (let i = 0; i < count; i++) {
    if (!state.deck.length) { const last = state.pile.pop(); state.deck = mix(state.pile, state.pick); state.pile = [last] }
    if (state.deck.length) cards.push(state.deck.pop())
  }
  state.hands[id].push(...cards)
  return cards
}
const current = state => state.ids[state.turn]
function step(state) { state.turn = (state.turn + state.dir + state.ids.length) % state.ids.length; state.drawn = null }
function play(state, id, card, color, at) {
  const hand = state.hands[id], name = state.names[id]
  hand.splice(hand.indexOf(card), 1)
  state.pile.push(card)
  state.color = wild(card) ? color : card[0]
  state.open = hand.length === 1 ? { id, at } : null
  note(state, `${name} plays ${cardName(card)}${wild(card) ? ` and picks ${colors[color]}` : ''}`)
  if (!hand.length) { state.over = true; state.winner = id; note(state, `${name} is out of cards!`); return }
  if (card[1] === 'v') { state.dir *= -1; if (state.ids.length === 2) step(state) }
  step(state)
  const victim = current(state)
  if (card[1] === 's') { note(state, `${state.names[victim]} is skipped`); step(state) }
  if (card[1] === 'd' || card === 'wf') { const count = card === 'wf' ? 4 : 2; take(state, victim, count); note(state, `${state.names[victim]} draws ${count} and is skipped`); step(state) }
}
function draw(state, id) {
  state.open = null
  const [card] = take(state, id, 1)
  note(state, `${state.names[id]} draws a card`)
  if (card && fits(state, card)) state.drawn = card
  else step(state)
}
export const engine = {
  init(ids, names, pick) {
    const state = { ids, names, pick, log: [], deck: mix(deck, pick), pile: [], hands: Object.fromEntries(ids.map(id => [id, []])), turn: 0, dir: 1, drawn: null, open: null, over: false }
    for (const id of ids) take(state, id, HAND)
    const start = state.deck.findLastIndex(card => /\d/.test(card[1]))
    state.pile.push(...state.deck.splice(start, 1))
    state.color = top(state)[0]
    return state
  },
  waiting: state => [current(state)],
  limit: () => 25_000,
  prompt: state => state.drawn ? 'You can play the card you drew' : 'Your turn: play a card or draw',
  apply(state, id, [action, card, color], at) {
    if (action === 'uno') { need(state.open?.id === id, 'You can only call UNO with one card left.'); state.open = null; note(state, `${state.names[id]} calls UNO!`); return }
    if (action === 'catch') {
      need(state.open && state.open.id !== id && at >= state.open.at + CATCH_MS, 'Too late, or too soon, to catch anyone.')
      take(state, state.open.id, 2)
      note(state, `${state.names[id]} catches ${state.names[state.open.id]} not calling UNO: +2 cards`)
      state.open = null
      return
    }
    need(current(state) === id, 'It isn’t your turn.')
    if (action === 'play') {
      need(state.hands[id].includes(card) && fits(state, card) && (!state.drawn || state.drawn === card), 'That card can’t be played now.')
      need(!wild(card) || Object.hasOwn(colors, color ?? ''), 'Choose a color.')
      play(state, id, card, color, at)
    } else if (action === 'draw') { need(!state.drawn, 'You already drew a card.'); draw(state, id) }
    else if (action === 'pass') { need(state.drawn, 'Draw a card first.'); step(state) }
    else need(false)
  },
  // Out of time: draw one card and pass. For someone who left, keep the game moving by playing properly.
  auto(state, id, away, at) {
    const best = () => { const count = color => state.hands[id].filter(card => card[0] === color).length; return Object.keys(colors).sort((a, b) => count(b) - count(a))[0] }
    if (away && !state.drawn) {
      const card = state.hands[id].find(item => !wild(item) && fits(state, item)) || state.hands[id].find(wild)
      if (card) { play(state, id, card, best(), at); state.open = null; return }
    }
    if (!state.drawn) draw(state, id)
    if (state.drawn && current(state) === id) { if (away) { play(state, id, state.drawn, best(), at); state.open = null } else step(state) }
  },
  // CPU player: keep wilds for later, and hit the next player when they are close to winning.
  bot(state, id) {
    const hand = state.hands[id], count = color => hand.filter(card => card[0] === color).length
    const color = Object.keys(colors).sort((a, b) => count(b) - count(a))[0]
    if (state.drawn) return `play ${state.drawn}${wild(state.drawn) ? ` ${color}` : ''}`
    const next = state.ids[(state.turn + state.dir + state.ids.length) % state.ids.length], danger = state.hands[next].length <= 2
    const value = card => wild(card) ? (danger && card === 'wf' ? 90 : 0) : count(card[0]) + (/\d/.test(card[1]) ? 0 : danger ? 60 : 3)
    const card = hand.filter(item => fits(state, item)).sort((a, b) => value(b) - value(a))[0]
    return card ? `play ${card}${wild(card) ? ` ${color}` : ''}` : 'draw'
  },
  // What CPU players do out of turn: call UNO (now and then they forget), and catch you if you forget.
  aside(state, cpus, at) {
    if (!state.open) return
    const { id, at: since } = state.open, forgets = since % 4 === 0
    if (!cpus.includes(id)) return at > since + 4000 ? { id: cpus[0], text: 'catch' } : 'wait'
    if (forgets) return at > since + 5000 ? undefined : 'wait'
    return at > since + 900 ? { id, text: 'uno' } : 'wait'
  },
  values: state => Object.fromEntries(state.ids.map(id => [id, state.winner === id ? 1 : -state.hands[id].reduce((sum, card) => sum + worth(card), 0)])),
}

const symbol = card => card === 'w' ? '★' : card === 'wf' ? '+4' : { s: '⊘', v: '⇄', d: '+2' }[card[1]] || card[1]
const picture = (card, attributes = '', tag = 'span') => `<${tag} class="uno-card ${wild(card) ? 'wild' : card[0]}" ${attributes} aria-label="${cardName(card)}"><b>${symbol(card)}</b></${tag}>`
function view({ state, uid, ui, waiting, away, now }) {
  const hand = [...state.hands[uid]].sort((a, b) => 'rygbw'.indexOf(a[0]) - 'rygbw'.indexOf(b[0]) || a.localeCompare(b)), mine = waiting.includes(uid)
  const caught = state.open && state.open.id !== uid
  return `${people(state, uid, waiting, id => `<span>${state.hands[id].length} ${state.hands[id].length === 1 ? 'card' : 'cards'}</span>`, away)}
    <p class="caption">Play goes ${state.dir === 1 ? 'left to right →' : '← right to left'}</p>
    <div class="uno-table"><button type="button" class="uno-card back" data-move="draw" aria-label="Draw a card" ${mine && !state.drawn ? '' : 'disabled'}><b>Draw</b></button>${picture(top(state))}<span class="uno-color ${state.color}">${colors[state.color]}</span></div>
    ${ui.wild ? `<div class="actions"><b>Pick a color:</b>${Object.entries(colors).map(([id, label]) => `<button type="button" class="uno-color ${id}" data-move="play ${ui.wild} ${id}">${label}</button>`).join('')}<button type="button" class="button quiet" data-ui="wild:">Cancel</button></div>` : ''}
    <div class="hand">${hand.map(card => picture(card, `type="button" ${wild(card) ? `data-ui="wild:${card}"` : `data-move="play ${card}"`} ${mine && fits(state, card) && (!state.drawn || state.drawn === card) ? '' : 'disabled'}`, 'button')).join('')}</div>
    <div class="actions">${state.drawn && mine ? button('Keep It And Pass', 'pass') : ''}${state.open?.id === uid ? button('Call UNO!', 'uno', { kind: 'primary' }) : ''}${caught ? button(`Catch ${state.names[state.open.id]}!`, 'catch', { kind: 'primary', off: now < state.open.at + CATCH_MS }) : ''}</div>
    ${logView(state)}
    <details class="caption"><summary>How To Play</summary>Match the color, number or symbol. +2 and +4 make the next player draw and lose their turn; they don’t stack. With one card left, call UNO before someone catches you (+2 cards). First to empty their hand wins.</details>`
}
view.ui = { wild: (ui, card) => ({ wild: card }) }
view.keep = (ui, state, uid) => current(state) === uid && state.hands[uid].includes(ui.wild) ? ui : {}
view.ticks = (state, now) => state.open ? now >= state.open.at + CATCH_MS : ''
export const { setup, score, mount, finishedAt, turns, prizes } = tableGame({ engine, view, prizes: [100, 50, 30, 20, 10, 10, 10, 10] })
