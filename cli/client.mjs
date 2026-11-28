// Runtime discovery, HTTP client and app autostart. Dependency-free; used by the CLI and hooks.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

export const HOME = process.env.KITTENVOICE_HOME || path.join(os.homedir(), '.kittenvoice');
export const RUNTIME_FILE = path.join(HOME, 'runtime.json');
export const APP_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const DEFAULT_PORT = 47290;

export function runtime() {
  try {
    return JSON.parse(fs.readFileSync(RUNTIME_FILE, 'utf8'));
  } catch {
    return null;
  }
}

export function port() {
  return Number(process.env.KITTENVOICE_PORT) || runtime()?.port || DEFAULT_PORT;
}

/** Minimal JSON request to the local service. Rejects on network errors and timeouts. */
export function request(method, route, body, { timeout = 1500, p = port() } = {}) {
  return new Promise((resolve, reject) => {
    const data = body === undefined ? undefined : JSON.stringify(body);
    const req = http.request(
      { host: '127.0.0.1', port: p, method, path: route, timeout, headers: data ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(data) } : {} },
      (res) => {
        let s = '';
        res.setEncoding('utf8');
        res.on('data', (c) => (s += c));
        res.on('end', () => {
          try {
            resolve({ status: res.statusCode, body: JSON.parse(s) });
          } catch {
            reject(new Error(`bad response (${res.statusCode})`));
          }
        });
      },
    );
    req.on('timeout', () => req.destroy(new Error('timeout')));
    req.on('error', reject);
    req.end(data);
  });
}

export async function health(timeout = 800) {
  try {
    const r = await request('GET', '/v1/health', undefined, { timeout });
    return r.body?.name === 'kittenvoice' ? r.body : null;
  } catch {
    return null;
  }
}

export function electronBinary() {
  if (process.env.KITTENVOICE_ELECTRON) return process.env.KITTENVOICE_ELECTRON;
  try {
    const require = createRequire(path.join(APP_ROOT, 'package.json'));
    const bin = require('electron'); // the electron package exports its binary path
    if (typeof bin === 'string' && fs.existsSync(bin)) return bin;
  } catch {}
  return null;
}

/** Launch the app detached. Returns false if Electron isn't installed. */
export function launchApp(extraArgs = []) {
  const bin = electronBinary();
  if (!bin) return false;
  const args = [APP_ROOT, ...extraArgs];
  if (process.platform === 'linux' && process.env.KITTENVOICE_WAYLAND !== '1') args.unshift('--ozone-platform=x11');
  const env = { ...process.env };
  delete env.ELECTRON_RUN_AS_NODE;
  fs.mkdirSync(path.join(HOME, 'logs'), { recursive: true });
  const out = fs.openSync(path.join(HOME, 'logs', 'app-stdout.log'), 'a');
  const child = spawn(bin, args, { detached: true, stdio: ['ignore', out, out], env, windowsHide: false });
  child.unref();
  return true;
}

/** Make sure the app is up; launch it and wait up to `waitMs`. */
export async function ensureApp(waitMs = 60000) {
  if (await health()) return true;
  // Another caller (e.g. two agent hooks at once) may have just launched it: give that launch a moment.
  const lock = path.join(HOME, 'launching');
  let fresh = false;
  try {
    fresh = Date.now() - fs.statSync(lock).mtimeMs < 20000;
  } catch {}
  if (!fresh) {
    fs.mkdirSync(HOME, { recursive: true });
    fs.writeFileSync(lock, String(process.pid));
    if (!launchApp()) return false;
  }
  const end = Date.now() + waitMs;
  while (Date.now() < end) {
    await new Promise((r) => setTimeout(r, 400));
    if (await health(500)) return true;
  }
  return false;
}

export function pidAlive(pid) {
  try {
    process.kill(pid, 0);
    return true;
  } catch (e) {
    return e.code === 'EPERM';
  }
}

/** Run this CLI again, detached, so a hook can return immediately while delivery continues. */
export function detachedCli(args, stdinText) {
  const cli = path.join(APP_ROOT, 'cli', 'kittenvoice.mjs');
  const child = spawn(process.execPath, [cli, ...args], { detached: true, stdio: [stdinText ? 'pipe' : 'ignore', 'ignore', 'ignore'], windowsHide: true });
  if (stdinText) {
    child.stdin.end(stdinText);
  }
  child.unref();
}
