// Feature 007 (tema claro e escuro): lógica de preferência (T003), estado da página e paridade do
// script de início (T004). Contratos: specs/007-tema-claro-escuro/contracts/appearance-ui.md e
// data-model.md (PreferenciaDeAparencia, SistemaEscuro, TemaEfetivo, MensagemDeBarras).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  THEME_KEY,
  PREFERENCES,
  THEME_BG,
  parsePreference,
  resolveTheme,
  preferenceFromUrl,
  readPreference,
  writePreference,
  initTheme,
  getPreference,
  getTheme,
  setPreference,
  onThemeChange,
} from '../public/js/theme.js';
import {
  fakeStorage,
  fakeMatchMedia,
  fakeDocument,
  fakeLocation,
  fakeWindow,
  fakeBridge,
  runBoot,
} from './theme-fixtures.js';

// ---------- T003: funções puras ----------

test('THEME_KEY, PREFERENCES e THEME_BG', () => {
  assert.equal(THEME_KEY, 'juntaai.theme');
  assert.deepEqual(PREFERENCES, ['auto', 'light', 'dark']);
  assert.equal(THEME_BG.light.toLowerCase(), '#f4f1ea');
  assert.equal(THEME_BG.dark.toLowerCase(), '#141b2d');
});

test('parsePreference: válidos passam; o resto vira auto', () => {
  for (const p of ['auto', 'light', 'dark']) assert.equal(parsePreference(p), p);
  for (const raw of ['', null, undefined, 'lixo', 'Dark', 'LIGHT', ' dark', 'dark ', 'sepia', 'high-contrast', 0, 1, true, {}, []]) {
    assert.equal(parsePreference(raw), 'auto', `entrada ${JSON.stringify(raw)}`);
  }
});

test('resolveTheme: tabela completa do TemaEfetivo', () => {
  for (const sys of [true, false, null]) {
    assert.equal(resolveTheme('light', sys), 'light');
    assert.equal(resolveTheme('dark', sys), 'dark');
  }
  assert.equal(resolveTheme('auto', true), 'dark');
  assert.equal(resolveTheme('auto', false), 'light');
  assert.equal(resolveTheme('auto', null), 'light');
  // Preferência inválida vale como auto; systemDark não booleano vale como "sem informação".
  assert.equal(resolveTheme('lixo', true), 'dark');
  assert.equal(resolveTheme(undefined, false), 'light');
  assert.equal(resolveTheme('auto', 'true'), 'light');
  assert.equal(resolveTheme('auto', 1), 'light');
});

test('preferenceFromUrl: só ?theme=auto|light|dark, uma vez', () => {
  assert.equal(preferenceFromUrl('?theme=dark'), 'dark');
  assert.equal(preferenceFromUrl('?theme=light'), 'light');
  assert.equal(preferenceFromUrl('?theme=auto'), 'auto');
  assert.equal(preferenceFromUrl('theme=dark'), 'dark');
  assert.equal(preferenceFromUrl('?app=1&name=Ana&theme=light'), 'light');
  assert.equal(preferenceFromUrl('?app=1&name=Ana&theme=auto'), 'auto');
  for (const s of ['?theme=Auto', '?theme=Dark', '?theme=', '?theme', '?theme=sepia', '?theme=dark&theme=dark', '?theme=dark&theme=light', '', '?', '?app=1', null, undefined, 42]) {
    assert.equal(preferenceFromUrl(s), null, `busca ${JSON.stringify(s)}`);
  }
});

test('readPreference: localStorage › sessionStorage › auto, sem lançar', () => {
  const k = THEME_KEY;
  assert.equal(readPreference([fakeStorage({ initial: { [k]: 'dark' } }), fakeStorage({ initial: { [k]: 'light' } })]), 'dark');
  assert.equal(readPreference([fakeStorage(), fakeStorage({ initial: { [k]: 'light' } })]), 'light');
  assert.equal(readPreference([fakeStorage({ throws: true }), fakeStorage({ initial: { [k]: 'light' } })]), 'light');
  assert.equal(readPreference([fakeStorage({ initial: { [k]: 'lixo' } }), fakeStorage({ initial: { [k]: 'dark' } })]), 'dark');
  assert.equal(readPreference([fakeStorage({ throws: true }), fakeStorage({ throws: true })]), 'auto');
  assert.equal(readPreference([null, undefined]), 'auto');
  assert.equal(readPreference([]), 'auto');
  assert.equal(readPreference(undefined), 'auto');
  assert.equal(readPreference([{ getItem: () => 'futuro-v9' }]), 'auto');
});

test('writePreference: grava no primeiro que aceitar; false sem nenhum; nunca lança', () => {
  const a = fakeStorage();
  const b = fakeStorage();
  assert.equal(writePreference([a, b], 'dark'), true);
  assert.equal(a.data.get(THEME_KEY), 'dark');
  assert.equal(b.data.has(THEME_KEY), false);

  const c = fakeStorage({ throws: true });
  const d = fakeStorage();
  assert.equal(writePreference([c, d], 'light'), true);
  assert.equal(d.data.get(THEME_KEY), 'light');

  assert.equal(writePreference([fakeStorage({ throws: 'set' }), null], 'light'), false);
  assert.equal(writePreference([], 'light'), false);
  assert.equal(writePreference(undefined, 'light'), false);

  const e = fakeStorage();
  writePreference([e], 'lixo');
  assert.equal(e.data.get(THEME_KEY), 'auto');
});

/** localStorage com cota cheia: lê e apaga, mas recusa gravar. */
function quotaFullStorage(initial) {
  const s = fakeStorage({ initial });
  s.setItem = () => {
    throw new Error('QuotaExceededError');
  };
  return s;
}

test('writePreference: cota cheia apaga o valor antigo para a escolha não voltar', () => {
  const local = quotaFullStorage({ [THEME_KEY]: 'dark' });
  const session = fakeStorage();
  assert.equal(writePreference([local, session], 'light'), true);
  assert.equal(local.data.has(THEME_KEY), false);
  assert.equal(session.data.get(THEME_KEY), 'light');
  assert.equal(readPreference([local, session]), 'light');
});

test('theme-boot.js: ?theme= com cota cheia também apaga o valor antigo', () => {
  const local = quotaFullStorage({ [THEME_KEY]: 'dark' });
  const session = fakeStorage();
  const out = runBoot({ local, session, search: '?theme=auto', matchMedia: fakeMatchMedia(false) });
  assert.equal(out.theme, 'light');
  assert.equal(local.data.has(THEME_KEY), false);
  assert.equal(session.data.get(THEME_KEY), 'auto');
  assert.equal(readPreference([local, session]), 'auto');
});

test('theme-boot.js: ?theme=auto vence o Escuro guardado na origem da sala e é gravado', () => {
  const local = fakeStorage({ initial: { [THEME_KEY]: 'dark' } });
  const out = runBoot({ local, search: '?app=1&name=Ana&theme=auto', matchMedia: fakeMatchMedia(false) });
  assert.equal(out.preference, 'auto');
  assert.equal(out.theme, 'light');
  assert.equal(local.data.get(THEME_KEY), 'auto');
});

// ---------- T004: estado da página ----------

function themeEvents(win) {
  const events = [];
  win.addEventListener('juntaai:themechange', (e) => events.push(e.detail));
  return events;
}

const rootOf = (win) => win.document.root;

test('initTheme adota window.__juntaaiTheme sem recalcular', () => {
  // O boot decidiu "dark" (preferência manual); o armazenamento agora diz outra coisa e o sistema é
  // claro: o módulo adota o que o boot aplicou.
  const bridge = fakeBridge();
  const win = fakeWindow({
    local: fakeStorage({ initial: { [THEME_KEY]: 'light' } }),
    matchMedia: fakeMatchMedia(false),
    booted: { preference: 'dark', theme: 'dark' },
    bridge,
  });
  initTheme(win);
  assert.equal(getPreference(), 'dark');
  assert.equal(getTheme(), 'dark');
  assert.equal(rootOf(win).getAttribute('data-theme'), 'dark');
  assert.equal(rootOf(win).getAttribute('data-theme-pref'), 'dark');
  // Uma mensagem para as barras ao abrir cada página.
  assert.deepEqual(bridge.messages, ['dark']);
});

test('initTheme sem boot calcula pela URL, armazenamento e sistema', () => {
  const win = fakeWindow({ matchMedia: fakeMatchMedia(true) });
  initTheme(win);
  assert.equal(getPreference(), 'auto');
  assert.equal(getTheme(), 'dark');
  assert.equal(rootOf(win).getAttribute('data-theme'), 'dark');
  assert.equal(rootOf(win).style.colorScheme, 'dark');

  const win2 = fakeWindow({ local: fakeStorage({ initial: { [THEME_KEY]: 'light' } }), matchMedia: fakeMatchMedia(true) });
  initTheme(win2);
  assert.equal(getTheme(), 'light');

  const win3 = fakeWindow({ systemDark: true, matchMedia: fakeMatchMedia(false) });
  initTheme(win3);
  assert.equal(getTheme(), 'dark', '__juntaaiSystemDark tem precedência sobre matchMedia');
});

test('setPreference grava, aplica, limpa o fundo inline e é idempotente', () => {
  const bridge = fakeBridge();
  const local = fakeStorage();
  const doc = fakeDocument();
  doc.root.style.backgroundColor = '#141B2D';
  const win = fakeWindow({ local, document: doc, matchMedia: fakeMatchMedia(false), bridge });
  initTheme(win);
  const events = themeEvents(win);
  const seen = [];
  const off = onThemeChange((d) => seen.push(d));
  assert.equal(getTheme(), 'light');
  assert.equal(bridge.messages.length, 1);

  setPreference('dark');
  assert.equal(local.data.get(THEME_KEY), 'dark');
  assert.equal(getPreference(), 'dark');
  assert.equal(getTheme(), 'dark');
  assert.equal(doc.root.getAttribute('data-theme'), 'dark');
  assert.equal(doc.root.getAttribute('data-theme-pref'), 'dark');
  assert.equal(doc.root.style.colorScheme, 'dark');
  assert.equal(doc.root.style.backgroundColor, '');
  assert.equal(doc.meta.content.toLowerCase(), THEME_BG.dark.toLowerCase());
  assert.deepEqual(events, [{ theme: 'dark', preference: 'dark' }]);
  assert.deepEqual(seen, [{ theme: 'dark', preference: 'dark' }]);
  assert.deepEqual(bridge.messages, ['light', 'dark']);

  // Mesmo tema: nenhum evento nem mensagem.
  setPreference('dark');
  assert.equal(events.length, 1);
  assert.equal(bridge.messages.length, 2);

  // Outra preferência que muda o tema.
  setPreference('light');
  assert.equal(getTheme(), 'light');
  assert.deepEqual(events.at(-1), { theme: 'light', preference: 'light' });

  // auto com sistema claro: preferência muda, tema igual → nenhum evento.
  const before = events.length;
  setPreference('auto');
  assert.equal(getPreference(), 'auto');
  assert.equal(doc.root.getAttribute('data-theme-pref'), 'auto');
  assert.equal(local.data.get(THEME_KEY), 'auto');
  assert.equal(events.length, before);

  // Cancelar a inscrição.
  off();
  setPreference('dark');
  assert.equal(seen.length, 2);

  // Valor inválido vira auto.
  setPreference('lixo');
  assert.equal(getPreference(), 'auto');
  assert.equal(getTheme(), 'light');
});

test('setPreference sem armazenamento vale só na página, sem lançar', () => {
  const win = fakeWindow({ local: 'throws', session: fakeStorage({ throws: true }), matchMedia: fakeMatchMedia(false) });
  assert.doesNotThrow(() => initTheme(win));
  assert.doesNotThrow(() => setPreference('dark'));
  assert.equal(getTheme(), 'dark');
  assert.equal(getPreference(), 'dark');
});

for (const legacy of [false, true]) {
  test(`em auto, mudança do sistema (matchMedia${legacy ? ' legado' : ''}) reaplica; em manual, não`, () => {
    const mm = fakeMatchMedia(false, { legacy });
    const bridge = fakeBridge();
    const win = fakeWindow({ matchMedia: mm, bridge });
    initTheme(win);
    const events = themeEvents(win);
    assert.equal(getTheme(), 'light');
    mm.fire(true);
    assert.equal(getTheme(), 'dark');
    assert.deepEqual(events, [{ theme: 'dark', preference: 'auto' }]);
    assert.equal(bridge.messages.at(-1), 'dark');
    // Mesmo valor de novo: nada.
    mm.fire(true);
    assert.equal(events.length, 1);

    setPreference('light');
    assert.equal(events.length, 2);
    mm.fire(false);
    mm.fire(true);
    assert.equal(getTheme(), 'light', 'escolha manual vale');
    assert.equal(events.length, 2);
  });
}

test('juntaai:systemtheme (app Android) reaplica em auto e é ignorado em manual', () => {
  const win = fakeWindow({ matchMedia: null, systemDark: false });
  initTheme(win);
  const events = themeEvents(win);
  assert.equal(getTheme(), 'light');
  win.dispatchEvent(new CustomEvent('juntaai:systemtheme', { detail: { dark: true } }));
  assert.equal(getTheme(), 'dark');
  assert.deepEqual(events, [{ theme: 'dark', preference: 'auto' }]);
  // Detalhe inválido: ignorado.
  win.dispatchEvent(new CustomEvent('juntaai:systemtheme', { detail: { dark: 'nao' } }));
  win.dispatchEvent(new CustomEvent('juntaai:systemtheme'));
  assert.equal(getTheme(), 'dark');
  setPreference('dark');
  win.dispatchEvent(new CustomEvent('juntaai:systemtheme', { detail: { dark: false } }));
  assert.equal(getTheme(), 'dark');
  assert.equal(events.length, 1);
  // Voltar para auto usa o último valor do sistema (claro).
  setPreference('auto');
  assert.equal(getTheme(), 'light');
});

test('reiniciar em outra janela desliga os ouvintes da anterior', () => {
  const mm1 = fakeMatchMedia(false);
  const win1 = fakeWindow({ matchMedia: mm1 });
  initTheme(win1);
  const win2 = fakeWindow({ matchMedia: fakeMatchMedia(false) });
  initTheme(win2);
  assert.equal(mm1.listenerCount(), 0);
  mm1.fire(true);
  assert.equal(getTheme(), 'light');
});

test('initTheme nunca lança, mesmo com document que lança e ponte quebrada', () => {
  const win = fakeWindow({
    document: fakeDocument({ throws: true }),
    local: 'throws',
    session: 'throws',
    bridge: { postMessage() {
      throw new Error('quebrada');
    } },
  });
  assert.doesNotThrow(() => initTheme(win));
  assert.doesNotThrow(() => setPreference('dark'));
  assert.equal(getTheme(), 'dark');
});

// ---------- T004: paridade theme-boot.js × theme.js ----------

const PREFS_SAVED = [undefined, 'auto', 'light', 'dark', 'lixo'];
const SEARCHES = ['', '?theme=dark', '?theme=light', '?theme=auto', '?theme=x', '?theme=dark&theme=light', '?app=1&name=Ana&theme=dark'];
const SYSTEM_DARK = [true, false, 'absent', 'true'];
const MEDIA = [true, false, null];
const STORAGE = ['ok', 'throws', 'absent'];

function storageFor(kind, value) {
  if (kind === 'absent') return null;
  if (kind === 'throws') return 'throws';
  return fakeStorage({ initial: value === undefined ? {} : { [THEME_KEY]: value } });
}

function expected({ saved, search, sys, media, storage }) {
  const fromUrl = preferenceFromUrl(search);
  const stored = storage === 'ok' ? parsePreference(saved === undefined ? null : saved) : 'auto';
  const preference = fromUrl || stored;
  const systemDark = typeof sys === 'boolean' ? sys : media === null ? null : media;
  return { preference, theme: resolveTheme(preference, systemDark), fromUrl };
}

test('paridade: theme-boot.js decide igual a resolveTheme/THEME_BG em toda a matriz', () => {
  let n = 0;
  for (const saved of PREFS_SAVED)
    for (const search of SEARCHES)
      for (const sys of SYSTEM_DARK)
        for (const media of MEDIA)
          for (const storage of STORAGE) {
            const ctx = {
              local: storageFor(storage, saved),
              session: storage === 'ok' ? fakeStorage() : storageFor(storage, saved),
              matchMedia: fakeMatchMedia(media),
              search,
            };
            if (sys !== 'absent') ctx.systemDark = sys;
            const out = runBoot(ctx);
            const exp = expected({ saved, search, sys, media, storage });
            const label = JSON.stringify({ saved, search, sys, media, storage });
            assert.equal(out.threw, null, label);
            assert.equal(out.theme, exp.theme, `data-theme ${label}`);
            assert.equal(out.preference, exp.preference, `data-theme-pref ${label}`);
            assert.equal(out.colorScheme, exp.theme, `colorScheme ${label}`);
            assert.equal(out.backgroundColor.toLowerCase(), THEME_BG[exp.theme].toLowerCase(), `fundo ${label}`);
            assert.equal(out.themeColor.toLowerCase(), THEME_BG[exp.theme].toLowerCase(), `theme-color ${label}`);
            assert.deepEqual(out.juntaaiTheme, { preference: exp.preference, theme: exp.theme }, `__juntaaiTheme ${label}`);
            // ?theme= válido grava na origem da página (localStorage, ou sessionStorage).
            if (exp.fromUrl && storage === 'ok') assert.equal(out.local.data.get(THEME_KEY), exp.fromUrl, `gravação ${label}`);
            n++;
          }
  assert.ok(n >= 1000, `matriz com ${n} casos`);
});

test('paridade: sessionStorage como reserva de leitura e de gravação', () => {
  const session = fakeStorage({ initial: { [THEME_KEY]: 'dark' } });
  let out = runBoot({ local: 'throws', session, matchMedia: fakeMatchMedia(false) });
  assert.equal(out.theme, 'dark');
  assert.equal(out.preference, 'dark');

  const session2 = fakeStorage();
  out = runBoot({ local: fakeStorage({ throws: true }), session: session2, search: '?theme=light', matchMedia: fakeMatchMedia(true) });
  assert.equal(out.theme, 'light');
  assert.equal(session2.data.get(THEME_KEY), 'light');
});

test('paridade: matchMedia legado também é lido', () => {
  const out = runBoot({ matchMedia: fakeMatchMedia(true, { legacy: true }) });
  assert.equal(out.theme, 'dark');
});

test('theme-boot.js com erro forçado aplica light/auto sem lançar', () => {
  const doc = fakeDocument({ throws: true });
  const out = runBoot({ document: doc, local: fakeStorage({ initial: { [THEME_KEY]: 'dark' } }), matchMedia: fakeMatchMedia(true) });
  assert.equal(out.threw, null);
  assert.deepEqual(out.juntaaiTheme, { preference: 'auto', theme: 'light' });

  // matchMedia que lança: sistema = claro, sem erro.
  const out2 = runBoot({
    matchMedia: () => {
      throw new Error('quebrado');
    },
  });
  assert.equal(out2.threw, null);
  assert.equal(out2.theme, 'light');
  assert.equal(out2.preference, 'auto');
});

test('theme-boot.js é script clássico (sem import/export) e não usa rede', async () => {
  const { readFileSync } = await import('node:fs');
  const { BOOT_PATH } = await import('./theme-fixtures.js');
  const src = readFileSync(BOOT_PATH, 'utf8');
  assert.doesNotMatch(src, /^\s*(import|export)\s/m);
  assert.doesNotMatch(src, /fetch\(|XMLHttpRequest|EventSource|sendBeacon/);
  assert.match(src, /juntaai\.theme/);
});

test('fakeLocation normaliza o ?', () => {
  assert.equal(fakeLocation('theme=dark').search, '?theme=dark');
  assert.equal(fakeLocation('').search, '');
});
