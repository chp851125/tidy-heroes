import {describe, expect, it} from 'vitest'
import {ABILITIES, BALANCE} from '../src/config/balance'
import {abilityStates, newlyUnlocked, powersOf} from '../src/core/abilities'
import {BASE_POWERS} from '../src/core/referee'
import {decodeSave, encodeSave} from '../src/core/save'
import {World} from '../src/core/world'
import {Coop} from '../src/game/coop'
import {THEMES} from '../src/themes'
import {TINY, TINY2} from './helpers'

const solo = () => new Coop({isHost: true, slot: 0, send: () => {}, sendToHost: () => {}, slotOf: () => 0}, [TINY, TINY2], {onWorld: () => {}, onOp: () => {}})
const fill = (w: World, n: number, count: number = BALANCE.shelf.slots) => {
  const s = w.layout.shelves[n]
  return w.apply({k: 'put', p: 0, s: n, i: w.items.filter(i => i.cat === s.cat && i.at === 'floor').slice(0, count).map(i => i.id)})
}

describe('能力', () => {
  it('依完成的排數與區數解鎖，每張地圖分開計算', () => {
    const w = new World(THEMES[0].map, 1)
    expect(powersOf(w)).toEqual(BASE_POWERS)
    const e = fill(w, 0)
    expect(newlyUnlocked(w, e.shelvesDone.length, e.zonesDone.length).map(a => a.name)).toEqual([ABILITIES[0].name])
    expect(powersOf(w).speed).toBeGreaterThan(BASE_POWERS.speed)
    expect(powersOf(new World(THEMES[1].map, 1))).toEqual(BASE_POWERS)
  })
  it('一次跨過多個門檻也不會漏掉，全部完成時能力全開', () => {
    const w = new World(THEMES[0].map, 1)
    const names: string[] = []
    w.layout.shelves.forEach((_, n) => {
      const e = fill(w, n)
      names.push(...newlyUnlocked(w, e.shelvesDone.length, e.zonesDone.length).map(a => a.name))
    })
    expect(names.sort()).toEqual(ABILITIES.map(a => a.name).sort())
    expect(abilityStates(w).every(s => s.missing === 0)).toBe(true)
    expect(powersOf(w)).toMatchObject({carry: 4, highlight: true})
  })
})

describe('存檔碼', () => {
  it('匯出再匯入，三張地圖進度分開還原', async () => {
    const a = solo()
    a.start()
    fill(a.world!, 0)
    a.backToLobby()
    a.chooseMap('tiny2')
    a.start()
    fill(a.world!, 1, 4)
    a.backToLobby()
    const code = await encodeSave(a.toSave())
    const b = solo()
    b.load(await decodeSave(`  ${code.slice(0, 40)}\n${code.slice(40)} `))
    expect(b.room.map).toBe('tiny2')
    expect(b.worlds.get('tiny')!.encode()).toEqual(a.worlds.get('tiny')!.encode())
    expect(b.worlds.get('tiny2')!.stored).toBe(4)
  })
  it('手上的東西存檔後會在地上，不會消失', () => {
    const a = solo()
    a.start()
    a.world!.apply({k: 'pick', p: 3, i: [0, 1]})
    const b = solo()
    b.load(a.toSave())
    expect(b.worlds.get('tiny')!.items.every(i => i.at === 'floor')).toBe(true)
  })
  it('回大廳時先把手上的東西放下', () => {
    const a = solo()
    a.start()
    a.setLocal({x: 400, y: 500}, false)
    a.world!.apply({k: 'pick', p: 0, i: [0]})
    a.backToLobby()
    expect(a.world!.items[0].at).toBe('floor')
  })
  it('損壞或亂填的存檔碼會說明原因，目前進度不變', async () => {
    const a = solo()
    a.start()
    const code = await encodeSave(a.toSave())
    await expect(decodeSave('hello')).rejects.toThrow('不是收納勇者團')
    await expect(decodeSave(code.slice(0, -5))).rejects.toThrow('不完整')
    await expect(decodeSave(code.replace(/.$/, c => (c === 'A' ? 'B' : 'A')))).rejects.toThrow('不完整')
    a.backToLobby()
    const bad = a.toSave()
    bad.worlds.tiny.d = [1, 2, 3]
    const before = a.worlds.get('tiny')
    expect(() => a.load(bad)).toThrow('不符')
    expect(a.worlds.get('tiny')).toBe(before)
    expect(a.load(bad, true)).toEqual([TINY.name])
  })
})
