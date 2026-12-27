import type {Refusal} from '../core/referee'
import type {Item, World} from '../core/world'
import {itemCanvas} from '../render/textures'
import type {Theme} from '../themes/theme'
import {h} from './dom'

const REFUSED: Record<Refusal, string> = {
  far: '走近一點就碰得到了',
  gone: '被隊友先拿走了',
  'hands-full': '手上拿滿了，先放回架子吧（右鍵可以放下）',
  'hands-empty': '手上沒有東西',
  'shelf-full': '這個架子滿了，找找別的同類架子'
}

/** 遊戲中的介面。 */
export class Hud {
  readonly root: HTMLElement
  private hands = h('div', {id: 'hands', class: 'sticker'})
  private handsKey = ''
  private toasts = h('div', {id: 'toasts', role: 'status'})
  private theme!: Theme
  private lastRefusal = {text: '', at: 0}

  constructor() {
    this.root = h('div', {id: 'hud', hidden: true}, this.hands, this.toasts)
  }

  setTheme(theme: Theme) {
    this.theme = theme
    this.handsKey = ''
  }

  /** 手上的東西：每件都標出它屬於哪一類，才知道要放回哪裡。 */
  setHands(world: World, held: Item[], carry: number) {
    const key = `${carry}:${held.map(i => i.id).join()}`
    if (key === this.handsKey) return
    this.handsKey = key
    const slots = Array.from({length: carry}, (_, n) => {
      const item = held[n]
      if (!item) return h('div', {class: 'hand empty'}, h('span', {}, '空'))
      const cat = world.cat(item)
      const tag = h('b', {}, cat.name)
      tag.style.background = cat.color
      return h('div', {class: 'hand', title: `${world.kind(item).name}，放回${cat.name}架`}, itemCanvas(this.theme, item.cat, item.kind, item.color, 46), tag)
    })
    this.hands.replaceChildren(...slots)
  }

  refused(reason: Refusal) {
    const text = REFUSED[reason]
    const now = Date.now()
    // 連點時不要洗版
    if (this.lastRefusal.text === text && now - this.lastRefusal.at < 1500) return
    this.lastRefusal = {text, at: now}
    this.toast(text, 1800)
  }

  toast(text: string, ms = 3600) {
    const el = h('div', {class: 'toast sticker'}, text)
    this.toasts.append(el)
    while (this.toasts.childElementCount > 4) this.toasts.firstElementChild!.remove()
    setTimeout(() => el.remove(), ms)
  }
}
