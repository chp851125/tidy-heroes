import type {MapDef} from '../core/mapDef'
import type {Pen} from '../render/pen'

/**
 * 一個主題＝地圖資料＋圖案。在 src/themes 新增資料夾並匯出 theme 就會自動出現在選單。
 */
export interface Theme {
  map: MapDef
  /** 物品圖案：以 (0,0) 為中心、約 ±20 的範圍；color 為主色 */
  items: Record<string, (p: Pen, color: string) => void>
  /** 擺設圖案：以 (0,0) 為底部中央往上畫 */
  decor: Record<string, (p: Pen) => void>
}
