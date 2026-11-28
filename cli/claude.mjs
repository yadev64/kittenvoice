// Claude Code hook handlers. Must be fast: read only the tail of the transcript, never throw.
import fs from 'node:fs';

const TAIL_BYTES = 1024 * 1024;

function readTail(file, bytes = TAIL_BYTES) {
  const fd = fs.openSync(file, 'r');
  try {
    const size = fs.fstatSync(fd).size;
    const start = Math.max(0, size - bytes);
    const buf = Buffer.alloc(size - start);
    fs.readSync(fd, buf, 0, buf.length, start);
    let s = buf.toString('utf8');
    if (start > 0) s = s.slice(s.indexOf('\n') + 1); // drop the partial first line
    return s;
  } finally {
    fs.closeSync(fd);
  }
}

const isUserPrompt = (o) => {
  if (o.type !== 'user' || o.isMeta || o.isSidechain) return false;
  const c = o.message?.content;
  if (typeof c === 'string') return !c.startsWith('<') || c.startsWith('<command-');
  // tool results are "user" entries too; a real prompt has text parts
  return Array.isArray(c) && c.some((p) => p?.type === 'text') && !c.some((p) => p?.type === 'tool_result');
};

/** Text of the assistant's reply in the last turn: all text parts after the last real user prompt. */
export function lastReplyFromTranscript(text) {
  const lines = text.split('\n');
  // Claude Code writes one JSONL entry per content block, sharing the message id. The final assistant
  // message is "the answer"; earlier messages in the turn are progress chatter between tool calls.
  const parts = [];
  let msgId;
  for (let i = lines.length - 1; i >= 0; i--) {
    if (!lines[i].trim()) continue;
    let o;
    try {
      o = JSON.parse(lines[i]);
    } catch {
      continue;
    }
    if (isUserPrompt(o)) break;
    if (o.type !== 'assistant' || o.isSidechain || !Array.isArray(o.message?.content)) continue;
    const t = o.message.content.filter((p) => p?.type === 'text' && p.text?.trim()).map((p) => p.text).join('\n');
    const id = o.message.id || o.uuid;
    if (msgId === undefined) {
      if (!t) continue;
      msgId = id;
    } else if (id !== msgId) break;
    if (t) parts.unshift(t);
  }
  return parts.join('\n');
}

export async function lastReply(transcriptPath, { retries = 6, delayMs = 80 } = {}) {
  // The transcript may still be flushing when the Stop hook fires.
  for (let i = 0; i <= retries; i++) {
    try {
      const t = lastReplyFromTranscript(readTail(transcriptPath));
      if (t) return t;
    } catch {}
    if (i < retries) await new Promise((r) => setTimeout(r, delayMs));
  }
  return '';
}

export function sessionFromHook(input) {
  return { id: String(input.session_id || 'claude'), agent: 'claude-code', cwd: input.cwd || process.cwd() };
}
