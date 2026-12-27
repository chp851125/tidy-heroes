import {dark, mix, Pen, type Ctx} from './pen'

/** 六個座位：動物與圍裙顏色都不同。 */
export const HEROES = [
  {name: '貓貓', color: '#f0b22e', fur: '#fff0d6'},
  {name: '兔兔', color: '#4a90dc', fur: '#e3e8f0'},
  {name: '狗狗', color: '#ec6d9a', fur: '#ffdcc2'},
  {name: '熊熊', color: '#9270d0', fur: '#b98a63'},
  {name: '企鵝', color: '#48b070', fur: '#56678a'},
  {name: '狐狸', color: '#ec7f3c', fur: '#f2a25c'}
] as const

export const HERO = {w: 88, h: 108, footX: 44, footY: 98}
const F = {flat: true}

/** step：0 站立，1、2 為走路；carry：雙手舉高搬東西。預設面向右邊。 */
export function drawHero(c: Ctx, slot: number, step = 0, carry = false) {
  const p = new Pen(c)
  const {color, fur} = HEROES[slot]
  c.save()
  c.translate(HERO.footX, HERO.footY)
  const l = step === 1 ? -5 : 0
  const r = step === 2 ? -5 : 0
  const paw = mix(fur, '#4a3050', 0.22)
  if (slot === 0) {
    p.ln('M-12 -12Q-30 -12 -25 -30', dark(fur, 0.5), 8)
    p.ln('M-12 -12Q-30 -12 -25 -30', fur, 6)
  } else if (slot === 5) {
    p.d('M-10 -14Q-36 -8 -36 -32Q-24 -30 -10 -22Z', fur, {box: [-36, -32, 26, 24]})
    p.d('M-36 -32Q-37 -20 -30 -16Q-26 -24 -27 -30Z', '#fff6e8', F)
  } else if (slot === 1 || slot === 2) p.el(-16, -14, 6, 6, slot === 1 ? '#ffffff' : '#c98a68')
  p.rr(-12, -10 + l, 11, 11, 5, paw)
  p.rr(1, -10 + r, 11, 11, 5, paw)
  p.rr(-15, -34, 30, 28, 12, fur, {box: [-15, -34, 30, 28]})
  // 圍裙
  p.rr(-11, -27, 22, 21, 5, color)
  p.rr(-6, -17, 12, 8, 2, 'rgba(255,255,255,.65)')
  p.star(0, -13, 3, color, F)
  const arm = (x: number) => (carry ? p.rr(x - 4, -58, 9, 30, 4.5, fur) : p.rr(x - 4, -31, 9, 18, 4.5, fur))
  arm(-16)
  arm(16)
  // 耳朵
  if (slot === 0 || slot === 5) {
    for (const s of [-1, 1]) {
      p.d(`M${s * 19} -48L${s * 18} -68L${s * 4} -59Z`, fur, {box: [-19, -68, 38, 20]})
      p.d(`M${s * 16} -53L${s * 15.5} -62L${s * 9} -57Z`, slot === 0 ? '#ffb7c4' : '#6b4a4a', F)
    }
  } else if (slot === 1) {
    for (const s of [-1, 1]) {
      p.el(s * 8, -70, 5.5, 14, fur, {rot: s * 0.12})
      p.el(s * 8, -69, 2.3, 9, '#ffb3c4', {flat: true, rot: s * 0.12})
    }
  } else if (slot === 3) {
    for (const s of [-1, 1]) {
      p.el(s * 14, -61, 7.5, 7.5, fur)
      p.el(s * 14, -60, 4, 4, '#e3b98f', F)
    }
  }
  p.el(0, -47, 21, 18, fur)
  if (slot === 2) for (const s of [-1, 1]) p.el(s * 19, -45, 6.5, 12, '#c98a68', {rot: s * -0.15})
  if (slot === 4) {
    p.el(-6, -44, 9, 11, '#ffffff', F)
    p.el(8, -44, 9, 11, '#ffffff', F)
    p.d('M-3 -42H7L2 -36Z', '#ffb02e', {line: 0.9})
  } else {
    p.el(2, -42, 8, 5.5, mix(fur, '#ffffff', 0.75), F)
    p.el(2, -44.5, 2.6, 1.9, '#4a3040', F)
    p.ln('M-1 -41q1.5 2 3 0q1.500 2 3 0', '#4a3040', 1.1)
  }
  for (const x of [-7, 11]) {
    p.el(x, -49, 2.5, 3.4, '#4a3040', F)
    p.el(x - 0.8, -50.4, 0.9, 1.1, '#ffffff', F)
    p.el(x + (x < 0 ? -4 : 4), -43, 3.2, 2, 'rgba(255,120,140,.5)')
  }
  // 圍巾
  p.rr(-13, -34, 26, 6, 3, dark(color, 0.18))
  c.restore()
}
