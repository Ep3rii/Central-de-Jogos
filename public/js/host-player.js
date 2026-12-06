// P7 — o host também joga no mesmo aparelho.
// O painel do host entra na própria sala como mais um jogador (mesmo transporte do painel: rede no
// navegador, em processo no app). O servidor trata esse jogador como qualquer outro: valida as
// jogadas normalmente (no Bingo, confere o BINGO; nos jogos de turnos, ele senta numa mesa).
import { h, fill, toast, vibrate } from './ui.js';
import { mascot } from './icons.js';
import { post, connect } from './net.js';
import { createGameSlot } from './games.js';

const PID_STORE = 'juntaai.hostPlayerPid';

/**
 * @param {object} opts
 * @param {HTMLElement} opts.root            onde a tela do jogador é montada
 * @param {(playing: boolean) => void} opts.onChange  avisado quando entra/sai do jogo
 */
export function createHostPlayer({ root, onChange, persist = true }) {
  // No app, a sala vive dentro da página do painel: recarregar cria uma sala nova, então não há o
  // que retomar (persist=false). No navegador (host Node), a sala continua e o jogador volta.
  if (!persist) sessionStorage.removeItem(PID_STORE);
  let pid = sessionStorage.getItem(PID_STORE) || null;
  let retryTimer = null;
  let me = null;
  let lobby = null;
  let conn = null;
  let hasGame = false;

  const waiting = h('div.panel.host-play-wait', null);
  const slotEl = h('div');
  root.append(waiting, slotEl);

  const slot = createGameSlot(slotEl, (gameId) => ({
    role: 'player',
    get me() {
      return me;
    },
    send: (type, payload) =>
      post('/api/action', { as: 'player', pid, scope: 'game', type, payload }).then((d) => d.result),
    toast,
    lobby: () => lobby,
    vibrate,
    speak: () => {},
    gameId,
    // Tela do jogador embutida no painel do host: o painel já faz as comemorações e a narração.
    embedded: true,
  }));

  function renderWaiting() {
    waiting.hidden = hasGame;
    if (hasGame) return;
    fill(
      waiting,
      mascot('mascot', 'esperando', { halo: true }),
      h('p', null, me ? `Você está na sala como ${me.name}.` : 'Entrando na sala…'),
      h('p.muted.small', null, 'Quando o jogo começar, sua tela de jogo aparece aqui.')
    );
  }

  function stop(message) {
    clearTimeout(retryTimer);
    if (conn) conn.close();
    conn = null;
    pid = null;
    me = null;
    hasGame = false;
    sessionStorage.removeItem(PID_STORE);
    slot.set(null);
    renderWaiting();
    if (message) toast(message, 'info');
    onChange(false);
  }

  function onMessage(msg) {
    switch (msg.type) {
      case 'state':
        me = msg.you;
        lobby = msg.lobby;
        hasGame = Boolean(msg.game);
        slot.set(msg.game || null);
        renderWaiting();
        break;
      case 'event':
        slot.event(msg.gameId, msg.event);
        break;
      case 'unknown':
        stop('Você não está mais jogando nesta sala.');
        break;
      case 'kicked':
        stop('Seu jogador foi removido da sala.');
        break;
      case 'closed':
        stop();
        break;
      default:
        break;
    }
  }

  function onStatus(state) {
    // Conexão caiu (ex.: aparelho suspenso): tenta de novo enquanto ainda estiver jogando.
    if (state === 'offline' && pid) {
      clearTimeout(retryTimer);
      retryTimer = setTimeout(() => {
        if (pid) open();
      }, 2000);
    }
  }

  function open() {
    clearTimeout(retryTimer);
    if (conn) conn.close();
    conn = connect({ as: 'player', pid, onMessage, onStatus });
  }

  return {
    get playing() {
      return Boolean(pid);
    },
    get name() {
      return me ? me.name : null;
    },
    /** Entra na sala como jogador com o nome informado. */
    async join(name) {
      const res = await post('/api/join', { name, pid: pid || undefined });
      pid = res.pid;
      sessionStorage.setItem(PID_STORE, pid);
      renderWaiting();
      open();
      onChange(true);
      return res.name;
    },
    /** Sai da sala como jogador (o painel do host continua). */
    async leave() {
      if (pid) {
        try {
          await post('/api/action', { as: 'player', pid, scope: 'lobby', type: 'leave' });
        } catch {
          /* sai localmente mesmo assim */
        }
      }
      stop();
    },
    /** Retoma o jogador depois de recarregar o painel (mesma aba). */
    resume() {
      if (!pid) return false;
      renderWaiting();
      open();
      onChange(true);
      return true;
    },
  };
}
