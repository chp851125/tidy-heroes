import {describe, expect, it, vi} from 'vitest'
import {BALANCE} from '../src/config/balance'
import type {Refusal} from '../src/core/referee'
import {Coop, type Link} from '../src/game/coop'
import type {GameMsg} from '../src/game/messages'
import {Session} from '../src/net/session'
import {FakeNet} from './fakeNet'
import {TINY, TINY2} from './helpers'

const wait = (ms = 10) => new Promise(r => setTimeout(r, ms))

function player(net: FakeNet, isHost: boolean, cid: string, keep: (m: GameMsg) => boolean = () => true) {
  let coop: Coop
  const refused: Refusal[] = []
  const emotes: [number, number][] = []
  const session: Session = new Session({isHost, config: {roomId: 'r', password: 'p'}, cid, name: cid}, net.connect, {
    onState: s => s === 'reconnecting' && coop.onDisconnected(),
    onRoster: r => coop?.onRoster(r.map(p => p.slot)),
    onMessage: (m, p) => keep(m as GameMsg) && coop.onMessage(m as GameMsg, p),
    onSeated: (_, p) => coop.sendSnapshot(p)
  })
  coop = new Coop(session, [TINY, TINY2], {onWorld: () => {}, onOp: () => {}, onRefused: r => refused.push(r), onEmote: (s, i) => emotes.push([s, i])})
  return {session, coop, refused, emotes}
}
type P = ReturnType<typeof player>

/** 走到物品旁邊再撿 */
async function pick(p: P, id: number) {
  const i = p.coop.world!.items[id]
  p.coop.setLocal({x: i.x, y: i.y}, false)
  p.coop.tick(performance.now())
  await wait(2)
  p.coop.act({a: 'pick', i: id})
  await wait(2)
}
async function put(p: P, shelf: number) {
  const s = p.coop.world!.layout.shelves[shelf]
  p.coop.setLocal({x: s.x + 100, y: s.y + 170}, false)
  p.coop.tick(performance.now())
  await wait(2)
  p.coop.act({a: 'put', i: shelf})
  await wait(2)
}
async function pair(keep?: (m: GameMsg) => boolean) {
  const net = new FakeNet()
  const host = player(net, true, 'h')
  await wait()
  const guest = player(net, false, 'g', keep)
  await wait()
  return {net, host, guest}
}
const same = (a: P, b: P) => expect(b.coop.world!.encode()).toEqual(a.coop.world!.encode())

describe('多人同步', () => {
  it('房主在大廳選地圖，開始後所有人看到同一個世界', async () => {
    const {host, guest} = await pair()
    host.coop.chooseMap('tiny2')
    await wait()
    expect(guest.coop.room).toMatchObject({phase: 'lobby', map: 'tiny2'})
    guest.coop.chooseMap('tiny')
    host.coop.start()
    await wait()
    expect(guest.coop.world!.map.id).toBe('tiny2')
    same(host, guest)
  })

  it('加入者撿放由房主裁定，雙方狀態一致', async () => {
    const {host, guest} = await pair()
    host.coop.start()
    await wait()
    await pick(guest, 0)
    expect(host.coop.world!.held(1).map(i => i.id)).toEqual([0])
    await put(guest, 0)
    expect(host.coop.world!.stored).toBe(1)
    same(host, guest)
  })

  it('同時撿同一件，只有一人拿到，另一人會知道', async () => {
    const {host, guest} = await pair()
    host.coop.start()
    await wait()
    const i = host.coop.world!.items[3]
    for (const p of [host, guest]) p.coop.setLocal({x: i.x, y: i.y}, false)
    guest.coop.tick(0)
    await wait()
    guest.coop.act({a: 'pick', i: 3})
    host.coop.act({a: 'pick', i: 3})
    await wait()
    expect(host.coop.world!.items[3].who).toBe(0)
    expect(guest.refused).toEqual(['gone'])
    same(host, guest)
  })

  it('中途加入會收到目前狀態', async () => {
    const {net, host} = await pair()
    host.coop.start()
    await wait()
    await pick(host, 0)
    const late = player(net, false, 'late')
    await wait()
    expect(late.coop.ready).toBe(true)
    same(host, late)
  })

  it('離開的人手上的東西會留在地上', async () => {
    const {host, guest} = await pair()
    host.coop.start()
    await wait()
    await pick(guest, 0)
    guest.session.leave()
    await wait()
    expect(host.coop.world!.items[0].at).toBe('floor')
    expect(host.coop.players.has(1)).toBe(false)
  })

  it('回大廳換地圖，原地圖的進度還在', async () => {
    const {host, guest} = await pair()
    host.coop.start()
    await pick(host, 0)
    await put(host, 0)
    host.coop.backToLobby()
    host.coop.chooseMap('tiny2')
    host.coop.start()
    await wait()
    expect(guest.coop.world!.stored).toBe(0)
    host.coop.backToLobby()
    host.coop.chooseMap('tiny')
    host.coop.start()
    await wait()
    expect(guest.coop.world!.stored).toBe(1)
    expect(guest.coop.room.progress).toEqual({tiny: Math.floor(100 / 36), tiny2: 0})
    same(host, guest)
  })

  it('表情會傳給所有人', async () => {
    const {host, guest} = await pair()
    guest.coop.emote(2)
    await wait()
    expect([host.emotes, guest.emotes]).toEqual([[[1, 2]], [[1, 2]]])
  })
})

it('三秒內連續漏接兩次也能恢復（泡泡洗城記的舊 bug）', () => {
  const out: GameMsg[] = []
  const link: Link = {isHost: false, slot: 1, send: () => {}, sendToHost: m => out.push(m), slotOf: () => 0}
  const guest = new Coop(link, [TINY], {onWorld: () => {}, onOp: () => {}})
  const hostWorld: GameMsg[] = []
  const host = new Coop({isHost: true, slot: 0, send: m => hostWorld.push(structuredClone(m)), sendToHost: () => {}, slotOf: () => 1}, [TINY], {onWorld: () => {}, onOp: () => {}})
  host.start()
  const snap = hostWorld.find(m => m.t === 's') as GameMsg & {t: 's'}
  guest.onMessage(snap, 'h')
  const lost = (q: number) => guest.onMessage({t: 'o', q, o: {k: 'pick', p: 0, i: [0]}}, 'h')
  const syncs = () => out.filter(m => m.t === 'sync').length
  lost(snap.q + 5)
  guest.tick(1000)
  expect(syncs()).toBe(1)
  guest.onMessage({...snap, q: snap.q + 5}, 'h')
  expect(guest.ready).toBe(true)
  lost(snap.q + 9)
  guest.tick(2000)
  expect(syncs()).toBe(1)
  guest.tick(4100)
  expect(syncs()).toBe(2)
  guest.onMessage({...snap, q: snap.q + 9}, 'h')
  expect(guest.ready).toBe(true)
})

it('貓只弄亂沒完成的架子，而且每次很少', () => {
  const map = {...TINY, cat: {zone: 0, x: 0, y: 0}}
  const cats: number[] = []
  const host = new Coop({isHost: true, slot: 0, send: () => {}, sendToHost: () => {}, slotOf: () => 0}, [map], {onWorld: () => {}, onOp: () => {}, onCat: s => cats.push(s)})
  host.start()
  const w = host.world!
  const {slots} = BALANCE.shelf
  const ids = w.items.filter(i => i.cat === 0).map(i => i.id)
  w.apply({k: 'put', p: 0, s: 0, i: ids.slice(0, slots)})
  w.apply({k: 'put', p: 0, s: 2, i: ids.slice(slots, slots + 5)})
  vi.spyOn(Math, 'random').mockReturnValue(0.5)
  for (let t = 0; t < BALANCE.cat.everyMs * 1.5; t += 500) host.tick(t)
  vi.restoreAllMocks()
  expect(cats).toEqual([2])
  expect(w.shelves[0].filled).toBe(slots)
  expect(w.shelves[2].filled).toBe(5 - BALANCE.cat.items)
})
