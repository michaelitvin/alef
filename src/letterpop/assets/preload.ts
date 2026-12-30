// Letter Pop's preload (src/shared/shell/preload.ts): the pictures load and decode before play; the voice files warm in the background.
import { createPreloader } from '../../shared/shell/preload'
import { preloadSfx } from '../audio/letterPopAudio'
import { VOICE_URLS } from './audioFiles'
import { CATS, IMAGES } from './images'

const PICTURES: Record<string, string> = { sky: IMAGES.sky, orb: IMAGES.orb, ...Object.fromEntries(Object.entries(CATS).map(([k, u]) => [`cat-${k}`, u])) }
export const preloadLetterPop = createPreloader({ fonts: [], images: PICTURES, voices: VOICE_URLS, sfx: preloadSfx })
