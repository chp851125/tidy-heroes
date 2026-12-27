export type Ctx = CanvasRenderingContext2D
export type Box = [x: number, y: number, w: number, h: number]
export interface PaintOptions {
  /** 不描邊、不加光影 */
  flat?: boolean
  /** 描邊粗細 */
  line?: number
  /** 光影漸層的範圍 */
  box?: Box
  rot?: number
}

export const FONT = '"Microsoft JhengHei", "PingFang TC", "Noto Sans TC", sans-serif'
export const INK = '#4a3040'
const TAU = Math.PI * 2

const toRgb = (hex: string) => {
  const n = parseInt(hex.slice(1, 7), 16)
  return [n >> 16, (n >> 8) & 255, n & 255]
}
/** 兩色混合，k 為第二色的比例。 */
export function mix(a: string, b: string, k: number): string {
  const x = toRgb(a)
  const y = toRgb(b)
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * k).toString(16).padStart(2, '0')).join('')
}
export const light = (c: string, k = 0.35) => mix(c, '#fff6d8', k)
export const dark = (c: string, k = 0.3) => mix(c, '#35305e', k)

/** 日系動畫背景風的畫筆：左上暖光、右下冷影，描邊用同色系深色細線。 */
export class Pen {
  constructor(readonly c: Ctx) {
    c.lineJoin = c.lineCap = 'round'
  }

  paint(path: Path2D, fill: string, o: PaintOptions = {}) {
    const {c} = this
    const solid = fill[0] === '#' && fill.length === 7
    if (o.flat || !solid) {
      c.fillStyle = fill
      c.fill(path)
      return
    }
    const [x, y, w, h] = o.box ?? [-22, -22, 44, 44]
    const g = c.createLinearGradient(x, y, x + w * 0.5, y + h)
    g.addColorStop(0, mix(fill, '#fff3c8', 0.36))
    g.addColorStop(0.5, fill)
    g.addColorStop(1, mix(fill, '#35437a', 0.2))
    c.fillStyle = g
    c.fill(path)
    c.strokeStyle = mix(fill, '#33263c', 0.62)
    c.lineWidth = o.line ?? 1.5
    c.stroke(path)
  }

  rr(x: number, y: number, w: number, h: number, r: number | number[], fill: string, o?: PaintOptions) {
    const p = new Path2D()
    p.roundRect(x, y, w, h, r)
    this.paint(p, fill, {box: [x, y, w, h], ...o})
  }

  el(x: number, y: number, rx: number, ry: number, fill: string, o?: PaintOptions) {
    const p = new Path2D()
    p.ellipse(x, y, rx, ry, o?.rot ?? 0, 0, TAU)
    this.paint(p, fill, {box: [x - rx, y - ry, rx * 2, ry * 2], ...o})
  }

  /** SVG 路徑 */
  d(path: string, fill: string, o?: PaintOptions) {
    this.paint(new Path2D(path), fill, o)
  }

  ln(path: string, color: string, width: number, dash?: number[]) {
    const {c} = this
    c.save()
    if (dash) {
      c.setLineDash(dash)
      c.lineCap = 'butt'
    }
    c.strokeStyle = color
    c.lineWidth = width
    c.stroke(new Path2D(path))
    c.restore()
  }

  text(s: string, x: number, y: number, size: number, color: string, align: CanvasTextAlign = 'center') {
    const {c} = this
    c.font = `bold ${size}px ${FONT}`
    c.textAlign = align
    c.textBaseline = 'middle'
    c.fillStyle = color
    c.fillText(s, x, y)
  }

  face(x: number, y: number, gap = 5, s = 1) {
    const flat = {flat: true}
    for (const k of [-1, 1]) {
      this.el(x + k * gap, y, 1.9 * s, 2.6 * s, INK, flat)
      this.el(x + k * gap - 0.6 * s, y - 0.9 * s, 0.7 * s, 0.8 * s, '#ffffff', flat)
      this.el(x + k * (gap + 3 * s), y + 4 * s, 2.4 * s, 1.5 * s, 'rgba(255,120,140,.5)', flat)
    }
    this.ln(`M${x - 2 * s} ${y + 3.4 * s}q${2 * s} ${2.4 * s} ${4 * s} 0`, INK, 1.3 * s)
  }

  star(x: number, y: number, r: number, fill: string, o?: PaintOptions) {
    let s = ''
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5 - Math.PI / 2
      const q = i % 2 ? r * 0.5 : r
      s += `${i ? 'L' : 'M'}${x + Math.cos(a) * q} ${y + Math.sin(a) * q}`
    }
    this.d(s + 'Z', fill, {box: [x - r, y - r, r * 2, r * 2], ...o})
  }

  heart(x: number, y: number, r: number, fill: string, o?: PaintOptions) {
    this.d(
      `M${x} ${y + r}C${x - r * 1.9} ${y - r * 0.2} ${x - r * 0.9} ${y - r * 1.3} ${x} ${y - r * 0.4}C${x + r * 0.9} ${y - r * 1.3} ${x + r * 1.9} ${y - r * 0.2} ${x} ${y + r}Z`,
      fill,
      {box: [x - r, y - r, r * 2, r * 2], ...o}
    )
  }

  /** 腳下的冷色影子，微微往右下偏 */
  shadow(x: number, y: number, rx: number, ry = rx * 0.28) {
    this.el(x + rx * 0.06, y, rx, ry, 'rgba(52,44,104,.24)')
  }

  at(x: number, y: number, draw: () => void, scale = 1, rot = 0) {
    this.c.save()
    this.c.translate(x, y)
    this.c.rotate(rot)
    this.c.scale(scale, scale)
    draw()
    this.c.restore()
  }
}
