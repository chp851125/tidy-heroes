import {BALANCE} from '../config/balance'
import {overlaps, type Rect} from '../core/geometry'
import type {Layout} from '../core/layout'
import type {FloorKind} from '../core/mapDef'
import {rng} from '../core/rng'
import type {Theme} from '../themes/theme'
import {dark, light, mix, Pen, type Ctx} from './pen'
import {drawItem} from './textures'

const F = {flat: true}
const {wall: WALL} = BALANCE.zone
/** 由座標決定的亂數，重畫時圖樣不會變 */
const hash = (x: number, y: number) => rng(Math.round(x) * 73856093 ^ Math.round(y) * 19349663)()

type Pattern = (p: Pen, x: number, y: number, a: string, b: string) => void
/** 各種地板的一格；[寬, 高, 畫法] */
const FLOORS: Record<FloorKind, [number, number, Pattern]> = {
  check: [60, 60, (p, x, y, a, b) => {
    const odd = (Math.round(x / 60) + Math.round(y / 60)) & 1
    const f = mix(odd ? a : b, '#ffffff', hash(x, y) * 0.16)
    p.rr(x, y, 60, 60, 0, f, F)
    p.d(`M${x} ${y + 60}V${y}H${x + 60}L${x + 57} ${y + 3}H${x + 3}V${y + 57}Z`, 'rgba(255,255,255,.35)', F)
    p.d(`M${x + 60} ${y}V${y + 60}H${x}L${x + 3} ${y + 57}H${x + 57}V${y + 3}Z`, 'rgba(90,60,110,.09)', F)
  }],
  plank: [240, 40, (p, x, y, a, b) => {
    const shift = ((Math.round(y / 40) % 3) * 80)
    p.rr(x, y, 240, 40, 0, a, F)
    for (const [ox, w] of [[0, shift], [shift, 240 - shift]] as const) {
      if (!w) continue
      p.rr(x + ox, y, w, 40, 0, mix(a, b, hash(x + ox, y)), F)
      p.ln(`M${x + ox} ${y}v40`, 'rgba(100,60,50,.28)', 1.2)
      const g = y + 10 + hash(x + ox, y + 1) * 18
      p.ln(`M${x + ox + 10} ${g}q${w * 0.3} ${hash(y, x) * 8 - 4} ${w * 0.75} 0`, 'rgba(110,70,40,.16)', 1.2)
    }
    p.ln(`M${x} ${y + 39.4}h240`, 'rgba(100,60,50,.26)', 1.2)
    p.ln(`M${x} ${y + 1}h240`, 'rgba(255,255,255,.28)', 1.2)
  }],
  tile: [100, 100, (p, x, y, a, b) => {
    p.rr(x, y, 100, 100, 0, mix(a, b, hash(x, y) * 0.55), F)
    p.ln(`M${x} ${y}h100M${x} ${y}v100`, 'rgba(80,80,120,.2)', 1.6)
    p.d(`M${x + 12} ${y + 70}L${x + 70} ${y + 12}H${x + 88}L${x + 12} ${y + 88}Z`, 'rgba(255,255,255,.16)', F)
    p.d(`M${x + 50} ${y - 9}l9 9l-9 9l-9 -9Z`, b, F)
  }],
  dots: [80, 80, (p, x, y, a, b) => {
    p.rr(x, y, 80, 80, 0, a, F)
    p.el(x + 20, y + 20, 9, 9, b, F)
    p.el(x + 60, y + 60, 9, 9, b, F)
    for (let i = 0; i < 5; i++) p.el(x + hash(x + i, y) * 80, y + hash(x, y + i) * 80, 1.4, 1.4, 'rgba(90,60,110,.14)', F)
  }],
  hex: [84, 72, (p, x, y, a, b) => {
    p.rr(x, y, 84, 72, 0, a, F)
    for (const [ox, oy] of [[0, 0], [42, 36], [84, 0], [0, 72], [84, 72]] as const) {
      const f = mix(a, b, hash(x + ox, y + oy))
      p.d(`M${x + ox - 27} ${y + oy}l13.500 -34h27l13.500 34l-13.500 34h-27Z`, f, F)
      p.ln(`M${x + ox - 27} ${y + oy}l13.500 -34h27l13.500 34l-13.500 34h-27Z`, 'rgba(255,255,255,.6)', 2)
    }
  }]
}

function drawWindow(p: Pen, x: number, y: number, trim: string) {
  p.rr(x - 5, y - 5, 84, 62, 5, trim, {line: 1.3})
  p.c.save()
  const clip = new Path2D()
  clip.roundRect(x, y, 74, 52, 3)
  p.c.clip(clip)
  const g = p.c.createLinearGradient(0, y, 0, y + 52)
  g.addColorStop(0, '#8fd0f2')
  g.addColorStop(1, '#e6f6f4')
  p.c.fillStyle = g
  p.c.fillRect(x, y, 74, 52)
  p.el(x + 22, y + 15, 13, 5, 'rgba(255,255,255,.9)')
  p.el(x + 32, y + 12, 9, 6, 'rgba(255,255,255,.9)')
  p.el(x + 14, y + 56, 30, 18, '#8cc98a', F)
  p.el(x + 58, y + 58, 28, 22, '#6fb67c', F)
  p.d(`M${x + 40} ${y}h12l-26 52h-12Z`, 'rgba(255,255,255,.3)', F)
  p.c.restore()
  p.ln(`M${x + 37} ${y}v52M${x} ${y + 26}h74`, trim, 3)
  p.rr(x - 9, y + 55, 92, 7, 3, trim, {line: 1})
}

/** 牆面：每 120 像素輪流放窗、海報、置物板 */
function drawWall(p: Pen, theme: Theme, r: Rect, color: string, seed: number, outer: boolean) {
  const {c} = p
  const {map} = theme
  c.save()
  c.beginPath()
  c.rect(r.x, r.y, r.w, r.h)
  c.clip()
  const g = c.createLinearGradient(0, r.y, 0, r.y + r.h)
  g.addColorStop(0, dark(color, 0.12))
  g.addColorStop(0.35, color)
  g.addColorStop(1, light(color, 0.2))
  c.fillStyle = g
  c.fillRect(r.x, r.y, r.w, r.h)
  for (let x = Math.ceil(r.x / 36) * 36; x < r.x + r.w; x += 36) p.rr(x, r.y, 16, r.h, 0, 'rgba(255,255,255,.15)')
  const trim = '#fff4e0'
  p.rr(r.x, r.y, r.w, 9, 0, trim, F)
  p.ln(`M${r.x} ${r.y + 9}h${r.w}`, 'rgba(80,50,90,.35)', 1.3)
  // 掛在牆上的東西，避開架子招牌會擋住的高度也無妨：被擋住的部分自然看不到
  for (let x = r.x + 26, n = seed; x < r.x + r.w - 90; x += 118, n++) {
    const y = r.y + 24
    if (outer ? n % 2 === 0 : n % 4 === 0) drawWindow(p, x, y, trim)
    else if (n % 4 === 1) {
      const cat = n % map.cats.length
      p.rr(x + 8, y - 4, 58, 62, 3, dark(map.wood, 0.2), {line: 1.2})
      p.rr(x + 13, y + 1, 48, 52, 1, light(map.cats[cat].color, 0.65), F)
      p.at(x + 37, y + 26, () => drawItem(c, theme, cat, (n >> 1) % map.cats[cat].kinds.length, 0, false), 0.9)
    } else {
      p.rr(x, y + 34, 78, 8, 2, map.wood, {line: 1.1})
      for (let i = 0; i < 3; i++) {
        const cat = (n + i) % map.cats.length
        p.at(x + 15 + i * 25, y + 21, () => drawItem(c, theme, cat, i % map.cats[cat].kinds.length, (n + i) % map.cats[cat].kinds[i % map.cats[cat].kinds.length].colors.length, false), 0.58)
      }
    }
  }
  // 三角旗
  const flags = ['#f79ab0', '#ffd05c', '#7ccb92', '#7cc4ec', '#b9a0e4']
  p.ln(`M${r.x} ${r.y + 9}${Array.from({length: Math.ceil(r.w / 150)}, () => 'q75 26 150 0').join('')}`, 'rgba(90,60,90,.55)', 1.3)
  for (let x = r.x, n = 0; x < r.x + r.w; x += 30, n++) {
    const t = ((x - r.x) % 150) / 150
    const y = r.y + 9 + 4 * 13 * t * (1 - t)
    p.d(`M${x + 2} ${y}h20l-10 17Z`, flags[(n + seed) % 5], {box: [x, y, 22, 17], line: 0.9})
  }
  p.rr(r.x, r.y + r.h - 18, r.w, 18, 0, trim, F)
  p.ln(`M${r.x} ${r.y + r.h - 18}h${r.w}`, 'rgba(80,50,90,.3)', 1.3)
  p.ln(`M${r.x} ${r.y + r.h - 12}h${r.w}`, 'rgba(80,50,90,.12)', 1.2)
  c.restore()
  // 牆角落在地板上的影子
  const s = c.createLinearGradient(0, r.y + r.h, 0, r.y + r.h + 26)
  s.addColorStop(0, 'rgba(52,44,104,.3)')
  s.addColorStop(1, 'rgba(52,44,104,0)')
  c.fillStyle = s
  c.fillRect(r.x, r.y + r.h, r.w, 26)
}

/** 畫出地板、地毯、牆與窗光；座標為世界座標，area 以外不必畫。 */
export function* paintFloor(c: Ctx, theme: Theme, layout: Layout, area: Rect): Generator<void> {
  const p = new Pen(c)
  const {map} = theme
  const clipTo = (r: Rect, draw: () => void) => {
    if (!overlaps(r, area)) return
    c.save()
    c.beginPath()
    c.rect(r.x, r.y, r.w, r.h)
    c.clip()
    draw()
    c.restore()
  }
  for (const [i, z] of layout.zones.entries()) {
    clipTo(z, () => {
      const {kind, a, b} = map.zones[i].floor
      const [w, h, draw] = FLOORS[kind]
      const x0 = Math.max(z.x, area.x)
      const y0 = Math.max(z.y, area.y)
      for (let y = Math.floor((y0 - 20) / h) * h; y < Math.min(z.y + z.h, area.y + area.h) + 20; y += h)
        for (let x = Math.floor((x0 - 30) / w) * w; x < Math.min(z.x + z.w, area.x + area.w) + 30; x += w) draw(p, x, y, a, b)
    })
    yield
    const rug = map.zones[i].rug
    if (rug) {
      const [x, y] = [z.x + rug.x, z.y + rug.y]
      if (overlaps({x: x - rug.rx - 20, y: y - rug.ry - 20, w: rug.rx * 2 + 40, h: rug.ry * 2 + 40}, area)) {
        for (let a = 0; a < 64; a++) {
          const t = (a / 64) * Math.PI * 2
          p.ln(`M${x + Math.cos(t) * rug.rx} ${y + Math.sin(t) * rug.ry}l${Math.cos(t) * 10} ${Math.sin(t) * 8}`, light(rug.color, 0.6), 4)
        }
        p.el(x, y, rug.rx, rug.ry, light(rug.color, 0.55), {line: 1.4})
        p.el(x, y, rug.rx - 18, rug.ry - 14, rug.color, {line: 0.8})
        const q = [rug.rx - 38, rug.ry - 30]
        p.ln(`M${x - q[0]} ${y}a${q[0]} ${q[1]} 0 1 0 ${q[0] * 2} 0a${q[0]} ${q[1]} 0 1 0 ${-q[0] * 2} 0`, 'rgba(255,255,255,.7)', 4, [13, 12])
      }
    }
    yield
  }
  for (const d of layout.decor) {
    const def = map.decor[d.kind]
    if (!def.flat || !overlaps({x: d.x - def.w / 2 - 20, y: d.y - def.tall - 20, w: def.w + 40, h: def.tall + 40}, area)) continue
    p.at(d.x, d.y, () => theme.decor[d.kind](p))
    yield
  }
  // 窗光：只落在最上排，往左下斜
  c.save()
  c.globalCompositeOperation = 'soft-light'
  for (let x = 60; x < layout.size.w; x += 236) {
    if (!overlaps({x: x - 230, y: WALL, w: 340, h: 560}, area)) continue
    const g = c.createLinearGradient(x, WALL, x - 150, WALL + 540)
    g.addColorStop(0, 'rgba(255,248,205,.95)')
    g.addColorStop(1, 'rgba(255,248,205,0)')
    c.fillStyle = g
    c.beginPath()
    c.moveTo(x, WALL)
    c.lineTo(x + 78, WALL)
    c.lineTo(x - 62, WALL + 540)
    c.lineTo(x - 210, WALL + 540)
    c.fill()
  }
  c.restore()
  yield
  for (const [n, r] of layout.walls.entries()) {
    if (!overlaps({...r, h: r.h + 30}, area)) continue
    const zone = layout.zones.findIndex(z => r.x >= z.x && r.x < z.x + z.w && r.y >= z.y && r.y < z.y + z.h)
    drawWall(p, theme, r, map.zones[zone].wall, n * 3, r.y === 0)
    if (r.y > 0) {
      // 門框
      const inner = r.x % BALANCE.zone.w === 0 ? r.x + r.w - 12 : r.x
      p.rr(inner, r.y, 12, r.h, 2, map.wood, {line: 1.4})
    }
    yield
  }
  for (const r of layout.dividers) {
    if (!overlaps({...r, w: r.w + 20, h: r.h + 14}, area)) continue
    p.rr(r.x + 5, r.y + 6, r.w + 8, r.h + 6, 6, 'rgba(52,44,104,.2)')
    p.rr(r.x, r.y, r.w, r.h, 5, dark(map.wood, 0.12))
    p.rr(r.x + 2, r.y, r.w - 4, r.h - 20, 4, light(map.wood, 0.3), {line: 1})
    for (let y = r.y + 14; y < r.y + r.h - 36; y += 26) {
      p.el(r.x + r.w / 2 - 3, y, 6, 6, '#6cbf6a', {line: 0.8})
      p.el(r.x + r.w / 2 + 4, y + 7, 6, 6, '#4fa65c', {line: 0.8})
      p.el(r.x + r.w / 2, y - 2, 2.6, 2.6, ['#ff9db8', '#ffd666', '#ffffff'][Math.round(y / 26) % 3], {line: 0.6})
    }
  }
}
