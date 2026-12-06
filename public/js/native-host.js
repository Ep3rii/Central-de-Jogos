/**
 * Host dentro do app Android: liga o plugin nativo `LocalServer` (rede) à API da sala
 * (public/core/api.js), que roda aqui na WebView do painel do host.
 * Contrato do plugin: specs/002-app-android/contracts/native-bridge.md
 *
 * Também fornece um transporte LOCAL para o painel do host (chamadas em processo, com
 * privilégio de host), no mesmo formato de net.js: { post, getInfo, connect }.
 */
import { createApi, HEARTBEAT_MS } from '../core/api.js';
import { getLocalServer } from './platform.js';

const ADDRESS_POLL_MS = 10000;

let current = null; // sessão ativa (uma por página)

function lowerHeaders(raw) {
  const out = {};
  if (raw && typeof raw === 'object') {
    for (const [k, v] of Object.entries(raw)) out[String(k).toLowerCase()] = String(v);
  }
  return out;
}

function cleanAddress(a) {
  return String(a || '').replace(/^\//, '');
}

function sameList(a, b) {
  return a.length === b.length && a.every((x, i) => x === b[i]);
}

function jsonError(status, error) {
  return {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
    body: JSON.stringify({ ok: false, error }),
  };
}

function parseBody(out) {
  try {
    return JSON.parse(out.body);
  } catch {
    return { ok: false, error: 'Resposta inválida do host.' };
  }
}

/** Cópia "de rede" da mensagem (o cliente nunca compartilha objetos com o núcleo). */
function clone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

/** Transporte em processo para o painel do host (req.local = true). */
/** Intervalo do sinal de vida do jogador em processo (igual ao do transporte HTTP). */
const PING_MS = 10000;

export function createLocalTransport(api) {
  function call(method, path, query, body) {
    return api.handle({
      method,
      path,
      query: new URLSearchParams(query || ''),
      headers: { host: 'localhost', 'content-type': 'application/json' },
      body: body === undefined ? '' : JSON.stringify(body || {}),
      remoteAddress: 'local',
      local: true,
    });
  }

  return {
    async post(path, body) {
      await null; // sempre assíncrono, como a rede
      const out = call('POST', path, '', body);
      if (out.sse) throw Object.assign(new Error('Resposta inválida do host.'), { status: 500 });
      const data = parseBody(out);
      if (out.status < 200 || out.status >= 300 || !data.ok) {
        throw Object.assign(new Error(data.error || 'Erro desconhecido.'), { status: out.status });
      }
      return data;
    },

    async getInfo(key) {
      await null;
      const out = call('GET', '/api/info', key ? { key } : '');
      return parseBody(out);
    },

    connect({ as, pid, key, onMessage, onStatus, onClosed }) {
      const qs = new URLSearchParams({ as });
      if (pid) qs.set('pid', pid);
      if (key) qs.set('key', key);
      const out = call('GET', '/api/events', qs);
      let closed = false;
      let detach = null;
      // Entrega assíncrona e em ordem (microtarefas), igual a mensagens chegando da rede.
      const deliver = (fn) =>
        queueMicrotask(() => {
          if (!closed) fn();
        });

      if (!out.sse) {
        deliver(() => {
          closed = true;
          onStatus('offline');
          if (onClosed) onClosed();
        });
        return { close() { closed = true; } };
      }

      const end = () => {
        if (closed) return;
        deliver(() => onStatus('offline'));
        // marca como fechado depois de entregar o "offline"
        queueMicrotask(() => {
          closed = true;
        });
        if (detach) detach();
        detach = null;
      };
      const stream = {
        send(obj) {
          if (closed) return;
          const msg = clone(obj);
          deliver(() => onMessage(msg));
        },
        close: end,
        destroy: end,
      };
      deliver(() => onStatus('online'));
      detach = out.open(stream) || null;
      // Jogador em processo (P7, host que também joga): mesmo sinal de vida do transporte HTTP,
      // senão o servidor considera a conexão morta após 35 s e a derruba.
      const ping =
        as === 'player' && pid
          ? setInterval(() => {
              if (!closed) call('POST', '/api/ping', '', { pid });
            }, PING_MS)
          : null;
      if (ping && ping.unref) ping.unref();
      return {
        close() {
          closed = true;
          if (ping) clearInterval(ping);
          const d = detach;
          detach = null;
          if (d) d();
        },
      };
    },
  };
}

/**
 * Inicia a sala neste aparelho.
 * @param {object} [opts]
 * @param {string} [opts.roomName]
 * @param {number} [opts.port=8080]
 * @param {object} [opts.server]   plugin LocalServer (injeção para testes)
 * @param {boolean} [opts.trustLoopback=false]  tratar 127.0.0.1 como host (desligado: outros apps do aparelho)
 * @param {(addresses:string[], port:number) => void} [opts.onAddressesChange]
 * @param {(msg:string) => void} [opts.log]
 * @param {() => void} [opts.onCloseRequested]  "Fechar sala" tocado na notificação do Android. Sem ele,
 *        a sala é fechada aqui (stop()); o painel recebe {type:'closed'} pelo transporte local.
 * @returns {Promise<{api, transport, port:number, addresses:string[], hostKey:string,
 *                    refreshAddresses:() => Promise<string[]>, stop:() => Promise<void>}>}
 */
export async function startNativeHost(opts = {}) {
  if (current) await stopNativeHost();
  const server = opts.server || getLocalServer();
  if (!server) throw new Error('O servidor da sala só funciona dentro do app.');
  const log = opts.log || ((m) => console.log(`[sala] ${m}`));
  const wantedPort = Number(opts.port) || 8080;

  const state = { addresses: [], port: wantedPort };
  const api = createApi({
    // No celular, loopback NÃO é host: qualquer outro app do aparelho alcança 127.0.0.1.
    // O painel usa o transporte local (req.local); outros aparelhos usam a chave (?key=).
    trustLoopback: opts.trustLoopback === true,
    roomName: opts.roomName,
    joinUrls: () => state.addresses.map((a) => `http://${a}:${state.port}/`),
    log,
  });

  // ---------- fluxos SSE nativos ----------

  const streams = new Map(); // id -> { chain, closing, beat, detach, done }

  function enqueue(st, fn) {
    st.chain = st.chain.then(fn);
    st.chain = st.chain.catch(() => finish(st.id, false));
  }

  function write(st, data) {
    if (st.closing) return;
    enqueue(st, () => server.streamWrite({ id: st.id, data }));
  }

  /** Encerra o fluxo `id`. sendClose: pedir ao plugin para fechar a conexão. */
  function finish(id, sendClose) {
    const st = streams.get(id);
    if (!st) return;
    streams.delete(id);
    st.closing = true;
    clearInterval(st.beat);
    if (st.detach) {
      const d = st.detach;
      st.detach = null;
      d();
    }
    st.done = true;
    if (sendClose) {
      st.chain = st.chain.then(() => server.streamClose({ id })).catch(() => {});
    }
    pendingCloses.push(st.chain);
  }

  function openSse(id, open) {
    const st = { id, chain: null, closing: false, beat: null, detach: null, done: false };
    streams.set(id, st);
    st.chain = Promise.resolve(server.openStream({ id }));
    st.chain = st.chain.catch(() => finish(id, false));
    write(st, 'retry: 2000\n\n');
    st.beat = setInterval(() => write(st, ': ping\n\n'), HEARTBEAT_MS);
    const stream = {
      send(obj) {
        write(st, `data: ${JSON.stringify(obj)}\n\n`);
      },
      close() {
        finish(id, true);
      },
      destroy() {
        finish(id, true);
      },
    };
    let detach = null;
    try {
      detach = open(stream);
    } catch (err) {
      log(`erro ao abrir fluxo: ${err && err.message}`);
      finish(id, true);
    }
    if (typeof detach === 'function') {
      if (st.done) detach(); // fechado durante open() (ex.: jogador desconhecido)
      else st.detach = detach;
    }
  }

  // ---------- requisições ----------

  function onRequest(data) {
    if (!data || data.id === undefined) return;
    const id = data.id;
    let out;
    try {
      out = api.handle({
        method: String(data.method || 'GET').toUpperCase(),
        path: String(data.path || '/').split('?')[0],
        query: new URLSearchParams(typeof data.query === 'string' ? data.query.replace(/^\?/, '') : ''),
        headers: lowerHeaders(data.headers),
        body: typeof data.body === 'string' ? data.body : '',
        remoteAddress: cleanAddress(data.remoteAddress),
      });
    } catch (err) {
      log(`erro interno: ${err && err.stack}`);
      out = jsonError(500, 'Erro interno do servidor.');
    }
    if (out.sse) {
      openSse(id, out.open);
      return;
    }
    Promise.resolve(server.respond({ id, status: out.status, headers: out.headers || {}, body: out.body || '' })).catch(
      (err) => log(`falha ao responder: ${err && err.message}`)
    );
  }

  const handles = [];
  async function addListener(event, cb) {
    const h = await server.addListener(event, cb);
    handles.push(h);
  }

  // ---------- endereços ----------

  async function refreshAddresses() {
    let list = state.addresses;
    try {
      const res = await server.getAddresses();
      list = ((res && res.addresses) || []).map(cleanAddress).filter(Boolean);
    } catch {
      return state.addresses;
    }
    if (!sameList(list, state.addresses)) {
      state.addresses = list;
      if (opts.onAddressesChange) {
        try {
          opts.onAddressesChange(list.slice(), state.port);
        } catch {
          /* ignorado */
        }
      }
    }
    return list;
  }

  let stopped = false;
  let pollTimer = null;
  /** Escritas/fechamentos de fluxo em andamento (para drenar antes de parar o servidor). */
  const pendingCloses = [];

  async function stop() {
    if (stopped) return;
    stopped = true;
    if (current === session) current = null;
    clearInterval(pollTimer);
    if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVisible);
    api.close(); // envia {type:'closed'} a todos e fecha os fluxos
    for (const id of Array.from(streams.keys())) finish(id, true);
    // Espera o aviso "sala encerrada" sair antes de derrubar o servidor (no máximo 1,5 s).
    await Promise.race([
      Promise.allSettled(pendingCloses.splice(0)),
      new Promise((resolve) => setTimeout(resolve, 1500)),
    ]);
    for (const h of handles.splice(0)) {
      try {
        const r = h && h.remove && h.remove();
        if (r && typeof r.catch === 'function') r.catch(() => {});
      } catch {
        /* ignorado */
      }
    }
    try {
      await server.stop();
    } catch {
      /* ignorado */
    }
  }

  const onVisible = () => {
    if (typeof document !== 'undefined' && document.visibilityState === 'visible') refreshAddresses();
  };

  const session = {
    api,
    hostKey: api.hostKey,
    transport: createLocalTransport(api),
    get port() {
      return state.port;
    },
    get addresses() {
      return state.addresses.slice();
    },
    refreshAddresses,
    stop,
  };
  current = session;

  try {
    await addListener('request', onRequest);
    await addListener('streamClosed', (d) => d && finish(d.id, false));
    // Notificação "Sala aberta" → "Fechar sala" (o app pode estar em segundo plano).
    await addListener('closeRequested', () => {
      if (stopped) return;
      if (opts.onCloseRequested) {
        try {
          opts.onCloseRequested();
          return;
        } catch (err) {
          log(`erro ao fechar a sala: ${err && err.message}`);
        }
      }
      stop().catch(() => {});
    });
    const res = await server.start({ port: wantedPort, serviceName: api.hub.roomName });
    state.port = Number(res && res.port) || wantedPort;
    state.addresses = ((res && res.addresses) || []).map(cleanAddress).filter(Boolean);
    // Android 17+: sem a permissão de rede local a sala não é anunciada nem alcançada por outros aparelhos.
    session.needsLocalNetwork = Boolean(res && res.needsLocalNetwork);
  } catch (err) {
    await stop();
    throw Object.assign(new Error((err && err.message) || 'Não foi possível iniciar o servidor da sala.'), { cause: err });
  }

  // A rede pode mudar (Wi‑Fi/hotspot ligados depois): atualiza os endereços periodicamente.
  pollTimer = setInterval(refreshAddresses, ADDRESS_POLL_MS);
  if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVisible);
  return session;
}

/** Fecha a sala ativa (servidor nativo e núcleo). */
export async function stopNativeHost() {
  if (current) await current.stop();
}

export function activeNativeHost() {
  return current;
}
