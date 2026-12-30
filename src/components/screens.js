import { DEFAULT_PASSWORD, defaultLook, MAX_STACK, menu, SOLO_MAX, shops, wardrobe, WELCOME_POINTS } from '../data/catalog.js'
import { owns } from '../systems/economy.js'
import { games } from '../systems/games.js'
import { hourLabel, officeTime, statusOf } from '../systems/hours.js'
import { achievements, leaderboard } from '../systems/scoring.js'
import { esc, nick } from '../utils/ui.js'
import { portrait } from '../world/characters.js'
import { deskFor, floorCodes, floorNames, placeNames } from '../world/maps.js'

export const face = (player, size = '') => `<img class="portrait ${size}" src="${portrait(player?.look)}" alt="">`
export const dot = record => { const { color, label } = statusOf(record); return `<i class="dot ${color}" title="${label}"></i>` }
const points = value => value === Infinity ? '∞' : value.toLocaleString('en')
const wins = count => `${count} ${count === 1 ? 'win' : 'wins'}`
const field = (id, label, attributes = '') => `<label for="${id}">${label}</label><input id="${id}" name="${id}" required ${attributes}>`

export function authScreen(mode, { demo, hours }) {
  const joining = mode === 'register'
  return `<section class="hero">
    <div class="hero-copy"><p class="eyebrow">WORKING HOURS ${hourLabel(hours.openHour)} TO ${hourLabel(hours.closeHour)}</p>
      <h1>OFFICE<span>CHAOS<span class="period">.</span></span></h1>
      <p class="tagline">Walk in. Find a machine. Beat your coworkers.</p>
      <div data-building></div></div>
    <section class="panel auth">
      <div class="tabs"><button data-action="mode" data-value="login" aria-pressed="${!joining}">Log In</button><button data-action="mode" data-value="register" aria-pressed="${joining}">New Player</button></div>
      <form id="${joining ? 'register' : 'login'}-form">
        ${field('player-name', 'Name', `maxlength="16" autocomplete="username" autocapitalize="off" spellcheck="false" ${joining ? 'aria-describedby="name-help"' : ''}`)}
        ${joining ? '<p class="caption" id="name-help">2 to 16 letters or numbers. Each name can only be used once.</p>' : ''}
        ${field('password', 'Password', `type="password" minlength="6" autocomplete="${joining ? 'new-password' : 'current-password'}"`)}
        ${joining ? field('confirm', 'Password Again', 'type="password" minlength="6" autocomplete="new-password"') : ''}
        <p class="form-error" role="alert" data-error></p>
        <button class="button primary wide">${joining ? 'Create My Character' : 'Log In'}</button>
      </form>
      ${joining ? `<p class="caption">You start with ${WELCOME_POINTS} points. Forgot your password later? Ask the admin to reset it.</p>` : ''}
      ${demo ? '<p class="notice"><b>Demo mode.</b> Firebase is not connected, so players are saved in this browser only. Open a second tab to be a second player. Admin login here: admin / DemoX</p>' : ''}
    </section></section>`
}
export function homeScreen(me, { hours, inside, mustChange, waiting }) {
  return `<section class="hero home"><div data-building></div>
    <div><p class="eyebrow">${hours.open ? 'WORKING HOURS' : 'AFTER HOURS'}</p><h1>Hi, ${nick(me)}</h1>
      <p class="muted">${inside ? `${inside} ${inside === 1 ? 'person is' : 'people are'} inside.` : 'Nobody is inside right now.'} ${hours.open ? '' : 'You can still come in and play. Only idle and offline characters are sent home.'}</p>
      ${waiting ? '<p class="notice">Someone invited you to a game. Go in to join their table.</p>' : ''}
      ${mustChange ? '<p class="notice">Your password was reset. <button class="link" data-go="settings">Choose a new one</button> so nobody else can use your character.</p>' : ''}
      <div class="actions"><button class="button primary big" data-action="enter">Go Office</button><button class="button secondary" data-go="wardrobe">Wardrobe</button></div>
      <img class="standing" src="${portrait(me.look, true)}" alt="Your character"></div></section>`
}
export const liftScreen = floor => `<section class="panel lift-panel"><h1>Which Floor?</h1><div class="lift-buttons">${[...floorNames.keys()].reverse().map(level =>
  `<button data-action="lift" data-value="${level}" ${level === floor ? 'aria-current="true"' : ''}><b>${floorCodes[level]}</b><span>${floorNames[level]}<small>${placeNames[level]}</small></span></button>`).join('')}</div></section>`
export const exitScreen = () => '<section class="panel lift-panel"><h1>Go Home?</h1><p class="muted">Your character leaves the building. You can come back any time.</p><div class="actions"><button class="button primary" data-action="clock-out">Go Home</button><button class="button secondary" data-action="close">Stay</button></div></section>'
export const cafeScreen = (cash, me, now, admin, shop = 'cafe', carrying = 0, stock = []) => `<section class="panel wide-panel"><div class="panel-head"><h1>${shops[shop]}</h1><span class="cash">${points(cash)} pts</span></div>
  <p class="caption">Carrying ${carrying} of ${MAX_STACK}. A ${MAX_STACK + 1}th item replaces the oldest.</p>
  <div class="menu">${Object.entries(menu).filter(([id, { machine }]) => machine === shop && (shop !== 'fridge' || stock.includes(id))).map(([id, { name, price, icon, note }]) => `<button data-action="eat" data-value="${id}" ${cash < price ? 'disabled' : ''}><span class="food">${icon}</span><b>${name}</b><small>${note}</small><span class="price">${price ? `${price} pts` : 'Free'}</span></button>`).join('')}</div></section>`
export function wardrobeScreen(me, draft, slot, wallet, cash, admin) {
  const { items } = wardrobe[slot]
  return `<section class="panel wide-panel"><div class="panel-head"><h1>Wardrobe</h1><span class="cash">${points(cash)} pts</span></div>
    <div class="wardrobe"><div class="fitting"><img src="${portrait(draft, true)}" alt="Front view"><img src="${portrait(draft, true, 1)}" alt="Side view"><img src="${portrait(draft, true, 3)}" alt="Back view"><p><b>${nick(me)}</b></p></div>
    <div><div class="tabs wrap">${Object.entries(wardrobe).map(([id, { title }]) => `<button data-action="slot" data-value="${id}" aria-pressed="${id === slot}">${title}</button>`).join('')}</div>
      <div class="rack">${Object.entries(items).filter(([, item]) => admin || !item.adminOnly).map(([id, { name, price, color }]) => {
    const mine = owns(id, wallet, admin), on = me.look[slot] === id
    return `<button data-action="${mine ? 'wear' : 'buy'}" data-value="${id}" aria-pressed="${on}" ${!mine && cash < price ? 'disabled' : ''}>${slot === 'skin' || slot === 'tint' ? `<i class="swatch" style="--swatch:${color}"></i>` : `<img src="${portrait({ ...defaultLook, skin: me.look.skin, hair: me.look.hair, tint: me.look.tint, [slot]: id }, true)}" alt="">`}<b>${name}</b><small>${on ? 'Wearing' : mine ? 'Wear' : `Buy · ${price} pts`}</small></button>`
  }).join('')}</div></div></div></section>`
}
const order = { green: 0, red: 1, yellow: 2, off: 3 }
export function peopleScreen(players, records, uid) {
  const rows = Object.entries(players).map(([id, player]) => ({ id, player, record: records[id], state: statusOf(records[id]) }))
    .sort((a, b) => order[a.state.color] - order[b.state.color] || a.player.name.localeCompare(b.player.name))
  return `<section class="panel narrow"><h1>Coworkers</h1><p class="legend"><span><i class="dot green"></i>Online</span><span><i class="dot red"></i>Gaming</span><span><i class="dot yellow"></i>Idle Or Working</span><span><i class="dot off"></i>At Home</span></p>
    <div class="players">${rows.map(({ id, player, record, state }) => `<div class="player">${face(player)}<div><b>${nick(player)}${id === uid ? ' <small>(you)</small>' : ''}</b><div class="caption"><i class="dot ${state.color}"></i>${state.label}</div></div><span class="caption">${record ? floorNames[record.floor] : `Desk ${deskFor(player.desk).lab}`}</span></div>`).join('')}</div></section>`
}
export const helpScreen = (hours, desk) => `<section class="panel narrow"><h1>Welcome To The Office</h1><ul class="instructions">
  <li><b>Walk</b> with the arrow keys or W A S D. On a phone, use the pad.</li><li><b>Use Things</b> with E or Space: machines, counters, the lift.</li>
  <li><b>Play</b> quick games in the pantries on Level 1 and Level 2, and Blackjack, UNO, Monopoly and Monopoly Deal in the lounge on Level 3. Play alone against the CPU at any time, or with coworkers who use the same table.</li><li><b>Spend Points</b> at the cafe, 7E Mini Mart, the machines and the uniform shop on the ground floor. The leaderboard is there too, across from reception.</li>
  <li><b>Your Desk</b> is in Lab ${desk.lab}. If you close the game without going home, your character works there until ${hourLabel(hours.closeHour)}. After that, offline characters go home.</li><li><b>Go Home</b> through the front doors on the ground floor. You can play at any hour. After ${hourLabel(hours.closeHour)}, 2 minutes without input sends you home.</li></ul></section>`
export const chatScreen = admin => `<section class="panel wide-panel chat-panel"><div class="panel-head"><h1>Chat</h1><span class="caption">Everyone can read this. Newest at the bottom.</span>${admin ? '<button class="button quiet" data-action="clear-chat">Clear Chat</button>' : ''}</div>
  <div class="chat-log" data-chat-list role="log" aria-live="polite"></div>
  <form id="chat-form" class="chat-form"><input name="message" maxlength="140" autocomplete="off" placeholder="Say something" aria-label="Message"><button class="button primary">Send</button><p class="form-error" role="alert" data-error></p></form></section>`
export const chatLines = (messages, uid) => messages.length ? messages.map(message => `<p class="chat-line${message.uid === uid ? ' mine' : ''}${message.act ? ' act' : ''}"><small>${officeTime(message.at)}</small> <b>${nick(message)}</b> ${esc(message.text)}</p>`).join('') : '<p class="muted">No messages yet. Say hi!</p>'
export const settingsScreen = (muted, mustChange) => `<section class="panel narrow"><h1>Settings</h1><label class="toggle"><input type="checkbox" id="mute" ${muted ? 'checked' : ''}> Mute Sound Effects</label>
  <h2>Change Password</h2>${mustChange ? `<p class="notice">The admin reset your password to ${DEFAULT_PASSWORD}. Choose your own now.</p>` : ''}<form id="password-form">${field('old', 'Current Password', 'type="password" autocomplete="current-password"')}${field('new', 'New Password', 'type="password" minlength="6" autocomplete="new-password"')}<p class="form-error" role="alert" data-error></p><button class="button primary">Save Password</button></form>
  <hr><button class="button quiet" data-action="logout">Log Out</button><p class="caption">Logging out also takes your character home.</p></section>`

const cpuLabel = (type, cpus) => type === 'blackjack' ? (cpus ? `Dealer And ${cpus} CPU Players` : 'Just Me And The Dealer') : `${cpus} CPU ${cpus === 1 ? 'Player' : 'Players'}`
// Shown when you use a game table: play now against the CPU, or sit down with coworkers.
export function playScreen(type, saved) {
  const { title, icon, color, description, solo, minimum, maximum = 8 } = games[type]
  return `<section class="panel narrow play-panel"><div class="game-title ${color}"><span class="game-icon">${icon}</span><div><h1>${title}</h1><p class="muted">${description}</p></div></div>
    <h2>Play Solo</h2><p class="caption">Starts right away. Pays up to ${SOLO_MAX} points a round.</p>
    ${saved ? '<button class="button primary wide" data-action="solo-resume">Continue Your Saved Game</button>' : ''}
    <div class="choices">${solo.map((cpus, i) => `<button class="button ${i || saved ? 'secondary' : 'primary'}" data-action="solo-match" data-value="${cpus}">${cpuLabel(type, cpus)}</button>`).join('')}</div>
    <h2>Play With Coworkers</h2><p class="caption">${minimum} to ${maximum} players. Counts for the leaderboard.</p><button class="button secondary wide" data-action="table">Sit At The Table</button></section>`
}
export const matchStage = (title, action, leave) => `<section class="match-head"><div><p class="eyebrow">${title.toUpperCase()}</p><div class="match-clock" data-match-clock role="status"></div></div><button class="button quiet" data-action="${action}">${leave}</button></section><section class="panel game-stage"><div data-gamebody></div></section>`
export function soloMatchResult({ game, ranked, winner, pay }, gain, uid, chips) {
  const { title } = games[game.type], alone = game.count === 1
  const headline = alone ? (chips > 1000 ? 'You Beat The House!' : chips === 1000 ? 'You Broke Even' : 'The House Wins') : winner === uid ? 'You Win!' : winner ? `${nick(game.roster[winner])} Wins` : 'It’s A Tie'
  return `<section class="panel narrow result-panel"><p class="eyebrow">${title.toUpperCase()}</p><h1>${headline}</h1>
    ${alone ? `<p class="muted">You leave the table with ${chips} chips.</p>` : `<ol class="podium">${ranked.map(({ id }, i) => `<li><b>${i + 1}</b><span>${nick(game.roster[id])}${id === uid ? ' (you)' : ''}</span></li>`).join('')}</ol>`}
    <p class="earned">${gain ? `+${gain} points for you` : ''}</p>${gain ? '' : `<p class="muted">${pay ? 'No points this time. Solo games pay up to 200 points a day.' : 'No points this time.'}</p>`}
    <div class="actions centre"><button class="button primary" data-action="again">Play Again</button><button class="button secondary" data-action="close">Back To The Office</button></div></section>`
}
export function lobby(state, uid, players, places) {
  const { host, members, presence, scores, game } = state
  const { title, icon, color, description, minimum, maximum = 8, solo } = games[game]
  const eligible = Object.entries(members).filter(([id, player]) => presence[id] && (id === host || player.ready)).length
  const mine = uid === host
  const rows = Object.entries(members).filter(([id]) => presence[id]).sort(([a], [b]) => Number(b === host) - Number(a === host))
  const missing = minimum - eligible
  return `<section class="panel wide-panel"><div class="panel-head"><div class="game-title ${color}"><span class="game-icon">${icon}</span><div><h1>${title}</h1><p class="muted">${description}</p></div></div>
      <div class="actions"><button class="button secondary" data-action="copy">Copy Invite Link</button><button class="button quiet" data-action="leave">Leave Table</button></div></div>
    <div data-live><p class="caption">${rows.length} at this table · ${minimum} to ${maximum} play per match</p>
      <div class="players">${rows.map(([id, player]) => `<div class="player">${face(players[id])}<div><b>${nick(player)}${id === uid ? ' <small>(you)</small>' : ''}</b><div class="caption">${id === host ? 'Host' : player.ready ? 'Ready' : 'Not Ready'}</div></div><span class="pill">${scores[id] || 0} pts</span></div>`).join('')}</div>
      ${mine ? `<p class="notice">${missing > 0 ? `Needs ${missing} more ready ${missing === 1 ? 'player' : 'players'}. Coworkers join by using the same table${places ? ` on ${places}` : ''}.` : 'Everyone is set. Start when you like.'}</p>` : '<p class="notice">The host starts the match when players are ready.</p>'}</div>
    ${mine ? `<button class="button primary wide" data-action="start" ${missing > 0 || !presence[uid] ? 'disabled' : ''}>Start ${title}</button>`
    : `<button class="button primary wide" data-action="ready" ${presence[uid] ? '' : 'disabled'}>${members[uid]?.ready ? 'Mark Not Ready' : 'I’m Ready'}</button>`}${solo ? '<button class="button quiet wide" data-action="solo-instead">Play Solo Instead</button>' : ''}</section>`
}
export function resultsScreen(game, result, ranked, uid, host, players) {
  const winner = game.roster[result.winner]
  const reveal = game.type === 'impostor' ? `The impostor was ${nick(game.roster[result.reveal])}.` : game.type === 'draw' ? `The secret word was ${esc(result.reveal)}.` : ''
  const earned = result.points[uid]
  return `<section class="panel narrow result-panel"><p class="eyebrow">${games[game.type].title.toUpperCase()}</p>
    ${winner ? `<img class="standing" src="${portrait(players[result.winner]?.look, true)}" alt="">` : ''}<h1>${winner ? `${nick(winner)} wins!` : 'No Outright Winner'}</h1>${reveal ? `<p class="muted">${reveal}</p>` : ''}
    ${earned ? `<p class="earned">+${earned} points for you</p>` : ''}
    <ol class="podium">${ranked.map(({ id, points }, i) => `<li><b>${i + 1}</b><span>${face(players[id], 'small')} ${nick(game.roster[id])}${id === uid ? ' (you)' : ''}</span><strong>${points} pts</strong></li>`).join('')}</ol>
    ${uid === host ? '<button class="button primary" data-action="dismiss">Back To The Table</button>' : '<p class="caption">Waiting for the host to go back to the table.</p>'}
    <button class="button quiet" data-action="leave">Leave Table</button></section>`
}
export const soloResult = (title, score, gain, admin) => `<section class="panel narrow result-panel"><h1>${title}</h1><p class="earned">Score ${score} of ${SOLO_MAX}</p><p class="muted">${gain ? `+${gain} points for you` : score && !admin ? 'No points this time. Solo games pay up to 200 points a day.' : 'No points this time.'}</p>
  <div class="actions centre"><button class="button primary" data-action="again">Play Again</button><button class="button secondary" data-action="close">Back To The Office</button></div></section>`
export function boardScreen(daily, stats, uid, players) {
  const entries = leaderboard(stats, daily).filter(([id]) => players[id]), mine = stats?.[uid]
  return `<section class="panel narrow"><h1>Leaderboard</h1><div class="tabs"><button data-action="board" data-value="daily" aria-pressed="${daily}">Today</button><button data-action="board" data-value="all" aria-pressed="${!daily}">All Time</button></div>
    ${entries.length ? `<ol class="podium">${entries.map(([id, player], i) => `<li><b>${i + 1}</b><span>${face(players[id], 'small')} ${nick(player)}${id === uid ? ' (you)' : ''}<small>${wins(player.wins)} · ${player.played} played</small></span><strong>${daily ? player.daily : player.total} pts</strong></li>`).join('')}</ol>` : '<p class="notice">No scores yet. Play a match against a coworker to be first.</p>'}
    <h2>Your Badges</h2><p class="muted">${mine ? `${wins(mine.wins)} · ${mine.played} played · best streak ${mine.best}` : 'Play a match to earn your first badge.'}</p><div class="chips">${achievements(mine).map(label => `<span>${label}</span>`).join('')}</div>
    <p class="caption">Counts matches against coworkers. Solo games only add to your points. The day resets at 8 AM.</p></section>`
}
const when = at => at ? new Date(at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : ''
export function adminRows({ players, records, balances, stats, query, selected }) {
  const rows = Object.entries(players).filter(([, player]) => player.name.toLowerCase().includes(query.toLowerCase())).sort(([, a], [, b]) => a.name.localeCompare(b.name))
  return rows.length ? rows.map(([id, player]) => `<tr aria-selected="${id === selected}"><td><button class="row-button" data-action="pick" data-value="${id}">${face(player, 'small')}<b>${nick(player)}</b></button></td><td>${dot(records[id])}${statusOf(records[id]).label}</td><td class="num">${player.key === 'admin' ? '∞' : points(balances[id])}</td><td class="num">${stats?.[id]?.wins || 0}</td><td>${when(player.joined)}</td></tr>`).join('') : '<tr><td colspan="5">No player matches that name.</td></tr>'
}
export function adminDetail(player, record, cash, armed) {
  if (!player) return '<p class="muted">Choose a player to manage them.</p>'
  if (player.key === 'admin') return `<h2>${nick(player)}</h2><p class="muted">This is you. Unlimited points, every outfit and free food. You can log in and stay at any hour, even when idle.</p>`
  return `<div class="who">${face(player)}<div><h2>${nick(player)}</h2><p class="caption">${dot(record)}${statusOf(record).label} · Desk ${deskFor(player.desk).lab} · ${points(cash)} pts</p></div></div>
    <form id="grant-form" class="inline"><input name="amount" type="number" step="1" min="-100000" max="100000" required placeholder="Points" aria-label="Points to add or take away"><button class="button secondary">Give Points</button></form>
    <div class="stack"><button class="button secondary" data-action="reset">${armed === 'reset' ? `Confirm: Reset To ${DEFAULT_PASSWORD}` : 'Reset Password'}</button>
    <button class="button secondary" data-action="send-home" ${record ? '' : 'disabled'}>Send Home</button>
    <button class="button danger" data-action="delete">${armed === 'delete' ? `Confirm: Delete ${nick(player)} For Good` : 'Delete Player'}</button></div>
    <p class="caption">A reset sets the password to ${DEFAULT_PASSWORD} and asks them to change it. They keep their points, clothes and scores.</p>`
}
export const adminScreen = hours => `<section class="panel wide-panel admin"><div class="panel-head"><h1>Admin</h1><div class="totals" data-totals></div></div>
  <div class="admin-grid"><div><input id="search" type="search" placeholder="Find A Player" aria-label="Find A Player"><div class="table-wrap"><table><thead><tr><th>Player</th><th>Status</th><th class="num">Points</th><th class="num">Wins</th><th>Joined</th></tr></thead><tbody data-rows></tbody></table></div></div>
  <aside><div class="card" data-detail></div><form class="card" id="hours-form"><h2>Working Hours</h2><div class="inline"><label>Opens<select name="openHour">${Array.from({ length: 24 }, (_, h) => `<option value="${h}" ${h === hours.openHour ? 'selected' : ''}>${hourLabel(h)}</option>`).join('')}</select></label><label>Closes<select name="closeHour">${Array.from({ length: 24 }, (_, i) => i + 1).map(h => `<option value="${h}" ${h === hours.closeHour ? 'selected' : ''}>${hourLabel(h)}</option>`).join('')}</select></label></div><button class="button secondary">Save Hours</button><p class="caption">Singapore time. Outside these hours, idle and offline characters are sent home. Active players can stay.</p></form></aside></div></section>`

export function confetti() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const layer = document.createElement('div')
  layer.className = 'confetti'
  layer.setAttribute('aria-hidden', 'true')
  layer.innerHTML = Array.from({ length: 40 }, (_, i) => `<i style="--x:${i * 43 % 100}%;--delay:${i % 10 * .07}s;--drift:${i % 2 ? 80 : -80}px;--h:${i * 41 % 360}"></i>`).join('')
  document.body.append(layer)
  setTimeout(() => layer.remove(), 3200)
}
