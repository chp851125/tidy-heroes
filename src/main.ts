import Phaser from 'phaser'
import {Coop, type Link} from './game/coop'
import {startTicker} from './game/ticker'
import {WorldScene, type SceneData} from './render/worldScene'
import {themeOf, THEMES} from './themes'
import {Hud} from './ui/hud'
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

const hud = new Hud()
document.body.append(hud.root)

const solo: Link = {isHost: true, slot: 0, send: () => {}, sendToHost: () => {}, slotOf: () => 0}
const coop = new Coop(solo, THEMES.map(t => t.map), {
  onWorld: world => {
    const theme = themeOf(world.map.id)!
    hud.setTheme(theme)
    hud.root.hidden = false
    game.scene.start('world', {coop, hud, theme, dpr: dpr(), nameOf: () => ''} satisfies SceneData)
  },
  onOp: (op, effect) => {
    if (game.scene.isActive('world')) scene.playOp(op, effect)
  },
  onRefused: r => hud.refused(r)
})
// 只在本機開發時提供，方便自動化測試直接操作遊戲狀態
if (import.meta.env.DEV) Object.assign(window, {tidy: {coop, scene, game}})
game.events.once('ready', () => coop.start())
startTicker(50, () => coop.tick(performance.now()))
