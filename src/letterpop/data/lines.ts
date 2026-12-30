// The voice lines of Letter Pop, besides the letter names and sounds (content/items.ts). Every one is a STUB until the
// parent reviews a real take (asset-sources/letterpop/STUBS.md). The texts are the first draft for the voice rules
// (docs/minigame-rules/voice-wording.md): short, in the feminine where the game speaks to a girl is a later pass.
// Erasable TypeScript, data only: the stub script reads it.

export interface Line { id: string; text: string }

export const LINES: readonly Line[] = [
  { id: 'lp-pop-the', text: 'Pop the' },
  { id: 'lp-pop-it', text: 'Pop it!' },
  { id: 'lp-draw-the', text: 'Draw the' },
  { id: 'lp-trace-the', text: 'Trace the' },
  { id: 'lp-other-small', text: 'Now pop the small letters.' },
  { id: 'lp-other-capital', text: 'Now pop the capital letters.' },
  { id: 'lp-find-pairs', text: 'Find the pairs.' },
  { id: 'lp-big-little', text: 'Big and little!' },
  { id: 'lp-flip', text: 'Find two that match.' },
  { id: 'lp-yes-1', text: 'Yes!' },
  { id: 'lp-yes-2', text: 'Great!' },
  { id: 'lp-yes-3', text: 'You got it!' },
  { id: 'lp-try-again', text: 'Try again.' },
  { id: 'lp-look-again', text: 'Look again.' },
]

/** How a TTS voice should SAY a letter's name (the letter alone is read as a word or a sound) */
export const LETTER_NAME_TEXT: Record<string, string> = {
  a: 'ay', b: 'bee', c: 'see', d: 'dee', e: 'ee', f: 'eff', g: 'jee', h: 'aitch', i: 'eye', j: 'jay', k: 'kay', l: 'el', m: 'em',
  n: 'en', o: 'oh', p: 'pee', q: 'cue', r: 'ar', s: 'ess', t: 'tee', u: 'you', v: 'vee', w: 'double you', x: 'ex', y: 'why', z: 'zee',
}

/**
 * How a TTS voice should say the sound of a pair (a respelling, not the letters). Best guesses: a text-to-speech voice cannot
 * make a bare "sh" or "nk" well, so these are the ones to listen to first (tools/voice-editor).
 */
export const PAIR_TEXT: Record<string, string> = {
  sh: 'shh', ch: 'chuh', th: 'thuh', wh: 'wuh', qu: 'kwuh', ck: 'kuh', ng: 'ung', nk: 'ink',
  ee: 'ee', oo: 'oo', oa: 'oh', ow: 'ow', ou: 'ow', oi: 'oy', oy: 'oy', aw: 'aw', ai: 'ay', ay: 'ay', ea: 'ee', igh: 'eye',
}

/** How a TTS voice should say a sequence: the pair's sound, then the vowel's sound */
export const SEQ_TEXT: Record<string, string> = {
  sha: 'shah', she: 'sheh', shi: 'shih', sho: 'shoh', shu: 'shuh',
  cha: 'chah', che: 'cheh', chi: 'chih', cho: 'choh', chu: 'chuh',
  tha: 'thah', the: 'theh', thi: 'thih', tho: 'thoh', thu: 'thuh',
}
