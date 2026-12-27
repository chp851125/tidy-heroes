import {mix, type Pen} from './pen'

export type CatPose = 'sleep' | 'sit' | 'run0' | 'run1'

/** 超市裡的貓，(0,0) 為腳底中央，面向左。 */
export function drawCat(p: Pen, fur: string, pose: CatPose) {
  const stripe = mix(fur, '#5a3040', 0.35)
  const belly = mix(fur, '#fffaf0', 0.75)
  const head = (x: number, y: number, asleep = false) => {
    p.d(`M${x - 16} ${y - 4}L${x - 15} ${y - 22}L${x - 4} ${y - 14}L${x + 4} ${y - 14}L${x + 15} ${y - 22}L${x + 16} ${y - 4}Z`, fur, {box: [x - 16, y - 22, 32, 18]})
    p.el(x, y, 17.5, 14, fur)
    p.ln(`M${x - 4} ${y - 12}v5M${x} ${y - 13}v6M${x + 4} ${y - 12}v5`, stripe, 1.8)
    p.el(x, y + 5, 7, 4.4, belly, {flat: true})
    if (asleep) p.ln(`M${x - 10} ${y}q3 3 6 0M${x + 4} ${y}q3 3 6 0`, '#4a3040', 1.8)
    else p.face(x, y, 7, 1)
    p.el(x, y + 2.6, 1.8, 1.3, '#e8788c', {flat: true})
  }
  if (pose === 'sleep') {
    p.el(6, -12, 28, 14, fur)
    p.ln('M4 -24v9M13 -23v9M22 -20v8', stripe, 3)
    p.ln('M32 -10Q28 4 4 1', fur, 7)
    head(-16, -13, true)
  } else if (pose === 'sit') {
    p.ln('M12 -5Q30 -3 26 -20', mix(fur, '#33263c', 0.55), 8)
    p.ln('M12 -5Q30 -3 26 -20', fur, 5.6)
    p.d('M-13 0Q-16 -28 0 -31Q16 -28 14 0Z', fur, {box: [-16, -31, 32, 31]})
    p.el(0, -9, 7, 9, belly, {flat: true})
    p.el(-7, -2, 5.5, 3.6, belly, {line: 1})
    p.el(7, -2, 5.5, 3.6, belly, {line: 1})
    head(0, -38)
  } else {
    const k = pose === 'run0' ? 1 : -1
    p.ln('M24 -22Q40 -28 38 -44', mix(fur, '#33263c', 0.55), 8.5)
    p.ln('M24 -22Q40 -28 38 -44', fur, 6)
    for (const [x, d] of [[-14, -6], [-6, 6], [14, -6], [22, 6]] as const) p.ln(`M${x} -12L${x + d * k} -2`, x === -6 || x === 14 ? stripe : mix(fur, '#33263c', 0.18), 7)
    p.el(4, -20, 26, 13, fur)
    p.ln('M2 -32v9M11 -31v9M20 -28v8', stripe, 3)
    head(-22, -29)
  }
}
