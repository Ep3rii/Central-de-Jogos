// Base de partidas (feature 003, T015/T021): reconexão com prazo de 5 min (FR-009) usando relógio
// simulado (`ctx.now`), reivindicação de vitória, `holdsPlayer` e `nextInQueue`; integração com a
// central (`hub.sweepStale` com os valores reais de REMOVE_AFTER/STALE_MS).
// Regras: data-model.md › Partida.disconnect, Partida.outcome; research.md Decisão 4.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Hub } from '../public/core/hub.js';
import { REMOVE_AFTER, STALE_MS } from '../public/core/api.js';
import { RECONNECT_MS, createTable, createMatch } from '../public/core/match/turn-game.js';
import {
  quickRules,
  createQuick,
  quickMeta,
  seeded,
  setupGame,
  setConnected,
  host,
  act,
  tablesOf,
  tableOf,
  seatIds,
  playTurn,
  finishTable,
  scoreOf,
  throwsGame,
  HOST,
} from './match-fixtures.js';

function pvp(ids = ['a', 'b']) {
  const s = setupGame(ids);
  host(s.game, 'startRound');
  const [t] = tablesOf(s.game);
  const [s0, s1] = seatIds(t);
  return { ...s, t, s0, s1 };
}

test('prazo de reconexão é de 5 minutos', () => {
  assert.equal(RECONNECT_MS, 5 * 60 * 1000);
});

test('volta em menos de 5 min: a partida continua de onde parou', () => {
  const { ctx, game, t, s0, s1 } = pvp();
  playTurn(game, t.id); // s0 joga; vez de s1
  setConnected(ctx, game, s1, false);
  assert.equal(tableOf(game, t.id).seats[1].connected, false);
  assert.deepEqual(game._debugMatch(t.id).disconnect, {
    1: { since: ctx.clock.t, claimableAt: ctx.clock.t + RECONNECT_MS },
  });
  ctx.advance(RECONNECT_MS - 1000);
  assert.equal(tableOf(game, t.id).claimable, null);
  setConnected(ctx, game, s1, true);
  assert.deepEqual(game._debugMatch(t.id).disconnect, {});
  ctx.advance(10 * 60000);
  const v = tableOf(game, t.id);
  assert.equal(v.claimable, null, 'reconectar cancela o prazo');
  assert.equal(v.outcome, null);
  assert.equal(v.turn, 1);
  assert.equal(v.board.moves, 1, 'estado preservado');
  act(game, s1, 'move', { table: t.id, move: { type: 'pass' } });
  assert.equal(tableOf(game, t.id).turn, 0);
  assert.ok(s0);
});

test('após 5 min: claimable aparece e o adversário reivindica (claimed, conta no placar)', () => {
  const { ctx, game, t, s0, s1 } = pvp();
  setConnected(ctx, game, s1, false);
  const at = ctx.clock.t + RECONNECT_MS;
  throwsGame(assert, () => act(game, s0, 'claimWin', { table: t.id }), /5 minutos/);
  const updates = ctx.updates;
  ctx.advance(RECONNECT_MS);
  assert.ok(ctx.updates > updates, 'o fim do prazo atualiza as telas');
  assert.deepEqual(tableOf(game, t.id).claimable, { seat: 1, at });
  assert.equal(tableOf(game, t.id).outcome, null, 'o jogo não decide sozinho');
  throwsGame(assert, () => act(game, s1, 'claimWin', { table: t.id }), /adversário/);
  act(game, s0, 'claimWin', { table: t.id });
  const v = tableOf(game, t.id);
  assert.deepEqual(v.outcome, { winner: 0, reason: 'claimed', detail: null });
  assert.equal(v.claimable, null);
  assert.equal(scoreOf(game, s0).w, 1);
  assert.equal(scoreOf(game, s1).l, 1);
  assert.equal(ctx.events('finished').at(-1).outcome.reason, 'claimed');
});

test('claimWin recusado: adversário conectado, espectador, mesa inexistente', () => {
  const { game, t, s0 } = pvp(['a', 'b', 'c']);
  const out = ['a', 'b', 'c'].find((id) => !seatIds(t).includes(id));
  throwsGame(assert, () => act(game, s0, 'claimWin', { table: t.id }), /adversário/);
  throwsGame(assert, () => act(game, out, 'claimWin', { table: t.id }), /não está jogando/);
  throwsGame(assert, () => act(game, s0, 'claimWin', { table: 'zz' }), /Mesa não encontrada/);
});

test('avisos repetidos de queda não criam prazos duplicados', () => {
  const { ctx, game, t, s1 } = pvp();
  setConnected(ctx, game, s1, false);
  const since = ctx.clock.t;
  ctx.advance(60000);
  setConnected(ctx, game, s1, false);
  assert.equal(game._debugMatch(t.id).disconnect[1].since, since, 'o prazo conta desde a primeira queda');
  assert.equal(ctx.timers.size, 1);
});

test('holdsPlayer: true só enquanto sentado numa partida não terminada', () => {
  const { ctx, game, t, s0, s1 } = pvp(['a', 'b', 'c']);
  const out = ['a', 'b', 'c'].find((id) => !seatIds(t).includes(id));
  assert.equal(game.holdsPlayer(s0), true);
  assert.equal(game.holdsPlayer(s1), true);
  assert.equal(game.holdsPlayer(out), false, 'espectador não é retido');
  assert.equal(game.holdsPlayer('desconhecido'), false);
  setConnected(ctx, game, s1, false);
  assert.equal(game.holdsPlayer(s1), true, 'desconectado continua retido');
  finishTable(game, t.id, s0);
  assert.equal(game.holdsPlayer(s0), false);
  assert.equal(game.holdsPlayer(s1), false, 'depois do fim, a remoção normal volta a valer');
});

test('mesa cpu: prazo vencido encerra a partida como aborted (sem placar)', () => {
  const { ctx, game } = setupGame(['a', 'b']);
  // Mesa cpu montada direto na sessão (a ação playCpu é de outra tarefa).
  const sess = game._debugSession();
  const cpu = createTable(quickRules, 'c9', 'cpu');
  cpu.seats[0].playerId = 'a';
  cpu.seats[0].name = 'Jogador a';
  cpu.seats[1].cpuLevel = 'facil';
  cpu.match = createMatch(quickRules, {}, () => 0.5, () => ctx.clock.t);
  sess.tables.push(cpu);
  assert.equal(game.holdsPlayer('a'), true);
  setConnected(ctx, game, 'a', false);
  ctx.advance(RECONNECT_MS);
  const v = tableOf(game, 'c9');
  assert.deepEqual(v.outcome, { winner: null, reason: 'aborted', detail: null });
  assert.equal(v.claimable, null);
  assert.equal(game.holdsPlayer('a'), false);
  const row = scoreOf(game, 'a');
  assert.deepEqual([row.w, row.l, row.d, row.vsCpu.w, row.vsCpu.l, row.vsCpu.d], [0, 0, 0, 0, 0, 0]);
});

test('queue: nextInQueue só com a partida parada; quem sumiu vai ao fim, o outro fica', () => {
  const { ctx, game } = setupGame(['a', 'b', 'c']);
  host(game, 'setMode', { mode: 'queue' });
  host(game, 'startRound');
  const [t] = tablesOf(game);
  throwsGame(assert, () => host(game, 'nextInQueue'), /parada/);
  setConnected(ctx, game, 'b', false);
  ctx.advance(RECONNECT_MS - 1);
  throwsGame(assert, () => host(game, 'nextInQueue'), /parada/);
  ctx.advance(1);
  host(game, 'nextInQueue');
  const nt = tableOf(game, t.id);
  assert.deepEqual(seatIds(nt).sort(), ['a', 'c']);
  assert.equal(nt.outcome, null);
  assert.deepEqual(game.view(HOST).queue.map((q) => q.id), ['b']);
  assert.equal(ctx.events('finished').at(-1).outcome.reason, 'aborted');
  for (const id of ['a', 'b']) assert.equal(scoreOf(game, id).w + scoreOf(game, id).l, 0);
});

test('queue: o adversário também pode reivindicar depois do prazo', () => {
  const { ctx, game } = setupGame(['a', 'b', 'c']);
  host(game, 'setMode', { mode: 'queue' });
  host(game, 'startRound');
  const [t] = tablesOf(game);
  setConnected(ctx, game, 'b', false);
  ctx.advance(RECONNECT_MS);
  act(game, 'a', 'claimWin', { table: t.id });
  assert.equal(tableOf(game, t.id).outcome.reason, 'claimed');
});

test('nextInQueue fora do modo queue é recusado', () => {
  const { game } = pvp();
  throwsGame(assert, () => host(game, 'nextInQueue'), /quem ganha fica/);
});

// ---------- integração com a central ----------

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

function attach(hub, p) {
  const s = fakeStream();
  s.detach = hub.attachPlayer(p.pid, s);
  return s;
}

test('central: sweepStale não remove quem está sentado numa partida em andamento', () => {
  const clock = { t: Date.now() };
  const games = { rapido: { meta: quickMeta, create: createQuick } };
  const hub = new Hub({ games, random: seeded(5), now: () => clock.t });
  const people = ['Ana', 'Bia', 'Caio'].map((n) => hub.join(n));
  const streams = people.map((p) => attach(hub, p));
  hub.startGame('rapido', {});
  hub.action({ role: 'host' }, 'game', 'startRound', {});
  const view = () => hub.snapshotFor({ role: 'host' }).game.view;
  const t = view().tables[0];
  const seated = t.seats.map((s) => people.find((p) => p.id === s.playerId));
  const watcher = people.find((p) => !seated.includes(p));
  const [p0, p1] = seated;

  // p1 e o espectador somem sem fechar a conexão (aparelho bloqueado).
  const t0 = Date.now();
  for (const p of people) p.lastSeen = t0;
  hub.touch(p0.pid);
  const silentAt = t0 + STALE_MS + 1000;
  p0.lastSeen = silentAt; // p0 continua dando sinal
  hub.sweepStale(STALE_MS, silentAt, REMOVE_AFTER);
  assert.equal(p1.streams.size, 0);
  assert.equal(view().tables[0].seats.find((s) => s.playerId === p1.id).connected, false);

  // Passa o tempo de remoção da central (REMOVE_AFTER.game = 5 min).
  clock.t += REMOVE_AFTER.game + 60000;
  p0.lastSeen = silentAt + REMOVE_AFTER.game + 60000;
  hub.sweepStale(STALE_MS, silentAt + REMOVE_AFTER.game + 60000, REMOVE_AFTER);
  assert.ok(hub.playerById(p1.id), 'sentado na partida: continua na sala');
  assert.equal(hub.playerById(watcher.id), null, 'espectador desconectado sai normalmente');

  // O adversário reivindica (relógio da sala passou do prazo de 5 min).
  const tid = view().tables[0].id;
  hub.action({ role: 'player', player: p0 }, 'game', 'claimWin', { table: tid });
  assert.equal(view().tables[0].outcome.reason, 'claimed');

  // Agora a remoção normal volta a valer.
  hub.sweepStale(STALE_MS, silentAt + REMOVE_AFTER.game + 61000, REMOVE_AFTER);
  assert.equal(hub.playerById(p1.id), null);
  hub.endGame();
  for (const s of streams) s.close();
});
