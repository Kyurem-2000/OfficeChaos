// Original 16x24 pixel people, drawn in code from the clothes each player owns.
import { allItems, defaultLook } from '../data/catalog.js'

export const FRAME = { w: 16, h: 24 }
const ink = '#262138'
export function shade(hex, amount) {
  const n = parseInt(hex.slice(1), 16)
  const mix = channel => Math.max(0, Math.min(255, Math.round(amount < 0 ? channel * (1 + amount) : channel + (255 - channel) * amount)))
  return `#${[n >> 16, n >> 8 & 255, n & 255].map(channel => mix(channel).toString(16).padStart(2, '0')).join('')}`
}
export function brush(canvas, dx = 0, dy = 0) {
  const g = canvas.getContext('2d')
  return (x, y, w, h, color) => { g.fillStyle = color; g.fillRect(x + dx, y + dy, w, h) }
}
export function sheet(w, h) {
  const canvas = document.createElement('canvas')
  canvas.width = w; canvas.height = h
  return canvas
}
const front = [
  '....oooooooo....', '...osssssssso...', '..ossssssssss o.', '..osssssssssso..', '..osssssssssso..', '..osssssssssso..', '..osssssssssso..',
  '..osssssssssso..', '...osssssssso...', '....osSSSSso....',
].map(row => row.replace(' o.', 'o..').slice(0, 16))
const torso = ['...otttttttto...', '..ottttttttTto..', '..osttttttttso..', '..osTttttttTso..', '...oTTTTTTTTo...']
const sideHead = [
  '....oooooooo....', '...osssssssso...', '..osssssssssso..', '..osssssssssso..', '..osssssssssso..', '..osssssssssso..', '..osssssssssso..',
  '..ossssssssso...', '...osssssssso...', '....ooSSSso.....',
]
const sideTorso = ['....otttttto....', '....ottttttto...', '....ottsstTto...', '....otTsstTto...', '....oTTTTTTo....']
const legs = {
  front: [
    ['...oppppppppo...', '...oppPooPppo...', '...obbbo obbbo..', '....ooo..ooo....'],
    ['...oppppppppo...', '...oppPoobbbo...', '...obbbo.ooo....', '....ooo.........'],
    ['...oppppppppo...', '...obbbooPppo...', '....ooo.obbbo...', '.........ooo....'],
  ].map(set => set.map(row => row.replace('obbbo obbbo..', 'obbboobbbo...'))),
  side: [
    ['....oppppppo....', '....opPPPppo....', '....obbbbbo.....', '.....ooooo......'],
    ['....oppppppo....', '...oppPooPppo...', '..obbbo..obbo...', '...ooo....oo....'],
    ['....oppppppo....', '....oPppppo.....', '...obbbbbo......', '....ooooo.......'],
  ],
}
function pattern(item, x, y, dir) {
  const { pattern: kind, accent = '#ffffff', color } = item
  const middle = x === 7 || x === 8
  if (kind === 'stripes') return y % 2 ? accent : null
  if (kind === 'dots') return (x + y) % 4 === 0 ? accent : null
  if (kind === 'ironman') return middle && (y === 1 || y === 2) ? accent : null
  if (kind === 'polo') return y === 0 && dir === 0 && middle ? '#ffffff' : null
  if (kind === 'hoodie') return y === 0 ? shade(color, -.3) : y === 3 && x > 5 && x < 10 && dir === 0 ? shade(color, -.22) : null
  if (kind === 'vest') return y === 2 ? accent : (x === 5 || x === 10) ? accent : null
  if (kind === 'suit') return dir !== 0 ? null : middle ? (y < 1 ? '#ffffff' : y < 4 ? accent : null) : (x === 6 || x === 9) && y < 2 ? '#ffffff' : null
  if (kind === 'floral') return (x * 3 + y * 5) % 7 === 0 ? accent : (x * 5 + y * 3) % 8 === 1 ? '#ff7d9c' : null
  if (kind === 'stars') return (x * 5 + y * 7) % 11 === 0 ? accent : (x + y * 2) % 7 === 0 ? '#8a63d8' : null
  if (kind === 'shine') return (x + y) % 5 === 0 ? accent : null
  return null
}
function hair(p, style, color, dir) {
  if (style === 'ha5') return
  const dark = shade(color, -.28), light = shade(color, .2)
  // Dome shared by every style
  p(4, 0, 8, 1, ink); p(3, 1, 10, 1, color); p(2, 1, 1, 1, ink); p(13, 1, 1, 1, ink)
  p(2, 2, 12, 2, color); p(1, 2, 1, 5, ink); p(14, 2, 1, 5, ink); p(5, 1, 4, 1, light)
  if (dir === 0) { p(2, 4, 12, 1, color); p(2, 5, 2, 2, color); p(12, 5, 2, 2, color); p(4, 5, 2, 1, dark); p(7, 5, 3, 1, dark) }
  if (dir === 3) { p(2, 4, 12, 5, color); p(3, 9, 10, 1, dark); p(2, 9, 1, 1, ink); p(13, 9, 1, 1, ink); p(4, 5, 1, 3, dark); p(9, 6, 1, 3, dark); p(1, 7, 1, 2, ink); p(14, 7, 1, 2, ink) }
  if (dir === 1) { p(2, 4, 12, 1, color); p(6, 5, 8, 3, color); p(4, 5, 2, 1, dark); p(8, 8, 5, 1, dark); p(14, 7, 1, 1, ink); p(9, 5, 1, 3, dark) }
  if (style === 'ha2') {
    if (dir === 0) for (const x of [1, 12]) { p(x, 6, 3, 8, ink); p(x + (x === 1 ? 1 : 0), 6, 2, 7, color) }
    if (dir === 3) { p(1, 8, 14, 7, ink); p(2, 8, 12, 6, color); p(5, 8, 1, 6, dark); p(10, 8, 1, 6, dark) }
    if (dir === 1) { p(8, 8, 7, 7, ink); p(9, 7, 5, 7, color); p(11, 8, 1, 6, dark) }
  }
  if (style === 'ha3') {
    const x = dir === 1 ? 9 : 5
    p(x, -3, 6, 4, ink); p(x + 1, -2, 4, 3, color); p(x + 1, -2, 2, 1, light)
  }
  if (style === 'ha6') { if (dir === 0) { p(14, 5, 1, 7, color); p(14, 5, 1, 1, dark) } if (dir === 3) { p(6, 4, 4, 9, ink); p(7, 5, 2, 8, color) } if (dir === 1) p(12, 5, 2, 8, color) }
  if (style === 'ha7') { if (dir === 0 || dir === 3) { p(0, 6, 1, 6, ink); p(1, 6, 1, 6, color); p(14, 6, 1, 6, color); p(15, 6, 1, 6, ink) } if (dir === 1) p(12, 6, 2, 6, color) }
  if (style === 'ha8') { if (dir === 0) for (const x of [1, 12]) { p(x, 5, 3, 6, ink); p(x + (x === 1 ? 1 : 0), 5, 2, 5, color) } if (dir === 3) { p(1, 6, 14, 7, ink); p(2, 6, 12, 6, color) } if (dir === 1) { p(8, 6, 7, 6, ink); p(9, 5, 5, 6, color) } }
  if (style === 'ha4') for (const [x, y] of [[2, -1], [5, -2], [8, -2], [11, -1]]) { p(x, y, 3, 2, ink); p(x + 1, y + 1, 1, 2, color); p(x, y + 2, 3, 1, color) }
}
function hat(p, id, dir) {
  if (id === 'cap') { p(3, -1, 10, 1, ink); p(1, 0, 14, 4, ink); p(2, 0, 12, 3, '#d83a4b'); p(4, 0, 4, 1, '#f27580'); if (dir === 0) { p(2, 3, 12, 2, ink); p(3, 3, 10, 1, '#a92638') } if (dir === 1) { p(-1, 3, 8, 2, ink); p(0, 3, 6, 1, '#a92638') } }
  if (id === 'beanie') { p(6, -3, 4, 2, ink); p(7, -2, 2, 1, '#ffffff'); p(3, -1, 10, 1, ink); p(1, 0, 14, 5, ink); p(2, 0, 12, 3, '#3f9d8d'); p(2, 3, 12, 1, '#8fe0cf'); for (let x = 3; x < 13; x += 3) p(x, 0, 1, 3, '#2d7a6e') }
  if (id === 'headset') { p(3, -1, 10, 1, ink); p(2, 0, 12, 1, '#e9e9f5'); if (dir !== 1) { p(0, 4, 3, 5, ink); p(1, 5, 1, 3, '#d7ff65'); p(13, 4, 3, 5, ink); p(14, 5, 1, 3, '#d7ff65') } else { p(8, 3, 4, 5, ink); p(9, 4, 2, 3, '#d7ff65') } if (dir === 0) p(3, 9, 4, 1, ink) }
  if (id === 'hard') { p(3, -2, 10, 1, ink); p(1, -1, 14, 5, ink); p(3, -1, 10, 2, '#ffc52e'); p(2, 1, 12, 1, '#ffc52e'); p(6, -1, 4, 3, '#ffe390'); p(1, 2, 14, 1, '#e39e14') }
  if (id === 'party') { for (let i = 0; i < 6; i++) { p(7 - i / 2 | 0, -5 + i, 2 + i, 1, i % 2 ? '#ff83c7' : '#79dcff') } p(7, -6, 2, 1, '#ffe07a'); p(3, 1, 10, 1, ink) }
  if (id === 'cat') for (const x of dir === 1 ? [4, 9] : [2, 10]) { p(x, -3, 4, 4, ink); p(x + 1, -2, 2, 3, '#4b435e'); p(x + 1, -1, 1, 2, '#ff9ccb') }
  if (id === 'bow') { const pink = '#ff5d8f'; if (dir === 1) p(9, 0, 3, 3, pink); else { p(2, 0, 3, 3, pink); p(11, 0, 3, 3, pink); p(6, 1, 4, 1, '#ffd1e0') } }
  if (id === 'mask') {
    // Follows the head: wider across the cheeks, narrower at the chin, with eye lenses where the eyes are.
    const black = '#16181f', plate = '#2a3142', cyan = '#37e6ff', core = '#d8fbff'
    if (dir === 0) {
      p(4, 2, 8, 1, black); p(3, 3, 10, 1, black); p(2, 4, 12, 5, black); p(3, 9, 10, 1, black); p(4, 9, 8, 1, black)
      p(6, 3, 4, 1, plate); p(3, 5, 3, 1, plate); p(10, 5, 3, 1, plate) // brow ridge and forehead plate
      p(4, 6, 3, 2, cyan); p(9, 6, 3, 2, cyan); p(5, 6, 1, 1, core); p(10, 6, 1, 1, core) // eye lenses
      p(7, 6, 2, 4, plate) // nose ridge
      p(3, 8, 1, 1, cyan); p(12, 8, 1, 1, cyan) // cheek vents
      p(5, 9, 1, 1, plate); p(7, 9, 1, 1, plate); p(9, 9, 1, 1, plate); p(11, 9, 1, 1, plate) // chin grille
    } else if (dir === 1) {
      p(4, 2, 7, 1, black); p(3, 3, 9, 1, black); p(2, 4, 11, 5, black); p(4, 9, 6, 1, black)
      p(6, 3, 4, 1, plate); p(9, 6, 1, 4, plate) // forehead plate and jaw edge
      p(3, 6, 3, 2, cyan); p(3, 6, 1, 1, core) // eye lens
      p(8, 8, 2, 1, cyan) // cheek vent
    } else {
      p(2, 1, 12, 9, black); p(7, 3, 2, 6, plate); p(4, 4, 1, 1, cyan); p(11, 4, 1, 1, cyan); p(3, 8, 10, 1, plate)
    }
  }
  if (id === 'crown') { p(3, -4, 10, 5, ink); p(4, -1, 8, 1, '#ffd23f'); for (const x of [4, 7, 10]) p(x, -3, x === 7 ? 2 : 2, 3, '#ffd23f'); p(7, -1, 2, 1, '#ff5d7c'); p(4, 0, 8, 1, '#d99a12') }
}
function person(canvas, look, dir, step, column) {
  const flip = dir === 2, view = flip ? 1 : dir
  const target = sheet(FRAME.w, FRAME.h), g = target.getContext('2d')
  const pick = slot => allItems[look[slot]] || allItems[defaultLook[slot]]
  const dress = pick('dress').dress ? pick('dress') : null
  const shirt = dress || pick('shirt')
  const skin = pick('skin').color, pants = dress || pick('pants')
  const colors = { o: ink, s: skin, S: shade(skin, -.16), t: shirt.color, T: shade(shirt.color, -.2), p: pants.color, P: shade(pants.color, -.22), b: '#4a3b46' }
  const bob = step ? 1 : 0
  const paint = (rows, top, kind) => rows.forEach((row, y) => [...row].forEach((key, x) => {
    if (key === '.' || key === ' ') return
    let color = colors[key]
    if (kind === 'torso' && 'tT'.includes(key)) color = pattern(shirt, x, y, view) || color
    if (kind === 'legs' && 'pP'.includes(key)) { if (pants.shorts && y > 0) color = skin; if (pants.stripe && (x === 4 || x === 11)) color = pants.stripe }
    if (kind === 'legs' && pants.skirt && key === 'b') color = skin
    // Admin Pants: black armour like the Admin Shirt, with neon cyan on the hip belt, thigh and knee lights, and side plates.
    if (kind === 'legs' && pants.armor && 'opP'.includes(key)) {
      if (key === 'o') color = '#07080c'
      else if (y === 0) color = pants.accent
      else if ((x === 5 || x === 10) && y <= 2) color = pants.accent
      else if (x === 4 || x === 11) color = '#262c3d'
      else color = key === 'P' ? shade(pants.color, .08) : pants.color
    }
    g.fillStyle = color
    g.fillRect(x, top + y, 1, 1)
  }))
  const side = view === 1
  paint(side ? legs.side[step] : legs.front[step], 19, 'legs')
  paint(side ? sideTorso : torso, 14 + bob - 0, 'torso')
  const head = 4 + bob
  paint(side ? sideHead : front, head)
  const p = brush(target, 0, head)
  if (dir === 0) { p(5, 6, 1, 2, ink); p(10, 6, 1, 2, ink); p(4, 8, 1, 1, shade(skin, -.12)); p(11, 8, 1, 1, shade(skin, -.12)) }
  if (side) { p(4, 6, 1, 2, ink); p(3, 8, 1, 1, shade(skin, -.12)); p(8, 6, 1, 2, colors.S) }
  hair(p, look.hair, pick('tint').color, view)
  hat(p, look.hat, view)
  const out = canvas.getContext('2d')
  out.save()
  if (flip) { out.translate(column * FRAME.w + FRAME.w, dir * FRAME.h); out.scale(-1, 1) } else out.translate(column * FRAME.w, dir * FRAME.h)
  out.drawImage(target, 0, 0)
  out.restore()
}
export const lookKey = look => `look:${Object.values({ ...defaultLook, ...look }).join('-')}`
export function characterSheet(look) {
  const canvas = sheet(FRAME.w * 3, FRAME.h * 4)
  for (let dir = 0; dir < 4; dir++) for (let step = 0; step < 3; step++) person(canvas, { ...defaultLook, ...look }, dir, step, step)
  return canvas
}
const cache = new Map()
export function portrait(look, whole = false, dir = 0) {
  const id = `${lookKey(look || {})}:${whole}:${dir}`
  if (!cache.has(id)) {
    const canvas = sheet(16, whole ? 24 : 16)
    canvas.getContext('2d').drawImage(characterSheet(look || {}), 0, dir * FRAME.h, 16, canvas.height, 0, 0, 16, canvas.height)
    cache.set(id, canvas.toDataURL())
  }
  return cache.get(id)
}
