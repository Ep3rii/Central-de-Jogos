// Carga da base de partidas (feature 003, T036; SC-008): 8 jogadores em 4 mesas simultâneas do
// Jogo da Velha, com a central real (Hub). Cada lance monta as visões de todos (host + 8 jogadores),
// serializa como o SSE faz (JSON) e difunde — tudo deve caber folgado em < 1 s.
import test from 'node:test';
import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';
import { Hub } from '../public/core/hub.js';
import * as velha from '../public/core/games/velha.js';
import { seeded } from './match-fixtures.js';

const LIMIT_MS = 1000;

/** Fluxo falso que serializa como o servidor real (SSE envia JSON). */
function jsonStream() {
  const s = { count: 0, bytes: 0, last: null, close() {} };
  s.send = (m) => {
    const text = JSON.stringify(m);
    s.count++;
    s.bytes += text.length;
    s.last = m;
  };
  return s;
}

function setup() {
  const hub = new Hub({ games: { velha }, random: seeded(7) });
  const hostStream = jsonStream();
  hub.attachHost(hostStream);
  const players = [];
  for (let i = 1; i <= 8; i++) {
    const p = hub.join(`Jogador ${i}`);
    const stream = jsonStream();
    hub.attachPlayer(p.pid, stream);
    players.push({ p, stream });
  }
  hub.startGame('velha', {});
  hub.action({ role: 'host' }, 'game', 'setMode', { mode: 'tables' });
  hub.action({ role: 'host' }, 'game', 'startRound', {});
  return { hub, hostStream, players };
}

const hostTables = (hub) => hub.active.instance.view({ role: 'host' }).tables;

/** Lança e difunde (como o servidor faz ao receber o POST); devolve o tempo gasto em ms. */
function moveAndBroadcast(hub, players, table, random) {
  const seat = table.seats[table.turn];
  const actor = players.find((x) => x.p.id === seat.playerId).p;
  const free = table.board.cells.map((c, i) => (c === null ? i : -1)).filter((i) => i >= 0);
  const cell = free[Math.floor(random() * free.length)];
  const t0 = performance.now();
  hub.action({ role: 'player', player: actor }, 'game', 'move', { table: table.id, move: { cell } });
  hub.flush();
  return performance.now() - t0;
}

test('8 jogadores em 4 mesas: cada lance monta e difunde as 9 visões em < 1 s', (t) => {
  const { hub, hostStream, players } = setup();
  try {
    let tables = hostTables(hub);
    assert.equal(tables.length, 4, '4 mesas simultâneas');
    assert.ok(tables.every((t) => t.seats.every((s) => s.playerId)), 'todas as mesas com 2 humanos');
    assert.equal(new Set(tables.flatMap((t) => t.seats.map((s) => s.playerId))).size, 8);

    const random = seeded(99);
    const times = [];
    // Joga as 4 mesas intercaladas até todas terminarem.
    for (let guard = 0; guard < 100; guard++) {
      tables = hostTables(hub).filter((t) => !t.outcome);
      if (!tables.length) break;
      for (const tb of tables) times.push(moveAndBroadcast(hub, players, tb, random));
    }
    assert.ok(hostTables(hub).every((t) => t.outcome), 'todas as mesas terminaram');
    assert.ok(times.length >= 4 * 5, 'pelo menos 5 lances por mesa');

    const worst = Math.max(...times);
    const total = times.reduce((a, b) => a + b, 0);
    assert.ok(worst < LIMIT_MS, `pior lance ${worst.toFixed(1)} ms`);

    // Todos receberam a visão final: o host vê as 4 mesas terminadas, cada jogador a sua.
    const hostView = hostStream.last.game.view;
    assert.equal(hostView.tables.length, 4);
    assert.ok(hostView.tables.every((t) => t.outcome));
    for (const { p, stream } of players) {
      assert.equal(stream.count, hostStream.count, 'todos recebem o mesmo número de difusões');
      const me = stream.last.game.view.me;
      assert.ok(me && me.table, `${p.name} vê a própria mesa`);
    }
    // Registro para o relatório (aparece na saída do node --test).
    t.diagnostic(`lances=${times.length} pior=${worst.toFixed(2)}ms médio=${(total / times.length).toFixed(2)}ms`);
  } finally {
    hub.close();
  }
});

test('rajada: 4 lances simultâneos (um por mesa) + difusão cabem juntos em < 1 s', () => {
  const { hub, players } = setup();
  try {
    const random = seeded(3);
    let worstBurst = 0;
    for (let round = 0; round < 3; round++) {
      const tables = hostTables(hub).filter((t) => !t.outcome);
      const t0 = performance.now();
      for (const t of tables) {
        const seat = t.seats[t.turn];
        const actor = players.find((x) => x.p.id === seat.playerId).p;
        const free = t.board.cells.map((c, i) => (c === null ? i : -1)).filter((i) => i >= 0);
        hub.action({ role: 'player', player: actor }, 'game', 'move', {
          table: t.id,
          move: { cell: free[Math.floor(random() * free.length)] },
        });
      }
      hub.flush();
      worstBurst = Math.max(worstBurst, performance.now() - t0);
    }
    assert.ok(worstBurst < LIMIT_MS, `pior rajada ${worstBurst.toFixed(1)} ms`);
  } finally {
    hub.close();
  }
});
