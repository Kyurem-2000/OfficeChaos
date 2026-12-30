import { esc } from '../../utils/ui.js'
import { button, logView, seat, tableGame } from '../table.js'
import { cards, current, engine, fullSets, inColor, isFull, kinds, loose, options, payable, rentOf, sets, suggest, sum, toDrop } from './engine.js'

export { engine }
const band = colors => colors.length > 4 ? 'linear-gradient(90deg,#8b5a3c,#8fd3f4,#e667b0,#f39a3d,#e2443f,#f4d83a,#3aa655,#3f5fd0)' : colors.length === 1 ? sets[colors[0]].tone : `linear-gradient(90deg,${sets[colors[0]].tone} 50%,${sets[colors[1]].tone} 50%)`
function picture(card, attributes) {
  const { type, name, value, colors, kind } = cards[card]
  const detail = type === 'property' ? colors.length === 1 ? `Rent ${sets[colors[0]].rent.map(amount => `$${amount}`).join(' ')}` : 'Moves between colors' : type === 'rent' ? 'Charge rent' : kinds[kind]?.help || 'Money'
  return `<button type="button" class="deal-card ${type}" ${colors ? `style="--band:${band(colors)}"` : ''} ${attributes}><b>${name}</b><small>${detail}</small><em>$${value}M</em></button>`
}
function area(state, id) {
  const shown = Object.keys(sets).filter(color => inColor(state, id, color).length)
  return `<div class="deal-sets">${shown.map(color => {
    const mine = inColor(state, id, color), full = isFull(state, id, color), built = state.build[id].filter(item => item.color === color).map(({ card }) => cards[card].name)
    return `<span class="deal-set ${full ? 'full' : ''}" style="--band:${sets[color].tone}"><b>${sets[color].name} ${mine.length}/${sets[color].rent.length}</b><small>Rent $${rentOf(state, id, color)}M${full ? ' · Full set' : ''}${built.length ? ` · ${built.join(', ')}` : ''}</small></span>`
  }).join('') || '<small>No properties yet</small>'}</div>`
}
function choices(state, uid, ui) {
  const card = Number(ui.card)
  if (cards[card].kind === 'forced') {
    const mine = loose(state, uid)
    return `<p>${mine.length ? 'Choose the property you give away:' : 'You need a property of your own to swap.'}</p><div class="actions">${mine.map(item => `<button type="button" class="button secondary" data-ui="swap:${item.card}" aria-pressed="${ui.swap === String(item.card)}">${cards[item.card].name}</button>`).join('')}</div>${buttons(options(state, uid, card, ui.swap === undefined ? undefined : Number(ui.swap)))}`
  }
  const list = options(state, uid, card)
  return `${['no', 'double'].includes(cards[card].kind) ? `<p>${cards[card].kind === 'no' ? 'You can play this when someone uses a card against you.' : 'Choose a rent card, then its Doubled option.'}</p>` : ''}${buttons(list)}`
}
const buttons = list => `<div class="actions">${list.map(({ label, move }) => button(label, move, { kind: /^(put|bank)/.test(move) ? 'secondary' : 'primary' })).join('') || '<span class="muted">Nothing to use this on right now.</span>'}</div>`
function answer(state, uid, ui) {
  const { from, items } = state.pending
  if (from === uid) return `<div class="actions">${items.filter(item => item.stage === 'source').map(item => `<b>${esc(state.names[item.id])} said no.</b>${button('Just Say No Back', `no ${seat(state, item.id)}`, { kind: 'primary' })}${button('Let It Go', `ok ${seat(state, item.id)}`)}`).join('')}</div>`
  const item = items.find(other => other.id === uid), refuse = state.hands[uid].some(card => cards[card].kind === 'no') ? button('Just Say No', 'no', { kind: 'primary' }) : ''
  if (item.kind !== 'pay') {
    const what = item.kind === 'breaker' ? `your ${sets[item.color].name} set` : `your ${cards[item.card].name}${item.kind === 'forced' ? ` for ${cards[item.mine].name}` : ''}`
    return `<p class="notice">${esc(state.names[from])} wants ${what}.</p><div class="actions">${refuse}${button('Accept', 'ok')}</div>`
  }
  const all = payable(state, uid), chosen = ui.pay || suggest(state, uid, item.owed), enough = sum(chosen) >= item.owed || chosen.length === all.length
  return `<p class="notice">Pay ${esc(state.names[from])} <b>$${item.owed}M</b>. You don’t get change. Tap cards to choose them.</p>
    <div class="hand">${all.map(card => picture(card, `data-ui="pay:${card}" aria-pressed="${chosen.includes(card)}"`)).join('')}</div>
    <div class="actions">${button(`Pay $${sum(chosen)}M`, `pay ${chosen.join(',')}`, { kind: 'primary', off: !enough })}${refuse}</div>`
}
function view({ state, uid, ui, waiting, away }) {
  const mine = waiting.includes(uid), turn = mine && !state.pending, extra = toDrop(state, uid), dropping = turn && ui.dropping && extra > 0, dropped = ui.drop || []
  const wilds = turn ? state.props[uid].filter(({ card }) => cards[card].wild) : []
  const chosen = turn && state.hands[uid].includes(Number(ui.card)) ? Number(ui.card) : undefined
  return `<div class="deal-players">${state.ids.filter(id => id !== uid).map(id => `<div class="seat ${waiting.includes(id) ? 'turn' : ''}"><b>${esc(state.names[id])}</b><small>${fullSets(state, id).length}/3 sets · bank $${sum(state.bank[id])}M · ${state.hands[id].length} in hand${away(id) ? ' · Away' : ''}</small>${area(state, id)}</div>`).join('')}</div>
    ${logView(state, 4)}
    <div class="seat own ${mine ? 'turn' : ''}"><b>${esc(state.names[uid])} <small>(you)</small></b><small>${fullSets(state, uid).length}/3 sets · bank $${sum(state.bank[uid])}M</small>${area(state, uid)}
      ${wilds.length ? `<div class="wilds">${wilds.map(({ card, color }) => cards[card].any && ui.wild !== String(card) ? `<button type="button" class="button quiet" data-ui="wild:${card}">Move Any Color Wild (${sets[color].name})</button>` : cards[card].colors.filter(other => other !== color).map(other => button(`Move ${sets[color].name} Wild To ${sets[other].name}`, `move ${card} ${other}`, { kind: 'quiet' })).join('')).join('')}</div>` : ''}</div>
    ${state.pending && mine ? answer(state, uid, ui) : ''}
    ${dropping ? `<p class="notice">Choose ${extra} ${extra === 1 ? 'card' : 'cards'} to discard. You can keep 7.</p>` : ''}
    <div class="hand" data-scroll>${state.hands[uid].map(card => picture(card, dropping ? `data-ui="drop:${card}" aria-pressed="${dropped.includes(card)}"` : `data-ui="card:${card}" aria-pressed="${chosen === card}" ${turn && state.plays < 3 ? '' : 'disabled'}`)).join('') || '<span class="muted">Your hand is empty. You draw 5 next turn.</span>'}</div>
    ${chosen !== undefined && !dropping && state.plays < 3 ? choices(state, uid, ui) : ''}
    ${turn ? `<div class="actions">${dropping ? button('Discard And End Turn', `end ${dropped.join(',')}`, { kind: 'primary', off: dropped.length !== extra }) + '<button type="button" class="button quiet" data-ui="ending:">Back</button>' : extra ? '<button type="button" class="button secondary" data-ui="ending:1">End Turn</button>' : button('End Turn', 'end -')}</div>` : ''}
    <details class="caption"><summary>How To Play</summary>Draw 2 cards each turn, then play up to 3: put down properties, bank money or use an action. Debts are paid from cards on the table, never from your hand. Moving wilds is free on your turn. First to 3 full sets in different colors wins. When the clock runs out, the most full sets wins, then the most money.</details>`
}
const toggle = (list, card) => list.includes(card) ? list.filter(other => other !== card) : [...list, card]
view.ui = {
  card: (ui, card) => ({ card: ui.card === card ? undefined : card }),
  swap: (ui, swap) => ({ ...ui, swap }),
  wild: (ui, wild) => ({ ...ui, wild }),
  ending: (ui, value) => ({ dropping: value }),
  drop: (ui, card) => ({ ...ui, drop: toggle(ui.drop || [], Number(card)) }),
  pay: (ui, card, state, uid) => ({ pay: toggle(ui.pay || suggest(state, uid, state.pending.items.find(item => item.id === uid).owed), Number(card)) }),
}
// Forget half-made choices when the turn or the question changes.
view.keep = (ui, state, uid) => (ui.pay ? state.pending?.items.some(item => item.id === uid) && ui.pay.every(card => payable(state, uid).includes(card)) : !state.pending && current(state) === uid) ? ui : {}
export const { setup, score, mount, finishedAt, turns, prizes } = tableGame({ engine, view, prizes: [150, 70, 50, 30, 20] })
