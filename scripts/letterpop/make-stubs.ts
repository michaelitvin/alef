// Makes STUB voice clips for Letter Pop with a local text-to-speech server (BlueTTS, voice "tamar", English), under the
// final file names, so that the real takes replace them without a code change. Not for release: every stub is listed in
// asset-sources/letterpop/STUBS.md, and the voices must be generated and reviewed before the game goes out.
//
//   node scripts/letterpop/make-stubs.ts [--url http://localhost:8000] [--voice tamar] [--force] [--dry-run]
//
// Needs the server running (BlueTTS: `uv run python examples/openai_server.py --bundle bluev3_onnx --port 8000`) and ffmpeg.
// Letter names that the English course already has (src/spellquest/english/assets/audio/voice/ln-*.mp3) are real clips: no stub.
// Plain Node: erasable TypeScript only.
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { ITEMS } from '../../src/letterpop/content/items.ts'
import { LETTER_NAME_TEXT, LINES, SEQ_TEXT } from '../../src/letterpop/data/lines.ts'

const root = join(dirname(fileURLToPath(import.meta.url)), '../..')
const arg = (name: string, dflt: string): string => {
  const i = process.argv.indexOf(name)
  return i >= 0 && process.argv[i + 1] ? process.argv[i + 1] : dflt
}
const url = arg('--url', 'http://localhost:8000')
const voice = arg('--voice', 'tamar')
const force = process.argv.includes('--force')
const dry = process.argv.includes('--dry-run')

const englishVoice = join(root, 'src/spellquest/english/assets/audio/voice')
const outDir = join(root, 'src/letterpop/assets/audio/voice')
const stubsFile = join(root, 'asset-sources/letterpop/STUBS.md')

interface Job { id: string; text: string; why: string }
const jobs: Job[] = []
const missing: string[] = []

for (const it of ITEMS) {
  if (it.kind === 'letter') {
    if (existsSync(join(englishVoice, it.voice + '.mp3'))) continue // a real clip of the English course
    jobs.push({ id: it.voice, text: LETTER_NAME_TEXT[it.id], why: `the name of the letter ${it.upper}` })
  } else if (it.kind === 'seq') {
    jobs.push({ id: it.voice, text: SEQ_TEXT[it.id], why: `the sound of the sequence ${it.lower}` })
  } else if (!existsSync(join(englishVoice, it.voice + '.mp3'))) {
    missing.push(it.voice) // a pair's sound comes from the course: it must exist
  }
}
for (const l of LINES) jobs.push({ id: l.id, text: l.text, why: 'a game line' })

if (missing.length) {
  console.error('the English course has no clip for: ' + missing.join(', '))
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
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', wav, '-codec:a', 'libmp3lame', '-q:a', '4', mp3])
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
The letter names that the English course already recorded (ln-b, ln-d, ln-h, ln-m, ln-n, ln-p, ln-u, ln-w) are real and are not listed.
The pair sounds (snd-*) come from the English course.

| File id | Spoken text | What it is |
| --- | --- | --- |
`
void old
writeFileSync(stubsFile, head + rows + '\n')
console.log(`wrote ${stubsFile}`)
