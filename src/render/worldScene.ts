import Phaser from 'phaser'
import {BALANCE} from '../config/balance'
import {contains, distance, rectDistance, type Point} from '../core/geometry'
import {isFree, movePlayer} from '../core/movement'
import {handOf} from '../core/referee'
import {zoneAt, type Effect, type Item, type Op, type World} from '../core/world'
import type {Coop} from '../game/coop'
import type {Theme} from '../themes/theme'
import type {Hud} from '../ui/hud'
import {CatView} from './catView'
import {FloorLayer} from './floorLayer'
import {FONT, light} from './pen'
import {PlayerView} from './playerView'
import {decorKey, decorSize, itemKey, makeSharedTextures, makeThemeTextures, RES, SHELF_TEX, shelfKey, slotAt} from './textures'

/** 正在輸入文字或開著對話框時，不要移動角色 */
const isTyping = () => document.querySelector('dialog[open]') !== null || document.activeElement instanceof HTMLInputElement || document.activeElement instanceof HTMLTextAreaElement
/** 滑鼠離物品中心多近算是點到 */
const CLICK_R = 30

export interface SceneData {
  coop: Coop
  hud: Hud
  theme: Theme
  dpr: number
  nameOf: (slot: number) => string
}

type Target = {kind: 'item'; item: Item; near: boolean} | {kind: 'shelf'; shelf: number; near: boolean} | null

export class WorldScene extends Phaser.Scene {
  private o!: SceneData
  private world!: World
  private floor?: FloorLayer
  private sprites: Phaser.GameObjects.Image[] = []
  private views = new Map<number, PlayerView>()
  private ring!: Phaser.GameObjects.Image
  private shelfGlow!: Phaser.GameObjects.Rectangle
  /** 已放滿的架子上的星星 */
  private badges = new Map<number, Phaser.GameObjects.Image>()
  private cat: CatView | null = null
  private glows: Phaser.GameObjects.Image[] = []
  private shelfGlows: Phaser.GameObjects.Rectangle[] = []
  private focus!: Phaser.GameObjects.Zone
  private pos: Point = {x: 0, y: 0}
  private keys!: Record<'W' | 'A' | 'S' | 'D', Phaser.Input.Keyboard.Key>

  constructor() {
    super('world')
  }

  create(data: SceneData) {
    this.o = data
    this.views = new Map()
    this.sprites = []
    this.badges = new Map()
    this.glows = []
    makeSharedTextures(this)
    makeThemeTextures(this, data.theme)
    this.world = data.coop.world!
    const {layout, map} = this.world
    this.floor = new FloorLayer(this, data.theme, layout, data.dpr > 1 ? 2 : 1)
    layout.shelves.forEach(s => {
      this.add.image(s.x - SHELF_TEX.x, s.y - SHELF_TEX.y, shelfKey(map.id, s.cat)).setOrigin(0).setScale(1 / RES).setDepth(s.y + s.h)
    })
    for (const d of layout.decor) {
      if (map.decor[d.kind].flat) continue
      this.add.image(d.x, d.y, decorKey(map.id, d.kind)).setOrigin(0.5, decorSize(map, d.kind).originY).setScale(1 / RES).setDepth(d.y)
    }
    this.sprites = this.world.items.map(i => this.add.image(0, 0, itemKey(map.id, i.cat, i.kind, i.color)))
    this.ring = this.add.image(0, 0, 'ring').setScale(0.9 / RES).setVisible(false)
    this.shelfGlows = layout.shelves.map(s =>
      this.add.rectangle(s.x - 5, s.y - 5, s.w + 10, s.h + 10).setOrigin(0).setStrokeStyle(7, 0xffe27a).setDepth(s.y + s.h + 0.15).setVisible(false)
    )
    this.shelfGlow = this.add.rectangle(0, 0, 10, 10).setOrigin(0).setStrokeStyle(5, 0xfff0a0, 0.95).setVisible(false)
    this.placeAll()
    this.cat = map.cat ? new CatView(this, this.world) : null

    this.keys = this.input.keyboard!.addKeys('W,A,S,D', false) as typeof this.keys
    this.focus = this.add.zone(0, 0, 1, 1)
    const {spawn} = layout
    const x = spawn.x + (data.coop.mySlot - 2.5) * 40
    this.pos = isFree(x, spawn.y, layout.solids) ? {x, y: spawn.y} : {...spawn}
    data.coop.setLocal(this.pos, false)
    this.focus.setPosition(this.pos.x, this.pos.y)
    const cam = this.cameras.main
    // 畫布以裝置像素繪製，鏡頭倍率固定等於螢幕縮放比例，遊玩中不會改變
    cam.setZoom(data.dpr)
    cam.setBounds(0, 0, layout.size.w, layout.size.h)
    cam.centerOn(this.pos.x, this.pos.y)
    cam.startFollow(this.focus, false, 0.12, 0.12)
    this.addSunlight()

    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      if (p.downElement !== this.game.canvas) return
      if (p.button === 2) return data.coop.act({a: 'drop'})
      if (p.button === 0) this.click(p)
    })
    this.events.once('shutdown', () => this.floor?.destroy())
  }

  /** 目前畫面是不是這個世界（同地圖、同一次弄亂） */
  shows(world: World) {
    return this.world?.map === world.map && this.world.seed === world.seed
  }

  /** 收到新的完整狀態，但還在同一張地圖。 */
  resync(world: World) {
    this.world = world
    this.placeAll()
  }

  emote(slot: number, index: number) {
    this.views.get(slot)?.emote(index)
  }

  raid(shelf: number) {
    this.cat?.raid(shelf)
  }

  private placeAll() {
    for (const i of this.world.items) this.place(i)
    for (const b of this.badges.values()) b.destroy()
    this.badges.clear()
    this.world.shelves.forEach((_, n) => this.world.shelfDone(n) && this.badge(n))
  }

  /** 依物品目前狀態擺到正確的位置。 */
  private place(item: Item) {
    const s = this.sprites[item.id]
    this.tweens.killTweensOf(s)
    s.setAngle(0).setVisible(item.at !== 'held')
    if (item.at === 'floor') s.setPosition(item.x, item.y).setScale(1 / RES).setAngle(((item.id * 37) % 40) - 20).setDepth(item.y + 12)
    else if (item.at === 'shelf') {
      const shelf = this.world.layout.shelves[item.who]
      const at = slotAt(item.n)
      s.setPosition(shelf.x + at.x, shelf.y + at.y).setScale(0.86 / RES).setDepth(shelf.y + shelf.h + 0.1 + item.n * 0.001)
    }
  }

  /** 裁定結果的動畫。 */
  playOp(op: Op, effect: Effect) {
    this.celebrate(effect)
    if (op.p === this.o.coop.mySlot) this.explain(op)
    for (const id of op.i) {
      const item = this.world.items[id]
      const s = this.sprites[id]
      const from = op.k === 'put' || (op.k === 'floor' && op.p !== undefined) ? this.handsOf(op.p!) : {x: s.x, y: s.y}
      this.place(item)
      if (op.k === 'pick') {
        const ghost = this.add.image(item.x, item.y, s.texture.key).setScale(1 / RES).setDepth(99_000)
        const to = this.handsOf(op.p)
        this.tweens.add({targets: ghost, x: to.x, y: to.y, scale: 0.8 / RES, duration: 130, ease: 'Quad.easeOut', onComplete: () => ghost.destroy()})
        continue
      }
      const {x, y, depth, scale} = s
      s.setPosition(from.x, from.y).setDepth(99_000)
      const bounce = op.k === 'floor' && op.why === 'bounce'
      const height = op.k === 'put' ? 24 : bounce ? 90 : 50
      this.tweens.addCounter({
        from: 0,
        to: 1,
        duration: op.k === 'put' ? 260 : 460,
        onUpdate: t => {
          const v = t.getValue() ?? 1
          // 途中又被撿走就不要再移動它
          if (item.at === 'held') return
          s.setPosition(from.x + (x - from.x) * v, from.y + (y - from.y) * v - Math.sin(v * Math.PI) * height)
          if (bounce) s.setAngle(v * 360)
        },
        onComplete: () => {
          if (item.at === 'held') return
          this.place(item)
          this.tweens.add({targets: s, scaleX: scale * 1.18, scaleY: scale * 0.82, duration: 80, yoyo: true})
          s.setDepth(depth)
        }
      })
    }
  }

  /** 拿起時說明它屬於哪一類；放錯時說明該放哪裡。 */
  private explain(op: Op) {
    const {world} = this
    const item = world.items[op.i[0]]
    if (op.k === 'pick') this.floatText(this.pos.x, this.pos.y - 128, `${world.kind(item).name}・${world.cat(item).name}`, world.cat(item).color)
    else if (op.k === 'floor' && op.why === 'bounce') this.o.hud.toast(`${world.kind(item).name}不是這裡的，要放回${world.cat(item).name}架`, 2600)
  }

  floatText(x: number, y: number, text: string, color: string) {
    const t = this.add
      .text(x, y, text, {fontFamily: FONT, fontSize: '19px', fontStyle: 'bold', color: '#4a2a40', backgroundColor: light(color, 0.55), padding: {x: 11, y: 5}, resolution: RES})
      .setOrigin(0.5)
      .setDepth(99_500)
    this.tweens.add({targets: t, y: y - 34, alpha: {from: 1, to: 0}, duration: 1500, ease: 'Cubic.easeIn', onComplete: () => t.destroy()})
  }

  /** 放滿一排：架子灑星星、掛上完成徽章；整區完成：整區亮一下。 */
  private celebrate(effect: Effect) {
    const {layout} = this.world
    for (const n of effect.shelvesDone) {
      const s = layout.shelves[n]
      this.badge(n)
      for (let i = 0; i < 14; i++) this.time.delayedCall(i * 35, () => this.sparkle(s.x + Math.random() * s.w, s.y - 20 + Math.random() * s.h, s.y + s.h + 1))
    }
    for (const n of effect.complete ? layout.zones.keys() : effect.zonesDone) {
      const z = layout.zones[n]
      const glow = this.add.rectangle(z.x, z.y, z.w, z.h, 0xfff3b8, 0.5).setOrigin(0).setDepth(97_000)
      this.tweens.add({targets: glow, alpha: 0, duration: 1600, ease: 'Sine.easeOut', onComplete: () => glow.destroy()})
      for (let i = 0; i < 50; i++) this.time.delayedCall(i * 24, () => this.sparkle(z.x + Math.random() * z.w, z.y + Math.random() * z.h, 97_100))
    }
  }

  private badge(shelf: number) {
    if (this.badges.has(shelf)) return
    const s = this.world.layout.shelves[shelf]
    const b = this.add.image(s.x + s.w - 16, s.y - 24, 'star').setScale(1.35 / RES).setDepth(s.y + s.h + 0.3)
    this.badges.set(shelf, b)
  }

  sparkle(x: number, y: number, depth: number) {
    const s = this.add.image(x, y, Math.random() < 0.5 ? 'spark' : 'star').setDepth(depth).setScale(0)
    this.tweens.add({targets: s, scale: (0.5 + Math.random() * 0.7) / RES, angle: 90, y: y - 22, duration: 420, yoyo: true, ease: 'Sine.easeOut', onComplete: () => s.destroy()})
  }

  private handsOf(slot: number): Point {
    const p = this.o.coop.players.get(slot)
    return p ? {x: p.view.x, y: p.view.y - 80} : {x: this.pos.x, y: this.pos.y - 80}
  }

  /** 滑鼠指到的東西：優先挑地上的物品，再看架子。 */
  private target(p: Phaser.Input.Pointer): Target {
    const at = this.cameras.main.getWorldPoint(p.x, p.y)
    const hand = handOf(this.pos)
    const {reach} = BALANCE.player
    let best: Item | null = null
    let bestD = CLICK_R
    for (const i of this.world.items) {
      if (i.at !== 'floor') continue
      const d = distance(i, at)
      if (d < bestD) {
        best = i
        bestD = d
      }
    }
    if (best) return {kind: 'item', item: best, near: distance(best, hand) <= reach}
    const shelf = this.world.layout.shelves.findIndex((_, n) => contains(this.world.shelfRect(n), at))
    return shelf < 0 ? null : {kind: 'shelf', shelf, near: rectDistance(this.world.shelfRect(shelf), hand) <= reach}
  }

  private click(p: Phaser.Input.Pointer) {
    const t = this.target(p)
    if (!t) return
    if (!t.near) return this.o.hud.refused('far')
    this.o.coop.act(t.kind === 'item' ? {a: 'pick', i: t.item.id} : {a: 'put', i: t.shelf})
  }

  update(time: number, delta: number) {
    const {coop, hud, nameOf} = this.o
    const {world} = this
    const dt = delta / 1000
    const dir = isTyping()
      ? {x: 0, y: 0}
      : {x: Number(this.keys.D.isDown) - Number(this.keys.A.isDown), y: Number(this.keys.S.isDown) - Number(this.keys.W.isDown)}
    this.pos = movePlayer(this.pos, dir, coop.powers.speed, dt, world.layout.solids, world.layout.size)
    this.focus.setPosition(this.pos.x, this.pos.y)
    coop.setLocal(this.pos, dir.x !== 0 || dir.y !== 0)
    coop.smooth(dt)
    this.cat?.update(delta)

    for (const [slot, view] of this.views)
      if (!coop.players.has(slot)) {
        view.destroy()
        this.views.delete(slot)
      }
    for (const [slot, p] of coop.players) {
      let view = this.views.get(slot)
      if (!view) this.views.set(slot, (view = new PlayerView(this, slot)))
      view.update(p.view.x, p.view.y, p.moving, dt, world, world.held(slot))
      view.setName(nameOf(slot))
    }
    const pointer = this.input.activePointer
    const target = this.target(pointer)
    this.hover(target)
    const {x, y, width, height} = this.cameras.main.worldView
    const view = {x, y, w: width, h: height}
    this.floor!.update(view)
    this.glow(target, time, view)
    hud.minimap.draw(time, coop.players, coop.mySlot, view)
    hud.setZone(zoneAt(world.layout, this.pos))
    const {dpr} = this.o
    hud.seeThrough({x: this.pos.x - x, y: this.pos.y - y - 40}, {x: pointer.x / dpr, y: pointer.y / dpr})
    hud.setHands(world, world.held(coop.mySlot), coop.powers.carry)
  }

  /** 能力「同類發光」：手上最後拿的（空手時是滑鼠指到的）那一類，物品與還有空位的架子發光。 */
  private glow(t: Target, time: number, view: {x: number; y: number; w: number; h: number}) {
    const {world} = this
    const {coop, hud} = this.o
    const held = world.held(coop.mySlot)
    const cat = !coop.powers.highlight ? -1 : held.length ? held[held.length - 1].cat : t?.kind === 'item' ? t.item.cat : -1
    hud.minimap.focus(cat)
    const pulse = 0.65 + Math.sin(time / 260) * 0.25
    let used = 0
    if (cat >= 0)
      for (const i of world.items) {
        if (i.at !== 'floor' || i.cat !== cat || i.x < view.x - 40 || i.y < view.y - 40 || i.x > view.x + view.w + 40 || i.y > view.y + view.h + 40) continue
        const g = (this.glows[used++] ??= this.add.image(0, 0, 'ring').setScale(0.85 / RES))
        g.setVisible(true).setPosition(i.x, i.y).setDepth(i.y + 11.8).setAlpha(pulse)
      }
    for (let n = used; n < this.glows.length; n++) this.glows[n].setVisible(false)
    this.shelfGlows.forEach((g, n) => g.setVisible(world.layout.shelves[n].cat === cat && !world.shelfDone(n)).setAlpha(pulse))
  }

  private hover(t: Target) {
    this.ring.setVisible(t?.kind === 'item')
    this.shelfGlow.setVisible(t?.kind === 'shelf' && t.near)
    if (t?.kind === 'item') this.ring.setPosition(t.item.x, t.item.y).setDepth(t.item.y + 11.9).setAlpha(t.near ? 1 : 0.35)
    if (t?.kind === 'shelf') {
      const r = this.world.layout.shelves[t.shelf]
      this.shelfGlow.setPosition(r.x - 3, r.y - 3).setSize(r.w + 6, r.h + 6).setDepth(r.y + r.h + 0.2)
    }
    this.game.canvas.style.cursor = t?.near ? 'pointer' : 'default'
  }

  /** 固定在畫面上的光線：左上暖陽、右下冷影。 */
  private addSunlight() {
    if (!this.textures.exists('sun')) {
      const t = this.textures.createCanvas('sun', 128, 128)!
      const c = t.getContext()
      const g = c.createLinearGradient(0, 0, 110, 128)
      g.addColorStop(0, 'rgba(255,238,170,.24)')
      g.addColorStop(0.55, 'rgba(255,240,200,0)')
      g.addColorStop(1, 'rgba(45,65,150,.13)')
      c.fillStyle = g
      c.fillRect(0, 0, 128, 128)
      t.refresh()
    }
    const sun = this.add.image(0, 0, 'sun').setScrollFactor(0).setDepth(98_000)
    const fit = () => sun.setPosition(this.scale.width / 2, this.scale.height / 2).setDisplaySize(this.scale.width / this.o.dpr + 4, this.scale.height / this.o.dpr + 4)
    fit()
    this.scale.on('resize', fit)
    this.events.once('shutdown', () => this.scale.off('resize', fit))
  }
}
