// P7 — o host também joga no mesmo aparelho (transporte local do app).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createApi } from '../public/core/api.js';
import { createLocalTransport } from '../public/js/native-host.js';

function waitFor(list, pred, ms = 1000) {
  return new Promise((resolve, reject) => {
    const t0 = Date.now();
    (function poll() {
      const m = list.find(pred);
      if (m) return resolve(m);
      if (Date.now() - t0 > ms) return reject(new Error('timeout'));
      setTimeout(poll, 5);
    })();
  });
}

test('o host entra na própria sala como jogador e joga Bingo pelo transporte local', async (t) => {
  const api = createApi({ roomName: 'Sala de Bia' });
  t.after(() => api.close());
  const local = createLocalTransport(api);

  // Painel do host conectado.
  const hostMsgs = [];
  const hostConn = local.connect({ as: 'host', onMessage: (m) => hostMsgs.push(m), onStatus: () => {} });
  t.after(() => hostConn.close());

  // O host entra como jogador.
  const joined = await local.post('/api/join', { name: 'Bia' });
  assert.match(joined.pid, /^[0-9a-f]{32}$/);
  const playerMsgs = [];
  const playerConn = local.connect({ as: 'player', pid: joined.pid, onMessage: (m) => playerMsgs.push(m), onStatus: () => {} });
  t.after(() => playerConn.close());

  await waitFor(hostMsgs, (m) => m.type === 'state' && m.lobby.players.some((p) => p.name === 'Bia' && p.connected));

  // Como host, inicia o Bingo; como jogador, recebe a cartela.
  await local.post('/api/action', { as: 'host', scope: 'lobby', type: 'startGame', payload: { gameId: 'bingo' } });
  const st = await waitFor(playerMsgs, (m) => m.type === 'state' && m.game && m.game.view.cards);
  assert.equal(st.you.name, 'Bia');
  assert.equal(st.game.view.cards.length, 1);

  // Ações de jogador funcionam (BINGO cedo é recusado como para qualquer jogador)…
  await assert.rejects(
    local.post('/api/action', { as: 'player', pid: joined.pid, scope: 'game', type: 'claim' }),
    /Ainda não é BINGO/
  );
  // …e o jogador do host não ganha poderes de host: não pode sortear como jogador.
  await assert.rejects(local.post('/api/action', { as: 'player', pid: joined.pid, scope: 'game', type: 'draw' }));

  // Sair do jogo tira o jogador, mas o painel continua conectado como host.
  await local.post('/api/action', { as: 'player', pid: joined.pid, scope: 'lobby', type: 'leave' });
  await waitFor(hostMsgs, (m) => m.type === 'state' && m.lobby.players.length === 0);
  const drawn = await local.post('/api/action', { as: 'host', scope: 'game', type: 'draw' });
  assert.ok(drawn.result.number >= 1 && drawn.result.number <= 75);
});

test('jogador em processo envia sinal de vida e não é derrubado após 35 s', async (t) => {
  t.mock.timers.enable({ apis: ['setInterval', 'Date'] });
  const api = createApi({ roomName: 'Sala' });
  t.after(() => api.close());
  const local = createLocalTransport(api);
  const joined = await local.post('/api/join', { name: 'Bia' });
  const conn = local.connect({ as: 'player', pid: joined.pid, onMessage: () => {}, onStatus: () => {} });
  t.after(() => conn.close());
  const player = api.hub.playerByPid(joined.pid);
  // 60 s de relógio, em passos de 5 s (cada passo dispara os temporizadores na ordem):
  // o ping a cada 10 s mantém o "último sinal" recente e a varredura não derruba a conexão.
  for (let i = 0; i < 12; i++) t.mock.timers.tick(5000);
  api.hub.sweepStale(35000, Date.now());
  assert.equal(api.hub.publicPlayer(player).connected, true);
  assert.ok(Date.now() - player.lastSeen <= 10000);
});
