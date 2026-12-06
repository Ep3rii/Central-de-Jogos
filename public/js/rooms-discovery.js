// Busca de salas por perto (NSD do plugin LocalServer) com consulta a /api/room de cada sala.
// Sem DOM: plugin, fetch, temporizadores e visibilidade são injetáveis (tests/rooms-discovery.test.js).
// Ciclo de vida: specs/005-navegacao-etapas/contracts/central-navigation.md › Busca de salas.
import { listen as platformListen } from './platform.js';

/** Tempo máximo de uma consulta a /api/room. */
export const ROOM_TIMEOUT_MS = 3000;
/** Intervalo da atualização periódica das salas encontradas. */
export const ROOM_REFRESH_MS = 8000;
/** Consultas seguidas sem resposta até a sala sair da lista. */
export const ROOM_MAX_FAILS = 3;

const globalTimers = {
  setTimeout: (fn, ms) => setTimeout(fn, ms),
  clearTimeout: (id) => clearTimeout(id),
  setInterval: (fn, ms) => setInterval(fn, ms),
  clearInterval: (id) => clearInterval(id),
};

const pageVisible = () => typeof document === 'undefined' || document.visibilityState === 'visible';

/** Host pronto para URL (IPv6 entre colchetes). */
export function hostForUrl(host) {
  return String(host).includes(':') ? `[${host}]` : String(host);
}

/** Endereço base da sala anunciada ("http://host:porta/", sem a porta 80). */
export function roomBase({ host, port }) {
  return `http://${hostForUrl(host)}${Number(port) === 80 ? '' : `:${port}`}/`;
}

/**
 * Consulta `<base>api/room` com tempo limite. Devolve a resposta quando é uma sala do JuntaAí;
 * senão (erro, tempo esgotado, outro serviço) `null`.
 * @param {string} base
 * @param {{ fetch?: typeof fetch, timers?: typeof globalTimers, timeoutMs?: number }} [opts]
 */
export async function fetchRoomInfo(base, { fetch: doFetch = globalThis.fetch, timers = globalTimers, timeoutMs = ROOM_TIMEOUT_MS } = {}) {
  const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
  let timer = null;
  const expired = new Promise((resolve) => {
    timer = timers.setTimeout(() => {
      timer = null;
      if (ctrl) ctrl.abort();
      resolve(null);
    }, timeoutMs);
  });
  const request = (async () => {
    try {
      const res = await doFetch(`${base}api/room`, { cache: 'no-store', signal: ctrl ? ctrl.signal : undefined });
      const data = await res.json();
      return data && data.ok && data.app === 'juntaai' ? data : null;
    } catch {
      return null;
    }
  })();
  try {
    return await Promise.race([request, expired]);
  } finally {
    if (timer !== null) timers.clearTimeout(timer);
  }
}

/**
 * Cria uma busca de salas.
 * @param {object} opts
 * @param {object|null} opts.server plugin LocalServer (null no navegador: nada acontece)
 * @param {Function} [opts.listen] `listen(plugin, evento, cb)` → Promise<{ remove() }>
 * @param {typeof fetch} [opts.fetch]
 * @param {typeof globalTimers} [opts.timers]
 * @param {() => boolean} [opts.isVisible] não sonda com a página oculta
 * @param {() => void} [opts.onChange] chamada a cada mudança na lista, no status ou no erro
 * @param {boolean} [opts.probe] false = só os nomes anunciados (sem /api/room nem atualização)
 */
export function createDiscovery({
  server = null,
  listen = platformListen,
  fetch: doFetch = globalThis.fetch,
  timers = globalTimers,
  isVisible = pageVisible,
  onChange = () => {},
  probe = true,
  timeoutMs = ROOM_TIMEOUT_MS,
  refreshMs = ROOM_REFRESH_MS,
  maxFails = ROOM_MAX_FAILS,
} = {}) {
  /** name -> { name, host, port, info, status: 'loading'|'ok'|'error'|'seen', seq, fails } */
  const entries = new Map();
  let running = false;
  let discovering = false;
  let error = null;
  let handles = [];
  let refreshTimer = null;
  let starting = null;
  /** Muda a cada start/stop: respostas e eventos de uma busca antiga são ignorados. */
  let generation = 0;

  function changed() {
    try {
      onChange();
    } catch {
      /* erro da tela não derruba a busca */
    }
  }

  function removeHandles() {
    for (const p of handles) Promise.resolve(p).then((hd) => hd && hd.remove && hd.remove(), () => {});
    handles = [];
  }

  function stopRefresh() {
    if (refreshTimer !== null) timers.clearInterval(refreshTimer);
    refreshTimer = null;
  }

  function startRefresh() {
    if (!probe || refreshTimer !== null) return;
    refreshTimer = timers.setInterval(() => {
      if (!isVisible()) return;
      for (const entry of entries.values()) probeEntry(entry);
    }, refreshMs);
  }

  async function probeEntry(entry) {
    const seq = (entry.seq = (entry.seq || 0) + 1);
    const gen = generation;
    const info = await fetchRoomInfo(roomBase(entry), { fetch: doFetch, timers, timeoutMs });
    // Busca parada, sala sumida/substituída ou consulta mais nova em andamento.
    if (gen !== generation || entries.get(entry.name) !== entry || entry.seq !== seq) return;
    entry.fails = info ? 0 : (entry.fails || 0) + 1;
    if (entry.fails >= maxFails) {
      // Sala fechada sem aviso de "serviceLost" (ex.: celular do host desligou).
      entries.delete(entry.name);
      changed();
      return;
    }
    const status = info ? 'ok' : 'error';
    const diff = status !== entry.status || JSON.stringify(info) !== JSON.stringify(entry.info);
    entry.info = info;
    entry.status = status;
    if (diff) changed();
  }

  function onFound(s) {
    if (!s || !s.name || !s.host || !s.port) return;
    const name = String(s.name);
    const host = String(s.host).replace(/^\//, '');
    const port = Number(s.port);
    const prev = entries.get(name);
    if (prev && prev.host === host && prev.port === port) return;
    const entry = { name, host, port, info: null, status: probe ? 'loading' : 'seen', seq: 0, fails: 0 };
    entries.set(name, entry);
    changed();
    if (probe && isVisible()) probeEntry(entry);
  }

  function onLost(s) {
    if (s && entries.delete(String(s.name))) changed();
  }

  function onFailed(e) {
    discovering = false;
    running = false;
    stopRefresh();
    error = `não foi possível iniciar a busca (código ${e && e.errorCode !== undefined ? e.errorCode : '?'})`;
    changed();
  }

  function start() {
    if (!server) return Promise.resolve();
    if (running) return starting || Promise.resolve();
    running = true;
    error = null;
    const gen = ++generation;
    removeHandles();
    const guard = (fn) => (data) => {
      if (gen === generation) fn(data);
    };
    handles = [
      listen(server, 'serviceFound', guard(onFound)),
      listen(server, 'serviceLost', guard(onLost)),
      listen(server, 'discoveryFailed', guard(onFailed)),
    ];
    changed();
    const run = (async () => {
      try {
        await server.startDiscovery();
      } catch (err) {
        if (gen !== generation) return;
        running = false;
        error = (err && err.message) || 'erro desconhecido';
        changed();
        return;
      }
      if (gen !== generation) {
        // Parada enquanto o plugin iniciava: desfaz o início — a não ser que uma busca mais nova
        // (restart) já tenha pedido o início ao plugin; um "parar" atrasado a desligaria.
        if (!running) {
          try {
            Promise.resolve(server.stopDiscovery()).catch(() => {});
          } catch {
            /* ignorado */
          }
        }
        return;
      }
      if (!running) return; // discoveryFailed chegou antes
      discovering = true;
      if (isVisible()) startRefresh();
    })();
    starting = run;
    run.finally(() => {
      if (starting === run) starting = null;
    });
    return run;
  }

  function stop() {
    generation++;
    starting = null;
    stopRefresh();
    removeHandles();
    const wasDiscovering = discovering;
    discovering = false;
    running = false;
    if (server && wasDiscovering) {
      try {
        Promise.resolve(server.stopDiscovery()).catch(() => {});
      } catch {
        /* ignorado */
      }
    }
  }

  function restart() {
    stop();
    entries.clear();
    error = null;
    changed();
    return start();
  }

  return {
    start,
    stop,
    restart,
    /** Salas encontradas, ordenadas pelo nome anunciado. */
    rooms: () => Array.from(entries.values()).sort((a, b) => a.name.localeCompare(b.name)),
    /** Nomes vistos: o anunciado e o informado por /api/room. */
    knownNames: () => {
      const names = [];
      for (const r of entries.values()) {
        names.push(r.name);
        if (r.info && r.info.roomName) names.push(String(r.info.roomName));
      }
      return names;
    },
    /** Mensagem de erro da busca (null sem erro). */
    error: () => error,
    /** true enquanto a busca está ligada. */
    running: () => running,
  };
}
