import test from 'node:test';
import assert from 'node:assert/strict';
import * as bingo from '../public/core/games/bingo.js';
import { GameError } from '../public/core/errors.js';

const { PATTERNS, generateCard, missingFor, winningCells, labelOf, CENTER } = bingo._internal;

/** PRNG determinístico (mulberry32). */
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Contexto falso de plugin. */
function fakeCtx(players, seed = 1) {
  const events = [];
  const timers = new Map();
  let nextTimer = 1;
  return {
    events,
    timers,
    players: () => players.map((p) => ({ connected: true, ...p })),
    update() {},
    emit: (event, to) => events.push({ event, to }),
    toast() {},
    random: rng(seed),
    setTimeout(fn, ms) {
      const id = nextTimer++;
      timers.set(id, { fn, ms });
      return id;
    },
    clearTimeout(id) {
      timers.delete(id);
    },
    runTimers() {
      const list = Array.from(timers.entries());
      timers.clear();
      for (const [, t] of list) t.fn();
    },
  };
}

const HOST = { role: 'host' };
const ana = { role: 'player', id: 'p1', name: 'Ana' };
const beto = { role: 'player', id: 'p2', name: 'Beto' };

function newGame(options = {}, players = [ana, beto], seed = 1) {
  const ctx = fakeCtx(players.map(({ id, name }) => ({ id, name })), seed);
  const game = bingo.create(ctx, { pattern: 'linha', cards: 1, autoMark: false, ...options });
  return { ctx, game };
}

/** Força o sorteio de números específicos manipulando o random do contexto. */
function drawSpecific(ctx, game, numbers) {
  for (const target of numbers) {
    const drawn = new Set(game.view(HOST).drawn);
    if (drawn.has(target)) continue;
    const remaining = [];
    for (let n = 1; n <= 75; n++) if (!drawn.has(n)) remaining.push(n);
    const idx = remaining.indexOf(target);
    const original = ctx.random;
    ctx.random = () => (idx + 0.5) / remaining.length;
    game.onAction(HOST, 'draw', {});
    ctx.random = original;
  }
}

test('cartela segue as faixas B-I-N-G-O, sem repetição e com centro livre', () => {
  const random = rng(42);
  for (let k = 0; k < 200; k++) {
    const card = generateCard(random);
    assert.equal(card.length, 25);
    assert.equal(card[CENTER], 0);
    const nonFree = card.filter((n) => n !== 0);
    assert.equal(new Set(nonFree).size, 24);
    card.forEach((n, i) => {
      if (i === CENTER) return;
      const col = i % 5;
      assert.ok(n >= col * 15 + 1 && n <= col * 15 + 15, `número ${n} fora da coluna ${col}`);
    });
  }
});

test('padrões: contagem de conjuntos e casas', () => {
  assert.equal(PATTERNS.linha.sets.length, 12);
  assert.deepEqual(PATTERNS.cantos.sets, [[0, 4, 20, 24]]);
  assert.equal(PATTERNS.x.sets[0].length, 9);
  assert.equal(PATTERNS.moldura.sets[0].length, 16);
  assert.equal(PATTERNS.cheia.sets[0].length, 25);
});

test('missingFor e winningCells consideram o centro livre', () => {
  const card = generateCard(rng(7));
  // Linha do meio: 4 números + centro.
  const middle = [10, 11, 13, 14].map((i) => card[i]);
  const drawn = new Set(middle.slice(0, 3));
  assert.equal(missingFor(card, 'linha', drawn), 1);
  assert.equal(winningCells(card, 'linha', drawn), null);
  drawn.add(middle[3]);
  assert.equal(missingFor(card, 'linha', drawn), 0);
  assert.deepEqual(winningCells(card, 'linha', drawn), [10, 11, 12, 13, 14]);
});

test('labelOf usa a letra da coluna', () => {
  assert.equal(labelOf(1), 'B 1');
  assert.equal(labelOf(16), 'I 16');
  assert.equal(labelOf(45), 'N 45');
  assert.equal(labelOf(60), 'G 60');
  assert.equal(labelOf(75), 'O 75');
});

test('distribui N cartelas únicas por jogador', () => {
  const { game } = newGame({ cards: 4 });
  const a = game.view({ role: 'player', id: 'p1' }).cards;
  const b = game.view({ role: 'player', id: 'p2' }).cards;
  assert.equal(a.length, 4);
  assert.equal(b.length, 4);
  const sigs = new Set([...a, ...b].map((c) => c.numbers.join(',')));
  assert.equal(sigs.size, 8);
});

test('sorteia 75 números sem repetição e depois bloqueia', () => {
  const { game } = newGame();
  const seen = new Set();
  for (let i = 0; i < 75; i++) {
    const { number } = game.onAction(HOST, 'draw', {});
    assert.ok(number >= 1 && number <= 75);
    assert.ok(!seen.has(number), `repetido: ${number}`);
    seen.add(number);
  }
  assert.throws(() => game.onAction(HOST, 'draw', {}), GameError);
});

test('jogador não pode sortear nem iniciar rodada', () => {
  const { game } = newGame();
  assert.throws(() => game.onAction(ana, 'draw', {}), GameError);
  assert.throws(() => game.onAction(ana, 'newRound', {}), GameError);
});

test('BINGO inválido é recusado e avisado ao host', () => {
  const { game, ctx } = newGame();
  assert.throws(() => game.onAction(ana, 'claim', {}), /Ainda não é BINGO/);
  assert.ok(ctx.events.some((e) => e.event.kind === 'badClaim' && e.to === 'host'));
  assert.equal(game.view(HOST).phase, 'playing');
});

test('BINGO válido encerra a rodada e anuncia o vencedor', () => {
  const { game, ctx } = newGame();
  const card = game.view({ role: 'player', id: 'p1' }).cards[0];
  drawSpecific(ctx, game, [0, 1, 2, 3, 4].map((i) => card.numbers[i]));
  const res = game.onAction(ana, 'claim', {});
  assert.equal(res.valid, true);
  const hv = game.view(HOST);
  assert.equal(hv.phase, 'finished');
  assert.equal(hv.winners[0].name, 'Ana');
  assert.deepEqual(hv.winners[0].cells, [0, 1, 2, 3, 4]);
  assert.ok(ctx.events.some((e) => e.event.kind === 'winner' && e.event.name === 'Ana'));
  assert.throws(() => game.onAction(HOST, 'draw', {}), /Rodada encerrada/);
  const pv = game.view({ role: 'player', id: 'p1' });
  assert.equal(pv.winners[0].isYou, true);
  assert.deepEqual(pv.cards[0].winningCells, [0, 1, 2, 3, 4]);
});

test('empate: dois BINGOs válidos na mesma bola', () => {
  const { game, ctx } = newGame();
  const ca = game.view({ role: 'player', id: 'p1' }).cards[0];
  const cb = game.view({ role: 'player', id: 'p2' }).cards[0];
  drawSpecific(ctx, game, [...[0, 1, 2, 3, 4].map((i) => ca.numbers[i]), ...[0, 1, 2, 3, 4].map((i) => cb.numbers[i])]);
  game.onAction(ana, 'claim', {});
  game.onAction(beto, 'claim', {});
  assert.deepEqual(
    game.view(HOST).winners.map((w) => w.name),
    ['Ana', 'Beto']
  );
});

test('pedidos de BINGO têm intervalo mínimo', () => {
  const { game } = newGame();
  assert.throws(() => game.onAction(ana, 'claim', {}), /Ainda não/);
  assert.throws(() => game.onAction(ana, 'claim', {}), /Aguarde/);
});

test('padrão quatro cantos', () => {
  const { game, ctx } = newGame({ pattern: 'cantos' });
  const card = game.view({ role: 'player', id: 'p1' }).cards[0];
  drawSpecific(ctx, game, [0, 4, 20].map((i) => card.numbers[i]));
  assert.equal(game.view({ role: 'player', id: 'p1' }).cards[0].missing, 1);
  drawSpecific(ctx, game, [card.numbers[24]]);
  assert.equal(game.onAction(ana, 'claim', {}).valid, true);
});

test('marcar só números sorteados; desmarcar sempre', () => {
  const { game, ctx } = newGame();
  const card = game.view({ role: 'player', id: 'p1' }).cards[0];
  assert.throws(() => game.onAction(ana, 'mark', { card: 0, cell: 0 }), /ainda não foi sorteado/);
  assert.throws(() => game.onAction(ana, 'mark', { card: 0, cell: CENTER }), /Casa inválida/);
  assert.throws(() => game.onAction(ana, 'mark', { card: 3, cell: 0 }), /Cartela inválida/);
  drawSpecific(ctx, game, [card.numbers[0]]);
  assert.deepEqual(game.onAction(ana, 'mark', { card: 0, cell: 0 }), { marked: true });
  assert.deepEqual(game.view({ role: 'player', id: 'p1' }).cards[0].marks, [0]);
  assert.deepEqual(game.onAction(ana, 'mark', { card: 0, cell: 0 }), { marked: false });
});

test('marcação automática marca ao sortear', () => {
  const { game, ctx } = newGame({ autoMark: true });
  const card = game.view({ role: 'player', id: 'p1' }).cards[0];
  drawSpecific(ctx, game, [card.numbers[7]]);
  assert.deepEqual(game.view({ role: 'player', id: 'p1' }).cards[0].marks, [7]);
});

test('jogador não vê cartelas de outros', () => {
  const { game } = newGame();
  const v = game.view({ role: 'player', id: 'p1' });
  assert.equal(v.cards.length, 1);
  assert.equal(JSON.stringify(v).includes('p2'), false);
  assert.equal(v.players, undefined);
});

test('nova rodada zera sorteio, troca cartelas e aceita novo padrão', () => {
  const { game } = newGame();
  const before = game.view({ role: 'player', id: 'p1' }).cards[0].numbers.join();
  game.onAction(HOST, 'draw', {});
  game.onAction(HOST, 'newRound', { pattern: 'cheia' });
  const v = game.view({ role: 'player', id: 'p1' });
  assert.equal(v.round, 2);
  assert.equal(v.drawn.length, 0);
  assert.equal(v.pattern, 'cheia');
  assert.notEqual(v.cards[0].numbers.join(), before);
  assert.throws(() => game.onAction(HOST, 'newRound', { pattern: 'xyz' }), /Padrão inválido/);
});

test('sorteio automático agenda, sorteia e para ao desligar', () => {
  const { game, ctx } = newGame();
  assert.throws(() => game.onAction(HOST, 'setAuto', { seconds: 1 }), GameError);
  game.onAction(HOST, 'setAuto', { seconds: 5 });
  assert.equal(ctx.timers.size, 1);
  assert.equal(Array.from(ctx.timers.values())[0].ms, 5000);
  ctx.runTimers();
  assert.equal(game.view(HOST).drawn.length, 1);
  assert.equal(ctx.timers.size, 1, 'reagenda o próximo sorteio');
  game.onAction(HOST, 'setAuto', { seconds: 0 });
  assert.equal(ctx.timers.size, 0);
  assert.equal(game.view(HOST).autoDrawSec, 0);
});

test('sorteio automático para quando alguém vence', () => {
  const { game, ctx } = newGame();
  game.onAction(HOST, 'setAuto', { seconds: 3 });
  const card = game.view({ role: 'player', id: 'p1' }).cards[0];
  drawSpecific(ctx, game, [0, 1, 2, 3, 4].map((i) => card.numbers[i]));
  game.onAction(ana, 'claim', {});
  assert.equal(ctx.timers.size, 0);
  assert.equal(game.view(HOST).autoDrawSec, 0);
});

test('jogador que entra no meio recebe cartelas; quem sai perde', () => {
  const { game } = newGame();
  game.onPlayerJoin({ id: 'p3', name: 'Caio', connected: true });
  assert.equal(game.view({ role: 'player', id: 'p3' }).cards.length, 1);
  game.onPlayerLeave({ id: 'p3', name: 'Caio' });
  assert.equal(game.view({ role: 'player', id: 'p3' }).cards.length, 0);
});

test('host vê progresso ("faltam") de cada jogador', () => {
  const { game } = newGame();
  const hv = game.view(HOST);
  assert.equal(hv.players.length, 2);
  for (const p of hv.players) {
    assert.equal(p.cards, 1);
    assert.equal(p.missing, 4); // linha que passa pelo centro: 4 números
  }
});
