import {distance, type Point} from '../src/core/geometry'
import type {MapDef} from '../src/core/mapDef'
import {BASE_POWERS, type Powers} from '../src/core/referee'
import {rng} from '../src/core/rng'
import {World, type Item} from '../src/core/world'

/** 估算真人的速度：繞路、看路、瞄準與找東西的時間。純估算，不是實測。 */
const HUMAN = {detour: 1.3, look: 2.2, click: 0.8, shelf: 1.4, idle: 1.3}

/** 模擬幾個人一起整理，回傳預估分鐘數與每個架子完成的時間。 */
export function simulate(map: MapDef, players: number, powersOf: (w: World) => Powers = () => BASE_POWERS, seed = 3) {
  const w = new World(map, seed)
  const random = rng(seed)
  const team = Array.from({length: players}, (_, slot) => ({slot, t: slot * 2, pos: {...w.layout.spawn}, claimed: [] as Item[]}))
  const shelfMinutes: number[] = []
  const {shelves} = w.layout
  const front = (n: number): Point => ({x: shelves[n].x + shelves[n].w / 2, y: shelves[n].y + shelves[n].h + 20})
  /** 還有空位的同類架子 */
  const shelfFor = (cat: number, from: Point) => {
    const open = shelves.map((_, n) => n).filter(n => shelves[n].cat === cat && !w.shelfDone(n))
    return open.sort((a, b) => distance(front(a), from) - distance(front(b), from))[0]
  }
  while (!w.complete) {
    const p = team.reduce((a, b) => (a.t <= b.t ? a : b))
    const floor = w.items.filter(i => i.at === 'floor')
    if (!floor.length) {
      p.t = Math.max(...team.map(o => o.t)) + 1
      continue
    }
    const powers = powersOf(w)
    let time = HUMAN.look
    const walk = (to: Point) => {
      time += (distance(p.pos, to) * HUMAN.detour) / powers.speed
      p.pos = {...to}
    }
    // 先挑附近的一件，再順手找同類的
    const near = floor.sort((a, b) => distance(a, p.pos) - distance(b, p.pos)).slice(0, 4)
    const first = near[Math.floor(random() * near.length)]
    const held: Item[] = []
    let next: Item | undefined = first
    while (next && held.length < powers.carry) {
      walk(next)
      time += HUMAN.click + (powers.highlight ? 0 : 0.6)
      const at: Item = next
      const same = w.items.filter(i => i.at === 'floor' && i.cat === first.cat).sort((a, b) => distance(a, at) - distance(b, at))
      const take = [at, ...same.filter(i => i !== at && distance(i, at) <= powers.magnet)].slice(0, powers.carry - held.length)
      w.apply({k: 'pick', p: p.slot, i: take.map(i => i.id)})
      held.push(...take)
      // 看得到的範圍內才會順手去拿
      next = same.find(i => i.at === 'floor' && distance(i, at) < (powers.highlight ? 800 : 600))
    }
    while (held.length) {
      const n = shelfFor(first.cat, p.pos)
      walk(front(n))
      time += HUMAN.shelf
      const put = held.splice(0, w.shelves[n].slots.length - w.shelves[n].filled)
      const done = w.apply({k: 'put', p: p.slot, s: n, i: put.map(i => i.id)}).shelvesDone.length
      if (done) shelfMinutes.push((p.t + time * HUMAN.idle) / 60)
    }
    p.t += time * HUMAN.idle
  }
  return {minutes: Math.max(...team.map(p => p.t)) / 60, shelfMinutes}
}
