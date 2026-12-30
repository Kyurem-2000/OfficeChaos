import { esc } from '../../utils/ui.js'
import { button, logView, mix, need, note, people, tableGame, whole } from '../table.js'

// Everyone plays against the dealer with table chips. The biggest stack after the last round wins.
export const ROUNDS = 5
export const CHIPS = 1000
const MIN = 10
const pack = [...'SHDC'].flatMap(suit => ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'].map(rank => rank + suit))
const rank = card => card.slice(0, -1)
const value = card => rank(card) === 'A' ? 11 : Number(rank(card)) || 10
export function total(cards) {
  let sum = cards.reduce((points, card) => points + value(card), 0), aces = cards.filter(card => rank(card) === 'A').length
  while (sum > 21 && aces) { sum -= 10; aces-- }
  return { sum, soft: aces > 0 }
}
const natural = hand => hand.cards.length === 2 && !hand.split && total(hand.cards).sum === 21
const card = state => { if (!state.shoe.length) state.shoe = mix(Array(6).fill(pack).flat(), state.pick); return state.shoe.pop() }
const players = state => state.ids.filter(id => state.bets[id])
const canBet = (state, id) => state.chips[id] >= MIN
function startRound(state) { Object.assign(state, { round: state.round + 1, phase: 'bet', bets: {}, hands: {}, dealer: [], turn: null, ready: {} }) }
function deal(state) {
  state.phase = 'play'
  for (const id of players(state)) state.hands[id] = [{ cards: [card(state), card(state)], bet: state.bets[id] }]
  state.dealer = [card(state), card(state)]
  for (const id of players(state)) if (natural(state.hands[id][0])) { state.hands[id][0].done = true; note(state, `${state.names[id]} has blackjack!`) }
  if (total(state.dealer).sum === 21) { note(state, 'The dealer has blackjack'); return settle(state) }
  advance(state)
}
function advance(state) {
  for (const id of players(state)) for (const [index, hand] of state.hands[id].entries()) {
    if (total(hand.cards).sum >= 21) hand.done = true
    if (!hand.done) { state.turn = { id, index }; return }
  }
  state.turn = null
  const hands = players(state).flatMap(id => state.hands[id])
  if (hands.some(hand => total(hand.cards).sum <= 21 && !natural(hand))) while (total(state.dealer).sum < 17) state.dealer.push(card(state))
  settle(state)
}
function settle(state) {
  const dealer = total(state.dealer).sum, dealerNatural = dealer === 21 && state.dealer.length === 2
  note(state, `Round ${state.round}: the dealer has ${dealer}${dealer > 21 ? ' and busts' : ''}`)
  for (const id of players(state)) {
    let net = 0
    for (const hand of state.hands[id]) {
      const { sum } = total(hand.cards)
      const pays = sum > 21 ? 0 : natural(hand) ? (dealerNatural ? 1 : 2.5) : dealerNatural ? 0 : dealer > 21 || sum > dealer ? 2 : sum === dealer ? 1 : 0
      hand.result = sum > 21 ? 'Bust' : pays === 2.5 ? 'Blackjack' : ['Lose', 'Push', 'Win'][pays]
      state.chips[id] += hand.bet * pays
      net += hand.bet * (pays - 1)
    }
    note(state, `${state.names[id]} ${net > 0 ? `wins ${net}` : net < 0 ? `loses ${-net}` : 'breaks even'}`)
  }
  state.phase = 'show'
  state.turn = null
  if (state.round >= ROUNDS || !state.ids.some(id => canBet(state, id))) state.over = true
}
const hand = state => state.hands[state.turn.id][state.turn.index]
export const canDouble = (state, id) => state.turn?.id === id && hand(state).cards.length === 2 && state.chips[id] >= hand(state).bet
export const canSplit = (state, id) => canDouble(state, id) && state.hands[id].length === 1 && value(hand(state).cards[0]) === value(hand(state).cards[1])
export const engine = {
  init(ids, names, pick) {
    const state = { ids, names, pick, log: [], round: 0, shoe: mix(Array(6).fill(pack).flat(), pick), chips: Object.fromEntries(ids.map(id => [id, CHIPS])), over: false }
    startRound(state)
    return state
  },
  waiting: state => state.phase === 'bet' ? state.ids.filter(id => canBet(state, id) && !state.bets[id]) : state.phase === 'play' ? [state.turn.id] : state.ids.filter(id => !state.ready[id]),
  limit: state => state.phase === 'show' ? 10_000 : 20_000,
  optional: state => state.phase === 'show',
  prompt: state => state.phase === 'bet' ? 'Place your bet' : state.phase === 'show' ? 'Round over' : 'Your turn',
  apply(state, id, [action, amount]) {
    if (state.phase === 'bet') {
      const bet = whole(amount)
      need(action === 'bet' && !state.bets[id], 'You already placed your bet.')
      need(bet >= MIN && bet % 10 === 0 && bet <= state.chips[id], `Bet in tens, from ${MIN} up to all your chips.`)
      state.chips[id] -= bet
      state.bets[id] = bet
      if (!engine.waiting(state).length) deal(state)
      return
    }
    if (state.phase === 'show') {
      need(action === 'next' && !state.ready[id])
      state.ready[id] = true
      if (!engine.waiting(state).length) startRound(state)
      return
    }
    need(state.turn.id === id, 'It isn’t your turn.')
    const now = hand(state)
    if (action === 'hit') now.cards.push(card(state))
    else if (action === 'stand') now.done = true
    else if (action === 'double') { need(canDouble(state, id), 'You can’t double this hand.'); state.chips[id] -= now.bet; now.bet *= 2; now.cards.push(card(state)); now.done = true }
    else if (action === 'split') {
      need(canSplit(state, id), 'You can’t split this hand.')
      state.chips[id] -= now.bet
      const aces = rank(now.cards[0]) === 'A'
      state.hands[id] = now.cards.map(first => ({ cards: [first, card(state)], bet: now.bet, split: true, done: aces }))
    } else need(false)
    advance(state)
  },
  auto(state, id, away, at) { engine.apply(state, id, state.phase === 'bet' ? ['bet', String(MIN)] : state.phase === 'show' ? ['next'] : total(hand(state).cards).sum < 12 ? ['hit'] : ['stand'], at) },
  // CPU player: sensible bets and close to basic strategy.
  bot(state, id) {
    if (state.phase === 'bet') return `bet ${Math.max(MIN, Math.min(200, Math.floor(state.chips[id] / 80) * 10))}`
    if (state.phase === 'show') return 'next'
    const { sum, soft } = total(hand(state).cards), dealer = value(state.dealer[0]), first = rank(hand(state).cards[0])
    if (canSplit(state, id) && ['A', '8'].includes(first)) return 'split'
    if (canDouble(state, id) && !soft && (sum === 11 || sum === 10 && dealer < 10)) return 'double'
    return soft ? (sum < 18 ? 'hit' : 'stand') : sum < 12 || sum < 17 && dealer > 6 ? 'hit' : 'stand'
  },
  values: state => state.chips,
}

const suits = { S: '♠', H: '♥', D: '♦', C: '♣' }
const picture = text => text ? `<span class="playing-card ${'HD'.includes(text.at(-1)) ? 'red' : ''}">${rank(text)}<i>${suits[text.at(-1)]}</i></span>` : '<span class="playing-card back" aria-label="Hidden card"></span>'
const sumOf = cards => { const { sum, soft } = total(cards); return `${soft && sum < 21 ? `${sum - 10} or ` : ''}${sum}` }
function view({ state, uid, ui, waiting, away }) {
  const mine = waiting.includes(uid), hidden = state.phase === 'play', chips = state.chips[uid]
  const bet = Math.min(Number(ui.bet) || 50, Math.floor(chips / 10) * 10)
  return `<p class="caption">Round ${state.round} of ${ROUNDS} · dealer stands on 17 · blackjack pays 3 to 2</p>
    <div class="felt"><b>Dealer</b><div class="cards">${state.dealer.length ? (hidden ? [state.dealer[0], null] : state.dealer).map(picture).join('') : '<span class="muted">Waiting for bets</span>'}</div>${state.dealer.length ? `<small>${sumOf(hidden ? state.dealer.slice(0, 1) : state.dealer)}</small>` : ''}</div>
    <div class="seats wide-seats">${state.ids.map(id => `<div class="seat ${waiting.includes(id) ? 'turn' : ''}"><b>${esc(state.names[id])}${id === uid ? ' <small>(you)</small>' : ''}</b><span>${state.chips[id]} chips${state.bets[id] ? ` · bet ${(state.hands[id] || [{ bet: state.bets[id] }]).reduce((sum, item) => sum + item.bet, 0)}` : ''}</span>${away(id) ? '<small>Away</small>' : ''}
      ${(state.hands[id] || []).map((item, index) => `<div class="cards ${state.turn?.id === id && state.turn.index === index ? 'now' : ''}">${item.cards.map(picture).join('')}<small>${sumOf(item.cards)}${item.result ? ` · <b class="${item.result.toLowerCase()}">${item.result}</b>` : ''}</small></div>`).join('')}</div>`).join('')}</div>
    ${state.over ? '' : state.phase === 'bet' ? (mine ? `<div class="actions">${[10, 50, 100, 250, 500].filter(amount => amount <= chips).map(amount => `<button type="button" class="button secondary" data-ui="bet:${amount}" aria-pressed="${bet === amount}">${amount}</button>`).join('')}<button type="button" class="button secondary" data-ui="bet:${Math.floor(chips / 10) * 10}">All In</button>${button(`Bet ${bet}`, `bet ${bet}`, { kind: 'primary' })}</div>` : `<p class="notice">${chips < MIN && !state.bets[uid] ? 'You are out of chips. Watch how it ends.' : 'Bet placed.'}</p>`)
    : state.phase === 'show' ? `<div class="actions">${button(state.ready[uid] ? 'Waiting For Others' : 'Next Round', 'next', { kind: 'primary', off: state.ready[uid] })}</div>`
    : `<div class="actions">${button('Hit', 'hit', { kind: 'primary', off: !mine })}${button('Stand', 'stand', { off: !mine })}${button('Double', 'double', { off: !canDouble(state, uid) })}${button('Split', 'split', { off: !canSplit(state, uid) })}</div>`}
    ${logView(state, 4)}`
}
view.ui = { bet: (ui, bet) => ({ bet }) }
export const { setup, score, mount, finishedAt, turns, prizes } = tableGame({ engine, view, prizes: [100, 50, 30, 20, 10, 10, 10, 10] })
