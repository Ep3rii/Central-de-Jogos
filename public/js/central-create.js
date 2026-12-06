// Etapa "Criar sala" da central: nome da sala (só no app), escolha do jogo e confirmação.
// Montada pela casca (central.js) como { el, title, enter, leave, pause, resume }.
// Modelo: specs/005-navegacao-etapas/data-model.md › RascunhoDeSala; research.md › Decisões 4 e 5.
import { h } from './ui.js';
import { icon, gameArt } from './icons.js';
import { listen } from './platform.js';
import { catalog } from '../core/games/index.js';
import { MAX_ROOM_NAME } from '../core/hub.js';
import { initialGame, suggestedRoomName, finalRoomName, createTarget, playersText } from './central-nav.js';
import { createDiscovery } from './rooms-discovery.js';
import { readSeenRooms } from './central-join.js';

/** Duração da busca curta de nomes anunciados (sem consultar as salas). */
export const NAME_SEARCH_MS = 3000;

/** Espera depois da última tecla antes de gravar o rascunho no histórico. */
const DRAFT_DELAY_MS = 300;

/**
 * @param {{ native: boolean, server: object|null, getName: () => string, saveDraft: (draft: object) => void }} ctx
 */
export function createCreateView(ctx) {
  const NATIVE = ctx.native;
  const games = catalog();
  const byId = new Map(games.map((g) => [g.id, g]));
  const gameButtons = new Map();

  /** RascunhoDeSala: { room, roomTouched, game }. */
  let selected = null;
  let roomTouched = false;
  let active = false;
  let searchTimer = null;
  let draftTimer = null;

  // ---------- nome da sala (só no app: o host Node não recebe nome de sala) ----------

  const discovery = NATIVE
    ? createDiscovery({
        server: ctx.server,
        listen,
        probe: false,
        onChange: () => {
          if (active && !roomTouched) refreshSuggestion();
        },
      })
    : null;

  const knownNames = () => [...readSeenRooms(), ...(discovery ? discovery.knownNames() : [])];
  const suggestion = () => suggestedRoomName(ctx.getName(), knownNames());

  const roomInput = NATIVE
    ? h('input', {
        id: 'room-name',
        maxlength: MAX_ROOM_NAME,
        autocomplete: 'off',
        autocapitalize: 'sentences',
        enterkeyhint: 'done',
        'aria-describedby': 'room-name-hint',
      })
    : null;

  /** Enquanto o usuário não editou, a sugestão acompanha os nomes que chegam da rede. */
  function refreshSuggestion() {
    if (!roomInput) return;
    const s = suggestion();
    roomInput.placeholder = s;
    if (!roomTouched && roomInput.value !== s) {
      roomInput.value = s;
      saveDraft();
    }
  }

  function startNameSearch() {
    if (!discovery) return;
    discovery.restart();
    clearTimeout(searchTimer);
    searchTimer = setTimeout(stopNameSearch, NAME_SEARCH_MS);
  }

  function stopNameSearch() {
    clearTimeout(searchTimer);
    searchTimer = null;
    if (discovery) discovery.stop();
  }

  if (roomInput) {
    roomInput.addEventListener('input', () => {
      roomTouched = true;
      clearTimeout(draftTimer);
      draftTimer = setTimeout(saveDraft, DRAFT_DELAY_MS);
    });
    roomInput.addEventListener('blur', saveDraft);
    roomInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        roomInput.blur();
      }
    });
  }

  const roomField = roomInput
    ? h(
        'section.panel.room-name-panel',
        { 'aria-label': 'Nome da sala' },
        h('label.field', { for: 'room-name' }, h('span', null, icon('host'), 'Nome da sala')),
        roomInput,
        h('p.field-hint', { id: 'room-name-hint' }, 'É o nome que a galera vê na lista de salas por perto.')
      )
    : null;

  // ---------- jogo e confirmação ----------

  const confirmLabel = h('span.confirm-label');
  const confirmBtn = h('button.primary.big.block', { type: 'button', id: 'confirm-create', onclick: confirm }, icon('plus'), confirmLabel);

  function saveDraft() {
    clearTimeout(draftTimer);
    draftTimer = null;
    if (!active) return;
    const draft = { game: selected };
    if (roomInput) Object.assign(draft, { room: roomInput.value, roomTouched });
    ctx.saveDraft(draft);
  }

  function render() {
    for (const [id, btn] of gameButtons) btn.setAttribute('aria-pressed', String(id === selected));
    const g = selected && byId.get(selected);
    confirmLabel.textContent = g ? `Criar sala de ${g.name}` : 'Escolha um jogo';
    confirmBtn.disabled = !g;
  }

  function select(id) {
    selected = id;
    render();
    saveDraft();
  }

  function confirm() {
    const g = selected && byId.get(selected);
    if (!g) return;
    const roomName = NATIVE ? finalRoomName(roomInput.value, { name: ctx.getName(), knownNames: knownNames() }) : undefined;
    stopNameSearch();
    // replace: o "voltar" a partir do painel nunca reabre uma página que cria sala.
    location.replace(createTarget({ native: NATIVE, gameId: g.id, roomName }));
  }

  const grid = h(
    'div.app-games',
    { role: 'group', 'aria-labelledby': 'jogos-title' },
    games.map((g) => {
      const players = playersText(g);
      const btn = h(
        'button.app-game',
        { type: 'button', 'aria-pressed': 'false', onclick: () => select(g.id) },
        h('span.app-game-check', { 'aria-hidden': 'true' }, icon('check')),
        gameArt(g),
        h('span.app-game-name', null, g.name),
        players ? h('span.app-game-meta', null, icon('users'), players) : null,
        h('span.app-game-desc', null, g.description)
      );
      gameButtons.set(g.id, btn);
      return btn;
    })
  );

  const el = h(
    'div.screen-body',
    null,
    roomField,
    h('section.section.games-section', { 'aria-labelledby': 'jogos-title' }, h('h2', { id: 'jogos-title' }, icon('games'), 'Escolha o jogo'), grid),
    // Barra fixa embaixo, sempre visível (SC-004).
    h('div.create-bar', null, h('div.create-bar-inner', null, confirmBtn))
  );

  return {
    el,
    title: 'Criar sala',
    enter(state) {
      active = true;
      const draft = (state && state.draft) || {};
      selected = draft.game && byId.has(draft.game) ? draft.game : initialGame(games);
      if (roomInput) {
        roomTouched = Boolean(draft.roomTouched);
        roomInput.value = roomTouched && typeof draft.room === 'string' ? draft.room : '';
        refreshSuggestion();
        startNameSearch();
      }
      render();
    },
    leave() {
      if (draftTimer) saveDraft();
      active = false;
      stopNameSearch();
    },
    /** Página oculta: para a busca curta. */
    pause() {
      stopNameSearch();
    },
    /** Página visível de novo ou permissão de rede local concedida: refaz a busca curta. */
    resume() {
      if (active) startNameSearch();
    },
  };
}
