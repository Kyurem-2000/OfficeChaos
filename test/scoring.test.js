import test from 'node:test'
import assert from 'node:assert/strict'
import { games, results } from '../src/systems/games.js'

const roster = { a: { name: 'Ada' }, b: { name: 'Bo' }, c: { name: 'Cam' }, d: { name: 'Dev' } }
const starts = 10000
const make = type => ({ roster, type, starts, ends: starts + games[type].duration })

test('keyboard rewards the first exact finish and ignores early or incorrect submissions', () => {
  const game = { ...make('keyboard'), prompt: 'Coffee.' }
  const actions = {
    a: { finish: { text: 'Coffee.', at: starts + 700 } },
    b: { finish: { text: 'Coffee.', at: starts + 500 } },
    c: { finish: { text: 'Coffee.', at: starts - 1 } },
    d: { finish: { text: 'Tea.', at: starts + 1 } },
  }
  assert.deepEqual(results(game, actions).ranked, [{ id: 'b', points: 100 }, { id: 'a', points: 80 }, { id: 'c', points: 0 }, { id: 'd', points: 0 }])
  assert.equal(games.keyboard.prefixLength('Cofffe.', game.prompt), 4)
})

test('trivia rewards timely answers only and does not reveal ongoing-round scores', () => {
  const game = { ...make('trivia'), a0: 0, a1: 1, a2: 2 }
  const actions = {
    a: { q0: { at: starts + 100, choice: 0 }, q1: { at: starts + 12001, choice: 1 } },
    b: { q0: { at: starts + 50, choice: 0 } },
    c: { q0: { at: starts + 12000, choice: 0 } },
  }
  assert.deepEqual(games.trivia.score(game, actions, starts + 1000), {})
  assert.deepEqual(games.trivia.score(game, actions, starts + 12000), { a: 10, b: 15 })
  assert.equal(results(game, actions).winner, 'a')
})

test('impostor escapes a tie and loses to a plurality', () => {
  const game = make('impostor')
  const actions = { b: { vote: { target: 'a' } }, c: { vote: { target: 'b' }, t1: { choice: 0 } } }
  assert.equal(results(game, actions, 'a').winner, 'a')
  actions.d = { vote: { target: 'a' } }
  assert.equal(results(game, actions, 'a').winner, 'c')
})

test('draw scores the earliest normalized correct guess once per coworker', () => {
  const game = { ...make('draw'), drawer: 'd' }
  const actions = {
    a: { g0: { at: starts + 1, text: 'tea' }, g1: { at: starts + 7, text: 'coffee mug' } },
    b: { g0: { at: starts + 2, text: ' COFFEE   MUG ' }, g1: { at: starts + 3, text: 'coffee mug' } },
  }
  assert.deepEqual(games.draw.score({ ...game, reveal: 'coffee mug' }, actions), { a: 60, b: 100, d: 50 })
})

test('territory arbitrates collisions and does not let a boost wrap rows', () => {
  const game = make('territory')
  const actions = {
    a: { c0: { at: starts + 1, tile: 0 }, boost: { at: starts + 2, tile: 0 } },
    b: { c0: { at: starts + 3, tile: 0 }, c1: { at: starts + 2000, tile: 6 }, boost: { at: starts + 2001, tile: 6 } },
  }
  const { tiles, used } = games.territory.board(game, actions)
  assert.deepEqual(tiles.slice(0, 8), ['a', 'a', '', '', '', '', 'b', ''])
  assert.deepEqual([...used], ['a', 'b'])
  assert.equal(results(game, actions).winner, 'a')
})
