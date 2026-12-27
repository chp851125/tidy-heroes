import {h} from './dom'

const TEXT = '離開房間'
/** 太快的第二下視為連點，不算確認 */
const DOUBLE_CLICK_MS = 500
const CANCEL_MS = 5000

/** 離開房間。房主離開會刪除全部進度，要再按一次確認；其他人直接離開。 */
export class LeaveButton {
  isHost = false
  private askedAt = 0
  private timer?: ReturnType<typeof setTimeout>
  readonly root = h('button', {type: 'button', class: 'small', onClick: () => this.press(), onBlur: () => this.reset()}, TEXT)

  constructor(private leave: () => void) {}

  private press() {
    const now = Date.now()
    if (this.isHost && !this.askedAt) {
      this.askedAt = now
      this.root.textContent = '確定離開？進度會刪除'
      this.root.classList.add('danger')
      this.timer = setTimeout(() => this.reset(), CANCEL_MS)
      return
    }
    if (this.isHost && now - this.askedAt < DOUBLE_CLICK_MS) return
    this.reset()
    this.leave()
  }

  private reset() {
    clearTimeout(this.timer)
    this.askedAt = 0
    this.root.textContent = TEXT
    this.root.classList.remove('danger')
  }
}
