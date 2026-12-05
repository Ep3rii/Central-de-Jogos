// Carrega e monta o módulo cliente do jogo ativo (public/games/<id>/client.js).
import { h, clear } from './ui.js';

/**
 * @param {HTMLElement} root   contêiner onde o jogo será montado
 * @param {(gameId:string) => object} makeApi  cria o objeto `api` do contrato de plugin
 */
export function createGameSlot(root, makeApi) {
  let current = null; // { id, handle, view, css, token }

  function unmount() {
    if (!current) return;
    try {
      if (current.handle && current.handle.unmount) current.handle.unmount();
    } catch (err) {
      console.error(err);
    }
    if (current.css) current.css.remove();
    current = null;
    clear(root);
  }

  async function set(game) {
    if (!game) return unmount();
    if (current && current.id === game.id) {
      current.view = game.view;
      if (current.handle) safeUpdate(current);
      return undefined;
    }
    unmount();
    const token = {};
    const css = h('link', { rel: 'stylesheet', href: `/games/${game.id}/style.css` });
    document.head.append(css);
    current = { id: game.id, handle: null, view: game.view, css, token };
    const el = h('div.game-root');
    root.append(el);
    let mod;
    try {
      mod = await import(`/games/${encodeURIComponent(game.id)}/client.js`);
    } catch (err) {
      console.error(err);
      if (current && current.token === token) {
        el.append(h('p.empty', null, 'Não foi possível carregar este jogo. Recarregue a página.'));
      }
      return undefined;
    }
    if (!current || current.token !== token) return undefined; // trocou de jogo enquanto carregava
    current.handle = mod.mount(el, makeApi(game.id));
    safeUpdate(current);
    return undefined;
  }

  function safeUpdate(c) {
    try {
      c.handle.update(c.view);
    } catch (err) {
      console.error(err);
    }
  }

  function event(gameId, ev) {
    if (current && current.id === gameId && current.handle && current.handle.onEvent) {
      try {
        current.handle.onEvent(ev);
      } catch (err) {
        console.error(err);
      }
    }
  }

  return { set, event, unmount, get activeId() { return current ? current.id : null; } };
}
