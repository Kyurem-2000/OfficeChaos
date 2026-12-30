import { esc } from '../../utils/ui.js'
import { button, logView, seat, tableGame } from '../table.js'
import { board, groups, tones } from './board.js'
import { BID_STEP, canBuild, canMortgage, canSell, canTrade, current, engine, monopoly, mortgageValue, owned, redeemCost, rentFor, worth } from './engine.js'

export { engine }
export const tokens = ['#d7ff65', '#ff83c7', '#79dcff', '#ffac6d', '#bc9dff', '#ff8d8d', '#e2d79a', '#9dffc6']
const icons = { go: '➜', jail: '▥', parking: 'P', police: '!', tax: '$', chance: '?', chest: '▣', rail: '♜', utility: '⚡' }
// Square 0 is the bottom right corner and the squares run clockwise from there.
const place = square => square <= 10 ? [11, 11 - square] : square <= 20 ? [21 - square, 1] : square <= 30 ? [1, square - 19] : [square - 29, 11]
const token = (state, id) => `<i class="token" style="--owner:${tokens[seat(state, id)]}">${esc(state.names[id][0])}</i>`
const tag = square => `<i class="tag" style="--tone:${tones[board[square].color]}"></i>`
const buildings = count => count === 5 ? 'Hotel' : count ? `${count} ${count === 1 ? 'house' : 'houses'}` : ''

function deed(state, square) {
  const { name, type, price, rent, build, amount } = board[square], owner = state.owner[square]
  const facts = type === 'street' ? `Rent $${rent[0]}, whole color $${rent[0] * 2}. With houses: $${rent.slice(1, 5).join(', $')}. Hotel: $${rent[5]}. Each house costs $${build}.`
    : type === 'rail' ? 'Rent $25, $50, $100 or $200 for 1 to 4 stations.' : type === 'utility' ? 'Rent is 4 times the dice, or 10 times with both utilities.'
      : { go: 'Collect $200 each time you pass.', jail: 'Just visiting, unless you were sent here.', parking: 'Nothing happens. Enjoy the break.', police: 'Go straight to jail.', tax: `Pay $${amount}.`, chance: 'Draw a card.', chest: 'Draw a card.' }[type]
  const status = !price ? '' : !owner ? `For sale at $${price}.` : `Owned by ${state.names[owner]}${state.mortgaged[square] ? ', mortgaged (no rent)' : type === 'utility' ? '' : `, rent now $${rentFor(state, square, 0)}`}.`
  return `<div class="deed">${price ? tag(square) : ''}<div><b>${name}</b><small>${esc(status)} ${facts}</small></div></div>`
}
function map(state, ui) {
  return `<div class="monopoly-board">${board.map(({ name, color, type }, square) => {
    const [row, column] = place(square), owner = state.owner[square], here = state.ids.filter(id => state.pos[id] === square && !state.out.includes(id)), built = state.houses[square] || 0
    return `<button type="button" class="square ${state.mortgaged[square] ? 'mortgaged' : ''}" style="grid-area:${row}/${column};${color ? `--tone:${tones[color]};` : ''}${owner ? `--owner:${tokens[seat(state, owner)]}` : ''}" data-ui="look:${square}" aria-pressed="${ui.look === String(square)}" aria-label="${name}${owner ? `, owned by ${esc(state.names[owner])}` : ''}${built ? `, ${buildings(built)}` : ''}">
      ${type === 'street' ? `<i class="stripe">${built === 5 ? '■' : '•'.repeat(built)}</i>` : `<i class="mark">${icons[type]}</i>`}<span>${name}</span>${here.length ? `<span class="tokens">${here.map(id => token(state, id)).join('')}</span>` : ''}</button>`
  }).join('')}<div class="middle"><div class="dice">${(state.dice || []).map(value => `<b>${'⚀⚁⚂⚃⚄⚅'[value - 1]}</b>`).join('') || '<b>⚀⚅</b>'}</div>${state.card ? `<p class="chance-card">${state.card.text}</p>` : ''}${logView(state, 4)}</div></div>`
}
const list = squares => squares.map(square => board[square].name).join(', ')
function tradeForm(state, uid, ui) {
  const others = state.ids.filter(id => id !== uid && !state.out.includes(id)), who = others.find(id => seat(state, id) === Number(ui.who)) || others[0]
  const pick = (id, side) => owned(state, id).filter(square => canTrade(state, square)).map(square => `<label class="check"><input type="checkbox" data-field="${side}${square}" ${ui[side + square] ? 'checked' : ''}>${tag(square)}${board[square].name}${state.mortgaged[square] ? ' (mortgaged)' : ''}</label>`).join('') || '<p class="caption">No properties to trade.</p>'
  return `<form class="card" data-form="trade"><h2>Offer A Trade</h2><div class="actions">${others.map(id => `<button type="button" class="button secondary" data-ui="who:${seat(state, id)}" aria-pressed="${id === who}">${esc(state.names[id])}</button>`).join('')}</div>
    <div class="trade-sides"><div><b>You Give</b>${pick(uid, 'give')}<label>Cash<input data-field="giveCash" inputmode="numeric" maxlength="6" value="${esc(ui.giveCash || '')}" placeholder="0"></label></div>
    <div><b>You Get</b>${pick(who, 'get')}<label>Cash<input data-field="getCash" inputmode="numeric" maxlength="6" value="${esc(ui.getCash || '')}" placeholder="0"></label></div></div>
    <div class="actions"><button class="button primary">Send Offer</button><button type="button" class="button quiet" data-ui="trade:">Cancel</button></div></form>`
}
function controls(state, uid, ui, waiting) {
  if (state.over) return ''
  if (state.out.includes(uid)) return '<p class="notice">You are bankrupt. Stay to watch, or leave the table.</p>'
  if (state.trade) {
    const { from, to, give, get, giveCash, getCash } = state.trade, side = (squares, cash) => esc([list(squares), cash ? `$${cash}` : ''].filter(Boolean).join(' and '))
    return `<div class="notice"><b>${esc(state.names[from])} gives</b> ${side(give, giveCash)}<br><b>${esc(state.names[to])} gives</b> ${side(get, getCash)}</div><div class="actions">${uid === to ? button('Accept Trade', 'accept', { kind: 'primary' }) + button('Decline', 'decline') : uid === from ? button('Withdraw Offer', 'cancel') : ''}</div>`
  }
  const mine = waiting.includes(uid)
  if (state.debts.length) return mine ? `<div class="notice">You owe $${state.debts[0].amount} and have $${state.cash[uid]}. Sell houses or mortgage below, or let the game choose.</div><div class="actions">${button('Raise The Cash For Me', 'raise', { kind: 'primary' })}</div>` : ''
  if (state.phase === 'auction') {
    const { square, bid, high } = state.auction
    return `${deed(state, square)}<p><b>${high ? `${esc(state.names[high])} leads with $${bid}` : 'No bids yet'}</b></p><div class="actions">${[BID_STEP, 50, 100].filter(extra => bid + extra <= state.cash[uid]).map(extra => button(`Bid $${bid + extra}`, `bid ${bid + extra}`, { off: !mine })).join('')}${button('Pass', 'pass', { kind: 'quiet', off: !mine })}</div>`
  }
  if (!mine) return ''
  if (state.phase === 'buy') { const square = state.pos[uid], { name, price } = board[square]; return `${deed(state, square)}<div class="actions">${button(`Buy ${name} For $${price}`, 'buy', { kind: 'primary', off: state.cash[uid] < price })}${button('Send To Auction', 'skip')}</div>` }
  const trade = `<button type="button" class="button secondary" data-ui="trade:1" ${state.offers < 3 ? '' : 'disabled'}>Offer A Trade</button>`
  if (state.phase === 'end') return `<div class="actions">${button('End Turn', 'end', { kind: 'primary' })}${trade}</div>`
  return `<div class="actions">${button(state.jail[uid] ? 'Roll For Doubles' : state.again ? 'Doubles! Roll Again' : 'Roll The Dice', 'roll', { kind: 'primary' })}${state.jail[uid] ? button(state.free[uid] ? 'Use Get Out Of Jail Card' : 'Pay $50 To Leave Jail', 'bail', { off: !state.free[uid] && state.cash[uid] < 50 }) : ''}${trade}</div>`
}
function deeds(state, uid) {
  const mine = owned(state, uid), debt = state.debts.length > 0
  const allowed = !state.over && !state.trade && (debt ? state.debts[0].id === uid : current(state) === uid && state.phase !== 'auction')
  if (!mine.length) return '<p class="caption">You don’t own anything yet.</p>'
  return `<div class="deeds">${Object.values(groups).flat().filter(square => mine.includes(square)).map(square => {
    const { name, build, type } = board[square], built = state.houses[square] || 0
    return `<div class="deed-row">${tag(square)}<span><b>${name}</b><small>${state.mortgaged[square] ? 'Mortgaged' : buildings(built) || (type === 'street' && monopoly(state, square) ? 'Whole color' : '')}</small></span>${allowed ? `<span class="deed-actions">
      ${!debt && canBuild(state, square) ? button(`Build $${build}`, `build ${square}`, { off: state.cash[uid] < build }) : ''}${canSell(state, square) ? button(`Sell House +$${build / 2}`, `sell ${square}`) : ''}
      ${state.mortgaged[square] ? (debt ? '' : button(`Pay Off $${redeemCost(square)}`, `redeem ${square}`, { off: state.cash[uid] < redeemCost(square) })) : canMortgage(state, square) ? button(`Mortgage +$${mortgageValue(square)}`, `mortgage ${square}`, { kind: 'quiet' }) : ''}</span>` : ''}</div>`
  }).join('')}</div>`
}
function view({ state, uid, ui, waiting, away }) {
  const trading = ui.trade && !state.trade && !state.debts.length && current(state) === uid && ['roll', 'end'].includes(state.phase) && !state.out.includes(uid)
  return `<div class="seats">${state.ids.map(id => `<div class="seat ${waiting.includes(id) ? 'turn' : ''} ${state.out.includes(id) ? 'out' : ''}">${token(state, id)}<b>${esc(state.names[id])}${id === uid ? ' <small>(you)</small>' : ''}</b><span>${state.out.includes(id) ? 'Bankrupt' : `$${state.cash[id]}`}</span><small>${state.jail[id] ? 'In jail · ' : ''}${away(id) ? 'Away · ' : ''}worth $${Math.floor(state.out.includes(id) ? 0 : worth(state, id))}</small></div>`).join('')}</div>
    <div class="monopoly"><div class="monopoly-controls">${trading ? tradeForm(state, uid, ui) : controls(state, uid, ui, waiting)}</div>
    ${map(state, ui)}<div class="monopoly-side">${ui.look ? deed(state, Number(ui.look)) : '<p class="caption">Tap a square to see its rent and owner.</p>'}
    <h2>Your Properties</h2>${deeds(state, uid)}
    <details class="caption"><summary>How To Play</summary>Buy what you land on and charge rent. Own a whole color to build houses, evenly. Trade on your turn to complete colors. If you skip a property, everyone can bid on it. The last player left wins. When the clock runs out, the highest worth wins (cash, property and houses).</details></div></div>`
}
view.ui = {
  look: (ui, square) => ({ ...ui, look: ui.look === square ? '' : square }),
  trade: (ui, open) => ({ look: ui.look, trade: open }),
  who: (ui, who) => ({ ...Object.fromEntries(Object.entries(ui).filter(([key]) => !/^get\d/.test(key))), who }),
}
view.submit = (form, ui, state, uid) => {
  const squares = side => board.map((_, square) => square).filter(square => ui[side + square]).join(',') || '-'
  const who = ui.who ?? seat(state, state.ids.find(id => id !== uid && !state.out.includes(id)))
  return `offer ${who} ${squares('give')} ${squares('get')} ${ui.giveCash?.trim() || 0} ${ui.getCash?.trim() || 0}`
}
export const { setup, score, mount, finishedAt, turns, prizes } = tableGame({ engine, view, prizes: [200, 80, 50, 30, 20, 10, 10, 10] })
