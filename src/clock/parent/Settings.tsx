// The clock's section in the parent area (src/parent; parent text, English allowed): languages, caption mixes, the level,
// rounds and gears, the feature table with its predicted miss and the top confusions. The frame has the close, boy or
// girl, sound and reset. Every settings change is logged (the changed keys and their new values).
import { useClockStore, type ClockSettings as ClockSettingsT } from '../store'
import { clockTelemetry } from '../telemetry'
import { predictedMistakeRate } from '../../shared/adaptive'
import { featurePrior } from '../logic/rounds'
import type { Lang } from '../logic/phrases'
import type { SectionProps } from '../../parent/types'

const LANG_LABEL: Record<Lang, string> = { he: 'עברית / Hebrew', en: 'English' }

export default function ClockSettings({ goTo }: SectionProps) {
  const s = useClockStore()
  const setSettings = (p: Partial<ClockSettingsT>) => {
    s.setSettings(p)
    clockTelemetry.track('settings', { keys: Object.keys(p), ...p })
  }
  const toggleLang = (l: Lang) => {
    const on = s.settings.langs.includes(l)
    const langs = on ? s.settings.langs.filter((x) => x !== l) : (['he', 'en'] as Lang[]).filter((x) => x === l || s.settings.langs.includes(x))
    if (langs.length) setSettings({ langs })
  }
  const rows = Object.entries(s.tallies).sort(([a], [b]) => a.localeCompare(b))
  const confusions = Object.entries(s.confusions)
    .flatMap(([asked, row]) => Object.entries(row).map(([chosen, n]) => ({ asked, chosen, n })))
    .sort((a, b) => b.n - a.n)
    .slice(0, 10)

  return (
    <div data-clock-settings>
      <h3>Languages</h3>
      {(['he', 'en'] as Lang[]).map((l) => (
        <label key={l} style={{ display: 'block' }}>
          <input type="checkbox" aria-label={LANG_LABEL[l]} checked={s.settings.langs.includes(l)} onChange={() => toggleLang(l)} /> {LANG_LABEL[l]}
        </label>
      ))}
      <h3>Captions</h3>
      <label style={{ display: 'block' }}>
        <input type="checkbox" checked={s.settings.heCursiveMix} onChange={(e) => setSettings({ heCursiveMix: e.target.checked })} /> Hebrew: mix print and cursive
      </label>
      <label style={{ display: 'block' }}>
        <input type="checkbox" checked={s.settings.enCapsMix} onChange={(e) => setSettings({ enCapsMix: e.target.checked })} /> English: mix small letters and CAPITALS
      </label>
      <h3>Progress</h3>
      <dl className="pa-facts" data-clock-progress>
        <div><dt>Level</dt><dd>{s.progress.level}<small> recent new-time answers: {s.progress.newAnswers || '—'}, set rounds: {s.progress.newSetAnswers || '—'}</small></dd></div>
        <div><dt>Rounds</dt><dd>{s.roundNo}</dd></div>
        <div><dt>Gears</dt><dd>{s.gears}</dd></div>
        <div><dt>Workdays</dt><dd>{s.workdays}</dd></div>
        <div><dt>Best streak</dt><dd>{s.bestStreak}</dd></div>
      </dl>
      <div className="pa-wide"><table data-clock-features>
        <thead><tr><th>Feature</th><th className="num">Seen</th><th className="num">Wrong</th><th>Recent</th><th className="num">Predicted miss</th></tr></thead>
        <tbody>
          {rows.map(([f, t]) => (
            <tr key={f} data-feature={f}>
              <td>{f}</td><td className="num">{t.seen ?? 0}</td><td className="num">{t.wrong ?? 0}</td>
              <td style={{ fontFamily: 'monospace' }}>{s.recent[f] ?? ''}</td>
              <td className="num">{Math.round(predictedMistakeRate(t, s.recent[f], featurePrior(f)) * 100)}%</td>
            </tr>
          ))}
        </tbody>
      </table></div>
      <h3>Top confusions</h3>
      <div className="pa-wide"><table className="pa-mix">
        <thead><tr><th>Asked</th><th>Chosen instead</th><th className="num">Times</th></tr></thead>
        <tbody>{confusions.map((c) => <tr key={c.asked + c.chosen}><td>{c.asked}</td><td>{c.chosen}</td><td className="num">{c.n}</td></tr>)}</tbody>
      </table></div>
      <h3>Telemetry</h3>
      <p className="pa-hint">
        Export or clear the clock’s event log in{' '}
        <button type="button" data-goto-data onClick={() => goTo('data')}>Data</button>.
      </p>
    </div>
  )
}
