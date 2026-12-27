import {COOKIES, readCookie, writeCookie} from './cookie'

// read、write 只跟著分頁（sessionStorage）；要記一週的小設定放 cookie.ts
/** 瀏覽器停用儲存時一律當作沒有資料，不影響遊玩。 */
export function read<T>(key: string): T | null {
  try {
    return JSON.parse(sessionStorage.getItem(key) ?? 'null') as T | null
  } catch {
    return null
  }
}

export function write(key: string, value: unknown) {
  try {
    if (value === null) sessionStorage.removeItem(key)
    else sessionStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* 略過 */
  }
}

/** 房主正在開的房間，重新整理後用同一個身分接回去 */
export interface HostRoom {
  roomId: string
  password: string
  cid: string
  since: number
}
/** 這個分頁正在玩的房間，重新整理後自動回去 */
export interface ActiveRoom {
  isHost: boolean
  roomId: string
  password: string
  name: string
}
const HOST = 'tidy-room'
const ACTIVE = 'tidy-active'
const CLIENT = 'tidy-client'

// 房間與進度只跟著這個分頁：重新整理還在，關掉分頁就消失
export const hostRoom = () => read<HostRoom>(HOST)
export const saveHostRoom = (r: HostRoom | null) => write(HOST, r)
export const activeRoom = () => read<ActiveRoom>(ACTIVE)
export const saveActiveRoom = (r: ActiveRoom | null) => write(ACTIVE, r)
export const savedName = () => readCookie<string>(COOKIES.name) ?? ''
export const saveName = (n: string) => writeCookie(COOKIES.name, n)

/** 分頁識別碼：重新整理後仍是同一人，可拿回原座位。 */
export function clientId(): string {
  const id = read<string>(CLIENT) ?? crypto.randomUUID()
  write(CLIENT, id)
  return id
}
