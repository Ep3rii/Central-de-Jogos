// Spec 005 — lógica sem DOM da navegação em etapas da central (public/js/central-nav.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  VIEWS,
  viewFromState,
  backAction,
  commitName,
  canProceed,
  suggestedRoomName,
  finalRoomName,
  initialGame,
  LAST_GAME_KEY,
  GAME_COLORS,
  gameColor,
  EMPTY_AFTER_MS,
  joinPhase,
  createTarget,
  searchStatusText,
  playersText,
  playerCountText,
} from '../public/js/central-nav.js';
import { MAX_ROOM_NAME } from '../public/core/hub.js';

const len = (s) => Array.from(s).length;

test('VIEWS lista as três etapas', () => {
  assert.deepEqual(VIEWS, ['inicio', 'criar', 'entrar']);
});

test('viewFromState: ausente ou desconhecido = inicio', () => {
  assert.equal(viewFromState(null), 'inicio');
  assert.equal(viewFromState(undefined), 'inicio');
  assert.equal(viewFromState({}), 'inicio');
  assert.equal(viewFromState('criar'), 'inicio');
  assert.equal(viewFromState({ juntaaiView: 'outra' }), 'inicio');
  assert.equal(viewFromState({ juntaaiView: 'inicio' }), 'inicio');
  assert.equal(viewFromState({ juntaaiView: 'criar' }), 'criar');
  assert.equal(viewFromState({ juntaaiView: 'entrar', draft: {} }), 'entrar');
});

test('viewFromState: sem nome salvo, sempre inicio', () => {
  assert.equal(viewFromState({ juntaaiView: 'criar' }, { hasName: false }), 'inicio');
  assert.equal(viewFromState({ juntaaiView: 'entrar' }, { hasName: false }), 'inicio');
  assert.equal(viewFromState({ juntaaiView: 'entrar' }, { hasName: true }), 'entrar');
});

test('backAction: prioridade leitor > janela > etapa > minimizar', () => {
  for (const view of VIEWS) {
    for (const modalOpen of [false, true]) {
      assert.equal(backAction({ view, scannerOpen: true, modalOpen }), 'closeScanner', `${view} com leitor`);
    }
    assert.equal(backAction({ view, scannerOpen: false, modalOpen: true }), 'closeModal', `${view} com janela`);
  }
  assert.equal(backAction({ view: 'criar', scannerOpen: false, modalOpen: false }), 'back');
  assert.equal(backAction({ view: 'entrar', scannerOpen: false, modalOpen: false }), 'back');
  assert.equal(backAction({ view: 'inicio', scannerOpen: false, modalOpen: false }), 'minimize');
  // Campos ausentes = falso; etapa desconhecida trata como início.
  assert.equal(backAction({ view: 'inicio' }), 'minimize');
  assert.equal(backAction({}), 'minimize');
  assert.equal(backAction({ view: 'xyz' }), 'minimize');
});

test('commitName: limpa as pontas, vazio mantém o anterior, até 20 caracteres', () => {
  assert.equal(commitName('  Ana  ', ''), 'Ana');
  assert.equal(commitName('Bia', 'Ana'), 'Bia');
  assert.equal(commitName('', 'Ana'), 'Ana');
  assert.equal(commitName('    ', 'Ana'), 'Ana');
  assert.equal(commitName('', ''), '');
  assert.equal(commitName('   ', ''), '');
  assert.equal(commitName(null, 'Ana'), 'Ana');
  assert.equal(commitName(undefined), '');
  const long = 'Maria Eduarda Albuquerque';
  assert.equal(commitName(long, ''), 'Maria Eduarda Albuqu');
  assert.equal(len(commitName(long, '')), 20);
  // Conta caracteres, não unidades UTF-16 (emoji ocupa 1).
  const emoji = '😀'.repeat(25);
  assert.equal(len(commitName(emoji, '')), 20);
  assert.equal(commitName(emoji, ''), '😀'.repeat(20));
  // Corte no limite não deixa espaço sobrando no fim.
  assert.equal(commitName('Ana Clara Ferreira  Lopes', ''), 'Ana Clara Ferreira');
});

test('canProceed: só com nome de verdade', () => {
  assert.equal(canProceed('Ana'), true);
  assert.equal(canProceed('  Ana '), true);
  assert.equal(canProceed(''), false);
  assert.equal(canProceed('   '), false);
  assert.equal(canProceed(null), false);
  assert.equal(canProceed(undefined), false);
});

test('suggestedRoomName: "Sala de <nome>" sem repetir nomes vistos', () => {
  assert.equal(suggestedRoomName('Ana', []), 'Sala de Ana');
  assert.equal(suggestedRoomName('Ana'), 'Sala de Ana');
  assert.equal(suggestedRoomName('Ana', ['Sala de Bia']), 'Sala de Ana');
  assert.equal(suggestedRoomName('Ana', ['sala de ana']), 'Sala de Ana (2)');
  assert.equal(suggestedRoomName('Ana', new Set(['Sala de Ana', 'Sala de Ana (2)'])), 'Sala de Ana (3)');
  // Sem nome: o padrão do app.
  assert.equal(suggestedRoomName('', []), 'JuntaAí');
  assert.equal(suggestedRoomName('  ', ['JuntaAí']), 'JuntaAí (2)');
});

test('suggestedRoomName: até 40 caracteres, inclusive com sufixo', () => {
  const name = 'Maria Eduarda Albuqu'; // 20
  const s = suggestedRoomName(name, []);
  assert.equal(s, `Sala de ${name}`);
  const known = [];
  for (let i = 0; i < 12; i++) known.push(suggestedRoomName(name, known));
  for (const n of known) assert.ok(len(n) <= MAX_ROOM_NAME, n);
  assert.equal(new Set(known.map((n) => n.toLowerCase())).size, known.length);
  assert.equal(known[11], `Sala de ${name} (12)`);
});

test('finalRoomName: vazio usa a sugestão; senão limpa e evita repetidos', () => {
  assert.equal(finalRoomName('', { name: 'Ana', knownNames: [] }), 'Sala de Ana');
  assert.equal(finalRoomName('   ', { name: 'Ana', knownNames: ['Sala de Ana'] }), 'Sala de Ana (2)');
  assert.equal(finalRoomName('  Festa   da  firma ', { name: 'Ana' }), 'Festa da firma');
  assert.equal(finalRoomName('Festa', { name: 'Ana', knownNames: ['festa'] }), 'Festa (2)');
  const long = 'x'.repeat(60);
  assert.equal(len(finalRoomName(long, { name: 'Ana' })), MAX_ROOM_NAME);
  assert.equal(finalRoomName(null, { name: 'Ana' }), 'Sala de Ana');
  assert.equal(finalRoomName(undefined), 'JuntaAí');
});

test('LAST_GAME_KEY: chave local com o prefixo juntaai.', () => {
  assert.equal(LAST_GAME_KEY, 'juntaai.lastGame');
});

test('initialGame: jogo lembrado se ainda existir; senão o primeiro; vazio = null', () => {
  const games = [{ id: 'bingo' }, { id: 'velha' }];
  // Lembrado existente.
  assert.equal(initialGame(games, 'velha'), 'velha');
  assert.equal(initialGame(games, 'bingo'), 'bingo');
  // Lembrado removido do catálogo: primeiro.
  assert.equal(initialGame(games, 'xadrez'), 'bingo');
  // Sem lembrança: primeiro (nunca null com 2+ jogos).
  assert.equal(initialGame(games), 'bingo');
  assert.equal(initialGame(games, null), 'bingo');
  assert.equal(initialGame(games, ''), 'bingo');
  // Um jogo só: ele, com ou sem lembrança.
  assert.equal(initialGame([{ id: 'bingo' }]), 'bingo');
  assert.equal(initialGame([{ id: 'bingo' }], 'velha'), 'bingo');
  // Catálogo vazio ou ausente: null.
  assert.equal(initialGame([]), null);
  assert.equal(initialGame([], 'bingo'), null);
  assert.equal(initialGame(undefined), null);
  assert.equal(initialGame(undefined, 'bingo'), null);
});

test('gameColor: cor declarada válida; inválida ignorada; senão ciclo pela posição', () => {
  assert.deepEqual(GAME_COLORS, ['sun', 'orange', 'cream', 'mint']);
  // Declarada válida vence a posição.
  for (const c of GAME_COLORS) assert.equal(gameColor({ id: 'x', color: c }, 3), c);
  // Inválida (ou ausente) cai no ciclo.
  assert.equal(gameColor({ id: 'x', color: 'roxo' }, 0), 'sun');
  assert.equal(gameColor({ id: 'x', color: '' }, 1), 'orange');
  assert.equal(gameColor({ id: 'x' }, 2), 'cream');
  assert.equal(gameColor({ id: 'x' }, 3), 'mint');
  assert.equal(gameColor({ id: 'x' }, 4), 'sun');
  assert.equal(gameColor(null, 5), 'orange');
  assert.equal(gameColor(undefined, 0), 'sun');
});

test('gameColor: grade de 2 colunas com 12 jogos não repete cor entre vizinhos', () => {
  const colors = Array.from({ length: 12 }, (_, i) => gameColor({ id: `g${i}` }, i));
  for (let i = 0; i < 12; i++) {
    // Vizinho ao lado (mesma linha da grade de 2 colunas).
    const side = i % 2 === 0 ? i + 1 : i - 1;
    if (side < 12) assert.notEqual(colors[i], colors[side], `lado ${i}/${side}`);
    // Vizinhos acima/abaixo (i±2).
    if (i + 2 < 12) assert.notEqual(colors[i], colors[i + 2], `coluna ${i}/${i + 2}`);
    if (i - 2 >= 0) assert.notEqual(colors[i], colors[i - 2], `coluna ${i}/${i - 2}`);
  }
});

test('joinPhase: todas as fases da tabela', () => {
  assert.equal(EMPTY_AFTER_MS, 10000);
  // Navegador: sempre browser, mesmo com salas, erro ou tempo.
  assert.equal(joinPhase({ native: false, count: 0, error: null, elapsedMs: 0 }), 'browser');
  assert.equal(joinPhase({ native: false, count: 3, error: null, elapsedMs: 0 }), 'browser');
  assert.equal(joinPhase({ native: false, count: 0, error: 'x', elapsedMs: 20000 }), 'browser');
  // Com salas: found (vence erro e tempo).
  assert.equal(joinPhase({ native: true, count: 1, error: null, elapsedMs: 0 }), 'found');
  assert.equal(joinPhase({ native: true, count: 2, error: 'sem permissão', elapsedMs: 0 }), 'found');
  assert.equal(joinPhase({ native: true, count: 5, error: null, elapsedMs: 60000 }), 'found');
  // Sem salas, antes do limite e sem erro: searching.
  assert.equal(joinPhase({ native: true, count: 0, error: null, elapsedMs: 0 }), 'searching');
  assert.equal(joinPhase({ native: true, count: 0, error: null, elapsedMs: 9999 }), 'searching');
  // Limite exato: empty.
  assert.equal(joinPhase({ native: true, count: 0, error: null, elapsedMs: 10000 }), 'empty');
  assert.equal(joinPhase({ native: true, count: 0, error: null, elapsedMs: 30000 }), 'empty');
  // Erro antecipa empty.
  assert.equal(joinPhase({ native: true, count: 0, error: 'sem permissão', elapsedMs: 0 }), 'empty');
  // Campos ausentes: app sem salas no começo = searching.
  assert.equal(joinPhase({ native: true }), 'searching');
  assert.equal(joinPhase(), 'browser');
});

test('createTarget: app leva o nome da sala; navegador não', () => {
  assert.equal(createTarget({ native: true, gameId: 'bingo', roomName: 'Sala de Ana' }), '/host.html?game=bingo&room=Sala+de+Ana');
  assert.equal(createTarget({ native: false, gameId: 'bingo', roomName: 'Sala de Ana' }), '/host?game=bingo');
  assert.equal(createTarget({ native: true, gameId: 'velha' }), '/host.html?game=velha');
  // Codificação de caracteres especiais.
  const url = createTarget({ native: true, gameId: 'a&b', roomName: 'Sala #1 & cia?' });
  const qs = new URLSearchParams(url.split('?')[1]);
  assert.equal(url.split('?')[0], '/host.html');
  assert.equal(qs.get('game'), 'a&b');
  assert.equal(qs.get('room'), 'Sala #1 & cia?');
  assert.ok(!url.includes(' '));
  assert.ok(!url.includes('#'));
});

test('searchStatusText: plural correto, sem "(s)"', () => {
  assert.equal(searchStatusText({ count: 0 }), 'Procurando salas…');
  assert.equal(searchStatusText({}), 'Procurando salas…');
  assert.equal(searchStatusText(), 'Procurando salas…');
  assert.equal(searchStatusText({ count: 1 }), '1 sala encontrada');
  assert.equal(searchStatusText({ count: 2 }), '2 salas encontradas');
  assert.equal(searchStatusText({ count: 12 }), '12 salas encontradas');
  const err = searchStatusText({ error: 'sem permissão de rede local', count: 3 });
  assert.equal(err, 'Busca automática indisponível: sem permissão de rede local');
  for (const n of [0, 1, 2, 5]) assert.ok(!searchStatusText({ count: n }).includes('('));
});

test('playersText: faixa de jogadores do catálogo', () => {
  assert.equal(playersText({}), null);
  assert.equal(playersText({ minPlayers: 2, maxPlayers: 2 }), '2 jogadores');
  assert.equal(playersText({ minPlayers: 2, maxPlayers: 8 }), '2–8 jogadores');
  assert.equal(playersText({ maxPlayers: 6 }), '1–6 jogadores');
  assert.equal(playersText({ minPlayers: 2, maxPlayers: 200 }), '2+ jogadores');
  assert.equal(playersText({ minPlayers: 3 }), '3+ jogadores');
  assert.equal(playersText({ minPlayers: 1, maxPlayers: 1 }), '1 jogador');
});

test('playerCountText: contagem sem "(es)"', () => {
  assert.equal(playerCountText(0), 'nenhum jogador');
  assert.equal(playerCountText(1), '1 jogador');
  assert.equal(playerCountText(2), '2 jogadores');
  assert.equal(playerCountText(undefined), 'nenhum jogador');
});
