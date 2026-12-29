let audio
let muted = localStorage.getItem('office-muted') === 'true'
export const isMuted = () => muted
export function setMuted(value) {
  muted = value
  localStorage.setItem('office-muted', String(value))
}
export function unlockSound() {
  if (muted) return
  const Audio = window.AudioContext || window.webkitAudioContext
  if (!Audio) return
  try {
    audio ??= new Audio()
    if (audio.state === 'suspended') audio.resume().catch(() => {})
  } catch { /* Audio is optional. */ }
}
export function sound(type = 'tap') {
  if (muted || audio?.state !== 'running') return
  const notes = { tap: [330], join: [392, 587], start: [330, 440, 660], win: [523, 659, 784, 1047] }
  notes[type].forEach((frequency, index) => {
    const time = audio.currentTime + index * .115
    const tone = audio.createOscillator()
    const gain = audio.createGain()
    tone.type = 'square'
    tone.frequency.value = frequency
    gain.gain.setValueAtTime(.045, time)
    gain.gain.exponentialRampToValueAtTime(.001, time + .15)
    tone.connect(gain).connect(audio.destination)
    tone.start(time)
    tone.stop(time + .16)
  })
}
