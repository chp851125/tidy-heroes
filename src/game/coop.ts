import {BALANCE} from '../config/balance'
import {powersOf} from '../core/abilities'
import type {Point} from '../core/geometry'
import type {MapDef} from '../core/mapDef'
import {BASE_POWERS, dropAll, judge, type Action, type Powers, type Refusal} from '../core/referee'
import type {SaveData} from '../core/save'
import {findSpot, World, type Effect, type Op} from '../core/world'
import type {GameMsg, RoomState} from './messages'

/** Coop 只需要連線的這幾個能力，方便測試。 */
export interface Link {
  readonly isHost: boolean
  readonly slot: number
  send(msg: GameMsg, to?: string): void
  sendToHost(msg: GameMsg): void
  slotOf(peer: string): number | undefined
}

export interface PlayerState extends Point {
  /** 畫面上平滑移動後的位置 */
  view: Point
  moving: boolean
}

export interface CoopEvents {
  /** 進入地圖，或收到完整狀態 */
  onWorld(world: World): void
  onOp(op: Op, effect: Effect): void
  onRefused?(reason: Refusal): void
  onRoom?(room: RoomState): void
  onEmote?(slot: number, emote: number): void
  onCat?(shelf: number): void
}

const RESYNC_MS = 3000

/** 一間房的遊戲狀態：房主負責裁定，其他人套用房主的結果。與畫面無關。 */
export class Coop {
  world: World | null = null
  room: RoomState
  readonly players = new Map<number, PlayerState>()
  /** 加入者收到目前狀態前為 false */
  ready: boolean
  /** 每次進度改變就加一，自動存檔用來判斷要不要寫入 */
  revision = 0
  /** 房主：去過的每張地圖，進度分開保留 */
  worlds = new Map<string, World>()
  private seq = 0
  private waiting: {q: number; o: Op}[] = []
  private lastSync = -Infinity
  private lastSent = ''
  private nextCat = Infinity
  private catRun: {shelf: number; at: number} | null = null
  private random = Math.random
  private cachedPowers = BASE_POWERS
  private powersAt = -1

  constructor(
    private link: Link,
    private maps: readonly MapDef[],
    private events: CoopEvents
  ) {
    this.ready = link.isHost
    this.room = {phase: 'lobby', map: maps[0].id, progress: {}}
  }

  get powers(): Powers {
    if (!this.world) return BASE_POWERS
    if (this.powersAt !== this.revision) {
      this.powersAt = this.revision
      this.cachedPowers = powersOf(this.world)
    }
    return this.cachedPowers
  }

  get mySlot() {
    return this.link.slot
  }

  get me(): PlayerState {
    return this.ensure(this.link.slot)
  }

  setLocal(p: Point, moving: boolean) {
    const {me} = this
    me.x = p.x
    me.y = p.y
    me.view = {x: p.x, y: p.y}
    me.moving = moving
  }

  /** 固定頻率呼叫；now 為毫秒。 */
  tick(now: number) {
    // 漏接後一直等到收到完整狀態為止，沒回應就再要一次
    if (!this.ready && !this.link.isHost && this.room.phase === 'play') this.requestSync(now)
    if (this.room.phase !== 'play' || !this.world) return
    this.sendPosition()
    if (this.link.isHost) this.runCat(now)
  }

  // ---- 房主：房間 ----

  chooseMap(id: string) {
    if (!this.link.isHost || !this.maps.some(m => m.id === id)) return
    this.room.map = id
    this.publishRoom()
  }

  /** 帶全隊進入選好的地圖；之前整理過就接著整理。 */
  start() {
    if (!this.link.isHost) return
    const {map} = this.room
    let world = this.worlds.get(map)
    if (!world) {
      world = new World(this.maps.find(m => m.id === map)!, Math.floor(this.random() * 2 ** 31))
      this.worlds.set(map, world)
    }
    this.room.phase = 'play'
    this.enter(world)
    this.sendSnapshot()
    this.events.onRoom?.(this.room)
  }

  backToLobby() {
    if (!this.link.isHost || this.room.phase !== 'play') return
    // 手上的東西先放下，免得換地圖後有人離開，東西跟著不見
    for (const [slot, p] of this.players) {
      const op = dropAll(this.world!, slot, p, this.random)
      if (op) this.commit(op)
    }
    this.room.phase = 'lobby'
    this.catRun = null
    this.publishRoom()
  }

  /** 把某張地圖重新弄亂。 */
  resetMap(id: string) {
    if (!this.link.isHost || this.room.phase === 'play') return
    this.worlds.delete(id)
    this.publishRoom()
  }

  toSave(): SaveData {
    const worlds: SaveData['worlds'] = {}
    for (const [id, w] of this.worlds) {
      const d = w.encode()
      // 拿在手上的存成放在腳邊
      for (const i of w.items) {
        if (i.at !== 'held') continue
        const p = findSpot(w.layout, this.players.get(i.who) ?? w.layout.spawn, this.random)
        d[i.id * 2] = p.x
        d[i.id * 2 + 1] = p.y
      }
      worlds[id] = {seed: w.seed, d}
    }
    return {v: 1, map: this.room.map, worlds}
  }

  /**
   * 以存檔取代目前進度。資料不合理會丟出錯誤，目前進度不變；
   * skipBroken 則略過對不上的地圖（例如更新後地圖改版），回傳略過的地圖名稱。
   */
  load(save: SaveData, skipBroken = false): string[] {
    if (!this.link.isHost || this.room.phase === 'play') return []
    const worlds = new Map<string, World>()
    const skipped: string[] = []
    for (const [id, s] of Object.entries(save.worlds)) {
      const map = this.maps.find(m => m.id === id)
      if (!map) continue
      try {
        const w = World.decode(map, s.seed, s.d)
        for (const i of w.items) if (i.at === 'held') w.apply({k: 'floor', why: 'leave', i: [i.id], xy: Object.values(findSpot(w.layout, w.layout.spawn, this.random))})
        worlds.set(id, w)
      } catch (e) {
        if (!skipBroken) throw e
        skipped.push(map.name)
      }
    }
    this.worlds = worlds
    if (this.maps.some(m => m.id === save.map)) this.room.map = save.map
    this.publishRoom()
    return skipped
  }

  private updateProgress() {
    this.room.progress = Object.fromEntries([...this.worlds].map(([id, w]) => [id, Math.floor(w.progress * 100)]))
  }

  private publishRoom() {
    this.revision++
    this.updateProgress()
    this.link.send({t: 'r', r: this.room})
    this.events.onRoom?.(this.room)
  }

  private enter(world: World) {
    this.world = world
    this.revision++
    this.updateProgress()
    // 跳一號：新地圖的狀態送達前，加入者不會把後續事件套到舊地圖
    this.seq += 2
    this.waiting = []
    this.catRun = null
    this.nextCat = Infinity
    this.lastSent = ''
    for (const p of this.players.values()) this.toSpawn(p)
    this.events.onWorld(world)
  }

  /** 房主：把目前狀態傳給剛入座或漏接的人；沒指定就傳給全隊。 */
  sendSnapshot(peer?: string) {
    if (this.room.phase === 'lobby' || !this.world) return this.link.send({t: 'r', r: this.room}, peer)
    this.link.send({t: 's', r: this.room, q: this.seq, seed: this.world.seed, d: this.world.encode()}, peer)
  }

  // ---- 動作 ----

  act(a: Action) {
    if (!this.world || !this.ready) return
    if (this.link.isHost) this.handle(this.link.slot, a)
    else this.link.sendToHost({t: 'a', a})
  }

  private handle(slot: number, a: Action, peer?: string) {
    if (!this.world || this.room.phase !== 'play') return
    const r = judge(this.world, slot, this.ensure(slot), a, this.powers, this.random)
    if (typeof r !== 'string') this.commit(r)
    else if (peer) this.link.send({t: 'n', r}, peer)
    else this.events.onRefused?.(r)
  }

  private commit(o: Op) {
    this.seq++
    this.link.send({t: 'o', q: this.seq, o})
    this.apply(o)
  }

  private apply(o: Op) {
    const effect = this.world!.apply(o)
    this.revision++
    this.events.onOp(o, effect)
  }

  emote(index: number) {
    this.link.send({t: 'e', i: index})
    this.events.onEmote?.(this.link.slot, index)
  }

  // ---- 貓 ----

  private runCat(now: number) {
    const world = this.world!
    if (!world.map.cat) return
    if (this.nextCat === Infinity) this.nextCat = now + BALANCE.cat.everyMs
    if (this.catRun) {
      if (now < this.catRun.at) return
      const {shelf} = this.catRun
      this.catRun = null
      const mess = this.mess(shelf)
      if (mess) this.commit(mess)
      return
    }
    if (now < this.nextCat) return
    this.nextCat = now + BALANCE.cat.everyMs * (0.8 + this.random() * 0.4)
    if (world.progress > BALANCE.cat.stopAt) return
    // 只挑放了幾件但還沒完成的架子，已完成的不會被弄亂
    const targets = world.shelves.flatMap((s, i) => (s.filled > 1 && !world.shelfDone(i) ? [i] : []))
    if (!targets.length) return
    const shelf = targets[Math.floor(this.random() * targets.length)]
    this.catRun = {shelf, at: now + BALANCE.cat.runMs}
    this.link.send({t: 'c', s: shelf})
    this.events.onCat?.(shelf)
  }

  private mess(shelf: number): Op | null {
    const world = this.world!
    if (world.shelfDone(shelf)) return null
    const i = world.shelves[shelf].slots.filter(id => id !== null).slice(-BALANCE.cat.items)
    if (!i.length) return null
    const {x, y, w, h} = world.layout.shelves[shelf]
    const xy = i.flatMap((_, n) => {
      const p = world.spot({x: x + w * (0.3 + n * 0.4), y: y + h + 40}, this.random)
      return [p.x, p.y]
    })
    return {k: 'floor', why: 'mess', s: shelf, i, xy}
  }

  // ---- 玩家 ----

  /** 讓其他玩家的移動看起來平滑。 */
  smooth(dt: number) {
    const k = Math.min(1, dt * 12)
    for (const [slot, p] of this.players) {
      if (slot === this.link.slot) continue
      const dx = p.x - p.view.x
      const dy = p.y - p.view.y
      const far = Math.hypot(dx, dy)
      p.moving = far > 3
      // 差距太大代表剛加入或換地圖，直接就位
      p.view = far > 400 ? {x: p.x, y: p.y} : {x: p.view.x + dx * k, y: p.view.y + dy * k}
    }
  }

  onRoster(slots: readonly number[]) {
    for (const [slot, p] of [...this.players])
      if (!slots.includes(slot) && slot !== this.link.slot) {
        this.players.delete(slot)
        if (this.link.isHost && this.world) {
          const op = dropAll(this.world, slot, p, this.random)
          if (op) this.commit(op)
        }
      }
    // 名單變動代表可能有新人，重新報告一次自己的位置
    this.lastSent = ''
  }

  onDisconnected() {
    this.ready = false
    this.waiting = []
  }

  onMessage(msg: GameMsg, peer: string) {
    const slot = this.link.slotOf(peer)
    if (slot === undefined) return
    const {isHost} = this.link
    if (msg.t === 'p') {
      if (!Number.isFinite(msg.x) || !Number.isFinite(msg.y)) return
      const fresh = !this.players.has(slot)
      const p = this.ensure(slot)
      const size = this.world?.layout.size ?? {w: Infinity, h: Infinity}
      p.x = Math.min(size.w, Math.max(0, msg.x))
      p.y = Math.min(size.h, Math.max(0, msg.y))
      if (fresh) p.view = {x: p.x, y: p.y}
    } else if (msg.t === 'e') {
      if (Number.isInteger(msg.i)) this.events.onEmote?.(slot, msg.i)
    } else if (isHost) {
      if (msg.t === 'a' && msg.a) this.handle(slot, msg.a, peer)
      else if (msg.t === 'sync') this.sendSnapshot(peer)
    } else if (slot === 0) this.fromHost(msg)
  }

  private fromHost(msg: GameMsg) {
    if (msg.t === 'n') this.events.onRefused?.(msg.r)
    else if (msg.t === 'c') this.events.onCat?.(msg.s)
    else if (msg.t === 'r') {
      this.room = msg.r
      // 大廳不需要物品狀態；遊戲中則要等完整狀態
      if (msg.r.phase === 'lobby') this.ready = true
      this.events.onRoom?.(this.room)
    } else if (msg.t === 's') {
      const map = this.maps.find(m => m.id === msg.r.map)
      if (!map) return
      this.room = msg.r
      const changed = this.world?.map !== map || this.world.seed !== msg.seed
      this.world = World.decode(map, msg.seed, msg.d)
      this.seq = msg.q
      this.ready = true
      if (changed) for (const p of this.players.values()) this.toSpawn(p)
      this.lastSent = ''
      this.events.onWorld(this.world)
      this.events.onRoom?.(this.room)
      const queued = this.waiting
      this.waiting = []
      for (const b of queued) this.receive(b.q, b.o)
    } else if (msg.t === 'o') this.receive(msg.q, msg.o)
  }

  private receive(q: number, o: Op) {
    if (!this.world || !this.ready) {
      this.waiting.push({q, o})
      return
    }
    if (q <= this.seq) return
    if (q !== this.seq + 1) {
      // 漏接：先暫存，向房主要一次完整狀態；tick 會持續重試
      this.ready = false
      this.waiting.push({q, o})
      return
    }
    this.seq = q
    this.apply(o)
  }

  private requestSync(now: number) {
    if (now - this.lastSync < RESYNC_MS) return
    this.lastSync = now
    this.link.sendToHost({t: 'sync'})
  }

  private sendPosition() {
    const me = this.players.get(this.link.slot)
    if (!me) return
    const msg: GameMsg = {t: 'p', x: Math.round(me.x), y: Math.round(me.y)}
    const key = `${msg.x},${msg.y}`
    if (key === this.lastSent) return
    this.lastSent = key
    this.link.send(msg)
  }

  private toSpawn(p: PlayerState) {
    const s = this.world?.layout.spawn ?? {x: 0, y: 0}
    p.x = s.x
    p.y = s.y
    p.view = {...s}
    p.moving = false
  }

  private ensure(slot: number): PlayerState {
    let p = this.players.get(slot)
    if (!p) {
      p = {x: 0, y: 0, view: {x: 0, y: 0}, moving: false}
      this.toSpawn(p)
      this.players.set(slot, p)
    }
    return p
  }
}
