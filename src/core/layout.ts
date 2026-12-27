import {BALANCE} from '../config/balance'
import {grow, type Point, type Rect} from './geometry'
import type {MapDef} from './mapDef'
import {isFree} from './movement'

export const SHELF = {w: 212, h: 134}
/** 上下兩排分區之間的門口寬度 */
export const DOOR = 240
const DIVIDER = 22

export interface ShelfSpot extends Rect {
  cat: number
  zone: number
}
export interface DecorSpot extends Point {
  kind: string
  zone: number
}

export interface Layout {
  size: {w: number; h: number}
  zones: Rect[]
  shelves: ShelfSpot[]
  decor: DecorSpot[]
  /** 走不過去的範圍 */
  solids: Rect[]
  /** 牆面（含門口以外的部分）與矮隔板，給畫面用 */
  walls: Rect[]
  dividers: Rect[]
  /** 物品不能落在這些範圍，免得被擋住看不到 */
  covered: Rect[]
  spawn: Point
}

/** 由地圖資料算出所有東西的實際位置。 */
export function buildLayout(map: MapDef): Layout {
  const {w: zw, h: zh, wall} = BALANCE.zone
  const rows = Math.ceil(map.zones.length / map.cols)
  const zones: Rect[] = map.zones.map((_, i) => ({x: (i % map.cols) * zw, y: Math.floor(i / map.cols) * zh, w: zw, h: zh}))
  const walls: Rect[] = []
  const dividers: Rect[] = []
  zones.forEach((z, i) => {
    if (i < map.cols) walls.push({x: z.x, y: z.y, w: zw, h: wall})
    else {
      const side = (zw - DOOR) / 2
      walls.push({x: z.x, y: z.y, w: side, h: wall}, {x: z.x + side + DOOR, y: z.y, w: side, h: wall})
    }
    if (i % map.cols > 0) {
      dividers.push({x: z.x - DIVIDER / 2, y: z.y + wall, w: DIVIDER, h: 200}, {x: z.x - DIVIDER / 2, y: z.y + 640, w: DIVIDER, h: zh - 640})
    }
  })
  const shelves = map.zones.flatMap((zone, i) =>
    zone.shelves.map(([id, x, y]) => {
      const cat = map.cats.findIndex(c => c.id === id)
      if (cat < 0) throw new Error(`${map.id}：找不到類別 ${id}`)
      return {cat, zone: i, x: zones[i].x + x, y: zones[i].y + y, ...SHELF}
    })
  )
  const decor = map.zones.flatMap((zone, i) =>
    zone.decor.map(([kind, x, y]) => {
      if (!map.decor[kind]) throw new Error(`${map.id}：找不到擺設 ${kind}`)
      return {kind, zone: i, x: zones[i].x + x, y: zones[i].y + y}
    })
  )
  const upright = decor.filter(d => !map.decor[d.kind].flat)
  const footprint = (d: DecorSpot): Rect => {
    const {w, h} = map.decor[d.kind]
    return {x: d.x - w / 2, y: d.y - h, w, h}
  }
  const solids = [...walls, ...dividers, ...shelves.map(s => ({x: s.x, y: s.y + 34, w: s.w, h: s.h - 34})), ...upright.map(footprint)]
  const covered = [
    ...walls.map(r => grow(r, 22)),
    ...dividers.map(r => grow(r, 22)),
    ...shelves.map(s => grow({x: s.x, y: s.y - 30, w: s.w, h: s.h + 30}, 24)),
    ...upright.map(d => {
      const {w, tall} = map.decor[d.kind]
      return grow({x: d.x - w / 2, y: d.y - tall, w, h: tall}, 22)
    })
  ]
  const size = {w: map.cols * zw, h: rows * zh}
  let spawn = {x: zw / 2, y: 330}
  for (let i = 0; i < 400 && !isFree(spawn.x, spawn.y, solids); i++) spawn = {x: spawn.x + (i % 2 ? 1 : -1) * i * 8, y: spawn.y}
  return {size, zones, shelves, decor, solids, walls, dividers, covered, spawn}
}
