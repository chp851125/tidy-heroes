import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import {MAX_PLAYERS} from '../src/config/app'
import {Session, TIMING, type CloseReason, type SessionState} from '../src/net/session'
import {cleanRoomId, createRoomId} from '../src/net/roomCode'
import {FakeNet} from './fakeNet'

let net: FakeNet
beforeEach(() => {
  vi.useFakeTimers()
  net = new FakeNet()
})
afterEach(() => vi.useRealTimers())
const settle = (ms = 1) => vi.advanceTimersByTimeAsync(ms)

function open(isHost: boolean, cid: string, o: {password?: string; name?: string; since?: number} = {}) {
  const log: [SessionState, CloseReason | undefined][] = []
  const seated: number[] = []
  const strangers: number[] = []
  const session = new Session({isHost, config: {roomId: 'R', password: o.password ?? 'pw'}, cid, name: o.name ?? cid, since: o.since}, net.connect, {
    onState: (s, r) => log.push([s, r]),
    onRoster: () => {},
    onSeated: s => seated.push(s),
    onStranger: () => strangers.push(1)
  })
  return {session, seated, strangers, reason: () => log.at(-1)?.[1]}
}

describe('房間流程', () => {
  it(`坐得滿 ${MAX_PLAYERS} 人，下一位會收到房間已滿`, async () => {
    const host = open(true, 'h')
    await settle()
    const guests = ['a', 'b', 'c', 'd', 'e'].map(id => open(false, id))
    await settle()
    expect(guests.every(g => g.session.state === 'playing')).toBe(true)
    expect(host.session.roster.map(r => r.slot)).toEqual([0, 1, 2, 3, 4, 5])
    const extra = open(false, 'x')
    await settle()
    expect(extra.reason()).toBe('room-full')
  })

  it('暱稱會同步，重複時自動加數字', async () => {
    const host = open(true, 'h', {name: '阿寶'})
    await settle()
    const a = open(false, 'a', {name: '  阿寶 '})
    await settle()
    expect(a.session.roster.map(r => r.name)).toEqual(['阿寶', '阿寶2'])
    expect(host.session.roster).toEqual(a.session.roster)
  })

  it('沒有房主時逾時顯示找不到房間；房主晚開也接得上', async () => {
    const a = open(false, 'a')
    await settle(TIMING.findHostMs + 10)
    expect(a.reason()).toBe('not-found')
    const b = open(false, 'b')
    await settle(5000)
    open(true, 'h')
    await settle()
    expect(b.session.state).toBe('playing')
  })

  it('密碼錯誤有專屬訊息，房主與其他玩家不受影響', async () => {
    const host = open(true, 'h')
    await settle()
    const ok = open(false, 'ok')
    await settle()
    const bad = open(false, 'bad', {password: 'oops'})
    await settle(TIMING.passwordGraceMs + 10)
    expect(bad.reason()).toBe('wrong-password')
    expect(host.strangers.length).toBeGreaterThan(0)
    expect([host.session.state, ok.session.state]).toEqual(['playing', 'playing'])
  })

  it('報到訊息遺失時會自動重問', async () => {
    const host = open(true, 'h')
    await settle()
    net.lose = m => m.t === 'join' || m.t === 'host'
    const a = open(false, 'a')
    await settle(TIMING.retryMs * 2)
    expect(a.session.state).toBe('searching')
    net.lose = () => false
    await settle(TIMING.retryMs * 2 + 10)
    expect(a.session.state).toBe('playing')
    expect(host.seated).toEqual([1])
  })

  it('房主主動離開時，其他人立刻收到通知', async () => {
    const host = open(true, 'h')
    await settle()
    const a = open(false, 'a')
    await settle()
    host.session.leave()
    await settle()
    expect(a.reason()).toBe('host-left')
  })

  it('房主重新整理後用同一房號回來，其他人自動接上並拿回座位', async () => {
    const host = open(true, 'h', {since: 5})
    await settle()
    const [a, b] = [open(false, 'a'), open(false, 'b')]
    await settle()
    const slots = [a.session.slot, b.session.slot]
    host.session.suspend()
    await settle(3000)
    expect(a.session.state).toBe('reconnecting')
    const again = open(true, 'h', {since: 5})
    await settle(TIMING.retryMs + 10)
    expect([a.session.state, b.session.state]).toEqual(['playing', 'playing'])
    expect([a.session.slot, b.session.slot].sort()).toEqual(slots.sort())
    expect(again.session.roster).toHaveLength(3)
  })

  it('新房主連線比舊房主的離線通知更早到，也能接上', async () => {
    const old = open(true, 'h', {since: 5})
    await settle()
    const a = open(false, 'a')
    await settle(100)
    const fresh = open(true, 'h', {since: 5})
    await settle(TIMING.retryMs + 10)
    expect(old.reason()).toBe('moved')
    expect(a.session.state).toBe('playing')
    expect(fresh.session.roster).toHaveLength(2)
  })

  it('房主沒有回來就關閉房間', async () => {
    const host = open(true, 'h')
    await settle()
    const a = open(false, 'a')
    await settle()
    host.session.suspend()
    await settle(TIMING.reconnectMs + 100)
    expect(a.reason()).toBe('host-left')
  })

  it('複製分頁時由新分頁接手，舊分頁會收到通知', async () => {
    const host = open(true, 'h')
    await settle()
    const first = open(false, 'a')
    await settle()
    const second = open(false, 'a')
    await settle()
    expect(first.reason()).toBe('moved')
    expect([second.session.state, second.session.slot]).toEqual(['playing', 1])
    expect(host.session.roster).toHaveLength(2)
  })

  it('不同人撞到同房號時，較晚的房主被擋下', async () => {
    const first = open(true, 'h1')
    await settle(1000)
    const second = open(true, 'h2')
    await settle()
    expect([second.reason(), first.session.state]).toEqual(['room-taken', 'playing'])
  })
})

it('房號是 6 碼，輸入時會整理大小寫與雜字', () => {
  expect(createRoomId()).toMatch(/^[A-HJKMNP-Z2-9]{6}$/)
  expect(cleanRoomId(' ab-c 234 ')).toBe('ABC234')
})
