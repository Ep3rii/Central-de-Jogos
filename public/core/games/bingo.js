import { GameError } from '../errors.js';

const LETTERS = ['B', 'I', 'N', 'G', 'O'];
const TOTAL = 75;
const CENTER = 12;
const CLAIM_COOLDOWN_MS = 3000;
const MAX_LOG = 30;

/** Conjuntos de células (índices 0–24, linha*5+coluna) que completam cada padrão. */
const PATTERNS = (() => {
  const rows = [0, 1, 2, 3, 4].map((r) => [0, 1, 2, 3, 4].map((c) => r * 5 + c));
  const cols = [0, 1, 2, 3, 4].map((c) => [0, 1, 2, 3, 4].map((r) => r * 5 + c));
  const diag1 = [0, 6, 12, 18, 24];
  const diag2 = [4, 8, 12, 16, 20];
  const all = Array.from({ length: 25 }, (_, i) => i);
  const border = all.filter((i) => i < 5 || i >= 20 || i % 5 === 0 || i % 5 === 4);
  return {
    linha: { label: 'Linha (horizontal, vertical ou diagonal)', short: 'Linha', desc: 'Uma linha completa: horizontal, vertical ou diagonal.', sets: [...rows, ...cols, diag1, diag2] },
    cantos: { label: 'Quatro cantos', short: 'Quatro cantos', desc: 'As quatro casas dos cantos da cartela.', sets: [[0, 4, 20, 24]] },
    x: { label: 'Letra X (duas diagonais)', short: 'Letra X', desc: 'As duas diagonais, formando um X.', sets: [[...new Set([...diag1, ...diag2])]] },
    moldura: { label: 'Moldura (bordas)', short: 'Moldura', desc: 'Todas as casas da borda da cartela.', sets: [border] },
    cheia: { label: 'Cartela cheia', short: 'Cartela cheia', desc: 'Todas as 25 casas da cartela.', sets: [all] },
  };
})();

function letterOf(n) {
  return LETTERS[Math.floor((n - 1) / 15)];
}

function labelOf(n) {
  return `${letterOf(n)} ${n}`;
}

/** Gera uma cartela 5×5 (linha a linha). Coluna c usa 15c+1..15c+15; centro livre (0). */
function generateCard(random) {
  const columns = [];
  for (let c = 0; c < 5; c++) {
    const pool = Array.from({ length: 15 }, (_, i) => c * 15 + i + 1);
    const picked = [];
    for (let k = 0; k < 5; k++) {
      const idx = Math.floor(random() * pool.length);
      picked.push(pool.splice(idx, 1)[0]);
    }
    columns.push(picked);
  }
  const numbers = new Array(25);
  for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) numbers[r * 5 + c] = columns[c][r];
  numbers[CENTER] = 0;
  return numbers;
}

/** Quantos números ainda faltam para a cartela completar o padrão. 0 = BINGO. */
function missingFor(numbers, patternKey, drawnSet) {
  const pattern = PATTERNS[patternKey];
  let best = Infinity;
  for (const set of pattern.sets) {
    let miss = 0;
    for (const i of set) {
      const n = numbers[i];
      if (n !== 0 && !drawnSet.has(n)) miss++;
    }
    if (miss < best) best = miss;
  }
  return best;
}

/** Células que formam o padrão completo (para destacar a vitória), ou null. */
function winningCells(numbers, patternKey, drawnSet) {
  for (const set of PATTERNS[patternKey].sets) {
    if (set.every((i) => numbers[i] === 0 || drawnSet.has(numbers[i]))) return set.slice();
  }
  return null;
}

export const meta = {
  id: 'bingo',
  name: 'Bingo',
  icon: '🎱',
  description: 'Bingo de 75 bolas. O host sorteia, os jogadores marcam as cartelas no celular e o host confere o BINGO!',
  minPlayers: 1,
  maxPlayers: 200,
  playersLabel: 'Para quantos quiserem',
  shortDescription: '75 bolas: o host sorteia e cada um marca a cartela no celular.',
  color: 'sun',
  options: [
    {
      key: 'pattern',
      label: 'Padrão de vitória',
      type: 'select',
      default: 'linha',
      // Rótulo curto no seletor (cabe em telas de 320 px); a explicação aparece abaixo dele.
      choices: Object.entries(PATTERNS).map(([value, p]) => ({ value, label: p.short, description: p.desc })),
    },
    { key: 'cards', label: 'Cartelas por jogador', type: 'number', default: 1, min: 1, max: 4 },
    { key: 'autoMark', label: 'Marcar números automaticamente', type: 'boolean', default: false },
  ],
};

export function create(ctx, options) {
  const settings = {
    pattern: PATTERNS[options.pattern] ? options.pattern : 'linha',
    cards: Math.min(4, Math.max(1, Math.round(Number(options.cards) || 1))),
    autoMark: Boolean(options.autoMark),
  };

  const state = {
    round: 0,
    phase: 'playing', // 'playing' | 'finished'
    drawn: [],
    drawnSet: new Set(),
    /** @type {Map<string, {numbers:number[], marks:Set<number>}[]>} id público -> cartelas */
    cards: new Map(),
    signatures: new Set(),
    winners: [], // {playerId, name, card, cells}
    autoDrawSec: 0,
    autoTimer: null,
    lastClaim: new Map(),
    log: [],
  };

  function addLog(text) {
    state.log.push({ at: Date.now(), text });
    if (state.log.length > MAX_LOG) state.log.splice(0, state.log.length - MAX_LOG);
  }

  function uniqueCard() {
    for (let attempt = 0; attempt < 50; attempt++) {
      const numbers = generateCard(ctx.random);
      const sig = numbers.join(',');
      if (!state.signatures.has(sig)) {
        state.signatures.add(sig);
        return { numbers, marks: new Set() };
      }
    }
    // Praticamente impossível (≈ 10^26 combinações); aceita repetida.
    return { numbers: generateCard(ctx.random), marks: new Set() };
  }

  function dealTo(playerId) {
    const list = [];
    for (let i = 0; i < settings.cards; i++) list.push(uniqueCard());
    state.cards.set(playerId, list);
  }

  function stopAuto() {
    if (state.autoTimer) ctx.clearTimeout(state.autoTimer);
    state.autoTimer = null;
    state.autoDrawSec = 0;
  }

  function scheduleAuto() {
    if (state.autoTimer) ctx.clearTimeout(state.autoTimer);
    state.autoTimer = null;
    if (!state.autoDrawSec || state.phase !== 'playing') return;
    state.autoTimer = ctx.setTimeout(() => {
      state.autoTimer = null;
      if (state.phase !== 'playing' || state.drawn.length >= TOTAL) {
        stopAuto();
        ctx.update();
        return;
      }
      draw();
      scheduleAuto();
      ctx.update();
    }, state.autoDrawSec * 1000);
  }

  function newRound(pattern) {
    if (pattern !== undefined) {
      if (!PATTERNS[pattern]) throw new GameError('Padrão inválido.');
      settings.pattern = pattern;
    }
    stopAuto();
    state.round += 1;
    state.phase = 'playing';
    state.drawn = [];
    state.drawnSet = new Set();
    state.cards = new Map();
    state.signatures = new Set();
    state.winners = [];
    state.lastClaim = new Map();
    for (const p of ctx.players()) dealTo(p.id);
    addLog(`Rodada ${state.round} iniciada — ${PATTERNS[settings.pattern].short}.`);
    ctx.emit({ kind: 'round', round: state.round, pattern: settings.pattern });
  }

  function draw() {
    if (state.phase !== 'playing') throw new GameError('Rodada encerrada. Inicie uma nova rodada.', 409);
    if (state.drawn.length >= TOTAL) throw new GameError('Todos os 75 números já foram sorteados.', 409);
    const remaining = [];
    for (let n = 1; n <= TOTAL; n++) if (!state.drawnSet.has(n)) remaining.push(n);
    const number = remaining[Math.floor(ctx.random() * remaining.length)];
    state.drawn.push(number);
    state.drawnSet.add(number);
    if (settings.autoMark) {
      for (const list of state.cards.values()) {
        for (const card of list) {
          const idx = card.numbers.indexOf(number);
          if (idx >= 0) card.marks.add(idx);
        }
      }
    }
    ctx.emit({ kind: 'draw', number, label: labelOf(number), count: state.drawn.length });
    if (state.drawn.length >= TOTAL && state.autoDrawSec) stopAuto();
    return number;
  }

  function claim(actor, cardIndex) {
    const list = state.cards.get(actor.id);
    if (!list) throw new GameError('Você não tem cartelas nesta rodada.');
    const now = Date.now();
    const last = state.lastClaim.get(actor.id) || 0;
    if (now - last < CLAIM_COOLDOWN_MS) throw new GameError('Aguarde alguns segundos para pedir de novo.', 429);
    state.lastClaim.set(actor.id, now);

    const indexes = Number.isInteger(cardIndex) ? [cardIndex] : list.map((_, i) => i);
    if (indexes.some((i) => i < 0 || i >= list.length)) throw new GameError('Cartela inválida.');

    for (const i of indexes) {
      const cells = winningCells(list[i].numbers, settings.pattern, state.drawnSet);
      if (!cells) continue;
      if (state.winners.some((w) => w.playerId === actor.id)) {
        return { valid: true, already: true };
      }
      state.winners.push({ playerId: actor.id, name: actor.name, card: i, cells });
      const first = state.phase === 'playing';
      state.phase = 'finished';
      stopAuto();
      addLog(`${actor.name} fez BINGO${first ? '' : ' (empate)'}!`);
      ctx.emit({
        kind: 'winner',
        name: actor.name,
        playerId: actor.id,
        winners: state.winners.map((w) => w.name),
      });
      return { valid: true, card: i };
    }
    addLog(`${actor.name} pediu BINGO, mas a cartela não está completa.`);
    ctx.emit({ kind: 'badClaim', name: actor.name }, 'host');
    throw new GameError('Ainda não é BINGO! Confira sua cartela.');
  }

  function mark(actor, payload) {
    const list = state.cards.get(actor.id);
    const ci = payload.card;
    const cell = payload.cell;
    if (!list || !Number.isInteger(ci) || ci < 0 || ci >= list.length) throw new GameError('Cartela inválida.');
    if (!Number.isInteger(cell) || cell < 0 || cell > 24 || cell === CENTER) throw new GameError('Casa inválida.');
    const card = list[ci];
    if (card.marks.has(cell)) {
      card.marks.delete(cell);
      return { marked: false };
    }
    if (!state.drawnSet.has(card.numbers[cell])) throw new GameError('Esse número ainda não foi sorteado.');
    card.marks.add(cell);
    return { marked: true };
  }

  newRound();

  return {
    onPlayerJoin(player) {
      if (!state.cards.has(player.id)) dealTo(player.id);
      ctx.update();
    },

    onPlayerLeave(player) {
      state.cards.delete(player.id);
      state.lastClaim.delete(player.id);
      ctx.update();
    },

    onAction(actor, type, payload) {
      if (actor.role === 'host') {
        switch (type) {
          case 'draw':
            return { number: draw() };
          case 'setAuto': {
            const sec = Math.round(Number(payload.seconds));
            if (!Number.isFinite(sec) || (sec !== 0 && (sec < 3 || sec > 60))) {
              throw new GameError('Intervalo deve ser 0 (desligado) ou entre 3 e 60 segundos.');
            }
            if (sec && state.phase !== 'playing') throw new GameError('Rodada encerrada.', 409);
            if (sec && state.drawn.length >= TOTAL) throw new GameError('Todos os números já foram sorteados.', 409);
            if (!sec) {
              stopAuto();
            } else {
              state.autoDrawSec = sec;
              scheduleAuto();
            }
            return { seconds: state.autoDrawSec };
          }
          case 'newRound':
            newRound(payload.pattern);
            return { round: state.round };
          default:
            throw new GameError('Ação desconhecida para o host.');
        }
      }
      switch (type) {
        case 'mark':
          return mark(actor, payload);
        case 'claim':
          return claim(actor, payload.card);
        default:
          throw new GameError('Ação desconhecida.');
      }
    },

    view(viewer) {
      const base = {
        round: state.round,
        phase: state.phase,
        pattern: settings.pattern,
        patternLabel: PATTERNS[settings.pattern].label,
        patternCells: PATTERNS[settings.pattern].sets.length === 1 ? PATTERNS[settings.pattern].sets[0] : null,
        cardsPerPlayer: settings.cards,
        autoMark: settings.autoMark,
        drawn: state.drawn.slice(),
        current: state.drawn.length ? state.drawn[state.drawn.length - 1] : null,
        total: TOTAL,
        autoDrawSec: state.autoDrawSec,
        patterns: Object.entries(PATTERNS).map(([value, p]) => ({ value, label: p.short, description: p.desc })),
      };
      if (viewer.role === 'host') {
        const players = ctx.players().map((p) => {
          const list = state.cards.get(p.id) || [];
          const missing = list.length
            ? Math.min(...list.map((c) => missingFor(c.numbers, settings.pattern, state.drawnSet)))
            : null;
          return { ...p, cards: list.length, missing };
        });
        players.sort((a, b) => (a.missing ?? 99) - (b.missing ?? 99) || a.name.localeCompare(b.name));
        return {
          ...base,
          players,
          winners: state.winners.map((w) => {
            const list = state.cards.get(w.playerId);
            return { name: w.name, card: w.card, cells: w.cells, numbers: list && list[w.card] ? list[w.card].numbers : null };
          }),
          log: state.log.slice().reverse(),
        };
      }
      const list = state.cards.get(viewer.id) || [];
      return {
        ...base,
        winners: state.winners.map((w) => ({ name: w.name, isYou: w.playerId === viewer.id })),
        cards: list.map((c) => ({
          numbers: c.numbers.slice(),
          marks: Array.from(c.marks).sort((a, b) => a - b),
          missing: missingFor(c.numbers, settings.pattern, state.drawnSet),
          winningCells: state.winners.some((w) => w.playerId === viewer.id)
            ? winningCells(c.numbers, settings.pattern, state.drawnSet)
            : null,
        })),
      };
    },

    dispose() {
      stopAuto();
    },
  };
}

/** Exportados para testes. */
export const _internal = { PATTERNS, generateCard, missingFor, winningCells, labelOf, letterOf, CENTER, TOTAL };
