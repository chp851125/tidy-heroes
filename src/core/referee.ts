import {BALANCE} from '../config/balance'
import {distance, rectDistance, type Point} from './geometry'
import {findSpot, type Op, type World} from './world'

export type Action = {a: 'pick'; i: number} | {a: 'put'; i: number} | {a: 'drop'}

/** 不能照做的原因，顯示給提出的人看。 */
export type Refusal = 'far' | 'gone' | 'hands-full' | 'hands-empty' | 'shelf-full'

/** 目前全隊的能力數值 */
export interface Powers {
  carry: number
  speed: number
  /** 是否高亮同類 */
  highlight: boolean
  /** 拿起時順便吸過來的範圍，0 為沒有 */
  magnet: number
}

export const BASE_POWERS: Powers = {carry: BALANCE.player.carry, speed: BALANCE.player.speed, highlight: false, magnet: 0}

/** 網路延遲時房主看到的位置會慢一點，距離判定放寬一些 */
const SLACK = 90
/** 角色手的高度 */
export const handOf = (p: Point): Point => ({x: p.x, y: p.y - 24})

/**
 * 房主裁定一個動作：回傳要套用的改變，或拒絕的原因。
 * 物品是否還在地上以房主的世界為準，所以兩人同時撿只有先到的拿得到。
 */
export function judge(world: World, slot: number, pos: Point, action: Action, powers: Powers, random: () => number): Op | Refusal {
  const hand = handOf(pos)
  const reach = BALANCE.player.reach + SLACK
  const held = world.held(slot)
  if (action.a === 'pick') {
    const item = world.items[action.i]
    if (!item || item.at !== 'floor') return 'gone'
    if (held.length >= powers.carry) return 'hands-full'
    if (distance(hand, item) > reach) return 'far'
    const ids = [item.id]
    const room = powers.carry - held.length - 1
    if (powers.magnet > 0 && room > 0)
      ids.push(
        ...world.items
          .filter(o => o !== item && o.at === 'floor' && o.cat === item.cat && distance(o, item) <= powers.magnet)
          .sort((a, b) => distance(a, item) - distance(b, item))
          .slice(0, room)
          .map(o => o.id)
      )
    return {k: 'pick', p: slot, i: ids}
  }
  if (!held.length) return 'hands-empty'
  const top = held[held.length - 1]
  if (action.a === 'drop') {
    const p = findSpot(world.layout, pos, random)
    return {k: 'floor', why: 'drop', p: slot, i: [top.id], xy: [p.x, p.y]}
  }
  const spot = world.layout.shelves[action.i]
  if (!spot) return 'gone'
  if (rectDistance(world.shelfRect(action.i), hand) > reach) return 'far'
  const fit = held.filter(h => h.cat === spot.cat)
  if (!fit.length) {
    // 放錯了：最上面那件彈到附近地上，不扣任何東西
    const p = findSpot(world.layout, pos, random, 50, 110)
    return {k: 'floor', why: 'bounce', p: slot, s: action.i, i: [top.id], xy: [p.x, p.y]}
  }
  const shelf = world.shelves[action.i]
  const free = shelf.slots.length - shelf.filled
  if (!free) return 'shelf-full'
  return {k: 'put', p: slot, s: action.i, i: fit.slice(0, free).map(f => f.id)}
}

/** 有人離開時，把手上的東西留在原地附近。 */
export function dropAll(world: World, slot: number, pos: Point, random: () => number): Op | null {
  const held = world.held(slot)
  if (!held.length) return null
  return {k: 'floor', why: 'leave', p: slot, i: held.map(h => h.id), xy: held.flatMap(() => Object.values(findSpot(world.layout, pos, random)))}
}
