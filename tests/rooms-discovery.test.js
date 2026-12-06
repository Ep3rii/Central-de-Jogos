// Spec 005 — busca de salas por perto (public/js/rooms-discovery.js) com plugin, fetch e relógio falsos.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createDiscovery,
  fetchRoomInfo,
  roomBase,
  hostForUrl,
  ROOM_TIMEOUT_MS,
  ROOM_REFRESH_MS,
  ROOM_MAX_FAILS,
} from '../public/js/rooms-discovery.js';

// ---------- dublês ----------

/** Relógio manual: os temporizadores só disparam em advance(). */
function fakeTimers() {
  let now = 0;
  let nextId = 1;
  const pending = new Map(); // id -> { at, fn, every }
  const api = {
    setTimeout(fn, ms = 0) {
      const id = nextId++;
      pending.set(id, { at: now + ms, fn, every: 0 });
      return id;
    },
    clearTimeout(id) {
      pending.delete(id);
    },
    setInterval(fn, ms) {
      const id = nextId++;
      pending.set(id, { at: now + ms, fn, every: ms });
      return id;
    },
    clearInterval(id) {
      pending.delete(id);
    },
    advance(ms) {
      const end = now + ms;
      for (;;) {
        let due = null;
        for (const [id, t] of pending) if (t.at <= end && (!due || t.at < due[1].at)) due = [id, t];
        if (!due) break;
        const [id, t] = due;
        now = t.at;
        if (t.every) t.at += t.every;
        else pending.delete(id);
        t.fn();
      }
      now = end;
    },
    count: () => pending.size,
  };
  return api;
}

/** Plugin LocalServer falso: guarda ouvintes e chamadas de start/stop. */
function fakeServer({ startError = null } = {}) {
  const listeners = new Map();
  const srv = {
    starts: 0,
    stops: 0,
    removed: 0,
    async addListener(event, cb) {
      if (!listeners.has(event)) listeners.set(event, new Set());
      listeners.get(event).add(cb);
      return {
        remove: () => {
          srv.removed++;
          listeners.get(event).delete(cb);
        },
      };
    },
    async startDiscovery() {
      srv.starts++;
      if (startError) throw new Error(startError);
    },
    async stopDiscovery() {
      srv.stops++;
    },
    emit(event, data) {
      for (const cb of listeners.get(event) || []) cb(data);
    },
    listenerCount() {
      let n = 0;
      for (const s of listeners.values()) n += s.size;
      return n;
    },
  };
  return srv;
}

/** fetch falso: cada chamada fica pendente até o teste responder; rejeita se abortada. */
function fakeFetch({ honorAbort = true } = {}) {
  const calls = [];
  const fn = (url, opts = {}) =>
    new Promise((resolve, reject) => {
      const call = {
        url,
        opts,
        ok: (data) => resolve({ json: async () => data }),
        fail: (err = new Error('rede')) => reject(err),
      };
      calls.push(call);
      if (honorAbort && opts.signal) opts.signal.addEventListener('abort', () => reject(new Error('abortado')));
    });
  fn.calls = calls;
  return fn;
}

const flush = async (n = 6) => {
  for (let i = 0; i < n; i++) await new Promise((r) => setImmediate(r));
};

const roomInfo = (extra = {}) => ({ ok: true, app: 'juntaai', roomName: 'Sala de Ana', players: 2, game: null, ...extra });
const svc = (name = 'Sala de Ana', host = '10.0.0.5', port = 8080) => ({ name, host, port });

function setup(opts = {}) {
  const server = 'server' in opts ? opts.server : fakeServer(opts.serverOpts);
  const timers = fakeTimers();
  const fetch = fakeFetch(opts.fetchOpts);
  let visible = true;
  const changes = [];
  const d = createDiscovery({
    server,
    fetch,
    timers,
    isVisible: () => visible,
    onChange: () => changes.push(d.rooms().length),
    ...opts.extra,
  });
  return { d, server, timers, fetch, changes, setVisible: (v) => (visible = v) };
}

// ---------- utilitários de endereço ----------

test('hostForUrl e roomBase montam a URL da sala (IPv6 entre colchetes, porta 80 omitida)', () => {
  assert.equal(hostForUrl('10.0.0.5'), '10.0.0.5');
  assert.equal(hostForUrl('fe80::1'), '[fe80::1]');
  assert.equal(roomBase({ host: '10.0.0.5', port: 8080 }), 'http://10.0.0.5:8080/');
  assert.equal(roomBase({ host: '10.0.0.5', port: 80 }), 'http://10.0.0.5/');
  assert.equal(roomBase({ host: 'fe80::1', port: 8080 }), 'http://[fe80::1]:8080/');
});

test('constantes: consulta com 3 s, atualização a cada 8 s, 3 falhas', () => {
  assert.equal(ROOM_TIMEOUT_MS, 3000);
  assert.equal(ROOM_REFRESH_MS, 8000);
  assert.equal(ROOM_MAX_FAILS, 3);
});

test('fetchRoomInfo: aceita só respostas do JuntaAí; erro e tempo esgotado = null', async () => {
  const timers = fakeTimers();
  const fetch = fakeFetch();
  let p = fetchRoomInfo('http://10.0.0.5:8080/', { fetch, timers });
  assert.equal(fetch.calls[0].url, 'http://10.0.0.5:8080/api/room');
  assert.equal(fetch.calls[0].opts.cache, 'no-store');
  fetch.calls[0].ok(roomInfo());
  assert.deepEqual(await p, roomInfo());

  p = fetchRoomInfo('http://10.0.0.5:8080/', { fetch, timers });
  fetch.calls[1].ok({ ok: true, app: 'outro' });
  assert.equal(await p, null);

  p = fetchRoomInfo('http://10.0.0.5:8080/', { fetch, timers });
  fetch.calls[2].fail();
  assert.equal(await p, null);

  p = fetchRoomInfo('http://10.0.0.5:8080/', { fetch, timers });
  timers.advance(ROOM_TIMEOUT_MS);
  assert.equal(await p, null);
  assert.equal(timers.count(), 0, 'nenhum temporizador sobrando');
});

// ---------- ciclo da busca ----------

test('sala encontrada é sondada e fica "ok"; perdida sai da lista', async () => {
  const { d, server, fetch, changes } = setup();
  await d.start();
  assert.equal(server.starts, 1);
  assert.equal(d.running(), true);

  server.emit('serviceFound', svc('Sala de Ana', '/10.0.0.5', 8080));
  let [r] = d.rooms();
  assert.equal(r.name, 'Sala de Ana');
  assert.equal(r.host, '10.0.0.5', 'barra inicial do NSD removida');
  assert.equal(r.port, 8080);
  assert.equal(r.status, 'loading');
  assert.equal(fetch.calls.length, 1);
  assert.equal(fetch.calls[0].url, 'http://10.0.0.5:8080/api/room');

  fetch.calls[0].ok(roomInfo());
  await flush();
  [r] = d.rooms();
  assert.equal(r.status, 'ok');
  assert.equal(r.info.players, 2);
  assert.equal(r.fails, 0);

  server.emit('serviceLost', { name: 'Sala de Ana' });
  assert.equal(d.rooms().length, 0);
  assert.ok(changes.length >= 3);
  assert.equal(changes.at(-1), 0);
});

test('anúncios incompletos são ignorados; mesmo endereço não repete; endereço novo substitui', async () => {
  const { d, server, fetch } = setup();
  await d.start();
  server.emit('serviceFound', null);
  server.emit('serviceFound', { name: 'X' });
  server.emit('serviceFound', { name: 'X', host: '10.0.0.9' });
  assert.equal(d.rooms().length, 0);

  server.emit('serviceFound', svc());
  server.emit('serviceFound', svc());
  assert.equal(fetch.calls.length, 1);

  server.emit('serviceFound', svc('Sala de Ana', '10.0.0.6', 8081));
  assert.equal(d.rooms().length, 1);
  assert.equal(d.rooms()[0].host, '10.0.0.6');
  assert.equal(fetch.calls.length, 2);
});

test('lista ordenada por nome', async () => {
  const { d, server } = setup();
  await d.start();
  server.emit('serviceFound', svc('Sala de Bia', '10.0.0.2'));
  server.emit('serviceFound', svc('Sala de Ana', '10.0.0.3'));
  assert.deepEqual(d.rooms().map((r) => r.name), ['Sala de Ana', 'Sala de Bia']);
});

test('sondagem com tempo limite: sem resposta em 3 s vira "error"', async () => {
  const { d, server, timers } = setup();
  await d.start();
  server.emit('serviceFound', svc());
  timers.advance(ROOM_TIMEOUT_MS - 1);
  await flush();
  assert.equal(d.rooms()[0].status, 'loading');
  timers.advance(1);
  await flush();
  const [r] = d.rooms();
  assert.equal(r.status, 'error');
  assert.equal(r.info, null);
  assert.equal(r.fails, 1);
});

test('seq descarta resposta velha', async () => {
  const { d, server, timers, fetch } = setup({ fetchOpts: { honorAbort: false }, extra: { timeoutMs: 60000 } });
  await d.start();
  server.emit('serviceFound', svc());
  timers.advance(ROOM_REFRESH_MS); // segunda consulta enquanto a primeira está pendente
  assert.equal(fetch.calls.length, 2);
  fetch.calls[1].ok(roomInfo({ players: 4 }));
  await flush();
  fetch.calls[0].ok(roomInfo({ players: 9 }));
  await flush();
  assert.equal(d.rooms()[0].info.players, 4);
});

test('3 falhas seguidas removem a sala; uma resposta zera a contagem', async () => {
  const { d, server, timers, fetch } = setup();
  await d.start();
  server.emit('serviceFound', svc());
  fetch.calls[0].fail();
  await flush();
  assert.equal(d.rooms()[0].fails, 1);
  timers.advance(ROOM_REFRESH_MS);
  fetch.calls[1].ok(roomInfo());
  await flush();
  assert.equal(d.rooms()[0].fails, 0);
  assert.equal(d.rooms()[0].status, 'ok');

  for (let i = 1; i <= ROOM_MAX_FAILS; i++) {
    timers.advance(ROOM_REFRESH_MS);
    fetch.calls.at(-1).fail();
    await flush();
    if (i < ROOM_MAX_FAILS) {
      assert.equal(d.rooms().length, 1, `falha ${i}`);
      assert.equal(d.rooms()[0].status, 'error');
    }
  }
  assert.equal(d.rooms().length, 0);
});

test('atualização periódica consulta todas as salas a cada 8 s', async () => {
  const { d, server, timers, fetch } = setup();
  await d.start();
  server.emit('serviceFound', svc('A', '10.0.0.2'));
  server.emit('serviceFound', svc('B', '10.0.0.3'));
  for (const c of fetch.calls) c.ok(roomInfo());
  await flush();
  assert.equal(fetch.calls.length, 2);
  timers.advance(ROOM_REFRESH_MS - 1);
  assert.equal(fetch.calls.length, 2);
  timers.advance(1);
  assert.equal(fetch.calls.length, 4);
  timers.advance(ROOM_REFRESH_MS);
  assert.equal(fetch.calls.length, 6);
});

test('stop() para tudo: plugin, temporizadores, ouvintes e respostas pendentes', async () => {
  const { d, server, timers, fetch } = setup();
  await d.start();
  server.emit('serviceFound', svc());
  assert.ok(server.listenerCount() > 0);
  d.stop();
  await flush();
  assert.equal(server.stops, 1);
  assert.equal(d.running(), false);
  assert.equal(server.listenerCount(), 0, 'ouvintes do plugin removidos');
  fetch.calls[0].ok(roomInfo({ players: 7 }));
  await flush();
  assert.notEqual(d.rooms()[0] && d.rooms()[0].status, 'ok', 'resposta depois do stop é ignorada');
  const n = fetch.calls.length;
  timers.advance(ROOM_REFRESH_MS * 3);
  assert.equal(fetch.calls.length, n, 'sem novas consultas');
  server.emit('serviceFound', svc('Nova', '10.0.0.8'));
  assert.ok(!d.rooms().some((r) => r.name === 'Nova'));
  assert.equal(timers.count(), 0);
  d.stop(); // idempotente
  assert.equal(server.stops, 1);
});

test('restart() começa do zero', async () => {
  const { d, server, fetch } = setup();
  await d.start();
  server.emit('serviceFound', svc());
  fetch.calls[0].ok(roomInfo());
  await flush();
  assert.equal(d.rooms().length, 1);
  await d.restart();
  assert.equal(d.rooms().length, 0);
  assert.equal(server.starts, 2);
  assert.equal(server.stops, 1);
  assert.equal(d.running(), true);
  server.emit('serviceFound', svc());
  assert.equal(d.rooms().length, 1);
  assert.equal(server.listenerCount(), 3, 'sem ouvintes duplicados');
});

test('start() duas vezes não duplica a busca', async () => {
  const { d, server } = setup();
  await Promise.all([d.start(), d.start()]);
  assert.equal(server.starts, 1);
  assert.equal(server.listenerCount(), 3);
});

test('probe: false guarda só nomes, sem sondar nem atualizar', async () => {
  const { d, server, timers, fetch } = setup({ extra: { probe: false } });
  await d.start();
  server.emit('serviceFound', svc('Sala de Ana'));
  server.emit('serviceFound', svc('Sala de Bia', '10.0.0.7'));
  timers.advance(ROOM_REFRESH_MS * 2);
  await flush();
  assert.equal(fetch.calls.length, 0);
  assert.equal(timers.count(), 0);
  assert.deepEqual(d.knownNames().sort(), ['Sala de Ana', 'Sala de Bia']);
  assert.equal(d.rooms()[0].info, null);
});

test('não sonda com a página oculta', async () => {
  const { d, server, timers, fetch, setVisible } = setup();
  await d.start();
  setVisible(false);
  server.emit('serviceFound', svc());
  assert.equal(fetch.calls.length, 0);
  timers.advance(ROOM_REFRESH_MS);
  assert.equal(fetch.calls.length, 0);
  setVisible(true);
  timers.advance(ROOM_REFRESH_MS);
  assert.equal(fetch.calls.length, 1);
});

test('início com a página oculta não liga a atualização periódica', async () => {
  const { d, timers, setVisible } = setup();
  setVisible(false);
  await d.start();
  assert.equal(timers.count(), 0);
});

test('knownNames inclui o nome anunciado e o informado por /api/room', async () => {
  const { d, server, fetch } = setup();
  await d.start();
  server.emit('serviceFound', svc('Sala de Ana (2)'));
  fetch.calls[0].ok(roomInfo({ roomName: 'Sala de Ana' }));
  await flush();
  assert.deepEqual(d.knownNames().sort(), ['Sala de Ana', 'Sala de Ana (2)']);
});

test('erro ao iniciar e discoveryFailed aparecem em error()', async () => {
  const a = setup({ serverOpts: { startError: 'sem permissão de rede local' } });
  await a.d.start();
  assert.equal(a.d.error(), 'sem permissão de rede local');
  assert.equal(a.d.running(), false);
  assert.ok(a.changes.length >= 1);

  const b = setup();
  await b.d.start();
  assert.equal(b.d.error(), null);
  b.server.emit('discoveryFailed', { errorCode: 3 });
  assert.match(b.d.error(), /código 3/);
  await b.d.restart();
  assert.equal(b.d.error(), null, 'restart limpa o erro');
});

test('sem plugin (navegador): nada acontece', async () => {
  const { d } = setup({ server: null });
  await d.start();
  assert.equal(d.running(), false);
  assert.deepEqual(d.rooms(), []);
  assert.deepEqual(d.knownNames(), []);
  d.stop();
  await d.restart();
});

test('dois restart() com o primeiro início ainda pendente terminam com a busca nativa ligada', async () => {
  const log = [];
  let releaseFirst;
  let first = true;
  const server = fakeServer();
  server.startDiscovery = () => {
    log.push('start');
    if (first) {
      first = false;
      return new Promise((r) => (releaseFirst = r));
    }
    return Promise.resolve();
  };
  server.stopDiscovery = async () => {
    log.push('stop');
  };
  const { d } = setup({ server });
  const a = d.restart();
  const b = d.restart();
  await flush();
  releaseFirst();
  await Promise.all([a, b]);
  await flush();
  assert.equal(log[log.length - 1], 'start', `última chamada nativa deveria ser start: ${log.join(',')}`);
  d.stop();
});
