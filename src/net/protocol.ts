/** 訊息格式有不相容的改動時加一，避免新舊版本混在同一房。 */
export const PROTOCOL = 1

export interface RosterEntry {
  slot: number
  peer: string
  name: string
}

/** 房間管理訊息。 */
export type RoomMsg =
  | {t: 'who'}
  /** hid：房主識別碼，重新整理後不變；epoch：這次開啟的時間，越大越新 */
  | {t: 'host'; hid: string; since: number; epoch: number}
  | {t: 'join'; cid: string; v: number; name: string}
  | {t: 'welcome'; slot: number}
  | {t: 'reject'; why: 'full' | 'version' | 'moved'}
  | {t: 'roster'; players: RosterEntry[]}
  | {t: 'bye'}
