// The play flow of one run, framework-free: the rounds, what each tap or drop does, the voice order, the hint and the time
// (every wait through a Sleeper), the save and the telemetry. The React view reads `getView()`; it sends `pop`, `merge`,
// `flip`, `strokeWrong` and `drawn`. A run is RUN_ROUNDS rounds; there are no hearts: a mistake is a gentle "oops", and the
// letter comes back later (shared/spacing.ts).
import type { Rng } from '../shared/adaptive'
import type { Sleeper } from '../shared/sleeper'
import type { Mark } from '../shared/spacing'
import type { Pose } from './assets/images'
import { itemOf } from './content/items'
import type { SfxName } from './audio/sfx'
import { chooseMode, modesFor } from './logic/modes'
import { pickTarget } from './logic/pick'
import { praiseOf, promptOf } from './logic/prompts'
import { makeRound, type Round } from './logic/rounds'
import { ballSpeed } from './logic/speed'
import { predicted } from './logic/state'
import type { Mode } from './logic/types'
import type { LetterPopSavePort } from './savePort'

export const RUN_ROUNDS = 8
/** the modes that play on the drifting field */
const POP_MODES: readonly string[] = ['popName', 'popSound', 'otherCase']
/** points: a round with no mistake, and a round with one */
export const POINTS_CLEAN = 10, POINTS_HELPED = 5
/** no right pop for this long: the right balls glow and the voice says "look again" */
export const HINT_MS = 12_000
/** no progress for this long: the round is a time-out (the letter comes back) */
export const TIMEOUT_MS = 45_000
/** wrong strokes after which the traced outline shows even in draw mode */
export const WRITE_HINT_STROKES = 3
/** a wrong pair of cards turns back after this long */
export const FLIP_BACK_MS = 900
/** the pause between a round's feedback and the next round */
export const BETWEEN_MS = 500

export interface PlayAudio {
  say(ids: string[]): Promise<boolean>
  playSfx(name: SfxName): Promise<void>
  sayAfterSfx(sfx: Promise<void>, ids: string[], still?: () => boolean): Promise<boolean>
  stopAll(): void
  quiet(): Promise<void>
}

export interface CardView { key: string; item: string; text: string; state: 'down' | 'up' | 'match' }

export interface PlayView {
  phase: 'play' | 'between' | 'done'
  paused: boolean
  round?: Round
  /** a new round gets a new number: the views start their balls afresh */
  roundNo: number
  rounds: number
  points: number
  mood: Pose
  /** pop rounds: the right balls popped; and the wrong ones, which burst */
  popped: string[]
  burst: string[]
  /** the ball field's number: it stays the same while pop rounds follow each other (the balls that are left stay, new ones float in) */
  fieldNo: number
  /** match rounds: the items whose two balls are joined */
  matched: string[]
  /** memory rounds */
  cards: CardView[]
  /** the right balls glow */
  hint: boolean
  /** draw modes: the strokes that did not fit the letter */
  wrongStrokes: number
  /** screen heights per second */
  speed: number
}

export interface EndInfo { points: number; newBest: boolean; rounds: number; right: number }

export interface Deps {
  save: LetterPopSavePort
  audio: PlayAudio
  track: (event: string, fields?: Record<string, unknown>) => void
  setRun?: (n: number) => void
  flush?: () => void
  sleeper: Sleeper
  rng: Rng
  onEnd: (info: EndInfo) => void
}

const IDLE_VIEW: PlayView = { phase: 'between', paused: false, roundNo: 0, rounds: RUN_ROUNDS, points: 0, mood: 'idle', popped: [], burst: [], fieldNo: 0, matched: [], cards: [], hint: false, wrongStrokes: 0, speed: 0.06 }

export class PlayController {
  private view: PlayView = IDLE_VIEW
  private listeners = new Set<() => void>()
  /** a new number for each round (and on pause/destroy): a continuation of an older one stops */
  private token = 0
  private dead = false
  private mode?: Mode
  private cancels: (() => void)[] = []
  private roundStart = 0
  private mistakes = 0
  private helped = false
  private tapped?: string
  private right = 0
  private open: string[] = []
  private busyFlip = false
  private runNo = 0
  private serial = 0

  constructor(private d: Deps) {}

  subscribe = (fn: () => void) => { this.listeners.add(fn); return () => { this.listeners.delete(fn) } }
  getView = (): PlayView => this.view
  private set(p: Partial<PlayView>) { this.view = { ...this.view, ...p }; for (const l of [...this.listeners]) l() }

  start(): void {
    this.runNo = this.d.save.get().runs + 1
    this.d.setRun?.(this.runNo)
    this.d.track('run-start', { run: this.runNo, known: Object.keys(this.d.save.get().stats).length })
    this.set({ ...IDLE_VIEW })
    void this.nextRound()
  }

  private still(my: number) { return !this.dead && this.token === my && !this.view.paused }
  private clearTimers() { for (const c of this.cancels.splice(0)) c() }

  private async nextRound(): Promise<void> {
    if (this.dead) return
    if (this.view.roundNo >= RUN_ROUNDS) return this.end()
    const my = ++this.token
    this.clearTimers()
    const s = this.d.save.get()
    const id = pickTarget(s, this.d.rng, (x) => modesFor(s, x).length > 0)
    const mode = chooseMode(s, id, this.d.rng, this.mode)
    this.mode = mode
    // a pop round that follows a pop round keeps the balls that are still on the field and only adds the missing ones
    const prev = this.view.round
    const keeps = !!prev && POP_MODES.includes(prev.mode) && POP_MODES.includes(mode)
    const carry = keeps ? prev.balls.filter((b) => !this.view.popped.includes(b.key) && !this.view.burst.includes(b.key)) : []
    const round = makeRound(s, mode, id, this.d.rng, carry, ++this.serial)
    this.mistakes = 0
    this.helped = false
    this.tapped = undefined
    this.open = []
    this.busyFlip = false
    this.roundStart = this.d.sleeper.now()
    const writing = mode === 'trace' || mode === 'draw'
    this.set({
      phase: 'play', round, roundNo: this.view.roundNo + 1, fieldNo: keeps ? this.view.fieldNo : this.view.fieldNo + 1, mood: writing ? 'drawing' : 'idle', popped: [], burst: [], matched: [], hint: false, wrongStrokes: 0,
      cards: mode === 'memory' ? round.balls.map((b) => ({ key: b.key, item: b.item, text: b.text, state: 'down' as const })) : [],
      speed: ballSpeed(predicted(s, id), writing),
    })
    this.armTimers(my)
    // the child may play while the question is spoken (action rule): the question is not awaited
    void this.d.audio.say(promptOf(round))
  }

  private armTimers(my: number) {
    this.cancels.push(this.d.sleeper.after(HINT_MS, () => {
      if (!this.still(my) || this.view.phase !== 'play') return
      this.helped = true
      this.set({ hint: true })
      void this.d.audio.say(['lp-look-again'])
    }))
    this.cancels.push(this.d.sleeper.after(TIMEOUT_MS, () => { if (this.still(my) && this.view.phase === 'play') void this.finish('t', my) }))
  }

  /** a tap on a ball (a pop round) */
  pop(key: string): void {
    const v = this.view
    const r = v.round
    if (!r || v.phase !== 'play' || v.paused || v.popped.includes(key) || v.burst.includes(key)) return
    if (r.mode !== 'popName' && r.mode !== 'popSound' && r.mode !== 'otherCase' && r.mode !== 'trace' && r.mode !== 'draw') return
    const ball = r.balls.find((b) => b.key === key)
    if (!ball) return
    const my = this.token
    if (ball.right) {
      const popped = [...v.popped, key]
      this.set({ popped, mood: 'pounce' })
      void this.d.audio.playSfx('pop')
      this.d.sleeper.after(450, () => { if (this.still(my) && this.view.mood === 'pounce') this.set({ mood: r.mode === 'trace' || r.mode === 'draw' ? 'drawing' : 'idle' }) })
      if (r.balls.filter((b) => b.right).every((b) => popped.includes(b.key))) void this.finish(this.mistakes === 0 && !this.helped ? 'o' : 'x', my)
    } else {
      this.mistakes++
      this.tapped ??= ball.item
      this.set({ burst: [...v.burst, key], mood: 'oops' })
      void this.d.audio.sayAfterSfx(this.d.audio.playSfx('wrong'), [r.voice], () => this.still(my))
      this.d.sleeper.after(900, () => { if (this.still(my) && this.view.mood === 'oops') this.set({ mood: 'idle' }) })
    }
  }

  /** match rounds: ball `a` dropped on ball `b` */
  merge(a: string, b: string): void {
    const v = this.view
    const r = v.round
    if (!r || r.mode !== 'matchPairs' || v.phase !== 'play' || v.paused) return
    const ba = r.balls.find((x) => x.key === a), bb = r.balls.find((x) => x.key === b)
    if (!ba || !bb || ba === bb || v.matched.includes(ba.item) || v.matched.includes(bb.item)) return
    const my = this.token
    if (ba.item === bb.item && ba.case !== bb.case) {
      const matched = [...v.matched, ba.item]
      this.set({ matched, mood: 'happy' })
      void this.d.audio.sayAfterSfx(this.d.audio.playSfx('merge'), [itemOf(ba.item).voice], () => this.still(my))
      this.d.sleeper.after(700, () => { if (this.still(my) && this.view.mood === 'happy' && this.view.phase === 'play') this.set({ mood: 'idle' }) })
      if (matched.length === r.items.length) void this.finish(this.mistakes === 0 && !this.helped ? 'o' : 'x', my)
    } else {
      this.mistakes++
      this.tapped ??= bb.item === r.target ? ba.item : bb.item
      this.set({ mood: 'oops' })
      void this.d.audio.playSfx('wrong')
      this.d.sleeper.after(900, () => { if (this.still(my) && this.view.mood === 'oops') this.set({ mood: 'idle' }) })
    }
  }

  /** memory rounds: a tap on a card */
  flip(key: string): void {
    const v = this.view
    const r = v.round
    if (!r || r.mode !== 'memory' || v.phase !== 'play' || v.paused || this.busyFlip) return
    const card = v.cards.find((c) => c.key === key)
    if (!card || card.state !== 'down') return
    const my = this.token
    void this.d.audio.playSfx('flip')
    void this.d.audio.say([itemOf(card.item).voice])
    const cards = v.cards.map((c) => (c.key === key ? { ...c, state: 'up' as const } : c))
    this.open = [...this.open, key]
    if (this.open.length < 2) { this.set({ cards }); return }
    const [k1, k2] = this.open
    const c1 = cards.find((c) => c.key === k1)!, c2 = cards.find((c) => c.key === k2)!
    this.open = []
    if (c1.item === c2.item) {
      const done = cards.map((c) => (c.key === k1 || c.key === k2 ? { ...c, state: 'match' as const } : c))
      this.set({ cards: done, mood: 'happy' })
      void this.d.audio.playSfx('merge')
      this.d.sleeper.after(700, () => { if (this.still(my) && this.view.mood === 'happy' && this.view.phase === 'play') this.set({ mood: 'idle' }) })
      if (done.every((c) => c.state === 'match')) void this.finish(this.mistakes <= r.items.length && !this.helped ? 'o' : 'x', my)
    } else {
      this.mistakes++
      this.tapped ??= c2.item
      this.busyFlip = true
      this.set({ cards, mood: 'oops' })
      this.d.sleeper.after(FLIP_BACK_MS, () => {
        this.busyFlip = false
        if (!this.still(my)) return
        this.set({ cards: this.view.cards.map((c) => (c.key === k1 || c.key === k2 ? { ...c, state: 'down' as const } : c)), mood: 'idle' })
      })
    }
  }

  /** draw modes: a stroke that did not fit the letter */
  strokeWrong(): void {
    const v = this.view
    if (v.phase !== 'play' || (v.round?.mode !== 'trace' && v.round?.mode !== 'draw')) return
    this.mistakes++
    this.set({ wrongStrokes: v.wrongStrokes + 1, mood: 'oops' })
    void this.d.audio.playSfx('wrong')
    const my = this.token
    this.d.sleeper.after(700, () => { if (this.still(my) && this.view.mood === 'oops') this.set({ mood: 'drawing' }) })
  }

  /** draw modes: the letter is complete: its ball pops */
  drawn(): void {
    const r = this.view.round
    if (!r || (r.mode !== 'trace' && r.mode !== 'draw') || this.view.phase !== 'play') return
    const right = r.balls.find((b) => b.right)!
    // up to one wrong stroke is forgiven (a near miss, rule); a hint ends the "clean" round
    if (this.mistakes <= 1) this.mistakes = 0
    this.pop(right.key)
  }

  /** the speaker button: ask the round again */
  replay(): void {
    const r = this.view.round
    if (r && this.view.phase === 'play') void this.d.audio.say(promptOf(r))
  }

  private async finish(mark: Mark, my: number): Promise<void> {
    const r = this.view.round
    if (!r || this.token !== my || this.view.phase !== 'play') return
    this.clearTimers()
    this.set({ phase: 'between' })
    const ms = this.d.sleeper.now() - this.roundStart
    this.d.save.answer(r.target, mark, { tapped: this.tapped, mode: r.mode, rng: this.d.rng })
    this.d.track('round', { item: r.target, mode: r.mode, result: mark === 'o' ? 'right' : mark === 't' ? 'timeout' : 'wrong', ms, mistakes: this.mistakes, helped: this.helped, ...(this.tapped ? { tapped: this.tapped } : {}) })
    if (mark === 't') {
      this.set({ mood: 'oops' })
      await this.d.audio.say([r.voice])
    } else {
      if (mark === 'o') this.right++
      const points = this.view.points + (mark === 'o' ? POINTS_CLEAN : POINTS_HELPED)
      this.set({ points, mood: 'happy' })
      await this.d.audio.sayAfterSfx(this.d.audio.playSfx('win'), praiseOf(this.d.rng), () => this.still(my))
    }
    if (!this.still(my)) return
    await this.d.audio.quiet()
    await this.d.sleeper.sleep(BETWEEN_MS)
    if (this.still(my)) void this.nextRound()
  }

  private end(): void {
    const { newBest } = this.d.save.endRun(this.view.points)
    this.d.track('run-end', { run: this.runNo, points: this.view.points, right: this.right, rounds: RUN_ROUNDS })
    this.d.flush?.()
    this.set({ phase: 'done' })
    this.d.onEnd({ points: this.view.points, newBest, rounds: RUN_ROUNDS, right: this.right })
  }

  /** the pause button, or a page that hides: the voice stops, the round waits as it is */
  pause(): void {
    if (this.view.paused || this.view.phase === 'done') return
    this.d.audio.stopAll()
    this.clearTimers()
    this.set({ paused: true })
  }

  /** after a pause: the round goes on (a round that was between rounds starts the next one) */
  resume(): void {
    if (!this.view.paused) return
    this.set({ paused: false })
    if (this.view.phase === 'between') void this.nextRound()
    else this.armTimers(this.token)
  }

  /** the page goes away mid-run: the run is abandoned (nothing is saved for the round that was open) */
  pageHide(): void { this.d.track('abandon', { run: this.runNo, round: this.view.roundNo }); this.d.flush?.() }
  leave(): void { this.pageHide(); this.destroy() }
  destroy(): void { this.dead = true; this.token++; this.clearTimers(); this.d.audio.stopAll() }
}
