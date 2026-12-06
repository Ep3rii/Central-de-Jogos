// Base de partidas (feature 003, T013/T017/T019): modos de formar partidas, rodadas, sorteios,
// `benched`, fila do "quem ganha fica", revanche com troca de assento e limites de troca de modo.
// Regras: specs/003-jogos-classicos/data-model.md (SessãoDeTurnos, Mesa, Assento) e
// contracts/match-protocol.md (ações do host e do jogador).
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MODES,
  QUEUE_NEXT_MS,
  shuffle,
  drawPairs,
  rotateSeats,
} from '../public/core/match/tables.js';
import { createTable } from '../public/core/match/turn-game.js';
import {
  quickRules,
  seeded,
  setupGame,
  joinPlayer,
  host,
  act,
  tablesOf,
  tableOf,
  seatIds,
  myTable,
  finishTable,
  playTurn,
  scoreOf,
  throwsGame,
  HOST,
  player,
} from './match-fixtures.js';

const ROUND_REFUSED = /São necessários 2 jogadores; quem está sozinho pode jogar contra o computador/;

// ---------- funções puras de tables.js ----------

test('tables.js: modos, shuffle determinístico e sem perder ninguém', () => {
  assert.deepEqual(MODES, ['tables', 'host', 'queue']);
  const list = ['a', 'b', 'c', 'd', 'e'];
  const s1 = shuffle(list, seeded(3));
  const s2 = shuffle(list, seeded(3));
  assert.deepEqual(s1, s2, 'mesma semente, mesmo resultado');
  assert.deepEqual([...s1].sort(), list, 'é uma permutação');
  assert.deepEqual(list, ['a', 'b', 'c', 'd', 'e'], 'não muta a entrada');
});

test('tables.js: drawPairs forma pares, sobra um no ímpar e dá prioridade a benched', () => {
  const r = drawPairs(['a', 'b', 'c', 'd', 'e'], [], seeded(1));
  assert.equal(r.pairs.length, 2);
  assert.equal(r.leftover.length, 1);
  const all = [...r.pairs.flat(), ...r.leftover].sort();
  assert.deepEqual(all, ['a', 'b', 'c', 'd', 'e']);
  for (let seed = 1; seed <= 40; seed++) {
    const x = drawPairs(['a', 'b', 'c'], ['c'], seeded(seed));
    assert.deepEqual(x.leftover.length, 1);
    assert.notEqual(x.leftover[0], 'c', `semente ${seed}: quem ficou de fora tem prioridade`);
  }
  const even = drawPairs(['a', 'b', 'c', 'd'], ['a', 'b'], seeded(9));
  assert.equal(even.leftover.length, 0);
});

test('tables.js: rotateSeats troca os jogadores de assento (quem começa inverte)', () => {
  const t = createTable(quickRules, 't1', 'pvp');
  t.seats[0].playerId = 'a';
  t.seats[0].name = 'Ana';
  t.seats[1].playerId = 'b';
  t.seats[1].name = 'Beto';
  rotateSeats(t);
  assert.deepEqual(
    t.seats.map((s) => [s.index, s.label, s.playerId, s.name]),
    [
      [0, 'X', 'b', 'Beto'],
      [1, 'O', 'a', 'Ana'],
    ]
  );
});

// ---------- estado inicial e recusas ----------

test('começa no lobby, modo "tables", sem mesas; o host escolhe quando iniciar', () => {
  const { game } = setupGame(['a', 'b']);
  const v = game.view(HOST);
  assert.equal(v.mode, 'tables');
  assert.equal(v.phase, 'lobby');
  assert.equal(v.round, 0);
  assert.deepEqual(v.tables, []);
  assert.deepEqual(game.view(player('a')).me, { seat: null, table: null, watching: null, benched: false });
});

test('startRound recusado com menos de 2 humanos (inclusive desconectados não contam)', () => {
  const { ctx, game } = setupGame(['a']);
  throwsGame(assert, () => host(game, 'startRound'), ROUND_REFUSED);
  joinPlayer(ctx, game, 'b', { connected: false });
  throwsGame(assert, () => host(game, 'startRound'), ROUND_REFUSED);
  assert.equal(game.view(HOST).phase, 'lobby');
  for (const mode of ['host', 'queue']) {
    host(game, 'setMode', { mode });
    throwsGame(assert, () => host(game, 'startRound', { pair: ['a', 'b'] }), ROUND_REFUSED);
  }
});

test('ações do host recusadas para jogadores (403) e ações desconhecidas (400)', () => {
  const { game } = setupGame(['a', 'b']);
  for (const type of ['setMode', 'startRound', 'endRound', 'nextInQueue']) {
    throwsGame(assert, () => act(game, 'a', type, { mode: 'host' }), /host/, 403);
  }
  throwsGame(assert, () => host(game, 'voar'), /Ação desconhecida/, 400);
  throwsGame(assert, () => host(game, 'setMode', { mode: 'xadrez' }), /Modo inválido/);
});

// ---------- mesas simultâneas ----------

test('mesas simultâneas com 4: duas mesas, todos sentados uma vez, evento "round"', () => {
  const { ctx, game } = setupGame(['a', 'b', 'c', 'd']);
  host(game, 'startRound');
  const v = game.view(HOST);
  assert.equal(v.phase, 'playing');
  assert.equal(v.round, 1);
  assert.equal(v.tables.length, 2);
  assert.ok(v.tables.every((t) => t.kind === 'pvp' && t.turn === 0 && t.outcome === null));
  assert.deepEqual(v.tables.flatMap(seatIds).sort(), ['a', 'b', 'c', 'd']);
  assert.deepEqual(ctx.events('round'), [{ kind: 'round', round: 1, mode: 'tables' }]);
  for (const id of ['a', 'b', 'c', 'd']) {
    const me = myTable(game, id);
    assert.ok(me.table && me.seat !== null, `${id} está jogando`);
    assert.equal(me.benched, false);
  }
});

test('ímpar: 5 jogadores → 2 mesas e quem sobra fica de fora com benched', () => {
  const { game } = setupGame(['a', 'b', 'c', 'd', 'e']);
  host(game, 'startRound');
  const v = game.view(HOST);
  assert.equal(v.tables.length, 2);
  const seated = v.tables.flatMap(seatIds);
  const out = ['a', 'b', 'c', 'd', 'e'].filter((id) => !seated.includes(id));
  assert.equal(out.length, 1);
  const me = myTable(game, out[0]);
  assert.equal(me.table, null);
  assert.equal(me.seat, null);
  assert.equal(me.benched, true);
});

test('desconectados não entram no sorteio e ficam com prioridade (benched)', () => {
  const { ctx, game } = setupGame(['a', 'b', 'c']);
  ctx.list.find((p) => p.id === 'c').connected = false;
  host(game, 'startRound');
  assert.deepEqual(tablesOf(game).flatMap(seatIds).sort(), ['a', 'b']);
  assert.equal(myTable(game, 'c').benched, true);
});

test('sorteio de pares e de assentos usa ctx.random (FR-007a): determinístico e variado', () => {
  const firstSeat = new Set();
  const pairings = new Set();
  for (let seed = 1; seed <= 30; seed++) {
    const run = () => {
      const { game } = setupGame(['a', 'b', 'c', 'd'], { random: seeded(seed) });
      host(game, 'startRound');
      return tablesOf(game).map(seatIds);
    };
    const r1 = run();
    assert.deepEqual(run(), r1, 'mesma semente, mesmo sorteio');
    firstSeat.add(r1[0][0]);
    pairings.add(
      r1
        .map((p) => [...p].sort().join(''))
        .sort()
        .join('|')
    );
  }
  assert.ok(firstSeat.size >= 3, 'o assento 0 não é sempre de quem entrou primeiro');
  assert.equal(pairings.size, 3, 'os três emparelhamentos possíveis aparecem');
});

test('prioridade no próximo sorteio para quem ficou de fora (FR-010a)', () => {
  for (let seed = 1; seed <= 25; seed++) {
    const { game } = setupGame(['a', 'b', 'c'], { random: seeded(seed) });
    host(game, 'startRound');
    const [t] = tablesOf(game);
    const out = ['a', 'b', 'c'].find((id) => !seatIds(t).includes(id));
    finishTable(game, t.id);
    assert.equal(game.view(HOST).phase, 'between');
    host(game, 'startRound');
    const v = game.view(HOST);
    assert.equal(v.round, 2);
    assert.equal(v.tables.length, 1, 'mesas da rodada anterior saem');
    assert.ok(seatIds(v.tables[0]).includes(out), `semente ${seed}: ${out} entra na rodada 2`);
  }
});

test('rodada termina só quando todas as mesas pvp terminam; startRound durante a rodada é recusado', () => {
  const { game } = setupGame(['a', 'b', 'c', 'd']);
  host(game, 'startRound');
  const [t1, t2] = tablesOf(game);
  throwsGame(assert, () => host(game, 'startRound'), /rodada/);
  finishTable(game, t1.id);
  assert.equal(game.view(HOST).phase, 'playing');
  finishTable(game, t2.id, null);
  assert.equal(game.view(HOST).phase, 'between');
});

test('endRound encerra as mesas em andamento como aborted (não conta) e vai para between', () => {
  const { ctx, game } = setupGame(['a', 'b', 'c', 'd']);
  throwsGame(assert, () => host(game, 'endRound'), /Nenhuma rodada/);
  host(game, 'startRound');
  const [t1, t2] = tablesOf(game);
  finishTable(game, t1.id);
  host(game, 'endRound');
  const v = game.view(HOST);
  assert.equal(v.phase, 'between');
  assert.equal(tableOf(game, t2.id).outcome.reason, 'aborted');
  assert.equal(tableOf(game, t1.id).outcome.reason, 'win', 'mesa já terminada não muda');
  const finished = ctx.events('finished').map((e) => e.outcome.reason);
  assert.deepEqual(finished, ['win', 'aborted']);
  for (const id of seatIds(t2)) assert.deepEqual(scoreOf(game, id).w + scoreOf(game, id).l + scoreOf(game, id).d, 0);
});

// ---------- revanche ----------

test('revanche: precisa dos dois, troca os assentos e não muda a rodada', () => {
  const { game } = setupGame(['a', 'b']);
  host(game, 'startRound');
  const [t] = tablesOf(game);
  const [s0, s1] = seatIds(t);
  throwsGame(assert, () => act(game, s0, 'rematch', { table: t.id }), /ainda não terminou/);
  finishTable(game, t.id, s1);
  assert.equal(game.view(HOST).phase, 'between');
  act(game, s0, 'rematch', { table: t.id });
  let v = tableOf(game, t.id);
  assert.deepEqual(v.rematch, [s0]);
  assert.ok(v.outcome, 'ainda mostra o resultado enquanto espera o outro');
  act(game, s0, 'rematch', { table: t.id }); // repetir não duplica
  assert.deepEqual(tableOf(game, t.id).rematch, [s0]);
  act(game, s1, 'rematch', { table: t.id });
  v = tableOf(game, t.id);
  assert.deepEqual(seatIds(v), [s1, s0], 'jogadores trocam de assento');
  assert.equal(v.outcome, null);
  assert.equal(v.turn, 0);
  assert.deepEqual(v.rematch, []);
  const g = game.view(HOST);
  assert.equal(g.phase, 'playing');
  assert.equal(g.round, 1, 'revanche não é nova rodada');
});

test('revanche recusada: espectador, partida abortada, modo queue, adversário fora da sala', () => {
  const { ctx, game } = setupGame(['a', 'b', 'c']);
  host(game, 'startRound');
  const [t] = tablesOf(game);
  const out = ['a', 'b', 'c'].find((id) => !seatIds(t).includes(id));
  host(game, 'endRound');
  throwsGame(assert, () => act(game, seatIds(t)[0], 'rematch', { table: t.id }), /encerrada/);
  throwsGame(assert, () => act(game, out, 'rematch', { table: t.id }), /não está jogando/);
  throwsGame(assert, () => act(game, out, 'rematch', { table: 'zz' }), /Mesa não encontrada/);

  // Adversário saiu: não há revanche.
  host(game, 'startRound');
  const [t2] = tablesOf(game);
  const [x, y] = seatIds(t2);
  finishTable(game, t2.id, x);
  ctx.list = ctx.list.filter((p) => p.id !== y);
  game.onPlayerLeave({ id: y, name: `Jogador ${y}`, connected: false });
  throwsGame(assert, () => act(game, x, 'rematch', { table: t2.id }), /saiu/);

  // Modo queue: sem revanche.
  const q = setupGame(['a', 'b']);
  host(q.game, 'setMode', { mode: 'queue' });
  host(q.game, 'startRound');
  const [qt] = tablesOf(q.game);
  finishTable(q.game, qt.id);
  throwsGame(assert, () => act(q.game, seatIds(qt)[0], 'rematch', { table: qt.id }), /quem ganha fica/);
});

// ---------- escolha do host ----------

test('escolha do host: exige a dupla; só ela joga, os demais assistem', () => {
  const { ctx, game } = setupGame(['a', 'b', 'c', 'd']);
  host(game, 'setMode', { mode: 'host' });
  throwsGame(assert, () => host(game, 'startRound'), /Escolha dois jogadores/);
  throwsGame(assert, () => host(game, 'startRound', { pair: ['a', 'a'] }), /Escolha dois jogadores/);
  throwsGame(assert, () => host(game, 'startRound', { pair: ['a', 'zz'] }), /Escolha dois jogadores/);
  host(game, 'startRound', { pair: ['c', 'a'] });
  const v = game.view(HOST);
  assert.equal(v.mode, 'host');
  assert.equal(v.tables.length, 1);
  assert.deepEqual(seatIds(v.tables[0]).sort(), ['a', 'c']);
  for (const id of ['b', 'd']) {
    const me = myTable(game, id);
    assert.equal(me.table, null);
    assert.equal(me.benched, false);
    assert.equal(me.watching, v.tables[0].id);
  }
  assert.deepEqual(ctx.events('round').at(-1), { kind: 'round', round: 1, mode: 'host' });
});

// ---------- troca de modo ----------

test('troca de modo: só em lobby/between nos modos tables/host', () => {
  const { game } = setupGame(['a', 'b']);
  host(game, 'setMode', { mode: 'host' });
  assert.equal(game.view(HOST).mode, 'host');
  host(game, 'setMode', { mode: 'tables' });
  host(game, 'startRound');
  throwsGame(assert, () => host(game, 'setMode', { mode: 'queue' }), /entre rodadas/);
  finishTable(game, tablesOf(game)[0].id);
  host(game, 'setMode', { mode: 'queue' });
  assert.equal(game.view(HOST).mode, 'queue');
});

test('troca de modo no queue: a qualquer momento, partida em andamento vira aborted', () => {
  const { game } = setupGame(['a', 'b', 'c']);
  host(game, 'setMode', { mode: 'queue' });
  host(game, 'startRound');
  const [t] = tablesOf(game);
  host(game, 'setMode', { mode: 'tables' });
  const v = game.view(HOST);
  assert.equal(v.mode, 'tables');
  assert.equal(v.phase, 'between');
  assert.deepEqual(v.queue, []);
  assert.equal(tableOf(game, t.id).outcome.reason, 'aborted');
  for (const id of ['a', 'b', 'c']) assert.equal(scoreOf(game, id).w + scoreOf(game, id).l, 0);
});

// ---------- quem ganha fica ----------

test('queue: entram os dois primeiros por ordem de entrada; a fila aparece para todos', () => {
  const { ctx, game } = setupGame(['a', 'b', 'c', 'd']);
  host(game, 'setMode', { mode: 'queue' });
  host(game, 'startRound');
  const v = game.view(HOST);
  assert.equal(v.tables.length, 1);
  assert.deepEqual(seatIds(v.tables[0]).sort(), ['a', 'b']);
  assert.deepEqual(v.queue, [
    { id: 'c', name: 'Jogador c' },
    { id: 'd', name: 'Jogador d' },
  ]);
  assert.deepEqual(game.view(player('c')).queue.map((q) => q.id), ['c', 'd']);
  assert.deepEqual(ctx.events('round').at(-1), { kind: 'round', round: 1, mode: 'queue' });
});

test('queue: vencedor fica, perdedor vai ao fim e o próximo entra automaticamente', () => {
  const { ctx, game } = setupGame(['a', 'b', 'c', 'd']);
  host(game, 'setMode', { mode: 'queue' });
  host(game, 'startRound');
  const [t] = tablesOf(game);
  finishTable(game, t.id, 'a');
  // Resultado visível; o perdedor já está no fim da fila.
  assert.equal(tableOf(game, t.id).outcome.winner, seatIds(tableOf(game, t.id)).indexOf('a'));
  assert.deepEqual(game.view(HOST).queue.map((q) => q.id), ['c', 'd', 'b']);
  ctx.advance(QUEUE_NEXT_MS);
  const nt = tableOf(game, t.id);
  assert.deepEqual(seatIds(nt).sort(), ['a', 'c']);
  assert.equal(nt.outcome, null);
  assert.deepEqual(game.view(HOST).queue.map((q) => q.id), ['d', 'b']);
  assert.equal(game.view(HOST).phase, 'playing');
  assert.equal(scoreOf(game, 'a').w, 1);
  assert.equal(scoreOf(game, 'b').l, 1);
});

test('queue: empate → os dois ao fim e entram os dois primeiros (3 jogadores)', () => {
  const { ctx, game } = setupGame(['a', 'b', 'c']);
  host(game, 'setMode', { mode: 'queue' });
  host(game, 'startRound');
  const [t] = tablesOf(game);
  const [s0, s1] = seatIds(t);
  finishTable(game, t.id, null);
  assert.deepEqual(game.view(HOST).queue.map((q) => q.id), ['c', s0, s1]);
  ctx.advance(QUEUE_NEXT_MS);
  assert.deepEqual(seatIds(tableOf(game, t.id)).sort(), ['c', s0].sort());
  assert.deepEqual(game.view(HOST).queue.map((q) => q.id), [s1]);
});

test('queue com 2 jogadores: revanches seguidas com assentos sorteados de novo', () => {
  const seats0 = new Set();
  for (let seed = 1; seed <= 12; seed++) {
    const { ctx, game } = setupGame(['a', 'b'], { random: seeded(seed) });
    host(game, 'setMode', { mode: 'queue' });
    host(game, 'startRound');
    const [t] = tablesOf(game);
    finishTable(game, t.id, 'a');
    ctx.advance(QUEUE_NEXT_MS);
    const nt = tableOf(game, t.id);
    assert.deepEqual(seatIds(nt).sort(), ['a', 'b']);
    assert.equal(nt.outcome, null);
    seats0.add(seatIds(nt)[0]);
  }
  assert.equal(seats0.size, 2, 'o assento de cada novo confronto é sorteado');
});

test('queue: quem entra na sala vai ao fim; a mesa parada por falta de gente recomeça', () => {
  const { ctx, game } = setupGame(['a', 'b']);
  host(game, 'setMode', { mode: 'queue' });
  host(game, 'startRound');
  joinPlayer(ctx, game, 'c');
  joinPlayer(ctx, game, 'd');
  assert.deepEqual(game.view(HOST).queue.map((q) => q.id), ['c', 'd']);
  const [t] = tablesOf(game);
  // O perdedor vai para o fim da fila, depois de quem entrou durante a partida.
  finishTable(game, t.id, 'a');
  assert.deepEqual(game.view(HOST).queue.map((q) => q.id), ['c', 'd', 'b']);
  assert.ok(game.view(HOST).queue.every((q) => typeof q.id === 'string'), 'o computador nunca entra na fila');
  ctx.advance(QUEUE_NEXT_MS);
  assert.deepEqual(seatIds(tableOf(game, t.id)).sort(), ['a', 'c']);
});

test('queue: com só o vencedor na sala, a mesa espera e recomeça quando alguém entra', () => {
  const { ctx, game } = setupGame(['a', 'b']);
  host(game, 'setMode', { mode: 'queue' });
  host(game, 'startRound');
  const [t] = tablesOf(game);
  finishTable(game, t.id, 'a');
  ctx.list = ctx.list.filter((p) => p.id !== 'b');
  game.onPlayerLeave({ id: 'b', name: 'Jogador b', connected: false });
  ctx.advance(QUEUE_NEXT_MS);
  assert.ok(tableOf(game, t.id).outcome, 'sem adversário: a mesa continua mostrando o resultado');
  joinPlayer(ctx, game, 'e');
  const nt = tableOf(game, t.id);
  assert.deepEqual(seatIds(nt).sort(), ['a', 'e']);
  assert.equal(nt.outcome, null);
  assert.deepEqual(game.view(HOST).queue, []);
});

test('jogada fora da vez continua recusada nos modos (FR-003)', () => {
  const { game } = setupGame(['a', 'b']);
  host(game, 'startRound');
  const [t] = tablesOf(game);
  const notTurn = t.seats[1].playerId;
  throwsGame(assert, () => act(game, notTurn, 'move', { table: t.id, move: { type: 'pass' } }), /vez/);
  playTurn(game, t.id);
  assert.equal(tableOf(game, t.id).turn, 1);
});

test('escolha do host: a dupla precisa estar conectada', () => {
  const { ctx, game } = setupGame(['a', 'b', 'c']);
  host(game, 'setMode', { mode: 'host' });
  ctx.list.find((p) => p.id === 'c').connected = false;
  game.onPlayerStatus({ ...ctx.list.find((p) => p.id === 'c') });
  throwsGame(assert, () => host(game, 'startRound', { pair: ['a', 'c'] }), /^Escolha dois jogadores conectados\.$/);
  throwsGame(assert, () => host(game, 'startRound', { pair: ['c', 'b'] }), /^Escolha dois jogadores conectados\.$/);
  throwsGame(assert, () => host(game, 'startRound', { pair: ['a', 'a'] }), /^Escolha dois jogadores conectados\.$/);
  throwsGame(assert, () => host(game, 'startRound', { pair: ['a', 'zz'] }), /^Escolha dois jogadores conectados\.$/);
  throwsGame(assert, () => host(game, 'startRound', { pair: 'ab' }), /^Escolha dois jogadores conectados\.$/);
  const v = game.view(HOST);
  assert.equal(v.phase, 'lobby', 'nada começou');
  assert.equal(v.tables.length, 0);
  host(game, 'startRound', { pair: ['a', 'b'] });
  assert.deepEqual(seatIds(tablesOf(game)[0]).sort(), ['a', 'b']);
});
