# Contract: Engine worker protocol (JSON lines over stdio)

Process: `uv run --project engine python -m kittenvoice_engine.worker` (or `engine/.venv` python directly).
One JSON object per line. stdout = protocol only; logs on stderr.

## Main → worker
| Message | Meaning |
|---|---|
| `{"op":"load","model":"KittenML/kitten-tts-2-nano"}` | Load (download if needed) and warm a model. Previous model stays active until the new one is ready. |
| `{"op":"speak","id":"u_1","text":"…","voice":"Otis","language":"en","speed":1.0}` | Synthesize, streaming chunks. Only one job runs; a new `speak` cancels the current one. |
| `{"op":"cancel","id":"u_1"}` | Cancel if running (no more chunks are emitted for it). |
| `{"op":"quit"}` | Exit. |

## Worker → main
| Message | Meaning |
|---|---|
| `{"op":"hello","pid":123,"python":"3.12.x"}` | Worker started. |
| `{"op":"loading","model":"…","detail":"downloading"\|"warming"}` | Load progress. |
| `{"op":"ready","model":"…","sampleRate":24000,"voices":{"en":[…]},"defaultVoice":"…"}` | Model ready. |
| `{"op":"load_error","model":"…","error":"…"}` | Load failed; previous model (if any) still active. |
| `{"op":"chunk","id":"u_1","seq":0,"sampleRate":24000,"pcm":"<base64 int16 LE mono>"}` | Audio chunk. |
| `{"op":"done","id":"u_1"}` | Synthesis finished (not playback). |
| `{"op":"error","id":"u_1","error":"…"}` | Synthesis failed. |
