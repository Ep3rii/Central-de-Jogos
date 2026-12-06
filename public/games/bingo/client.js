// Bingo — cliente (host e jogador). Contrato: specs/001-central-jogos-bingo/contracts/game-plugin.md
import { h, clear, fill, modal, avatar } from '/js/ui.js';
import { icon, mascot } from '/js/icons.js';
import { enhanceSelect, pickerField } from '/js/picker.js';

const LETTERS = ['B', 'I', 'N', 'G', 'O'];
const CENTER = 12;
const AUTO_CHOICES = [0, 3, 5, 8, 10, 15, 20, 30, 45, 60];

const letterOf = (n) => LETTERS[Math.floor((n - 1) / 15)];

function ball(n, size = '') {
  if (!n) return h(`div.ball.empty${size ? `.${size}` : ''}`, { 'aria-label': 'Nenhum número sorteado' }, h('span.num', null, '?'));
  const l = letterOf(n);
  return h(
    `div.ball.l-${l}${size ? `.${size}` : ''}`,
    { 'aria-label': `${l} ${n}` },
    h('span.inner', null, h('span.letter', null, l), h('span.num', null, String(n)))
  );
}

/** Miniatura 5×5 do padrão de vitória. */
function patternPreview(view) {
  const cells = new Set(view.patternCells || [0, 1, 2, 3, 4]);
  return h(
    'div.pattern-mini',
    { 'aria-hidden': 'true', title: view.patternLabel },
    Array.from({ length: 25 }, (_, i) => h(`span${cells.has(i) ? '.on' : ''}`))
  );
}

/** Cartela somente leitura (vencedores no host). */
function staticCard(numbers, cells) {
  const win = new Set(cells || []);
  return h(
    'div.card.static',
    null,
    LETTERS.map((l) => h(`div.head.l-${l}`, null, l)),
    numbers.map((n, i) =>
      h(`div.cell${win.has(i) ? '.win' : ''}${i === CENTER ? '.free' : ''}`, null, i === CENTER ? '★' : String(n))
    )
  );
}

function confetti() {
  const box = h('div.confetti', { 'aria-hidden': 'true' });
  const colors = ['#3b82f6', '#ef4444', '#a855f7', '#22c55e', '#f97316', '#ffcc33'];
  for (let i = 0; i < 80; i++) {
    box.append(
      h('i', {
        style: {
          left: `${Math.random() * 100}%`,
          background: colors[i % colors.length],
          animationDelay: `${Math.random() * 0.6}s`,
          animationDuration: `${2 + Math.random() * 1.5}s`,
          transform: `rotate(${Math.random() * 360}deg)`,
        },
      })
    );
  }
  document.body.append(box);
  setTimeout(() => box.remove(), 4000);
}

/**
 * Comemoração em tela cheia. `withMascot`: mascote "comemorando" em pé sobre a caixa (vitória do
 * próprio jogador e anúncio do vencedor no host). Fica fora da caixa laranja, que o esconderia.
 */
function celebrate(title, subtitle, withMascot = false) {
  confetti();
  const box = h('div.box', null, h('div.title', null, title), subtitle ? h('div.sub', null, subtitle) : null, h('div.muted.small', null, 'Toque para fechar'));
  const el = h(
    'div.bingo-celebrate',
    { role: 'alert', onclick: () => el.remove() },
    withMascot ? h('div.bingo-celebrate-stack', null, mascot('mascot', 'comemorando'), box) : box
  );
  document.body.append(el);
  setTimeout(() => el.remove(), 6000);
  return el;
}

/** Seletor de padrão com a explicação da opção escolhida abaixo (rótulos curtos cabem em 320 px). */
function patternField(sel, patterns) {
  return pickerField('Padrão de vitória', sel, patterns);
}

export function mount(root, api) {
  return api.role === 'host' ? mountHost(root, api) : mountPlayer(root, api);
}

// =====================================================================
// HOST
// =====================================================================

function mountHost(root, api) {
  let view = null;
  let lastCurrent;

  const stage = h('div.ball-stage', { 'aria-live': 'polite' });
  const recent = h('div.recent');
  const counter = h('p.counter');
  const drawBtn = h('button.primary.block.big', { type: 'button' }, icon('ball'), 'Sortear número');
  const autoSel = h(
    'select',
    { 'aria-label': 'Sorteio automático' },
    AUTO_CHOICES.map((s) => h('option', { value: s }, s ? `A cada ${s} s` : 'Desligado'))
  );
  // Seletor da marca no lugar da lista nativa; o <select> oculto segue como fonte da verdade.
  const autoPicker = enhanceSelect(autoSel, { label: 'Sorteio automático' });
  const newRoundBtn = h('button', { type: 'button' }, icon('refresh'), 'Nova rodada');
  const patternInfo = h('div.pattern-info');

  const winnersPanel = h('section.panel.winners', { hidden: true });
  const board = h('div.board');
  const boardCells = new Map();
  LETTERS.forEach((l, r) => {
    board.append(h(`div.board-letter.l-${l}`, null, l));
    for (let c = 1; c <= 15; c++) {
      const n = r * 15 + c;
      const cell = h('div.board-cell', null, String(n));
      boardCells.set(n, cell);
      board.append(cell);
    }
  });
  const playersList = h('ul.players.ranking');
  const logList = h('ol.log');

  root.append(
    h(
      'div.grid-2.bingo-host',
      null,
      h(
        'div.stack',
        null,
        h(
          'section.panel.draw-panel',
          null,
          stage,
          recent,
          counter,
          drawBtn,
          h('label.field', { style: { marginTop: '12px' } }, h('span', null, icon('clock'), 'Sorteio automático'), autoPicker.el),
          h('div.row', { style: { marginTop: '12px' } }, patternInfo, h('div', { style: { marginLeft: 'auto' } }, newRoundBtn))
        ),
        winnersPanel
      ),
      h(
        'div.stack',
        null,
        h('section.panel', null, h('h2', null, icon('grid'), 'Números sorteados'), board),
        h('section.panel', null, h('h2', null, icon('flag'), 'Quem está perto'), playersList),
        h('section.panel', null, h('details', null, h('summary', null, h('strong', null, 'Registro da rodada')), logList))
      )
    )
  );

  async function send(type, payload, btn) {
    if (btn) btn.disabled = true;
    try {
      return await api.send(type, payload);
    } catch (err) {
      api.toast(err.message, 'error');
      return null;
    } finally {
      if (btn) btn.disabled = false;
      if (view) update(view);
    }
  }

  drawBtn.addEventListener('click', () => send('draw', {}, drawBtn));
  /** Mostra no seletor o intervalo que vale no servidor. */
  function syncAuto(v) {
    if (!AUTO_CHOICES.includes(v.autoDrawSec) && !autoSel.querySelector(`option[value="${v.autoDrawSec}"]`)) {
      autoSel.append(h('option', { value: v.autoDrawSec }, `A cada ${v.autoDrawSec} s`));
    }
    autoSel.value = String(v.autoDrawSec);
  }
  autoSel.addEventListener('change', async () => {
    const ok = await send('setAuto', { seconds: Number(autoSel.value) });
    // Falhou: volta ao valor do servidor mesmo com o foco ainda no seletor.
    if (ok === null && view) syncAuto(view);
  });
  newRoundBtn.addEventListener('click', () => {
    const submitBtn = h('button.primary.block.big', { type: 'submit' }, 'Começar nova rodada');
    const sel = h('select', { name: 'pattern' }, view.patterns.map((p) => h('option', { value: p.value, selected: p.value === view.pattern }, p.label)));
    const form = h(
      'form.stack',
      null,
      h('p.muted', null, 'Todos recebem novas cartelas e o sorteio recomeça.'),
      patternField(sel, view.patterns),
      submitBtn
    );
    const close = modal('Nova rodada', form);
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (submitBtn.disabled) return;
      const ok = await send('newRound', { pattern: sel.value }, submitBtn);
      if (ok) close();
    });
  });

  function update(v) {
    view = v;
    // Bola atual
    if (v.current !== lastCurrent) {
      lastCurrent = v.current;
      const b = ball(v.current, 'xl');
      if (v.current) b.classList.add('pop');
      fill(stage, b);
    }
    fill(recent, 
      v.drawn
        .slice(-6, -1)
        .reverse()
        .map((n) => ball(n, 'sm'))
    );
    counter.textContent = `${v.drawn.length} de ${v.total} números · Rodada ${v.round}`;

    const finished = v.phase === 'finished';
    const exhausted = v.drawn.length >= v.total;
    drawBtn.disabled = finished || exhausted;
    fill(drawBtn, icon(finished ? 'trophy' : 'ball'), finished ? 'Rodada encerrada' : exhausted ? 'Todos os números sorteados' : 'Sortear número');
    syncAuto(v); // o seletor da marca mostra o valor do servidor mesmo com a lista aberta
    autoSel.disabled = finished || exhausted;
    fill(patternInfo, patternPreview(v), h('div', null, h('div.muted.small', null, 'Padrão'), h('strong', null, v.patternLabel)));

    // Tabuleiro
    const drawn = new Set(v.drawn);
    for (const [n, cell] of boardCells) {
      cell.classList.toggle('on', drawn.has(n));
      cell.classList.toggle('last', n === v.current);
    }

    // Vencedores
    winnersPanel.hidden = !v.winners.length;
    if (v.winners.length) {
      fill(winnersPanel, 
        h('h2', null, icon('trophy'), 'BINGO!'),
        v.winners.map((w) =>
          h('div.winner', null, h('div.winner-name', null, avatar(w.name), w.name), w.numbers ? staticCard(w.numbers, w.cells) : null)
        ),
        h('p.muted.small', null, 'Toque em "Nova rodada" para jogar de novo.')
      );
    }

    // Ranking
    clear(playersList);
    if (!v.players.length) playersList.append(h('li.empty', null, 'Nenhum jogador na sala.'));
    for (const p of v.players) {
      const badge =
        p.missing === null
          ? h('span.badge', null, 'sem cartela')
          : p.missing === 0
            ? h('span.badge.hot', null, 'BINGO!')
            : p.missing === 1
              ? h('span.badge.warm', null, 'falta 1 🔥')
              : h('span.badge', null, `faltam ${p.missing}`);
      playersList.append(
        h(
          'li',
          { style: { opacity: p.connected ? 1 : 0.6 } },
          avatar(p.name),
          h('span.name', null, p.name, p.connected ? null : h('span.muted.small', null, ' · desconectado')),
          h('span', { class: `dot${p.connected ? ' on' : ''}` }),
          badge
        )
      );
    }

    fill(logList, v.log.map((e) => h('li', null, h('time', null, new Date(e.at).toLocaleTimeString('pt-BR')), ' ', e.text)));
  }

  return {
    update,
    onEvent(ev) {
      if (ev.kind === 'draw') {
        api.speak(`${ev.label.replace(' ', ', ')}`);
      } else if (ev.kind === 'winner') {
        api.speak(`Bingo! ${ev.name} venceu!`);
        celebrate('BINGO!', `${ev.name} venceu! 🎉`, true);
      } else if (ev.kind === 'badClaim') {
        api.toast(`${ev.name} pediu BINGO, mas a cartela não está completa.`, 'error');
      }
    },
    unmount() {
      autoPicker.destroy();
      document.querySelectorAll('.bingo-celebrate, .confetti').forEach((el) => el.remove());
    },
  };
}

// =====================================================================
// JOGADOR
// =====================================================================

function mountPlayer(root, api) {
  let view = null;
  let lastCurrent;
  let cardsKey = '';
  let cardEls = []; // [{ cells: HTMLElement[], missing: HTMLElement }]
  let claimLock = false;

  const stage = h('div.ball-stage.compact', { 'aria-live': 'polite' });
  const info = h('div.status-info');
  const recent = h('div.recent');
  const banner = h('div.winner-banner', { hidden: true });
  const cardsBox = h('div.cards');
  const miniBoard = h('div.board.mini');
  const miniCells = new Map();
  LETTERS.forEach((l, r) => {
    miniBoard.append(h(`div.board-letter.l-${l}`, null, l));
    for (let c = 1; c <= 15; c++) {
      const n = r * 15 + c;
      const cell = h('div.board-cell', null, String(n));
      miniCells.set(n, cell);
      miniBoard.append(cell);
    }
  });
  const claimBtn = h('button.bingo-btn', { type: 'button' }, 'BINGO!');

  root.append(
    h(
      'div.bingo-player',
      null,
      h('section.panel.status-bar', null, stage, h('div.status-text', null, info, recent)),
      banner,
      cardsBox,
      h('details.panel.all-drawn', null, h('summary', null, 'Ver todos os números sorteados'), miniBoard),
      h('div.claim-bar', null, claimBtn)
    )
  );

  claimBtn.addEventListener('click', async () => {
    if (claimLock) return;
    claimLock = true;
    claimBtn.disabled = true;
    try {
      await api.send('claim', {});
    } catch (err) {
      api.vibrate([80, 60, 80]);
      api.toast(err.message, 'error');
    } finally {
      setTimeout(() => {
        claimLock = false;
        if (view) update(view);
      }, 3000);
    }
  });

  function buildCards(v) {
    clear(cardsBox);
    cardEls = v.cards.map((card, ci) => {
      const missing = h('div.card-missing');
      const cells = card.numbers.map((n, i) => {
        if (i === CENTER) return h('div.cell.free.marked', { 'aria-label': 'Casa livre' }, '★');
        const cell = h('button.cell', { type: 'button', 'aria-pressed': 'false' }, String(n));
        cell.addEventListener('click', () => toggle(ci, i, cell));
        return cell;
      });
      const el = h(
        'div.card-wrap',
        null,
        v.cards.length > 1 ? h('div.card-title.muted.small', null, `Cartela ${ci + 1}`) : null,
        h('div.card', null, LETTERS.map((l) => h(`div.head.l-${l}`, null, l)), cells),
        missing
      );
      cardsBox.append(el);
      return { cells, missing };
    });
  }

  async function toggle(ci, i, cell) {
    if (view.autoMark) return;
    const wasMarked = cell.classList.contains('marked');
    cell.classList.toggle('marked', !wasMarked); // otimista
    cell.setAttribute('aria-pressed', String(!wasMarked));
    try {
      await api.send('mark', { card: ci, cell: i });
    } catch (err) {
      cell.classList.toggle('marked', wasMarked);
      cell.setAttribute('aria-pressed', String(wasMarked));
      api.vibrate(60);
      api.toast(err.message, 'error');
    }
  }

  function update(v) {
    view = v;
    if (v.current !== lastCurrent) {
      lastCurrent = v.current;
      const b = ball(v.current, 'lg');
      if (v.current) b.classList.add('pop');
      fill(stage, b);
    }
    fill(info, 
      h('div', null, h('strong', null, v.patternLabel)),
      h('div.muted.small', null, `${v.drawn.length}/${v.total} sorteados · Rodada ${v.round}`)
    );
    fill(recent, 
      v.drawn
        .slice(-6, -1)
        .reverse()
        .map((n) => ball(n, 'xs'))
    );

    const key = `${v.round}|${v.cards.map((c) => c.numbers.join(',')).join('|')}`;
    if (key !== cardsKey) {
      cardsKey = key;
      buildCards(v);
    }
    const drawn = new Set(v.drawn);
    v.cards.forEach((card, ci) => {
      const els = cardEls[ci];
      if (!els) return;
      const marks = new Set(card.marks);
      const win = new Set(card.winningCells || []);
      card.numbers.forEach((n, i) => {
        if (i === CENTER) return;
        const cell = els.cells[i];
        const marked = marks.has(i);
        cell.classList.toggle('marked', marked);
        cell.setAttribute('aria-pressed', String(marked));
        cell.classList.toggle('win', win.has(i));
        cell.classList.toggle('just', n === v.current && v.autoMark);
        cell.disabled = v.autoMark;
        cell.classList.toggle('drawn-hint', v.autoMark && drawn.has(n));
      });
      els.cells[CENTER].classList.toggle('win', win.has(CENTER));
      els.missing.textContent = v.autoMark
        ? card.missing === 0
          ? '✅ Completa! Peça BINGO!'
          : card.missing === 1
            ? '🔥 Falta 1!'
            : `Faltam ${card.missing}`
        : '';
    });
    if (!v.cards.length) cardsBox.replaceChildren(h('p.empty', null, 'Aguardando cartelas…'));

    for (const [n, cell] of miniCells) cell.classList.toggle('on', drawn.has(n));

    const finished = v.phase === 'finished';
    banner.hidden = !finished;
    if (finished) {
      const iWon = v.winners.some((w) => w.isYou);
      fill(banner, 
        h('div.title', null, iWon ? '🏆 Você fez BINGO!' : `🏆 BINGO de ${v.winners.map((w) => w.name).join(', ')}`),
        h('div.muted.small', null, 'Aguarde o host iniciar a próxima rodada.')
      );
    }
    const ready = v.autoMark && v.cards.some((c) => c.missing === 0);
    claimBtn.disabled = claimLock || finished || !v.cards.length;
    claimBtn.classList.toggle('ready', ready && !finished);
  }

  return {
    update,
    onEvent(ev) {
      if (ev.kind === 'draw') {
        api.vibrate(40);
      } else if (ev.kind === 'winner') {
        const me = api.me;
        if (me && ev.playerId === me.id) {
          api.vibrate([100, 50, 100, 50, 300]);
          // No painel do host a tela do host já comemora; aqui só um aviso.
          if (api.embedded) api.toast('🏆 Você fez BINGO!', 'success');
          else celebrate('BINGO!', 'Você venceu! 🎉', true);
        } else if (!api.embedded) {
          celebrate('BINGO!', `${ev.name} venceu!`);
        }
      } else if (ev.kind === 'round') {
        api.toast('Nova rodada! Suas cartelas foram renovadas.', 'success');
        api.vibrate(120);
      }
    },
    unmount() {
      document.querySelectorAll('.bingo-celebrate, .confetti').forEach((el) => el.remove());
    },
  };
}
