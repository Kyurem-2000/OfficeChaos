import { $, nick, random } from '../../utils/ui.js'

export const taskTime = 30_000
const tasks = [
  ['Unjam the printer', 'A paperclip', 'A motivational poster', 'An apology email', 'A small hex key'],
  ['Rescue the coffee', 'Filter', 'Spreadsheet', 'Tie', 'Stapler'],
  ['Sort the receipts', 'Expense folder', 'Freezer', 'Lost and found', 'Trash fire'],
]
export function setup(roster) {
  const ids = Object.keys(roster)
  const impostor = ids[random(ids.length)]
  return { secret: { [impostor]: 'impostor', reveal: impostor } }
}
export function score(game, actions) {
  const ids = Object.keys(game.roster)
  const votes = {}
  ids.forEach(id => {
    const target = actions[id]?.vote?.target
    if (target && target !== id && game.roster[target]) votes[target] = (votes[target] || 0) + 1
  })
  const ordered = Object.entries(votes).sort((a, b) => b[1] - a[1])
  const accused = ordered[0] && ordered[0][1] > (ordered[1]?.[1] || 0) ? ordered[0][0] : ''
  return Object.fromEntries(ids.map(id => {
    const completed = tasks.filter((_, i) => actions[id]?.[`t${i}`]?.choice === 0).length
    const caught = accused === game.reveal
    return [id, id === game.reveal ? (caught ? 0 : 100) : (caught ? 70 : 0) + completed * 10]
  }))
}
export function mount(root, { game, uid, send, report }) {
  root.innerHTML = '<p class="eyebrow" data-role></p><div data-phase></div><div class="chat" aria-label="Discussion" data-chat></div><form class="inline" data-chat-form><input aria-label="Discussion message" maxlength="120" placeholder="Who looks suspicious?"><button class="button">Send</button></form>'
  let stage, nextMessage = 0
  const form = $('[data-chat-form]', root)
  form.onsubmit = async event => {
    event.preventDefault()
    const input = $('input', form)
    const text = input.value.trim()
    if (!text || form.dataset.busy || nextMessage >= 8) return
    form.dataset.busy = 'true'
    const slot = nextMessage
    try { await send(`m${slot}`, { text }); input.value = ''; nextMessage = Math.max(nextMessage, slot + 1) }
    catch (error) { report(error) }
    finally { delete form.dataset.busy }
  }
  return ({ actions, now, live, role }) => {
    const voting = now >= game.starts + taskTime
    $('[data-role]', root).textContent = !live ? 'Stand by for your assignment' : role === 'impostor' ? 'Your role: impostor · Blend in and dodge the vote' : 'Your role: coworker · Do tasks and find the impostor'
    const field = $('[data-phase]', root)
    if (stage !== voting) {
      stage = voting
      field.innerHTML = voting
        ? `<h2>HR has entered the chat.</h2><p>Vote for the impostor. A tie means they get away.</p><div class="answers">${Object.entries(game.roster).filter(([id]) => id !== uid).map(([id, player]) => `<button class="answer" data-target="${id}">${nick(player)}</button>`).join('')}</div>`
        : `<h2>Business as unusual.</h2><p>Pick the right tool for each task. The impostor can fake completing them.</p>${tasks.map(([title, ...options], i) => `<div class="task"><strong>${title}</strong><div class="answers">${[...options.slice(i + 1), ...options.slice(0, i + 1)].map((text, j) => `<button class="answer" data-task="${i}" data-option="${(j + i + 1) % 4}">${text}</button>`).join('')}</div></div>`).join('')}`
      field.querySelectorAll('button').forEach(button => button.onclick = () => {
        const slot = voting ? 'vote' : `t${button.dataset.task}`
        button.disabled = true
        const action = voting ? { target: button.dataset.target } : { choice: Number(button.dataset.option) }
        send(slot, action).catch(report)
      })
    }
    field.querySelectorAll('button').forEach(button => {
      const task = actions[uid]?.[`t${button.dataset.task}`]
      const vote = actions[uid]?.vote
      button.disabled = !live || (voting ? Boolean(vote) : Boolean(task))
      button.classList.toggle('selected', voting ? vote?.target === button.dataset.target : task?.choice === Number(button.dataset.option))
    })
    const messages = Object.entries(actions).flatMap(([id, entries]) => Object.entries(entries)
      .filter(([slot]) => slot.startsWith('m')).map(([, data]) => ({ ...data, id }))).sort((a, b) => a.at - b.at)
    while (actions[uid]?.[`m${nextMessage}`]) nextMessage++
    const chat = $('[data-chat]', root)
    if (chat.childElementCount !== messages.length) {
      chat.replaceChildren(...messages.map(message => {
        const line = document.createElement('p')
        line.textContent = `${game.roster[message.id]?.name || 'Coworker'}: ${message.text}`
        return line
      }))
      chat.scrollTop = chat.scrollHeight
    }
    $('button', form).disabled = !live || nextMessage >= 8
  }
}
