/**
 * Gerenciador de mesas da base de partidas (feature 003, T017): modos `tables`/`host`/`queue`,
 * fases e rodadas, sorteio de pares e de assentos com o `random` injetado, `benched`, fila do
 * "quem ganha fica", revanche com troca de assento e `watching`.
 *
 * Funções puras sobre a SessãoDeTurnos (specs/003-jogos-classicos/data-model.md); quem orquestra
 * (cria partidas, emite eventos, agenda timers) é `turn-game.js`.
 * Só APIs comuns ao navegador e ao Node.
 */

/** Modos de formar partidas (FR-010a). */
export const MODES = Object.freeze(['tables', 'host', 'queue']);

/** Pausa entre um confronto e o próximo no "quem ganha fica" (mostra o resultado antes). */
export const QUEUE_NEXT_MS = 3000;

/** Aviso de rodada recusada por falta de jogadores (data-model.md › Transições). */
export const NEED_TWO = 'São necessários 2 jogadores; quem está sozinho pode jogar contra o computador';

/** Nova SessãoDeTurnos (data-model.md). Começa no lobby, modo mesas simultâneas. */
export function createSession(gameId) {
  return {
    gameId,
    mode: 'tables',
    phase: 'lobby',
    round: 0,
    tables: [],
    queue: [],
    benched: [],
    watching: new Map(),
    /** Quem fica na mesa do "quem ganha fica" no próximo confronto (o vencedor). */
    stay: [],
    /** Contador para ids de mesa únicos na sessão (t1, t2, …). */
    tableSeq: 0,
  };
}

/** Próximo id de mesa único na sessão. */
export function nextTableId(sess) {
  sess.tableSeq += 1;
  return `t${sess.tableSeq}`;
}

/** Embaralha (Fisher–Yates) com o `random` injetado; devolve uma cópia. */
export function shuffle(list, random) {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * Sorteio de pares das mesas simultâneas (FR-010a): quem está em `benched` (ficou de fora ou
 * jogou contra o computador na rodada anterior) tem prioridade para jogar. A ordem dentro de
 * cada par já é o sorteio dos assentos (FR-007a): o primeiro fica no assento 0.
 * @returns {{pairs: string[][], leftover: string[]}}
 */
export function drawPairs(ids, benched, random, size = 2) {
  const prio = new Set(benched || []);
  const first = shuffle(ids.filter((id) => prio.has(id)), random);
  const rest = shuffle(ids.filter((id) => !prio.has(id)), random);
  const ordered = first.concat(rest);
  const playing = ordered.length - (ordered.length % size);
  const leftover = ordered.slice(playing);
  const chosen = shuffle(ordered.slice(0, playing), random);
  const pairs = [];
  for (let i = 0; i < chosen.length; i += size) pairs.push(chosen.slice(i, i + size));
  return { pairs, leftover };
}

/** Senta `people` ([{id, name}]) na mesa, na ordem dada (assento 0 primeiro). */
export function seatPeople(table, people) {
  table.seats.forEach((s, i) => {
    const p = people[i] || null;
    s.playerId = p ? p.id : null;
    s.name = p ? p.name : null;
    s.cpuLevel = null;
  });
}

/** Sorteia os assentos de quem está na mesa (primeira partida de cada dupla, FR-007a). */
export function drawSeats(table, random) {
  const humans = table.seats.filter((s) => s.playerId).map((s) => ({ id: s.playerId, name: s.name }));
  if (humans.length !== table.seats.length) return;
  seatPeople(table, shuffle(humans, random));
}

/**
 * Revanche: os ocupantes trocam de assento (o assento i recebe quem estava no i+1), assim quem
 * começa inverte (FR-007a). Vale também para assentos do computador.
 */
export function rotateSeats(table) {
  const occ = table.seats.map((s) => ({ playerId: s.playerId, name: s.name, cpuLevel: s.cpuLevel }));
  const n = occ.length;
  table.seats.forEach((s, i) => {
    const o = occ[(i + 1) % n];
    s.playerId = o.playerId;
    s.name = o.name;
    s.cpuLevel = o.cpuLevel;
  });
}

/**
 * Pode trocar para `mode`? Devolve a mensagem de recusa (pt-BR) ou null.
 * Nos modos `tables`/`host` só em `lobby`/`between`; no `queue`, a qualquer momento.
 */
export function modeChangeError(sess, mode) {
  if (!MODES.includes(mode)) return 'Modo inválido.';
  if (sess.phase === 'playing' && sess.mode !== 'queue') {
    return 'Troque o modo entre rodadas (encerre a rodada primeiro).';
  }
  return null;
}

/**
 * "Quem ganha fica" ao fim de uma partida (data-model.md; spec US1): vencedor fica; perdedor vai
 * ao fim da fila; empate → os dois ao fim (na ordem dos assentos). `present(id)` diz quem ainda
 * está na sala. Muta `sess.queue` e `sess.stay`.
 */
export function queueAfterResult(sess, table, outcome, present) {
  const seated = table.seats.map((s) => s.playerId).filter((id) => id && present(id));
  const winnerId =
    outcome && Number.isInteger(outcome.winner) && table.seats[outcome.winner]
      ? table.seats[outcome.winner].playerId
      : null;
  const stay = winnerId && present(winnerId) ? [winnerId] : [];
  const toEnd = seated.filter((id) => !stay.includes(id));
  sess.queue = sess.queue.filter((id) => !seated.includes(id)).concat(toEnd);
  sess.stay = stay;
}

/**
 * "Quem ganha fica" com a partida parada (FR-009, `nextInQueue`): quem sumiu (`stalled`) vai ao
 * fim da fila; quem continua fica para o próximo confronto.
 */
export function queueAfterStall(sess, table, stalledSeats, present) {
  const stalled = stalledSeats.map((i) => table.seats[i].playerId).filter((id) => id && present(id));
  const stay = table.seats
    .map((s) => s.playerId)
    .filter((id) => id && present(id) && !stalled.includes(id));
  sess.queue = sess.queue.filter((id) => !stalled.includes(id) && !stay.includes(id)).concat(stalled);
  sess.stay = stay;
}

/**
 * Próximos `size` jogadores do "quem ganha fica": primeiro quem fica (`sess.stay`), depois a
 * fila. Devolve os ids (e os tira da fila) ou null se não há gente suficiente — nesse caso nada
 * muda e a mesa espera alguém entrar.
 */
export function takeFromQueue(sess, present, size = 2) {
  const stay = sess.stay.filter(present);
  const waiting = sess.queue.filter((id) => present(id) && !stay.includes(id));
  const chosen = stay.concat(waiting).slice(0, size);
  if (chosen.length < size) return null;
  sess.queue = sess.queue.filter((id) => !chosen.includes(id));
  sess.stay = [];
  return chosen;
}

/** Tira o jogador de `queue`, `stay`, `benched`, `watching` e das listas de revanche. */
export function forgetPlayer(sess, id) {
  sess.queue = sess.queue.filter((x) => x !== id);
  sess.stay = sess.stay.filter((x) => x !== id);
  sess.benched = sess.benched.filter((x) => x !== id);
  sess.watching.delete(id);
  for (const t of sess.tables) t.rematch = t.rematch.filter((x) => x !== id);
}

/** Acrescenta `id` à lista sem repetir. */
export function addUnique(list, id) {
  if (!list.includes(id)) list.push(id);
  return list;
}
