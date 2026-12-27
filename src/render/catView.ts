import type Phaser from 'phaser'
import {BALANCE} from '../config/balance'
import type {Point} from '../core/geometry'
import type {World} from '../core/world'
import {drawCat, type CatPose} from './catArt'
import {Pen} from './pen'
import {make, RES} from './textures'

const W = 110
const H = 90
const POSES: CatPose[] = ['sleep', 'sit', 'run0', 'run1']

/** 會搗蛋的貓：平常在窩裡睡，房主通知後跑去撥架子。只負責畫面，結果由房主裁定。 */
export class CatView {
  private image: Phaser.GameObjects.Image
  private home: Point
  private pos: Point
  private run: {from: Point; to: Point; t: number; ms: number; then: () => void} | null = null
  private timer: Phaser.Time.TimerEvent | null = null

  constructor(
    private scene: Phaser.Scene,
    private world: World
  ) {
    for (const pose of POSES)
      make(scene, `cat-${pose}`, W, H, c => {
        c.translate(W / 2, H - 14)
        drawCat(new Pen(c), '#f0a862', pose)
      })
    const {zone, x, y} = world.map.cat!
    const z = world.layout.zones[zone]
    this.home = {x: z.x + x, y: z.y + y}
    this.pos = {...this.home}
    this.image = scene.add.image(0, 0, 'cat-sleep').setOrigin(0.5, (H - 14) / H).setScale(1 / RES)
    this.pose('sleep')
  }

  /** 跑到架子前撥兩下，過一會兒再回窩裡 */
  raid(shelf: number) {
    const s = this.world.layout.shelves[shelf]
    this.timer?.remove()
    this.go({x: s.x + s.w / 2, y: s.y + s.h + 22}, BALANCE.cat.runMs * 0.9, () => {
      this.pose('sit')
      this.timer = this.scene.time.delayedCall(4000, () => this.go(this.home, 5000, () => this.pose('sleep')))
    })
  }

  private go(to: Point, ms: number, then: () => void) {
    this.run = {from: {...this.pos}, to, t: 0, ms, then}
    this.image.setFlipX(to.x > this.pos.x)
  }

  private pose(pose: CatPose, hop = 0) {
    const bed = pose === 'sleep' ? 16 : 0
    this.image
      .setTexture(`cat-${pose}`)
      .setPosition(this.pos.x, this.pos.y + bed - 16 - hop)
      .setDepth(this.pos.y + 20)
  }

  update(delta: number) {
    const {run} = this
    if (!run) return
    run.t = Math.min(1, run.t + delta / run.ms)
    this.pos = {x: run.from.x + (run.to.x - run.from.x) * run.t, y: run.from.y + (run.to.y - run.from.y) * run.t}
    const beat = (run.t * run.ms) / 150
    this.pose(Math.floor(beat) % 2 ? 'run1' : 'run0', Math.abs(Math.sin((beat * Math.PI) / 2)) * 16)
    if (run.t < 1) return
    this.run = null
    run.then()
  }
}
