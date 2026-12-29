import { transact, watch } from '../firebase/database.js'

const dayFor = at => new Date(at).toISOString().slice(0, 10)
const defaults = { total: 0, played: 0, wins: 0, streak: 0, best: 0, daily: 0, day: '' }
export function advance(previous, { id, room, name, at, points, won }) {
  const current = previous || defaults
  if (current.last === id || (current.at && current.at >= at)) return
  const day = dayFor(at)
  const streak = won ? current.streak + 1 : 0
  return {
    name, last: id, room, at, day,
    total: current.total + points, played: current.played + 1,
    wins: current.wins + Number(won), streak, best: Math.max(streak, current.best),
    daily: (current.day === day ? current.daily : 0) + points,
  }
}
export const achievements = stats => [
  stats?.played >= 1 && 'Clocked In',
  stats?.wins >= 1 && 'Employee of the Match',
  stats?.best >= 3 && 'Unsupervised Streak',
  stats?.played >= 10 && 'Professional Procrastinator',
].filter(Boolean)
export const saveScore = (uid, event) => transact(`stats/${uid}`, existing => advance(existing, event))
export const watchStats = (fn, error) => watch('stats', fn, error)
export function leaderboard(stats, daily, now = Date.now()) {
  const field = daily ? 'daily' : 'total'
  return Object.entries(stats || {}).filter(([, entry]) => !daily || entry.day === dayFor(now))
    .sort(([a, x], [b, y]) => y[field] - x[field] || y.wins - x.wins || a.localeCompare(b)).slice(0, 20)
}
