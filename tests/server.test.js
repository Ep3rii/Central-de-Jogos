import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createApp } from '../server/app.js';

const KEY = 'TESTKEY';

/** Em testes tudo vem de loopback; desligamos esse atalho para testar permissões. */
async function start() {
  const app = createApp({ hostKey: KEY, trustLoopback: false, publicHost: '10.0.0.5' });
  const port = await app.listen(0, '127.0.0.1');
  const base = `http://127.0.0.1:${port}`;
  return { app, port, base };
}

async function post(base, path, body) {
  const res = await fetch(base + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  return { status: res.status, body: await res.json() };
}

/** Abre um fluxo SSE e coleta mensagens. */
function openSse(base, query) {
  const messages = [];
  const waiters = [];
  let buffer = '';
  const req = http.get(`${base}/api/events?${new URLSearchParams(query)}`, (res) => {
    res.setEncoding('utf8');
    res.on('data', (chunk) => {
      buffer += chunk;
      let idx;
      while ((idx = buffer.indexOf('\n\n')) >= 0) {
        const block = buffer.slice(0, idx);
        buffer = buffer.slice(idx + 2);
        const data = block
          .split('\n')
          .filter((l) => l.startsWith('data: '))
          .map((l) => l.slice(6))
          .join('\n');
        if (!data) continue;
        const msg = JSON.parse(data);
        messages.push(msg);
        for (const w of waiters.slice()) {
          if (w.pred(msg)) {
            waiters.splice(waiters.indexOf(w), 1);
            w.resolve(msg);
          }
        }
      }
    });
  });
  req.on('error', () => {});
  return {
    messages,
    next(pred, timeout = 2000) {
      const found = messages.find(pred);
      if (found) return Promise.resolve(found);
      return new Promise((resolve, reject) => {
        const w = { pred, resolve };
        waiters.push(w);
        setTimeout(() => reject(new Error('timeout esperando mensagem SSE')), timeout).unref();
      });
    },
    /** Espera uma mensagem nova (ignora as já recebidas). */
    wait(pred, timeout = 2000) {
      return new Promise((resolve, reject) => {
        waiters.push({ pred, resolve });
        setTimeout(() => reject(new Error('timeout esperando mensagem SSE')), timeout).unref();
      });
    },
    close() {
      req.destroy();
    },
  };
}

test('fluxo completo: entrar, iniciar bingo, sortear, ver estado', async (t) => {
  const { app, base } = await start();
  t.after(() => app.close());

  const info = await (await fetch(`${base}/api/info`)).json();
  assert.equal(info.isHost, false);
  assert.equal(info.hostKey, null);
  assert.equal(info.joinUrl, `http://10.0.0.5:${new URL(base).port}/`);
  const hostInfo = await (await fetch(`${base}/api/info?key=${KEY}`)).json();
  assert.equal(hostInfo.isHost, true);
  assert.equal(hostInfo.hostKey, KEY);

  const host = openSse(base, { as: 'host', key: KEY });
  t.after(() => host.close());
  await host.next((m) => m.type === 'state');

  const j = await post(base, '/api/join', { name: '  Ana  ' });
  assert.equal(j.status, 200);
  assert.equal(j.body.name, 'Ana');
  assert.match(j.body.pid, /^[0-9a-f]{32}$/);

  const player = openSse(base, { as: 'player', pid: j.body.pid });
  t.after(() => player.close());
  const first = await player.next((m) => m.type === 'state');
  assert.equal(first.you.name, 'Ana');
  assert.equal(first.game, null);

  await host.next((m) => m.type === 'state' && m.lobby.players.some((p) => p.name === 'Ana' && p.connected));

  // Jogador não pode iniciar jogos.
  const denied = await post(base, '/api/action', { as: 'player', pid: j.body.pid, scope: 'lobby', type: 'startGame', payload: { gameId: 'bingo' } });
  assert.equal(denied.status, 403);
  // Fingir ser host sem chave também não.
  const fake = await post(base, '/api/action', { as: 'host', scope: 'lobby', type: 'startGame', payload: { gameId: 'bingo' } });
  assert.equal(fake.status, 403);

  const started = await post(base, '/api/action', {
    as: 'host',
    key: KEY,
    scope: 'lobby',
    type: 'startGame',
    payload: { gameId: 'bingo', options: { cards: 2, pattern: 'cantos', bogus: 1 } },
  });
  assert.equal(started.status, 200);

  const again = await post(base, '/api/action', { as: 'host', key: KEY, scope: 'lobby', type: 'startGame', payload: { gameId: 'bingo' } });
  assert.equal(again.status, 409);

  const gameState = await player.next((m) => m.type === 'state' && m.game);
  assert.equal(gameState.game.id, 'bingo');
  assert.equal(gameState.game.view.cards.length, 2);
  assert.equal(gameState.game.view.pattern, 'cantos');

  const drawn = await post(base, '/api/action', { as: 'host', key: KEY, scope: 'game', type: 'draw' });
  assert.equal(drawn.status, 200);
  const n = drawn.body.result.number;
  const ev = await player.next((m) => m.type === 'event' && m.event.kind === 'draw');
  assert.equal(ev.event.number, n);
  await player.next((m) => m.type === 'state' && m.game && m.game.view.current === n);

  // Jogador não pode sortear.
  const pd = await post(base, '/api/action', { as: 'player', pid: j.body.pid, scope: 'game', type: 'draw' });
  assert.equal(pd.status, 400);

  // Encerrar volta ao lobby.
  await post(base, '/api/action', { as: 'host', key: KEY, scope: 'lobby', type: 'endGame' });
  await player.next((m) => m.type === 'state' && m.game === null && m !== gameState && player.messages.indexOf(m) > player.messages.indexOf(gameState));
});

test('pid desconhecido recebe "unknown"; nomes repetidos ganham sufixo', async (t) => {
  const { app, base } = await start();
  t.after(() => app.close());
  const s = openSse(base, { as: 'player', pid: 'nao-existe' });
  t.after(() => s.close());
  await s.next((m) => m.type === 'unknown');

  const a = await post(base, '/api/join', { name: 'Ana' });
  const b = await post(base, '/api/join', { name: 'ana' });
  assert.equal(b.body.name, 'ana (2)');
  const empty = await post(base, '/api/join', { name: '   ' });
  assert.equal(empty.status, 400);
  const long = await post(base, '/api/join', { name: 'x'.repeat(50) });
  assert.equal(long.body.name.length, 20);
  // Reentrar com o mesmo pid mantém o jogador.
  const again = await post(base, '/api/join', { name: 'Ana', pid: a.body.pid });
  assert.equal(again.body.pid, a.body.pid);
  assert.equal(again.body.name, 'Ana');
});

test('host remove jogador: recebe "kicked" e perde acesso', async (t) => {
  const { app, base } = await start();
  t.after(() => app.close());
  const j = await post(base, '/api/join', { name: 'Beto' });
  const s = openSse(base, { as: 'player', pid: j.body.pid });
  t.after(() => s.close());
  const st = await s.next((m) => m.type === 'state');
  const myId = st.you.id;
  const r = await post(base, '/api/action', { as: 'host', key: KEY, scope: 'lobby', type: 'kick', payload: { playerId: myId } });
  assert.equal(r.status, 200);
  await s.next((m) => m.type === 'kicked');
  const after = await post(base, '/api/action', { as: 'player', pid: j.body.pid, scope: 'lobby', type: 'leave' });
  assert.equal(after.status, 401);
});

test('jogador não recebe o pid de outros', async (t) => {
  const { app, base } = await start();
  t.after(() => app.close());
  const a = await post(base, '/api/join', { name: 'Ana' });
  const b = await post(base, '/api/join', { name: 'Beto' });
  const s = openSse(base, { as: 'player', pid: a.body.pid });
  t.after(() => s.close());
  const st = await s.next((m) => m.type === 'state' && m.lobby.players.length === 2);
  assert.equal(JSON.stringify(st).includes(b.body.pid), false);
});

test('arquivos estáticos e proteção contra path traversal', async (t) => {
  const { app, base } = await start();
  t.after(() => app.close());
  const index = await fetch(`${base}/`);
  assert.equal(index.status, 200);
  assert.match(index.headers.get('content-type'), /text\/html/);
  const host = await fetch(`${base}/host`);
  assert.equal(host.status, 200);
  const js = await fetch(`${base}/games/bingo/client.js`);
  assert.match(js.headers.get('content-type'), /javascript/);
  for (const p of ['/..%2fpackage.json', '/%2e%2e/package.json', '/../server/app.js', '/css/..%5c..%5cpackage.json']) {
    const r = await fetch(base + p);
    assert.equal(r.status, 404, p);
  }
  const qr = await fetch(`${base}/api/qr.svg?text=${encodeURIComponent('http://10.0.0.5:8080/')}`);
  assert.equal(qr.status, 200);
  assert.match(await qr.text(), /^<svg/);
  const badJson = await fetch(`${base}/api/join`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{nope' });
  assert.equal(badJson.status, 400);
});

/** GET com o caminho cru (sem a normalização de URL do fetch). */
function rawGet(port, rawPath) {
  return new Promise((resolve, reject) => {
    const req = http.request({ host: '127.0.0.1', port, path: rawPath, method: 'GET' }, (res) => {
      res.resume();
      res.on('end', () => resolve(res.statusCode));
    });
    req.on('error', reject);
    req.end();
  });
}

test('fluxo alternativo do NTFS e ponto/espaço no fim dão 404 (B7)', async (t) => {
  const { app, port } = await start();
  t.after(() => app.close());
  assert.equal(await rawGet(port, '/index.html'), 200);
  assert.equal(await rawGet(port, '/games/bingo/client.js'), 200);
  const bad = [
    '/index.html::$DATA',
    '/index.html%3A%3A%24DATA',
    '/index.html:stream',
    '/games/bingo/client.js::$DATA',
    '/games::$INDEX_ALLOCATION/bingo/client.js',
    '/index.html.',
    '/index.html%2E',
    '/index.html%20',
    '/index.html.%20.',
    '/games./bingo/client.js',
    '/games%20/bingo/client.js',
    '/C:/Windows/win.ini',
    '/c%3A%5CWindows%5Cwin.ini',
  ];
  for (const p of bad) {
    assert.equal(await rawGet(port, p), 404, p);
  }
});

test('loopback é host quando trustLoopback está ligado (padrão)', async (t) => {
  const app = createApp({ hostKey: KEY });
  const port = await app.listen(0, '127.0.0.1');
  t.after(() => app.close());
  const info = await (await fetch(`http://127.0.0.1:${port}/api/info`)).json();
  assert.equal(info.isHost, true);
});

test('loopback com Host estranho (DNS rebinding) não é host', async (t) => {
  const app = createApp({ hostKey: KEY });
  const port = await app.listen(0, '127.0.0.1');
  t.after(() => app.close());
  const info = await new Promise((resolve, reject) => {
    http
      .get({ host: '127.0.0.1', port, path: '/api/info', headers: { Host: `evil.example:${port}` } }, (res) => {
        let body = '';
        res.on('data', (c) => (body += c));
        res.on('end', () => resolve(JSON.parse(body)));
      })
      .on('error', reject);
  });
  assert.equal(info.isHost, false);
  assert.equal(info.hostKey, null);
});

test('POST sem JSON ou de outra origem é recusado (CSRF)', async (t) => {
  const app = createApp({ hostKey: KEY });
  const port = await app.listen(0, '127.0.0.1');
  t.after(() => app.close());
  const base = `http://127.0.0.1:${port}`;
  const body = JSON.stringify({ as: 'host', scope: 'lobby', type: 'startGame', payload: { gameId: 'bingo' } });
  const plain = await fetch(`${base}/api/action`, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body });
  assert.equal(plain.status, 415);
  const cross = await fetch(`${base}/api/action`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: 'http://evil.example' },
    body,
  });
  assert.equal(cross.status, 403);
  assert.equal(app.hub.active, null);
  const same = await fetch(`${base}/api/action`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: base },
    body,
  });
  assert.equal(same.status, 200);
});

test('tentativas erradas de chave de host são limitadas', async (t) => {
  const { app, base } = await start();
  t.after(() => app.close());
  for (let i = 0; i < 10; i++) {
    const r = await (await fetch(`${base}/api/info?key=ERRADA${i}`)).json();
    assert.equal(r.isHost, false);
  }
  // Bloqueado: nem a chave certa funciona durante a pausa.
  const blocked = await (await fetch(`${base}/api/info?key=${KEY}`)).json();
  assert.equal(blocked.isHost, false);
});

test('ping mantém o jogador; sem sinal a conexão é encerrada', async (t) => {
  const { app, base } = await start();
  t.after(() => app.close());
  const j = await post(base, '/api/join', { name: 'Dani' });
  const ping = await post(base, '/api/ping', { pid: j.body.pid });
  assert.equal(ping.body.known, true);
  assert.equal((await post(base, '/api/ping', { pid: 'x' })).body.known, false);
  const s = openSse(base, { as: 'player', pid: j.body.pid });
  t.after(() => s.close());
  await s.next((m) => m.type === 'state');
  const player = app.hub.playerByPid(j.body.pid);
  assert.equal(app.hub.publicPlayer(player).connected, true);
  app.hub.sweepStale(35000, Date.now() + 60000);
  assert.equal(app.hub.publicPlayer(player).connected, false);
});

test('ação de jogo recusada ainda difunde o estado (registro do host)', async (t) => {
  const { app, base } = await start();
  t.after(() => app.close());
  const j = await post(base, '/api/join', { name: 'Eva' });
  await post(base, '/api/action', { as: 'host', key: KEY, scope: 'lobby', type: 'startGame', payload: { gameId: 'bingo' } });
  const host = openSse(base, { as: 'host', key: KEY });
  t.after(() => host.close());
  await host.next((m) => m.type === 'state' && m.game);
  const waiting = host.wait((m) => m.type === 'state' && m.game && m.game.view.log.some((e) => /Eva pediu BINGO/.test(e.text)));
  const claim = await post(base, '/api/action', { as: 'player', pid: j.body.pid, scope: 'game', type: 'claim' });
  assert.equal(claim.status, 400);
  await waiting;
});

test('servidor fechando: jogador conectado recebe "closed" pela rede', async () => {
  const { app, base } = await start();
  const j = await post(base, '/api/join', { name: 'Fabi' });
  const s = openSse(base, { as: 'player', pid: j.body.pid });
  await s.next((m) => m.type === 'state');
  const closing = s.wait((m) => m.type === 'closed');
  await app.close();
  await closing;
  s.close();
});
