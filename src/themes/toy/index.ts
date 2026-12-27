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
  cols: 2,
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
    counter: {w: 232, h: 40, tall: 110}
  },
  zones: [
    {
      name: '娃娃屋', floor: {kind: 'check', a: '#fbe9c4', b: '#f4d8a4'}, wall: '#8fcbe8',
      rug: {x: 600, y: 520, rx: 250, ry: 105, color: '#f6a5ba'},
      shelves: [['doll', 80, 74], ['doll', 310, 74], ['block', 900, 74], ['gacha', 494, 440]],
      decor: [['teddy', 1040, 470], ['machine', 150, 420], ['track', 250, 760], ['train', 240, 700], ['plant', 740, 180], ['balloons', 1120, 760]]
    },
    {
      name: '球池樂園', floor: {kind: 'plank', a: '#eecf9e', b: '#e2bd86'}, wall: '#f3b6a4',
      shelves: [['ball', 120, 74], ['ball', 870, 74], ['doll', 230, 420], ['block', 760, 420]],
      decor: [['ballpit', 600, 760], ['rocket', 600, 200], ['plant', 1140, 560], ['bench', 150, 780]]
    }
  ]
}

export const theme: Theme = {map, items, decor: {...COMMON_ART, ...decor}}
