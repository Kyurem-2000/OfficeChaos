// Shared by the game and by scripts/build-rules.mjs, so prices are enforced by the database too.
// After changing anything here run: npm run rules, then publish database.rules.json again.
export const ADMIN_KEY = 'admin'
export const LOGIN_DOMAIN = 'officechaos.example.com' // Reserved domain: no mail can ever be sent to it.
export const ADMIN_EMAIL = `${ADMIN_KEY}@${LOGIN_DOMAIN}`
export const DEFAULT_PASSWORD = 'Centific'

export const UTC_OFFSET_HOURS = 8 // Office clock: Singapore / Kuala Lumpur time.
export const OPEN_HOUR = 7
export const CLOSE_HOUR = 18

export const WELCOME_POINTS = 50
export const SOLO_MAX = 25
export const SOLO_DAILY_CAP = 200
export const SOLO_GAP_MS = 10_000

const item = (name, price, extra = {}) => ({ name, price, ...extra })
export const wardrobe = {
  skin: { title: 'Skin', items: {
    sk1: item('Porcelain', 0, { color: '#ffdcc2' }), sk2: item('Peach', 0, { color: '#f6c19a' }), sk3: item('Honey', 0, { color: '#e0a26f' }),
    sk4: item('Caramel', 0, { color: '#bd7a4a' }), sk5: item('Umber', 0, { color: '#8d5534' }), sk6: item('Espresso', 0, { color: '#5f3a28' }),
  } },
  hair: { title: 'Hair', items: {
    ha1: item('Short', 0), ha2: item('Long', 0), ha3: item('Bun', 0), ha4: item('Spiky', 0), ha5: item('Bald', 0),
  } },
  tint: { title: 'Hair colour', items: {
    ti1: item('Ink', 0, { color: '#2f2a3d' }), ti2: item('Brown', 0, { color: '#6d4230' }), ti3: item('Blonde', 0, { color: '#e2b04f' }),
    ti4: item('Ginger', 0, { color: '#c75f2e' }), ti5: item('Silver', 0, { color: '#b9bdcf' }), ti6: item('Pink', 0, { color: '#ea7bbd' }),
  } },
  shirt: { title: 'Shirts', items: {
    sh1: item('White shirt', 0, { color: '#eef0f8' }), sh2: item('Navy tee', 0, { color: '#3f5aa8' }), sh3: item('Olive tee', 0, { color: '#75924a' }), sh4: item('Rose tee', 0, { color: '#d86a86' }),
    sh5: item('Teal polo', 50, { color: '#2fa79b', pattern: 'polo' }), sh6: item('Sailor stripes', 60, { color: '#f2f3fa', pattern: 'stripes', accent: '#3a63b8' }),
    sh7: item('Lime hoodie', 90, { color: '#a5cf3a', pattern: 'hoodie' }), sh8: item('Hi-vis vest', 120, { color: '#ff8b2c', pattern: 'vest', accent: '#f4ff9a' }),
    sh9: item('Boss suit', 150, { color: '#3a3b55', pattern: 'suit', accent: '#d6405a' }), sh10: item('Aloha shirt', 180, { color: '#1fa3c9', pattern: 'floral', accent: '#ffd257' }),
    sh11: item('Galaxy jumper', 300, { color: '#4a2f8f', pattern: 'stars', accent: '#ffe9a8' }), sh12: item('Golden jacket', 800, { color: '#e8b52b', pattern: 'shine', accent: '#fff3b0' }),
  } },
  pants: { title: 'Pants', items: {
    pa1: item('Charcoal', 0, { color: '#4b4a63' }), pa2: item('Khaki', 0, { color: '#b89b6b' }), pa3: item('Denim', 0, { color: '#4a6fb0' }),
    pa4: item('Shorts', 60, { color: '#5d8f6b', shorts: true }), pa5: item('Track pants', 80, { color: '#262a45', stripe: '#ffffff' }), pa6: item('Hot pink', 100, { color: '#e2529b' }),
  } },
  hat: { title: 'Hats', items: {
    no: item('No hat', 0), cap: item('Red cap', 80), beanie: item('Beanie', 90), headset: item('Headset', 120), hard: item('Hard hat', 140),
    party: item('Party hat', 160), cat: item('Cat ears', 220), crown: item('Crown', 1000),
  } },
}
export const defaultLook = { skin: 'sk2', hair: 'ha1', tint: 'ti1', shirt: 'sh2', pants: 'pa1', hat: 'no' }

export const MEAL_MS = 5 * 60_000 // How long food stays with you. Drinks with `fast` speed you up for that time.
export const menu = {
  kopi: item('Kopi', 10, { icon: '☕', fast: true, note: 'Walk faster for 5 minutes' }),
  tea: item('Bubble tea', 15, { icon: '🧋', fast: true, note: 'Walk faster for 5 minutes' }),
  toast: item('Kaya toast', 12, { icon: '🍞', note: 'Show it off for 5 minutes' }),
  bento: item('Bento box', 20, { icon: '🍱', note: 'Show it off for 5 minutes' }),
  rice: item('Chicken rice', 25, { icon: '🍚', note: 'Show it off for 5 minutes' }),
  noodles: item('Hot noodles', 25, { icon: '🍜', note: 'Show it off for 5 minutes' }),
  pizza: item('Pizza slice', 30, { icon: '🍕', note: 'Show it off for 5 minutes' }),
  cake: item('Birthday cake', 60, { icon: '🎂', note: 'Somebody must be turning older' }),
}
export const allItems = Object.fromEntries(Object.entries(wardrobe).flatMap(([slot, { items }]) => Object.entries(items).map(([id, value]) => [id, { ...value, slot }])))
