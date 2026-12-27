import {describe, expect, it} from 'vitest'
import {BALANCE} from '../src/config/balance'
import {isFree, movePlayer} from '../src/core/movement'
import {BASE_POWERS, dropAll, judge} from '../src/core/referee'
import {rng} from '../src/core/rng'
import {World, type Op} from '../src/core/world'
import {TINY} from './helpers'

const random = rng(1)
const make = () => new World(TINY, 7)
const act = (w: World, slot: number, action: Parameters<typeof judge>[3], pos: {x: number; y: number}, powers = BASE_POWERS) => {
  const r = judge(w, slot, pos, action, powers, random)
  if (typeof r !== 'string') w.apply(r)
  return r
}
const of = (w: World, cat: number, n = 0) => w.items.filter(i => i.cat === cat && i.at === 'floor')[n]
const front = (w: World, s: number) => ({x: w.layout.shelves[s].x + 100, y: w.layout.shelves[s].y + 170})

const SLOTS = BALANCE.shelf.slots

describe('物品與世界', () => {
  it('每類物品數剛好等於架子格數，全部散落在走得到的地方', () => {
    const w = make()
    expect(w.items).toHaveLength(SLOTS * 3)
    expect(w.items.filter(i => i.cat === 0)).toHaveLength(SLOTS * 2)
    for (const i of w.items) expect(w.layout.covered.some(r => i.x > r.x && i.x < r.x + r.w && i.y > r.y && i.y < r.y + r.h)).toBe(false)
  })
  it('同一個種子產生完全相同的世界', () => expect(make().encode()).toEqual(make().encode()))
})

describe('撿放判定', () => {
  it('撿起、放對架子', () => {
    const w = make()
    const i = of(w, 0)
    act(w, 0, {a: 'pick', i: i.id}, i)
    expect(w.held(0)).toEqual([i])
    act(w, 0, {a: 'put', i: 0}, front(w, 0))
    expect([i.at, i.who, w.stored]).toEqual(['shelf', 0, 1])
  })
  it('放錯會彈到地上，不會不見', () => {
    const w = make()
    const i = of(w, 0)
    act(w, 0, {a: 'pick', i: i.id}, i)
    const r = act(w, 0, {a: 'put', i: 1}, front(w, 1)) as Op
    expect(r).toMatchObject({k: 'floor', why: 'bounce'})
    expect(i.at).toBe('floor')
    expect(w.stored).toBe(0)
  })
  it('兩人同時撿同一件，只有先到的拿到', () => {
    const w = make()
    const i = of(w, 0)
    act(w, 0, {a: 'pick', i: i.id}, i)
    expect(act(w, 1, {a: 'pick', i: i.id}, i)).toBe('gone')
    expect(i.who).toBe(0)
  })
  it('太遠、手滿、空手都會說明原因', () => {
    const w = make()
    const i = of(w, 0)
    expect(act(w, 0, {a: 'pick', i: i.id}, {x: i.x + 600, y: i.y})).toBe('far')
    expect(act(w, 0, {a: 'drop'}, i)).toBe('hands-empty')
    for (let n = 0; n < BALANCE.player.carry; n++) {
      const x = of(w, 0)
      act(w, 0, {a: 'pick', i: x.id}, x)
    }
    const more = of(w, 0)
    expect(act(w, 0, {a: 'pick', i: more.id}, more)).toBe('hands-full')
  })
  it('一次把手上同類的都放上去，架子滿了會提醒', () => {
    const w = make()
    const powers = {...BASE_POWERS, carry: SLOTS + 1}
    for (let n = 0; n <= SLOTS; n++) {
      const x = of(w, 0)
      act(w, 0, {a: 'pick', i: x.id}, x, powers)
    }
    const r = judge(w, 0, front(w, 0), {a: 'put', i: 0}, powers, random) as Op
    expect(r.i).toHaveLength(SLOTS)
    expect(w.apply(r).shelvesDone).toEqual([0])
    expect(w.held(0)).toHaveLength(1)
    expect(act(w, 0, {a: 'put', i: 0}, front(w, 0), powers)).toBe('shelf-full')
  })
  it('吸物品只吸附近同類，而且不超過能拿的數量', () => {
    const w = make()
    const x = of(w, 0)
    const r = judge(w, 0, x, {a: 'pick', i: x.id}, {...BASE_POWERS, carry: 4, magnet: 5000}, random) as Op
    expect(r.i).toHaveLength(4)
    expect(r.i.every(id => w.items[id].cat === 0)).toBe(true)
  })
  it('離開時手上的東西留在地上', () => {
    const w = make()
    const x = of(w, 0)
    act(w, 2, {a: 'pick', i: x.id}, x)
    w.apply(dropAll(w, 2, x, random)!)
    expect(x.at).toBe('floor')
    expect(dropAll(w, 2, x, random)).toBeNull()
  })
  it('整區放滿會回報分區完成與全部完成', () => {
    const w = make()
    const effects = w.layout.shelves.map((s, n) =>
      w.apply({k: 'put', p: 0, s: n, i: w.items.filter(i => i.cat === s.cat && i.at === 'floor').slice(0, SLOTS).map(i => i.id)})
    )
    expect(effects.map(e => e.zonesDone)).toEqual([[], [0], [1]])
    expect(effects.map(e => e.complete)).toEqual([false, false, true])
  })
})

describe('狀態還原', () => {
  it('地上、手上、架上都能完整還原', () => {
    const w = make()
    const [a, b] = [of(w, 0), of(w, 0, 1)]
    act(w, 3, {a: 'pick', i: a.id}, a)
    act(w, 3, {a: 'put', i: 0}, front(w, 0))
    act(w, 3, {a: 'pick', i: b.id}, b)
    const back = World.decode(TINY, 7, w.encode())
    expect(back.encode()).toEqual(w.encode())
    expect(back.stored).toBe(1)
    expect(back.held(3).map(i => i.id)).toEqual([b.id])
  })
  it('拒絕不合理的資料', () => {
    const d = make().encode()
    expect(() => World.decode(TINY, 7, d.slice(2))).toThrow()
    const twice = [...d]
    twice[0] = twice[2] = -1
    twice[1] = twice[3] = 0
    expect(() => World.decode(TINY, 7, twice)).toThrow()
  })
})

it('走路會被牆擋住，出生點走得動', () => {
  const {layout} = make()
  expect(isFree(layout.spawn.x, layout.spawn.y, layout.solids)).toBe(true)
  let p = layout.spawn
  for (let i = 0; i < 100; i++) p = movePlayer(p, {x: 0, y: -1}, 230, 0.05, layout.solids, layout.size)
  expect(p.y).toBeGreaterThan(BALANCE.zone.wall)
})
