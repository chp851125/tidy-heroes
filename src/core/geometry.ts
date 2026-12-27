export interface Point {
  x: number
  y: number
}
export interface Rect extends Point {
  w: number
  h: number
}

export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
export const overlaps = (a: Rect, b: Rect) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h
export const contains = (r: Rect, p: Point) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h
export const grow = (r: Rect, d: number): Rect => ({x: r.x - d, y: r.y - d, w: r.w + d * 2, h: r.h + d * 2})
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)
/** 點到矩形的最短距離，在裡面為 0 */
export const rectDistance = (r: Rect, p: Point) =>
  Math.hypot(Math.max(r.x - p.x, 0, p.x - r.x - r.w), Math.max(r.y - p.y, 0, p.y - r.y - r.h))
