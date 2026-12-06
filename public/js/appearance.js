// Botão e janela "Aparência" (feature 007; a 008 acrescenta a seção `movimento`).
// Contrato: specs/007-tema-claro-escuro/contracts/appearance-ui.md › Controle "Aparência" e
// data-model.md › SecaoDeAparencia. Um só botão por tela; a janela usa `modal()` de ui.js (pilha,
// Esc, voltar do Android e toque fora). Trocar o tema não recarrega nada (FR-006).
import { h, modal } from './ui.js';
import { icon } from './icons.js';
import { initTheme, getPreference, setPreference, getSystemTheme, onThemeChange, onSystemThemeChange } from './theme.js';

/** Seções registradas (`id` → `{ id, order, render }`); registrar de novo o mesmo `id` substitui. */
const sections = new Map();

/**
 * Registra uma seção da janela. `render()` monta o conteúdo a cada abertura e pode devolver
 * `{ el, cleanup }` em vez de um nó, para soltar ouvintes quando a janela fechar.
 * A seção `tema` (ordem 10) é a primeira; as demais vão, em ordem, para `div.appearance-extra`.
 * @param {{ id: string, order: number, render: () => Node | { el: Node, cleanup?: () => void } }} section
 */
export function registerAppearanceSection({ id, order, render } = {}) {
  if (typeof id !== 'string' || !id || typeof render !== 'function') return;
  sections.set(id, { id, order: Number.isFinite(order) ? order : 100, render });
}

const OPTIONS = [
  { pref: 'auto', label: 'Automático' },
  { pref: 'light', label: 'Claro' },
  { pref: 'dark', label: 'Escuro' },
];

const themeName = (t) => (t === 'dark' ? 'escuro' : 'claro');
const autoNote = () => `Segue o aparelho · agora: ${themeName(getSystemTheme())}`;

/** Seção `tema`: radiogroup Automático / Claro / Escuro. */
function renderThemeSection() {
  const note = h('span.theme-option-note', null, autoNote());
  const buttons = OPTIONS.map(({ pref, label }) =>
    h(
      'button.theme-option',
      { type: 'button', role: 'radio', 'data-pref': pref, 'aria-checked': 'false', tabindex: '-1' },
      h('span.theme-option-text', null, h('span.theme-option-label', null, label), pref === 'auto' ? note : null),
      icon('check', 'theme-option-check')
    )
  );

  const sync = () => {
    const current = getPreference();
    for (const b of buttons) {
      const on = b.dataset.pref === current;
      b.setAttribute('aria-checked', String(on));
      b.tabIndex = on ? 0 : -1;
    }
    note.textContent = autoNote();
  };

  const choose = (b, focus = false) => {
    setPreference(b.dataset.pref);
    sync();
    if (focus) b.focus({ preventScroll: true });
  };

  for (const b of buttons) b.addEventListener('click', () => choose(b));

  const group = h(
    'div.theme-options',
    {
      role: 'radiogroup',
      'aria-label': 'Tema',
      onkeydown: (e) => {
        const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
        if (!step) return;
        e.preventDefault();
        const i = buttons.indexOf(document.activeElement);
        const from = i >= 0 ? i : buttons.findIndex((b) => b.getAttribute('aria-checked') === 'true');
        choose(buttons[(from + step + buttons.length) % buttons.length], true);
      },
    },
    buttons
  );
  sync();

  const offTheme = onThemeChange(sync);
  const offSystem = onSystemThemeChange(sync);
  return {
    el: h('section.appearance-section', { 'data-section': 'tema' }, h('h3.appearance-heading', null, 'Tema'), group),
    cleanup: () => {
      offTheme();
      offSystem();
    },
  };
}

registerAppearanceSection({ id: 'tema', order: 10, render: renderThemeSection });

/** Monta uma seção; aceita um nó ou `{ el, cleanup }`. */
function mount(section, cleanups) {
  try {
    const out = section.render();
    if (out && typeof out === 'object' && !(out instanceof Node) && out.el) {
      if (typeof out.cleanup === 'function') cleanups.push(out.cleanup);
      return out.el;
    }
    return out instanceof Node ? out : null;
  } catch {
    return null; // uma seção com erro não impede as outras
  }
}

/** Abre a janela "Aparência"; devolve a função para fechar. */
export function openAppearance() {
  initTheme();
  const ordered = [...sections.values()].sort((a, b) => a.order - b.order);
  const cleanups = [];
  const main = sections.get('tema');
  const content = h(
    'div.appearance',
    null,
    main ? mount(main, cleanups) : null,
    h(
      'div.appearance-extra',
      null,
      ordered.filter((s) => s.id !== 'tema').map((s) => mount(s, cleanups))
    )
  );
  const close = modal('Aparência', content, {
    onClose: () => {
      for (const off of cleanups.splice(0)) {
        try {
          off();
        } catch {
          /* ignorado */
        }
      }
      const btn = document.getElementById('appearance');
      if (btn && btn.isConnected) btn.focus({ preventScroll: true });
    },
  });
  const checked = content.querySelector('.theme-option[aria-checked="true"]');
  if (checked) checked.focus({ preventScroll: true });
  return close;
}

/** Botão `#appearance` (um por tela): ícone `theme`, abre a janela. */
export function appearanceButton() {
  const existing = document.getElementById('appearance');
  if (existing) return existing;
  return h(
    'button.icon-btn',
    {
      type: 'button',
      id: 'appearance',
      'aria-label': 'Aparência',
      title: 'Aparência',
      'aria-haspopup': 'dialog',
      onclick: () => openAppearance(),
    },
    icon('theme')
  );
}
