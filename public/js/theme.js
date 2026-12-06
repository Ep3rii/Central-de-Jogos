// Tema claro e escuro (feature 007): preferência do aparelho, tema efetivo e eventos.
// Contrato: specs/007-tema-claro-escuro/contracts/appearance-ui.md › public/js/theme.js.
// Espelho: public/js/theme-boot.js decide igual antes da primeira pintura (teste de paridade).
// Nada de rede e nenhuma transição de cor: a troca é instantânea.

export const THEME_KEY = 'juntaai.theme';
export const PREFERENCES = ['auto', 'light', 'dark'];
/** Única cópia JS dos valores de `--bg` (exceção registrada em contracts/theme-tokens.md). */
export const THEME_BG = { light: '#f4f1ea', dark: '#141b2d' };

const DARK_QUERY = '(prefers-color-scheme: dark)';

// ---------- funções puras ----------

/** Valor guardado → `'auto' | 'light' | 'dark'`; ausente, inválido ou desconhecido = `auto`. */
export function parsePreference(raw) {
  return raw === 'light' || raw === 'dark' || raw === 'auto' ? raw : 'auto';
}

/** `systemDark`: `true | false | null` (qualquer não booleano vale como `null`, sem informação). */
export function resolveTheme(pref, systemDark) {
  const p = parsePreference(pref);
  if (p === 'light' || p === 'dark') return p;
  return systemDark === true ? 'dark' : 'light';
}

/** `'?theme=dark'` → `'dark'` (também `light` e `auto`); inválido, repetido ou ausente → `null`. */
export function preferenceFromUrl(search) {
  if (typeof search !== 'string' || typeof URLSearchParams !== 'function') return null;
  try {
    const values = new URLSearchParams(search).getAll('theme');
    if (values.length !== 1) return null;
    return values[0] === 'auto' || values[0] === 'light' || values[0] === 'dark' ? values[0] : null;
  } catch {
    return null;
  }
}

/** Primeira leitura válida (`localStorage` › `sessionStorage`); senão `auto`. Nunca lança. */
export function readPreference(storages) {
  for (const s of Array.isArray(storages) ? storages : []) {
    try {
      const v = s ? s.getItem(THEME_KEY) : null;
      if (v === 'auto' || v === 'light' || v === 'dark') return v;
    } catch {
      /* armazenamento bloqueado: tenta o próximo */
    }
  }
  return 'auto';
}

/**
 * Grava no primeiro armazenamento que aceitar; `false` se nenhum aceitou. Nunca lança. Quem recusa
 * a gravação tem o valor antigo apagado (se der), para não vencer a leitura seguinte.
 */
export function writePreference(storages, pref) {
  const p = parsePreference(pref);
  for (const s of Array.isArray(storages) ? storages : []) {
    try {
      if (!s) continue;
      s.setItem(THEME_KEY, p);
      return true;
    } catch {
      // Cota cheia com leitura ainda funcionando: apaga o valor antigo para ele não voltar na
      // próxima leitura (localStorage vem antes de sessionStorage).
      try {
        s.removeItem(THEME_KEY);
      } catch {
        /* ignorado */
      }
    }
  }
  return false;
}

// ---------- estado da página ----------

let state = null;
const subscribers = new Set();
const systemSubscribers = new Set();

function safe(fn, fallback = null) {
  try {
    return fn();
  } catch {
    return fallback;
  }
}

function storagesOf(win) {
  return [safe(() => win.localStorage), safe(() => win.sessionStorage)];
}

function readSystemDark(win, mql) {
  if (typeof win.__juntaaiSystemDark === 'boolean') return win.__juntaaiSystemDark;
  if (mql) return safe(() => Boolean(mql.matches), null);
  return null;
}

function applyTargets(win, theme, preference) {
  try {
    const root = win.document.documentElement;
    root.setAttribute('data-theme', theme);
    root.setAttribute('data-theme-pref', preference);
    root.style.colorScheme = theme;
    // O fundo inline do theme-boot.js só cobre o intervalo antes do CSS; daqui em diante vem do CSS.
    root.style.backgroundColor = '';
  } catch {
    /* sem documento: o estado continua valendo na memória */
  }
  try {
    const meta = win.document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', THEME_BG[theme]);
  } catch {
    /* ignorado */
  }
  try {
    win.__juntaaiTheme = { preference, theme };
  } catch {
    /* ignorado */
  }
}

function postToBars(win, theme) {
  try {
    if (win.JuntaAiTheme && typeof win.JuntaAiTheme.postMessage === 'function') win.JuntaAiTheme.postMessage(theme);
  } catch {
    /* ponte ausente ou quebrada: as barras ficam no modo do sistema */
  }
}

function notify(win, detail) {
  try {
    const CE = win.CustomEvent || globalThis.CustomEvent;
    if (CE && typeof win.dispatchEvent === 'function') win.dispatchEvent(new CE('juntaai:themechange', { detail: { ...detail } }));
  } catch {
    /* ignorado */
  }
  for (const cb of [...subscribers]) {
    try {
      cb({ ...detail });
    } catch {
      /* um ouvinte com erro não impede os outros */
    }
  }
}

/** Recalcula o tema; aplica e notifica só se mudou. */
function reapply() {
  if (!state) return;
  const theme = resolveTheme(state.preference, state.systemDark);
  if (theme === state.theme) {
    applyPreferenceAttr();
    return;
  }
  state.theme = theme;
  applyTargets(state.win, theme, state.preference);
  notify(state.win, { theme, preference: state.preference });
  postToBars(state.win, theme);
}

function applyPreferenceAttr() {
  try {
    state.win.document.documentElement.setAttribute('data-theme-pref', state.preference);
  } catch {
    /* ignorado */
  }
  try {
    state.win.__juntaaiTheme = { preference: state.preference, theme: state.theme };
  } catch {
    /* ignorado */
  }
}

function onSystem(dark) {
  if (!state || typeof dark !== 'boolean') return;
  const changed = state.systemDark !== dark;
  state.systemDark = dark;
  if (state.preference === 'auto') reapply();
  if (!changed) return;
  const systemTheme = dark ? 'dark' : 'light';
  for (const cb of [...systemSubscribers]) {
    try {
      cb(systemTheme);
    } catch {
      /* ignorado */
    }
  }
}

function detach() {
  if (!state) return;
  for (const off of state.cleanup) safe(off);
  state = null;
}

/**
 * Liga o tema da página: adota `window.__juntaaiTheme` (decidido pelo theme-boot.js) ou calcula,
 * aplica os alvos, envia o tema às barras do app e liga os ouvintes do sistema.
 */
export function initTheme(win = globalThis.window) {
  if (!win) return;
  if (state && state.win === win) return;
  detach();
  const mql = safe(() => (typeof win.matchMedia === 'function' ? win.matchMedia(DARK_QUERY) : null));
  const systemDark = readSystemDark(win, mql);
  const booted = safe(() => win.__juntaaiTheme);
  let preference;
  let theme;
  if (booted && PREFERENCES.includes(booted.preference) && (booted.theme === 'light' || booted.theme === 'dark')) {
    preference = booted.preference;
    theme = booted.theme;
  } else {
    preference = preferenceFromUrl(safe(() => win.location.search, '')) || readPreference(storagesOf(win));
    theme = resolveTheme(preference, systemDark);
  }
  state = { win, preference, theme, systemDark, cleanup: [] };
  applyTargets(win, theme, preference);

  if (mql) {
    const onChange = (e) => onSystem(Boolean(e && 'matches' in e ? e.matches : mql.matches));
    if (typeof mql.addEventListener === 'function') {
      mql.addEventListener('change', onChange);
      state.cleanup.push(() => mql.removeEventListener('change', onChange));
    } else if (typeof mql.addListener === 'function') {
      mql.addListener(onChange);
      state.cleanup.push(() => mql.removeListener(onChange));
    }
  }
  if (typeof win.addEventListener === 'function') {
    const onNative = (e) => onSystem(e && e.detail ? e.detail.dark : undefined);
    win.addEventListener('juntaai:systemtheme', onNative);
    state.cleanup.push(() => win.removeEventListener('juntaai:systemtheme', onNative));
  }
  postToBars(win, theme);
}

/** Preferência atual (`auto` antes de `initTheme`). */
export function getPreference() {
  return state ? state.preference : 'auto';
}

/** Tema efetivo atual (`light` antes de `initTheme`). */
export function getTheme() {
  return state ? state.theme : 'light';
}

/**
 * Tema que o Automático usaria agora (`'light' | 'dark'`), para o texto "agora: …" da Aparência.
 * Muda com o sistema mesmo quando a preferência é manual.
 */
export function getSystemTheme() {
  return resolveTheme('auto', state ? state.systemDark : null);
}

/** Grava a preferência, aplica e notifica (só se o tema mudar). Idempotente; nunca lança. */
export function setPreference(pref) {
  const p = parsePreference(pref);
  if (!state) initTheme();
  if (!state) return;
  writePreference(storagesOf(state.win), p);
  state.preference = p;
  reapply();
}

/** `cb({ theme, preference })` a cada tema aplicado; devolve a função para cancelar. */
export function onThemeChange(cb) {
  if (typeof cb !== 'function') return () => {};
  subscribers.add(cb);
  return () => subscribers.delete(cb);
}

/**
 * `cb('light' | 'dark')` quando o modo do sistema muda, mesmo com preferência manual (texto
 * "agora: …" da Aparência). Devolve a função para cancelar.
 */
export function onSystemThemeChange(cb) {
  if (typeof cb !== 'function') return () => {};
  systemSubscribers.add(cb);
  return () => systemSubscribers.delete(cb);
}
