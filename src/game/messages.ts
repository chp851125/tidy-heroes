import type {Action, Refusal} from '../core/referee'
import type {Op} from '../core/world'

export type Phase = 'lobby' | 'play'

/** 房間狀態：在大廳或遊戲中、目前選的地圖、各地圖完成度 */
export interface RoomState {
  phase: Phase
  map: string
  progress: Record<string, number>
}

/** 遊戲中的訊息，欄位名稱刻意縮短以節省流量。 */
export type GameMsg =
  /** 角色位置 */
  | {t: 'p'; x: number; y: number}
  /** 加入者提出動作，由房主裁定 */
  | {t: 'a'; a: Action}
  /** 房主：動作沒有成功的原因 */
  | {t: 'n'; r: Refusal}
  /** 房主：已裁定的改變，q 為連號 */
  | {t: 'o'; q: number; o: Op}
  /** 房主：房間狀態 */
  | {t: 'r'; r: RoomState}
  /** 房主：完整狀態，中途加入、重連、漏接時傳一次 */
  | {t: 's'; r: RoomState; q: number; seed: number; d: number[]}
  /** 表情 */
  | {t: 'e'; i: number}
  /** 房主：貓開始跑向某個架子 */
  | {t: 'c'; s: number}
  /** 加入者漏接時，請房主重傳目前狀態 */
  | {t: 'sync'}
