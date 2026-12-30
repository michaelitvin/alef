// Makes STUB voice clips for Letter Pop with a local text-to-speech server (BlueTTS, voice "tamar", English), under the
// final file names, so that the real takes replace them without a code change. Not for release: every stub is listed in
// asset-sources/letterpop/STUBS.md, and the voices must be generated and reviewed before the game goes out.
//
//   node scripts/letterpop/make-stubs.ts [--url http://localhost:8000] [--voice tamar] [--force] [--dry-run]
//
// Needs the server running (BlueTTS: `uv run python examples/openai_server.py --bundle bluev3_onnx --port 8000`) and ffmpeg.
// Every voice of the game is made here, so the game has one voice (the English course's own recordings are not used).
// Plain Node: erasable TypeScript only.
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { ITEMS } from '../../src/letterpop/content/items.ts'
import { LETTER_NAME_TEXT, LINES, PAIR_TEXT, SEQ_TEXT } from '../../src/letterpop/data/lines.ts'

// cut the silence before and after the speech (the server pads each clip with about 0.7 s)
const TRIM = 'silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse'
const root = join(dirname(fileURLToPath(import.meta.url)), '../..')
const arg = (name: string, dflt: string): string => {
  const i = process.argv.indexOf(name)
  return i >= 0 && process.argv[i + 1] ? process.argv[i + 1] : dflt
}
const url = arg('--url', 'http://localhost:8000')
const voice = arg('--voice', 'tamar')
const force = process.argv.includes('--force')
const dry = process.argv.includes('--dry-run')

const outDir = join(root, 'src/letterpop/assets/audio/voice')
const stubsFile = join(root, 'asset-sources/letterpop/STUBS.md')
// texts that the parent typed in the voice editor win over the ones in data/lines.ts
const savedTexts: Record<string, string> = existsSync(join(root, 'asset-sources/voice-editor/texts.json'))
  ? (JSON.parse(readFileSync(join(root, 'asset-sources/voice-editor/texts.json'), 'utf8')) as Record<string, string>)
  : {}
const savedText = (id: string): string | undefined => savedTexts[`src/letterpop/assets/audio/voice/${id}.mp3`]

interface Job { id: string; text: string; why: string }
const jobs: Job[] = []

// every voice of the game is made here, in one voice (the English course's own recordings are another voice, and the game
// would mix them): the letter names, the sounds of the pairs, the sequences and the lines
for (const it of ITEMS) {
  if (it.kind === 'letter') jobs.push({ id: it.voice, text: savedText(it.voice) ?? LETTER_NAME_TEXT[it.id], why: `the name of the letter ${it.upper}` })
  else if (it.kind === 'pair') jobs.push({ id: it.voice, text: savedText(it.voice) ?? PAIR_TEXT[it.id], why: `the sound of the pair ${it.lower}` })
  else jobs.push({ id: it.voice, text: savedText(it.voice) ?? SEQ_TEXT[it.id], why: `the sound of the sequence ${it.lower}` })
}
for (const l of LINES) jobs.push({ id: l.id, text: savedText(l.id) ?? l.text, why: 'a game line' })
const missingText = jobs.filter((j) => !j.text).map((j) => j.id)
if (missingText.length) {
  console.error('no text for: ' + missingText.join(', '))
  process.exit(1)
}
console.log(`${jobs.length} stubs to make (voice ${voice}, ${url})`)
if (dry) {
  for (const j of jobs) console.log(`  ${j.id}  "${j.text}"  (${j.why})`)
  process.exit(0)
}

mkdirSync(outDir, { recursive: true })
const done: Job[] = []
for (const j of jobs) {
  const mp3 = join(outDir, j.id + '.mp3')
  if (existsSync(mp3) && !force) {
    done.push(j)
    continue
  }
  const res = await fetch(`${url}/v1/audio/speech`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: 'bluev3', input: j.text, voice, language: 'en', response_format: 'wav' }),
  })
  if (!res.ok) throw new Error(`${j.id}: the TTS server answered ${res.status} ${await res.text()}`)
  const wav = mp3.replace(/\.mp3$/, '.wav')
  writeFileSync(wav, Buffer.from(await res.arrayBuffer()))
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', wav, '-af', TRIM, '-codec:a', 'libmp3lame', '-q:a', '4', mp3])
  rmSync(wav)
  done.push(j)
  console.log('  made ' + j.id)
}

const rows = done.map((j) => `| \`${j.id}\` | ${j.text} | ${j.why} |`).join('\n')
const old = existsSync(stubsFile) ? readFileSync(stubsFile, 'utf8') : ''
const head = `# Letter Pop: stub voice clips (NOT FINAL)

Every clip below is a text-to-speech stub (BlueTTS, voice \`${voice}\`, English), made by \`scripts/letterpop/make-stubs.ts\`
under the file name that the real take will use. **Before Letter Pop goes to production the voices must be generated and
reviewed** (the review page, \`docs/minigame-rules/asset-review.md\`, and the rules in \`voice-wording.md\`,
\`voice-delivery.md\`, \`pronunciation.md\`). When a real take replaces a stub, delete its row here; a test fails while a row is left.
Every voice of the game is here, in one voice, so that the game does not mix it with the English course's recordings.
The pair sounds (snd-*) are respellings (see PAIR_TEXT in data/lines.ts) and are the first ones to listen to.

| File id | Spoken text | What it is |
| --- | --- | --- |
`
void old
writeFileSync(stubsFile, head + rows + '\n')
console.log(`wrote ${stubsFile}`)
