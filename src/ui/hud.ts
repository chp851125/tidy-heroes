import {sound} from '../audio/sound'
import type {Ability} from '../config/balance'
import {abilityStates} from '../core/abilities'
import type {Point} from '../core/geometry'
import type {Refusal} from '../core/referee'
import type {Item, World} from '../core/world'
import type {RosterEntry} from '../net/protocol'
import {emoteCanvas, EMOTES} from '../render/emoteArt'
import {HEROES} from '../render/heroArt'
import {itemCanvas} from '../render/textures'
import type {Theme} from '../themes/theme'
import {h} from './dom'
import {LeaveButton} from './leaveButton'
import {Minimap} from './minimap'

const REFUSED: Record<Refusal, string> = {
  far: '走近一點就碰得到了',
  gone: '被隊友先拿走了',
  'hands-full': '手上拿滿了，先放回架子吧（右鍵可以放下）',
  'hands-empty': '手上沒有東西',
  'shelf-full': '這個架子滿了，找找別的同類架子'
}

export interface HudActions {
  onLobby(): void
  onEmote(index: number): void
  onHelp(): void
  onMute(): boolean
  onLeave(): void
}

/** 名稱、百分比與進度條 */
class Meter {
  private value = h('b')
  private bar = h('i')
  readonly root: HTMLElement
  private shown = -1

  constructor(label: string, color = '') {
    if (color) this.bar.style.background = color
    this.root = h('div', {class: 'meter'}, h('span', {}, label), h('div', {class: 'track'}, this.bar), this.value)
  }

  set(progress: number) {
    // 沒全部完成就不顯示 100%
    const p = progress === 1 ? 100 : Math.min(99, Math.floor(progress * 100))
    if (p === this.shown) return
    this.shown = p
    this.value.textContent = `${p}%`
    this.bar.style.width = `${p}%`
    this.root.classList.toggle('done', p === 100)
  }
}

/** 遊戲中的介面。 */
export class Hud {
  readonly root: HTMLElement
  private hands = h('div', {id: 'hands', class: 'sticker'})
  private handsKey = ''
  /** 大廳也要看得到，所以獨立放在最外層 */
  readonly toasts = h('div', {id: 'toasts', role: 'status'})
  private theme!: Theme
  private lastRefusal = {text: '', at: 0}

  readonly minimap = new Minimap()
  private progress = h('div', {id: 'progress', class: 'sticker'})
  private abilities = h('div', {id: 'abilities'})
  private total: Meter | null = null
  private zones: Meter[] = []
  private players = h('ul', {id: 'players'})
  private roomTag = h('span')
  private roomId = ''
  private lobbyBtn: HTMLButtonElement
  private muteBtn: HTMLButtonElement
  private banner = h('div', {id: 'banner', class: 'sticker', role: 'status', hidden: true})

  private emotes: HTMLElement

  private leaveBtn: LeaveButton

  constructor(actions: HudActions) {
    this.leaveBtn = new LeaveButton(() => actions.onLeave())
    this.emotes = h(
      'div',
      {id: 'emotes', class: 'sticker'},
      ...EMOTES.map((e, i) => h('button', {type: 'button', title: `${e.name}（按 ${i + 1}）`, 'aria-label': `表情：${e.name}`, onClick: () => actions.onEmote(i)}, emoteCanvas(i, 28), h('small', {}, String(i + 1))))
    )
    this.muteBtn = h('button', {type: 'button', class: 'small', onClick: () => this.showMuted(actions.onMute())})
    this.showMuted(sound.muted)
    this.lobbyBtn = h('button', {type: 'button', class: 'small', onClick: () => actions.onLobby()}, '回大廳')
    this.root = h(
      'div',
      {id: 'hud', hidden: true},
      h(
        'div',
        {id: 'room-info', class: 'sticker'},
        h('div', {class: 'row'}, this.roomTag, h('button', {type: 'button', class: 'small', onClick: () => void this.copyRoom()}, '複製')),
        this.players,
        h('div', {class: 'row'}, h('button', {type: 'button', class: 'small', onClick: () => actions.onHelp()}, '說明'), this.muteBtn),
        h('div', {class: 'row'}, this.lobbyBtn, this.leaveBtn.root)
      ),
      this.emotes,
      this.progress,
      this.minimap.root,
      this.hands,
      this.banner
    )
  }

  showMuted(muted: boolean) {
    this.muteBtn.textContent = muted ? '打開聲音' : '關閉聲音'
  }

  setRoom(roomId: string, isHost: boolean) {
    this.roomId = roomId
    this.roomTag.textContent = `房號 ${roomId}`
    this.lobbyBtn.hidden = !isHost
    this.leaveBtn.isHost = isHost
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

  setWorld(theme: Theme, world: World) {
    this.theme = theme
    this.handsKey = ''
    this.total = new Meter(world.map.name)
    this.total.root.classList.add('total')
    this.zones = world.map.zones.map(z => new Meter(z.name))
    this.progress.replaceChildren(this.total.root, ...this.zones.map(z => z.root), this.abilities)
    this.minimap.setWorld(world)
    this.updateProgress(world)
  }

  updateProgress(world: World) {
    this.total?.set(world.progress)
    this.zones.forEach((z, i) => z.set(world.zoneProgress(i)))
    this.minimap.stale = true
    const states = abilityStates(world)
    const next = states.filter(s => s.missing).slice(0, 2)
    this.abilities.replaceChildren(
      ...states.filter(s => !s.missing).map(s => h('span', {class: 'ability', title: s.ability.text}, s.ability.name)),
      ...next.map(s => h('span', {class: 'ability next', title: s.ability.text}, `再完成 ${s.missing} ${'shelves' in s.ability.need ? '排' : '區'}：${s.ability.name}`))
    )
  }

  /** 解鎖新能力 */
  unlocked(a: Ability) {
    this.toast(`全隊新能力「${a.name}」：${a.text}`, 6000, 'gift')
  }

  /** 標出自己目前在哪一區 */
  setZone(zone: number) {
    this.zones.forEach((z, i) => z.root.classList.toggle('here', i === zone))
  }

  /** 角色或滑鼠跑到面板底下時讓面板變淡，才看得到後面的東西。座標為畫面像素。 */
  seeThrough(player: Point, pointer: Point) {
    for (const el of [this.progress, this.minimap.root, this.hands, this.emotes]) {
      const r = el.getBoundingClientRect()
      const under = (p: Point, d: number) => p.x > r.left - d && p.x < r.right + d && p.y > r.top - d && p.y < r.bottom + d
      el.classList.toggle('faded', under(player, 50) || under(pointer, 10))
    }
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

  /** 整張地圖完成 */
  celebrate(name: string) {
    const close = () => el.close()
    const el = h(
      'dialog',
      {class: 'panel finish'},
      h('h2', {}, `${name}全部整理好了！`),
      h('p', {}, '每一件東西都回到家了，辛苦大家。可以繼續逛逛，或由房主帶大家回大廳換下一張地圖。'),
      h('button', {type: 'button', class: 'primary', onClick: close}, '太棒了')
    )
    el.addEventListener('close', () => el.remove())
    this.root.append(el)
    el.showModal()
  }

  refused(reason: Refusal) {
    const text = REFUSED[reason]
    const now = Date.now()
    // 連點時不要洗版
    if (this.lastRefusal.text === text && now - this.lastRefusal.at < 1500) return
    this.lastRefusal = {text, at: now}
    this.toast(text, 1800)
  }

  toast(text: string, ms = 3600, kind = '') {
    const el = h('div', {class: `toast sticker ${kind}`}, text)
    this.toasts.append(el)
    while (this.toasts.childElementCount > 4) this.toasts.firstElementChild!.remove()
    setTimeout(() => el.remove(), ms)
  }
}
