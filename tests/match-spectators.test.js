// Base de partidas (feature 003, T014/T019/T020): espectadores (`watching`, FR-002b), mesa de
// demonstração invisível para jogadores (FR-010d) e entrada/saída no meio da rodada
// (data-model.md › SessãoDeTurnos.watching, Mesa.kind, Entrada e saída de jogadores).
import test from 'node:test';
import assert from 'node:assert/strict';
import { QUEUE_NEXT_MS } from '../public/core/match/tables.js';
import { createTable, createMatch } from '../public/core/match/turn-game.js';
import {
  quickRules,
  setupGame,
  joinPlayer,
  leavePlayer,
  host,
  act,
  tablesOf,
  tableOf,
  seatIds,
  myTable,
  finishTable,
  scoreOf,
  throwsGame,
  HOST,
  player,
} from './match-fixtures.js';

/** 5 jogadores em mesas simultâneas: duas mesas e um espectador. */
function fiveAtTables() {
  const s = setupGame(['a', 'b', 'c', 'd', 'e']);
  host(s.game, 'startRound');
  const [t1, t2] = tablesOf(s.game);
  const out = ['a', 'b', 'c', 'd', 'e'].find((id) => ![...seatIds(t1), ...seatIds(t2)].includes(id));
  return { ...s, t1, t2, out };
}

test('espectador acompanha por padrão a primeira mesa pvp em andamento', () => {
  const { game, t1, out } = fiveAtTables();
  assert.equal(myTable(game, out).watching, t1.id);
  assert.equal(tableOf(game, t1.id).spectators, 1);
});

test('watch troca de mesa e null volta à lista; contagem de espectadores acompanha', () => {
  const { game, t1, t2, out } = fiveAtTables();
  act(game, out, 'watch', { table: t2.id });
  assert.equal(myTable(game, out).watching, t2.id);
  assert.equal(tableOf(game, t1.id).spectators, 0);
  assert.equal(tableOf(game, t2.id).spectators, 1);
  act(game, out, 'watch', { table: null });
  assert.equal(myTable(game, out).watching, null);
  assert.equal(tableOf(game, t2.id).spectators, 0);
});

test('quando a mesa assistida termina, o espectador vê o resultado e volta à lista (null)', () => {
  const { game, t1, t2, out } = fiveAtTables();
  act(game, out, 'watch', { table: t2.id });
  finishTable(game, t2.id);
  assert.ok(tableOf(game, t2.id).outcome, 'o resultado continua visível na mesa');
  assert.equal(myTable(game, out).watching, null, 'não pula sozinho para outra mesa');
  assert.ok(tableOf(game, t1.id).outcome === null);
  // Quem terminou a partida também pode assistir outra mesa (FR-002b).
  const finisher = seatIds(t2)[0];
  assert.equal(myTable(game, finisher).table, t2.id, 'continua ligado à própria mesa (revanche)');
  assert.equal(myTable(game, finisher).watching, null);
  act(game, finisher, 'watch', { table: t1.id });
  assert.equal(myTable(game, finisher).watching, t1.id);
  assert.equal(tableOf(game, t1.id).spectators, 1);
});

test('watch recusado: mesa inexistente e quem está jogando uma partida em andamento', () => {
  const { game, t1, t2, out } = fiveAtTables();
  throwsGame(assert, () => act(game, out, 'watch', { table: 'zz' }), /Mesa não encontrada/);
  throwsGame(assert, () => act(game, seatIds(t1)[0], 'watch', { table: t2.id }), /jogando/);
  throwsGame(assert, () => host(game, 'watch', { table: t1.id }), /jogadores/, 403);
});

test('demonstração nunca aparece para jogadores (nem pode ser assistida por eles)', () => {
  const { game, out } = fiveAtTables();
  const sess = game._debugSession();
  const demo = createTable(quickRules, 'demo1', 'demo');
  demo.seats[0].cpuLevel = 'dificil';
  demo.seats[1].cpuLevel = 'dificil';
  demo.match = createMatch(quickRules, {}, () => 0.5, () => 0);
  sess.tables.push(demo);
  assert.ok(game.view(HOST).tables.some((t) => t.kind === 'demo'), 'o host vê a demo');
  for (const id of ['a', 'b', 'c', 'd', 'e']) {
    assert.equal(game.view(player(id)).tables.some((t) => t.kind === 'demo'), false, id);
  }
  throwsGame(assert, () => act(game, out, 'watch', { table: 'demo1' }), /Mesa não encontrada/);
  assert.equal(myTable(game, out).watching === 'demo1', false, 'watching nunca aponta para a demo');
});

test('saída de quem joga mesa pvp em andamento: abandono, evento "left" e conta no placar', () => {
  const { ctx, game, t1 } = fiveAtTables();
  const [s0, s1] = seatIds(t1);
  leavePlayer(ctx, game, s0);
  const t = tableOf(game, t1.id);
  assert.deepEqual(t.outcome, { winner: 1, reason: 'abandono', detail: null });
  assert.deepEqual(ctx.events('left'), [{ kind: 'left', table: t1.id, name: `Jogador ${s0}` }]);
  assert.equal(t.seats[0].name, `Jogador ${s0}`, 'o assento continua mostrando quem saiu');
  assert.equal(t.seats[0].connected, false);
  assert.equal(scoreOf(game, s1).w, 1);
  assert.equal(scoreOf(game, s0).l, 1);
});

test('saída reavalia o fim da rodada nas mesas simultâneas', () => {
  const { ctx, game, t1, t2 } = fiveAtTables();
  finishTable(game, t1.id);
  assert.equal(game.view(HOST).phase, 'playing');
  leavePlayer(ctx, game, seatIds(t2)[1]);
  assert.equal(game.view(HOST).phase, 'between');
});

test('saída de espectador: sai de benched e watching; não gera "left"', () => {
  const { ctx, game, out } = fiveAtTables();
  assert.equal(myTable(game, out).benched, true);
  leavePlayer(ctx, game, out);
  assert.equal(game._debugSession().benched.includes(out), false);
  assert.equal(game._debugSession().watching.has(out), false);
  assert.deepEqual(ctx.events('left'), []);
});

test('saída tira o jogador da lista de revanche', () => {
  const { ctx, game } = setupGame(['a', 'b', 'c']);
  host(game, 'startRound');
  const [t] = tablesOf(game);
  const [s0, s1] = seatIds(t);
  finishTable(game, t.id);
  act(game, s0, 'rematch', { table: t.id });
  assert.deepEqual(tableOf(game, t.id).rematch, [s0]);
  leavePlayer(ctx, game, s0);
  assert.deepEqual(tableOf(game, t.id).rematch, []);
  throwsGame(assert, () => act(game, s1, 'rematch', { table: t.id }), /saiu/);
});

test('entrada no meio da rodada em "tables": espectador com benched (pode jogar contra o computador)', () => {
  const { ctx, game } = setupGame(['a', 'b']);
  host(game, 'startRound');
  joinPlayer(ctx, game, 'c');
  const me = myTable(game, 'c');
  assert.equal(me.table, null);
  assert.equal(me.benched, true);
  assert.equal(me.watching, tablesOf(game)[0].id);
});

test('entrada em "host": espectador sem benched; em lobby/between: disponível para o sorteio', () => {
  const h = setupGame(['a', 'b']);
  host(h.game, 'setMode', { mode: 'host' });
  host(h.game, 'startRound', { pair: ['a', 'b'] });
  joinPlayer(h.ctx, h.game, 'c');
  assert.equal(myTable(h.game, 'c').benched, false);
  assert.equal(myTable(h.game, 'c').table, null);

  const l = setupGame(['a']);
  joinPlayer(l.ctx, l.game, 'b');
  assert.equal(myTable(l.game, 'b').benched, false);
  host(l.game, 'startRound');
  assert.deepEqual(seatIds(tablesOf(l.game)[0]).sort(), ['a', 'b']);
});

test('saída no modo queue: sai da fila; se jogava, o adversário vence e o próximo entra', () => {
  const { ctx, game } = setupGame(['a', 'b', 'c', 'd']);
  host(game, 'setMode', { mode: 'queue' });
  host(game, 'startRound');
  leavePlayer(ctx, game, 'd');
  assert.deepEqual(game.view(HOST).queue.map((q) => q.id), ['c']);
  const [t] = tablesOf(game);
  leavePlayer(ctx, game, 'a');
  const ended = tableOf(game, t.id);
  assert.equal(ended.outcome.reason, 'abandono');
  assert.equal(ended.seats[ended.outcome.winner].playerId, 'b');
  assert.deepEqual(ctx.events('left').map((e) => e.table), [t.id]);
  ctx.advance(QUEUE_NEXT_MS);
  assert.deepEqual(seatIds(tableOf(game, t.id)).sort(), ['b', 'c']);
  assert.deepEqual(game.view(HOST).queue, []);
});
