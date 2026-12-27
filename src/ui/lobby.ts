import {MAX_PLAYERS} from '../config/app'
import type {RoomState} from '../game/messages'
import type {RosterEntry} from '../net/protocol'
import {HEROES} from '../render/heroArt'
import {heroCanvas, paintPreview} from '../render/preview'
import {THEMES} from '../themes'
import {h} from './dom'
import {LeaveButton} from './leaveButton'

export interface LobbyActions {
  onChoose(map: string): void
  onStart(): void
  onReset(map: string): void
  onLeave(): void
}

/** 大廳：房號、成員、選地圖。房主操作，其他人看得到選了什麼。 */
export class Lobby {
  private code = h('strong', {class: 'room-code'})
  private pass = h('strong')
  private copyBtn = h('button', {type: 'button', class: 'small', onClick: () => void this.copy()}, '複製房號')
  private crewTitle = h('h2')
  private crew = h('ul', {class: 'crew'})
  private cards = new Map<string, {root: HTMLButtonElement; state: HTMLElement}>()
  private startBtn = h('button', {type: 'button', class: 'primary big', onClick: () => this.actions.onStart()})
  private resetBtn = h('button', {type: 'button', class: 'small', onClick: () => this.reset()})
  private waiting = h('p', {class: 'status'}, '等房主選好地圖就出發')
  private extra = h('div', {class: 'extra'})
  private room: RoomState | null = null
  private isHost = false
  private confirming = false
  private leaveBtn = new LeaveButton(() => this.actions.onLeave())
  readonly root: HTMLElement

  constructor(private actions: LobbyActions) {
    const cards = THEMES.map(({map}) => {
      const art = h('canvas', {width: 640, height: 360, 'aria-hidden': 'true'})
      const state = h('span', {class: 'state'})
      const root = h('button', {type: 'button', class: 'map-card', onClick: () => this.actions.onChoose(map.id)}, art, h('b', {}, map.name), h('span', {}, map.blurb), state)
      this.cards.set(map.id, {root, state})
      return {root, art}
    })
    this.root = h(
      'main',
      {id: 'lobby', class: 'panel', hidden: true},
      h(
        'section',
        {class: 'side'},
        h('h2', {}, '房號'),
        h('div', {class: 'row'}, this.code, this.copyBtn),
        h('p', {class: 'pass'}, '密碼 ', this.pass),
        this.crewTitle,
        this.crew,
        this.leaveBtn.root
      ),
      h('section', {class: 'maps'}, h('h2', {}, '今天整理哪裡？'), h('div', {class: 'cards'}, ...cards.map(c => c.root)), h('div', {class: 'buttons'}, this.startBtn, this.resetBtn), this.waiting, this.extra)
    )
    // 一張一張畫，不讓開啟網頁時卡住
    const next = (n: number) => {
      if (!cards[n]) return
      paintPreview(cards[n].art.getContext('2d')!, THEMES[n], {x: 40, y: 0, w: 1120, h: 630}, 640 / 1120, [], 0.35)
      setTimeout(() => next(n + 1), 30)
    }
    setTimeout(() => next(0), 400)
  }

  /** 放存檔等額外按鈕 */
  addExtra(...nodes: HTMLElement[]) {
    this.extra.append(...nodes)
  }

  open(roomId: string, password: string, isHost: boolean) {
    this.code.textContent = roomId
    this.pass.textContent = password
    this.isHost = this.leaveBtn.isHost = isHost
    this.root.hidden = false
    this.root.classList.toggle('guest', !isHost)
    this.startBtn.hidden = this.extra.hidden = !isHost
    this.waiting.hidden = isHost
  }

  hide() {
    this.root.hidden = true
  }

  setRoom(room: RoomState) {
    this.room = room
    this.confirming = false
    for (const [id, card] of this.cards) {
      const p = room.progress[id]
      card.root.setAttribute('aria-pressed', String(id === room.map))
      card.root.disabled = !this.isHost
      card.state.textContent = p === undefined ? '還沒開始' : p === 100 ? '全部整理好了' : `整理到 ${p}%`
    }
    const p = room.progress[room.map]
    this.startBtn.textContent = p === undefined ? '開始整理' : p === 100 ? '進去逛逛' : '接著整理'
    this.resetBtn.hidden = !this.isHost || p === undefined
    this.resetBtn.textContent = '重新弄亂這張地圖'
  }

  private reset() {
    if (!this.room) return
    if (!this.confirming) {
      this.confirming = true
      this.resetBtn.textContent = '確定？這張地圖會從頭開始'
      return
    }
    this.actions.onReset(this.room.map)
  }

  setRoster(players: RosterEntry[], mySlot: number) {
    this.crewTitle.textContent = `夥伴 ${players.length}/${MAX_PLAYERS}`
    this.crew.replaceChildren(
      ...players.map(p => {
        const note = [p.slot === 0 && '房主', p.slot === mySlot && '你'].filter(Boolean).join('、')
        const li = h('li', {}, heroCanvas(p.slot, 44), h('span', {}, p.name), note ? h('small', {}, note) : null)
        li.style.borderColor = HEROES[p.slot].color
        return li
      })
    )
  }

  private async copy() {
    try {
      await navigator.clipboard.writeText(this.code.textContent ?? '')
      this.copyBtn.textContent = '已複製'
    } catch {
      this.copyBtn.textContent = '請手動複製'
    }
    setTimeout(() => (this.copyBtn.textContent = '複製房號'), 1800)
  }
}
