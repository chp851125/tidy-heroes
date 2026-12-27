import {isSaveData, type SaveData} from '../core/save'
import {read, write} from '../ui/storage'
import type {Coop} from './coop'

const KEY = 'tidy-save'

interface Stored {
  roomId: string
  playing: boolean
  save: SaveData
}

export const clearSave = () => write('localStorage', KEY, null)

/** 只讀取同一個房間的進度。 */
export function loadSave(roomId: string): Stored | null {
  const s = read<Stored>('localStorage', KEY)
  return s && s.roomId === roomId && isSaveData(s.save) ? s : null
}

/** 房主自動存檔。資料只有幾 KB，直接同步寫入，重新整理網頁時也來得及存。 */
export class AutoSave {
  private saved = -1
  private timer = setInterval(() => this.save(), 2000)
  private onHide = () => this.save()

  constructor(
    private roomId: string,
    private coop: Coop
  ) {
    window.addEventListener('pagehide', this.onHide)
    document.addEventListener('visibilitychange', this.onHide)
  }

  save() {
    const {revision, room} = this.coop
    if (revision === this.saved) return
    this.saved = revision
    write('localStorage', KEY, {roomId: this.roomId, playing: room.phase === 'play', save: this.coop.toSave()} satisfies Stored)
  }

  stop() {
    clearInterval(this.timer)
    window.removeEventListener('pagehide', this.onHide)
    document.removeEventListener('visibilitychange', this.onHide)
  }
}
