/**
 * Placar da sessão da base de partidas (feature 003, T018; FR-008; data-model.md › Placar).
 *
 * Vive em `ctx.session` (um objeto por jogo, mantido pela central e preservado entre
 * `endGame`/`startGame`), sempre mutado no lugar. Regras:
 * - `win`, `resign`, `abandono`, `claimed`: V para o vencedor, D para os outros;
 * - `draw`: E para todos;
 * - `aborted` (endRound, host encerra, cpu sem resultado): não conta;
 * - mesas `cpu`: contam só em `vsCpu`; mesa `demo`: não conta.
 * Só APIs comuns ao navegador e ao Node.
 */

const COUNTED = new Set(['win', 'resign', 'abandono', 'claimed']);

/** Placar guardado na sessão (cria na primeira vez). `{ rows: {id: Row}, order: [id] }`. */
export function boardOf(session) {
  if (!session.scoreboard || typeof session.scoreboard !== 'object') {
    session.scoreboard = { rows: {}, order: [] };
  }
  return session.scoreboard;
}

function rowFor(board, id, name) {
  let row = board.rows[id];
  if (!row) {
    row = { id, name: name || '', w: 0, l: 0, d: 0, vsCpu: { w: 0, l: 0, d: 0 } };
    board.rows[id] = row;
    board.order.push(id);
  } else if (name) {
    row.name = name;
  }
  return row;
}

/**
 * Registra o resultado de uma mesa (`table.kind`, `table.seats[].playerId/name`).
 * @returns {boolean} se algo foi contado
 */
export function recordResult(session, table, outcome) {
  if (!outcome || !table || table.kind === 'demo') return false;
  const draw = outcome.reason === 'draw' && outcome.winner === null;
  const decided = COUNTED.has(outcome.reason) && Number.isInteger(outcome.winner);
  if (!draw && !decided) return false;
  const board = boardOf(session);
  const humans = table.seats.filter((s) => s.playerId);
  if (!humans.length) return false;
  for (const s of humans) {
    const row = rowFor(board, s.playerId, s.name);
    const bucket = table.kind === 'cpu' ? row.vsCpu : row;
    if (draw) bucket.d += 1;
    else if (s.index === outcome.winner) bucket.w += 1;
    else bucket.l += 1;
  }
  return true;
}

/**
 * Visão do placar (contracts/match-protocol.md): `[{id, name, w, l, d, vsCpu: {w,l,d}}]`.
 * `players` (Map id → {name}) atualiza nomes e inclui quem está na sala com zero.
 * Ordem: mais vitórias, menos derrotas, mais empates; depois a ordem de chegada ao placar.
 */
export function scoreboardView(session, players = new Map()) {
  const board = boardOf(session);
  const list = board.order.map((id, i) => ({ row: board.rows[id], i }));
  let i = list.length;
  for (const [id, p] of players) {
    if (!board.rows[id]) list.push({ row: { id, name: p.name, w: 0, l: 0, d: 0, vsCpu: { w: 0, l: 0, d: 0 } }, i: i++ });
  }
  list.sort((a, b) => b.row.w - a.row.w || a.row.l - b.row.l || b.row.d - a.row.d || a.i - b.i);
  return list.map(({ row }) => {
    const p = players.get(row.id);
    return {
      id: row.id,
      name: p ? p.name : row.name,
      w: row.w,
      l: row.l,
      d: row.d,
      vsCpu: { ...row.vsCpu },
    };
  });
}
