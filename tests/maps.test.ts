import {describe, expect, it} from 'vitest'
import {BALANCE} from '../src/config/balance'
import {distance, grow, overlaps, rectDistance} from '../src/core/geometry'
import {isFree} from '../src/core/movement'
import {handOf} from '../src/core/referee'
import {World} from '../src/core/world'
import {THEMES} from '../src/themes'

const STEP = 20
/** 從出生點出發，走得到的所有格點 */
function walkable(w: World) {
  const {solids, size, spawn} = w.layout
  const start = [Math.round(spawn.x / STEP), Math.round(spawn.y / STEP)]
  const seen = new Set([start.join()])
  const queue = [start]
  const out: {x: number; y: number}[] = []
  while (queue.length) {
    const [cx, cy] = queue.pop()!
    out.push({x: cx * STEP, y: cy * STEP})
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const [x, y] = [cx + dx, cy + dy]
      const key = `${x},${y}`
      if (seen.has(key) || x * STEP < 20 || y * STEP < 20 || x * STEP > size.w - 20 || y * STEP > size.h - 10) continue
      if (!isFree(x * STEP, y * STEP, solids)) continue
      seen.add(key)
      queue.push([x, y])
    }
  }
  return out
}

describe.each(THEMES)('$map.name', ({map, items, decor}) => {
  const w = new World(map, 11)

  it('多個分區、約幾百件物品，每類的架子數差不多', () => {
    expect(map.zones.length).toBeGreaterThanOrEqual(6)
    expect(w.items.length).toBeGreaterThanOrEqual(300)
    expect(w.items.length).toBeLessThanOrEqual(450)
    const counts = map.cats.map((_, c) => w.layout.shelves.filter(s => s.cat === c).length)
    expect(Math.max(...counts) - Math.min(...counts)).toBeLessThanOrEqual(2)
    for (const z of map.zones.keys()) expect(w.zoneProgress(z)).toBe(0)
  })

  it('每種物品與擺設都有圖案，顏色格式正確', () => {
    for (const k of map.cats.flatMap(c => c.kinds)) {
      expect(items[k.id], k.id).toBeTypeOf('function')
      for (const c of k.colors) expect(c).toMatch(/^#[0-9a-f]{6}$/)
    }
    for (const [kind] of map.zones.flatMap(z => z.decor)) expect(decor[kind], kind).toBeTypeOf('function')
    const kinds = map.cats.flatMap(c => c.kinds.map(k => k.id))
    expect(new Set(kinds).size).toBe(kinds.length)
  })

  it('架子與擺設不會疊在一起，也不超出自己的分區', () => {
    const {shelves, decor: spots, zones, dividers} = w.layout
    const boxes = [
      ...shelves.map(s => ({name: `架子 ${map.cats[s.cat].name}`, zone: s.zone, r: {x: s.x, y: s.y - 28, w: s.w, h: s.h + 28}})),
      ...spots.filter(d => !map.decor[d.kind].flat).map(d => {
        const {w: dw, tall} = map.decor[d.kind]
        return {name: d.kind, zone: d.zone, r: {x: d.x - dw / 2, y: d.y - tall, w: dw, h: tall}}
      })
    ]
    const bad: string[] = []
    boxes.forEach((a, i) => {
      const z = zones[a.zone]
      const label = `${map.zones[a.zone].name}/${a.name}`
      if (a.r.x < z.x || a.r.x + a.r.w > z.x + z.w || a.r.y + a.r.h > z.y + z.h) bad.push(`${label} 超出分區`)
      if (dividers.some(d => overlaps(a.r, grow(d, 4)))) bad.push(`${label} 碰到隔板`)
      for (const b of boxes.slice(i + 1)) if (overlaps(a.r, b.r)) bad.push(`${label} 疊到 ${b.name}`)
    })
    expect(bad).toEqual([])
  })

  it('每件物品、每個架子都走得到，架子沒有擋住門口', () => {
    const spots = walkable(w)
    const {reach} = BALANCE.player
    for (const i of w.items) expect(spots.some(p => distance(handOf(p), i) < reach - 10), `${i.x},${i.y}`).toBe(true)
    w.layout.shelves.forEach((s, n) => expect(spots.some(p => p.y > s.y + s.h && rectDistance(w.shelfRect(n), handOf(p)) < 40), `${map.zones[s.zone].name} 架 ${n}`).toBe(true))
  })

  it('雜物分散在每一區', () => {
    for (const z of w.layout.zones) {
      const n = w.items.filter(i => i.x >= z.x && i.x < z.x + z.w && i.y >= z.y && i.y < z.y + z.h).length
      expect(n).toBeGreaterThan(15)
    }
  })
})
