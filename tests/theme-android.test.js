// Feature 007 (tema claro e escuro), T029: tema no app Android (barras, abertura e ponte de tema).
// Contrato: specs/007-tema-claro-escuro/contracts/native-theme.md e data-model.md ›
// SistemaEscuro e MensagemDeBarras. Testes estáticos: leem os arquivos do projeto Android.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const path = (p) => new URL(`../${p}`, import.meta.url);
const read = (p) => readFileSync(path(p), 'utf8').replace(/\r\n/g, '\n');
const RES = 'android/app/src/main/res';
const JAVA = 'android/app/src/main/java/com/juntaai/app';

/** Cores `<color name="…">#…</color>` de um arquivo de recursos, em maiúsculas. */
function colorsOf(rel) {
  const out = {};
  for (const m of read(rel).matchAll(/<color\s+name="([^"]+)"\s*>\s*([^<\s]+)\s*<\/color>/g)) {
    out[m[1]] = m[2].toUpperCase();
  }
  return out;
}

/** Itens `<item name="…">…</item>` de um `<style name="…">` em styles.xml. */
function styleItems(name) {
  const xml = read(`${RES}/values/styles.xml`).replace(/<!--[\s\S]*?-->/g, '');
  const m = xml.match(new RegExp(`<style\\s+name="${name.replace(/\./g, '\\.')}"([^>]*)>([\\s\\S]*?)</style>`));
  assert.ok(m, `estilo ${name} existe`);
  const items = {};
  for (const it of m[2].matchAll(/<item\s+name="([^"]+)"\s*>\s*([^<]*?)\s*<\/item>/g)) items[it[1]] = it[2];
  return { attrs: m[1], items };
}

/** Código Java sem comentários (para não aceitar uma chamada só mencionada num comentário). */
const javaCode = (rel) => read(rel).replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');

test('juntaai_background: creme no modo claro, marinho no modo noturno', () => {
  assert.ok(existsSync(path(`${RES}/values/colors.xml`)), 'values/colors.xml existe');
  assert.ok(existsSync(path(`${RES}/values-night/colors.xml`)), 'values-night/colors.xml existe');
  assert.equal(colorsOf(`${RES}/values/colors.xml`).juntaai_background, '#F4F1EA');
  assert.equal(colorsOf(`${RES}/values-night/colors.xml`).juntaai_background, '#141B2D');
});

test('ic_launcher_background.xml só com a cor do ícone (marinho, inalterada)', () => {
  const colors = colorsOf(`${RES}/values/ic_launcher_background.xml`);
  assert.deepEqual(colors, { ic_launcher_background: '#141B2D' });
});

test('janela do app (DayNight) usa juntaai_background, sem cores fixas de barra', () => {
  const { attrs, items } = styleItems('AppTheme.NoActionBar');
  assert.match(attrs, /parent="Theme\.AppCompat\.DayNight\.NoActionBar"/);
  assert.equal(items['android:windowBackground'], '@color/juntaai_background');
  for (const fixed of ['android:windowLightStatusBar', 'android:windowLightNavigationBar',
    'android:statusBarColor', 'android:navigationBarColor']) {
    assert.ok(!(fixed in items), `${fixed} não é fixado no tema`);
  }
});

test('abertura (splash) segue o modo do sistema, sem @drawable/splash', () => {
  const { items } = styleItems('AppTheme.NoActionBarLaunch');
  assert.equal(items.windowSplashScreenBackground, '@color/juntaai_background');
  assert.equal(items['android:background'], '@color/juntaai_background');
  assert.doesNotMatch(read(`${RES}/values/styles.xml`), /@drawable\/splash/);
});

test('nenhum estilo fixa windowLightStatusBar, statusBarColor ou navigationBarColor', () => {
  const xml = read(`${RES}/values/styles.xml`).replace(/<!--[\s\S]*?-->/g, '');
  assert.doesNotMatch(xml, /windowLightStatusBar|statusBarColor|navigationBarColor/);
});

test('capacitor.config.json: SystemBars.style = DEFAULT', () => {
  const cap = JSON.parse(read('capacitor.config.json'));
  assert.equal(cap.plugins?.SystemBars?.style, 'DEFAULT');
});

test('MainActivity registra ThemeBridge antes de super.onCreate e usa SystemBarStyle.auto', () => {
  const src = javaCode(`${JAVA}/MainActivity.java`);
  const onCreate = src.slice(src.indexOf('void onCreate('));
  const reg = onCreate.indexOf('registerPlugin(ThemeBridge.class)');
  const local = onCreate.indexOf('registerPlugin(LocalServerPlugin.class)');
  const sup = onCreate.indexOf('super.onCreate(');
  assert.ok(reg >= 0, 'registerPlugin(ThemeBridge.class) em onCreate');
  assert.ok(local >= 0, 'LocalServerPlugin continua registrado');
  assert.ok(reg < sup && local < sup, 'plugins registrados antes de super.onCreate');
  assert.match(onCreate, /EdgeToEdge\.enable\(\s*this\s*,\s*SystemBarStyle\.auto\(\s*Color\.TRANSPARENT\s*,\s*Color\.TRANSPARENT\s*\)\s*,\s*SystemBarStyle\.auto\(\s*Color\.TRANSPARENT\s*,\s*Color\.TRANSPARENT\s*\)\s*\)/);
  assert.doesNotMatch(src, /SystemBarStyle\.(dark|light)\(/, 'sem estilo de barra fixo');
});

test('ThemeBridge: plugin Capacitor com canal JuntaAiTheme, só "light"/"dark", recursos verificados', () => {
  assert.ok(existsSync(path(`${JAVA}/ThemeBridge.java`)), 'ThemeBridge.java existe');
  const src = javaCode(`${JAVA}/ThemeBridge.java`);
  assert.match(src, /@CapacitorPlugin\b/);
  assert.match(src, /class\s+ThemeBridge\s+extends\s+Plugin\b/);
  assert.doesNotMatch(src, /@PluginMethod/, 'sem métodos chamáveis pelo JavaScript');
  // Canal e corpo da mensagem (data-model.md › MensagemDeBarras).
  assert.match(src, /"JuntaAiTheme"/);
  assert.match(src, /addWebMessageListener\(/);
  assert.match(src, /"light"/);
  assert.match(src, /"dark"/);
  assert.match(src, /setAppearanceLightStatusBars\(/);
  assert.match(src, /setAppearanceLightNavigationBars\(/);
  // Dica do modo do sistema (data-model.md › SistemaEscuro) e evento de mudança.
  assert.match(src, /addDocumentStartJavaScript\(/);
  assert.match(src, /window\.__juntaaiSystemDark=/);
  assert.match(src, /juntaai:systemtheme/);
  assert.match(src, /handleOnConfigurationChanged\(/);
  assert.match(src, /R\.color\.juntaai_background/);
  // Regra de origem "*" (sala de outro aparelho) e verificação de suporte de cada recurso.
  assert.match(src, /"\*"/);
  assert.match(src, /WebViewFeature\.isFeatureSupported\(\s*WebViewFeature\.DOCUMENT_START_SCRIPT\s*\)/);
  assert.match(src, /WebViewFeature\.isFeatureSupported\(\s*WebViewFeature\.WEB_MESSAGE_LISTENER\s*\)/);
});

test('ThemeBridge devolve o último tema às barras em toda mudança de configuração (girar a tela)', () => {
  const src = javaCode(`${JAVA}/ThemeBridge.java`);
  const m = src.match(/handleOnConfigurationChanged\s*\([^)]*\)\s*\{([\s\S]*?)\r?\n {4}\}/);
  assert.ok(m, 'corpo de handleOnConfigurationChanged');
  const body = m[1];
  // Sem retorno antecipado quando o modo noturno não muda: o SystemBars reaplica o estilo da abertura.
  assert.doesNotMatch(body, /\breturn\b/, 'sem return antes de reaplicar o tema');
  assert.match(body, /main\.post\(/);
  assert.match(body, /applyBars\(\s*lastTheme\s*\)/);
  assert.match(body, /paintBackground\(\)/);
  // O evento do sistema e o script de início continuam só quando o modo noturno muda.
  const i = body.indexOf('if (nightChanged)');
  assert.ok(i >= 0, 'ramo do modo noturno');
  assert.ok(body.indexOf('juntaai:systemtheme') > i && body.indexOf('installStartScript') > i);
});

test('ThemeBridge ignora mensagens que não sejam exatamente "light" ou "dark"', () => {
  const src = javaCode(`${JAVA}/ThemeBridge.java`);
  // A decisão passa por uma comparação exata com as duas constantes e retorna nos outros casos.
  assert.match(src, /"light"\.equals\(|\.equals\("light"\)/);
  assert.match(src, /"dark"\.equals\(|\.equals\("dark"\)/);
  assert.doesNotMatch(src, /equalsIgnoreCase|startsWith|contains\(/, 'sem comparação frouxa');
});

test('build.gradle declara androidx.webkit pela variável existente', () => {
  const gradle = read('android/app/build.gradle');
  assert.match(gradle, /implementation\s+"androidx\.webkit:webkit:\$androidxWebkitVersion"/);
  assert.match(gradle, /def\s+androidxWebkitVersion\s*=\s*rootProject\.ext\.androidxWebkitVersion/);
  assert.match(read('android/variables.gradle'), /androidxWebkitVersion\s*=/);
});
