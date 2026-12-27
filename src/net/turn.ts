import {read, write} from '../ui/storage'

/**
 * 選填的 TURN 中繼設定，由玩家自己填、只存在自己的這個分頁。
 * 刻意不放 cookie：cookie 會跟著每次請求送到網站伺服器，憑證不該送出去。
 * 沒填就維持直接連線。金鑰不會進 repo，也不會打包進網站。
 */
export interface TurnSettings {
  url: string
  username: string
  credential: string
}

const KEY = 'tidy-turn'

export function loadTurn(): TurnSettings | null {
  const t = read<TurnSettings>(KEY)
  return t && /^turns?:/.test(t.url) ? t : null
}

export function saveTurn(t: TurnSettings) {
  write(KEY, t.url ? t : null)
}
