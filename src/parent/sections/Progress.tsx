// The area's Progress section: each game's summary line, its short detail lists (the lessons' levels and achievements)
// and its top mix-ups, read from the raw saves (no other game's
// store is created). Above them: the minutes played per day per game over the last 7 days (the play-time ledger).
import { GAMES, rawSave } from '../registry'
import { lastDays, PLAYTIME_GAMES, type PlaytimeGame } from '../../shared/playtime'

const TOP = 5
const DAYS = 7
/** the ledger's games that have a section here (English only where it can be opened: production shows no English column) */
const COLUMNS = PLAYTIME_GAMES.filter((g) => GAMES.some((p) => p.id === g))
const TITLE: Record<PlaytimeGame, string> = { 'spellquest-he': 'Hebrew Spell Quest', clock: 'Clock', lessons: 'Lessons', spacecat: 'Space Cat', 'spellquest-en': 'English Spell Quest' }
/**
 * A game's summary line ("Stage 2 · runs 5 · best run 9", "Working on: make ten · passed 3 of 31") as facts for the
 * scoreboard strip: a part with a colon before any bracket is "label: value"; otherwise the label is the words before the
 * first number ("best run" 9, "Level" 2 (set 3/5)); a part with neither is a value alone ("Not placed yet").
 */
export function factsOf(line: string): { label: string; value: string }[] {
  const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1)
  return line.split(' · ').map((part) => {
    const colon = part.indexOf(':')
    const bracket = part.indexOf('(')
    if (colon > 0 && (bracket < 0 || colon < bracket)) return { label: cap(part.slice(0, colon)), value: part.slice(colon + 1).trim() }
    const m = /^(.*?)\s+([\d<].*)$/.exec(part)
    return m ? { label: cap(m[1]), value: m[2] } : { label: '', value: part }
  })
}
/** a value's bracketed remark ("2 (set 3/5)") is quiet next to it */
function FactValue({ value }: { value: string }) {
  const at = value.indexOf(' (')
  return at < 0 ? <>{value}</> : <>{value.slice(0, at)}<small>{value.slice(at)}</small></>
}

/** whole minutes, but a short play shows as `<1` rather than as nothing */
const minutes = (ms: number) => (ms <= 0 ? '0' : ms < 60_000 ? '<1' : String(Math.round(ms / 60_000)))

export function ProgressSection() {
  return (
    <div>
      <h3>Minutes played, last 7 days</h3>
      <div className="pa-wide"><table data-playtime>
        <thead><tr><th>Day</th>{COLUMNS.map((g) => <th key={g} className="num">{TITLE[g]}</th>)}</tr></thead>
        <tbody>
          {lastDays(DAYS).map((d) => (
            <tr key={d.day} data-day={d.day}>
              <td>{d.day}</td>
              {COLUMNS.map((g) => <td key={g} data-game={g} className="num">{minutes(d.ms[g])}</td>)}
            </tr>
          ))}
        </tbody>
      </table></div>
      {GAMES.map((g) => {
        const raw = rawSave(g.saveKey)
        const line = g.summary(raw)
        const details = g.details?.(raw) ?? []
        const mix = g.mixups(raw).slice(0, TOP)
        return (
          <div key={g.id} data-progress-game={g.id} className="pa-block">
            <h3>{g.title}</h3>
            {line === null
              ? <p data-summary className="pa-hint">Not played yet.</p>
              : (
                <dl data-summary className="pa-facts">
                  {factsOf(line).map((f, i) => <div key={i}>{f.label && <dt>{f.label}</dt>}<dd><FactValue value={f.value} /></dd></div>)}
                </dl>
              )}
            {details.map((d) => (
              <div key={d.id} data-detail={d.id}>
                <h4 className="pa-sub">{d.title}</h4>
                <ul className="pa-list">{d.items.map((it) => <li key={it}>{it}</li>)}</ul>
              </div>
            ))}
            {mix.length > 0 && (
              <div className="pa-wide"><table data-mixups className="pa-mix">
                <thead><tr><th>Mixed up: asked</th><th>Chose instead</th><th className="num">Times</th></tr></thead>
                <tbody>{mix.map((m) => <tr key={m.asked + '→' + m.chosen}><td>{m.asked}</td><td>{m.chosen}</td><td className="num">{m.n}</td></tr>)}</tbody>
              </table></div>
            )}
          </div>
        )
      })}
    </div>
  )
}
