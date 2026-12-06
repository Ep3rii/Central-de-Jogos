// Mesas contra o computador e demonstração (feature 003, T031; data-model.md › Mesa.kind,
// Assento.cpuLevel, Assento.playerId, Placar; contracts/match-protocol.md › playCpu/demo/stopDemo).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { create as createVelha, rules as velhaRules } from '../public/core/games/velha.js';
import { createTurnBasedGame } from '../public/core/match/turn-game.js';
import { THINK_MIN_MS, THINK_MAX_MS, CPU_LIMIT_MS, DEMO_STEP_MS, thinkDelay } from '../public/core/match/cpu.js';
import {
  quickRules,
  quickMeta,
  seeded,
  setupGame,
  joinPlayer,
  leavePlayer,
  host,
  act,
  player,
  HOST,
  tablesOf,
  tableOf,
  myTable,
  finishTable,
  scoreOf,
  throwsGame,
} from './match-fixtures.js';

const velha = (ids, opts = {}) => setupGame(ids, { create: createVelha, ...opts });
const row = (r) => [r.w, r.l, r.d, r.vsCpu.w, r.vsCpu.l, r.vsCpu.d];
const cpuSeat = (t) => t.seats.find((s) => s.cpuLevel);
const humanSeat = (t) => t.seats.find((s) => s.playerId);
const filled = (t) => t.board.cells.filter((c) => c !== null).length;

/** O humano joga a primeira casa livre. */
function humanMove(game, id, tableId) {
  const t = game.view(player(id)).tables.find((x) => x.id === tableId);
  const cell = t.board.cells.findIndex((c) => c === null);
  act(game, id, 'move', { table: tableId, move: { cell } });
}

/** Joga a mesa cpu até o fim (o humano joga a primeira casa livre; o computador responde). */
function playOut(ctx, game, id, tableId) {
  for (let guard = 0; guard < 20; guard++) {
    const t = tableOf(game, tableId);
    if (t.outcome) return t;
    if (t.seats[t.turn].playerId === id) humanMove(game, id, tableId);
    else ctx.advance(THINK_MAX_MS);
  }
  throw new Error('partida não terminou');
}

test('cpu.js: atraso natural entre 400 e 900 ms, limite total de 2 s, demo a cada ~1 s', () => {
  assert.equal(THINK_MIN_MS, 400);
  assert.equal(THINK_MAX_MS, 900);
  assert.equal(CPU_LIMIT_MS, 2000);
  assert.ok(DEMO_STEP_MS >= 800 && DEMO_STEP_MS <= 1200);
  const random = seeded(1);
  for (let i = 0; i < 500; i++) {
    const d = thinkDelay(random);
    assert.ok(Number.isInteger(d) && d >= 400 && d <= 900, `atraso ${d}`);
  }
  assert.equal(thinkDelay(() => 0), 400);
  assert.equal(thinkDelay(() => 0.999999), 900);
});

test('playCpu sozinho na sala: mesa cpu com playerId null e cpuLevel no assento do computador', () => {
  const { game } = velha(['a']);
  throwsGame(assert, () => host(game, 'startRound'), /São necessários 2 jogadores/);
  act(game, 'a', 'playCpu', { level: 'facil' });
  const [t] = tablesOf(game);
  assert.equal(t.kind, 'cpu');
  const cpu = cpuSeat(t);
  const me = humanSeat(t);
  assert.equal(cpu.playerId, null);
  assert.equal(cpu.cpuLevel, 'facil');
  assert.equal(cpu.connected, true);
  assert.equal(me.playerId, 'a');
  assert.equal(me.cpuLevel, null);
  assert.equal(myTable(game, 'a').table, t.id);
  assert.equal(myTable(game, 'a').seat, me.index);
  assert.ok(game.view(player('a')).tables.some((x) => x.id === t.id), 'o jogador vê a própria mesa cpu');
  assert.equal(game.holdsPlayer('a'), true);
});

test('playCpu: nível inválido e jogador sentado numa mesa pvp em andamento são recusados', () => {
  const { game } = velha(['a', 'b', 'c']);
  throwsGame(assert, () => act(game, 'a', 'playCpu', { level: 'impossivel' }), /nível/i);
  throwsGame(assert, () => act(game, 'a', 'playCpu', {}), /nível/i);
  host(game, 'startRound');
  const [pvp] = tablesOf(game);
  const [x, y] = pvp.seats.map((s) => s.playerId);
  const out = ['a', 'b', 'c'].find((id) => id !== x && id !== y);
  throwsGame(assert, () => act(game, x, 'playCpu', { level: 'medio' }), /jogando/);
  // Quem sobrou pode jogar contra o computador e continua com prioridade no próximo sorteio.
  act(game, out, 'playCpu', { level: 'medio' });
  assert.equal(myTable(game, out).benched, true);
  throwsGame(assert, () => act(game, out, 'playCpu', { level: 'facil' }), /computador/);
  // Host não joga contra o computador (ação de jogador).
  throwsGame(assert, () => game.onAction(HOST, 'playCpu', { level: 'facil' }), /jogadores/, 403);
});

test('computador responde com atraso natural (400–900 ms) e só na vez dele', () => {
  const { ctx, game } = velha(['a']);
  act(game, 'a', 'playCpu', { level: 'dificil' });
  const id = tablesOf(game)[0].id;
  for (let guard = 0; guard < 10 && !tableOf(game, id).outcome; guard++) {
    const t = tableOf(game, id);
    if (t.seats[t.turn].playerId === 'a') {
      humanMove(game, 'a', id);
      continue;
    }
    throwsGame(assert, () => humanMove(game, 'a', id), /Não é a sua vez/);
    const before = filled(t);
    ctx.advance(THINK_MIN_MS - 1);
    assert.equal(filled(tableOf(game, id)), before, 'não joga antes de 400 ms');
    ctx.advance(THINK_MAX_MS - THINK_MIN_MS + 1);
    assert.equal(filled(tableOf(game, id)), before + 1, 'joga até 900 ms');
    const moved = ctx.events('moved').at(-1);
    assert.deepEqual(moved, { kind: 'moved', table: id, seat: cpuSeat(t).index });
  }
  const t = tableOf(game, id);
  assert.ok(t.outcome, 'a partida terminou');
  assert.notEqual(t.outcome.winner, humanSeat(t).index, 'o difícil não perde');
});

test('placar: mesa cpu conta só em vsCpu; aborted não conta', () => {
  const { ctx, game } = velha(['a']);
  act(game, 'a', 'playCpu', { level: 'dificil' });
  const t = playOut(ctx, game, 'a', tablesOf(game)[0].id);
  const r = row(scoreOf(game, 'a'));
  assert.deepEqual(r.slice(0, 3), [0, 0, 0], 'pvp intocado');
  assert.equal(r[3] + r[4] + r[5], 1, 'uma partida em vsCpu');
  assert.equal(t.outcome.winner === null ? r[5] : r[4], 1);
  // Nenhuma linha para o computador.
  assert.equal(game.view(HOST).scoreboard.length, 1);
  // Revanche e saída no meio: aborted, não conta.
  act(game, 'a', 'rematch', { table: t.id });
  leavePlayer(ctx, game, 'a');
  assert.equal(tableOf(game, t.id).outcome.reason, 'aborted');
  const sb = game.view(HOST).scoreboard.find((x) => x.id === 'a');
  assert.deepEqual(row(sb), r);
});

test('revanche cpu: basta o aceite do humano; os assentos trocam e o computador volta a jogar', () => {
  const { ctx, game } = velha(['a']);
  act(game, 'a', 'playCpu', { level: 'medio' });
  const id = tablesOf(game)[0].id;
  const firstSeat = humanSeat(tableOf(game, id)).index;
  playOut(ctx, game, 'a', id);
  act(game, 'a', 'rematch', { table: id });
  const t = tableOf(game, id);
  assert.equal(t.outcome, null, 'nova partida já começou');
  assert.equal(humanSeat(t).index, 1 - firstSeat, 'trocou de assento');
  assert.equal(cpuSeat(t).cpuLevel, 'medio');
  assert.equal(cpuSeat(t).playerId, null);
  if (t.seats[t.turn].cpuLevel) {
    ctx.advance(THINK_MAX_MS);
    assert.equal(filled(tableOf(game, id)), 1, 'o computador abriu a partida');
  }
});

test('mesas simultâneas: mesa cpu não segura a rodada e termina como aborted na próxima; quem jogou contra o computador tem prioridade', () => {
  const { ctx, game } = velha(['a', 'b', 'c']);
  host(game, 'startRound');
  const [pvp] = tablesOf(game);
  const playing = pvp.seats.map((s) => s.playerId);
  const out = ['a', 'b', 'c'].find((id) => !playing.includes(id));
  act(game, out, 'playCpu', { level: 'facil' });
  const cpuId = tablesOf(game).find((t) => t.kind === 'cpu').id;
  // A dupla termina; a rodada termina mesmo com a mesa cpu em andamento.
  for (let guard = 0; guard < 10 && !tableOf(game, pvp.id).outcome; guard++) {
    const t = tableOf(game, pvp.id);
    humanMove(game, t.seats[t.turn].playerId, pvp.id);
  }
  assert.equal(game.view(HOST).phase, 'between');
  assert.equal(tableOf(game, cpuId).outcome, null, 'mesa cpu ainda em andamento');
  const before = row(scoreOf(game, out));
  host(game, 'startRound');
  const aborted = ctx.events('finished').find((e) => e.table === cpuId);
  assert.equal(aborted.outcome.reason, 'aborted');
  assert.deepEqual(row(scoreOf(game, out)), before, 'aborted não conta');
  const [next] = tablesOf(game);
  assert.ok(next.seats.some((s) => s.playerId === out), 'quem jogou contra o computador joga agora');
  // Nenhum lance do computador acontece na mesa removida.
  const moves = ctx.events('moved').filter((e) => e.table === cpuId).length;
  ctx.advance(5000);
  assert.equal(ctx.events('moved').filter((e) => e.table === cpuId).length, moves);
});

test('quem ganha fica: espera jogando contra o computador; quando a vez chega, a mesa cpu termina sem resultado', () => {
  const { ctx, game } = velha(['a', 'b', 'c']);
  host(game, 'setMode', { mode: 'queue' });
  host(game, 'startRound');
  const [qt] = tablesOf(game);
  const waiting = game.view(HOST).queue[0].id;
  act(game, waiting, 'playCpu', { level: 'facil' });
  const cpuId = tablesOf(game).find((t) => t.kind === 'cpu').id;
  assert.deepEqual(game.view(HOST).queue.map((q) => q.id), [waiting], 'o computador não entra na fila');
  // Termina o confronto da fila; depois da pausa, quem esperava entra.
  for (let guard = 0; guard < 10 && !tableOf(game, qt.id).outcome; guard++) {
    const t = tableOf(game, qt.id);
    humanMove(game, t.seats[t.turn].playerId, qt.id);
  }
  ctx.advance(3000);
  const cpuEnd = ctx.events('finished').find((e) => e.table === cpuId);
  assert.ok(cpuEnd, 'a mesa cpu terminou');
  assert.equal(cpuEnd.outcome.reason, 'aborted');
  assert.ok(tableOf(game, qt.id).seats.some((s) => s.playerId === waiting), 'entrou na mesa da fila');
  assert.equal(myTable(game, waiting).table, qt.id);
  throwsGame(assert, () => act(game, waiting, 'rematch', { table: cpuId }), /.+/);
});

test('modo host: espectador pode jogar contra o computador', () => {
  const { game } = velha(['a', 'b', 'c']);
  host(game, 'setMode', { mode: 'host' });
  host(game, 'startRound', { pair: ['a', 'b'] });
  act(game, 'c', 'playCpu', { level: 'dificil' });
  assert.equal(tablesOf(game).filter((t) => t.kind === 'cpu').length, 1);
  throwsGame(assert, () => act(game, 'a', 'playCpu', { level: 'dificil' }), /jogando/);
});

test('nova partida contra o computador substitui a anterior já terminada do mesmo jogador', () => {
  const { ctx, game } = velha(['a']);
  act(game, 'a', 'playCpu', { level: 'facil' });
  const first = tablesOf(game)[0].id;
  playOut(ctx, game, 'a', first);
  act(game, 'a', 'playCpu', { level: 'dificil' });
  const tables = tablesOf(game);
  assert.equal(tables.length, 1);
  assert.notEqual(tables[0].id, first);
  assert.equal(myTable(game, 'a').table, tables[0].id);
});

test('demo: só o host vê; um lance a cada ~1 s; termina em velha (difícil × difícil); não conta', () => {
  const { ctx, game } = velha(['a', 'b']);
  throwsGame(assert, () => act(game, 'a', 'demo', { levels: ['facil', 'facil'] }), /host/, 403);
  throwsGame(assert, () => host(game, 'demo', { levels: ['facil'] }), /nível/i);
  throwsGame(assert, () => host(game, 'demo', { levels: ['facil', 'xx'] }), /nível/i);
  host(game, 'demo', { levels: ['dificil', 'dificil'] });
  const [demo] = tablesOf(game);
  assert.equal(demo.kind, 'demo');
  assert.deepEqual(demo.seats.map((s) => [s.playerId, s.cpuLevel]), [[null, 'dificil'], [null, 'dificil']]);
  for (const id of ['a', 'b']) assert.equal(game.view(player(id)).tables.length, 0, id);
  ctx.advance(DEMO_STEP_MS - 1);
  assert.equal(filled(tableOf(game, demo.id)), 0);
  ctx.advance(1);
  assert.equal(filled(tableOf(game, demo.id)), 1);
  ctx.advance(DEMO_STEP_MS * 10);
  const end = tableOf(game, demo.id);
  assert.equal(end.outcome.reason, 'draw');
  assert.equal(filled(end), 9);
  // Eventos da demo só para o host; placar intocado; jogadores livres para jogar.
  const demoEvents = ctx.emitted.filter((e) => e.event.table === demo.id);
  assert.ok(demoEvents.length >= 10);
  assert.ok(demoEvents.every((e) => e.to === 'host'));
  assert.deepEqual(game.view(HOST).scoreboard.map(row), [[0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0]]);
  assert.equal(game.holdsPlayer('a'), false);
  // Rodada normal convive com a demo.
  host(game, 'startRound');
  assert.equal(tablesOf(game).filter((t) => t.kind === 'demo').length, 1);
  host(game, 'stopDemo');
  assert.equal(tablesOf(game).filter((t) => t.kind === 'demo').length, 0);
  throwsGame(assert, () => host(game, 'stopDemo'), /demonstração/);
});

test('demo: abrir outra substitui a anterior e cancela seus lances', () => {
  const { ctx, game } = velha([]);
  host(game, 'demo', { levels: ['facil', 'medio'] });
  const first = tablesOf(game)[0].id;
  host(game, 'demo', { levels: ['medio', 'facil'] });
  const all = tablesOf(game);
  assert.equal(all.length, 1);
  assert.notEqual(all[0].id, first);
  assert.deepEqual(all[0].seats.map((s) => s.cpuLevel), ['medio', 'facil']);
  ctx.advance(DEMO_STEP_MS * 12);
  assert.equal(ctx.events('moved').filter((e) => e.table === first).length, 0);
  assert.ok(tableOf(game, all[0].id).outcome);
});

test('host encerra o jogo: lances do computador e da demo pendentes são cancelados', () => {
  const { ctx, game } = velha(['a']);
  host(game, 'demo', { levels: ['dificil', 'facil'] });
  act(game, 'a', 'playCpu', { level: 'facil' });
  game.dispose();
  assert.equal(ctx.timers.size, 0, 'nenhum timer pendente');
  const n = ctx.emitted.length;
  ctx.advance(10000);
  assert.equal(ctx.emitted.length, n);
});

test('endRound encerra mesas cpu sem resultado e a demo continua', () => {
  const { ctx, game } = velha(['a', 'b', 'c']);
  host(game, 'demo', { levels: ['facil', 'facil'] });
  host(game, 'startRound');
  const out = ['a', 'b', 'c'].find((id) => myTable(game, id).table === null);
  act(game, out, 'playCpu', { level: 'facil' });
  host(game, 'endRound');
  const cpu = tablesOf(game).find((t) => t.kind === 'cpu');
  assert.equal(cpu.outcome.reason, 'aborted');
  const demo = tablesOf(game).find((t) => t.kind === 'demo');
  assert.equal(demo.outcome, null);
  ctx.advance(DEMO_STEP_MS);
  assert.equal(filled(tableOf(game, demo.id)), 1);
});

// ---------- executor com IAs de teste (síncrona, Promise, lenta, inválida) ----------

function gameWithAi(choose) {
  const rules = { ...quickRules, id: 'rapido-ai', ai: { levels: ['facil', 'medio', 'dificil'], choose } };
  return createTurnBasedGame(rules, { ...quickMeta, id: 'rapido-ai' });
}

/** Mesa cpu em que o computador começa (assento 0). */
function cpuFirst(choose) {
  for (let seed = 1; seed < 50; seed++) {
    const { ctx, game } = setupGame(['a'], { create: gameWithAi(choose), random: seeded(Math.imul(seed, 2654435761)) });
    act(game, 'a', 'playCpu', { level: 'medio' });
    const t = tablesOf(game)[0];
    if (t.seats[0].cpuLevel) return { ctx, game, id: t.id };
  }
  throw new Error('sem semente com o computador no assento 0');
}

test('executor: aceita resposta em Promise e aplica como jogada normal', async () => {
  const { ctx, game, id } = cpuFirst(() => Promise.resolve({ type: 'pass' }));
  ctx.advance(THINK_MAX_MS);
  await new Promise((r) => setImmediate(r));
  const t = tableOf(game, id);
  assert.equal(t.turn, 1, 'a vez passou para o humano');
  assert.equal(t.board.moves, 1);
});

test('executor: IA que não responde a tempo cai numa jogada legal em até 2 s', async () => {
  const { ctx, game, id } = cpuFirst(() => new Promise(() => {}));
  ctx.advance(CPU_LIMIT_MS - 1);
  await new Promise((r) => setImmediate(r));
  assert.equal(tableOf(game, id).board.moves, 0, 'espera a IA até o limite');
  ctx.advance(1);
  assert.equal(tableOf(game, id).board.moves, 1, 'jogou algo legal no limite de 2 s');
});

test('executor: jogada inválida ou erro da IA é trocado por uma jogada legal', () => {
  for (const choose of [() => ({ type: 'roubar' }), () => null, () => { throw new Error('bug'); }]) {
    const { ctx, game, id } = cpuFirst(choose);
    ctx.advance(THINK_MAX_MS);
    const t = tableOf(game, id);
    assert.ok(t.board.moves === 1, 'o computador jogou algo legal');
  }
});

test('executor: o computador recebe só o estado e o assento dele (contrato ai.choose)', () => {
  const calls = [];
  const { ctx } = cpuFirst((state, seat, level, random) => {
    calls.push({ state, seat, level, r: random() });
    return { type: 'pass' };
  });
  ctx.advance(THINK_MAX_MS);
  const c = calls.at(-1);
  assert.equal(c.seat, 0);
  assert.equal(c.level, 'medio');
  assert.ok(c.r >= 0 && c.r < 1);
  assert.equal(velhaRules.ai.levels.includes(c.level), true);
});

/** Joga a mesa pvp de velha até o X vencer na linha de cima (quem está na vez marca a casa). */
function finishPvpVelha(game, tableId) {
  for (const cell of [0, 3, 1, 4, 2]) {
    const t = tableOf(game, tableId);
    act(game, t.seats[t.turn].playerId, 'move', { table: tableId, move: { cell } });
  }
  assert.ok(tableOf(game, tableId).outcome, 'mesa pvp terminou');
}

test('revanche aceita nunca senta o jogador em duas partidas: pedido pendente cai ao jogar contra o computador', () => {
  const { game } = velha(['a', 'b']);
  host(game, 'startRound');
  const [pvp] = tablesOf(game);
  finishPvpVelha(game, pvp.id);
  // b pede revanche e, enquanto espera, vai jogar contra o computador.
  act(game, 'b', 'rematch', { table: pvp.id });
  assert.deepEqual(tableOf(game, pvp.id).rematch, ['b']);
  act(game, 'b', 'playCpu', { level: 'facil' });
  assert.deepEqual(tableOf(game, pvp.id).rematch, [], 'o pedido de revanche de b foi cancelado');
  // a aceita: recusado, pois b está em outra partida; a mesa pvp não recomeça.
  throwsGame(assert, () => act(game, 'a', 'rematch', { table: pvp.id }), /^O adversário está jogando em outra mesa\.$/);
  const after = tableOf(game, pvp.id);
  assert.ok(after.outcome, 'a mesa pvp continua terminada');
  assert.deepEqual(after.rematch, []);
  const live = game.view(HOST).tables.filter((t) => t.outcome === null && t.seats.some((s) => s.playerId === 'b'));
  assert.equal(live.length, 1, 'b está em uma só partida em andamento');
  assert.equal(live[0].kind, 'cpu');
  // Quem está ocupado também não pede revanche de outra mesa.
  throwsGame(assert, () => act(game, 'b', 'rematch', { table: pvp.id }), /^Você está jogando em outra mesa\.$/);
});

test('revanche pedida enquanto o adversário joga contra o computador é recusada; depois que ele termina, vale', () => {
  const { ctx, game } = velha(['a', 'b']);
  host(game, 'startRound');
  const [pvp] = tablesOf(game);
  finishPvpVelha(game, pvp.id);
  act(game, 'b', 'playCpu', { level: 'facil' });
  const cpuId = tablesOf(game).find((t) => t.kind === 'cpu').id;
  throwsGame(assert, () => act(game, 'a', 'rematch', { table: pvp.id }), /O adversário está jogando em outra mesa/);
  assert.deepEqual(tableOf(game, pvp.id).rematch, [], 'pedido recusado não fica registrado');
  playOut(ctx, game, 'b', cpuId);
  act(game, 'a', 'rematch', { table: pvp.id });
  act(game, 'b', 'rematch', { table: pvp.id });
  const t = tableOf(game, pvp.id);
  assert.equal(t.outcome, null, 'revanche começou');
  assert.equal(game.view(HOST).phase, 'playing');
});

test('revanche contra o computador começando cancela o pedido pendente do jogador em outra mesa', () => {
  const { ctx, game } = velha(['a', 'b']);
  host(game, 'startRound');
  const [pvp] = tablesOf(game);
  finishPvpVelha(game, pvp.id);
  act(game, 'a', 'playCpu', { level: 'facil' });
  const cpuId = tablesOf(game).find((t) => t.kind === 'cpu').id;
  playOut(ctx, game, 'a', cpuId);
  act(game, 'a', 'rematch', { table: pvp.id });
  assert.deepEqual(tableOf(game, pvp.id).rematch, ['a']);
  act(game, 'a', 'rematch', { table: cpuId });
  assert.equal(tableOf(game, cpuId).outcome, null, 'nova partida contra o computador começou');
  assert.deepEqual(tableOf(game, pvp.id).rematch, [], 'pedido na mesa pvp caiu');
});

test('número das mesas vem do host, é estável e reaproveita o menor livre', () => {
  const { game } = velha(['a', 'b', 'c', 'd', 'e']);
  host(game, 'startRound');
  const pvps = tablesOf(game).filter((t) => t.kind === 'pvp');
  assert.deepEqual(pvps.map((t) => t.no).sort(), [1, 2]);
  const benched = ['a', 'b', 'c', 'd', 'e'].find((id) => !pvps.some((t) => t.seats.some((s) => s.playerId === id)));
  act(game, benched, 'playCpu', { level: 'facil' });
  const cpu = tablesOf(game).find((t) => t.kind === 'cpu');
  assert.equal(cpu.no, 3);
  host(game, 'demo', { levels: ['facil', 'facil'] });
  assert.equal(tablesOf(game).find((t) => t.kind === 'demo').no, null, 'demo não tem número');
  // os números das mesas pvp não mudaram
  assert.deepEqual(tablesOf(game).filter((t) => t.kind === 'pvp').map((t) => t.no), pvps.map((t) => t.no));
});
