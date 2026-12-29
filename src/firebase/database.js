import { get, limitToLast, onDisconnect, onValue, push, query, ref, runTransaction, serverTimestamp, set, update } from 'firebase/database'
import { configured, db } from './config.js'
import * as local from './local.js'

const path = value => value ? ref(db, value) : ref(db)
const online = {
  watch: (key, fn, error) => onValue(path(key), snapshot => fn(snapshot.val()), error),
  watchLast: (key, count, fn, error) => onValue(query(path(key), limitToLast(count)), snapshot => fn(snapshot.val()), error),
  read: async key => (await get(path(key))).val(),
  write: (key, value) => set(path(key), value),
  patch: (key, value) => update(path(key), value),
  transact: (key, fn) => runTransaction(path(key), fn, { applyLocally: false }),
  key: location => push(path(location)).key,
  disconnect: key => onDisconnect(path(key)),
  stamp: serverTimestamp,
}
// Without Firebase settings the game runs in demo mode, saved in this browser only.
export const { watch, watchLast, read, write, patch, transact, key, disconnect, stamp } = configured ? online : local.database
