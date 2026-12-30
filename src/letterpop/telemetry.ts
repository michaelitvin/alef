// Letter Pop's telemetry instance (localStorage 'alef-letterpop-telemetry' and its sealed chunks), exported from the parent
// area. Every game's live logs share one budget (src/shared/telemetryBudget.ts).
import { createTelemetry } from '../shared/telemetry'
import { LETTERPOP_LOG } from './telemetryLog'

export const letterPopTelemetry = createTelemetry(LETTERPOP_LOG.key, { game: LETTERPOP_LOG.game, about: LETTERPOP_LOG.about })
