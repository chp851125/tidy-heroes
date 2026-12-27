import type {Refusal} from '../core/referee'
import type {Item, World} from '../core/world'
import type {RosterEntry} from '../net/protocol'
import {HEROES} from '../render/heroArt'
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

export interface HudActions {
  onLobby(): void
  onLeave(): void
}

/** 遊戲中的介面。 */
export class Hud {
  readonly root: HTMLElement
  private hands = h('div', {id: 'hands', class: 'sticker'})
  private handsKey = ''
  private toasts = h('div', {id: 'toasts', role: 'status'})
  private theme!: Theme
  private lastRefusal = {text: '', at: 0}

  private players = h('ul', {id: 'players'})
  private roomTag = h('span')
  private roomId = ''
  private lobbyBtn: HTMLButtonElement
  private banner = h('div', {id: 'banner', class: 'sticker', role: 'status', hidden: true})

  constructor(actions: HudActions) {
    this.lobbyBtn = h('button', {type: 'button', class: 'small', onClick: () => actions.onLobby()}, '回大廳')
    this.root = h(
      'div',
      {id: 'hud', hidden: true},
      h(
        'div',
        {id: 'room-info', class: 'sticker'},
        h('div', {class: 'row'}, this.roomTag, h('button', {type: 'button', class: 'small', onClick: () => void this.copyRoom()}, '複製')),
        this.players,
        h('div', {class: 'row'}, this.lobbyBtn, h('button', {type: 'button', class: 'small', onClick: () => actions.onLeave()}, '離開房間'))
      ),
      this.hands,
      this.toasts,
      this.banner
    )
  }

  setRoom(roomId: string, isHost: boolean) {
    this.roomId = roomId
    this.roomTag.textContent = `房號 ${roomId}`
    this.lobbyBtn.hidden = !isHost
  }

  private async copyRoom() {
    try {
      await navigator.clipboard.writeText(this.roomId)
      this.toast('已複製房號')
    } catch {
      this.toast('無法自動複製，請直接把房號唸給朋友')
    }
  }

  setRoster(players: RosterEntry[], mySlot: number) {
    this.players.replaceChildren(
      ...players.map(p => {
        const dot = h('i', {class: 'dot'})
        dot.style.background = HEROES[p.slot].color
        const note = [p.slot === 0 && '房主', p.slot === mySlot && '你'].filter(Boolean).join('、')
        return h('li', {}, dot, h('span', {}, p.name), note ? h('small', {}, note) : null)
      })
    )
  }

  setBanner(text: string) {
    this.banner.textContent = text
    this.banner.hidden = text === ''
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
