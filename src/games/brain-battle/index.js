import { $, clock, esc, nick, shuffled } from '../../utils/ui.js'

export const questions = [
  ['What does “Ctrl + Z” usually do?', ['Undo', 'Zoom in', 'Print', 'Open lunch'], 0],
  ['How many sides does a hexagon have?', ['Five', 'Six', 'Seven', 'Depends on Finance'], 1],
  ['Which planet is known as the Red Planet?', ['Venus', 'Jupiter', 'Mars', 'The break room'], 2],
  ['What is the chemical symbol for gold?', ['Ag', 'Go', 'Gd', 'Au'], 3],
  ['What does PDF stand for?', ['Portable Document Format', 'Please Do Forward', 'Paper Delivery File', 'Pixel Data Folder'], 0],
  ['Which language runs natively in a web page?', ['Swift', 'JavaScript', 'Kotlin', 'PowerPoint'], 1],
  ['What is the name of a group of crows?', ['A pack', 'A parade', 'A murder', 'A steering committee'], 2],
  ['Which of these is not a primary color of light?', ['Red', 'Green', 'Blue', 'Yellow'], 3],
  ['How many minutes are in a quarter hour?', ['15', '12', '20', '45 if it is a stand-up'], 0],
  ['What is the largest ocean on Earth?', ['Atlantic', 'Pacific', 'Indian', 'The coffee pot'], 1],
  ['What does “BCC” stand for in email?', ['Business Contact Copy', 'Blind Carbon Copy', 'Basic Communication Channel', 'Bring Cookies, Colleagues'], 1],
  ['Which country is CERN’s main site in?', ['Canada', 'Japan', 'Switzerland', 'Australia'], 2],
]
export const interval = 12_000
export const rounds = 3
export const setup = () => {
  const selected = shuffled(questions).slice(0, rounds)
  return Object.fromEntries(selected.flatMap((question, i) => [
    [`q${i}`, question[0]],
    ...question[1].map((option, j) => [`o${i}${j}`, option]),
    [`a${i}`, question[2]],
  ]))
}
export function score(game, actions, now = game.ends) {
  const points = {}
  for (let i = 0; i < rounds; i++) {
    const start = game.starts + i * interval
    if (now < start + interval) break
    const right = Object.keys(game.roster).flatMap(id => {
      const answer = actions[id]?.[`q${i}`]
      return answer?.choice === game[`a${i}`] && answer.at >= start && answer.at < start + interval
        ? [{ id, at: answer.at }] : []
    }).sort((a, b) => a.at - b.at || a.id.localeCompare(b.id))
    right.forEach(({ id }, rank) => { points[id] = (points[id] || 0) + (rank === 0 ? 15 : 10) })
  }
  return points
}
export function bot({ game, actions, id, now, luck }) {
  const i = Math.floor((now - game.starts) / interval), slot = `q${i}`, right = game[`a${i}`]
  if (i >= rounds || actions[id]?.[slot] || now < game.starts + i * interval + 3500 + luck(`wait${i}`) * 6000) return
  return { slot, choice: luck(`knows${i}`) < .6 ? right : (right + 1 + Math.floor(luck(`guess${i}`) * 3)) % 4 }
}
export function mount(root, { game, uid, send, report }) {
  root.innerHTML = '<p class="eyebrow" data-question-label></p><h2 data-question></h2><div class="answers"></div><p class="caption" data-answer-status></p><div class="lanes" data-trivia-scores></div>'
  let shown = -1
  const pending = new Set()
  return ({ actions, now, live }) => {
    const index = Math.min(rounds - 1, Math.max(0, Math.floor((now - game.starts) / interval)))
    const slot = `q${index}`
    const saved = actions[uid]?.[slot]
    $('[data-question-label]', root).textContent = `Question ${index + 1}/${rounds} · ${clock(game.starts + (index + 1) * interval - now)}`
    if (shown !== index) {
      shown = index
      $('[data-question]', root).textContent = game[slot]
      const answers = $('.answers', root)
      answers.innerHTML = Array.from({ length: 4 }, (_, choice) => `<button class="answer" data-choice="${choice}"><span>${'ABCD'[choice]}</span>${esc(game[`o${index}${choice}`])}</button>`).join('')
      answers.querySelectorAll('button').forEach(button => button.onclick = async () => {
        pending.add(slot)
        answers.querySelectorAll('button').forEach(item => { item.disabled = true })
        try { await send(slot, { choice: Number(button.dataset.choice) }) }
        catch (error) { pending.delete(slot); report(error) }
      })
    }
    root.querySelectorAll('[data-choice]').forEach(item => {
      item.disabled = !live || Boolean(saved) || pending.has(slot)
      item.classList.toggle('selected', saved?.choice === Number(item.dataset.choice))
    })
    const previous = index ? `Last answer: ${game[`o${index - 1}${game[`a${index - 1}`]}`]}. ` : ''
    $('[data-answer-status]', root).textContent = previous + (saved ? 'Answer locked in.' : 'Fastest correct answer earns 5 bonus points.')
    const points = score(game, actions, now)
    $('[data-trivia-scores]', root).innerHTML = Object.entries(game.roster).sort(([a], [b]) => (points[b] || 0) - (points[a] || 0))
      .map(([id, player]) => `<div class="score-line"><span>${nick(player)}</span><b>${points[id] || 0} pts</b></div>`).join('')
  }
}
