import type {MapDef} from '../src/core/mapDef'

const kind = (id: string) => ({id, name: id, colors: ['#ff0000', '#00ff00']})
const floor = {kind: 'check' as const, a: '#ffffff', b: '#eeeeee'}

/** 測試用小地圖：兩區、兩類。 */
export const TINY: MapDef = {
  id: 'tiny',
  name: '測試店',
  blurb: '',
  order: 0,
  cols: 2,
  wood: '#aa8866',
  cats: [
    {id: 'a', name: '甲', color: '#ff0000', kinds: [kind('a1'), kind('a2')]},
    {id: 'b', name: '乙', color: '#0000ff', kinds: [kind('b1')]}
  ],
  decor: {box: {w: 80, h: 40, tall: 90}},
  zones: [
    {name: '左', floor, wall: '#cccccc', shelves: [['a', 80, 74], ['b', 800, 74]], decor: [['box', 600, 500]]},
    {name: '右', floor, wall: '#cccccc', shelves: [['a', 80, 74]], decor: []}
  ]
}
export const TINY2: MapDef = {...TINY, id: 'tiny2', name: '測試二店', order: 1}
