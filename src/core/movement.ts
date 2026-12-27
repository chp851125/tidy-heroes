import {clamp, overlaps, type Point, type Rect} from './geometry'

/** 玩家腳下的碰撞範圍（以腳底中心為基準）。 */
export const BODY = {w: 30, h: 16}

export const isFree = (x: number, y: number, solids: readonly Rect[]) => {
  const body = {x: x - BODY.w / 2, y: y - BODY.h, w: BODY.w, h: BODY.h}
  return !solids.some(s => overlaps(body, s))
}

/** 移動一步；兩軸分開處理，撞牆時會沿著牆滑行。 */
export function movePlayer(pos: Point, dir: Point, speed: number, dt: number, solids: readonly Rect[], size: {w: number; h: number}): Point {
  const len = Math.hypot(dir.x, dir.y)
  if (len === 0) return pos
  // 切成小步，避免低幀率時穿牆
  const total = speed * Math.min(dt, 0.25)
  const steps = Math.max(1, Math.ceil(total / 5))
  const sx = (dir.x / len) * (total / steps)
  const sy = (dir.y / len) * (total / steps)
  let {x, y} = pos
  for (let i = 0; i < steps; i++) {
    const nx = clamp(x + sx, BODY.w / 2, size.w - BODY.w / 2)
    if (isFree(nx, y, solids)) x = nx
    const ny = clamp(y + sy, BODY.h, size.h - 6)
    if (isFree(x, ny, solids)) y = ny
  }
  return {x, y}
}
