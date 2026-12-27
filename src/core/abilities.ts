import {ABILITIES, type Ability} from '../config/balance'
import {BASE_POWERS, type Powers} from './referee'
import type {World} from './world'

interface Done {
  shelves: number
  zones: number
}

const doneOf = (w: World): Done => ({shelves: w.shelvesDone, zones: w.zonesDone})
/** 還差多少才解鎖；0 為已解鎖 */
const missing = (a: Ability, d: Done) => Math.max(0, 'shelves' in a.need ? a.need.shelves - d.shelves : a.need.zones - d.zones)

export interface AbilityState {
  ability: Ability
  missing: number
}

export function abilityStates(world: World): AbilityState[] {
  const done = doneOf(world)
  return ABILITIES.map(ability => ({ability, missing: missing(ability, done)}))
}

/** 能力只由完成的排數與區數決定，所以不需要另外存檔或同步。 */
export function powersOf(world: World): Powers {
  const p = {...BASE_POWERS}
  for (const {ability, missing: m} of abilityStates(world)) {
    if (m) continue
    p.carry += ability.give.carry ?? 0
    p.speed += ability.give.speed ?? 0
    p.magnet += ability.give.magnet ?? 0
    p.highlight ||= ability.give.highlight ?? false
  }
  return p
}

/** 剛完成這些排與區時，新解鎖了哪些能力 */
export function newlyUnlocked(world: World, shelves: number, zones: number): Ability[] {
  const now = doneOf(world)
  const before = {shelves: now.shelves - shelves, zones: now.zones - zones}
  return ABILITIES.filter(a => missing(a, now) === 0 && missing(a, before) > 0)
}
