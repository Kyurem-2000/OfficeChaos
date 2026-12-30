import { $, esc, nick, random } from '../../utils/ui.js'

export const sentences = [
  'My keyboard filed a formal complaint about Monday.',
  'The printer demands a sacrifice of toner and dignity.',
  'This meeting could have been a sandwich.',
  'Please do not reply all to the office ghost.',
  'The spreadsheet has become self-aware and wants a raise.',
  'Someone microwaved a fish and HR declared a state of emergency.',
]
export const setup = () => ({ prompt: sentences[random(sentences.length)] })
export const prefixLength = (text, prompt) => {
  let length = 0
  while (length < text.length && text[length] === prompt[length]) length++
  return length
}
export function finishers(game, actions) {
  return Object.entries(game.roster).flatMap(([id]) => {
    const finish = actions[id]?.finish
    return finish?.text === game.prompt && finish.at >= game.starts && finish.at <= game.ends
      ? [{ id, at: finish.at }] : []
  }).sort((a, b) => a.at - b.at || a.id.localeCompare(b.id))
}
export function score(game, actions) {
  return Object.fromEntries(finishers(game, actions).map(({ id }, index) => [id, Math.max(20, 100 - index * 20)]))
}
export function bot({ game, actions, id, now, luck }) {
  if (actions[id]?.finish) return
  const length = Math.floor((now - game.starts) / 1000 * (2.3 + luck('speed') * 1.7))
  if (length >= game.prompt.length) return { slot: 'finish', text: game.prompt }
  if (length > (actions[id]?.progress?.text.length || 0) + 2) return { slot: 'progress', text: game.prompt.slice(0, length) }
}
export const over = (game, actions, uid, now) => actions[uid]?.finish && now > actions[uid].finish.at + 1500
export function mount(root, api) {
  const { game, uid, send, report } = api
  root.innerHTML = `
    <p class="eyebrow">TYPE THE SENTENCE EXACTLY</p>
    <blockquote>${esc(game.prompt)}</blockquote>
    <label for="race-input">Your typing lane</label>
    <input id="race-input" autocomplete="off" autocorrect="off" spellcheck="false" maxlength="${game.prompt.length}" placeholder="Wait for GO…">
    <p class="caption" data-metrics></p><div class="lanes" data-lanes></div>`
  const input = $('#race-input', root)
  let hits = 0, attempts = 0, previous = '', finished = false, progressTimer, lastProgress
  input.addEventListener('paste', event => event.preventDefault())
  input.addEventListener('drop', event => event.preventDefault())
  input.addEventListener('input', () => {
    const text = input.value
    if (text.length >= previous.length) {
      for (let i = 0; i < text.length; i++) {
        if (text[i] === previous[i]) continue
        attempts++
        if (text[i] === game.prompt[i]) hits++
      }
    }
    previous = text
    if (text === game.prompt && !finished) {
      clearTimeout(progressTimer)
      progressTimer = undefined
      finished = true
      send('finish', { text }).catch(error => { finished = false; report(error) })
    } else if (!progressTimer) {
      progressTimer = setTimeout(() => {
        progressTimer = undefined
        if (input.isConnected && !input.disabled && lastProgress !== input.value) {
          lastProgress = input.value
          send('progress', { text: input.value }).catch(report)
        }
      }, 200)
    }
  })
  return ({ actions, now, live }) => {
    const confirmed = actions[uid]?.finish?.text === game.prompt
    if (confirmed && !input.value) input.value = game.prompt
    input.disabled = !live || confirmed || finished
    const length = prefixLength(input.value, game.prompt)
    const elapsed = Math.max(1, ((actions[uid]?.finish?.at ?? now) - game.starts) / 1000)
    $('[data-metrics]', root).textContent = `${Math.round(length / 5 * 60 / elapsed)} WPM · ${attempts ? Math.round(100 * hits / attempts) : 100}% accuracy`
    $('[data-lanes]', root).innerHTML = Object.entries(game.roster).map(([id, player]) => {
      const text = id === uid ? input.value : (actions[id]?.finish?.text ?? actions[id]?.progress?.text ?? '')
      const progress = Math.round(prefixLength(text, game.prompt) / game.prompt.length * 100)
      return `<div class="lane"><span>${nick(player)}</span><progress aria-label="${nick(player)} progress" value="${progress}" max="100"></progress><b>${progress}%</b></div>`
    }).join('')
  }
}
