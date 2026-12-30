// Letter Pop's audio: one instance of the shared game-audio kit with its tables and numbers. The voice is files
// (the letter names and sounds of the English course, and Letter Pop's own lines); the effects are coded takes.
// Two audio events never touch: a line waits for the effect before it (SFX_TO_VOICE_MS).
import { createGameAudio } from '../../shared/gameAudio/kit'
import { effectsOn } from '../../shared/gameAudio/output'
import { VOICE_URLS } from '../assets/audioFiles'
import { CODED_SFX, SFX_GAIN, type SfxName } from './sfx'

/** a voice line starts this long after the effect before it ends */
export const SFX_TO_VOICE_MS = 400

const kit = createGameAudio<SfxName, 'none'>({
  game: 'letterpop',
  voices: VOICE_URLS,
  sfx: CODED_SFX,
  sfxVolume: SFX_GAIN,
  musicVol: 0.3,
  duckVol: 0.1,
  musicFadeInMs: 600,
  gapMs: 120,
  lineTimeoutMs: 9000,
  sfxTimeoutMs: 4000,
})

const wait = (ms: number) => new Promise<void>((r) => window.setTimeout(r, ms))

let lastVoice: Promise<unknown> = Promise.resolve()
/** Says voice ids one after the other (after anything queued); true when all were heard. A missing file: false, at once. */
export function say(ids: string[]): Promise<boolean> {
  const p = kit.sayParts(ids.map((id) => ({ id })))
  lastVoice = Promise.all([lastVoice, p])
  return p
}

let lastEffect: Promise<void> = Promise.resolve()
/** plays an effect; resolves when it ends (at once when effects are off on the device) */
export function playSfx(name: SfxName): Promise<void> {
  void effectsOn()
  const p = kit.playSfx(name)
  lastEffect = Promise.all([lastEffect, p]).then(() => {})
  return p
}

/** waits for the effect's end and SFX_TO_VOICE_MS, then says the ids, unless `still()` says the screen has gone */
export async function sayAfterSfx(sfx: Promise<void>, ids: string[], still: () => boolean = () => true): Promise<boolean> {
  await sfx
  await wait(SFX_TO_VOICE_MS)
  return still() ? say(ids) : false
}

/** a pause or leaving: the voice stops, its queue too */
export const stopAll = (): void => kit.stopVoice()

/** resolves when every line asked for so far and the last effect have ended (a stop ends them too) */
export async function quiet(): Promise<void> {
  for (;;) {
    const voice = lastVoice, effect = lastEffect
    await Promise.all([voice, effect])
    if (voice === lastVoice && effect === lastEffect) return
  }
}

export const preloadSfx = (): void => kit.preloadSfx()
