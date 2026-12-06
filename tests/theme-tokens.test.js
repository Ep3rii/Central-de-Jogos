// Feature 007 (tema claro e escuro), T005: tokens de cor e varredura de cores literais.
// Contrato: specs/007-tema-claro-escuro/contracts/theme-tokens.md (blocos, pares de contraste,
// valores permitidos, regras e exceções registradas) e data-model.md › TokenDeCor e ExcecaoDeCor.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { THEME_BG } from '../public/js/theme.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const PUBLIC = join(ROOT, 'public');
const read = (rel) => readFileSync(join(ROOT, rel), 'utf8').replace(/\r\n/g, '\n');

const START = '/* tema:início */';
const END = '/* tema:fim */';

/**
 * Exceções registradas (contracts/theme-tokens.md › Exceções registradas; data-model.md ›
 * ExcecaoDeCor). Dentro dos arquivos varridos, só estas ficam de fora; o trecho `tema:início…tema:fim`
 * de `app.css` e o `content` inicial de `<meta name="theme-color">` são retirados em `scanFile`. As
 * demais exceções do contrato (`public/core/api.js` › `qrSvg`, `public/core/vendor/qrcode.mjs`,
 * `public/icons/*.svg`, `public/games/*\/icon.svg`, `public/manifest.webmanifest`,
 * `android/app/src/main/res/**`) não estão entre os arquivos varridos. Aumentar esta lista exige
 * atualizar o contrato também.
 */
const EXCEPTIONS = ['public/js/theme-boot.js', 'public/js/theme.js'];

// ---------- leitura do trecho de tokens ----------

const stripCssComments = (s) => s.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '));

function tokenSection() {
  const css = read('public/css/app.css');
  const a = css.indexOf(START);
  const b = css.indexOf(END);
  return { css, a, b, section: a >= 0 && b > a ? css.slice(a + START.length, b) : '' };
}

function parseBlocks(section) {
  const blocks = new Map();
  const re = /([^{}]+)\{([^{}]*)\}/g;
  let m;
  while ((m = re.exec(stripCssComments(section)))) {
    const selector = m[1].replace(/\s+/g, '');
    const decls = new Map();
    for (const part of m[2].split(';')) {
      const i = part.indexOf(':');
      if (i < 0) continue;
      const name = part.slice(0, i).trim();
      const value = part.slice(i + 1).trim();
      if (name) decls.set(name, value);
    }
    blocks.set(selector, decls);
  }
  return blocks;
}

const SEL_ROOT = ':root';
const SEL_DARK = ':root,:root[data-theme="dark"]';
const SEL_LIGHT = ':root[data-theme="light"]';

function themeBlocks() {
  const blocks = parseBlocks(tokenSection().section);
  return { root: blocks.get(SEL_ROOT), dark: blocks.get(SEL_DARK), light: blocks.get(SEL_LIGHT), all: blocks };
}

function resolveToken(name, theme) {
  const { root, dark, light } = themeBlocks();
  const block = theme === 'light' ? light : dark;
  let value = block.get(name) ?? root.get(name);
  for (let i = 0; i < 10 && value; i++) {
    const v = /^var\((--[\w-]+)\)$/.exec(value);
    if (!v) break;
    value = block.get(v[1]) ?? root.get(v[1]);
  }
  return value;
}

// ---------- contraste (WCAG 2.x) ----------

function hexToRgb(hex) {
  let h = hex.replace('#', '');
  if (h.length === 3) h = h.replace(/./g, (c) => c + c);
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
}

function luminance(hex) {
  const [r, g, b] = hexToRgb(hex).map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a, b) {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

/** contracts/theme-tokens.md › Pares de contraste verificados. */
const PAIRS = [
  ['--text', '--bg', 4.5],
  ['--text', '--card', 4.5],
  ['--muted', '--bg', 4.5],
  ['--muted', '--card-2', 4.5],
  ['--accent-ink', '--accent', 4.5],
  ['--highlight-ink', '--highlight', 4.5],
  ['--accent-text', '--bg', 4.5],
  ['--accent-text', '--card', 4.5],
  ['--highlight-text', '--bg', 4.5],
  ['--highlight-text', '--card', 4.5],
  ['--ok-text', '--bg', 4.5],
  ['--danger-text', '--card', 4.5],
  ['--text', '--ok-bg', 4.5],
  ['--text', '--danger-bg', 4.5],
  ['--disabled-ink', '--disabled-bg', 4.5],
  ['--line-strong', '--bg', 3],
  ['--piece-a', '--board-cell', 3],
  ['--piece-b', '--board-cell', 3],
  ['--piece-a', '--board-win', 3],
  ['--piece-b', '--board-win', 3],
  ['--piece-light', '--board-cell-alt', 3],
  ['--piece-dark', '--board-cell-alt', 3],
  ['--ball-ink', '--ball-face', 4.5],
  ['--mark-ink', '--mark-bg', 4.5],
  ['--paper-ink', '--paper', 4.5],
  ['--focus', '--bg', 3],
  ...[1, 2, 3, 4, 5, 6].map((i) => ['--avatar-ink', `--avatar-${i}`, 4.5]),
];

// ---------- valores permitidos (data-model.md › TokenDeCor.escuro/claro) ----------

const ALLOWED_HEX = new Set(
  [
    // paleta da 004 (marinho, laranja, amarelo-sol, creme)
    '141B2D', 'FF6A3D', 'FFC24A', 'F4F1EA',
    // tons derivados listados no contrato
    '1A2236', 'EBE6DA', '222B42', 'FFFCF5', '2C3653', 'ECE6D9', '36405E', 'D9D1BF', '6F7A99', '8A7F68',
    'A9B0C3', '4B5468', 'B23A12', '8A5A00', 'E4DED1', 'E6DDCA', '4C453A', 'FFE6B0', 'E6E0D3', '9AA8D6',
    '5B6FA8',
    // menta, vermelho/coral e fundos de aviso
    '3CCF91', '146B47', 'FF7A7A', 'B3261E', '11473A', '5A1F2A', 'D7F5E7', 'FBE0E0',
    // neutros (QR e leitor)
    'FFFFFF', '000000',
  ].map((h) => h.toLowerCase())
);

const ALLOWED_RGBA = new Set(
  [
    [20, 27, 45, 0.9], [244, 241, 234, 0.92], [8, 11, 20, 0.72], [20, 27, 45, 0.45], [4, 7, 16, 0.4],
    [20, 27, 45, 0.12], [255, 194, 74, 0.16], [255, 194, 74, 0.32], [255, 194, 74, 0.22],
    [255, 194, 74, 0.55], [255, 106, 61, 0.16], [255, 106, 61, 0.2], [244, 241, 234, 0.12],
    [138, 127, 104, 0.14], [60, 207, 145, 0.16], [60, 207, 145, 0.22], [255, 255, 255, 0.55],
  ].map((c) => c.join(','))
);

const normHex = (h) => {
  let x = h.replace('#', '').toLowerCase();
  if (x.length === 3) x = x.replace(/./g, (c) => c + c);
  return x;
};

// ---------- varredura de cores literais (Regras 1 e Exceções) ----------

const HEX_RE = /#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})(?![\w-])/g;
const FUNC_RE = /\b(?:rgba?|hsla?)\(/gi;

function stripJsComments(src) {
  const noBlock = src.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '));
  return noBlock
    .split('\n')
    .map((line) => line.replace(/(^|[^:'"`\\])\/\/.*$/, '$1'))
    .join('\n');
}

/** Devolve as ocorrências de cor literal em `text` (já sem comentários) como "linha: trecho". */
function findLiterals(text, kind) {
  const hits = [];
  const lines = text.split('\n');
  lines.forEach((line, i) => {
    const at = (what) => hits.push(`${i + 1}: ${what} — ${line.trim().slice(0, 100)}`);
    for (const m of line.matchAll(HEX_RE)) at(m[0]);
    for (const m of line.matchAll(FUNC_RE)) at(m[0]);
    // color-mix( só com var() dentro é permitido.
    for (const m of line.matchAll(/color-mix\(/g)) {
      let depth = 0;
      let j = m.index + 'color-mix'.length;
      let body = '';
      for (; j < line.length; j++) {
        const c = line[j];
        if (c === '(') depth++;
        if (c === ')') depth--;
        body += c;
        if (depth === 0) break;
      }
      const rest = body
        .slice(1, -1)
        .replace(/var\(--[\w-]+\)/g, '')
        .replace(/\bin\s+(srgb|srgb-linear|oklab|oklch|lab|lch|hsl|hwb|display-p3)\b/g, '')
        .replace(/\btransparent\b|\bcurrentColor\b/gi, '')
        .replace(/[\d.]+%?|[\s,]/g, '');
      if (rest) at('color-mix com literal');
    }
    // var(--x, <literal>): fallback com cor literal.
    for (const m of line.matchAll(/var\(\s*--[\w-]+\s*,\s*([^)]*\)?)/g)) {
      const fb = m[1].trim();
      if (/^var\(/.test(fb)) continue;
      if (/#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?)\(|\b(?:white|black)\b/i.test(fb)) at(`var() com fallback ${fb}`);
    }
    if (kind === 'css' || kind === 'html') {
      for (const m of line.matchAll(/([\w-]+)\s*:\s*([^;{}]+)/g)) {
        if (/^white-space$/i.test(m[1])) continue;
        if (/\b(?:white|black)\b/i.test(m[2])) at(`${m[1]}: ${m[2].trim()}`);
      }
    } else {
      for (const m of line.matchAll(/(['"`])\s*(white|black)\s*\1/gi)) at(m[0]);
      for (const m of line.matchAll(/(?:color|background|fill|stroke|border)[\w-]*['"]?\s*[:=]\s*['"`]?\s*(white|black)\b/gi)) at(m[0]);
    }
  });
  return hits;
}

function listFiles() {
  const files = ['public/css/app.css'];
  const gamesDir = join(PUBLIC, 'games');
  for (const g of readdirSync(gamesDir, { withFileTypes: true })) {
    if (!g.isDirectory()) continue;
    for (const f of ['style.css', 'client.js']) if (existsSync(join(gamesDir, g.name, f))) files.push(`public/games/${g.name}/${f}`);
  }
  for (const f of readdirSync(join(PUBLIC, 'js'))) if (f.endsWith('.js')) files.push(`public/js/${f}`);
  for (const f of readdirSync(PUBLIC)) if (f.endsWith('.html')) files.push(`public/${f}`);
  for (const f of readdirSync(join(PUBLIC, 'core', 'games'))) if (f.endsWith('.js')) files.push(`public/core/games/${f}`);
  return files.filter((f) => !EXCEPTIONS.includes(f));
}

const THEME_COLOR_META = /<meta\s+name="theme-color"\s+content="([^"]*)"\s*\/?>/;

function scanFile(rel) {
  let text = read(rel);
  let kind = 'js';
  if (rel.endsWith('.css')) {
    kind = 'css';
    if (rel === 'public/css/app.css') {
      const a = text.indexOf(START);
      const b = text.indexOf(END);
      if (a >= 0 && b > a) text = text.slice(0, a) + text.slice(a, b + END.length).replace(/[^\n]/g, ' ') + text.slice(b + END.length);
    }
    text = stripCssComments(text);
  } else if (rel.endsWith('.html')) {
    kind = 'html';
    text = text.replace(/<!--[\s\S]*?-->/g, (m) => m.replace(/[^\n]/g, ' ')).replace(THEME_COLOR_META, (m) => m.replace(/[^\n]/g, ' '));
  } else {
    text = stripJsComments(text);
  }
  return findLiterals(text, kind);
}

// ---------- (a) trecho único e blocos com os mesmos nomes ----------

test('(a) trecho tema:início…tema:fim existe uma vez', () => {
  const { css, a, b } = tokenSection();
  assert.ok(a >= 0, 'falta /* tema:início */');
  assert.ok(b > a, 'falta /* tema:fim */ depois do início');
  assert.equal(css.split(START).length, 2, 'tema:início repetido');
  assert.equal(css.split(END).length, 2, 'tema:fim repetido');
});

test('(a) blocos :root, escuro e claro; mesmos nomes; color-scheme em cada tema', () => {
  const { root, dark, light, all } = themeBlocks();
  assert.ok(root, 'falta o bloco :root (constantes)');
  assert.ok(dark, 'falta o bloco :root, :root[data-theme="dark"]');
  assert.ok(light, 'falta o bloco :root[data-theme="light"]');
  assert.deepEqual([...all.keys()].sort(), [SEL_ROOT, SEL_DARK, SEL_LIGHT].sort(), 'só os três blocos no trecho');
  assert.equal(dark.get('color-scheme'), 'dark');
  assert.equal(light.get('color-scheme'), 'light');
  const names = (blk) => [...blk.keys()].filter((k) => k.startsWith('--')).sort();
  assert.deepEqual(names(light), names(dark), 'os blocos escuro e claro precisam ter os mesmos nomes');
  for (const n of names(dark)) assert.ok(!root.has(n), `${n} declarado no :root e nos blocos de tema`);
  // Constantes de marca e invariantes ficam no :root.
  for (const [n, v] of [['--navy', '#141b2d'], ['--orange', '#ff6a3d'], ['--sun', '#ffc24a'], ['--cream', '#f4f1ea'], ['--qr-bg', '#ffffff'], ['--qr-ink', '#000000'], ['--scanner-bg', '#000000']]) {
    assert.equal(String(root.get(n)).toLowerCase(), v, n);
  }
  assert.ok(!root.has('--navy-2') && !dark.has('--navy-2'), '--navy-2 sai');
});

test('(a) tokens do contrato presentes nos dois temas', () => {
  const { dark } = themeBlocks();
  const required = [
    '--bg', '--bg-2', '--card', '--card-2', '--line', '--line-strong', '--text', '--muted', '--topbar-bg', '--overlay', '--shadow', '--focus',
    '--accent', '--accent-ink', '--accent-text', '--highlight', '--highlight-ink', '--highlight-text', '--highlight-soft', '--halo-fill', '--halo-ring',
    '--ok', '--ok-text', '--danger', '--danger-text', '--ok-bg', '--danger-bg', '--disabled-bg', '--disabled-ink',
    '--tint-sun', '--tint-sun-soft', '--tint-orange', '--tint-orange-soft', '--tint-cream', '--tint-cream-soft', '--tint-mint', '--tint-mint-soft', '--tint-edge',
    '--board', '--board-cell', '--board-cell-alt', '--board-line', '--board-win', '--piece-a', '--piece-b',
    '--piece-light', '--piece-light-edge', '--piece-dark', '--piece-dark-edge', '--side-1', '--side-2', '--side-3', '--side-4', '--side-edge',
    '--ball-b', '--ball-i', '--ball-n', '--ball-g', '--ball-o', '--ball-face', '--ball-ink', '--ball-edge', '--ball-shine',
    '--paper', '--paper-cell', '--paper-line', '--paper-ink', '--mark-bg', '--mark-ink', '--mark-edge',
    '--confetti-1', '--confetti-2', '--confetti-3', '--confetti-4', '--confetti-5',
    '--avatar-1', '--avatar-2', '--avatar-3', '--avatar-4', '--avatar-5', '--avatar-6', '--avatar-ink',
  ];
  for (const n of required) assert.ok(dark.has(n), `falta ${n}`);
});

// ---------- (b) pares de contraste ----------

for (const theme of ['dark', 'light']) {
  test(`(b) pares de contraste no tema ${theme === 'dark' ? 'escuro' : 'claro'}`, () => {
    for (const [fg, bg, min] of PAIRS) {
      const a = resolveToken(fg, theme);
      const b = resolveToken(bg, theme);
      assert.ok(a && b, `${fg} / ${bg} sem valor`);
      if (/rgba?\(/.test(a) || /rgba?\(/.test(b)) continue; // fora da tabela (dependem do fundo)
      assert.match(a, /^#[0-9a-f]{3,6}$/i, `${fg} = ${a}`);
      assert.match(b, /^#[0-9a-f]{3,6}$/i, `${bg} = ${b}`);
      const c = contrast(a, b);
      assert.ok(c >= min, `${fg} (${a}) sobre ${bg} (${b}) = ${c.toFixed(2)}:1 < ${min}:1`);
    }
  });
}

// ---------- (c) valores permitidos ----------

test('(c) todas as cores do trecho de tokens pertencem à paleta permitida', () => {
  const section = stripCssComments(tokenSection().section);
  const bad = [];
  for (const m of section.matchAll(HEX_RE)) if (!ALLOWED_HEX.has(normHex(m[0]))) bad.push(m[0]);
  for (const m of section.matchAll(/rgba?\(([^)]*)\)/gi)) {
    const parts = m[1].split(/[\s,/]+/).filter(Boolean).map(Number);
    if (parts.length === 3) parts.push(1);
    if (!ALLOWED_RGBA.has(parts.join(','))) bad.push(m[0]);
  }
  for (const m of section.matchAll(/\b(?:hsla?|color-mix|lab|lch|oklab|oklch)\(/gi)) bad.push(m[0]);
  assert.deepEqual(bad, [], `cores fora da paleta: ${bad.join(', ')}`);
});

// ---------- (d) varredura de cores literais fora dos tokens ----------

test('(d) nenhuma cor literal fora dos tokens (só as exceções registradas)', () => {
  const problems = [];
  for (const rel of listFiles()) {
    const hits = scanFile(rel);
    if (hits.length) problems.push(`${rel}\n    ${hits.slice(0, 8).join('\n    ')}`);
  }
  assert.deepEqual(problems, [], `cores literais fora dos tokens:\n  ${problems.join('\n  ')}`);
});

test('(d) a varredura reconhece os casos do contrato', () => {
  const css = (s) => findLiterals(s, 'css');
  const js = (s) => findLiterals(s, 'js');
  assert.equal(css('a { color: #fff; }').length, 1);
  assert.equal(css('a { color: #ffc24a80; }').length, 1);
  assert.equal(css('a { background: rgba(0, 0, 0, 0.5); }').length, 1);
  assert.equal(css('a { color: hsl(10 50% 50%); }').length, 1);
  assert.equal(css('a { color: white; }').length, 1);
  assert.equal(css('a { border: 1px solid black; }').length, 1);
  assert.equal(css('a { color: var(--sun, #ffc24a); }').length >= 1, true);
  assert.equal(css('a { color: color-mix(in srgb, var(--sun) 45%, var(--line)); }').length, 0);
  assert.equal(css('a { color: color-mix(in srgb, var(--sun) 45%, white); }').length >= 1, true);
  assert.equal(css('a { white-space: nowrap; color: transparent; fill: currentColor; color: inherit; }').length, 0);
  assert.equal(css('a { color: var(--game-c, var(--muted)); height: var(--size, 40px); }').length, 0);
  assert.equal(js('el.style.background = `hsl(${h} 80% 70%)`;').length, 1);
  assert.equal(js("const c = ['#3b82f6'];").length, 1);
  assert.equal(js("el.style.color = 'white';").length >= 1, true);
  assert.equal(js("document.querySelector('#add-player'); location.hash = '#abc-1';").length, 0);
  assert.equal(js(stripJsComments("fetch('http://x/y'); // #fff num comentário")).length, 0);
  assert.equal(css(stripCssComments('/* #fff */ a { color: var(--text); }')).length, 0);
});

test('(d) <meta name="theme-color"> das páginas igual ao --bg escuro', () => {
  const bg = resolveToken('--bg', 'dark').toLowerCase();
  for (const f of readdirSync(PUBLIC).filter((x) => x.endsWith('.html'))) {
    const m = THEME_COLOR_META.exec(read(`public/${f}`));
    if (!m) continue;
    assert.equal(m[1].toLowerCase(), bg, `public/${f}`);
  }
});

// ---------- (e) cópias JS de --bg ----------

test('(e) THEME_BG e as cores de theme-boot.js iguais ao --bg de cada tema', () => {
  const bgDark = resolveToken('--bg', 'dark').toLowerCase();
  const bgLight = resolveToken('--bg', 'light').toLowerCase();
  assert.equal(THEME_BG.dark.toLowerCase(), bgDark);
  assert.equal(THEME_BG.light.toLowerCase(), bgLight);
  const boot = stripJsComments(read('public/js/theme-boot.js'));
  const colors = new Set([...boot.matchAll(HEX_RE)].map((m) => m[0].toLowerCase()));
  assert.deepEqual([...colors].sort(), [bgDark, bgLight].sort(), 'theme-boot.js só pode ter as duas cores de --bg');
  const themeJs = stripJsComments(read('public/js/theme.js'));
  const colors2 = new Set([...themeJs.matchAll(HEX_RE)].map((m) => m[0].toLowerCase()));
  assert.deepEqual([...colors2].sort(), [bgDark, bgLight].sort(), 'theme.js só pode ter as duas cores de --bg');
});
