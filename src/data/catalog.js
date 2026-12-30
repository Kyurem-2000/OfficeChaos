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
export const PLAY_POINTS = 100 // Earned for every full hour online or gaming (not idle, working or offline).
export const PLAY_MS = 3_600_000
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
    sh15: item('Admin Shirt', 0, { color: '#0d0f14', pattern: 'ironman', accent: '#37e6ff', adminOnly: true }),
  } },
  dress: { title: 'Dresses', items: {
    dn: item('No Dress', 0),
    dr1: item('Sundress', 0, { color: '#ffd166', pattern: 'dots', accent: '#ffffff', dress: true }), dr2: item('Floral Dress', 60, { color: '#7fd1ae', pattern: 'floral', accent: '#ff7d9c', dress: true }),
    dr3: item('Little Black Dress', 120, { color: '#1d1d2b', dress: true }), dr4: item('Evening Gown', 250, { color: '#8e2a5f', pattern: 'shine', accent: '#ffd9ea', dress: true }),
    dr5: item('Admin Dress', 0, { color: '#0d0f14', pattern: 'ironman', accent: '#37e6ff', dress: true, armor: true, adminOnly: true }),
  } },
  pants: { title: 'Pants', items: {
    pa1: item('Charcoal', 0, { color: '#4b4a63' }), pa2: item('Khaki', 0, { color: '#b89b6b' }), pa3: item('Denim', 0, { color: '#4a6fb0' }),
    pa4: item('Shorts', 60, { color: '#5d8f6b', shorts: true }), pa5: item('Track Pants', 80, { color: '#262a45', stripe: '#ffffff' }), pa6: item('Hot Pink', 100, { color: '#e2529b' }),
    pa7: item('Pleated Skirt', 0, { color: '#6b4f8f', skirt: true }), pa8: item('Denim Skirt', 40, { color: '#4a6fb0', skirt: true }), pa9: item('Admin Pants', 0, { color: '#0d0f14', accent: '#37e6ff', armor: true, adminOnly: true }),
  } },
  hat: { title: 'Hats', items: {
    no: item('No Hat', 0), cap: item('Red Cap', 80), beanie: item('Beanie', 90), headset: item('Headset', 120), hard: item('Hard Hat', 140),
    party: item('Party Hat', 160), cat: item('Cat Ears', 220), crown: item('Crown', 1000), bow: item('Hair Bow', 30), mask: item('Admin Mask', 0, { color: '#16181f', accent: '#37e6ff', adminOnly: true }),
  } },
}
export const defaultLook = { skin: 'sk2', hair: 'ha1', tint: 'ti1', dress: 'dn', shirt: 'sh2', pants: 'pa1', hat: 'no' }

export const MAX_STACK = 5 // Items you can carry at once. A sixth replaces the oldest.
export const MEAL_MS = 5 * 60_000 // How long each item stays with you. Drinks with `fast` speed you up while they last.
export const shops = { cafe: 'Cafe', coffee: 'Coffee Machine', water: 'Water Dispenser', vending: 'Vending Machine', fridge: 'Fridge', microwave: 'Microwave', mart: '7E Mini Mart' }
export const FRIDGE_PICKS = 3 // Free snacks in the fridge each day, picked at random.
const SHOW = 'Show it off for 5 minutes', FAST = 'Walk faster for 5 minutes', REFRESH = 'Feel refreshed for 5 minutes'
const dish = (name, price, icon, machine, extra = {}) => item(name, price, { icon, machine, note: SHOW, ...extra })
const drink = (name, price, icon, machine, extra = {}) => item(name, price, { icon, machine, note: FAST, fast: true, ...extra })
export const menu = {
  // Cafe counter: Malaysian and Penang food
  nasilemak: dish('Nasi Lemak', 25, '🍛', 'cafe'), hokkien: dish('Penang Hokkien Mee', 22, '🍝', 'cafe'), charkway: dish('Char Kway Teow', 22, '🥘', 'cafe'),
  laksa: dish('Penang Laksa', 20, '🍲', 'cafe'), asam: dish('Asam Laksa', 20, '🥣', 'cafe'), roti: dish('Roti Canai', 10, '🥞', 'cafe'),
  charsiu: dish('Char Siu Bao', 10, '🥟', 'cafe'), rojak: dish('Penang Rojak', 12, '🥗', 'cafe'), cendol: dish('Cendol', 12, '🍧', 'cafe'),
  icekacang: dish('Ice Kacang', 12, '🍨', 'cafe'), rice: dish('Chicken Rice', 25, '🍚', 'cafe'), noodles: dish('Hot Noodles', 25, '🥡', 'cafe'),
  ramen: dish('Ramen', 28, '🍜', 'cafe'), toast: dish('Kaya Toast', 12, '🍞', 'cafe'), bento: dish('Bento Box', 20, '🍱', 'cafe'),
  pizza: dish('Pizza Slice', 30, '🍕', 'cafe'), cake: item('Birthday Cake', 60, { icon: '🎂', machine: 'cafe', note: 'Somebody must be turning older' }),
  tea: drink('Bubble Tea', 15, '🧋', 'cafe'),
  // Coffee machine
  kopi: drink('Kopi', 10, '☕', 'coffee'), kopio: drink('Kopi O', 8, '☕', 'coffee'), americano: drink('Americano', 12, '☕', 'coffee'),
  latte: drink('Latte', 16, '🥛', 'coffee'), cappuccino: drink('Cappuccino', 16, '☕', 'coffee'), teh: drink('Teh Tarik', 10, '🍵', 'coffee'),
  chocolate: dish('Hot Chocolate', 14, '🍫', 'coffee'), matcha: dish('Matcha Latte', 16, '🍵', 'coffee'), milo: dish('Milo', 8, '🥤', 'coffee'),
  // Water dispenser
  water: item('Water', 0, { icon: '💧', machine: 'water', note: REFRESH }), lemonwater: item('Lemon Water', 2, { icon: '🍋', machine: 'water', note: REFRESH }),
  // Vending machine: snacks and soft drinks
  cola: drink('Coca-Cola', 8, '🥤', 'vending'), pepsi: drink('Pepsi', 8, '🥤', 'vending'), sprite: item('Sprite', 8, { icon: '🥤', machine: 'vending', note: SHOW }),
  chips: dish('Chips', 10, '🍟', 'vending'), chocbar: dish('Chocolate Bar', 10, '🍫', 'vending'), cookies: dish('Cookies', 8, '🍪', 'vending'),
  // Microwave: heat something up
  noodlecup: dish('Instant Noodles', 6, '🍜', 'microwave'), popcorn: dish('Popcorn', 6, '🍿', 'microwave'), hotpocket: dish('Hot Pocket', 8, '🥟', 'microwave'),
  maccheese: dish('Mac And Cheese', 8, '🧀', 'microwave'), dumplings: dish('Frozen Dumplings', 10, '🥟', 'microwave'),
  // 7E Mini Mart: snacks, cookies and drinks that the cafe and the machines don't have
  mt1: drink('7E Coffee', 9, '☕', 'mart'), mt2: drink('7E Iced Latte', 12, '🧋', 'mart'), mt3: drink('Slurpee', 8, '🍧', 'mart'), mt4: drink('100Plus', 7, '🥤', 'mart'),
  mt5: drink('Energy Drink', 14, '🔋', 'mart'), mt6: dish('Yakult', 5, '🥛', 'mart', { verb: 'drinks' }), mt7: dish('Soy Milk', 6, '🥛', 'mart', { verb: 'drinks' }), mt8: dish('Orange Juice', 8, '🧃', 'mart', { verb: 'drinks' }),
  mt9: dish('Oreo', 7, '🍪', 'mart'), mt10: dish('Butter Cookies', 9, '🍪', 'mart'), mt11: dish('Pocky', 8, '🥢', 'mart'), mt12: dish('Mamee Monster', 5, '🍘', 'mart'),
  mt13: dish('Twisties', 6, '🧀', 'mart'), mt14: dish('Seaweed Snack', 6, '🌿', 'mart'), mt15: dish('Gummy Bears', 7, '🍬', 'mart'), mt16: dish('Donut', 8, '🍩', 'mart'),
  mt17: dish('Hot Dog Bun', 12, '🌭', 'mart'), mt18: dish('Cup Corn', 9, '🌽', 'mart'), mt19: dish('Oden Cup', 14, '🍢', 'mart'), mt20: dish('Ice Cream Cone', 7, '🍦', 'mart'),
  // Fridge: a random few of these are free each day
  fr1: item('Egg Tart', 0, { icon: '🥧', machine: 'fridge', note: 'Free today' }), fr2: item('Curry Puff', 0, { icon: '🥟', machine: 'fridge', note: 'Free today' }),
  fr3: item('Kuih Lapis', 0, { icon: '🍰', machine: 'fridge', note: 'Free today' }), fr4: item('Pandan Cake', 0, { icon: '🍰', machine: 'fridge', note: 'Free today' }),
  fr5: item('Onigiri', 0, { icon: '🍙', machine: 'fridge', note: 'Free today' }), fr6: item('Fruit Cup', 0, { icon: '🍓', machine: 'fridge', note: 'Free today' }),
  fr7: item('Yogurt Cup', 0, { icon: '🥛', machine: 'fridge', note: 'Free today' }), fr8: item('Sandwich', 0, { icon: '🥪', machine: 'fridge', note: 'Free today' }),
}
export const fridgeIds = Object.keys(menu).filter(id => menu[id].machine === 'fridge')
export const verbFor = id => menu[id].verb || (menu[id].machine === 'coffee' || menu[id].machine === 'water' || menu[id].fast || ['cola', 'pepsi', 'sprite'].includes(id) ? 'drinks' : 'eats')
export const allItems = Object.fromEntries(Object.entries(wardrobe).flatMap(([slot, { items }]) => Object.entries(items).map(([id, value]) => [id, { ...value, slot }])))
