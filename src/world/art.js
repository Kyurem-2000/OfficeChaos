// Every tile and piece of furniture is drawn here in code. No image files are needed.
import { floors, TILE } from './maps.js'
import { brush, characterSheet, FRAME, shade, sheet } from './characters.js'

const ink = '#262138'
const themes = [
  { face: '#e6dcef', trim: '#b7a5cf', base: '#7d6a9e', cap: '#332d52', carpet: '#9aa0c8' },
  { face: '#dfe5f4', trim: '#b3bedd', base: '#6f7fb0', cap: '#2d3154', carpet: '#8f9bc6' },
  { face: '#efe2ea', trim: '#d3b8cb', base: '#97709a', cap: '#3a2b50', carpet: '#a795c4' },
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
    if (kind === 's') p(0, 0, 16, 16, '#6f678f')
    if (wall(x, y - 1)) { const g = canvas.getContext('2d'); g.fillStyle = 'rgba(38,33,56,.2)'; g.fillRect(x * TILE, y * TILE, 16, 4) }
    if (wall(x - 1, y)) { const g = canvas.getContext('2d'); g.fillStyle = 'rgba(38,33,56,.12)'; g.fillRect(x * TILE, y * TILE, 3, 16) }
  }
  for (const item of map.decor) decor(brush(canvas, item.x * TILE, (item.y - 1) * TILE), item)
  return canvas
}
const glyphs = { G: ['0111', '1000', '1011', '1001', '0111'], 1: ['0110', '0010', '0010', '0010', '0111'], 2: ['1110', '0001', '0110', '1000', '1111'] }
function decor(p, { art, accent = '#79dcff', level, v = 0, text }) {
  // Origin is the top of a two-tile-high wall face.
  if (art === 'window') { p(1, 7, 30, 18, ink); p(2, 8, 28, 16, '#f7f3ff'); p(3, 9, 12, 14, '#8ed3f4'); p(17, 9, 12, 14, '#8ed3f4'); p(3, 17, 12, 6, '#b7e6f8'); p(17, 17, 12, 6, '#b7e6f8'); p(5, 10, 2, 6, '#ffffff'); p(8, 10, 1, 6, '#ffffff'); p(19, 10, 2, 6, '#ffffff'); p(4, 19, 4, 4, '#6ba7c9'); p(9, 17, 3, 6, '#7bb7d6'); p(20, 18, 5, 5, '#6ba7c9'); p(0, 24, 32, 2, '#c8b8df') }
  if (art === 'board') { p(0, 6, 64, 19, ink); p(1, 7, 62, 17, '#ffffff'); p(1, 7, 62, 2, accent); p(5, 12, 14, 1, '#6d7fc4'); p(5, 15, 10, 1, '#6d7fc4'); p(5, 18, 12, 1, '#e0688a'); for (const [x, h] of [[26, 4], [30, 7], [34, 5], [38, 10]]) p(x, 22 - h, 3, h, accent); p(47, 11, 6, 6, '#ffe07a'); p(54, 13, 6, 6, '#ff9cc7'); p(20, 24, 12, 2, '#a9a3c2') }
  if (art === 'lift') { p(-2, 3, 36, 29, ink); p(-1, 4, 34, 28, '#8d89a8'); p(2, 8, 28, 24, ink); p(3, 9, 12, 23, '#cfd3e4'); p(17, 9, 12, 23, '#cfd3e4'); p(3, 9, 3, 23, '#eef0fa'); p(17, 9, 3, 23, '#eef0fa'); p(13, 9, 2, 23, '#a5a9c4'); p(27, 9, 2, 23, '#a5a9c4'); p(15, 9, 2, 23, ink); p(11, 5, 10, 2, '#1c1830'); p(13, 5, 2, 2, '#d7ff65'); p(17, 5, 2, 2, '#ff83c7') }
  if (art === 'stairs') {
    p(-1, 0, 34, 32, ink)
    for (const [side, open, up] of [[0, level < 2, true], [16, level > 0, false]]) {
      for (let i = 0; i < 6; i++) { const c = shade(up ? '#c9b48a' : '#a894b8', up ? i * -.09 : -.5 + i * .09); p(side + 1, 27 - i * 5, 14, 5, c); p(side + 1, 27 - i * 5, 14, 1, shade(c, .4)) }
      if (!open) { p(side + 1, 17, 14, 5, '#ffc52e'); for (let x = 1; x < 14; x += 4) p(side + x, 17, 2, 5, ink) }
      else { const c = up ? '#d7ff65' : '#ff83c7', y = 5; p(side + 3, y - 2, 10, 9, ink); if (up) { p(side + 7, y - 1, 2, 1, c); p(side + 6, y, 4, 1, c); p(side + 5, y + 1, 6, 1, c); p(side + 7, y + 2, 2, 4, c) } else { p(side + 7, y - 1, 2, 4, c); p(side + 5, y + 3, 6, 1, c); p(side + 6, y + 4, 4, 1, c); p(side + 7, y + 5, 2, 1, c) } }
    }
    p(15, 2, 2, 30, '#efe9ff')
  }
  if (art === 'sign') { p(4, 8, 18, 15, ink); p(5, 9, 16, 13, '#5a4d8f'); glyphs[text].forEach((row, y) => [...row].forEach((on, x) => { if (on === '1') p(9 + x * 2, 11 + y * 2, 2, 2, '#ffffff') })) }
  if (art === 'poster') { const c = ['#ff9cc7', '#79dcff', '#d7ff65', '#ffc36d'][v % 4]; p(2, 7, 13, 17, ink); p(3, 8, 11, 15, c); p(5, 11, 7, 5, '#ffffff'); p(6, 12, 2, 3, ink); p(5, 18, 7, 1, ink); p(5, 20, 5, 1, ink) }
  if (art === 'neon') { p(0, 4, 128, 19, ink); p(1, 5, 126, 17, '#3a2b5e'); word(p, 'PANTRY', 8, 9, '#ff9cc7'); p(56, 12, 3, 3, '#d7ff65'); word(p, 'ARCADE', 66, 9, '#d7ff65'); for (let x = 4; x < 126; x += 6) { p(x, 6, 1, 1, '#ffe07a'); p(x + 3, 20, 1, 1, '#79dcff') } }
  if (art === 'menu') { p(0, 5, 56, 20, ink); p(1, 6, 54, 18, '#2f4a43'); p(5, 9, 16, 1, '#ffe07a'); for (let i = 0; i < 3; i++) { p(5, 13 + i * 3, 13, 1, '#d6efe3'); p(20, 13 + i * 3, 4, 1, '#ffe07a'); p(31, 13 + i * 3, 11, 1, '#d6efe3'); p(46, 13 + i * 3, 4, 1, '#ffe07a') } }
  if (art === 'mirror') { p(2, 5, 13, 22, ink); p(3, 6, 11, 20, '#e7c65c'); p(4, 7, 9, 18, '#bfe6f2'); p(5, 8, 2, 9, '#ffffff'); p(8, 8, 1, 5, '#ffffff') }
  if (art === 'exit') { p(0, 16, 32, 16, '#7f63b8'); p(2, 18, 28, 9, '#4a3a78'); word(p, 'EXIT', 4, 19, '#ffffff'); }
}
const letters = {
  P: ['1110', '1001', '1110', '1000', '1000'], A: ['0110', '1001', '1111', '1001', '1001'], N: ['1001', '1101', '1011', '1001', '1001'], T: ['1111', '0110', '0110', '0110', '0110'],
  R: ['1110', '1001', '1110', '1010', '1001'], Y: ['1001', '1001', '0110', '0110', '0110'], C: ['0111', '1000', '1000', '1000', '0111'], D: ['1110', '1001', '1001', '1001', '1110'], E: ['1111', '1000', '1110', '1000', '1111'],
  X: ['1001', '1001', '0110', '1001', '1001'], I: ['1111', '0110', '0110', '0110', '1111'],
}
function word(p, text, x, y, color) {
  [...text].forEach((letter, n) => letters[letter].forEach((row, j) => [...row].forEach((on, i) => { if (on === '1') p(x + n * 6 + i, y + j * (text === 'EXIT' ? 1 : 2), 1, text === 'EXIT' ? 1 : 2, color) })))
}
const icons = {
  keyboard: p => { p(0, 2, 12, 7, '#ffffff'); for (let y = 0; y < 2; y++) for (let x = 0; x < 5; x++) p(1 + x * 2, 3 + y * 2, 1, 1, ink); p(3, 7, 6, 1, ink) },
  trivia: p => { p(6, 0, 4, 1, '#ffe07a'); p(5, 1, 4, 2, '#ffe07a'); p(4, 3, 3, 2, '#ffe07a'); p(4, 5, 5, 1, '#ffe07a'); p(5, 6, 3, 2, '#ffe07a'); p(4, 8, 2, 2, '#ffe07a') },
  territory: p => { for (let y = 0; y < 3; y++) for (let x = 0; x < 4; x++) p(x * 3, 1 + y * 3, 2, 2, ['#d7ff65', '#ff83c7', '#79dcff'][(x * y + x) % 3]) },
  uno: p => { p(1, 0, 6, 9, '#ffffff'); p(2, 1, 4, 7, '#e2443f'); p(5, 1, 6, 9, '#ffffff'); p(6, 2, 4, 7, '#3f5fd0'); p(7, 4, 2, 3, '#ffffff') },
  blackjack: p => { p(1, 0, 6, 9, '#ffffff'); p(3, 2, 2, 3, '#e2443f'); p(6, 1, 6, 9, '#ffffff'); p(8, 3, 2, 3, ink); p(7, 4, 4, 2, ink); p(8, 7, 2, 1, ink) },
  monopoly: p => { p(0, 0, 12, 10, '#d8f0dc'); for (const [x, color] of [[0, '#8b5a3c'], [3, '#8fd3f4'], [6, '#e667b0'], [9, '#f39a3d']]) { p(x, 0, 2, 2, color); p(x, 8, 2, 2, color) } p(3, 4, 6, 2, '#e2443f') },
  deal: p => { p(0, 1, 5, 8, '#ffffff'); p(0, 1, 5, 2, '#3aa655'); p(4, 0, 5, 9, '#ffffff'); p(4, 0, 5, 3, '#f4d83a'); p(8, 1, 4, 8, '#ffffff'); p(8, 1, 4, 2, '#3f5fd0') },
  toss: p => { p(7, 0, 4, 3, '#ffffff'); p(2, 4, 7, 1, '#ffffff'); p(3, 5, 5, 5, '#9aa3c9'); p(4, 5, 1, 5, '#ffffff') },
  draw: p => { p(8, 0, 3, 3, '#ff83c7'); p(5, 3, 3, 2, '#ffe07a'); p(3, 5, 3, 2, '#ffe07a'); p(1, 7, 2, 2, '#ffffff'); p(0, 9, 12, 1, '#79dcff') },
  impostor: p => { p(3, 1, 7, 8, '#c4a0ff'); p(5, 3, 5, 3, '#ffffff'); p(7, 4, 2, 1, ink); p(3, 9, 2, 1, '#c4a0ff'); p(8, 9, 2, 1, '#c4a0ff') },
  memory: p => { p(0, 1, 5, 8, '#7be0b0'); p(7, 1, 5, 8, '#7be0b0'); p(2, 4, 1, 2, '#ffffff'); p(9, 4, 1, 2, '#ffffff') },
}
const npcs = {
  reception: { skin: 'sk3', hair: 'ha3', tint: 'ti1', shirt: 'sh9', pants: 'pa1', hat: 'headset' }, barista: { skin: 'sk4', hair: 'ha1', tint: 'ti1', shirt: 'sh3', pants: 'pa1', hat: 'cap' },
  cook: { skin: 'sk2', hair: 'ha2', tint: 'ti4', shirt: 'sh1', pants: 'pa1', hat: 'no' }, tailor: { skin: 'sk5', hair: 'ha4', tint: 'ti5', shirt: 'sh10', pants: 'pa2', hat: 'no' },
}
// Returns a picture whose bottom edge sits on the bottom edge of the furniture's tiles.
export function paintObject(item) {
  const { art, w, h, accent = '#79dcff', v = 0, variant = 0, icon, look } = item
  const rise = { desk: 14, plant: 14, shelf: 18, rack: 18, fridge: 16, vending: 18, cooler: 12, arcade: 28, counter: 10, cafe: 6, reception: 7, clothes: 10, mannequin: 12, npc: 8, sofa: 7, till: 7, table: 3, cardtable: 6, pingpong: 3, meeting: 3, planter: 7 }[art] || 0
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
  } else if (art === 'arcade') {
    shadow(1, 30); box(1, 0, 30, H, '#4a4170'); p(2, 1, 2, H - 2, accent); p(28, 1, 2, H - 2, accent)
    box(3, 1, 26, 9, accent, 2); for (let x = 6; x < 26; x += 4) p(x, 5, 2, 2, ink)
    box(5, 11, 22, 16, '#17162c'); icons[icon]?.(brush(canvas, 10, 14))
    p(3, 28, 26, 7, ink); p(4, 28, 24, 6, '#6d62a3'); p(8, 28, 2, 4, '#ffffff'); p(7, 26, 4, 3, '#ff5d7c'); p(17, 30, 2, 2, '#d7ff65'); p(21, 30, 2, 2, '#79dcff'); p(24, 31, 2, 2, '#ffe07a')
    p(11, 37, 10, 5, '#2b2644'); p(13, 39, 1, 2, '#ffe07a'); p(17, 39, 1, 2, '#ffe07a')
  } else if (art === 'table') { shadow(4, 24); p(4, 0, 24, 2, ink); p(1, 3, 30, 20, ink); p(3, 1, 26, 25, ink); p(3, 4, 26, 17, '#f6ead2'); p(5, 2, 22, 21, '#f6ead2'); p(5, 2, 22, 3, '#ffffff'); p(4, 23, 24, 2, '#c9a877'); p(13, 27, 6, 6, ink); p(14, 26, 4, 6, '#a87846'); if (v % 3 === 0) { box(8, 8, 6, 6, '#ff9cc7'); box(18, 11, 8, 5, '#ffffff'); p(20, 12, 4, 2, '#e0825a') } else if (v % 3 === 1) { box(12, 5, 8, 8, '#79c6f0'); p(13, 2, 6, 5, '#5fae5c'); p(14, 1, 2, 2, '#ff83c7') } else { box(7, 9, 9, 6, '#ffe07a'); box(20, 7, 5, 6, '#ffffff') }
  } else if (art === 'cardtable') { shadow(3, W - 6); p(3, 14, 4, 7, ink); p(W - 7, 14, 4, 7, ink); box(0, 0, W, 17, '#8a5a38', 2); box(3, 2, W - 6, 13, '#2f7d5b'); p(4, 3, W - 8, 1, accent); icons[icon]?.(brush(canvas, 18, 3)); p(7, 6, 4, 5, '#ffffff'); p(8, 7, 2, 3, accent); p(37, 6, 4, 5, '#ffffff'); p(38, 7, 2, 3, accent)
  } else if (art === 'stool') { p(3, 5, 10, 8, ink); p(4, 4, 8, 8, '#e0825a'); p(4, 4, 8, 3, '#f5a47f')
  } else if (art === 'pingpong') { shadow(3, W - 6); box(0, 0, W, 27, '#2f8f7a', 0); p(2, 2, W - 4, 1, '#ffffff'); p(2, 24, W - 4, 1, '#ffffff'); p(2, 2, 1, 23, '#ffffff'); p(W - 3, 2, 1, 23, '#ffffff'); p(2, 13, W - 4, 1, '#ffffff'); p(31, 0, 2, 28, '#efeefa'); p(5, 27, 3, 6, ink); p(W - 8, 27, 3, 6, ink); p(14, 7, 5, 5, '#e0566f'); p(48, 17, 5, 5, '#3f5aa8'); p(38, 9, 2, 2, '#ffffff')
  } else if (art === 'planter') { shadow(); box(0, 12, 16, 11, '#a87846', 2); p(0, 4, 16, 9, ink); p(1, 5, 14, 7, '#4d9e5b'); for (const x of [2, 7, 11]) { p(x, 4, 3, 4, '#83cf78') } p(5, 7, 2, 2, '#ff9cc7')
  } else if (art === 'clothes') { shadow(); p(1, 2, 2, 23, ink); p(W - 3, 2, 2, 23, ink); p(1, 3, W - 2, 2, '#8d89a8'); const tones = ['#ff83c7', '#79dcff', '#d7ff65', '#ffc36d', '#c4a0ff', '#e0566f']; for (let i = 0; i < 6; i++) { box(4 + i * 7, 5, 6, 14, tones[(i + v) % 6], 2) }
  } else if (art === 'mannequin') { shadow(3, 10); p(5, 0, 6, 6, ink); p(6, 1, 4, 4, '#efe6da'); box(3, 6, 10, 11, v % 2 ? '#1fa3c9' : '#e8b52b', 2); p(7, 17, 2, 8, ink); p(4, 25, 8, 2, ink)
  } else if (art === 'npc') canvas.getContext('2d').drawImage(characterSheet(npcs[look]), 0, 0, FRAME.w, FRAME.h, 0, 0, FRAME.w, FRAME.h)
  return { canvas, rise }
}
