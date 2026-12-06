// Base de partidas por turnos (feature 003, T011/T012): informação oculta na visão por destinatário
// (FR-005, SC-005) com um jogo fictício que tem um segredo por assento, e o núcleo mínimo de
// createTurnBasedGame (ações move/resign, eventos moved/finished, startedAt/endedAt via ctx.now).
import test from 'node:test';
import assert from 'node:assert/strict';
import { GameError } from '../public/core/errors.js';
import { Hub } from '../public/core/hub.js';
import {
  createTurnBasedGame,
  createMatch,
  playMove,
  finishMatch,
  createTable,
  seatOf,
} from '../public/core/match/turn-game.js';

// ---------- jogo fictício: "Adivinhe o segredo" ----------
// Cada assento recebe um código secreto. Na sua vez, o jogador chuta o código do adversário;
// acertar vence; depois de 4 chutes sem acerto, empate. Só o dono vê o próprio código.

const MAX_GUESSES = 4;

const secretRules = {
  id: 'segredo',
  seats: 2,
  seatLabels: ['A', 'B'],
  init(options, random) {
    const code = (i) => `SEGREDO${i}-${String(Math.floor(random() * 1e6)).padStart(6, '0')}`;
    return { secrets: [code(0), code(1)], guesses: [], next: 0, winner: null };
  },
  turn(state) {
    return this.outcome(state) ? null : state.next;
  },
  applyMove(state, seat, move) {
    if (this.outcome(state)) throw new GameError('A partida já terminou.');
    if (seat !== state.next) throw new GameError('Não é a sua vez.');
    if (!move || typeof move.guess !== 'string') throw new GameError('Chute inválido.');
    const hit = move.guess === state.secrets[1 - seat];
    return {
      secrets: state.secrets.slice(),
      // O chute errado é público; o certo vira só "acertou" (não revela o código).
      guesses: [...state.guesses, { seat, hit, guess: hit ? null : move.guess }],
      next: 1 - seat,
      winner: hit ? seat : null,
    };
  },
  outcome(state) {
    if (state.winner !== null) return { winner: state.winner, reason: 'win' };
    if (state.guesses.length >= MAX_GUESSES) return { winner: null, reason: 'draw' };
    return null;
  },
  legalMoves() {
    return [];
  },
  viewFor(state, seat) {
    const v = { next: state.next, guesses: state.guesses.map((g) => ({ ...g })) };
    if (seat === 0 || seat === 1) v.mySecret = state.secrets[seat];
    return v;
  },
  howTo() {
    return ['Cada jogador tem um código secreto.', 'Na sua vez, chute o código do outro.'];
  },
};

const secretMeta = {
  id: 'segredo',
  name: 'Segredo',
  icon: '?',
  description: 'Jogo fictício de teste',
  minPlayers: 1,
  maxPlayers: 10,
  options: [],
};

/** Gerador determinístico (LCG) para os testes. */
function seeded(seed = 42) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

/** ctx falso, sem a central: registra eventos e permite controlar o relógio. */
function fakeCtx({ players = [], random = seeded(), clock = { t: 1000 } } = {}) {
  const ctx = {
    list: players.map((p) => ({ connected: true, ...p })),
    emitted: [],
    updates: 0,
    session: {},
    players: () => ctx.list.map((p) => ({ ...p })),
    update: () => {
      ctx.updates++;
    },
    emit: (event, to) => ctx.emitted.push({ event, to }),
    toast: () => {},
    random,
    now: () => clock.t,
    setTimeout: (fn, ms) => setTimeout(fn, ms),
    clearTimeout: (h) => clearTimeout(h),
  };
  return ctx;
}

const create = createTurnBasedGame(secretRules, secretMeta);

const P = (id) => ({ id, name: `Jogador ${id}` });
const player = (id) => ({ role: 'player', id, name: `Jogador ${id}` });
const HOST = { role: 'host' };

/** Monta uma partida com três jogadores (dois sentados e um espectador). */
function setup(opts = {}) {
  const ctx = fakeCtx({ players: [P('a'), P('b'), P('c')], ...opts });
  const game = create(ctx, {});
  game.onAction(HOST, 'startRound', {});
  const view = game.view(HOST);
  const table = view.tables[0];
  const seatPlayer = table.seats.map((s) => s.playerId);
  const spectator = ['a', 'b', 'c'].find((id) => !seatPlayer.includes(id));
  return { ctx, game, table, seatPlayer, spectator };
}

function secretsOf(game) {
  // Lê o segredo de cada assento pela visão do próprio dono (única forma legítima).
  const t = game.view(HOST).tables[0];
  return t.seats.map((s) => game.view(player(s.playerId)).tables[0].board.mySecret);
}

const contains = (obj, needle) => JSON.stringify(obj).includes(needle);

// ---------- plugin ----------

test('createTurnBasedGame produz um plugin compatível com game-plugin.md', () => {
  assert.equal(typeof create, 'function');
  assert.equal(create.create, create);
  assert.equal(create.meta.id, 'segredo');
  assert.equal(create.meta.name, 'Segredo');
  const ctx = fakeCtx();
  const game = create(ctx, {});
  for (const fn of ['onPlayerJoin', 'onPlayerLeave', 'onAction', 'view']) {
    assert.equal(typeof game[fn], 'function', fn);
  }
});

test('createTurnBasedGame recusa um módulo de regras incompleto', () => {
  const { viewFor, ...noView } = secretRules;
  assert.throws(() => createTurnBasedGame(noView, secretMeta), /viewFor/);
  assert.throws(() => createTurnBasedGame({ ...secretRules, seats: 1 }, secretMeta), /seats/);
});

test('visão comum: modo, fase, rodada, howTo, mesas, placar e fila', () => {
  const { game, table } = setup();
  const v = game.view(HOST);
  assert.equal(v.gameId, 'segredo');
  assert.equal(v.phase, 'playing');
  assert.equal(v.round, 1);
  assert.deepEqual(v.howTo, secretRules.howTo({}));
  assert.equal(v.tables.length, 1);
  assert.equal(table.kind, 'pvp');
  assert.deepEqual(
    table.seats.map((s) => [s.index, s.label, s.cpuLevel]),
    [
      [0, 'A', null],
      [1, 'B', null],
    ]
  );
  assert.equal(table.turn, 0);
  assert.equal(table.outcome, null);
  assert.equal(table.spectators, 1);
  assert.deepEqual(v.queue, []);
  assert.ok(Array.isArray(v.scoreboard));
  assert.equal(v.me, null, 'host não tem "me"');
});

test('me: assento e mesa de quem joga; espectador sem assento', () => {
  const { game, table, seatPlayer, spectator } = setup();
  const me0 = game.view(player(seatPlayer[0])).me;
  assert.deepEqual({ seat: me0.seat, table: me0.table }, { seat: 0, table: table.id });
  const meS = game.view(player(spectator)).me;
  assert.equal(meS.seat, null);
  assert.equal(meS.table, null);
});

// ---------- informação oculta (T012: FR-005, SC-005) ----------

test('visão pública (host e espectador) não contém nenhum segredo', () => {
  const { game, spectator } = setup();
  const [s0, s1] = secretsOf(game);
  assert.match(s0, /^SEGREDO0-/);
  assert.match(s1, /^SEGREDO1-/);
  for (const viewer of [HOST, player(spectator)]) {
    const v = game.view(viewer);
    assert.equal(contains(v, s0), false);
    assert.equal(contains(v, s1), false);
    assert.equal(contains(v, 'SEGREDO'), false);
    assert.deepEqual(v.tables[0].board, secretRules.viewFor(game._debugMatch(v.tables[0].id).state, null));
  }
});

test('cada assento vê só o próprio segredo, nunca o do outro', () => {
  const { game, seatPlayer } = setup();
  const [s0, s1] = secretsOf(game);
  const v0 = game.view(player(seatPlayer[0]));
  const v1 = game.view(player(seatPlayer[1]));
  assert.equal(v0.tables[0].board.mySecret, s0);
  assert.equal(contains(v0, s1), false);
  assert.equal(v1.tables[0].board.mySecret, s1);
  assert.equal(contains(v1, s0), false);
});

test('segredos continuam ocultos depois de jogadas, nos eventos e no fim da partida', () => {
  const { ctx, game, seatPlayer, spectator } = setup();
  const [s0, s1] = secretsOf(game);
  game.onAction(player(seatPlayer[0]), 'move', { table: 't1', move: { guess: 'errado' } });
  game.onAction(player(seatPlayer[1]), 'move', { table: 't1', move: { guess: s0 } }); // acerta
  const host = game.view(HOST);
  assert.deepEqual(host.tables[0].outcome, { winner: 1, reason: 'win', detail: null });
  for (const viewer of [HOST, player(spectator)]) {
    const v = game.view(viewer);
    assert.equal(contains(v, s0) || contains(v, s1), false);
  }
  assert.equal(contains(game.view(player(seatPlayer[1])), s0), false);
  assert.equal(contains(game.view(player(seatPlayer[0])), s1), false);
  assert.equal(contains(ctx.emitted, 'SEGREDO'), false, 'eventos sem segredos');
});

test('pela central: o retrato de cada destinatário respeita a visão por assento', () => {
  const games = { segredo: { meta: create.meta, create } };
  const hub = new Hub({ games, random: seeded(7) });
  const people = ['Ana', 'Bia', 'Caio'].map((n) => hub.join(n));
  for (const p of people) hub.attachPlayer(p.pid, { send() {}, close() {}, destroy() {} });
  hub.startGame('segredo', {});
  hub.action({ role: 'host' }, 'game', 'startRound', {});
  const hostSnap = hub.snapshotFor({ role: 'host' });
  const table = hostSnap.game.view.tables[0];
  const bySeat = table.seats.map((s) => people.find((p) => p.id === s.playerId));
  const watcher = people.find((p) => !bySeat.includes(p));
  const secrets = bySeat.map((p) => hub.snapshotFor(p).game.view.tables[0].board.mySecret);
  assert.ok(secrets.every((s) => /^SEGREDO/.test(s)));
  assert.equal(contains(hostSnap, 'SEGREDO'), false);
  assert.equal(contains(hub.snapshotFor(watcher), 'SEGREDO'), false);
  assert.equal(contains(hub.snapshotFor(bySeat[0]), secrets[1]), false);
  assert.equal(contains(hub.snapshotFor(bySeat[1]), secrets[0]), false);
  hub.endGame();
});

// ---------- núcleo (T011): ações, eventos e relógio ----------

test('move: aplica a jogada, passa a vez e emite "moved"', () => {
  const { ctx, game, seatPlayer } = setup();
  const before = ctx.updates;
  game.onAction(player(seatPlayer[0]), 'move', { table: 't1', move: { guess: 'x' } });
  const t = game.view(HOST).tables[0];
  assert.equal(t.turn, 1);
  assert.equal(t.board.guesses.length, 1);
  assert.deepEqual(ctx.emitted.at(-1).event, { kind: 'moved', table: 't1', seat: 0 });
  assert.ok(ctx.updates > before);
});

test('move recusado: fora da vez, espectador, host, mesa inexistente, jogada ilegal', () => {
  const { game, seatPlayer, spectator } = setup();
  const err = (fn, re) => assert.throws(fn, (e) => e instanceof GameError && re.test(e.message));
  err(() => game.onAction(player(seatPlayer[1]), 'move', { table: 't1', move: { guess: 'x' } }), /vez/);
  err(() => game.onAction(player(spectator), 'move', { table: 't1', move: { guess: 'x' } }), /não está jogando/);
  err(() => game.onAction(HOST, 'move', { table: 't1', move: { guess: 'x' } }), /jogadores/);
  err(() => game.onAction(player(seatPlayer[0]), 'move', { table: 'nada', move: { guess: 'x' } }), /Mesa/);
  err(() => game.onAction(player(seatPlayer[0]), 'move', { table: 't1', move: {} }), /Chute inválido/);
  err(() => game.onAction(player(seatPlayer[0]), 'voar', {}), /Ação desconhecida/);
  // Nada mudou.
  assert.equal(game.view(HOST).tables[0].turn, 0);
});

test('fim por regra: "finished" com o resultado e jogada depois do fim recusada', () => {
  const { ctx, game, seatPlayer } = setup();
  for (let i = 0; i < MAX_GUESSES; i++) {
    game.onAction(player(seatPlayer[i % 2]), 'move', { table: 't1', move: { guess: `n${i}` } });
  }
  const t = game.view(HOST).tables[0];
  assert.deepEqual(t.outcome, { winner: null, reason: 'draw', detail: null });
  assert.equal(t.turn, null);
  assert.deepEqual(ctx.emitted.at(-1).event, {
    kind: 'finished',
    table: 't1',
    outcome: { winner: null, reason: 'draw', detail: null },
  });
  assert.throws(
    () => game.onAction(player(seatPlayer[0]), 'move', { table: 't1', move: { guess: 'x' } }),
    /terminou/
  );
  assert.equal(game.view(HOST).phase, 'between');
});

test('resign: o outro assento vence; espectador e partida terminada não podem desistir', () => {
  const { ctx, game, seatPlayer, spectator } = setup();
  assert.throws(() => game.onAction(player(spectator), 'resign', { table: 't1' }), /não está jogando/);
  game.onAction(player(seatPlayer[1]), 'resign', { table: 't1' });
  const t = game.view(HOST).tables[0];
  assert.deepEqual(t.outcome, { winner: 0, reason: 'resign', detail: null });
  assert.equal(ctx.emitted.at(-1).event.kind, 'finished');
  assert.throws(() => game.onAction(player(seatPlayer[0]), 'resign', { table: 't1' }), /terminou/);
});

test('startedAt/endedAt e histórico usam ctx.now', () => {
  const clock = { t: 5000 };
  const { game, seatPlayer } = setup({ clock });
  const id = 't1';
  assert.equal(game._debugMatch(id).startedAt, 5000);
  assert.equal(game._debugMatch(id).endedAt, null);
  clock.t = 7000;
  game.onAction(player(seatPlayer[0]), 'move', { table: id, move: { guess: 'x' } });
  assert.deepEqual(game._debugMatch(id).history, [{ seat: 0, move: { guess: 'x' }, at: 7000 }]);
  clock.t = 9000;
  game.onAction(player(seatPlayer[0]), 'resign', { table: id });
  assert.equal(game._debugMatch(id).endedAt, 9000);
});

test('com um jogador só a rodada não começa; com dois conectados, começa', () => {
  const ctx = fakeCtx({ players: [P('a')] });
  const game = create(ctx, {});
  let v = game.view(HOST);
  assert.equal(v.phase, 'lobby');
  assert.deepEqual(v.tables, []);
  assert.throws(() => game.onAction(HOST, 'startRound', {}), /São necessários 2 jogadores/);
  assert.throws(() => game.onAction(player('a'), 'move', { table: 't1', move: { guess: 'x' } }), /Mesa não encontrada/);
  ctx.list.push({ ...P('b'), connected: false });
  game.onPlayerJoin({ ...P('b'), connected: false });
  assert.throws(() => game.onAction(HOST, 'startRound', {}), /São necessários 2 jogadores/);
  ctx.list[1].connected = true;
  game.onPlayerStatus({ ...P('b'), connected: true });
  game.onAction(HOST, 'startRound', {});
  v = game.view(HOST);
  assert.equal(v.phase, 'playing');
  assert.deepEqual(v.tables[0].seats.map((s) => s.playerId).sort(), ['a', 'b']);
  assert.equal(v.tables[0].seats.every((s) => s.connected), true);
});

test('saída de quem está sentado numa partida em andamento: o outro vence por abandono', () => {
  const { ctx, game, seatPlayer } = setup();
  ctx.list = ctx.list.filter((p) => p.id !== seatPlayer[0]);
  game.onPlayerLeave(P(seatPlayer[0]));
  const t = game.view(HOST).tables[0];
  assert.deepEqual(t.outcome, { winner: 1, reason: 'abandono', detail: null });
  assert.equal(t.seats[0].name, `Jogador ${seatPlayer[0]}`, 'nome do assento continua visível');
});

test('dispose encerra a partida em andamento como aborted', () => {
  const { game } = setup();
  game.dispose();
  assert.deepEqual(game._debugMatch('t1').outcome, { winner: null, reason: 'aborted', detail: null });
});

// ---------- funções internas exportadas (pontos de extensão para tables.js/scoreboard.js) ----------

test('createMatch/playMove/finishMatch: estado novo a cada jogada e resultado normalizado', () => {
  let t = 100;
  const now = () => t;
  const m = createMatch(secretRules, {}, seeded(1), now);
  assert.equal(m.turn, 0);
  assert.equal(m.startedAt, 100);
  const s0 = m.state;
  t = 200;
  playMove(secretRules, m, 0, { guess: 'x' }, now);
  assert.notEqual(m.state, s0);
  assert.equal(s0.guesses.length, 0, 'estado anterior intacto');
  assert.equal(m.turn, 1);
  assert.throws(() => playMove(secretRules, m, 0, { guess: 'x' }, now), /vez/);
  finishMatch(m, { winner: 1, reason: 'claimed' }, now);
  assert.deepEqual(m.outcome, { winner: 1, reason: 'claimed', detail: null });
  assert.equal(m.turn, null);
  assert.equal(m.endedAt, 200);
  // Terminar de novo não muda nada.
  finishMatch(m, { winner: 0, reason: 'resign' }, now);
  assert.equal(m.outcome.reason, 'claimed');
});

test('createTable/seatOf', () => {
  const table = createTable(secretRules, 't9', 'pvp');
  assert.deepEqual(
    table.seats.map((s) => ({ ...s })),
    [
      { index: 0, label: 'A', playerId: null, cpuLevel: null, name: null },
      { index: 1, label: 'B', playerId: null, cpuLevel: null, name: null },
    ]
  );
  table.seats[1].playerId = 'z';
  assert.equal(seatOf(table, 'z'), 1);
  assert.equal(seatOf(table, 'y'), null);
});
