/**
 * Jogo da Velha (feature 003, etapa 1): módulo de regras de jogo de turnos
 * (specs/003-jogos-classicos/contracts/turn-rules.md) transformado em plugin pela base de
 * partidas (`public/core/match/turn-game.js`).
 *
 * Estado (data-model.md › Regras do Jogo da Velha): `cells` (9 casas, linha a linha, com o
 * índice do assento que marcou ou null), `next` (assento da vez; o assento 0, X, sempre começa)
 * e `winLine` (linha vencedora ou null). Sem informação oculta. Computador em três níveis
 * (`ai.choose`, T032).
 */
import { GameError } from '../errors.js';
import { createTurnBasedGame } from '../match/turn-game.js';

/** As 8 linhas vencedoras: 3 horizontais, 3 verticais e 2 diagonais. */
export const LINES = Object.freeze([
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
]);

function findWinLine(cells) {
  for (const line of LINES) {
    const [a, b, c] = line;
    if (cells[a] !== null && cells[a] === cells[b] && cells[a] === cells[c]) return line.slice();
  }
  return null;
}

function outcome(state) {
  if (state.winLine) {
    return { winner: state.cells[state.winLine[0]], reason: 'win', detail: { winLine: state.winLine.slice() } };
  }
  if (state.cells.every((c) => c !== null)) return { winner: null, reason: 'draw', detail: null };
  return null;
}

// ---------- computador (T032; research.md Decisão 5; FR-010c) ----------

/** Cache do minimax: posição (`cells` + vez) → valor para quem joga. Posições são poucas (< 6 mil). */
const valueCache = new Map();

const posKey = (cells, next) => {
  let k = '';
  for (const c of cells) k += c === null ? '.' : c;
  return k + next;
};

/**
 * Valor minimax da posição para quem está na vez (`next`): > 0 vence, 0 empata, < 0 perde com
 * jogo perfeito dos dois. Vitórias mais rápidas valem mais (10 − casas ocupadas).
 */
function minimax(cells, next) {
  const key = posKey(cells, next);
  const cached = valueCache.get(key);
  if (cached !== undefined) return cached;
  let best = -Infinity;
  let empty = 0;
  for (let i = 0; i < 9; i++) {
    if (cells[i] !== null) continue;
    empty++;
    best = Math.max(best, valueAfter(cells, next, i));
  }
  if (empty === 0) best = 0;
  valueCache.set(key, best);
  return best;
}

/** Valor, para `seat`, de marcar a casa `cell` (do ponto de vista de quem acabou de jogar). */
function valueAfter(cells, seat, cell) {
  const after = cells.slice();
  after[cell] = seat;
  if (findWinLine(after)) return 10 - after.filter((c) => c !== null).length + 1;
  if (after.every((c) => c !== null)) return 0;
  return -minimax(after, 1 - seat);
}

/** Sorteia um item com um único `random()` (determinístico nos testes). */
const pick = (list, random) => list[Math.min(list.length - 1, Math.floor(random() * list.length))];

/** Casas que dão vitória imediata a `seat`. */
function winningCells(cells, seat, free) {
  return free.filter((i) => {
    const after = cells.slice();
    after[i] = seat;
    return Boolean(findWinLine(after));
  });
}

/**
 * Escolhe a jogada do computador. Decide só pelo que `viewFor(state, seat)` mostra a um humano
 * no assento (aqui, o tabuleiro inteiro). Não muda o estado recebido.
 * - difícil: minimax completo (nunca perde; entre as melhores, sorteia);
 * - médio: sorteia entre as jogadas que não perdem (nunca perde, nem sempre vence pelo caminho
 *   mais curto);
 * - fácil: ao acaso; completa uma vitória imediata em 50% das vezes; nunca bloqueia de propósito.
 */
function choose(state, seat, level, random) {
  const view = rules.viewFor(state, seat);
  const cells = view.cells;
  const free = [];
  cells.forEach((c, i) => {
    if (c === null) free.push(i);
  });
  if (!free.length || findWinLine(cells)) return null;
  if (level === 'facil') {
    const wins = winningCells(cells, seat, free);
    if (wins.length && random() < 0.5) return { cell: pick(wins, random) };
    const others = free.filter((i) => !wins.includes(i));
    return { cell: pick(others.length ? others : free, random) };
  }
  const scored = free.map((cell) => ({ cell, value: valueAfter(cells, seat, cell) }));
  let options;
  if (level === 'medio') {
    options = scored.filter((m) => m.value >= 0);
  } else {
    const best = Math.max(...scored.map((m) => m.value));
    options = scored.filter((m) => m.value === best);
  }
  if (!options.length) options = scored;
  return { cell: pick(options, random).cell };
}

export const rules = {
  id: 'velha',
  seats: 2,
  seatLabels: ['X', 'O'],

  init() {
    return { cells: new Array(9).fill(null), next: 0, winLine: null };
  },

  turn(state) {
    return outcome(state) ? null : state.next;
  },

  applyMove(state, seat, move) {
    if (outcome(state)) throw new GameError('A partida já terminou.');
    if (seat !== state.next) throw new GameError('Não é a sua vez.');
    const cell = move && typeof move === 'object' ? move.cell : undefined;
    if (!Number.isInteger(cell) || cell < 0 || cell > 8) throw new GameError('Escolha uma casa do tabuleiro.');
    if (state.cells[cell] !== null) throw new GameError('Essa casa já está ocupada.');
    const cells = state.cells.slice();
    cells[cell] = seat;
    return { cells, next: 1 - seat, winLine: findWinLine(cells) };
  },

  outcome,

  legalMoves(state, seat) {
    if (outcome(state) || seat !== state.next) return [];
    const moves = [];
    state.cells.forEach((c, i) => {
      if (c === null) moves.push({ cell: i });
    });
    return moves;
  },

  /** Sem informação oculta: todos veem o mesmo (cópia, para ninguém mexer no estado). */
  viewFor(state) {
    return { cells: state.cells.slice(), next: state.next, winLine: state.winLine ? state.winLine.slice() : null };
  },

  howTo() {
    return [
      'Dois jogadores se revezam marcando uma casa do tabuleiro 3×3: um com X, o outro com O.',
      'O X sempre começa. Na revanche, os jogadores trocam de marca, então quem começa inverte.',
      'Vence quem completar primeiro uma linha de três: na horizontal, na vertical ou na diagonal.',
      'Se as nove casas forem preenchidas sem ninguém completar uma linha, dá velha (empate).',
    ];
  },

  /** Adversário computador (contracts/turn-rules.md › ai). */
  ai: {
    levels: ['facil', 'medio', 'dificil'],
    choose,
  },
};

export const meta = {
  id: 'velha',
  name: 'Jogo da Velha',
  icon: '❌',
  description: 'O clássico 3×3: complete uma linha de X ou de O antes do adversário. Mesas simultâneas, escolha do host ou quem ganha fica.',
  minPlayers: 1,
  maxPlayers: 200,
  playersLabel: 'Em duplas por mesa ou contra o computador',
  shortDescription: 'O clássico 3×3, com várias mesas ao mesmo tempo.',
  color: 'orange',
  options: [],
};

export const create = createTurnBasedGame(rules, meta);
