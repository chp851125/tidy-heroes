import Phaser from 'phaser'
import {AutoSave, clearSave, loadSave} from './game/autosave'
import {Coop} from './game/coop'
import {sound} from './audio/sound'
import {newlyUnlocked} from './core/abilities'
import type {Effect, Op, World} from './core/world'
import type {GameMsg} from './game/messages'
import {startTicker} from './game/ticker'
import {createRoomId} from './net/roomCode'
import {CLOSE_TEXT, Session} from './net/session'
import {connectTrystero} from './net/trysteroTransport'
import {EMOTES} from './render/emoteArt'
import {paintPreview} from './render/preview'
import {WorldScene, type SceneData} from './render/worldScene'
import {themeOf, THEMES} from './themes'
import {h} from './ui/dom'
import {helpOnce, openHelp} from './ui/help'
import {Hud} from './ui/hud'
import {Lobby} from './ui/lobby'
import {Menu} from './ui/menu'
import {openExport, openImport} from './ui/saveDialog'
import {activeRoom, clientId, lastHostRoom, saveActiveRoom, saveHostRoom, type ActiveRoom} from './ui/storage'
import './ui/style.css'

const dpr = () => Math.min(2, Math.max(1, window.devicePixelRatio || 1))
const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  backgroundColor: '#f0d9b4',
  scale: {mode: Phaser.Scale.NONE, width: innerWidth * dpr(), height: innerHeight * dpr(), zoom: 1 / dpr()},
  disableContextMenu: true
})
const scene = new WorldScene()
game.scene.add('world', scene)
window.addEventListener('resize', () => {
  game.scale.setZoom(1 / dpr())
  game.scale.resize(innerWidth * dpr(), innerHeight * dpr())
})

let session: Session | null = null
let coop: Coop | null = null

const menu = new Menu({
  onCreate: (password, name) => {
    // 使用者要求：開新房間就從頭開始，不保留舊進度
    clearSave()
    const roomId = createRoomId()
    saveHostRoom({roomId, password, cid: crypto.randomUUID(), since: Date.now()})
    enterRoom({isHost: true, roomId, password, name})
  },
  onJoin: (roomId, password, name) => enterRoom({isHost: false, roomId, password, name}),
  onReturn: name => {
    const last = lastHostRoom()
    if (last) enterRoom({isHost: true, roomId: last.roomId, password: last.password, name: name || '房主'})
  },
  onCancel: () => session?.leave()
})
const lobby = new Lobby({
  onChoose: map => coop?.chooseMap(map),
  onStart: () => coop?.start(),
  onReset: map => coop?.resetMap(map),
  onLeave: () => session?.leave()
})
lobby.addExtra(
  h('button', {type: 'button', class: 'small', onClick: () => coop && void openExport(coop.toSave())}, '匯出存檔碼'),
  h('button', {type: 'button', class: 'small', onClick: () => openImport(save => void coop?.load(save))}, '匯入存檔碼')
)
const hud = new Hud({
  onLobby: () => coop?.backToLobby(),
  onLeave: () => session?.leave(),
  onEmote: i => coop?.emote(i),
  onHelp: openHelp,
  onMute: () => sound.toggle()
})
window.addEventListener('pointerdown', () => sound.unlock())
window.addEventListener('keydown', e => {
  sound.unlock()
  if (e.repeat || e.ctrlKey || e.altKey || e.metaKey || hud.root.hidden || document.querySelector('dialog[open]')) return
  if (e.code === 'KeyM') hud.showMuted(sound.toggle())
  else if (e.code === 'KeyH') openHelp()
  else if (/^(Digit|Numpad)[1-6]$/.test(e.code)) coop?.emote(Number(e.code.slice(-1)) - 1)
})
const backdrop = h('canvas', {id: 'backdrop', width: 1600, height: 900, 'aria-hidden': 'true'})
const front = h('div', {id: 'front'}, backdrop, menu.root, lobby.root)
document.body.append(hud.root, front, hud.toasts)
requestAnimationFrame(() => paintPreview(backdrop.getContext('2d')!, THEMES[0], {x: 0, y: 0, w: 1440, h: 810}, 1600 / 1440, [[0, 180, 330], [1, 1010, 640], [2, 320, 620], [3, 1290, 360], [4, 90, 600], [5, 1180, 610]], 0.5))

/** 隊友的聲音小一點 */
function opSound(op: Op, volume: number) {
  if (op.k !== 'floor') sound.play(op.k, volume)
  else sound.play(op.why === 'bounce' ? 'bounce' : 'drop', volume)
}

function enterRoom(room: ActiveRoom, refreshed = false) {
  if (session) return
  const {isHost, roomId, password, name} = room
  let strangerAt = 0
  const last = lastHostRoom()
  menu.setBusy(isHost ? '正在開房…' : '正在尋找房間，通常需要幾秒鐘…')
  const s: Session = new Session(
    {isHost, config: {roomId, password}, name, cid: isHost && last ? last.cid : clientId(), since: last?.since},
    connectTrystero,
    {
      onState: (state, reason) => {
        if (state === 'playing') {
          saveActiveRoom(room)
          hud.setBanner('')
        } else if (state === 'reconnecting') {
          c.onDisconnected()
          hud.setBanner('和房主的連線中斷，正在等房主回來…')
        } else if (state === 'closed') exit(reason ? CLOSE_TEXT[reason] : '', reason !== 'moved')
      },
      onRoster: players => {
        hud.setRoster(players, s.slot)
        lobby.setRoster(players, s.slot)
        c.onRoster(players.map(p => p.slot))
      },
      onMessage: (msg, peer) => c.onMessage(msg as GameMsg, peer),
      onStranger: () => {
        const now = Date.now()
        if (now - strangerAt < 15_000) return
        strangerAt = now
        hud.toast('有人想加入，但密碼不對。請再跟朋友確認一次密碼', 8000)
      },
      onSeated: (slot, peer) => {
        c.sendSnapshot(peer)
        hud.toast(`${s.nameOf(slot)}來幫忙了`)
        sound.play('join')
      }
    }
  )
  session = s
  const c: Coop = new Coop(s, THEMES.map(t => t.map), {
    onWorld: world => {
      const theme = themeOf(world.map.id)!
      hud.setWorld(theme, world)
      // 同一張地圖的重新同步不必整個重開
      if (game.scene.isActive('world') && scene.shows(world)) return scene.resync(world)
      game.scene.stop('world')
      game.scene.start('world', {coop: c, hud, theme, dpr: dpr(), nameOf: slot => s.nameOf(slot)} satisfies SceneData)
    },
    onOp: (op, effect) => {
      hud.updateProgress(c.world!)
      if (game.scene.isActive('world')) scene.playOp(op, effect)
      announce(c.world!, effect)
      opSound(op, op.p === s.slot ? 1 : 0.35)
    },
    onCat: shelf => {
      const {layout, map} = c.world!
      const s = layout.shelves[shelf]
      sound.play('meow')
      hud.toast(`貓咪盯上${map.zones[s.zone].name}的${map.cats[s.cat].name}架了！`)
      if (game.scene.isActive('world')) scene.raid(shelf)
    },
    onRefused: r => {
      hud.refused(r)
      sound.play('no')
    },
    onEmote: (slot, i) => {
      if (!EMOTES[i] || !game.scene.isActive('world')) return
      scene.emote(slot, i)
      sound.play('emote', slot === s.slot ? 1 : 0.6)
    },
    onRoom: showRoom
  })
  coop = c
  let autosave: AutoSave | null = null
  /** 整理完一排、一區或整張地圖時的回饋 */
  function announce(world: World, effect: Effect) {
    const {map, layout} = world
    if (effect.complete) sound.play('complete')
    else if (effect.zonesDone.length) sound.play('zone')
    else if (effect.shelvesDone.length) sound.play('shelf')
    for (const a of newlyUnlocked(world, effect.shelvesDone.length, effect.zonesDone.length)) {
      hud.unlocked(a)
      setTimeout(() => sound.play('unlock'), 700)
    }
    if (effect.complete) hud.celebrate(map.name)
    else if (effect.zonesDone.length) for (const z of effect.zonesDone) hud.toast(`${map.zones[z].name}整區整理好了！`)
    else for (const n of effect.shelvesDone) hud.toast(`${map.cats[layout.shelves[n].cat].name}架放滿一排了`, 2400)
  }
  const stopTicker = startTicker(50, () => c.tick(performance.now()))
  // 只在本機開發時提供，方便自動化測試直接操作遊戲狀態
  if (import.meta.env.DEV) Object.assign(window, {tidy: {coop: c, session: s, scene, game}})

  function showRoom() {
    const playing = c.room.phase === 'play'
    menu.hide()
    lobby.open(roomId, password, isHost)
    lobby.setRoom(c.room)
    lobby.setRoster(s.roster, s.slot)
    hud.setRoom(roomId, isHost)
    hud.setRoster(s.roster, s.slot)
    front.hidden = playing
    hud.root.hidden = !playing
    if (!playing) game.scene.stop('world')
    else helpOnce()
  }
  const exit = (message: string, keep: boolean) => {
    stopTicker()
    // 由另一個分頁接手時，不能用這邊的舊進度蓋過去
    if (keep) autosave?.save()
    autosave?.stop()
    saveActiveRoom(null)
    session = null
    coop = null
    game.scene.stop('world')
    hud.setBanner('')
    hud.root.hidden = true
    lobby.hide()
    front.hidden = false
    menu.show(message)
  }
  if (isHost) {
    saveActiveRoom(room)
    const stored = loadSave(roomId)
    if (stored) {
      const skipped = c.load(stored.save, true)
      if (skipped.length) hud.toast(`遊戲更新後地圖不同了，${skipped.join('、')}要從頭整理`, 8000)
    }
    autosave = new AutoSave(roomId, c)
    // 遊戲中重新整理就直接回到地圖裡
    if (stored?.playing && refreshed) c.start()
    else showRoom()
  }
}

// 重新整理網頁時只斷線、不關房，回來後自動接上
window.addEventListener('pagehide', () => session?.suspend())
const resume = activeRoom()
if (resume) game.events.once('ready', () => enterRoom(resume, true))
