import type {Rect} from '../core/geometry'
import {overlaps} from '../core/geometry'
import {World} from '../core/world'
import type {Theme} from '../themes/theme'
import {paintFloor} from './floor'
import {drawHero, HERO} from './heroArt'
import {Pen, type Ctx} from './pen'
import {drawItem, drawShelf, SHELF_TEX, slotAt} from './textures'

/** 首頁與選圖卡片用：直接畫出地圖的一角。heroes 為 [座位, x, y]。 */
export function paintPreview(c: Ctx, theme: Theme, area: Rect, scale: number, heroes: [number, number, number][] = [], filled = 0) {
  const world = new World(theme.map, 5)
  const {layout, map} = world
  layout.shelves.forEach((s, n) => {
    const count = Math.max(0, Math.min(10, Math.round(filled * 10 + ((n * 7) % 5) - 2)))
    const i = world.items.filter(o => o.cat === s.cat && o.at === 'floor').slice(0, filled ? count : 0)
    world.apply({k: 'put', p: 0, s: n, i: i.map(o => o.id)})
  })
  c.save()
  c.scale(scale, scale)
  c.translate(-area.x, -area.y)
  for (const _ of paintFloor(c, theme, layout, area));
  const things: [number, () => void][] = []
  layout.shelves.forEach((s, n) => {
    if (!overlaps({x: s.x - 20, y: s.y - 50, w: s.w + 40, h: s.h + 70}, area)) return
    things.push([s.y + s.h, () => {
      c.save()
      c.translate(s.x - SHELF_TEX.x, s.y - SHELF_TEX.y)
      drawShelf(c, theme, s.cat)
      c.restore()
      world.shelves[n].slots.forEach((id, k) => {
        if (id === null) return
        const at = slotAt(k)
        const o = world.items[id]
        new Pen(c).at(s.x + at.x, s.y + at.y, () => drawItem(c, theme, o.cat, o.kind, o.color, false), 0.86)
      })
    }])
  })
  for (const d of layout.decor) if (!map.decor[d.kind].flat) things.push([d.y, () => new Pen(c).at(d.x, d.y, () => theme.decor[d.kind](new Pen(c)))])
  for (const i of world.items) {
    if (i.at !== 'floor' || !overlaps({x: i.x - 30, y: i.y - 30, w: 60, h: 60}, area)) continue
    things.push([i.y + 12, () => new Pen(c).at(i.x, i.y, () => drawItem(c, theme, i.cat, i.kind, i.color, false), 1, ((i.id * 37) % 40 - 20) / 57)])
  }
  for (const [slot, x, y] of heroes)
    things.push([y, () => {
      new Pen(c).el(x + 2, y - 2, 27, 8, 'rgba(52,44,104,.26)')
      c.save()
      c.translate(x - HERO.footX, y - HERO.footY)
      drawHero(c, slot, slot % 3)
      c.restore()
    }])
  things.sort((a, b) => a[0] - b[0]).forEach(t => t[1]())
  c.restore()
}

/** 角色小頭像 */
export function heroCanvas(slot: number, px: number): HTMLCanvasElement {
  const el = document.createElement('canvas')
  const k = (px * 2) / HERO.w
  el.width = px * 2
  el.height = Math.round(HERO.h * k)
  const c = el.getContext('2d')!
  c.scale(k, k)
  drawHero(c, slot)
  return el
}
