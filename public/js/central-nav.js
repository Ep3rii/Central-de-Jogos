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

/**
 * Jogo selecionado ao abrir Criar: com um jogo só, ele; com mais, nenhum.
 * @param {Array<{ id: string }>} [games]
 * @returns {string|null}
 */
export function initialGame(games) {
  return Array.isArray(games) && games.length === 1 ? games[0].id : null;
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
