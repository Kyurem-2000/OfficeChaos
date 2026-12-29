// Makes the admin login: a random password (or your own) and a file that holds only its hash.
//   npm run admin:hash                  random password
//   npm run admin:hash -- "My password" your own, 12 characters or more
import { pbkdf2Sync, randomBytes, randomInt } from 'node:crypto'
import { writeFileSync } from 'node:fs'
import { ADMIN_EMAIL, ADMIN_KEY } from '../src/data/catalog.js'

const rounds = 100_000
const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789'
const password = process.argv[2] || Array.from({ length: 4 }, () => Array.from({ length: 5 }, () => letters[randomInt(letters.length)]).join('')).join('-')
if (password.length < 12) { console.error('Use at least 12 characters.'); process.exit(1) }
const salt = randomBytes(16)
const passwordHash = pbkdf2Sync(password, salt, rounds, 32, 'sha256').toString('base64')
writeFileSync(new URL('../admin-user.json', import.meta.url), `${JSON.stringify({ users: [{ localId: 'office-admin', email: ADMIN_EMAIL, emailVerified: true, passwordHash, salt: salt.toString('base64') }] }, null, 2)}\n`)
console.log(`Name in the game:  ${ADMIN_KEY}
Password:          ${password}
Password hash:     ${passwordHash}

The hash is saved in admin-user.json, which Git ignores. The password is not saved anywhere, so write it down.
Add the admin to Firebase with:

  npx firebase-tools auth:import admin-user.json --hash-algo=PBKDF2_SHA256 --rounds=${rounds} --project YOUR_PROJECT_ID`)
