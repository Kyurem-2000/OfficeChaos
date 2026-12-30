import test from 'node:test'
import assert from 'node:assert/strict'
import { deskFor, DIRS, floors, landing, spawn, walkable } from '../src/world/maps.js'
import { present, shift } from '../src/systems/hours.js'
import { balance } from '../src/systems/economy.js'

function reachable(floor, from) {
  const seen = new Set([`${from.x},${from.y}`]), queue = [from]
  while (queue.length) {
    const { x, y } = queue.shift()
    for (const [dx, dy] of DIRS) {
      const next = { x: x + dx, y: y + dy }, key = `${next.x},${next.y}`
      if (!seen.has(key) && walkable(floor, next.x, next.y)) { seen.add(key); queue.push(next) }
    }
  }
  return seen
}
const starts = [spawn, landing.lift, landing.lift, landing.lift]

test('every machine, counter, stair and exit can be walked to', () => {
  floors.forEach((map, floor) => {
    const seen = reachable(floor, starts[floor])
    for (const spot of map.spots) {
      const front = Array.from({ length: spot.w }, (_, i) => `${spot.x + i},${spot.y + spot.h}`)
      assert.ok(front.some(key => seen.has(key)), `floor ${floor}: ${spot.type} ${spot.game || ''}`)
    }
    for (const { x, y, type } of map.triggers) assert.ok(seen.has(`${x},${y}`), `floor ${floor}: ${type} ${x},${y}`)
    assert.ok(seen.has(`${landing.stairs.x},${landing.stairs.y}`))
  })
  const games = floors.map(map => map.spots.filter(spot => spot.type === 'game').length)
  assert.deepEqual(games, [0, 4, 3, 4], 'no games on the ground floor')
  for (const type of ['board', 'shop', 'cafe']) assert.ok(floors[0].spots.some(spot => spot.type === type), type)
  assert.ok(floors[0].spots.some(spot => spot.machine === 'mart'))
})
test('64 desks are unique and reachable', () => {
  const desks = Array.from({ length: 64 }, (_, i) => deskFor(i))
  assert.equal(new Set(desks.map(({ floor, x, y }) => `${floor}:${x},${y}`)).size, 64)
  const seen = [null, reachable(1, starts[1]), reachable(2, starts[2])]
  for (const { floor, x, y } of desks) assert.ok(seen[floor].has(`${x},${y}`), `${floor}:${x},${y}`)
})
test('active players stay after 6pm; idle and offline characters are cleared', () => {
  const at = time => Date.parse(`2026-12-29T${time}:00+08:00`), player = { key: 'ann' }
  for (const [time, open] of [['06:59', false], ['07:00', true], ['17:59', true], ['18:00', false]]) assert.equal(shift(at(time)).open, open)
  const online = { live: true, status: 0 }, gaming = { live: true, status: 1 }, idle = { live: true, status: 2 }, offline = { live: false, status: 2, left: at('09:00') }
  for (const record of [online, gaming, idle, offline]) assert.equal(present(record, player, at('17:59')), true)
  for (const time of ['18:00', '23:30', '03:00']) {
    assert.equal(present(online, player, at(time)), true); assert.equal(present(gaming, player, at(time)), true)
    assert.equal(present(idle, player, at(time)), false); assert.equal(present(offline, player, at(time)), false)
  }
  assert.equal(present(idle, { key: 'admin' }, at('23:30')), true)
  assert.equal(present(offline, player, at('09:00') + 86_400_000), false)
})
test('balance adds games, grants and solo points, minus spending', () => {
  assert.equal(balance(null, null), 50)
  assert.equal(balance({ bonus: 10, spent: 30, solo: { total: 5 } }, { total: 100 }), 135)
})
