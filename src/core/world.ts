import {BALANCE} from '../config/balance'
import {clamp, contains, grow, type Point, type Rect} from './geometry'
import {buildLayout, type Layout} from './layout'
import type {CatDef, KindDef, MapDef} from './mapDef'
import {rng} from './rng'

export interface Item {
  readonly id: number
  readonly cat: number
  readonly kind: number
  readonly color: number
  at: 'floor' | 'held' | 'shelf'
  /** 在地上時的位置 */
  x: number
  y: number
  /** 被誰拿著（座位）或放在哪個架子 */
  who: number
  /** 拿起的先後，或架上第幾格 */
  n: number
}

/** 世界的所有改變只有這三種，由房主裁定後依序套用。 */
export type Op =
  | {k: 'pick'; p: number; i: number[]}
  | {k: 'put'; p: number; s: number; i: number[]}
  | {k: 'floor'; why: 'drop' | 'bounce' | 'mess' | 'leave'; p?: number; s?: number; i: number[]; xy: number[]}

export interface Effect {
  shelvesDone: number[]
  zonesDone: number[]
  complete: boolean
}

export interface ShelfState {
  slots: (number | null)[]
  filled: number
}

export const zoneAt = (l: Layout, p: Point) => Math.max(0, l.zones.findIndex(z => contains(z, p)))

/** 附近能看得到、拿得到的落點。 */
export function findSpot(l: Layout, near: Point, random: () => number, from = 20, to = 70): Point {
  for (let i = 0; i < 60; i++) {
    const a = random() * Math.PI * 2
    const r = from + random() * (to - from) + i * 2
    const p = {x: Math.round(near.x + Math.cos(a) * r), y: Math.round(near.y + Math.sin(a) * r * 0.8)}
    if (spotOk(l, p)) return p
  }
  return {x: Math.round(near.x), y: Math.round(near.y)}
}

const spotOk = (l: Layout, p: Point) =>
  p.x > 34 && p.y > 34 && p.x < l.size.w - 34 && p.y < l.size.h - 34 && !l.covered.some(r => contains(r, p))

export class World {
  readonly layout: Layout
  readonly items: Item[] = []
  readonly shelves: ShelfState[]
  private order = 0
  /** 已經放回架上的件數 */
  stored = 0

  constructor(
    readonly map: MapDef,
    readonly seed: number
  ) {
    this.layout = buildLayout(map)
    const {slots} = BALANCE.shelf
    this.shelves = this.layout.shelves.map(() => ({slots: Array<number | null>(slots).fill(null), filled: 0}))
    this.scatter()
  }

  /** 每個架子需要的物品剛好各一件，先亂丟在地上。 */
  private scatter() {
    const random = rng(this.seed)
    const {zones} = this.layout
    const grid = new Map<string, Point[]>()
    const {gap, sameZone} = BALANCE.scatter
    const cell = (v: number) => Math.floor(v / gap)
    const crowded = (p: Point, min: number) => {
      for (let dx = -1; dx <= 1; dx++)
        for (let dy = -1; dy <= 1; dy++)
          for (const o of grid.get(`${cell(p.x) + dx},${cell(p.y) + dy}`) ?? []) if (Math.hypot(o.x - p.x, o.y - p.y) < min) return true
      return false
    }
    this.layout.shelves.forEach(shelf => {
      const cat = this.map.cats[shelf.cat]
      for (let n = 0; n < BALANCE.shelf.slots; n++) {
        const kind = Math.floor(random() * cat.kinds.length)
        const color = Math.floor(random() * cat.kinds[kind].colors.length)
        const zone = random() < sameZone ? shelf.zone : Math.floor(random() * zones.length)
        const area = grow(zones[zone], -40)
        let p: Point = this.layout.spawn
        for (let t = 0; t < 400; t++) {
          p = {x: Math.round(area.x + random() * area.w), y: Math.round(area.y + random() * area.h)}
          if (spotOk(this.layout, p) && !crowded(p, gap * (t < 200 ? 1 : 0.6))) break
        }
        const key = `${cell(p.x)},${cell(p.y)}`
        grid.set(key, [...(grid.get(key) ?? []), p])
        this.items.push({id: this.items.length, cat: shelf.cat, kind, color, at: 'floor', x: p.x, y: p.y, who: -1, n: 0})
      }
    })
  }

  cat(item: Item): CatDef {
    return this.map.cats[item.cat]
  }

  kind(item: Item): KindDef {
    return this.cat(item).kinds[item.kind]
  }

  /** 某人手上的物品，先拿的在前。 */
  held(slot: number): Item[] {
    return this.items.filter(i => i.at === 'held' && i.who === slot).sort((a, b) => a.n - b.n)
  }

  shelfDone(s: number) {
    return this.shelves[s].filled === this.shelves[s].slots.length
  }

  shelfRect(s: number): Rect {
    const {x, y, w, h} = this.layout.shelves[s]
    return {x, y: y - 28, w, h: h + 28}
  }

  zoneProgress(zone: number) {
    let filled = 0
    let total = 0
    this.layout.shelves.forEach((s, i) => {
      if (s.zone !== zone) return
      filled += this.shelves[i].filled
      total += this.shelves[i].slots.length
    })
    return total ? filled / total : 1
  }

  get progress() {
    return this.stored / this.items.length
  }

  get complete() {
    return this.stored === this.items.length
  }

  get shelvesDone() {
    return this.shelves.filter(s => s.filled === s.slots.length).length
  }

  get zonesDone() {
    return this.map.zones.filter((_, z) => this.zoneProgress(z) === 1).length
  }

  spot(near: Point, random: () => number) {
    return findSpot(this.layout, near, random)
  }

  /** 套用一個改變。所有人用同樣順序套用，結果就會相同。 */
  apply(op: Op): Effect {
    const effect: Effect = {shelvesDone: [], zonesDone: [], complete: false}
    const wasComplete = this.complete
    op.i.forEach((id, at) => {
      const item = this.items[id]
      if (!item) return
      this.unshelve(item)
      if (op.k === 'pick') Object.assign(item, {at: 'held', who: op.p, n: ++this.order})
      else if (op.k === 'floor') {
        const {w, h} = this.layout.size
        Object.assign(item, {at: 'floor', who: -1, n: 0, x: clamp(op.xy[at * 2], 0, w), y: clamp(op.xy[at * 2 + 1], 0, h)})
      } else {
        const shelf = this.shelves[op.s]
        const n = shelf.slots.indexOf(null)
        if (n < 0) return
        shelf.slots[n] = id
        shelf.filled++
        this.stored++
        Object.assign(item, {at: 'shelf', who: op.s, n})
        if (this.shelfDone(op.s)) {
          effect.shelvesDone.push(op.s)
          const {zone} = this.layout.shelves[op.s]
          if (this.zoneProgress(zone) === 1) effect.zonesDone.push(zone)
        }
      }
    })
    effect.complete = this.complete && !wasComplete
    return effect
  }

  private unshelve(item: Item) {
    if (item.at !== 'shelf') return
    const shelf = this.shelves[item.who]
    shelf.slots[item.n] = null
    shelf.filled--
    this.stored--
  }

  /** 目前狀態，每件兩個數字：地上 x,y；架上 -1-架子,格；手上 -1000-座位,順序。 */
  encode(): number[] {
    return this.items.flatMap(i => (i.at === 'floor' ? [i.x, i.y] : i.at === 'shelf' ? [-1 - i.who, i.n] : [-1000 - i.who, i.n]))
  }

  /** 讀取狀態；內容不合理就丟出錯誤，不會留下讀到一半的世界。 */
  static decode(map: MapDef, seed: number, data: readonly number[]): World {
    const w = new World(map, seed)
    if (!Array.isArray(data) || data.length !== w.items.length * 2 || !data.every(Number.isFinite)) throw new Error('進度資料與地圖不符')
    for (const item of w.items) {
      const a = data[item.id * 2]
      const b = data[item.id * 2 + 1]
      if (a >= 0) {
        if (a > w.layout.size.w || b < 0 || b > w.layout.size.h) throw new Error('物品位置不合理')
        Object.assign(item, {x: a, y: b})
      } else if (a <= -1000) {
        Object.assign(item, {at: 'held', who: -1000 - a, n: b})
        w.order = Math.max(w.order, b)
      } else {
        const s = -1 - a
        const shelf = w.shelves[s]
        if (!shelf || shelf.slots[b] !== null || w.layout.shelves[s].cat !== item.cat) throw new Error('架上資料不合理')
        shelf.slots[b] = item.id
        shelf.filled++
        w.stored++
        Object.assign(item, {at: 'shelf', who: s, n: b})
      }
    }
    return w
  }
}
