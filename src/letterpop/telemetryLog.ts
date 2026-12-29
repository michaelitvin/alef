// Letter Pop's event log as the parent area lists it (light: no instance here; the instance is ./telemetry.ts). Its part in
// the parent area (parent/index.ts) declares it; src/parent/registry.ts registers it with core on every game page.
import type { RollupFact, TelemetryEvent, TelemetryLog } from '../shared/telemetry'

export const LETTERPOP_LOG: TelemetryLog = {
  key: 'alef-letterpop-telemetry',
  label: 'Letter Pop',
  game: 'letterpop',
  about: {
    game: 'Letter Pop (the English letters)',
    docs: ['docs/superpowers/specs/2026-12-29-letter-pop-design.md'],
    code: ['src/letterpop/telemetry.ts', 'src/letterpop/controller.ts'],
  },
  rollup: letterPopFacts,
}

/**
 * What an evicted chunk of the log keeps (checked against src/letterpop/controller.ts): one fact per `round` event.
 * The item is the item id (`b`, `sh`, `sha`); right is `result: 'right'`; the latency is `ms`; what he chose instead is
 * `tapped`. A demo round and a round cut by a pause are special: counted apart, never as right or wrong.
 */
export function letterPopFacts(events: TelemetryEvent[]): RollupFact[] {
  const facts: RollupFact[] = []
  for (const e of events) {
    if (e.e !== 'round' || typeof e.item !== 'string') continue
    if (e.demo === true || e.cut === true) { facts.push({ item: e.item, special: true, t: e.t }); continue }
    const ok = e.result === 'right'
    facts.push({ item: e.item, ok, t: e.t, ...(typeof e.ms === 'number' ? { ms: e.ms } : {}), ...(!ok && typeof e.tapped === 'string' ? { chosen: e.tapped } : {}) })
  }
  return facts
}
