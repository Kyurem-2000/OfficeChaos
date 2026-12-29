import { $, nick, random } from '../../utils/ui.js'

const words = ['coffee mug', 'office chair', 'paper jam', 'stapler', 'rubber duck', 'water cooler', 'pizza', 'spilled coffee']
const palette = ['#d7ff65', '#ff83c7', '#79dcff', '#f5f4ff', '#ffac6d']
const normalize = text => text.trim().toLowerCase().replace(/\s+/g, ' ')
export function setup(roster) {
  const ids = Object.keys(roster)
  const drawer = ids[random(ids.length)]
  const word = words[random(words.length)]
  return { data: { drawer }, secret: { [drawer]: word, reveal: word } }
}
export function score(game, actions) {
  const matches = Object.entries(game.roster).filter(([id]) => id !== game.drawer)
    .flatMap(([id]) => Object.entries(actions[id] || {}).filter(([slot, entry]) => slot.startsWith('g') && normalize(entry.text) === game.reveal).map(([, entry]) => ({ id, at: entry.at })))
    .sort((a, b) => a.at - b.at || a.id.localeCompare(b.id))
  const ids = [...new Set(matches.map(match => match.id))]
  return ids.length ? { [game.drawer]: ids.length * 25, ...Object.fromEntries(ids.map((id, i) => [id, i === 0 ? 100 : 60])) } : {}
}
export function mount(root, { game, uid, send, report }) {
  const drawer = uid === game.drawer
  root.innerHTML = `<h2>${nick(game.roster[game.drawer])} is at the whiteboard</h2><p data-word></p>
    <canvas class="whiteboard" width="600" height="330" aria-label="Shared drawing whiteboard"></canvas>
    ${drawer ? `<div class="palette" aria-label="Drawing colors">${palette.map((color, i) => `<button style="--swatch:${color}" aria-label="${['Lime', 'Pink', 'Blue', 'White', 'Orange'][i]}" aria-pressed="${i === 0}" data-color="${i}"></button>`).join('')}</div><p class="caption" data-strokes></p>`
    : '<form class="inline"><input maxlength="50" aria-label="Your guess" placeholder="What are they drawing?"><button class="button">Guess</button></form>'}<div class="chat" data-guesses></div>`
  const canvas = $('canvas', root)
  const ink = canvas.getContext('2d')
  let live = false, drawing = null, color = 0, nextStroke = 0, nextGuess = 0, savedStrokes = [], guessCount = -1
  const local = new Map()
  function paint() {
    ink.clearRect(0, 0, canvas.width, canvas.height)
    const lines = new Map(savedStrokes)
    local.forEach((stroke, slot) => lines.set(slot, stroke))
    for (const { color, points } of [...lines.values(), ...(drawing ? [drawing] : [])]) {
      const vertices = points.split(',').map(Number)
      if (vertices.length < 2) continue
      ink.strokeStyle = palette[color]
      ink.lineWidth = 5
      ink.lineCap = ink.lineJoin = 'round'
      ink.beginPath()
      ink.moveTo(vertices[0] * .6, vertices[1] * .33)
      if (vertices.length === 2) ink.lineTo(vertices[0] * .6 + .1, vertices[1] * .33)
      for (let i = 2; i < vertices.length; i += 2) ink.lineTo(vertices[i] * .6, vertices[i + 1] * .33)
      ink.stroke()
    }
  }
  const point = event => {
    const box = canvas.getBoundingClientRect()
    const clamp = number => Math.min(1000, Math.max(0, Math.round(number * 1000)))
    return `${clamp((event.clientX - box.left) / box.width)},${clamp((event.clientY - box.top) / box.height)}`
  }
  const flush = () => {
    const stroke = drawing
    drawing = null
    if (!stroke || nextStroke >= 40 || !live) return
    const slot = `s${nextStroke++}`
    local.set(slot, stroke)
    send(slot, stroke).catch(error => { local.delete(slot); paint(); report(error) })
  }
  if (drawer) {
    root.querySelectorAll('[data-color]').forEach(button => button.onclick = () => {
      color = Number(button.dataset.color)
      root.querySelectorAll('[data-color]').forEach(item => item.setAttribute('aria-pressed', String(item === button)))
    })
    canvas.onpointerdown = event => {
      if (!live || drawing || nextStroke >= 40) return
      canvas.setPointerCapture(event.pointerId)
      drawing = { points: point(event), color }
      paint()
    }
    canvas.onpointermove = event => {
      if (!drawing || !canvas.hasPointerCapture(event.pointerId)) return
      const position = point(event)
      if (drawing.points.endsWith(`,${position}`)) return
      drawing.points += `,${position}`
      if (drawing.points.length > 350) { flush(); if (nextStroke < 40) drawing = { points: position, color } }
      paint()
    }
    canvas.onlostpointercapture = () => { flush(); paint() }
  } else {
    const form = $('form', root)
    form.onsubmit = async event => {
      event.preventDefault()
      const input = $('input', form)
      const text = input.value.trim()
      if (!live || !text || form.dataset.busy || nextGuess >= 10) return
      form.dataset.busy = 'true'
      const slot = nextGuess
      try { await send(`g${slot}`, { text }); input.value = ''; nextGuess = Math.max(nextGuess, slot + 1) }
      catch (error) { report(error) }
      finally { delete form.dataset.busy }
    }
  }
  return ({ actions, role, live: running }) => {
    live = running
    $('[data-word]', root).textContent = drawer ? (live && role ? `Draw: ${role}` : 'Secret assignment incoming…') : 'Guess the word. The first correct guess earns 100 points!'
    const strokes = Object.entries(actions[game.drawer] || {}).filter(([slot]) => slot.startsWith('s')).sort(([a], [b]) => Number(a.slice(1)) - Number(b.slice(1)))
    if (strokes.length !== savedStrokes.length) {
      savedStrokes = strokes
      strokes.forEach(([slot]) => {
        local.delete(slot)
        nextStroke = Math.max(nextStroke, Number(slot.slice(1)) + 1)
      })
      paint()
    }
    const guesses = Object.entries(actions).flatMap(([id, entries]) => Object.entries(entries)
      .filter(([slot]) => slot.startsWith('g')).map(([, entry]) => ({ ...entry, id }))).sort((a, b) => a.at - b.at)
    if (guessCount !== guesses.length) {
      guessCount = guesses.length
      const list = $('[data-guesses]', root)
      list.replaceChildren(...guesses.map(guess => {
        const line = document.createElement('p')
        line.textContent = guess.id === uid ? `You: ${guess.text}` : `${game.roster[guess.id].name} submitted a guess.`
        return line
      }))
      list.scrollTop = list.scrollHeight
    }
    if (drawer) $('[data-strokes]', root).textContent = `${40 - nextStroke} strokes left · Draw with mouse or touch`
    else {
      while (actions[uid]?.[`g${nextGuess}`]) nextGuess++
      $('form button', root).disabled = !live || nextGuess >= 10
    }
  }
}
