import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const MAX_BODY = 256 * 1024;

/**
 * Localhost HTTP API (contracts/http-api.md).
 * `actions` = { setMode(mode), setMuted(bool|undefined) → bool, openUi(what), quit() } supplied by the app.
 */
export function createServer({ service, actions = {}, version = '0.0.0' }) {
  let port = 0;

  const send = (res, status, body) => {
    const data = JSON.stringify(body);
    res.writeHead(status, { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(data), 'Cache-Control': 'no-store' });
    res.end(data);
  };

  const readBody = (req) =>
    new Promise((resolve, reject) => {
      let size = 0;
      const chunks = [];
      req.on('data', (c) => {
        size += c.length;
        if (size > MAX_BODY) {
          reject(Object.assign(new Error('body too large'), { status: 413 }));
          req.destroy();
        } else chunks.push(c);
      });
      req.on('end', () => {
        if (!chunks.length) return resolve({});
        try {
          const v = JSON.parse(Buffer.concat(chunks).toString('utf8'));
          resolve(v && typeof v === 'object' && !Array.isArray(v) ? v : {});
        } catch {
          reject(Object.assign(new Error('bad json'), { status: 400 }));
        }
      });
      req.on('error', reject);
    });

  const server = http.createServer(async (req, res) => {
    // Browsers always send Origin on cross-origin requests; DNS rebinding shows up as a foreign Host.
    const host = (req.headers.host || '').toLowerCase();
    if (req.headers.origin || (host !== `127.0.0.1:${port}` && host !== `localhost:${port}`)) {
      return send(res, 403, { ok: false, error: 'forbidden' });
    }
    const url = (req.url || '/').split('?')[0];
    try {
      if (req.method === 'GET' && url === '/v1/health') return send(res, 200, { ...service.health(), version });
      if (req.method === 'GET' && url === '/v1/state') return send(res, 200, service.state());
      if (req.method !== 'POST') return send(res, 404, { ok: false, error: 'not found' });
      const body = await readBody(req);
      switch (url) {
        case '/v1/say': {
          const r = service.say(body);
          return send(res, r.status, r.body);
        }
        case '/v1/stop':
          return send(res, 200, { ok: true, cancelled: service.stop(body.sessionId) });
        case '/v1/settings': {
          const settings = service.settings.update(body);
          return send(res, 200, { ok: true, settings });
        }
        case '/v1/mode':
          if (!['normal', 'mini', 'micro'].includes(body.mode)) return send(res, 400, { ok: false, error: 'mode must be normal, mini or micro' });
          service.settings.update({ mode: body.mode });
          actions.setMode?.(body.mode);
          return send(res, 200, { ok: true });
        case '/v1/mute': {
          const want = typeof body.muted === 'boolean' ? body.muted : !service.settings.get().muted;
          service.settings.update({ muted: want });
          return send(res, 200, { ok: true, muted: want });
        }
        case '/v1/ui':
          actions.openUi?.(body.open || 'settings');
          return send(res, 200, { ok: true });
        case '/v1/quit':
          send(res, 200, { ok: true });
          setTimeout(() => actions.quit?.(), 50);
          return;
        default:
          return send(res, 404, { ok: false, error: 'not found' });
      }
    } catch (e) {
      return send(res, e.status || 500, { ok: false, error: e.message });
    }
  });

  return {
    server,
    get port() {
      return port;
    },
    /** Listen on the first free port in [start, start+tries). */
    async listen(start, tries = 20) {
      for (let p = start; p < start + tries; p++) {
        const ok = await new Promise((resolve) => {
          const onErr = () => resolve(false);
          server.once('error', onErr);
          server.listen(p, '127.0.0.1', () => {
            server.off('error', onErr);
            resolve(true);
          });
        });
        if (ok) {
          port = server.address().port;
          return port;
        }
      }
      throw new Error(`no free port in ${start}..${start + tries - 1}`);
    },
    close: () => new Promise((r) => server.close(() => r())),
  };
}

export function writeRuntime(file, info) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(info, null, 2));
}

export function clearRuntime(file, pid) {
  try {
    const cur = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (cur.pid === pid) fs.unlinkSync(file);
  } catch {}
}
