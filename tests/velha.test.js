// Jogo da Velha — regras (specs/003-jogos-classicos/contracts/turn-rules.md; data-model.md ›
// Regras do Jogo da Velha). T010: regras; T026: "Como jogar" (FR-010) e visão sem informação oculta.
import test from 'node:test';
import assert from 'node:assert/strict';
import { rules, LINES } from '../public/core/games/velha.js';
import { GameError } from '../public/core/errors.js';

/** Aplica uma sequência de casas, alternando os assentos a partir do X (assento 0). */
function play(cells) {
  let state = rules.init({});
  for (const cell of cells) state = rules.applyMove(state, rules.turn(state), { cell });
  return state;
}

test('howTo: tópicos curtos em pt-BR, não vazios', () => {
  const topics = rules.howTo({});
  assert.ok(Array.isArray(topics), 'howTo devolve uma lista');
  assert.ok(topics.length >= 2, 'pelo menos dois tópicos');
  for (const t of topics) {
    assert.equal(typeof t, 'string');
    assert.ok(t.trim().length > 0, 'tópico não vazio');
    assert.ok(t.length <= 200, `tópico curto: "${t}"`);
  }
  const all = topics.join(' ');
  // Conteúdo em pt-BR cobrindo o essencial: tabuleiro, quem começa, como vence e o empate ("velha").
  assert.match(all, /3×3|3x3/);
  assert.match(all, /começa/);
  assert.match(all, /linha/);
  assert.match(all, /velha/i);
  assert.match(all, /empate/i);
});

test('howTo: aceita opções vazias ou ausentes e não muda entre chamadas', () => {
  assert.deepEqual(rules.howTo(), rules.howTo({}));
  const a = rules.howTo({});
  a.push('mexido');
  assert.ok(!rules.howTo({}).includes('mexido'), 'cada chamada devolve uma lista nova');
});

test('viewFor(state, null) é igual ao estado público (sem informação oculta)', () => {
  const states = [rules.init({}), play([4]), play([0, 3, 1, 4]), play([0, 3, 1, 4, 2]), play([0, 1, 2, 4, 3, 5, 7, 6, 8])];
  for (const state of states) {
    const spectator = rules.viewFor(state, null);
    assert.deepEqual(spectator, state, 'espectador vê o estado inteiro');
    assert.deepEqual(rules.viewFor(state, 0), spectator, 'X vê o mesmo que o espectador');
    assert.deepEqual(rules.viewFor(state, 1), spectator, 'O vê o mesmo que o espectador');
  }
  const won = play([0, 3, 1, 4, 2]);
  assert.deepEqual(rules.viewFor(won, null).winLine, [0, 1, 2]);
});

test('viewFor devolve cópia: mexer na visão não altera o estado', () => {
  const state = play([0, 3, 1, 4, 2]);
  const snapshot = JSON.parse(JSON.stringify(state));
  const v = rules.viewFor(state, null);
  v.cells[8] = 1;
  v.winLine.push(9);
  v.next = 7;
  assert.deepEqual(state, snapshot);
});

// ---------- regras (T010; contracts/turn-rules.md; data-model.md › Regras do Jogo da Velha) ----------

/** Confere que `fn` lança GameError com a mensagem exata (pt-BR). */
function refuses(fn, message) {
  assert.throws(fn, (e) => e instanceof GameError && e.message === message);
}

/** Sequência de jogadas X/O que completa a linha `line` com o X (assento 0) e nenhuma outra antes. */
function xWinsOn(line) {
  const rest = [0, 1, 2, 3, 4, 5, 6, 7, 8].filter((c) => !line.includes(c));
  // O joga em casas fora da linha que não formem linha para o O (duas casas nunca formam).
  return [line[0], rest[0], line[1], rest[1], line[2]];
}

test('init: tabuleiro vazio de 9 casas, o assento 0 (X) começa, sem linha vencedora', () => {
  const s = rules.init({});
  assert.deepEqual(s, { cells: [null, null, null, null, null, null, null, null, null], next: 0, winLine: null });
  assert.equal(rules.turn(s), 0);
  assert.equal(rules.outcome(s), null);
  assert.deepEqual(rules.seatLabels, ['X', 'O']);
  assert.equal(rules.seats, 2);
  const first = rules.applyMove(s, 0, { cell: 4 });
  assert.equal(first.cells[4], 0, 'a casa recebe o assento 0 (X)');
  assert.equal(first.next, 1);
  assert.equal(rules.turn(first), 1);
});

test('vitória em cada uma das 8 linhas (3 horizontais, 3 verticais, 2 diagonais) com winLine', () => {
  const lines = [
    [0, 1, 2],
    [3, 4, 5],
    [6, 7, 8],
    [0, 3, 6],
    [1, 4, 7],
    [2, 5, 8],
    [0, 4, 8],
    [2, 4, 6],
  ];
  assert.deepEqual(LINES.map((l) => l.slice()), lines);
  for (const line of lines) {
    const s = play(xWinsOn(line));
    assert.deepEqual(s.winLine, line, `linha ${line}`);
    assert.equal(rules.turn(s), null, 'ninguém mais joga');
    assert.deepEqual(rules.outcome(s), { winner: 0, reason: 'win', detail: { winLine: line } });
    assert.deepEqual(rules.legalMoves(s, 0), []);
    assert.deepEqual(rules.legalMoves(s, 1), []);
  }
  // O (assento 1) também vence: X joga 0, 1, 8; O completa a linha do meio (3, 4, 5).
  const o = play([0, 3, 1, 4, 8, 5]);
  assert.deepEqual(o.winLine, [3, 4, 5]);
  assert.deepEqual(rules.outcome(o), { winner: 1, reason: 'win', detail: { winLine: [3, 4, 5] } });
});

test('velha: nove casas preenchidas sem linha é empate (draw)', () => {
  // X O X / X O O / O X X
  const s = play([0, 1, 2, 4, 3, 5, 7, 6, 8]);
  assert.equal(s.winLine, null);
  assert.ok(s.cells.every((c) => c !== null));
  assert.equal(rules.turn(s), null);
  assert.deepEqual(rules.outcome(s), { winner: null, reason: 'draw', detail: null });
  assert.deepEqual(rules.legalMoves(s, s.next), []);
});

test('vitória na última casa conta como vitória, não como velha', () => {
  // X O X / O O X / O X X: o X completa 2-5-8 na nona jogada.
  const s = play([0, 1, 2, 4, 5, 3, 7, 6, 8]);
  assert.ok(s.cells.every((c) => c !== null));
  assert.deepEqual(s.winLine, [2, 5, 8]);
  assert.equal(rules.outcome(s).reason, 'win');
  assert.equal(rules.outcome(s).winner, 0);
});

test('jogada fora da vez é recusada', () => {
  const s = rules.init({});
  refuses(() => rules.applyMove(s, 1, { cell: 0 }), 'Não é a sua vez.');
  const after = rules.applyMove(s, 0, { cell: 0 });
  refuses(() => rules.applyMove(after, 0, { cell: 1 }), 'Não é a sua vez.');
});

test('casa ocupada é recusada', () => {
  const s = play([4]);
  refuses(() => rules.applyMove(s, 1, { cell: 4 }), 'Essa casa já está ocupada.');
  const s2 = play([4, 0]);
  refuses(() => rules.applyMove(s2, 0, { cell: 0 }), 'Essa casa já está ocupada.');
});

test('casa fora do tabuleiro, não inteira ou ausente é recusada', () => {
  const s = rules.init({});
  const bad = [
    { cell: -1 },
    { cell: 9 },
    { cell: 100 },
    { cell: 1.5 },
    { cell: '3' },
    { cell: NaN },
    { cell: null },
    {},
    null,
    undefined,
    4,
  ];
  for (const move of bad) refuses(() => rules.applyMove(s, 0, move), 'Escolha uma casa do tabuleiro.');
});

test('jogada depois do fim é recusada (vitória e velha)', () => {
  const won = play([0, 3, 1, 4, 2]);
  refuses(() => rules.applyMove(won, 1, { cell: 8 }), 'A partida já terminou.');
  refuses(() => rules.applyMove(won, 0, { cell: 8 }), 'A partida já terminou.');
  const draw = play([0, 1, 2, 4, 3, 5, 7, 6, 8]);
  refuses(() => rules.applyMove(draw, draw.next, { cell: 0 }), 'A partida já terminou.');
});

test('applyMove não altera o estado recebido (nem quando recusa)', () => {
  const s = play([0, 4]);
  const snapshot = JSON.parse(JSON.stringify(s));
  const next = rules.applyMove(s, 0, { cell: 8 });
  assert.deepEqual(s, snapshot, 'estado anterior intacto');
  assert.notEqual(next, s);
  assert.notEqual(next.cells, s.cells, 'nova lista de casas');
  assert.throws(() => rules.applyMove(s, 0, { cell: 4 }));
  assert.deepEqual(s, snapshot);
  const won = rules.applyMove(play([0, 3, 1, 4]), 0, { cell: 2 });
  const wonSnap = JSON.parse(JSON.stringify(won));
  rules.outcome(won).detail.winLine.push(9);
  assert.deepEqual(won, wonSnap, 'outcome devolve cópia da linha');
});

test('legalMoves: as casas vazias para quem está na vez; nada para o outro', () => {
  assert.deepEqual(
    rules.legalMoves(rules.init({}), 0),
    [0, 1, 2, 3, 4, 5, 6, 7, 8].map((cell) => ({ cell }))
  );
  assert.deepEqual(rules.legalMoves(rules.init({}), 1), []);
  const s = play([4, 0, 8]);
  assert.deepEqual(rules.legalMoves(s, 1), [1, 2, 3, 5, 6, 7].map((cell) => ({ cell })));
  assert.deepEqual(rules.legalMoves(s, 0), []);
  // Toda jogada legal é aceita.
  for (const m of rules.legalMoves(s, 1)) assert.doesNotThrow(() => rules.applyMove(s, 1, m));
});

test('mensagens de erro em pt-BR', () => {
  const messages = [];
  const grab = (fn) => {
    try {
      fn();
    } catch (e) {
      assert.ok(e instanceof GameError, 'erro exibível (GameError)');
      assert.equal(e.status, 400);
      messages.push(e.message);
    }
  };
  const s = play([4]);
  grab(() => rules.applyMove(s, 0, { cell: 0 }));
  grab(() => rules.applyMove(s, 1, { cell: 4 }));
  grab(() => rules.applyMove(s, 1, { cell: 9 }));
  grab(() => rules.applyMove(play([0, 3, 1, 4, 2]), 1, { cell: 8 }));
  assert.deepEqual(messages, [
    'Não é a sua vez.',
    'Essa casa já está ocupada.',
    'Escolha uma casa do tabuleiro.',
    'A partida já terminou.',
  ]);
});
