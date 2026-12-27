/**
 * 所有會影響手感與遊玩時間的數值都在這裡。
 * 想讓一張地圖快一點整理完：調低 shelf.slots（物品總數＝架子數 × 每架格數）。
 */
export const BALANCE = {
  zone: {w: 1200, h: 860, wall: 118},
  shelf: {
    /** 每個架子的格數，也就是要放幾件才算整理完一排 */
    slots: 12
  },
  player: {
    speed: 230,
    /** 一開始一次能拿幾件 */
    carry: 2,
    /** 手伸得到的距離（像素） */
    reach: 130
  },
  scatter: {
    /** 物品掉在自己架子那一區的機率，其餘散落到別區 */
    sameZone: 0.5,
    /** 雜物之間至少隔多遠 */
    gap: 40
  },
  /** 貓搗亂：量很少，只碰還沒整理完的架子 */
  cat: {everyMs: 90_000, runMs: 3500, items: 2, stopAt: 0.9}
}

export interface Ability {
  name: string
  /** 解鎖時的說明 */
  text: string
  /** 整理完幾排（架子）或幾區後解鎖 */
  need: {shelves: number} | {zones: number}
  /** 加在基本數值上 */
  give: {carry?: number; speed?: number; highlight?: true; magnet?: number}
}

/** 全隊共享的能力，各地圖分開計算。順序就是顯示的順序。 */
export const ABILITIES: readonly Ability[] = [
  {name: '輕快步伐', text: '走路變快了', need: {shelves: 1}, give: {speed: 25}},
  {name: '同類發光', text: '拿著東西時，同類的物品和架子會發光', need: {shelves: 3}, give: {highlight: true}},
  {name: '多拿一件', text: '一次可以拿 3 件', need: {zones: 1}, give: {carry: 1}},
  {name: '飛快步伐', text: '走路更快了', need: {shelves: 10}, give: {speed: 30}},
  {name: '順手一吸', text: '撿起東西時，附近同類會一起吸過來', need: {zones: 2}, give: {magnet: 150}},
  {name: '再多一件', text: '一次可以拿 4 件', need: {shelves: 20}, give: {carry: 1}},
  {name: '強力一吸', text: '吸的範圍變大了', need: {zones: 4}, give: {magnet: 90}},
  {name: '收納大師', text: '走路最快，吸的範圍最大', need: {shelves: 27}, give: {speed: 25, magnet: 60}}
]
