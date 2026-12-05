// Ciclo de vida da sala: jogador saindo e host fechando a sala (bugs do teste real em aparelhos).
import test from 'node:test';
import assert from 'node:assert/strict';
import { Hub } from '../public/core/hub.js';
import games from '../public/core/games/index.js';

function fakeStream() {
  const s = { messages: [], closed: false, destroyed: false };
  s.send = (m) => {
    if (!s.closed) s.messages.push(m);
  };
  s.close = () => {
    s.closed = true;
  };
  s.destroy = () => {
    s.destroyed = true;
    s.closed = true;
  };
  return s;
}

const REMOVE = { lobby: 60000, game: 300000 };

test('host fecha a sala: jogadores e host recebem {type:"closed"} antes do fechamento', () => {
  const hub = new Hub({ games });
  const ana = hub.join('Ana');
  const ps = fakeStream();
  hub.attachPlayer(ana.pid, ps);
  const hs = fakeStream();
  hub.attachHost(hs);
  hub.startGame('bingo', {});
  hub.close();
  assert.equal(ps.messages.at(-1).type, 'closed');
  assert.equal(ps.closed, true);
  assert.equal(hs.messages.at(-1).type, 'closed');
  assert.equal(hub.active, null);
});

test('jogador que sai (leave) some da lista do host na hora', async () => {
  const hub = new Hub({ games });
  const ana = hub.join('Ana');
  hub.join('Beto');
  hub.action({ role: 'player', player: ana }, 'lobby', 'leave');
  assert.deepEqual(
    hub.publicPlayers().map((p) => p.name),
    ['Beto']
  );
});

test('desconectado no lobby é removido após o limite; reconectado a tempo continua', () => {
  const hub = new Hub({ games });
  const ana = hub.join('Ana');
  const beto = hub.join('Beto');
  const detachAna = hub.attachPlayer(ana.pid, fakeStream());
  hub.attachPlayer(beto.pid, fakeStream());
  detachAna(); // Ana fechou o app
  const t0 = Date.now();
  hub.sweepStale(35000, t0 + 30000, REMOVE); // ainda dentro do limite (e Beto deu sinal "agora")
  assert.equal(hub.publicPlayers().length, 2);
  hub.touch(beto.pid);
  beto.lastSeen = t0 + 61000; // Beto segue ativo
  hub.sweepStale(35000, t0 + 61000, REMOVE);
  assert.deepEqual(
    hub.publicPlayers().map((p) => p.name),
    ['Beto']
  );
});

test('durante um jogo o limite é maior (tela bloqueada não tira o jogador da partida)', () => {
  const hub = new Hub({ games });
  const ana = hub.join('Ana');
  const detach = hub.attachPlayer(ana.pid, fakeStream());
  hub.startGame('bingo', {});
  detach();
  const t0 = Date.now();
  hub.sweepStale(35000, t0 + 120000, REMOVE);
  assert.equal(hub.publicPlayers().length, 1, 'ainda na partida após 2 min');
  hub.sweepStale(35000, t0 + 301000, REMOVE);
  assert.equal(hub.publicPlayers().length, 0, 'removido após 5 min');
  hub.endGame();
});

test('conexão "morta" (sem sinal) é derrubada e depois o jogador é removido', () => {
  const hub = new Hub({ games });
  const ana = hub.join('Ana');
  const s = fakeStream();
  hub.attachPlayer(ana.pid, s);
  const t0 = Date.now();
  hub.sweepStale(35000, t0 + 40000, REMOVE);
  assert.equal(s.destroyed, true);
  assert.equal(hub.publicPlayer(ana).connected, false);
  hub.sweepStale(35000, t0 + 40000 + 61000, REMOVE);
  assert.equal(hub.publicPlayers().length, 0);
});

test('jogador removido por inatividade que volta recebe "unknown"', () => {
  const hub = new Hub({ games });
  const ana = hub.join('Ana');
  hub.sweepStale(35000, Date.now() + 61000, REMOVE); // nunca conectou o fluxo
  const s = fakeStream();
  hub.attachPlayer(ana.pid, s);
  assert.equal(s.messages[0].type, 'unknown');
});
