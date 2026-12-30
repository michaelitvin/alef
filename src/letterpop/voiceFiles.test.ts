// Every voice id that the game can ask has a clip: a real one (the English course's) or a stub that STUBS.md lists.
// This does NOT fail while stubs exist (that would stop every deploy): the PR that merges the game says that the voices
// must be generated and reviewed first (asset-sources/letterpop/STUBS.md).
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { ITEMS } from './content/items'
import { LINES } from './data/lines'

const here = (p: string) => new URL(p, import.meta.url).pathname
const ownDir = here('./assets/audio/voice/')
const englishDir = here('../spellquest/english/assets/audio/voice/')
const stubsMd = readFileSync(here('../../asset-sources/letterpop/STUBS.md'), 'utf8')
const listed = new Set([...stubsMd.matchAll(/^\| `([^`]+)` \|/gm)].map((m) => m[1]))
const own = new Set(readdirSync(ownDir).map((f) => f.replace(/\.mp3$/, '')))

describe('the voice files', () => {
  const ids = [...new Set([...ITEMS.map((i) => i.voice), ...LINES.map((l) => l.id)])]
  it('has a clip for every id the game can say', () => {
    const none = ids.filter((id) => !own.has(id) && !existsSync(englishDir + id + '.mp3'))
    expect(none).toEqual([])
  })
  it('lists only clips that exist in STUBS.md (a clip that has a real take has no row; the voice editor removes it)', () => {
    expect([...listed].filter((id) => !own.has(id))).toEqual([])
  })
})
