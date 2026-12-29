import { $ } from '../utils/ui.js'

// Paper Toss: stop the marker in the green zone, five throws.
export function mount(root, finish) {
  root.innerHTML = `<h2>Paper Toss</h2><p>Stop the marker inside the green zone. Five throws, and it gets faster.</p>
    <div class="toss"><i class="toss-zone"></i><b class="toss-marker"></b></div>
    <button class="button primary wide" data-throw>Throw</button><p class="caption" role="status" data-toss>Throw 1 of 5</p>`
  const zone = $('.toss-zone', root), marker = $('.toss-marker', root), button = $('[data-throw]', root), text = $('[data-toss]', root)
  let turn = 0, score = 0, start = 50, width = 26, frame, began = performance.now(), waiting = false
  const position = () => { const t = ((performance.now() - began) / (1500 - turn * 200)) % 2; return (t > 1 ? 2 - t : t) * 100 }
  const aim = () => { width = 26 - turn * 3; start = 5 + Math.random() * (90 - width); zone.style.left = `${start}%`; zone.style.width = `${width}%`; began = performance.now() - Math.random() * 1000 }
  const loop = () => { if (!waiting) marker.style.left = `${position()}%`; frame = requestAnimationFrame(loop) }
  aim(); loop()
  button.onclick = () => {
    if (waiting) return
    const at = position(), middle = start + width / 2, off = Math.abs(at - middle)
    const points = off <= width * .15 ? 5 : off <= width / 2 ? 3 : 0
    waiting = true; button.disabled = true; score += points; turn++
    text.textContent = points === 5 ? 'Perfect! +5' : points ? 'In the bin. +3' : 'Missed.'
    setTimeout(() => {
      if (!root.isConnected) return
      if (turn === 5) return finish(score)
      waiting = false; button.disabled = false; aim(); text.textContent = `Throw ${turn + 1} of 5 · ${score} points`
    }, 750)
  }
  return () => cancelAnimationFrame(frame)
}
