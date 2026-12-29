import {
  createUserWithEmailAndPassword, deleteUser, EmailAuthProvider, onAuthStateChanged, reauthenticateWithCredential,
  signInWithEmailAndPassword, signOut, updatePassword,
} from 'firebase/auth'
import { auth, configured, sideAuth } from './config.js'
import { accounts as local } from './local.js'

let holding = false // While a new account is being set up, wait to announce it.
let listener = () => {}
const plain = user => user ? { uid: user.uid, email: user.email } : null
const online = {
  onUser(fn) { listener = fn; onAuthStateChanged(auth, user => { if (!holding) fn(plain(user)) }) },
  async create(email, password) {
    holding = true
    try { return plain((await createUserWithEmailAndPassword(auth, email, password)).user) }
    catch (error) { holding = false; throw error }
  },
  announce() { holding = false; listener(plain(auth.currentUser)) },
  signIn: (email, password) => signInWithEmailAndPassword(auth, email, password),
  signOut: () => signOut(auth),
  async discard() {
    try { await deleteUser(auth.currentUser) } catch { await signOut(auth) }
    holding = false
  },
  async changePassword(oldPassword, newPassword) {
    const user = auth.currentUser
    await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, oldPassword))
    await updatePassword(user, newPassword)
  },
  async createFor(email, password, use) {
    const side = sideAuth()
    try {
      const { user } = await createUserWithEmailAndPassword(side.auth, email, password)
      try { await use(user.uid) } catch (error) { await deleteUser(user).catch(() => {}); throw error }
    } finally { await side.close() }
  },
}
export const accounts = configured ? online : local
