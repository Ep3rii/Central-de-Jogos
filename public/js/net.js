// Conexão com o host: SSE (host → aparelho) + POST JSON (aparelho → host).
// O transporte é trocável (setTransport): no app Android o painel do host fala com a sala
// em processo (ver native-host.js); o padrão é HTTP/SSE.

async function httpPost(path, body) {
  let res;
  try {
    res = await fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body || {}),
      cache: 'no-store',
    });
  } catch {
    throw Object.assign(new Error('Sem conexão com o host.'), { status: 0 });
  }
  let data;
  try {
    data = await res.json();
  } catch {
    data = { ok: false, error: 'Resposta inválida do host.' };
  }
  if (!res.ok || !data.ok) {
    throw Object.assign(new Error(data.error || 'Erro desconhecido.'), { status: res.status });
  }
  return data;
}

async function httpGetInfo(key) {
  const qs = key ? `?key=${encodeURIComponent(key)}` : '';
  const res = await fetch(`/api/info${qs}`, { cache: 'no-store' });
  return res.json();
}

const PING_MS = 10000;

/**
 * Abre o fluxo de eventos e reconecta automaticamente.
 * Jogadores enviam um "ping" periódico para o host saber que o aparelho continua ativo.
 * @param {{as:'host'|'player', pid?:string, key?:string,
 *          onMessage:(m:any)=>void, onStatus:(s:'online'|'offline')=>void,
 *          onClosed?:()=>void}} opts  onClosed: o navegador desistiu do fluxo (ex.: 403)
 */
function httpConnect({ as, pid, key, onMessage, onStatus, onClosed }) {
  let es = null;
  let stopped = false;
  let retryTimer = null;
  const pingTimer =
    as === 'player' && pid
      ? setInterval(() => {
          if (!stopped) httpPost('/api/ping', { pid }).catch(() => {});
        }, PING_MS)
      : null;

  const qs = new URLSearchParams({ as });
  if (pid) qs.set('pid', pid);
  if (key) qs.set('key', key);
  const url = `/api/events?${qs}`;

  function open() {
    clearTimeout(retryTimer);
    if (stopped) return;
    if (es) es.close();
    es = new EventSource(url);
    es.onopen = () => onStatus('online');
    es.onmessage = (e) => {
      let msg;
      try {
        msg = JSON.parse(e.data);
      } catch {
        return;
      }
      // Fim definitivo: não reconectar.
      if (msg.type === 'unknown' || msg.type === 'kicked' || msg.type === 'closed') stop();
      onMessage(msg);
    };
    es.onerror = () => {
      if (stopped) return;
      onStatus('offline');
      // O navegador reconecta sozinho, exceto quando o fluxo foi fechado de vez.
      if (es.readyState === EventSource.CLOSED) {
        if (onClosed) onClosed();
        if (!stopped) retryTimer = setTimeout(open, 2500);
      }
    };
  }

  function stop() {
    stopped = true;
    clearTimeout(retryTimer);
    clearInterval(pingTimer);
    if (es) es.close();
  }

  // Ao voltar da tela bloqueada, força reconexão se o fluxo caiu.
  const onVisible = () => {
    if (document.visibilityState === 'visible' && !stopped && (!es || es.readyState !== EventSource.OPEN)) open();
  };
  document.addEventListener('visibilitychange', onVisible);
  window.addEventListener('online', onVisible);

  open();
  return {
    close() {
      stop();
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('online', onVisible);
    },
  };
}

/** Transporte HTTP/SSE (padrão). */
export const httpTransport = Object.freeze({ post: httpPost, getInfo: httpGetInfo, connect: httpConnect });

let transport = httpTransport;

/**
 * Troca o transporte usado por post/getInfo/connect.
 * @param {{post:Function, getInfo:Function, connect:Function} | null} t  null volta ao HTTP
 */
export function setTransport(t) {
  if (t && (typeof t.post !== 'function' || typeof t.getInfo !== 'function' || typeof t.connect !== 'function')) {
    throw new TypeError('Transporte inválido.');
  }
  transport = t || httpTransport;
}

export function getTransport() {
  return transport;
}

/** POST JSON; lança Error(message) com `status` quando a resposta não é ok. */
export function post(path, body) {
  return transport.post(path, body);
}

export function getInfo(key) {
  return transport.getInfo(key);
}

export function connect(opts) {
  return transport.connect(opts);
}
