// Computador do Jogo da Velha (feature 003, T030): séries com semente fixa (research.md
// Decisão 5; FR-010c; SC-007). Médio e difícil nunca perdem (exaustivo), médio × fácil vence
// ≥ 70% das decididas, difícil × médio só empata, todas as jogadas são legais e rápidas.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rules, LINES } from '../public/core/games/velha.js';
import { seeded } from './match-fixtures.js';

const N = 200;
const key = (state) => state.cells.map((c) => (c === null ? '.' : c)).join('') + state.next;

function deepFreeze(o) {
  if (o && typeof o === 'object') {
    Object.freeze(o);
    for (const v of Object.values(o)) deepFreeze(v);
  }
  return o;
}

/** Joga uma partida entre dois níveis (`levels[i]` no assento i); confere legalidade e tempo. */
function playGame(levels, random, stats) {
  let state = rules.init({}, random);
  while (!rules.outcome(state)) {
    const seat = rules.turn(state);
    const legal = rules.legalMoves(state, seat).map((m) => m.cell);
    const t0 = performance.now();
    const move = rules.ai.choose(deepFreeze(state), seat, levels[seat], random);
    stats.maxMs = Math.max(stats.maxMs, performance.now() - t0);
    stats.moves++;
    assert.ok(move && legal.includes(move.cell), `jogada ilegal ${JSON.stringify(move)} em ${key(state)}`);
    state = rules.applyMove(state, seat, move);
  }
  return rules.outcome(state);
}

/**
 * Série de N partidas com semente fixa; os níveis trocam de assento a cada partida (cada um
 * começa metade das vezes). Devolve vitórias por nível, empates e estatísticas.
 */
function series(a, b, seed) {
  const random = seeded(seed);
  const stats = { maxMs: 0, moves: 0 };
  const wins = { [a]: 0, [b]: 0 };
  let draws = 0;
  for (let i = 0; i < N; i++) {
    const levels = i % 2 === 0 ? [a, b] : [b, a];
    const out = playGame(levels, random, stats);
    if (out.winner === null) draws++;
    else wins[levels[out.winner]]++;
  }
  return { wins, draws, decided: N - draws, stats };
}

test('ai: expõe os três níveis do contrato', () => {
  assert.deepEqual(rules.ai.levels, ['facil', 'medio', 'dificil']);
  assert.equal(typeof rules.ai.choose, 'function');
});

/**
 * Exaustivo: o computador (nível `level`, assento `aiSeat`) contra TODAS as linhas do
 * adversário. Nas vezes do computador, explora toda jogada que ele poderia escolher (sorteios
 * constantes cobrem cada índice possível entre ≤ 9 opções).
 */
function neverLoses(level, aiSeat) {
  const randoms = Array.from({ length: 9 }, (_, j) => () => j / 9);
  const seen = new Set();
  let positions = 0;
  const stack = [rules.init({}, Math.random)];
  while (stack.length) {
    const state = stack.pop();
    const k = key(state);
    if (seen.has(k)) continue;
    seen.add(k);
    positions++;
    const out = rules.outcome(state);
    if (out) {
      assert.notEqual(out.winner, 1 - aiSeat, `${level} (assento ${aiSeat}) perdeu em ${k}`);
      continue;
    }
    const seat = rules.turn(state);
    if (seat === aiSeat) {
      const options = new Set(randoms.map((r) => rules.ai.choose(state, seat, level, r).cell));
      for (const cell of options) stack.push(rules.applyMove(state, seat, { cell }));
    } else {
      for (const m of rules.legalMoves(state, seat)) stack.push(rules.applyMove(state, seat, m));
    }
  }
  return positions;
}

for (const level of ['medio', 'dificil']) {
  for (const aiSeat of [0, 1]) {
    test(`ai: ${level} nunca perde jogando de ${aiSeat === 0 ? 'X' : 'O'} (exaustivo)`, () => {
      const positions = neverLoses(level, aiSeat);
      assert.ok(positions > 100, `explorou ${positions} posições`);
    });
  }
}

test(`ai: médio × fácil — médio vence ≥ 70% das decididas (N = ${N}, semente fixa)`, () => {
  const r = series('medio', 'facil', 2024);
  assert.equal(r.wins.facil, 0, 'médio nunca perde');
  assert.ok(r.decided > 0, 'há partidas decididas');
  assert.ok(r.wins.medio / r.decided >= 0.7, `médio venceu ${r.wins.medio}/${r.decided}`);
});

test(`ai: difícil × médio — só empates (N = ${N}); critério de 70% atendido com 0 decididas`, () => {
  const r = series('dificil', 'medio', 7);
  assert.equal(r.draws, N, `empates: ${r.draws}`);
  // FR-010c pede que o difícil vença ≥ 70% das partidas DECIDIDAS. Como médio e difícil nunca
  // perdem, não há partida decidida (0 de 0): o critério é considerado atendido (research.md
  // Decisão 5) e fica registrado aqui.
  assert.equal(r.decided, 0);
});

test(`ai: difícil × fácil — difícil nunca perde e vence ≥ 70% das decididas (N = ${N})`, () => {
  const r = series('dificil', 'facil', 99);
  assert.equal(r.wins.facil, 0);
  assert.ok(r.decided > 0 && r.wins.dificil / r.decided >= 0.7);
});

test('ai: fácil × fácil termina com jogadas legais e o fácil é derrotável', () => {
  const r = series('facil', 'facil', 3);
  assert.ok(r.decided > 0, 'fácil contra fácil tem vencedores');
});

test('ai: cada escolha leva bem menos que 2 s (o atraso natural máximo é 900 ms)', () => {
  const stats = { maxMs: 0, moves: 0 };
  const random = seeded(11);
  for (const lv of [['dificil', 'dificil'], ['medio', 'dificil'], ['facil', 'medio']]) {
    for (let i = 0; i < 20; i++) playGame(lv, random, stats);
  }
  assert.ok(stats.moves > 0);
  assert.ok(stats.maxMs < 2000 - 900, `maior tempo de escolha: ${stats.maxMs.toFixed(1)} ms`);
});

test('ai: não muda o estado recebido e decide só pelo que o assento enxerga (viewFor)', () => {
  const state = deepFreeze(rules.applyMove(rules.init({}, Math.random), 0, { cell: 4 }));
  for (const level of rules.ai.levels) {
    const viaState = rules.ai.choose(state, 1, level, seeded(5));
    const viaView = rules.ai.choose(rules.viewFor(state, 1), 1, level, seeded(5));
    assert.deepEqual(viaState, viaView, level);
  }
});

test('ai: difícil e médio completam a vitória imediata ou bloqueiam a do adversário', () => {
  // X: 0,1 ; O: 4,5 ; vez do O (assento 1): O vence em 3.
  const win = { cells: [0, 0, null, null, 1, 1, 0, null, null], next: 1, winLine: null };
  for (let i = 0; i < 20; i++) {
    assert.deepEqual(rules.ai.choose(win, 1, 'dificil', seeded(i)), { cell: 3 });
  }
  // X: 0,1 ; O: 4 ; vez do O: precisa bloquear em 2.
  const block = { cells: [0, 0, null, null, 1, null, null, null, null], next: 1, winLine: null };
  for (let i = 0; i < 20; i++) {
    assert.deepEqual(rules.ai.choose(block, 1, 'dificil', seeded(i)), { cell: 2 });
    assert.deepEqual(rules.ai.choose(block, 1, 'medio', seeded(i)), { cell: 2 });
  }
});

test('ai: fácil completa a vitória imediata em ~50% das vezes e não bloqueia de propósito', () => {
  // O (assento 1) pode vencer em 3 (linha 3-4-5); X ameaça 2 (linha 0-1-2).
  const win = { cells: [0, 0, null, null, 1, 1, 0, null, null], next: 1, winLine: null };
  const random = seeded(77);
  const trials = 1000;
  let took = 0;
  for (let i = 0; i < trials; i++) if (rules.ai.choose(win, 1, 'facil', random).cell === 3) took++;
  assert.ok(took / trials > 0.4 && took / trials < 0.6, `completou ${took}/${trials}`);

  // Sem vitória própria e com ameaça do X em 2: o fácil escolhe ao acaso (bloqueia ~1/6).
  const block = { cells: [0, 0, null, null, 1, null, null, null, null], next: 1, winLine: null };
  let blocked = 0;
  for (let i = 0; i < trials; i++) if (rules.ai.choose(block, 1, 'facil', random).cell === 2) blocked++;
  assert.ok(blocked / trials < 0.3, `bloqueou ${blocked}/${trials}`);
  assert.ok(blocked > 0, 'às vezes bloqueia por acaso');
});

test('ai: LINES continua com as 8 linhas (base das heurísticas)', () => {
  assert.equal(LINES.length, 8);
});
