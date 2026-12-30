// Every tile and piece of furniture is drawn here in code. No image files are needed.
import { floors, TILE } from './maps.js'
import { brush, characterSheet, FRAME, shade, sheet } from './characters.js'

const ink = '#262138'
const themes = [
  { face: '#e6dcef', trim: '#b7a5cf', base: '#7d6a9e', cap: '#332d52', carpet: '#9aa0c8' },
  { face: '#dfe5f4', trim: '#b3bedd', base: '#6f7fb0', cap: '#2d3154', carpet: '#8f9bc6' },
  { face: '#efe2ea', trim: '#d3b8cb', base: '#97709a', cap: '#3a2b50', carpet: '#a795c4' },
  { face: '#e9d9c3', trim: '#cdb08c', base: '#7a4a3c', cap: '#33223a', carpet: '#8c2f4b' },
]
const noise = (x, y) => ((x * 73856093) ^ (y * 19349663)) >>> 0

export function paintFloor(level) {
  const map = floors[level], theme = themes[level]
  const canvas = sheet(map.w * TILE, map.h * TILE)
  const wall = (x, y) => (map.kind[y]?.[x] ?? '#') === '#'
  for (let y = 0; y < map.h; y++) for (let x = 0; x < map.w; x++) {
    const p = brush(canvas, x * TILE, y * TILE), kind = map.kind[y][x], odd = (x + y) % 2
    if (kind === '#') {
      const lower = !wall(x, y + 1) && y + 1 < map.h, upper = !lower && y + 2 < map.h && !wall(x, y + 2)
      p(0, 0, 16, 16, theme.cap)
      if (upper) { p(0, 5, 16, 11, theme.face); p(0, 4, 16, 1, ink); p(0, 5, 16, 2, shade(theme.face, .5)) }
      if (lower) { p(0, 0, 16, 16, theme.face); p(0, 9, 16, 1, theme.trim); p(0, 12, 16, 4, theme.base); p(0, 12, 16, 1, shade(theme.base, .25)) }
      if (!lower && !upper && wall(x, y + 1)) p(0, 0, 16, 16, theme.cap)
      if (lower || upper) { const top = upper ? 4 : 0; if (!wall(x - 1, y) || (!wall(x - 1, y + 1) && upper)) p(0, top, 1, 16 - top, ink); if (!wall(x + 1, y) || (!wall(x + 1, y + 1) && upper)) p(15, top, 1, 16 - top, ink) }
      continue
    }
    if (kind === 'l') { const c = level === 1 ? '#c9d3e8' : '#d8d2e6'; p(0, 0, 16, 16, odd ? c : shade(c, .16)); p(0, 15, 16, 1, shade(c, -.09)); p(15, 0, 1, 16, shade(c, -.09)) }
    if (kind === 'c') { p(0, 0, 16, 16, theme.carpet); for (let i = 0; i < 6; i++) { const n = noise(x * 7 + i, y * 5 + i); p(n % 15, (n >>> 4) % 15, 2, 1, shade(theme.carpet, i % 2 ? .13 : -.09)) } }
    if (kind === 'p') { const c = level === 2 ? '#f1d5c4' : '#f3dfb8'; p(0, 0, 16, 16, odd ? c : shade(c, -.11)); p(0, 0, 16, 1, shade(c, .35)); p(0, 0, 1, 16, shade(c, .35)) }
    if (kind === 'm') { p(0, 0, 16, 16, odd ? '#dcdcec' : '#e8e8f4'); p(0, 15, 16, 1, '#c9c8de'); p(15, 0, 1, 16, '#c9c8de'); if (noise(x, y) % 5 === 0) { p(3, 9, 4, 1, '#cfcfe3'); p(6, 8, 4, 1, '#cfcfe3') } }
    if (kind === 'r') { p(0, 0, 16, 16, '#7f63b8'); p(4, 4, 2, 2, '#9579ce'); p(12, 12, 2, 2, '#9579ce'); if (map.kind[y][x - 1] !== 'r') { p(0, 0, 3, 16, '#e7c65c'); p(2, 0, 1, 16, '#b6913a') } if (map.kind[y][x + 1] !== 'r') { p(13, 0, 3, 16, '#e7c65c'); p(13, 0, 1, 16, '#b6913a') } }
    if (kind === 'g') { for (let i = 0; i < 4; i++) p(0, i * 4, 16, 4, shade('#d9a6bd', (noise(x + (i % 2), y * 4 + i) % 4) * .06)); p(0, 3, 16, 1, '#c18ca5'); p(0, 11, 16, 1, '#c18ca5'); p(odd ? 4 : 11, 4, 1, 7, '#c18ca5') }
    if (kind === 'o') { for (let i = 0; i < 4; i++) p(0, i * 4, 16, 4, shade('#b3845a', (noise(x + (i % 2), y * 4 + i) % 4) * .06)); p(0, 3, 16, 1, '#8f6542'); p(0, 11, 16, 1, '#8f6542'); p(odd ? 4 : 11, 4, 1, 7, '#8f6542') }
    if (kind === 'k') { p(0, 0, 16, 16, '#8c2f4b'); p(7, 5, 2, 6, '#c9973f'); p(5, 7, 6, 2, '#c9973f'); p(6, 6, 4, 4, '#e7c65c'); for (const [i, j] of [[0, 0], [15, 0], [0, 15], [15, 15]]) p(i, j, 1, 1, '#c9973f') }
    if (kind === 'v') { p(0, 0, 16, 16, odd ? '#f6faf7' : '#e3efe8'); p(0, 15, 16, 1, '#cbdcd2'); p(15, 0, 1, 16, '#cbdcd2') }
    if (kind === 's') p(0, 0, 16, 16, '#6f678f')
    if (wall(x, y - 1)) { const g = canvas.getContext('2d'); g.fillStyle = 'rgba(38,33,56,.2)'; g.fillRect(x * TILE, y * TILE, 16, 4) }
    if (wall(x - 1, y)) { const g = canvas.getContext('2d'); g.fillStyle = 'rgba(38,33,56,.12)'; g.fillRect(x * TILE, y * TILE, 3, 16) }
  }
  for (const item of map.decor) decor(brush(canvas, item.x * TILE, (item.y - 1) * TILE), item)
  return canvas
}
const glyphs = { G: ['0111', '1000', '1011', '1001', '0111'], 1: ['0110', '0010', '0010', '0010', '0111'], 2: ['1110', '0001', '0110', '1000', '1111'], 3: ['1110', '0001', '0110', '0001', '1110'] }
function decor(p, { art, accent = '#79dcff', up, down, v = 0, text }) {
  // Origin is the top of a two-tile-high wall face.
  if (art === 'window') { p(1, 7, 30, 18, ink); p(2, 8, 28, 16, '#f7f3ff'); p(3, 9, 12, 14, '#8ed3f4'); p(17, 9, 12, 14, '#8ed3f4'); p(3, 17, 12, 6, '#b7e6f8'); p(17, 17, 12, 6, '#b7e6f8'); p(5, 10, 2, 6, '#ffffff'); p(8, 10, 1, 6, '#ffffff'); p(19, 10, 2, 6, '#ffffff'); p(4, 19, 4, 4, '#6ba7c9'); p(9, 17, 3, 6, '#7bb7d6'); p(20, 18, 5, 5, '#6ba7c9'); p(0, 24, 32, 2, '#c8b8df') }
  if (art === 'board') { p(0, 6, 64, 19, ink); p(1, 7, 62, 17, '#ffffff'); p(1, 7, 62, 2, accent); p(5, 12, 14, 1, '#6d7fc4'); p(5, 15, 10, 1, '#6d7fc4'); p(5, 18, 12, 1, '#e0688a'); for (const [x, h] of [[26, 4], [30, 7], [34, 5], [38, 10]]) p(x, 22 - h, 3, h, accent); p(47, 11, 6, 6, '#ffe07a'); p(54, 13, 6, 6, '#ff9cc7'); p(20, 24, 12, 2, '#a9a3c2') }
  if (art === 'lift') { p(-2, 3, 36, 29, ink); p(-1, 4, 34, 28, '#8d89a8'); p(2, 8, 28, 24, ink); p(3, 9, 12, 23, '#cfd3e4'); p(17, 9, 12, 23, '#cfd3e4'); p(3, 9, 3, 23, '#eef0fa'); p(17, 9, 3, 23, '#eef0fa'); p(13, 9, 2, 23, '#a5a9c4'); p(27, 9, 2, 23, '#a5a9c4'); p(15, 9, 2, 23, ink); p(11, 5, 10, 2, '#1c1830'); p(13, 5, 2, 2, '#d7ff65'); p(17, 5, 2, 2, '#ff83c7') }
  if (art === 'stairs') {
    p(-1, 0, 34, 32, ink)
    for (const [side, open, rising] of [[0, up, true], [16, down, false]]) {
      for (let i = 0; i < 6; i++) { const c = shade(rising ? '#c9b48a' : '#a894b8', rising ? i * -.09 : -.5 + i * .09); p(side + 1, 27 - i * 5, 14, 5, c); p(side + 1, 27 - i * 5, 14, 1, shade(c, .4)) }
      if (!open) { p(side + 1, 17, 14, 5, '#ffc52e'); for (let x = 1; x < 14; x += 4) p(side + x, 17, 2, 5, ink) }
      else { const c = rising ? '#d7ff65' : '#ff83c7', y = 5; p(side + 3, y - 2, 10, 9, ink); if (rising) { p(side + 7, y - 1, 2, 1, c); p(side + 6, y, 4, 1, c); p(side + 5, y + 1, 6, 1, c); p(side + 7, y + 2, 2, 4, c) } else { p(side + 7, y - 1, 2, 4, c); p(side + 5, y + 3, 6, 1, c); p(side + 6, y + 4, 4, 1, c); p(side + 7, y + 5, 2, 1, c) } }
    }
    p(15, 2, 2, 30, '#efe9ff')
  }
  if (art === 'sign') { p(4, 8, 18, 15, ink); p(5, 9, 16, 13, '#5a4d8f'); glyphs[text].forEach((row, y) => [...row].forEach((on, x) => { if (on === '1') p(9 + x * 2, 11 + y * 2, 2, 2, '#ffffff') })) }
  if (art === 'poster') { const c = ['#ff9cc7', '#79dcff', '#d7ff65', '#ffc36d'][v % 4]; p(2, 7, 13, 17, ink); p(3, 8, 11, 15, c); p(5, 11, 7, 5, '#ffffff'); p(6, 12, 2, 3, ink); p(5, 18, 7, 1, ink); p(5, 20, 5, 1, ink) }
  if (art === 'neon') { p(0, 4, 128, 19, ink); p(1, 5, 126, 17, '#3a2b5e'); word(p, 'PANTRY', 8, 9, '#ff9cc7'); p(56, 12, 3, 3, '#d7ff65'); word(p, 'GAMES', 72, 9, '#d7ff65'); for (let x = 4; x < 126; x += 6) { p(x, 6, 1, 1, '#ffe07a'); p(x + 3, 20, 1, 1, '#79dcff') } }
  if (art === 'menu') { p(0, 5, 56, 20, ink); p(1, 6, 54, 18, '#2f4a43'); p(5, 9, 16, 1, '#ffe07a'); for (let i = 0; i < 3; i++) { p(5, 13 + i * 3, 13, 1, '#d6efe3'); p(20, 13 + i * 3, 4, 1, '#ffe07a'); p(31, 13 + i * 3, 11, 1, '#d6efe3'); p(46, 13 + i * 3, 4, 1, '#ffe07a') } }
  if (art === 'mirror') { p(2, 5, 13, 22, ink); p(3, 6, 11, 20, '#e7c65c'); p(4, 7, 9, 18, '#bfe6f2'); p(5, 8, 2, 9, '#ffffff'); p(8, 8, 1, 5, '#ffffff') }
  if (art === 'mart') { p(0, 3, 128, 22, ink); p(1, 4, 126, 20, '#ffffff'); p(1, 4, 126, 3, '#f58220'); p(1, 7, 126, 2, '#e2443f'); p(1, 20, 126, 3, '#0f8a5f'); word(p, '7E', 14, 10, '#e2443f'); word(p, 'MINI MART', 34, 10, '#0f8a5f'); p(98, 11, 14, 8, '#f58220'); word(p, '24', 100, 12, '#ffffff', 1) }
  if (art === 'casino') { p(0, 3, 128, 22, ink); p(1, 4, 126, 20, '#4a1630'); word(p, 'CASINO', 46, 9, '#ffe07a'); for (const [x, c] of [[14, '#ff5d7c'], [96, '#ffffff']]) { p(x + 3, 9, 4, 3, c); p(x + 1, 11, 8, 5, c); p(x + 3, 16, 4, 2, c); p(x + 4, 18, 2, 2, c) } for (let x = 4; x < 126; x += 6) { p(x, 5, 2, 1, x % 4 ? '#ffe07a' : '#ff9cc7'); p(x, 22, 2, 1, x % 4 ? '#ff9cc7' : '#ffe07a') } }
  if (art === 'skyline') { p(0, 3, 128, 24, ink); p(1, 4, 126, 22, '#f0a58f'); p(1, 4, 126, 8, '#7a68c4'); p(1, 12, 126, 5, '#c983b5'); p(96, 9, 9, 9, '#ffe07a'); for (let x = 2, i = 0; x < 120; i++) { const w = 6 + noise(i, 3) % 7, h = 6 + noise(i, 9) % 12; p(x, 26 - h, w, h, i % 2 ? '#3a2b5e' : '#4a3a78'); for (let y = 27 - h; y < 25; y += 3) p(x + 1 + (y % 2), y, 1, 1, '#ffe07a'); x += w + 1 } for (const x of [52, 60]) { p(x, 8, 5, 18, '#2b2149'); p(x + 1, 6, 3, 2, '#2b2149'); p(x + 2, 4, 1, 2, '#ffffff'); for (let y = 9; y < 25; y += 3) p(x + 1, y, 3, 1, '#d7ff65') } p(57, 15, 3, 1, '#d7ff65') }
  if (art === 'exit') { p(0, 16, 32, 16, '#7f63b8'); p(2, 18, 28, 9, '#4a3a78'); word(p, 'EXIT', 4, 19, '#ffffff'); }
}
const letters = {
  P: ['1110', '1001', '1110', '1000', '1000'], A: ['0110', '1001', '1111', '1001', '1001'], N: ['1001', '1101', '1011', '1001', '1001'], T: ['1111', '0110', '0110', '0110', '0110'],
  R: ['1110', '1001', '1110', '1010', '1001'], Y: ['1001', '1001', '0110', '0110', '0110'], C: ['0111', '1000', '1000', '1000', '0111'], D: ['1110', '1001', '1001', '1001', '1110'], E: ['1111', '1000', '1110', '1000', '1111'],
  G: ['0111', '1000', '1011', '1001', '0111'], M: ['1001', '1111', '1111', '1001', '1001'], S: ['0111', '1000', '0110', '0001', '1110'], O: ['0110', '1001', '1001', '1001', '0110'], 7: ['1111', '0001', '0010', '0100', '0100'], 2: ['1110', '0001', '0110', '1000', '1111'], 4: ['1001', '1001', '1111', '0001', '0001'], ' ': [],
  X: ['1001', '1001', '0110', '1001', '1001'], I: ['1111', '0110', '0110', '0110', '1111'],
}
function word(p, text, x, y, color, tall = text === 'EXIT' ? 1 : 2) {
  [...text].forEach((letter, n) => letters[letter].forEach((row, j) => [...row].forEach((on, i) => { if (on === '1') p(x + n * 6 + i, y + j * tall, 1, tall, color) })))
}
const npcs = {
  reception: { skin: 'sk3', hair: 'ha3', tint: 'ti1', shirt: 'sh9', pants: 'pa1', hat: 'headset' }, barista: { skin: 'sk4', hair: 'ha1', tint: 'ti1', shirt: 'sh3', pants: 'pa1', hat: 'cap' },
  cook: { skin: 'sk2', hair: 'ha2', tint: 'ti4', shirt: 'sh1', pants: 'pa1', hat: 'no' }, tailor: { skin: 'sk5', hair: 'ha4', tint: 'ti5', shirt: 'sh10', pants: 'pa2', hat: 'no' },
  cashier: { skin: 'sk3', hair: 'ha1', tint: 'ti1', shirt: 'sh5', pants: 'pa1', hat: 'cap' }, dealer: { skin: 'sk2', hair: 'ha1', tint: 'ti1', shirt: 'sh9', pants: 'pa1', hat: 'no' },
}
// Returns a picture whose bottom edge sits on the bottom edge of the furniture's tiles.
export function paintObject(item) {
  const { art, w, h, accent = '#79dcff', v = 0, variant = 0, look } = item
  const rise = { desk: 14, plant: 14, shelf: 18, rack: 18, fridge: 16, vending: 18, cooler: 12, counter: 10, cafe: 6, reception: 7, clothes: 10, mannequin: 12, npc: 8, sofa: 7, till: 7, table: 3, pingpong: 3, meeting: 3, planter: 7,
    racedesk: 22, quizstage: 28, warmap: 8, papertoss: 22, easel: 28, crisis: 10, cabinets: 24, casinotable: 4, boardtable: 4, unotable: 4, dealtable: 10, scoreboard: 30, chiller: 2, coffeebar: -2, snacks: 12, martcounter: 8, icebox: 3, chips: 12, tower: 26 }[art] || 0
  const W = w * TILE, H = h * TILE + rise
  const canvas = sheet(W, H), p = brush(canvas)
  const box = (x, y, bw, bh, color, top = 0) => { p(x, y, bw, bh, ink); p(x + 1, y + 1, bw - 2, bh - 2, color); if (top) p(x + 1, y + 1, bw - 2, top, shade(color, .3)) }
  const shadow = (x = 0, bw = W) => { const g = canvas.getContext('2d'); g.fillStyle = 'rgba(38,33,56,.22)'; g.fillRect(x, H - 2, bw, 2) }
  if (art === 'desk') {
    shadow(); box(0, 13, 32, 10, '#d9a972', 4); p(1, 19, 30, 1, '#a87846'); box(1, 20, 6, 8, '#b98655'); box(25, 20, 6, 8, '#b98655'); p(26, 23, 4, 1, '#e8c79b')
    box(1, 1, 15, 12, '#3b3856'); p(3, 3, 11, 8, '#1d2140'); p(4, 4, 7, 1, accent); p(4, 6, 5, 1, '#ffffff'); p(4, 8, 8, 1, shade(accent, -.2)); p(6, 13, 5, 2, '#5c587a'); box(3, 15, 11, 4, '#efeefa')
    if (variant === 0) { box(20, 9, 6, 7, '#ff9cc7'); p(26, 11, 2, 3, ink); p(21, 14, 9, 1, '#ffffff') } else if (variant === 1) { box(19, 12, 10, 6, '#ffffff'); p(21, 14, 6, 1, '#9aa3c9'); p(21, 16, 4, 1, '#9aa3c9') } else { box(21, 10, 7, 7, '#c9774b'); p(20, 4, 9, 6, ink); p(21, 5, 7, 4, '#5fae5c'); p(23, 5, 2, 2, '#93d77c') }
  } else if (art === 'chair') { p(3, 3, 10, 9, ink); p(4, 4, 8, 7, shade(accent, -.35)); p(4, 4, 8, 2, shade(accent, -.1)); p(7, 12, 2, 2, ink); p(4, 14, 8, 1, ink)
  } else if (art === 'plant') {
    shadow(2, 12); p(7, 14, 2, 7, '#3b6e45'); box(3, 19, 10, 10, '#e0825a', 2); p(3, 19, 10, 1, ink)
    for (const [x, y, w, h] of [[4, 1, 8, 14], [1, 5, 14, 9], [2, 3, 12, 13]]) p(x, y, w, h, ink)
    for (const [x, y, w, h] of [[5, 2, 6, 12], [2, 6, 12, 7], [3, 4, 10, 11]]) p(x, y, w, h, '#4d9e5b')
    for (const [x, y, w, h] of [[5, 3, 3, 2], [9, 5, 3, 2], [3, 7, 3, 2], [7, 9, 3, 2], [11, 9, 2, 2], [4, 12, 3, 1]]) p(x, y, w, h, '#8ed67f')
    for (const [x, y] of [[8, 4], [6, 7], [10, 8], [5, 10], [9, 12]]) p(x, y, 2, 1, '#2f7343')
  } else if (art === 'shelf') { shadow(); box(0, 0, W, H, '#a87846', 2); for (let y = 0; y < 3; y++) { p(2, 5 + y * 9, W - 4, 7, '#5d4030'); for (let x = 3; x < W - 4; x += 3) { const n = noise(x, y); p(x, 6 + y * 9 + n % 2, 2, 6 - n % 2, ['#ff83c7', '#79dcff', '#ffe07a', '#8fd08a', '#c4a0ff', '#f0f0fa'][n % 6]) } }
  } else if (art === 'rack') { shadow(); box(0, 0, 16, H, '#3c3a57', 2); for (let y = 4; y < H - 4; y += 5) { p(2, y, 12, 4, '#23213a'); p(3, y + 1, 5, 1, '#6d6a92'); p(10, y + 1, 1, 1, '#d7ff65'); p(12, y + 1, 1, 1, y % 2 ? '#ff83c7' : '#79dcff') }
  } else if (art === 'bin') { box(3, 4, 10, 11, '#8d89a8', 2); p(5, 7, 1, 6, '#6d6a92'); p(8, 7, 1, 6, '#6d6a92'); p(10, 7, 1, 6, '#6d6a92'); p(5, 2, 5, 3, '#ffffff')
  } else if (art === 'meeting') { shadow(); box(0, 3, W, 14, shade(accent, .55), 3); p(3, 17, 3, 2, ink); p(W - 6, 17, 3, 2, ink); for (let x = 8; x < W - 10; x += 16) { box(x, 7, 9, 6, '#ffffff'); p(x + 2, 9, 5, 1, '#9aa3c9') }
  } else if (art === 'sofa') { shadow(); box(0, 0, W, 14, '#7a68c4', 3); box(0, 9, W, 13, '#8f7fd6', 3); box(0, 6, 5, 16, '#6a59b0', 2); box(W - 5, 6, 5, 16, '#6a59b0', 2); for (let x = 16; x < W - 4; x += 15) p(x, 11, 1, 9, '#6a59b0'); box(7, 6, 8, 7, '#ffe07a')
  } else if (art === 'fridge') { shadow(); box(0, 0, 16, H, '#dfe7f2', 2); p(1, 12, 14, 1, ink); p(12, 5, 1, 5, '#8d99b5'); p(12, 15, 1, 8, '#8d99b5'); p(4, 4, 3, 3, '#ff83c7'); p(4, 16, 4, 3, '#ffe07a')
  } else if (art === 'counter' || art === 'cafe' || art === 'reception' || art === 'till') {
    const tone = { counter: '#eef1f8', cafe: '#c98a55', reception: '#6a59b0', till: '#d98aa9' }[art], top = { counter: '#8d99b5', cafe: '#f4dcb4', reception: '#f1ecff', till: '#fff0f6' }[art], y = rise - 2
    shadow(); box(0, y + 5, W, H - y - 5, tone); for (let x = 15; x < W - 2; x += 16) p(x, y + 8, 1, H - y - 9, shade(tone, -.2)); box(0, y, W, 9, top, 2)
    if (art === 'cafe') { for (let x = 1; x < W - 1; x += 8) p(x, y + 9, 4, 3, '#ffffff'); box(6, 0, 20, 9, '#bfe6f2'); p(9, 4, 4, 3, '#e0825a'); p(15, 4, 4, 3, '#ffe07a'); p(20, 4, 3, 3, '#ff9cc7'); box(130, 0, 12, 9, '#4b4a63'); p(132, 2, 8, 3, '#d7ff65'); for (const x of [90, 98, 106]) { box(x, 3, 5, 5, '#ffffff') } }
    if (art === 'reception') { box(8, 0, 13, 9, '#3b3856'); p(10, 2, 9, 5, '#79dcff'); p(58, 3, 8, 3, '#ffffff'); p(59, 2, 6, 1, '#ff9cc7'); for (let x = 30; x < 50; x += 4) p(x, y + 12, 2, 2, '#d7ff65') }
    if (art === 'till') { box(6, 0, 12, 8, '#4b4a63'); p(8, 2, 8, 2, '#d7ff65'); box(38, 1, 14, 6, '#79dcff'); p(38, 4, 14, 1, ink) }
    if (v === 'sink') { box(6, 9, 14, 5, '#b8c2d8'); p(12, 4, 2, 6, ink); p(12, 4, 5, 2, ink); box(32, 5, 7, 7, '#ff83c7') }
    if (v === 'coffee') { box(4, 0, 14, 14, '#4b4a63', 2); p(7, 4, 3, 2, '#ff5d7c'); p(11, 4, 3, 2, '#d7ff65'); p(7, 8, 8, 5, '#1d2140'); p(9, 10, 4, 3, '#ffffff'); box(28, 4, 16, 9, '#dfe7f2'); p(30, 6, 9, 5, '#1d2140'); p(41, 6, 1, 1, '#d7ff65') }
  } else if (art === 'vending') { shadow(); box(0, 0, 16, H, '#e0566f', 2); p(2, 4, 9, 18, '#1d2140'); for (let y = 0; y < 4; y++) for (let x = 0; x < 3; x++) p(3 + x * 3, 5 + y * 4, 2, 3, ['#d7ff65', '#79dcff', '#ffe07a', '#ff9cc7'][(x + y * 2) % 4]); p(12, 6, 2, 4, '#ffffff'); p(3, 26, 9, 4, '#7d2438')
  } else if (art === 'cooler') { shadow(3, 10); box(3, 10, 10, 17, '#eef1f8', 2); box(4, 0, 8, 11, '#79c6f0', 2); p(6, 3, 1, 6, '#dff4ff'); p(5, 15, 2, 2, '#ff5d7c'); p(9, 15, 2, 2, '#4a7fe0')
  } else if (art === 'rug') { const g = canvas.getContext('2d'); g.globalAlpha = .55; p(0, 1, W, H - 2, accent); p(1, 0, W - 2, H, accent); g.globalAlpha = 1; p(3, 3, W - 6, 1, '#ffffff'); p(3, H - 4, W - 6, 1, '#ffffff'); p(3, 3, 1, H - 6, '#ffffff'); p(W - 4, 3, 1, H - 6, '#ffffff')
  } else if (art === 'table') { shadow(4, 24); p(4, 0, 24, 2, ink); p(1, 3, 30, 20, ink); p(3, 1, 26, 25, ink); p(3, 4, 26, 17, '#f6ead2'); p(5, 2, 22, 21, '#f6ead2'); p(5, 2, 22, 3, '#ffffff'); p(4, 23, 24, 2, '#c9a877'); p(13, 27, 6, 6, ink); p(14, 26, 4, 6, '#a87846'); if (v % 3 === 0) { box(8, 8, 6, 6, '#ff9cc7'); box(18, 11, 8, 5, '#ffffff'); p(20, 12, 4, 2, '#e0825a') } else if (v % 3 === 1) { box(12, 5, 8, 8, '#79c6f0'); p(13, 2, 6, 5, '#5fae5c'); p(14, 1, 2, 2, '#ff83c7') } else { box(7, 9, 9, 6, '#ffe07a'); box(20, 7, 5, 6, '#ffffff') }
  } else if (art === 'stool') { p(3, 5, 10, 8, ink); p(4, 4, 8, 8, '#e0825a'); p(4, 4, 8, 3, '#f5a47f')
  } else if (art === 'pingpong') { shadow(3, W - 6); box(0, 0, W, 27, '#2f8f7a', 0); p(2, 2, W - 4, 1, '#ffffff'); p(2, 24, W - 4, 1, '#ffffff'); p(2, 2, 1, 23, '#ffffff'); p(W - 3, 2, 1, 23, '#ffffff'); p(2, 13, W - 4, 1, '#ffffff'); p(31, 0, 2, 28, '#efeefa'); p(5, 27, 3, 6, ink); p(W - 8, 27, 3, 6, ink); p(14, 7, 5, 5, '#e0566f'); p(48, 17, 5, 5, '#3f5aa8'); p(38, 9, 2, 2, '#ffffff')
  } else if (art === 'planter') { shadow(); box(0, 12, 16, 11, '#a87846', 2); p(0, 4, 16, 9, ink); p(1, 5, 14, 7, '#4d9e5b'); for (const x of [2, 7, 11]) { p(x, 4, 3, 4, '#83cf78') } p(5, 7, 2, 2, '#ff9cc7')
  } else if (art === 'clothes') { shadow(); p(1, 2, 2, 23, ink); p(W - 3, 2, 2, 23, ink); p(1, 3, W - 2, 2, '#8d89a8'); const tones = ['#ff83c7', '#79dcff', '#d7ff65', '#ffc36d', '#c4a0ff', '#e0566f']; for (let i = 0; i < 6; i++) { box(4 + i * 7, 5, 6, 14, tones[(i + v) % 6], 2) }
  } else if (art === 'mannequin') { shadow(3, 10); p(5, 0, 6, 6, ink); p(6, 1, 4, 4, '#efe6da'); box(3, 6, 10, 11, v % 2 ? '#1fa3c9' : '#e8b52b', 2); p(7, 17, 2, 8, ink); p(4, 25, 8, 2, ink)
  } else if (art === 'racedesk') {
    // Two typing stations under a checkered finish banner
    shadow(); p(1, 2, 2, 22, ink); p(61, 2, 2, 22, ink); box(0, 0, 64, 8, '#ffffff'); for (let x = 0; x < 15; x++) p(2 + x * 4, 1 + (x % 2) * 3, 4, 3, ink)
    for (const [x, c] of [[1, '#ff83c7'], [33, '#79dcff']]) {
      box(x, 23, 30, 8, '#d9a972', 2); box(x + 1, 30, 5, 8, '#b98655'); box(x + 24, 30, 5, 8, '#b98655')
      box(x + 6, 9, 18, 13, '#3b3856'); p(x + 8, 11, 14, 9, '#1d2140'); for (let i = 0; i < 3; i++) { p(x + 9, 12 + i * 3, 12, 1, '#454066'); p(x + 9, 12 + i * 3, 4 + (i * 5 + x) % 8, 1, [c, '#d7ff65', '#ffe07a'][i]) }
      p(x + 13, 22, 4, 2, ink); box(x + 6, 24, 18, 5, '#efeefa'); for (let i = 0; i < 7; i++) p(x + 8 + i * 2, 26, 1, 1, i === 3 ? c : '#6d6a92')
    }
  } else if (art === 'quizstage') {
    shadow(); box(2, 0, 60, 30, '#3a2b5e', 2); for (let x = 5; x < 60; x += 5) { p(x, 2, 2, 1, x % 2 ? '#ffe07a' : '#ff83c7'); p(x, 27, 2, 1, x % 2 ? '#79dcff' : '#ffe07a') }
    p(27, 5, 10, 9, '#ffe07a'); p(29, 4, 6, 12, '#ffe07a'); p(29, 6, 3, 3, '#ffffff'); p(29, 17, 6, 1, '#cfd3e4'); p(29, 19, 6, 1, '#8d99b5'); p(30, 20, 4, 1, ink)
    for (const x of [10, 47]) { p(x, 6, 7, 2, '#ffffff'); p(x + 5, 8, 2, 4, '#ffffff'); p(x + 2, 12, 4, 2, '#ffffff'); p(x + 2, 14, 2, 3, '#ffffff'); p(x + 2, 19, 2, 2, '#ffffff') }
    box(0, 38, 64, 6, '#6a59b0', 1)
    for (const [x, c, d] of [[7, '#ff5d7c', '#b5304c'], [39, '#79dcff', '#3f7fb0']]) { box(x, 26, 18, 16, shade(d, .1), 2); p(x + 3, 32, 12, 6, ink); p(x + 5, 34, 8, 2, c); p(x + 5, 23, 8, 3, ink); p(x + 6, 21, 6, 4, c); p(x + 7, 22, 2, 1, '#ffffff') }
  } else if (art === 'warmap') {
    shadow(); box(1, 30, 5, 10, '#7a4a3c'); box(58, 30, 5, 10, '#7a4a3c'); box(0, 5, 64, 28, '#8a5a38', 2); box(3, 8, 58, 21, '#d8c79a')
    const tones = ['#d7ff65', '#ff83c7', '#79dcff', '#e9dcb4', '#ffac6d']
    for (let y = 0; y < 3; y++) for (let x = 0; x < 9; x++) p(5 + x * 6, 10 + y * 6, 5, 5, tones[noise(x >> 1, y + 2) % 5])
    for (const [x, y, c] of [[11, 2, '#e2443f'], [33, 6, '#3f5fd0'], [52, 0, '#2f9347']]) { p(x, y, 1, 13, ink); p(x + 1, y, 8, 6, ink); p(x + 1, y + 1, 7, 4, c) }
    p(22, 19, 4, 5, ink); p(23, 18, 2, 5, '#cfd3e4'); p(44, 22, 6, 3, ink); p(45, 21, 3, 3, '#6a7a4a'); p(48, 22, 4, 1, '#6a7a4a')
  } else if (art === 'papertoss') {
    shadow(16, 32); box(20, 0, 24, 17, '#ffffff', 0); p(22, 2, 20, 1, '#e2443f'); p(22, 14, 20, 1, '#e2443f'); p(22, 2, 1, 13, '#e2443f'); p(41, 2, 1, 13, '#e2443f'); p(28, 6, 8, 1, '#e2443f'); p(28, 6, 1, 6, '#e2443f'); p(35, 6, 1, 6, '#e2443f'); p(31, 16, 2, 4, ink)
    p(23, 19, 18, 3, ink); p(24, 20, 16, 1, '#ff8a3d'); p(24, 22, 16, 15, ink); p(25, 22, 14, 14, '#8d99b5'); for (let x = 26; x < 39; x += 3) p(x, 23, 1, 12, '#5f6b88'); p(25, 28, 14, 1, '#5f6b88'); p(27, 17, 5, 4, '#ffffff'); p(33, 18, 4, 3, '#e6e4f4')
    for (const [x, y] of [[4, 31], [12, 28], [47, 33]]) { p(x, y, 7, 6, ink); p(x + 1, y + 1, 5, 4, '#ffffff'); p(x + 2, y + 2, 2, 1, '#b9bdcf'); p(x + 4, y + 4, 1, 1, '#b9bdcf') }
    box(50, 22, 14, 12, '#d9a972', 2); box(52, 18, 10, 5, '#ffffff'); p(53, 20, 8, 1, '#b9bdcf'); p(8, 16, 4, 4, ink); p(9, 17, 2, 2, '#ffffff'); p(13, 13, 2, 1, '#79dcff'); p(16, 11, 2, 1, '#79dcff')
  } else if (art === 'easel') {
    shadow(6, 52); p(8, 28, 3, 16, ink); p(53, 28, 3, 16, ink); p(9, 28, 1, 15, '#a87846'); p(54, 28, 1, 15, '#a87846'); box(2, 0, 60, 32, '#a87846'); p(4, 2, 56, 26, '#ffffff'); p(4, 29, 56, 2, '#d9a972')
    p(10, 7, 14, 14, '#ff83c7'); p(11, 8, 12, 12, '#ffffff'); p(13, 11, 2, 2, ink); p(19, 11, 2, 2, ink); p(13, 16, 3, 1, ink); p(18, 16, 3, 1, ink); p(15, 15, 4, 1, ink); p(11, 5, 3, 3, '#ff83c7'); p(20, 5, 3, 3, '#ff83c7')
    for (let i = 0; i < 10; i++) p(30 + i * 2, 18 - [0, 3, 5, 6, 5, 3, 0, 3, 5, 6][i], 2, 2, '#79dcff'); p(31, 22, 22, 2, '#d7c03a'); p(48, 5, 7, 7, '#ffe07a'); p(50, 13, 3, 2, '#ffe07a')
    for (const [x, c] of [[24, '#e2443f'], [30, '#3f5fd0'], [36, '#2f9347']]) { p(x, 27, 5, 2, c); p(x + 4, 27, 1, 2, ink) }
    box(27, 34, 10, 9, '#79c6f0', 2); p(29, 30, 1, 5, '#e2443f'); p(32, 29, 1, 6, '#2f9347'); p(34, 31, 1, 4, '#ffe07a')
  } else if (art === 'crisis') {
    // Meeting table with the emergency button
    for (const x of [8, 26, 44]) { box(x, 0, 12, 10, '#5a4d8f', 2) }
    shadow(4, 56); p(4, 7, 56, 28, ink); p(1, 11, 62, 20, ink); p(5, 8, 54, 24, '#4b4a63'); p(2, 12, 60, 17, '#4b4a63'); p(5, 8, 54, 2, '#6d6a92'); p(6, 35, 4, 6, ink); p(54, 35, 4, 6, ink)
    p(22, 13, 20, 14, '#ffc52e'); for (let x = 22; x < 42; x += 4) { p(x, 13, 2, 2, ink); p(x + 2, 25, 2, 2, ink) } p(26, 15, 12, 10, ink); p(27, 14, 10, 9, '#e2443f'); p(28, 14, 8, 3, '#ff8d8d'); p(27, 22, 10, 2, '#a32222')
    for (const [x, y] of [[8, 12], [9, 21], [48, 12], [47, 21]]) { p(x, y, 9, 6, '#ffffff'); p(x + 1, y + 2, 6, 1, '#9aa3c9'); p(x + 1, y + 4, 4, 1, '#9aa3c9') }
    p(17, 18, 3, 3, '#c4a0ff'); p(44, 18, 3, 3, '#c4a0ff')
  } else if (art === 'cabinets') {
    shadow(); for (let i = 0; i < 4; i++) { const c = ['#7be0b0', '#8d99b5', '#7be0b0', '#8d99b5'][i], x = i * 16; box(x, 6, 16, 33, shade(c, -.15), 2); for (let y = 0; y < 3; y++) { p(x + 2, 10 + y * 10, 12, 8, ink); p(x + 3, 11 + y * 10, 10, 6, c); p(x + 5, 12 + y * 10, 6, 2, '#ffffff'); p(x + 6, 15 + y * 10, 4, 1, ink) } }
    box(15, 21, 18, 12, '#a9b4cc', 2); p(18, 15, 12, 7, '#ffe07a'); p(19, 14, 4, 2, '#ffe07a'); p(20, 17, 9, 1, '#c9973f'); p(21, 27, 6, 2, ink)
    box(4, 0, 10, 7, '#ff9cc7'); p(6, 2, 6, 1, '#ffffff'); box(38, 1, 14, 6, '#ffffff'); p(40, 3, 9, 1, '#9aa3c9')
  } else if (art === 'casinotable') {
    // Half-moon table: straight edge for the dealer, curve for the players
    const reach = y => Math.round(48 * Math.sqrt(Math.max(0, 1 - (Math.max(0, y - 6) / 26) ** 2)))
    p(20, 28, 6, 8, ink); p(70, 28, 6, 8, ink)
    for (let y = 0; y < 32; y++) { const r = reach(y); p(48 - r, y, r * 2, 1, ink) }
    for (let y = 1; y < 30; y++) { const r = reach(y + 1) - 1; if (r > 0) p(48 - r, y, r * 2, 1, y < 3 ? '#c98a55' : '#8a4a30') }
    for (let y = 3; y < 26; y++) { const r = reach(y + 5) - 5; if (r > 0) p(48 - r, y, r * 2, 1, '#1f7a55') }
    for (let i = -14; i <= 14; i++) p(47 + i * 2, 17 - Math.round((i / 14) ** 2 * 6), 2, 1, '#ffe07a')
    for (const [x, y, c] of [[40, 5, '#e2443f'], [48, 5, 0], [18, 12, ink], [24, 14, '#e2443f'], [66, 14, ink], [72, 12, '#e2443f'], [45, 20, ink]]) { p(x, y, 6, 8, ink); p(x + 1, y + 1, 4, 6, c ? '#ffffff' : '#7b3fa0'); if (c) p(x + 2, y + 3, 2, 2, c) }
    for (const [x, y, c] of [[33, 18, '#e2443f'], [54, 21, '#3f5fd0'], [60, 17, '#ffe07a']]) { p(x, y, 6, 5, ink); p(x + 1, y, 4, 2, c); p(x + 1, y + 3, 4, 1, c) }
    box(74, 3, 11, 7, '#3b3856'); p(76, 5, 5, 3, '#ffffff'); for (let i = 0; i < 6; i++) p(12 + i * 3, 5, 2, 4, ['#e2443f', '#ffffff', '#3f5fd0', '#ffe07a', '#2f9347', '#c4a0ff'][i])
  } else if (art === 'boardtable') {
    shadow(3, W - 6); p(4, 56, 5, 12, ink); p(71, 56, 5, 12, ink); box(0, 0, 80, 62, '#8a5a38', 2); p(1, 56, 78, 5, '#6d432a')
    box(11, 2, 58, 54, '#c3dabd'); const tones = ['#8b5a3c', '#8fd3f4', '#e667b0', '#f39a3d', '#e2443f', '#f4d83a', '#3aa655', '#3f5fd0']
    for (let i = 0; i < 7; i++) { p(19 + i * 6, 3, 5, 7, '#eaf5e6'); p(19 + i * 6, 8, 5, 2, tones[(i >> 1) + 4]); p(19 + i * 6, 48, 5, 7, '#eaf5e6'); p(19 + i * 6, 48, 5, 2, tones[i >> 2]); if (i < 6) { p(12, 11 + i * 6, 7, 5, '#eaf5e6'); p(17, 11 + i * 6, 2, 5, tones[(i >> 1) % 2 + 2]); p(61, 11 + i * 6, 7, 5, '#eaf5e6'); p(61, 11 + i * 6, 2, 5, tones[i >> 1 ? 7 : 6]) } }
    for (const [x, y, c] of [[12, 3, '#ff9c8a'], [62, 3, '#79dcff'], [12, 49, '#ffc36d'], [62, 49, '#d7ff65']]) p(x, y, 6, 6, c)
    for (let i = 0; i < 26; i++) p(26 + i, 34 - (i >> 1), 2, 7, '#e2443f'); for (let i = 0; i < 11; i++) p(29 + i * 2, 36 - i, 1, 3, '#ffffff')
    box(24, 14, 10, 7, '#f39a3d'); box(45, 37, 10, 7, '#79dcff'); p(38, 40, 5, 5, ink); p(39, 41, 3, 3, '#ffffff'); p(33, 41, 5, 5, ink); p(34, 42, 3, 3, '#ffffff')
    for (const [x, y] of [[20, 45], [26, 45], [64, 24]]) { p(x, y, 5, 5, ink); p(x + 1, y + 1, 3, 3, '#3aa655') } p(57, 11, 5, 5, ink); p(58, 12, 3, 3, '#e2443f')
    for (const [x, y, c] of [[2, 12, '#8fd08a'], [2, 20, '#ffe07a'], [2, 28, '#ff9cc7'], [71, 30, '#8fd08a'], [71, 38, '#79dcff']]) { p(x, y, 7, 5, ink); p(x + 1, y + 1, 5, 3, c) }
  } else if (art === 'unotable') {
    shadow(10, 44); p(27, 40, 10, 11, ink); p(29, 40, 6, 10, '#7a4a3c'); p(20, 49, 24, 3, ink)
    const reach = y => Math.round(31 * Math.sqrt(Math.max(0, 1 - ((y - 21) / 21) ** 2)))
    for (let y = 0; y < 46; y++) { const r = Math.max(reach(y), y > 21 ? reach(y - 4) : 0); if (r) p(32 - r, y, r * 2, 1, ink) }
    for (let y = 1; y < 45; y++) { const r = Math.max(reach(y), y > 21 ? reach(y - 3) : 0) - 1; if (r > 0) p(32 - r, y, r * 2, 1, '#a87846') }
    for (let y = 2; y < 40; y++) { const r = reach(y) - 3; if (r > 0) { p(32 - r, y, r, 1, y < 21 ? '#d8323c' : '#2f9347'); p(32, y, r, 1, y < 21 ? '#2f62cf' : '#e0ac10') } }
    const card = (x, y, c) => { p(x, y, 10, 13, ink); p(x + 1, y + 1, 8, 11, '#ffffff'); p(x + 2, y + 2, 6, 9, c); p(x + 3, y + 5, 4, 3, '#ffffff') }
    card(20, 14, '#17162c'); card(22, 13, '#17162c'); card(34, 14, '#e0ac10'); card(12, 25, '#2f62cf'); card(44, 24, '#d8323c'); card(26, 3, '#2f9347'); card(48, 11, '#2f9347'); card(28, 27, '#d8323c')
  } else if (art === 'dealtable') {
    shadow(3, W - 6); box(3, 28, 14, 14, '#6d2f2f', 2); box(63, 28, 14, 14, '#6d2f2f', 2); box(0, 8, 80, 24, '#8a3f3a', 2); p(3, 11, 74, 1, '#c9973f'); p(3, 28, 74, 1, '#c9973f')
    const deed = (x, y, c) => { p(x, y, 8, 11, ink); p(x + 1, y + 1, 6, 9, '#ffffff'); p(x + 1, y + 1, 6, 3, c); p(x + 2, y + 6, 4, 1, '#9aa3c9') }
    for (const [i, c] of ['#3aa655', '#3aa655', '#3aa655'].entries()) deed(5 + i * 4, 14 + i, c); for (const i of [0, 1]) deed(26 + i * 4, 14, '#3f5fd0'); deed(38, 15, '#e667b0')
    box(50, 0, 24, 13, '#4a2f24', 1); p(52, 2, 20, 9, '#7a4a3c'); box(50, 12, 24, 12, '#4a2f24'); for (const x of [52, 59, 66]) { p(x, 14, 6, 8, '#8fd08a'); p(x + 2, 14, 2, 8, '#ffffff'); p(x, 18, 6, 1, '#3a8a4a') }
    for (const [x, y] of [[20, 25], [45, 26]]) { p(x, y, 5, 4, ink); p(x + 1, y, 3, 3, '#ffe07a') }
  } else if (art === 'scoreboard') {
    shadow(4, 56); p(8, 36, 4, 10, ink); p(52, 36, 4, 10, ink); box(0, 9, 64, 30, '#e7c65c', 2); box(3, 12, 58, 24, '#17162c')
    p(27, 0, 10, 9, ink); p(28, 1, 8, 5, '#ffe07a'); p(25, 2, 3, 3, '#ffe07a'); p(36, 2, 3, 3, '#ffe07a'); p(31, 6, 2, 2, '#c9973f'); p(29, 8, 6, 1, '#c9973f')
    for (const [x, h, c] of [[8, 9, '#cfd3e4'], [16, 14, '#ffe07a'], [24, 6, '#e0825a']]) { p(x, 34 - h, 7, h, c); p(x + 2, 30 - h, 3, 4, '#e0a26f') }
    for (let y = 0; y < 5; y++) { p(35, 14 + y * 4, 2, 2, ['#ffe07a', '#cfd3e4', '#e0825a', '#6d6a92', '#6d6a92'][y]); p(39, 14 + y * 4, 13 - y * 2, 2, '#ffffff'); p(55, 14 + y * 4, 4, 2, '#d7ff65') }
  } else if (art === 'chiller') {
    shadow(); box(0, 0, W, H, '#dfe7f2', 2); p(2, 1, W - 4, 3, ['#f58220', '#0f8a5f', '#e2443f'][v % 3])
    for (const x of [2, 25]) { p(x, 5, 21, 26, ink); p(x + 1, 6, 19, 24, '#cfeefb'); for (let r = 0; r < 3; r++) { p(x + 1, 13 + r * 8, 19, 1, '#8d99b5'); for (let i = 0; i < 5; i++) { const c = ['#e2443f', '#f39a3d', '#3aa655', '#3f5fd0', '#ffe07a', '#c4a0ff', '#ffffff', '#7a4a3c'][noise(i + v, r + x) % 8]; p(x + 2 + i * 4, 8 + r * 8, 2, 5, c); p(x + 2 + i * 4, 7 + r * 8, 1, 1, ink) } } p(x + 3, 7, 1, 14, '#ffffff') }
    p(22, 14, 1, 7, ink); p(26, 14, 1, 7, ink)
  } else if (art === 'coffeebar') {
    shadow(); box(0, 16, 48, 14, '#0f8a5f', 0); p(1, 20, 46, 3, '#ffffff'); p(1, 24, 46, 2, '#f58220'); box(0, 11, 48, 7, '#f4efe6', 2)
    box(3, 0, 20, 14, '#3b3856', 2); p(5, 3, 7, 3, '#e2443f'); p(13, 3, 3, 1, '#d7ff65'); p(17, 3, 3, 1, '#ffe07a'); p(6, 7, 14, 6, '#17162c'); p(9, 9, 4, 4, '#ffffff'); p(9, 10, 4, 1, '#e2443f'); p(15, 9, 4, 4, '#ffffff'); p(15, 10, 4, 1, '#e2443f')
    for (const [x, h] of [[27, 11], [33, 8]]) { p(x, 13 - h, 5, h, ink); p(x + 1, 14 - h, 3, h - 1, '#ffffff'); for (let y = 14 - h; y < 13; y += 2) p(x + 1, y, 3, 1, '#e2443f') } box(39, 6, 8, 7, '#c98a55'); p(40, 5, 2, 3, '#ffffff'); p(43, 4, 2, 4, '#ff9cc7')
  } else if (art === 'snacks') {
    shadow(); box(0, 0, W, H, '#eef1f8', 2); p(1, 1, W - 2, 3, '#f58220'); p(1, 3, W - 2, 1, '#0f8a5f')
    for (let r = 0; r < 2; r++) { p(2, 5 + r * 10, W - 4, 9, '#c3cbdc'); p(2, 13 + r * 10, W - 4, 1, '#8d99b5'); for (let i = 0; i < 12; i++) { const n = noise(i + v * 3, r + v), c = ['#e2443f', '#ffc52e', '#3aa655', '#3f5fd0', '#ff83c7', '#8a5a38', '#c4a0ff', '#ffac6d'][n % 8], x = 3 + i * 5; p(x, 6 + r * 10 + n % 2, 4, 7 - n % 2, c); p(x + 1, 8 + r * 10, 2, 2, '#ffffff') } }
  } else if (art === 'martcounter') {
    shadow(); box(0, 11, W, 13, '#ffffff'); p(1, 14, W - 2, 2, '#f58220'); p(1, 17, W - 2, 2, '#e2443f'); p(1, 20, W - 2, 2, '#0f8a5f'); box(0, 6, W, 7, '#f4efe6', 2)
    box(48, 0, 13, 9, '#4b4a63'); p(50, 2, 9, 3, '#d7ff65'); box(4, 0, 20, 9, '#bfe6f2'); for (let i = 0; i < 4; i++) p(6 + i * 4, 4, 3, 3, i % 2 ? '#e0825a' : '#c98a55'); for (let i = 0; i < 4; i++) { p(66 + (i % 2) * 5, 1 + (i >> 1) * 4, 4, 4, ['#ff83c7', '#ffe07a', '#79dcff', '#d7ff65'][i]) }
  } else if (art === 'icebox') {
    shadow(); box(0, 1, 32, 18, '#79c6f0', 0); p(1, 12, 30, 2, '#ffffff'); box(0, 0, 32, 10, '#e9f7ff', 1); for (let i = 0; i < 6; i++) p(3 + i * 4, 3, 3, 4, ['#ff9cc7', '#ffe07a', '#7a4a3c', '#ffffff', '#ff83c7', '#8fd08a'][i]); p(15, 1, 2, 8, ink); p(13, 15, 6, 2, '#e2443f')
  } else if (art === 'unorug') {
    const g = canvas.getContext('2d'); g.globalAlpha = .6; for (const [x, y, c] of [[0, 0, '#d8323c'], [1, 0, '#2f62cf'], [0, 1, '#2f9347'], [1, 1, '#e0ac10']]) p(x * W / 2, y * H / 2, W / 2, H / 2, c); g.globalAlpha = 1
    p(3, 3, W - 6, 2, '#ffffff'); p(3, H - 5, W - 6, 2, '#ffffff'); p(3, 3, 2, H - 6, '#ffffff'); p(W - 5, 3, 2, H - 6, '#ffffff')
  } else if (art === 'rope') {
    p(7, 8, 2, H - 14, '#b5304c'); p(6, 12, 1, H - 22, '#e2566f')
    for (const y of [0, H - 18]) { p(5, y + 1, 6, 15, ink); p(6, y + 2, 4, 13, '#e7c65c'); p(6, y, 4, 4, '#ffe9a8'); p(3, y + 14, 10, 4, ink); p(4, y + 14, 8, 2, '#c9973f') }
  } else if (art === 'chips') {
    shadow(1, 14); for (let i = 5; i >= 0; i--) { const c = [['#e2443f', '#ffffff'], ['#3f5fd0', '#ffe07a']][v][i % 2], y = 2 + i * 4; p(1, y, 14, 6, ink); p(2, y, 12, 5, c); for (const x of [3, 7, 11]) p(x, y + 2, 2, 3, shade(c, i % 2 ? -.3 : .6)) } p(2, 1, 12, 3, ['#e2443f', '#3f5fd0'][v]); p(5, 1, 6, 2, '#ffffff')
  } else if (art === 'tower') {
    shadow(); const c = ['#79a9d8', '#e0a26f', '#8f7fd6'][v], top = [4, 10, 0][v]; box(1, top, 14, H - top, c, 2); for (let y = top + 4; y < H - 5; y += 4) for (const x of [3, 7, 11]) p(x, y, 2, 2, noise(x, y) % 3 ? '#ffe9a8' : '#4a3a78'); p(6, H - 5, 4, 5, ink); if (v === 0) p(7, 0, 2, 4, ink)
  } else if (art === 'npc') canvas.getContext('2d').drawImage(characterSheet(npcs[look]), 0, 0, FRAME.w, FRAME.h, 0, 0, FRAME.w, FRAME.h)
  return { canvas, rise }
}
