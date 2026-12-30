// Letter Pop's coded sound effects (WebAudio): each is a coded source that the kit plays behind the player port as a
// `coded:` url, so the device's volume, the mute on hide and the pause hold reach it. Short and soft; no music while he answers.
import { registerCoded, type CodedPlay, type CodedSource } from '../../shared/gameAudio/coded'

export const SFX_NAMES = ['pop', 'wrong', 'merge', 'flip', 'win', 'stroke'] as const
export type SfxName = (typeof SFX_NAMES)[number]
export const SFX_GAIN = 0.5

interface Tone { f: number; at: number; d: number; type?: OscillatorType; peak?: number; to?: number }

const SHAPES: Record<SfxName, Tone[]> = {
  pop: [{ f: 520, to: 1100, at: 0, d: 0.09, type: 'sine', peak: 0.6 }, { f: 1400, to: 300, at: 0.02, d: 0.07, type: 'triangle', peak: 0.25 }],
  wrong: [{ f: 220, to: 150, at: 0, d: 0.22, type: 'triangle', peak: 0.4 }],
  merge: [{ f: 520, at: 0, d: 0.1, peak: 0.4 }, { f: 780, at: 0.09, d: 0.1, peak: 0.4 }, { f: 1040, at: 0.18, d: 0.2, peak: 0.45 }],
  flip: [{ f: 700, to: 420, at: 0, d: 0.06, type: 'square', peak: 0.15 }],
  win: [{ f: 523, at: 0, d: 0.14, peak: 0.4 }, { f: 659, at: 0.12, d: 0.14, peak: 0.4 }, { f: 784, at: 0.24, d: 0.14, peak: 0.4 }, { f: 1046, at: 0.36, d: 0.3, peak: 0.45 }],
  stroke: [{ f: 360, to: 300, at: 0, d: 0.05, type: 'sine', peak: 0.12 }],
}

function source(name: SfxName): CodedSource {
  return ({ ctx, out }): CodedPlay => {
    const t0 = ctx.currentTime + 0.01
    const started: OscillatorNode[] = []
    let end = t0
    for (const t of SHAPES[name]) {
      const g = ctx.createGain()
      const s = t0 + t.at
      g.gain.setValueAtTime(1e-4, s)
      g.gain.exponentialRampToValueAtTime(t.peak ?? 0.4, s + 0.012)
      g.gain.exponentialRampToValueAtTime(1e-4, s + t.d)
      g.connect(out)
      const o = ctx.createOscillator()
      o.type = t.type ?? 'sine'
      o.frequency.setValueAtTime(t.f, s)
      if (t.to) o.frequency.exponentialRampToValueAtTime(t.to, s + t.d)
      o.connect(g)
      o.start(s)
      o.stop(s + t.d + 0.05)
      started.push(o)
      end = Math.max(end, s + t.d)
    }
    return {
      stop: () => { for (const o of started) { try { o.stop() } catch { /* already ended */ } } },
      lengthMs: Math.round((end - ctx.currentTime) * 1000) + 40,
    }
  }
}

const url = (n: SfxName) => `coded:letterpop/${n}`
export const CODED_SFX = Object.fromEntries(SFX_NAMES.map((n) => [n, [url(n)]])) as Record<SfxName, string[]>
for (const n of SFX_NAMES) registerCoded(url(n), source(n))
