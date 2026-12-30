import { adminDetail, adminRows, adminScreen, authScreen, boardScreen, cafeScreen, chatLines, chatScreen, confetti, exitScreen, helpScreen, homeScreen, liftScreen, lobby, matchStage, peopleScreen, playScreen, resultsScreen, settingsScreen, soloMatchResult, soloResult, wardrobeScreen } from './components/screens.js'
import { building } from './components/building.js'
import { ADMIN_EMAIL, allItems, defaultLook, FRIDGE_PICKS, fridgeIds, MAX_STACK, MEAL_MS, menu, PLAY_MS, PLAY_POINTS, verbFor } from './data/catalog.js'
import { accounts } from './firebase/auth.js'
import { configured } from './firebase/config.js'
import { key as newKey, stamp, watch, watchLast, write } from './firebase/database.js'
import { joinRoom, openRoom, roomCodePattern, sitAtCabinet } from './systems/room-manager.js'
import { dismissMatch, startMatch, watchMatch } from './systems/game-manager.js'
import { balance } from './systems/economy.js'
import { games, rank } from './systems/games.js'
import { officeTime, present, shift } from './systems/hours.js'
import { active, fast, icons, pickSlot } from './systems/food.js'
import { buy, changePassword, deletePlayer, eat, ensureAdmin, grant, login, register, resetPassword, soloDay, soloReward, wear } from './systems/players.js'
import { clockIn } from './systems/presence.js'
import { saveScore } from './systems/scoring.js'
import { runSolo, savedSolo } from './systems/solo-match.js'
import * as memory from './solo/memory.js'
import * as toss from './solo/toss.js'
import { $, $$, clock, seconds, shuffled } from './utils/ui.js'
import { isMuted, setMuted, sound, unlockSound } from './utils/sound.js'
import { deskFor, floorNames, gameFloor, landing, spawn } from './world/maps.js'

const IDLE_MS = 120_000
const solos = { toss: { title: 'Paper Toss', ...toss }, memory: { title: 'Memory Files', ...memory } }
const app = $('#app')
app.innerHTML = `<div id="world"></div><div class="shell"><header class="topbar"><button class="brand" data-go="main">OFFICE<span>CHAOS</span></button>
    <div class="chips-bar" hidden><span id="place"></span><span id="clock"></span><span id="cash"></span></div>
    <nav aria-label="Main menu" hidden><button data-go="chat" title="Chat"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h16v12H10l-6 5z"/></svg><span>Chat</span></button><button data-go="people" title="Coworkers"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8" r="4"/><path d="M2 21c0-5 3-7 7-7s7 2 7 7M16 4.5a4 4 0 0 1 0 7M18 14.5c3 .8 4 3 4 6.5"/></svg><span>Coworkers</span></button><button data-go="settings" title="Settings"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="6.5"/><circle cx="12" cy="12" r="2"/><path d="M12 2v3.5M12 18.5V22M2 12h3.5M18.5 12H22M5 5l2.5 2.5M16.5 16.5 19 19M19 5l-2.5 2.5M7.5 16.5 5 19"/></svg><span>Settings</span></button><button data-go="admin" title="Admin" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z"/></svg><span>Admin</span></button></nav></header>
  <main id="screen" tabindex="-1"></main><button id="closer" data-action="close" aria-label="Close">✕</button></div>
  <button id="prompt" data-action="use" hidden></button><p id="connection" role="status"></p>
  <div id="pad" aria-hidden="true"><button data-dir="3">▲</button><button data-dir="1">◀</button><button data-dir="2">▶</button><button data-dir="0">▼</button></div><button id="use" data-action="use" aria-hidden="true">A</button>
  <div class="toasts" aria-live="polite" aria-atomic="false"></div>`

const screen = $('#screen')
const invite = (new URL(location.href).searchParams.get('room') || '').toUpperCase()
let waitingRoom = roomCodePattern.test(invite) ? invite : ''
let page = 'loading', authMode = 'login', connected = false, offset = 0, busy = false
let user, uid, admin = false, players = {}, world = {}, wallet = null, stats = null, config = null, wallets = null, loaded = new Set(), stops = []
let session, view, entering = false, soloGame, playing, spot, lastInput = Date.now(), slot = 'shirt', shop = 'cafe', daily = true
let room, code, match, matchId, mounted, rendered, finalizing = false, retryAt = 0, claiming = false, seenPresence
let recentResult, liveMatch, savedResult, recording = false, pendingScore, scoreRetry = 0
let picked, armed, armTimer, query = '', lastHours
const swept = new Set()
const now = () => Date.now() + offset
const hours = () => shift(now(), config)
const me = () => players[uid]
const cash = () => admin ? Infinity : balance(wallet, stats?.[uid])
const inside = () => Object.fromEntries(Object.entries(world).filter(([id, record]) => present(record, players[id], now(), config)))
let onlineMs = 0, lastPlayTick = 0, currentStatus = 0 // Online or gaming time counted toward the next hourly reward, and your status from chrome().
let fridge // Today's free snacks: { day, items: { fr1: true, ... } }, shared by everyone
const overlays = ['people', 'wardrobe', 'board', 'settings', 'admin', 'help', 'lift', 'exit', 'cafe', 'chat', 'play', 'solo', 'room']

function notice(text, kind = '') {
  const element = document.createElement('p')
  element.className = `toast ${kind}`
  element.textContent = text
  $('.toasts').append(element)
  setTimeout(() => element.remove(), 4500)
}
function report(error) {
  console.warn(error)
  const message = error?.message || 'Something went wrong. Try again.'
  notice(/permission.denied/i.test(`${error?.code} ${message}`) ? 'That was not accepted. Check your points, the time or the connection, then try again.' : message, 'error')
}

// ---------- Screens ----------
function markup(content, token) {
  rendered = token
  screen.innerHTML = content
  $('[data-building]', screen)?.append(building(hours().open))
}
function chrome() {
  const office = Boolean(session), panel = office && overlays.includes(page)
  document.body.classList.toggle('office', office)
  document.body.classList.toggle('panel-open', panel)
  $('#closer').hidden = !panel || page === 'room' || page === 'exit' || Boolean(soloGame?.match)
  $('.topbar nav').hidden = !me()
  $('.chips-bar').hidden = !me()
  $('[data-go="admin"]').hidden = !admin
  $$('.topbar nav button').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.go === page)))
  view?.freeze(!office || panel || entering)
  const status = !session || !connected ? 0 : page === 'room' || page === 'solo' ? 1 : Date.now() - lastInput > IDLE_MS ? 2 : 0
  currentStatus = status
  session?.status(status)
}
function info() {
  if (!me()) return
  const set = (id, text) => { const element = $(id); if (element.textContent !== text) element.textContent = text }
  set('#clock', officeTime(now()))
  set('#cash', `${admin ? '∞' : cash().toLocaleString('en')} pts`)
  set('#place', session ? floorNames[view.me.floor] : 'At Home')
  $('#connection').textContent = connected ? '' : 'Reconnecting…'
}
function show(next) {
  if (next === 'chat') startChat()
  if (page === 'solo' && next !== 'solo') { soloGame?.stop?.(); soloGame = undefined }
  page = next
  rendered = undefined
  picked = next === 'admin' ? picked : undefined
  armed = undefined
  render()
  chrome()
  if (overlays.includes(next) || !session) screen.focus({ preventScroll: true })
  screen.scrollTop = 0
}
const back = () => show(session ? 'office' : user ? 'home' : 'auth')
function render() {
  const today = hours()
  if (page === 'loading') { if (rendered !== page) markup('<p class="loading">Opening the office…</p>', page) }
  else if (page === 'auth') { const token = `auth:${authMode}:${today.open}`; if (rendered !== token) markup(authScreen(authMode, { demo: !configured, hours: today }), token) }
  else if (page === 'home') {
    const count = Object.values(inside()).length, token = `home:${JSON.stringify([today.open, count, me().look, wallet?.mustChange, entering, waitingRoom, today.openHour, today.closeHour])}`
    if (rendered !== token) markup(homeScreen(me(), { hours: today, inside: count, mustChange: wallet?.mustChange, waiting: waitingRoom }), token)
    if (entering) $('[data-action="enter"]', screen).disabled = true
  } else if (page === 'office') { if (rendered !== page) markup('', page) }
  else if (page === 'lift') { if (rendered !== page) markup(liftScreen(view.me.floor), page) }
  else if (page === 'play') { if (rendered !== page) markup(playScreen(playing, savedSolo(uid, playing)), page) }
  else if (page === 'exit') { if (rendered !== page) markup(exitScreen(), page) }
  else if (page === 'help') { if (rendered !== page) markup(helpScreen(today, deskFor(me().desk)), page) }
  else if (page === 'settings') { const token = `settings:${wallet?.mustChange}`; if (rendered !== token) markup(settingsScreen(isMuted(), wallet?.mustChange), token) }
  else if (page === 'chat') { if (rendered !== 'chat') markup(chatScreen(admin), 'chat'); renderChat() }
  else if (page === 'cafe') keepFocus(cafeScreen(cash(), me(), now(), admin, shop, active(me(), now()).length, fridgeStock(now())))
  else if (page === 'wardrobe') keepFocus(wardrobeScreen(me(), { ...defaultLook, ...me().look }, slot, wallet, cash(), admin))
  else if (page === 'people') keepFocus(peopleScreen(players, inside(), uid))
  else if (page === 'board') keepFocus(boardScreen(daily, stats, uid, players))
  else if (page === 'admin') renderAdmin(today)
  else if (page === 'room') renderRoom()
}
function keepFocus(html) {
  if (rendered === html) return
  const { action, value } = document.activeElement?.dataset || {}
  const top = screen.scrollTop
  markup(html, html)
  screen.scrollTop = top
  if (action) $(`[data-action="${action}"][data-value="${value}"], [data-value="${value}"]`, screen)?.focus({ preventScroll: true })
}
function fill(element, html) { if (element && element.dataset.html !== html) { element.dataset.html = html; element.innerHTML = html } }
function renderAdmin(today) {
  if (rendered !== 'admin') { markup(adminScreen(today), 'admin'); $('#search').value = query }
  const records = inside(), balances = Object.fromEntries(Object.keys(players).map(id => [id, balance(wallets?.[id], stats?.[id])]))
  const live = Object.values(records)
  fill($('[data-totals]'), `<span><b>${Object.keys(players).length}</b> players</span><span><b>${live.filter(record => record.live).length}</b> online</span><span><b>${live.filter(record => record.live && record.status === 1).length}</b> gaming</span>`)
  fill($('[data-rows]'), adminRows({ players, records, balances, stats, query, selected: picked }))
  const detail = $('[data-detail]'), html = adminDetail(players[picked], records[picked], balances[picked], armed)
  if (detail.dataset.html !== html) { const typed = $('input', detail)?.value; fill(detail, html); if (typed && $('input', detail)) $('input', detail).value = typed }
}
function renderRoom() {
  const current = room?.state
  if (!current?.loaded || !current.members[uid]) { if (rendered !== 'connecting') markup('<section class="panel narrow"><h1>Taking a seat…</h1><button class="button quiet" data-action="leave">Leave Table</button></section>', 'connecting'); return }
  if (!current.active) {
    const token = `lobby:${current.host}`, floor = floorNames[gameFloor(current.game)]
    const html = lobby(current, uid, players, floor)
    if (rendered !== token) return markup(html, token)
    const template = document.createElement('template')
    template.innerHTML = html
    fill($('[data-live]', screen), $('[data-live]', template.content).innerHTML)
    for (const action of ['ready', 'start']) {
      const button = $(`[data-action="${action}"]`, screen), next = $(`[data-action="${action}"]`, template.content)
      if (button && next) { button.disabled = next.disabled; if (button.textContent !== next.textContent) button.textContent = next.textContent }
    }
    return
  }
  const data = match?.state
  if (!data?.loaded || !data.game) { if (rendered !== 'sync') markup('<section class="panel narrow"><h1>Starting the machine…</h1><button class="button quiet" data-action="leave">Leave Table</button></section>', 'sync'); return }
  if (data.result) {
    const token = `result:${matchId}:${current.host}`
    if (rendered !== token) { markup(resultsScreen(data.game, data.result, rank(data.game, data.actions, data.result.points), uid, current.host, players), token); screen.focus() }
    if (recentResult !== matchId) { recentResult = matchId; if (data.result.winner) { confetti(); sound('win') } }
    return
  }
  const token = `playing:${matchId}`
  if (rendered === token) return
  markup(matchStage(games[data.game.type].title, 'leave', 'Leave Table'), token)
  const body = $('[data-gamebody]')
  if (data.game.roster[uid]) mounted = games[data.game.type].mount(body, { game: data.game, uid, send: match.send, move: match.move, report, chime: () => sound('join') })
  else { body.innerHTML = '<h2>Match In Progress</h2><p>You can join the next one from the table.</p>'; mounted = undefined }
  screen.focus()
}

// ---------- The building ----------
function pushPeople() {
  if (!view || !session) return
  const time = now(), list = []
  for (const [id, record] of Object.entries(inside())) {
    if (id === uid) continue
    list.push({ uid: id, name: players[id].name, look: players[id].look, icon: icons(players[id], time), color: !record.live ? 'yellow' : ['green', 'red', 'yellow'][record.status], floor: record.floor, x: record.x, y: record.y, dir: record.dir })
  }
  const status = page === 'room' || page === 'solo' ? 'red' : Date.now() - lastInput > IDLE_MS ? 'yellow' : 'green'
  list.push({ uid, name: me().name, look: me().look, icon: icons(me(), time), color: status })
  view.people(list, uid)
  view.fast(fast(me(), time))
}

// Screen edges covered by the bar and, on phones, the pad. The camera keeps the map clear of them.
const touch = matchMedia('(hover:none) and (pointer:coarse),(max-width:650px)')
const insets = () => ({ top: $('.topbar').offsetHeight, bottom: touch.matches ? 184 : 60 })
touch.addEventListener('change', () => view?.fit())
async function enter() {
  if (session || entering) return
  if (!connected) throw new Error('No connection. Try again in a moment.')
  entering = true
  render()
  try {
    const { createWorld } = await import('./world/world.js')
    view ??= createWorld($('#world'), { onStep: (position, urgent) => session?.step(position, urgent), onSpot: showPrompt, onTrigger: trigger, onInteract: interact, insets })
    const record = world[uid], previous = present(record, me(), now(), config) ? record : null
    const start = previous ? { floor: previous.floor, x: previous.x, y: previous.y, dir: previous.dir } : { ...spawn, x: spawn.x + Math.floor(Math.random() * 2), y: spawn.y - Math.floor(Math.random() * 5) }
    lastInput = Date.now()
    session = clockIn(uid, me(), start, { onGone: gone, onError: report })
    show('office')
    pushPeople()
    await view.go(start, true)
    if (!localStorage.getItem('office-welcomed')) { localStorage.setItem('office-welcomed', '1'); show('help') }
    sound('join')
    if (waitingRoom) { const target = waitingRoom; waitingRoom = ''; clearInvite(); await sit(() => joinRoom(target, uid, me())).catch(report) }
  } finally { entering = false; chrome(); render() }
}
// Today's fridge stock: the first visitor of the day picks it, and the database keeps it for everyone.
const fridgeStock = time => fridge?.day === soloDay(time) ? Object.keys(fridge.items || {}) : []
async function stockFridge() {
  const day = soloDay(now())
  if (fridge?.day === day) return
  const items = Object.fromEntries(shuffled(fridgeIds).slice(0, FRIDGE_PICKS).map(id => [id, true]))
  await write('fridge/current', { day, items }).catch(() => {})
}
// The chat keeps the newest 50 messages. Everyone signed in reads the same list.
let messages = [], chatWatch
function startChat() { chatWatch ??= watchLast('chat', 50, value => { messages = Object.values(value || {}).sort((a, b) => a.at - b.at); if (page === 'chat') renderChat() }, () => {}) }
function renderChat() {
  const list = $('[data-chat-list]', screen)
  if (!list) return
  const html = chatLines(messages, uid)
  if (list.dataset.html === html) return
  list.dataset.html = html
  list.innerHTML = html
  list.scrollTop = list.scrollHeight
}
async function sendChat(text) {
  const message = String(text || '').trim()
  if (!message) throw new Error('Type a message first.')
  await write(`chat/${newKey('chat')}`, { uid, name: me().name, text: message, at: stamp() })
}
// Every hour spent online or gaming earns PLAY_POINTS. Idle, working and offline time doesn't count.
// The database checks that claims are at least an hour apart, so a claim that is refused is retried later.
function checkPlay(time) {
  const elapsed = lastPlayTick ? Math.min(time - lastPlayTick, 5_000) : 0
  lastPlayTick = time
  if (session && connected && currentStatus !== 2) onlineMs += elapsed
  if (admin || !session || onlineMs < PLAY_MS) return
  onlineMs -= PLAY_MS
  write(`wallets/${uid}/play`, { hours: (wallet?.play?.hours || 0) + 1, at: stamp() })
    .then(() => notice(`+${PLAY_POINTS} pts for an hour online`))
    .catch(() => { onlineMs += PLAY_MS })
}
function postAct(text) {
  write(`chat/${newKey('chat')}`, { uid, name: me().name, text, at: stamp(), act: true }).catch(() => {})
}
function clearInvite() { const url = new URL(location.href); url.searchParams.delete('room'); history.replaceState(null, '', url) }
function gone(reason) {
  session = undefined
  void closeRoom()
  show(user && me() ? 'home' : 'loading')
  notice(reason === 'elsewhere' ? 'You opened the game somewhere else, so this window went home.' : 'Your character was sent home. You can come back in.')
}
async function goHome(message) {
  const leaving = session
  session = undefined
  await closeRoom()
  show('home')
  if (message) notice(message)
  await leaving?.leave().catch(report)
}
function showPrompt(next) {
  spot = next
  const button = $('#prompt')
  button.hidden = !spot
  if (spot) button.innerHTML = `<kbd>E</kbd> ${spot.prompt}`
  $('#use').classList.toggle('ready', Boolean(spot))
}
function trigger(item) {
  if (item.type === 'exit') return show('exit')
  sound()
  view.go({ floor: item.to, ...landing.stairs, dir: 0 }).then(pushPeople).catch(report)
}
function interact(target) {
  sound()
  if (target.type === 'shop') { slot = 'shirt'; return show('wardrobe') }
  if (target.type === 'cafe' || target.type === 'machine') { shop = target.machine || 'cafe'; if (shop === 'fridge') stockFridge(); return show('cafe') }
  if (['lift', 'help', 'board'].includes(target.type)) return show(target.type)
  if (target.type !== 'game') return
  if (solos[target.game]) return playSolo(target.game)
  if (games[target.game].solo) { playing = target.game; return show('play') }
  sitDown(target.game).catch(report)
}
const sitDown = game => sit(() => sitAtCabinet(game, uid, me(), now()))
async function earn(points) {
  try { return points && connected ? await soloReward(uid, points, wallet, admin, now()) : 0 } catch (error) { report(error); return 0 }
}
// A match against CPU players on this device. Turn-based games are saved, so you can leave and come back.
function playMatch(type, cpus, saved) {
  show('solo')
  markup(matchStage(games[type].title, 'close', saved || games[type].turns ? 'Save And Leave' : 'Leave Game'), 'solo')
  const timer = $('[data-match-clock]', screen)
  const mine = soloGame = { match: true, again: () => playMatch(type, cpus), stop() {} }
  mine.stop = runSolo($('[data-gamebody]', screen), {
    type, uid, name: me().name, cpus, saved, report, chime: () => sound('join'),
    onFrame({ game, now }) {
      const label = games[type].turns ? 'Solo' : now < game.starts ? `Starting in ${seconds(game.starts - now)}…` : clock(game.ends - now)
      if (timer.textContent !== label) timer.textContent = label
    },
    async done(result) {
      const gain = await earn(result.pay)
      if (soloGame !== mine) return
      mine.match = false
      markup(soloMatchResult(result, gain, uid, result.chips), 'solo')
      if (result.pay >= 18) { confetti(); sound('win') }
      chrome(); screen.focus()
    },
  })
  chrome()
}
function playSolo(id) {
  show('solo')
  const { title, mount } = solos[id]
  markup('<section class="panel narrow solo"></section>', 'solo')
  soloGame = { again: () => playSolo(id), stop: mount($('.solo', screen), async score => {
    const gain = await earn(score)
    if (page === 'solo') { markup(soloResult(title, score, gain, admin), 'solo'); if (gain) sound('win') }
  }) }
}

// ---------- Game tables ----------
async function sit(find) {
  if (room || busy) return
  if (!connected) throw new Error('No connection. Try again in a moment.')
  busy = true
  show('room')
  try { followRoom(await find()) } catch (error) { if (page === 'room') show('office'); throw error } finally { busy = false }
}
function followRoom(next) {
  code = next
  seenPresence = undefined
  const opened = openRoom(code, uid, state => {
    if (room !== opened) return
    if (state.loaded) {
      const online = new Set(Object.keys(state.presence))
      if (seenPresence) for (const id of online) if (id !== uid && !seenPresence.has(id) && state.members[id]) notice(`${state.members[id].name} joined the table.`)
      seenPresence = online
    }
    if (state.loaded && state.active?.id !== matchId) {
      match?.stop()
      match = null; mounted = undefined; matchId = state.active?.id; finalizing = false; retryAt = 0
      if (matchId) match = watchMatch(code, matchId, uid, () => { if (page === 'room') render() }, report)
    }
    if (page === 'room') render()
  }, report)
  room = opened
  sound('join')
  show('room')
}
async function closeRoom() {
  if (room) tickMatch(now())
  const old = room
  room = undefined
  match?.stop()
  match = null; matchId = undefined; mounted = undefined
  if (old) await old.close(true).catch(() => {})
}
function tickMatch(time) {
  const current = room?.state
  if (current?.loaded && connected && current.presence[uid] && current.host !== uid && !current.presence[current.host] && !claiming && time > retryAt) {
    claiming = true
    retryAt = time + 2000
    room.claimHost().then(() => notice('You are the host now.')).catch(() => {}).finally(() => { claiming = false })
  }
  const data = match?.state, game = data?.game, result = data?.result
  if (game && data.loaded) {
    if (result) {
      const player = game.roster[uid]
      // The host sees its own result before the server confirms its time, so wait for that.
      if (player && matchId !== savedResult && !finalizing) pendingScore = { id: matchId, room: code, ...player, at: result.at, points: result.points[uid] || 0, won: result.winner === uid }
    } else {
      const countdown = time < game.starts
      const live = connected && time >= game.starts + 150 && time < game.ends && Boolean(current?.presence[uid])
      if (!countdown && liveMatch !== matchId) { liveMatch = matchId; sound('start') }
      const timer = $('[data-match-clock]')
      if (timer) {
        const label = countdown ? `Starting in ${seconds(game.starts - time)}…` : time < game.ends ? clock(game.ends - time) : 'Adding up the scores…'
        if (timer.textContent !== label) timer.textContent = label
        timer.classList.toggle('countdown', countdown)
        mounted?.({ ...data, now: time, live })
      }
      const needsReveal = ['draw', 'impostor'].includes(game.type)
      if (connected && time >= game.ends + 250 && needsReveal) match.reveal()
      const racers = game.type === 'keyboard' ? games.keyboard.finishers(game, data.actions) : []
      const raceOver = racers.length && time >= Math.min(game.ends, Math.max(game.starts + 4250, racers[0].at + 5500))
      const finishedAt = games[game.type].finishedAt?.(game, data.moves)
      const tableOver = finishedAt && time >= Math.max(finishedAt + 5000, game.starts + 10_250)
      if (connected && current?.host === uid && current.presence[uid] && !finalizing && time >= retryAt && (time >= game.ends + 250 || raceOver || tableOver) && (!needsReveal || data.reveal)) {
        finalizing = true
        const active = match
        active.finish(current.scores).catch(error => { if (match === active) { retryAt = now() + 3000; report(error) } }).finally(() => { if (match === active) finalizing = false })
      }
    }
  }
  if (pendingScore && connected && !recording && time > scoreRetry) {
    const event = pendingScore
    recording = true
    saveScore(uid, event).then(() => { savedResult = event.id; if (pendingScore?.id === event.id) pendingScore = undefined })
      .catch(error => { scoreRetry = now() + 5000; report(error) }).finally(() => { recording = false })
  }
}

// ---------- Clock ----------
let slow = 0
function tick() {
  const time = now()
  tickMatch(time)
  if (time - slow < 1000 && time > slow) return
  slow = time
  const today = hours()
  if (session && !admin && !entering && !today.open && Date.now() - lastInput > IDLE_MS) {
    const midMatch = page === 'room' && match?.state.game && !match.state.result && time < match.state.game.ends + 10_000
    if (!midMatch && !pendingScore) void goHome('You were idle after working hours, so your character went home. Come back any time.')
  }
  if (user && connected && loaded.has('world') && loaded.has('players')) {
    for (const [id, record] of Object.entries(world)) {
      const mark = `${id}:${record.in}`
      if (!present(record, players[id], time, config) && !swept.has(mark) && !(id === uid && session)) { swept.add(mark); write(`world/${id}`, null).catch(() => {}) }
    }
  }
  checkPlay(time)
  if (lastHours !== today.open) { lastHours = today.open; pushPeople() }
  if (page === 'home' || page === 'auth' || page === 'people' || page === 'admin') render()
  info(); chrome(); pushPeople()
}

// ---------- Sign-in ----------
function forget() {
  stops.forEach(stop => stop())
  stops = []; loaded = new Set()
  session?.stop(); session = undefined
  void closeRoom()
  players = {}; world = {}; wallet = null; stats = null; wallets = null; uid = undefined; admin = false; pendingScore = undefined
  onlineMs = 0
}
async function signedIn(next) {
  forget()
  user = next
  if (!user) { page = 'auth'; return show('auth') }
  uid = user.uid
  admin = user.email === ADMIN_EMAIL
  show('loading')
  if (admin) await ensureAdmin(uid)
  if (user !== next) return
  const follow = (path, name, apply) => stops.push(watch(path, value => {
    apply(value)
    loaded.add(name)
    if (!loaded.has('players') || !loaded.has('world') || !loaded.has('wallet')) return
    if (!me()) {
      if (page === 'loading' && name !== 'players') return
      notice('This character no longer exists. Ask the admin, or register again.', 'error')
      return void accounts.signOut()
    }
    if (page === 'loading') show('home')
    else render()
    info(); pushPeople()
  }, error => { if (user === next) report(error) }))
  follow('players', 'players', value => { players = value || {} })
  // Everything below needs a player profile, so wait for it.
  const wait = setInterval(() => {
    if (user !== next) return clearInterval(wait)
    if (!loaded.has('players')) return
    clearInterval(wait)
    if (!me()) { notice('This character no longer exists. Ask the admin, or register again.', 'error'); return void accounts.signOut() }
    follow('world', 'world', value => { world = value || {} })
    follow(`wallets/${uid}`, 'wallet', value => { wallet = value })
    follow('stats', 'stats', value => { stats = value })
    if (admin) follow('wallets', 'wallets', value => { wallets = value })
  }, 30)
}

// ---------- Input ----------
const arm = action => { armed = action; clearTimeout(armTimer); armTimer = setTimeout(() => { armed = undefined; if (page === 'admin') render() }, 5000); render() }
const actions = {
  mode: value => { authMode = value; render() },
  enter, close: () => { if (page === 'exit') view.go({ floor: 0, x: 24, y: 21, dir: 3 }, true).catch(report); back() },
  use: () => view?.act(),
  lift: async value => { const floor = Number(value); show('office'); if (floor !== view.me.floor) { await view.go({ floor, ...landing.lift, dir: 0 }); pushPeople() } },
  'clock-out': () => goHome(),
  eat: async id => { await eat(uid, id, wallet, admin, pickSlot(me(), now())); postAct(`${verbFor(id)} ${menu[id].name}`); sound('join'); notice(`${menu[id].icon} ${menu[id].name}. Enjoy!`); if (session) show('office') },
  slot: value => { slot = value; render() },
  buy: async id => { await buy(uid, id, wallet, admin); await wear(uid, { ...defaultLook, ...me().look, [allItems[id].slot]: id }); sound('win') },
  wear: async id => { await wear(uid, { ...defaultLook, ...me().look, [allItems[id].slot]: id }) },
  board: value => { daily = value === 'daily'; render() },
  again: () => soloGame.again(),
  'solo-match': value => playMatch(playing, Number(value)),
  'solo-resume': () => { const saved = savedSolo(uid, playing); return playMatch(playing, saved.game.count - 1, saved) },
  table: () => sitDown(playing),
  'solo-instead': async () => { playing = room.state.game; show('play'); await closeRoom() },
  logout: async () => { const leaving = session; session = undefined; await closeRoom(); await leaving?.leave().catch(() => {}); await accounts.signOut() },
  leave: async () => { show('office'); await closeRoom() },
  copy: async () => { const url = new URL(location.href); url.searchParams.set('room', code); try { await navigator.clipboard.writeText(url.href); notice('Invite link copied.') } catch { notice(url.href) } },
  ready: () => room.ready(!room.state.members[uid].ready),
  start: () => startMatch(code, room.state.game, room.state, now()),
  dismiss: () => dismissMatch(code, uid, room.state.members),
  pick: value => { picked = value; armed = undefined; render() },
  'send-home': async () => { await write(`world/${picked}`, null); notice(`${players[picked].name} was sent home.`) },
  'clear-chat': async () => {
    if (!admin || !confirm('Clear the chat for everyone?')) return
    await write('chat', null)
    notice('Chat cleared.')
  },
  reset: async () => {
    if (armed !== 'reset') return arm('reset')
    armed = undefined
    const { name, key } = players[picked]
    await resetPassword(picked)
    picked = Object.keys(players).find(id => players[id].key === key)
    notice(`${name} can now log in with the default password.`); render()
  },
  delete: async () => {
    if (armed !== 'delete') return arm('delete')
    armed = undefined
    const player = players[picked]
    await deletePlayer(picked, player)
    picked = undefined
    notice(`${player.name} was deleted.`); render()
  },
}
const needsConnection = new Set(['table', 'ready', 'start', 'dismiss', 'eat', 'buy', 'wear', 'reset', 'delete', 'send-home', 'clear-chat'])
app.addEventListener('click', async event => {
  const button = event.target.closest('button')
  if (!button || button.dataset.dir) return
  unlockSound()
  const { go, action, value } = button.dataset
  if (action !== 'use' && (go || action)) sound()
  try {
    if (go) { if (!me()) return; if (page === 'room' && room) return notice('Leave the table first.'); return go === 'main' || page === go ? back() : show(go) }
    if (!actions[action]) return
    if (needsConnection.has(action) && !connected) throw new Error('No connection. Try again in a moment.')
    if (button.dataset.busy) return
    button.dataset.busy = '1'
    try { await actions[action](value) } finally { delete button.dataset.busy }
  } catch (error) { report(error) }
})
app.addEventListener('change', event => { if (event.target.id === 'mute') { setMuted(event.target.checked); unlockSound() } })
app.addEventListener('input', event => { if (event.target.id === 'search') { query = event.target.value; render() } })
const forms = {
  'chat-form': async (data, form) => { await sendChat(data.get('message')); form.reset() },
  'login-form': data => login(data.get('player-name'), data.get('password')),
  'register-form': data => { if (data.get('password') !== data.get('confirm')) throw new Error('The two passwords do not match.'); return register(data.get('player-name'), data.get('password')) },
  'password-form': async (data, form) => { await changePassword(uid, data.get('old'), data.get('new')); form.reset(); notice('Password changed.') },
  'grant-form': async (data, form) => { const amount = Number(data.get('amount')); await grant(picked, wallets?.[picked], amount); form.reset(); notice(`${amount} points for ${players[picked].name}.`) },
  'hours-form': async data => {
    const next = { openHour: Number(data.get('openHour')), closeHour: Number(data.get('closeHour')) }
    if (next.closeHour <= next.openHour) throw new Error('Closing time must be later than opening time.')
    await write('config', next); notice('Office hours saved.')
  },
}
app.addEventListener('submit', async event => {
  const form = event.target
  if (!forms[form.id]) return
  event.preventDefault()
  if (form.dataset.busy) return
  form.dataset.busy = '1'
  const button = $('button:not([type])', form), error = $('[data-error]', form)
  if (button) button.disabled = true
  if (error) error.textContent = ''
  try {
    if (!connected) throw new Error('No connection. Check the internet and try again.')
    await forms[form.id](new FormData(form), form)
  } catch (cause) { if (error && !/permission.denied/i.test(cause.code || '')) error.textContent = cause.message; else report(cause) }
  finally { delete form.dataset.busy; if (button) button.disabled = false }
})
addEventListener('keydown', event => { if (event.key === 'Escape' && session && overlays.includes(page) && page !== 'room') actions.close() })
for (const type of ['keydown', 'pointerdown']) addEventListener(type, () => { lastInput = Date.now(); if (session) chrome() }, { capture: true, passive: true })
const pad = $('#pad')
let held
function steer(dir) {
  if (dir === held) return
  if (held !== undefined) view?.press(held, false)
  held = dir
  if (held !== undefined) view?.press(held, true)
  for (const button of $$('button', pad)) button.classList.toggle('held', Number(button.dataset.dir) === held)
}
function aim(event) {
  const box = pad.getBoundingClientRect(), x = event.clientX - box.left - box.width / 2, y = event.clientY - box.top - box.height / 2
  if (Math.hypot(x, y) > 14) steer(Math.abs(x) > Math.abs(y) ? (x < 0 ? 1 : 2) : (y < 0 ? 3 : 0))
}
pad.addEventListener('pointerdown', event => { event.preventDefault(); pad.setPointerCapture(event.pointerId); aim(event) })
pad.addEventListener('pointermove', event => { if (pad.hasPointerCapture(event.pointerId)) aim(event) })
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(type, () => steer())
// Holding a finger down must not select text or open the copy menu. Text fields and chat messages still allow it.
pad.addEventListener('touchstart', event => event.preventDefault(), { passive: false })
for (const type of ['contextmenu', 'selectstart']) document.addEventListener(type, event => {
  const target = event.target.nodeType === 1 ? event.target : event.target.parentElement
  if (document.body.classList.contains('office') && !target?.closest('input, textarea, .chat-log')) event.preventDefault()
})

render(); chrome()
watch('.info/serverTimeOffset', value => { offset = value || 0 }, report)
watch('.info/connected', value => { connected = Boolean(value); info() }, report)
watch('config', value => { config = value; render() }, () => {})
watch('fridge/current', value => { fridge = value; if (page === 'cafe') render() }, () => {})
accounts.onUser(next => signedIn(next).catch(report))
setInterval(tick, 200)
