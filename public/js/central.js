// Central (tela inicial do app): nome, catálogo de jogos, salas na rede e entrada por endereço.
import { h, fill, toast } from './ui.js';
import { icon, mascot, gameArt } from './icons.js';
import { catalog } from '../core/games/index.js';
import { isNative, getLocalServer, getAppPlugin, listen, NAME_KEY, savedName, uniqueRoomName } from './platform.js';
import { scannerSupported, openScanner, scannerOpen, closeScanner } from './qr-scanner.js';
import { parseAddress, playerUrl } from './address.js';

const NATIVE = isNative();
const app = document.getElementById('app');
const ROOM_TIMEOUT_MS = 3000;
const ROOM_REFRESH_MS = 8000;
/** Consultas seguidas sem resposta até a sala sair da lista. */
const ROOM_MAX_FAILS = 3;

// ---------- nome ----------

const nameInput = h('input', {
  id: 'my-name',
  maxlength: 20,
  autocomplete: 'nickname',
  enterkeyhint: 'done',
  placeholder: 'Como a galera te chama?',
  value: savedName(),
});
const nameError = h('p.form-error', { id: 'my-name-error', role: 'alert' });
nameInput.addEventListener('input', () => {
  if (nameInput.value.trim()) {
    nameError.textContent = '';
    nameInput.removeAttribute('aria-invalid');
  }
  try {
    localStorage.setItem(NAME_KEY, nameInput.value.trim());
  } catch {
    /* ignorado */
  }
});
nameInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') nameInput.blur();
});
const currentName = () => nameInput.value.trim();

const namePanel = h(
  'div.name-field',
  null,
  h('label.field', { for: 'my-name' }, h('span', null, icon('user'), 'Seu nome')),
  nameInput,
  nameError,
  h('p.field-hint', null, 'Aparece para a galera e dá nome à sua sala.')
);

// ---------- catálogo ----------

function playersText(g) {
  if (!g.minPlayers && !g.maxPlayers) return null;
  if (g.maxPlayers && g.maxPlayers >= 100) return `${g.minPlayers || 1}+ jogadores`;
  return `${g.minPlayers || 1}–${g.maxPlayers} jogadores`;
}

/** Nomes das salas já vistas na rede (o anunciado e o informado por /api/room). */
function knownRoomNames() {
  const names = [];
  for (const r of rooms.values()) {
    names.push(r.name);
    if (r.info && r.info.roomName) names.push(r.info.roomName);
  }
  return names;
}

function createRoom(game) {
  const name = currentName();
  if (!name) {
    // A sala leva o nome de quem a cria ("Sala de Ana"): sem nome, todas seriam iguais na lista.
    nameError.textContent = 'Digite seu nome para criar uma sala.';
    nameInput.setAttribute('aria-invalid', 'true');
    nameInput.setAttribute('aria-describedby', nameError.id);
    namePanel.scrollIntoView({ behavior: 'smooth', block: 'center' });
    nameInput.focus({ preventScroll: true });
    return;
  }
  try {
    localStorage.setItem(NAME_KEY, name);
  } catch {
    /* ignorado */
  }
  const qs = new URLSearchParams({ game: game.id });
  if (NATIVE) qs.set('room', uniqueRoomName(`Sala de ${name}`, knownRoomNames()));
  // replace: o "voltar" a partir do painel nunca reabre uma página que cria sala.
  location.replace(NATIVE ? `/host.html?${qs}` : `/host?${qs}`);
}

function joinGame() {
  if (NATIVE) {
    roomsPanel.scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (!rooms.size) setTimeout(() => addressInput.focus(), 350);
    return;
  }
  // Navegador servido por um host Node.js: a tela do jogador desta sala.
  location.href = playerUrl('/', { name: currentName() });
}

const games = catalog();
let selectedGame = games[0] || null;
const gameButtons = new Map();
const createLabel = h('span');
const createBtn = h('button.primary.big.block', { type: 'button', id: 'create-room', onclick: () => selectedGame && createRoom(selectedGame) }, icon('plus'), createLabel);
const joinCount = h('span.join-count');
const joinBtn = h('button.block.join-btn', { type: 'button', onclick: () => joinGame(selectedGame) }, icon('enter'), h('span', null, 'Entrar numa sala'), joinCount);

function selectGame(g) {
  selectedGame = g;
  for (const [id, btn] of gameButtons) btn.setAttribute('aria-pressed', String(id === g.id));
  createLabel.textContent = games.length > 1 ? `Criar sala de ${g.name}` : 'Criar sala';
  createBtn.disabled = false;
}

const catalogPanel = h(
  'section.section',
  { 'aria-labelledby': 'jogos-title' },
  h('h2', { id: 'jogos-title' }, icon('games'), 'Escolha o jogo'),
  h(
    'div.app-games',
    { role: 'group', 'aria-label': 'Jogos disponíveis' },
    games.map((g) => {
      const btn = h(
        'button.app-game',
        { type: 'button', 'aria-pressed': 'false', onclick: () => selectGame(g) },
        h('span.app-game-check', { 'aria-hidden': 'true' }, icon('check')),
        gameArt(g),
        h('span.app-game-name', null, g.name),
        playersText(g) ? h('span.app-game-meta', null, icon('users'), playersText(g)) : null,
        h('span.app-game-desc', null, g.description)
      );
      gameButtons.set(g.id, btn);
      return btn;
    }),
    h(
      'div.app-game.soon',
      { 'aria-disabled': 'true' },
      h('span.game-art.soon-art', { 'aria-hidden': 'true' }, icon('sparkles')),
      h('span.app-game-name', null, 'Mais jogos'),
      h('span.app-game-desc', null, 'Em breve na central.')
    )
  )
);

const actionBar = h('div.action-bar', null, h('div.action-bar-inner', null, createBtn, joinBtn));
if (selectedGame) selectGame(selectedGame);
else {
  createLabel.textContent = 'Criar sala';
  createBtn.disabled = true;
}

// ---------- salas na rede ----------

/** name -> { name, host, port, info, status: 'loading'|'ok'|'error', seq } */
const rooms = new Map();
const roomsList = h('div.rooms');
const searchStatus = h('p.muted.small', { role: 'status', 'aria-live': 'polite', style: { margin: '0 0 12px' } });
let discoveryError = null;

function hostForUrl(host) {
  return String(host).includes(':') ? `[${host}]` : host;
}

function roomBase(r) {
  return `http://${hostForUrl(r.host)}${Number(r.port) === 80 ? '' : `:${r.port}`}/`;
}

function enterRoom(base) {
  const name = currentName();
  try {
    if (name) localStorage.setItem(NAME_KEY, name);
  } catch {
    /* ignorado */
  }
  location.href = playerUrl(base, { name, app: NATIVE });
}

async function fetchRoom(entry) {
  const seq = (entry.seq = (entry.seq || 0) + 1);
  const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
  const timer = setTimeout(() => ctrl && ctrl.abort(), ROOM_TIMEOUT_MS);
  let info = null;
  try {
    const res = await fetch(`${roomBase(entry)}api/room`, { cache: 'no-store', signal: ctrl ? ctrl.signal : undefined });
    const data = await res.json();
    if (data && data.ok && data.app === 'central-de-jogos') info = data;
  } catch {
    info = null;
  } finally {
    clearTimeout(timer);
  }
  if (rooms.get(entry.name) !== entry || entry.seq !== seq) return; // sala sumiu ou consulta mais nova
  entry.fails = info ? 0 : (entry.fails || 0) + 1;
  if (entry.fails >= ROOM_MAX_FAILS) {
    // Sala fechada sem aviso de "serviceLost" (ex.: celular do host desligou).
    rooms.delete(entry.name);
    renderRooms();
    return;
  }
  const status = info ? 'ok' : 'error';
  const changed = status !== entry.status || JSON.stringify(info) !== JSON.stringify(entry.info);
  entry.info = info;
  entry.status = status;
  if (changed) renderRooms();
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
      'aria-label': `Entrar em ${title}. ${line}${info ? `. ${info.players} jogador(es)` : ''}`,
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
  joinCount.textContent = rooms.size ? ` · ${rooms.size} por perto` : '';
  searchStatus.textContent = discoveryError
    ? `Busca automática indisponível: ${discoveryError}`
    : rooms.size
      ? `${rooms.size} sala(s) encontrada(s). Toque para entrar.`
      : 'Procurando salas na rede…';
  if (!rooms.size) {
    fill(
      roomsList,
      h(
        'div.rooms-empty',
        null,
        h('p', null, 'Nenhuma sala encontrada ainda.'),
        h(
          'ul.tips',
          null,
          h('li', null, 'Fique na mesma rede Wi‑Fi do host — ou conecte-se ao roteador (hotspot) do celular dele.'),
          h('li', null, 'O host precisa estar com o painel da sala aberto.'),
          h('li', null, 'Algumas redes (ex.: de visitantes) bloqueiam a busca: digite o endereço mostrado pelo host abaixo.')
        )
      )
    );
    return;
  }
  const list = Array.from(rooms.values()).sort((a, b) => a.name.localeCompare(b.name));
  fill(roomsList, list.map(roomCard));
}

const server = NATIVE ? getLocalServer() : null;
let discovering = false;
const listenerHandles = [];
let refreshTimer = null;

async function startDiscovery() {
  if (!server || discovering) return;
  discovering = true;
  discoveryError = null;
  renderRooms();
  try {
    await server.startDiscovery();
  } catch (err) {
    discovering = false;
    discoveryError = (err && err.message) || 'erro desconhecido';
    renderRooms();
    return;
  }
  // A página pode ter sido ocultada (stopDiscovery) enquanto esperávamos.
  if (!discovering || document.visibilityState !== 'visible') return;
  clearInterval(refreshTimer);
  refreshTimer = setInterval(() => {
    for (const r of rooms.values()) fetchRoom(r);
  }, ROOM_REFRESH_MS);
}

function stopDiscovery() {
  clearInterval(refreshTimer);
  refreshTimer = null;
  if (!server || !discovering) return;
  discovering = false;
  Promise.resolve(server.stopDiscovery()).catch(() => {});
}

async function restartDiscovery() {
  stopDiscovery();
  rooms.clear();
  renderRooms();
  await startDiscovery();
}

if (server) {
  listenerHandles.push(
    listen(server, 'serviceFound', (s) => {
      if (!s || !s.name || !s.host || !s.port) return;
      const prev = rooms.get(s.name);
      if (prev && prev.host === s.host && Number(prev.port) === Number(s.port)) return;
      const entry = { name: String(s.name), host: String(s.host).replace(/^\//, ''), port: Number(s.port), info: null, status: 'loading' };
      rooms.set(entry.name, entry);
      renderRooms();
      fetchRoom(entry);
    }),
    listen(server, 'serviceLost', (s) => {
      if (s && rooms.delete(s.name)) renderRooms();
    }),
    listen(server, 'discoveryFailed', (e) => {
      discovering = false;
      clearInterval(refreshTimer);
      discoveryError = `não foi possível iniciar a busca (código ${e && e.errorCode !== undefined ? e.errorCode : '?'})`;
      renderRooms();
    })
  );
}

/**
 * Confere se a sala responde antes de navegar: sem isso a WebView fica em branco (sem permissão de
 * rede local) ou mostra a página de erro do Chromium (endereço errado).
 */
async function probeAndEnter(base, button) {
  const label = button ? button.textContent : '';
  if (button) {
    button.disabled = true;
    button.textContent = 'Entrando…';
  }
  addressError.textContent = '';
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ROOM_TIMEOUT_MS);
  let ok = false;
  try {
    const res = await fetch(`${base}api/room`, { cache: 'no-store', signal: ctrl.signal });
    const data = await res.json();
    ok = Boolean(data && data.ok && data.app === 'central-de-jogos');
  } catch {
    ok = false;
  } finally {
    clearTimeout(timer);
    if (button) {
      button.disabled = false;
      button.textContent = label;
    }
  }
  if (ok) return enterRoom(base);
  let msg = 'A sala não respondeu. Confira o endereço e se você está na mesma rede Wi‑Fi do host.';
  if (discoveryError && /rede local/i.test(discoveryError)) msg += ' Permita o acesso à rede local nas configurações do app.';
  addressError.textContent = msg;
  if (!button) roomsPanel.scrollIntoView({ behavior: 'smooth', block: 'end' });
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
// Rodapé fixo some enquanto o teclado está aberto (reserva para WebViews sem :has()).
document.addEventListener('focusin', (e) => {
  if (e.target instanceof HTMLInputElement) document.body.classList.add('typing');
});
document.addEventListener('focusout', () => {
  setTimeout(() => {
    if (!(document.activeElement instanceof HTMLInputElement)) document.body.classList.remove('typing');
  }, 0);
});
// Fechar o teclado pelo botão "voltar" não tira o foco do campo: quando a área visível volta ao
// tamanho cheio, tiramos o foco para o rodapé reaparecer.
if (window.visualViewport) {
  let fullHeight = window.visualViewport.height;
  window.visualViewport.addEventListener('resize', () => {
    const h = window.visualViewport.height;
    if (h > fullHeight) fullHeight = h;
    const el = document.activeElement;
    if (h >= fullHeight - 60 && el instanceof HTMLInputElement) el.blur();
  });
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

/** No app só endereços IP abrem dentro da WebView (nomes abririam o navegador externo). */
function usableInApp(parsed) {
  return !NATIVE || /^\d{1,3}(\.\d{1,3}){3}$/.test(parsed.host);
}

// ---------- QR code ----------

/** Lê o QR do convite do host e segue o mesmo caminho do endereço digitado. */
function scanRoomQr() {
  addressError.textContent = '';
  openScanner({
    accept: (text) => {
      const parsed = parseAddress(text);
      if (!parsed || !/^https?:\/\//i.test(String(text).trim())) return false;
      if (!usableInApp(parsed)) {
        // QR de um host anunciado por nome (ex.: host Node): explica em vez de dizer que não é uma sala.
        addressInput.value = `${parsed.host}:${parsed.port}`;
        addressError.textContent = 'No app, use o endereço IP mostrado pelo host (ex.: 192.168.0.10:8080).';
        return true;
      }
      addressInput.value = `${parsed.host}:${parsed.port}`;
      // Depois de fechar o leitor: confere /api/room antes de entrar.
      setTimeout(() => probeAndEnter(parsed.base, addressSubmit), 0);
      return true;
    },
    onClose: () => {
      if (!addressInput.value) qrButton.focus({ preventScroll: true });
    },
  });
}

const qrButton = scannerSupported()
  ? h('button.block', { type: 'button', id: 'scan-qr', onclick: scanRoomQr }, icon('qr'), 'Ler QR code')
  : null;

const roomsPanel = h(
  'section.panel',
  { id: 'salas' },
  h(
    'div.panel-head',
    null,
    h('h2', null, icon('radar'), 'Salas por perto'),
    NATIVE ? h('button.compact.ghost', { type: 'button', onclick: () => restartDiscovery(), 'aria-label': 'Procurar salas de novo' }, icon('refresh'), 'Atualizar') : null
  ),
  NATIVE
    ? [searchStatus, roomsList]
    : h(
        'p.muted.small',
        null,
        'A busca automática de salas funciona no app Android. No navegador, leia o QR code mostrado pelo host ou digite o endereço abaixo.'
      ),
  qrButton ? h('div', { style: { marginTop: '16px' } }, qrButton) : null,
  h('div', { style: { marginTop: '16px' } }, addressForm)
);

// ---------- montagem ----------

fill(
  app,
  h(
    'div.central',
    null,
    h(
      'header.central-hero',
      null,
      h(
        'div.hero-top',
        null,
        mascot('mascot hero-mascot'),
        h(
          'div.hero-text',
          null,
          h('h1.wordmark', null, 'Junta', h('span', null, 'Aí')),
          h('p', null, 'Jogos em grupo no celular, na mesma rede.')
        )
      ),
      h('p.net-chip', null, icon('network'), h('span', null, h('strong', null, 'Rede local'), ' · funciona sem internet')),
      namePanel
    ),
    catalogPanel,
    roomsPanel
  ),
  actionBar
);
renderRooms();

// Aviso ao voltar de uma sala (?aviso=closed|kicked|left), vindo da tela do jogador.
{
  const AVISOS = {
    closed: ['A sala foi encerrada pelo host.', 'info'],
    kicked: ['Você foi removido da sala pelo host.', 'error'],
    left: ['Você saiu da sala.', 'info'],
  };
  const params = new URLSearchParams(location.search);
  const aviso = AVISOS[params.get('aviso')];
  if (aviso) {
    history.replaceState(null, '', location.pathname);
    const banner = h(
      'div.notice-banner',
      { role: 'alert' },
      h('span', null, aviso[0]),
      h('button.icon-btn', { type: 'button', 'aria-label': 'Fechar aviso', onclick: () => banner.remove() }, icon('close'))
    );
    app.prepend(banner);
    toast(aviso[0], aviso[1], 5000);
  }
}

if (server) {
  startDiscovery();
  document.addEventListener('visibilitychange', () => {
    // Ao voltar, recomeça do zero: salas fechadas enquanto o app estava em segundo plano somem.
    if (document.visibilityState === 'visible') restartDiscovery();
    else stopDiscovery();
  });
  // Android 17+: o app pede a permissão de rede local ao abrir; quando concedida, busca de novo.
  window.addEventListener('localnetworkgranted', () => restartDiscovery());
  // "Voltar" na central: minimiza o app (sem isso o botão não faz nada).
  const appPlugin = getAppPlugin();
  if (appPlugin) {
    listenerHandles.push(
      listen(appPlugin, 'backButton', () => {
        if (scannerOpen()) {
          closeScanner();
          return;
        }
        if (appPlugin.minimizeApp) appPlugin.minimizeApp();
        else appPlugin.exitApp();
      })
    );
  }
  window.addEventListener('pagehide', () => {
    stopDiscovery();
    for (const p of listenerHandles) p.then((hd) => hd.remove());
  });
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) location.reload(); // ouvintes foram removidos no pagehide
  });
}
