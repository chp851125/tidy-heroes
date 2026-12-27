/**
 * 所有會影響手感與遊玩時間的數值都在這裡。
 * 想讓一張地圖快一點整理完：調低 shelf.slots（物品總數＝架子數 × 每架格數）。
 */
export const BALANCE = {
  zone: {w: 1200, h: 860, wall: 118},
  shelf: {
    /** 每個架子的格數，也就是要放幾件才算整理完一排 */
    slots: 10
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
