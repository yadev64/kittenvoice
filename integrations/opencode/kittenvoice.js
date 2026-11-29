// KittenVoice plugin for OpenCode: speaks each finished reply through the KittenVoice companion and
// silences it when you send the next prompt. Installed by `kittenvoice install-hooks`.
// The service API is documented in specs/001-floating-voice-companion/contracts/http-api.md.
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { spawn } from "node:child_process"

const HOME = process.env.KITTENVOICE_HOME || path.join(os.homedir(), ".kittenvoice")
// Replaced at install time with the absolute path of the KittenVoice CLI.
const CLI = "__KITTENVOICE_CLI__"
const NODE = "__KITTENVOICE_NODE__"

function port() {
  try {
    return JSON.parse(fs.readFileSync(path.join(HOME, "runtime.json"), "utf8")).port || 47290
  } catch {
    return 47290
  }
}

async function post(route, body) {
  const ctl = new AbortController()
  const t = setTimeout(() => ctl.abort(), 1500)
  try {
    const r = await fetch(`http://127.0.0.1:${port()}${route}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: ctl.signal,
    })
    return r.ok || r.status === 202
  } catch {
    return false
  } finally {
    clearTimeout(t)
  }
}

/** If the app isn't running, hand the text to the CLI, which starts the app and delivers it. */
function viaCli(text, session) {
  try {
    if (!fs.existsSync(CLI)) return
    const args = [CLI, "say", "--agent", "opencode", "--session-id", session.id, "--session", session.label]
    const child = spawn(NODE, args, { detached: true, stdio: ["pipe", "ignore", "ignore"], windowsHide: true })
    child.stdin.end(text)
    child.unref()
  } catch {}
}

function lastAssistantText(messages) {
  for (let i = messages.length - 1; i >= 0; i--) {
    const m = messages[i]
    const info = m.info || m
    if (info.role === "user") return ""
    if (info.role !== "assistant") continue
    const text = (m.parts || [])
      .filter((p) => p.type === "text" && !p.synthetic && !p.ignored && p.text)
      .map((p) => p.text)
      .join("\n")
      .trim()
    if (text) return text
  }
  return ""
}

export const KittenVoice = async ({ client, directory }) => {
  const project = path.basename(directory || process.cwd())
  const spoken = new Set()

  return {
    event: async ({ event }) => {
      if (event?.type !== "session.idle") return
      const id = event.properties?.sessionID
      if (!id) return
      try {
        const info = (await client.session.get({ path: { id } }))?.data
        if (info?.parentID) return // sub-agent sessions stay quiet
        const messages = (await client.session.messages({ path: { id } }))?.data || []
        const text = lastAssistantText(messages)
        if (!text) return
        const key = id + ":" + text.length + ":" + text.slice(-40)
        if (spoken.has(key)) return
        spoken.add(key)
        if (spoken.size > 200) spoken.clear()
        const title = info?.title && !/^New session/i.test(info.title) ? info.title : project
        const session = { id, agent: "opencode", label: title.slice(0, 60), cwd: directory }
        if (!(await post("/v1/say", { text, session }))) viaCli(text, session)
      } catch {}
    },
    "chat.message": async (input) => {
      if (input?.sessionID) await post("/v1/stop", { sessionId: input.sessionID })
    },
  }
}
