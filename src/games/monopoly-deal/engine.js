import { mix, need, note, numbers, seat, seated, whole } from '../table.js'

const HAND = 7, PLAYS = 3, SETS = 3
// Rent for 1, 2, 3… cards of a color. The number of steps is also the size of a full set.
export const sets = {
  brown: { name: 'Brown', tone: '#8b5a3c', rent: [1, 2], value: 1 }, sky: { name: 'Light Blue', tone: '#8fd3f4', rent: [1, 2, 3], value: 1 }, pink: { name: 'Pink', tone: '#e667b0', rent: [1, 2, 4], value: 2 },
  orange: { name: 'Orange', tone: '#f39a3d', rent: [1, 3, 5], value: 2 }, red: { name: 'Red', tone: '#e2443f', rent: [2, 3, 6], value: 3 }, yellow: { name: 'Yellow', tone: '#f4d83a', rent: [2, 4, 6], value: 3 },
  green: { name: 'Green', tone: '#3aa655', rent: [2, 4, 7], value: 4 }, navy: { name: 'Dark Blue', tone: '#3f5fd0', rent: [3, 8], value: 4 }, rail: { name: 'Stations', tone: '#9a97ad', rent: [1, 2, 3, 4], value: 2 }, utility: { name: 'Utilities', tone: '#d9d4ec', rent: [1, 2], value: 2 },
}
export const kinds = {
  go: { name: 'Pass Go', value: 1, count: 10, help: 'Draw 2 cards' }, no: { name: 'Just Say No', value: 4, count: 3, help: 'Cancel a card played against you' }, breaker: { name: 'Deal Breaker', value: 5, count: 2, help: 'Take a full set' },
  sly: { name: 'Sly Deal', value: 3, count: 3, help: 'Take one property, not from a full set' }, forced: { name: 'Forced Deal', value: 3, count: 3, help: 'Swap one property, not from a full set' }, debt: { name: 'Debt Collector', value: 3, count: 3, help: 'One player pays you $5M' },
  birthday: { name: 'It’s My Birthday', value: 2, count: 3, help: 'Everyone pays you $2M' }, double: { name: 'Double The Rent', value: 1, count: 2, help: 'Play together with a rent card' }, house: { name: 'House', value: 3, count: 3, help: 'Full set rent +$3M' }, hotel: { name: 'Hotel', value: 4, count: 2, help: 'Rent +$4M on a set with a house' },
}
const every = Object.keys(sets)
const copies = (count, card) => Array.from({ length: count }, () => card)
export const cards = [
  ...[[1, 6], [2, 5], [3, 3], [4, 3], [5, 2], [10, 1]].flatMap(([value, count]) => copies(count, { type: 'money', name: `$${value}M`, value })),
  ...Object.entries(kinds).flatMap(([kind, { name, value, count }]) => copies(count, { type: 'action', kind, name, value })),
  ...[['navy', 'green'], ['rail', 'utility'], ['sky', 'brown'], ['pink', 'orange'], ['red', 'yellow']].flatMap(colors => copies(2, { type: 'rent', colors, name: `Rent: ${colors.map(color => sets[color].name).join(' Or ')}`, value: 1 })),
  ...copies(3, { type: 'rent', any: true, colors: every, name: 'Rent: Any Color, One Player', value: 3 }),
  ...every.flatMap(color => copies(sets[color].rent.length, { type: 'property', colors: [color], name: sets[color].name, value: sets[color].value })),
  ...[[['navy', 'green'], 4, 1], [['green', 'rail'], 4, 1], [['utility', 'rail'], 2, 1], [['sky', 'rail'], 4, 1], [['sky', 'brown'], 1, 1], [['pink', 'orange'], 2, 2], [['red', 'yellow'], 3, 2]]
    .flatMap(([colors, value, count]) => copies(count, { type: 'property', wild: true, colors, name: `${colors.map(color => sets[color].name).join(' Or ')} Wild`, value })),
  ...copies(2, { type: 'property', wild: true, any: true, colors: every, name: 'Any Color Wild', value: 0 }),
]
const others = (state, id) => state.ids.filter(other => other !== id)
export const current = state => state.ids[state.turn]
export const inColor = (state, id, color) => state.props[id].filter(item => item.color === color)
export const isFull = (state, id, color) => { const mine = inColor(state, id, color); return mine.length >= sets[color].rent.length && mine.some(({ card }) => !cards[card].any) }
export const fullSets = (state, id) => every.filter(color => isFull(state, id, color))
const hasBuilding = (state, id, color, kind) => state.build[id].some(item => item.color === color && cards[item.card].kind === kind)
export function rentOf(state, id, color) {
  const count = Math.min(inColor(state, id, color).length, sets[color].rent.length)
  if (!count) return 0
  return sets[color].rent[count - 1] + (isFull(state, id, color) ? hasBuilding(state, id, color, 'house') * 3 + hasBuilding(state, id, color, 'hotel') * 4 : 0)
}
export const sum = list => list.reduce((total, card) => total + cards[card].value, 0)
export const payable = (state, id) => [...state.bank[id], ...state.build[id].map(({ card }) => card), ...state.props[id].map(({ card }) => card)].filter(card => cards[card].value > 0)
// Cards that can be stolen one at a time: anything that isn't holding a full set together.
export const loose = (state, id) => state.props[id].filter(({ color }) => !isFull(state, id, color) || inColor(state, id, color).length > sets[color].rent.length)
const no = card => cards[card].kind === 'no'

function drawCards(state, id, count) {
  for (let i = 0; i < count; i++) {
    if (!state.deck.length) { state.deck = mix(state.discard, state.pick); state.discard = [] }
    if (state.deck.length) state.hands[id].push(state.deck.pop())
  }
}
function begin(state) { state.plays = 0; drawCards(state, current(state), state.hands[current(state)].length ? 2 : 5) }
// Houses and hotels go to the bank when their set is broken up.
function tidy(state) {
  for (const id of state.ids) {
    const lost = state.build[id].filter(({ color }) => !isFull(state, id, color))
    if (lost.length) { state.build[id] = state.build[id].filter(item => !lost.includes(item)); state.bank[id].push(...lost.map(({ card }) => card)) }
  }
}
function give(state, from, to, card) {
  const place = state.props[from].findIndex(item => item.card === card)
  if (place >= 0) { state.props[to].push(...state.props[from].splice(place, 1)); return }
  for (const list of [state.bank[from], state.build[from]]) {
    const index = list.findIndex(item => (item.card ?? item) === card)
    if (index >= 0) { list.splice(index, 1); state.bank[to].push(card); return }
  }
}
const drop = (state, id, card) => state.hands[id].splice(state.hands[id].indexOf(card), 1)
const holdsNo = (state, id) => state.hands[id].some(no)
function perform(state, { id, kind, card, mine, color }) {
  const { from } = state.pending, thief = state.names[from], victim = state.names[id]
  if (kind === 'sly') { give(state, id, from, card); note(state, `${thief} takes ${cards[card].name} from ${victim}`) }
  if (kind === 'forced') { give(state, id, from, card); give(state, from, id, mine); note(state, `${thief} swaps ${cards[mine].name} for ${victim}’s ${cards[card].name}`) }
  if (kind === 'breaker') {
    const taken = inColor(state, id, color).sort((a, b) => Boolean(cards[a.card].any) - Boolean(cards[b.card].any)).slice(0, sets[color].rent.length)
    const built = state.build[id].filter(item => item.color === color)
    state.props[id] = state.props[id].filter(item => !taken.includes(item))
    state.build[id] = state.build[id].filter(item => !built.includes(item))
    state.props[from].push(...taken)
    state.build[from].push(...built)
    note(state, `${thief} breaks up ${victim}’s ${sets[color].name} set and takes it!`)
  }
}
const finish = (state, item) => { state.pending.items = state.pending.items.filter(other => other !== item); if (!state.pending.items.length) state.pending = null }
// Settles everything that needs no decision, then checks for a winner.
function resolve(state) {
  for (const item of state.pending?.items.slice() || []) {
    if (item.stage === 'source') { if (!holdsNo(state, state.pending.from)) finish(state, item) }
    else if (item.kind === 'pay') { if (!payable(state, item.id).length) { note(state, `${state.names[item.id]} has nothing to pay with`); finish(state, item) } }
    else if (!holdsNo(state, item.id)) { perform(state, item); finish(state, item) }
  }
  tidy(state)
  const winner = [current(state), ...others(state, current(state))].find(id => fullSets(state, id).length >= SETS)
  if (winner) { state.over = true; state.winner = winner; state.pending = null; note(state, `${state.names[winner]} has ${SETS} full sets and wins!`) }
}
// Cheapest way to pay from the bank, then loose properties, then full sets.
export function suggest(state, id, owed) {
  const best = new Map([[0, []]])
  for (const card of state.bank[id]) for (const [total, used] of [...best]) { const next = total + cards[card].value; if (!best.has(next) || best.get(next).length > used.length + 1) best.set(next, [...used, card]) }
  const exact = [...best.keys()].filter(total => total >= owed).sort((a, b) => a - b)[0]
  if (exact !== undefined) return best.get(exact)
  const chosen = [...state.bank[id]], spare = loose(state, id).map(({ card }) => card)
  const rest = payable(state, id).filter(card => !chosen.includes(card)).sort((a, b) => spare.includes(b) - spare.includes(a) || cards[a].value - cards[b].value)
  while (sum(chosen) < owed && rest.length) chosen.push(rest.shift())
  return chosen
}
const plays = {
  bank(state, id, card) { need(cards[card].type !== 'property' && cards[card].value, 'Properties can’t go in the bank.'); drop(state, id, card); state.bank[id].push(card); note(state, `${state.names[id]} banks ${cards[card].name}`) },
  put(state, id, card, [color]) {
    need(cards[card].type === 'property' && cards[card].colors.includes(color), 'That card can’t go there.')
    drop(state, id, card); state.props[id].push({ card, color }); note(state, `${state.names[id]} puts down ${sets[color].name}`)
  },
  rent(state, id, card, [color, who, extra]) {
    const { type, colors, any } = cards[card], doubles = state.hands[id].filter(item => cards[item].kind === 'double').slice(0, whole(extra ?? '0'))
    need(type === 'rent' && colors.includes(color) && rentOf(state, id, color), 'You can’t charge rent for that color.')
    need(doubles.length === whole(extra ?? '0') && state.plays + 1 + doubles.length <= PLAYS, 'You can’t double the rent now.')
    const targets = any ? [seated(state, who)] : others(state, id)
    need(!targets.includes(id), 'Choose another player.')
    const owed = rentOf(state, id, color) * 2 ** doubles.length
    for (const used of [card, ...doubles]) { drop(state, id, used); state.discard.push(used) }
    state.plays += doubles.length
    note(state, `${state.names[id]} charges $${owed}M rent for ${sets[color].name}${any ? ` to ${state.names[targets[0]]}` : ''}`)
    ask(state, id, targets.map(target => ({ id: target, kind: 'pay', owed })))
  },
}
const ask = (state, from, items) => { state.pending = { from, items: items.map(item => ({ ...item, stage: 'target' })) } }
const target = (state, id, who) => { const other = seated(state, who); need(other !== id, 'Choose another player.'); return other }
const stealable = (state, id, text) => { const item = loose(state, id).find(({ card }) => card === whole(text)); need(item, 'That property can’t be taken.'); return item.card }
const powers = {
  go(state, id) { drawCards(state, id, 2); note(state, `${state.names[id]} passes Go and draws 2`) },
  birthday(state, id) { note(state, `It’s ${state.names[id]}’s birthday: everyone pays $2M`); ask(state, id, others(state, id).map(other => ({ id: other, kind: 'pay', owed: 2 }))) },
  debt(state, id, [who]) { const other = target(state, id, who); return () => { note(state, `${state.names[id]} collects $5M from ${state.names[other]}`); ask(state, id, [{ id: other, kind: 'pay', owed: 5 }]) } },
  sly(state, id, [who, theirs]) { const other = target(state, id, who), card = stealable(state, other, theirs); return () => { note(state, `${state.names[id]} plays Sly Deal on ${state.names[other]}`); ask(state, id, [{ id: other, kind: 'sly', card }]) } },
  forced(state, id, [who, theirs, ours]) { const other = target(state, id, who), card = stealable(state, other, theirs), mine = stealable(state, id, ours); return () => { note(state, `${state.names[id]} plays Forced Deal on ${state.names[other]}`); ask(state, id, [{ id: other, kind: 'forced', card, mine }]) } },
  breaker(state, id, [who, color]) { const other = target(state, id, who); need(Object.hasOwn(sets, color ?? '') && isFull(state, other, color), 'That isn’t a full set.'); return () => { note(state, `${state.names[id]} plays Deal Breaker on ${state.names[other]}`); ask(state, id, [{ id: other, kind: 'breaker', color }]) } },
}
for (const kind of ['house', 'hotel']) powers[kind] = (state, id, [color], card) => {
  need(Object.hasOwn(sets, color ?? '') && !['rail', 'utility'].includes(color) && isFull(state, id, color) && !hasBuilding(state, id, color, kind) && (kind === 'house' || hasBuilding(state, id, color, 'house')), 'You can’t build there.')
  return () => { state.discard.pop(); state.build[id].push({ card, color }); note(state, `${state.names[id]} adds a ${kind} to ${sets[color].name}`) }
}
plays.use = (state, id, card, rest) => {
  const power = powers[cards[card].kind]
  need(power, 'That card can’t be played on its own.')
  // Powers that need checks return what to do next, so nothing changes if the choice was wrong.
  const spend = () => { drop(state, id, card); state.discard.push(card) }
  if (power.length < 3) { spend(); power(state, id) } else { const act = power(state, id, rest, card); spend(); act() }
}
function respond(state, id, action, [value]) {
  const { from, items } = state.pending
  if (id === from) {
    const item = items.find(other => other.stage === 'source' && other.id === seated(state, value))
    need(item, 'Wait for the other player.')
    if (action === 'no') { spendNo(state, id); item.stage = 'target' } else { need(action === 'ok'); finish(state, item) }
    return
  }
  const item = items.find(other => other.id === id && other.stage === 'target')
  need(item, 'Wait for the other players.')
  if (action === 'no') { spendNo(state, id); item.stage = 'source' }
  else if (item.kind !== 'pay') { need(action === 'ok'); perform(state, item); finish(state, item) }
  else {
    need(action === 'pay', 'You have to pay or say no.')
    const chosen = numbers(value), all = payable(state, id)
    need(new Set(chosen).size === chosen.length && chosen.every(card => all.includes(card)), 'You can’t pay with that.')
    need(sum(chosen) >= item.owed || chosen.length === all.length, `Choose cards worth at least $${item.owed}M.`)
    for (const card of chosen) give(state, id, from, card)
    note(state, `${state.names[id]} pays ${state.names[from]} $${sum(chosen)}M`)
    finish(state, item)
  }
}
function spendNo(state, id) {
  const card = state.hands[id].find(no)
  need(card !== undefined, 'You don’t have a Just Say No.')
  drop(state, id, card); state.discard.push(card)
  note(state, `${state.names[id]} says no!`)
}
const cheapest = (state, id) => [...state.hands[id]].sort((a, b) => (cards[a].type === 'property') - (cards[b].type === 'property') || cards[a].value - cards[b].value)
export const toDrop = (state, id) => Math.max(0, state.hands[id].length - HAND)
// Every way to play one card, with a label for its button. swap is your own card for a Forced Deal.
export function options(state, id, card, swap) {
  const { type, kind, colors, any, value } = cards[card], list = [], add = (label, move) => list.push({ label, move })
  const name = other => state.names[other], everyone = others(state, id)
  if (type === 'property') for (const color of colors) add(`Put In ${sets[color].name}`, `put ${card} ${color}`)
  if (type === 'rent') {
    const spare = Math.min(state.hands[id].filter(item => cards[item].kind === 'double').length, PLAYS - state.plays - 1)
    for (const color of colors) for (let extra = 0; rentOf(state, id, color) && extra <= spare; extra++) for (const other of any ? everyone : [null])
      add(`${sets[color].name} Rent $${rentOf(state, id, color) * 2 ** extra}M${extra ? ' (Doubled)' : ''}${other ? ` From ${name(other)}` : ''}`, `rent ${card} ${color} ${other ? seat(state, other) : '-'} ${extra}`)
  }
  if (kind === 'go') add('Draw 2 Cards', `use ${card}`)
  if (kind === 'birthday') add('Collect $2M From Everyone', `use ${card}`)
  if (kind === 'debt') for (const other of everyone) add(`Collect $5M From ${name(other)}`, `use ${card} ${seat(state, other)}`)
  if (kind === 'sly') for (const other of everyone) for (const item of loose(state, other)) add(`Take ${cards[item.card].name} From ${name(other)}`, `use ${card} ${seat(state, other)} ${item.card}`)
  if (kind === 'forced' && swap !== undefined) for (const other of everyone) for (const item of loose(state, other)) add(`Swap For ${name(other)}’s ${cards[item.card].name}`, `use ${card} ${seat(state, other)} ${item.card} ${swap}`)
  if (kind === 'breaker') for (const other of everyone) for (const color of fullSets(state, other)) add(`Take ${name(other)}’s ${sets[color].name} Set`, `use ${card} ${seat(state, other)} ${color}`)
  if (kind === 'house' || kind === 'hotel') for (const color of fullSets(state, id)) if (!['rail', 'utility'].includes(color) && !hasBuilding(state, id, color, kind) && (kind === 'house' || hasBuilding(state, id, color, 'house'))) add(`Build On ${sets[color].name}`, `use ${card} ${color}`)
  if (type !== 'property' && value) add(`Bank It As $${value}M`, `bank ${card}`)
  return list
}
// CPU player: scores every legal play and picks the best one.
function bot(state, id) {
  if (state.pending) {
    const refuse = holdsNo(state, id)
    if (state.pending.from === id) { const item = state.pending.items.find(other => other.stage === 'source'); return `${refuse && item.kind === 'breaker' ? 'no' : 'ok'} ${seat(state, item.id)}` }
    const item = state.pending.items.find(other => other.id === id && other.stage === 'target')
    if (refuse && (item.kind === 'breaker' || item.owed >= 5 || ['sly', 'forced'].includes(item.kind) && inColor(state, id, state.props[id].find(({ card }) => card === item.card)?.color).length > 1)) return 'no'
    return item.kind === 'pay' ? `pay ${suggest(state, id, item.owed).join(',')}` : 'ok'
  }
  const progress = (color, more) => Math.min(1, (inColor(state, id, color).length + more) / sets[color].rent.length)
  const rate = move => {
    const [action, text, a, b, extra] = move.split(' '), { kind, colors, any, value } = cards[whole(text)]
    if (action === 'put') return isFull(state, id, a) ? 12 : (progress(a, 1) === 1 ? 90 : 50 + progress(a, 1) * 20) - (any && !inColor(state, id, a).length ? 45 : 0)
    if (action === 'rent') return rentOf(state, id, a) * 2 ** whole(extra) >= 3 ? 40 + rentOf(state, id, a) * 3 : 8
    if (action === 'bank') return kind === 'no' || kind === 'breaker' ? 0 : kind || colors ? 9 : sum(state.bank[id]) < 6 ? 55 : 25 + value
    if (kind === 'sly') { const color = state.props[state.ids[whole(a)]].find(({ card }) => card === whole(b)).color; return progress(color, 1) === 1 ? 95 : 48 }
    return { breaker: 100, go: 65, debt: 58, birthday: 52, house: 57, hotel: 57 }[kind] || 0
  }
  if (state.plays < PLAYS) {
    const best = state.hands[id].flatMap(card => options(state, id, card)).map(({ move }) => ({ move, score: rate(move) })).sort((a, b) => b.score - a.score)[0]
    if (best && best.score > 7) return best.move
  }
  return `end ${cheapest(state, id).filter(card => !no(card)).slice(0, toDrop(state, id)).join(',') || '-'}`
}
export const engine = {
  bot,
  init(ids, names, pick) {
    const empty = () => Object.fromEntries(ids.map(id => [id, []]))
    // Six or more players need a second deck in the real game, so tables stop at five.
    const state = { ids, names, pick, log: [], deck: mix(cards.keys(), pick), discard: [], hands: empty(), bank: empty(), props: empty(), build: empty(), turn: 0, plays: 0, pending: null, over: false }
    for (const id of ids) drawCards(state, id, 5)
    begin(state)
    return state
  },
  waiting: state => state.pending ? [...new Set(state.pending.items.map(item => item.stage === 'source' ? state.pending.from : item.id))] : [current(state)],
  limit: state => state.pending ? 30_000 : 50_000,
  prompt(state, id) {
    if (!state.pending) return state.plays < PLAYS ? `Your turn: ${PLAYS - state.plays} ${PLAYS - state.plays === 1 ? 'play' : 'plays'} left` : 'No plays left: end your turn'
    if (state.pending.from === id) return 'They said no. Say no back?'
    const item = state.pending.items.find(other => other.id === id)
    return item.kind === 'pay' ? `Pay ${state.names[state.pending.from]} $${item.owed}M` : `${state.names[state.pending.from]} wants your cards`
  },
  apply(state, id, [action, ...rest]) {
    if (state.pending) { respond(state, id, action, rest); return resolve(state) }
    need(current(state) === id, 'It isn’t your turn.')
    if (action === 'end') {
      const list = numbers(rest[0])
      need(new Set(list).size === list.length && list.every(card => state.hands[id].includes(card)) && list.length === toDrop(state, id), `Choose ${toDrop(state, id)} cards to discard.`)
      for (const card of list) { drop(state, id, card); state.discard.push(card) }
      state.turn = (state.turn + 1) % state.ids.length
      note(state, `${state.names[id]} ends their turn`)
      return begin(state)
    }
    const card = whole(rest[0])
    if (action === 'move') {
      const item = state.props[id].find(other => other.card === card)
      need(item && cards[card].wild && cards[card].colors.includes(rest[1]) && item.color !== rest[1], 'That card can’t move there.')
      item.color = rest[1]
      return resolve(state)
    }
    need(state.plays < PLAYS, 'You already played 3 cards.')
    need(Object.hasOwn(plays, action) && state.hands[id].includes(card), 'You can’t play that.')
    plays[action](state, id, card, rest.slice(1))
    state.plays++
    resolve(state)
  },
  auto(state, id, away) {
    const act = text => engine.apply(state, id, text.split(' '))
    if (state.pending) {
      if (state.pending.from === id) { for (const item of state.pending.items.filter(other => other.stage === 'source')) finish(state, item); return resolve(state) }
      const item = state.pending.items.find(other => other.id === id)
      return act(item.kind === 'pay' ? `pay ${suggest(state, id, item.owed).join(',')}` : 'ok')
    }
    if (away && state.plays < PLAYS) {
      const move = state.hands[id].flatMap(card => options(state, id, card)).find(({ move }) => /^(put|bank)/.test(move) || move.startsWith('use') && cards[whole(move.split(' ')[1])].kind === 'go')
      if (move) return act(move.move)
    }
    act(`end ${cheapest(state, id).slice(0, toDrop(state, id)).join(',') || '-'}`)
  },
  values: state => Object.fromEntries(state.ids.map(id => [id, fullSets(state, id).length * 1000 + (state.winner === id ? 1e6 : 0) + sum(payable(state, id))])),
}
