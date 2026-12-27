import type {Point, Rect} from '../core/geometry'
import type {World} from '../core/world'
import {HEROES} from '../render/heroArt'
import {light, mix} from '../render/pen'
import {h} from './dom'

const W = 336

/** 小地圖：分區、架子進度、還在地上的東西、隊友位置。 */
export class Minimap {
  readonly root = h('canvas', {id: 'minimap', role: 'img', 'aria-label': '小地圖'})
  private base: HTMLCanvasElement | null = null
  private world: World | null = null
  private k = 1
  private last = 0
  /** 地圖內容有變才重畫底圖 */
  stale = true

  setWorld(world: World) {
    this.world = world
    this.k = W / world.layout.size.w
    this.root.width = W * 2
    this.root.height = Math.round(world.layout.size.h * this.k) * 2
    this.root.style.aspectRatio = `${this.root.width} / ${this.root.height}`
    this.base = document.createElement('canvas')
    this.base.width = this.root.width
    this.base.height = this.root.height
    this.stale = true
  }

  draw(now: number, players: Iterable<[number, {view: Point}]>, me: number, view: Rect) {
    const {world, base} = this
    if (!world || !base || now - this.last < 80) return
    this.last = now
    if (this.stale) this.paintBase(world, base)
    const c = this.root.getContext('2d')!
    c.setTransform(1, 0, 0, 1, 0, 0)
    c.drawImage(base, 0, 0)
    c.scale(this.k * 2, this.k * 2)
    c.strokeStyle = 'rgba(255,255,255,.95)'
    c.lineWidth = 18
    c.strokeRect(view.x, view.y, view.w, view.h)
    for (const [slot, p] of players) {
      c.beginPath()
      c.arc(p.view.x, p.view.y, slot === me ? 66 : 52, 0, Math.PI * 2)
      c.fillStyle = HEROES[slot].color
      c.fill()
      c.lineWidth = 20
      c.strokeStyle = slot === me ? '#4a2a40' : '#ffffff'
      c.stroke()
    }
  }

  private paintBase(world: World, el: HTMLCanvasElement) {
    this.stale = false
    const c = el.getContext('2d')!
    c.setTransform(1, 0, 0, 1, 0, 0)
    c.scale(this.k * 2, this.k * 2)
    const {layout, map} = world
    layout.zones.forEach((z, i) => {
      const done = world.zoneProgress(i) === 1
      c.fillStyle = done ? '#fff3b8' : mix(map.zones[i].floor.b, '#5b4a66', 0.12)
      c.fillRect(z.x, z.y, z.w, z.h)
    })
    c.fillStyle = light(map.wood, 0.1)
    for (const r of [...layout.walls, ...layout.dividers]) c.fillRect(r.x, r.y, r.w, r.h)
    layout.shelves.forEach((s, i) => {
      const {color} = map.cats[s.cat]
      const {filled, slots} = world.shelves[i]
      c.fillStyle = mix(color, '#ffffff', 0.72)
      c.fillRect(s.x, s.y, s.w, s.h)
      c.fillStyle = color
      c.fillRect(s.x, s.y, (s.w * filled) / slots.length, s.h)
      c.strokeStyle = mix(color, '#33263c', 0.55)
      c.lineWidth = 12
      c.strokeRect(s.x, s.y, s.w, s.h)
    })
    c.fillStyle = 'rgba(70,40,66,.72)'
    for (const i of world.items) {
      if (i.at !== 'floor') continue
      c.beginPath()
      c.arc(i.x, i.y, 17, 0, Math.PI * 2)
      c.fill()
    }
  }
}
