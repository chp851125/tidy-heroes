import type {MapDef} from '../../core/mapDef'
import {COMMON_ART, COMMON_DECOR} from '../common'
import type {Theme} from '../theme'
import {decor, items} from './art'

const SWEET = ['#f58fae', '#f5c04a', '#7cc48c', '#74bfe8']
const BAKED = ['#e0a75c', '#c98a52', '#8f6048']
const COCOA = ['#7d4c33', '#f6e2c6', '#f3a4b8']

const map: MapDef = {
  id: 'candy',
  name: '糖果工廠',
  blurb: '糖果、餅乾、巧克力從輸送帶上滿出來了',
  order: 3,
  cols: 3,
  wood: '#c98a64',
  cats: [
    {id: 'candy', name: '糖果', color: '#f58fb4', kinds: [{id: 'wrapped', name: '包裝糖', colors: SWEET}, {id: 'lolly', name: '棒棒糖', colors: [...SWEET.slice(0, 3), '#b598e2']}, {id: 'cane', name: '拐杖糖', colors: ['#e8606c', '#5fae72', '#74a8e0']}, {id: 'jelly', name: '軟糖', colors: ['#8fd07c', '#f7a04e', '#b598e2']}]},
    {id: 'cookie', name: '餅乾', color: '#eeb350', kinds: [{id: 'chip', name: '巧克力豆餅乾', colors: BAKED}, {id: 'ginger', name: '薑餅人', colors: ['#d2904a', '#a86c44']}, {id: 'sandwich', name: '夾心餅乾', colors: ['#f0bd66', '#6a4a44', '#f3a4b8']}, {id: 'pretzel', name: '蝴蝶餅', colors: ['#c8803e', '#7d4c33', '#f6e2c6']}]},
    {id: 'choco', name: '巧克力', color: '#cf9a74', kinds: [{id: 'bar', name: '巧克力磚', colors: ['#d8574f', '#5a94d0', '#6fae62']}, {id: 'heartc', name: '愛心巧克力', colors: COCOA}, {id: 'truffle', name: '松露巧克力', colors: COCOA}, {id: 'egg', name: '巧克力蛋', colors: ['#f5c04a', '#74bfe8', '#f58fae']}]}
  ],
  decor: {
    ...COMMON_DECOR,
    cauldron: {w: 142, h: 40, tall: 160},
    conveyor: {w: 322, h: 40, tall: 100},
    gumball: {w: 118, h: 30, tall: 178},
    lollies: {w: 206, h: 20, tall: 146},
    packing: {w: 222, h: 40, tall: 124},
    oven: {w: 146, h: 40, tall: 174},
    fountain: {w: 142, h: 40, tall: 130},
    sacks: {w: 122, h: 30, tall: 66},
    gingerhouse: {w: 170, h: 46, tall: 154},
    mixer: {w: 108, h: 26, tall: 120}
  },
  zones: [
    {
      name: '糖果大廳', floor: {kind: 'check', a: '#fde4ee', b: '#f8cfe0'}, wall: '#cdb2ec',
      rug: {x: 600, y: 520, rx: 240, ry: 100, color: '#a8e0d8'},
      shelves: [['candy', 80, 74], ['cookie', 310, 74], ['choco', 900, 74], ['candy', 494, 440]],
      decor: [['gumball', 1040, 520], ['lollies', 210, 560], ['packing', 230, 770], ['plant', 740, 180], ['gumball', 960, 780]]
    },
    {
      name: '煮糖間', floor: {kind: 'tile', a: '#e6f3f0', b: '#cce6e0'}, wall: '#f0a8c0',
      shelves: [['candy', 80, 74], ['candy', 310, 74], ['candy', 900, 74], ['choco', 850, 460]],
      decor: [['cauldron', 240, 520], ['cauldron', 480, 520], ['sacks', 160, 740], ['lamp', 720, 200], ['conveyor', 560, 770], ['mixer', 1080, 770]]
    },
    {
      name: '棒棒糖花園', floor: {kind: 'dots', a: '#d9f0d2', b: '#c0e2b8'}, wall: '#9ed0a4',
      shelves: [['candy', 120, 74], ['cookie', 350, 74], ['candy', 860, 74], ['candy', 200, 480]],
      decor: [['lollies', 700, 460], ['lollies', 960, 600], ['flowers', 560, 740], ['palm', 700, 200], ['flowers', 180, 780], ['bench', 860, 780]]
    },
    {
      name: '烤餅室', floor: {kind: 'plank', a: '#efd0a8', b: '#e2bc8c'}, wall: '#e6b48c',
      shelves: [['cookie', 120, 74], ['cookie', 860, 74], ['cookie', 100, 480], ['candy', 880, 480]],
      decor: [['oven', 470, 480], ['oven', 700, 480], ['sacks', 580, 740], ['mixer', 390, 770], ['crates', 950, 780], ['bin', 420, 190]]
    },
    {
      name: '輸送帶中心', floor: {kind: 'hex', a: '#ece4f6', b: '#dccdef'}, wall: '#b4a4e0',
      shelves: [['choco', 40, 74], ['candy', 256, 74], ['cookie', 740, 74], ['choco', 960, 74]],
      decor: [['conveyor', 330, 440], ['conveyor', 870, 440], ['conveyor', 330, 660], ['conveyor', 870, 660], ['lamp', 600, 560]]
    },
    {
      name: '巧克力池', floor: {kind: 'tile', a: '#f3e0cf', b: '#e6c8ae'}, wall: '#c99a7c',
      shelves: [['choco', 120, 74], ['choco', 860, 74], ['choco', 120, 460], ['cookie', 870, 460]],
      decor: [['fountain', 480, 480], ['fountain', 740, 480], ['fountain', 610, 700], ['plant', 420, 190], ['bench', 200, 780], ['crates', 1060, 780]]
    },
    {
      name: '薑餅村', floor: {kind: 'dots', a: '#fbeed8', b: '#f3dcb8'}, wall: '#e8c07c',
      shelves: [['cookie', 80, 74], ['cookie', 900, 74], ['cookie', 494, 520], ['choco', 860, 480]],
      decor: [['gingerhouse', 230, 440], ['gingerhouse', 230, 690], ['lollies', 1000, 780], ['flowers', 480, 780], ['palm', 390, 200], ['lamp', 780, 220]]
    },
    {
      name: '包裝間', floor: {kind: 'check', a: '#dff0f4', b: '#c6e2ea'}, wall: '#8ec8d4',
      shelves: [['cookie', 40, 74], ['choco', 256, 74], ['candy', 740, 74], ['candy', 494, 420]],
      decor: [['packing', 220, 460], ['packing', 980, 460], ['packing', 220, 700], ['crates', 960, 740], ['sacks', 610, 740], ['bin', 1100, 200]]
    },
    {
      name: '出貨倉庫', floor: {kind: 'plank', a: '#e4cbb4', b: '#d4b498'}, wall: '#caa48c',
      shelves: [['choco', 120, 74], ['cookie', 860, 74], ['choco', 160, 440], ['cookie', 820, 440]],
      decor: [['conveyor', 600, 760], ['crates', 600, 440], ['crates', 150, 760], ['gumball', 1060, 790], ['sacks', 420, 190]]
    }
  ]
}

export const theme: Theme = {map, items, decor: {...COMMON_ART, ...decor}}
