import { accounts } from '../firebase/auth.js'
import { patch, read, stamp } from '../firebase/database.js'
import { ADMIN_EMAIL, ADMIN_KEY, allItems, DEFAULT_PASSWORD, defaultLook, LOGIN_DOMAIN, menu, SOLO_DAILY_CAP, SOLO_GAP_MS, SOLO_MAX, UTC_OFFSET_HOURS } from '../data/catalog.js'

export const namePattern = /^[A-Za-z0-9][A-Za-z0-9 _-]{1,15}$/
export const nameKey = name => name.trim().toLowerCase().replaceAll(' ', '_')
const token = () => Array.from(crypto.getRandomValues(new Uint8Array(10)), byte => byte.toString(16).padStart(2, '0')).join('')
const emailFor = login => `${login}@${LOGIN_DOMAIN}`
const messages = {
  'auth/invalid-credential': 'Wrong name or password.', 'auth/wrong-password': 'Wrong name or password.', 'auth/user-not-found': 'Wrong name or password.',
  'auth/too-many-requests': 'Too many tries. Wait a few minutes, then try again.', 'auth/weak-password': 'Use at least 6 characters for the password.',
  'auth/network-request-failed': 'No connection. Check the internet and try again.', 'auth/operation-not-allowed': 'Email/Password sign-in is not enabled in Firebase yet. See the README.',
}
const friendly = error => messages[error.code] ? new Error(messages[error.code]) : error
const denied = error => /permission.denied/i.test(`${error.code} ${error.message}`)

export async function register(name, password, look = {}) {
  name = name.trim()
  if (!namePattern.test(name)) throw new Error('Names are 2 to 16 letters, numbers, spaces, - or _.')
  if (password.length < 6) throw new Error('Use at least 6 characters for the password.')
  const key = nameKey(name)
  const taken = new Error(`“${name}” is already taken. Pick another name.`)
  if (key === ADMIN_KEY || await read(`names/${key}`)) throw taken
  const login = token()
  try {
    const { uid } = await accounts.create(emailFor(login), password)
    try {
      const used = new Set(Object.values(await read('players') || {}).map(player => player.desk))
      let desk = 0
      while (used.has(desk)) desk++
      await patch('', {
        [`names/${key}`]: { uid, login },
        [`players/${uid}`]: { name, key, joined: stamp(), desk, look: { ...defaultLook, ...look } },
      })
    } catch (error) {
      await accounts.discard()
      throw denied(error) ? taken : error
    }
    accounts.announce()
  } catch (error) { throw friendly(error) }
}
export async function login(name, password) {
  const key = nameKey(name)
  try {
    if (key === ADMIN_KEY) return await accounts.signIn(ADMIN_EMAIL, password)
    const entry = namePattern.test(name.trim()) && await read(`names/${key}`)
    if (!entry) throw new Error('Wrong name or password.')
    await accounts.signIn(emailFor(entry.login), password)
  } catch (error) { throw friendly(error) }
}
export async function ensureAdmin(uid) {
  if (await read(`players/${uid}`)) return
  await patch('', {
    [`names/${ADMIN_KEY}`]: { uid, login: ADMIN_KEY },
    [`players/${uid}`]: { name: 'admin', key: ADMIN_KEY, joined: stamp(), desk: 0, look: { ...defaultLook, shirt: 'sh9', hat: 'crown' } },
  })
}
export async function changePassword(uid, oldPassword, newPassword) {
  if (newPassword.length < 6) throw new Error('Use at least 6 characters for the password.')
  try { await accounts.changePassword(oldPassword, newPassword) } catch (error) { throw friendly(error) }
  await patch(`wallets/${uid}`, { mustChange: null })
}

// Admin tools. Browsers can't change someone else's password, so a reset makes a new login
// with the default password and moves everything the player owns onto it. The old one stops working.
export async function resetPassword(uid) {
  const [player, wallet, stats] = await Promise.all(['players', 'wallets', 'stats'].map(place => read(`${place}/${uid}`)))
  const login = token()
  await accounts.createFor(emailFor(login), DEFAULT_PASSWORD, next => patch('', {
    [`names/${player.key}`]: { uid: next, login },
    [`players/${next}`]: player, [`players/${uid}`]: null,
    [`wallets/${next}`]: { ...wallet, mustChange: true }, [`wallets/${uid}`]: null,
    [`stats/${next}`]: stats, [`stats/${uid}`]: null,
    [`world/${uid}`]: null,
  }))
}
export const deletePlayer = (uid, player) => patch('', {
  [`names/${player.key}`]: null, [`players/${uid}`]: null, [`wallets/${uid}`]: null, [`stats/${uid}`]: null, [`world/${uid}`]: null,
})
export const grant = (uid, wallet, amount) => patch(`wallets/${uid}`, { bonus: (wallet?.bonus || 0) + amount })

export const buy = (uid, id, wallet, admin) => patch(`wallets/${uid}`, {
  [`owned/${id}`]: true, last: id, spent: (wallet?.spent || 0) + (admin ? 0 : allItems[id].price),
})
export const wear = (uid, look) => patch(`players/${uid}`, { look })
export const eat = (uid, id, wallet, admin, slot) => patch('', {
  [`players/${uid}/food/s${slot}`]: { id, at: stamp() },
  [`wallets/${uid}/last`]: 'food', [`wallets/${uid}/spent`]: (wallet?.spent || 0) + (admin ? 0 : menu[id].price),
})
export const soloDay = now => Math.floor((now + UTC_OFFSET_HOURS * 3_600_000) / 86_400_000)
export async function soloReward(uid, points, wallet, admin, now) {
  const solo = wallet?.solo || {}
  const day = soloDay(now)
  const today = solo.day === day ? solo.today : 0
  const gain = Math.min(points, SOLO_MAX, admin ? SOLO_MAX : SOLO_DAILY_CAP - today)
  if (gain <= 0 || (solo.at && now - solo.at < SOLO_GAP_MS)) return 0
  await patch(`wallets/${uid}`, { solo: { total: (solo.total || 0) + gain, today: today + gain, day, at: stamp() } })
  return gain
}
