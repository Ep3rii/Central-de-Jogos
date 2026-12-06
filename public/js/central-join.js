// Etapa "Entrar na sala" da central: salas por perto (busca só aqui), QR code e endereço digitado.
// Montada pela casca (central.js) como { el, enter, leave, pause, resume }.
// Contrato: specs/005-navegacao-etapas/contracts/central-navigation.md › Busca de salas.
// QR e endereço digitado mantêm o comportamento da 3.1.0.
import { h, fill } from './ui.js';
import { icon, gameArt } from './icons.js';
import { listen } from './platform.js';
import { scannerSupported, openScanner } from './qr-scanner.js';
import { parseAddress, playerUrl } from './address.js';
import { createDiscovery, fetchRoomInfo, roomBase, hostForUrl } from './rooms-discovery.js';
import { searchStatusText, playerCountText } from './central-nav.js';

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

  const discovery = createDiscovery({
    server: ctx.server,
    listen,
    onChange: () => {
      if (active) renderRooms();
    },
  });

  function enterRoom(base) {
    location.href = playerUrl(base, { name: ctx.getName(), app: NATIVE });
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
        onclick: () => (r.status === 'ok' ? enterRoom(roomBase(r)) : probeAndEnter(roomBase(r), null)),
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
    const status = searchStatusText({ error, count: list.length });
    searchStatus.textContent = status;
    // Erro: até 2 linhas na tela; o texto completo fica no title (e inteiro para leitores de tela).
    searchStatus.classList.toggle('is-error', Boolean(error));
    if (error) searchStatus.title = status;
    else searchStatus.removeAttribute('title');
    // Só os nomes da busca atual (a última de Entrar), sem acumular salas que já fecharam.
    if (list.length) writeSeenRooms(discovery.knownNames());
    if (!list.length) {
      fill(
        roomsList,
        h(
          'div.rooms-empty',
          null,
          error ? null : h('p', null, 'Nenhuma sala encontrada ainda.'),
          h(
            'details.tips-box',
            null,
            h('summary', null, 'Não encontrou a sala?'),
            h(
              'ul.tips',
              null,
              h('li', null, 'Fique na mesma rede Wi‑Fi do host — ou conecte-se ao roteador (hotspot) do celular dele.'),
              h('li', null, 'O host precisa estar com o painel da sala aberto.'),
              h('li', null, 'Algumas redes (ex.: de visitantes) bloqueiam a busca: digite o endereço mostrado pelo host abaixo.')
            )
          )
        )
      );
      return;
    }
    fill(roomsList, list.map(roomCard));
  }

  /**
   * Confere se a sala responde antes de navegar: sem isso a WebView fica em branco (sem permissão de
   * rede local) ou mostra a página de erro do Chromium (endereço errado).
   */
  async function probeAndEnter(base, button) {
    if (!button && probing) return undefined; // toques repetidos num cartão de sala
    const token = ++probeToken;
    const label = button ? button.textContent : '';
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
      button.textContent = label;
    }
    // Saiu de Entrar (ou começou outra tentativa) enquanto a sala respondia: não navega.
    if (!active || token !== probeToken) return undefined;
    if (info) return enterRoom(base);
    let msg = 'A sala não respondeu. Confira o endereço e se você está na mesma rede Wi‑Fi do host.';
    const error = discovery.error();
    if (error && /rede local/i.test(error)) msg += ' Permita o acesso à rede local nas configurações do app.';
    addressError.textContent = msg;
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
          addressError.textContent = 'No app, use o endereço IP mostrado pelo host (ex.: 192.168.0.10:8080).';
          return true;
        }
        // Depois de fechar o leitor: confere /api/room antes de entrar.
        setTimeout(() => probeAndEnter(parsed.base, addressSubmit), 0);
        return true;
      },
      onClose: () => {
        if (!addressInput.value && qrButton) qrButton.focus({ preventScroll: true });
      },
    });
  }

  const qrButton = scannerSupported()
    ? h('button.block', { type: 'button', id: 'scan-qr', onclick: scanRoomQr }, icon('qr'), 'Ler QR code')
    : null;

  const roomsPanel = h(
    'section.panel',
    { id: 'salas', 'aria-labelledby': 'salas-title' },
    h(
      'div.panel-head',
      null,
      h('h2', { id: 'salas-title' }, icon('radar'), 'Salas por perto'),
      NATIVE
        ? h(
            'button.compact.ghost.refresh-btn',
            { type: 'button', onclick: () => discovery.restart(), 'aria-label': 'Atualizar a busca de salas' },
            icon('refresh'),
            h('span.refresh-label', { 'aria-hidden': 'true' }, 'Atualizar')
          )
        : null
    ),
    NATIVE
      ? [searchStatus, roomsList]
      : [
          h(
            'p.muted.small',
            null,
            'A busca automática de salas funciona no app Android. No navegador, leia o QR code mostrado pelo host ou digite o endereço abaixo.'
          ),
          // Central servida por um host Node.js: a tela do jogador desta sala.
          h(
            'button.primary.block',
            { type: 'button', id: 'join-this-room', onclick: () => (location.href = playerUrl('/', { name: ctx.getName() })) },
            icon('enter'),
            'Entrar nesta sala'
          ),
        ]
  );

  // Ordem: salas por perto, QR code, endereço (FR-007). Em paisagem baixa larga, QR + endereço ao
  // lado da lista.
  const el = h(
    'div.screen-body',
    null,
    roomsPanel,
    h(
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
      renderRooms();
      // A lista recomeça do zero a cada vez que a etapa abre.
      if (NATIVE) discovery.restart();
    },
    leave() {
      active = false;
      probeToken++;
      probing = false;
      if (NATIVE && discovery.knownNames().length) writeSeenRooms(discovery.knownNames());
      discovery.stop();
    },
    /** Página oculta. */
    pause() {
      discovery.stop();
    },
    /** Página visível de novo ou permissão de rede local concedida: recomeça do zero. */
    resume() {
      if (NATIVE) discovery.restart();
    },
  };
}
