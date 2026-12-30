import { mix, need, note, numbers, seated, whole } from '../table.js'
import { board, chanceCards, chestCards, groups, JAIL } from './board.js'

const START = 1500, GO = 200, BAIL = 50
export const BID_STEP = 10
const OFFERS = 3 // Trade offers per turn, so nobody can stall the game.
const alive = state => state.ids.filter(id => !state.out.includes(id))
export const current = state => state.ids[state.turn]
export const owned = (state, id) => Object.keys(state.owner).map(Number).filter(square => state.owner[square] === id).sort((a, b) => a - b)
const houses = (state, square) => state.houses[square] || 0
export const monopoly = (state, square) => groups[board[square].color].every(other => state.owner[other] === state.owner[square])
const groupBuilt = (state, square) => groups[board[square].color].some(other => houses(state, other))
export const mortgageValue = square => board[square].price / 2
export const redeemCost = square => Math.ceil(mortgageValue(square) * 1.1)
// Cash a player could still raise by selling every house and mortgaging everything.
const liquid = (state, id) => owned(state, id).reduce((sum, square) => sum + (state.mortgaged[square] ? 0 : mortgageValue(square)) + houses(state, square) * (board[square].build || 0) / 2, 0)
export const worth = (state, id) => state.cash[id] + owned(state, id).reduce((sum, square) => sum + board[square].price * (state.mortgaged[square] ? .5 : 1) + houses(state, square) * (board[square].build || 0), 0)

const settled = state => { state.phase = state.again ? 'roll' : 'end' }
function nextTurn(state) {
  do state.turn = (state.turn + 1) % state.ids.length; while (state.out.includes(current(state)))
  Object.assign(state, { phase: 'roll', doubles: 0, again: false, offers: 0 })
}
function bankrupt(state, id, to) {
  const name = state.names[id]
  let cash = state.cash[id]
  for (const square of owned(state, id)) {
    cash += houses(state, square) * (board[square].build || 0) / 2
    delete state.houses[square]
    if (to) state.owner[square] = to
    else { delete state.owner[square]; delete state.mortgaged[square] }
  }
  if (to) { state.cash[to] += cash; state.free[to] += state.free[id] }
  state.cash[id] = 0
  state.free[id] = 0
  state.out.push(id)
  note(state, `${name} is bankrupt${to ? `. ${state.names[to]} takes everything` : ''}`)
  if (alive(state).length === 1) { state.over = true; note(state, `${state.names[alive(state)[0]]} wins!`) }
}
// Pays debts in order. Stops at the first player who has to sell something before they can pay.
function collect(state) {
  while (state.debts.length && !state.over) {
    const { id, to, amount } = state.debts[0]
    if (state.out.includes(id) || state.out.includes(to)) { state.debts.shift(); continue }
    if (state.cash[id] >= amount) { state.cash[id] -= amount; if (to) state.cash[to] += amount; state.debts.shift() }
    else if (state.cash[id] + liquid(state, id) < amount) { bankrupt(state, id, to); state.debts.shift() }
    else return
  }
  if (!state.over && state.out.includes(current(state))) nextTurn(state)
}
const owe = (state, id, to, amount) => { if (amount > 0) state.debts.push({ id, to, amount }) }
function jail(state, id) {
  Object.assign(state, { again: false, phase: 'end' })
  state.pos[id] = JAIL
  state.jail[id] = 1
  note(state, `${state.names[id]} goes to jail`)
}
function go(state, id, square, forward = true) {
  if (forward && square < state.pos[id]) { state.cash[id] += GO; note(state, `${state.names[id]} passes GO: +$${GO}`) }
  state.pos[id] = square
}
export function rentFor(state, square, dice, card = '') {
  const { type, color, rent } = board[square], count = groups[color].filter(other => state.owner[other] === state.owner[square]).length
  if (type === 'rail') return 25 * 2 ** (count - 1) * (card ? 2 : 1)
  if (type === 'utility') return dice * (card || count === 2 ? 10 : 4)
  return houses(state, square) ? rent[houses(state, square)] : rent[0] * (monopoly(state, square) ? 2 : 1)
}
function draw(state, id, kind) {
  const list = kind === 'chance' ? chanceCards : chestCards, pile = state[kind]
  const index = pile.shift()
  pile.push(index)
  const card = list[index], name = state.names[id]
  state.card = { kind, text: card.text }
  note(state, `${name}: ${card.text}`)
  if (card.gain > 0) state.cash[id] += card.gain
  else if (card.gain) owe(state, id, null, -card.gain)
  if (card.each) for (const other of alive(state)) if (other !== id) card.each > 0 ? owe(state, other, id, card.each) : owe(state, id, other, -card.each)
  if (card.repairs) owe(state, id, null, owned(state, id).reduce((sum, square) => sum + (houses(state, square) === 5 ? card.repairs[1] : houses(state, square) * card.repairs[0]), 0))
  if (card.free) state.free[id]++
  if (card.jail) return jail(state, id)
  if (card.back) { go(state, id, state.pos[id] - card.back, false); return land(state, id) }
  if (card.near) { let square = state.pos[id]; do square = (square + 1) % board.length; while (board[square].type !== card.near); go(state, id, square); return land(state, id, card.near) }
  if (card.to !== undefined) { go(state, id, card.to); land(state, id) }
}
function land(state, id, card = '') {
  const square = state.pos[id], { type, name, amount, price } = board[square]
  if (type === 'police') return jail(state, id)
  if (type === 'tax') { note(state, `${state.names[id]} pays ${name}: $${amount}`); return owe(state, id, null, amount) }
  if (type === 'chance' || type === 'chest') return draw(state, id, type)
  if (!price) return
  const owner = state.owner[square]
  if (!owner) { state.phase = 'buy'; return }
  if (owner === id || state.mortgaged[square]) return
  const rent = rentFor(state, square, state.dice[0] + state.dice[1], card)
  note(state, `${state.names[id]} owes ${state.names[owner]} $${rent} for ${name}`)
  owe(state, id, owner, rent)
}
function roll(state, id) {
  const dice = state.dice = [state.pick(6) + 1, state.pick(6) + 1], double = dice[0] === dice[1], name = state.names[id]
  state.card = null
  state.again = false
  note(state, `${name} rolls ${dice[0]} + ${dice[1]}`)
  if (state.jail[id]) {
    if (double) note(state, `${name} rolls doubles and leaves jail`)
    else if (state.jail[id]++ < 3) { state.phase = 'end'; return }
    else { note(state, `${name} pays $${BAIL} to leave jail`); owe(state, id, null, BAIL); collect(state); if (state.over || state.out.includes(id)) return }
    state.jail[id] = 0
  } else if (double) {
    if (++state.doubles === 3) { note(state, `${name} rolled three doubles in a row`); return jail(state, id) }
    state.again = true
  }
  settled(state)
  go(state, id, (state.pos[id] + dice[0] + dice[1]) % board.length)
  note(state, `${name} lands on ${board[state.pos[id]].name}`)
  land(state, id)
}
const bidders = state => alive(state).filter(id => id !== state.auction.high && !state.auction.passed.includes(id) && state.cash[id] >= state.auction.bid + BID_STEP)
function closeAuction(state) {
  if (bidders(state).length) return
  const { square, bid, high } = state.auction
  if (high) { state.cash[high] -= bid; state.owner[square] = high; note(state, `${state.names[high]} wins ${board[square].name} for $${bid}`) }
  else note(state, `Nobody buys ${board[square].name}`)
  state.auction = null
  settled(state)
}
const canManage = (state, id) => state.debts.length ? state.debts[0].id === id : !state.trade && current(state) === id && state.phase !== 'auction'
export const canMortgage = (state, square) => !state.mortgaged[square] && !groupBuilt(state, square)
export const canBuild = (state, square) => {
  const group = groups[board[square].color]
  return board[square].type === 'street' && monopoly(state, square) && houses(state, square) < 5 && group.every(other => !state.mortgaged[other] && houses(state, other) >= houses(state, square))
}
export const canSell = (state, square) => houses(state, square) > 0 && groups[board[square].color].every(other => houses(state, other) <= houses(state, square))
function sell(state, id, square) { state.cash[id] += board[square].build / 2; if (houses(state, square) === 1) delete state.houses[square]; else state.houses[square]-- }
function mortgage(state, id, square) { state.mortgaged[square] = true; state.cash[id] += mortgageValue(square) }
export const canTrade = (state, square) => !groupBuilt(state, square)
function checkTrade(state, { from, to, give, get, giveCash, getCash }) {
  need([...give, ...get].every(square => board[square]?.price && canTrade(state, square)), 'Sell the houses in that color first.')
  need(give.every(square => state.owner[square] === from) && get.every(square => state.owner[square] === to), 'Those properties have changed hands.')
  need(state.cash[from] >= giveCash && state.cash[to] >= getCash, 'There isn’t enough cash for that trade.')
}
const actions = {
  roll(state, id) { need(state.phase === 'roll', 'You already rolled.'); roll(state, id) },
  bail(state, id) {
    need(state.phase === 'roll' && state.jail[id], 'You aren’t in jail.')
    if (state.free[id]) { state.free[id]--; note(state, `${state.names[id]} uses a Get Out Of Jail card`) }
    else { need(state.cash[id] >= BAIL, `You need $${BAIL}.`); state.cash[id] -= BAIL; note(state, `${state.names[id]} pays $${BAIL} to leave jail`) }
    state.jail[id] = 0
  },
  buy(state, id) {
    const square = state.pos[id], { price, name } = board[square]
    need(state.phase === 'buy', 'There is nothing to buy.')
    need(state.cash[id] >= price, 'You don’t have enough cash.')
    state.cash[id] -= price
    state.owner[square] = id
    note(state, `${state.names[id]} buys ${name} for $${price}`)
    settled(state)
  },
  skip(state, id) {
    need(state.phase === 'buy', 'There is nothing to skip.')
    state.phase = 'auction'
    state.auction = { square: state.pos[id], bid: 0, high: null, passed: [] }
    note(state, `${board[state.pos[id]].name} goes to auction`)
    closeAuction(state)
  },
  end(state) { need(state.phase === 'end', 'Finish your move first.'); nextTurn(state) },
  offer(state, id, [who, give, get, giveCash, getCash]) {
    need(['roll', 'end'].includes(state.phase) && state.offers < OFFERS, `You can make ${OFFERS} offers per turn.`)
    const trade = { from: id, to: seated(state, who), give: [...new Set(numbers(give))], get: [...new Set(numbers(get))], giveCash: whole(giveCash), getCash: whole(getCash) }
    need(trade.to !== id && !state.out.includes(trade.to), 'Choose another player.')
    need(trade.giveCash >= 0 && trade.getCash >= 0, 'Enter whole dollars.')
    need((trade.give.length || trade.giveCash) && (trade.get.length || trade.getCash), 'Both sides have to give something.')
    checkTrade(state, trade)
    state.offers++
    state.trade = trade
    note(state, `${state.names[id]} offers ${state.names[trade.to]} a trade`)
  },
}
const property = (state, id, text) => { const square = whole(text); need(board[square]?.price && state.owner[square] === id, 'That isn’t yours.'); return square }
const manage = {
  mortgage(state, id, square) { need(canMortgage(state, square), 'Sell the houses in that color first.'); mortgage(state, id, square) },
  redeem(state, id, square) { need(!state.debts.length && state.mortgaged[square] && state.cash[id] >= redeemCost(square), 'You can’t pay that off now.'); state.cash[id] -= redeemCost(square); delete state.mortgaged[square] },
  build(state, id, square) {
    need(!state.debts.length && canBuild(state, square), 'Own the whole color and build evenly.')
    need(state.cash[id] >= board[square].build, 'You don’t have enough cash.')
    state.cash[id] -= board[square].build
    state.houses[square] = houses(state, square) + 1
    note(state, `${state.names[id]} builds ${state.houses[square] === 5 ? 'a hotel' : 'a house'} on ${board[square].name}`)
  },
  sell(state, id, square) { need(canSell(state, square), 'Sell houses evenly across the color.'); sell(state, id, square) },
}
function raise(state, id) {
  const { amount } = state.debts[0]
  while (state.cash[id] < amount) {
    const mine = owned(state, id), square = mine.filter(item => canMortgage(state, item)).sort((a, b) => mortgageValue(a) - mortgageValue(b))[0]
    if (square !== undefined) mortgage(state, id, square)
    else sell(state, id, mine.find(item => canSell(state, item)))
  }
  note(state, `${state.names[id]} sells and mortgages to pay $${amount}`)
}
// What a property is worth to a player: more when it completes their color, or keeps someone else from theirs.
function appeal(state, square, id) {
  const group = groups[board[square].color], mine = group.filter(other => other !== square && state.owner[other] === id).length
  return board[square].price * (state.mortgaged[square] ? .6 : 1) * (mine === group.length - 1 ? 2 : 1 + mine * .15)
}
// CPU player. Returns the next move as text.
function bot(state, id, chance = Math.random) {
  const cash = state.cash[id], total = (squares, who) => squares.reduce((sum, square) => sum + appeal(state, square, who), 0)
  if (state.trade) { const { give, get, giveCash, getCash } = state.trade; return total(give, id) + giveCash >= (total(get, id) + getCash) * 1.1 && cash - getCash >= 50 ? 'accept' : 'decline' }
  if (state.debts.length) return 'raise'
  if (state.phase === 'auction') {
    const { square, bid } = state.auction, limit = Math.min(cash - 80, appeal(state, square, id) * (.65 + (square * 7 + state.ids.indexOf(id) * 3) % 5 / 10))
    return bid + BID_STEP <= limit ? `bid ${bid + (bid + 40 <= limit ? 40 : BID_STEP)}` : 'pass'
  }
  const square = state.pos[id]
  if (state.phase === 'buy') return cash >= board[square].price + (appeal(state, square, id) >= board[square].price * 2 ? 0 : 80) ? 'buy' : 'skip'
  if (state.phase === 'roll') return state.jail[id] && (state.free[id] || cash > 400 && Object.keys(state.owner).length < 22) ? 'bail' : 'roll'
  const mine = owned(state, id), site = mine.filter(item => canBuild(state, item) && cash - board[item].build >= 180).sort((a, b) => houses(state, a) - houses(state, b) || board[b].price - board[a].price)[0]
  if (site !== undefined) return `build ${site}`
  const redeem = mine.find(item => state.mortgaged[item] && cash - redeemCost(item) >= 400)
  if (redeem !== undefined) return `redeem ${redeem}`
  // Now and then, offer cash for the one property missing from a color.
  if (!state.offers && chance() < .3) for (const group of Object.values(groups)) {
    const missing = group.filter(item => state.owner[item] !== id), [want] = missing, price = Math.round(board[want ?? 1].price * .17) * 10
    if (missing.length === 1 && state.owner[want] && canTrade(state, want) && cash - price >= 100) return `offer ${state.ids.indexOf(state.owner[want])} - ${want} ${price} 0`
  }
  return 'end'
}
export const engine = {
  bot,
  init: (ids, names, pick) => ({
    ids, names, pick, log: [], turn: 0, phase: 'roll', dice: null, doubles: 0, again: false, offers: 0, card: null, trade: null, auction: null, debts: [], out: [], over: false,
    owner: {}, houses: {}, mortgaged: {}, cash: Object.fromEntries(ids.map(id => [id, START])), ...Object.fromEntries(['pos', 'jail', 'free'].map(key => [key, Object.fromEntries(ids.map(id => [id, 0]))])),
    chance: mix(chanceCards.keys(), pick), chest: mix(chestCards.keys(), pick),
  }),
  waiting: state => state.trade ? [state.trade.to] : state.debts.length ? [state.debts[0].id] : state.phase === 'auction' ? bidders(state) : [current(state)],
  limit: state => state.trade || state.debts.length ? 45_000 : state.phase === 'auction' ? 12_000 : 40_000,
  optional: state => state.phase === 'auction' && !state.trade && !state.debts.length,
  prompt: (state, id) => state.trade ? 'You have a trade offer' : state.debts.length ? `Raise $${state.debts[0].amount} to pay your debt` : { auction: 'Auction: bid or pass', buy: 'Buy it or send it to auction?', end: 'Trade, build or end your turn', roll: state.jail[id] ? 'You are in jail' : 'Your turn: roll the dice' }[state.phase],
  apply(state, id, [action, ...rest]) {
    need(!state.out.includes(id), 'You are out of the game.')
    if (state.trade) {
      const { trade } = state
      if (action === 'cancel') need(id === trade.from)
      else need(id === trade.to && ['accept', 'decline'].includes(action), 'Answer the trade first.')
      if (action === 'accept') {
        checkTrade(state, trade)
        for (const square of trade.give) state.owner[square] = trade.to
        for (const square of trade.get) state.owner[square] = trade.from
        state.cash[trade.from] += trade.getCash - trade.giveCash
        state.cash[trade.to] += trade.giveCash - trade.getCash
      }
      note(state, action === 'accept' ? `${state.names[trade.to]} accepts the trade` : action === 'decline' ? `${state.names[trade.to]} says no` : `${state.names[id]} withdraws the offer`)
      state.trade = null
      return
    }
    if (Object.hasOwn(manage, action)) { need(canManage(state, id), 'Wait for your turn.'); manage[action](state, id, property(state, id, rest[0])); return collect(state) }
    if (state.debts.length) { need(action === 'raise' && state.debts[0].id === id, 'A debt has to be paid first.'); raise(state, id); return collect(state) }
    if (state.phase === 'auction') {
      const { auction } = state
      need(bidders(state).includes(id), 'You can’t bid now.')
      if (action === 'bid') {
        const bid = whole(rest[0])
        need(bid >= auction.bid + BID_STEP && bid <= state.cash[id], `Bid at least $${auction.bid + BID_STEP}, up to your cash.`)
        auction.bid = bid
        auction.high = id
        note(state, `${state.names[id]} bids $${bid}`)
      } else { need(action === 'pass'); auction.passed.push(id) }
      return closeAuction(state)
    }
    need(current(state) === id, 'It isn’t your turn.')
    need(Object.hasOwn(actions, action))
    actions[action](state, id, rest)
    collect(state)
  },
  auto(state, id) {
    const act = (...words) => engine.apply(state, id, words)
    if (state.trade) act('decline')
    else if (state.debts.length) act('raise')
    else if (state.phase === 'auction') act('pass')
    else if (state.phase === 'buy') act(state.cash[id] >= board[state.pos[id]].price + 150 ? 'buy' : 'skip')
    else act(state.phase)
  },
  values: state => Object.fromEntries(state.ids.map(id => [id, state.out.includes(id) ? state.out.indexOf(id) - 100 : worth(state, id)])),
}
