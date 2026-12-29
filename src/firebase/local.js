// Demo mode: the same database and sign-in calls, kept in this browser's storage.
// Each tab is a separate player, so two tabs can play together. Nothing here is secure or shared online.
import { ADMIN_EMAIL } from '../data/catalog.js'

const DB = 'office-demo-db', LOGINS = 'office-demo-logins', SESSION = 'office-demo-session'
const load = (store, name) => { try { return JSON.parse(store.getItem(name)) || {} } catch { return {} } }
const parts = path => path.split('/').filter(Boolean)
const dig = (tree, path) => parts(path).reduce((node, part) => node?.[part], tree) ?? null
const resolve = value => value?.['.sv'] ? Date.now()
  : value && typeof value === 'object' ? Object.fromEntries(Object.entries(value).map(([k, v]) => [k, resolve(v)])) : value
function prune(node) {
  if (!node || typeof node !== 'object') return node ?? null
  const entries = Object.entries(node).map(([k, v]) => [k, prune(v)]).filter(([, v]) => v !== null)
  return entries.length ? Object.fromEntries(entries) : null
}
function put(tree, path, value) {
  const keys = parts(path)
  const last = keys.pop()
  let node = tree
  for (const part of keys) node = node[part] = node[part] && typeof node[part] === 'object' ? node[part] : {}
  node[last] = resolve(value)
}
const watchers = new Set()
const emit = () => {
  const tree = load(localStorage, DB)
  for (const item of [...watchers]) {
    const value = dig(tree, item.path), text = JSON.stringify(value)
    if (text !== item.text) { item.text = text; item.fn(value) }
  }
}
function commit(changes) {
  const tree = load(localStorage, DB)
  for (const [path, value] of Object.entries(changes)) put(tree, path, value)
  localStorage.setItem(DB, JSON.stringify(prune(tree) || {}))
  queueMicrotask(emit)
}
const merged = (base, value) => Object.fromEntries(Object.entries(value).map(([k, v]) => [`${base}/${k}`, v]))
const goodbyes = new Map()
if (typeof window !== 'undefined') {
  addEventListener('storage', event => { if (event.key === DB) emit() })
  addEventListener('pagehide', () => { for (const changes of goodbyes.values()) commit(changes) })
}
export const database = {
  watchLast(path, count, fn) {
    return database.watch(path, value => fn(value && Object.fromEntries(Object.entries(value).slice(-count))))
  },
  watch(path, fn) {
    if (path.startsWith('.info/')) { queueMicrotask(() => fn(path.endsWith('connected') ? true : 0)); return () => {} }
    const item = { path, fn, text: undefined }
    watchers.add(item)
    queueMicrotask(() => { if (watchers.has(item)) emit() })
    return () => watchers.delete(item)
  },
  read: async path => dig(load(localStorage, DB), path),
  write: async (path, value) => commit({ [path]: value }),
  patch: async (path, value) => commit(merged(path, value)),
  async transact(path, fn) {
    const value = fn(dig(load(localStorage, DB), path))
    if (value !== undefined) commit({ [path]: value })
  },
  key: () => `-${crypto.randomUUID().replaceAll('-', '').slice(0, 19)}`,
  disconnect: path => ({
    remove: async () => { goodbyes.set(path, { [path]: null }) },
    update: async value => { goodbyes.set(path, merged(path, value)) },
    cancel: async () => { goodbyes.delete(path) },
  }),
  stamp: () => ({ '.sv': 'timestamp' }),
}

const hex = buffer => [...new Uint8Array(buffer)].map(byte => byte.toString(16).padStart(2, '0')).join('')
async function hash(password, salt) {
  const text = new TextEncoder()
  const material = await crypto.subtle.importKey('raw', text.encode(password), 'PBKDF2', false, ['deriveBits'])
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: text.encode(salt), iterations: 60_000 }, material, 256))
}
async function saveLogin(email, password, uid = `demo${hex(crypto.getRandomValues(new Uint8Array(8)))}`) {
  const salt = hex(crypto.getRandomValues(new Uint8Array(12)))
  const entry = { uid, salt, hash: await hash(password, salt) }
  localStorage.setItem(LOGINS, JSON.stringify({ ...load(localStorage, LOGINS), [email]: entry }))
  return { uid, email }
}
const failure = code => Object.assign(new Error(code), { code })
let listener = () => {}
const enter = user => { sessionStorage.setItem(SESSION, JSON.stringify(user)); listener(user) }
async function verify(email, password) {
  let entry = load(localStorage, LOGINS)[email]
  if (!entry && email === ADMIN_EMAIL) { await saveLogin(email, 'DemoX', 'demoadmin'); entry = load(localStorage, LOGINS)[email] }
  if (!entry || entry.hash !== await hash(password, entry.salt)) throw failure('auth/invalid-credential')
  return { uid: entry.uid, email }
}
export const accounts = {
  onUser(fn) { listener = fn; const saved = load(sessionStorage, SESSION); queueMicrotask(() => fn(saved.uid ? saved : null)) },
  async create(email, password) {
    const user = await saveLogin(email, password)
    sessionStorage.setItem(SESSION, JSON.stringify(user))
    return user
  },
  announce: () => listener(load(sessionStorage, SESSION)),
  async signIn(email, password) { enter(await verify(email, password)) },
  async signOut() { sessionStorage.removeItem(SESSION); listener(null) },
  async discard() { sessionStorage.removeItem(SESSION) },
  async changePassword(oldPassword, newPassword) {
    const { email, uid } = load(sessionStorage, SESSION)
    await verify(email, oldPassword)
    await saveLogin(email, newPassword, uid)
  },
  async createFor(email, password, use) { await use((await saveLogin(email, password)).uid) },
}
