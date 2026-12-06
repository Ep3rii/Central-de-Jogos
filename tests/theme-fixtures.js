// Utilitários compartilhados pelos testes do tema (feature 007, T002).
// Não é um arquivo de teste (o `node --test` só roda `*.test.js`).
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
export const BOOT_PATH = join(ROOT, 'public', 'js', 'theme-boot.js');

/**
 * `localStorage`/`sessionStorage` falso. `throws: true` faz `getItem`/`setItem`/`removeItem` lançarem
 * (modo privado, cota cheia); `throws: 'set'` só a escrita. `initial` é um objeto chave → valor.
 */
export function fakeStorage({ throws = false, initial = {} } = {}) {
  const data = new Map(Object.entries(initial).map(([k, v]) => [k, String(v)]));
  const fail = (op) => {
    if (throws === true || throws === op) throw new Error(`storage ${op} bloqueado`);
  };
  return {
    data,
    getItem(k) {
      fail('get');
      return data.has(k) ? data.get(k) : null;
    },
    setItem(k, v) {
      fail('set');
      data.set(k, String(v));
    },
    removeItem(k) {
      fail('set');
      data.delete(k);
    },
  };
}

/**
 * `window.matchMedia` falso para `(prefers-color-scheme: dark)`. `dark === null` → sem `matchMedia`
 * (devolve `undefined`). `legacy: true` → só `addListener`/`removeListener` (WebViews antigas).
 * `mm.fire(dark)` muda o valor e dispara `change` em todas as listas abertas.
 */
export function fakeMatchMedia(dark, { legacy = false } = {}) {
  if (dark === null || dark === undefined) return undefined;
  const state = { dark: Boolean(dark) };
  const lists = [];
  function matchMedia(query) {
    const listeners = new Set();
    const mql = {
      media: String(query),
      get matches() {
        return /prefers-color-scheme:\s*dark/.test(String(query)) ? state.dark : !state.dark;
      },
      addListener(cb) {
        listeners.add(cb);
      },
      removeListener(cb) {
        listeners.delete(cb);
      },
      _listeners: listeners,
    };
    if (!legacy) {
      mql.addEventListener = (type, cb) => {
        if (type === 'change') listeners.add(cb);
      };
      mql.removeEventListener = (type, cb) => {
        if (type === 'change') listeners.delete(cb);
      };
    }
    lists.push(mql);
    return mql;
  }
  matchMedia.fire = (next) => {
    state.dark = Boolean(next);
    for (const mql of lists) {
      for (const cb of [...mql._listeners]) cb({ matches: mql.matches, media: mql.media });
    }
  };
  matchMedia.listenerCount = () => lists.reduce((n, l) => n + l._listeners.size, 0);
  return matchMedia;
}

/**
 * `document` falso: raiz com `dataset`, `style`, `setAttribute`/`getAttribute` e um
 * `meta[name="theme-color"]`. `throws: true` faz `documentElement` lançar (erro forçado).
 */
export function fakeDocument({ throws = false, metaContent = '#141b2d', meta = true } = {}) {
  const attrs = new Map();
  const dataset = {};
  const toKey = (name) => name.replace(/^data-/, '').replace(/-([a-z])/g, (_, c) => c.toUpperCase());
  const root = {
    dataset,
    style: { colorScheme: '', backgroundColor: '' },
    setAttribute(name, value) {
      attrs.set(name, String(value));
      if (name.startsWith('data-')) dataset[toKey(name)] = String(value);
    },
    getAttribute(name) {
      if (name.startsWith('data-') && dataset[toKey(name)] !== undefined) return dataset[toKey(name)];
      return attrs.has(name) ? attrs.get(name) : null;
    },
    removeAttribute(name) {
      attrs.delete(name);
      if (name.startsWith('data-')) delete dataset[toKey(name)];
    },
  };
  const metaEl = meta
    ? {
        _content: metaContent,
        getAttribute(n) {
          return n === 'content' ? this._content : n === 'name' ? 'theme-color' : null;
        },
        setAttribute(n, v) {
          if (n === 'content') this._content = String(v);
        },
        get content() {
          return this._content;
        },
        set content(v) {
          this._content = String(v);
        },
      }
    : null;
  const doc = {
    root,
    meta: metaEl,
    querySelector(sel) {
      return /theme-color/.test(String(sel)) ? metaEl : null;
    },
  };
  Object.defineProperty(doc, 'documentElement', {
    enumerable: true,
    get() {
      if (throws) throw new Error('document indisponível');
      return root;
    },
  });
  return doc;
}

/** `location` falso com `search` (com ou sem `?`). */
export function fakeLocation(search = '') {
  const s = search && !String(search).startsWith('?') ? `?${search}` : String(search || '');
  return { search: s, href: `http://localhost/${s}`, pathname: '/' };
}

/**
 * Janela falsa para `theme.js` (`initTheme(win)`): um `EventTarget` com os objetos acima.
 * `local`/`session`: um `fakeStorage`, `'throws'` (acessar a propriedade lança) ou `null` (ausente).
 */
export function fakeWindow({
  local = fakeStorage(),
  session = fakeStorage(),
  matchMedia = fakeMatchMedia(false),
  document = fakeDocument(),
  location = fakeLocation(''),
  systemDark,
  booted,
  bridge,
} = {}) {
  const win = new EventTarget();
  defineStorage(win, 'localStorage', local);
  defineStorage(win, 'sessionStorage', session);
  if (matchMedia) win.matchMedia = matchMedia;
  win.document = document;
  win.location = location;
  if (systemDark !== undefined) win.__juntaaiSystemDark = systemDark;
  if (booted !== undefined) win.__juntaaiTheme = booted;
  if (bridge) win.JuntaAiTheme = bridge;
  return win;
}

/** Ponte `JuntaAiTheme` falsa: grava as mensagens recebidas. */
export function fakeBridge() {
  const messages = [];
  return { messages, postMessage: (m) => messages.push(m) };
}

function defineStorage(target, name, value) {
  if (value === null || value === undefined) return;
  if (value === 'throws') {
    Object.defineProperty(target, name, {
      configurable: true,
      enumerable: true,
      get() {
        throw new Error(`${name} bloqueado`);
      },
    });
    return;
  }
  target[name] = value;
}

let bootSource = null;

/**
 * Executa `public/js/theme-boot.js` num contexto `node:vm` com os objetos falsos e devolve os
 * efeitos gravados. `ctx` aceita `local`, `session` (como em `fakeWindow`), `matchMedia`,
 * `systemDark` (valor de `window.__juntaaiSystemDark`; omitido = ausente), `search` ou `location`,
 * e `document`.
 */
export function runBoot(ctx = {}) {
  if (bootSource === null) bootSource = readFileSync(BOOT_PATH, 'utf8');
  const doc = ctx.document || fakeDocument();
  const local = 'local' in ctx ? ctx.local : fakeStorage();
  const session = 'session' in ctx ? ctx.session : fakeStorage();
  const sandbox = {};
  sandbox.window = sandbox;
  sandbox.self = sandbox;
  sandbox.document = doc;
  sandbox.location = ctx.location || fakeLocation(ctx.search || '');
  sandbox.URLSearchParams = URLSearchParams;
  defineStorage(sandbox, 'localStorage', local);
  defineStorage(sandbox, 'sessionStorage', session);
  if (ctx.matchMedia) sandbox.matchMedia = ctx.matchMedia;
  if ('systemDark' in ctx) sandbox.__juntaaiSystemDark = ctx.systemDark;
  vm.createContext(sandbox);
  let threw = null;
  try {
    vm.runInContext(bootSource, sandbox, { filename: 'theme-boot.js' });
  } catch (err) {
    threw = err;
  }
  const root = doc.root;
  return {
    threw,
    theme: root.getAttribute('data-theme'),
    preference: root.getAttribute('data-theme-pref'),
    colorScheme: root.style.colorScheme,
    backgroundColor: root.style.backgroundColor,
    themeColor: doc.meta ? doc.meta.content : null,
    juntaaiTheme: sandbox.__juntaaiTheme ? { ...sandbox.__juntaaiTheme } : sandbox.__juntaaiTheme,
    local,
    session,
  };
}
