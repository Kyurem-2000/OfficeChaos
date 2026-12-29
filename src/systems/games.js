import * as keyboard from '../games/keyboard-racing/index.js'
import * as trivia from '../games/brain-battle/index.js'
import * as impostor from '../games/office-impostor/index.js'
import * as draw from '../games/draw-and-betray/index.js'
import * as territory from '../games/territory-wars/index.js'

export const games = {
  keyboard: { title: 'Keyboard Racing', icon: '⌨', color: 'lime', minimum: 2, duration: 45_000, description: 'Same sentence. Fastest fingers win.', ...keyboard },
  trivia: { title: 'Brain Battle', icon: '⚡', color: 'pink', minimum: 2, duration: 36_000, description: 'Three questions. Think fast.', ...trivia },
  impostor: { title: 'Office Impostor', icon: '◉', color: 'purple', minimum: 4, duration: 55_000, description: 'Do odd jobs. Find the office mole.', ...impostor },
  draw: { title: 'Draw & Betray', icon: '✎', color: 'blue', minimum: 2, duration: 45_000, description: 'One secret word. One shared whiteboard.', ...draw },
  territory: { title: 'Territory Wars', icon: '▦', color: 'orange', minimum: 2, duration: 32_000, description: 'Claim tiles before your coworkers do.', ...territory },
}

export function rank(game, actions, points) {
  const finishOrder = game.type === 'keyboard' ? keyboard.finishers(game, actions).map(({ id }) => id) : []
  return Object.keys(game.roster).map(id => ({ id, points: points[id] || 0 })).sort((a, b) => (
    b.points - a.points || (finishOrder.includes(a.id) && finishOrder.includes(b.id) ? finishOrder.indexOf(a.id) - finishOrder.indexOf(b.id) : a.id.localeCompare(b.id))
  ))
}

export function results(game, actions, reveal) {
  const effective = { ...game, reveal }
  const points = games[game.type].score(effective, actions)
  const ranked = rank(game, actions, points)
  const winner = ranked[0]?.points > 0 && ranked[0]?.points > (ranked[1]?.points || 0) ? ranked[0].id : ''
  return { ranked, winner }
}
