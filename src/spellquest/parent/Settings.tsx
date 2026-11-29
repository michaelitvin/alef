// Spell Quest's section in the parent area (src/parent; parent text, English allowed): the stage, the "open Spell Quest" placement
// control, drawing, the shopping range and the money table, the per-screen, letter and vowel tables, the top mix-ups,
// the tower's history and the flight speed. The frame has the close, boy or girl, sound, reset and developer tools.
import { useSpellQuestStore, type SpellQuestSettings } from '../store'
import { spellQuestTelemetry } from '../telemetry'
import { setNumberRange, useNumberRange } from '../../shared/numberRange'
import { ITEMS } from '../logic/content'
import { HEBREW_STAGES } from '../logic/run'
import type { SectionProps } from '../../parent/types'
import { TowerHistory } from './TowerHistory'

const STAGE_NAME = ['', 'letters', 'plain syllables', 'the dot changes the sound', 'words on doors']
const name = (id: string) => ITEMS.find((i) => i.id === id)?.glyph ?? id

export default function SpellQuestSettings({ goTo }: SectionProps) {
  const s = useSpellQuestStore()
  const range = useNumberRange()
  const setSettings = (p: Partial<SpellQuestSettings>) => { s.setSettings(p); spellQuestTelemetry.track('settings', { keys: Object.keys(p), ...p }) }
  const rows = (prefix: string) => Object.entries(s.tallies).filter(([k]) => k.startsWith(prefix))
    .map(([k, t]) => ({ k: k.slice(prefix.length), seen: t.seen ?? 0, wrong: t.wrong ?? 0 }))
    .filter((r) => prefix !== 'l:' || ITEMS.some((i) => i.id === r.k))
    .sort((a, b) => b.wrong / Math.max(1, b.seen) - a.wrong / Math.max(1, a.seen))
  const conf = (c: Record<string, Record<string, number>>) => Object.entries(c)
    .flatMap(([a, row]) => Object.entries(row).map(([b, n]) => ({ a, b, n }))).sort((x, y) => y.n - x.n).slice(0, 10)
  const table = (r: { k: string; seen: number; wrong: number }[], label: (k: string) => string) => (
    <div className="pa-wide"><table>
      <thead><tr><th style={{ textAlign: 'left' }}>Item</th><th className="num">Seen</th><th className="num">Wrong / near</th></tr></thead>
      <tbody>{r.map((x) => <tr key={x.k}><td>{label(x.k)}</td><td className="num">{x.seen}</td><td className="num">{x.wrong}</td></tr>)}</tbody>
    </table></div>
  )
  return (
    <div data-spellquest-settings>
      <p className="pa-lead" data-stage-line>{s.screensOpen === false ? 'Stage 0: the tower alone; the minigames open when its marks are mastered.' : <>Stage {s.stage.stage}: {STAGE_NAME[s.stage.stage]}.{s.stage.stage >= HEBREW_STAGES.maxStage && <span data-last-stage> This is the last stage: each run now gives more time to drawing and to the word doors, and more rounds to the letters and vowels he mixes up.</span>}</>}</p>
      <dl className="pa-facts">
        <div><dt>Runs</dt><dd>{s.runs}</dd></div>
        <div><dt>Best run</dt><dd>{s.bestRun}<small> right answers</small></dd></div>
        <div><dt>Crystals</dt><dd>{s.crystals}</dd></div>
        <div><dt>Flight bosses beaten</dt><dd>{(s.bossesBeaten ?? []).join(', ') || 'none yet'}</dd></div>
      </dl>
      {s.screensOpen === false && (
        <p data-open-book>
          <label>
            <input type="checkbox" data-setting-open-book checked={false}
              onChange={() => { s.markScreensOpen(); spellQuestTelemetry.track('book-open', { by: 'parent', stars: s.totalStars }) }} /> Already knows
            nikkud: open Spell Quest (its minigames join the tower in the run)
          </label>
        </p>
      )}
      <h3>Drawing letters</h3>
      <p>
        <label><input type="checkbox" data-setting-drawing checked={!!s.settings.drawing} onChange={(e) => setSettings({ drawing: e.target.checked })} /> Drawing screens in the game</label>{' '}
        <button type="button" data-goto-dev onClick={() => goTo('developer')}>Stroke review and test board (Developer)</button>
      </p>
      <p className="pa-hint">
        Two drawing screens, after the doors: one in print, one in handwriting. They teach stroke order. Drawing is on by
        default; the stroke review shows which letters you checked (<span data-stroke-count>{Object.keys(s.strokeMarks ?? {}).length}</span> of 54 checked).
      </p>
      <h3>Number range for shopping</h3>
      <p>
        {([10, 100, 1000] as const).map((r) => (
          <label key={r} style={{ marginRight: 14 }}>
            <input type="radio" name="d2-range" data-range={r} checked={range === r} onChange={() => { setNumberRange(r); setSettings({ range: r }) }} /> Up to {r}
          </label>
        ))}
      </p>
      <p className="pa-hint">
        At the merchant he pays the exact price of a potion (a heart) from his coins. The range sets the coin values and
        the highest price: up to 10 (coins 1, 2, 5, 10), up to 100 (also 20, 50), up to 1000 (also 100, 200, 500).
      </p>
      <h3>Money</h3>
      <div className="pa-wide"><table data-money>
        <tbody>
          <tr><td>Merchant visits</td><td className="num" data-money-visits>{s.merchant?.visits ?? 0}</td></tr>
          <tr><td>Potions bought</td><td className="num" data-money-purchases>{s.merchant?.purchases ?? 0}</td></tr>
          <tr><td>Declined (✗)</td><td className="num" data-money-declines>{s.merchant?.declines ?? 0}</td></tr>
          <tr><td>Tries that were not enough</td><td className="num" data-money-short>{s.merchant?.short ?? 0}</td></tr>
          <tr><td>Tries that were too much</td><td className="num" data-money-over>{s.merchant?.over ?? 0}</td></tr>
          <tr><td>Hints</td><td className="num" data-money-hints>{s.merchant?.hints ?? 0}</td></tr>
          <tr><td>Coin level</td><td className="num" data-money-level>{s.merchant?.level ?? 0}</td></tr>
        </tbody>
      </table></div>
      <p className="pa-hint">Coin level: 0 means one or two coins make the price; 1, three or more; 2, and a coin that is too big.</p>
      <h3>By screen</h3>
      {table(rows('sc:'), (k) => k)}
      <h3>By letter (hardest first)</h3>
      {table(rows('l:'), name)}
      <h3>By vowel</h3>
      {table(rows('v:'), (k) => k)}
      <h3>Top mix-ups</h3>
      <div className="pa-wide"><table className="pa-mix">
        <thead><tr><th>Asked</th><th>Chosen instead</th><th className="num">Times</th></tr></thead>
        <tbody>
          {conf(s.confusions.letters).map((x) => <tr key={`l${x.a}${x.b}`}><td>{name(x.a)}</td><td>{name(x.b)}</td><td className="num">{x.n}</td></tr>)}
          {conf(s.confusions.vowels).map((x) => <tr key={`v${x.a}${x.b}`}><td>vowel {x.a}</td><td>{x.b}</td><td className="num">{x.n}</td></tr>)}
        </tbody>
      </table></div>
      <TowerHistory goTo={goTo} />
      <h3>Flight speed</h3>
      <dl className="pa-facts"><div><dt>Flight time, times the normal</dt><dd><span data-pace>{s.pace.toFixed(2)}</span>×</dd></div></dl>
      <p className="pa-hint">
        The broom flight adapts to him and is saved on this device only: 0.85 = fastest, 1.6 = slowest. A catch makes it 1%
        faster, a mistake 4% slower.
      </p>
      <p><button type="button" onClick={() => s.setPace(1)}>Reset flight speed</button></p>
      <h3>Telemetry</h3>
      <p className="pa-hint">
        Export or clear Spell Quest’s event log (the tower’s events are in it) in{' '}
        <button type="button" data-goto-data onClick={() => goTo('data')}>Data</button>.
      </p>
    </div>
  )
}
