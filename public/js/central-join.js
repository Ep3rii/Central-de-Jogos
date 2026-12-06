// Etapa "Entrar na sala" da central: salas por perto (busca só aqui), QR code e endereço digitado.
// Montada pela casca (central.js) como { el, enter, leave, pause, resume }.
// Contrato: specs/005-navegacao-etapas/contracts/central-navigation.md › Busca de salas.
// QR e endereço digitado mantêm o comportamento da 3.1.0.
// 006: fases da tela (radar → nada encontrado com o QR como ação principal → lista em destaque) e o
// endereço em "Outras formas de entrar" (specs/006-polimento-central/contracts/central-ui.md).
import { h, fill } from './ui.js';
import { icon, gameArt, mascot } from './icons.js';
import { listen, haptic } from './platform.js';
import { scannerSupported, openScanner } from './qr-scanner.js';
import { parseAddress, playerUrl } from './address.js';
import { getPreference } from './theme.js';
import { createDiscovery, fetchRoomInfo, roomBase, hostForUrl } from './rooms-discovery.js';
import { searchStatusText, playerCountText, joinPhase } from './central-nav.js';

/** Intervalo da reavaliação da fase enquanto procura (só na fase `searching`). */
const PHASE_TICK_MS = 1000;

/** Nomes das salas vistas na última busca de Entrar (lidos por Criar para sugerir o nome). */
export const SEEN_ROOMS_KEY = 'juntaai.seenRooms';

/** @returns {string[]} */
export function readSeenRooms() {
  try {
    const list = JSON.parse(sessionStorage.getItem(SEEN_ROOMS_KEY) || '[]');
    return Array.isArray(list) ? list.filter((n) => typeof n === 'string' && n) : [];
  } catch {
    return [];
  }
}

function writeSeenRooms(names) {
  try {
    sessionStorage.setItem(SEEN_ROOMS_KEY, JSON.stringify(Array.from(new Set(names))));
  } catch {
    /* ignorado */
  }
}

/**
 * @param {{ native: boolean, server: object|null, getName: () => string }} ctx
 */
export function createJoinView(ctx) {
  const NATIVE = ctx.native;
  const roomsList = h('div.rooms');
  const searchStatus = h('p.search-status', { role: 'status', 'aria-live': 'polite' });
  let active = false;
  let probeToken = 0;
  let probing = false;
  /** Início da busca atual (abrir Entrar, voltar à tela, "Procurar de novo"). */
  let searchStartedAt = 0;
  let phaseTimer = null;
  let phase = NATIVE ? 'searching' : 'browser';

  const discovery = createDiscovery({
    server: ctx.server,
    listen,
    onChange: () => {
      if (active) renderRooms();
    },
  });

  /** Recomeça a busca do zero e o relógio da fase. */
  function restartSearch() {
    searchStartedAt = Date.now();
    discovery.restart();
    renderRooms();
  }

  function stopPhaseTimer() {
    clearInterval(phaseTimer);
    phaseTimer = null;
  }

  function enterRoom(base) {
    location.href = playerUrl(base, { name: ctx.getName(), app: NATIVE, theme: getPreference() });
  }

  function roomCard(r) {
    const info = r.info;
    const title = (info && info.roomName) || r.name;
    let line;
    if (r.status === 'loading') line = 'Consultando a sala…';
    else if (!info) line = 'Sem resposta — toque para tentar entrar.';
    else if (info.game) line = `${info.game.name} em andamento`;
    else line = 'No lobby, aguardando o jogo';
    return h(
      'button.room-card',
      {
        type: 'button',
        onclick: () => {
          haptic();
          if (r.status === 'ok') enterRoom(roomBase(r));
          else probeAndEnter(roomBase(r), null);
        },
        'aria-label': `Entrar em ${title}. ${line}${info ? `. ${playerCountText(info.players)}` : ''}`,
      },
      info && info.game ? gameArt(info.game, 'game-art small') : h('span.game-art.small.room-art', { 'aria-hidden': 'true' }, icon('host')),
      h(
        'span.room-text',
        null,
        h('span.title', null, title),
        h('span.desc', null, line),
        h('span.addr', null, `${hostForUrl(r.host)}:${r.port}`)
      ),
      info ? h('span.chip', { title: 'Jogadores na sala' }, icon('users'), String(info.players)) : null
    );
  }

  function renderRooms() {
    if (!NATIVE) return;
    const list = discovery.rooms();
    const error = discovery.error();
    const next = joinPhase({ native: true, count: list.length, error, elapsedMs: Date.now() - searchStartedAt });
    // Em `empty` o status muda de texto (fica só para leitores de tela): avisa que a busca não achou nada.
    const status =
      next === 'empty' && !error ? 'Nenhuma sala apareceu. Leia o QR code do host.' : searchStatusText({ error, count: list.length });
    // Só reescreve quando muda: o relógio de fases roda a cada segundo e a região é "viva".
    if (searchStatus.textContent !== status) searchStatus.textContent = status;
    // Erro: até 2 linhas na tela; o texto completo fica no title (e inteiro para leitores de tela).
    searchStatus.classList.toggle('is-error', Boolean(error));
    if (error) searchStatus.title = status;
    else searchStatus.removeAttribute('title');
    // Só os nomes da busca atual (a última de Entrar), sem acumular salas que já fecharam.
    if (list.length) writeSeenRooms(discovery.knownNames());
    setPhase(next);
    if (list.length) fill(roomsList, list.map(roomCard));
    else fill(roomsList);
  }

  /** Mostra o bloco da fase e passa a ação principal ao QR só em `empty` (FR-010/FR-011). */
  function setPhase(next) {
    const changed = next !== phase;
    phase = next;
    roomsPanel.dataset.phase = next;
    radar.hidden = next !== 'searching';
    joinHelp.hidden = next !== 'empty';
    roomsBlock.hidden = next !== 'found';
    if (qrButton) qrButton.classList.toggle('primary', next === 'empty');
    // No máximo 1 ação principal visível (SC-006): com o QR em destaque, o "Entrar" do endereço é secundário.
    addressSubmit.classList.toggle('primary', !qrButton || next !== 'empty');
    // Sem leitor de QR, o endereço é a saída: abre "Outras formas de entrar" ao chegar em `empty`.
    if (changed && next === 'empty' && !qrButton) otherWays.open = true;
    // O relógio só roda enquanto procura; para em `empty`/`found` (uma sala que some não volta ao radar).
    if (next === 'searching' && active) {
      if (!phaseTimer) phaseTimer = setInterval(renderRooms, PHASE_TICK_MS);
    } else stopPhaseTimer();
  }

  /**
   * Confere se a sala responde antes de navegar: sem isso a WebView fica em branco (sem permissão de
   * rede local) ou mostra a página de erro do Chromium (endereço errado).
   */
  async function probeAndEnter(base, button) {
    if (!button && probing) return undefined; // toques repetidos num cartão de sala
    const token = ++probeToken;
    const label = button ? [...button.childNodes] : [];
    if (button) {
      button.disabled = true;
      button.textContent = 'Entrando…';
    }
    addressError.textContent = '';
    probing = true;
    let info;
    try {
      info = await fetchRoomInfo(base);
    } finally {
      if (token === probeToken) probing = false;
    }
    if (button) {
      button.disabled = false;
      fill(button, ...label); // devolve ícone + texto (o botão do QR tem ícone)
    }
    // Saiu de Entrar (ou começou outra tentativa) enquanto a sala respondia: não navega.
    if (!active || token !== probeToken) return undefined;
    if (info) return enterRoom(base);
    let msg = 'A sala não respondeu. Confira o endereço e se você está na mesma rede Wi‑Fi do host.';
    const error = discovery.error();
    if (error && /rede local/i.test(error)) msg += ' Permita o acesso à rede local nas configurações do app.';
    showAddressError(msg);
    if (!button) addressForm.scrollIntoView({ behavior: 'smooth', block: 'end' });
    return undefined;
  }

  // ---------- endereço digitado ----------

  const addressInput = h('input', {
    id: 'room-address',
    inputmode: 'url',
    autocomplete: 'off',
    autocapitalize: 'off',
    spellcheck: 'false',
    enterkeyhint: 'go',
    placeholder: 'ex.: 192.168.0.10:8080',
  });
  const addressError = h('p.form-error', { role: 'alert' });
  const addressSubmit = h('button.primary', { type: 'submit' }, 'Entrar');

  /** No app só endereços IP abrem dentro da WebView (nomes abririam o navegador externo). */
  function usableInApp(parsed) {
    return !NATIVE || /^\d{1,3}(\.\d{1,3}){3}$/.test(parsed.host);
  }

  const addressForm = h(
    'form',
    {
      novalidate: true,
      onsubmit: (e) => {
        e.preventDefault();
        const parsed = parseAddress(addressInput.value);
        if (!parsed) {
          addressError.textContent = 'Endereço inválido. Use o IP (ex.: 192.168.0.10), IP:porta ou o endereço completo.';
          addressInput.focus();
          return;
        }
        if (!usableInApp(parsed)) {
          addressError.textContent = 'No app, use o endereço IP mostrado pelo host (ex.: 192.168.0.10:8080).';
          addressInput.focus();
          return;
        }
        addressError.textContent = '';
        probeAndEnter(parsed.base, addressSubmit);
      },
    },
    h('label.field', { for: 'room-address' }, h('span', null, icon('keyboard'), 'Digitar endereço da sala')),
    h('div.row', null, h('div.grow', null, addressInput), addressSubmit),
    addressError
  );
  addressInput.addEventListener('input', () => {
    addressError.textContent = '';
  });

  /** Erro de endereço: aparece com "Outras formas de entrar" aberto. */
  function showAddressError(msg) {
    addressError.textContent = msg;
    if (otherWays) otherWays.open = true;
  }

  // ---------- QR code ----------

  /** Lê o QR do convite do host e segue o mesmo caminho do endereço digitado. */
  function scanRoomQr() {
    addressError.textContent = '';
    openScanner({
      accept: (text) => {
        const parsed = parseAddress(text);
        if (!parsed || !/^https?:\/\//i.test(String(text).trim())) return false;
        addressInput.value = `${parsed.host}:${parsed.port}`;
        if (!usableInApp(parsed)) {
          // QR de um host anunciado por nome (ex.: host Node): explica em vez de dizer que não é uma sala.
          showAddressError('No app, use o endereço IP mostrado pelo host (ex.: 192.168.0.10:8080).');
          return true;
        }
        // Depois de fechar o leitor: confere /api/room antes de entrar.
        // O progresso ("Entrando…") aparece no próprio botão do QR: o endereço fica recolhido.
        setTimeout(() => probeAndEnter(parsed.base, qrButton || addressSubmit), 0);
        return true;
      },
      onClose: () => {
        if (!addressInput.value && qrButton) qrButton.focus({ preventScroll: true });
      },
    });
  }

  const qrButton = scannerSupported()
    ? h(
        // No navegador (host Node) o botão continua como na 3.2.1.
        NATIVE ? 'button.big.block.qr-btn' : 'button.block',
        {
          type: 'button',
          id: 'scan-qr',
          onclick: () => {
            haptic();
            scanRoomQr();
          },
        },
        icon('qr'),
        'Ler QR code'
      )
    : null;

  // ---------- fases (só no app): radar, ajuda e lista ----------

  const radar = h(
    'div.radar',
    { 'aria-hidden': 'true' },
    h('span.radar-ring'),
    h('span.radar-ring'),
    h('span.radar-ring'),
    mascot('mascot radar-mascot', 'procurando', { halo: true })
  );

  const searchAgain = h(
    'button.block.search-again',
    { type: 'button', id: 'search-again', onclick: restartSearch },
    icon('refresh'),
    'Procurar de novo'
  );

  const joinHelp = h(
    'div.join-help',
    { hidden: true },
    mascot('mascot join-help-mascot', 'padrao', { halo: true }),
    h('h3', null, 'Nenhuma sala apareceu'),
    h(
      'ul.tips',
      null,
      h('li', null, 'Fique na mesma rede Wi‑Fi do host — ou conecte-se ao roteador (hotspot) do celular dele.'),
      h('li', null, 'O host precisa estar com o painel da sala aberto.'),
      h('li', null, 'Redes de visitantes podem bloquear a busca: leia o QR code mostrado pelo host.')
    ),
    searchAgain
  );

  const roomsBlock = h('div.rooms-list', { hidden: true }, roomsList);

  const roomsPanel = NATIVE
    ? h(
        'section.join-search',
        { id: 'salas', 'aria-labelledby': 'salas-title', dataset: { phase } },
        h(
          'div.panel-head',
          null,
          h('h2', { id: 'salas-title' }, icon('radar'), 'Salas por perto'),
          h(
            'button.compact.ghost.refresh-btn',
            { type: 'button', onclick: restartSearch, 'aria-label': 'Atualizar a busca de salas' },
            icon('refresh'),
            h('span.refresh-label', { 'aria-hidden': 'true' }, 'Atualizar')
          )
        ),
        searchStatus,
        radar,
        joinHelp,
        roomsBlock
      )
    : h(
        // Navegador (host Node): como na 3.2.1 — sem busca, a sala servida por este endereço.
        'section.panel',
        { id: 'salas', 'aria-labelledby': 'salas-title', dataset: { phase } },
        h('div.panel-head', null, h('h2', { id: 'salas-title' }, icon('radar'), 'Salas por perto')),
        h(
          'p.muted.small',
          null,
          'A busca automática de salas funciona no app Android. No navegador, leia o QR code mostrado pelo host ou digite o endereço abaixo.'
        ),
        h(
          'button.primary.block',
          { type: 'button', id: 'join-this-room', onclick: () => (location.href = playerUrl('/', { name: ctx.getName(), theme: getPreference() })) },
          icon('enter'),
          'Entrar nesta sala'
        )
      );

  // App: uma coluna com hierarquia — o bloco da fase, o QR e o endereço recolhido. Em paisagem baixa
  // larga, QR + endereço ao lado. Navegador: os painéis da 3.2.1.
  const otherWays = NATIVE
    ? h('details.other-ways', null, h('summary', null, icon('keyboard'), 'Outras formas de entrar'), addressForm)
    : null;

  const el = h(
    'div.screen-body',
    null,
    roomsPanel,
    NATIVE
      ? h('div.join-side', null, qrButton ? h('div.join-actions', null, qrButton) : null, otherWays)
      : h(
          'div.join-side',
          null,
          qrButton ? h('section.panel.qr-panel', { 'aria-label': 'QR code' }, qrButton) : null,
          h('section.panel.address-panel', { 'aria-label': 'Endereço da sala' }, addressForm)
        )
  );

  return {
    el,
    title: 'Entrar na sala',
    enter() {
      active = true;
      addressError.textContent = '';
      if (otherWays) otherWays.open = false;
      // A lista (e o relógio da fase) recomeça do zero a cada vez que a etapa abre.
      if (NATIVE) restartSearch();
    },
    leave() {
      active = false;
      probeToken++;
      probing = false;
      stopPhaseTimer();
      if (NATIVE && discovery.knownNames().length) writeSeenRooms(discovery.knownNames());
      discovery.stop();
    },
    /** Página oculta. */
    pause() {
      stopPhaseTimer();
      discovery.stop();
    },
    /** Página visível de novo ou permissão de rede local concedida: recomeça do zero. */
    resume() {
      if (NATIVE && active) restartSearch();
    },
  };
}
