// Detecção da plataforma (app Android via Capacitor x navegador comum) e acesso aos plugins nativos.
// Tudo aqui degrada com segurança: fora do app as funções retornam false/null.

/** Endereço da central dentro do app (servidor de assets do Capacitor). */
export const APP_HOME = 'http://localhost/';

function cap() {
  try {
    return typeof window !== 'undefined' ? window.Capacitor : undefined;
  } catch {
    return undefined;
  }
}

/** true quando a página roda dentro do app nativo (WebView do Capacitor). */
export function isNative() {
  try {
    const c = cap();
    return Boolean(c && typeof c.isNativePlatform === 'function' && c.isNativePlatform());
  } catch {
    return false;
  }
}

const plugins = new Map();

/** Proxy do plugin nativo `name` (cacheado: registrar duas vezes gera aviso no Capacitor). */
export function getPlugin(name) {
  if (!isNative()) return null;
  if (plugins.has(name)) return plugins.get(name);
  const c = cap();
  let p = null;
  try {
    if (c.Plugins && c.Plugins[name]) p = c.Plugins[name];
    else if (typeof c.registerPlugin === 'function') p = c.registerPlugin(name);
  } catch {
    p = null;
  }
  plugins.set(name, p);
  return p;
}

/** Plugin `LocalServer` (contrato: specs/002-app-android/contracts/native-bridge.md). */
export function getLocalServer() {
  return getPlugin('LocalServer');
}

/** Plugin `App` (@capacitor/app): botão voltar, ciclo de vida. */
export function getAppPlugin() {
  return getPlugin('App');
}

/**
 * Registra um ouvinte em um plugin. Retorna sempre uma Promise de `{ remove() }`,
 * mesmo quando o plugin não existe ou falha (para simplificar a limpeza).
 */
export async function listen(plugin, event, cb) {
  const noop = { remove() {} };
  if (!plugin || typeof plugin.addListener !== 'function') return noop;
  try {
    const handle = await plugin.addListener(event, cb);
    return {
      remove() {
        try {
          const r = handle && handle.remove && handle.remove();
          if (r && typeof r.catch === 'function') r.catch(() => {});
        } catch {
          /* ignorado */
        }
      },
    };
  } catch {
    return noop;
  }
}

/**
 * Vibração curta nas ações principais (toque de confirmação). No app, a WebView só repassa ao
 * vibrador com a permissão VIBRATE no manifesto; sem suporte (navegador/desktop) nada acontece.
 * Nunca lança.
 * @param {number} [ms]
 */
export function haptic(ms = 15) {
  try {
    const nav = typeof navigator !== 'undefined' ? navigator : undefined;
    if (nav && typeof nav.vibrate === 'function') nav.vibrate(ms);
  } catch {
    /* ignorado */
  }
}

/** Nome salvo do usuário (central e jogador compartilham a chave quando na mesma origem). */
export const NAME_KEY = 'juntaai.name';

export function savedName() {
  try {
    return (localStorage.getItem(NAME_KEY) || '').trim();
  } catch {
    return '';
  }
}

/** Nome da sala criada neste aparelho. */
export function defaultRoomName() {
  const name = savedName();
  return name ? `Sala de ${name}` : 'JuntaAí';
}

/**
 * Nome da sala sem repetir os das salas já encontradas na rede: "Sala de Ana", "Sala de Ana (2)"…
 * A comparação ignora maiúsculas/minúsculas e espaços nas pontas.
 * @param {string} base
 * @param {Iterable<string>} existing
 */
export function uniqueRoomName(base, existing, max = 40) {
  // Mesma normalização do hub (espaços colapsados), para não gerar nomes "diferentes" que viram iguais.
  const norm = (n) => String(n).replace(/\s+/g, ' ').trim().toLowerCase();
  const clean = String(base).replace(/\s+/g, ' ').trim();
  const taken = new Set();
  for (const n of existing) if (n) taken.add(norm(n));
  const fit = (text, suffix = '') => Array.from(text).slice(0, max - Array.from(suffix).length).join('').trim() + suffix;
  const first = fit(clean);
  if (!taken.has(norm(first))) return first;
  for (let i = 2; ; i++) {
    const candidate = fit(clean, ` (${i})`); // o sufixo sempre cabe no limite do nome
    if (!taken.has(norm(candidate))) return candidate;
  }
}
