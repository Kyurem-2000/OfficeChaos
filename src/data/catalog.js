// Shared by the game and by scripts/build-rules.mjs, so prices are enforced by the database too.
// After changing anything here run: npm run rules, then publish database.rules.json again.
export const ADMIN_KEY = 'admin'
export const LOGIN_DOMAIN = 'officechaos.example.com' // Reserved domain: no mail can ever be sent to it.
export const ADMIN_EMAIL = 'kyuremex310@gmail.com' // The admin signs in with this real address; players never see it.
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
    ha1: item('Short', 0), ha2: item('Long', 0), ha3: item('Bun', 0), ha4: item('Spiky', 0), ha5: item('Bald', 0), ha6: item('Ponytail', 0), ha7: item('Pigtails', 30), ha8: item('Bob', 40),
  } },
  tint: { title: 'Hair Color', items: {
    ti1: item('Ink', 0, { color: '#2f2a3d' }), ti2: item('Brown', 0, { color: '#6d4230' }), ti3: item('Blonde', 0, { color: '#e2b04f' }),
    ti4: item('Ginger', 0, { color: '#c75f2e' }), ti5: item('Silver', 0, { color: '#b9bdcf' }), ti6: item('Pink', 0, { color: '#ea7bbd' }),
  } },
  shirt: { title: 'Shirts', items: {
    sh1: item('White Shirt', 0, { color: '#eef0f8' }), sh2: item('Navy Tee', 0, { color: '#3f5aa8' }), sh3: item('Olive Tee', 0, { color: '#75924a' }), sh4: item('Rose Tee', 0, { color: '#d86a86' }),
    sh5: item('Teal Polo', 50, { color: '#2fa79b', pattern: 'polo' }), sh6: item('Sailor Stripes', 60, { color: '#f2f3fa', pattern: 'stripes', accent: '#3a63b8' }),
    sh7: item('Lime Hoodie', 90, { color: '#a5cf3a', pattern: 'hoodie' }), sh8: item('Hi-Vis Vest', 120, { color: '#ff8b2c', pattern: 'vest', accent: '#f4ff9a' }),
    sh9: item('Boss Suit', 150, { color: '#3a3b55', pattern: 'suit', accent: '#d6405a' }), sh10: item('Aloha Shirt', 180, { color: '#1fa3c9', pattern: 'floral', accent: '#ffd257' }),
    sh11: item('Galaxy Jumper', 300, { color: '#4a2f8f', pattern: 'stars', accent: '#ffe9a8' }), sh12: item('Golden Jacket', 800, { color: '#e8b52b', pattern: 'shine', accent: '#fff3b0' }),
    sh13: item('Pink Blouse', 0, { color: '#f7b6d2', pattern: 'dots', accent: '#ffffff' }), sh14: item('Lavender Top', 40, { color: '#b7a6e6', pattern: 'dots', accent: '#7d62c9' }),
    sh15: item('Admin Shirt', 0, { color: '#1b2a4a', pattern: 'stripes', accent: '#f5c542', adminOnly: true }), sh16: item('Admin Polo', 0, { color: '#c0392b', pattern: 'polo', adminOnly: true }),
  } },
  dress: { title: 'Dresses', items: {
    dn: item('No Dress', 0),
    dr1: item('Sundress', 0, { color: '#ffd166', pattern: 'dots', accent: '#ffffff', dress: true }), dr2: item('Floral Dress', 60, { color: '#7fd1ae', pattern: 'floral', accent: '#ff7d9c', dress: true }),
    dr3: item('Little Black Dress', 120, { color: '#1d1d2b', dress: true }), dr4: item('Evening Gown', 250, { color: '#8e2a5f', pattern: 'shine', accent: '#ffd9ea', dress: true }),
  } },
  pants: { title: 'Pants', items: {
    pa1: item('Charcoal', 0, { color: '#4b4a63' }), pa2: item('Khaki', 0, { color: '#b89b6b' }), pa3: item('Denim', 0, { color: '#4a6fb0' }),
    pa4: item('Shorts', 60, { color: '#5d8f6b', shorts: true }), pa5: item('Track Pants', 80, { color: '#262a45', stripe: '#ffffff' }), pa6: item('Hot Pink', 100, { color: '#e2529b' }),
    pa7: item('Pleated Skirt', 0, { color: '#6b4f8f', skirt: true }), pa8: item('Denim Skirt', 40, { color: '#4a6fb0', skirt: true }), pa9: item('Admin Slacks', 0, { color: '#2b2b33', adminOnly: true }), pa10: item('Admin Chinos', 0, { color: '#e8e1c5', adminOnly: true }),
  } },
  hat: { title: 'Hats', items: {
    no: item('No Hat', 0), cap: item('Red Cap', 80), beanie: item('Beanie', 90), headset: item('Headset', 120), hard: item('Hard Hat', 140),
    party: item('Party Hat', 160), cat: item('Cat Ears', 220), crown: item('Crown', 1000), bow: item('Hair Bow', 30),
  } },
}
export const defaultLook = { skin: 'sk2', hair: 'ha1', tint: 'ti1', dress: 'dn', shirt: 'sh2', pants: 'pa1', hat: 'no' }

export const MEAL_MS = 5 * 60_000 // How long food stays with you. Drinks with `fast` speed you up for that time.
export const menu = {
  kopi: item('Kopi', 10, { icon: '☕', fast: true, note: 'Walk faster for 5 minutes' }),
  tea: item('Bubble Tea', 15, { icon: '🧋', fast: true, note: 'Walk faster for 5 minutes' }),
  toast: item('Kaya Toast', 12, { icon: '🍞', note: 'Show it off for 5 minutes' }),
  bento: item('Bento Box', 20, { icon: '🍱', note: 'Show it off for 5 minutes' }),
  rice: item('Chicken Rice', 25, { icon: '🍚', note: 'Show it off for 5 minutes' }),
  noodles: item('Hot Noodles', 25, { icon: '🍜', note: 'Show it off for 5 minutes' }),
  pizza: item('Pizza Slice', 30, { icon: '🍕', note: 'Show it off for 5 minutes' }),
  cake: item('Birthday Cake', 60, { icon: '🎂', note: 'Somebody must be turning older' }),
}
export const allItems = Object.fromEntries(Object.entries(wardrobe).flatMap(([slot, { items }]) => Object.entries(items).map(([id, value]) => [id, { ...value, slot }])))
