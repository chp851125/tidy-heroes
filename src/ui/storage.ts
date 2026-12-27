/** 瀏覽器停用儲存時一律當作沒有資料，不影響遊玩。 */
export function read<T>(store: 'localStorage' | 'sessionStorage', key: string): T | null {
  try {
    return JSON.parse(window[store].getItem(key) ?? 'null') as T | null
  } catch {
    return null
  }
}

export function write(store: 'localStorage' | 'sessionStorage', key: string, value: unknown) {
  try {
    if (value === null) window[store].removeItem(key)
    else window[store].setItem(key, JSON.stringify(value))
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
const NAME = 'tidy-name'

// 房間與進度只跟著這個分頁：重新整理還在，關掉分頁就消失
export const hostRoom = () => read<HostRoom>('sessionStorage', HOST)
export const saveHostRoom = (r: HostRoom | null) => write('sessionStorage', HOST, r)
export const activeRoom = () => read<ActiveRoom>('sessionStorage', ACTIVE)
export const saveActiveRoom = (r: ActiveRoom | null) => write('sessionStorage', ACTIVE, r)
export const savedName = () => read<string>('localStorage', NAME) ?? ''
export const saveName = (n: string) => write('localStorage', NAME, n)

/** 分頁識別碼：重新整理後仍是同一人，可拿回原座位。 */
export function clientId(): string {
  const id = read<string>('sessionStorage', CLIENT) ?? crypto.randomUUID()
  write('sessionStorage', CLIENT, id)
  return id
}
