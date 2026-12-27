import type {Pen} from '../../render/pen'
import {dark, light, mix} from '../../render/pen'
import {rng} from '../../core/rng'
import type {Theme} from '../theme'

const F = {flat: true}

const capsule = (inside: (p: Pen) => void) => (p: Pen, f: string) => {
  p.d('M-14 2C-14 -26 14 -26 14 2Z', '#f4f8fb', {box: [-14, -20, 28, 22]})
  inside(p)
  p.d('M-14 2C-14 24 14 24 14 2Z', f, {box: [-14, 2, 28, 17]})
  p.rr(-16, -1, 32, 5, 2.5, dark(f, 0.15))
  p.el(-7, -11, 2, 4.5, 'rgba(255,255,255,.85)', {flat: true, rot: 0.4})
}

export const items: Theme['items'] = {
  bear(p, f) {
    for (const x of [-11, 11]) p.el(x, -14, 6, 6, f)
    for (const x of [-13, 13]) p.el(x, 8, 5, 6, f)
    p.el(0, 10, 12, 11, f)
    p.el(0, 12, 7, 7, light(f, 0.6), F)
    p.el(0, -6, 15, 13, f)
    p.el(0, -2, 6, 4.5, light(f, 0.75), F)
    p.face(0, -7, 6)
  },
  bunny(p, f) {
    for (const x of [-6, 6]) {
      p.el(x, -17, 4.5, 10, f)
      p.el(x, -16, 1.8, 6, '#ffb3c4', F)
    }
    p.el(0, 11, 11, 10, f)
    p.el(0, -3, 14, 12, f)
    p.face(0, -4, 6)
    p.d('M-8 7L0 10L8 7L8 13L0 10L-8 13Z', '#e84a7f')
  },
  kitty(p, f) {
    p.ln('M11 16q9 0 8 -10', dark(f, 0.4), 5)
    p.ln('M11 16q9 0 8 -10', f, 3.4)
    p.d('M-14 -8L-13 -21L-4 -15L4 -15L13 -21L14 -8Z', f)
    p.el(0, 11, 11, 10, f)
    p.el(0, -5, 15, 12, f)
    p.ln('M-3 -16v4M0 -17v5M3 -16v4', dark(f, 0.35), 1.6)
    p.face(0, -5, 6)
  },
  doll(p, f) {
    p.d('M-10 4L-15 20H15L10 4Z', f, {box: [-15, 4, 30, 16]})
    p.ln('M-13 14H13', light(f, 0.7), 2)
    p.el(0, -6, 14, 14, mix(f, '#7a4a30', 0.7))
    p.el(0, -4, 10.5, 10, '#ffe2c8')
    p.d('M-11 -7Q0 -18 11 -7Q0 -11 -11 -7Z', mix(f, '#7a4a30', 0.7), F)
    p.face(0, -3, 4, 0.8)
    p.d('M4 -18L14 -22L12 -12L4 -16L-2 -12L-4 -22Z', f)
  },
  brick(p, f) {
    for (const x of [-13, 3]) p.rr(x, -16, 10, 8, 2, f)
    p.rr(-19, -10, 38, 25, 3, f)
    p.rr(-15, -6, 30, 4, 2, 'rgba(255,255,255,.4)')
  },
  arch(p, f) {
    p.d('M-20 15V-14H20V15H9V8A9 9 0 0 0 -9 8V15Z', f)
    p.ln('M-15 -10H15', 'rgba(255,255,255,.5)', 2.4)
  },
  wedge(p, f) {
    p.d('M-20 14L0 -17L20 14Z', f)
    p.ln('M-13 9L0 -11', 'rgba(255,255,255,.5)', 2.4)
  },
  pillar(p, f) {
    p.d('M-12 -13V13A12 5 0 0 0 12 13V-13Z', f, {box: [-12, -16, 24, 34]})
    p.el(0, -13, 12, 5, light(f, 0.4))
    p.ln('M-7 -4V12', 'rgba(255,255,255,.45)', 2.6)
  },
  capstar: capsule(p => p.star(0, -7, 7, '#ff9d2e', F)),
  capheart: capsule(p => p.heart(0, -7, 6, '#ff6f8a', F)),
  capduck: capsule(p => {
    p.el(0, -4, 6, 4.5, '#ffc93a', F)
    p.el(4, -10, 3.6, 3.6, '#ffc93a', F)
    p.el(8, -9.5, 2, 1.2, '#f0662f', F)
  }),
  capcar: capsule(p => {
    p.rr(-8, -8, 16, 6, 2, '#5aa9e8', F)
    p.rr(-4, -12, 8, 5, 2, '#5aa9e8', F)
    for (const x of [-4.5, 4.5]) p.el(x, -2, 2.2, 2.2, '#4a3040', F)
  }),
  beach(p, f) {
    p.el(0, 0, 18, 18, f)
    p.d('M0 -18C-9 -10 -9 10 0 18C9 10 9 -10 0 -18Z', '#fffdf4')
    p.el(0, -15, 4, 2.6, dark(f), F)
    p.el(-10, -7, 2.4, 5, 'rgba(255,255,255,.6)', {flat: true, rot: 0.6})
  },
  soccer(p, f) {
    p.el(0, 0, 18, 18, '#fbfdf8')
    p.d('M0 -8L8 -2L5 7H-5L-8 -2Z', f, {line: 1})
    for (let i = 0; i < 5; i++) {
      const a = (i * Math.PI * 2) / 5 - Math.PI / 2
      const [x, y] = [Math.cos(a), Math.sin(a)]
      p.ln(`M${x * 8} ${y * 8}L${x * 14} ${y * 14}`, dark(f), 1.4)
      p.el(x * 15, y * 15, 3.2, 3.2, f, F)
    }
  },
  tennis(p, f) {
    p.el(0, 0, 16, 16, f)
    p.ln('M-11 -11Q0 0 -11 11M11 -11Q0 0 11 11', '#ffffff', 2.6)
  },
  hoop(p, f) {
    p.el(0, 0, 18, 18, f)
    p.ln('M-18 0H18M0 -18V18M-12 -13Q-3 0 -12 13M12 -13Q3 0 12 13', dark(f, 0.6), 1.7)
  }
}

export const decor: Theme['decor'] = {
  teddy(p) {
    p.shadow(0, -6, 66, 16)
    p.c.translate(0, -66)
    const f = '#c98f5e'
    for (const x of [-34, 34]) p.el(x, 48, 20, 15, f)
    p.el(0, 24, 44, 38, f)
    p.el(0, 28, 27, 25, '#f3d6ad', F)
    for (const x of [-34, 34]) {
      p.el(x, -56, 15, 15, f)
      p.el(x, -55, 8, 8, '#eab98a', F)
    }
    p.el(0, -32, 44, 36, f)
    p.el(0, -21, 17, 12, '#f8e4c4', F)
    p.face(0, -34, 16, 2.1)
    p.d('M-20 2L0 9L20 2V17L0 11L-20 17Z', '#ff6f61', {box: [-20, 2, 40, 15]})
    for (const x of [-46, 46]) p.el(x, 14, 12, 18, f, {rot: x > 0 ? -0.5 : 0.5})
  },
  machine(p) {
    const q = rng(9)
    for (const [x, f] of [[-34, '#ef7565'], [34, '#5aa6df']] as const) {
      p.shadow(x, -3, 32)
      p.rr(x - 29, -54, 58, 52, 7, f)
      p.rr(x - 29, -108, 58, 58, [16, 16, 4, 4], '#d9eff8')
      for (let n = 0; n < 15; n++) {
        const color = ['#ffc531', '#ff8fb4', '#6cc78a', '#a78ae0', '#ffffff'][Math.floor(q() * 5)]
        p.el(x - 20 + (n % 5) * 10 + q() * 2, -58 - Math.floor(n / 5) * 11, 6, 6, color, {line: 0.9})
      }
      p.ln(`M${x - 21} -100V-72`, 'rgba(255,255,255,.8)', 4)
      p.rr(x - 32, -115, 64, 11, 5, f)
      p.el(x, -34, 9, 9, '#fff6e0')
      p.rr(x - 2, -42, 4, 16, 2, '#8a7a98', F)
      p.rr(x - 13, -19, 26, 13, 4, '#4a3050', F)
      p.el(x + 5, -11, 5, 5, '#ffc531', {line: 0.8})
    }
  },
  ballpit(p) {
    p.shadow(0, -20, 150, 32)
    p.el(0, -58, 146, 60, '#6fb9e6')
    p.el(0, -64, 130, 49, '#4a86bd', F)
    const q = rng(8)
    const colors = ['#ff8fb4', '#ffc531', '#6cc78a', '#6cc6f5', '#ff9a50', '#b79be8']
    Array.from({length: 100}, () => {
      const a = q() * Math.PI * 2
      const r = Math.sqrt(q())
      return [Math.cos(a) * r * 118, -66 + Math.sin(a) * r * 41, colors[Math.floor(q() * 6)]] as const
    })
      .sort((a, b) => a[1] - b[1])
      .forEach(([x, y, f]) => p.el(x, y, 11, 11, f, {line: 1}))
    p.d('M-146 -58A146 60 0 0 0 146 -58V-46A146 60 0 0 1 -146 -46Z', '#8fcdf0', {box: [-146, -58, 292, 72]})
    for (let i = 0; i < 9; i++) p.star(-120 + i * 30, -18 + Math.sin((i / 8) * Math.PI) * 22, 6, '#fff6cf', F)
  },
  train(p) {
    p.shadow(0, -3, 88, 11)
    ;(['#ff6f61', '#ffc531', '#5aa9e8'] as const).forEach((f, i) => {
      const x = -58 + i * 56
      p.rr(x - 25, -34, 50, 29, 6, f)
      if (i === 0) {
        p.rr(x + 1, -58, 24, 28, 4, f)
        p.rr(x + 6, -52, 13, 12, 2, '#dff4ff')
        p.rr(x - 19, -52, 11, 20, 3, '#5b4a66')
        p.el(x - 13, -60, 7, 5, '#ffffff', {line: 0.8})
        p.star(x - 10, -20, 6, '#ffe27a', F)
      } else {
        p.el(x - 10, -38, 10, 10, i === 1 ? '#ff8fb4' : '#6cc78a')
        p.el(x + 9, -38, 10, 10, i === 1 ? '#6cc6f5' : '#ffd666')
        p.rr(x - 25, -32, 50, 26, 6, f)
      }
      for (const w of [-13, 13]) {
        p.el(x + w, -6, 8, 8, '#5b4a66')
        p.el(x + w, -6, 3, 3, '#d8cbe2', F)
      }
    })
  },
  track(p) {
    const oval = 'M-150 -70a150 62 0 1 0 300 0a150 62 0 1 0 -300 0'
    p.ln(oval, '#9a6c48', 20)
    p.ln(oval, '#e9c48e', 14)
    p.ln(oval, '#a8764a', 14, [4, 11])
  },
  castle(p) {
    p.shadow(0, -4, 92, 16)
    const c = ['#ef7f8f', '#5fb0e6', '#ffce55', '#77c98d']
    p.rr(-78, -66, 156, 64, 3, '#f3e2bd')
    for (let r = 0; r < 3; r++) for (let n = 0; n < 6; n++) p.rr(-78 + n * 26, -66 + r * 21.3, 26, 21.3, 2, c[(n + r * 3) % 4], {line: 1})
    p.d('M-19 -2V-32A19 19 0 0 1 19 -32V-2Z', '#6b4a68', {box: [-19, -50, 38, 48]})
    for (const [x, f] of [[-64, 1], [64, 0]] as const) {
      p.rr(x - 21, -112, 42, 110, 3, c[f])
      p.rr(x - 7, -92, 14, 20, 7, '#fff3c9')
      p.d(`M${x - 27} -110L${x} -152L${x + 27} -110Z`, c[(f + 2) % 4], {box: [x - 27, -152, 54, 42]})
      p.ln(`M${x} -152v-14`, '#7a5a6a', 2)
      p.d(`M${x} -166l16 5l-16 6Z`, '#ff8fb4')
    }
  },
  blocks(p) {
    p.shadow(0, -3, 72, 12)
    const cube = (x: number, y: number, f: string, mark: string) => {
      p.rr(x, y, 40, 40, 5, f)
      p.rr(x + 6, y + 6, 28, 28, 4, light(f, 0.55), {line: 1})
      p.text(mark, x + 20, y + 21, 19, dark(f, 0.5))
    }
    cube(-64, -42, '#ef7f8f', 'ㄅ')
    cube(-20, -42, '#5fb0e6', 'ㄆ')
    cube(24, -42, '#77c98d', 'ㄇ')
    cube(-40, -84, '#ffce55', 'ㄈ')
    p.at(26, -62, () => p.d('M-22 20L0 -18L22 20Z', '#b79be8'))
  },
  rocking(p) {
    p.shadow(0, -3, 60)
    p.ln('M-54 -14Q0 14 54 -14', '#8a5a3c', 9)
    p.ln('M-54 -14Q0 14 54 -14', '#d99a5c', 6)
    p.ln('M-24 -36L-30 -4M24 -36L30 -4', '#c5854c', 8)
    p.el(0, -46, 36, 17, '#fff1dc')
    p.d('M18 -48L30 -88Q48 -98 60 -78L56 -70L42 -70L34 -42Z', '#fff1dc', {box: [18, -92, 42, 50]})
    p.d('M22 -58Q18 -92 40 -96Q30 -80 32 -62Z', '#ef8f6a', {box: [18, -96, 22, 38]})
    p.ln('M-34 -50q-16 4 -14 24', '#ef8f6a', 8)
    p.rr(-15, -66, 28, 14, 6, '#6fa8dc')
    p.el(46, -80, 2.4, 3, '#4a3040', F)
  },
  tent(p) {
    p.shadow(0, -4, 92, 17)
    p.d('M0 -160L-84 -4H84Z', '#fff2d8', {box: [-84, -160, 168, 156]})
    for (const [a, b] of [[-84, -52], [-20, 12], [44, 84]] as const) p.d(`M0 -160L${a} -4H${b}Z`, '#8fc7e8', {box: [-84, -160, 168, 156], line: 1})
    p.d('M0 -96L-28 -4H28Z', '#5d5480', {box: [-28, -96, 56, 92]})
    p.d('M0 -96L-28 -4H-40Z', '#ffdba0', {box: [-40, -96, 40, 92]})
    p.star(0, -164, 12, '#ffd84a')
    p.el(4, -14, 14, 7, '#f79ab0')
  },
  rocket(p) {
    p.shadow(0, -4, 44)
    for (const s of [-1, 1]) p.d(`M${s * 20} -58L${s * 44} -8L${s * 16} -20Z`, '#ef7565', {box: [-44, -58, 88, 50]})
    p.d('M0 -152C30 -120 30 -60 20 -14H-20C-30 -60 -30 -120 0 -152Z', '#f7f4ee', {box: [-28, -152, 56, 138]})
    p.d('M0 -152C15 -136 22 -120 25 -106H-25C-22 -120 -15 -136 0 -152Z', '#ef7565', {box: [-25, -152, 50, 46]})
    p.el(0, -82, 13, 13, '#6fb9e6')
    p.el(-4, -86, 4, 4, 'rgba(255,255,255,.8)')
    p.rr(-16, -16, 32, 12, 3, '#8a7a98')
    p.rr(-22, -48, 44, 7, 0, '#ffc531', {line: 1})
  },
  balloons(p) {
    p.shadow(0, -3, 26)
    p.d('M-13 -22H13L10 -3H-10Z', '#b79be8', {box: [-13, -22, 26, 19]})
    for (const [x, y, f] of [[-24, -98, '#ff8fb4'], [22, -106, '#6cc6f5'], [0, -134, '#ffc531'], [-4, -88, '#77c98d']] as const) {
      p.ln(`M0 -20Q${x * 0.3} ${y * 0.5} ${x} ${y + 20}`, '#8a7a98', 1.3)
      p.el(x, y, 18, 22, f)
      p.el(x - 6, y - 8, 4, 7, 'rgba(255,255,255,.6)', {flat: true, rot: 0.4})
    }
  },
  counter(p) {
    p.shadow(0, -4, 122, 15)
    p.rr(-112, -58, 224, 56, 8, '#f5b9a0')
    for (let i = 0; i < 7; i++) p.rr(-104 + i * 32, -48, 16, 42, 3, 'rgba(255,255,255,.35)')
    p.rr(-118, -74, 236, 22, 8, '#fff6e6')
    p.rr(-80, -108, 50, 38, 5, '#eef3f7')
    p.rr(-73, -101, 36, 18, 3, '#7fd0c8', F)
    p.rr(40, -98, 40, 30, 3, '#ff8fb4')
    p.rr(56, -98, 8, 30, 0, '#ffe27a', F)
    p.d('M60 -98q-16 -16 -14 0q14 2 28 0q2 -16 -14 0Z', '#ffe27a', {box: [44, -110, 32, 14]})
    p.text('服務檯', 0, -28, 20, '#8a4a3c')
  }
}
