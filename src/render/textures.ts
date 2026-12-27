import type Phaser from 'phaser'
import {SHELF} from '../core/layout'
import type {MapDef} from '../core/mapDef'
import {BALANCE} from '../config/balance'
import type {Theme} from '../themes/theme'
import {drawEmoteBubble, EMOTES} from './emoteArt'
import {drawHero, HERO, HEROES} from './heroArt'
import {dark, light, mix, Pen, type Ctx} from './pen'

/** 貼圖解析度：畫面座標的兩倍，高解析度螢幕才清楚 */
export const RES = 2
export const ITEM = 60
const DECOR_PAD = 46

export const itemKey = (map: string, cat: number, kind: number, color: number) => `item-${map}-${cat}-${kind}-${color}`
export const shelfKey = (map: string, cat: number) => `shelf-${map}-${cat}`
export const decorKey = (map: string, kind: string) => `decor-${map}-${kind}`

/** 畫一件物品，中心在 (0,0)；外圈有淡淡的亮邊，疊在花地板上也看得清楚。 */
export function drawItem(c: Ctx, theme: Theme, cat: number, kind: number, color: number, halo = true) {
  const def = theme.map.cats[cat].kinds[kind]
  const draw = theme.items[def.id]
  if (!draw) throw new Error(`${theme.map.id}：物品 ${def.id} 沒有圖案`)
  if (!halo) {
    c.save()
    draw(new Pen(c), def.colors[color])
    c.restore()
    return
  }
  const k = c.getTransform().a
  const size = ITEM * k
  const tmp = document.createElement('canvas')
  tmp.width = tmp.height = size
  const t = tmp.getContext('2d')!
  t.scale(k, k)
  t.translate(ITEM / 2, ITEM / 2)
  draw(new Pen(t), def.colors[color])
  c.save()
  c.shadowColor = 'rgba(255,255,246,.95)'
  c.shadowBlur = 3.5 * k
  for (let i = 0; i < 3; i++) c.drawImage(tmp, -ITEM / 2, -ITEM / 2, ITEM, ITEM)
  c.restore()
}

/** 給介面用的物品小圖。 */
export function itemCanvas(theme: Theme, cat: number, kind: number, color: number, px: number): HTMLCanvasElement {
  const el = document.createElement('canvas')
  el.width = el.height = px * 2
  const c = el.getContext('2d')!
  c.scale((px * 2) / ITEM, (px * 2) / ITEM)
  c.translate(ITEM / 2, ITEM / 2)
  drawItem(c, theme, cat, kind, color, false)
  return el
}

/** 架子貼圖的範圍：上方留給招牌，右下留給影子 */
export const SHELF_TEX = {w: SHELF.w + 24, h: SHELF.h + 58, x: 10, y: 42}

/** 架上第 n 格的中心，相對於架子左上角 */
export function slotAt(n: number) {
  const perRow = BALANCE.shelf.slots / 2
  return {x: 28 + (n % perRow) * ((SHELF.w - 56) / (perRow - 1)), y: n < perRow ? 40 : 98}
}

export function drawShelf(c: Ctx, theme: Theme, cat: number) {
  const {wood} = theme.map
  const def = theme.map.cats[cat]
  const p = new Pen(c)
  c.translate(SHELF_TEX.x, SHELF_TEX.y)
  const {w, h} = SHELF
  p.rr(6, h - 10, w + 6, 20, 9, 'rgba(52,44,104,.24)')
  p.rr(0, 0, w, h, 7, wood)
  const back = mix(wood, '#4a2a3a', 0.42)
  for (const [y, hh] of [[10, 52], [70, 50]] as const) {
    p.rr(9, y, w - 18, hh, 4, back, {flat: true})
    // 層板投下的影子
    p.rr(9, y, w - 18, 9, [4, 4, 0, 0], 'rgba(40,24,60,.3)')
    for (let x = 40; x < w - 20; x += 38) p.ln(`M${x} ${y + 10}v${hh - 12}`, 'rgba(40,20,40,.14)', 1)
  }
  for (const y of [60, h - 15]) {
    p.rr(3, y, w - 6, 11, 3, light(wood, 0.25))
    p.ln(`M12 ${y + 6}h52M90 ${y + 5}h70`, 'rgba(110,60,30,.25)', 1)
  }
  for (let n = 0; n < BALANCE.shelf.slots; n++) {
    const s = slotAt(n)
    p.el(s.x, s.y + 15, 12, 3.4, mix(def.color, '#ffffff', 0.4) + '88')
  }
  p.rr(24, -30, w - 48, 38, 12, def.color, {line: 1.8})
  p.ln(`M36 -24H${w - 38}`, 'rgba(255,255,255,.5)', 2)
  p.el(46, -11, 17, 17, '#fffdf6', {line: 1.2})
  p.at(46, -11, () => drawItem(c, theme, cat, 0, 0, false), 0.62)
  p.text(def.name, w / 2 + 18, -10, 21, dark(def.color, 0.78))
}

export function make(scene: Phaser.Scene, key: string, w: number, h: number, draw: (c: Ctx) => void, res = RES) {
  if (scene.textures.exists(key)) return
  const t = scene.textures.createCanvas(key, Math.ceil(w * res), Math.ceil(h * res))!
  const c = t.getContext()
  c.scale(res, res)
  draw(c)
  t.refresh()
}

/** 擺設貼圖尺寸，原點在底部中央往上 PAD/2 */
export const decorSize = (map: MapDef, kind: string) => {
  const d = map.decor[kind]
  return {w: d.w + DECOR_PAD * 2, h: d.tall + DECOR_PAD * 1.5, originY: 1 - (DECOR_PAD * 0.7) / (d.tall + DECOR_PAD * 1.5)}
}

export function makeThemeTextures(scene: Phaser.Scene, theme: Theme) {
  const {map} = theme
  map.cats.forEach((cat, ci) => {
    cat.kinds.forEach((kind, ki) =>
      kind.colors.forEach((_, co) =>
        make(scene, itemKey(map.id, ci, ki, co), ITEM, ITEM, c => {
          c.translate(ITEM / 2, ITEM / 2)
          drawItem(c, theme, ci, ki, co)
        })
      )
    )
    make(scene, shelfKey(map.id, ci), SHELF_TEX.w, SHELF_TEX.h, c => drawShelf(c, theme, ci))
  })
  for (const kind of new Set(map.zones.flatMap(z => z.decor.map(d => d[0])))) {
    const {w, h, originY} = decorSize(map, kind)
    make(scene, decorKey(map.id, kind), w, h, c => {
      c.translate(w / 2, h * originY)
      theme.decor[kind](new Pen(c))
    })
  }
}

export function makeSharedTextures(scene: Phaser.Scene) {
  EMOTES.forEach((_, i) =>
    make(scene, `emote-${i}`, 56, 68, c => {
      c.translate(28, 62)
      drawEmoteBubble(c, i)
    })
  )
  HEROES.forEach((_, i) => {
    for (let step = 0; step < 3; step++)
      for (const carry of [false, true]) make(scene, `hero-${i}-${step}-${carry ? 1 : 0}`, HERO.w, HERO.h, c => drawHero(c, i, step, carry))
  })
  make(scene, 'shadow', 64, 24, c => new Pen(c).el(32, 12, 28, 9, 'rgba(52,44,104,.26)'))
  make(scene, 'ring', 72, 72, c => {
    const g = c.createRadialGradient(36, 36, 10, 36, 36, 35)
    g.addColorStop(0, 'rgba(255,255,255,.9)')
    g.addColorStop(0.62, 'rgba(255,244,170,.75)')
    g.addColorStop(1, 'rgba(255,230,120,0)')
    c.fillStyle = g
    c.fillRect(0, 0, 72, 72)
  })
  make(scene, 'star', 28, 28, c => new Pen(c).star(14, 15, 12, '#ffe27a', {line: 1.2}))
  make(scene, 'spark', 24, 24, c => {
    c.beginPath()
    for (let k = 0; k < 8; k++) {
      const d = k % 2 ? 3 : 11
      c.lineTo(12 + Math.cos((k * Math.PI) / 4) * d, 12 + Math.sin((k * Math.PI) / 4) * d)
    }
    c.fillStyle = '#fffbe0'
    c.fill()
  })
}
