import type Phaser from 'phaser'
import type {Item, World} from '../core/world'
import {HERO, HEROES} from './heroArt'
import {FONT} from './pen'
import {itemKey, RES} from './textures'

/** 一位玩家：影子、角色、名牌，以及頭上頂著的東西。 */
export class PlayerView {
  private shadow: Phaser.GameObjects.Image
  private body: Phaser.GameObjects.Image
  private tag: Phaser.GameObjects.Text
  private held: Phaser.GameObjects.Image[] = []
  private heldKey = ''
  private name = ''
  private walk = 0
  private lastX = 0

  constructor(
    private scene: Phaser.Scene,
    private slot: number
  ) {
    this.shadow = scene.add.image(0, 0, 'shadow').setScale(0.95 / RES)
    this.body = scene.add.image(0, 0, `hero-${slot}-0-0`).setScale(1.08 / RES).setOrigin(HERO.footX / HERO.w, HERO.footY / HERO.h)
    this.tag = scene.add
      .text(0, 0, '', {fontFamily: FONT, fontSize: '14px', fontStyle: 'bold', color: '#ffffff', backgroundColor: HEROES[slot].color, padding: {x: 8, y: 3}, resolution: RES})
      .setOrigin(0.5, 0)
      .setShadow(0, 1, 'rgba(60,30,60,.7)', 2)
  }

  /** 頭上最高一件物品的上方，表情要放在這裡 */
  top(y: number) {
    return y - 96 - this.held.length * 20
  }

  private bubble: Phaser.GameObjects.Image | null = null
  private bubbleLeft = 0

  /** 頭上冒出表情，新的會取代舊的 */
  emote(index: number) {
    this.bubble?.destroy()
    this.bubble = this.scene.add.image(0, 0, `emote-${index}`).setOrigin(0.5, 62 / 68).setScale(0).setDepth(99_400)
    this.scene.tweens.add({targets: this.bubble, scale: 1 / RES, duration: 220, ease: 'Back.easeOut'})
    this.bubbleLeft = 2.6
  }

  private updateBubble(x: number, y: number, dt: number) {
    if (!this.bubble) return
    this.bubbleLeft -= dt
    this.bubble.setPosition(x, this.top(y) + 14).setAlpha(Math.min(1, this.bubbleLeft * 4))
    if (this.bubbleLeft > 0) return
    this.bubble.destroy()
    this.bubble = null
  }

  update(x: number, y: number, moving: boolean, dt: number, world: World, items: Item[]) {
    this.walk = moving ? this.walk + dt * 9 : 0
    const step = moving ? 1 + (Math.floor(this.walk) % 2) : 0
    const bob = moving ? Math.abs(Math.sin(this.walk * Math.PI)) * 3 : 0
    if (Math.abs(x - this.lastX) > 0.3) this.body.setFlipX(x < this.lastX)
    this.lastX = x
    // 左右翻面時腳的位置要對稱
    this.body.setTexture(`hero-${this.slot}-${step}-${items.length ? 1 : 0}`).setPosition(x, y - bob).setDepth(y)
    this.shadow.setPosition(x + 2, y - 2).setDepth(y - 0.5)
    this.tag.setPosition(x, y + 6).setDepth(y + 0.3)

    this.updateBubble(x, y, dt)

    const key = items.map(i => i.id).join()
    if (key !== this.heldKey) {
      this.heldKey = key
      for (const h of this.held) h.destroy()
      this.held = items.map(i => this.scene.add.image(0, 0, itemKey(world.map.id, i.cat, i.kind, i.color)).setScale(0.86 / RES))
    }
    this.held.forEach((h, n) => h.setPosition(x + (n % 2 ? 3 : -3) + Math.sin(this.walk * 2 + n) * (moving ? 1.2 : 0), y - bob - 94 - n * 20).setDepth(y + 0.4 + n * 0.01))
  }

  setName(name: string) {
    const text = name || HEROES[this.slot].name
    if (text === this.name) return
    this.name = text
    this.tag.setText(text)
  }

  destroy() {
    this.bubble?.destroy()
    for (const o of [this.shadow, this.body, this.tag, ...this.held]) o.destroy()
  }
}
