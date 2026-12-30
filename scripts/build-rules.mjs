import { writeFileSync } from 'node:fs'
import { ADMIN_EMAIL, ADMIN_KEY, allItems, CLOSE_HOUR, fridgeIds, menu, OPEN_HOUR, PLAY_MS, PLAY_POINTS, SOLO_DAILY_CAP, SOLO_GAP_MS, SOLO_MAX, UTC_OFFSET_HOURS, wardrobe, WELCOME_POINTS } from '../src/data/catalog.js'
import { games } from '../src/systems/games.js'

// Rebuild database.rules.json with: node scripts/build-rules.mjs
const signedIn = 'auth != null'
const uid = 'auth.uid'
const admin = `(auth != null && auth.token.email === '${ADMIN_EMAIL}')`
const me = `root.child('players').child(auth.uid)`
const auth = `auth != null && ${me}.exists()` // Deleted players keep a login but lose all access.
const validCode = '$code.matches(/^[A-HJ-NP-Z2-9]{6}$/)'
const room = `root.child('rooms').child($code)`
const oldRoom = room
const member = `${room}.child('members').child(${uid}).exists()`
const host = `${room}.child('host').val() === ${uid}`
const active = `${room}.child('active')`
const match = `${room}.child('matches').child($id)`
const game = `${match}.child('game')`
const only = (fields, children) => ({ '.validate': `newData.hasChildren(${JSON.stringify(fields).replaceAll('"', "'")})`, ...children, '$other': { '.validate': false } })
const val = condition => ({ '.validate': condition })
const typed = (field, condition) => val(`newData.is${field}()${condition ? ` && ${condition}` : ''}`)
const text = max => typed('String', `newData.val().length > 0 && newData.val().length <= ${max}`)
const number = (min, max) => typed('Number', `newData.val() % 1 === 0 && newData.val() >= ${min} && newData.val() <= ${max}`)
const name = text(20)
const boolean = typed('Boolean')
const and = (...expressions) => expressions.map(expression => `(${expression})`).join(' && ')
const or = (...expressions) => expressions.map(expression => `(${expression})`).join(' || ')
const write = (condition, rule) => ({ '.write': condition, ...rule })
const read = (condition, rule = {}) => ({ '.read': condition, ...rule })
const profile = only(['name'], { name })
const memberShape = only(['name','ready'], { name, ready: write(and(auth, member, host, 'newData.val() === false'), boolean) })
memberShape['.validate'] = and(memberShape['.validate'], `(${room}.exists() || ($player === ${uid} && newData.child('ready').val() === false))`, `(!root.child('players').child($player).exists() || newData.child('name').val() === root.child('players').child($player).child('name').val())`)
const type = `${game}.child('type').val()`
const starts = `${game}.child('starts').val()`
const ends = `${game}.child('ends').val()`
const at = "newData.child('at').val()"
const slot = '$slot'
const exists = field => `newData.child('${field}').exists()`
const field = key => `newData.child('${key}').val()`
const during = (from, to) => `${at} >= ${from} && ${at} < ${to}`
const shape = (fieldName, condition) => and(`newData.hasChildren(['at','${fieldName}'])`, condition)
const one = `!data.exists()`
const triviaSlots = [0, 1, 2].map(i => and(`${slot} === 'q${i}'`, during(`${starts} + ${i * 12000}`, `${starts} + ${(i + 1) * 12000}`)))
const claimSlots = Array.from({ length: 16 }, (_, i) => and(`${slot} === 'c${i}'`, during(`${starts} + ${i * 2000}`, `${starts} + ${(i + 1) * 2000}`)))
const action = or(
  and(`${type} === 'keyboard'`, shape('text', or(
    and(`${slot} === 'progress'`, `${field('text')}.length <= ${game}.child('prompt').val().length`, `!data.parent().child('finish').exists()`),
    and(`${slot} === 'finish'`, one, `${field('text')} === ${game}.child('prompt').val()`),
  ))),
  and(`${type} === 'trivia'`, one, shape('choice', or(...triviaSlots))),
  and(`${type} === 'impostor'`, one, or(
    and(`${slot}.matches(/^t[0-2]$/)`, shape('choice', `${at} < ${starts} + 30000`)),
    and(`${slot} === 'vote'`, shape('target', and(`${at} >= ${starts} + 30000`, `${field('target')} !== ${uid}`, `${game}.child('roster').child(${field('target')}).exists()`))),
    and(`${slot}.matches(/^m[0-7]$/)`, shape('text', `${field('text')}.length > 0 && ${field('text')}.length <= 120`)),
  )),
  and(`${type} === 'draw'`, one, or(
    and(`${slot}.matches(/^s([0-9]|[1-3][0-9])$/)`, `${game}.child('drawer').val() === ${uid}`, `newData.hasChildren(['at','color','points'])`),
    and(`${slot}.matches(/^g[0-9]$/)`, `${game}.child('drawer').val() !== ${uid}`, shape('text', `${field('text')}.length > 0 && ${field('text')}.length <= 50`)),
  )),
  and(`${type} === 'territory'`, one, shape('tile', or(`${slot} === 'boost'`, ...claimSlots))),
)
const actionFields = {
  at: val(`newData.isNumber() && newData.val() === now`),
  text: val(`newData.isString() && newData.val().length <= 160 && ($slot.matches(/^(finish|progress|m[0-7]|g[0-9])$/))`),
  choice: val(`newData.isNumber() && newData.val() % 1 === 0 && newData.val() >= 0 && newData.val() <= 3 && $slot.matches(/^[qt][0-2]$/)`),
  target: val(`newData.isString() && $slot === 'vote'`),
  color: val(`newData.isNumber() && newData.val() % 1 === 0 && newData.val() >= 0 && newData.val() <= 4 && $slot.matches(/^s[0-9]{1,2}$/)`),
  points: val(`newData.isString() && newData.val().length <= 360 && newData.val().matches(/^([0-9]{1,3}|1000),([0-9]{1,3}|1000)(,([0-9]{1,3}|1000),([0-9]{1,3}|1000))*$/) && $slot.matches(/^s[0-9]{1,2}$/)`),
  tile: val(`newData.isNumber() && newData.val() % 1 === 0 && newData.val() >= 0 && newData.val() <= 48 && $slot.matches(/^(c[0-9]{1,2}|boost)$/)`),
  '$other': val(false),
}
const tables = Object.keys(games).filter(id => games[id].turns).join('|') // Turn-based games, which use a list of moves.
const limits = Object.entries(games).map(([id, { minimum, maximum = 8 }]) => `(newData.parent().child('type').val() === '${id}' && newData.val() >= ${minimum} && newData.val() <= ${maximum})`).join(' || ')
const gameShape = only(['type','roster','count','starts','ends'], {
  type: val(`newData.isString() && newData.val() === ${room}.child('game').val()`),
  starts: val('newData.isNumber() && newData.val() >= now + 1000 && newData.val() <= now + 10000'),
  ends: val(or(...Object.entries(games).map(([mode, { duration }]) => and(
    `newData.parent().child('type').val() === '${mode}'`,
    `newData.val() === newData.parent().child('starts').val() + ${duration}`,
  )))),
  count: val(`newData.isNumber() && newData.val() % 1 === 0 && (${limits})`),
  roster: { '$player': { ...profile, '.validate': and(
    profile['.validate'], `${room}.child('members').child($player).exists()`, `${room}.child('presence').child($player).exists()`,
    or(`$player === ${uid}`, `${room}.child('members').child($player).child('ready').val() === true`),
    `newData.child('name').val() === ${room}.child('members').child($player).child('name').val()`,
  ) } },
  prompt: text(160),
  seed: number(0, 2 ** 31),
  drawer: val(`newData.isString() && newData.parent().child('roster').child(newData.val()).exists()`),
  ...Object.fromEntries([0,1,2].flatMap(i => [[`q${i}`, text(160)], [`a${i}`, number(0,3)], ...[0,1,2,3].map(j => [`o${i}${j}`, text(100)])])),
})
gameShape['.validate'] = and(gameShape['.validate'],
  `(${field('type')} !== 'keyboard' || ${exists('prompt')})`,
  `(!${field('type')}.matches(/^(${tables})$/) || ${exists('seed')})`,
  `(${field('type')} !== 'draw' || ${exists('drawer')})`,
  `(${field('type')} !== 'trivia' || newData.hasChildren(['q0','q1','q2','a0','a1','a2','o00','o01','o02','o03','o10','o11','o12','o13','o20','o21','o22','o23']))`)
const resultShape = only(['points','winner','at'], {
  points: { '$player': val(and(number(0, 200)['.validate'], `${game}.child('roster').child($player).exists()`)) },
  winner: val(`newData.isString() && (newData.val() === '' || ${game}.child('roster').child(newData.val()).exists())`),
  at: val('newData.val() === now'),
  reveal: val(`newData.isString() && newData.val() === ${room}.child('secrets').child($id).child('reveal').val()`),
})
const afterRound = or(`now >= ${ends}`, and(`${type} === 'keyboard'`, `now >= ${starts} + 4000`, `newData.parent().child('actions').child(newData.child('winner').val()).child('finish').exists()`),
  and(`${type}.matches(/^(${tables})$/)`, `now >= ${starts} + 10000`, `${match}.child('moves').exists()`))
const statsRoom = `root.child('rooms').child(${field('room')})`
const statsMatch = `${statsRoom}.child('matches').child(${field('last')})`
const points = `${statsMatch}.child('result').child('points').child($player).val()`
const won = `(${statsMatch}.child('result').child('winner').val() === $player ? 1 : 0)`
const prev = key => `(data.exists() ? data.child('${key}').val() : 0)`
const statsShape = only(['name','last','room','at','day','total','played','wins','streak','best','daily'], {
  name, last: text(24), room: text(6), at: typed('Number'), day: val(`newData.isString() && newData.val().matches(/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/)`),
  ...Object.fromEntries(['total','played','wins','streak','best','daily'].map(key => [key, number(0, 1_000_000_000)])),
})
statsShape['.validate'] = and(statsShape['.validate'], or(admin, and(
  `${field('last')}.matches(/^[-_A-Za-z0-9]{20}$/) && ${field('room')}.matches(/^[A-HJ-NP-Z2-9]{6}$/)`,
  `${statsMatch}.child('result').child('points').child($player).exists()`,
  `${field('at')} === ${statsMatch}.child('result').child('at').val()`,
  `!data.exists() || ${field('at')} > data.child('at').val()`,
  `${field('name')} === ${statsMatch}.child('game').child('roster').child($player).child('name').val()`,
  `${field('total')} === ${prev('total')} + ${points}`,
  `${field('played')} === ${prev('played')} + 1`,
  `${field('wins')} === ${prev('wins')} + ${won}`,
  `${field('streak')} === (${won} === 1 ? ${prev('streak')} + 1 : 0)`,
  `${field('best')} === (${field('streak')} > ${prev('best')} ? ${field('streak')} : ${prev('best')})`,
  `${field('daily')} === (data.child('day').val() === ${field('day')} ? ${prev('daily')} : 0) + ${points}`)))

// The building: opening hours, characters, accounts and the shop.
const hour = 3_600_000
const root = place => `root.child('${place}')`
const setting = (key, fallback) => `(${root('config')}.child('${key}').isNumber() ? ${root('config')}.child('${key}').val() : ${fallback})`
const clock = `((now + ${UTC_OFFSET_HOURS * hour}) % ${24 * hour})`
const opening = `${setting('openHour', OPEN_HOUR)} * ${hour}`
const closing = `${setting('closeHour', CLOSE_HOUR)} * ${hour}`
const officeOpen = `(${clock} >= ${opening} && ${clock} < ${closing})`
// Anyone's game may clear a character that is idle or offline outside working hours, or left over from an earlier day.
const stale = `(data.child('status').val() === 2 && ((!${officeOpen} && (data.child('live').val() === false || ${root('players')}.child($uid).child('key').val() !== '${ADMIN_KEY}')) || (data.child('live').val() === false && data.child('left').val() < now - ${clock} + ${opening})))`
const self = `(auth != null && $uid === auth.uid)`
const player = `(${self} && ${root('players')}.child($uid).exists())`
const num = (node, key) => `(${node}.child('${key}').isNumber() ? ${node}.child('${key}').val() : 0)`
const oneOf = ids => `newData.isString() && newData.val().matches(/^(${ids.join('|')})$/)`
const priceOf = (id, table) => Object.entries(table).filter(([, { price }]) => price).reduceRight((rest, [key, { price }]) => `(${id} === '${key}' ? ${price} : ${rest})`, '0')
const wallet = `${root('wallets')}.child($uid)`
const up = (levels, place) => `newData${'.parent()'.repeat(levels)}.child('${place}')`
const pays = (levels, last, price) => and(`${up(levels, 'wallets')}.child($uid).child('last').val() === ${last}`,
  or(admin, `${up(levels, 'wallets')}.child($uid).child('spent').val() === ${num(wallet, 'spent')} + ${price}`))
const wearable = slot => {
  const items = Object.entries(wardrobe[slot].items)
  const free = items.filter(([, { price, adminOnly }]) => !price && !adminOnly).map(([id]) => id)
  return val(and(oneOf(items.map(([id]) => id)), or(admin, `newData.val().matches(/^(${free.join('|')})$/)`, `${wallet}.child('owned').child(newData.val()).exists()`)))
}
const today = `((now + ${UTC_OFFSET_HOURS * hour} - ${clock}) / ${24 * hour})`
const soloGain = `(newData.child('total').val() - ${num('data', 'total')})`
const gameIds = Object.keys(games).join('|')

// Hourly reward: one claim per hour, counted exactly. The first claim is allowed at any time.
const playShape = only(['hours', 'at'], { hours: number(0, 1_000_000), at: typed('Number') })
playShape['.validate'] = and(playShape['.validate'],
  `newData.child('hours').val() === (data.child('hours').isNumber() ? data.child('hours').val() : 0) + 1`,
  `newData.child('at').val() === now`,
  `newData.child('at').val() >= (data.exists() ? data.child('at').val() : 0) + ${PLAY_MS}`)
const building = {
  config: read('true', write(admin, only(['openHour', 'closeHour'], { openHour: number(0, 23), closeHour: val(and(number(1, 24)['.validate'], `newData.val() > newData.parent().child('openHour').val()`)) }))),
  names: read(admin, {
    // One name can be looked up before signing in; the list can't be read.
    '$key': read('true', write(or(admin, and(signedIn, '!data.exists()', `$key !== '${ADMIN_KEY}'`, `!${me}.exists()`,
      `newData.child('uid').val() === auth.uid`, `${up(2, 'players')}.child(auth.uid).child('key').val() === $key`)),
    only(['uid', 'login'], { uid: text(128), login: text(40) }))),
  }),
  players: read(signedIn, {
    '$uid': write(or(admin, and(self, '!data.exists()', 'newData.exists()', `${up(2, 'names')}.child(newData.child('key').val()).child('uid').val() === auth.uid`)), {
      ...only(['name', 'key', 'joined', 'desk', 'look'], {
        name: val(`newData.isString() && newData.val().matches(/^[A-Za-z0-9][A-Za-z0-9 _-]{1,15}$/)`),
        key: val(`newData.isString() && newData.val() === newData.parent().child('name').val().toLowerCase().replace(' ', '_')`),
        joined: val(and('newData.isNumber()', or(admin, 'newData.val() === now'))),
        desk: number(0, 9999),
        look: write(player, only(Object.keys(wardrobe), Object.fromEntries(Object.keys(wardrobe).map(slot => [slot, wearable(slot)])))),
        food: { '$slot': write(and(player, `$slot.matches(/^s[0-4]$/)`, 'newData.exists()'), only(['id', 'at'], {
          id: val(and(oneOf(Object.keys(menu)), or(admin, and(pays(5, `'food'`, priceOf('newData.val()', menu)), or(`!newData.val().matches(/^(${fridgeIds.join('|')})$/)`, `${root('fridge')}.child('current').child('items').child(newData.val()).exists() && ${root('fridge')}.child('current').child('day').val() === ${today}`))))),
          at: val(and('newData.isNumber()', or(admin, 'newData.val() === now'))),
        })) },
      }),
    }),
  }),
  wallets: read(admin, {
    '$uid': read(self, write(admin, {
      bonus: number(-1_000_000_000, 1_000_000_000),
      spent: write(player, val(and(number(0, 1_000_000_000)['.validate'], or(admin, and(`newData.val() >= ${num('data.parent()', 'spent')}`,
        `${WELCOME_POINTS} + ${num(`${root('stats')}.child($uid)`, 'total')} + ${num(wallet, 'bonus')} + ${num(`${wallet}.child('solo')`, 'total')} + ${PLAY_POINTS} * ${num(`${wallet}.child('play')`, 'hours')} - newData.val() >= 0`))))),
      last: write(player, text(12)),
      // One new item per write, and it must be paid for in that same write.
      owned: { '$item': write(and(player, '!data.exists()', 'newData.exists()'), val(and('newData.val() === true', `$item.matches(/^(${Object.keys(allItems).filter(id => !allItems[id].adminOnly).join('|')})$/)`,
        or(admin, and(`newData.parent().parent().child('last').val() === $item`, `newData.parent().parent().child('spent').val() === ${num(wallet, 'spent')} + ${priceOf('$item', allItems)}`))))) },
      solo: write(player, only(['total', 'today', 'day', 'at'], {
        total: number(0, 1_000_000_000), today: number(0, 1_000_000_000), day: number(0, 1_000_000), at: typed('Number'),
      })),
      mustChange: write(and(player, '!newData.exists()'), typed('Boolean')),
      play: write(player, playShape),
      '$other': val(false),
    })),
  }),
  world: read(auth, {
    '$uid': write(or(admin, player,
      and(auth, 'data.exists()', '!newData.exists()', stale)),
    only(['floor', 'x', 'y', 'dir', 'status', 'live', 'in', 'sid'], {
      floor: number(0, 2), x: number(0, 60), y: number(0, 40), dir: number(0, 3), status: number(0, 2), live: typed('Boolean'),
      in: val('newData.isNumber() && (newData.val() === data.val() || newData.val() === now)'), left: val('newData.val() === now'), sid: text(24),
    })),
  }),
  cabinets: read(auth, {
    '$game': write(and(auth, `$game.matches(/^(${gameIds})$/)`, 'newData.exists()',
      `${root('rooms')}.child(newData.child('code').val()).child('members').child(auth.uid).exists()`, `${root('rooms')}.child(newData.child('code').val()).child('game').val() === $game`),
    only(['code', 'at'], { code: text(6), at: val('newData.val() === now') })),
  }),
}
building.wallets.$uid.solo['.validate'] = and(building.wallets.$uid.solo['.validate'], or(admin, and(
  `newData.child('at').val() === now`, `!data.exists() || data.child('at').val() + ${SOLO_GAP_MS} <= now`,
  `${soloGain} > 0 && ${soloGain} <= ${SOLO_MAX}`, `newData.child('day').val() === ${today}`,
  `newData.child('today').val() === (data.child('day').val() === ${today} ? ${num('data', 'today')} : 0) + ${soloGain}`, `newData.child('today').val() <= ${SOLO_DAILY_CAP}`)))

// Chat: anyone signed in can read and post. Each message is checked against the sender's own player name.
building.chat = read(auth, {
  // Only the admin can clear the whole chat.
  '.write': admin,
  '$message': {
    '.write': or(and(auth, '!data.exists()', 'newData.exists()'), admin),
    '.validate': `newData.hasChildren(['uid', 'name', 'text', 'at'])`,
    uid: val(`newData.val() === ${uid}`),
    name: val(`newData.isString() && newData.val() === ${root('players')}.child(${uid}).child('name').val()`),
    text: text(140),
    at: val('newData.val() === now'),
    act: val('newData.isBoolean() && newData.val() === true'),
    '$other': val(false),
  },
})
// Today's free fridge snacks. The first write of each day wins; eating one of them is checked against this.
building.fridge = read('true', {
  current: {
    '.write': and(auth, `(!data.exists() || data.child('day').val() !== ${today})`),
    '.validate': and(`newData.hasChildren(['day','items'])`, `newData.child('day').val() === ${today}`),
    day: val('newData.isNumber()'),
    items: { '$item': val(and(`$item.matches(/^(${fridgeIds.join('|')})$/)`, 'newData.val() === true')) },
    '$other': val(false),
  },
})
const rules = {
  ...building,
  rooms: {
    '$code': {
      '.write': and(auth, validCode, '!data.exists()', 'newData.exists()', `${field('host')} === ${uid}`,
        `newData.child('members').child(${uid}).exists()`, `!${exists('presence')} && !${exists('active')} && !${exists('matches')} && !${exists('scores')} && !${exists('secrets')}`),
      '.validate': `newData.hasChildren(['created','host','game','members'])`,
      game: read(and(auth, member), val(`newData.isString() && newData.val().matches(/^(${gameIds})$/)`)),
      created: val('newData.isNumber() && newData.val() >= now - 30000 && newData.val() <= now + 5000'),
      host: read(and(auth, member), write(and(auth, member, 'newData.isString()', `${room}.child('members').child(newData.val()).exists()`,
        or(and(`data.val() === ${uid}`, `${room}.child('presence').child(newData.val()).exists()`),
          and(`!${room}.child('presence').child(data.val()).exists()`, `newData.val() === ${uid}`, `${room}.child('presence').child(${uid}).exists()`))), typed('String'))),
      members: read(and(auth, member), {
        '$player': read(and(auth, `$player === ${uid}`), write(and(auth, validCode, `$player === ${uid}`, `${oldRoom}.exists()`,
          or(and('!data.exists()', 'newData.exists()', `!${active}.exists()`, `newData.child('ready').val() === false`),
            and('data.exists()', 'newData.exists()'),
            and('data.exists()', '!newData.exists()', `!${active}.exists()`, `!(${host})`))), memberShape)),
      }),
      presence: read(and(auth, member), {
        '$player': {
          '$connection': write(and(auth, `$player === ${uid}`, or(member, '!newData.exists()')), val('newData.val() === true')),
        },
      }),
      active: read(and(auth, member), write(and(auth, member, host,
        or(and('!data.exists()', 'newData.exists()', `newData.parent().child('matches').child(${field('id')}).child('game').child('ends').val() === ${field('ends')}`,
          `!${room}.child('matches').child(${field('id')}).exists()`),
        and('data.exists()', '!newData.exists()', `${room}.child('matches').child(data.child('id').val()).child('result').exists()`))),
      only(['id','ends'], { id: val(`newData.isString() && newData.val().matches(/^[-_A-Za-z0-9]{20}$/)`), ends: typed('Number') }))),
      matches: {
        '$id': {
          game: read(and(auth, member), write(and(auth, member, host, '!data.exists()', 'newData.exists()', `!${active}.exists()`,
            `newData.parent().parent().parent().child('active').child('id').val() === $id`), gameShape)),
          actions: read(and(auth, member), {
            '$player': {
              '$slot': write(and(auth, `$player === ${uid}`, `${active}.child('id').val() === $id`, `${game}.child('roster').child(${uid}).exists()`,
                `!${match}.child('result').exists()`, 'newData.exists()', `${at} === now`, during(starts, ends), action), actionFields),
            },
          }),
          // Turn-based games: numbered moves, each written once and only after the one before it.
          moves: read(and(auth, member), {
            '$move': write(and(auth, `${active}.child('id').val() === $id`, `${type}.matches(/^(${tables})$/)`, `${game}.child('roster').child(${uid}).exists()`,
              `!${match}.child('result').exists()`, '!data.exists()', 'newData.exists()', during(starts, ends), `$move === 'm' + (1000 + ${field('n')})`,
              or(`${field('n')} === 0`, `data.parent().child('m' + (999 + ${field('n')})).exists()`)),
            only(['by', 'n', 'text', 'at'], { by: val(`newData.val() === ${uid}`), n: number(0, 8999), text: text(200), at: val('newData.val() === now') })),
          }),
          result: read(and(auth, member), write(and(auth, member, host, '!data.exists()', 'newData.exists()', `${active}.child('id').val() === $id`, afterRound), resultShape)),
          '$other': val(false),
        },
      },
      secrets: {
        '$id': write(and(auth, member, host, '!data.exists()', 'newData.exists()', `!${active}.exists()`,
          `newData.parent().parent().child('active').child('id').val() === $id`), {
          reveal: read(and(auth, member, `now >= ${ends}`, `${game}.exists()`), text(128)),
          '$player': read(and(auth, `$player === ${uid}`, member), val(and(text(128)['.validate'],
            `newData.parent().parent().parent().child('matches').child($id).child('game').child('roster').child($player).exists()`))),
        }),
      },
      scores: read(and(auth, member), {
        '$player': write(and(auth, member, host, 'newData.exists()', `${active}.exists()`,
          `!${room}.child('matches').child(${active}.child('id').val()).child('result').exists()`,
          `newData.parent().parent().child('matches').child(${active}.child('id').val()).child('result').child('points').child($player).exists()`,
          `newData.val() === (data.exists() ? data.val() : 0) + newData.parent().parent().child('matches').child(${active}.child('id').val()).child('result').child('points').child($player).val()`), number(0, 1_000_000_000)),
      }),
      '$other': val(false),
    },
  },
  stats: read(auth, {
    '$player': write(or(admin, and(auth, `$player === ${uid}`, 'newData.exists()')), statsShape),
  }),
  '$other': val(false),
}
writeFileSync(new URL('../database.rules.json', import.meta.url), `${JSON.stringify({ rules }, null, 2)}\n`)
