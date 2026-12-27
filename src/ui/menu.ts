import {APP_TITLE, MAX_PLAYERS} from '../config/app'
import {cleanName, NAME_MAX} from '../net/nickname'
import {cleanRoomId, PASSWORD_MAX, PASSWORD_MIN, ROOM_LENGTH} from '../net/roomCode'
import {loadTurn, saveTurn} from '../net/turn'
import {h} from './dom'
import {lastHostRoom, saveName, savedName} from './storage'

export interface MenuActions {
  onCreate(password: string, name: string): void
  onJoin(roomId: string, password: string, name: string): void
  /** 房主回到上一個房間 */
  onReturn(name: string): void
  onCancel(): void
}

type Mode = 'create' | 'join' | null

/** 首頁：建立、加入，或回到上一個房間。 */
export class Menu {
  private status = h('p', {class: 'status', role: 'status'})
  private room = h('input', {id: 'room', class: 'code', maxlength: 12, autocomplete: 'off', autocapitalize: 'characters', placeholder: '房主給你的 6 碼'})
  private password = h('input', {id: 'password', maxlength: PASSWORD_MAX, autocomplete: 'off', autocapitalize: 'none', placeholder: `${PASSWORD_MIN}～${PASSWORD_MAX} 個字元`})
  private name = h('input', {id: 'name', maxlength: NAME_MAX * 2, autocomplete: 'off', placeholder: `最多 ${NAME_MAX} 個字`})
  private roomField = h('div', {}, h('label', {for: 'room'}, '房號'), this.room)
  private title = h('h2')
  private tip = h('p', {class: 'hint'})
  private returnBtn = h('button', {type: 'button', class: 'big', onClick: () => this.actions.onReturn(savedName())})
  private choice = h(
    'div',
    {class: 'buttons stack'},
    h('button', {type: 'button', class: 'primary big', onClick: () => this.choose('create')}, '建立房間'),
    h('button', {type: 'button', class: 'big', onClick: () => this.choose('join')}, '加入房間'),
    this.returnBtn,
    h('p', {class: 'hint'}, `最多 ${MAX_PLAYERS} 人，一個人玩也請建立房間。`)
  )
  private okBtn = h('button', {type: 'submit', class: 'primary'})
  private backBtn = h('button', {type: 'button', onClick: () => this.choose(null)}, '返回')
  private cancelBtn = h('button', {type: 'button', hidden: true, onClick: () => this.actions.onCancel()}, '取消')
  private form = h(
    'form',
    {
      novalidate: true,
      onSubmit: e => {
        e.preventDefault()
        this.submit()
      }
    },
    this.title,
    h('label', {for: 'name'}, '暱稱'),
    this.name,
    this.roomField,
    h('label', {for: 'password'}, '密碼'),
    this.password,
    this.tip,
    h('div', {class: 'buttons'}, this.okBtn, this.backBtn)
  )
  private mode: Mode = null
  readonly root = h(
    'main',
    {id: 'menu', class: 'panel'},
    h('h1', {}, APP_TITLE),
    h('p', {class: 'lead'}, '不限時、不扣分，邊聊天邊把滿地雜物送回家'),
    this.choice,
    this.form,
    this.status,
    this.cancelBtn,
    this.turnSettings()
  )

  constructor(private actions: MenuActions) {
    this.name.value = cleanName(savedName())
    // 網址帶 #房號 時直接進到加入畫面，密碼不放進網址
    const fromLink = cleanRoomId(location.hash.slice(1))
    this.room.value = fromLink
    this.choose(fromLink ? 'join' : null)
  }

  private choose(mode: Mode) {
    this.mode = mode
    const create = mode === 'create'
    const last = lastHostRoom()
    this.returnBtn.hidden = !last
    this.returnBtn.textContent = last ? `回到上一個房間 ${last.roomId}` : ''
    this.choice.hidden = mode !== null
    this.form.hidden = mode === null
    this.roomField.hidden = create
    this.title.textContent = this.okBtn.textContent = create ? '建立房間' : '加入房間'
    this.tip.textContent = create
      ? `密碼自己訂，房號會自動產生。${last ? '新房間從頭開始，上一個房間的進度會刪除。' : ''}`
      : '房號和密碼請向房主詢問。'
    this.setStatus('', false)
    if (mode) (this.name.value ? (create ? this.password : this.room.value ? this.password : this.room) : this.name).focus()
  }

  show(message = '') {
    this.root.hidden = false
    this.setBusy('')
    this.choose(this.mode)
    this.setStatus(message, true)
  }

  hide() {
    this.root.hidden = true
  }

  /** 連線中：只留取消鈕；空字串代表結束。 */
  setBusy(message: string) {
    const busy = message !== ''
    this.choice.hidden = busy || this.mode !== null
    this.form.hidden = busy || this.mode === null
    this.cancelBtn.hidden = !busy
    this.setStatus(message, false)
  }

  private setStatus(message: string, isError: boolean) {
    this.status.textContent = message
    this.status.classList.toggle('error', isError && message !== '')
  }

  private submit() {
    const name = cleanName(this.name.value)
    const roomId = cleanRoomId(this.room.value)
    const password = this.password.value.trim()
    if (!name) return this.setStatus('請先取個暱稱', true)
    if (this.mode === 'join' && roomId.length !== ROOM_LENGTH) return this.setStatus(`房號是 ${ROOM_LENGTH} 碼英文與數字，請再確認一次`, true)
    if (password.length < PASSWORD_MIN) return this.setStatus(`密碼需要 ${PASSWORD_MIN}～${PASSWORD_MAX} 個字元`, true)
    this.name.value = name
    saveName(name)
    if (this.mode === 'create') this.actions.onCreate(password, name)
    else this.actions.onJoin(roomId, password, name)
  }

  private turnSettings() {
    const t = loadTurn()
    const url = h('input', {id: 'turn-url', placeholder: 'turn:主機:3478', value: t?.url ?? '', autocomplete: 'off'})
    const user = h('input', {id: 'turn-user', value: t?.username ?? '', autocomplete: 'off'})
    const cred = h('input', {id: 'turn-cred', type: 'password', value: t?.credential ?? '', autocomplete: 'off'})
    const note = h('span', {class: 'hint', role: 'status'})
    const save = () => {
      const value = url.value.trim()
      if (value && !/^turns?:/.test(value)) return void (note.textContent = '網址要以 turn: 或 turns: 開頭')
      saveTurn({url: value, username: user.value.trim(), credential: cred.value})
      note.textContent = value ? '已儲存，下次連線生效' : '已清除，改回直接連線'
    }
    return h(
      'details',
      {},
      h('summary', {}, '進階：連不上時的 TURN 設定（選填）'),
      h('p', {class: 'hint'}, '沒填就直接連線，大多數網路不需要。內容只存在這台電腦的瀏覽器。'),
      h('label', {for: 'turn-url'}, 'TURN 網址'),
      url,
      h('label', {for: 'turn-user'}, '使用者名稱'),
      user,
      h('label', {for: 'turn-cred'}, '憑證'),
      cred,
      h('div', {class: 'buttons'}, h('button', {type: 'button', class: 'small', onClick: save}, '儲存設定'), note)
    )
  }
}
