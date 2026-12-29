// Plays the real game in several browsers against the Auth and Database emulators.
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { chromium, expect } from '@playwright/test'
import { createServer } from 'vite'

const url = 'http://127.0.0.1:4179/', shots = process.env.SHOTS
const errors = [], people = []
let browser
const server = await createServer({ server: { host: '127.0.0.1', port: 4179, strictPort: true }, logLevel: 'error' })
const step = text => console.log(`ok  ${text}`)

async function open(name, mobile = false) {
  const context = await browser.newContext(mobile ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 720 } })
  const page = await context.newPage()
  page.on('pageerror', error => errors.push(`${name}: ${error.message}`))
  page.on('console', message => { if (/permission_denied/i.test(message.text())) console.error(`    ${name}: ${message.text().slice(0, 200)}`) })
  await page.goto(url)
  await page.getByRole('button', { name: 'New player' }).waitFor()
  const person = { page, context, name }
  people.push(person)
  return person
}
async function fillLogin({ page }, name, password, fresh) {
  await page.locator('[data-action="mode"]', { hasText: fresh ? 'New player' : 'Log in' }).click()
  await page.getByLabel('Name', { exact: true }).fill(name)
  await page.getByLabel('Password', { exact: true }).fill(password)
  if (fresh) await page.getByLabel('Password again').fill(password)
  await page.locator('form .primary').click()
}
const greeting = ({ page }, name) => page.getByRole('heading', { name: `Hi, ${name}` }).waitFor()
async function enter({ page }) {
  await page.locator('[data-action="enter"]').click()
  await page.locator('#world canvas').waitFor()
  await page.waitForTimeout(900)
  if (await page.getByRole('heading', { name: 'Welcome to the office' }).count()) await page.locator('#closer').click()
}
// Finds a route on the real map and presses the real keys.
async function walk({ page }, x, y) {
  await page.evaluate(async ([x, y]) => {
    const { DIRS, walkable } = await import('/src/world/maps.js')
    const { auth } = await import('/src/firebase/config.js')
    const { read } = await import('/src/firebase/database.js')
    const uid = auth.currentUser.uid, codes = ['ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowUp']
    const pause = ms => new Promise(resolve => setTimeout(resolve, ms))
    await pause(300)
    const start = await read(`world/${uid}`), from = new Map([[`${start.x},${start.y}`, null]]), queue = [[start.x, start.y]]
    while (queue.length && !from.has(`${x},${y}`)) {
      const [a, b] = queue.shift()
      DIRS.forEach(([dx, dy], dir) => { const key = `${a + dx},${b + dy}`; if (!from.has(key) && walkable(start.floor, a + dx, b + dy)) { from.set(key, [`${a},${b}`, dir]); queue.push([a + dx, b + dy]) } })
    }
    const route = []
    for (let at = from.get(`${x},${y}`); at; at = from.get(at[0])) route.unshift(at[1])
    let [cx, cy] = [start.x, start.y]
    for (const dir of route) {
      cx += DIRS[dir][0]; cy += DIRS[dir][1]
      dispatchEvent(new KeyboardEvent('keydown', { code: codes[dir] }))
      await pause(60)
      dispatchEvent(new KeyboardEvent('keyup', { code: codes[dir] }))
      await pause(190)
    }
    await pause(350)
  }, [x, y])
}
const press = ({ page }, key) => page.keyboard.press(key, { delay: 50 })
const record = person => person.page.evaluate(async () => { const { auth } = await import('/src/firebase/config.js'); const { read } = await import('/src/firebase/database.js'); return { uid: auth.currentUser.uid, ...await read(`world/${auth.currentUser.uid}`) } })
const cash = async ({ page }) => Number((await page.locator('#cash').innerText()).replace(/\D/g, ''))
const shot = async ({ page }, name) => { if (shots) await page.screenshot({ path: `${shots}/${name}.png` }) }
const nav = ({ page }, name) => page.getByRole('navigation').getByRole('button', { name }).click()
const close = ({ page }) => page.locator('#closer').click()
async function lift(person, floor) {
  await walk(person, 22, 2); await press(person, 'ArrowUp')
  await person.page.getByRole('button', { name: ['Ground floor', 'Level 1', 'Level 2'][floor] }).click()
  await person.page.waitForTimeout(900)
  assert.equal((await record(person)).floor, floor)
}

try {
  if (process.env.VITE_USE_EMULATORS !== 'true') throw new Error('Set VITE_USE_EMULATORS=true and start the Auth and Database emulators.')
  await server.listen()
  const systemChrome = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
  const fallback = !existsSync(chromium.executablePath()) && existsSync(systemChrome) ? systemChrome : undefined
  browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || fallback })

  // The admin account is made outside the game, the way the README describes.
  await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: 'admin@officechaos.example.com', password: 'test-admin-1' }) })
  const boss = await open('boss')
  await fillLogin(boss, 'admin', 'wrong-one'); await boss.page.getByText('Wrong name or password.').waitFor()
  await fillLogin(boss, 'admin', 'test-admin-1'); await greeting(boss, 'admin')
  await nav(boss, 'Admin')
  await boss.page.locator('[name="openHour"]').selectOption('0'); await boss.page.locator('[name="closeHour"]').selectOption('24')
  await boss.page.getByRole('button', { name: 'Save hours' }).click(); await boss.page.getByText('Office hours saved.').waitFor()
  step('admin signs in and changes office hours')

  const [ada, bo] = [await open('ada'), await open('bo', true)]
  await fillLogin(ada, 'Ada Lee X', 'secret-ada', true); await greeting(ada, 'Ada Lee X')
  await fillLogin(bo, 'ada LEE x', 'secret-bob', true); await bo.page.getByText('already taken').waitFor()
  await fillLogin(bo, 'Admin', 'secret-bob', true); await bo.page.getByText('already taken').waitFor()
  await fillLogin(bo, 'Bo', 'secret-bob', true); await greeting(bo, 'Bo')
  step('players register, and a name can only be used once')

  await enter(ada); await enter(bo)
  await shot(ada, 'lobby'); await shot(bo, 'phone')
  assert.equal((await record(ada)).floor, 0)
  await walk(ada, 26, 1); await ada.page.waitForTimeout(700)
  assert.equal((await record(ada)).floor, 1, 'stairs go up')
  await walk(ada, 27, 1); await ada.page.waitForTimeout(700)
  assert.equal((await record(ada)).floor, 0, 'stairs go down')
  step('stairs work both ways')

  const before = await cash(ada)
  await walk(ada, 6, 6); await press(ada, 'ArrowUp'); await ada.page.locator('#prompt', { hasText: 'Order food' }).waitFor(); await press(ada, 'e')
  await ada.page.locator('[data-value="kopi"]').waitFor(); await shot(ada, 'cafe'); await ada.page.locator('[data-value="kopi"]').click()
  await expect.poll(() => cash(ada)).toBe(before - 10)
  await walk(ada, 42, 6); await press(ada, 'ArrowUp'); await press(ada, 'e')
  await ada.page.getByRole('heading', { name: 'Wardrobe' }).waitFor()
  await expect(ada.page.locator('[data-value="sh5"]')).toBeDisabled()
  step('food costs points, and clothes you cannot afford are locked')

  await boss.page.locator('tr', { hasText: 'Ada Lee X' }).getByRole('button').click()
  await boss.page.getByLabel('Points to add or take away').fill('500'); await boss.page.getByRole('button', { name: 'Give points' }).click()
  await expect.poll(() => cash(ada)).toBe(before + 490)
  await ada.page.locator('[data-value="sh10"]').click(); await expect(ada.page.locator('[data-value="sh10"]')).toHaveText(/Wearing/)
  await ada.page.getByRole('button', { name: 'Hats' }).click(); await ada.page.locator('[data-value="cat"]').click(); await expect(ada.page.locator('[data-value="cat"]')).toHaveText(/Wearing/)
  assert.equal(await cash(ada), before + 490 - 180 - 220)
  await shot(ada, 'wardrobe'); await close(ada)
  step('admin gives points, and bought clothes are worn')

  await lift(ada, 1); await lift(bo, 1)
  await walk(ada, 19, 16); await press(ada, 'ArrowUp'); await ada.page.locator('#prompt', { hasText: 'Keyboard Racing' }).waitFor(); await shot(ada, 'pantry'); await press(ada, 'e')
  await ada.page.getByRole('heading', { name: 'Keyboard Racing' }).waitFor()
  await walk(bo, 20, 16)
  assert.equal((await record(ada)).status, 1, 'gaming shows red')
  await shot(bo, 'phone-red')
  await press(bo, 'ArrowUp'); await bo.page.locator('#use').tap()
  await bo.page.getByRole('button', { name: 'I’m ready' }).click()
  await expect(ada.page.getByRole('button', { name: 'Start Keyboard Racing' })).toBeEnabled(); await shot(ada, 'table')
  await ada.page.getByRole('button', { name: 'Start Keyboard Racing' }).click()
  const sentence = await ada.page.locator('blockquote').innerText()
  await expect(ada.page.getByLabel('Your typing lane')).toBeEnabled({ timeout: 12000 })
  await ada.page.getByLabel('Your typing lane').fill(sentence); await bo.page.getByLabel('Your typing lane').fill(sentence)
  await ada.page.getByRole('heading', { name: 'Ada Lee X wins!' }).waitFor({ timeout: 20000 }); await shot(ada, 'result')
  await expect.poll(() => cash(ada)).toBe(before + 490 - 400 + 100); await expect.poll(() => cash(bo)).toBe(50 + 80)
  step('two players meet at a machine, play, and both earn points')
  await ada.page.getByRole('button', { name: 'Back to the table' }).click()
  for (const person of [ada, bo]) await person.page.getByRole('button', { name: 'Leave table' }).click()
  await expect.poll(async () => (await record(ada)).status).toBe(0)

  await walk(ada, 29, 23); await press(ada, 'ArrowUp'); await press(ada, 'e')
  for (let i = 0; i < 5; i++) { await ada.page.waitForFunction(() => { const zone = document.querySelector('.toss-zone').getBoundingClientRect(), marker = document.querySelector('.toss-marker').getBoundingClientRect(), button = document.querySelector('[data-throw]'); const middle = zone.left + zone.width / 2; if (button.disabled || Math.abs(marker.left + 3 - middle) > zone.width * .3) return false; button.click(); return true }, null, { polling: 'raf' }) }
  await ada.page.getByText(/points for you/).waitFor(); await ada.page.getByRole('button', { name: 'Back to the office' }).click()
  step('solo machine pays points')

  await lift(ada, 2); await walk(ada, 19, 23); await press(ada, 'ArrowUp'); await ada.page.locator('#prompt', { hasText: 'Memory Files' }).waitFor(); await shot(ada, 'level2')
  await walk(ada, 24, 12); await shot(ada, 'level2-pantry')
  step('Level 2 has its own games')

  const boId = (await record(bo)).uid
  await bo.context.close()
  await expect.poll(async () => boss.page.evaluate(async id => { const { read } = await import('/src/firebase/database.js'); const r = await read(`world/${id}`); return r && !r.live && r.status === 2 }, boId)).toBe(true)
  await enter(boss.page.url() && await (async () => { await boss.page.locator('.brand').click(); return boss })())
  await lift(boss, 1)
  const seat = await boss.page.evaluate(async id => { const { read } = await import('/src/firebase/database.js'); const { deskFor } = await import('/src/world/maps.js'); const desk = deskFor((await read(`players/${id}`)).desk), r = await read(`world/${id}`); return [desk.x, desk.y, desk.floor, r.x, r.y, r.floor] }, boId)
  assert.deepEqual(seat.slice(0, 3), seat.slice(3))
  await walk(boss, 3, 21); await shot(boss, 'lab')
  step('going offline seats the character at their own lab desk, shown as working')

  await nav(boss, 'Coworkers'); await shot(boss, 'people'); await nav(boss, 'Leaderboard'); await boss.page.getByText('1 win ·').waitFor(); await nav(boss, 'Admin')
  await boss.page.locator('tr', { hasText: 'Bo' }).getByRole('button').click(); await shot(boss, 'admin')
  await boss.page.getByRole('button', { name: 'Reset password' }).click(); await boss.page.getByRole('button', { name: /Confirm: reset/ }).click()
  await boss.page.getByText('can now log in with the default password').waitFor()
  const bo2 = await open('bo again')
  await fillLogin(bo2, 'Bo', 'secret-bob'); await bo2.page.getByText('Wrong name or password.').waitFor()
  await fillLogin(bo2, 'bo', 'Centific'); await greeting(bo2, 'Bo')
  assert.equal(await cash(bo2), 130)
  await bo2.page.getByRole('button', { name: 'Choose a new one' }).click()
  await bo2.page.getByLabel('Current password').fill('Centific'); await bo2.page.getByLabel('New password').fill('brand-new-1'); await bo2.page.getByRole('button', { name: 'Save password' }).click()
  await bo2.page.getByText('Password changed.').waitFor(); await nav(bo2, 'Settings'); await greeting(bo2, 'Bo')
  assert.equal(await bo2.page.getByText('Your password was reset').count(), 0)
  step('reset to the default password keeps points, and the player picks a new one')

  await enter(bo2)
  await boss.page.locator('tr', { hasText: 'Bo' }).getByRole('button').click()
  await boss.page.getByRole('button', { name: 'Delete player' }).click(); await boss.page.getByRole('button', { name: /Confirm: delete/ }).click()
  await bo2.page.getByRole('button', { name: 'New player' }).waitFor()
  await fillLogin(bo2, 'Bo', 'brand-new-1'); await bo2.page.getByText('Wrong name or password.').waitFor()
  await fillLogin(bo2, 'Bo', 'someone-else', true); await greeting(bo2, 'Bo'); assert.equal(await cash(bo2), 50)
  step('a deleted player is signed out, and the name is free again')

  await enter(bo2); await lift(ada, 0)
  await walk(ada, 24, 22); await press(ada, 'ArrowDown'); await ada.page.getByRole('button', { name: 'Go home' }).click(); await greeting(ada, 'Ada Lee X')
  assert.equal((await record(ada)).floor, undefined)
  step('leaving by the front door removes the character')

  await enter(ada)
  const hour = new Date(Date.now() + 8 * 3_600_000).getUTCHours()
  if (hour > 0) {
    await boss.page.locator('[name="openHour"]').selectOption('0'); await boss.page.locator('[name="closeHour"]').selectOption(String(hour)); await boss.page.getByRole('button', { name: 'Save hours' }).click()
    const gus = await open('gus'); await fillLogin(gus, 'Gus', 'secret-gus', true); await greeting(gus, 'Gus'); await enter(gus)
    const gusId = (await record(gus)).uid
    await gus.context.close()
    const inWorld = id => boss.page.evaluate(async id => { const { read } = await import('/src/firebase/database.js'); return Boolean(await read(`world/${id}`)) }, id)
    await expect.poll(() => inWorld(gusId)).toBe(false)
    step('after hours: players can still come in, and going offline clears them')
    for (let i = 0; i < 26; i++) { await press(ada, i % 2 ? 'ArrowLeft' : 'ArrowRight'); await ada.page.waitForTimeout(5000) }
    await greeting(bo2, 'Bo')
    assert.equal((await record(bo2)).floor, undefined); assert.equal((await record(ada)).live, true)
    await enter(bo2); assert.equal((await record(bo2)).live, true)
    assert.equal((await record(boss)).live, true, 'an idle admin stays')
    step('after hours: the idle player is sent home, the active one stays, and the idle one can return')
  }

  // The other four games
  await boss.page.locator('[name="openHour"]').selectOption('0'); await boss.page.locator('[name="closeHour"]').selectOption('24'); await boss.page.getByRole('button', { name: 'Save hours' }).click()
  const cam = await open('cam'), dev = await open('dev')
  await fillLogin(cam, 'Cam', 'secret-cam', true); await greeting(cam, 'Cam'); await fillLogin(dev, 'Dev', 'secret-dev', true); await greeting(dev, 'Dev')
  const crew = [ada, bo2, cam, dev], title = { trivia: 'Brain Battle', territory: 'Territory Wars', draw: 'Draw & Betray', impostor: 'Office Impostor' }
  for (const person of [cam, dev]) await enter(person)
  for (const person of crew) await lift(person, 1)
  const sit = async (team, game, x, y) => {
    for (const person of team) { await walk(person, x, y); await press(person, 'ArrowUp'); await person.page.locator('#prompt', { hasText: title[game] }).waitFor(); await press(person, 'e'); await person.page.getByRole('heading', { name: title[game] }).waitFor() }
    for (const person of team.slice(1)) await person.page.getByRole('button', { name: 'I’m ready' }).click()
    await expect(team[0].page.getByRole('button', { name: `Start ${title[game]}` })).toBeEnabled(); await team[0].page.getByRole('button', { name: `Start ${title[game]}` }).click()
    await team[0].page.getByText(/Starting in/).waitFor()
  }
  const stand = team => Promise.all(team.map(async person => { await person.page.locator('.result-panel').waitFor({ timeout: 80000 }); await person.page.getByRole('button', { name: 'Leave table' }).click(); await person.page.locator('.panel-open').waitFor({ state: 'detached' }) }))
  await Promise.all([
    (async () => {
      await sit([ada, bo2], 'trivia', 29, 16)
      for (let i = 0; i < 3; i++) { await ada.page.getByText(`Question ${i + 1}/3`).waitFor({ timeout: 15000 }); await expect(ada.page.locator('.answer').first()).toBeEnabled({ timeout: 9000 }); await ada.page.locator('.answer').first().click(); await ada.page.getByText('Answer locked in.').waitFor() }
      await stand([ada, bo2])
    })(),
    (async () => {
      await sit([cam, dev], 'territory', 19, 23)
      await cam.page.locator('[data-tile="0"]').click({ timeout: 9000 }); await dev.page.getByRole('button', { name: 'Tile 1, owned by Cam' }).waitFor()
      await cam.page.getByRole('heading', { name: 'Cam wins!' }).waitFor({ timeout: 60000 }); await stand([cam, dev])
    })(),
  ])
  step('Brain Battle and Territory Wars')
  for (const person of crew) await lift(person, 2)
  await sit([ada, bo2], 'draw', 19, 16)
  const drawer = await Promise.any([ada, bo2].map(person => person.page.getByText(/^Draw: /).waitFor({ timeout: 15000 }).then(() => person))), guesser = drawer === ada ? bo2 : ada
  const secret = (await drawer.page.getByText(/^Draw: /).innerText()).slice(6), box = await drawer.page.locator('.whiteboard').boundingBox()
  await drawer.page.mouse.move(box.x + 40, box.y + 40); await drawer.page.mouse.down(); await drawer.page.mouse.move(box.x + 200, box.y + 120, { steps: 8 }); await drawer.page.mouse.up()
  await guesser.page.waitForFunction(() => document.querySelector('.whiteboard').getContext('2d').getImageData(0, 0, 600, 330).data.some(Boolean))
  await guesser.page.getByLabel('Your guess').fill(secret); await guesser.page.getByRole('button', { name: 'Guess', exact: true }).click()
  await guesser.page.getByText(`The secret word was ${secret}.`).waitFor({ timeout: 60000 }); await stand([ada, bo2])
  await sit(crew, 'impostor', 29, 16)
  const mole = await Promise.any(crew.map(person => person.page.getByText(/^Your role: impostor/).waitFor({ timeout: 15000 }).then(() => person)))
  const moleName = { ada: 'Ada Lee X', 'bo again': 'Bo', cam: 'Cam', dev: 'Dev' }[mole.name]
  await Promise.all(crew.filter(person => person !== mole).map(({ page }) => page.locator('[data-target]', { hasText: moleName }).click({ timeout: 45000 })))
  await crew[0].page.getByText(`The impostor was ${moleName}.`).waitFor({ timeout: 60000 }); await stand(crew)
  step('Draw & Betray and Office Impostor')
  assert.deepEqual(errors, [])
  console.log('All checks passed.')
} catch (error) {
  for (const { page, name } of people) if (!page.isClosed()) { console.error(`${name}: ${(await page.locator('body').innerText()).slice(0, 500)}`); await page.screenshot({ path: `${shots || '.'}/fail-${name.replace(' ', '')}.png` }).catch(() => {}) }
  console.error(errors)
  throw error
} finally {
  await browser?.close()
  await server.close()
}
