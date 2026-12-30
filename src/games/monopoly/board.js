// The 40 squares, going round from GO. Streets are Malaysian and Singaporean, cheapest first.
const street = (name, color, price, build, ...rent) => ({ type: 'street', name, color, price, build, rent })
const rail = name => ({ type: 'rail', name, color: 'rail', price: 200 })
const utility = name => ({ type: 'utility', name, color: 'utility', price: 150 })
const chance = { type: 'chance', name: 'Chance' }, chest = { type: 'chest', name: 'Community Chest' }
export const board = [
  { type: 'go', name: 'GO' }, street('Chulia Street', 'brown', 60, 50, 2, 10, 30, 90, 160, 250), chest, street('Love Lane', 'brown', 60, 50, 4, 20, 60, 180, 320, 450),
  { type: 'tax', name: 'Income Tax', amount: 200 }, rail('Butterworth Station'), street('Air Itam', 'sky', 100, 50, 6, 30, 90, 270, 400, 550), chance,
  street('Jelutong', 'sky', 100, 50, 6, 30, 90, 270, 400, 550), street('Bayan Lepas', 'sky', 120, 50, 8, 40, 100, 300, 450, 600),
  { type: 'jail', name: 'Jail' }, street('Campbell Street', 'pink', 140, 100, 10, 50, 150, 450, 625, 750), utility('Power Company'), street('Penang Road', 'pink', 140, 100, 10, 50, 150, 450, 625, 750),
  street('Armenian Street', 'pink', 160, 100, 12, 60, 180, 500, 700, 900), rail('Ipoh Station'), street('Tanjung Tokong', 'orange', 180, 100, 14, 70, 200, 550, 750, 950), chest,
  street('Pulau Tikus', 'orange', 180, 100, 14, 70, 200, 550, 750, 950), street('Batu Ferringhi', 'orange', 200, 100, 16, 80, 220, 600, 800, 1000),
  { type: 'parking', name: 'Free Parking' }, street('Petaling Street', 'red', 220, 150, 18, 90, 250, 700, 875, 1050), chance, street('Jalan Alor', 'red', 220, 150, 18, 90, 250, 700, 875, 1050),
  street('Bukit Bintang', 'red', 240, 150, 20, 100, 300, 750, 925, 1100), rail('KL Sentral'), street('Bangsar', 'yellow', 260, 150, 22, 110, 330, 800, 975, 1150),
  street('Mont Kiara', 'yellow', 260, 150, 22, 110, 330, 800, 975, 1150), utility('Water Works'), street('KLCC', 'yellow', 280, 150, 24, 120, 360, 850, 1025, 1200),
  { type: 'police', name: 'Go To Jail' }, street('Bugis', 'green', 300, 200, 26, 130, 390, 900, 1100, 1275), street('Clarke Quay', 'green', 300, 200, 26, 130, 390, 900, 1100, 1275), chest,
  street('Orchard Road', 'green', 320, 200, 28, 150, 450, 1000, 1200, 1400), rail('Woodlands Station'), chance, street('Sentosa Cove', 'navy', 350, 200, 35, 175, 500, 1100, 1300, 1500),
  { type: 'tax', name: 'Luxury Tax', amount: 100 }, street('Marina Bay', 'navy', 400, 200, 50, 200, 600, 1400, 1700, 2000),
]
export const JAIL = 10
export const groups = board.reduce((all, { color }, square) => { if (color) (all[color] ??= []).push(square); return all }, {})
export const tones = { brown: '#8b5a3c', sky: '#8fd3f4', pink: '#e667b0', orange: '#f39a3d', red: '#e2443f', yellow: '#f4d83a', green: '#3aa655', navy: '#3f5fd0', rail: '#9a97ad', utility: '#d9d4ec' }
// What a card does: gain (or lose) money, go to a square, collect from each player, or pay for repairs.
export const chanceCards = [
  { text: 'Advance to GO. Collect $200.', to: 0 }, { text: 'Advance to Bukit Bintang.', to: 24 }, { text: 'Advance to Campbell Street.', to: 11 }, { text: 'Advance to Marina Bay.', to: 39 },
  { text: 'Take a trip to Butterworth Station.', to: 5 }, { text: 'Advance to the nearest station. Pay double rent if it is owned.', near: 'rail' }, { text: 'Advance to the nearest utility. Pay 10 times the dice if it is owned.', near: 'utility' },
  { text: 'Go back 3 squares.', back: 3 }, { text: 'Go to jail. Do not pass GO.', jail: true }, { text: 'Get out of jail free. Keep this card.', free: true },
  { text: 'The bank pays you a dividend of $50.', gain: 50 }, { text: 'Your side project pays off. Collect $150.', gain: 150 }, { text: 'Speeding fine. Pay $15.', gain: -15 },
  { text: 'You were elected chairman. Pay each player $50.', each: -50 }, { text: 'Repairs: pay $25 per house and $100 per hotel.', repairs: [25, 100] },
]
export const chestCards = [
  { text: 'Advance to GO. Collect $200.', to: 0 }, { text: 'Bank error in your favor. Collect $200.', gain: 200 }, { text: 'Doctor’s fee. Pay $50.', gain: -50 }, { text: 'You sold some stock. Collect $50.', gain: 50 },
  { text: 'Get out of jail free. Keep this card.', free: true }, { text: 'Go to jail. Do not pass GO.', jail: true }, { text: 'Your holiday fund matures. Collect $100.', gain: 100 }, { text: 'Tax refund. Collect $20.', gain: 20 },
  { text: 'It is your birthday. Collect $10 from every player.', each: 10 }, { text: 'Your insurance pays out. Collect $100.', gain: 100 }, { text: 'Hospital fees. Pay $100.', gain: -100 }, { text: 'School fees. Pay $50.', gain: -50 },
  { text: 'Consultancy fee. Collect $25.', gain: 25 }, { text: 'Street repairs: pay $40 per house and $115 per hotel.', repairs: [40, 115] }, { text: 'Second prize in a beauty contest. Collect $10.', gain: 10 }, { text: 'You inherit $100.', gain: 100 },
]
