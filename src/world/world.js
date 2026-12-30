import Phaser from 'phaser'
import { paintFloor, paintObject } from './art.js'
import { characterSheet, FRAME, lookKey } from './characters.js'
import { DIRS, floors, spotAt, TILE, triggerAt, walkable } from './maps.js'

const STEP_MS = 190, FAST_MS = 125
const dots = { green: 0x4be36b, red: 0xff4d5e, yellow: 0xffd23f }
const keys = { ArrowDown: 0, KeyS: 0, ArrowLeft: 1, KeyA: 1, ArrowRight: 2, KeyD: 2, ArrowUp: 3, KeyW: 3 }
const feet = ({ x, y }) => [x * TILE + 8, y * TILE + 15]

// One Phaser scene that shows a floor at a time. It knows nothing about the database.
export function createWorld(parent, { onStep, onSpot, onTrigger, onInteract, insets }) {
  const me = { floor: 0, x: 0, y: 0, dir: 0 }
  const people = new Map()
  let scene, list = [], uid, frozen = true, moving = false, fast = false, spot, shown = -1, layer = [], travelling = false
  const held = []
  let tap // Remembers a key pressed and released between two frames.
  let ready
  const started = new Promise(resolve => { ready = resolve })

  const zoomFor = (w, h) => Math.max(2, Math.min(6, Math.round(Math.min(w / 400, h / 225))))
  function fit() {
    if (!scene || shown < 0) return
    const { width, height } = scene.scale, camera = scene.cameras.main, map = floors[shown], zoom = zoomFor(width, height)
    camera.setZoom(zoom)
    const viewW = width / zoom, viewH = height / zoom, mapW = map.w * TILE, mapH = map.h * TILE, covered = insets(), top = covered.top / zoom, bottom = covered.bottom / zoom
    const padX = Math.max(0, (viewW - mapW) / 2), padY = Math.max(0, (viewH - mapH - top - bottom) / 2)
    camera.setBounds(-padX, -padY - top, mapW + padX * 2, mapH + padY * 2 + top + bottom)
    for (const person of people.values()) person.text.setResolution(zoom)
    for (const item of layer) if (item.type === 'Text') item.setResolution(zoom)
  }
  const label = (text, size, color = '#ffffff') => scene.add.text(0, 0, text, { fontFamily: 'system-ui, "Segoe UI", sans-serif', fontSize: `${size}px`, fontStyle: '700', color }).setResolution(scene.cameras.main.zoom)
  function texture(id, make) {
    if (!scene.textures.exists(id)) scene.textures.addCanvas(id, make())
    return id
  }
  function drawFloor(level) {
    if (shown === level) return
    shown = level
    for (const item of layer) item.destroy()
    for (const id of [...people.keys()]) drop(id)
    const map = floors[level]
    layer = [scene.add.image(0, 0, texture(`floor:${level}`, () => paintFloor(level))).setOrigin(0).setDepth(0)]
    for (const item of map.objects) {
      const id = `art:${JSON.stringify([item.art, item.w, item.h, item.accent, item.v, item.variant, item.look])}`
      texture(id, () => paintObject(item).canvas)
      layer.push(scene.add.image(item.x * TILE, (item.y + item.h) * TILE, id).setOrigin(0, 1).setDepth(item.flat ? (item.art === 'rug' ? 1 : 2) : (item.y + item.h) * TILE))
    }
    for (const { text, x, y, color } of map.labels) {
      const words = label(text, 6, color).setOrigin(.5, .5).setPosition(x * TILE, y * TILE + 6).setDepth(9000)
      const back = scene.add.graphics().setDepth(8999)
      back.fillStyle(0x262138, .9).fillRoundedRect(words.x - words.width / 2 - 4, words.y - 5, words.width + 8, 10, 3)
      layer.push(words, back)
    }
    fit()
  }
  function drop(id) {
    const person = people.get(id)
    if (!person) return
    person.tween?.stop()
    person.sprite.destroy(); person.tag.destroy()
    people.delete(id)
  }
  function dress(look) {
    const id = lookKey(look)
    if (!scene.textures.exists(id)) {
      const sheet = scene.textures.addCanvas(id, characterSheet(look))
      for (let dir = 0; dir < 4; dir++) for (let step = 0; step < 3; step++) sheet.add(dir * 3 + step, 0, step * FRAME.w, dir * FRAME.h, FRAME.w, FRAME.h)
    }
    return id
  }
  function tagFor(person, { name, color, icon, mine }) {
    const signature = `${name}|${color}|${icon}|${mine}`
    if (person.signature === signature) return
    person.signature = signature
    person.text.setText(name).setColor(mine ? '#d7ff65' : '#ffffff')
    const width = person.text.width + 13
    person.back.clear().fillStyle(0x262138, .88).fillRoundedRect(-width / 2, -9, width, 9, 3)
      .fillStyle(0xffffff, 1).fillCircle(-width / 2 + 5.5, -4.5, 2.8).fillStyle(dots[color] || dots.green, 1).fillCircle(-width / 2 + 5.5, -4.5, 2.2)
    person.text.setPosition(-width / 2 + 10, -4.6)
    person.icon.setText(icon || '').setPosition(0, -10)
  }
  function place(person) {
    person.sprite.setDepth(person.sprite.y + 1.5)
    person.tag.setPosition(person.sprite.x, person.sprite.y - 25 - (person.level || 0) * 10)
  }
  function face(person, dir, step = 0) { person.dir = dir; person.sprite.setFrame(dir * 3 + step) }
  function walk(person, target, dir, duration, done) {
    person.tween?.stop()
    const [x, y] = feet(target)
    person.x = target.x; person.y = target.y
    const began = scene.time.now
    person.tween = scene.tweens.add({
      targets: person.sprite, x, y, duration,
      onUpdate: () => { face(person, dir, [1, 0, 2, 0][Math.floor((scene.time.now - began + (person.phase || 0)) / 95) % 4]); place(person) },
      onComplete: () => { person.phase = ((person.phase || 0) + duration) % 380; person.tween = null; place(person); if (!done?.()) face(person, person.next ?? dir); person.next = undefined },
    })
  }
  function sync() {
    if (!scene || shown < 0) return
    const here = new Set()
    for (const item of list) {
      const mine = item.uid === uid
      const at = mine ? me : item
      if (at.floor !== shown) continue
      here.add(item.uid)
      let person = people.get(item.uid)
      if (!person) {
        const [x, y] = feet(at)
        const back = scene.add.graphics(), text = label('', 6).setOrigin(0, .5), icon = label('', 9).setOrigin(.5, 1)
        person = { sprite: scene.add.sprite(x, y, dress(item.look), at.dir * 3).setOrigin(.5, 1), tag: scene.add.container(x, y - 25, [back, text, icon]).setDepth(mine ? 9501 : 9500), back, text, icon, x: at.x, y: at.y }
        people.set(item.uid, person)
        face(person, at.dir); place(person)
        if (mine) scene.cameras.main.startFollow(person.sprite, true, .18, .18, 0, 12)
      }
      const id = dress(item.look)
      if (person.sprite.texture.key !== id) { const frame = person.sprite.frame.name; person.sprite.setTexture(id, frame) }
      tagFor(person, { ...item, mine })
      if (mine) continue
      const distance = Math.abs(person.x - item.x) + Math.abs(person.y - item.y)
      if (distance > 5) { person.tween?.stop(); person.tween = null; person.x = item.x; person.y = item.y; person.sprite.setPosition(...feet(item)); face(person, item.dir); place(person) }
      else if (distance) { const dx = item.x - person.x, dy = item.y - person.y; person.next = item.dir; walk(person, item, Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 1 : 2) : (dy < 0 ? 3 : 0), Math.max(150, distance * 170)) }
      else if (!person.tween) face(person, item.dir)
    }
    for (const id of [...people.keys()]) if (!here.has(id)) drop(id)
    // Stack the name tags of people standing side by side.
    const crowd = [...people].sort(([a], [b]) => a.localeCompare(b))
    crowd.forEach(([, person], i) => {
      const taken = new Set(crowd.slice(0, i).filter(([, other]) => Math.abs(other.y - person.y) < 1 && Math.abs(other.x - person.x) < 4).map(([, other]) => other.level))
      person.level = 0
      while (taken.has(person.level)) person.level++
      place(person)
    })
  }
  function look() {
    const [dx, dy] = DIRS[me.dir]
    const next = frozen || moving ? undefined : spotAt(me.floor, me.x + dx, me.y + dy)
    if (next !== spot) { spot = next; onSpot(spot) }
  }
  function move() {
    const person = people.get(uid)
    if (!person || frozen || moving || travelling || (!held.length && tap === undefined)) return false
    const dir = held.at(-1) ?? tap, [dx, dy] = DIRS[dir], next = { x: me.x + dx, y: me.y + dy }
    const turned = me.dir !== dir
    tap = undefined
    me.dir = dir
    if (!walkable(me.floor, next.x, next.y)) {
      face(person, dir)
      if (turned) onStep({ ...me })
      const wall = spotAt(me.floor, next.x, next.y)
      if (wall?.bump) { clear(); onInteract(wall) }
      look()
      return false
    }
    moving = true
    Object.assign(me, next)
    onStep({ ...me })
    walk(person, next, dir, fast ? FAST_MS : STEP_MS, () => {
      moving = false
      const trigger = triggerAt(me.floor, me.x, me.y)
      if (trigger) { clear(); onTrigger(trigger) }
      const going = move()
      look()
      return going
    })
    return true
  }
  const typing = event => /INPUT|TEXTAREA|SELECT/.test(event.target?.tagName)
  const down = event => {
    if (frozen || typing(event) || event.ctrlKey || event.metaKey || event.altKey) return
    if (event.code in keys) { event.preventDefault(); press(keys[event.code], true) }
    if (['KeyE', 'Space', 'Enter'].includes(event.code) && !event.repeat && event.target?.tagName !== 'BUTTON') { event.preventDefault(); act() }
  }
  const up = event => { if (event.code in keys) press(keys[event.code], false) }
  const clear = () => { held.length = 0; tap = undefined }
  function press(dir, on) {
    const index = held.indexOf(dir)
    if (on && index < 0) { held.push(dir); tap = dir }
    if (!on && index >= 0) held.splice(index, 1)
  }
  function act() { if (!frozen && !moving && spot) onInteract(spot) }
  addEventListener('keydown', down); addEventListener('keyup', up); addEventListener('blur', clear)

  const game = new Phaser.Game({
    type: Phaser.AUTO, parent, pixelArt: true, roundPixels: true, banner: false, backgroundColor: '#1b1830', audio: { noAudio: true }, input: { keyboard: false, mouse: false, touch: false },
    scale: { mode: Phaser.Scale.RESIZE, width: '100%', height: '100%' },
    scene: {
      create() { scene = this; this.scale.on('resize', fit); ready() },
      update() { move() },
    },
  })
  game.canvas?.setAttribute('aria-hidden', 'true')
  return {
    me,
    people(next, id) { list = next; uid = id; sync() },
    async go({ floor, x, y, dir }, instant = false) {
      await started
      travelling = true
      const camera = scene.cameras.main
      const calm = instant || matchMedia('(prefers-reduced-motion: reduce)').matches
      if (!calm) await new Promise(resolve => { camera.once('camerafadeoutcomplete', resolve); camera.fadeOut(160, 27, 24, 48) })
      if (uid) drop(uid)
      moving = false
      Object.assign(me, { floor, x, y, dir })
      clear()
      drawFloor(floor)
      sync()
      camera.centerOn(...feet(me))
      if (!calm) camera.fadeIn(200, 27, 24, 48)
      travelling = false
      onStep({ ...me }, true)
      look()
    },
    freeze(value) { if (frozen === value) return; frozen = value; clear(); look() },
    fast(value) { fast = value },
    press, act, fit,
    destroy() {
      removeEventListener('keydown', down); removeEventListener('keyup', up); removeEventListener('blur', clear)
      game.destroy(true)
    },
  }
}
