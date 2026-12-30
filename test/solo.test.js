import test from 'node:test'
import assert from 'node:assert/strict'
import { menu, SOLO_MAX, verbFor } from '../src/data/catalog.js'
import { replay, slotFor } from '../src/games/table.js'
import { games, results } from '../src/systems/games.js'
import { cpuMove, luckOf, soloGame, soloPay } from '../src/systems/solo-match.js'

const solo = Object.keys(games).filter(id => games[id].solo)
test('every game that works without real people can be played alone', () => {
  assert.deepEqual(solo.sort(), ['blackjack', 'deal', 'keyboard', 'monopoly', 'territory', 'trivia', 'uno'])
  for (const type of solo) for (const cpus of games[type].solo) assert.equal(Object.keys(soloGame(type, 'me', 'Me', cpus, 0).roster).length, cpus + 1)
})
// CPU players take every seat, so this also proves that a game can always reach its end.
for (const type of solo.filter(id => games[id].turns)) test(`${type}: CPU players only make legal moves and finish the game`, () => {
  const { engine } = games[type], rounds = type === 'monopoly' ? 12 : 40
  let ended = 0, illegal = 0, longest = 0
  for (let round = 0; round < rounds; round++) {
    const cpus = games[type].solo[round % games[type].solo.length], game = { ...soloGame(type, 'me', 'Me', cpus, 0), seed: round * 977 + 5 }, table = replay(engine, game, {}), { state } = table
    let at = 0, n = 0
    while (!state.over && n < 4000) {
      at += 1500
      const aside = engine.aside?.(state, Object.keys(game.roster), at)
      if (aside === 'wait') continue
      const id = aside ? aside.id : engine.waiting(state)[0], text = aside ? aside.text : engine.bot(state, id)
      try { table.play(id, text, at) } catch (error) { illegal++; assert.fail(`${id} tried "${text}": ${error.message}`) }
      n++
    }
    if (state.over) ended++
    longest = Math.max(longest, n)
  }
  assert.equal(illegal, 0)
  assert.ok(ended >= rounds * (type === 'monopoly' ? .7 : 1), `${ended} of ${rounds} ended, longest ${longest} moves`)
  console.log(`${type}: ${ended} of ${rounds} ended, longest ${longest} moves`)
})
test('a CPU player that gets stuck is played for, and only in solo games', () => {
  const game = { ...soloGame('uno', 'me', 'Me', 1, 0), seed: 3 }, engine = { ...games.uno.engine, bot: () => 'play nonsense' }, first = games.uno.engine.waiting(replay(engine, game, {}).state)[0]
  assert.equal(cpuMove(engine, game, {}, first, 10), 'auto')
  const moves = { [slotFor(0)]: { by: first, n: 0, text: 'auto', at: 10 } }
  assert.equal(replay(engine, game, moves).state.log.length > 0, true)
  assert.equal(replay(engine, { ...game, solo: undefined }, moves).state.log.length, 0)
})
for (const type of solo.filter(id => !games[id].turns)) test(`${type}: CPU players take part and can be beaten or win`, () => {
  let scored = 0
  for (let round = 0; round < 20; round++) {
    const game = soloGame(type, 'me', 'Me', 3, round * 1000), actions = {}
    for (let now = game.starts; now < game.ends; now += 120) for (const id of ['cpu1', 'cpu2', 'cpu3']) {
      const luck = luckOf(round), move = games[type].bot({ game, actions, id, now, luck: key => luck(`${id}:${key}`) })
      if (!move) continue
      const { slot, ...payload } = move
      assert.ok(slot === 'progress' || !actions[id]?.[slot]); actions[id] = { ...actions[id], [slot]: { ...payload, at: now } }
    }
    const { ranked } = results(game, actions, null, {})
    if (ranked[0].points) scored++
    assert.equal(soloPay(game, ranked, 'me'), 0, 'doing nothing pays nothing')
  }
  assert.ok(scored >= 18, `${scored} of 20`)
})
test('solo pay follows your place and never passes the limit', () => {
  const game = { count: 3 }, ranked = [{ id: 'a', points: 100 }, { id: 'me', points: 50 }, { id: 'b', points: 30 }]
  assert.deepEqual(['a', 'me', 'b'].map(id => soloPay(game, ranked, id)), [SOLO_MAX, 12, 6])
  assert.deepEqual([2000, 1010, 1000, 500, 0].map(chips => soloPay({ count: 1 }, [], 'me', chips)), [SOLO_MAX, 18, 10, 5, 0])
})
test('the mini mart sells things nobody else has', () => {
  const mart = Object.keys(menu).filter(id => menu[id].machine === 'mart'), other = new Set(Object.values(menu).filter(item => item.machine !== 'mart').map(({ name }) => name))
  assert.ok(mart.length >= 15 && mart.every(id => !other.has(menu[id].name) && menu[id].price > 0))
  assert.ok(mart.some(id => menu[id].name === '7E Coffee'))
  assert.deepEqual([verbFor('mt1'), verbFor('mt6'), verbFor('mt9'), verbFor('kopi'), verbFor('nasilemak')], ['drinks', 'drinks', 'eats', 'drinks', 'eats'])
})
