// Plays on phone-sized screens against the Auth and Database emulators: the bar, the touch pad, the shops and every solo game.
import assert from 'node:assert/strict'
import { chromium } from '@playwright/test'
import { createServer } from 'vite'
import { cabinets, floors } from '../src/world/maps.js'
import { games } from '../src/systems/games.js'

if (process.env.VITE_USE_EMULATORS !== 'true') throw new Error('Set VITE_USE_EMULATORS=true and start the Auth and Database emulators.')
const port = 4182, url = `http://127.0.0.1:${port}/`, shots = process.env.SHOTS, errors = [], run = Date.now().toString(36).slice(-4)
const server = await createServer({ server: { host: '127.0.0.1', port, strictPort: true }, logLevel: 'error' })
await server.listen()
const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE })
const shot = (page, name) => shots && page.screenshot({ path: `${shots}/phone-${name}.png` })
async function join(name) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }), page = await context.newPage()
  page.setDefaultTimeout(20_000)
  await page.addInitScript(() => localStorage.setItem('office-welcomed', '1'))
  page.on('pageerror', error => errors.push(`${name}: ${error.message}`))
  page.on('console', message => { if (message.type() === 'warning' && /Error|undefined|denied/.test(message.text())) errors.push(`${name}: ${message.text().slice(0, 300)}`) })
  await page.goto(url)
  await page.locator('[data-action="mode"][data-value="register"]').tap()
  await page.getByLabel('Name', { exact: true }).fill(name + run); await page.getByLabel('Password', { exact: true }).fill('secret-1'); await page.getByLabel('Password Again').fill('secret-1')
  await page.locator('form .primary').tap()
  await page.locator('[data-action="enter"]').waitFor()
  return page
}
const record = page => page.evaluate(async () => { const { auth } = await import('/src/firebase/config.js'), { read } = await import('/src/firebase/database.js'); return read(`world/${auth.currentUser.uid}`) })
// Goes in, already standing in front of something.
async function enterAt(page, floor, x, y) {
  await page.evaluate(async place => {
    const { auth } = await import('/src/firebase/config.js'), { stamp, write } = await import('/src/firebase/database.js')
    await write(`world/${auth.currentUser.uid}`, { ...place, dir: 3, status: 0, live: true, in: stamp(), sid: 'test' })
  }, { floor, x, y })
  await page.waitForTimeout(400)
  await page.locator('[data-action="enter"]').tap()
  await page.locator('#prompt:not([hidden])').waitFor()
}
const front = (floor, match) => { const { x, y, w, h } = floors[floor].spots.find(match); return [floor, x + (w >> 1), y + h] }
const goHome = async page => { await page.evaluate(async () => { const { auth } = await import('/src/firebase/config.js'), { write } = await import('/src/firebase/database.js'); await write(`world/${auth.currentUser.uid}`, null) }); await page.locator('[data-action="enter"]').waitFor() }
const fits = async (page, name) => { const wide = await page.evaluate(() => document.querySelector('main').scrollWidth - document.querySelector('main').clientWidth); assert.ok(wide <= 1, `${name}: ${wide}px too wide`) }

async function building() {
  const page = await join('hall'), touch = await page.context().newCDPSession(page)
  await shot(page, 'home')
  await enterAt(page, ...front(0, spot => spot.type === 'board'))
  await page.waitForTimeout(500); await shot(page, 'office')
  assert.deepEqual(await page.locator('nav button:visible').evaluateAll(list => list.map(item => item.dataset.go)), ['chat', 'people', 'settings'])
  const bar = await page.locator('.topbar').evaluate(item => ({ height: item.offsetHeight, back: getComputedStyle(item).backgroundColor, wide: item.scrollWidth - item.clientWidth }))
  assert.ok(bar.height <= 56 && bar.back === 'rgba(0, 0, 0, 0)' && bar.wide <= 0, JSON.stringify(bar))
  console.log(`ok  the bar is one clear row, ${bar.height}px high`)
  // Hold a finger on everything you can press, then on the map: nothing may be selected.
  for (const id of ['#use', '#prompt', '#pad [data-dir="1"]', '#place', '#world']) {
    const box = await page.locator(id).boundingBox(), point = { x: box.x + box.width / 2, y: id === '#world' ? 300 : box.y + box.height / 2 }
    const menu = await page.evaluate(id => { const event = new MouseEvent('contextmenu', { bubbles: true, cancelable: true }); document.querySelector(id).dispatchEvent(event); return event.defaultPrevented }, id)
    assert.ok(menu, `${id}: no copy menu`)
    if (id === '#use' || id === '#prompt') { await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] }); await page.waitForTimeout(750); await touch.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] }) }
    assert.equal(await page.evaluate(id => { const item = document.querySelector(id), range = document.createRange(); range.selectNodeContents(item); return getSelection().toString() + getComputedStyle(item).userSelect }, id), 'none', id)
  }
  if (await page.locator('.panel-open').count()) await page.locator('#closer').tap()
  console.log('ok  holding a button selects nothing and opens no menu')
  // Slide the thumb from right to down without lifting it.
  const pad = await page.locator('#pad').boundingBox(), at = (dx, dy) => [{ x: pad.x + pad.width / 2 + dx, y: pad.y + pad.height / 2 + dy }], before = await record(page)
  await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: at(-50, 0) }); await page.waitForTimeout(500)
  await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: at(0, 50) }); await page.waitForTimeout(600)
  await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await page.waitForTimeout(700)
  const after = await record(page)
  assert.ok(after.x < before.x && after.y > before.y, `${JSON.stringify(before)} ${JSON.stringify(after)}`)
  await page.waitForTimeout(500); assert.deepEqual([(await record(page)).x, (await record(page)).y], [after.x, after.y], 'stops when the thumb lifts')
  console.log('ok  the pad follows a sliding thumb')
  for (const [name, match, heading] of [['board', spot => spot.type === 'board', 'Leaderboard'], ['shop', spot => spot.type === 'shop', 'Wardrobe'], ['mart', spot => spot.machine === 'mart' && spot.y > 15, '7E Mini Mart']]) {
    await goHome(page); await enterAt(page, ...front(0, match)); await page.waitForTimeout(400); await shot(page, `at-${name}`)
    await page.locator('#prompt').tap(); await page.getByRole('heading', { name: heading }).waitFor(); await fits(page, name); await shot(page, name)
  }
  await page.locator('[data-action="eat"][data-value="mt1"]').tap()
  await page.getByText('7E Coffee. Enjoy!').waitFor()
  await page.locator('[data-go="chat"]').tap(); await page.getByText('drinks 7E Coffee').first().waitFor(); await shot(page, 'chat')
  console.log('ok  leaderboard, uniform shop and 7E Mini Mart work')
  for (const [name, ...place] of [['top', 0, 24, 2], ['bottom', 0, 24, 22], ['lounge', 3, 24, 10]]) { await goHome(page); await page.evaluate(async () => {}); await enterAnywhere(page, ...place); await shot(page, `map-${name}`) }
}
async function enterAnywhere(page, floor, x, y) {
  await page.evaluate(async place => { const { auth } = await import('/src/firebase/config.js'), { stamp, write } = await import('/src/firebase/database.js'); await write(`world/${auth.currentUser.uid}`, { ...place, dir: 0, status: 0, live: true, in: stamp(), sid: 'test' }) }, { floor, x, y })
  await page.waitForTimeout(400); await page.locator('[data-action="enter"]').tap(); await page.locator('#pad').waitFor(); await page.waitForTimeout(900)
}
// Presses a random button that is allowed right now.
const poke = page => page.evaluate(() => {
  const all = [...document.querySelectorAll('[data-table] [data-move]:not(:disabled), [data-table] .hand [data-ui]:not(:disabled), .answer:not(:disabled), [data-tile]:not(:disabled)')].filter(item => !/^(offer|sell|mortgage|cancel)/.test(item.dataset.move || ''))
  all[Math.floor(Math.random() * all.length)]?.click()
}).catch(() => {})
async function solo(type, limit, mustEnd) {
  const floor = Number(Object.keys(cabinets).find(level => cabinets[level].some(({ id }) => id === type))), { title, turns, solo: choices } = games[type], page = await join(type.slice(0, 5))
  await enterAt(page, ...front(floor, spot => spot.game === type)); await page.waitForTimeout(400); await shot(page, `at-${type}`)
  await page.locator('#prompt').tap(); await page.getByRole('heading', { name: 'Play Solo' }).waitFor(); await fits(page, type); if (type === 'uno') await shot(page, 'choose')
  await page.locator(`[data-action="solo-match"][data-value="${choices[0]}"]`).tap()
  await page.locator('[data-gamebody] *').first().waitFor()
  const until = Date.now() + limit * 1000, began = Date.now()
  let pictured = false
  while (Date.now() < until && !await page.locator('.result-panel').count()) {
    await (type === 'keyboard' ? type_(page) : poke(page)); await page.waitForTimeout(110)
    if (!pictured && Date.now() - began > 7000) { pictured = true; await fits(page, type); await shot(page, `solo-${type}`) }
  }
  const ended = await page.locator('.result-panel').count()
  if (mustEnd) assert.ok(ended, `${title} ends`)
  if (ended) { await shot(page, `result-${type}`); console.log(`ok  ${title} alone: ${(await page.locator('.result-panel').innerText()).replace(/\s+/g, ' ').slice(0, 130)}`); return }
  // Leave in the middle, reload the page, and carry on from the same place.
  assert.ok(turns); const log = await page.locator('.table-log').first().innerText(); await page.locator('.match-head [data-action="close"]').tap()
  await page.reload(); await page.locator('[data-action="enter"]').waitFor(); await enterAt(page, ...front(floor, spot => spot.game === type)); await page.locator('#prompt').tap(); await page.locator('[data-action="solo-resume"]').tap()
  await page.locator('.table-log').first().waitFor(); assert.ok((await page.locator('.table-log').first().innerText()).split('\n').some(line => log.includes(line)), `${title}: continues`)
  console.log(`ok  ${title} alone: played ${limit}s, left, reloaded and continued the saved game`)
}
const type_ = page => page.evaluate(() => { const input = document.querySelector('#race-input'); if (!input || input.disabled) return; input.value = document.querySelector('blockquote').textContent.slice(0, input.value.length + 1); input.dispatchEvent(new Event('input', { bubbles: true })) }).catch(() => {})
try {
  const outcome = await Promise.allSettled([building(), solo('blackjack', 50, true), solo('uno', 20), solo('monopoly', 20), solo('deal', 20), solo('keyboard', 40, true), solo('trivia', 50, true), solo('territory', 50, true)])
  for (const { reason } of outcome) if (reason) { console.error(reason); process.exitCode = 1 }
  if (errors.length) { console.error(errors); process.exitCode = 1 }
  if (!process.exitCode) console.log('All phone checks passed.')
} finally { await browser.close(); await server.close() }
