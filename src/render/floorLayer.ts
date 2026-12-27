import type Phaser from 'phaser'
import type {Rect} from '../core/geometry'
import type {Layout} from '../core/layout'
import type {Theme} from '../themes/theme'
import {paintFloor} from './floor'

const CW = 600
const CH = 430
/** 預先畫鄰近區塊時，每幀最多花的毫秒數 */
const PREFETCH_MS = 4

interface Chunk {
  cx: number
  cy: number
  tex: Phaser.Textures.CanvasTexture
  image: Phaser.GameObjects.Image
  /** 還沒畫完的步驟；畫完為 null */
  job: Generator<void> | null
}

let serial = 0

/** 地板：只建立鏡頭附近的區塊，離開後釋放貼圖。 */
export class FloorLayer {
  private chunks = new Map<string, Chunk>()
  private id = ++serial

  constructor(
    private scene: Phaser.Scene,
    private theme: Theme,
    private layout: Layout,
    private res: number
  ) {}

  update(view: Rect) {
    const cols = Math.ceil(this.layout.size.w / CW)
    const rows = Math.ceil(this.layout.size.h / CH)
    const x0 = Math.max(0, Math.floor(view.x / CW))
    const y0 = Math.max(0, Math.floor(view.y / CH))
    const x1 = Math.min(cols - 1, Math.floor((view.x + view.w) / CW))
    const y1 = Math.min(rows - 1, Math.floor((view.y + view.h) / CH))
    for (const [key, k] of this.chunks)
      if (k.cx < x0 - 1 || k.cx > x1 + 1 || k.cy < y0 - 1 || k.cy > y1 + 1) {
        this.release(k)
        this.chunks.delete(key)
      }
    for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) this.work(this.get(cx, cy), Infinity)
    // 利用每幀的零碎時間畫好畫面外的鄰近區塊，走過去時才不會卡頓
    for (let cy = Math.max(0, y0 - 1); cy <= Math.min(rows - 1, y1 + 1); cy++)
      for (let cx = Math.max(0, x0 - 1); cx <= Math.min(cols - 1, x1 + 1); cx++) {
        const k = this.get(cx, cy)
        if (k.job) return this.work(k, PREFETCH_MS)
      }
  }

  destroy() {
    for (const k of this.chunks.values()) this.release(k)
    this.chunks.clear()
  }

  private get(cx: number, cy: number): Chunk {
    const key = `${cx},${cy}`
    let k = this.chunks.get(key)
    if (!k) {
      const tex = this.scene.textures.createCanvas(`floor-${this.id}-${key}`, CW * this.res, CH * this.res)!
      const c = tex.getContext()
      c.scale(this.res, this.res)
      c.translate(-cx * CW, -cy * CH)
      const image = this.scene.add.image(cx * CW, cy * CH, tex.key).setOrigin(0).setScale(1 / this.res).setDepth(-10)
      k = {cx, cy, tex, image, job: paintFloor(c, this.theme, this.layout, {x: cx * CW, y: cy * CH, w: CW, h: CH})}
      this.chunks.set(key, k)
    }
    return k
  }

  private work(k: Chunk, budget: number) {
    if (!k.job) return
    const end = performance.now() + budget
    while (performance.now() < end)
      if (k.job.next().done) {
        k.job = null
        k.tex.refresh()
        return
      }
  }

  private release(k: Chunk) {
    k.image.destroy()
    this.scene.textures.remove(k.tex.key)
  }
}
