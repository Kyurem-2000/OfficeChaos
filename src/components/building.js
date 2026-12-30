import { brush, sheet } from '../world/characters.js'

// The office from the street: four floors by day, dark after working hours.
export function building(open) {
  const canvas = sheet(200, 150), p = brush(canvas), ink = '#262138'
  const sky = open ? ['#7cc4f2', '#9ad5f5', '#c0e7f7', '#e6f4f1'] : ['#15152f', '#1d1c3f', '#2a2650', '#3b3163']
  sky.forEach((color, i) => p(0, i * 32, 200, 40, color))
  if (open) { p(160, 14, 16, 16, '#ffe07a'); p(158, 17, 20, 10, '#ffe07a'); for (const [x, y] of [[14, 22], [120, 12]]) { p(x, y, 26, 5, '#ffffff'); p(x + 5, y - 4, 13, 5, '#ffffff') } }
  else { p(172, 14, 8, 14, '#f3efff'); p(169, 17, 14, 8, '#f3efff'); p(170, 15, 12, 12, '#f3efff'); p(173, 17, 3, 2, '#cfc8e8'); p(177, 21, 2, 3, '#cfc8e8'); for (let i = 0; i < 26; i++) p((i * 47 + 13) % 200, (i * 29) % 60 + 3, 1, 1, '#ffffff') }
  const far = open ? '#8fb3d6' : '#221f45'
  for (const [x, w, h] of [[0, 22, 60], [20, 16, 40], [164, 18, 52], [180, 20, 74]]) p(x, 128 - h, w, h, far)
  p(0, 126, 200, 24, open ? '#8f8aa8' : '#2b2849'); p(0, 126, 200, 2, open ? '#c9c4dc' : '#454066')
  for (let x = 4; x < 200; x += 24) p(x, 141, 12, 2, open ? '#e8e4f4' : '#5c5688')
  p(38, 18, 124, 110, ink); p(40, 20, 120, 106, '#d9d3ec'); p(36, 14, 128, 7, ink); p(38, 15, 124, 4, '#6a59b0')
  p(60, 4, 80, 11, ink); p(61, 5, 78, 9, '#3a2b5e')
  for (let i = 0; i < 12; i++) p(66 + i * 6, 8, 4, 3, i < 6 ? '#d7ff65' : '#ff9cc7')
  const lit = ['#fff2b8', '#ffe07a', '#bfe9fb', '#d7ff65']
  for (const y of [22, 46, 70]) {
    p(40, y + 21, 120, 3, '#a99fcb')
    for (let i = 0; i < 6; i++) {
      const x = 46 + i * 19
      p(x, y, 14, 20, ink); p(x + 1, y + 1, 12, 18, open ? lit[(i * 3 + y) % 4] : (i * 5 + y) % 7 === 0 ? '#7d6a9e' : '#2c2950')
      if (open) { p(x + 1, y + 1, 5, 7, '#ffffff'); if ((i + y) % 3 === 0) { p(x + 5, y + 10, 5, 9, '#5a4d8f'); p(x + 6, y + 7, 3, 3, '#e0a26f') } }
      p(x + 6, y + 1, 1, 18, ink)
    }
  }
  p(44, 98, 38, 20, ink); p(45, 99, 36, 18, open ? '#ffe9a8' : '#2c2950'); p(118, 98, 38, 20, ink); p(119, 99, 36, 18, open ? '#ffd3e6' : '#2c2950')
  if (open) { p(50, 109, 26, 8, '#c98a55'); p(56, 103, 4, 6, '#e0a26f'); for (const x of [124, 132, 140, 148]) p(x, 103, 5, 11, ['#ff83c7', '#79dcff', '#a5cf3a', '#ffc36d'][(x / 8 | 0) % 4]) }
  for (let x = 42; x < 84; x += 6) p(x, 94, 6, 5, x % 12 ? '#ff9cc7' : '#ffffff')
  p(86, 92, 28, 34, ink); p(88, 94, 11, 32, open ? '#aee3f5' : '#3b3866'); p(101, 94, 11, 32, open ? '#aee3f5' : '#3b3866'); p(97, 108, 2, 5, '#e7c65c'); p(101, 108, 2, 5, '#e7c65c'); p(82, 88, 36, 5, ink); p(83, 89, 34, 3, '#7f63b8')
  for (const x of [28, 164]) { p(x, 112, 10, 14, ink); p(x + 1, 116, 8, 9, '#e0825a'); p(x - 1, 102, 12, 13, ink); p(x, 103, 10, 11, open ? '#4d9e5b' : '#27504a') }
  canvas.className = 'building'
  canvas.setAttribute('role', 'img')
  canvas.setAttribute('aria-label', open ? 'The office building, open for the day' : 'The office building at night')
  return canvas
}
