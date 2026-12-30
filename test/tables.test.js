import test from 'node:test'
import assert from 'node:assert/strict'
import { games, results } from '../src/systems/games.js'
import { generator, Illegal, placing, replay, slotFor } from '../src/games/table.js'
import { engine as uno } from '../src/games/uno/index.js'
import { engine as blackjack, total } from '../src/games/blackjack/index.js'
import { engine as monopoly, owned, worth } from '../src/games/monopoly/engine.js'
import { board, groups } from '../src/games/monopoly/board.js'
import { cards, engine as deal, options, payable, suggest, sum } from '../src/games/monopoly-deal/engine.js'

const people = count => Object.fromEntries([...'abcdefgh'].slice(0, count).map(id => [id, { name: id.toUpperCase() }]))
const names = Object.fromEntries([...'abcdefgh'].map(id => [id, id.toUpperCase()]))
const fresh = (engine, count = 2, seed = 7) => engine.init([...'abcdefgh'].slice(0, count), names, generator(seed))
const snapshot = ({ pick, ...state }) => JSON.stringify(state)
const refused = (engine, state, id, text, at = 0) => { const before = snapshot(state); assert.throws(() => engine.apply(state, id, text.split(' '), at), Illegal, text); assert.equal(snapshot(state), before, `${text} changed the table`) }
const act = (engine, state, id, text, at = 0) => engine.apply(state, id, text.split(' '), at)
const card = (find, skip = 0) => cards.map((item, index) => ({ ...item, index })).filter(find)[skip].index

test('UNO: skips, draws, reverse with two players, and calling UNO', () => {
  const state = fresh(uno, 3)
  Object.assign(state, { pile: ['r5'], color: 'r', hands: { a: ['rs', 'b1', 'w'], b: ['g1', 'g2'], c: ['yd', 'r1'] } })
  refused(uno, state, 'b', 'play g1'); refused(uno, state, 'a', 'play b1'); refused(uno, state, 'a', 'play w'); refused(uno, state, 'a', 'play w x'); refused(uno, state, 'a', 'pass'); refused(uno, state, 'a', 'constructor')
  act(uno, state, 'a', 'play rs'); assert.deepEqual(uno.waiting(state), ['c'])
  act(uno, state, 'c', 'play r1', 1000)
  refused(uno, state, 'c', 'catch', 9000); refused(uno, state, 'b', 'catch', 1500)
  act(uno, state, 'b', 'catch', 4000); assert.equal(state.hands.c.length, 3)
  act(uno, state, 'a', 'play w g'); act(uno, state, 'a', 'uno'); assert.equal(state.color, 'g')
  act(uno, state, 'b', 'play g2'); act(uno, state, 'b', 'uno'); assert.equal(state.open, null)
  const two = fresh(uno, 2)
  Object.assign(two, { pile: ['r5'], color: 'r', hands: { a: ['rv', 'wf', 'b1'], b: ['g1'] } })
  act(uno, two, 'a', 'play rv'); assert.deepEqual(uno.waiting(two), ['a'])
  act(uno, two, 'a', 'play wf b'); assert.equal(two.hands.b.length, 5); act(uno, two, 'a', 'play b1'); assert.equal(two.winner, 'a')
})
test('Blackjack: totals, payouts, doubles and splits', () => {
  assert.deepEqual([total(['AS', 'KH']).sum, total(['AS', 'AH', '9C']).sum, total(['AS', 'KH', '5C']).sum], [21, 21, 16])
  const state = fresh(blackjack)
  refused(blackjack, state, 'a', 'bet 5'); refused(blackjack, state, 'a', 'bet 1010'); refused(blackjack, state, 'a', 'bet 1e2')
  // Dealt from the end: a, a, b, b, then the dealer, then hits.
  state.shoe = ['10D', '3S', '2C', '10H', '9H', '8S', '8D', 'KS', 'AS']
  act(blackjack, state, 'a', 'bet 100'); act(blackjack, state, 'b', 'bet 100')
  assert.deepEqual(blackjack.waiting(state), ['b'], 'blackjack needs no decision')
  act(blackjack, state, 'b', 'split'); assert.equal(state.chips.b, 800)
  act(blackjack, state, 'b', 'double'); act(blackjack, state, 'b', 'stand')
  assert.equal(state.phase, 'show'); assert.equal(state.chips.a, 1150); assert.equal(state.chips.b % 10, 0)
})
test('Monopoly: rent, building, debt, auctions, trades and bankruptcy', () => {
  const state = fresh(monopoly)
  Object.assign(state, { pos: { a: 1, b: 0 }, phase: 'buy' })
  refused(monopoly, state, 'b', 'buy'); act(monopoly, state, 'a', 'buy'); assert.equal(state.cash.a, 1440)
  refused(monopoly, state, 'a', 'build 1'); refused(monopoly, state, 'a', 'mortgage 3'); refused(monopoly, state, 'a', 'mortgage constructor')
  state.owner[3] = 'a'
  act(monopoly, state, 'a', 'build 1'); refused(monopoly, state, 'a', 'build 1'); refused(monopoly, state, 'a', 'mortgage 3'); act(monopoly, state, 'a', 'build 3')
  refused(monopoly, state, 'a', 'offer 1 1 - 0 50'); refused(monopoly, state, 'a', 'offer 1 - - 10 0'); refused(monopoly, state, 'a', 'offer 0 - - 10 10')
  state.owner[5] = 'b'; state.owner[6] = 'a'
  act(monopoly, state, 'a', 'offer 1 6 5 20 0'); refused(monopoly, state, 'a', 'accept'); refused(monopoly, state, 'a', 'end'); act(monopoly, state, 'b', 'accept')
  assert.deepEqual([state.owner[5], state.owner[6], state.cash.b], ['a', 'b', 1520])
  act(monopoly, state, 'a', 'end'); assert.deepEqual(monopoly.waiting(state), ['b'])
  Object.assign(state, { phase: 'buy', pos: { a: 0, b: 39 } })
  act(monopoly, state, 'b', 'skip'); refused(monopoly, state, 'a', 'bid 5'); act(monopoly, state, 'a', 'bid 10'); refused(monopoly, state, 'a', 'bid 30'); act(monopoly, state, 'b', 'bid 50'); act(monopoly, state, 'a', 'pass')
  assert.equal(state.owner[39], 'b'); assert.equal(state.phase, 'end')
  state.cash.b = 0; state.debts.push({ id: 'b', to: 'a', amount: 210 })
  refused(monopoly, state, 'b', 'end'); act(monopoly, state, 'b', 'raise'); assert.ok(state.mortgaged[39] && !state.debts.length)
  // Rolling onto a rent that can't be paid even after selling everything ends the game.
  Object.assign(state, { turn: 1, phase: 'roll', houses: {}, cash: { a: 900, b: 1 }, owner: Object.fromEntries(board.flatMap(({ price }, square) => price ? [[square, 'a']] : [])), mortgaged: {} })
  for (const { square, count } of groups.sky.concat(groups.pink).map(square => ({ square, count: 5 }))) state.houses[square] = count
  Object.assign(state, { pos: { a: 0, b: 4 }, pick: () => 1 })
  act(monopoly, state, 'b', 'roll')
  assert.ok(state.over && state.out.includes('b')); assert.equal(state.cash.a, 901)
})
test('Monopoly Deal: the deck, payments, Just Say No and winning', () => {
  assert.equal(cards.length, 106)
  const state = fresh(deal, 3), money = value => card(item => item.type === 'money' && item.value === value), kind = (name, skip) => card(item => item.kind === name, skip), place = (color, skip) => card(item => item.type === 'property' && !item.wild && item.colors[0] === color, skip)
  Object.assign(state.hands, { a: [kind('debt'), kind('no'), kind('sly'), kind('breaker'), place('navy', 0)], b: [kind('no', 1)], c: [] })
  Object.assign(state.bank, { b: [money(3), money(4), money(1)] })
  state.props.b = [0, 1].map(skip => ({ card: place('brown', skip), color: 'brown' }))
  refused(deal, state, 'a', `use ${kind('sly')} 1 ${place('brown', 0)}`); refused(deal, state, 'a', `use ${kind('debt')} 0`); refused(deal, state, 'a', `use ${kind('no')}`); refused(deal, state, 'a', `put ${place('navy', 0)} red`); refused(deal, state, 'a', `bank ${place('navy', 0)}`)
  act(deal, state, 'a', `use ${kind('debt')} 1`); assert.deepEqual(deal.waiting(state), ['b'])
  act(deal, state, 'b', 'no'); assert.deepEqual(deal.waiting(state), ['a']); act(deal, state, 'a', 'no 1'); assert.deepEqual(deal.waiting(state), ['b'])
  assert.equal(sum(suggest(state, 'b', 5)), 5); refused(deal, state, 'b', `pay ${money(3)}`); refused(deal, state, 'b', `pay ${money(4)},${money(4)}`); act(deal, state, 'b', `pay ${suggest(state, 'b', 5)}`)
  assert.equal(sum(state.bank.a), 5)
  act(deal, state, 'a', `use ${kind('breaker')} 1 brown`); assert.equal(state.props.a.length, 2)
  state.props.a.push(...[0, 1].map(skip => ({ card: place('utility', skip), color: 'utility' })), { card: place('navy', 1), color: 'navy' })
  act(deal, state, 'a', `put ${place('navy', 0)} navy`); assert.equal(state.winner, 'a')
})
test('places share points on a tie, and players who left get none', () => {
  assert.deepEqual(placing({ a: 5, b: 9, c: 5, d: 1 }, [100, 50, 30, 20], id => id === 'd'), { a: 50, b: 100, c: 50, d: 0 })
})

const some = (list, pick) => list[pick(list.length)]
const bots = {
  uno: (state, id, pick) => some([...state.hands[id].map(item => `play ${item}${item[0] === 'w' ? ` ${some([...'rygb'], pick)}` : ''}`), 'draw', 'pass', 'uno', 'catch'], pick),
  blackjack: (state, id, pick) => some(state.phase === 'bet' ? [10, 50, 200, 900].map(bet => `bet ${bet}`) : state.phase === 'show' ? ['next'] : ['hit', 'stand', 'double', 'split'], pick),
  monopoly(state, id, pick) {
    const square = pick(40), other = pick(state.ids.length), list = who => owned(state, who).filter(() => !pick(4)).join(',') || '-'
    return some(['roll', 'roll', 'roll', 'buy', 'buy', 'buy', 'skip', 'end', 'end', 'bail', 'raise', 'accept', 'decline', 'cancel', 'pass', `bid ${(state.auction?.bid || 0) + 10 * (1 + pick(9))}`, ...['build', 'build', 'sell', 'mortgage', 'redeem'].map(word => `${word} ${square}`), `offer ${other} ${list(id)} ${list(state.ids[other])} ${pick(200)} ${pick(200)}`], pick)
  },
  deal(state, id, pick) {
    if (state.pending) { const item = state.pending.items.find(other => other.id === id); return some(['no', 'ok', ...state.ids.flatMap((_, i) => [`no ${i}`, `ok ${i}`]), ...(item?.owed ? [`pay ${suggest(state, id, item.owed)}`, `pay ${payable(state, id)}`] : [])], pick) }
    const swap = some(state.props[id], pick)?.card, wild = state.props[id].find(item => cards[item.card].wild), moves = state.hands[id].flatMap(item => options(state, id, item, swap))
    if (wild && !pick(8)) return `move ${wild.card} ${some(cards[wild.card].colors, pick)}`
    return state.plays < 3 && moves.length && pick(6) ? some(moves, pick).move : `end ${state.hands[id].slice(7).join(',') || '-'}`
  },
}
const checks = {
  uno: state => assert.equal(state.deck.length + state.pile.length + Object.values(state.hands).flat().length, 108),
  blackjack: state => assert.ok(Object.values(state.chips).every(chips => chips >= 0 && chips % 5 === 0)),
  monopoly(state) {
    for (const id of state.ids) assert.ok(Number.isInteger(state.cash[id]) && state.cash[id] >= 0 && Number.isFinite(worth(state, id)))
    for (const [square, count] of Object.entries(state.houses)) { const group = groups[board[square].color]; assert.ok(count > 0 && count <= 5 && group.every(other => state.owner[other] === state.owner[square] && !state.mortgaged[other] && Math.abs((state.houses[other] || 0) - count) <= 1)) }
    assert.ok(Object.values(state.owner).every(id => !state.out.includes(id)))
  },
  deal(state) { const all = [...state.deck, ...state.discard, ...['hands', 'bank'].flatMap(key => Object.values(state[key]).flat()), ...['props', 'build'].flatMap(key => Object.values(state[key]).flat().map(item => item.card))]; assert.equal(all.length, 106); assert.equal(new Set(all).size, 106) },
}
for (const type of Object.keys(bots)) {
  const { engine, maximum = 8, duration } = games[type]
  test(`${type}: random games keep the rules and replay the same everywhere`, () => {
    const rounds = { uno: 8, monopoly: 6 }[type] || 40
    let finished = 0
    for (let seed = 1; seed <= rounds; seed++) {
      const pick = generator(seed * 7919), count = 2 + seed % (maximum - 1), game = { type, seed, roster: people(count), starts: 1000, ends: 1000 + duration }
      const table = replay(engine, game, {}), { state } = table, moves = {}
      let at = game.starts, n = 0
      for (let i = 0; i < 4000 && !state.over; i++) {
        const waiting = engine.waiting(state)
        assert.ok(waiting.length && waiting.every(id => id in game.roster), 'someone can always move')
        const id = pick(12) ? some(waiting, pick) : some(state.ids, pick), text = bots[type](state, id, pick), before = snapshot(state)
        at += 900
        try { table.play(id, text, at) } catch (error) { if (!(error instanceof Illegal)) throw error; assert.equal(snapshot(state), before, `${text} was refused but changed the table`); continue }
        moves[slotFor(n++)] = { by: id, text, at }
        checks[type](state)
      }
      if (state.over) finished++
      if (n < 9000) {
        const again = replay(engine, game, moves)
        assert.equal(snapshot(again.state), snapshot(state)); assert.equal(again.count, n)
        const { ranked } = results(game, {}, null, moves)
        assert.ok(ranked.every(({ points }) => Number.isInteger(points) && points >= 0 && points <= 200))
      }
    }
    // Players making random moves rarely go bankrupt, so the clock ends most of those Monopoly games.
    if (type !== 'monopoly') assert.ok(finished > rounds / 2, `${finished} of ${rounds} finished`)
  })
  test(`${type}: keeps going when everyone leaves, and early timeouts are ignored`, () => {
    for (let seed = 1; seed <= 20; seed++) {
      const game = { type, seed, roster: people(3), starts: 0 }, table = replay(engine, game, {})
      assert.throws(() => table.play('a', 'timeout', 1000), Illegal)
      let at = 0
      while (!table.state.over && at < duration) { at = table.since + table.limit(); assert.ok(table.limit() > 0); table.play('a', 'timeout', at); checks[type](table.state) }
    }
  })
}
