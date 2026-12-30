# Voice editor

A local page to listen to the games' audio files, make a new take of a voice with BlueTTS, or bring in an mp3/wav made
elsewhere, and accept it in place of the old file. It is not the review kit (`tools/review`, which only accepts or
rejects takes with notes); use it to make the takes. Nothing here is deployed.

```
# 1. the text-to-speech server (BlueTTS folder; English needs its dictionary: set POLYG2P_DATA to bluev3_onnx/frontend/polyg2p_data,
#    or every word is spelled out letter by letter):
#    POLYG2P_DATA=... uv run python examples/openai_server.py --bundle bluev3_onnx --port 8000
# 2. the editor (needs ffmpeg):
node tools/voice-editor/server.ts [--port 5200] [--tts http://127.0.0.1:8000] [--voice tamar]
```

Open `http://127.0.0.1:5200/`. Pick a folder (every `src/**` folder with mp3 files), filter by name or text, and for each file:
**Play current**; type the text and **Make take** (voice and language are at the top); or drop or choose a file. A take plays at
once; **Accept** replaces the file under the same name (the game needs no code change), **Discard** drops the take.

Accepting also: keeps the old file in `asset-sources/voice-editor/backup/` (local only, git-ignored), records the request in
`asset-sources/voice-editor/takes.jsonl` (the rule for shipped generated assets) and the text in `texts.json`, and removes the
file's row from `asset-sources/letterpop/STUBS.md` (it is no longer a stub). Commit those files with the new clip.
Orange rows are stubs; green rows have a new take. The editor writes only `.mp3` files under `src/`.
Takes of one session use one voice only if the server uses one seed: the BlueTTS server of the repo's Letter Pop voices ran with a fixed seed.
