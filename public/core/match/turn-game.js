/**
 * Base de partidas por turnos (feature 003): transforma um módulo de regras
 * (specs/003-jogos-classicos/contracts/turn-rules.md) num plugin comum da central
 * (specs/001-central-jogos-bingo/contracts/game-plugin.md).
 *
 * O que já faz (T011, T019–T021): modos `tables`/`host`/`queue` com rodadas (via `tables.js`),
 * ações do host `setMode`/`startRound`/`endRound`/`nextInQueue` e do jogador `move`/`resign`/
 * `rematch`/`watch`/`claimWin`; visão por destinatário (`rules.viewFor(state, assento | null)`),
 * `howTo`, placar da sessão em `ctx.session` (via `scoreboard.js`); eventos `moved`/`finished`/
 * `round`/`left`; entrada e saída no meio da rodada; reconexão com prazo de 5 min
 * (`onPlayerStatus`, `holdsPlayer`, `claimable`); `dispose()` quando o host encerra o jogo.
 *
 * Computador (T033/T034): ação do jogador `playCpu {level}` (mesa `cpu`: o humano contra o
 * computador, `playerId: null` e `cpuLevel` no assento do computador) e ações do host
 * `demo {levels}`/`stopDemo` (mesa `demo`, computador × computador, um lance a cada ~1 s, só na
 * visão do host e com eventos só para o host). Os lances do computador são agendados por
 * `cpu.js`. Mesas `cpu` não seguram a rodada, são encerradas como `aborted` no `startRound` (e,
 * no "quem ganha fica", quando a vez do jogador chega), contam só em `vsCpu` e têm prazo de
 * reconexão que termina em `aborted`; a `demo` não conta no placar e sobrevive às rodadas.
 *
 * Pontos de extensão: funções puras exportadas (`createMatch`, `playMove`, `finishMatch`,
 * `createTable`, `seatOf`, `buildTableView`); dentro de `create`, `finish(table, outcome)` é o
 * único ponto de fim de partida com resultado (placar, eventos, rodada, fila) e `startMatch(table)`
 * começa uma partida (e agenda o computador, se for a vez dele).
 *
 * Só APIs comuns ao navegador e ao Node (roda no app, na WebView e no host desktop).
 */
import { GameError } from '../errors.js';
import {
  QUEUE_NEXT_MS,
  NEED_TWO,
  createSession,
  nextTableId,
  drawPairs,
  seatPeople,
  drawSeats,
  rotateSeats,
  modeChangeError,
  queueAfterResult,
  queueAfterStall,
  takeFromQueue,
  forgetPlayer,
  addUnique,
} from './tables.js';
import { boardOf, recordResult, scoreboardView } from './scoreboard.js';
import { createCpuRunner, DEMO_STEP_MS } from './cpu.js';

/** Prazo para voltar à partida depois de perder a conexão (FR-009). */
export const RECONNECT_MS = 5 * 60 * 1000;

/** Nome exibido no assento do computador (o nível vem em `cpuLevel`). */
export const CPU_NAME = 'Computador';

/** Motivos de fim de partida (data-model.md › Partida.outcome). */
export const REASONS = Object.freeze(['win', 'draw', 'resign', 'abandono', 'claimed', 'aborted']);

const REQUIRED_FNS = ['init', 'turn', 'applyMove', 'outcome', 'legalMoves', 'viewFor', 'howTo'];

/** Confere o módulo de regras; lança Error (falha de programação, não do usuário). */
export function validateRules(rules) {
  if (!rules || typeof rules !== 'object') throw new Error('Módulo de regras inválido.');
  if (typeof rules.id !== 'string' || !rules.id) throw new Error('Regras sem id.');
  for (const fn of REQUIRED_FNS) {
    if (typeof rules[fn] !== 'function') throw new Error(`Regras "${rules.id}" sem ${fn}().`);
  }
  if (!Number.isInteger(rules.seats) || rules.seats < 2) {
    throw new Error(`Regras "${rules.id}": seats deve ser inteiro ≥ 2.`);
  }
  if (rules.seatLabels !== undefined) {
    if (!Array.isArray(rules.seatLabels) || rules.seatLabels.length !== rules.seats) {
      throw new Error(`Regras "${rules.id}": seatLabels deve ter ${rules.seats} itens.`);
    }
  }
}

/** Normaliza um resultado para `{winner: índice|null, reason, detail}`. */
export function normalizeOutcome(outcome) {
  if (!outcome) return null;
  const winner = Number.isInteger(outcome.winner) ? outcome.winner : null;
  const reason = REASONS.includes(outcome.reason) ? outcome.reason : winner === null ? 'draw' : 'win';
  const detail = outcome.detail === undefined ? null : outcome.detail;
  return { winner, reason, detail };
}

/**
 * Nova Partida (data-model.md › Partida). `random` é o único sorteio permitido às regras.
 * @returns {{state:any, turn:number|null, history:Array, outcome:object|null,
 *   startedAt:number, endedAt:number|null, disconnect:Record<number, {since:number, claimableAt:number}>}}
 */
export function createMatch(rules, options, random, now) {
  const state = rules.init(options, random);
  const match = {
    state,
    turn: null,
    history: [],
    outcome: null,
    startedAt: now(),
    endedAt: null,
    disconnect: {},
  };
  syncMatch(rules, match, now);
  return match;
}

/** Recalcula `turn`/`outcome` a partir do estado; encerra a partida se as regras disserem. */
function syncMatch(rules, match, now) {
  const outcome = normalizeOutcome(rules.outcome(match.state));
  if (outcome) finishMatch(match, outcome, now);
  else match.turn = rules.turn(match.state);
}

/**
 * Valida e aplica a jogada de `seat` (muta a Partida, nunca o estado anterior).
 * Lança GameError (pt-BR) se a partida terminou, se não é a vez ou se as regras recusarem.
 * @returns {object|null} o resultado, se a jogada encerrou a partida
 */
export function playMove(rules, match, seat, move, now) {
  if (match.outcome) throw new GameError('Esta partida já terminou.');
  if (match.turn !== seat) throw new GameError('Não é a sua vez.');
  const next = rules.applyMove(match.state, seat, move);
  match.state = next;
  match.history.push({ seat, move, at: now() });
  syncMatch(rules, match, now);
  return match.outcome;
}

/** Encerra a Partida com `outcome` (sem efeito se já terminou). Devolve true se encerrou agora. */
export function finishMatch(match, outcome, now) {
  if (match.outcome) return false;
  match.outcome = normalizeOutcome(outcome);
  match.turn = null;
  match.endedAt = now();
  match.disconnect = {};
  return true;
}

/** Nova Mesa vazia (data-model.md › Mesa/Assento). `kind`: 'pvp' | 'cpu' | 'demo'. */
export function createTable(rules, id, kind = 'pvp') {
  const seats = [];
  for (let i = 0; i < rules.seats; i++) {
    seats.push({
      index: i,
      label: rules.seatLabels ? String(rules.seatLabels[i]) : String(i + 1),
      playerId: null,
      cpuLevel: null,
      name: null,
    });
  }
  return { id, kind, seats, match: null, rematch: [] };
}

/** Índice do assento do jogador na mesa, ou null. */
export function seatOf(table, playerId) {
  if (!playerId) return null;
  const seat = table.seats.find((s) => s.playerId === playerId);
  return seat ? seat.index : null;
}

/**
 * Visão de uma mesa para um destinatário (contracts/match-protocol.md › Visão).
 * `viewerSeat` = assento do destinatário nesta mesa, ou null (visão pública: host e espectadores).
 * O tabuleiro vem SEMPRE de `rules.viewFor` — o estado bruto nunca sai daqui (FR-005).
 */
export function buildTableView(rules, table, viewerSeat, { players = new Map(), spectators = 0, claimable = null } = {}) {
  const match = table.match;
  return {
    id: table.id,
    no: table.no ?? null,
    kind: table.kind,
    seats: table.seats.map((s) => {
      const p = s.playerId ? players.get(s.playerId) : null;
      return {
        index: s.index,
        label: s.label,
        playerId: s.playerId,
        name: p ? p.name : s.name,
        cpuLevel: s.cpuLevel,
        connected: s.playerId ? Boolean(p && p.connected) : s.cpuLevel !== null,
      };
    }),
    turn: match ? match.turn : null,
    board: match ? rules.viewFor(match.state, viewerSeat) : null,
    outcome: match && match.outcome ? { ...match.outcome } : null,
    rematch: table.rematch.slice(),
    spectators,
    claimable,
  };
}

/**
 * Cria o plugin a partir das regras. Devolve a função `create(ctx, options)` com `.meta` e
 * `.create` (ela mesma), para servir tanto a `export const create = createTurnBasedGame(...)`
 * quanto a quem espera `{meta, create}`.
 */
export function createTurnBasedGame(rules, meta) {
  validateRules(rules);
  if (!meta || typeof meta !== 'object' || !meta.id) throw new Error('meta inválido.');
  const frozenMeta = Object.freeze({ ...meta, options: meta.options || [] });

  function create(ctx, options = {}) {
    const now = typeof ctx.now === 'function' ? () => ctx.now() : () => Date.now();
    const random = () => ctx.random();
    const howTo = (() => {
      const list = rules.howTo(options);
      return Array.isArray(list) ? list.map(String) : [];
    })();
    /** Placar: vive em ctx.session (preservado pela central entre endGame/startGame). */
    const session = ctx.session && typeof ctx.session === 'object' ? ctx.session : {};
    boardOf(session);

    /** SessãoDeTurnos (data-model.md). */
    const sess = createSession(rules.id);
    /** Mesa do "quem ganha fica" (uma só por vez). */
    let queueTableId = null;
    /** Timer do próximo confronto do "quem ganha fica". */
    let queueTimer = null;
    /** Prazos de reconexão: `${mesa}:${assento}` → timer. */
    const deadlines = new Map();
    /** Encerrado pelo host: nenhum timer age depois disso. */
    let disposed = false;
    /** Últimos nomes conhecidos (para quem saiu continuar aparecendo no assento). */
    const names = new Map();

    const setTimer = (fn, ms) =>
      ctx.setTimeout(() => {
        if (!disposed) fn();
      }, ms);
    const clearTimer = (h) => {
      if (h !== null && h !== undefined) ctx.clearTimeout(h);
    };

    const playersMap = () => {
      const map = new Map();
      for (const p of ctx.players()) {
        map.set(p.id, p);
        names.set(p.id, p.name);
      }
      return map;
    };
    const presentFn = (map) => (id) => map.has(id);
    const nameOf = (id, map) => (map && map.get(id) ? map.get(id).name : names.get(id) || '');
    const inProgress = (t) => Boolean(t.match && !t.match.outcome);
    /** Mesa pelo id; jogadores nunca enxergam a demo. */
    const tableById = (id, forHost = true) =>
      sess.tables.find((t) => t.id === id && (forHost || t.kind !== 'demo')) || null;
    /** Mesa (não demo) da partida em andamento em que o jogador está sentado. */
    const activeTable = (id) =>
      sess.tables.find((t) => t.kind !== 'demo' && inProgress(t) && seatOf(t, id) !== null) || null;
    /** Mesa (não demo) em que o jogador está sentado, em andamento ou já terminada. */
    const seatedTable = (id) => {
      const active = activeTable(id);
      if (active) return active;
      for (let i = sess.tables.length - 1; i >= 0; i--) {
        const t = sess.tables[i];
        if (t.kind !== 'demo' && seatOf(t, id) !== null) return t;
      }
      return null;
    };
    /** Eventos de uma mesa: os da demo vão só para o host (FR-010d). */
    const emitFor = (table, event) => (table.kind === 'demo' ? ctx.emit(event, 'host') : ctx.emit(event));
    /** Níveis do computador oferecidos pelas regras (vazio se o jogo não tem computador). */
    const cpuLevels = rules.ai && Array.isArray(rules.ai.levels) ? rules.ai.levels.slice() : [];
    const checkLevel = (level) => {
      if (!cpuLevels.length) throw new GameError('Este jogo não tem adversário computador.');
      if (!cpuLevels.includes(level)) throw new GameError('Escolha o nível do computador.');
      return level;
    };

    // ---------- prazos de reconexão (FR-009) ----------

    const deadlineKey = (table, seat) => `${table.id}:${seat}`;

    function startDeadline(table, seat) {
      const match = table.match;
      if (!match || match.outcome || match.disconnect[seat]) return;
      const since = now();
      match.disconnect[seat] = { since, claimableAt: since + RECONNECT_MS };
      const key = deadlineKey(table, seat);
      deadlines.set(
        key,
        setTimer(() => {
          deadlines.delete(key);
          if (table.match !== match || match.outcome) return;
          // Contra o computador, a partida termina sem resultado (FR-009).
          if (table.kind === 'cpu') finish(table, { winner: null, reason: 'aborted' });
          ctx.update();
        }, RECONNECT_MS)
      );
    }

    function clearDeadline(table, seat) {
      const key = deadlineKey(table, seat);
      clearTimer(deadlines.get(key));
      deadlines.delete(key);
      if (table.match && table.match.disconnect) delete table.match.disconnect[seat];
    }

    function clearDeadlines(table) {
      for (const s of table.seats) clearDeadline(table, s.index);
    }

    /** Assentos cujo prazo de 5 min já venceu. */
    function expiredSeats(table) {
      if (!inProgress(table)) return [];
      const t = now();
      return Object.entries(table.match.disconnect)
        .filter(([, d]) => t >= d.claimableAt)
        .map(([seat]) => Number(seat));
    }

    /** `claimable` da visão: só em mesa pvp, depois do prazo (o adversário pode reivindicar). */
    function claimableOf(table) {
      if (table.kind !== 'pvp') return null;
      const [seat] = expiredSeats(table);
      if (seat === undefined) return null;
      return { seat, at: table.match.disconnect[seat].claimableAt };
    }

    // ---------- partidas ----------

    /** Ponto único de fim de partida com resultado (placar, eventos, rodada, fila). */
    function finish(table, outcome) {
      if (!table.match || !finishMatch(table.match, outcome, now)) return false;
      afterFinish(table);
      return true;
    }

    function afterFinish(table) {
      clearDeadlines(table);
      cpu.cancel(table.id);
      const outcome = { ...table.match.outcome };
      recordResult(session, table, outcome);
      emitFor(table, { kind: 'finished', table: table.id, outcome });
      // Quem assistia (ou jogava) esta mesa vê o resultado e volta à lista (FR-002b).
      const map = playersMap();
      for (const id of map.keys()) {
        if (activeTable(id)) continue;
        if (seatOf(table, id) !== null || watchingOf(id) === table.id) sess.watching.set(id, null);
      }
      if (table.kind !== 'pvp' || sess.phase !== 'playing') return;
      if (sess.mode === 'queue') {
        if (table.id === queueTableId && outcome.reason !== 'aborted') {
          queueAfterResult(sess, table, outcome, presentFn(map));
          scheduleQueue();
        }
      } else if (!sess.tables.some((t) => t.kind === 'pvp' && inProgress(t))) {
        // Rodada termina quando todas as mesas pvp terminam (data-model.md › Transições).
        sess.phase = 'between';
      }
    }

    /** Nova partida na mesa; quem já está desconectado começa com o prazo correndo. */
    function startMatch(table) {
      clearDeadlines(table);
      table.rematch = [];
      table.match = createMatch(rules, options, random, now);
      if (table.match.outcome) {
        afterFinish(table);
        return;
      }
      const map = playersMap();
      for (const s of table.seats) {
        if (!s.playerId) continue;
        const p = map.get(s.playerId);
        if (!p || !p.connected) startDeadline(table, s.index);
      }
      scheduleCpu(table);
    }

    // ---------- computador (cpu.js) ----------

    /** Jogada (de humano ou do computador) aceita: evento, fim de partida ou próximo lance. */
    function afterMove(table, seat) {
      emitFor(table, { kind: 'moved', table: table.id, seat });
      if (table.match.outcome) afterFinish(table);
      else scheduleCpu(table);
    }

    const cpu = createCpuRunner({
      rules,
      setTimer,
      clearTimer,
      random,
      apply(table, seat, move) {
        playMove(rules, table.match, seat, move, now);
        afterMove(table, seat);
        ctx.update();
      },
      onStuck(table) {
        finish(table, { winner: null, reason: 'aborted' });
        ctx.update();
      },
    });

    /** Agenda o lance do computador se a vez for dele (demo: um lance a cada ~1 s). */
    function scheduleCpu(table) {
      if (disposed) return;
      cpu.schedule(table, table.kind === 'demo' ? { delay: DEMO_STEP_MS } : {});
    }

    /** Assentos de computador com o nível dado. */
    function seatCpu(table, index, level) {
      const s = table.seats[index];
      s.playerId = null;
      s.name = CPU_NAME;
      s.cpuLevel = level;
    }

    /** Tira mesas da sessão (cancela timers do computador e prazos). */
    function dropTables(pred) {
      for (const t of sess.tables) {
        if (!pred(t)) continue;
        cpu.cancel(t.id);
        clearDeadlines(t);
      }
      sess.tables = sess.tables.filter((t) => !pred(t));
    }

    /**
     * Coloca mesas na sessão dando a cada uma (menos a demo) o menor número livre entre as mesas
     * listadas: "Mesa N" é o mesmo para todos os aparelhos e não muda enquanto a mesa existir.
     */
    function addTables(...tables) {
      for (const table of tables) {
        if (table.kind !== 'demo') {
          const used = new Set(sess.tables.filter((t) => t.kind !== 'demo').map((t) => t.no));
          let no = 1;
          while (used.has(no)) no += 1;
          table.no = no;
        }
        sess.tables.push(table);
      }
    }

    /** Encerra sem resultado as mesas cpu em andamento dos jogadores `ids` (a vez deles chegou). */
    function abortCpuOf(ids) {
      for (const t of sess.tables) {
        if (t.kind === 'cpu' && inProgress(t) && ids.some((id) => seatOf(t, id) !== null)) {
          finish(t, { winner: null, reason: 'aborted' });
        }
      }
    }

    function newTable(people, kind = 'pvp') {
      const table = createTable(rules, nextTableId(sess), kind);
      seatPeople(table, people);
      return table;
    }

    // ---------- quem ganha fica ----------

    function scheduleQueue() {
      clearTimer(queueTimer);
      queueTimer = setTimer(() => {
        queueTimer = null;
        advanceQueue();
        ctx.update();
      }, QUEUE_NEXT_MS);
    }

    function cancelQueue() {
      clearTimer(queueTimer);
      queueTimer = null;
    }

    /** Próximo confronto do "quem ganha fica", se houver gente suficiente. */
    function advanceQueue() {
      if (sess.mode !== 'queue' || sess.phase !== 'playing' || queueTimer !== null) return false;
      const table = tableById(queueTableId);
      if (!table || inProgress(table)) return false;
      const map = playersMap();
      const chosen = takeFromQueue(sess, presentFn(map), rules.seats);
      if (!chosen) return false;
      // Quem esperava jogando contra o computador: a mesa cpu termina sem resultado.
      abortCpuOf(chosen);
      seatPeople(
        table,
        chosen.map((id) => ({ id, name: nameOf(id, map) }))
      );
      // Cada novo confronto é a primeira partida daquela dupla: assentos sorteados (FR-007a).
      drawSeats(table, random);
      sess.watching.clear();
      startMatch(table);
      return true;
    }

    // ---------- ações ----------

    function requireSeat(actor, payload) {
      const table = tableById(payload.table, false);
      if (!table) throw new GameError('Mesa não encontrada.');
      const seat = seatOf(table, actor.id);
      if (seat === null) throw new GameError('Você não está jogando nesta mesa.');
      if (!table.match) throw new GameError('A partida ainda não começou.');
      if (table.match.outcome) throw new GameError('Esta partida já terminou.');
      return { table, seat };
    }

    const playerActions = {
      move(actor, payload) {
        const { table, seat } = requireSeat(actor, payload);
        playMove(rules, table.match, seat, payload.move, now);
        afterMove(table, seat);
        return undefined;
      },
      resign(actor, payload) {
        const { table, seat } = requireSeat(actor, payload);
        finish(table, { winner: rules.seats === 2 ? 1 - seat : null, reason: 'resign' });
        return undefined;
      },
      rematch(actor, payload) {
        const table = tableById(payload.table, false);
        if (!table) throw new GameError('Mesa não encontrada.');
        if (sess.mode === 'queue' && table.kind !== 'cpu') {
          throw new GameError('Não há revanche no modo quem ganha fica.');
        }
        if (seatOf(table, actor.id) === null) throw new GameError('Você não está jogando nesta mesa.');
        if (!table.match || inProgress(table)) throw new GameError('A partida ainda não terminou.');
        if (table.match.outcome.reason === 'aborted') {
          throw new GameError('Esta partida foi encerrada sem resultado; não há revanche.');
        }
        const map = playersMap();
        const humans = table.seats.filter((s) => s.playerId).map((s) => s.playerId);
        if (humans.some((id) => !map.has(id))) throw new GameError('O adversário saiu da sala.');
        // Ninguém da mesa pode estar numa partida em andamento em outra mesa (ex.: contra o
        // computador): a revanche aceita o sentaria em duas partidas ao mesmo tempo.
        for (const id of humans) {
          const busy = activeTable(id);
          if (!busy || busy === table) continue;
          throw new GameError(
            id === actor.id ? 'Você está jogando em outra mesa.' : 'O adversário está jogando em outra mesa.'
          );
        }
        addUnique(table.rematch, actor.id);
        // Com todos os humanos de acordo (na mesa cpu, basta o humano): troca de assento.
        if (humans.every((id) => table.rematch.includes(id))) {
          // Quem volta a jogar aqui deixa de pedir revanche em outras mesas terminadas (como no
          // playCpu): o aceite do adversário lá não pode ficar pendurado.
          for (const t of sess.tables) {
            if (t !== table && t.match && t.match.outcome) {
              t.rematch = t.rematch.filter((id) => !humans.includes(id));
            }
          }
          rotateSeats(table);
          startMatch(table);
          if (table.kind === 'pvp' && sess.phase === 'between') sess.phase = 'playing';
        }
        return undefined;
      },
      /** Jogar contra o computador (contracts/match-protocol.md › playCpu). */
      playCpu(actor, payload) {
        const level = checkLevel(payload.level);
        const busy = activeTable(actor.id);
        if (busy && busy.kind === 'cpu') {
          throw new GameError('Você já está jogando contra o computador; termine ou desista dessa partida.');
        }
        if (busy) throw new GameError('Você está jogando; termine a partida para jogar contra o computador.');
        const map = playersMap();
        // A partida anterior dele contra o computador (já terminada) sai da lista.
        dropTables((t) => t.kind === 'cpu' && seatOf(t, actor.id) !== null);
        // Pedidos de revanche pendentes dele (mesas terminadas) caem: quem foi jogar contra o
        // computador não pode ser puxado para outra partida pelo aceite do adversário.
        for (const t of sess.tables) {
          if (t.match && t.match.outcome && seatOf(t, actor.id) !== null) {
            t.rematch = t.rematch.filter((id) => id !== actor.id);
          }
        }
        const table = createTable(rules, nextTableId(sess), 'cpu');
        // Primeira partida da mesa: sorteia o assento do humano (FR-007a).
        const humanAt = Math.min(rules.seats - 1, Math.floor(random() * rules.seats));
        for (const s of table.seats) {
          if (s.index === humanAt) {
            s.playerId = actor.id;
            s.name = nameOf(actor.id, map) || actor.name || '';
            s.cpuLevel = null;
          } else seatCpu(table, s.index, level);
        }
        addTables(table);
        // Jogou contra o computador na rodada: prioridade no próximo sorteio (FR-010a).
        if (sess.mode === 'tables') addUnique(sess.benched, actor.id);
        sess.watching.set(actor.id, null);
        startMatch(table);
        return undefined;
      },
      watch(actor, payload) {
        if (activeTable(actor.id)) {
          throw new GameError('Você está jogando; termine a partida para assistir outra mesa.');
        }
        const id = payload.table === undefined || payload.table === null ? null : payload.table;
        if (id !== null && !tableById(id, false)) throw new GameError('Mesa não encontrada.');
        sess.watching.set(actor.id, id);
        return undefined;
      },
      claimWin(actor, payload) {
        const { table, seat } = requireSeat(actor, payload);
        if (table.kind !== 'pvp') throw new GameError('Não há vitória a reivindicar nesta mesa.');
        const away = Object.keys(table.match.disconnect)
          .map(Number)
          .filter((s) => s !== seat);
        if (!away.length) throw new GameError('O adversário não está desconectado.');
        if (!expiredSeats(table).some((s) => s !== seat)) {
          throw new GameError('Ainda não dá para reivindicar: aguarde 5 minutos desde a queda do adversário.');
        }
        finish(table, { winner: seat, reason: 'claimed' });
        return undefined;
      },
    };

    const hostActions = {
      setMode(actor, payload) {
        const mode = payload.mode;
        const err = modeChangeError(sess, mode);
        if (err) throw new GameError(err);
        if (mode === sess.mode) return undefined;
        if (sess.mode === 'queue' && sess.phase === 'playing') {
          // "Quem ganha fica": a partida em andamento termina sem resultado antes da troca.
          cancelQueue();
          const table = tableById(queueTableId);
          if (table && inProgress(table)) finish(table, { winner: null, reason: 'aborted' });
          sess.phase = 'between';
        }
        sess.queue = [];
        sess.stay = [];
        sess.mode = mode;
        return undefined;
      },
      startRound(actor, payload) {
        if (sess.phase === 'playing') {
          throw new GameError('A rodada ainda está em andamento; encerre-a antes de começar outra.');
        }
        const all = ctx.players();
        const map = playersMap();
        const connected = all.filter((p) => p.connected);
        if (connected.length < 2) throw new GameError(NEED_TWO);
        let pair = null;
        if (sess.mode === 'host') {
          pair = Array.isArray(payload.pair) ? payload.pair : null;
          const online = (id) => connected.some((p) => p.id === id);
          if (!pair || pair.length !== 2 || pair[0] === pair[1] || !pair.every(online)) {
            throw new GameError('Escolha dois jogadores conectados.');
          }
        }
        // Mesas da rodada anterior saem; mesas cpu em andamento terminam sem resultado.
        for (const t of sess.tables) {
          if (t.kind === 'cpu' && inProgress(t)) finish(t, { winner: null, reason: 'aborted' });
        }
        dropTables((t) => t.kind !== 'demo');
        sess.watching.clear();
        cancelQueue();
        sess.queue = [];
        sess.stay = [];
        queueTableId = null;
        const person = (id) => ({ id, name: nameOf(id, map) });
        const created = [];
        if (sess.mode === 'tables') {
          const eligible = connected.map((p) => p.id);
          const away = all.filter((p) => !p.connected).map((p) => p.id);
          const { pairs, leftover } = drawPairs(eligible, sess.benched, random, rules.seats);
          for (const group of pairs) created.push(newTable(group.map(person)));
          sess.benched = leftover.concat(away);
        } else if (sess.mode === 'host') {
          const table = newTable(pair.map(person));
          drawSeats(table, random);
          created.push(table);
          sess.benched = [];
        } else {
          const chosen = connected.slice(0, rules.seats).map((p) => p.id);
          const table = newTable(chosen.map(person));
          drawSeats(table, random);
          created.push(table);
          queueTableId = table.id;
          sess.queue = all.map((p) => p.id).filter((id) => !chosen.includes(id));
          sess.benched = [];
        }
        sess.round += 1;
        sess.phase = 'playing';
        addTables(...created);
        ctx.emit({ kind: 'round', round: sess.round, mode: sess.mode });
        for (const t of created) startMatch(t);
        return undefined;
      },
      endRound() {
        if (sess.phase !== 'playing') throw new GameError('Nenhuma rodada em andamento.');
        cancelQueue();
        for (const t of sess.tables) {
          if (t.kind !== 'demo' && inProgress(t)) finish(t, { winner: null, reason: 'aborted' });
        }
        sess.phase = 'between';
        sess.queue = [];
        sess.stay = [];
        return undefined;
      },
      /** Demonstração computador × computador, só na tela do host (FR-010d). */
      demo(actor, payload) {
        const levels = Array.isArray(payload.levels) ? payload.levels : [];
        if (levels.length !== rules.seats) throw new GameError('Escolha o nível de cada computador.');
        levels.forEach(checkLevel);
        dropTables((t) => t.kind === 'demo');
        const table = createTable(rules, nextTableId(sess), 'demo');
        levels.forEach((lv, i) => seatCpu(table, i, lv));
        addTables(table);
        startMatch(table);
        return undefined;
      },
      stopDemo() {
        if (!sess.tables.some((t) => t.kind === 'demo')) throw new GameError('Não há demonstração aberta.');
        dropTables((t) => t.kind === 'demo');
        return undefined;
      },
      nextInQueue() {
        if (sess.mode !== 'queue') throw new GameError('Isso só existe no modo quem ganha fica.');
        const table = tableById(queueTableId);
        const stalled = table ? expiredSeats(table) : [];
        if (!table || !inProgress(table) || !stalled.length) {
          throw new GameError('A partida não está parada: espere 5 minutos sem o jogador.');
        }
        finish(table, { winner: null, reason: 'aborted' });
        queueAfterStall(sess, table, stalled, presentFn(playersMap()));
        cancelQueue();
        advanceQueue();
        return undefined;
      },
    };

    // ---------- visão ----------

    /** Mesa que o espectador acompanha (padrão: a primeira pvp em andamento). */
    function watchingOf(id) {
      if (sess.watching.has(id)) return sess.watching.get(id);
      const t = sess.tables.find((x) => x.kind === 'pvp' && inProgress(x));
      return t ? t.id : null;
    }

    function spectatorsOf(table, players) {
      if (table.kind === 'demo') return 0;
      let n = 0;
      for (const id of players.keys()) {
        if (activeTable(id)) continue;
        if (watchingOf(id) === table.id) n++;
      }
      return n;
    }

    function view(viewer) {
      const players = playersMap();
      const isHost = viewer.role === 'host';
      const visible = sess.tables.filter((t) => isHost || t.kind !== 'demo');
      const tables = visible.map((t) =>
        buildTableView(rules, t, isHost ? null : seatOf(t, viewer.id), {
          players,
          spectators: spectatorsOf(t, players),
          claimable: claimableOf(t),
        })
      );
      let me = null;
      if (!isHost) {
        const t = seatedTable(viewer.id);
        me = {
          seat: t ? seatOf(t, viewer.id) : null,
          table: t ? t.id : null,
          watching: activeTable(viewer.id) ? null : watchingOf(viewer.id),
          benched: sess.benched.includes(viewer.id),
        };
      }
      return {
        gameId: sess.gameId,
        mode: sess.mode,
        phase: sess.phase,
        round: sess.round,
        howTo: howTo.slice(),
        tables,
        me,
        queue: sess.queue.map((id) => ({ id, name: nameOf(id, players) })),
        scoreboard: scoreboardView(session, players),
      };
    }

    return {
      /** Entrada (data-model.md › Entrada e saída de jogadores). */
      onPlayerJoin(player) {
        names.set(player.id, player.name);
        if (sess.phase === 'playing') {
          if (sess.mode === 'tables') addUnique(sess.benched, player.id);
          else if (sess.mode === 'queue') {
            addUnique(sess.queue, player.id);
            advanceQueue();
          }
        }
        ctx.update();
      },
      /** Saída (kick, "Sair", remoção): abandono em pvp, aborted em cpu, evento `left`. */
      onPlayerLeave(player) {
        if (player.name) names.set(player.id, player.name);
        const name = player.name || names.get(player.id) || '';
        const seatedAt = sess.tables.filter((t) => t.kind !== 'demo' && seatOf(t, player.id) !== null);
        forgetPlayer(sess, player.id);
        for (const table of seatedAt) {
          const seat = seatOf(table, player.id);
          table.seats[seat].name = name || table.seats[seat].name;
          ctx.emit({ kind: 'left', table: table.id, name: table.seats[seat].name });
          if (!inProgress(table)) continue;
          if (table.kind === 'cpu') finish(table, { winner: null, reason: 'aborted' });
          else finish(table, { winner: rules.seats === 2 ? 1 - seat : null, reason: 'abandono' });
        }
        ctx.update();
      },
      /** Conexão mudou (gancho opcional da central): inicia/cancela o prazo de 5 min. */
      onPlayerStatus(player) {
        if (disposed) return;
        for (const table of sess.tables) {
          if (table.kind === 'demo' || !inProgress(table)) continue;
          const seat = seatOf(table, player.id);
          if (seat === null) continue;
          if (player.connected) clearDeadline(table, seat);
          else startDeadline(table, seat);
        }
        ctx.update();
      },
      /** Gancho opcional da central: não remover quem está sentado numa partida não terminada. */
      holdsPlayer(id) {
        return Boolean(activeTable(id));
      },
      onAction(actor, type, payload) {
        payload = payload && typeof payload === 'object' ? payload : {};
        const isHost = actor.role === 'host';
        const handlers = isHost ? hostActions : playerActions;
        const has = (obj) => Object.prototype.hasOwnProperty.call(obj, type);
        if (!has(handlers)) {
          if (isHost && has(playerActions)) throw new GameError('Apenas jogadores podem fazer jogadas.', 403);
          if (!isHost && has(hostActions)) throw new GameError('Apenas o host pode fazer isso.', 403);
          throw new GameError('Ação desconhecida.');
        }
        const result = handlers[type](actor, payload);
        ctx.update();
        return result;
      },
      view,
      /**
       * Host encerrou o jogo: partidas em andamento terminam sem resultado (`aborted`, não contam
       * no placar), os timers (reconexão, próximo confronto) são cancelados e nada mais é emitido.
       */
      dispose() {
        disposed = true;
        cancelQueue();
        cpu.cancelAll();
        for (const h of deadlines.values()) clearTimer(h);
        deadlines.clear();
        for (const table of sess.tables) {
          if (inProgress(table)) finishMatch(table.match, { winner: null, reason: 'aborted' }, now);
        }
      },
      /** Só para testes: a Partida atual da mesa (estado bruto — nunca enviar a clientes). */
      _debugMatch(tableId) {
        const t = tableById(tableId);
        return t ? t.match : null;
      },
      /** Só para testes: a SessãoDeTurnos (estado bruto — nunca enviar a clientes). */
      _debugSession() {
        return sess;
      },
    };
  }

  create.meta = frozenMeta;
  create.create = create;
  return create;
}
