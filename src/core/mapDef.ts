/** 地圖資料的格式。新增主題只要照這個格式寫資料，不需要改核心程式。 */
export interface KindDef {
  /** 圖案名稱，對應主題 art.items */
  id: string
  name: string
  /** 同一種造型的各種顏色 */
  colors: string[]
}

export interface CatDef {
  id: string
  name: string
  /** 招牌顏色 */
  color: string
  kinds: KindDef[]
}

export interface DecorDef {
  /** 佔地範圍，以底部中央為基準；flat 為畫在地上、可以踩過去 */
  w: number
  h: number
  /** 圖案高度，物品不會掉在圖案後面 */
  tall: number
  flat?: boolean
}

export type FloorKind = 'check' | 'plank' | 'tile' | 'dots' | 'hex'

export interface ZoneDef {
  name: string
  floor: {kind: FloorKind; a: string; b: string}
  wall: string
  rug?: {x: number; y: number; rx: number; ry: number; color: string}
  /** [類別, x, y]：座標以分區左上角為原點，指架子的左上角 */
  shelves: [cat: string, x: number, y: number][]
  /** [圖案, x, y]：指圖案的底部中央 */
  decor: [kind: string, x: number, y: number][]
}

export interface MapDef {
  id: string
  name: string
  blurb: string
  /** 選單排列順序 */
  order: number
  /** 一列有幾區 */
  cols: number
  /** 牆邊與架子的木頭顏色 */
  wood: string
  cats: CatDef[]
  decor: Record<string, DecorDef>
  zones: ZoneDef[]
  /** 有貓偶爾搗亂；填貓窩所在的分區與位置 */
  cat?: {zone: number; x: number; y: number}
}
