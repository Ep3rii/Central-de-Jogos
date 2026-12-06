// Utilitários compartilhados pelos testes da base de partidas (feature 003, T013–T016).
// Não é um arquivo de teste (o `node --test` só roda `*.test.js`).
import { GameError } from '../public/core/errors.js';
import { createTurnBasedGame } from '../public/core/match/turn-game.js';

/**
 * Jogo fictício "Rápido": controlado pelo teste. Jogadas: {type:'pass'} passa a vez,
 * {type:'win'} vence, {type:'draw'} empata. Sem informação oculta.
 */
export const quickRules = {
  id: 'rapido',
  seats: 2,
  seatLabels: ['X', 'O'],
  init() {
    return { next: 0, moves: 0, result: null };
  },
  turn(state) {
    return state.result ? null : state.next;
  },
  applyMove(state, seat, move) {
    if (state.result) throw new GameError('A partida já terminou.');
    if (seat !== state.next) throw new GameError('Não é a sua vez.');
    const type = move && move.type;
    if (!['pass', 'win', 'draw'].includes(type)) throw new GameError('Jogada inválida.');
    let result = null;
    if (type === 'win') result = { winner: seat, reason: 'win' };
    if (type === 'draw') result = { winner: null, reason: 'draw' };
    return { next: 1 - seat, moves: state.moves + 1, result };
  },
  outcome(state) {
    return state.result;
  },
  legalMoves(state) {
    return state.result ? [] : [{ type: 'pass' }, { type: 'win' }, { type: 'draw' }];
  },
  viewFor(state) {
    return { next: state.next, moves: state.moves };
  },
  howTo() {
    return ['Jogo de teste.'];
  },
};

export const quickMeta = {
  id: 'rapido',
  name: 'Rápido',
  icon: '?',
  description: 'Jogo fictício de teste',
  minPlayers: 1,
  maxPlayers: 50,
  options: [],
};

export const createQuick = createTurnBasedGame(quickRules, quickMeta);

/** Gerador determinístico (LCG). */
export function seeded(seed = 42) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

/**
 * ctx falso, sem a central: relógio e timers manuais (`advance(ms)`), eventos registrados e
 * `session` compartilhável (para simular a sala preservando o placar).
 */
export function fakeCtx({ players = [], random = seeded(), clock = { t: 1000 }, session = {} } = {}) {
  let seq = 0;
  const ctx = {
    list: players.map((p) => ({ connected: true, ...p })),
    emitted: [],
    updates: 0,
    clock,
    session,
    timers: new Map(),
    players: () => ctx.list.map((p) => ({ ...p })),
    update: () => {
      ctx.updates++;
    },
    emit: (event, to) => ctx.emitted.push({ event, to }),
    toast: () => {},
    random,
    now: () => clock.t,
    setTimeout: (fn, ms) => {
      const h = ++seq;
      ctx.timers.set(h, { at: clock.t + ms, fn });
      return h;
    },
    clearTimeout: (h) => {
      ctx.timers.delete(h);
    },
    /** Avança o relógio e dispara, em ordem, os timers vencidos. */
    advance(ms) {
      const target = clock.t + ms;
      for (;;) {
        let next = null;
        for (const [h, t] of ctx.timers) if (t.at <= target && (!next || t.at < next[1].at)) next = [h, t];
        if (!next) break;
        ctx.timers.delete(next[0]);
        clock.t = next[1].at;
        next[1].fn();
      }
      clock.t = target;
    },
    events: (kind) => ctx.emitted.map((e) => e.event).filter((e) => e.kind === kind),
  };
  return ctx;
}

export const P = (id) => ({ id, name: `Jogador ${id}` });
export const player = (id) => ({ role: 'player', id, name: `Jogador ${id}` });
export const HOST = { role: 'host' };

/** Monta o jogo com os jogadores `ids` (todos conectados). */
export function setupGame(ids = ['a', 'b'], { create = createQuick, options = {}, ...ctxOpts } = {}) {
  const ctx = fakeCtx({ players: ids.map(P), ...ctxOpts });
  const game = create(ctx, options);
  return { ctx, game };
}

/** Entrada de um jogador na sala (como a central faz). */
export function joinPlayer(ctx, game, id, { connected = true } = {}) {
  const p = { ...P(id), connected };
  ctx.list.push(p);
  game.onPlayerJoin({ ...p });
}

/** Saída de um jogador (a central remove da lista antes de avisar o jogo). */
export function leavePlayer(ctx, game, id) {
  const p = ctx.list.find((x) => x.id === id);
  ctx.list = ctx.list.filter((x) => x.id !== id);
  game.onPlayerLeave({ ...(p || P(id)), connected: false });
}

/** Muda a conexão de um jogador e avisa o jogo (onPlayerStatus). */
export function setConnected(ctx, game, id, connected) {
  const p = ctx.list.find((x) => x.id === id);
  p.connected = connected;
  game.onPlayerStatus({ ...p });
}

export const host = (game, type, payload = {}) => game.onAction(HOST, type, payload);
export const act = (game, id, type, payload = {}) => game.onAction(player(id), type, payload);

/** Mesas (visão do host) e atalhos. */
export const tablesOf = (game) => game.view(HOST).tables;
export const tableOf = (game, id) => game.view(HOST).tables.find((t) => t.id === id);
export const seatIds = (table) => table.seats.map((s) => s.playerId);
export const myTable = (game, id) => game.view(player(id)).me;

/** Quem está na vez joga `type` na mesa. */
export function playTurn(game, tableId, type = 'pass') {
  const t = tableOf(game, tableId);
  const who = t.seats[t.turn].playerId;
  act(game, who, 'move', { table: tableId, move: { type } });
  return who;
}

/** Termina a mesa: o jogador `winnerId` vence (passando a vez se preciso), ou empate se null. */
export function finishTable(game, tableId, winnerId = undefined) {
  let t = tableOf(game, tableId);
  if (winnerId === null) {
    playTurn(game, tableId, 'draw');
    return;
  }
  const target = winnerId === undefined ? t.seats[t.turn].playerId : winnerId;
  if (t.seats[t.turn].playerId !== target) playTurn(game, tableId, 'pass');
  t = tableOf(game, tableId);
  act(game, target, 'move', { table: tableId, move: { type: 'win' } });
}

/** Linha do placar do jogador (visão do host). */
export const scoreOf = (game, id) => game.view(HOST).scoreboard.find((r) => r.id === id) || null;

/** Confere que `fn` lança GameError cuja mensagem casa com `re` (e status, se informado). */
export function throwsGame(assert, fn, re, status) {
  assert.throws(fn, (e) => {
    if (!(e instanceof GameError)) return false;
    if (re && !re.test(e.message)) return false;
    if (status !== undefined && e.status !== status) return false;
    return true;
  });
}
