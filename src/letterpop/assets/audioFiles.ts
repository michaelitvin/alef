// Letter Pop's voice files by id: its own (stubs until the parent reviews real takes: asset-sources/letterpop/STUBS.md) and
// the English course's letter names and sounds, which it reuses. A line whose file is missing simply does not play.
const byName = (files: Record<string, string>) =>
  Object.fromEntries(Object.entries(files).map(([p, url]) => [p.split('/').pop()!.replace('.mp3', ''), url]))

const english = import.meta.glob('../../spellquest/english/assets/audio/voice/{ln-,snd-}*.mp3', { eager: true, query: '?url', import: 'default' }) as Record<string, string>
const own = import.meta.glob('./audio/voice/*.mp3', { eager: true, query: '?url', import: 'default' }) as Record<string, string>

/** voice file id → url (an id of its own wins over the English course's) */
export const VOICE_URLS: Record<string, string> = { ...byName(english), ...byName(own) }
