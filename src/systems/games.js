import * as keyboard from '../games/keyboard-racing/index.js'
import * as trivia from '../games/brain-battle/index.js'
import * as impostor from '../games/office-impostor/index.js'
import * as draw from '../games/draw-and-betray/index.js'
import * as territory from '../games/territory-wars/index.js'
import * as uno from '../games/uno/index.js'
import * as blackjack from '../games/blackjack/index.js'
import * as monopoly from '../games/monopoly/index.js'
import * as deal from '../games/monopoly-deal/index.js'

const minutes = 60_000
// solo lists how many CPU players you can choose from when you play alone.
// For the turn-based games, duration is the longest a match can last. They end as soon as someone wins.
export const games = {
  keyboard: { title: 'Keyboard Racing', icon: '⌨', color: 'lime', solo: [1, 2, 3], minimum: 2, duration: 45_000, description: 'Same sentence. Fastest fingers win.', ...keyboard },
  trivia: { title: 'Brain Battle', icon: '⚡', color: 'pink', solo: [1, 2, 3], minimum: 2, duration: 36_000, description: 'Three questions. Think fast.', ...trivia },
  impostor: { title: 'Office Impostor', icon: '◉', color: 'purple', minimum: 4, duration: 55_000, description: 'Do odd jobs. Find the office mole.', ...impostor },
  draw: { title: 'Draw & Betray', icon: '✎', color: 'blue', minimum: 2, duration: 45_000, description: 'One secret word. One shared whiteboard.', ...draw },
  territory: { title: 'Territory Wars', icon: '▦', color: 'orange', solo: [1, 2, 3], minimum: 2, duration: 32_000, description: 'Claim tiles before your coworkers do.', ...territory },
  uno: { title: 'UNO', icon: '⇄', color: 'pink', solo: [1, 2, 3], minimum: 2, duration: 12 * minutes, description: 'Match colors, drop +4s, lose friends.', ...uno },
  blackjack: { title: 'Blackjack', icon: '♠', color: 'lime', solo: [0, 2], minimum: 2, maximum: 7, duration: 12 * minutes, description: 'Five rounds against the dealer. The biggest stack wins.', ...blackjack },
  monopoly: { title: 'Monopoly', icon: '⌂', color: 'orange', solo: [1, 2, 3], minimum: 2, duration: 40 * minutes, description: 'Buy, build, trade and bankrupt your coworkers.', ...monopoly },
  deal: { title: 'Monopoly Deal', icon: '▤', color: 'blue', solo: [1, 2, 3], minimum: 2, maximum: 5, duration: 25 * minutes, description: 'The fast card version. First to three full sets.', ...deal },
}

export function rank(game, actions, points) {
  const finishOrder = game.type === 'keyboard' ? keyboard.finishers(game, actions).map(({ id }) => id) : []
  return Object.keys(game.roster).map(id => ({ id, points: points[id] || 0 })).sort((a, b) => (
    b.points - a.points || (finishOrder.includes(a.id) && finishOrder.includes(b.id) ? finishOrder.indexOf(a.id) - finishOrder.indexOf(b.id) : a.id.localeCompare(b.id))
  ))
}

export function results(game, actions, reveal, moves) {
  const effective = { ...game, reveal, moves }
  const points = games[game.type].score(effective, actions)
  const ranked = rank(game, actions, points)
  const winner = ranked[0]?.points > 0 && ranked[0]?.points > (ranked[1]?.points || 0) ? ranked[0].id : ''
  return { ranked, winner }
}
