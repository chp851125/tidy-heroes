import {read, write} from '../ui/storage'

const KEY = 'tidy-muted'

interface Note {
  /** 頻率，與結束時的頻率 */
  f: number
  to?: number
  at?: number
  len?: number
  type?: OscillatorType
  vol?: number
}

const tune = (freqs: number[], gap: number, len = 0.22, type: OscillatorType = 'triangle', vol = 0.2): Note[] => freqs.map((f, i) => ({f, at: i * gap, len, type, vol}))

/** 所有音效都由程式合成，不使用任何音檔。 */
const SOUNDS = {
  pick: [{f: 420, to: 760, len: 0.09, type: 'sine', vol: 0.22}],
  put: [
    {f: 330, to: 210, len: 0.09, type: 'triangle', vol: 0.3},
    {f: 880, at: 0.05, len: 0.12, type: 'sine', vol: 0.1}
  ],
  drop: [{f: 260, to: 150, len: 0.1, type: 'sine', vol: 0.2}],
  bounce: [
    {f: 180, to: 420, len: 0.13, type: 'sine', vol: 0.24},
    {f: 420, to: 220, at: 0.13, len: 0.16, type: 'sine', vol: 0.18}
  ],
  no: [{f: 230, to: 200, len: 0.1, type: 'triangle', vol: 0.14}],
  shelf: tune([523, 659, 784, 1047], 0.08),
  zone: tune([523, 659, 784, 1047, 1319, 1568], 0.1, 0.34),
  complete: tune([523, 523, 587, 659, 784, 659, 784, 1047, 1319, 1568], 0.15, 0.42),
  unlock: tune([784, 988, 1175, 1568], 0.07, 0.3, 'sine', 0.18),
  meow: [
    {f: 620, to: 980, len: 0.16, type: 'sawtooth', vol: 0.05},
    {f: 980, to: 540, at: 0.16, len: 0.3, type: 'sawtooth', vol: 0.05}
  ],
  emote: [{f: 700, to: 1000, len: 0.08, type: 'sine', vol: 0.12}],
  join: tune([587, 880], 0.1, 0.2, 'sine', 0.16)
} satisfies Record<string, Note[]>

export type SoundName = keyof typeof SOUNDS

class Sound {
  muted = read<boolean>('localStorage', KEY) ?? false
  private ctx: AudioContext | null = null
  private last = new Map<SoundName, number>()

  /** 瀏覽器規定要有操作後才能出聲 */
  unlock() {
    if (this.muted) return
    this.ctx ??= new AudioContext()
    if (this.ctx.state === 'suspended') void this.ctx.resume()
  }

  toggle(): boolean {
    this.muted = !this.muted
    write('localStorage', KEY, this.muted)
    this.unlock()
    if (!this.muted) this.play('pick')
    return this.muted
  }

  /** volume：隊友發出的聲音會小一點 */
  play(name: SoundName, volume = 1) {
    const {ctx} = this
    if (this.muted || !ctx || ctx.state !== 'running') return
    // 同一瞬間的重複聲音只播一次
    const now = ctx.currentTime
    if (now - (this.last.get(name) ?? -1) < 0.04) return
    this.last.set(name, now)
    for (const n of SOUNDS[name] as Note[]) {
      const t = now + (n.at ?? 0)
      const len = n.len ?? 0.2
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = n.type ?? 'sine'
      osc.frequency.setValueAtTime(n.f, t)
      if (n.to) osc.frequency.exponentialRampToValueAtTime(n.to, t + len)
      gain.gain.setValueAtTime(0.0001, t)
      gain.gain.exponentialRampToValueAtTime((n.vol ?? 0.2) * volume, t + 0.012)
      gain.gain.exponentialRampToValueAtTime(0.0001, t + len)
      osc.connect(gain).connect(ctx.destination)
      osc.start(t)
      osc.stop(t + len + 0.02)
    }
  }
}

export const sound = new Sound()
