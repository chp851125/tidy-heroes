import {INK, type Ctx, Pen} from './pen'

const F = {flat: true}
const face = (p: Pen, color = '#ffd666') => p.el(0, 0, 15, 15, color)

/** 遊戲內的表情，依數字鍵 1～6 排列 */
export const EMOTES: readonly {name: string; draw(p: Pen): void}[] = [
  {name: '喜歡', draw: p => p.heart(0, 0, 13, '#f0708c')},
  {
    name: '開心',
    draw(p) {
      face(p)
      p.ln('M-9 -3q3 -4 6 0M3 -3q3 -4 6 0', INK, 2.2)
      p.d('M-7 3H7Q6 11 0 11Q-6 11 -7 3Z', '#b8485a', {line: 1})
    }
  },
  {
    name: '讚',
    draw(p) {
      p.rr(-14, -1, 8, 14, 2, '#74a8e0')
      p.d('M-5 0L0 -13Q6 -14 5 -7L4 -3H11Q15 -3 14 1L12 9Q11 13 7 13H-5Z', '#ffd9a8', {box: [-5, -14, 19, 27]})
    }
  },
  {
    name: '這裡',
    draw(p) {
      p.d('M0 14C-5 6 -12 1 -12 -5A12 12 0 0 1 12 -5C12 1 5 6 0 14Z', '#ef7f5c', {box: [-12, -17, 24, 31]})
      p.el(0, -5, 5, 5, '#fff8ea', {line: 1})
    }
  },
  {
    name: '疑問',
    draw(p) {
      p.text('?', 0, 1, 31, '#5a86c8')
    }
  },
  {
    name: '好累',
    draw(p) {
      face(p, '#ffe0a0')
      p.ln('M-9 -3h6M3 -3h6M-4 7q4 -4 8 0', INK, 2.2)
      p.d('M13 -14Q18 -6 13 -4Q8 -6 13 -14Z', '#74bfe8', {line: 1})
    }
  }
]

/** 白色對話框，(0,0) 為尖角 */
export function drawEmoteBubble(c: Ctx, i: number) {
  const p = new Pen(c)
  p.d('M-24 -50Q-24 -58 -16 -58H16Q24 -58 24 -50V-18Q24 -10 16 -10H6L0 0L-6 -10H-16Q-24 -10 -24 -18Z', '#fffdf6', {box: [-24, -58, 48, 58]})
  p.at(0, -34, () => EMOTES[i].draw(p))
  p.el(-15, -50, 3, 2, 'rgba(255,255,255,.9)', F)
}

export function emoteCanvas(i: number, px: number): HTMLCanvasElement {
  const el = document.createElement('canvas')
  el.width = el.height = px * 2
  const c = el.getContext('2d')!
  c.scale((px * 2) / 40, (px * 2) / 40)
  c.translate(20, 20)
  EMOTES[i].draw(new Pen(c))
  return el
}
