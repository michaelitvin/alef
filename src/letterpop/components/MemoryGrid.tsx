// Memory flip: cards face down; a tap turns one over and the voice says the letter's name. Two that match stay face up.
import type { CardView } from '../controller'
import { TEST_HOOKS } from '../testHooks'
import { glyphScale } from './Ball'

export function MemoryGrid({ cards, hint, width, height, onFlip }: { cards: CardView[]; hint: boolean; width: number; height: number; onFlip: (key: string) => void }) {
  const n = cards.length
  const cols = width >= height ? (n <= 4 ? 2 : n <= 6 ? 3 : 4) : n <= 4 ? 2 : 3
  const rows = Math.ceil(n / cols)
  const gap = 14
  const cw = Math.min(150, Math.floor((width - gap * (cols + 1)) / cols))
  const ch = Math.min(Math.round(cw * 1.2), Math.floor((height - gap * (rows + 1)) / rows))
  return (
    <div className="lp-memory" style={{ width, height, gridTemplateColumns: `repeat(${cols}, ${cw}px)`, gridAutoRows: `${ch}px`, gap }}>
      {cards.map((c) => (
        <button key={c.key} type="button" className="lp-card" data-state={c.state} data-card={c.key} data-item={TEST_HOOKS ? c.item : undefined} data-hint={hint && c.state === 'down' ? '' : undefined}
          onPointerDown={(e) => { e.preventDefault(); onFlip(c.key) }}>
          {c.state === 'down'
            ? <svg viewBox="0 0 24 24" width={cw * 0.4} height={cw * 0.4} aria-hidden="true"><path d="M12 2l3 7 7 .6-5.3 4.7 1.7 7.2L12 17.8 5.6 21.5l1.7-7.2L2 9.6 9 9z" fill="#f6d57a" opacity=".85" /></svg>
            : <span className="lp-glyph lp-card-glyph" style={{ fontSize: cw * glyphScale(c.text) * 1.15 }}>{c.text}</span>}
        </button>
      ))}
    </div>
  )
}
