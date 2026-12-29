import { describe, expect, it } from 'vitest'
import { instantSleeper } from '../shared/sleeper'
import { seeded } from './testkit'
import { BETWEEN_MS, HINT_MS, PlayController, POINTS_CLEAN, RUN_ROUNDS, type EndInfo, type PlayAudio } from './controller'
import { memorySavePort } from './savePort'

const fakeAudio = () => {
  const said: string[][] = []
  const sfx: string[] = []
  const audio: PlayAudio = {
    say: (ids) => { said.push(ids); return Promise.resolve(true) },
    playSfx: (n) => { sfx.push(n); return Promise.resolve() },
    sayAfterSfx: async (p, ids) => { await p; said.push(ids); return true },
    stopAll: () => {},
    quiet: () => Promise.resolve(),
  }
  return { audio, said, sfx }
}

function setup(seed = 1) {
  const save = memorySavePort()
  const a = fakeAudio()
  const sleeper = instantSleeper()
  const events: { e: string; f?: Record<string, unknown> }[] = []
  let end: EndInfo | undefined
  const ctl = new PlayController({ save, audio: a.audio, sleeper, rng: seeded(seed), track: (e, f) => events.push({ e, f }), onEnd: (i) => { end = i } })
  return { ctl, save, a, sleeper, events, end: () => end }
}

/** pops every right ball of the open pop round */
function solve(ctl: PlayController) {
  const r = ctl.getView().round!
  for (const b of r.balls.filter((x) => x.right)) ctl.pop(b.key)
}

describe('the play flow', () => {
  it('asks the round by voice at once, and lets him play while it is said', () => {
    const { ctl, a } = setup()
    ctl.start()
    const v = ctl.getView()
    expect(v.phase).toBe('play')
    expect(v.round?.mode).toBe('popName')
    expect(a.said[0]).toEqual(['lp-pop-the', v.round!.voice])
  })

  it('a right round is saved as right and pays points', async () => {
    const { ctl, save, sleeper } = setup()
    ctl.start()
    const id = ctl.getView().round!.target
    solve(ctl)
    expect(ctl.getView().points).toBe(POINTS_CLEAN)
    expect(save.get().stats[id]).toMatchObject({ seen: 1, wrong: 0 })
    await sleeper.sleep(BETWEEN_MS * 10)
    expect(ctl.getView().roundNo).toBe(2)
  })

  it('a wrong pop is a mistake once: the round pays less, the confusion is kept, the letter comes back', async () => {
    const { ctl, save, sleeper } = setup()
    ctl.start()
    const r = ctl.getView().round!
    const wrong = r.balls.find((b) => !b.right)!
    ctl.pop(wrong.key)
    expect(ctl.getView().mood).toBe('oops')
    expect(ctl.getView().burst).toContain(wrong.key)
    solve(ctl)
    expect(save.get().stats[r.target].wrong).toBe(1)
    expect(save.get().confusions[r.target]?.[wrong.item]).toBe(1)
    expect(ctl.getView().points).toBe(5)
    await sleeper.sleep(10_000)
    expect(save.get().spacing.rehearsals.some((x) => x.fact === r.target)).toBe(true)
  })

  it('plays a whole run, ends it, and saves the points', async () => {
    const { ctl, save, sleeper, end, events } = setup(3)
    ctl.start()
    for (let i = 0; i < RUN_ROUNDS; i++) {
      const r = ctl.getView().round!
      if (r.mode === 'matchPairs') for (const id of r.items) ctl.merge(`${id}-l`, `${id}-u`)
      else if (r.mode === 'memory') for (const id of r.items) { ctl.flip(`${id}-l`); ctl.flip(`${id}-u`) }
      else if (r.mode === 'trace' || r.mode === 'draw') ctl.drawn()
      else solve(ctl)
      await sleeper.sleep(10_000)
    }
    expect(ctl.getView().phase).toBe('done')
    expect(end()).toMatchObject({ rounds: RUN_ROUNDS, right: RUN_ROUNDS })
    expect(save.get().runs).toBe(1)
    expect(save.get().totalPoints).toBe(RUN_ROUNDS * POINTS_CLEAN)
    expect(events.filter((e) => e.e === 'round')).toHaveLength(RUN_ROUNDS)
  })

  it('glows the right balls after a while without a pop, and a hinted round is not "right"', async () => {
    const { ctl, save, sleeper } = setup()
    ctl.start()
    const id = ctl.getView().round!.target
    await sleeper.sleep(HINT_MS + 100)
    expect(ctl.getView().hint).toBe(true)
    solve(ctl)
    expect(save.get().stats[id].wrong).toBe(1)
  })

  it('a pause stops the clock of the round and loses nothing', async () => {
    const { ctl, sleeper } = setup()
    ctl.start()
    ctl.pause()
    await sleeper.sleep(HINT_MS * 3)
    expect(ctl.getView().hint).toBe(false)
    ctl.pop(ctl.getView().round!.balls[0].key)
    expect(ctl.getView().popped).toEqual([])
    ctl.resume()
    expect(ctl.getView().paused).toBe(false)
  })
})
