// Letter Pop's pictures: its five cats, and the English course's sky and orb (reused, not copied).
import sky from '../../spellquest/english/assets/img/bg-sky.webp'
import orb from '../../spellquest/english/assets/img/s-orb.webp'
import drawing from './img/cat-drawing.webp'
import happy from './img/cat-happy.webp'
import idle from './img/cat-idle.webp'
import oops from './img/cat-oops.webp'
import pounce from './img/cat-pounce.webp'

export type Pose = 'idle' | 'happy' | 'pounce' | 'oops' | 'drawing'
export const CATS: Record<Pose, string> = { idle, happy, pounce, oops, drawing }
/** the cat sprites' shape (one common crop), width / height */
export const CAT_ASPECT = 521 / 640
export const IMAGES = { sky, orb }
