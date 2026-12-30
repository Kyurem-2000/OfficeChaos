// The building. Pure data, so it can be tested without a browser.
// kinds: '#' wall, floor kinds: c carpet, l lab, p pantry, m marble, r runner, s stairs, g shop, v mini mart, k casino carpet, o lounge wood
export const TILE = 16
export const DIRS = [[0, 1], [-1, 0], [1, 0], [0, -1]] // down, left, right, up
const W = 50
const TOP = 3
export const floorCodes = ['G', '1', '2', '3']
const STAIRS = { up: 26, down: 27, y: 1 }
const LIFT = { x: 22, y: 1 }
export const landing = { stairs: { x: 26, y: 2 }, lift: { x: 22, y: 2 } }
export const spawn = { floor: 0, x: 24, y: 20, dir: 3 }

function blank(h) {
  const kind = Array.from({ length: h }, () => Array(W).fill('#'))
  const solid = Array.from({ length: h }, () => Array(W).fill(false))
  const map = { w: W, h, kind, solid, objects: [], spots: [], labels: [], triggers: [], decor: [], theme: 0 }
  map.fill = (x, y, w, hh, value) => { for (let j = y; j < y + hh; j++) for (let i = x; i < x + w; i++) kind[j][i] = value }
  // A piece of furniture: blocks w x h tiles; its picture may stand taller than that.
  map.put = (art, x, y, w = 1, hh = 1, extra = {}) => {
    map.objects.push({ art, x, y, w, h: hh, ...extra })
    if (!extra.flat) for (let j = y; j < y + hh; j++) for (let i = x; i < x + w; i++) solid[j][i] = true
    if (extra.spot) map.spots.push({ x, y, w, h: hh, ...extra.spot })
  }
  map.hang = (art, x, y = 1, extra = {}) => map.decor.push({ art, x, y, ...extra })
  map.label = (text, x, y, color = '#ffffff') => map.labels.push({ text, x, y, color })
  return map
}
function core(map, level) {
  map.hang('lift', LIFT.x)
  map.spots.push({ x: LIFT.x, y: LIFT.y, w: 2, h: 1, type: 'lift', prompt: 'Call The Lift', bump: true })
  map.fill(STAIRS.up, STAIRS.y, 2, 1, 's')
  map.hang('stairs', STAIRS.up, 1, { up: level < TOP, down: level > 0 })
  if (level < TOP) map.triggers.push({ x: STAIRS.up, y: STAIRS.y, type: 'stairs', to: level + 1 })
  else map.solid[STAIRS.y][STAIRS.up] = true
  if (level > 0) map.triggers.push({ x: STAIRS.down, y: STAIRS.y, type: 'stairs', to: level - 1 })
  else map.solid[STAIRS.y][STAIRS.down] = true
  map.hang('sign', 24, 1, { text: floorCodes[level] })
}
const labColors = [['#79dcff', '#f6a3e2', '#ffc36d', '#a8e06a'], ['#c4a0ff', '#ff9c8a', '#6fe0c0', '#ffe07a']]
export const deskSeats = [[], [], []]

// A place to play one game. `top` is how far its picture stands above its own tiles.
function station(map, game, x, y) {
  const { id, title, accent, art, w, h, top } = game
  map.put(art, x, y, w, h, { accent, spot: { type: 'game', game: id, prompt: `Play ${title}` } })
  map.label(title.toUpperCase(), x + w / 2, y - top / TILE - .85, accent)
}
function lab(map, level, index, x, y, h) {
  const accent = labColors[level - 1][index]
  map.fill(x, y, 12, h, 'l')
  map.hang('window', x, y - 1); map.hang('board', x + 4, y - 1, { accent }); map.hang('window', x + 9, y - 1)
  const seats = []
  for (const row of [3, 7]) for (const dx of [1, 4, 7, 10]) {
    map.put('desk', x + dx, y + row, 2, 1, { accent, variant: (dx + row + index) % 3 })
    map.put('chair', x + dx, y + row + 1, 1, 1, { flat: true, accent })
    seats.push({ floor: level, x: x + dx, y: y + row + 1 })
  }
  deskSeats[level].push(seats)
  map.put('plant', x, y); map.put(index % 2 ? 'rack' : 'shelf', x + 11 - (index % 2 ? 0 : 1), y, index % 2 ? 1 : 2)
  map.put('meeting', x + 4, y + 10, 4, 1, { accent })
  map.put('plant', x + 11, y + h - 1); map.put('bin', x, y + h - 1)
  map.label(`LAB ${level}${'ABCD'[index]}`, x + 6, y + 0.1, accent)
}
function office(level, games) {
  const map = blank(30)
  map.theme = level
  map.fill(14, 2, 22, 27, 'c')
  lab(map, level, 0, 1, 2, 12); lab(map, level, 1, 37, 2, 12); lab(map, level, 2, 1, 16, 13); lab(map, level, 3, 37, 16, 13)
  for (const y of [7, 21]) { map.fill(13, y, 1, 2, 'l'); map.fill(36, y, 1, 2, 'l') }
  map.fill(17, 9, 16, 2, '#')
  map.fill(17, 11, 16, 17, 'p')
  core(map, level)
  // Lift lobby
  map.put('plant', 18, 2); map.put('plant', 31, 2)
  map.put('sofa', 17, 7, 3, 1); map.put('sofa', 30, 7, 3, 1)
  map.hang('window', 15); map.hang('window', 33); map.hang('poster', 20, 1, { v: level })
  map.hang('poster', 29, 1, { v: level + 1 })
  // Pantry kitchen along the wall
  map.hang('neon', 21, 10)
  map.put('fridge', 17, 11, 1, 1, { spot: { type: 'machine', machine: 'fridge', prompt: 'Open The Fridge' } }); map.put('counter', 18, 11, 3, 1, { v: 'sink' }); map.put('counter', 29, 11, 3, 1, { v: 'coffee' }); map.spots.push({ x: 29, y: 11, w: 1, h: 1, type: 'machine', machine: 'coffee', prompt: 'Use The Coffee Machine' }, { x: 30, y: 11, w: 2, h: 1, type: 'machine', machine: 'microwave', prompt: 'Use The Microwave' })
  map.put('vending', 32, 11, 1, 1, { spot: { type: 'machine', machine: 'vending', prompt: 'Use The Vending Machine' } })
  map.put('cooler', 28, 11, 1, 1, { spot: { type: 'machine', machine: 'water', prompt: 'Get Water' } })
  // Game zones, one in each corner
  const corners = [[19, 15], [29, 15], [19, 22], [29, 22]]
  corners.forEach(([x, y], i) => {
    const game = games[i]
    if (game) {
      map.put('rug', x - 1, y, 4, 4, { flat: true, accent: game.accent })
      station(map, game, x - 1, y)
    } else map.put('pingpong', x - 1, y, 4, 2)
  })
  for (const [x, y] of [[24, 14], [24, 18], [24, 22]]) {
    map.put('table', x, y, 2, 2, { v: y })
    for (const [i, j] of [[-1, 0], [2, 1]]) map.put('stool', x + i, y + j, 1, 1, { flat: true })
  }
  map.put('sofa', 22, 26, 3, 1); map.put('sofa', 25, 26, 3, 1)
  for (const x of [17, 32]) { map.put('plant', x, 19); map.put('plant', x, 27) }
  return map
}
function ground() {
  const map = blank(24)
  map.fill(1, 2, 48, 21, 'm')
  map.fill(23, 2, 4, 21, 'r')
  map.fill(24, 23, 2, 1, 'r')
  core(map, 0)
  map.hang('exit', 24, 23)
  for (const x of [24, 25]) map.triggers.push({ x, y: 23, type: 'exit' })
  // Reception
  map.put('reception', 17, 12, 5, 1, { spot: { type: 'help', prompt: 'Ask Reception' } })
  map.put('npc', 19, 11, 1, 1, { look: 'reception' })
  map.label('RECEPTION', 19.5, 9.6, '#ffffff')
  map.put('plant', 16, 12)
  map.put('plant', 20, 2); map.put('plant', 29, 2)
  // Cafe
  map.fill(1, 2, 14, 21, 'p')
  map.hang('menu', 3); map.hang('menu', 7); map.hang('window', 11)
  map.put('fridge', 1, 2, 1, 1, { spot: { type: 'machine', machine: 'fridge', prompt: 'Open The Fridge' } }); map.put('counter', 2, 2, 3, 1, { v: 'coffee' }); map.spots.push({ x: 2, y: 2, w: 1, h: 1, type: 'machine', machine: 'coffee', prompt: 'Use The Coffee Machine' }, { x: 3, y: 2, w: 2, h: 1, type: 'machine', machine: 'microwave', prompt: 'Use The Microwave' }); map.put('counter', 5, 2, 3, 1, { v: 'sink' }); map.put('shelf', 9, 2, 2); map.put('vending', 13, 2, 1, 1, { spot: { type: 'machine', machine: 'vending', prompt: 'Use The Vending Machine' } }); map.put('cooler', 12, 2, 1, 1, { spot: { type: 'machine', machine: 'water', prompt: 'Get Water' } })
  map.put('cafe', 1, 5, 11, 1, { spot: { type: 'cafe', prompt: 'Order Food' } })
  map.put('npc', 4, 4, 1, 1, { look: 'barista' }); map.put('npc', 8, 4, 1, 1, { look: 'cook' })
  map.label('CAFE', 6.5, 5.95, '#ffe07a')
  for (const [x, y] of [[3, 9], [9, 9], [3, 14], [9, 14], [3, 19], [9, 19]]) {
    map.put('table', x, y, 2, 2, { v: x + y })
    for (const [i, j] of [[-1, 0], [2, 1]]) map.put('stool', x + i, y + j, 1, 1, { flat: true })
  }
  for (const y of [8, 13, 17, 21]) map.put('planter', 15, y)
  // Leaderboard, across from reception
  map.put('scoreboard', 28, 12, 4, 1, { spot: { type: 'board', prompt: 'See The Leaderboard' } })
  map.label('LEADERBOARD', 30, 9.4, '#ffe07a')
  map.put('plant', 33, 12)
  // Uniform shop
  map.fill(40, 2, 9, 6, 'g')
  map.fill(39, 0, 1, 8, '#')
  map.fill(39, 5, 1, 3, 'g')
  map.hang('mirror', 41); map.hang('poster', 43, 1, { v: 3 }); map.hang('window', 45)
  map.put('till', 42, 4, 4, 1, { spot: { type: 'shop', prompt: 'Browse The Uniform Shop' } })
  map.put('npc', 43, 3, 1, 1, { look: 'tailor' })
  for (const x of [41, 45]) map.put('clothes', x, 6, 3, 1, { v: x, spot: { type: 'shop', prompt: 'Browse The Uniform Shop' } })
  map.put('mannequin', 40, 2); map.put('mannequin', 48, 3)
  map.label('UNIFORM SHOP', 44, 4.95, '#f6a3e2')
  // 7E Mini Mart
  map.fill(34, 8, 15, 2, '#'); map.fill(34, 10, 1, 13, '#')
  map.fill(35, 10, 14, 13, 'v'); map.fill(34, 17, 1, 3, 'v')
  const mart = prompt => ({ spot: { type: 'machine', machine: 'mart', prompt } })
  map.hang('mart', 38, 9)
  for (const x of [36, 39, 42]) map.put('chiller', x, 10, 3, 2, { v: x, ...mart('Grab A Cold Drink') })
  map.put('coffeebar', 45, 10, 3, 2, mart('Get A 7E Coffee'))
  for (const [x, y] of [[37, 14], [42, 14], [37, 17], [42, 17]]) map.put('snacks', x, y, 4, 1, { v: x + y, ...mart('Pick Some Snacks') })
  map.put('martcounter', 41, 21, 5, 1, mart('Shop At 7E Mini Mart'))
  map.put('npc', 43, 20, 1, 1, { look: 'cashier' })
  map.put('icebox', 36, 21, 2, 1, mart('Open The Ice Cream Box'))
  map.label('7E MINI MART', 34.5, 14.6, '#ffb03a')
  // Lounge
  map.put('rug', 28, 16, 6, 4, { flat: true, accent: '#8f7fd6' })
  map.put('sofa', 28, 16, 3, 1); map.put('sofa', 31, 16, 3, 1); map.put('table', 30, 18, 2, 2, { v: 1 })
  map.put('plant', 33, 21)
  map.put('plant', 22, 21); map.put('plant', 27, 21)
  map.hang('window', 17); map.hang('window', 31); map.hang('window', 35); map.hang('poster', 20, 1, { v: 0 })
  return map
}
// Level 3: the card and board games, each at a table of its own.
function lounge([blackjack, monopoly, uno, deal]) {
  const map = blank(25)
  map.theme = 3
  map.fill(6, 2, 38, 22, 'o')
  map.fill(23, 2, 4, 22, 'r')
  core(map, 3)
  // Casino corner
  map.fill(6, 2, 14, 10, 'k')
  map.hang('casino', 9)
  station(map, blackjack, 10, 6)
  map.put('npc', 12, 5, 1, 1, { look: 'dealer' })
  for (const x of [10, 12, 14]) map.put('stool', x, 8, 1, 1, { flat: true })
  for (const y of [4, 8]) map.put('rope', 19, y, 1, 3)
  map.put('chips', 7, 4, 1, 1, { v: 0 }); map.put('chips', 17, 4, 1, 1, { v: 1 }); map.put('plant', 6, 2); map.put('plant', 6, 11)
  // Monopoly city
  map.hang('skyline', 32)
  map.put('rug', 32, 5, 9, 7, { flat: true, accent: monopoly.accent })
  station(map, monopoly, 34, 6)
  for (const [x, y] of [[33, 7], [39, 7], [33, 9], [39, 9]]) map.put('stool', x, y, 1, 1, { flat: true })
  map.put('tower', 31, 3, 1, 1, { v: 0 }); map.put('tower', 41, 3, 1, 1, { v: 1 }); map.put('tower', 43, 6, 1, 1, { v: 2 }); map.put('plant', 43, 11)
  // UNO corner
  map.put('unorug', 8, 15, 10, 8, { flat: true })
  station(map, uno, 11, 17)
  for (const [x, y] of [[10, 18], [15, 18], [12, 20], [13, 20]]) map.put('stool', x, y, 1, 1, { flat: true })
  map.put('plant', 6, 22); map.put('plant', 19, 22)
  // Monopoly Deal office
  map.put('rug', 32, 15, 9, 7, { flat: true, accent: deal.accent })
  station(map, deal, 34, 17)
  for (const [x, y] of [[33, 18], [39, 18], [35, 19], [37, 19]]) map.put('stool', x, y, 1, 1, { flat: true })
  map.put('shelf', 41, 14, 2); map.put('plant', 43, 22); map.put('plant', 30, 22)
  map.put('sofa', 20, 13, 3, 1); map.put('sofa', 27, 13, 3, 1)
  map.hang('window', 17); map.hang('window', 28); map.hang('poster', 20, 1, { v: 2 })
  return map
}
const spotFor = (id, title, accent, art, w, h, top) => ({ id, title, accent, art, w, h, top })
export const cabinets = {
  1: [spotFor('keyboard', 'Keyboard Racing', '#d7ff65', 'racedesk', 4, 1, 22), spotFor('trivia', 'Brain Battle', '#ff83c7', 'quizstage', 4, 1, 28), spotFor('territory', 'Territory Wars', '#ffb479', 'warmap', 4, 2, 8), spotFor('toss', 'Paper Toss', '#79dcff', 'papertoss', 4, 1, 22)],
  2: [spotFor('draw', 'Draw & Betray', '#79dcff', 'easel', 4, 1, 28), spotFor('impostor', 'Office Impostor', '#c4a0ff', 'crisis', 4, 2, 10), spotFor('memory', 'Memory Files', '#7be0b0', 'cabinets', 4, 1, 24)],
  3: [spotFor('blackjack', 'Blackjack', '#d7ff65', 'casinotable', 6, 2, 30), spotFor('monopoly', 'Monopoly', '#ffb479', 'boardtable', 5, 4, 4), spotFor('uno', 'UNO', '#ff83c7', 'unotable', 4, 3, 4), spotFor('deal', 'Monopoly Deal', '#79dcff', 'dealtable', 5, 2, 10)],
}
export const gameFloor = id => Number(Object.keys(cabinets).find(level => cabinets[level].some(game => game.id === id)))
export const floors = [ground(), office(1, cabinets[1]), office(2, cabinets[2]), lounge(cabinets[3])]
export const floorNames = ['Ground Floor', 'Level 1', 'Level 2', 'Level 3']
export const placeNames = ['Lobby, cafe, 7E Mini Mart, uniform shop and leaderboard', 'Labs 1A–1D and quick games', 'Labs 2A–2D, Draw & Betray and Office Impostor', 'Game lounge: Blackjack, UNO, Monopoly and Monopoly Deal']

// Every player has their own desk: fill one seat per lab before starting on the next row.
export function deskFor(index = 0) {
  const labIndex = index % 8
  const level = labIndex < 4 ? 1 : 2
  return { ...deskSeats[level][labIndex % 4][Math.floor(index / 8) % 8], dir: 3, lab: `${level}${'ABCD'[labIndex % 4]}` }
}
export const walkable = (floor, x, y) => {
  const map = floors[floor]
  return y >= 0 && x >= 0 && y < map.h && x < map.w && map.kind[y][x] !== '#' && !map.solid[y][x]
}
export const triggerAt = (floor, x, y) => floors[floor].triggers.find(item => item.x === x && item.y === y)
export const spotAt = (floor, x, y) => floors[floor].spots.find(item => x >= item.x && x < item.x + item.w && y >= item.y && y < item.y + item.h)
