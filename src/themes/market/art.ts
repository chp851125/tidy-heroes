import type {Pen} from '../../render/pen'
import {dark, light} from '../../render/pen'
import {drawCat} from '../../render/catArt'
import type {Theme} from '../theme'

const F = {flat: true}

/** 罐頭：上下圓蓋加標籤 */
const can = (w: number, h: number, label: (p: Pen, f: string) => void) => (p: Pen, f: string) => {
  p.d(`M${-w} ${-h}V${h - 3}A${w} 5 0 0 0 ${w} ${h - 3}V${-h}Z`, '#cfd6e0', {box: [-w, -h, w * 2, h * 2]})
  p.d(`M${-w} ${-h + 6}V${h - 6}A${w} 5 0 0 0 ${w} ${h - 6}V${-h + 6}A${w} 5 0 0 1 ${-w} ${-h + 6}Z`, f, {box: [-w, -h, w * 2, h * 2], line: 1})
  label(p, f)
  p.el(0, -h, w, 4.8, '#e6ebf2')
  p.el(0, -h, w * 0.68, 3, '#c3ccd8', {line: 0.7})
  p.ln(`M${-w + 4} ${-h + 10}V${h - 9}`, 'rgba(255,255,255,.55)', 2)
}

export const items: Theme['items'] = {
  chips(p, f) {
    p.d('M-15 -19L-11 -16L-6 -19L0 -16L6 -19L11 -16L15 -19L13 0L15 19L11 16L6 19L0 16L-6 19L-11 16L-15 19L-13 0Z', f)
    p.el(0, 1, 9.5, 9.5, '#fff0c8', F)
    p.el(-2, 0, 5.4, 3.8, '#f5bf4c', {rot: -0.4, line: 0.8})
    p.el(3, 4, 4.4, 3.2, '#eeaa33', {rot: 0.4, line: 0.8})
    p.ln('M-10 -12L-9 12', 'rgba(255,255,255,.5)', 2)
  },
  popcorn(p, f) {
    for (const [x, y] of [[-9, -9], [0, -14], [9, -9], [-4, -7], [5, -6]] as const) p.el(x, y, 6.6, 6, '#fff3cc', {line: 1.1})
    p.d('M-15 -6H15L11 19H-11Z', f, {box: [-15, -6, 30, 25]})
    p.d('M-6 -5H-1L-1 18H-4.500Z M6 -5H11L8 18H4.500Z', 'rgba(255,250,240,.85)', F)
  },
  sticks(p, f) {
    for (const x of [-8, -2.5, 3, 8.5]) {
      p.rr(x - 2.2, -21, 4.4, 20, 2, '#e0a55c', {line: 1})
      p.rr(x - 2.2, -21, 4.4, 9, 2, '#8a5638', {line: 0.8})
    }
    p.rr(-14, -9, 28, 28, 3, f)
    p.rr(-9, -1, 18, 9, 4, '#fff3cf', F)
    p.ln('M-5 3.500h10', dark(f, 0.3), 2)
  },
  jerky(p, f) {
    p.rr(-16, -13, 32, 28, 4, f)
    p.rr(-16, -18, 32, 8, 2, light(f, 0.3), {line: 1})
    p.el(0, -14, 3, 1.8, '#fffaf0', F)
    p.d('M-10 -3H9L11 9H-8Z', '#fff4dc', F)
    p.d('M-6 0q5 -3 12 1l1 5q-7 -2 -12 1Z', '#b8583f', {line: 0.8})
  },
  soda(p, f) {
    p.rr(-5, -22, 10, 7, 2, dark(f, 0.25))
    p.d('M-5 -16H5C5 -10 11 -9 11 -3V16Q11 20 7 20H-7Q-11 20 -11 16V-3C-11 -9 -5 -10 -5 -16Z', f)
    p.rr(-11, 0, 22, 11, 0, '#fffaf2', F)
    p.el(0, 5.5, 3.5, 3.5, dark(f, 0.15), F)
    p.ln('M-7 -3V-1M-7 13V16', 'rgba(255,255,255,.7)', 2.4)
  },
  milk(p, f) {
    p.d('M-12 -8L-8 -19H8L12 -8Z', light(f, 0.45), {box: [-12, -19, 24, 11]})
    p.rr(-8, -22, 16, 5, 1, f)
    p.rr(-12, -8, 24, 28, 2, '#fbfdff')
    p.d('M-11.400 8Q-6 3 0 8T11.400 8V19.400H-11.400Z', f, F)
    p.face(0, -1, 4, 0.8)
  },
  boba(p, f) {
    p.ln('M3 -8L8 -23', dark(f, 0.4), 3.6)
    p.d('M-13 -9H13L9 20H-9Z', '#f6ecdf', {box: [-13, -9, 26, 29]})
    p.d('M-12 -1H12L9.300 18.500H-9.300Z', f, F)
    for (const [x, y] of [[-5, 15], [0, 15.5], [5, 15], [-2.5, 11], [3, 11]] as const) p.el(x, y, 2, 2, '#4a3040', F)
    p.rr(-15, -13, 30, 6, 3, '#eef6fb')
  },
  thermos(p, f) {
    p.rr(-9, -20, 18, 11, [5, 5, 1, 1], light(f, 0.55))
    p.rr(-11, -9, 22, 29, 4, f)
    p.rr(-11, -9, 22, 5, 1, dark(f, 0.2), {line: 0.8})
    p.el(1, 7, 6, 6, 'rgba(255,255,255,.8)', F)
    p.d('M1 2.500C5 7 4 11 1 11C-2 11 -3 7 1 2.500Z', f, {line: 0.7})
  },
  tomato: can(13, 18, p => {
    p.el(0, 4, 7, 6, '#ff7a63', {line: 0.9})
    p.d('M-4 -1L0 1L4 -1L1 3H-1Z', '#5aa845', F)
  }),
  fish: can(19, 10, (p, f) => {
    p.el(-2, 3, 8, 4, '#fffaf2', {line: 0.9})
    p.d('M5 3L12 -1V7Z', '#fffaf2', {line: 0.9})
    p.el(-6, 2, 1, 1, dark(f, 0.6), F)
  }),
  corn: can(13, 15, p => {
    p.el(0, 2, 4.6, 7.5, '#ffd84a', {line: 0.9})
    p.d('M-6 1Q-6 9 0 11Q6 9 6 1Q2 4 0 9Q-2 4 -6 1Z', '#5aa845', {line: 0.7})
  }),
  soup: can(16, 13, p => {
    p.d('M-9 2H9Q8 9 0 9Q-8 9 -9 2Z', '#fffaf2', {line: 0.9})
    p.ln('M-4 -1q-2 -2 0 -4M1 -1q-2 -2 0 -4M6 -1q-2 -2 0 -4', '#fffaf2', 1.6)
  }),
  apple(p, f) {
    p.d('M0 -9C-6 -15 -18 -11 -17 2C-16 14 -7 20 0 16C7 20 16 14 17 2C18 -11 6 -15 0 -9Z', f)
    p.ln('M0 -9Q0 -16 3 -19', '#7a5230', 3)
    p.d('M3 -15Q10 -23 15 -17Q9 -11 3 -15Z', '#5fae52', {line: 1})
    p.el(-9, -3, 2.6, 5, 'rgba(255,255,255,.65)', {flat: true, rot: 0.4})
  },
  melon(p, f) {
    p.d('M-21 -8A21 21 0 0 0 21 -8Z', '#4aa556', {box: [-21, -8, 42, 22]})
    p.d('M-18.500 -8A18.500 18.500 0 0 0 18.500 -8Z', '#f3f5d2', F)
    p.d('M-16 -8A16 16 0 0 0 16 -8Z', f, F)
    for (const [x, y] of [[-8, -3], [0, 1], [8, -3]] as const) p.el(x, y, 1.5, 2.3, '#4a2a30', F)
  },
  banana(p, f) {
    p.d('M-17 -9C-13 8 2 15 18 8C20 7 20 11 18 13C4 22 -17 14 -21 -7Z', f)
    p.d('M-15 -13C-8 2 4 8 18 3C20 3 20 7 18 8C2 15 -13 8 -18 -10Z', light(f, 0.25))
    p.d('M-21 -8L-19 -17L-14 -17L-14 -11Z', '#8a6a3a', {line: 1})
  },
  berry(p, f) {
    for (const [x, y] of [[-10, -4], [0, -5], [10, -4], [-5, 4], [5, 4], [0, 12]] as const) {
      p.el(x, y, 6.6, 6.6, f, {line: 1.1})
      p.el(x - 2, y - 2, 1.5, 1.5, 'rgba(255,255,255,.7)', F)
    }
    p.ln('M0 -11L2 -21', '#7a5230', 2.6)
    p.d('M1 -14Q-12 -23 -15 -12Q-6 -8 1 -14Z', '#6cb85c', {line: 1})
  }
}

export const decor: Theme['decor'] = {
  checkout(p) {
    p.shadow(0, -3, 116, 15)
    p.rr(-108, -58, 216, 57, 7, '#e9a862')
    for (let x = -96; x < 100; x += 30) p.rr(x, -46, 15, 42, 3, 'rgba(255,240,205,.5)')
    p.rr(-108, -74, 216, 24, 6, '#667184')
    p.ln('M-98 -62H34', '#8e9aae', 14, [2, 11])
    p.rr(46, -108, 48, 38, 5, '#f4f7fa')
    p.rr(52, -102, 36, 20, 3, '#7fd0c8', {line: 0.9})
    // 購物袋與小盆栽
    p.ln('M-76 -104q8 -16 16 0', '#a8784f', 3)
    p.d('M-86 -104H-50L-53 -72H-83Z', '#e2bd8a', {box: [-86, -104, 36, 32]})
    p.heart(-68, -88, 6, '#e8685e', F)
    p.el(-18, -90, 11, 10, '#7cc48c')
    p.d('M-28 -86H-8L-11 -72H-25Z', '#e08a62', {box: [-28, -86, 20, 14]})
    p.rr(-34, -36, 68, 25, 5, '#fff8ea', {line: 1.1})
    p.text('結帳', 0, -23, 17, '#7a4a28')
  },
  fridge(p) {
    p.shadow(0, -3, 94, 14)
    p.rr(-85, -150, 170, 148, 8, '#edf3f8')
    p.rr(-85, -150, 170, 25, [8, 8, 0, 0], '#69b4dc', {line: 1})
    p.text('冰涼飲料', 0, -137, 15, '#f8fdff')
    const c = ['#6fc3ea', '#f0a0b8', '#9bd08a', '#f5c25a']
    for (const x of [-77, 4]) {
      p.rr(x, -119, 73, 98, 4, '#b5e1f2')
      for (let r = 0; r < 2; r++) {
        for (let n = 0; n < 4; n++) p.at(x + 12 + n * 16.5, -96 + r * 45, () => items[r ? 'milk' : 'soda'](p, c[(n + r) % 4]), 0.62)
        p.ln(`M${x + 2} ${-81 + r * 45}h69`, '#f4fbff', 3)
      }
      p.d(`M${x + 14} -118h15l-26 60v-32Z`, 'rgba(255,255,255,.4)', F)
      p.rr(x + 64, -80, 4, 26, 2, '#8a97a8', {line: 0.8})
    }
  },
  stall(p) {
    p.shadow(0, -3, 100, 14)
    for (const x of [-84, 79]) p.rr(x, -140, 6, 90, 2, '#a86f42')
    p.rr(-86, -52, 172, 51, 6, '#cd9560')
    const kinds = [['apple', '#ea6a60'], ['banana', '#f7d154'], ['berry', '#9a7ad0']] as const
    kinds.forEach(([k, col], n) => {
      p.rr(-82 + n * 56, -70, 52, 34, 4, '#ebc48e')
      for (let i = 0; i < 6; i++) p.at(-69 + n * 56 + (i % 3) * 13, -76 + Math.floor(i / 3) * 14, () => items[k](p, col), 0.52)
      p.rr(-80 + n * 56, -58, 48, 23, 3, '#dcae72', {line: 1})
    })
    for (let n = 0; n < 6; n++) p.rr(-96 + n * 32, -164, 32, 42, [n ? 0 : 9, n < 5 ? 0 : 9, 15, 15], n % 2 ? '#fffbe8' : '#7fc56d')
    p.rr(-34, -28, 68, 20, 4, '#fff8ea', {line: 1})
    p.text('當季水果', 0, -17, 13, '#4a7a3a')
  },
  cart(p) {
    p.shadow(0, -2, 50, 10)
    p.ln('M-58 -80h13l15 62h62', '#7f8b9e', 5)
    p.at(-14, -72, () => items.chips(p, '#f39a52'), 0.8, -0.2)
    p.at(18, -74, () => items.milk(p, '#69b4dc'), 0.8, 0.1)
    p.d('M-43 -68H50L38 -27H-33Z', '#d8e2ec', {box: [-43, -68, 93, 41]})
    p.ln('M-21 -66l4 37M3 -66v37M27 -66l-4 37M-38 -50h83', '#8f9bae', 2)
    for (const x of [-24, 28]) p.el(x, -7, 7, 7, '#5b4a66')
  },
  catbed(p) {
    p.shadow(0, -4, 52, 11)
    p.el(0, -18, 48, 20, '#e88f9f')
    p.el(0, -22, 37, 13, '#fde3da', {line: 1})
    p.el(-24, -9, 4, 4, '#fff3dc', F)
    p.el(-24, -14, 1.7, 1.7, '#fff3dc', F)
  },
  napcat(p) {
    decor.catbed(p)
    p.at(0, -16, () => drawCat(p, '#9a94ac', 'sleep'), 0.8)
  },
  cattree(p) {
    p.shadow(0, -3, 50, 11)
    p.rr(-46, -13, 92, 12, 5, '#d8a878')
    p.rr(-28, -96, 13, 84, 4, '#ecd3ae')
    p.rr(16, -62, 13, 50, 4, '#ecd3ae')
    for (let y = -90; y < -16; y += 7) p.ln(`M-28 ${y}l13 3`, '#b98f62', 1.5)
    for (let y = -56; y < -16; y += 7) p.ln(`M16 ${y}l13 3`, '#b98f62', 1.5)
    p.rr(-50, -104, 58, 11, 5, '#8fc8b6')
    p.rr(-6, -70, 56, 11, 5, '#f0b8a2')
    p.at(-20, -106, () => drawCat(p, '#f3e4d0', 'sit'), 0.8)
    p.ln('M36 -60v18', '#8a7a98', 1.6)
    p.el(36, -38, 5, 5, '#f2c04c')
  },
  baskets(p) {
    p.shadow(0, -3, 46, 10)
    for (let n = 0; n < 4; n++) {
      const y = -30 - n * 13
      p.d(`M-38 ${y}H38L32 ${y + 28}H-32Z`, n % 2 ? '#ef8a7c' : '#6fb7dc', {box: [-38, y, 76, 28]})
      p.ln(`M-20 ${y + 5}l2 18M0 ${y + 5}v18M20 ${y + 5}l-2 18`, 'rgba(255,255,255,.45)', 3)
    }
    p.ln('M-26 -68Q0 -98 26 -68', '#7f8b9e', 4)
  },
  freezer(p) {
    p.shadow(0, -3, 94, 14)
    p.rr(-86, -58, 172, 56, 8, '#e6eff6')
    p.rr(-86, -26, 172, 10, 0, '#7cc0e4', F)
    p.rr(-86, -74, 172, 24, 8, '#c3e6f4')
    const cones = ['#f7b3c6', '#fff0c8', '#b6e0c4', '#d3b7ec', '#a5744f']
    cones.forEach((c, n) => {
      p.el(-62 + n * 31, -64, 12, 8, c, {line: 1})
      p.el(-65 + n * 31, -67, 3, 1.8, 'rgba(255,255,255,.7)', F)
    })
    p.d('M-60 -73h22l-18 21h-20Z', 'rgba(255,255,255,.35)', F)
    p.text('冰淇淋', 0, -38, 15, '#3f6f92')
  },
  sale(p) {
    p.shadow(0, -3, 34, 8)
    p.ln('M-20 -3L-8 -60M20 -3L8 -60', '#a86f42', 5)
    p.rr(-34, -100, 68, 66, 8, '#ffd45e')
    p.rr(-28, -94, 56, 54, 5, '#fff8e2', {line: 1})
    p.text('今日', 0, -80, 16, '#7a4a28')
    p.text('特價', 0, -58, 20, '#cf4038')
  }
}
