import { $, shuffled } from '../utils/ui.js'

// Memory Files: match six pairs in as few tries as possible.
const faces = [['📎', 'Paperclip'], ['☕', 'Coffee'], ['🖨️', 'Printer'], ['📌', 'Pin'], ['🗂️', 'Folder'], ['💾', 'Disk']]
export function mount(root, finish) {
  const cards = shuffled([...faces, ...faces])
  root.innerHTML = `<h2>Memory Files</h2><p>Find the six matching pairs. Fewer tries earn more points.</p>
    <div class="memory">${cards.map((_, i) => `<button data-card="${i}" aria-label="File ${i + 1}, face down"></button>`).join('')}</div><p class="caption" role="status" data-tries>0 tries</p>`
  const buttons = [...root.querySelectorAll('[data-card]')]
  let open = [], tries = 0, found = 0, timer
  const turn = (i, up) => { buttons[i].textContent = up ? cards[i][0] : ''; buttons[i].classList.toggle('up', up); buttons[i].setAttribute('aria-label', `File ${i + 1}, ${up ? cards[i][1] : 'face down'}`) }
  buttons.forEach((button, i) => button.onclick = () => {
    if (open.length === 2 || open.includes(i) || button.classList.contains('up')) return
    turn(i, true); open.push(i)
    if (open.length < 2) return
    tries++
    $('[data-tries]', root).textContent = `${tries} ${tries === 1 ? 'try' : 'tries'}`
    if (cards[open[0]] === cards[open[1]]) {
      open = []
      if (++found === 6) timer = setTimeout(() => finish(Math.max(5, 25 - Math.max(0, tries - 8) * 2)), 700)
    } else timer = setTimeout(() => { open.forEach(card => turn(card, false)); open = [] }, 800)
  })
  return () => clearTimeout(timer)
}
