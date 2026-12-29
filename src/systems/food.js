import { MAX_STACK, MEAL_MS, menu } from '../data/catalog.js'

// Each eaten or drunk item sits in its own slot (s0 to s4) for MEAL_MS. Expired slots are ignored.
export const SLOTS = Array.from({ length: MAX_STACK }, (_, i) => `s${i}`)
export const active = (player, time) => SLOTS
  .map(key => player?.food?.[key])
  .filter(item => item && time - item.at < MEAL_MS)
  .sort((a, b) => a.at - b.at)
export const fast = (player, time) => active(player, time).some(item => menu[item.id]?.fast)
export const icons = (player, time) => active(player, time).map(item => menu[item.id]?.icon || '').join('')

// A free slot, or the oldest item once every slot is in use.
export function pickSlot(player, time) {
  const slots = SLOTS.map((key, i) => ({ i, item: player?.food?.[key] }))
  const free = slots.find(({ item }) => !item || time - item.at >= MEAL_MS)
  if (free) return free.i
  return slots.reduce((oldest, slot) => slot.item.at < oldest.item.at ? slot : oldest).i
}
