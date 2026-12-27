import type {MapDef} from '../../core/mapDef'
import {COMMON_ART, COMMON_DECOR} from '../common'
import type {Theme} from '../theme'
import {decor, items} from './art'

const FRESH = ['#f39a52', '#e8685e', '#6fb75c', '#8f7fd0']
const COOL = ['#6fc3ea', '#f0a0b8', '#9bd08a', '#f5c25a']
const LABEL = ['#e2665a', '#4f9fce', '#5fae72', '#eeb048']

const map: MapDef = {
  id: 'market',
  name: '喵喵超市',
  blurb: '零食、飲料、罐頭和水果，還要提防愛搗蛋的貓',
  order: 2,
  cols: 4,
  wood: '#cd9560',
  cats: [
    {id: 'snack', name: '零食', color: '#f39a52', kinds: [{id: 'chips', name: '洋芋片', colors: FRESH}, {id: 'popcorn', name: '爆米花', colors: ['#e8685e', '#5aa6e0', '#f0b448']}, {id: 'sticks', name: '巧克力棒', colors: ['#d8574f', '#6fb75c', '#f0a0b8']}, {id: 'jerky', name: '肉乾', colors: ['#c9684a', '#8a6fa8', '#d8a048']}]},
    {id: 'drink', name: '飲料', color: '#69b4dc', kinds: [{id: 'soda', name: '汽水', colors: COOL}, {id: 'milk', name: '牛奶', colors: ['#69b4dc', '#f0a0b8', '#a8784f', '#8fcf8a']}, {id: 'boba', name: '珍珠奶茶', colors: ['#d8a878', '#b59be0', '#a8cc7c']}, {id: 'thermos', name: '瓶裝茶', colors: ['#6faa62', '#e0a04a', '#c96a5a']}]},
    {id: 'can', name: '罐頭', color: '#de675c', kinds: [{id: 'tomato', name: '番茄罐頭', colors: ['#f2dfb8', '#8fc48a', '#f0b4a8']}, {id: 'fish', name: '魚罐頭', colors: LABEL}, {id: 'corn', name: '玉米罐頭', colors: ['#6fb7dc', '#e2665a', '#8a78c0']}, {id: 'soup', name: '濃湯罐頭', colors: LABEL}]},
    {id: 'fruit', name: '水果', color: '#7cbf62', kinds: [{id: 'apple', name: '蘋果', colors: ['#ea6a60', '#9bd05a', '#f5c94e']}, {id: 'melon', name: '西瓜', colors: ['#f2706e', '#f8cf56']}, {id: 'banana', name: '香蕉', colors: ['#f7d154', '#b5d25a']}, {id: 'berry', name: '葡萄', colors: ['#9a7ad0', '#a8cf72', '#c8587c']}]}
  ],
  decor: {
    ...COMMON_DECOR,
    checkout: {w: 220, h: 40, tall: 110},
    fridge: {w: 172, h: 34, tall: 152},
    stall: {w: 194, h: 36, tall: 166},
    cart: {w: 112, h: 20, tall: 92},
    catbed: {w: 98, h: 24, tall: 40},
    napcat: {w: 98, h: 24, tall: 50},
    cattree: {w: 104, h: 24, tall: 160},
    baskets: {w: 78, h: 24, tall: 86},
    freezer: {w: 174, h: 38, tall: 78},
    sale: {w: 70, h: 14, tall: 102}
  },
  cat: {zone: 5, x: 600, y: 560},
  zones: [
    {
      name: '入口結帳區', floor: {kind: 'tile', a: '#eef4ec', b: '#dbe8dc'}, wall: '#a5d5ab',
      shelves: [['snack', 80, 74], ['drink', 310, 74], ['can', 900, 74], ['snack', 850, 430]],
      decor: [['checkout', 250, 480], ['checkout', 250, 690], ['cart', 610, 330], ['sale', 700, 190], ['baskets', 560, 700], ['plant', 1130, 780]]
    },
    {
      name: '零食走道', floor: {kind: 'check', a: '#fdeccb', b: '#f8dcae'}, wall: '#f3b98a',
      shelves: [['snack', 80, 74], ['snack', 310, 74], ['snack', 900, 74], ['fruit', 200, 440], ['snack', 790, 440]],
      decor: [['sale', 610, 210], ['cart', 600, 480], ['crates', 600, 780], ['bench', 180, 770], ['sale', 1110, 770]]
    },
    {
      name: '冰櫃區', floor: {kind: 'hex', a: '#dff0f6', b: '#c8e3ee'}, wall: '#8fc6e2',
      shelves: [['drink', 80, 74], ['drink', 880, 74], ['drink', 494, 420], ['can', 140, 560]],
      decor: [['fridge', 420, 230], ['fridge', 760, 230], ['fridge', 200, 410], ['freezer', 960, 440], ['freezer', 960, 640], ['baskets', 600, 740]]
    },
    {
      name: '罐頭倉庫', floor: {kind: 'plank', a: '#e6cba6', b: '#d8b98e'}, wall: '#dba886',
      shelves: [['can', 120, 74], ['can', 350, 74], ['can', 860, 74], ['drink', 180, 420], ['can', 800, 420]],
      decor: [['crates', 600, 420], ['crates', 640, 750], ['crates', 150, 760], ['lamp', 700, 200], ['cart', 1060, 760]]
    },
    {
      name: '鮮果市集', floor: {kind: 'plank', a: '#efd6a8', b: '#e4c48e'}, wall: '#a8d08c',
      shelves: [['fruit', 40, 74], ['fruit', 256, 74], ['fruit', 740, 74], ['snack', 960, 74], ['fruit', 494, 540]],
      decor: [['stall', 240, 480], ['stall', 960, 480], ['flowers', 240, 740], ['sale', 1100, 740], ['crates', 880, 760]]
    },
    {
      name: '貓咪休息區', floor: {kind: 'dots', a: '#fbe4dc', b: '#f3cdc4'}, wall: '#e8a8ac',
      rug: {x: 600, y: 545, rx: 200, ry: 90, color: '#f0b48e'},
      shelves: [['can', 120, 74], ['fruit', 860, 74], ['drink', 100, 480], ['can', 880, 480]],
      decor: [['cattree', 390, 420], ['cattree', 810, 420], ['napcat', 440, 740], ['catbed', 600, 575], ['bench', 780, 770], ['palm', 420, 200]]
    },
    {
      name: '飲料長廊', floor: {kind: 'tile', a: '#e4ecf8', b: '#cddcf0'}, wall: '#a3b5e4',
      shelves: [['drink', 40, 74], ['can', 256, 74], ['drink', 740, 74], ['fruit', 960, 74], ['drink', 494, 470]],
      decor: [['fridge', 220, 480], ['fridge', 980, 480], ['freezer', 220, 720], ['lamp', 400, 660], ['lamp', 800, 660], ['plant', 1000, 760]]
    },
    {
      name: '出口廣場', floor: {kind: 'check', a: '#f8e6d4', b: '#efd2b6'}, wall: '#e0b48c',
      shelves: [['fruit', 120, 74], ['snack', 860, 74], ['snack', 160, 440], ['fruit', 820, 440]],
      decor: [['checkout', 600, 520], ['baskets', 600, 740], ['flowers', 300, 780], ['bin', 1130, 380], ['bench', 1000, 780], ['palm', 430, 200]]
    }
  ]
}

export const theme: Theme = {map, items, decor: {...COMMON_ART, ...decor}}
