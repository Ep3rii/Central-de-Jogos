// Utilitários de interface compartilhados (sem dependências externas).
import { icon } from './icons.js';

/**
 * Cria elementos DOM com segurança (texto sempre via textContent).
 *   h('button.primary', { onclick }, 'Texto')
 */
export function h(tag, props, ...children) {
  const [name, ...classes] = tag.split('.');
  const el = document.createElement(name || 'div');
  if (classes.length) el.className = classes.join(' ');
  if (props) {
    for (const [k, v] of Object.entries(props)) {
      if (v === undefined || v === null || v === false) continue;
      if (k === 'class') el.className = [el.className, v].filter(Boolean).join(' ');
      else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
      else if (k === 'dataset') Object.assign(el.dataset, v);
      else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
      else if (v === true) el.setAttribute(k, '');
      else if (k in el && typeof v !== 'string') el[k] = v;
      else el.setAttribute(k, String(v));
    }
  }
  append(el, children);
  return el;
}

function append(el, children) {
  for (const c of children) {
    if (c === null || c === undefined || c === false) continue;
    if (Array.isArray(c)) append(el, c);
    else el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
}

export function clear(el) {
  while (el.firstChild) el.removeChild(el.firstChild);
  return el;
}

/** Acrescenta filhos aceitando arrays aninhados e ignorando null/false (ao contrário de Element.append). */
export function add(el, ...children) {
  append(el, children);
  return el;
}

/** Substitui todo o conteúdo de `el` pelos filhos informados. */
export function fill(el, ...children) {
  return add(clear(el), ...children);
}

export function $(sel, root = document) {
  return root.querySelector(sel);
}

/**
 * Avatar redondo com a inicial e uma cor estável derivada do nome: o hash escolhe uma das 6 classes
 * `.av0` … `.av5` (tokens `--avatar-1` … `--avatar-6`, contracts/theme-tokens.md da 007).
 */
export function avatar(name) {
  let hash = 0;
  for (const ch of String(name)) hash = (hash * 31 + ch.codePointAt(0)) >>> 0;
  const initial = Array.from(String(name).trim())[0] || '?';
  return h(`span.avatar.av${hash % 6}`, { 'aria-hidden': 'true' }, initial.toUpperCase());
}

/** Logotipo (SVG em /icons/icon.svg). */
export function logo(cls = 'logo') {
  return h(`img.${cls}`, { src: '/icons/icon.svg', alt: '', width: 28, height: 28 });
}

// ---------- avisos (toasts) ----------

let toastBox = null;
export function toast(message, level = 'info', ms = 3200) {
  if (!toastBox) {
    toastBox = h('div.toasts', { role: 'status', 'aria-live': 'polite' });
    document.body.append(toastBox);
  }
  const t = h(`div.toast.${level}`, null, message);
  toastBox.append(t);
  setTimeout(() => {
    t.classList.add('out');
    setTimeout(() => t.remove(), 300);
  }, ms);
}

// ---------- recursos do aparelho ----------

export function vibrate(pattern) {
  try {
    if (navigator.vibrate) navigator.vibrate(pattern);
  } catch {
    /* ignorado */
  }
}

const VOICE_KEY = 'juntaai.voice';
export function voiceEnabled() {
  return localStorage.getItem(VOICE_KEY) !== 'off' && 'speechSynthesis' in window;
}
export function setVoiceEnabled(on) {
  localStorage.setItem(VOICE_KEY, on ? 'on' : 'off');
  if (!on && 'speechSynthesis' in window) speechSynthesis.cancel();
}
export function speak(text) {
  if (!voiceEnabled()) return;
  try {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'pt-BR';
    u.rate = 0.95;
    const voice = speechSynthesis.getVoices().find((v) => /^pt(-|_)BR/i.test(v.lang));
    if (voice) u.voice = voice;
    speechSynthesis.speak(u);
  } catch {
    /* ignorado */
  }
}

/** Mantém a tela acesa (somente em contexto seguro, ex.: localhost). Pode ser chamada várias vezes. */
let wakeLock = null;
let wakeListening = false;
async function requestWakeLock() {
  try {
    wakeLock = await navigator.wakeLock.request('screen');
  } catch {
    /* ignorado */
  }
}
export async function keepAwake() {
  if (!('wakeLock' in navigator)) return;
  if (!wakeListening) {
    // Um único ouvinte, mesmo que o painel chame keepAwake() a cada reconexão.
    wakeListening = true;
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && (!wakeLock || wakeLock.released)) requestWakeLock();
    });
  }
  if (!wakeLock || wakeLock.released) await requestWakeLock();
}

/** Status de conexão no cabeçalho. */
export function setStatus(state) {
  const el = document.getElementById('status');
  if (!el) return;
  el.dataset.state = state;
  el.title = state === 'online' ? 'Conectado' : 'Reconectando…';
  el.setAttribute('aria-label', el.title);
}

/** Modais abertos, do mais antigo ao mais recente (Esc fecha só o do topo). */
const modalStack = [];

/** Diálogo modal simples. Retorna função para fechar. */
/** Texto de um título que pode misturar ícones e texto (para aria-label). */
function textOf(title) {
  return (Array.isArray(title) ? title : [title]).filter((t) => typeof t === 'string').join(' ').trim();
}

export function modal(title, content, { onClose } = {}) {
  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    overlay.remove();
    const i = modalStack.indexOf(close);
    if (i >= 0) modalStack.splice(i, 1);
    document.removeEventListener('keydown', onKey);
    if (onClose) onClose();
  };
  const onKey = (e) => {
    if (e.key !== 'Escape' || modalStack[modalStack.length - 1] !== close) return;
    // Impede que o mesmo Esc chegue ao modal de baixo depois que este sair da pilha.
    e.stopImmediatePropagation();
    close();
  };
  const overlay = h(
    'div.modal-overlay',
    { onclick: (e) => e.target === overlay && close() },
    h(
      'div.modal',
      { role: 'dialog', 'aria-modal': 'true', 'aria-label': textOf(title) },
      h('div.modal-head', null, h('h2', null, title), h('button.icon-btn', { onclick: close, 'aria-label': 'Fechar' }, icon('close'))),
      content
    )
  );
  modalStack.push(close);
  document.addEventListener('keydown', onKey);
  document.body.append(overlay);
  return close;
}

/**
 * Confirmação da marca no lugar do confirm() nativo (no Android, um diálogo branco do sistema).
 *   if (!(await confirmDialog('Fechar a sala?', 'Os jogadores serão desconectados.', { confirmLabel: 'Fechar sala', danger: true }))) return;
 * Resolve true só no botão de confirmar; Esc, voltar do Android, tocar fora, o X e "Cancelar" resolvem false.
 * A promessa traz `dismiss()` para fechar por código (equivale a cancelar).
 */
export function confirmDialog(title, body = '', { confirmLabel = 'Confirmar', cancelLabel = 'Cancelar', danger = false } = {}) {
  let close = () => {};
  const promise = new Promise((resolve) => {
    let result = false;
    const yes = h(danger ? 'button.danger' : 'button.primary', { type: 'button', onclick: () => ((result = true), close()) }, confirmLabel);
    const no = h('button', { type: 'button', onclick: () => close() }, cancelLabel);
    close = modal(title, h('div.confirm', null, body ? h('p.confirm-body', null, body) : null, h('div.confirm-actions', null, no, yes)), {
      onClose: () => resolve(result),
    });
    // Foco no "Cancelar": Enter por engano não executa a ação destrutiva.
    no.focus({ preventScroll: true });
  });
  promise.dismiss = () => close();
  return promise;
}
