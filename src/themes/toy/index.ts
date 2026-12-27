import type {MapDef} from '../../core/mapDef'
import {COMMON_ART, COMMON_DECOR} from '../common'
import type {Theme} from '../theme'
import {decor, items} from './art'

const PASTEL = ['#f58fae', '#f0b95e', '#8fb8ea', '#b79be0']
const BRIGHT = ['#ea6a60', '#4f9fe0', '#f5bd3a', '#62b978']

const map: MapDef = {
  id: 'toy',
  name: '玩具百貨',
  blurb: '娃娃、積木、扭蛋和球滾得到處都是',
  order: 1,
  cols: 4,
  wood: '#dba468',
  cats: [
    {id: 'doll', name: '娃娃', color: '#f58fae', kinds: [{id: 'bear', name: '小熊', colors: ['#c9925f', '#f58fae', '#f2dcc0', '#8fb8ea']}, {id: 'bunny', name: '兔兔', colors: ['#f7eef0', '#ffb7cb', '#b9a0e4', '#a8d8b0']}, {id: 'kitty', name: '貓咪', colors: ['#f0a862', '#8d8aa0', '#f4e6d4', '#7fc4d8']}, {id: 'doll', name: '洋娃娃', colors: PASTEL}]},
    {id: 'block', name: '積木', color: '#5aa6e0', kinds: [{id: 'brick', name: '凸點磚', colors: BRIGHT}, {id: 'arch', name: '拱門積木', colors: BRIGHT}, {id: 'wedge', name: '三角積木', colors: BRIGHT}, {id: 'pillar', name: '圓柱積木', colors: BRIGHT}]},
    {id: 'gacha', name: '扭蛋', color: '#f5bd3a', kinds: ['star', 'heart', 'duck', 'car'].map((k, i) => ({id: `cap${k}`, name: ['星星', '愛心', '小鴨', '小車'][i] + '扭蛋', colors: ['#f5bd3a', '#f0788f', '#63b8a0', '#8a86d8']}))},
    {id: 'ball', name: '球', color: '#62b978', kinds: [{id: 'beach', name: '沙灘球', colors: BRIGHT}, {id: 'soccer', name: '足球', colors: ['#4a4a62', '#3f9a68', '#d8605c']}, {id: 'tennis', name: '網球', colors: ['#bfdc4a', '#f59ab0']}, {id: 'hoop', name: '籃球', colors: ['#e88a45', '#7f9fdc']}]}
  ],
  decor: {
    ...COMMON_DECOR,
    teddy: {w: 112, h: 44, tall: 150},
    machine: {w: 128, h: 30, tall: 120},
    ballpit: {w: 292, h: 104, tall: 124},
    train: {w: 168, h: 26, tall: 68},
    track: {w: 320, h: 150, tall: 150, flat: true},
    castle: {w: 170, h: 40, tall: 166},
    rocking: {w: 110, h: 24, tall: 100},
    tent: {w: 172, h: 46, tall: 176},
    rocket: {w: 78, h: 30, tall: 152},
    balloons: {w: 34, h: 18, tall: 158},
    blocks: {w: 130, h: 34, tall: 96},
    counter: {w: 232, h: 40, tall: 110}
  },
  zones: [
    {
      name: '娃娃屋', floor: {kind: 'check', a: '#fbe9c4', b: '#f4d8a4'}, wall: '#8fcbe8',
      rug: {x: 600, y: 520, rx: 250, ry: 105, color: '#f6a5ba'},
      shelves: [['doll', 80, 74], ['doll', 310, 74], ['block', 900, 74], ['gacha', 494, 440]],
      decor: [['teddy', 1040, 470], ['machine', 150, 420], ['track', 250, 760], ['train', 240, 700], ['plant', 740, 180], ['balloons', 1110, 760]]
    },
    {
      name: '積木城', floor: {kind: 'tile', a: '#dcebf2', b: '#c2dcea'}, wall: '#f5cf8a',
      shelves: [['block', 80, 74], ['block', 310, 74], ['ball', 900, 74], ['doll', 170, 430], ['block', 820, 430]],
      decor: [['castle', 600, 460], ['plant', 740, 180], ['blocks', 330, 780], ['bench', 900, 770], ['lamp', 1130, 700]]
    },
    {
      name: '扭蛋街', floor: {kind: 'dots', a: '#f3dcef', b: '#e6c3e2'}, wall: '#b9a6e2',
      rug: {x: 600, y: 540, rx: 230, ry: 100, color: '#9fd8cf'},
      shelves: [['gacha', 100, 74], ['gacha', 494, 74], ['gacha', 880, 74], ['block', 494, 450]],
      decor: [['machine', 220, 440], ['machine', 220, 640], ['machine', 990, 440], ['machine', 990, 640], ['balloons', 780, 190], ['flowers', 380, 200]]
    },
    {
      name: '球池樂園', floor: {kind: 'plank', a: '#eecf9e', b: '#e2bd86'}, wall: '#f3b6a4',
      shelves: [['ball', 120, 74], ['ball', 870, 74], ['doll', 170, 400], ['ball', 820, 400]],
      decor: [['ballpit', 600, 700], ['rocket', 600, 210], ['palm', 1140, 640], ['bench', 170, 780]]
    },
    {
      name: '服務大廳', floor: {kind: 'hex', a: '#fbe3cf', b: '#f5d0b4'}, wall: '#9fd4c4',
      rug: {x: 600, y: 420, rx: 250, ry: 90, color: '#f5c26b'},
      shelves: [['doll', 40, 74], ['gacha', 256, 74], ['ball', 740, 74], ['doll', 960, 74], ['block', 200, 520]],
      decor: [['counter', 870, 560], ['palm', 90, 420], ['bench', 640, 760], ['flowers', 1090, 780], ['bin', 1130, 420]]
    },
    {
      name: '絨毛森林', floor: {kind: 'dots', a: '#d5ebc8', b: '#bfdeb0'}, wall: '#8fc79a',
      shelves: [['doll', 120, 74], ['doll', 860, 74], ['gacha', 190, 480], ['ball', 800, 480]],
      decor: [['tent', 600, 520], ['teddy', 600, 770], ['palm', 420, 200], ['palm', 1120, 400], ['flowers', 140, 780], ['plant', 1100, 790]]
    },
    {
      name: '太空站', floor: {kind: 'tile', a: '#cfd6f0', b: '#b4bfe6'}, wall: '#7f8fd0',
      shelves: [['block', 40, 74], ['gacha', 256, 74], ['ball', 740, 74], ['block', 960, 74], ['gacha', 494, 480]],
      decor: [['rocket', 260, 480], ['rocket', 960, 480], ['blocks', 200, 770], ['lamp', 400, 640], ['lamp', 800, 640], ['bench', 1000, 770]]
    },
    {
      name: '進貨倉庫', floor: {kind: 'plank', a: '#e3c8a8', b: '#d3b28c'}, wall: '#d8b48c',
      shelves: [['ball', 140, 74], ['ball', 860, 74], ['block', 120, 420], ['gacha', 494, 560], ['doll', 850, 420]],
      decor: [['crates', 600, 420], ['crates', 90, 760], ['rocking', 350, 740], ['crates', 860, 760], ['bin', 1120, 700], ['plant', 430, 190]]
    }
  ]
}

export const theme: Theme = {map, items, decor: {...COMMON_ART, ...decor}}
