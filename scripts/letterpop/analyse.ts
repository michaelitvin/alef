// Letter Pop's telemetry, from the parent area's one export (Data section). Reads only the export files; give it the exports of
// several children to pool them, and it suggests a better default order of the items.
//   node scripts/letterpop/analyse.ts <alef-telemetry-…json> [more exports…]
// Prints: the runs, the answers per mode, per item (answers, right share, median time, help share, the wrong taps), the order
// that the children's results suggest next to the default order (src/letterpop/logic/order.ts: copy a group by hand when a
// pooled result says so), and the most frequent mix-ups. An item needs MIN_ANSWERS answers to count.
// Event names and fields: src/letterpop/controller.ts. Plain Node: erasable TypeScript only (imports end in .ts).
import { readFileSync } from 'node:fs'

// the default groups, read from the source text of src/letterpop/logic/order.ts (the app's modules import without file extensions, which plain node cannot load)
const orderSource = readFileSync(new URL('../../src/letterpop/logic/order.ts', import.meta.url), 'utf8')
const DEFAULT_GROUPS: string[][] = [...(/DEFAULT_GROUPS[^=]*=\s*\[([\s\S]*?)\n\]/.exec(orderSource)?.[1] ?? '').matchAll(/\[([^\]]*)\]/g)]
  .map((m) => [...m[1]!.matchAll(/'([a-z]+)'/g)].map((x) => x[1]!))
if (!DEFAULT_GROUPS.length) { console.error('cannot read the default groups from src/letterpop/logic/order.ts'); process.exit(1) }

const KEY = 'alef-letterpop-telemetry'
const MIN_ANSWERS = 5

interface Ev { t: number; s: string; run: number; e: string; g?: string; [k: string]: unknown }
interface RollItem { n: number; wrong: number; special: number; chosen: Record<string, number> }
interface RollDay { items: Record<string, RollItem> }
interface Part { key?: string; events?: Ev[]; rollups?: Record<string, RollDay> }

const files = process.argv.slice(2)
if (!files.length) {
  console.error('usage: node scripts/letterpop/analyse.ts <export.json> [more exports…]')
  process.exit(2)
}

interface Tally { n: number; wrong: number; timeout: number; helped: number; ms: number[]; picks: Record<string, number> }
const items = new Map<string, Tally>()
const modes = new Map<string, { n: number; right: number }>()
const tally = (id: string) => { let t = items.get(id); if (!t) items.set(id, (t = { n: 0, wrong: 0, timeout: 0, helped: 0, ms: [], picks: {} })); return t }
let runs = 0
let abandoned = 0

for (const file of files) {
  const doc = JSON.parse(readFileSync(file, 'utf8')) as { games?: Part[] }
  const part = (doc.games ?? []).find((p) => p.key === KEY)
  if (!part) { console.error(`${file}: no Letter Pop part (${KEY}) in this export; skipped`); continue }
  for (const e of part.events ?? []) {
    if (e.g !== 'letterpop') continue
    if (e.e === 'run-end') runs++
    if (e.e === 'abandon') abandoned++
    if (e.e !== 'round' || e.demo === true || e.cut === true) continue
    const t = tally(String(e.item))
    t.n++
    if (e.result === 'wrong') t.wrong++
    if (e.result === 'timeout') t.timeout++
    if (e.helped === true || e.helped === 1) t.helped++
    if (typeof e.ms === 'number' && e.result === 'right') t.ms.push(e.ms)
    if (typeof e.tapped === 'string') t.picks[e.tapped] = (t.picks[e.tapped] ?? 0) + 1
    const m = modes.get(String(e.mode)) ?? { n: 0, right: 0 }
    m.n++
    if (e.result === 'right') m.right++
    modes.set(String(e.mode), m)
  }
  // an evicted chunk keeps only a roll-up per item and day (no mode, no time): add its answers and wrong taps
  for (const day of Object.values(part.rollups ?? {})) {
    for (const [id, r] of Object.entries(day.items ?? {})) {
      const t = tally(id)
      t.n += r.n
      t.wrong += r.wrong
      for (const [k, n] of Object.entries(r.chosen ?? {})) t.picks[k] = (t.picks[k] ?? 0) + n
    }
  }
}

const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)}%` : '-')
const median = (xs: number[]) => {
  if (!xs.length) return null
  const s = [...xs].sort((a, b) => a - b), m = Math.floor(s.length / 2)
  return s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2
}
const bad = (t: Tally) => (t.wrong + t.timeout) / t.n

console.log(`runs finished: ${runs}, abandoned: ${abandoned}, answers: ${[...items.values()].reduce((a, t) => a + t.n, 0)}`)
console.log('\nper mode: answers, right share')
for (const [m, v] of [...modes].sort((a, b) => b[1].n - a[1].n)) console.log(`  ${m.padEnd(11)} ${String(v.n).padStart(5)}  ${pct(v.right, v.n)}`)

const rows = [...items].filter(([, t]) => t.n >= MIN_ANSWERS)
console.log(`\nper item with ${MIN_ANSWERS}+ answers: answers, right share, median ms (right answers), helped, wrong taps`)
for (const [id, t] of rows.sort((a, b) => bad(a[1]) - bad(b[1]))) {
  const med = median(t.ms)
  const top = Object.entries(t.picks).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, n]) => `${k}×${n}`).join(' ')
  console.log(`  ${id.padEnd(5)} ${String(t.n).padStart(4)}  ${pct(t.n - t.wrong - t.timeout, t.n).padStart(4)}  ${med === null ? '   -' : String(Math.round(med)).padStart(5)}  ${pct(t.helped, t.n).padStart(4)}  ${top}`)
}

// the suggested order: inside each default group, the easier item (fewer mistakes, then faster) first; a group moves
// earlier or later when its mistake rate sits clearly below or above the neighbours
const rate = (g: string[]) => {
  const ts = g.map((id) => items.get(id)).filter((t): t is Tally => !!t && t.n >= MIN_ANSWERS)
  return ts.length ? ts.reduce((a, t) => a + bad(t), 0) / ts.length : null
}
const order = (g: string[]) => [...g].sort((a, b) => {
  const ta = items.get(a), tb = items.get(b)
  const ra = ta && ta.n >= MIN_ANSWERS ? bad(ta) : 0.5, rb = tb && tb.n >= MIN_ANSWERS ? bad(tb) : 0.5
  return ra - rb || (median(ta?.ms ?? []) ?? 1e9) - (median(tb?.ms ?? []) ?? 1e9)
})
console.log('\ndefault groups, with the group mistake rate and the suggested order inside each (- = too few answers)')
DEFAULT_GROUPS.forEach((g, i) => {
  const r = rate(g)
  console.log(`  ${String(i + 1).padStart(2)}  ${r === null ? '   -' : pct(Math.round(r * 1000), 1000).padStart(4)}  ${g.join(' ')}  ->  ${order(g).join(' ')}`)
})
const rates = DEFAULT_GROUPS.map(rate)
rates.forEach((r, i) => {
  const prev = rates[i - 1]
  if (r !== null && prev !== null && prev !== undefined && r + 0.15 < prev) console.log(`  note: group ${i + 1} (${DEFAULT_GROUPS[i]!.join(' ')}) is clearly easier than group ${i}: consider moving it earlier`)
})

const mix: [string, string, number][] = []
for (const [id, t] of items) for (const [k, n] of Object.entries(t.picks)) mix.push([id, k, n])
console.log('\nmost frequent mix-ups (asked -> tapped)')
for (const [a, b, n] of mix.sort((x, y) => y[2] - x[2]).slice(0, 15)) console.log(`  ${a} -> ${b}  ×${n}`)
