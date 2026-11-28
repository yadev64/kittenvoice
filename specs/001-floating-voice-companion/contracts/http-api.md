# Contract: KittenVoice HTTP API v1

Base URL: `http://127.0.0.1:<port>` where `<port>` is read from `~/.kittenvoice/runtime.json` (default 47290).
JSON in/out. Body limit 256 KB.

**Security**: requests with any `Origin` header → `403`. `Host` must be `127.0.0.1:<port>` or
`localhost:<port>` → else `403`. Server listens on 127.0.0.1 only.

## GET /v1/health
`200 {"ok":true,"name":"kittenvoice","version":"0.1.0","engine":{"state":"ready","model":"…","voices":{"en":[…]},"error":null},"speaking":null|{"utteranceId","session":{…},"text"},"queued":0,"muted":false,"mode":"normal"}`

## POST /v1/say
Request:
```json
{
  "text": "markdown or plain text",          // required, non-empty
  "session": { "id": "abc", "agent": "claude-code", "label": "HootVoice", "cwd": "/path" },  // optional; default {id:"cli",agent:"cli"}
  "raw": false,          // true = skip markdown cleanup
  "voice": "Otis", "speed": 1.0, "language": "en",   // optional overrides
  "maxChars": 500        // optional override
}
```
Responses: `202 {"ok":true,"id":"u_…","text":"cleaned text"}` · `200 {"ok":true,"skipped":true,"reason":"empty"|"agent-disabled"}` ·
`400 {"ok":false,"error":"…"}`

Semantics: enqueue; replaces any queued/active utterance from the same `session.id`. Returns before synthesis.

## POST /v1/stop
`{"sessionId":"abc"}` → stop that session; `{}` → stop everything and clear queue. `200 {"ok":true,"cancelled":N}`

## GET /v1/state
`200 {"settings":{…},"sessions":[…],"history":[…],"queue":[…],"engine":{…}}`

## POST /v1/settings
Partial settings patch (see data-model). `200 {"ok":true,"settings":{…}}` · `400` on invalid values (whole patch rejected).

## POST /v1/mode   `{"mode":"normal"|"mini"|"micro"}` → `200 {"ok":true}`
## POST /v1/mute   `{"muted":true|false}` (omit to toggle) → `200 {"ok":true,"muted":bool}`
## POST /v1/ui     `{"open":"settings"}` → `200 {"ok":true}`
## POST /v1/quit   → `200 {"ok":true}` then the app exits.

Unknown route → `404 {"ok":false,"error":"not found"}`.
