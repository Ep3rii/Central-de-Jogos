/**
 * Executor do computador da base de partidas (feature 003, T033; research.md Decisão 5; FR-010c).
 *
 * Na vez de um assento do computador (`cpuLevel` preenchido, `playerId` null), espera um atraso
 * natural de 400–900 ms (a demonstração usa um passo fixo de ~1 s), chama
 * `rules.ai.choose(state, seat, level, random)` — que pode devolver a jogada ou uma Promise dela —
 * e entrega a jogada a `apply`, que a valida e aplica como a de um humano. A resposta total fica
 * em no máximo 2 s: se a IA não responder até lá, errar ou devolver uma jogada ilegal, o
 * computador faz uma jogada legal sorteada (`rules.legalMoves`).
 *
 * Os timers vêm de quem orquestra (`turn-game.js`, via `ctx.setTimeout`), então a central os
 * cancela ao encerrar o jogo. Só APIs comuns ao navegador e ao Node.
 */

/** Atraso mínimo de "pensar" (ms). */
export const THINK_MIN_MS = 400;
/** Atraso máximo de "pensar" (ms). */
export const THINK_MAX_MS = 900;
/** Resposta total máxima do computador, contando o atraso (FR-010c). */
export const CPU_LIMIT_MS = 2000;
/** Passo da demonstração computador × computador (FR-010d: um lance a cada ~1 s). */
export const DEMO_STEP_MS = 1000;

/** Atraso natural sorteado em [400, 900] ms (inteiro). */
export function thinkDelay(random) {
  const span = THINK_MAX_MS - THINK_MIN_MS + 1;
  return THINK_MIN_MS + Math.min(span - 1, Math.floor(random() * span));
}

const isThenable = (x) => Boolean(x) && typeof x.then === 'function';

/**
 * Cria o executor.
 * @param {object} deps
 * @param {object} deps.rules módulo de regras (com `ai`)
 * @param {(fn: Function, ms: number) => any} deps.setTimer
 * @param {(h: any) => void} deps.clearTimer
 * @param {() => number} deps.random
 * @param {(table: object, seat: number, move: any) => void} deps.apply valida e aplica (lança se ilegal)
 * @param {(table: object) => void} [deps.onStuck] nenhuma jogada legal pôde ser aplicada
 */
export function createCpuRunner({ rules, setTimer, clearTimer, random, apply, onStuck = () => {} }) {
  /** mesaId → { token, timers: [] } */
  const pending = new Map();
  let seq = 0;

  function cancel(tableId) {
    const entry = pending.get(tableId);
    if (!entry) return;
    for (const h of entry.timers) clearTimer(h);
    pending.delete(tableId);
  }

  function cancelAll() {
    for (const id of Array.from(pending.keys())) cancel(id);
  }

  /** Assento do computador na vez, ou null. */
  function cpuTurn(table) {
    const match = table.match;
    if (!match || match.outcome || match.turn === null || match.turn === undefined) return null;
    const seat = table.seats[match.turn];
    return seat && !seat.playerId && seat.cpuLevel ? seat : null;
  }

  /**
   * Agenda o lance do computador se for a vez dele (senão, só cancela o que havia).
   * @param {object} table
   * @param {{delay?: number}} [opts] atraso fixo (demonstração); padrão: atraso natural sorteado
   */
  function schedule(table, { delay } = {}) {
    cancel(table.id);
    const seat = cpuTurn(table);
    if (!seat || !rules.ai || typeof rules.ai.choose !== 'function') return false;
    const wait = Number.isFinite(delay) ? Math.min(delay, CPU_LIMIT_MS) : thinkDelay(random);
    const match = table.match;
    const token = ++seq;
    const entry = { token, timers: [] };
    pending.set(table.id, entry);
    const alive = () =>
      pending.get(table.id) === entry && table.match === match && !match.outcome && match.turn === seat.index;
    const done = () => {
      if (pending.get(table.id) === entry) pending.delete(table.id);
    };

    entry.timers.push(
      setTimer(() => {
        if (!alive()) return;
        let answer;
        try {
          answer = rules.ai.choose(match.state, seat.index, seat.cpuLevel, random);
        } catch {
          answer = undefined;
        }
        if (!isThenable(answer)) {
          done();
          play(table, seat.index, answer);
          return;
        }
        // Resposta assíncrona: espera até completar 2 s desde o agendamento.
        entry.timers.push(
          setTimer(() => {
            if (!alive()) return;
            done();
            play(table, seat.index, undefined);
          }, Math.max(0, CPU_LIMIT_MS - wait))
        );
        answer.then(
          (move) => {
            if (!alive()) return;
            cancel(table.id);
            play(table, seat.index, move);
          },
          () => {
            if (!alive()) return;
            cancel(table.id);
            play(table, seat.index, undefined);
          }
        );
      }, wait)
    );
    return true;
  }

  /** Aplica a jogada escolhida; se for ilegal (ou não houver), uma jogada legal sorteada. */
  function play(table, seat, move) {
    if (move !== undefined && move !== null) {
      try {
        apply(table, seat, move);
        return;
      } catch {
        // cai na jogada legal abaixo
      }
    }
    const legal = typeof rules.legalMoves === 'function' ? rules.legalMoves(table.match.state, seat) || [] : [];
    if (legal.length) {
      const fallback = legal[Math.min(legal.length - 1, Math.floor(random() * legal.length))];
      try {
        apply(table, seat, fallback);
        return;
      } catch {
        // sem saída
      }
    }
    onStuck(table);
  }

  return {
    schedule,
    cancel,
    cancelAll,
    /** Há lance do computador agendado para a mesa? */
    isPending: (tableId) => pending.has(tableId),
  };
}
