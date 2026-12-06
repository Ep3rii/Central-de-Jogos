// Base de partidas (feature 003, T016/T018/T019): placar da sessão (FR-008) guardado em
// `ctx.session` e o host encerrando o jogo no meio (spec edge case "Host encerra o jogo no meio").
// Regras: data-model.md › Placar.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Hub } from '../public/core/hub.js';
import { recordResult, scoreboardView, boardOf } from '../public/core/match/scoreboard.js';
import { QUEUE_NEXT_MS } from '../public/core/match/tables.js';
import { RECONNECT_MS, createTable } from '../public/core/match/turn-game.js';
import {
  quickRules,
  quickMeta,
  createQuick,
  seeded,
  fakeCtx,
  P,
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
  HOST,
} from './match-fixtures.js';

/** Fluxo SSE mínimo: o jogador conta como conectado. */
const quietStream = () => ({ send() {}, close() {}, destroy() {} });

const row = (r) => (r ? [r.w, r.l, r.d, r.vsCpu.w, r.vsCpu.l, r.vsCpu.d] : null);

function table(kind, a, b) {
  const t = createTable(quickRules, 'tx', kind);
  t.seats[0].playerId = a;
  t.seats[0].name = a ? `Jogador ${a}` : null;
  t.seats[1].playerId = b;
  t.seats[1].name = b ? `Jogador ${b}` : null;
  if (!a) t.seats[0].cpuLevel = 'medio';
  if (!b) t.seats[1].cpuLevel = 'medio';
  return t;
}

// ---------- regras puras (scoreboard.js) ----------

test('placar: vitória/derrota por win, resign, abandono e claimed; empate para os dois', () => {
  const session = {};
  for (const reason of ['win', 'resign', 'abandono', 'claimed']) {
    recordResult(session, table('pvp', 'a', 'b'), { winner: 0, reason });
  }
  recordResult(session, table('pvp', 'a', 'b'), { winner: null, reason: 'draw' });
  const view = scoreboardView(session);
  const a = view.find((r) => r.id === 'a');
  const b = view.find((r) => r.id === 'b');
  assert.deepEqual(row(a), [4, 0, 1, 0, 0, 0]);
  assert.deepEqual(row(b), [0, 4, 1, 0, 0, 0]);
  assert.equal(a.name, 'Jogador a');
});

test('placar: aborted não conta; demo não conta; mesa cpu conta só em vsCpu', () => {
  const session = {};
  recordResult(session, table('pvp', 'a', 'b'), { winner: null, reason: 'aborted' });
  recordResult(session, table('demo', null, null), { winner: 0, reason: 'win' });
  recordResult(session, table('cpu', 'a', null), { winner: 0, reason: 'win' });
  recordResult(session, table('cpu', null, 'a'), { winner: 0, reason: 'win' });
  recordResult(session, table('cpu', 'a', null), { winner: null, reason: 'draw' });
  recordResult(session, table('cpu', 'a', null), { winner: null, reason: 'aborted' });
  const view = scoreboardView(session);
  assert.deepEqual(row(view.find((r) => r.id === 'a')), [0, 0, 0, 1, 1, 1]);
  assert.equal(view.find((r) => r.id === 'b'), undefined, 'aborted não cria linha');
  assert.equal(view.length, 1);
});

test('placar: ordenado por vitórias (depois menos derrotas) e inclui quem está na sala com zero', () => {
  const session = {};
  recordResult(session, table('pvp', 'a', 'b'), { winner: 1, reason: 'win' });
  const players = new Map([
    ['a', { id: 'a', name: 'Ana' }],
    ['b', { id: 'b', name: 'Beto' }],
    ['c', { id: 'c', name: 'Caio' }],
  ]);
  const view = scoreboardView(session, players);
  assert.deepEqual(
    view.map((r) => [r.id, r.name, r.w, r.l]),
    [
      ['b', 'Beto', 1, 0],
      ['c', 'Caio', 0, 0],
      ['a', 'Ana', 0, 1],
    ]
  );
  assert.deepEqual(Object.keys(view[0]).sort(), ['d', 'id', 'l', 'name', 'vsCpu', 'w']);
});

test('placar vive no objeto ctx.session (mutado no lugar)', () => {
  const session = {};
  const board = boardOf(session);
  assert.equal(boardOf(session), board, 'mesmo objeto a cada chamada');
  recordResult(session, table('pvp', 'a', 'b'), { winner: 0, reason: 'win' });
  assert.equal(boardOf(session), board);
});

// ---------- pelo plugin ----------

test('pelo plugin: resultado da mesa atualiza o placar da visão', () => {
  const { game } = setupGame(['a', 'b', 'c', 'd']);
  host(game, 'startRound');
  const [t1, t2] = tablesOf(game);
  finishTable(game, t1.id, seatIds(t1)[1]);
  finishTable(game, t2.id, null);
  assert.deepEqual(row(scoreOf(game, seatIds(t1)[1])), [1, 0, 0, 0, 0, 0]);
  assert.deepEqual(row(scoreOf(game, seatIds(t1)[0])), [0, 1, 0, 0, 0, 0]);
  for (const id of seatIds(t2)) assert.deepEqual(row(scoreOf(game, id)), [0, 0, 1, 0, 0, 0]);
});

test('placar sobrevive a encerrar e reiniciar o jogo (mesmo ctx.session)', () => {
  const session = {};
  let ctx = fakeCtx({ players: ['a', 'b'].map(P), session });
  let game = createQuick(ctx, {});
  host(game, 'startRound');
  finishTable(game, tablesOf(game)[0].id, 'a');
  game.dispose();
  ctx = fakeCtx({ players: ['a', 'b'].map(P), session });
  game = createQuick(ctx, {});
  assert.equal(scoreOf(game, 'a').w, 1, 'novo jogo, mesmo placar');
  host(game, 'startRound');
  finishTable(game, tablesOf(game)[0].id, 'a');
  assert.equal(scoreOf(game, 'a').w, 2);
  assert.equal(scoreOf(game, 'b').l, 2);
});

test('pela central: placar sobrevive a endGame + startGame', () => {
  const games = { rapido: { meta: quickMeta, create: createQuick } };
  const hub = new Hub({ games, random: seeded(3) });
  const [ana, bia] = ['Ana', 'Bia'].map((n) => hub.join(n));
  for (const p of [ana, bia]) hub.attachPlayer(p.pid, quietStream());
  const H = { role: 'host' };
  const view = () => hub.snapshotFor(H).game.view;
  const asPlayer = (p) => ({ role: 'player', player: p });
  const winWith = (p) => {
    const t = view().tables[0];
    const seat = t.seats.findIndex((s) => s.playerId === p.id);
    if (t.turn !== seat) {
      const other = t.seats[t.turn].playerId === ana.id ? ana : bia;
      hub.action(asPlayer(other), 'game', 'move', { table: t.id, move: { type: 'pass' } });
    }
    hub.action(asPlayer(p), 'game', 'move', { table: t.id, move: { type: 'win' } });
  };
  hub.startGame('rapido', {});
  hub.action(H, 'game', 'startRound', {});
  winWith(ana);
  hub.endGame();
  hub.startGame('rapido', {});
  const sb = view().scoreboard;
  assert.equal(sb.find((r) => r.id === ana.id).w, 1);
  assert.equal(sb.find((r) => r.id === bia.id).l, 1);
  hub.endGame();
});

test('host encerra o jogo no meio: tudo aborted, nada conta e nenhum timer dispara depois', () => {
  const { ctx, game } = setupGame(['a', 'b', 'c', 'd', 'e', 'f']);
  host(game, 'startRound');
  const [t1, t2, t3] = tablesOf(game);
  // t1 terminada (conta), t2 em andamento com um jogador desconectado (prazo pendente),
  // t3 em andamento.
  finishTable(game, t1.id, seatIds(t1)[0]);
  playTurn(game, t2.id);
  setConnected(ctx, game, seatIds(t2)[1], false);
  assert.ok(ctx.timers.size >= 1, 'há um prazo de reconexão pendente');
  const before = JSON.stringify(game.view(HOST).scoreboard);
  const emitted = ctx.emitted.length;
  game.dispose();
  for (const t of [t2, t3]) {
    assert.deepEqual(game._debugMatch(t.id).outcome, { winner: null, reason: 'aborted', detail: null });
  }
  assert.equal(game._debugMatch(t1.id).outcome.reason, 'win', 'partida já terminada não muda');
  assert.equal(ctx.timers.size, 0, 'timers cancelados');
  ctx.advance(RECONNECT_MS + QUEUE_NEXT_MS + 60000);
  assert.equal(JSON.stringify(game.view(HOST).scoreboard), before, 'aborted não conta no placar');
  assert.equal(ctx.emitted.length, emitted, 'nada é emitido depois de encerrar');
  for (const id of ['a', 'b', 'c', 'd', 'e', 'f']) assert.equal(game.holdsPlayer(id), false);
});

test('host encerra o jogo no meio do "quem ganha fica": o próximo confronto não começa', () => {
  const { ctx, game } = setupGame(['a', 'b', 'c']);
  host(game, 'setMode', { mode: 'queue' });
  host(game, 'startRound');
  const [t] = tablesOf(game);
  finishTable(game, t.id, 'a');
  assert.equal(ctx.timers.size, 1, 'próximo confronto agendado');
  game.dispose();
  assert.equal(ctx.timers.size, 0);
  ctx.advance(QUEUE_NEXT_MS * 2);
  assert.ok(tableOf(game, t.id).outcome, 'nenhuma partida nova começou');
  assert.throws(() => act(game, 'a', 'move', { table: t.id, move: { type: 'pass' } }));
});

test('pela central: endGame no meio da partida limpa os timers da sala', () => {
  const games = { rapido: { meta: quickMeta, create: createQuick } };
  const hub = new Hub({ games, random: seeded(4) });
  const people = ['Ana', 'Bia'].map((n) => hub.join(n));
  for (const p of people) hub.attachPlayer(p.pid, quietStream());
  hub.startGame('rapido', {});
  hub.action({ role: 'host' }, 'game', 'startRound', {});
  // Um jogador cai: o jogo agenda o prazo de 5 min.
  hub.active.instance.onPlayerStatus({ id: people[1].id, name: people[1].name, connected: false });
  assert.ok(hub.active.timers.size >= 1);
  const timers = hub.active.timers;
  const session = hub.sessions.get('rapido');
  const before = JSON.stringify(session);
  hub.endGame();
  assert.equal(timers.size, 0);
  assert.equal(hub.active, null);
  assert.equal(JSON.stringify(session), before, 'encerrar não mexe no placar');
});
