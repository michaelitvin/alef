// Letter Pop's section in the parent area (parent text: English is allowed): what he knows, what he is working on, which
// groups are open, and what comes next. There are no switches: the game decides from his answers (the rules say: all
// content on, the adaptive rules choose; the parent's switches only turn content off, and none is needed yet).
import type { SectionProps } from '../../parent/types'
import { ITEMS } from '../content/items'
import { DEFAULT_GROUPS } from '../logic/order'
import { isKnown, openGroups, upperOpen } from '../logic/state'
import { useLetterPopStore } from '../store'

const textOf = (id: string) => ITEMS.find((i) => i.id === id)?.lower ?? id

export default function LetterPopSettings({ goTo }: SectionProps) {
  const s = useLetterPopStore()
  const open = openGroups(s)
  return (
    <section data-letterpop-settings>
      <p>
        The game asks the letters in a set order (a m s t p n, then i o u e, then the rest) and decides from his answers when to open the
        next group. A group opens when he knows all but one of the last one; ten right answers in a row open the next group at once.
        Upper case starts after four known items{upperOpen(s) ? ' (open now)' : ''}.
      </p>
      <ul>
        {DEFAULT_GROUPS.slice(0, Math.min(DEFAULT_GROUPS.length, open + 1)).map((g, i) => (
          <li key={i}>
            Group {i + 1}{i >= open ? ' (next)' : ''}:{' '}
            {g.map((id) => <span key={id} style={{ marginInlineEnd: 8, fontWeight: isKnown(s, id) ? 700 : 400, opacity: i >= open ? 0.5 : 1 }}>{textOf(id)}</span>)}
          </li>
        ))}
      </ul>
      <p>Bold: known. The telemetry export is in the <button type="button" onClick={() => goTo('data')}>Data</button> section; a script (scripts/letterpop/analyse.ts) reads it.</p>
    </section>
  )
}
