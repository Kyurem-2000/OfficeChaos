// Plays the four card and board games at the same time, two browsers each, against the Auth and Database emulators.
import assert from 'node:assert/strict'
import { chromium } from '@playwright/test'
import { createServer } from 'vite'

if (process.env.VITE_USE_EMULATORS !== 'true') throw new Error('Set VITE_USE_EMULATORS=true and start the Auth and Database emulators.')
const port = 4181, url = `http://127.0.0.1:${port}/`, shots = process.env.SHOTS, errors = [], run = Date.now().toString(36).slice(-4)
const server = await createServer({ server: { host: '127.0.0.1', port, strictPort: true }, logLevel: 'error' })
await server.listen()
const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE })
const shot = (page, name) => shots && page.screenshot({ path: `${shots}/${name}.png` })
async function join(name, mobile, room) {
  const context = await browser.newContext(mobile ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 900 } })
  const page = await context.newPage()
  page.setDefaultTimeout(30_000)
  page.on('pageerror', error => errors.push(`${name}: ${error.message}`))
  page.on('console', message => { if (message.type() === 'warning' && /Error|undefined/.test(message.text())) errors.push(`${name}: ${message.text().slice(0, 300)}`) })
  await page.goto(room ? `${url}?room=${room}` : url)
  await page.locator('[data-action="mode"][data-value="register"]').click()
  await page.getByLabel('Name', { exact: true }).fill(name); await page.getByLabel('Password', { exact: true }).fill('secret-1'); await page.getByLabel('Password Again').fill('secret-1')
  await page.locator('form .primary').click()
  await page.locator('[data-action="enter"]').waitFor()
  return page
}
const open = page => page.locator('[data-action="enter"]').click()
const makeRoom = (page, game) => page.evaluate(async game => {
  const { createRoom } = await import('/src/systems/room-manager.js'), { auth } = await import('/src/firebase/config.js'), { read } = await import('/src/firebase/database.js')
  return createRoom(auth.currentUser.uid, await read(`players/${auth.currentUser.uid}`), game, Date.now())
}, game)
// Presses a random button that is allowed right now, the way an impatient player would.
const poke = page => page.evaluate(() => {
  const all = [...document.querySelectorAll('[data-table] [data-move]:not(:disabled), [data-table] .hand [data-ui]:not(:disabled)')].filter(item => !/^(offer|sell|mortgage)/.test(item.dataset.move || ''))
  const item = all[Math.floor(Math.random() * all.length)]
  item?.click()
  return Boolean(item)
}).catch(() => false)
const log = page => page.locator('.table-log').innerText()
async function table(game, title, seconds) {
  const host = await join(`${game}${run}A`, false), code = await makeRoom(host, game)
  await host.goto(`${url}?room=${code}`)
  await open(host)
  await host.getByRole('heading', { name: title }).waitFor()
  const guest = await join(`${game}${run}B`, true, code)
  await open(guest)
  await guest.locator('[data-action="ready"]').click()
  await host.locator('[data-action="start"]:not(:disabled)').click()
  for (const page of [host, guest]) await page.locator('[data-table] .seat').first().waitFor()
  await host.waitForFunction(() => document.querySelector('[data-turn-clock]').textContent)
  if (game === 'uno') await cheat(host, guest, code)
  const until = Date.now() + seconds * 1000
  let half = false
  while (Date.now() < until && !await host.locator('.result-panel').count()) {
    await Promise.all([poke(host), poke(guest)])
    await host.waitForTimeout(130)
    if (!half && Date.now() > until - seconds * 1000 + 4000) { half = true; await shot(host, `${game}-desktop`); await shot(guest, `${game}-phone`) }
  }
  await shot(host, `${game}-late`); await shot(guest, `${game}-late-phone`)
  const done = await host.locator('.result-panel').count()
  if (!done) { await host.waitForTimeout(900); assert.equal(await log(host), await log(guest), `${game}: both players see the same table`) }
  const wide = await guest.evaluate(() => document.querySelector('main').scrollWidth - document.querySelector('main').clientWidth)
  assert.ok(wide <= 1, `${game}: fits a phone (${wide}px too wide)`)
  console.log(`ok  ${title}: ${done ? `finished. ${(await host.locator('.podium').innerText()).replace(/\s+/g, ' ')}` : 'still going, both screens agree'}`)
  if (game === 'monopoly') await trade(host, guest)
  if (game === 'uno' && !done) await abandon(host, guest)
  return { host, guest, done }
}
async function trade(...pages) {
  for (const deadline = Date.now() + 25_000; ;) {
    assert.ok(Date.now() < deadline, 'a trade can be offered')
    const [from, to] = await pages[0].locator('[data-ui="trade:1"]:not(:disabled)').count() ? pages : [...pages].reverse()
    if (!await from.locator('[data-ui="trade:1"]:not(:disabled)').count() || !await from.locator('.deed-row').count()) { await Promise.all(pages.map(poke)); await from.waitForTimeout(150); continue }
    await from.locator('[data-ui="trade:1"]').click()
    if (!await from.locator('[data-field^="give"][type=checkbox]').count()) { await from.locator('[data-ui="trade:"]').click(); await poke(from); await from.waitForTimeout(150); continue }
    await from.locator('[data-field^="give"][type=checkbox]').first().check(); await from.locator('[data-field="getCash"]').fill('1'); await shot(from, 'monopoly-trade')
    await from.getByRole('button', { name: 'Send Offer' }).click()
    await to.getByRole('button', { name: 'Accept Trade' }).click()
    await from.getByText('accepts the trade').waitFor()
    return console.log('ok  Monopoly: a trade is offered and accepted')
  }
}
// One player closes the game and the other does nothing: the turn timer has to keep things moving.
async function abandon(host, guest) {
  await guest.context().close()
  // Passing after a drawn card adds nothing to the log, so watch whose turn it is as well.
  const look = () => document.querySelector('[data-turn]').innerText + document.querySelector('.table-log').innerText, before = await host.evaluate(look)
  await host.waitForFunction(text => document.querySelector('[data-turn]').innerText + document.querySelector('.table-log').innerText !== text, before, { timeout: 35_000 })
  console.log('ok  UNO: the turn timer moves the game on after a player leaves')
}
// What a player could try from the browser console. Every one of these must be refused.
async function cheat(host, guest, code) {
  const outcome = await guest.evaluate(async code => {
    const { read, write, stamp } = await import('/src/firebase/database.js'), { auth } = await import('/src/firebase/config.js')
    const { id } = await read(`rooms/${code}/active`), base = `rooms/${code}/matches/${id}`, me = auth.currentUser.uid, other = Object.keys((await read(`${base}/game`)).roster).find(uid => uid !== me)
    const attempt = (path, value) => write(path, value).then(() => 'accepted', () => 'refused')
    return {
      skipping: await attempt(`${base}/moves/m1005`, { by: me, n: 5, text: 'draw', at: stamp() }), numbering: await attempt(`${base}/moves/m1000`, { by: me, n: 1, text: 'draw', at: stamp() }), name: await attempt(`${base}/moves/m1000`, { by: other, n: 0, text: 'draw', at: stamp() }),
      time: await attempt(`${base}/moves/m1000`, { by: me, n: 0, text: 'draw', at: Date.now() + 90_000 }), result: await attempt(`${base}/result`, { points: { [me]: 100 }, winner: me, at: stamp() }), seed: await attempt(`${base}/game/seed`, 1),
      honest: await attempt(`${base}/moves/m1000`, { by: me, n: 0, text: 'catch', at: stamp() }), second: await attempt(`${base}/moves/m1001`, { by: me, n: 1, text: 'catch', at: stamp() }), rewriting: await attempt(`${base}/moves/m1000`, { by: me, n: 0, text: 'draw', at: stamp() }), erasing: await attempt(`${base}/moves/m1000`, null),
    }
  }, code)
  const { honest, second, ...bad } = outcome
  assert.deepEqual([honest, second], ['accepted', 'accepted']); assert.ok(Object.values(bad).every(value => value === 'refused'), JSON.stringify(bad))
  console.log('ok  the database refuses out-of-order, forged, rewritten and early results')
}
try {
  const results = await Promise.all([table('uno', 'UNO', 25), table('blackjack', 'Blackjack', 45), table('monopoly', 'Monopoly', 25), table('deal', 'Monopoly Deal', 25)])
  const { host, done } = results[1]
  assert.ok(done, 'Blackjack finishes')
  await host.waitForFunction(async () => { const { auth } = await import('/src/firebase/config.js'), { read } = await import('/src/firebase/database.js'); return (await read(`stats/${auth.currentUser.uid}`))?.played === 1 })
  console.log('ok  points are saved to the leaderboard')
  assert.deepEqual(errors, [])
  console.log('All checks passed.')
} finally { if (errors.length) console.error(errors); await browser.close(); await server.close() }
