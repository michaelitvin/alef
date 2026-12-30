// The order in which the items open (the parent, 2026-12-29: the easiest first; a m s t p n, then i o u e, then the rest).
// Data, so that a later release can change it from the exported telemetry (scripts/letterpop/analyse.ts).
import { ITEMS } from '../content/items'

export const DEFAULT_GROUPS: readonly (readonly string[])[] = [
  ['a', 'm', 's', 't', 'p', 'n'],
  ['i', 'o', 'u', 'e'],
  ['c', 'f', 'g', 'h', 'r', 'l'],
  ['d', 'b', 'k', 'w', 'j', 'y'],
  ['v', 'z', 'x', 'q'],
  ['sh', 'ch', 'th', 'wh'],
  ['qu', 'ck', 'ng', 'nk'],
  ['ee', 'oo', 'oa', 'ow'],
  ['ou', 'oi', 'oy', 'aw'],
  ['ai', 'ay', 'ea', 'igh'],
  ['sha', 'she', 'shi', 'sho', 'shu'],
  ['cha', 'che', 'chi', 'cho', 'chu'],
  ['tha', 'the', 'thi', 'tho', 'thu'],
]

export const GROUP_OF: ReadonlyMap<string, number> = new Map(DEFAULT_GROUPS.flatMap((g, i) => g.map((id): [string, number] => [id, i])))
export const ALL_IN_ORDER: readonly string[] = DEFAULT_GROUPS.flat()

/** every item sits in exactly one group (a test checks it) */
export const missingFromGroups = (): string[] => ITEMS.map((i) => i.id).filter((id) => !GROUP_OF.has(id))
