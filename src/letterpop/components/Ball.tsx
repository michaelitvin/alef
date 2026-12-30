// One ball: the English course's orb with the letter on it. The learning content is the strongest thing on it: white, with
// a dark outline (rule: Glyphs). A pair or a sequence is set smaller so that it fits the orb.
import { IMAGES } from '../assets/images'

/** the glyph's size as a share of the ball: one letter large, longer text smaller */
export const glyphScale = (text: string): number => (text.length <= 1 ? 0.56 : text.length === 2 ? 0.44 : text.length === 3 ? 0.34 : 0.28)

export function Ball({ text, size, className = '' }: { text: string; size: number; className?: string }) {
  return (
    <div className={`lp-ball ${className}`.trim()} style={{ width: size, height: size }}>
      <img src={IMAGES.orb} alt="" draggable={false} />
      <span className="lp-glyph" style={{ fontSize: size * glyphScale(text) }}>{text}</span>
    </div>
  )
}
