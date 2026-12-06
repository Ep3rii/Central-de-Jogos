// Interface de mesas (public/js/match-ui.js): funções puras usadas pela tela.
// Rótulos estáveis das mesas e revanche pendente fora da mesa atual do jogador.
import test from 'node:test';
import assert from 'node:assert/strict';

// picker.js lê descritores de HTMLSelectElement ao carregar; no Node basta um esqueleto.
globalThis.HTMLSelectElement ??= class HTMLSelectElement {};
const { createTableLabeler, pendingRematchTable, hasBoard } = await import('../public/js/match-ui.js');

const t = (id, kind = 'pvp') => ({ id, kind });

test('rótulos: numeração estável na rodada, mesmo quando mesas saem ou entram', () => {
  const labels = createTableLabeler();
  let map = labels({ round: 1, tables: [t('a'), t('b'), t('c')] });
  assert.equal(map.get('a'), 'Mesa 1');
  assert.equal(map.get('b'), 'Mesa 2');
  assert.equal(map.get('c'), 'Mesa 3');
  // A mesa "a" saiu (ex.: partida contra o computador trocada) e uma nova entrou.
  map = labels({ round: 1, tables: [t('b'), t('c'), t('d', 'cpu')] });
  assert.equal(map.get('b'), 'Mesa 2');
  assert.equal(map.get('c'), 'Mesa 3');
  assert.equal(map.get('d'), 'Mesa 4');
});

test('rótulos: demonstração à parte e recomeço a cada rodada', () => {
  const labels = createTableLabeler();
  let map = labels({ round: 1, tables: [t('x', 'demo'), t('a'), t('b')] });
  assert.equal(map.get('x'), 'Demonstração');
  assert.equal(map.get('a'), 'Mesa 1');
  assert.equal(map.get('b'), 'Mesa 2');
  map = labels({ round: 2, tables: [t('x', 'demo'), t('c'), t('d')] });
  assert.equal(map.get('x'), 'Demonstração');
  assert.equal(map.get('c'), 'Mesa 1');
  assert.equal(map.get('d'), 'Mesa 2');
});

const seat = (index, playerId, extra = {}) => ({ index, label: index ? 'O' : 'X', playerId, cpuLevel: null, name: playerId, connected: true, ...extra });
const finished = (id, ids, rematch, extra = {}) => ({
  id,
  kind: 'pvp',
  seats: ids.map((p, i) => seat(i, p)),
  turn: null,
  board: { cells: [] },
  outcome: { winner: 0, reason: 'line' },
  rematch,
  ...extra,
});

test('revanche pendente: mesa terminada em que o adversário pediu revanche, fora da mesa atual', () => {
  const t1 = finished('t1', ['ana', 'bia'], ['bia']);
  const cpu = { id: 't2', kind: 'cpu', seats: [seat(0, 'ana'), seat(1, null, { cpuLevel: 'facil' })], turn: 0, board: { cells: [] }, outcome: null, rematch: [] };
  const view = { mode: 'tables', tables: [t1, cpu], me: { table: 't2', seat: 0 } };
  assert.equal(pendingRematchTable(view, 'ana'), t1);
  // Para quem pediu, nada a mostrar (já está aguardando).
  assert.equal(pendingRematchTable({ ...view, me: { table: 't1', seat: 1 } }, 'bia'), null);
});

test('revanche pendente: ignora a própria mesa, demonstração, partida abortada e o modo fila', () => {
  const t1 = finished('t1', ['ana', 'bia'], ['bia']);
  assert.equal(pendingRematchTable({ mode: 'tables', tables: [t1], me: { table: 't1', seat: 0 } }, 'ana'), null);
  const aborted = finished('t1', ['ana', 'bia'], ['bia'], { outcome: { winner: null, reason: 'aborted' } });
  assert.equal(pendingRematchTable({ mode: 'tables', tables: [aborted], me: { table: null } }, 'ana'), null);
  assert.equal(pendingRematchTable({ mode: 'queue', tables: [t1], me: { table: null } }, 'ana'), null);
  const demo = finished('t1', ['ana', 'bia'], ['bia'], { kind: 'demo' });
  assert.equal(pendingRematchTable({ mode: 'tables', tables: [demo], me: { table: null } }, 'ana'), null);
  const nobody = finished('t1', ['ana', 'bia'], []);
  assert.equal(pendingRematchTable({ mode: 'tables', tables: [nobody], me: { table: null } }, 'ana'), null);
});

test('has-board: só quando a área de foco tem um cartão de mesa (layout sem :has())', () => {
  const focus = (n) => ({ querySelector: (sel) => (sel === '.match-table' && n > 0 ? {} : null) });
  assert.equal(hasBoard(focus(0)), false);
  assert.equal(hasBoard(focus(1)), true);
  assert.equal(hasBoard(focus(3)), true);
  assert.equal(hasBoard(null), false);
});
