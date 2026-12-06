// Extensões opcionais do contrato de plugins na central (feature 003, T004–T008):
// onPlayerStatus (aviso único por transição), holdsPlayer (retém na sala), ctx.now e ctx.session.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Hub } from '../public/core/hub.js';
import { REMOVE_AFTER, STALE_MS } from '../public/core/api.js';
import * as bingo from '../public/core/games/bingo.js';

/**
 * Fluxo falso que imita o servidor real: fechar/destruir o fluxo dispara o `detach` devolvido por
 * attachPlayer (como o evento 'close' do socket), para provar que a queda não gera aviso duplicado.
 */
function fakeStream() {
  const s = { messages: [], closed: false, detach: null };
  s.send = (m) => {
    if (!s.closed) s.messages.push(m);
  };
  const end = () => {
    if (s.closed) return;
    s.closed = true;
    if (s.detach) s.detach();
  };
  s.close = end;
  s.destroy = end;
  return s;
}

function attach(hub, player) {
  const s = fakeStream();
  s.detach = hub.attachPlayer(player.pid, s);
  return s;
}

/** Plugin fictício que registra os ganchos chamados, em ordem. */
function spyPlugin(id = 'spy', { holds = () => false } = {}) {
  const log = [];
  const plugin = {
    log,
    lastCtx: null,
    meta: { id, name: 'Espião', icon: '?', description: '', minPlayers: 1, maxPlayers: 10, options: [] },
    create(ctx) {
      plugin.lastCtx = ctx;
      return {
        onPlayerJoin: (p) => log.push(['join', p.id, p.connected]),
        onPlayerLeave: (p) => log.push(['leave', p.id]),
        onPlayerStatus: (p) => log.push(['status', p.id, p.connected]),
        holdsPlayer: (pid) => holds(pid),
        onAction: () => undefined,
        view: () => ({}),
      };
    },
  };
  return plugin;
}

const statusOf = (log, id) => log.filter((e) => e[0] === 'status' && e[1] === id).map((e) => e[2]);

test('queda por sweepStale gera exatamente 1 aviso (mesmo com o fechamento do fluxo disparando detach)', () => {
  const spy = spyPlugin();
  const hub = new Hub({ games: { spy } });
  const ana = hub.join('Ana');
  hub.startGame('spy', {});
  attach(hub, ana);
  assert.deepEqual(statusOf(spy.log, ana.id), [true]);
  const t0 = Date.now();
  hub.sweepStale(STALE_MS, t0 + STALE_MS + 1000, REMOVE_AFTER);
  assert.deepEqual(statusOf(spy.log, ana.id), [true, false]);
  // Nova varredura não repete o aviso.
  hub.sweepStale(STALE_MS, t0 + STALE_MS + 6000, REMOVE_AFTER);
  assert.deepEqual(statusOf(spy.log, ana.id), [true, false]);
  hub.endGame();
});

test('segundo fluxo do mesmo jogador não gera aviso; só a queda do último fluxo', () => {
  const spy = spyPlugin();
  const hub = new Hub({ games: { spy } });
  const ana = hub.join('Ana');
  hub.startGame('spy', {});
  const s1 = attach(hub, ana);
  const s2 = attach(hub, ana);
  assert.deepEqual(statusOf(spy.log, ana.id), [true]);
  s1.close();
  assert.deepEqual(statusOf(spy.log, ana.id), [true]);
  s2.close();
  assert.deepEqual(statusOf(spy.log, ana.id), [true, false]);
  hub.endGame();
});

test('reconexão gera o aviso de volta (connected: true)', () => {
  const spy = spyPlugin();
  const hub = new Hub({ games: { spy } });
  const ana = hub.join('Ana');
  hub.startGame('spy', {});
  const s = attach(hub, ana);
  s.close();
  attach(hub, ana);
  assert.deepEqual(statusOf(spy.log, ana.id), [true, false, true]);
  hub.endGame();
});

test('entrada não gera aviso de status: o valor inicial vem em onPlayerJoin', () => {
  const spy = spyPlugin();
  const hub = new Hub({ games: { spy } });
  hub.startGame('spy', {});
  const ana = hub.join('Ana');
  assert.deepEqual(spy.log, [['join', ana.id, false]]);
  hub.endGame();
});

for (const reason of ['kick', 'leave']) {
  test(`${reason}: nenhum aviso de status depois do onPlayerLeave`, () => {
    const spy = spyPlugin();
    const hub = new Hub({ games: { spy } });
    const ana = hub.join('Ana');
    hub.startGame('spy', {});
    const s = attach(hub, ana);
    if (reason === 'kick') hub.action({ role: 'host' }, 'lobby', 'kick', { playerId: ana.id });
    else hub.action({ role: 'player', player: ana }, 'lobby', 'leave');
    assert.equal(s.closed, true);
    const leaveAt = spy.log.findIndex((e) => e[0] === 'leave' && e[1] === ana.id);
    assert.ok(leaveAt >= 0, 'onPlayerLeave foi chamado');
    assert.deepEqual(
      spy.log.slice(leaveAt + 1).filter((e) => e[0] === 'status'),
      [],
      'sem aviso após a saída'
    );
    hub.endGame();
  });
}

test('remoção por inatividade: nenhum aviso de status depois do onPlayerLeave', () => {
  const spy = spyPlugin();
  const hub = new Hub({ games: { spy } });
  const ana = hub.join('Ana');
  hub.startGame('spy', {});
  attach(hub, ana);
  const t0 = Date.now();
  hub.sweepStale(STALE_MS, t0 + STALE_MS + 1000, REMOVE_AFTER);
  hub.sweepStale(STALE_MS, t0 + STALE_MS + 1000 + REMOVE_AFTER.game + 1000, REMOVE_AFTER);
  assert.equal(hub.playerById(ana.id), null);
  const leaveAt = spy.log.findIndex((e) => e[0] === 'leave');
  assert.ok(leaveAt >= 0);
  assert.deepEqual(spy.log.slice(leaveAt + 1), []);
  assert.deepEqual(statusOf(spy.log, ana.id), [true, false]);
  hub.endGame();
});

test('holdsPlayer impede a remoção por inatividade com os valores reais de REMOVE_AFTER', () => {
  let holding = true;
  const spy = spyPlugin('spy', { holds: () => holding });
  const hub = new Hub({ games: { spy } });
  const ana = hub.join('Ana');
  const beto = hub.join('Beto');
  hub.startGame('spy', {});
  const sa = attach(hub, ana);
  attach(hub, beto);
  sa.close(); // Ana caiu
  const t0 = Date.now();
  hub.touch(beto.pid);
  hub.sweepStale(STALE_MS, t0 + REMOVE_AFTER.game + 1000, REMOVE_AFTER);
  assert.ok(hub.playerById(ana.id), 'Ana retida enquanto holdsPlayer devolve true');
  // Bem depois do prazo continua retida.
  hub.sweepStale(STALE_MS, t0 + 3 * REMOVE_AFTER.game, REMOVE_AFTER);
  assert.ok(hub.playerById(ana.id));
  // A partida terminou: a remoção normal volta a valer.
  holding = false;
  hub.sweepStale(STALE_MS, t0 + 3 * REMOVE_AFTER.game, REMOVE_AFTER);
  assert.equal(hub.playerById(ana.id), null);
  hub.endGame();
});

test('holdsPlayer recebe o id público e retém só quem ele indicar', () => {
  const asked = [];
  let anaId = null;
  const spy = spyPlugin('spy', {
    holds: (id) => {
      asked.push(id);
      return id === anaId;
    },
  });
  const hub = new Hub({ games: { spy } });
  const ana = hub.join('Ana');
  const beto = hub.join('Beto');
  anaId = ana.id;
  hub.startGame('spy', {});
  attach(hub, ana).close();
  attach(hub, beto).close();
  hub.sweepStale(STALE_MS, Date.now() + REMOVE_AFTER.game + 1000, REMOVE_AFTER);
  assert.ok(hub.playerById(ana.id));
  assert.equal(hub.playerById(beto.id), null);
  assert.ok(asked.includes(ana.id) && asked.includes(beto.id));
  assert.ok(!asked.includes(ana.pid), 'nunca recebe o pid secreto');
  hub.endGame();
});

test('holdsPlayer que lança erro não derruba a varredura (remoção normal)', () => {
  const spy = spyPlugin('spy', {
    holds: () => {
      throw new Error('falha');
    },
  });
  const hub = new Hub({ games: { spy } });
  const ana = hub.join('Ana');
  hub.startGame('spy', {});
  attach(hub, ana).close();
  hub.sweepStale(STALE_MS, Date.now() + REMOVE_AFTER.game + 1000, REMOVE_AFTER);
  assert.equal(hub.playerById(ana.id), null);
  hub.endGame();
});

test('ctx.now: padrão Date.now e injetável no construtor do Hub', () => {
  const spy = spyPlugin();
  const hub = new Hub({ games: { spy } });
  hub.startGame('spy', {});
  const before = Date.now();
  const v = spy.lastCtx.now();
  assert.ok(v >= before && v <= Date.now());
  hub.endGame();

  let clock = 1000;
  const hub2 = new Hub({ games: { spy }, now: () => clock });
  hub2.startGame('spy', {});
  assert.equal(spy.lastCtx.now(), 1000);
  clock = 61000;
  assert.equal(spy.lastCtx.now(), 61000);
  hub2.endGame();
});

test('ctx.session sobrevive a endGame + startGame e é separado por gameId', () => {
  const a = spyPlugin('a');
  const b = spyPlugin('b');
  const hub = new Hub({ games: { a, b } });
  hub.startGame('a', {});
  const s1 = a.lastCtx.session;
  assert.equal(typeof s1, 'object');
  s1.scoreboard = { ana: { w: 1 } };
  hub.endGame();
  hub.startGame('b', {});
  assert.notEqual(b.lastCtx.session, s1);
  assert.equal(b.lastCtx.session.scoreboard, undefined);
  hub.endGame();
  hub.startGame('a', {});
  assert.equal(a.lastCtx.session, s1);
  assert.deepEqual(a.lastCtx.session.scoreboard, { ana: { w: 1 } });
  hub.endGame();
  // Outra sala começa do zero.
  const hub2 = new Hub({ games: { a } });
  hub2.startGame('a', {});
  assert.notEqual(a.lastCtx.session, s1);
  hub2.endGame();
});

test('Bingo continua funcionando sem os ganchos (queda, reconexão, varredura e remoção)', () => {
  const games = { bingo };
  const hub = new Hub({ games, random: () => 0.42 });
  const ana = hub.join('Ana');
  const beto = hub.join('Beto');
  hub.startGame('bingo', {});
  const sa = attach(hub, ana);
  hub.attachPlayer(beto.pid, fakeStream()); // fluxo sem detach: a varredura só o fecha
  hub.action({ role: 'host' }, 'game', 'draw', {});
  sa.close();
  attach(hub, ana).close();
  hub.sweepStale(STALE_MS, Date.now() + REMOVE_AFTER.game + 1000, REMOVE_AFTER);
  assert.equal(hub.playerById(ana.id), null, 'sem holdsPlayer, a remoção normal vale');
  assert.ok(hub.playerById(beto.id));
  const view = hub.snapshotFor({ role: 'host' }).game.view;
  assert.ok(view, 'visão do Bingo continua sendo montada');
  hub.endGame();
  assert.equal(hub.active, null);
});
