import { $, nick } from '../../utils/ui.js'

const size = 7
const tileCount = size ** 2
const colors = ['#d7ff65', '#ff83c7', '#79dcff', '#ffac6d', '#bc9dff', '#ff8d8d', '#e2d79a', '#9dffc6']
export function board(game, actions) {
  const tiles = Array(tileCount).fill('')
  const used = new Set()
  const moves = Object.keys(game.roster).flatMap(id => Object.entries(actions[id] || {})
    .map(([slot, move]) => ({ ...move, id, slot })))
    .sort((a, b) => a.at - b.at || a.id.localeCompare(b.id) || a.slot.localeCompare(b.slot))
  for (const { tile, id, slot } of moves) {
    if (slot === 'boost') {
      used.add(id)
      if (tiles[tile] !== id || tile % size === size - 1) continue
      tiles[tile + 1] ||= id
    } else tiles[tile] ||= id
  }
  return { tiles, used }
}
export function score(game, actions) {
  return board(game, actions).tiles.reduce((points, id) => {
    if (id) points[id] = (points[id] || 0) + 1
    return points
  }, {})
}
export function bot({ game, actions, id, now, luck }) {
  const turn = Math.floor((now - game.starts) / 2000), slot = `c${turn}`
  if (actions[id]?.[slot] || luck(`rest${turn}`) < .12 || (now - game.starts) % 2000 < 300 + luck(`wait${turn}`) * 1200) return
  const { tiles } = board(game, actions), free = [...tiles.keys()].filter(tile => !tiles[tile])
  const near = free.filter(tile => (tile % size && tiles[tile - 1] === id) || (tile % size < size - 1 && tiles[tile + 1] === id) || tiles[tile - size] === id || tiles[tile + size] === id)
  const list = near.length ? near : free
  if (list.length) return { slot, tile: list[Math.floor(luck(`tile${turn}`) * list.length)] }
}
export function mount(root, { game, uid, send, report }) {
  const ids = Object.keys(game.roster)
  root.innerHTML = `<h2>Defend your desk space.</h2><p>Tap an unclaimed tile. One claim every 2 seconds. Coffee Break claims a free tile immediately to the right of one you own.</p>
    <button class="button secondary" data-boost>Coffee Break</button><p class="caption" data-claim-status></p>
    <div class="territory" aria-label="Territory board">${Array.from({ length: tileCount }, (_, i) => `<button aria-label="Tile ${i + 1}" data-tile="${i}">${i + 1}</button>`).join('')}</div>
    <div class="chips">${ids.map((id, i) => `<span style="--owner:${colors[i]}"><i></i>${nick(game.roster[id])} <b data-count="${id}">0</b></span>`).join('')}</div>`
  let live, now, current, boost = false, pending = false, actions
  const boostButton = $('[data-boost]', root)
  boostButton.onclick = () => { boost = !boost }
  root.querySelectorAll('[data-tile]').forEach(button => button.onclick = async () => {
    if (!live || pending) return
    const tile = Number(button.dataset.tile)
    const slot = boost ? 'boost' : `c${Math.floor((now - game.starts) / 2000)}`
    if (actions[uid]?.[slot] || (boost ? current.tiles[tile] !== uid || tile % size === size - 1 || current.tiles[tile + 1] : current.tiles[tile])) return
    pending = true
    try { await send(slot, { tile }); boost = false } catch (error) { report(error) }
    finally { pending = false }
  })
  let cached
  return frame => {
    ;({ live, now, actions } = frame)
    if (cached !== actions) { cached = actions; current = board(game, actions) }
    const { tiles, used } = current
    const locked = Boolean(actions[uid]?.[`c${Math.floor((now - game.starts) / 2000)}`])
    boostButton.disabled = !live || used.has(uid) || !tiles.includes(uid)
    boostButton.setAttribute('aria-pressed', String(boost))
    $('[data-claim-status]', root).textContent = boost ? 'Select one of your tiles with open space to its right.' : locked ? 'Claim cooling down…' : 'Choose an open tile.'
    root.querySelectorAll('[data-tile]').forEach((button, i) => {
      const owner = tiles[i]
      button.style.setProperty('--owner', owner ? colors[ids.indexOf(owner)] : 'transparent')
      button.setAttribute('aria-label', `Tile ${i + 1}${owner ? `, owned by ${game.roster[owner].name}` : ', available'}`)
      button.disabled = !live || pending || (boost ? owner !== uid || i % size === size - 1 || Boolean(tiles[i + 1]) : locked || Boolean(owner))
    })
    ids.forEach(id => $(`[data-count="${id}"]`, root).textContent = tiles.filter(owner => owner === id).length)
  }
}
