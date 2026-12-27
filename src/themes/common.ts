import type {DecorDef} from '../core/mapDef'
import type {Pen} from '../render/pen'
import {mix} from '../render/pen'

const F = {flat: true}

/** 各主題都能用的擺設。 */
export const COMMON_DECOR: Record<string, DecorDef> = {
  plant: {w: 44, h: 22, tall: 84},
  palm: {w: 50, h: 24, tall: 128},
  bench: {w: 128, h: 34, tall: 60},
  crates: {w: 104, h: 40, tall: 96},
  lamp: {w: 30, h: 16, tall: 120},
  bin: {w: 42, h: 20, tall: 58},
  flowers: {w: 110, h: 30, tall: 58}
}

export const COMMON_ART: Record<string, (p: Pen) => void> = {
  plant(p) {
    p.shadow(0, -4, 27)
    for (const [x, y, r] of [[-16, -48, -0.7], [16, -48, 0.7], [-9, -61, -0.3], [9, -61, 0.3], [0, -54, 0]] as const) {
      p.el(x, y, 9, 21, x % 2 ? '#6cbf6a' : '#4fa65c', {rot: r})
      p.ln(`M${x - r * 9} ${y + 14}L${x + r * 9} ${y - 12}`, 'rgba(255,255,230,.45)', 1.2)
    }
    p.d('M-19 -32H19L13 -3H-13Z', '#e08a62', {box: [-19, -32, 38, 29]})
    p.rr(-21, -36, 42, 8, 3, '#eda27c')
  },
  palm(p) {
    p.shadow(0, -4, 32)
    p.d('M-5 -30Q-9 -60 -2 -90L5 -90Q1 -60 7 -30Z', '#a9774f', {box: [-9, -90, 16, 60]})
    for (const y of [-42, -54, -66, -78]) p.ln(`M-6 ${y}q6 4 11 0`, '#7d5438', 1.4)
    for (const a of [-2.9, -2.4, -1.9, -1.2, -0.7, -0.2]) {
      const x = Math.cos(a) * 44
      const y = -92 + Math.sin(a) * 30
      p.d(`M0 -92Q${x * 0.5 + 6} ${y - 18} ${x} ${y + 12}Q${x * 0.45} ${y + 2} 0 -92Z`, a % 1 ? '#58b06a' : '#7ccb78', {box: [-44, -124, 88, 50]})
    }
    p.d('M-22 -32H22L16 -3H-16Z', '#f3e6d0', {box: [-22, -32, 44, 29]})
    p.ln('M-19 -20H19', '#e2a35c', 4)
  },
  bench(p) {
    p.shadow(0, -4, 70, 12)
    for (const x of [-52, 44]) p.rr(x, -24, 8, 24, 2, '#7a6a86')
    p.rr(-64, -60, 128, 26, 8, '#6fb6c9')
    p.rr(-64, -36, 128, 18, 7, '#8bd0dc')
    p.ln('M-21 -58V-20M22 -58V-20', 'rgba(40,70,110,.35)', 1.5)
    p.el(-40, -45, 13, 11, '#ffd273')
    p.el(42, -45, 13, 11, '#f79ab0')
  },
  crates(p) {
    p.shadow(0, -4, 60, 13)
    const box = (x: number, y: number, w: number, h: number, c: string) => {
      p.rr(x, y, w, h, 3, c)
      p.rr(x, y, w, 9, 3, mix(c, '#ffffff', 0.25), {line: 1})
      p.rr(x + w / 2 - 5, y, 10, h, 0, 'rgba(255,240,200,.55)')
      p.ln(`M${x + 6} ${y + h - 9}h12`, 'rgba(80,50,30,.5)', 2)
    }
    box(-52, -46, 54, 46, '#d5a066')
    box(2, -40, 50, 40, '#c98f56')
    box(-34, -88, 50, 42, '#e0b078')
  },
  lamp(p) {
    p.shadow(0, -3, 20)
    p.rr(-13, -9, 26, 8, 4, '#8a7a98')
    p.rr(-2.5, -96, 5, 90, 2, '#a596b4')
    p.el(0, -104, 34, 26, 'rgba(255,240,170,.28)')
    p.d('M-20 -92L-12 -120H12L20 -92Z', '#ffdf8f', {box: [-20, -120, 40, 28]})
  },
  bin(p) {
    p.shadow(0, -3, 24)
    p.d('M-18 -44H18L15 -2H-15Z', '#7fc0b2', {box: [-18, -44, 36, 42]})
    p.rr(-21, -52, 42, 10, 5, '#5da394')
    p.d('M-7 -20l7 -10l7 10h-4v8h-6v-8Z', '#f4fff9', F)
  },
  flowers(p) {
    p.shadow(0, -3, 60, 10)
    p.rr(-54, -26, 108, 25, 5, '#c98f63')
    p.ln('M-54 -14H54', 'rgba(80,40,30,.35)', 1.5)
    const colors = ['#ff9db8', '#ffd666', '#fff4f0', '#b79be8']
    for (let i = 0; i < 9; i++) {
      const x = -46 + i * 11.5
      const y = -36 - (i % 3) * 7
      p.ln(`M${x} -24V${y}`, '#4d9a5a', 2)
      p.el(x - 5, -28, 6, 3, '#5fae63', {rot: 0.5, line: 0.8})
      for (let k = 0; k < 5; k++) p.el(x + Math.cos(k * 1.257) * 4, y + Math.sin(k * 1.257) * 4, 3.2, 3.2, colors[i % 4], {line: 0.6})
      p.el(x, y, 2.4, 2.4, '#f0a93a', F)
    }
  }
}
