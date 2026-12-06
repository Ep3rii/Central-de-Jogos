// Lógica sem DOM da central em etapas (Início → Criar sala / Entrar na sala). Testada em
// tests/central-nav.test.js. Contratos: specs/005-navegacao-etapas/contracts/central-navigation.md
// e data-model.md.
import { uniqueRoomName } from './platform.js';
import { MAX_ROOM_NAME } from '../core/hub.js';

/** Etapas da central, na ordem. */
export const VIEWS = ['inicio', 'criar', 'entrar'];

/** Limite do nome do usuário (o mesmo do hub). */
export const MAX_NAME = 20;

/** Nome da sala quando não há nome do usuário (o mesmo de platform.defaultRoomName). */
const FALLBACK_ROOM = 'JuntaAí';

const chars = (s) => Array.from(s);

/**
 * Etapa guardada no `history.state` (`{ juntaaiView }`). Ausente ou desconhecida = `inicio`;
 * sem nome salvo, sempre `inicio`.
 * @param {unknown} state
 * @param {{ hasName?: boolean }} [opts]
 * @returns {'inicio'|'criar'|'entrar'}
 */
export function viewFromState(state, { hasName = true } = {}) {
  const view = state && typeof state === 'object' ? state.juntaaiView : undefined;
  if (!hasName || !VIEWS.includes(view)) return 'inicio';
  return view;
}

/**
 * O que o "voltar" (Android) faz, em ordem de prioridade.
 * @param {{ view?: string, scannerOpen?: boolean, modalOpen?: boolean }} [s]
 * @returns {'closeScanner'|'closeModal'|'back'|'minimize'}
 */
export function backAction({ view, scannerOpen = false, modalOpen = false } = {}) {
  if (scannerOpen) return 'closeScanner';
  if (modalOpen) return 'closeModal';
  if (view === 'criar' || view === 'entrar') return 'back';
  return 'minimize';
}

/**
 * Nome a salvar ao confirmar o campo: pontas sem espaço, até 20 caracteres (contando caracteres,
 * não unidades UTF-16); vazio (ou só espaços) mantém o anterior.
 * @param {unknown} input
 * @param {string} [previous]
 */
export function commitName(input, previous = '') {
  const clean = chars(String(input ?? '').trim()).slice(0, MAX_NAME).join('').trim();
  return clean || String(previous ?? '').trim();
}

/** Há nome para seguir para Criar/Entrar? */
export function canProceed(name) {
  return Boolean(String(name ?? '').trim());
}

/**
 * "Sala de <nome>" sem repetir os nomes já vistos na rede, até 40 caracteres.
 * @param {string} name
 * @param {Iterable<string>} [knownNames]
 */
export function suggestedRoomName(name, knownNames = []) {
  const clean = String(name ?? '').trim();
  return uniqueRoomName(clean ? `Sala de ${clean}` : FALLBACK_ROOM, knownNames, MAX_ROOM_NAME);
}

/**
 * Nome final da sala ao confirmar Criar: vazio usa a sugestão; senão o texto limpo, sem repetir
 * nomes vistos, até 40 caracteres.
 * @param {unknown} room
 * @param {{ name?: string, knownNames?: Iterable<string> }} [opts]
 */
export function finalRoomName(room, { name = '', knownNames = [] } = {}) {
  const clean = String(room ?? '').replace(/\s+/g, ' ').trim();
  if (!clean) return suggestedRoomName(name, knownNames);
  return uniqueRoomName(clean, knownNames, MAX_ROOM_NAME);
}

/** Chave local do último jogo usado ao criar sala (gravada só ao confirmar Criar). */
export const LAST_GAME_KEY = 'juntaai.lastGame';

/**
 * Jogo selecionado ao abrir Criar: o lembrado (`lastId`) se ainda existir no catálogo, senão o
 * primeiro. Só é `null` com catálogo vazio. Spec 006 › data-model.md › PreferenciaUltimoJogo.
 * @param {Array<{ id: string }>} [games]
 * @param {string|null} [lastId]
 * @returns {string|null}
 */
export function initialGame(games, lastId = null) {
  if (!Array.isArray(games) || games.length === 0) return null;
  if (lastId && games.some((g) => g && g.id === lastId)) return lastId;
  return games[0].id;
}

/** Cores de destaque dos cartões de jogo (chaves da paleta), na ordem do ciclo. */
export const GAME_COLORS = ['sun', 'orange', 'cream', 'mint'];

/**
 * Cor efetiva do cartão: `game.color` se for uma das `GAME_COLORS`, senão o ciclo pela posição.
 * Com ciclo de 4, numa grade de 2 colunas os vizinhos (i±1 na linha e i±2) nunca repetem cor.
 * @param {{ color?: string }|null|undefined} game
 * @param {number} index
 * @returns {'sun'|'orange'|'cream'|'mint'}
 */
export function gameColor(game, index) {
  const declared = game && game.color;
  if (GAME_COLORS.includes(declared)) return declared;
  const i = Math.abs(Math.trunc(Number(index) || 0));
  return GAME_COLORS[i % GAME_COLORS.length];
}

/** Tempo sem salas (ms) até a tela Entrar sair de "procurando" para "nada encontrado". */
export const EMPTY_AFTER_MS = 10000;

/**
 * Fase da tela Entrar. Spec 006 › data-model.md › FaseDeEntrar.
 * - `browser`: fora do app (sala servida por este endereço);
 * - `found`: há salas (vence erro e tempo);
 * - `empty`: sem salas e (erro ou `elapsedMs >= EMPTY_AFTER_MS`);
 * - `searching`: demais casos.
 * @param {{ native?: boolean, count?: number, error?: string|null, elapsedMs?: number }} [s]
 * @returns {'browser'|'searching'|'empty'|'found'}
 */
export function joinPhase({ native = false, count = 0, error = null, elapsedMs = 0 } = {}) {
  if (!native) return 'browser';
  if ((Number(count) || 0) > 0) return 'found';
  if (error || (Number(elapsedMs) || 0) >= EMPTY_AFTER_MS) return 'empty';
  return 'searching';
}

/**
 * Endereço do painel do host ao confirmar Criar. No app leva o nome da sala; no navegador (host
 * Node, que não recebe nome de sala) só o jogo.
 * @param {{ native?: boolean, gameId: string, roomName?: string }} opts
 */
export function createTarget({ native = false, gameId, roomName } = {}) {
  const qs = new URLSearchParams({ game: String(gameId) });
  if (native && roomName) qs.set('room', String(roomName));
  return `${native ? '/host.html' : '/host'}?${qs}`;
}

/**
 * Texto do status da busca de salas (sem "(s)").
 * @param {{ error?: string|null, count?: number }} [s]
 */
export function searchStatusText({ error = null, count = 0 } = {}) {
  if (error) return `Busca automática indisponível: ${error}`;
  if (count === 1) return '1 sala encontrada';
  if (count > 1) return `${count} salas encontradas`;
  return 'Procurando salas…';
}

/**
 * Faixa de jogadores de um jogo do catálogo ("2–8 jogadores", "3+ jogadores") ou null.
 * @param {{ minPlayers?: number, maxPlayers?: number }} g
 */
export function playersText(g) {
  const min = (g && g.minPlayers) || 0;
  const max = (g && g.maxPlayers) || 0;
  if (!min && !max) return null;
  const lo = min || 1;
  if (!max || max >= 100) return `${lo}+ jogadores`;
  if (lo === max) return playerCountText(max);
  return `${lo}–${max} jogadores`;
}

/** "1 jogador", "N jogadores" ou "nenhum jogador". */
export function playerCountText(n) {
  const count = Number(n) || 0;
  if (count <= 0) return 'nenhum jogador';
  return count === 1 ? '1 jogador' : `${count} jogadores`;
}
