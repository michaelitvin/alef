// Voice editor: a local page to listen to every voice, music and sound file of the games, make a new take of a voice with a
// text-to-speech server (BlueTTS), or bring in a file made elsewhere (mp3 or wav), listen to it, and accept it in place of
// the old file. Not a game and not deployed; it writes into src/**/assets/audio only, and keeps the old file.
//
//   node tools/voice-editor/server.ts [--port 5200] [--tts http://127.0.0.1:8000] [--voice tamar]
//
// The text-to-speech server: in the BlueTTS folder, `uv run python examples/openai_server.py --bundle bluev3_onnx --port 8000`.
// ffmpeg must be installed (it makes the mp3). Accepting a take:
//   - copies the old file to asset-sources/voice-editor/backup/<path>/<time>.mp3,
//   - writes the new file under the same name (the game needs no code change),
//   - records the request (text, voice, source) in asset-sources/voice-editor/takes.jsonl and the text in texts.json,
//   - removes the file's row from asset-sources/letterpop/STUBS.md (a stub that has a real take is no longer a stub).
// Plain Node: erasable TypeScript only.
import { execFileSync } from 'node:child_process'
import { appendFileSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, statSync, writeFileSync } from 'node:fs'
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http'
import { tmpdir } from 'node:os'
import { dirname, extname, join, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
const srcDir = join(root, 'src')
const notes = join(root, 'asset-sources/voice-editor')
const stubsFile = join(root, 'asset-sources/letterpop/STUBS.md')
const arg = (name: string, dflt: string): string => {
  const i = process.argv.indexOf(name)
  return i >= 0 && process.argv[i + 1] ? process.argv[i + 1] : dflt
}
const port = Number(arg('--port', '5200'))
const tts = arg('--tts', 'http://127.0.0.1:8000')
const defaultVoice = arg('--voice', 'tamar')
const work = mkdtempSync(join(tmpdir(), 'voice-editor-'))

/** every folder under src that holds mp3 files, as paths relative to the repo */
function audioFolders(dir = srcDir, out: string[] = []): string[] {
  const entries = readdirSync(dir, { withFileTypes: true })
  if (entries.some((e) => e.isFile() && e.name.endsWith('.mp3'))) out.push(relative(root, dir))
  for (const e of entries) if (e.isDirectory() && e.name !== 'node_modules') audioFolders(join(dir, e.name), out)
  return out
}

/** a file path from the page, checked: inside src, an mp3, no tricks */
function safeFile(rel: string): string {
  const abs = resolve(root, rel)
  if (!abs.startsWith(srcDir + sep) || extname(abs) !== '.mp3' || rel.includes('\0')) throw new Error('not an audio file of the games')
  return abs
}

const readJson = <T>(file: string, dflt: T): T => (existsSync(file) ? (JSON.parse(readFileSync(file, 'utf8')) as T) : dflt)
const textsFile = join(notes, 'texts.json')
const stubTexts = (): Record<string, string> => {
  const out: Record<string, string> = {}
  if (!existsSync(stubsFile)) return out
  for (const m of readFileSync(stubsFile, 'utf8').matchAll(/^\| `([^`]+)` \| (.*?) \| .* \|$/gm)) out[m[1]!] = m[2]!
  return out
}

function listFiles(folder: string) {
  const dir = resolve(root, folder)
  if (!dir.startsWith(srcDir + sep)) throw new Error('outside src')
  const saved = readJson<Record<string, string>>(textsFile, {})
  const stubs = stubTexts()
  return readdirSync(dir).filter((f) => f.endsWith('.mp3')).sort().map((f) => {
    const rel = relative(root, join(dir, f))
    const id = f.replace(/\.mp3$/, '')
    const isStub = folder.includes('letterpop') && id in stubs
    return { file: rel, id, text: saved[rel] ?? (isStub ? stubs[id] : ''), stub: isStub, edited: rel in saved, kb: Math.round(statSync(join(dir, f)).size / 1024) }
  })
}

const body = (req: IncomingMessage): Promise<Buffer> => new Promise((ok, fail) => {
  const parts: Buffer[] = []
  req.on('data', (c: Buffer) => parts.push(c))
  req.on('end', () => ok(Buffer.concat(parts)))
  req.on('error', fail)
})
const send = (res: ServerResponse, code: number, data: unknown) => {
  if (res.headersSent) return void res.end()
  res.writeHead(code, { 'Content-Type': 'application/json' })
  res.end(JSON.stringify(data))
}
const toMp3 = (input: string, output: string) => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', input, '-codec:a', 'libmp3lame', '-q:a', '4', '-ar', '44100', output])
let counter = 0
const newCandidate = () => `c${Date.now().toString(36)}${counter++}`

async function handle(req: IncomingMessage, res: ServerResponse) {
  const url = new URL(req.url ?? '/', 'http://x')
  const p = url.pathname
  if (req.method === 'GET' && p === '/') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
    return void res.end(readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'page.html')))
  }
  if (req.method === 'GET' && p === '/api/config') return send(res, 200, { voice: defaultVoice, tts })
  if (req.method === 'GET' && p === '/api/folders') return send(res, 200, audioFolders().map((f) => ({ folder: f, n: readdirSync(join(root, f)).filter((x) => x.endsWith('.mp3')).length })))
  if (req.method === 'GET' && p === '/api/files') return send(res, 200, listFiles(url.searchParams.get('folder') ?? ''))
  if (req.method === 'GET' && p === '/media') {
    const buf = readFileSync(safeFile(url.searchParams.get('file') ?? ''))
    res.writeHead(200, { 'Content-Type': 'audio/mpeg', 'Cache-Control': 'no-store' })
    return void res.end(buf)
  }
  if (req.method === 'GET' && p.startsWith('/cand/')) {
    const id = p.slice(6).replace(/\.mp3$/, '').replace(/[^a-z0-9]/g, '')
    const buf = readFileSync(join(work, id + '.mp3'))
    res.writeHead(200, { 'Content-Type': 'audio/mpeg', 'Cache-Control': 'no-store' })
    return void res.end(buf)
  }
  if (req.method === 'POST' && p === '/api/generate') {
    const { text, voice, language } = JSON.parse((await body(req)).toString()) as { text: string; voice: string; language: string }
    if (!text.trim()) return send(res, 400, { error: 'the text is empty' })
    const r = await fetch(`${tts}/v1/audio/speech`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: 'bluev3', input: text, voice, language, response_format: 'wav' }),
    }).catch((e: Error) => { throw new Error(`cannot reach the text-to-speech server at ${tts} (${e.message}); start BlueTTS first`) })
    if (!r.ok) return send(res, 502, { error: `the server answered ${r.status}: ${(await r.text()).slice(0, 200)}` })
    const id = newCandidate()
    writeFileSync(join(work, id + '.wav'), Buffer.from(await r.arrayBuffer()))
    toMp3(join(work, id + '.wav'), join(work, id + '.mp3'))
    return send(res, 200, { cand: id })
  }
  if (req.method === 'POST' && p === '/api/upload') {
    const ext = extname(url.searchParams.get('name') ?? '').toLowerCase()
    if (!['.mp3', '.wav', '.m4a', '.ogg', '.flac', '.aac'].includes(ext)) return send(res, 400, { error: 'give an mp3 or wav file' })
    const id = newCandidate()
    writeFileSync(join(work, id + '-in' + ext), await body(req))
    toMp3(join(work, id + '-in' + ext), join(work, id + '.mp3'))
    return send(res, 200, { cand: id })
  }
  if (req.method === 'POST' && p === '/api/accept') {
    const { file, cand, text, source, voice, language } = JSON.parse((await body(req)).toString()) as Record<string, string>
    const target = safeFile(file)
    const rel = relative(root, target)
    const from = join(work, String(cand).replace(/[^a-z0-9]/g, '') + '.mp3')
    if (!existsSync(from)) return send(res, 404, { error: 'that take is gone; make it again' })
    const stamp = new Date().toISOString().replace(/[:.]/g, '-')
    const backup = join(notes, 'backup', rel.replace(/\.mp3$/, ''), stamp + '.mp3')
    mkdirSync(dirname(backup), { recursive: true })
    if (existsSync(target)) copyFileSync(target, backup)
    copyFileSync(from, target + '.new')
    renameSync(target + '.new', target)
    mkdirSync(notes, { recursive: true })
    const saved = readJson<Record<string, string>>(textsFile, {})
    if (text) saved[rel] = text
    writeFileSync(textsFile, JSON.stringify(saved, null, 2) + '\n')
    appendFileSync(join(notes, 'takes.jsonl'), JSON.stringify({ t: new Date().toISOString(), file: rel, source, text: text || undefined, voice: source === 'tts' ? voice : undefined, language: source === 'tts' ? language : undefined, tts: source === 'tts' ? 'BlueTTS' : undefined }) + '\n')
    const id = rel.replace(/^.*\//, '').replace(/\.mp3$/, '')
    if (rel.includes('letterpop') && existsSync(stubsFile)) {
      const rows = readFileSync(stubsFile, 'utf8').split('\n')
      writeFileSync(stubsFile, rows.filter((r) => !r.startsWith('| `' + id + '` |')).join('\n'))
    }
    return send(res, 200, { ok: true, backup: relative(root, backup) })
  }
  send(res, 404, { error: 'not found' })
}

createServer((req, res) => { handle(req, res).catch((e: Error) => send(res, 500, { error: e.message })) }).listen(port, '127.0.0.1', () => {
  console.log(`voice editor: http://127.0.0.1:${port}/   (text-to-speech server: ${tts}, voice ${defaultVoice})`)
})
