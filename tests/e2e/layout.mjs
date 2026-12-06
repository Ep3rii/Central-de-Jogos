#!/usr/bin/env node
// E2E de layout da feature 005 (navegação em etapas e layout).
// Contrato: specs/005-navegacao-etapas/contracts/layout.md · roteiro: quickstart.md › Automático.
//
// Fora do `npm test` de propósito (o nome nunca termina em `.test.mjs`). Uso:
//
//   npm i --no-save playwright-core        (uma vez; não grava no package.json)
//   node tests/e2e/layout.mjs [--base http://localhost:8080] [--only central,app,catalog,history,rotation,host,player,polimento,tema]
//                             [--vp 320x640,740x360] [--timeout 3600] [--temas dark,light]
//
// Sem `--base`, sobe `node server/index.js --port <porta livre>` com tempo limite (o processo filho
// também termina sozinho se este script morrer). Capturas e `results.json` vão para tests/e2e/out/
// (ignorada pelo git). Saída: 0 = tudo OK, 1 = alguma garantia falhou, 2 = erro de infraestrutura.
//
// Alternativa ao `npm i`: `PLAYWRIGHT_CORE=<pasta do pacote playwright-core>` (ex.: cache do npx).
//
// Suíte `polimento` (feature 006): specs/006-polimento-central/quickstart.md › Automático e
// contracts/central-ui.md (SC-002 a SC-006, FR-002, FR-016 e as poses do mascote). Usa viewports
// próprios (ignora `--vp`); capturas `006-*` de Início/Criar/Entrar em 320×640, 360×740, 412×915 e
// 740×360 e `006-pose-*` (procurando, esperando, comemorando).
//
// Desde a 007 (FR-023), as suítes anteriores (`central` … `polimento`) rodam duas vezes: com
// `juntaai.theme = 'dark'` e com `'light'` (`--temas` escolhe); na rodada clara, os resultados levam o
// prefixo `[claro]` e as capturas o sufixo `-light`.
//
// Suíte `tema` (feature 007): specs/007-tema-claro-escuro/quickstart.md › Automático. Roda nas
// viewports 320×640, 360×740 e 740×360 (ou nas de `--vp`), em cada tema gravado (`withTheme`) e pelo
// Automático (`withSystem`); capturas `007-<tela>-<tema>-<vp>.png`. Utilitários: `contrastOf`,
// `checkTextContrast`, `boxesOf`/`sameBoxes`. `--passos temaJogosBingo,temaBarras` roda só os
// passos nomeados da suíte (depuração). Os passos `temaJogos*` (US3) trocam o tema na própria página
// para comparar o mesmo estado nos dois temas (capturas `007-jogos-<tela>-<tema>-<vp>.png`).

import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '..', '..');
const OUT = join(HERE, 'out');

// ---------- argumentos ----------

function arg(name, fallback) {
  const i = process.argv.indexOf(`--${name}`);
  return i > 1 && process.argv[i + 1] !== undefined ? process.argv[i + 1] : fallback;
}

/** Viewports do contrato (retrato, tablet, desktop e a faixa de paisagem baixa). */
export const VIEWPORTS = [
  { width: 320, height: 640 },
  { width: 360, height: 740 },
  { width: 412, height: 915 },
  { width: 800, height: 1280 },
  { width: 1280, height: 800 },
  { width: 568, height: 320 },
  { width: 640, height: 360 },
  { width: 740, height: 360 },
  { width: 915, height: 412 },
];

/** URLs visitadas no host Node (mesmas rotas do servidor nativo). */
export const PAGES = {
  central: '/central',
  host: '/host',
  player: '/',
};

const SUITES = ['central', 'app', 'catalog', 'history', 'rotation', 'host', 'player', 'polimento', 'tema'];
const only = new Set(String(arg('only', SUITES.join(','))).split(',').map((s) => s.trim()).filter(Boolean));
const viewports = arg('vp')
  ? String(arg('vp'))
      .split(',')
      .map((s) => s.trim().split('x').map(Number))
      .filter(([w, h]) => w > 0 && h > 0)
      .map(([width, height]) => ({ width, height }))
  : VIEWPORTS;
const GLOBAL_TIMEOUT_MS = Number(arg('timeout', 3600)) * 1000;

/**
 * Temas gravados (`juntaai.theme`) em que rodam as suítes anteriores à 007 (FR-023: garantias da
 * 005/006 nos dois temas). `--temas dark` ou `--temas light` roda só um. A suíte `tema` controla o
 * tema por conta própria e ignora esta opção.
 */
const RUN_THEMES = String(arg('temas', 'dark,light'))
  .split(',')
  .map((s) => s.trim())
  .filter((s) => s === 'dark' || s === 'light');
/** Tema gravado da rodada atual (`null` = nenhum, como na suíte `tema`). */
let RUN_THEME = null;
/** `&theme=` que `playerUrl` acrescenta com o tema gravado da rodada (Automático não acrescenta). */
const themeParam = () => (RUN_THEME ? `&theme=${RUN_THEME}` : '');

/** Faixa de paisagem baixa (LS): `(orientation: landscape) and (max-height: 500px)`. */
export const isLS = (vp) => vp.width > vp.height && vp.height <= 500;
const vpName = (vp) => `${vp.width}x${vp.height}`;

// ---------- app simulado ----------

/** Nome de sala com exatamente 40 caracteres (limite do nome da sala). */
export const LONG_ROOM = 'Sala de Wolfgang Amadeus Mozart Albuquer';
if (Array.from(LONG_ROOM).length !== 40) throw new Error('LONG_ROOM precisa ter 40 caracteres');

/** Salas fictícias anunciadas pelo `LocalServer` falso (serviceFound) e respondidas por page.route. */
export const FAKE_ROOMS = [
  { name: LONG_ROOM, host: '10.0.0.21', port: 8080, room: { roomName: LONG_ROOM, players: 3, game: null } },
  {
    name: 'Sala da Bia',
    host: '10.0.0.22',
    port: 8081,
    room: { roomName: 'Sala da Bia', players: 5, game: { id: 'bingo', name: 'Bingo', icon: '🎱' } },
  },
  // Não responde: cartão em "Sem resposta".
  { name: 'Sala do Caio', host: '10.0.0.23', port: 8080, room: null },
];

/**
 * Roda na página antes de qualquer script (page.addInitScript): `window.Capacitor` com
 * `isNativePlatform() === true`, plugin `LocalServer` falso (contrato native-bridge) que anuncia as
 * salas em `startDiscovery()` e plugin `App` falso. `window.__juntaaiSim` expõe `emit()` e o registro
 * de chamadas para os fluxos.
 */
function installSimulatedApp(cfg) {
  const listeners = new Map();
  const calls = [];
  const emit = (plugin, event, data) => {
    for (const cb of (listeners.get(`${plugin}:${event}`) || []).slice()) {
      try {
        cb(data);
      } catch (err) {
        console.error(err);
      }
    }
  };
  const plugin = (name, methods) => {
    const p = {
      async addListener(event, cb) {
        const key = `${name}:${event}`;
        if (!listeners.has(key)) listeners.set(key, []);
        listeners.get(key).push(cb);
        return {
          async remove() {
            const arr = listeners.get(key) || [];
            const i = arr.indexOf(cb);
            if (i >= 0) arr.splice(i, 1);
          },
        };
      },
      async removeAllListeners() {
        for (const key of Array.from(listeners.keys())) if (key.startsWith(`${name}:`)) listeners.delete(key);
      },
    };
    for (const [m, fn] of Object.entries(methods)) {
      p[m] = async (...args) => {
        calls.push({ plugin: name, method: m, args });
        return fn(...args);
      };
    }
    return p;
  };
  let discoveryTimer = null;
  const LocalServer = plugin('LocalServer', {
    startDiscovery() {
      clearTimeout(discoveryTimer);
      discoveryTimer = setTimeout(() => {
        for (const r of cfg.rooms) emit('LocalServer', 'serviceFound', { name: r.name, host: r.host, port: r.port });
      }, cfg.discoveryDelayMs);
    },
    stopDiscovery() {
      clearTimeout(discoveryTimer);
    },
    start(opts) {
      return { port: (opts && opts.port) || 8080, addresses: ['10.0.0.2'], needsLocalNetwork: false };
    },
    stop() {},
    getAddresses() {
      return { addresses: ['10.0.0.2'] };
    },
    respond() {},
    openStream() {},
    streamWrite() {},
    streamClose() {},
  });
  const App = plugin('App', { minimizeApp() {}, exitApp() {} });
  const Plugins = { LocalServer, App };
  window.Capacitor = {
    isNativePlatform: () => true,
    getPlatform: () => 'android',
    Plugins,
    registerPlugin: (name) => Plugins[name] || (Plugins[name] = plugin(name, {})),
  };
  window.__juntaaiSim = { emit, calls, rooms: cfg.rooms };
}

/** Atende `GET http://<sala fictícia>/api/room` (consulta feita pela central no app). */
async function routeFakeRooms(context, rooms = FAKE_ROOMS) {
  await context.route(/^http:\/\/10\.0\.0\.\d+(:\d+)?\/api\/room/, (route) => {
    const url = new URL(route.request().url());
    const r = rooms.find((x) => x.host === url.hostname && String(x.port) === (url.port || '80'));
    if (!r || !r.room) return route.abort('connectionrefused');
    return route.fulfill({
      status: 200,
      contentType: 'application/json; charset=utf-8',
      headers: { 'Access-Control-Allow-Origin': '*' },
      body: JSON.stringify({ ok: true, app: 'juntaai', version: '3.1.0', ...r.room }),
    });
  });
}

// ---------- resultados ----------

const results = [];
const pageErrors = [];

function record(name, pass, detail = '') {
  // Rodada clara das suítes anteriores à 007: prefixo para não confundir com a rodada escura.
  if (RUN_THEME === 'light') name = `[claro] ${name}`;
  results.push({ name, pass: Boolean(pass), detail });
  console.log(`${pass ? 'OK  ' : 'FAIL'} ${name}${detail ? ` — ${detail}` : ''}`);
}

// ---------- helpers de asserção (contracts/layout.md › Faixa de paisagem baixa) ----------

/** 1. Sem estouro horizontal: `scrollWidth <= clientWidth`; lista até 3 culpados. */
export async function checkNoHorizontalOverflow(page) {
  return page.evaluate(() => {
    const el = document.documentElement;
    const cw = el.clientWidth;
    const sw = Math.max(el.scrollWidth, document.body ? document.body.scrollWidth : 0);
    const culprits = [];
    if (sw > cw) {
      for (const n of document.body.querySelectorAll('*')) {
        const r = n.getBoundingClientRect();
        if (r.width && r.right > cw + 1) {
          culprits.push(`${n.tagName.toLowerCase()}${n.id ? `#${n.id}` : ''}${n.classList.length ? `.${Array.from(n.classList).join('.')}` : ''} (right ${Math.round(r.right)})`);
          if (culprits.length >= 3) break;
        }
      }
    }
    return { pass: sw <= cw, detail: `scrollWidth ${sw} / clientWidth ${cw}${culprits.length ? `; ${culprits.join(', ')}` : ''}` };
  });
}

/**
 * 2. Barras fixas/aderentes visíveis somam ≤ `max` da altura. Conta elementos `position: fixed` ou
 * `sticky` visíveis que não estão dentro de outro fixo/aderente e não são sobreposições de tela
 * (altura > 60% da janela: diálogos, véus).
 */
export async function checkFixedBars(page, max = 0.25) {
  return page.evaluate((maxRatio) => {
    const vh = window.innerHeight;
    const bars = [];
    const isPinned = (n) => {
      const p = getComputedStyle(n).position;
      return p === 'fixed' || p === 'sticky';
    };
    for (const n of document.body.querySelectorAll('*')) {
      if (!isPinned(n)) continue;
      let anc = n.parentElement;
      let nested = false;
      while (anc && anc !== document.body) {
        if (isPinned(anc)) {
          nested = true;
          break;
        }
        anc = anc.parentElement;
      }
      if (nested) continue;
      const cs = getComputedStyle(n);
      if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) === 0) continue;
      const r = n.getBoundingClientRect();
      const h = Math.max(0, Math.min(r.bottom, vh) - Math.max(r.top, 0));
      if (!h || !r.width) continue;
      if (h > vh * 0.6) continue;
      bars.push({ el: `${n.tagName.toLowerCase()}${n.id ? `#${n.id}` : ''}${n.classList.length ? `.${Array.from(n.classList).join('.')}` : ''}`, h: Math.round(h) });
    }
    const total = bars.reduce((s, b) => s + b.h, 0);
    return {
      pass: total <= vh * maxRatio,
      detail: `${total}px de ${vh}px (${Math.round((total / vh) * 100)}%, máx ${Math.round(maxRatio * 100)}%)${bars.length ? `: ${bars.map((b) => `${b.el}=${b.h}`).join(', ')}` : ''}`,
    };
  }, max);
}

/** Avalia se um elemento está inteiro na janela, sem rolar, e não coberto por outro no centro. */
function fullyVisibleInPage(el) {
  const r = el.getBoundingClientRect();
  const vw = document.documentElement.clientWidth;
  const vh = window.innerHeight;
  const cs = getComputedStyle(el);
  if (!r.width || !r.height || cs.visibility === 'hidden' || cs.display === 'none') return { pass: false, detail: 'invisível' };
  const inside = r.top >= -0.5 && r.left >= -0.5 && r.bottom <= vh + 0.5 && r.right <= vw + 0.5;
  const cx = Math.min(Math.max(r.left + r.width / 2, 0), vw - 1);
  const cy = Math.min(Math.max(r.top + r.height / 2, 0), vh - 1);
  const top = document.elementFromPoint(cx, cy);
  const covered = !(top && (top === el || el.contains(top)));
  const box = `[${Math.round(r.left)},${Math.round(r.top)} ${Math.round(r.width)}×${Math.round(r.height)}] em ${vw}×${vh}`;
  return { pass: inside && !covered, detail: `${box}${inside ? '' : ' fora da janela'}${covered ? ` coberto por ${top ? top.tagName.toLowerCase() + (top.className ? `.${String(top.className).split(' ').join('.')}` : '') : '?'}` : ''}` };
}

/** 3. Ação principal visível sem rolar (página no topo). `target` é seletor ou Locator. */
export async function checkVisibleWithoutScroll(page, target) {
  const loc = typeof target === 'string' ? page.locator(target) : target;
  if (!(await loc.count())) return { pass: false, detail: 'ausente' };
  await page.evaluate(() => window.scrollTo(0, 0));
  return loc.first().evaluate(fullyVisibleInPage);
}

/** 4. Cartela/tabuleiro + ação juntos: os dois inteiros na janela ao mesmo tempo. */
export async function checkTogether(page, a, b) {
  const la = typeof a === 'string' ? page.locator(a) : a;
  const lb = typeof b === 'string' ? page.locator(b) : b;
  if (!(await la.count()) || !(await lb.count())) return { pass: false, detail: 'ausente' };
  const ra = await la.first().evaluate(fullyVisibleInPage);
  const rb = await lb.first().evaluate(fullyVisibleInPage);
  return { pass: ra.pass && rb.pass, detail: `A ${ra.detail}; B ${rb.detail}` };
}

/** Áreas roláveis sem interseção (retângulos com área comum > 0,5 px²). */
export async function checkDisjoint(page, selectors) {
  return page.evaluate((sels) => {
    const boxes = sels.map((s) => {
      const n = document.querySelector(s);
      return n ? { s, r: n.getBoundingClientRect() } : { s, r: null };
    });
    const missing = boxes.filter((b) => !b.r || !b.r.width || !b.r.height).map((b) => b.s);
    if (missing.length) return { pass: false, detail: `ausente/oculto: ${missing.join(', ')}` };
    const hits = [];
    for (let i = 0; i < boxes.length; i++) {
      for (let j = i + 1; j < boxes.length; j++) {
        const a = boxes[i].r;
        const b = boxes[j].r;
        const w = Math.min(a.right, b.right) - Math.max(a.left, b.left);
        const h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
        if (w > 0.5 && h > 0.5) hits.push(`${boxes[i].s} ∩ ${boxes[j].s} (${Math.round(w)}×${Math.round(h)})`);
      }
    }
    return { pass: !hits.length, detail: hits.join('; ') || 'sem interseção' };
  }, selectors);
}

/**
 * Nada de dentro das áreas pinta por cima das barras: amostra pontos sobre cada barra com
 * `elementsFromPoint` e falha se o nó do topo pertence a uma das áreas.
 */
export async function checkBarsNotCovered(page, barSelectors, areaSelectors) {
  return page.evaluate(
    ({ bars, areas }) => {
      const areaEls = areas.map((s) => document.querySelector(s)).filter(Boolean);
      const bad = [];
      for (const s of bars) {
        const bar = document.querySelector(s);
        if (!bar) continue;
        const r = bar.getBoundingClientRect();
        if (!r.width || !r.height) continue;
        for (const fx of [0.1, 0.5, 0.9]) {
          for (const fy of [0.25, 0.75]) {
            const [first] = document.elementsFromPoint(r.left + r.width * fx, r.top + r.height * fy);
            if (first && areaEls.some((a) => a.contains(first))) bad.push(`${s}@${fx},${fy}`);
          }
        }
      }
      return { pass: !bad.length, detail: bad.length ? `coberto em ${bad.join(', ')}` : 'ok' };
    },
    { bars: barSelectors, areas: areaSelectors }
  );
}

/** A página não rola na vertical (`scrollHeight <= innerHeight`). */
export async function checkNoPageScroll(page) {
  return page.evaluate(() => {
    const sh = document.documentElement.scrollHeight;
    return { pass: sh <= window.innerHeight + 1, detail: `scrollHeight ${sh} / innerHeight ${window.innerHeight}` };
  });
}

/** 5. Alvos de toque visíveis ≥ 44 px nas duas dimensões (dentro de `scope`). */
export async function checkTapTargets(page, scope = 'body', min = 44) {
  return page.evaluate(
    ({ scope, min }) => {
      const root = document.querySelector(scope) || document.body;
      const small = [];
      let total = 0;
      for (const n of root.querySelectorAll('button, [role="button"], a[href], summary, input:not([type="hidden"]), select, textarea')) {
        const cs = getComputedStyle(n);
        if (cs.display === 'none' || cs.visibility === 'hidden') continue;
        const r = n.getBoundingClientRect();
        if (!r.width || !r.height) continue;
        total++;
        if (r.width < min - 0.5 || r.height < min - 0.5) {
          const label = (n.getAttribute('aria-label') || n.textContent || n.id || n.tagName).trim().slice(0, 24);
          small.push(`"${label}" ${Math.round(r.width)}×${Math.round(r.height)}`);
        }
      }
      return { pass: !small.length, detail: `${small.length}/${total} abaixo de ${min}px${small.length ? `: ${small.slice(0, 4).join(', ')}` : ''}` };
    },
    { scope, min }
  );
}

/** Quantas linhas um elemento de texto ocupa (status da busca: 1 linha; erro até 2). */
export async function textLines(locator) {
  return locator.first().evaluate((n) => {
    const cs = getComputedStyle(n);
    let lh = parseFloat(cs.lineHeight);
    if (!lh) lh = parseFloat(cs.fontSize) * 1.2;
    const padding = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom);
    return Math.round((n.getBoundingClientRect().height - padding) / lh);
  });
}

// ---------- infraestrutura ----------

function freePort() {
  return new Promise((ok, fail) => {
    const s = createServer();
    s.unref();
    s.on('error', fail);
    s.listen(0, '127.0.0.1', () => {
      const { port } = s.address();
      s.close(() => ok(port));
    });
  });
}

/**
 * Sobe o host Node num processo filho que termina sozinho: tempo limite próprio e saída quando o
 * stdin (pipe com este script) fecha. Resolve com a URL base lida da saída do servidor.
 */
async function startServer(limitMs) {
  const port = await freePort();
  const entry = pathToFileURL(join(ROOT, 'server', 'index.js')).href;
  const boot = [
    `setTimeout(() => process.exit(0), ${limitMs}).unref();`,
    "process.stdin.on('end', () => process.exit(0)); process.stdin.on('error', () => process.exit(0)); process.stdin.resume();",
    `await import(${JSON.stringify(entry)});`,
  ].join('\n');
  const child = spawn(process.execPath, ['--input-type=module', '-e', boot, '--', '--port', String(port), '--ip', '127.0.0.1'], {
    cwd: ROOT,
    stdio: ['pipe', 'pipe', 'pipe'],
    windowsHide: true,
  });
  const base = await new Promise((ok, fail) => {
    let buf = '';
    const timer = setTimeout(() => fail(new Error(`servidor não iniciou em 15 s:\n${buf}`)), 15000);
    const onData = (d) => {
      buf += d.toString();
      const m = buf.match(/http:\/\/localhost:(\d+)\/host/);
      if (m) {
        clearTimeout(timer);
        ok(`http://localhost:${m[1]}`);
      }
    };
    child.stdout.on('data', onData);
    child.stderr.on('data', (d) => (buf += d.toString()));
    child.on('exit', (code) => {
      clearTimeout(timer);
      fail(new Error(`servidor saiu (código ${code}):\n${buf}`));
    });
  });
  return { base, stop: () => child.kill() };
}

async function loadPlaywright() {
  const tries = [];
  if (process.env.PLAYWRIGHT_CORE) tries.push(pathToFileURL(join(resolve(process.env.PLAYWRIGHT_CORE), 'index.mjs')).href);
  tries.push('playwright-core');
  for (const spec of tries) {
    try {
      const mod = await import(spec);
      return mod.chromium ? mod : mod.default;
    } catch {
      /* tenta o próximo */
    }
  }
  console.error(
    [
      'playwright-core não encontrado.',
      'Instale sem gravar no package.json:   npm i --no-save playwright-core',
      'e, se faltar o navegador:              npx playwright-core install chromium',
      'Ou aponte para uma cópia existente:    PLAYWRIGHT_CORE=<pasta do pacote> node tests/e2e/layout.mjs',
    ].join('\n')
  );
  process.exit(2);
}

// ---------- suítes (quickstart.md › Automático) ----------

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function newPage(browser, base, label, vp, { app = false, name = 'Ana', catalogSize = 0, rooms = FAKE_ROOMS, reducedMotion = null } = {}) {
  const context = await browser.newContext({
    viewport: vp,
    deviceScaleFactor: 1,
    hasTouch: true,
    isMobile: vp.width < 800,
    locale: 'pt-BR',
    ...(reducedMotion ? { reducedMotion } : {}),
  });
  await context.addInitScript((n) => {
    try {
      if (n && !localStorage.getItem('juntaai.name')) localStorage.setItem('juntaai.name', n);
    } catch {
      /* ignorado */
    }
  }, name);
  if (RUN_THEME) await withTheme(context, RUN_THEME);
  if (app) {
    await context.addInitScript(installSimulatedApp, { rooms, discoveryDelayMs: 50 });
    await routeFakeRooms(context, rooms);
  }
  if (catalogSize) await routeBigCatalog(context, catalogSize);
  const page = await context.newPage();
  page.on('pageerror', (e) => pageErrors.push(`[${label}] ${e.message}`));
  page.on('console', (m) => {
    if (m.type() === 'error' && !/ERR_CONNECTION_REFUSED|Failed to load resource/.test(m.text())) pageErrors.push(`[${label}] console: ${m.text()}`);
  });
  return { context, page };
}

/**
 * Catálogo simulado (SC-004): troca `/core/games/index.js` por um módulo que reexporta o original e
 * devolve `size` jogos em `catalog()` (cópias dos reais com ids e nomes próprios).
 */
async function routeBigCatalog(context, size) {
  await context.route(/\/core\/games\/index\.js$/, (route) => {
    const orig = '/core/games/index.js?e2e-original';
    route.fulfill({
      status: 200,
      contentType: 'text/javascript; charset=utf-8',
      body: [
        `import * as real from '${orig}';`,
        `export * from '${orig}';`,
        `export { default } from '${orig}';`,
        'export function catalog() {',
        '  const base = real.catalog();',
        `  return Array.from({ length: ${size} }, (_, i) => {`,
        '    const g = base[i % base.length];',
        '    return i < base.length ? g : { ...g, id: `${g.id}-e2e${i}`, name: `${g.name} ${i + 1}` };',
        '  });',
        '}',
      ].join('\n'),
    });
  });
}

/** Captura em tests/e2e/out/; na rodada clara das suítes anteriores à 007, com o sufixo `-light`. */
const shot = (page, name, fullPage = false) => page.screenshot({ path: join(OUT, `${name}${RUN_THEME === 'light' ? '-light' : ''}.png`), fullPage });

async function commonChecks(page, label, vp) {
  const o = await checkNoHorizontalOverflow(page);
  record(`${label}: sem estouro horizontal`, o.pass, o.detail);
  if (isLS(vp)) {
    const b = await checkFixedBars(page);
    record(`${label}: barras fixas ≤ 25% (LS)`, b.pass, b.detail);
  }
}

const view = (page) => page.evaluate(() => document.body.dataset.view || '');
const waitView = (page, name, timeout = 4000) =>
  page.waitForFunction((n) => document.body.dataset.view === n, name, { timeout }).then(
    () => true,
    () => false
  );

/** Escolhe um jogo na grade de Criar pelo nome. */
const pickGame = (page, name) => page.locator('.app-game', { has: page.locator('.app-game-name', { hasText: new RegExp(`^${name}$`) }) }).first().click();

/** A última carta da grade, com a página rolada até o fim, não fica sob a barra fixa de Criar. */
async function checkGridClearsBar(page) {
  return page.evaluate(async () => {
    window.scrollTo(0, document.documentElement.scrollHeight);
    await new Promise((r) => setTimeout(r, 50));
    const cards = document.querySelectorAll('.app-game');
    const last = cards[cards.length - 1].getBoundingClientRect();
    const bar = document.querySelector('.create-bar').getBoundingClientRect();
    window.scrollTo(0, 0);
    return { pass: last.bottom <= bar.top + 0.5, detail: `última carta até ${Math.round(last.bottom)}px, barra a partir de ${Math.round(bar.top)}px` };
  });
}

/** Início: as duas ações visíveis sem rolar e alvos de toque. */
async function centralStart(page, label, vp, prefix) {
  await commonChecks(page, label, vp);
  for (const sel of ['#create-room', '#join-room']) {
    const r = await checkVisibleWithoutScroll(page, sel);
    record(`${label}: ${sel} visível sem rolar`, r.pass, r.detail);
  }
  const t = await checkTapTargets(page, '.central');
  record(`${label}: alvos de toque ≥ 44px`, t.pass, t.detail);
  await shot(page, prefix);
}

/**
 * Criar sala: barra fixa com #confirm-create e rótulo com o jogo. Desde a 3.2.2 (feature 006, FR-001)
 * sempre há um jogo selecionado ao abrir, então o botão já começa ativo com "Criar sala de <jogo>".
 */
async function centralCreate(page, label, vp, prefix) {
  record(`${label}: etapa Criar`, await waitView(page, 'criar'), await view(page));
  const init = await page.evaluate(() => {
    const sel = Array.from(document.querySelectorAll('.app-game[aria-pressed="true"]'));
    const name = sel.length ? (sel[0].querySelector('.app-game-name') || sel[0]).textContent.trim() : '';
    const btn = document.querySelector('#confirm-create');
    return { count: sel.length, name, label: btn ? btn.innerText.trim() : '', disabled: btn ? btn.disabled : true };
  });
  record(`${label}: um jogo selecionado ao abrir e confirmar ativo`, init.count === 1 && !init.disabled && init.label === `Criar sala de ${init.name}`, `${init.count} selecionado(s), "${init.label}"`);
  await pickGame(page, 'Jogo da Velha');
  await pickGame(page, 'Bingo');
  const pressed = await page.locator('.app-game[aria-pressed="true"]').count();
  const lbl = (await page.locator('#confirm-create').innerText()).trim();
  record(`${label}: seleção única e rótulo "Criar sala de Bingo"`, pressed === 1 && lbl === 'Criar sala de Bingo', `${pressed} selecionado(s), "${lbl}"`);
  await commonChecks(page, label, vp);
  const c = await checkVisibleWithoutScroll(page, '#confirm-create');
  record(`${label}: #confirm-create visível sem rolar`, c.pass, c.detail);
  const g = await checkGridClearsBar(page);
  record(`${label}: grade termina acima da barra fixa`, g.pass, g.detail);
  // Os nomes dos jogos do catálogo real aparecem sem rolar (também em paisagem baixa).
  const names = page.locator('.app-game-name');
  for (let i = 0; i < (await names.count()); i++) {
    const r = await checkVisibleWithoutScroll(page, names.nth(i));
    record(`${label}: nome do jogo ${i + 1} visível sem rolar`, r.pass, r.detail);
  }
  const t = await checkTapTargets(page, '.central');
  record(`${label}: alvos de toque ≥ 44px`, t.pass, t.detail);
  await shot(page, prefix);
}

const suites = {
  /** Central no navegador (host Node): Início (com e sem nome), ?aviso=, Criar e Entrar. */
  async central(browser, base, vp) {
    const label = `central ${vpName(vp)}`;
    const { context, page } = await newPage(browser, base, label, vp);
    try {
      await page.goto(`${base}${PAGES.central}`, { waitUntil: 'networkidle' });
      await page.waitForSelector('#create-room', { timeout: 5000 }).catch(() => {});
      const state = await page.locator('.central-hero').getAttribute('data-name-state');
      record(`${label}: cabeçalho com nome ("Olá, Ana")`, state === 'com-nome' && /Olá, Ana/.test(await page.locator('.greeting-text').innerText()), state);
      await centralStart(page, `${label} início`, vp, `central-inicio-${vpName(vp)}`);

      // Criar (navegador: sem "Nome da sala").
      await page.click('#create-room');
      record(`${label} criar: sem #room-name no navegador`, (await page.locator('#room-name').count()) === 0);
      await centralCreate(page, `${label} criar`, vp, `central-criar-${vpName(vp)}`);

      // Seta voltar → Início; Entrar.
      await page.click('.screen-back');
      record(`${label}: seta volta ao Início`, await waitView(page, 'inicio'));
      await page.click('#join-room');
      record(`${label} entrar: etapa Entrar`, await waitView(page, 'entrar'));
      await commonChecks(page, `${label} entrar`, vp);
      for (const sel of ['#join-this-room', '#room-address']) {
        record(`${label} entrar: ${sel} presente`, (await page.locator(sel).count()) === 1);
      }
      const t = await checkTapTargets(page, '.central');
      record(`${label} entrar: alvos de toque ≥ 44px`, t.pass, t.detail);
      await shot(page, `central-entrar-${vpName(vp)}`);

      // ?aviso= (FR-015): faixa no topo, URL limpa, os dois botões visíveis.
      for (const aviso of ['closed', 'kicked']) {
        await page.goto(`${base}${PAGES.central}?aviso=${aviso}`, { waitUntil: 'domcontentloaded' });
        await page.waitForSelector('.notice-banner', { timeout: 3000 }).catch(() => {});
        const banner = page.locator('.notice-banner[role="alert"]');
        const okBanner = (await banner.count()) === 1 && (aviso !== 'kicked' || (await banner.evaluate((n) => n.classList.contains('is-error'))));
        record(`${label} aviso=${aviso}: faixa de aviso`, okBanner);
        record(`${label} aviso=${aviso}: URL sem ?aviso`, !new URL(page.url()).search, page.url());
        const bv = await checkVisibleWithoutScroll(page, banner);
        record(`${label} aviso=${aviso}: faixa visível`, bv.pass, bv.detail);
        for (const sel of ['#create-room', '#join-room']) {
          const r = await checkVisibleWithoutScroll(page, sel);
          record(`${label} aviso=${aviso}: ${sel} visível sem rolar`, r.pass, r.detail);
        }
        await commonChecks(page, `${label} aviso=${aviso}`, vp);
        await shot(page, `central-aviso-${aviso}-${vpName(vp)}`);
      }
    } finally {
      await context.close();
    }

    // Sem nome: campo aberto, botões inativos com a dica.
    const empty = await newPage(browser, base, `${label} sem nome`, vp, { name: '' });
    try {
      const p = empty.page;
      await p.goto(`${base}${PAGES.central}`, { waitUntil: 'domcontentloaded' });
      await p.waitForSelector('#my-name', { timeout: 5000 }).catch(() => {});
      const s = await p.evaluate(() => ({
        state: document.querySelector('.central-hero').dataset.nameState,
        field: !document.querySelector('.name-field').hidden,
        create: document.querySelector('#create-room').disabled,
        join: document.querySelector('#join-room').disabled,
        hint: document.querySelector('#my-name-hint').textContent,
      }));
      record(`${label} sem nome: campo aberto e botões inativos com a dica`, s.state === 'sem-nome' && s.field && s.create && s.join && /Digite seu nome para continuar/.test(s.hint), JSON.stringify(s));
      await commonChecks(p, `${label} sem nome`, vp);
      await shot(p, `central-sem-nome-${vpName(vp)}`);
      // Digitar e confirmar com Enter: "Olá, Bia" com o lápis; nome salvo só agora.
      await p.fill('#my-name', 'Bia');
      const before = await p.evaluate(() => localStorage.getItem('juntaai.name'));
      await p.press('#my-name', 'Enter');
      const after = await p.evaluate(() => ({ saved: localStorage.getItem('juntaai.name'), state: document.querySelector('.central-hero').dataset.nameState, create: document.querySelector('#create-room').disabled }));
      record(`${label} sem nome: salva só ao confirmar`, !before && after.saved === 'Bia' && after.state === 'com-nome' && !after.create, `antes ${JSON.stringify(before)}, depois ${JSON.stringify(after)}`);
      // Lápis, apagar e confirmar: o nome anterior continua.
      await p.click('#edit-name');
      await p.fill('#my-name', '');
      await p.press('#my-name', 'Enter');
      const kept = await p.evaluate(() => localStorage.getItem('juntaai.name'));
      record(`${label} sem nome: vazio mantém o anterior`, kept === 'Bia', kept);
    } finally {
      await empty.context.close();
    }
  },

  /**
   * Central com o app simulado: nome da sala em Criar, lista de salas (nome de 40 caracteres), status
   * da busca e "voltar" do Android (Entrar → Início → minimizar).
   */
  async app(browser, base, vp) {
    const label = `app ${vpName(vp)}`;
    const { context, page } = await newPage(browser, base, label, vp, { app: true });
    try {
      await page.goto(`${base}${PAGES.central}`, { waitUntil: 'domcontentloaded' });
      const sim = await page.evaluate(() => Boolean(window.__juntaaiSim && window.Capacitor.isNativePlatform()));
      record(`${label}: app simulado ativo`, sim);
      await page.waitForSelector('#create-room', { timeout: 5000 }).catch(() => {});

      // Criar: "Nome da sala" sugerido.
      await page.click('#create-room');
      await page.waitForSelector('#room-name', { timeout: 3000 }).catch(() => {});
      record(`${label} criar: campo #room-name presente`, (await page.locator('#room-name').count()) === 1);
      if (await page.locator('#room-name').count()) {
        const v = await page.inputValue('#room-name');
        record(`${label} criar: nome sugerido "Sala de Ana"`, v === 'Sala de Ana', v);
      }
      await centralCreate(page, `${label} criar`, vp, `app-criar-${vpName(vp)}`);

      // Volta pelo botão do Android (simulado): Criar → Início.
      await page.evaluate(() => window.__juntaaiSim.emit('App', 'backButton', { canGoBack: true }));
      record(`${label}: "voltar" do Android em Criar → Início`, await waitView(page, 'inicio'), await view(page));

      // Entrar: lista de salas.
      await page.click('#join-room');
      record(`${label} entrar: etapa Entrar`, await waitView(page, 'entrar'));
      const cards = page.locator('.room-card');
      await cards.nth(FAKE_ROOMS.length - 1).waitFor({ timeout: 6000 }).catch(() => {});
      await page.waitForFunction((n) => document.body.textContent.includes(n), LONG_ROOM, { timeout: 3000 }).catch(() => {});
      const n = await cards.count();
      record(`${label}: ${FAKE_ROOMS.length} salas fictícias listadas`, n === FAKE_ROOMS.length, `${n} cartões`);
      const longCard = cards.filter({ hasText: LONG_ROOM });
      record(`${label}: sala de 40 caracteres presente`, (await longCard.count()) === 1);
      await commonChecks(page, `${label} entrar`, vp);
      if (await longCard.count()) {
        const t = await longCard.first().evaluate((card) => {
          const title = card.querySelector('.title') || card;
          const cr = card.getBoundingClientRect();
          const tr = title.getBoundingClientRect();
          const ellipsis = getComputedStyle(title).textOverflow === 'ellipsis';
          return {
            pass: cr.right <= document.documentElement.clientWidth + 0.5 && tr.right <= cr.right + 0.5,
            detail: `cartão ${Math.round(cr.left)}–${Math.round(cr.right)}px, título até ${Math.round(tr.right)}px${ellipsis && title.scrollWidth > title.clientWidth ? ', com reticências' : ''}`,
          };
        });
        record(`${label}: cartão da sala longa cabe na largura`, t.pass, t.detail);
      }
      const status = page.locator('.search-status');
      if (await status.count()) {
        await page.waitForFunction(() => /encontrada/.test(document.querySelector('.search-status').textContent), null, { timeout: 4000 }).catch(() => {});
        const text = (await status.first().innerText()).trim();
        record(`${label}: status da busca sem "(s)"`, !!text && !/\(s\)/.test(text), text);
        const lines = await textLines(status);
        record(`${label}: status da busca em 1 linha`, lines <= 1, `${lines} linha(s)`);
      } else {
        record(`${label}: status da busca presente`, false, 'ausente');
      }
      const t = await checkTapTargets(page, '.central');
      record(`${label} entrar: alvos de toque ≥ 44px`, t.pass, t.detail);
      await shot(page, `app-entrar-${vpName(vp)}`);

      // "Voltar" do Android: Entrar → Início (busca para) → minimizar.
      const stopsBefore = await page.evaluate(() => window.__juntaaiSim.calls.filter((c) => c.method === 'stopDiscovery').length);
      await page.evaluate(() => window.__juntaaiSim.emit('App', 'backButton', { canGoBack: true }));
      const backOk = await waitView(page, 'inicio');
      await sleep(100);
      const stopsAfter = await page.evaluate(() => window.__juntaaiSim.calls.filter((c) => c.method === 'stopDiscovery').length);
      record(`${label}: "voltar" do Android em Entrar → Início e a busca para`, backOk && stopsAfter > stopsBefore, `stopDiscovery ${stopsBefore} → ${stopsAfter}`);
      await page.evaluate(() => window.__juntaaiSim.emit('App', 'backButton', { canGoBack: false }));
      await sleep(100);
      const min = await page.evaluate(() => window.__juntaaiSim.calls.some((c) => c.method === 'minimizeApp'));
      record(`${label}: "voltar" do Android no Início minimiza`, min && (await view(page)) === 'inicio');

      // SC-002: do Início, 2 toques até a tela do jogador da sala encontrada (com o nome do início).
      const bia = FAKE_ROOMS[1];
      const navs = [];
      await page.route(`http://${bia.host}:${bia.port}/?**`, (route) => route.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><title>jogador</title>' }));
      page.on('request', (r) => {
        if (r.isNavigationRequest()) navs.push(r.url());
      });
      let taps = 0;
      await page.click('#join-room');
      taps++;
      const biaCard = page.locator('.room-card', { hasText: 'Bingo em andamento' });
      await biaCard.waitFor({ timeout: 6000 });
      await biaCard.click();
      taps++;
      await page.waitForURL(new RegExp(`${bia.host.replace(/\./g, '\\.')}:${bia.port}`), { timeout: 5000 }).catch(() => {});
      const target = navs.find((u) => u.includes(`${bia.host}:${bia.port}`)) || '';
      record(`${label}: SC-002 entra na sala em ${taps} toques`, taps <= 2 && target === `http://${bia.host}:${bia.port}/?app=1&name=Ana${themeParam()}`, target);
    } finally {
      await context.close();
    }
  },

  /** SC-004: catálogo simulado com 12 jogos a 360×740 (app simulado, com "Nome da sala"). */
  async catalog(browser, base) {
    const vp = { width: 360, height: 740 };
    const label = `catálogo-12 ${vpName(vp)}`;
    const { context, page } = await newPage(browser, base, label, vp, { app: true, catalogSize: 12 });
    try {
      await page.goto(`${base}${PAGES.central}`, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#create-room', { timeout: 5000 });
      await page.click('#create-room');
      await waitView(page, 'criar');
      const g = await page.evaluate(() => {
        const cards = Array.from(document.querySelectorAll('.app-game'));
        const tops = cards.map((c) => Math.round(c.getBoundingClientRect().top));
        const firstRow = cards.filter((c, i) => tops[i] === tops[0]).length;
        const grid = document.querySelector('.app-games').getBoundingClientRect();
        return { count: cards.length, cols: firstRow, height: Math.round(grid.height), vh: window.innerHeight };
      });
      record(`${label}: 12 jogos na grade`, g.count === 12, `${g.count}`);
      record(`${label}: ≥ 2 colunas`, g.cols >= 2, `${g.cols} colunas`);
      record(`${label}: grade ≤ 3 alturas de tela`, g.height <= 3 * g.vh, `${g.height}px para ${g.vh}px (${(g.height / g.vh).toFixed(2)}×)`);
      const c = await checkVisibleWithoutScroll(page, '#confirm-create');
      record(`${label}: #confirm-create visível sem rolar`, c.pass, c.detail);
      await pickGame(page, 'Bingo 11');
      const end = await page.evaluate(async () => {
        window.scrollTo(0, document.documentElement.scrollHeight);
        await new Promise((r) => setTimeout(r, 50));
        const b = document.querySelector('#confirm-create').getBoundingClientRect();
        return { pass: b.top >= 0 && b.bottom <= window.innerHeight, detail: `${Math.round(b.top)}–${Math.round(b.bottom)} de ${window.innerHeight}`, label: document.querySelector('#confirm-create').textContent.trim() };
      });
      record(`${label}: #confirm-create visível com a grade no fim`, end.pass && /Bingo 11/.test(end.label), `${end.detail}, "${end.label}"`);
      const gc = await checkGridClearsBar(page);
      record(`${label}: última carta acima da barra`, gc.pass, gc.detail);
      const o = await checkNoHorizontalOverflow(page);
      record(`${label}: sem estouro horizontal`, o.pass, o.detail);
      await shot(page, `catalogo-12-${vpName(vp)}`);
      await shot(page, `catalogo-12-${vpName(vp)}-inteira`, true);
    } finally {
      await context.close();
    }
  },

  /**
   * Histórico (contracts/central-navigation.md › URL e histórico): pushState ao abrir Criar, rascunho
   * no state, replace ao criar, volta do jogador para Entrar e volta pelo cache do navegador.
   */
  async history(browser, base) {
    const vp = { width: 360, height: 740 };
    const label = `histórico ${vpName(vp)}`;
    {
      const { context, page } = await newPage(browser, base, label, vp);
      try {
        await page.goto(`${base}${PAGES.central}`, { waitUntil: 'domcontentloaded' });
        await page.waitForSelector('#create-room');
        const len0 = await page.evaluate(() => history.length);
        await page.click('#create-room');
        await waitView(page, 'criar');
        const s1 = await page.evaluate(() => ({ len: history.length, state: history.state, url: location.href }));
        record(`${label}: Criar empilha uma entrada (pushState)`, s1.len === len0 + 1 && s1.state && s1.state.juntaaiView === 'criar' && !new URL(s1.url).search, `${len0} → ${s1.len}, ${JSON.stringify(s1.state)}`);
        await pickGame(page, 'Bingo');
        await sleep(400);
        const draft = await page.evaluate(() => history.state && history.state.draft);
        record(`${label}: rascunho no history.state`, draft && draft.game === 'bingo', JSON.stringify(draft));
        // Recarregar: a etapa e o jogo voltam pelo history.state.
        await page.reload({ waitUntil: 'domcontentloaded' });
        const restored = (await waitView(page, 'criar')) && (await page.locator('.app-game[aria-pressed="true"]').innerText()).includes('Bingo');
        record(`${label}: recarregar mantém Criar com o Bingo`, restored, await view(page));
        // Confirmar: location.replace para o painel (o "voltar" do painel não reabre Criar).
        const navs = [];
        page.on('request', (r) => {
          if (r.isNavigationRequest()) navs.push(r.url());
        });
        await page.click('#confirm-create');
        await page.waitForURL(/\/host/, { timeout: 5000 }).catch(() => {});
        const hostUrl = navs.find((u) => /\/host/.test(u)) || '';
        const len2 = await page.evaluate(() => history.length);
        record(`${label}: confirmar abre /host?game=bingo`, /\/host\?game=bingo$/.test(hostUrl), hostUrl);
        // Criar sala → Bingo → Criar sala de Bingo (o recarregar no meio não conta como toque).
        record(`${label}: SC-001 cria a sala em 3 toques`, /\/host\?game=bingo$/.test(hostUrl), 'Criar sala → Bingo → Criar sala de Bingo');
        record(`${label}: confirmar substitui a entrada (replace)`, len2 === len0 + 1, `history.length ${len2} (início ${len0})`);
        await page.goBack({ waitUntil: 'domcontentloaded' });
        const back = await waitView(page, 'inicio');
        record(`${label}: "voltar" do painel vai ao Início, não a Criar`, back && /\/central/.test(page.url()), `${page.url()} · ${await view(page)}`);
      } finally {
        await context.close();
      }
    }
    // Entrar → tela do jogador → voltar: Entrar volta pelo history.state.
    {
      const { context, page } = await newPage(browser, base, `${label} jogador`, vp);
      try {
        await page.goto(`${base}${PAGES.central}`, { waitUntil: 'domcontentloaded' });
        await page.click('#join-room');
        await waitView(page, 'entrar');
        const navs = [];
        page.on('request', (r) => {
          if (r.isNavigationRequest()) navs.push(r.url());
        });
        await page.click('#join-this-room');
        await page.getByRole('button', { name: /Entrar na sala/ }).first().waitFor({ timeout: 5000 }).catch(() => {});
        const playerNav = navs.find((u) => new URL(u).pathname === '/') || '';
        record(`${label}: Entrar nesta sala abre /?name=Ana`, playerNav.endsWith(`/?name=Ana${themeParam()}`), playerNav);
        await page.goBack({ waitUntil: 'domcontentloaded' });
        record(`${label}: voltar do jogador restaura Entrar`, await waitView(page, 'entrar'), `${page.url()} · ${await view(page)}`);
        await page.goBack({ waitUntil: 'domcontentloaded' });
        record(`${label}: voltar de novo vai ao Início`, await waitView(page, 'inicio'), await view(page));
      } finally {
        await context.close();
      }
    }
    // Cache do navegador (bfcache): o Playwright o desliga por padrão; um Chromium próprio sem essa
    // opção. `pageshow` com `persisted` recarrega a página e a etapa volta pelo history.state.
    let bf = null;
    try {
      bf = await browser._e2eChromium.launch({ headless: true, ignoreDefaultArgs: ['--disable-back-forward-cache'] });
    } catch {
      bf = null;
    }
    {
      const b = bf || browser;
      const { context, page } = await newPage(b, base, `${label} bfcache`, vp);
      try {
        await context.addInitScript(() => {
          addEventListener('pageshow', (e) => {
            if (e.persisted) sessionStorage.setItem('e2e.bfcache', String(Date.now()));
          });
        });
        await page.goto(`${base}${PAGES.central}`, { waitUntil: 'domcontentloaded' });
        await page.click('#join-room');
        await waitView(page, 'entrar');
        await page.click('#join-this-room');
        await page.waitForURL((u) => new URL(u).pathname === '/', { timeout: 5000 });
        await page.getByRole('button', { name: /Entrar na sala/ }).first().waitFor({ timeout: 5000 }).catch(() => {});
        await page.goBack({ waitUntil: 'domcontentloaded' });
        await sleep(600);
        await page.waitForLoadState('domcontentloaded');
        let r = await page.evaluate(() => ({
          bf: sessionStorage.getItem('e2e.bfcache'),
          nav: (performance.getEntriesByType('navigation')[0] || {}).type,
          view: document.body.dataset.view,
        }));
        let how = 'cache do navegador real';
        if (!r.bf) {
          // Página não entrou no cache: simula o pageshow persistido e confere a recarga.
          how = 'pageshow persistido simulado';
          await Promise.all([
            page.waitForEvent('load', { timeout: 5000 }),
            page.evaluate(() => {
              sessionStorage.setItem('e2e.bfcache', 'sim');
              dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }));
            }),
          ]).catch(() => {});
          await page.waitForLoadState('domcontentloaded');
          await sleep(200);
          r = await page.evaluate(() => ({ bf: sessionStorage.getItem('e2e.bfcache'), nav: (performance.getEntriesByType('navigation')[0] || {}).type, view: document.body.dataset.view }));
        }
        record(`${label}: volta pelo cache recarrega e restaura Entrar`, !!r.bf && r.nav === 'reload' && r.view === 'entrar', `${how}; navegação "${r.nav}", etapa "${r.view}"`);
      } finally {
        await context.close();
        if (bf) await bf.close().catch(() => {});
      }
    }
  },

  /** FR-014: girar com o teclado aberto e com um jogo selecionado (simulado pelo tamanho da janela). */
  async rotation(browser, base) {
    const label = 'rotação';
    const fieldVisible = (page, sel) =>
      page.evaluate((s) => {
        const el = document.querySelector(s);
        const vv = window.visualViewport;
        const r = el.getBoundingClientRect();
        return { pass: r.top >= vv.offsetTop - 1 && r.bottom <= vv.offsetTop + vv.height + 1, detail: `campo ${Math.round(r.top)}–${Math.round(r.bottom)}, área ${Math.round(vv.offsetTop)}–${Math.round(vv.offsetTop + vv.height)}` };
      }, sel);
    {
      const { context, page } = await newPage(browser, base, label, { width: 360, height: 740 }, { app: true });
      try {
        await page.goto(`${base}${PAGES.central}`, { waitUntil: 'domcontentloaded' });
        await page.click('#create-room');
        await page.waitForSelector('#room-name');
        await pickGame(page, 'Bingo');
        await page.evaluate(() => {
          window.__e2eNode = document.querySelector('#room-name');
        });
        await page.fill('#room-name', 'Sala do Teste');
        await page.focus('#room-name');
        record(`${label} criar: barra some ao digitar`, await page.evaluate(() => document.body.classList.contains('typing') && getComputedStyle(document.querySelector('.create-bar')).display === 'none'));
        await page.setViewportSize({ width: 360, height: 420 }); // teclado aberto, em pé
        await sleep(300);
        let f = await fieldVisible(page, '#room-name');
        record(`${label} criar: campo visível com teclado (em pé)`, f.pass, f.detail);
        await page.setViewportSize({ width: 740, height: 170 }); // gira com o teclado aberto
        await sleep(400);
        f = await fieldVisible(page, '#room-name');
        record(`${label} criar: campo visível com teclado (paisagem)`, f.pass, f.detail);
        await shot(page, 'rotacao-criar-teclado-paisagem');
        record(`${label} criar: foco mantido ao girar`, await page.evaluate(() => document.activeElement && document.activeElement.id === 'room-name'));
        await page.setViewportSize({ width: 740, height: 200 }); // barra de sugestões muda 30 px
        await sleep(200);
        record(`${label} criar: ajuste pequeno da altura não fecha o campo`, await page.evaluate(() => document.activeElement && document.activeElement.id === 'room-name'));
        await page.setViewportSize({ width: 740, height: 360 }); // teclado fecha
        await sleep(300);
        const st = await page.evaluate(() => ({
          typing: document.body.classList.contains('typing'),
          bar: getComputedStyle(document.querySelector('.create-bar')).display,
          same: window.__e2eNode === document.querySelector('#room-name'),
          val: document.querySelector('#room-name').value,
          sel: (document.querySelector('.app-game[aria-pressed=true]') || {}).textContent || '',
          view: document.body.dataset.view,
        }));
        record(`${label} criar: barra fixa volta depois de girar e fechar o teclado`, !st.typing && st.bar !== 'none', JSON.stringify({ typing: st.typing, bar: st.bar }));
        record(`${label} criar: nada se perde (mesmo nó, nome, jogo, etapa)`, st.same && st.val === 'Sala do Teste' && /Bingo/.test(st.sel) && st.view === 'criar', JSON.stringify({ ...st, sel: st.sel.slice(0, 20) }));
        await shot(page, 'rotacao-criar-paisagem');
        await page.setViewportSize({ width: 360, height: 740 });
        await sleep(300);
        const c = await checkVisibleWithoutScroll(page, '#confirm-create');
        record(`${label} criar: em pé de novo, #confirm-create visível`, c.pass, c.detail);
      } finally {
        await context.close();
      }
    }
    {
      const { context, page } = await newPage(browser, base, `${label} início`, { width: 740, height: 360 }, { app: true });
      try {
        await page.goto(`${base}${PAGES.central}`, { waitUntil: 'domcontentloaded' });
        await page.click('#edit-name');
        await page.fill('#my-name', 'Anabela');
        await page.setViewportSize({ width: 740, height: 170 });
        await sleep(400);
        let f = await fieldVisible(page, '#my-name');
        record(`${label} início: #my-name visível com teclado (paisagem)`, f.pass, f.detail);
        await shot(page, 'rotacao-inicio-teclado-paisagem');
        await page.setViewportSize({ width: 360, height: 420 }); // gira para em pé, ainda digitando
        await sleep(300);
        const mid = await page.evaluate(() => ({ val: document.querySelector('#my-name').value, focus: document.activeElement && document.activeElement.id }));
        record(`${label} início: nome em digitação mantido ao girar`, mid.val === 'Anabela' && mid.focus === 'my-name', JSON.stringify(mid));
        await page.setViewportSize({ width: 360, height: 740 });
        await sleep(300);
        await page.click('#join-room');
        await waitView(page, 'entrar');
        await page.setViewportSize({ width: 740, height: 360 });
        await page.locator('#room-address').evaluate((n) => {
          const d = n.closest('details');
          if (d) d.open = true;
        });
        await page.focus('#room-address');
        await page.setViewportSize({ width: 740, height: 170 });
        await sleep(400);
        f = await fieldVisible(page, '#room-address');
        record(`${label} entrar: #room-address visível com teclado (paisagem)`, f.pass, f.detail);
        await shot(page, 'rotacao-entrar-teclado-paisagem');
      } finally {
        await context.close();
      }
    }
  },

  /** Painel do host: lobby, janelas, seletor, jogo (Bingo e Velha), "Jogar também" e o jogador. */
  async host(browser, base, vp) {
    const H = await newPage(browser, base, `host ${vpName(vp)}`, vp, { name: 'Hostina' });
    const P = await newPage(browser, base, `jogador-jogo ${vpName(vp)}`, vp, { name: 'Bia' });
    try {
      await hostFlow(H.page, P.page, base, vp);
    } finally {
      await H.context.close();
      await P.context.close();
    }
  },

  /** Entrada do jogador (`/` e `/?name=…`, inalterada) e leitor de QR. */
  async player(browser, base, vp) {
    const label = `jogador ${vpName(vp)}`;
    const { context, page } = await newPage(browser, base, label, vp, { name: '' });
    try {
      await page.goto(`${base}${PAGES.player}`, { waitUntil: 'domcontentloaded' });
      const btn = page.getByRole('button', { name: /Entrar na sala/ });
      await btn.first().waitFor({ timeout: 5000 }).catch(() => {});
      await commonChecks(page, label, vp);
      const r = await checkVisibleWithoutScroll(page, btn);
      record(`${label}: botão Entrar visível sem rolar`, r.pass, r.detail);
      const t = await checkTapTargets(page, 'form');
      record(`${label}: alvos de toque ≥ 44px no formulário`, t.pass, t.detail);
      await shot(page, `jogador-${vpName(vp)}`);

      // Aberta direto por /?name=… (link do convite e da central): igual à 3.1.0.
      await page.goto(`${base}${PAGES.player}?name=${encodeURIComponent('Zé Bia')}`, { waitUntil: 'domcontentloaded' });
      await btn.first().waitFor({ timeout: 5000 }).catch(() => {});
      const s = await page.evaluate(() => ({
        url: location.href,
        value: (document.querySelector('form input') || {}).value,
        central: Boolean(document.querySelector('#create-room, .central')),
      }));
      record(`${label} ?name=: nome preenchido, URL limpa e sem a central`, s.value === 'Zé Bia' && !new URL(s.url).search && !s.central, JSON.stringify(s));
      const r2 = await checkVisibleWithoutScroll(page, btn);
      record(`${label} ?name=: botão Entrar visível sem rolar`, r2.pass, r2.detail);
    } finally {
      await context.close();
    }
    await qrFlow(browser, base, vp);
  },
};

// ---------- host: jogo, "Jogar também", janelas e seletor ----------

async function cellsMin(page, scope) {
  return page.evaluate((s) => {
    const cells = [...document.querySelectorAll(`${s} .card .cell`)];
    if (!cells.length) return { pass: false, detail: 'sem células' };
    const m = Math.min(...cells.map((c) => Math.min(c.getBoundingClientRect().width, c.getBoundingClientRect().height)));
    return { pass: m >= 43.5, detail: `menor célula ${m.toFixed(1)}px` };
  }, scope);
}

/** Cartão da mesa do Jogo da Velha: nada passa da borda e nenhum nome de jogador some nas reticências. */
async function checkTableCard(page, scope) {
  return page.evaluate((s) => {
    const card = document.querySelector(`${s} .match-table`);
    if (!card) return { pass: false, detail: 'sem mesa' };
    const cr = card.getBoundingClientRect();
    const out = [...card.querySelectorAll('*')].filter((n) => {
      const r = n.getBoundingClientRect();
      return r.width && (r.right > cr.right + 0.5 || r.left < cr.left - 0.5);
    });
    // Nome cortado só é aceito com largura legível (≥ 60 px antes das reticências).
    const seats = [...card.querySelectorAll('.match-seat-name')].map((n) => ({ w: Math.round(n.getBoundingClientRect().width), cut: n.scrollWidth > n.clientWidth + 1 }));
    const names = seats.map((x) => `${x.w}${x.cut ? '…' : ''}`);
    const pass = !out.length && seats.length > 0 && seats.every((x) => !x.cut || x.w >= 60);
    return { pass, detail: `cartão ${Math.round(cr.width)}px; nomes ${names.join('/')}px${out.length ? `; passa da borda: ${out.slice(0, 2).map((n) => n.className || n.tagName).join(', ')}` : ''}` };
  }, scope);
}

async function endAnyGame(page) {
  if (await page.locator('.host-game').count()) {
    await page.locator('.gamebar button.danger').click();
    await page.locator('.confirm-actions button.danger, .confirm-actions button.primary').last().click();
    await page.waitForSelector('#app > .grid-2', { timeout: 5000 });
  }
}

const AREAS = ['.host-pane', '.host-play-pane'];
const BARS = ['.topbar', '.host-game-head .gamebar', '.host-tabs'];

async function hostGameChecks(page, label, vp) {
  record(`${label}: in-game ligado`, await page.evaluate(() => document.body.classList.contains('in-game')));
  let r = await checkNoPageScroll(page);
  record(`${label}: página não rola`, r.pass, r.detail);
  r = await checkNoHorizontalOverflow(page);
  record(`${label}: sem estouro horizontal`, r.pass, r.detail);
  r = await checkTapTargets(page, '.host-game-head');
  record(`${label}: alvos ≥ 44px na barra do jogo`, r.pass, r.detail);
  if (isLS(vp)) {
    const hb = await page.evaluate(() => Math.round(document.querySelector('.host-game-head').getBoundingClientRect().bottom));
    record(`${label}: topo + linha do jogo ≤ 90px (LS)`, hb <= 90, `fundo da linha ${hb}px`);
    r = await page.evaluate(() => {
      const g = document.querySelector('.host-game-head .gamebar').getBoundingClientRect();
      const t = document.querySelector('.host-tabs');
      const tr = t.hidden ? null : t.getBoundingClientRect();
      return { pass: g.height <= 46 && (!tr || Math.abs(tr.top - g.top) < 4), detail: `barra h=${Math.round(g.height)}${tr ? `, abas no topo ${Math.round(tr.top)} vs ${Math.round(g.top)}` : ''}` };
    });
    record(`${label}: barra do jogo e abas numa linha (LS)`, r.pass, r.detail);
    r = await page.evaluate(() => {
      const g = document.querySelector('.host-game-head .gamebar');
      const h1 = g.querySelector('h1').getBoundingClientRect();
      const t = document.querySelector('.host-tabs');
      const tl = t.hidden ? Infinity : t.getBoundingClientRect().left;
      const right = g.getBoundingClientRect().right;
      return {
        pass: g.scrollWidth <= g.clientWidth + 1 && right <= tl + 1 && h1.width >= 30,
        detail: `scroll ${g.scrollWidth}/${g.clientWidth}, barra até ${Math.round(right)}, abas em ${tl === Infinity ? '-' : Math.round(tl)}, título ${Math.round(h1.width)}px`,
      };
    });
    record(`${label}: barra do jogo sem estouro, título visível e abas sem cobrir botões (LS)`, r.pass, r.detail);
  }
  for (const a of AREAS) {
    const vis = await page.locator(a).evaluate((n) => getComputedStyle(n).display !== 'none').catch(() => false);
    if (!vis) continue;
    r = await page.locator(a).evaluate((n) => ({ pass: n.scrollWidth <= n.clientWidth + 1, detail: `${n.scrollWidth}/${n.clientWidth}` }));
    record(`${label}: ${a} sem estouro horizontal`, r.pass, r.detail);
    await page.locator(a).evaluate((n) => {
      n.scrollTop = n.scrollHeight;
    });
    await sleep(80);
    r = await checkBarsNotCovered(page, BARS, AREAS);
    record(`${label}: ${a} rolada até o fim não cobre topo/barra/abas`, r.pass, r.detail);
    r = await checkNoPageScroll(page);
    record(`${label}: ${a} rolada até o fim, página não rola`, r.pass, r.detail);
    await page.locator(a).evaluate((n) => {
      n.scrollTop = 0;
    });
  }
}

/** Ação principal de uma janela inteira na tela e não coberta. */
const modalAction = (loc) =>
  loc.evaluate((el) => {
    const r = el.getBoundingClientRect();
    const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return { pass: r.bottom <= innerHeight && r.top >= 0 && (top === el || el.contains(top)), detail: `${Math.round(r.top)}–${Math.round(r.bottom)} de ${innerHeight}` };
  });

async function hostFlow(page, pl, base, vp) {
  const v = vpName(vp);
  await page.goto(`${base}${PAGES.host}`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.game-card, .host-game', { timeout: 8000 });
  await endAnyGame(page);
  // Lobby.
  await commonChecks(page, `host-lobby ${v}`, vp);
  record(`host-lobby ${v}: in-game desligado`, !(await page.evaluate(() => document.body.classList.contains('in-game'))));
  if (isLS(vp)) {
    const side = await page.evaluate(() => {
      const a = document.querySelector('#app > .grid-2 > .invite').getBoundingClientRect();
      const b = document.querySelector('#app > .grid-2 > .stack').getBoundingClientRect();
      const q = document.querySelector('.invite-card .qr');
      const qr = q && q.getBoundingClientRect();
      return { pass: a.right <= b.left + 1 && (!qr || qr.bottom <= innerHeight), detail: `convite ${Math.round(a.left)}–${Math.round(a.right)}, lista ${Math.round(b.left)}; QR ${qr ? `${Math.round(qr.width)}px até ${Math.round(qr.bottom)}` : '-'}` };
    });
    record(`host-lobby ${v}: QR ao lado da lista e inteiro (LS)`, side.pass, side.detail);
  }
  await shot(page, `host-lobby-${v}`);

  // Sala só com quem joga agora: remove jogadores de viewports anteriores (saem por tempo, ~30 s).
  for (let i = 0; i < 20 && (await page.locator('.kick-btn').count()); i++) {
    await page.locator('.kick-btn').first().click();
    await page.locator('.confirm-actions button.danger').last().click();
    await sleep(250);
  }

  // Jogador entra.
  await pl.goto(`${base}${PAGES.player}`, { waitUntil: 'domcontentloaded' });
  const nameIn = pl.locator('form input').first();
  await nameIn.waitFor({ timeout: 5000 });
  if (!(await nameIn.inputValue())) await nameIn.fill('Bia');
  await pl.getByRole('button', { name: /Entrar na sala/ }).click();
  await sleep(500);

  for (const game of ['Bingo', 'Jogo da Velha']) {
    const g = game === 'Bingo' ? 'bingo' : 'velha';
    // Janela de configuração + seletor.
    await page.locator('.game-card', { hasText: game }).first().click();
    await page.waitForSelector('.modal', { timeout: 3000 });
    const startBtn = page.locator('.modal button[type=submit]');
    let r = await modalAction(startBtn);
    record(`janela ${g} ${v}: botão principal visível sem rolar`, r.pass, r.detail);
    const trig = page.locator('.modal .picker-trigger').first();
    if (await trig.count()) {
      await trig.click();
      await page.waitForSelector('.picker-sheet', { timeout: 2000 });
      await sleep(300);
      r = await page.evaluate(() => {
        const s = document.querySelector('.picker-sheet').getBoundingClientRect();
        const l = document.querySelector('.picker-list').getBoundingClientRect();
        return { pass: s.top >= 0 && s.bottom <= innerHeight && l.height > 40, detail: `cartão ${Math.round(s.left)},${Math.round(s.top)} ${Math.round(s.width)}×${Math.round(s.height)}; lista ${Math.round(l.height)}px` };
      });
      record(`seletor ${g} ${v}: lista visível`, r.pass, r.detail);
      await shot(page, `seletor-${g}-${v}`);
      await page.keyboard.press('Escape');
      await sleep(300);
    }
    await shot(page, `janela-${g}-${v}`);
    await startBtn.click();
    await page.waitForSelector('.host-game', { timeout: 5000 });
    await sleep(600);
    if (g === 'bingo') {
      const draw = page.getByRole('button', { name: /Sortear número/ });
      r = await checkVisibleWithoutScroll(page, draw);
      record(`host-bingo ${v}: "Sortear número" visível sem rolar`, r.pass, r.detail);
      await draw.click().catch(() => {});
      await sleep(300);
    }
    await hostGameChecks(page, `host-${g} ${v} (só painel)`, vp);
    await shot(page, `host-${g}-painel-${v}`);

    // "Jogar também".
    await page.locator('.gamebar button', { hasText: /Jogar também/ }).or(page.locator('.gamebar button[aria-label="Jogar também"]')).first().click();
    await page.waitForSelector('.modal input', { timeout: 3000 });
    const entrar = page.locator('.modal button[type=submit]');
    r = await modalAction(entrar);
    record(`janela jogar ${g} ${v}: "Entrar no jogo" visível`, r.pass, r.detail);
    await entrar.click();
    await page.waitForFunction(() => document.querySelector('.host-split.playing'), null, { timeout: 5000 });
    await sleep(900);
    const side = vp.width >= 1100;
    if (g === 'velha') {
      // Host + Bia: "Começar rodada" forma uma mesa com os dois (tabuleiro no painel e no jogador).
      if (!side) await page.locator('#host-tab-panel').click();
      await page.locator('.host-pane').getByRole('button', { name: 'Começar rodada' }).click();
      await page.waitForSelector('.host-play-pane .velha-board', { timeout: 5000 }).catch(() => {});
      await pl.waitForSelector('.velha-board', { timeout: 5000 }).catch(() => {});
      record(`host-velha ${v}: rodada com tabuleiro no host e no jogador`, (await page.locator('.host-play-pane .velha-board').count()) > 0 && (await pl.locator('.velha-board').count()) > 0);
    }
    if (side) {
      r = await checkDisjoint(page, AREAS);
      record(`host-${g} ${v}: lado a lado sem interseção`, r.pass, r.detail);
      await hostGameChecks(page, `host-${g} ${v} (lado a lado)`, vp);
      await shot(page, `host-${g}-lado-a-lado-${v}`);
    } else {
      for (const tab of ['play', 'panel']) {
        await page.locator(tab === 'play' ? '#host-tab-play' : '#host-tab-panel').click();
        await sleep(300);
        await hostGameChecks(page, `host-${g} ${v} (aba ${tab === 'play' ? 'Minha jogada' : 'Painel'})`, vp);
        await shot(page, `host-${g}-aba-${tab === 'play' ? 'jogada' : 'painel'}-${v}`);
      }
      await page.locator('#host-tab-play').click();
      await sleep(200);
      r = await page.evaluate(async () => {
        const pp = document.querySelector('.host-play-pane');
        pp.scrollTop = 120;
        const want = pp.scrollTop;
        document.querySelector('#host-tab-panel').click();
        await new Promise((ok) => setTimeout(ok, 50));
        document.querySelector('#host-tab-play').click();
        await new Promise((ok) => setTimeout(ok, 50));
        return { pass: Math.abs(pp.scrollTop - want) < 2, detail: `${want} → ${pp.scrollTop}` };
      });
      record(`host-${g} ${v}: cada aba guarda a rolagem`, r.pass, r.detail);
    }
    // Jogada embutida.
    await page.locator('.host-play-pane').evaluate((n) => {
      n.scrollTop = 0;
    });
    if (g === 'bingo') {
      if (isLS(vp)) {
        r = await checkTogether(page, '.host-play-pane .card', '.host-play-pane .bingo-btn');
        record(`embutido-bingo ${v}: cartela e BINGO! juntos`, r.pass, r.detail);
        r = await cellsMin(page, '.host-play-pane');
        record(`embutido-bingo ${v}: células ≥ 44px`, r.pass, r.detail);
      }
      record(`embutido-bingo ${v}: celebração fora da área isolada`, await page.evaluate(() => !document.querySelector('.host-play-pane .bingo-celebrate, .host-play-pane .confetti')));
    } else if (isLS(vp)) {
      r = await checkTogether(page, '.host-play-pane .velha-board', '.host-play-pane .match-status');
      record(`embutido-velha ${v}: tabuleiro e status juntos`, r.pass, r.detail);
      r = await checkTableCard(page, '.host-play-pane');
      record(`embutido-velha ${v}: cartão da mesa sem cortes`, r.pass, r.detail);
    }

    // Tela de jogo do jogador.
    await sleep(300);
    await pl.evaluate(() => window.scrollTo(0, 0));
    if (g === 'bingo') {
      await pl.waitForSelector('.bingo-player .card', { timeout: 5000 }).catch(() => {});
      if (isLS(vp)) {
        r = await checkTogether(pl, '.bingo-player .card', '.bingo-btn');
        record(`jogador-bingo ${v}: cartela e BINGO! juntos`, r.pass, r.detail);
        r = await cellsMin(pl, '.bingo-player');
        record(`jogador-bingo ${v}: células ≥ 44px`, r.pass, r.detail);
        r = await pl.evaluate(() => {
          const hgt = document.querySelector('.topbar').getBoundingClientRect().height;
          return { pass: hgt <= 53.5, detail: `${hgt}px` };
        });
        record(`jogador-bingo ${v}: topo ≤ 53px (LS)`, r.pass, r.detail);
        r = await checkTapTargets(pl, '.topbar');
        record(`jogador-bingo ${v}: alvos ≥ 44px no topo`, r.pass, r.detail);
      }
      await commonChecks(pl, `jogador-bingo ${v}`, vp);
      // Girar no meio da partida (FR-014): nada é reconstruído.
      if (v === '360x740') {
        const before = await pl.evaluate(() => {
          window.__e2eCard = document.querySelector('.bingo-player .card');
          return document.querySelectorAll('.bingo-player .card .cell.marked, .bingo-player .card .cell[aria-pressed="true"]').length;
        });
        await pl.setViewportSize({ width: 740, height: 360 });
        await sleep(400);
        r = await checkTogether(pl, '.bingo-player .card', '.bingo-btn');
        const same = await pl.evaluate((n) => ({ same: window.__e2eCard === document.querySelector('.bingo-player .card'), marked: document.querySelectorAll('.bingo-player .card .cell.marked, .bingo-player .card .cell[aria-pressed="true"]').length, n }), before);
        record(`jogador-bingo girado 360x740→740x360: mesma cartela e marcações`, same.same && same.marked === same.n, JSON.stringify(same));
        record(`jogador-bingo girado 740x360: cartela e BINGO! juntos`, r.pass, r.detail);
        await shot(pl, 'jogador-bingo-girado-740x360');
        await pl.setViewportSize(vp);
        await sleep(200);
      }
    } else {
      await pl.waitForSelector('.match-ui', { timeout: 5000 }).catch(() => {});
      await sleep(400);
      if (isLS(vp)) {
        r = await checkTogether(pl, '.velha-board', '.match-status');
        record(`jogador-velha ${v}: tabuleiro e status juntos`, r.pass, r.detail);
        r = await checkTableCard(pl, '.match-ui');
        record(`jogador-velha ${v}: cartão da mesa sem cortes`, r.pass, r.detail);
      }
      await commonChecks(pl, `jogador-velha ${v}`, vp);
    }
    await shot(pl, `jogador-${g}-${v}`);
    if (isLS(vp)) {
      await page.evaluate(async () => {
        const m = await import('/js/ui.js');
        m.toast('Aviso de teste', 'info', 4000);
      });
      await sleep(300);
      r = await page.evaluate(() => {
        const t = document.querySelector('.toasts').getBoundingClientRect();
        const head = document.querySelector('.host-game-head') || document.querySelector('.topbar');
        return { pass: t.top < innerHeight / 2 && t.right >= innerWidth - 40 && t.top >= head.getBoundingClientRect().bottom - 1, detail: `${Math.round(t.left)},${Math.round(t.top)} ${Math.round(t.width)}px` };
      });
      record(`aviso ${g} ${v}: canto superior direito, abaixo das barras (LS)`, r.pass, r.detail);
    }
    // Parar de jogar e encerrar o jogo → lobby com rolagem normal.
    await page.locator('.gamebar button', { hasText: /Jogando/ }).or(page.locator('.gamebar button[aria-label^="Jogando"]')).first().click();
    await page.locator('.confirm-actions button').last().click();
    await sleep(300);
    await endAnyGame(page);
    record(`host ${v}: lobby sem in-game e com rolagem (${g})`, await page.evaluate(() => !document.body.classList.contains('in-game') && getComputedStyle(document.body).overflow !== 'hidden'));
  }
}

// ---------- leitor de QR ----------

async function qrFlow(browser, base, vp) {
  const label = `leitor-qr ${vpName(vp)}`;
  const { context, page } = await newPage(browser, base, label, vp);
  try {
    await page.goto(`${base}${PAGES.central}`, { waitUntil: 'domcontentloaded' });
    // No navegador o botão só aparece com câmera: abre o leitor pelo módulo.
    const ok = await page.evaluate(async () => {
      try {
        const m = await import('/js/qr-scanner.js');
        m.openScanner({ accept: () => false });
        return true;
      } catch (e) {
        return String(e);
      }
    });
    await page.waitForSelector('.qr-scanner', { timeout: 3000 }).catch(() => {});
    await sleep(500);
    if (!(await page.locator('.qr-scanner').count())) {
      record(`${label}: abriu`, false, String(ok));
      return;
    }
    let r = await checkVisibleWithoutScroll(page, '.qr-cancel');
    record(`${label}: Cancelar visível`, r.pass, r.detail);
    if (isLS(vp)) {
      r = await page.evaluate(() => {
        const b = document.querySelector('.qr-bottom').getBoundingClientRect();
        return { pass: b.left > innerWidth / 2 && b.height > innerHeight * 0.9, detail: `${Math.round(b.left)} ${Math.round(b.width)}×${Math.round(b.height)}` };
      });
      record(`${label}: painel lateral (LS)`, r.pass, r.detail);
    }
    await shot(page, `leitor-qr-${vpName(vp)}`);
  } finally {
    await context.close();
  }
}

// ---------- feature 006: polimento da central (quickstart.md › Automático) ----------

/** Viewports da 006: Início (SC-004) em retrato, mais o tablet em pé; descrições (SC-002) a 320/360/412; Entrar a 360×740. */
export const VP_006 = {
  inicio: [
    { width: 360, height: 740 },
    { width: 412, height: 915 },
    { width: 800, height: 1280 }, // tablet em pé (além do SC-004): mesma regra de vazio
  ],
  criar: [
    { width: 320, height: 640 },
    { width: 360, height: 740 },
    { width: 412, height: 915 },
  ],
  entrar: { width: 360, height: 740 },
};

/** Prazo do SC-003: sem salas, o QR vira a ação principal em até 12 s. */
const EMPTY_DEADLINE_MS = 12000;

/**
 * SC-004: centro vertical dos dois botões do Início (fração da altura) e o maior vazio contínuo na
 * vertical, contando as bordas da tela. Conteúdo = botões, campos, imagens/SVG e elementos com texto
 * próprio, visíveis e dentro da janela (página no topo).
 */
export async function homeLayout(page) {
  await page.evaluate(() => window.scrollTo(0, 0));
  return page.evaluate(() => {
    const vh = window.innerHeight;
    const vw = document.documentElement.clientWidth;
    const visible = (n) => {
      const cs = getComputedStyle(n);
      if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) === 0) return false;
      const r = n.getBoundingClientRect();
      return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < vh && r.right > 0 && r.left < vw;
    };
    const centers = ['#create-room', '#join-room'].map((s) => {
      const n = document.querySelector(s);
      if (!n || !visible(n)) return null;
      const r = n.getBoundingClientRect();
      return (r.top + r.height / 2) / vh;
    });
    const spans = [];
    for (const n of document.body.querySelectorAll('*')) {
      const tag = n.tagName.toLowerCase();
      const own = Array.from(n.childNodes).some((c) => c.nodeType === 3 && c.textContent.trim());
      const media = ['button', 'input', 'textarea', 'select', 'img', 'svg', 'canvas', 'video'].includes(tag);
      if (!own && !media) continue;
      if (n.closest('svg') && tag !== 'svg') continue;
      if (!visible(n)) continue;
      const r = n.getBoundingClientRect();
      spans.push([Math.max(0, r.top), Math.min(vh, r.bottom)]);
    }
    spans.sort((a, b) => a[0] - b[0]);
    let cursor = 0;
    let gap = 0;
    let at = 0;
    for (const [t, b] of spans) {
      if (t - cursor > gap) {
        gap = t - cursor;
        at = cursor;
      }
      cursor = Math.max(cursor, b);
    }
    if (vh - cursor > gap) {
      gap = vh - cursor;
      at = cursor;
    }
    return { centers, gap, gapRatio: gap / vh, gapAt: Math.round(at), vh };
  });
}

/**
 * SC-005: contraste do texto de um botão contra o fundo do próprio botão, com a opacidade de grupo
 * dos ancestrais e o fundo da página (tela branca no fim). Fundos em gradiente: pior caso entre as
 * cores do gradiente. Resultado: { ratio, detail }.
 */
export async function buttonContrast(locator) {
  return locator.first().evaluate((el) => {
    const parse = (str) => {
      const m = String(str).match(/rgba?\(([^)]+)\)/);
      if (!m) return null;
      const p = m[1].split(/[\s,/]+/).filter(Boolean).map(Number);
      return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 };
    };
    const gradientStops = (img) => (String(img).match(/rgba?\([^)]+\)/g) || []).map(parse).filter(Boolean);
    // Premultiplicado: { r, g, b, a } com r,g,b já multiplicados por a.
    const pre = (c) => ({ r: c.r * c.a, g: c.g * c.a, b: c.b * c.a, a: c.a });
    const over = (src, dst) => ({ r: src.r + (1 - src.a) * dst.r, g: src.g + (1 - src.a) * dst.g, b: src.b + (1 - src.a) * dst.b, a: src.a + (1 - src.a) * dst.a });
    const scale = (c, o) => ({ r: c.r * o, g: c.g * o, b: c.b * o, a: c.a * o });
    const chain = [];
    for (let n = el; n; n = n.parentElement) chain.push(n);
    // Cada nível pode ter várias cores de fundo (gradiente): combina todas e fica com o pior caso.
    const bgOptions = chain.map((n) => {
      const cs = getComputedStyle(n);
      const opts = [];
      const base = parse(cs.backgroundColor) || { r: 0, g: 0, b: 0, a: 0 };
      const stops = cs.backgroundImage && cs.backgroundImage !== 'none' ? gradientStops(cs.backgroundImage) : [];
      if (stops.length) for (const s of stops) opts.push(over(pre(s), pre(base)));
      else opts.push(pre(base));
      return { opts, opacity: Number(cs.opacity) };
    });
    const text = parse(getComputedStyle(el).color);
    const lum = (c) => {
      const f = (v) => {
        const x = v / 255;
        return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
      };
      return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b);
    };
    const render = (leaf, picks) => {
      // Do botão até a raiz: grupo(i) = opacidade_i × (conteúdo sobre o fundo_i).
      let g = leaf;
      for (let i = 0; i < chain.length; i++) g = scale(over(g, picks[i]), bgOptions[i].opacity);
      return over(g, { r: 255, g: 255, b: 255, a: 1 });
    };
    // Combinações: só o próprio botão e o primeiro ancestral opaco podem ter gradiente relevante;
    // para limitar, varia cada nível isoladamente mantendo a primeira opção dos demais.
    const firstPicks = bgOptions.map((b) => b.opts[0]);
    let worst = Infinity;
    let worstDetail = '';
    const tryPicks = (picks) => {
      const fg = render(pre(text), picks);
      const bg = render({ r: 0, g: 0, b: 0, a: 0 }, picks);
      const l1 = lum(fg);
      const l2 = lum(bg);
      const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
      if (ratio < worst) {
        worst = ratio;
        const hex = (c) => `rgb(${Math.round(c.r)},${Math.round(c.g)},${Math.round(c.b)})`;
        worstDetail = `texto ${hex(fg)} sobre ${hex(bg)}`;
      }
    };
    tryPicks(firstPicks);
    bgOptions.forEach((b, i) => {
      for (let k = 1; k < b.opts.length; k++) tryPicks(firstPicks.map((p, j) => (j === i ? b.opts[k] : p)));
    });
    const cs = getComputedStyle(el);
    return { ratio: worst, detail: `${worst.toFixed(2)}:1 (${worstDetail}; opacity ${cs.opacity}, disabled ${el.disabled})` };
  });
}

/** SC-002: cada `.app-game-desc` em ≤ 2 linhas, sem reticências e sem texto escondido. */
async function checkGameDescs(page) {
  return page.evaluate(() => {
    const cards = Array.from(document.querySelectorAll('.app-game'));
    if (!cards.length) return { pass: false, detail: 'sem cartões' };
    const bad = [];
    const info = [];
    for (const card of cards) {
      const name = (card.querySelector('.app-game-name') || card).textContent.trim().slice(0, 20);
      const d = card.querySelector('.app-game-desc');
      if (!d) {
        bad.push(`${name}: sem .app-game-desc`);
        continue;
      }
      const cs = getComputedStyle(d);
      let lh = parseFloat(cs.lineHeight);
      if (!lh) lh = parseFloat(cs.fontSize) * 1.2;
      const pad = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom);
      const lines = Math.round((d.scrollHeight - pad) / lh);
      const clipped = d.scrollHeight > d.clientHeight + 1 || d.scrollWidth > d.clientWidth + 1;
      const ellipsis = /…|\.\.\.$/.test(d.textContent.trim()) || (cs.textOverflow === 'ellipsis' && clipped) || (cs.webkitLineClamp && cs.webkitLineClamp !== 'none' && clipped);
      info.push(`${name}=${lines}`);
      if (lines > 2) bad.push(`${name}: ${lines} linhas`);
      if (clipped) bad.push(`${name}: texto cortado`);
      if (ellipsis) bad.push(`${name}: reticências`);
    }
    return { pass: !bad.length, detail: bad.length ? bad.join('; ') : `linhas ${info.join(', ')}` };
  });
}

/** SC-006: quantos botões `.primary` estão visíveis na janela agora (página no topo). */
async function visiblePrimaries(page) {
  return page.evaluate(() => {
    const vh = window.innerHeight;
    const list = [];
    for (const n of document.querySelectorAll('button.primary, .btn.primary')) {
      const cs = getComputedStyle(n);
      if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) === 0) continue;
      if (n.closest('[hidden], details:not([open]) > :not(summary)')) continue;
      const r = n.getBoundingClientRect();
      if (!r.width || !r.height || r.bottom <= 0 || r.top >= vh) continue;
      list.push(`${n.id ? `#${n.id}` : ''}"${n.textContent.trim().slice(0, 20)}"`);
    }
    return list;
  });
}

/** Abre Entrar (app simulado) e devolve o instante do clique. */
async function openJoin(page, base) {
  await page.goto(`${base}${PAGES.central}`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#join-room', { timeout: 5000 });
  const t0 = Date.now();
  await page.click('#join-room');
  await waitView(page, 'entrar');
  return t0;
}

async function polimentoBase(browser, base) {
  // Início com nome: botões na metade de baixo, sem vazio grande e selo da rede local.
  for (const vp of VP_006.inicio) {
    const label = `006 início ${vpName(vp)}`;
    const { context, page } = await newPage(browser, base, label, vp);
    try {
      await page.goto(`${base}${PAGES.central}`, { waitUntil: 'networkidle' });
      await page.waitForSelector('#create-room', { timeout: 5000 }).catch(() => {});
      const h = await homeLayout(page);
      const ok = h.centers.every((c) => c !== null && c > 0.5);
      record(`${label}: centro dos botões abaixo de 50% (SC-004)`, ok, h.centers.map((c) => (c === null ? 'invisível' : `${Math.round(c * 100)}%`)).join(' / '));
      record(`${label}: maior vazio contínuo ≤ 25% (SC-004)`, h.gapRatio <= 0.25, `${Math.round(h.gap)}px a partir de ${h.gapAt}px (${Math.round(h.gapRatio * 100)}% de ${h.vh}px)`);
      const badge = page.locator('.net-badge');
      const b = (await badge.count()) ? await checkVisibleWithoutScroll(page, badge) : { pass: false, detail: 'ausente' };
      record(`${label}: selo .net-badge visível`, b.pass, b.detail);
    } finally {
      await context.close();
    }
  }

  // Início sem nome: botões inativos com texto legível (SC-005).
  for (const vp of VP_006.inicio) {
    const label = `006 início sem nome ${vpName(vp)}`;
    const { context, page } = await newPage(browser, base, label, vp, { name: '' });
    try {
      await page.goto(`${base}${PAGES.central}`, { waitUntil: 'networkidle' });
      await page.waitForSelector('#create-room', { timeout: 5000 }).catch(() => {});
      for (const sel of ['#create-room', '#join-room']) {
        const loc = page.locator(sel);
        if (!(await loc.count())) {
          record(`${label}: ${sel} inativo com contraste ≥ 4,5:1 (SC-005)`, false, 'ausente');
          continue;
        }
        const disabled = await loc.isDisabled();
        const c = await buttonContrast(loc);
        record(`${label}: ${sel} inativo com contraste ≥ 4,5:1 (SC-005)`, disabled && c.ratio >= 4.5, c.detail);
      }
      await shot(page, `006-inicio-sem-nome-${vpName(vp)}`);
    } finally {
      await context.close();
    }
  }

  // Criar (app simulado, com "Nome da sala"): seleção inicial, ordem, descrições e jogadores.
  for (const vp of VP_006.criar) {
    const label = `006 criar ${vpName(vp)}`;
    const { context, page } = await newPage(browser, base, label, vp, { app: true });
    try {
      await page.goto(`${base}${PAGES.central}`, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#create-room', { timeout: 5000 });
      await page.click('#create-room');
      await waitView(page, 'criar');
      await page.waitForSelector('.app-game', { timeout: 3000 }).catch(() => {});
      const pressed = await page.locator('.app-game[aria-pressed="true"]').count();
      record(`${label}: um jogo selecionado ao abrir (FR-001)`, pressed === 1, `${pressed} selecionado(s)`);
      const order = await page.evaluate(() => {
        const g = document.querySelector('.app-games');
        const n = document.querySelector('#room-name');
        if (!g || !n) return { pass: false, detail: `${g ? '' : '.app-games '}${n ? '' : '#room-name '}ausente` };
        const before = Boolean(g.compareDocumentPosition(n) & Node.DOCUMENT_POSITION_FOLLOWING);
        const gt = g.getBoundingClientRect().top;
        const nt = n.getBoundingClientRect().top;
        return { pass: before && gt < nt, detail: `grade no topo ${Math.round(gt)}px, nome ${Math.round(nt)}px, ordem no DOM ${before ? 'grade → nome' : 'nome → grade'}` };
      });
      record(`${label}: grade antes de #room-name (FR-003)`, order.pass, order.detail);
      const d = await checkGameDescs(page);
      record(`${label}: descrições em ≤ 2 linhas sem reticências (SC-002)`, d.pass, d.detail);
      const velha = page.locator('.app-game', { has: page.locator('.app-game-name', { hasText: /^Jogo da Velha$/ }) });
      if (await velha.count()) {
        const text = (await velha.first().innerText()).replace(/\s+/g, ' ').trim();
        record(`${label}: Jogo da Velha sem "1+ jogadores" (SC-002)`, !/1\s*\+\s*jogador/i.test(text), text.slice(0, 80));
      } else {
        record(`${label}: Jogo da Velha sem "1+ jogadores" (SC-002)`, false, 'cartão ausente');
      }
    } finally {
      await context.close();
    }
  }

  // Entrar sem salas (app simulado): radar → QR principal em ≤ 12 s; no máximo 1 ação principal.
  {
    const vp = VP_006.entrar;
    const label = `006 entrar sem salas ${vpName(vp)}`;
    const { context, page } = await newPage(browser, base, label, vp, { app: true, rooms: [] });
    try {
      const t0 = await openJoin(page, base);
      const start = await page.evaluate(() => {
        const s = document.querySelector('#salas');
        const r = document.querySelector('#salas .radar');
        const vis = r && r.getBoundingClientRect().height > 0 && getComputedStyle(r).visibility !== 'hidden';
        return { phase: s ? s.dataset.phase || '' : 'sem #salas', radar: Boolean(vis) };
      });
      record(`${label}: começa em "searching" com .radar visível (FR-009)`, start.phase === 'searching' && start.radar, JSON.stringify(start));
      let p = await visiblePrimaries(page);
      record(`${label}: no máximo 1 ação principal na busca (SC-006)`, p.length <= 1, p.join(', ') || 'nenhuma');
      const reached = await page
        .waitForFunction(() => {
          const s = document.querySelector('#salas');
          const q = document.querySelector('#scan-qr');
          return s && s.dataset.phase === 'empty' && q && q.classList.contains('primary');
        }, null, { timeout: Math.max(0, EMPTY_DEADLINE_MS - (Date.now() - t0)), polling: 200 })
        .then(
          () => true,
          () => false
        );
      const elapsed = Date.now() - t0;
      const st = await page.evaluate(() => ({ phase: (document.querySelector('#salas') || {}).dataset?.phase || '', qr: Boolean(document.querySelector('#scan-qr')), qrPrimary: Boolean(document.querySelector('#scan-qr.primary')) }));
      record(`${label}: "empty" com #scan-qr.primary em ≤ 12 s (SC-003)`, reached, `${(elapsed / 1000).toFixed(1)} s; ${JSON.stringify(st)}`);
      p = await visiblePrimaries(page);
      record(`${label}: no máximo 1 ação principal sem salas (SC-006)`, p.length <= 1, p.join(', ') || 'nenhuma');
      const o = await checkNoHorizontalOverflow(page);
      record(`${label}: sem estouro horizontal`, o.pass, o.detail);
    } finally {
      await context.close();
    }
  }

  // Entrar com salas: lista em destaque, QR secundário.
  {
    const vp = VP_006.entrar;
    const label = `006 entrar com salas ${vpName(vp)}`;
    const { context, page } = await newPage(browser, base, label, vp, { app: true });
    try {
      await openJoin(page, base);
      await page.locator('.room-card').first().waitFor({ timeout: 6000 }).catch(() => {});
      await page.waitForFunction(() => (document.querySelector('#salas') || {}).dataset?.phase === 'found', null, { timeout: 3000 }).catch(() => {});
      const st = await page.evaluate(() => {
        const s = document.querySelector('#salas');
        const list = document.querySelector('#salas .rooms-list');
        const lr = list && list.getBoundingClientRect();
        const q = document.querySelector('#scan-qr');
        return {
          phase: s ? s.dataset.phase || '' : 'sem #salas',
          list: Boolean(lr && lr.height > 0 && lr.top < window.innerHeight),
          cards: document.querySelectorAll('.room-card').length,
          qr: Boolean(q),
          qrPrimary: Boolean(q && q.classList.contains('primary')),
        };
      });
      record(`${label}: "found" com .rooms-list visível (FR-011)`, st.phase === 'found' && st.list && st.cards > 0, JSON.stringify(st));
      record(`${label}: #scan-qr secundário (FR-011)`, st.qr && !st.qrPrimary, JSON.stringify({ qr: st.qr, qrPrimary: st.qrPrimary }));
      const p = await visiblePrimaries(page);
      record(`${label}: no máximo 1 ação principal (SC-006)`, p.length <= 1, p.join(', ') || 'nenhuma');
    } finally {
      await context.close();
    }
  }

  // "Reduzir movimento": nenhuma animação rodando no radar (FR-016).
  {
    const vp = VP_006.entrar;
    const label = `006 entrar reduzir movimento ${vpName(vp)}`;
    const { context, page } = await newPage(browser, base, label, vp, { app: true, rooms: [], reducedMotion: 'reduce' });
    try {
      await openJoin(page, base);
      await sleep(300);
      const r = await page.evaluate(() => {
        const radar = document.querySelector('.radar');
        if (!radar) return { pass: false, detail: '.radar ausente' };
        const running = radar.getAnimations({ subtree: true }).filter((a) => a.playState === 'running');
        const named = [];
        for (const n of [radar, ...radar.querySelectorAll('*')]) {
          for (const pseudo of [null, '::before', '::after']) {
            const cs = getComputedStyle(n, pseudo);
            if (cs.animationName && cs.animationName !== 'none' && cs.animationPlayState !== 'paused' && parseFloat(cs.animationDuration) > 0.01) named.push(`${n.tagName.toLowerCase()}${pseudo || ''}:${cs.animationName}`);
          }
        }
        return { pass: !running.length && !named.length, detail: `${running.length} animação(ões) rodando${named.length ? `; ${named.slice(0, 3).join(', ')}` : ''}` };
      });
      record(`${label}: radar sem animação (FR-016)`, r.pass, r.detail);
    } finally {
      await context.close();
    }
  }
}

/** Viewports das capturas da 006 (T018): três retratos e a paisagem baixa de referência. */
export const VP_006_SHOTS = [
  { width: 320, height: 640 },
  { width: 360, height: 740 },
  { width: 412, height: 915 },
  { width: 740, height: 360 },
  { width: 568, height: 320 },
];

/** Animações rodando em `sel` (e dentro dele). */
const runningAnimations = (page, sel) =>
  page.evaluate((s) => {
    const out = [];
    for (const n of document.querySelectorAll(s)) for (const a of n.getAnimations({ subtree: true })) if (a.playState === 'running') out.push(a.animationName || a.constructor.name);
    return out;
  }, sel);

/** Início, Criar e Entrar (buscando, sem salas e com salas) nos 4 viewports, com as garantias da 005. */
async function polimentoCapturas(browser, base) {
  for (const vp of VP_006_SHOTS) {
    const v = vpName(vp);
    {
      const label = `006 capturas ${v}`;
      const { context, page } = await newPage(browser, base, label, vp, { app: true });
      try {
        await page.goto(`${base}${PAGES.central}`, { waitUntil: 'domcontentloaded' });
        await page.waitForSelector('#create-room', { timeout: 5000 });
        await commonChecks(page, `${label} início`, vp);
        for (const sel of ['#create-room', '#join-room', '.net-badge']) {
          const r = await checkVisibleWithoutScroll(page, sel);
          record(`${label} início: ${sel} visível sem rolar`, r.pass, r.detail);
        }
        await shot(page, `006-inicio-${v}`);
        await page.click('#create-room');
        await waitView(page, 'criar');
        await page.waitForSelector('.app-game', { timeout: 3000 }).catch(() => {});
        await commonChecks(page, `${label} criar`, vp);
        const c = await checkVisibleWithoutScroll(page, '#confirm-create');
        record(`${label} criar: #confirm-create visível sem rolar`, c.pass, c.detail);
        const size = await page.locator('.app-games').getAttribute('data-size');
        record(`${label} criar: catálogo real em data-size="few"`, size === 'few', String(size));
        const t = await checkTapTargets(page, '.central');
        record(`${label} criar: alvos de toque ≥ 44px`, t.pass, t.detail);
        await shot(page, `006-criar-${v}`);
        await page.click('.screen-back');
        await waitView(page, 'inicio');
        await page.click('#join-room');
        await waitView(page, 'entrar');
        await page.locator('.room-card').first().waitFor({ timeout: 6000 }).catch(() => {});
        await page.waitForFunction(() => (document.querySelector('#salas') || {}).dataset?.phase === 'found', null, { timeout: 3000 }).catch(() => {});
        await sleep(400); // entrada suave da lista
        await commonChecks(page, `${label} entrar com salas`, vp);
        const p = await visiblePrimaries(page);
        record(`${label} entrar com salas: no máximo 1 ação principal`, p.length <= 1, p.join(', ') || 'nenhuma');
        const tt = await checkTapTargets(page, '.central');
        record(`${label} entrar com salas: alvos de toque ≥ 44px`, tt.pass, tt.detail);
        await shot(page, `006-entrar-salas-${v}`);
      } finally {
        await context.close();
      }
    }
    {
      const label = `006 capturas ${v} entrar sem salas`;
      const { context, page } = await newPage(browser, base, label, vp, { app: true, rooms: [] });
      try {
        const t0 = await openJoin(page, base);
        const phase = await page.evaluate(() => (document.querySelector('#salas') || {}).dataset?.phase || '');
        record(`${label}: começa em "searching"`, phase === 'searching', phase);
        await commonChecks(page, `${label} (busca)`, vp);
        const r = await checkVisibleWithoutScroll(page, '#salas .radar');
        record(`${label}: radar visível sem rolar`, r.pass, r.detail);
        await sleep(500); // entrada suave do radar terminada (a busca segue em "searching")
        await shot(page, `006-entrar-buscando-${v}`);
        await shot(page, `006-pose-procurando-${v}`);
        const reached = await page
          .waitForFunction(() => (document.querySelector('#salas') || {}).dataset?.phase === 'empty' && document.querySelector('#scan-qr.primary'), null, { timeout: Math.max(0, EMPTY_DEADLINE_MS - (Date.now() - t0)), polling: 200 })
          .then(
            () => true,
            () => false
          );
        record(`${label}: "empty" com QR principal em ≤ 12 s`, reached, `${((Date.now() - t0) / 1000).toFixed(1)} s`);
        await sleep(400); // fim da entrada suave da fase (0,28 s) antes das medidas e da captura
        await commonChecks(page, `${label} (vazio)`, vp);
        const p = await visiblePrimaries(page);
        record(`${label}: no máximo 1 ação principal`, p.length <= 1, p.join(', ') || 'nenhuma');
        const q = await checkVisibleWithoutScroll(page, '#scan-qr');
        record(`${label}: #scan-qr visível sem rolar`, q.pass, q.detail);
        const t = await checkTapTargets(page, '.central');
        record(`${label}: alvos de toque ≥ 44px`, t.pass, t.detail);
        await shot(page, `006-entrar-vazio-${v}`);
        // "Outras formas de entrar": fechado por padrão; abre e mostra o campo de endereço.
        const closed = await page.evaluate(() => {
          const d = document.querySelector('details.other-ways');
          return d ? { has: true, open: d.open, field: Boolean(d.querySelector('#room-address')) } : { has: false };
        });
        record(`${label}: "Outras formas de entrar" com #room-address`, closed.has && closed.field, JSON.stringify(closed));
        if (closed.has) {
          if (!closed.open) await page.locator('details.other-ways > summary').click();
          await sleep(150);
          const f = await checkVisibleWithoutScroll(page, '#room-address').catch(() => ({ pass: false, detail: 'erro' }));
          const op = await page.evaluate(() => document.querySelector('details.other-ways').open);
          record(`${label}: "Outras formas de entrar" abre`, op, `aberto=${op}; campo ${f.detail}`);
          const po = await visiblePrimaries(page);
          record(`${label}: com "Outras formas de entrar" aberto, no máximo 1 ação principal`, po.length <= 1, po.join(', ') || 'nenhuma');
          await shot(page, `006-entrar-outras-formas-${v}`);
        }
      } finally {
        await context.close();
      }
    }
  }
}

/** FR-002: o jogo confirmado volta selecionado na próxima vez (app simulado; host.html trocado por uma página vazia). */
async function polimentoLembrado(browser, base) {
  const vp = { width: 360, height: 740 };
  const label = `006 jogo lembrado ${vpName(vp)}`;
  const { context, page } = await newPage(browser, base, label, vp, { app: true });
  try {
    await context.route(/\/host\.html(\?|$)/, (route) => route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: '<!doctype html><title>host</title><p>host</p>' }));
    await page.goto(`${base}${PAGES.central}`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#create-room', { timeout: 5000 });
    const before = await page.evaluate(() => localStorage.getItem('juntaai.lastGame'));
    await page.click('#create-room');
    await waitView(page, 'criar');
    await pickGame(page, 'Jogo da Velha');
    await pickGame(page, 'Bingo');
    await pickGame(page, 'Jogo da Velha');
    const mid = await page.evaluate(() => localStorage.getItem('juntaai.lastGame'));
    record(`${label}: tocar na grade não grava a preferência`, mid === before, `antes ${before}, depois ${mid}`);
    await Promise.all([page.waitForURL(/\/host\.html\?/, { timeout: 5000 }), page.click('#confirm-create')]);
    const u = new URL(page.url());
    const saved = await page.evaluate(() => localStorage.getItem('juntaai.lastGame'));
    record(`${label}: confirmar grava "velha" e abre o host`, saved === 'velha' && u.searchParams.get('game') === 'velha', `${saved}; ${u.pathname}${u.search}`);
    await page.goto(`${base}${PAGES.central}`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#create-room', { timeout: 5000 });
    await page.click('#create-room');
    await waitView(page, 'criar');
    const st = await page.evaluate(() => {
      const sel = Array.from(document.querySelectorAll('.app-game[aria-pressed="true"]')).map((n) => n.querySelector('.app-game-name').textContent.trim());
      return { sel, label: document.querySelector('#confirm-create').innerText.trim() };
    });
    record(`${label}: Jogo da Velha selecionado na volta (1 toque para criar)`, st.sel.length === 1 && st.sel[0] === 'Jogo da Velha' && st.label === 'Criar sala de Jogo da Velha', JSON.stringify(st));
    // Jogo lembrado que saiu do catálogo: cai no primeiro sem erro.
    await page.evaluate(() => localStorage.setItem('juntaai.lastGame', 'jogo-que-nao-existe'));
    // Sai da central antes: recarregar a mesma URL reabriria Criar pelo history.state (de propósito).
    await page.goto('about:blank');
    await page.goto(`${base}${PAGES.central}`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#create-room', { timeout: 5000 });
    await page.click('#create-room');
    await waitView(page, 'criar');
    const n = await page.locator('.app-game[aria-pressed="true"]').count();
    record(`${label}: jogo lembrado inexistente → um jogo selecionado`, n === 1, `${n}`);
    await shot(page, `006-criar-lembrado-${vpName(vp)}`);
  } finally {
    await context.close();
  }
}

/** Catálogo grande: a grade passa para data-size="many" (cartões compactos). */
async function polimentoCatalogoGrande(browser, base) {
  const vp = { width: 360, height: 740 };
  const label = `006 catálogo-12 ${vpName(vp)}`;
  const { context, page } = await newPage(browser, base, label, vp, { app: true, catalogSize: 12 });
  try {
    await page.goto(`${base}${PAGES.central}`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#create-room', { timeout: 5000 });
    await page.click('#create-room');
    await waitView(page, 'criar');
    const size = await page.locator('.app-games').getAttribute('data-size');
    record(`${label}: grade em data-size="many"`, size === 'many', String(size));
    const n = await page.locator('.app-game[aria-pressed="true"]').count();
    record(`${label}: um jogo selecionado`, n === 1, `${n}`);
    const o = await checkNoHorizontalOverflow(page);
    record(`${label}: sem estouro horizontal`, o.pass, o.detail);
    await shot(page, `006-criar-catalogo-12-${vpName(vp)}`);
  } finally {
    await context.close();
  }
}

/**
 * Poses do mascote (US4): "esperando" no host sem jogadores e no lobby do jogador; "comemorando" para
 * quem vence a mesa do Jogo da Velha (e não para quem perde). Host em 1280×800 (lado a lado); jogador
 * em 360×740 e depois 740×360.
 */
async function polimentoPoses(browser, base) {
  const hostVp = { width: 1280, height: 800 };
  const plVp = { width: 360, height: 740 };
  const h = await newPage(browser, base, '006 poses host', hostVp);
  const p = await newPage(browser, base, '006 poses jogador', plVp, { name: 'Bia' });
  const page = h.page;
  const pl = p.page;
  try {
    await page.goto(`${base}${PAGES.host}`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.game-card, .host-game', { timeout: 8000 });
    await endAnyGame(page);
    for (let i = 0; i < 20 && (await page.locator('.kick-btn').count()); i++) {
      await page.locator('.kick-btn').first().click();
      await page.locator('.confirm-actions button.danger').last().click();
      await sleep(250);
    }
    await page.waitForSelector('.wait-card .mascot', { timeout: 3000 }).catch(() => {});
    let pose = await page.evaluate(() => Boolean(document.querySelector('.wait-card .mascot.pose-esperando')));
    record('006 pose esperando: host sem jogadores', pose);
    await shot(page, '006-pose-esperando-host-1280x800');
    await page.setViewportSize({ width: 360, height: 740 });
    await sleep(200);
    await page.locator('.wait-card').first().scrollIntoViewIfNeeded().catch(() => {});
    await shot(page, '006-pose-esperando-host-360x740');
    await page.setViewportSize(hostVp);
    await page.evaluate(() => window.scrollTo(0, 0));

    // Jogador entra e espera o host escolher o jogo.
    await pl.goto(`${base}${PAGES.player}`, { waitUntil: 'domcontentloaded' });
    const nameIn = pl.locator('form input').first();
    await nameIn.waitFor({ timeout: 5000 });
    if (!(await nameIn.inputValue())) await nameIn.fill('Bia');
    await pl.getByRole('button', { name: /Entrar na sala/ }).click();
    await pl.waitForSelector('.wait-card .mascot', { timeout: 5000 }).catch(() => {});
    pose = await pl.evaluate(() => Boolean(document.querySelector('.wait-card .mascot.pose-esperando')));
    record('006 pose esperando: jogador no lobby', pose);
    await shot(pl, '006-pose-esperando-jogador-360x740');
    await pl.setViewportSize({ width: 740, height: 360 });
    await sleep(250);
    await commonChecks(pl, '006 pose esperando jogador 740x360', { width: 740, height: 360 });
    await shot(pl, '006-pose-esperando-jogador-740x360');
    await pl.setViewportSize(plVp);

    // Jogo da Velha: host joga também; Bia vence (Bia 0,1,2; host 3,4,8 — sem linha para o host).
    await page.locator('.game-card', { hasText: 'Jogo da Velha' }).first().click();
    await page.waitForSelector('.modal', { timeout: 3000 });
    await page.locator('.modal button[type=submit]').click();
    await page.waitForSelector('.host-game', { timeout: 5000 });
    await page.locator('.gamebar button', { hasText: /Jogar também/ }).or(page.locator('.gamebar button[aria-label="Jogar também"]')).first().click();
    await page.waitForSelector('.modal input', { timeout: 3000 });
    await page.locator('.modal button[type=submit]').click();
    await page.waitForFunction(() => document.querySelector('.host-split.playing'), null, { timeout: 5000 });
    await sleep(600);
    await page.locator('.host-pane').getByRole('button', { name: 'Começar rodada' }).click();
    await page.waitForSelector('.host-play-pane .velha-board', { timeout: 5000 });
    await pl.waitForSelector('.velha-board', { timeout: 5000 });
    const plan = { host: [3, 4, 8], pl: [0, 1, 2] };
    const sides = { host: { pg: page, sel: '.host-play-pane .velha-cell' }, pl: { pg: pl, sel: '.velha-cell' } };
    let moves = 0;
    for (let guard = 0; guard < 60 && moves < 6; guard++) {
      let moved = false;
      for (const k of ['host', 'pl']) {
        const { pg, sel } = sides[k];
        if (!plan[k].length) continue;
        const cell = pg.locator(`${sel}[data-cell="${plan[k][0]}"]:not([disabled])`);
        if (await cell.count()) {
          await cell.first().click();
          plan[k].shift();
          moves++;
          moved = true;
          await sleep(350);
          break;
        }
      }
      if (!moved) await sleep(200);
      if (await pl.locator('.match-turn.won').count()) break;
    }
    await pl.waitForSelector('.match-turn.won', { timeout: 4000 }).catch(() => {});
    pose = await pl.evaluate(() => Boolean(document.querySelector('.match-turn.won .match-win-mascot.pose-comemorando')));
    record('006 pose comemorando: vencedor da mesa (Jogo da Velha)', pose, `${moves} jogadas`);
    const lost = await page.evaluate(() => Boolean(document.querySelector('.host-play-pane .match-win-mascot')));
    record('006 pose comemorando: quem perde não comemora', !lost);
    let r = await checkNoHorizontalOverflow(pl);
    record('006 pose comemorando 360x740: sem estouro horizontal', r.pass, r.detail);
    await pl.waitForFunction(() => !document.querySelector('.toasts > *'), null, { timeout: 8000 }).catch(() => {});
    await pl.evaluate(() => {
      const n = document.querySelector('.match-turn.won');
      if (n) n.scrollIntoView({ block: 'center' });
    });
    await sleep(700); // pulo do mascote (0,56 s) terminado
    await shot(pl, '006-pose-comemorando-360x740');
    await pl.setViewportSize({ width: 740, height: 360 });
    // O aviso temporário da vitória some sozinho; não é uma barra fixa.
    await pl.waitForFunction(() => !document.querySelector('.toasts > *'), null, { timeout: 8000 }).catch(() => {});
    await pl.evaluate(() => window.scrollTo(0, 0));
    await sleep(300);
    r = await checkTogether(pl, '.velha-board', '.match-status');
    record('006 pose comemorando 740x360: tabuleiro e status juntos', r.pass, r.detail);
    await commonChecks(pl, '006 pose comemorando 740x360', { width: 740, height: 360 });
    await shot(pl, '006-pose-comemorando-740x360');
    await shot(page, '006-pose-comemorando-host-1280x800');

    // Limpeza: parar de jogar e encerrar o jogo.
    await page.locator('.gamebar button', { hasText: /Jogando/ }).or(page.locator('.gamebar button[aria-label^="Jogando"]')).first().click();
    await page.locator('.confirm-actions button').last().click();
    await sleep(300);
    await endAnyGame(page);
  } finally {
    await p.context.close();
    await h.context.close();
  }
}

/** FR-016: com "reduzir movimento" nenhum mascote anima (Início e espera no host); sem ele, anima. */
async function polimentoMascoteMovimento(browser, base) {
  const vp = { width: 360, height: 740 };
  for (const rm of ['reduce', 'no-preference']) {
    const label = `006 mascote ${rm === 'reduce' ? 'reduzir movimento' : 'com movimento'} ${vpName(vp)}`;
    const { context, page } = await newPage(browser, base, label, vp, { reducedMotion: rm });
    try {
      await page.goto(`${base}${PAGES.central}`, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('.hero-mascot', { timeout: 5000 }).catch(() => {});
      await sleep(200);
      const hero = await runningAnimations(page, '.hero-mascot');
      await page.goto(`${base}${PAGES.host}`, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('.game-card, .host-game', { timeout: 8000 }).catch(() => {});
      await sleep(200);
      const wait = await runningAnimations(page, '.wait-card .mascot');
      const hasWait = await page.locator('.wait-card .mascot').count();
      if (rm === 'reduce') {
        record(`${label}: Início sem animação no mascote`, !hero.length, hero.join(', ') || 'nenhuma');
        record(`${label}: espera no host sem animação no mascote`, !wait.length, `${hasWait} mascote(s); ${wait.join(', ') || 'nenhuma'}`);
      } else {
        record(`${label}: Início com o mascote animado`, hero.length > 0, hero.join(', ') || 'nenhuma');
        if (hasWait) record(`${label}: espera no host com o mascote animado`, wait.length > 0, wait.join(', ') || 'nenhuma');
      }
    } finally {
      await context.close();
    }
  }
}

async function polimento(browser, base) {
  for (const step of [polimentoBase, polimentoCapturas, polimentoLembrado, polimentoCatalogoGrande, polimentoMascoteMovimento, polimentoPoses]) {
    try {
      await step(browser, base);
    } catch (err) {
      record(`polimento ${step.name}: execução`, false, err.message.split('\n')[0]);
    }
  }
}

suites.polimento = polimento;

// ---------- suíte `tema` (feature 007): specs/007-tema-claro-escuro/quickstart.md › Automático ----------

/** Viewports da suíte `tema` (320×640, 360×740 e a paisagem baixa 740×360); `--vp` substitui. */
export const TEMA_VIEWPORTS = [
  { width: 320, height: 640 },
  { width: 360, height: 740 },
  { width: 740, height: 360 },
];

/** Valores de `--bg` de cada tema (contracts/theme-tokens.md), como o navegador os calcula. */
export const THEME_BG_RGB = { light: 'rgb(244, 241, 234)', dark: 'rgb(20, 27, 45)' };

/**
 * Grava `juntaai.theme` antes de qualquer script da página (inclusive o `theme-boot.js`).
 * `pref` = `'auto' | 'light' | 'dark'`, ou `null` para apagar (primeira abertura).
 */
export async function withTheme(context, pref) {
  await context.addInitScript((p) => {
    try {
      if (p === null) localStorage.removeItem('juntaai.theme');
      else localStorage.setItem('juntaai.theme', p);
    } catch {
      /* ignorado */
    }
  }, pref);
}

/** Modo do sistema (`prefers-color-scheme`) emulado na página. */
export async function withSystem(page, scheme) {
  await page.emulateMedia({ colorScheme: scheme });
}

/**
 * Roda NA PÁGINA (`locator.evaluate(contrastOf)`): contraste WCAG 2.x da cor do texto de `el` contra
 * o primeiro fundo opaco dos ancestrais (fundos translúcidos acima dele são compostos por cima; sem
 * fundo opaco, vale o fundo calculado de `<html>`, ou branco). Mínimo 4,5:1, ou 3:1 para texto
 * ≥ 24 px ou ≥ 18,66 px em negrito (≥ 700). Imagens de fundo (gradientes) não entram.
 * Resultado: `{ ratio, min, pass, fg, bg, size, weight }` (`ratio` null se a cor não for rgb/rgba).
 */
export function contrastOf(el) {
  const parse = (str) => {
    const m = String(str).match(/rgba?\(([^)]+)\)/);
    if (!m) return null;
    const p = m[1].split(/[\s,/]+/).filter(Boolean).map(Number);
    return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 };
  };
  const over = (top, under) => ({
    r: top.r * top.a + under.r * (1 - top.a),
    g: top.g * top.a + under.g * (1 - top.a),
    b: top.b * top.a + under.b * (1 - top.a),
    a: 1,
  });
  const lum = (c) => {
    const f = (v) => {
      const x = v / 255;
      return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
    };
    return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b);
  };
  const layers = [];
  let base = null;
  for (let n = el; n && n.nodeType === 1; n = n.parentElement) {
    const c = parse(getComputedStyle(n).backgroundColor);
    if (!c || c.a === 0) continue;
    if (c.a >= 1) {
      base = c;
      break;
    }
    layers.push(c);
  }
  if (!base) base = parse(getComputedStyle(document.documentElement).backgroundColor) || { r: 255, g: 255, b: 255, a: 1 };
  if (base.a < 1) base = over(base, { r: 255, g: 255, b: 255, a: 1 });
  let bg = base;
  for (let i = layers.length - 1; i >= 0; i--) bg = over(layers[i], bg);
  const cs = getComputedStyle(el);
  const text = parse(cs.color);
  const size = parseFloat(cs.fontSize) || 16;
  const weight = Number(cs.fontWeight) || (cs.fontWeight === 'bold' ? 700 : 400);
  const min = size >= 24 || (size >= 18.66 && weight >= 700) ? 3 : 4.5;
  const hex = (c) => `rgb(${Math.round(c.r)},${Math.round(c.g)},${Math.round(c.b)})`;
  if (!text) return { ratio: null, min, pass: true, fg: cs.color, bg: hex(bg), size, weight };
  const fg = text.a < 1 ? over(text, bg) : text;
  const l1 = lum(fg);
  const l2 = lum(bg);
  const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  return { ratio, min, pass: ratio >= min - 0.005, fg: hex(fg), bg: hex(bg), size, weight };
}

/**
 * Contraste de todo texto visível dentro de `scope` (elementos com nó de texto próprio não vazio).
 * Resultado: `{ pass, checked, detail }` com até 5 piores casos.
 */
export async function checkTextContrast(page, scope = 'body') {
  return page.evaluate(
    ({ scopeSel, src }) => {
      // eslint-disable-next-line no-new-func
      const contrastOfInPage = new Function(`return (${src});`)();
      const root = document.querySelector(scopeSel);
      if (!root) return { pass: false, checked: 0, detail: `${scopeSel} ausente` };
      const vw = document.documentElement.clientWidth;
      const vh = window.innerHeight;
      const bad = [];
      let checked = 0;
      for (const el of root.querySelectorAll('*')) {
        const own = Array.from(el.childNodes).some((n) => n.nodeType === 3 && n.textContent.trim());
        if (!own) continue;
        const cs = getComputedStyle(el);
        const r = el.getBoundingClientRect();
        if (!r.width || !r.height || cs.visibility === 'hidden' || Number(cs.opacity) === 0) continue;
        if (r.bottom < 0 || r.top > vh || r.right < 0 || r.left > vw) continue;
        if (el.closest('[aria-hidden="true"], svg')) continue;
        const c = contrastOfInPage(el);
        checked++;
        if (c.ratio !== null && !c.pass) {
          const name = `${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : ''}${el.classList.length ? `.${Array.from(el.classList).join('.')}` : ''}`;
          bad.push({ ratio: c.ratio, d: `${name} ${c.ratio.toFixed(2)}:1 < ${c.min} (${c.fg} sobre ${c.bg})` });
        }
      }
      bad.sort((a, b) => a.ratio - b.ratio);
      return { pass: bad.length === 0, checked, detail: `${checked} textos${bad.length ? `; ${bad.length} abaixo: ${bad.slice(0, 5).map((b) => b.d).join(' | ')}` : ''}` };
    },
    { scopeSel: scope, src: contrastOf.toString() }
  );
}

/** Caixas (`getBoundingClientRect`, 0,1 px) dos seletores, para comparar entre os temas. */
export async function boxesOf(page, selectors) {
  return page.evaluate((sels) => {
    const out = {};
    for (const s of sels) {
      const n = document.querySelector(s);
      if (!n) {
        out[s] = null;
        continue;
      }
      const r = n.getBoundingClientRect();
      const k = (v) => Math.round(v * 10) / 10;
      out[s] = { x: k(r.left), y: k(r.top), w: k(r.width), h: k(r.height) };
    }
    return out;
  }, selectors);
}

/** Compara duas leituras de `boxesOf` (diferença ≤ `tol` px em x, y, largura e altura). */
export function sameBoxes(a, b, tol = 0.5) {
  const diffs = [];
  for (const s of Object.keys(a)) {
    const x = a[s];
    const y = b[s];
    if (!x || !y) {
      if (x !== y) diffs.push(`${s}: ${x ? 'só no 1º' : 'só no 2º'}`);
      continue;
    }
    for (const k of ['x', 'y', 'w', 'h']) if (Math.abs(x[k] - y[k]) > tol) diffs.push(`${s}.${k} ${x[k]}≠${y[k]}`);
  }
  return { pass: diffs.length === 0, detail: diffs.slice(0, 6).join(', ') };
}

/** Captura `007-<tela>-<tema>-<vp>.png`. */
const themeShot = (page, tela, tema, vp) => shot(page, `007-${tela}-${tema}-${vpName(vp)}`);

/** Tema aplicado na página: `data-theme`, `data-theme-pref` e fundo calculado do `body`. */
const themeState = (page) =>
  page.evaluate(() => ({
    theme: document.documentElement.getAttribute('data-theme'),
    pref: document.documentElement.getAttribute('data-theme-pref'),
    bg: getComputedStyle(document.body).backgroundColor,
  }));

function recordTheme(label, st, theme) {
  record(`${label}: data-theme="${theme}"`, st.theme === theme, `data-theme=${st.theme} pref=${st.pref}`);
  record(`${label}: fundo --bg do tema`, st.bg === THEME_BG_RGB[theme], `${st.bg} (esperado ${THEME_BG_RGB[theme]})`);
}

/** Telas base da suíte: abre cada uma já com a preferência gravada. */
const TEMA_TELAS = {
  async inicio(page, base) {
    await page.goto(`${base}${PAGES.central}`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#create-room', { timeout: 5000 }).catch(() => {});
  },
  async host(page, base) {
    await page.goto(`${base}${PAGES.host}`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.game-card, .host-game', { timeout: 8000 }).catch(() => {});
    await endAnyGame(page);
  },
  async jogador(page, base) {
    await page.goto(`${base}${PAGES.player}`, { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: /Entrar na sala/ }).first().waitFor({ timeout: 5000 }).catch(() => {});
  },
};

/** Esqueleto (T001): cada tela base, nos dois temas gravados e pelo Automático, nas 3 viewports. */
async function temaBase(browser, base, vp) {
  const v = vpName(vp);
  for (const [tela, open] of Object.entries(TEMA_TELAS)) {
    for (const theme of ['light', 'dark']) {
      const label = `tema ${tela} ${theme} ${v}`;
      const { context, page } = await newPage(browser, base, label, vp, { name: tela === 'host' ? 'Hostina' : 'Ana' });
      try {
        await withTheme(context, theme);
        await open(page, base);
        recordTheme(label, await themeState(page), theme);
        await commonChecks(page, label, vp);
        await themeShot(page, tela, theme, vp);
      } finally {
        await context.close();
      }
    }
  }
  // Automático: sem preferência gravada, segue o sistema emulado.
  for (const scheme of ['light', 'dark']) {
    const label = `tema inicio auto(${scheme}) ${v}`;
    const { context, page } = await newPage(browser, base, label, vp);
    try {
      await withTheme(context, null);
      await withSystem(page, scheme);
      await TEMA_TELAS.inicio(page, base);
      const st = await themeState(page);
      recordTheme(label, st, scheme);
      record(`${label}: data-theme-pref="auto"`, st.pref === 'auto', `pref=${st.pref}`);
    } finally {
      await context.close();
    }
  }
}

// ---------- US1 (T009): escolher claro/escuro/automático (quickstart.md › 1º quadro e Troca ao vivo) ----------

/** Guarda `data-theme` e o fundo calculado no primeiro `requestAnimationFrame` (antes da 1ª pintura). */
function captureFirstFrame() {
  requestAnimationFrame(() => {
    const de = document.documentElement;
    const bgOf = (n) => (n ? getComputedStyle(n).backgroundColor : null);
    const transparent = (c) => !c || c === 'transparent' || /rgba\([^)]*,\s*0\)$/.test(c);
    const htmlBg = bgOf(de);
    window.__firstFrame = { theme: de.getAttribute('data-theme'), bg: transparent(htmlBg) ? bgOf(document.body) : htmlBg };
  });
}

/** Fundo efetivo agora (o de `<html>`, ou o do `body`, que o navegador propaga para a tela). */
const effectiveBg = (page) =>
  page.evaluate(() => {
    const c = getComputedStyle(document.documentElement).backgroundColor;
    return c && c !== 'transparent' && !/rgba\([^)]*,\s*0\)$/.test(c) ? c : getComputedStyle(document.body).backgroundColor;
  });

/** Espera `data-theme` = `theme` por até `ms`; devolve o tempo gasto (ou null se não chegou). */
async function waitTheme(page, theme, ms = 1000) {
  const t0 = Date.now();
  const ok = await page
    .waitForFunction((t) => document.documentElement.getAttribute('data-theme') === t, theme, { timeout: ms })
    .then(
      () => true,
      () => false
    );
  return ok ? Date.now() - t0 : null;
}

/** Elemento visível com alvo ≥ `min` px nas duas dimensões. */
async function targetSize(page, sel, min = 44) {
  const loc = page.locator(sel);
  if (!(await loc.count())) return { pass: false, detail: 'ausente' };
  const r = await loc.first().boundingBox();
  if (!r) return { pass: false, detail: 'invisível' };
  return { pass: r.width >= min - 0.5 && r.height >= min - 0.5, detail: `${Math.round(r.width)}×${Math.round(r.height)}` };
}

/** Jogador entra na sala (lobby) com `name`; devolve se a barra apareceu. */
async function playerJoin(page, base, name) {
  await page.goto(`${base}${PAGES.player}`, { waitUntil: 'domcontentloaded' });
  const nameIn = page.locator('form input').first();
  await nameIn.waitFor({ timeout: 5000 });
  await nameIn.fill(name);
  await page.getByRole('button', { name: /Entrar na sala/ }).click();
  return page
    .waitForSelector('#topbar:not([hidden])', { timeout: 5000 })
    .then(
      () => true,
      () => false
    );
}

/** 1º quadro (SC-001): preferência gravada × sistema, em central, host e jogador. */
async function temaPrimeiroQuadro(browser, base, vp) {
  const v = vpName(vp);
  const casos = [
    { pref: 'dark', sys: 'light', want: 'dark' },
    { pref: 'light', sys: 'dark', want: 'light' },
    { pref: null, sys: 'dark', want: 'dark' },
    { pref: null, sys: 'light', want: 'light' },
  ];
  for (const [tela, open] of Object.entries(TEMA_TELAS)) {
    for (const c of casos) {
      const label = `tema 1º quadro ${tela} ${c.pref || 'sem preferência'}/sistema ${c.sys} ${v}`;
      const { context, page } = await newPage(browser, base, label, vp, { name: tela === 'host' ? 'Hostina' : 'Ana' });
      try {
        await withTheme(context, c.pref);
        await context.addInitScript(captureFirstFrame);
        await withSystem(page, c.sys);
        await open(page, base);
        await page.waitForFunction(() => window.__firstFrame, null, { timeout: 3000 }).catch(() => {});
        const first = await page.evaluate(() => window.__firstFrame || null);
        const final = await themeState(page);
        const bg = await effectiveBg(page);
        record(
          `${label}: 1º quadro já em ${c.want} (SC-001)`,
          first && first.theme === c.want && first.bg === THEME_BG_RGB[c.want] && final.theme === c.want && bg === THEME_BG_RGB[c.want],
          first ? `1º quadro ${first.theme} ${first.bg}; final ${final.theme} ${bg}` : 'sem leitura do 1º quadro'
        );
      } finally {
        await context.close();
      }
    }
  }
}

/** Botão Aparência no Início, no host e no jogador: lugar, nome acessível e alvo. */
async function temaBotao(browser, base, vp) {
  const v = vpName(vp);
  // Início
  {
    const label = `tema aparência início ${v}`;
    const { context, page } = await newPage(browser, base, label, vp);
    try {
      await TEMA_TELAS.inicio(page, base);
      const named = page.getByRole('button', { name: 'Aparência', exact: true });
      record(`${label}: um botão "Aparência"`, (await named.count()) === 1, `${await named.count()}`);
      let r = await checkVisibleWithoutScroll(page, '.central-hero #appearance');
      record(`${label}: #appearance visível no .central-hero`, r.pass, r.detail);
      r = await targetSize(page, '#appearance', isLS(vp) ? 44 : 48);
      record(`${label}: alvo ≥ ${isLS(vp) ? 44 : 48} px`, r.pass, r.detail);
      const row = await page.evaluate(() => {
        const b = document.querySelector('.net-badge').getBoundingClientRect();
        const a = document.querySelector('#appearance').getBoundingClientRect();
        const midA = a.top + a.height / 2;
        return { pass: midA >= b.top && midA <= b.bottom && a.left >= b.right - 0.5, detail: `selo ${Math.round(b.left)}–${Math.round(b.right)} y${Math.round(b.top)}; botão x${Math.round(a.left)} y${Math.round(a.top)}` };
      });
      record(`${label}: na linha do selo, à direita`, row.pass, row.detail);
      const acts = await page.evaluate(() => {
        const box = document.querySelector('.home-actions');
        return { n: box ? box.querySelectorAll('button').length : -1, inside: Boolean(box && box.querySelector('#appearance')) };
      });
      record(`${label}: .home-actions com só 2 botões`, acts.n === 2 && !acts.inside, `${acts.n} botões${acts.inside ? ', Aparência dentro' : ''}`);
      await commonChecks(page, label, vp);
    } finally {
      await context.close();
    }
  }
  // Host
  {
    const label = `tema aparência host ${v}`;
    const { context, page } = await newPage(browser, base, label, vp, { name: 'Hostina' });
    try {
      await TEMA_TELAS.host(page, base);
      let r = await checkVisibleWithoutScroll(page, '.topbar #appearance');
      record(`${label}: #appearance visível na .topbar`, r.pass, r.detail);
      const order = await page.evaluate(() => {
        const a = document.querySelector('.topbar #appearance');
        const voice = document.getElementById('voice');
        return Boolean(a && voice && a.compareDocumentPosition(voice) & Node.DOCUMENT_POSITION_FOLLOWING);
      });
      record(`${label}: antes de #voice`, order);
      r = await targetSize(page, '.topbar #appearance', 44);
      record(`${label}: alvo ≥ 44 px`, r.pass, r.detail);
      await commonChecks(page, label, vp);
    } finally {
      await context.close();
    }
  }
  // Jogador (nome longo: encurta com reticências antes de empurrar os botões)
  {
    const label = `tema aparência jogador ${v}`;
    const { context, page } = await newPage(browser, base, label, vp);
    try {
      const joined = await playerJoin(page, base, 'Maximiliano Albuquer');
      record(`${label}: entrou na sala`, joined);
      let r = await checkVisibleWithoutScroll(page, '.topbar #appearance');
      record(`${label}: #appearance visível na .topbar`, r.pass, r.detail);
      const order = await page.evaluate(() => {
        const a = document.querySelector('.topbar #appearance');
        const leave = document.getElementById('leave');
        return Boolean(a && leave && a.compareDocumentPosition(leave) & Node.DOCUMENT_POSITION_FOLLOWING);
      });
      record(`${label}: antes de #leave`, order);
      r = await targetSize(page, '.topbar #appearance', 44);
      record(`${label}: alvo ≥ 44 px`, r.pass, r.detail);
      const bar = await page.evaluate(() => {
        const t = document.querySelector('.topbar').getBoundingClientRect();
        const out = [...document.querySelectorAll('.topbar > button:not([hidden]), .topbar > #status')].filter((b) => {
          const r = b.getBoundingClientRect();
          return r.width && (r.right > t.right + 0.5 || r.left < t.left - 0.5);
        });
        return { pass: !out.length, detail: out.map((b) => b.id).join(', ') };
      });
      record(`${label}: botões da barra dentro da tela`, bar.pass, bar.detail);
      await commonChecks(page, label, vp);
    } finally {
      await context.close();
    }
  }
}

/** Troca ao vivo (SC-002), radiogroup, Automático ao vivo, armazenamento que lança e `?theme=`. */
async function temaTroca(browser, base, vp) {
  const v = vpName(vp);
  // Início → Aparência → Escuro: 2 toques, sem recarregar, nome digitado mantido.
  {
    const label = `tema troca início ${v}`;
    const { context, page } = await newPage(browser, base, label, vp);
    try {
      await withTheme(context, null);
      await withSystem(page, 'light');
      await TEMA_TELAS.inicio(page, base);
      if (await page.locator('#edit-name').isVisible()) await page.locator('#edit-name').click();
      await page.locator('#my-name').fill('Joana Teste');
      await page.evaluate(() => (window.__semRecarregar = 1));
      await page.locator('#appearance').click(); // toque 1
      const dialog = page.locator('.modal[role="dialog"]', { has: page.locator('.theme-options') });
      await dialog.waitFor({ timeout: 2000 }).catch(() => {});
      record(`${label}: janela "Aparência" aberta`, (await dialog.count()) === 1 && (await dialog.getAttribute('aria-label')) === 'Aparência');
      const group = page.locator('div.theme-options[role="radiogroup"]');
      const radios = group.locator('[role="radio"]');
      record(`${label}: radiogroup com 3 opções`, (await group.count()) === 1 && (await radios.count()) === 3, `${await radios.count()}`);
      record(`${label}: Automático marcado`, (await group.locator('[aria-checked="true"]').getAttribute('data-pref').catch(() => null)) === 'auto');
      const heights = await radios.evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().height)));
      record(`${label}: opções com altura ≥ 48 px`, heights.every((x) => x >= 48), heights.join('/'));
      const t0 = Date.now();
      await group.locator('[data-pref="dark"]').click(); // toque 2
      const ms = await waitTheme(page, 'dark', 1000);
      record(`${label}: Escuro aplicado em ≤ 1 s (2 toques)`, ms !== null, ms !== null ? `${Date.now() - t0} ms` : 'não mudou');
      const after = await page.evaluate(() => ({
        marker: window.__semRecarregar === 1,
        name: document.getElementById('my-name').value,
        saved: localStorage.getItem('juntaai.theme'),
        checked: document.querySelector('.theme-option[aria-checked="true"]')?.dataset.pref,
        open: Boolean(document.querySelector('.theme-options')),
      }));
      record(`${label}: sem recarregar e nome mantido`, after.marker && after.name === 'Joana Teste', `marcador ${after.marker}, nome "${after.name}"`);
      record(`${label}: juntaai.theme = dark e janela aberta com Escuro marcado`, after.saved === 'dark' && after.checked === 'dark' && after.open, JSON.stringify(after));
      record(`${label}: fundo do escuro`, (await effectiveBg(page)) === THEME_BG_RGB.dark, await effectiveBg(page));
      // Setas ↑/↓ movem entre as opções.
      await group.locator('[data-pref="dark"]').focus();
      await page.keyboard.press('ArrowUp');
      const up = await page.evaluate(() => ({ checked: document.querySelector('.theme-option[aria-checked="true"]')?.dataset.pref, focus: document.activeElement?.dataset?.pref, theme: document.documentElement.dataset.theme }));
      record(`${label}: ↑ marca Claro`, up.checked === 'light' && up.focus === 'light' && up.theme === 'light', JSON.stringify(up));
      await page.keyboard.press('ArrowDown');
      const down = await page.evaluate(() => document.querySelector('.theme-option[aria-checked="true"]')?.dataset.pref);
      record(`${label}: ↓ volta para Escuro`, down === 'dark', down);
      await sleep(300); // fim das transições de botão já existentes antes da captura
      await themeShot(page, 'aparencia', 'dark', vp);
      // Automático ao vivo: segue o sistema; em Claro/Escuro manual, não.
      await group.locator('[data-pref="auto"]').click();
      record(`${label}: Automático com sistema claro = claro`, (await waitTheme(page, 'light', 1000)) !== null);
      await withSystem(page, 'dark');
      let t = await waitTheme(page, 'dark', 1000);
      record(`${label}: Automático acompanha o sistema escuro em ≤ 1 s`, t !== null, t !== null ? `${t} ms` : 'não mudou');
      const note = await group.locator('[data-pref="auto"] .theme-option-note').textContent();
      record(`${label}: "agora: escuro" no Automático`, /agora: escuro/.test(note || ''), note);
      await withSystem(page, 'light');
      t = await waitTheme(page, 'light', 1000);
      record(`${label}: Automático volta ao claro em ≤ 1 s`, t !== null, t !== null ? `${t} ms` : 'não mudou');
      await group.locator('[data-pref="light"]').click();
      await withSystem(page, 'dark');
      await sleep(600);
      const manual = await page.evaluate(() => ({ theme: document.documentElement.dataset.theme, note: document.querySelector('.theme-option[data-pref="auto"] .theme-option-note')?.textContent }));
      record(`${label}: Claro manual não muda com o sistema`, manual.theme === 'light' && /agora: escuro/.test(manual.note || ''), JSON.stringify(manual));
      await sleep(300); // fim das transições de botão já existentes antes da captura
      await themeShot(page, 'aparencia', 'light', vp);
      await page.keyboard.press('Escape');
      await sleep(100);
      record(`${label}: Esc fecha a janela`, !(await page.locator('.theme-options').count()));
    } finally {
      await context.close();
    }
  }

  // Jogador: trocar o tema não abre outra conexão SSE.
  {
    const label = `tema troca jogador ${v}`;
    const { context, page } = await newPage(browser, base, label, vp);
    try {
      await context.addInitScript(() => {
        const ES = window.EventSource;
        if (!ES) return;
        window.__esCount = 0;
        window.EventSource = class extends ES {
          constructor(...a) {
            super(...a);
            window.__esCount++;
          }
        };
      });
      await playerJoin(page, base, 'Bia');
      await sleep(800);
      const before = await page.evaluate(() => window.__esCount);
      await page.evaluate(() => (window.__semRecarregar = 1));
      await page.locator('.topbar #appearance').click();
      const target = (await page.evaluate(() => document.documentElement.dataset.theme)) === 'dark' ? 'light' : 'dark';
      await page.locator(`.theme-option[data-pref="${target}"]`).click();
      const ms = await waitTheme(page, target, 1000);
      record(`${label}: tema trocado em ≤ 1 s`, ms !== null, ms !== null ? `${ms} ms` : 'não mudou');
      await sleep(1200);
      const after = await page.evaluate(() => ({ es: window.__esCount, marker: window.__semRecarregar === 1, lobby: !document.getElementById('topbar').hidden }));
      record(`${label}: mesma conexão SSE e sem recarregar`, after.es === before && after.marker && after.lobby, `EventSource ${before} → ${after.es}`);
    } finally {
      await context.close();
    }
  }

  // Armazenamento que lança: nenhuma falha na página, e o tema troca só na memória.
  {
    const label = `tema armazenamento bloqueado ${v}`;
    const errorsBefore = pageErrors.length;
    const { context, page } = await newPage(browser, base, label, vp);
    try {
      await context.addInitScript(() => {
        for (const fn of ['getItem', 'setItem']) {
          const orig = Storage.prototype[fn];
          Storage.prototype[fn] = function (key, ...rest) {
            if (key === 'juntaai.theme') throw new Error('armazenamento bloqueado');
            return orig.call(this, key, ...rest);
          };
        }
      });
      await withSystem(page, 'light');
      await TEMA_TELAS.inicio(page, base);
      const st = await themeState(page);
      record(`${label}: abre no Automático (claro)`, st.theme === 'light' && st.pref === 'auto', JSON.stringify(st));
      await page.locator('#appearance').click();
      await page.locator('.theme-option[data-pref="dark"]').click();
      const ms = await waitTheme(page, 'dark', 1000);
      record(`${label}: Escuro aplicado mesmo sem gravar`, ms !== null);
      const errs = pageErrors.slice(errorsBefore).filter((e) => e.startsWith(`[${label}]`));
      record(`${label}: sem erro na página`, errs.length === 0, errs.slice(0, 2).join(' | '));
    } finally {
      await context.close();
    }
  }

  // Sala de outro aparelho: `/?app=1&name=…&theme=dark` aplica, grava e limpa a URL.
  {
    const label = `tema url ?theme=dark ${v}`;
    const { context, page } = await newPage(browser, base, label, vp);
    try {
      await withTheme(context, null);
      await withSystem(page, 'light');
      await page.goto(`${base}${PAGES.player}?app=1&name=Rui&theme=dark`, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('form input', { timeout: 5000 }).catch(() => {});
      const st = await page.evaluate(() => ({
        theme: document.documentElement.dataset.theme,
        saved: localStorage.getItem('juntaai.theme'),
        search: location.search,
      }));
      record(`${label}: escuro aplicado e gravado`, st.theme === 'dark' && st.saved === 'dark', JSON.stringify(st));
      record(`${label}: URL sem theme, app e name`, st.search === '', st.search || '(vazia)');
      // Volta ao Automático no app: `?theme=auto` vence o Escuro guardado nesta origem.
      await page.goto(`${base}${PAGES.player}?app=1&name=Rui&theme=auto`, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('form input', { timeout: 5000 }).catch(() => {});
      const st2 = await page.evaluate(() => ({
        theme: document.documentElement.dataset.theme,
        pref: document.documentElement.dataset.themePref,
        saved: localStorage.getItem('juntaai.theme'),
        search: location.search,
      }));
      record(
        `${label}: ?theme=auto volta a seguir o aparelho (claro) e grava auto`,
        st2.theme === 'light' && st2.pref === 'auto' && st2.saved === 'auto' && st2.search === '',
        JSON.stringify(st2),
      );
    } finally {
      await context.close();
    }
  }
}

// ---------- US2 (T019): as três cores da marca nos dois temas (quickstart.md › Três cores e Contraste) ----------

/** Cores da marca (contracts/theme-tokens.md › Constantes de marca), como o navegador as calcula. */
export const BRAND_RGB = { navy: 'rgb(20, 27, 45)', orange: 'rgb(255, 106, 61)', sun: 'rgb(255, 194, 74)' };

/**
 * Roda NA PÁGINA: para cada cor da marca, o primeiro elemento visível sem rolar cuja cor calculada
 * (fundo, imagem de fundo, borda com largura ou texto próprio, também em `::before`/`::after` com
 * conteúdo) é exatamente ela, opaca. O conteúdo das `img` (logotipo, mascote, artes) não conta.
 */
function brandColorsInView(want) {
  const vw = document.documentElement.clientWidth;
  const vh = window.innerHeight;
  const norm = (c) => {
    const m = String(c).match(/rgba?\(([^)]+)\)/);
    if (!m) return null;
    const p = m[1].split(/[\s,/]+/).filter(Boolean).map(Number);
    if (p.length > 3 && p[3] < 1) return null;
    return `rgb(${p[0]}, ${p[1]}, ${p[2]})`;
  };
  const colorsOf = (cs, ownText) => {
    const out = [cs.backgroundColor];
    for (const s of String(cs.backgroundImage).match(/rgba?\([^)]+\)/g) || []) out.push(s);
    for (const side of ['Top', 'Right', 'Bottom', 'Left']) {
      if (parseFloat(cs[`border${side}Width`]) > 0 && cs[`border${side}Style`] !== 'none') out.push(cs[`border${side}Color`]);
    }
    if (ownText) out.push(cs.color);
    return out.map(norm).filter(Boolean);
  };
  const found = {};
  const visible = (n) => {
    const cs = getComputedStyle(n);
    if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) === 0) return false;
    if (n.closest('[hidden]')) return false;
    const r = n.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < vh && r.right > 0 && r.left < vw;
  };
  const note = (colors, where) => {
    for (const [k, rgb] of Object.entries(want)) if (!found[k] && colors.includes(rgb)) found[k] = where;
  };
  for (const n of [document.body, ...document.body.querySelectorAll('*')]) {
    if (n.tagName === 'IMG' || n.closest('svg')) continue;
    if (!visible(n)) continue;
    const own = Array.from(n.childNodes).some((c) => c.nodeType === 3 && c.textContent.trim());
    const name = `${n.tagName.toLowerCase()}${n.id ? `#${n.id}` : ''}${n.classList.length ? `.${Array.from(n.classList).join('.')}` : ''}`;
    note(colorsOf(getComputedStyle(n), own), name);
    for (const pseudo of ['::before', '::after']) {
      const ps = getComputedStyle(n, pseudo);
      if (!ps.content || ps.content === 'none' || ps.display === 'none') continue;
      note(colorsOf(ps, false), `${name}${pseudo}`);
    }
  }
  return found;
}

/** Roda NA PÁGINA: faixa da marca (`::after`) do primeiro cabeçalho visível da tela. */
function brandStripe(sels) {
  for (const sel of sels) {
    const el = Array.from(document.querySelectorAll(sel)).find((n) => n.getBoundingClientRect().width > 0 && !n.closest('[hidden]'));
    if (!el) continue;
    const r = el.getBoundingClientRect();
    const a = getComputedStyle(el, '::after');
    const k = (v) => Math.round(v * 10) / 10;
    return {
      sel,
      on: Boolean(a.content && a.content !== 'none' && a.display !== 'none'),
      height: parseFloat(a.height) || 0,
      image: a.backgroundImage,
      box: { x: k(r.left), y: k(r.top), w: k(r.width), h: k(r.height), top: a.top, bottom: a.bottom, left: a.left, right: a.right, ah: a.height },
    };
  }
  return null;
}

/** Roda NA PÁGINA: mascotes visíveis do seletor e quantos estão dentro de `.mascot-halo` (com halo pintado). */
function mascotHalos(sel) {
  const list = Array.from(document.querySelectorAll(sel)).filter((m) => m.getBoundingClientRect().width > 0);
  const ok = list.filter((m) => {
    const halo = m.closest('.mascot-halo');
    if (!halo) return false;
    const b = getComputedStyle(halo, '::before');
    return b.content !== 'none' && b.backgroundColor !== 'rgba(0, 0, 0, 0)';
  });
  return { n: list.length, ok: ok.length };
}

/** Telas da SC-003: Início, Criar sala, Entrar, lobby do host e lobby do jogador. */
const CORES_TELAS = {
  async inicio(page, base) {
    await TEMA_TELAS.inicio(page, base);
    return { head: ['.central-hero'], mascots: '.central-hero .mascot' };
  },
  async criar(page, base) {
    await TEMA_TELAS.inicio(page, base);
    await page.click('#create-room');
    await waitView(page, 'criar');
    await page.waitForSelector('.app-game', { timeout: 3000 }).catch(() => {});
    return { head: ['.screen-criar .screen-head', '.screen-head'] };
  },
  async entrar(page, base) {
    await openJoin(page, base); // app simulado sem salas: radar "procurando"
    await page.waitForSelector('.radar .mascot', { timeout: 3000 }).catch(() => {});
    return { head: ['.screen-entrar .screen-head', '.screen-head'], mascots: '.radar .mascot' };
  },
  async host(page, base) {
    await TEMA_TELAS.host(page, base);
    // Sem jogadores (sobras de outros passos), o painel mostra a espera com o mascote.
    for (let i = 0; i < 20 && (await page.locator('.kick-btn').count()); i++) {
      await page.locator('.kick-btn').first().click();
      await page.locator('.confirm-actions button.danger').last().click();
      await sleep(250);
    }
    await page.waitForSelector('.wait-card .mascot', { timeout: 3000 }).catch(() => {});
    // Avisos de "saiu da sala" das sobras não entram na conta das barras fixas.
    await page.evaluate(() => {
      document.querySelectorAll('.toast').forEach((t) => t.remove());
      window.scrollTo(0, 0);
    });
    return { head: ['.topbar'], mascots: '.wait-card .mascot' };
  },
  async jogador(page, base) {
    await playerJoin(page, base, 'Cora');
    await page.waitForSelector('.wait-card .mascot', { timeout: 3000 }).catch(() => {});
    return { head: ['.topbar'], mascots: '.wait-card .mascot' };
  },
};

/** Três cores sem rolar, faixa da marca, selo, halo do mascote, contraste e blocos de Criar. */
async function temaCores(browser, base, vp) {
  const v = vpName(vp);
  for (const [tela, open] of Object.entries(CORES_TELAS)) {
    const stripes = {};
    for (const theme of ['light', 'dark']) {
      const label = `tema cores ${tela} ${theme} ${v}`;
      const { context, page } = await newPage(browser, base, label, vp, { app: tela === 'entrar', rooms: [], name: tela === 'host' ? 'Hostina' : 'Ana' });
      try {
        await withTheme(context, theme);
        const spec = await open(page, base);
        await sleep(150);
        const found = await page.evaluate(brandColorsInView, BRAND_RGB);
        for (const k of Object.keys(BRAND_RGB)) record(`${label}: ${k} visível sem rolar (SC-003)`, Boolean(found[k]), found[k] || 'nenhum elemento');
        const s = await page.evaluate(brandStripe, spec.head);
        stripes[theme] = s;
        const stripeOk = s && s.on && Math.abs(s.height - 4) < 0.5 && s.image.includes(BRAND_RGB.orange) && s.image.includes(BRAND_RGB.sun);
        record(`${label}: faixa da marca de 4 px em ${s ? s.sel : spec.head[0]} (FR-010)`, Boolean(stripeOk), s ? `${s.on ? 'com' : 'sem'} ::after, ${s.height}px, ${s.image.slice(0, 80)}` : 'cabeçalho ausente');
        if (spec.mascots) {
          const m = await page.evaluate(mascotHalos, spec.mascots);
          record(`${label}: mascote dentro de .mascot-halo`, m.n > 0 && m.ok === m.n, `${m.ok}/${m.n}`);
        }
        if (tela === 'inicio') {
          const badge = await page.locator('.net-badge').evaluate((n) => ({ bg: getComputedStyle(n).backgroundColor, color: getComputedStyle(n).color }));
          record(`${label}: .net-badge com fundo --highlight e texto --highlight-ink`, badge.bg === BRAND_RGB.sun && badge.color === BRAND_RGB.navy, JSON.stringify(badge));
        }
        if (tela === 'criar') await criarChecks(page, label, theme);
        const c = await checkTextContrast(page, 'body');
        record(`${label}: contraste de todo texto visível (SC-004)`, c.pass, c.detail);
        await commonChecks(page, label, vp);
        await themeShot(page, `cores-${tela}`, theme, vp);
      } finally {
        await context.close();
      }
    }
    const a = stripes.light;
    const b = stripes.dark;
    record(
      `tema cores ${tela} ${v}: faixa e cabeçalho com a mesma caixa nos dois temas`,
      Boolean(a && b && JSON.stringify(a.box) === JSON.stringify(b.box)),
      a && b ? `${JSON.stringify(a.box)} / ${JSON.stringify(b.box)}` : 'sem leitura'
    );
  }

  // Botão principal inativo (Início sem nome): --disabled-* com contraste ≥ 4,5:1 nos dois temas.
  for (const theme of ['light', 'dark']) {
    const label = `tema cores inativo ${theme} ${v}`;
    const { context, page } = await newPage(browser, base, label, vp, { name: '' });
    try {
      await withTheme(context, theme);
      await TEMA_TELAS.inicio(page, base);
      const loc = page.locator('#create-room');
      const st = await loc.evaluate((n) => ({
        disabled: n.disabled,
        bg: getComputedStyle(n).backgroundColor,
        color: getComputedStyle(n).color,
        want: { bg: getComputedStyle(document.documentElement).getPropertyValue('--disabled-bg').trim(), ink: getComputedStyle(document.documentElement).getPropertyValue('--disabled-ink').trim() },
      }));
      const hex = (rgb) => `#${(String(rgb).match(/\d+/g) || []).slice(0, 3).map((x) => Number(x).toString(16).padStart(2, '0')).join('')}`;
      record(`${label}: #create-room inativo com --disabled-bg/--disabled-ink`, st.disabled && hex(st.bg) === st.want.bg.toLowerCase() && hex(st.color) === st.want.ink.toLowerCase(), JSON.stringify(st));
      const c = await buttonContrast(loc);
      record(`${label}: contraste do inativo ≥ 4,5:1`, c.ratio >= 4.5, c.detail);
    } finally {
      await context.close();
    }
  }
}

/** Criar sala: bloco creme com borda visível no claro, selecionado com 3 pistas e botão principal. */
async function criarChecks(page, label, theme) {
  const r = await page.evaluate((th) => {
    const lum = (c) => {
      const f = (v) => {
        const x = v / 255;
        return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
      };
      return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]);
    };
    const rgb = (s) => (String(s).match(/[\d.]+/g) || []).map(Number);
    const ratio = (a, b) => {
      const [l1, l2] = [lum(a), lum(b)];
      return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
    };
    const bg = rgb(getComputedStyle(document.body).backgroundColor);
    const opaque = (c) => c.length && (c.length < 4 || c[3] >= 1);
    // Borda visível do bloco: a cor da borda ou de um anel em box-shadow (não inset), a melhor.
    const edge = (n) => {
      const cs = getComputedStyle(n);
      const cands = [];
      if (parseFloat(cs.borderTopWidth) > 0) cands.push(cs.borderTopColor);
      for (const part of String(cs.boxShadow).split(/,(?![^(]*\))/)) {
        if (/inset/.test(part)) continue;
        const m = part.match(/rgba?\([^)]+\)/);
        const nums = part.replace(/rgba?\([^)]+\)/, '').trim().split(/\s+/).map(parseFloat);
        // anel: deslocamentos 0, desfoque 0 e expansão > 0
        if (m && nums.length >= 4 && nums[0] === 0 && nums[1] === 0 && nums[2] === 0 && nums[3] > 0) cands.push(m[0]);
      }
      let best = 0;
      let which = '';
      for (const c of cands) {
        const x = rgb(c);
        if (!opaque(x)) continue;
        const q = ratio(x, bg);
        if (q > best) {
          best = q;
          which = c;
        }
      }
      return { best, which };
    };
    const out = {};
    // Bloco creme: o catálogo real não tem jogo creme, então um bloco não selecionado vira creme.
    const plain = document.querySelector('button.app-game[data-color][aria-pressed="false"]');
    if (plain) {
      plain.dataset.color = 'cream';
      out.cream = edge(plain);
    }
    const sel = document.querySelector('button.app-game[aria-pressed="true"]');
    if (sel) {
      const cs = getComputedStyle(sel);
      const check = sel.querySelector('.app-game-check');
      const root = getComputedStyle(document.documentElement);
      out.sel = {
        border: cs.borderTopColor,
        want: root.getPropertyValue('--highlight-text').trim(),
        bgImage: cs.backgroundImage,
        check: check ? Number(getComputedStyle(check).opacity) : 0,
      };
    }
    const p = document.querySelector('#confirm-create');
    if (p) out.primary = { bg: getComputedStyle(p).backgroundColor, color: getComputedStyle(p).color, disabled: p.disabled };
    out.theme = th;
    return out;
  }, theme);
  if (theme === 'light') {
    record(`${label}: bloco creme com borda ≥ 3:1 contra --bg (FR-016)`, Boolean(r.cream && r.cream.best >= 3), r.cream ? `${r.cream.best.toFixed(2)}:1 (${r.cream.which})` : 'sem bloco');
  }
  const hex = (s) => `#${(String(s).match(/\d+/g) || []).slice(0, 3).map((x) => Number(x).toString(16).padStart(2, '0')).join('')}`;
  record(
    `${label}: selecionado com aria-pressed, anel --highlight-text, selo e fundo --highlight-soft`,
    Boolean(r.sel && hex(r.sel.border) === r.sel.want.toLowerCase() && r.sel.check === 1 && /rgba\(255, 194, 74/.test(r.sel.bgImage)),
    JSON.stringify(r.sel || null)
  );
  record(
    `${label}: button.primary com --accent e texto --accent-ink`,
    Boolean(r.primary && !r.primary.disabled && r.primary.bg === BRAND_RGB.orange && r.primary.color === BRAND_RGB.navy),
    JSON.stringify(r.primary || null)
  );
}

// ---------- US3 (T022): contraste, mesmo layout e QR (quickstart.md › Contraste, Mesmo layout e QR) ----------

/** Troca o tema da página aberta sem recarregar (mesmo estado), pela API de `theme.js`. */
async function setThemeNow(page, theme) {
  await page.evaluate(async (t) => {
    const m = await import('/js/theme.js');
    m.setPreference(t);
  }, theme);
  await waitTheme(page, theme, 1000);
  await sleep(80);
}

/** Elementos principais cujas caixas não podem mudar com o tema (SC-006). */
const JOGOS_CAIXAS = [
  '.topbar',
  '#app',
  '.host-pane',
  '.host-game-head',
  '.invite-card',
  'img.qr',
  '.join-url',
  '.wait-card',
  '.ball-stage',
  '.board',
  '.ranking',
  '.winners',
  '.cards',
  '.card',
  '.bingo-btn',
  '.winner-banner',
  '.bingo-celebrate .box',
  '.match-ui',
  '.match-status',
  '.match-table',
  '.velha-board',
  '.match-list',
  '.match-queue-list',
  '.match-scoreboard',
  '.offline-banner',
  '.notice-banner',
  '.toasts',
  '.qr-bottom',
  '.qr-waiting',
  '.central .screen-head',
  '#salas',
  '.radar',
  '.room-card',
  '#scan-qr',
  'details.other-ways',
];

/**
 * Mesmo estado nos dois temas: troca o tema na própria página e confere contraste de todo texto
 * visível (SC-004), estouro horizontal, caixas iguais (≤ 0,5 px, SC-006) e captura
 * `007-jogos-<tela>-<tema>-<vp>.png`. `extra(page, theme)` roda verificações próprias da tela.
 */
async function bothThemes(page, tela, vp, { scope = 'body', extra = null } = {}) {
  const v = vpName(vp);
  const boxes = {};
  for (const theme of ['light', 'dark']) {
    const label = `tema jogos ${tela} ${theme} ${v}`;
    await setThemeNow(page, theme);
    const c = await checkTextContrast(page, scope);
    record(`${label}: contraste de todo texto visível (SC-004)`, c.pass && c.checked > 0, c.detail);
    const o = await checkNoHorizontalOverflow(page);
    record(`${label}: sem estouro horizontal (SC-006)`, o.pass, o.detail);
    boxes[theme] = await boxesOf(page, JOGOS_CAIXAS);
    if (extra) await extra(page, theme, label);
    await themeShot(page, `jogos-${tela}`, theme, vp);
  }
  const s = sameBoxes(boxes.light, boxes.dark, 0.5);
  const n = Object.values(boxes.light).filter(Boolean).length;
  record(`tema jogos ${tela} ${v}: mesmas caixas nos dois temas (≤ 0,5 px, SC-006)`, s.pass && n > 0, s.detail || `${n} elementos`);
}

/**
 * Roda NA PÁGINA: desenha `img.qr` num canvas com o fundo calculado do próprio elemento (a margem
 * clara) e decodifica com `/js/vendor/jsqr.mjs` (SC-007, parte automática).
 */
async function decodeQr(page) {
  return page.evaluate(async () => {
    const img = document.querySelector('img.qr');
    if (!img) return { ok: false, detail: 'sem img.qr' };
    if (!img.complete) await new Promise((r) => img.addEventListener('load', r, { once: true }));
    const cs = getComputedStyle(img);
    const r = img.getBoundingClientRect();
    const pad = parseFloat(cs.paddingLeft) || 0;
    const w = Math.round(r.width);
    const hh = Math.round(r.height);
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = hh;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = cs.backgroundColor;
    ctx.fillRect(0, 0, w, hh);
    ctx.drawImage(img, pad, pad, w - 2 * pad, hh - 2 * pad);
    const { default: jsQR } = await import('/js/vendor/jsqr.mjs');
    const data = ctx.getImageData(0, 0, w, hh);
    const code = jsQR(data.data, w, hh);
    const url = (document.querySelector('.join-url') || {}).textContent || '';
    return {
      ok: Boolean(code && code.data && code.data.replace(/\/$/, '') === url.trim()),
      bg: cs.backgroundColor,
      detail: code ? `"${code.data}" (endereço "${url.trim()}")` : 'não decodificou',
    };
  });
}

/** Roda NA PÁGINA: X e O com cores diferentes e ≥ 3:1 contra a casa (FR-014). */
function velhaPieces() {
  const lum = (c) => {
    const f = (v) => {
      const x = v / 255;
      return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
    };
    return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]);
  };
  const rgb = (s) => (String(s).match(/[\d.]+/g) || []).map(Number);
  const ratio = (a, b) => {
    const [l1, l2] = [lum(a), lum(b)];
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  };
  const out = { a: null, b: null, worst: Infinity, cells: 0 };
  for (const cell of document.querySelectorAll('.velha-cell.mark-a, .velha-cell.mark-b')) {
    if (!cell.getBoundingClientRect().width) continue;
    const cs = getComputedStyle(cell);
    const k = cell.classList.contains('mark-a') ? 'a' : 'b';
    out[k] = cs.color;
    const q = ratio(rgb(cs.color), rgb(cs.backgroundColor));
    out.worst = Math.min(out.worst, q);
    out.cells++;
  }
  return { ...out, worst: out.cells ? Math.round(out.worst * 100) / 100 : null };
}

/** Roda NA PÁGINA: sinal do marcado (anel em ::after) e anel da última bola no tabuleiro do host. */
function bingoSignals() {
  const root = getComputedStyle(document.documentElement);
  const marked = document.querySelector('.card .cell.marked:not(.free)');
  let mark = null;
  if (marked) {
    const cs = getComputedStyle(marked);
    const a = getComputedStyle(marked, '::after');
    mark = { bg: cs.backgroundColor, ring: a.content !== 'none' && a.display !== 'none' ? parseFloat(a.borderTopWidth) : 0, border: cs.borderTopColor };
  }
  const last = document.querySelector('.board-cell.last');
  let ring = null;
  if (last) {
    const cs = getComputedStyle(last);
    ring = { width: parseFloat(cs.outlineWidth), style: cs.outlineStyle, color: cs.outlineColor, want: root.getPropertyValue('--highlight-text').trim() };
  }
  return { mark, ring };
}

const hexOf = (s) => `#${(String(s).match(/\d+/g) || []).slice(0, 3).map((x) => Number(x).toString(16).padStart(2, '0')).join('')}`;

/** Host: sala só com quem este passo põe (remove sobras de outros passos). */
async function hostCleanLobby(page) {
  await endAnyGame(page);
  for (let i = 0; i < 20 && (await page.locator('.kick-btn').count()); i++) {
    await page.locator('.kick-btn').first().click();
    await page.locator('.confirm-actions button.danger').last().click();
    await sleep(250);
  }
}

/** Host abre a janela do jogo e começa; `before(page)` mexe nas opções antes de confirmar. */
async function hostStartGame(page, game, before = null) {
  await page.locator('.game-card', { hasText: game }).first().click();
  await page.waitForSelector('.modal', { timeout: 3000 });
  if (before) await before(page);
  await page.locator('.modal button[type=submit]').click();
  await page.waitForSelector('.host-game', { timeout: 5000 });
  await sleep(500);
}

/** Lobby do host (convite com QR), Bingo completo e avisos. */
async function temaJogosBingo(browser, base, vp) {
  const v = vpName(vp);
  const opts = (name) => ({ name, reducedMotion: 'reduce' });
  const host = await newPage(browser, base, `tema jogos host ${v}`, vp, opts('Hostina'));
  const pl = await newPage(browser, base, `tema jogos jogador ${v}`, vp, opts('Bia'));
  try {
    const page = host.page;
    await TEMA_TELAS.host(page, base);
    await hostCleanLobby(page);
    record(`tema jogos jogador ${v}: entrou na sala`, await playerJoin(pl.page, base, 'Bia'));
    await sleep(400);
    await page.evaluate(() => window.scrollTo(0, 0));

    // Lobby do host com o convite (cartão de papel) e QR decodificável nos dois temas.
    await bothThemes(page, 'host-lobby', vp, {
      extra: async (p, theme, label) => {
        const q = await decodeQr(p);
        record(`${label}: QR decodificado com jsQR (SC-007)`, q.ok, q.detail);
        record(`${label}: QR com fundo branco (--qr-bg)`, q.bg === 'rgb(255, 255, 255)', q.bg);
      },
    });
    await bothThemes(pl.page, 'jogador-lobby', vp);

    // Bingo com marcação automática: sorteia até a cartela fechar, BINGO! e vencedor.
    await hostStartGame(page, 'Bingo', async (p) => {
      const auto = p.locator('.modal label', { hasText: 'Marcar números automaticamente' }).locator('input');
      if (await auto.count()) await auto.check().catch(() => {});
    });
    const draw = page.getByRole('button', { name: /Sortear número/ });
    for (let i = 0; i < 6; i++) {
      await draw.click().catch(() => {});
      await sleep(120);
    }
    await pl.page.waitForSelector('.bingo-player .card .cell.marked:not(.free)', { timeout: 3000 }).catch(() => {});
    await page.evaluate(() => window.scrollTo(0, 0));
    await bothThemes(page, 'host-bingo', vp, {
      extra: async (p, theme, label) => {
        // FR-003: a Aparência continua alcançável na visão de jogo do host, em qualquer tamanho.
        const ap = await checkVisibleWithoutScroll(p, '.topbar #appearance');
        record(`${label}: #appearance visível na visão de jogo (FR-003)`, ap.pass, ap.detail);
        const ts = await targetSize(p, '.topbar #appearance', 44);
        record(`${label}: #appearance com alvo ≥ 44 px`, ts.pass, ts.detail);
        const s = await p.evaluate(bingoSignals);
        record(
          `${label}: .board-cell.last com anel --highlight-text`,
          Boolean(s.ring && s.ring.width >= 3 && s.ring.style !== 'none' && hexOf(s.ring.color) === s.ring.want.toLowerCase()),
          JSON.stringify(s.ring)
        );
      },
    });
    await pl.page.evaluate(() => window.scrollTo(0, 0));
    await bothThemes(pl.page, 'jogador-bingo', vp, {
      extra: async (p, theme, label) => {
        const s = await p.evaluate(bingoSignals);
        record(`${label}: marcado com sinal além da cor (anel ≥ 2 px, FR-013)`, Boolean(s.mark && s.mark.ring >= 2), JSON.stringify(s.mark));
      },
    });
    let ready = false;
    for (let i = 0; i < 75 && !ready; i++) {
      await draw.click().catch(() => {});
      await sleep(80);
      ready = (await pl.page.locator('.bingo-btn.ready').count()) > 0;
    }
    record(`tema jogos bingo ${v}: cartela fechada (BINGO! liberado)`, ready);
    if (ready) {
      await pl.page.locator('.bingo-btn').click();
      await pl.page.waitForSelector('.bingo-celebrate', { timeout: 3000 }).catch(() => {});
      await sleep(200);
      if (await pl.page.locator('.bingo-celebrate').count()) {
        await bothThemes(pl.page, 'jogador-bingo-celebracao', vp, {
          scope: '.bingo-celebrate',
          extra: async (p, theme, label) => {
            const m = await p.evaluate(mascotHalos, '.bingo-celebrate-stack .mascot');
            record(`${label}: mascote "comemorando" dentro de .mascot-halo (US2)`, m.n > 0 && m.ok === m.n, `${m.ok}/${m.n}`);
          },
        });
      }
      await pl.page.evaluate(() => document.querySelectorAll('.bingo-celebrate, .confetti').forEach((n) => n.remove()));
      await pl.page.evaluate(() => window.scrollTo(0, 0));
      await bothThemes(pl.page, 'jogador-bingo-vencedor', vp);
      await page.evaluate(() => document.querySelectorAll('.bingo-celebrate, .confetti').forEach((n) => n.remove()));
      await page.locator('.winners').scrollIntoViewIfNeeded().catch(() => {});
      await bothThemes(page, 'host-bingo-vencedor', vp);
    }

    // Avisos: sucesso e erro no host (toast) e conexão perdida no jogador.
    await page.evaluate(async () => {
      const m = await import('/js/ui.js');
      m.toast('Tudo certo por aqui', 'success', 8000);
      m.toast('Algo deu errado', 'error', 8000);
    });
    await sleep(250);
    await bothThemes(page, 'aviso-toast', vp, { scope: '.toasts' });
    await pl.page.evaluate(() => {
      const b = document.querySelector('.offline-banner');
      if (b) b.hidden = false;
      window.scrollTo(0, 0);
    });
    await bothThemes(pl.page, 'aviso-conexao-perdida', vp, { scope: '.offline-banner' });
    await pl.page.evaluate(() => {
      const b = document.querySelector('.offline-banner');
      if (b) b.hidden = true;
    });

    // Removido: o host remove o jogador (no navegador, volta à entrada com a mensagem).
    await endAnyGame(page);
    await hostCleanLobby(page);
    await pl.page.waitForFunction(() => /removido/i.test(document.body.textContent), null, { timeout: 4000 }).catch(() => {});
    record(`tema jogos aviso removido ${v}: mensagem na tela do jogador`, await pl.page.evaluate(() => /removido/i.test(document.body.textContent)));
    await pl.page.evaluate(() => window.scrollTo(0, 0));
    await bothThemes(pl.page, 'aviso-removido', vp);
  } finally {
    await host.context.close();
    await pl.context.close();
  }

  // Sala encerrada e removido, no Início do app (aviso fixo).
  for (const aviso of ['closed', 'kicked']) {
    const { context, page } = await newPage(browser, base, `tema jogos aviso ${aviso} ${v}`, vp, { reducedMotion: 'reduce' });
    try {
      await page.goto(`${base}${PAGES.central}?aviso=${aviso}`, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('.notice-banner', { timeout: 4000 }).catch(() => {});
      record(`tema jogos aviso ${aviso} ${v}: aviso na tela`, (await page.locator('.notice-banner').count()) === 1);
      await bothThemes(page, `aviso-${aviso === 'closed' ? 'sala-encerrada' : 'removido-app'}`, vp);
    } finally {
      await context.close();
    }
  }

  // Leitor de QR simulado (sem câmera: espera/erro sobre o fundo preto do leitor).
  {
    const { context, page } = await newPage(browser, base, `tema jogos leitor-qr ${v}`, vp, { reducedMotion: 'reduce' });
    try {
      await TEMA_TELAS.inicio(page, base);
      await page.evaluate(async () => {
        const m = await import('/js/qr-scanner.js');
        m.openScanner({ accept: () => false });
      });
      await page.waitForSelector('.qr-scanner', { timeout: 3000 }).catch(() => {});
      await sleep(600);
      if (await page.locator('.qr-scanner').count()) await bothThemes(page, 'leitor-qr', vp, { scope: '.qr-scanner' });
      else record(`tema jogos leitor-qr ${v}: abriu`, false);
    } finally {
      await context.close();
    }
  }
}

/** Jogo da Velha: várias mesas, vez, espectador, vitória, revanche, placar, computador e fila. */
async function temaJogosVelha(browser, base, vp) {
  const v = vpName(vp);
  const names = ['Bia', 'Caio', 'Dani', 'Edu', 'Fábio'];
  const host = await newPage(browser, base, `tema velha host ${v}`, vp, { name: 'Hostina', reducedMotion: 'reduce' });
  const players = [];
  try {
    const page = host.page;
    await TEMA_TELAS.host(page, base);
    await hostCleanLobby(page);
    for (const n of names) {
      const p = await newPage(browser, base, `tema velha ${n} ${v}`, vp, { name: n, reducedMotion: 'reduce' });
      players.push({ name: n, ...p });
      await playerJoin(p.page, base, n);
    }
    await sleep(500);
    await hostStartGame(page, 'Jogo da Velha');
    await page.locator('.host-pane').getByRole('button', { name: 'Começar rodada' }).click();
    await sleep(900);
    const boards = async (p) => p.page.locator('.match-ui .velha-board').count();
    const seated = [];
    const benched = [];
    // Quem ficou de fora vê o aviso (e pode assistir a uma mesa automaticamente).
    for (const p of players) ((await p.page.evaluate(() => /ficou de fora/i.test(document.body.textContent))) ? benched : seated).push(p);
    record(`tema velha ${v}: duas mesas e um de fora`, seated.length === 4 && benched.length === 1, `${seated.length} sentados, ${benched.length} de fora`);

    // Espectador: quem ficou de fora assiste a uma mesa.
    const spec = benched[0];
    if (spec) {
      await spec.page.getByRole('button', { name: 'Assistir' }).first().click().catch(() => {});
      await spec.page.waitForSelector('.velha-board', { timeout: 3000 }).catch(() => {});
    }

    // Vez: quem joga primeiro em cada mesa (tabuleiro jogável).
    const turnPage = [];
    for (const p of seated) if (await p.page.locator('.velha-board.playable').count()) turnPage.push(p);
    if (turnPage[0]) {
      await turnPage[0].page.evaluate(() => window.scrollTo(0, 0));
      await bothThemes(turnPage[0].page, 'velha-vez', vp, {
        extra: async (p, theme, label) => {
          const r = await p.evaluate(() => {
            const t = document.querySelector('.match-turn');
            return t ? { text: t.textContent.trim(), icon: Boolean(t.querySelector('svg.ic')) } : null;
          });
          record(`${label}: "sua vez" com ícone além da cor (FR-013)`, Boolean(r && r.icon), JSON.stringify(r));
        },
      });
    }
    await page.evaluate(() => window.scrollTo(0, 0));
    await bothThemes(page, 'host-varias-mesas', vp);

    const pieces = async (p, theme, label) => {
      const r = await p.evaluate(velhaPieces);
      record(
        `${label}: X e O com cores diferentes e ≥ 3:1 contra a casa (FR-014)`,
        Boolean(r.a && r.b && r.a !== r.b && r.worst >= 3),
        JSON.stringify(r)
      );
    };
    // X faz a linha de cima nas duas mesas: X 0, O 3, X 1, O 4, X 2.
    for (const cell of [0, 3, 1, 4, 2]) {
      if (cell === 2 && spec) {
        // Espectador com X e O no tabuleiro, antes da jogada final (a rodada termina com ela).
        await spec.page.getByRole('button', { name: 'Assistir' }).first().click().catch(() => {});
        await sleep(400);
        await spec.page.evaluate(() => window.scrollTo(0, 0));
        await bothThemes(spec.page, 'velha-espectador', vp, { extra: pieces });
      }
      const movers = [];
      for (const p of seated) if (await p.page.locator('.velha-board.playable').count()) movers.push(p);
      for (const p of movers) await p.page.locator(`.velha-board.playable .velha-cell[data-cell="${cell}"]`).click().catch(() => {});
      await sleep(500);
    }
    const winner = [];
    for (const p of seated) if ((await p.page.locator('.velha-cell.win').count()) === 3) winner.push(p);
    record(`tema velha ${v}: linha vencedora nas mesas`, winner.length >= 2, `${winner.length} páginas com 3 casas .win`);
    if (winner[0]) {
      await winner[0].page.evaluate(() => window.scrollTo(0, 0));
      await bothThemes(winner[0].page, 'velha-vitoria', vp, { extra: pieces });
      // Revanche: o vencedor pede; o adversário vê o convite.
      await winner[0].page.getByRole('button', { name: /^Revanche$/ }).first().click().catch(() => {});
      await sleep(500);
      let other = null;
      for (const p of seated) if (!other && p !== winner[0] && (await p.page.getByRole('button', { name: /Aceitar revanche/ }).count())) other = p;
      record(`tema velha ${v}: adversário vê o convite de revanche`, Boolean(other));
      if (other) {
        await other.page.evaluate(() => window.scrollTo(0, 0));
        await bothThemes(other.page, 'velha-revanche', vp, { extra: pieces });
      }
    }
    await page.evaluate(() => window.scrollTo(0, 0));
    await bothThemes(page, 'host-placar', vp, {
      extra: async (p, theme, label) => record(`${label}: placar da sessão na tela`, (await p.locator('.match-scoreboard').count()) > 0),
    });

    // Contra o computador: quem ficou de fora joga uma partida.
    if (spec) {
      await spec.page.getByRole('button', { name: 'Jogar contra o computador' }).first().click().catch(() => {});
      const boardOk = await spec.page
        .waitForSelector('.velha-board.playable', { timeout: 4000 })
        .then(() => true)
        .catch(() => false);
      record(`tema velha ${v}: tabuleiro contra o computador jogável`, boardOk);
      // Primeira casa livre (o computador pode ter começado e ocupado o centro).
      const clickErr = boardOk
        ? await spec.page
            .locator('.velha-board.playable .velha-cell:not([disabled])')
            .first()
            .click({ timeout: 3000 })
            .then(() => '')
            .catch((e) => String(e.message).split(/\r?\n/)[0])
        : 'sem tabuleiro';
      record(`tema velha ${v}: jogada contra o computador`, !clickErr, clickErr);
      // Espera o computador responder (pensa 400–900 ms, mais a ida e volta), sem tempo fixo.
      await spec.page
        .waitForFunction(() => document.querySelector('.velha-cell.mark-a') && document.querySelector('.velha-cell.mark-b'), null, { timeout: 5000 })
        .catch(() => {});
      await spec.page.evaluate(() => window.scrollTo(0, 0));
      await bothThemes(spec.page, 'velha-computador', vp, { extra: pieces });
    }

    // Fila do "quem ganha fica": encerra a rodada (se ainda houver), troca o modo e começa.
    const endBtn = page.locator('.host-pane').getByRole('button', { name: 'Encerrar rodada' });
    if (await endBtn.isVisible().catch(() => false)) {
      await endBtn.click();
      await page.locator('.confirm-actions button').last().click().catch(() => {});
      await sleep(500);
    }
    await page.evaluate(() => {
      const sel = document.querySelector('.host-pane select[name="mode"]');
      if (sel) {
        sel.value = 'queue';
        sel.dispatchEvent(new Event('change', { bubbles: true }));
      }
    });
    await sleep(500);
    await page.locator('.host-pane').getByRole('button', { name: /Começar rodada|Nova rodada/ }).first().click().catch(() => {});
    await page.waitForSelector('.match-queue-list', { timeout: 4000 }).catch(() => {});
    record(`tema velha ${v}: fila na tela do host`, (await page.locator('.match-queue-list li').count()) > 0);
    await page.evaluate(() => window.scrollTo(0, 0));
    await bothThemes(page, 'host-fila', vp);
    const queued = [];
    for (const p of players) if (!(await boards(p)) && (await p.page.locator('.match-queue-list').count())) queued.push(p);
    if (queued[0]) {
      await queued[0].page.evaluate(() => window.scrollTo(0, 0));
      await bothThemes(queued[0].page, 'jogador-fila', vp);
    }
    await endAnyGame(page);
    await hostCleanLobby(page);
  } finally {
    await host.context.close();
    for (const p of players) await p.context.close();
  }
}

// ---------- US4 (T030): color-scheme e theme-color acompanham o tema (FR-019) ----------

/** `--bg` de cada tema em hexadecimal (contracts/theme-tokens.md). */
const THEME_HEX = { light: '#f4f1ea', dark: '#141b2d' };

/** Roda NA PÁGINA: `color-scheme` calculado, `theme-color` e `--bg` calculado. */
function barsState() {
  const de = document.documentElement;
  const metas = document.querySelectorAll('meta[name="theme-color"]');
  const norm = (s) => {
    const t = String(s || '').trim().toLowerCase();
    const m = t.match(/^#([0-9a-f]{3})$/);
    return m ? `#${m[1].split('').map((c) => c + c).join('')}` : t;
  };
  return {
    theme: de.getAttribute('data-theme'),
    scheme: getComputedStyle(de).colorScheme,
    meta: metas.length ? norm(metas[0].getAttribute('content')) : null,
    metas: metas.length,
    bg: norm(getComputedStyle(de).getPropertyValue('--bg')),
  };
}

/** Central, host e jogador: nos dois temas gravados e depois de trocar pela Aparência. */
async function temaBarras(browser, base, vp) {
  const v = vpName(vp);
  const telas = {
    inicio: (page) => TEMA_TELAS.inicio(page, base),
    host: (page) => TEMA_TELAS.host(page, base),
    jogador: (page) => playerJoin(page, base, 'Gil'),
  };
  const check = (label, st, theme) =>
    record(
      `${label}: color-scheme ${theme} e theme-color = --bg (FR-019)`,
      st.theme === theme && st.scheme === theme && st.metas === 1 && st.meta === st.bg && st.bg === THEME_HEX[theme],
      JSON.stringify(st)
    );
  for (const [tela, open] of Object.entries(telas)) {
    for (const theme of ['light', 'dark']) {
      const label = `tema barras ${tela} ${theme} ${v}`;
      const { context, page } = await newPage(browser, base, label, vp, { name: tela === 'host' ? 'Hostina' : 'Gil' });
      try {
        await withTheme(context, theme);
        await open(page);
        check(label, await page.evaluate(barsState), theme);
        // Troca pela Aparência: os dois acompanham sem recarregar.
        const other = theme === 'light' ? 'dark' : 'light';
        await page.locator('#appearance').first().click();
        const group = page.locator('div.theme-options[role="radiogroup"]');
        await group.waitFor({ timeout: 2000 }).catch(() => {});
        await group.locator(`[data-pref="${other}"]`).click();
        await waitTheme(page, other, 1000);
        await page.keyboard.press('Escape');
        check(`${label} → ${other} pela Aparência`, await page.evaluate(barsState), other);
        // O jogador sai da sala (não fica de sobra para os passos seguintes).
        if (tela === 'jogador') {
          await page.locator('#leave').click().catch(() => {});
          await page.locator('.confirm-actions button').last().click({ timeout: 1500 }).catch(() => {});
          await sleep(300);
        }
      } finally {
        await context.close();
      }
    }
  }
}

// ---------- Polish (T039): Entrar nas três fases, nos dois temas ----------

/**
 * Entrar (app simulado): `searching` (radar), `empty` (sem salas, QR como ação principal) e `found`
 * (cartões das salas), cada fase nos dois temas pela mesma página (`bothThemes`: contraste, estouro,
 * caixas iguais e capturas `007-jogos-entrar-<fase>-<tema>-<vp>.png`).
 */
async function temaEntrar(browser, base, vp) {
  const v = vpName(vp);
  const phase = (page) => page.evaluate(() => (document.querySelector('#salas') || {}).dataset?.phase || '');
  {
    const label = `tema entrar sem salas ${v}`;
    const { context, page } = await newPage(browser, base, label, vp, { app: true, rooms: [] });
    try {
      const t0 = await openJoin(page, base);
      await sleep(500); // entrada suave do radar
      record(`${label}: fase "searching"`, (await phase(page)) === 'searching', await phase(page));
      await bothThemes(page, 'entrar-buscando', vp, { scope: '.central' });
      const reached = await page
        .waitForFunction(() => (document.querySelector('#salas') || {}).dataset?.phase === 'empty', null, { timeout: Math.max(0, EMPTY_DEADLINE_MS - (Date.now() - t0)), polling: 200 })
        .then(
          () => true,
          () => false
        );
      record(`${label}: fase "empty" em ≤ 12 s`, reached, await phase(page));
      await sleep(400); // entrada suave da fase
      await bothThemes(page, 'entrar-vazio', vp, { scope: '.central' });
    } finally {
      await context.close();
    }
  }
  {
    const label = `tema entrar com salas ${v}`;
    const { context, page } = await newPage(browser, base, label, vp, { app: true });
    try {
      await openJoin(page, base);
      await page.locator('.room-card').first().waitFor({ timeout: 6000 }).catch(() => {});
      await page.waitForFunction(() => (document.querySelector('#salas') || {}).dataset?.phase === 'found', null, { timeout: 3000 }).catch(() => {});
      await sleep(400); // entrada suave da lista
      record(`${label}: fase "found"`, (await phase(page)) === 'found', await phase(page));
      await bothThemes(page, 'entrar-salas', vp, { scope: '.central' });
    } finally {
      await context.close();
    }
  }
}

/** Passos que bastam numa viewport só (a primeira da lista): não dependem do tamanho da tela. */
const TEMA_UMA_VEZ = new Set([temaPrimeiroQuadro, temaBarras]);

async function tema(browser, base) {
  const list = arg('vp') ? viewports : TEMA_VIEWPORTS;
  // --passos temaJogosBingo,temaBarras: só esses passos (para depurar um trecho da suíte).
  const passos = arg('passos') ? new Set(String(arg('passos')).split(',').map((x) => x.trim())) : null;
  for (const vp of list) {
    for (const step of [temaBase, temaPrimeiroQuadro, temaBotao, temaTroca, temaCores, temaJogosBingo, temaJogosVelha, temaBarras, temaEntrar]) {
      if (TEMA_UMA_VEZ.has(step) && vp !== list[0]) continue;
      if (passos && !passos.has(step.name)) continue;
      try {
        await step(browser, base, vp);
      } catch (err) {
        record(`tema ${step.name} ${vpName(vp)}: execução`, false, err.message.split('\n')[0]);
      }
    }
  }
}

suites.tema = tema;

// ---------- execução ----------

/** Suítes que rodam uma vez só (viewport próprio). */
const ONCE = new Set(['catalog', 'history', 'rotation', 'polimento', 'tema']);

async function main() {
  const watchdog = setTimeout(() => {
    console.error(`TEMPO ESGOTADO (${GLOBAL_TIMEOUT_MS / 1000} s)`);
    process.exit(2);
  }, GLOBAL_TIMEOUT_MS);
  mkdirSync(OUT, { recursive: true });
  const { chromium } = await loadPlaywright();
  let server = null;
  let browser = null;
  let code = 0;
  try {
    const given = arg('base');
    if (given) server = { base: String(given).replace(/\/$/, ''), stop() {} };
    else server = await startServer(GLOBAL_TIMEOUT_MS + 5000);
    console.log(`Host: ${server.base}`);
    try {
      browser = await chromium.launch({ headless: true });
    } catch (err) {
      console.error(`Não foi possível abrir o Chromium: ${err.message}\nInstale com: npx playwright-core install chromium`);
      return 2;
    }
    browser._e2eChromium = chromium;
    for (const suite of SUITES) {
      if (!only.has(suite)) continue;
      const list = ONCE.has(suite) ? [null] : viewports;
      // As suítes anteriores à 007 rodam em cada tema de `--temas`; a `tema` cuida do próprio tema.
      const themes = suite === 'tema' ? [null] : RUN_THEMES;
      for (const theme of themes) {
        RUN_THEME = theme;
        if (theme) console.log(`\n== ${suite} · juntaai.theme = '${theme}' ==`);
        for (const vp of list) {
          try {
            await suites[suite](browser, server.base, vp);
          } catch (err) {
            record(`${suite}${vp ? ` ${vpName(vp)}` : ''}: execução`, false, err.message.split('\n')[0]);
          }
        }
      }
      RUN_THEME = null;
    }
    record('sem erros de página', !pageErrors.length, pageErrors.slice(0, 5).join(' | '));
    const failed = results.filter((r) => !r.pass);
    writeFileSync(join(OUT, 'results.json'), JSON.stringify({ base: server.base, viewports, results, pageErrors }, null, 2) + '\n');
    console.log(`\n${results.length - failed.length} OK, ${failed.length} FAIL · capturas em ${OUT}`);
    if (failed.length) console.log(`Falhas:\n${failed.map((f) => `  - ${f.name}${f.detail ? ` — ${f.detail}` : ''}`).join('\n')}`);
    code = failed.length ? 1 : 0;
  } catch (err) {
    console.error(err && err.stack ? err.stack : err);
    code = 2;
  } finally {
    if (browser) await browser.close().catch(() => {});
    if (server) server.stop();
    clearTimeout(watchdog);
  }
  return code;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().then((code) => process.exit(code));
}
