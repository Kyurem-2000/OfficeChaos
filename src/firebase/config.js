import { deleteApp, initializeApp } from 'firebase/app'
import { connectAuthEmulator, getAuth, inMemoryPersistence, initializeAuth } from 'firebase/auth'
import { connectDatabaseEmulator, getDatabase } from 'firebase/database'

const env = import.meta.env
const emulated = env.VITE_USE_EMULATORS === 'true'
const config = emulated ? {
  apiKey: 'demo-office-chaos',
  authDomain: 'demo-office-chaos.firebaseapp.com',
  databaseURL: 'https://demo-office-chaos-default-rtdb.firebaseio.com',
  projectId: 'demo-office-chaos',
  appId: '1:123456789:web:officechaos',
} : {
  apiKey: env.VITE_FIREBASE_API_KEY,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  databaseURL: env.VITE_FIREBASE_DATABASE_URL,
  projectId: env.VITE_FIREBASE_PROJECT_ID,
  appId: env.VITE_FIREBASE_APP_ID,
}
const useEmulator = auth => connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })

export const configured = Object.values(config).every(Boolean)
const app = configured ? initializeApp(config) : null
export const auth = app ? getAuth(app) : null
export const db = app ? getDatabase(app) : null
if (configured && emulated) {
  useEmulator(auth)
  connectDatabaseEmulator(db, '127.0.0.1', 9000)
}
// A second, throwaway sign-in so the admin can create a login without being signed out.
export function sideAuth() {
  const side = initializeApp(config, `side-${Date.now()}`)
  const sideAuth = initializeAuth(side, { persistence: inMemoryPersistence })
  if (emulated) useEmulator(sideAuth)
  return { auth: sideAuth, close: () => deleteApp(side) }
}
