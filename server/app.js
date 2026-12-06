// Host Node.js: adaptador HTTP sobre a API compartilhada (public/core/api.js).
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApi, MAX_BODY, HEARTBEAT_MS } from '../public/core/api.js';

const PUBLIC_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
};

/** Rotas "amigáveis" -> arquivo em public/. `/` é a tela do jogador (navegador). */
const PAGES = { '/': 'play.html', '/host': 'host.html', '/central': 'index.html' };

/** Endereços IPv4 da rede local, em ordem de preferência. */
export function lanAddresses() {
  let ifaces;
  try {
    ifaces = os.networkInterfaces();
  } catch {
    // Android 11+ (Termux) pode negar acesso às interfaces.
    return [];
  }
  const out = [];
  for (const [name, list] of Object.entries(ifaces || {})) {
    for (const addr of list || []) {
      const v4 = addr.family === 'IPv4' || addr.family === 4;
      if (!v4 || addr.internal) continue;
      if (addr.address.startsWith('169.254.')) continue; // link-local
      out.push({ name, address: addr.address });
    }
  }
  const score = ({ name, address }) => {
    let s = 0;
    if (/^192\.168\./.test(address)) s -= 30;
    else if (/^10\./.test(address)) s -= 20;
    else if (/^172\.(1[6-9]|2\d|3[01])\./.test(address)) s -= 10;
    if (/^(wlan|wl|wi-?fi|en|eth|ap|swlan)/i.test(name)) s -= 5;
    if (/(vbox|vmnet|virtual|docker|br-|veth|tun|tap|utun|zt|tailscale|vethernet|hyper-v)/i.test(name)) s += 50;
    return s;
  };
  return out.sort((a, b) => score(a) - score(b)).map((a) => a.address);
}

/**
 * Segmentos que o Windows interpretaria como outro arquivo: fluxo alternativo
 * do NTFS (`index.html::$DATA`, qualquer `:`) ou ponto/espaço no fim
 * (`index.html.` abre `index.html`). Nenhum arquivo de public/ tem esses nomes,
 * então são recusados em qualquer sistema, para o comportamento ser igual.
 */
function hasAmbiguousSegment(decoded) {
  return decoded
    .split(/[\\/]+/)
    .some((seg) => seg.includes(':') || (seg !== '.' && seg !== '..' && /[. ]$/.test(seg)));
}

function sendJson(res, status, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

/** Lê o corpo como texto, até MAX_BODY bytes. Retorna null se exceder. */
function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    let tooBig = false;
    const chunks = [];
    req.on('data', (chunk) => {
      if (tooBig) return;
      size += chunk.length;
      if (size > MAX_BODY) {
        tooBig = true;
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(tooBig ? null : Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

/**
 * Cria o servidor do JuntaAí.
 * @param {object} [opts]  mesmas opções de createApi, mais:
 * @param {string} [opts.publicHost]  IP/host anunciado no QR (sobrepõe a detecção)
 */
export function createApp(opts = {}) {
  let port = 0;
  function joinUrls() {
    const hosts = opts.publicHost ? [opts.publicHost] : lanAddresses();
    return hosts.map((h) => `http://${h}${port === 80 ? '' : `:${port}`}/`);
  }
  const api = createApi({ ...opts, joinUrls });
  const { hub, hostKey } = api;

  // ---------- estáticos ----------

  function serveStatic(req, res, pathname) {
    const rel = PAGES[pathname] || pathname.replace(/^\/+/, '');
    let decoded;
    try {
      decoded = decodeURIComponent(rel);
    } catch {
      return sendJson(res, 400, { ok: false, error: 'Caminho inválido.' });
    }
    const file = path.normalize(path.join(PUBLIC_DIR, decoded));
    if (!file.startsWith(PUBLIC_DIR + path.sep) || decoded.includes('\0') || hasAmbiguousSegment(decoded)) {
      return sendJson(res, 404, { ok: false, error: 'Não encontrado.' });
    }
    fs.stat(file, (err, st) => {
      if (err || !st.isFile()) return sendJson(res, 404, { ok: false, error: 'Não encontrado.' });
      const type = MIME[path.extname(file).toLowerCase()] || 'application/octet-stream';
      res.writeHead(200, {
        'Content-Type': type,
        'Content-Length': st.size,
        'Cache-Control': 'no-cache',
        'X-Content-Type-Options': 'nosniff',
      });
      if (req.method === 'HEAD') return res.end();
      fs.createReadStream(file).pipe(res);
      return undefined;
    });
    return undefined;
  }

  // ---------- SSE ----------

  function openSse(req, res, open) {
    res.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-store',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    });
    res.write('retry: 2000\n\n');
    let closed = false;
    const beat = setInterval(() => {
      if (!closed) res.write(': ping\n\n');
    }, HEARTBEAT_MS);
    const stream = {
      send(obj) {
        if (!closed) res.write(`data: ${JSON.stringify(obj)}\n\n`);
      },
      close() {
        if (closed) return;
        closed = true;
        clearInterval(beat);
        res.end();
      },
      /** Derruba a conexão (conexões "mortas" que não fecharam sozinhas). */
      destroy() {
        closed = true;
        clearInterval(beat);
        res.destroy();
      },
    };
    req.socket.setNoDelay(true);
    const detach = open(stream);
    res.on('close', () => {
      closed = true;
      clearInterval(beat);
      if (detach) detach();
    });
  }

  // ---------- servidor ----------

  const server = http.createServer(async (req, res) => {
    let url;
    try {
      url = new URL(req.url, 'http://localhost');
    } catch {
      return sendJson(res, 400, { ok: false, error: 'URL inválida.' });
    }
    try {
      if (url.pathname.startsWith('/api/')) {
        const body = req.method === 'POST' ? await readBody(req) : '';
        if (body === null) return sendJson(res, 413, { ok: false, error: 'Requisição muito grande.' });
        const out = api.handle({
          method: req.method,
          path: url.pathname,
          query: url.searchParams,
          headers: req.headers,
          body,
          remoteAddress: req.socket.remoteAddress || '',
        });
        if (out.sse) return openSse(req, res, out.open);
        res.writeHead(out.status, { ...out.headers, 'Content-Length': Buffer.byteLength(out.body) });
        return res.end(out.body);
      }
      if (req.method !== 'GET' && req.method !== 'HEAD') {
        return sendJson(res, 405, { ok: false, error: 'Método não permitido.' });
      }
      return serveStatic(req, res, url.pathname);
    } catch (err) {
      (opts.log || console.error)(`erro interno: ${err && err.stack}`);
      if (!res.headersSent) sendJson(res, 500, { ok: false, error: 'Erro interno do servidor.' });
      return undefined;
    }
  });
  // Conexões SSE são longas; não deixe o Node derrubá-las.
  server.requestTimeout = 0;
  server.headersTimeout = 30000;
  server.keepAliveTimeout = 65000;

  return {
    server,
    hub,
    hostKey,
    joinUrls,
    /** Escuta em `wantedPort`; se ocupada, tenta as próximas (até 10). */
    listen(wantedPort = 8080, host = '0.0.0.0') {
      return new Promise((resolve, reject) => {
        let attempt = 0;
        const tryPort = (p) => {
          const onError = (err) => {
            server.off('listening', onListening);
            if (err.code === 'EADDRINUSE' && wantedPort !== 0 && attempt < 10) {
              attempt += 1;
              tryPort(p + 1);
            } else {
              reject(err);
            }
          };
          const onListening = () => {
            server.off('error', onError);
            port = server.address().port;
            resolve(port);
          };
          server.once('error', onError);
          server.once('listening', onListening);
          server.listen(p, host);
        };
        tryPort(wantedPort);
      });
    },
    close() {
      api.close();
      return new Promise((resolve) => {
        server.close(() => resolve());
        if (typeof server.closeAllConnections === 'function') server.closeAllConnections();
      });
    },
  };
}
