import { GameError } from './errors.js';

const MAX_NAME = 20;
/** Nome da sala: "Sala de " + apelido (até 20) + sufixo " (n)" de desempate. */
export const MAX_ROOM_NAME = 40;

/** Hex aleatório criptográfico (Web Crypto: navegador, WebView e Node ≥ 19). */
export function randomHex(bytes) {
  const buf = new Uint8Array(bytes);
  globalThis.crypto.getRandomValues(buf);
  return Array.from(buf, (b) => b.toString(16).padStart(2, '0')).join('');
}

export function cleanName(raw, max = MAX_NAME) {
  if (typeof raw !== 'string') return '';
  // Remove caracteres de controle e espaços repetidos.
  return Array.from(raw.replace(/[\u0000-\u001f\u007f]/g, '').replace(/\s+/g, ' ').trim())
    .slice(0, max)
    .join('')
    .trim();
}

/**
 * Normaliza as opções enviadas pelo host de acordo com o OptionSpec do jogo.
 * Chaves desconhecidas são descartadas; ausentes/inválidas recebem o default.
 */
export function normalizeOptions(specs, input) {
  const out = {};
  const src = input && typeof input === 'object' ? input : {};
  for (const spec of specs || []) {
    let v = src[spec.key];
    if (spec.type === 'number') {
      v = Number(v);
      if (!Number.isFinite(v)) v = spec.default;
      if (spec.min !== undefined) v = Math.max(spec.min, v);
      if (spec.max !== undefined) v = Math.min(spec.max, v);
      v = Math.round(v);
    } else if (spec.type === 'boolean') {
      v = typeof v === 'boolean' ? v : spec.default;
    } else if (spec.type === 'select') {
      const ok = (spec.choices || []).some((c) => c.value === v);
      if (!ok) v = spec.default;
    } else {
      v = spec.default;
    }
    out[spec.key] = v;
  }
  return out;
}

/**
 * Sala única do host: jogadores, conexões SSE e jogo ativo.
 * Não conhece HTTP: recebe "streams" com o método send(obj) e close().
 */
export class Hub {
  /**
   * @param {object} opts
   * @param {Record<string, any>} opts.games  registro id -> plugin
   * @param {() => number} [opts.random]
   * @param {(msg: string) => void} [opts.log]
   * @param {() => number} [opts.now]  relógio entregue aos jogos em `ctx.now` (padrão Date.now)
   */
  constructor({ games, random = Math.random, log = () => {}, roomName = 'JuntaAí', now = Date.now }) {
    this.games = games;
    this.roomName = cleanName(roomName, MAX_ROOM_NAME) || 'JuntaAí';
    this.random = random;
    this.log = log;
    this.now = now;
    /** @type {Map<string, object>} gameId -> ctx.session (preservado entre endGame/startGame) */
    this.sessions = new Map();
    /** @type {Map<string, {pid:string,id:string,name:string,streams:Set<any>,joinedAt:number}>} pid -> jogador */
    this.players = new Map();
    /** @type {Set<any>} */
    this.hostStreams = new Set();
    this.active = null; // { id, plugin, instance, timers:Set }
    this._seq = 0;
    this._flushScheduled = false;
  }

  // ---------- consultas ----------

  playerByPid(pid) {
    return typeof pid === 'string' ? this.players.get(pid) || null : null;
  }

  playerById(id) {
    for (const p of this.players.values()) if (p.id === id) return p;
    return null;
  }

  publicPlayer(p) {
    return { id: p.id, name: p.name, connected: p.streams.size > 0 };
  }

  publicPlayers() {
    return Array.from(this.players.values())
      .sort((a, b) => a.joinedAt - b.joinedAt)
      .map((p) => this.publicPlayer(p));
  }

  lobby() {
    return {
      roomName: this.roomName,
      players: this.publicPlayers(),
      games: Object.values(this.games).map((g) => ({
        id: g.meta.id,
        name: g.meta.name,
        description: g.meta.description,
        icon: g.meta.icon,
        minPlayers: g.meta.minPlayers,
        maxPlayers: g.meta.maxPlayers,
        options: g.meta.options || [],
      })),
      hostConnected: this.hostStreams.size > 0,
    };
  }

  snapshotFor(viewer) {
    let game = null;
    if (this.active) {
      let view;
      try {
        view = this.active.instance.view(
          viewer.role === 'host' ? { role: 'host' } : { role: 'player', id: viewer.id }
        );
      } catch (err) {
        this.log(`erro em view(): ${err && err.stack}`);
        view = null;
      }
      game = { id: this.active.id, name: this.active.plugin.meta.name, view };
    }
    const you = viewer.role === 'host' ? { role: 'host' } : { role: 'player', id: viewer.id, name: viewer.name };
    return { type: 'state', you, lobby: this.lobby(), game };
  }

  // ---------- jogadores ----------

  uniqueName(name, exceptPid) {
    const taken = new Set();
    for (const p of this.players.values()) if (p.pid !== exceptPid) taken.add(p.name.toLowerCase());
    if (!taken.has(name.toLowerCase())) return name;
    for (let i = 2; ; i++) {
      const suffix = ` (${i})`;
      const candidate = Array.from(name).slice(0, MAX_NAME - suffix.length).join('').trim() + suffix;
      if (!taken.has(candidate.toLowerCase())) return candidate;
    }
  }

  join(rawName, pid) {
    const base = cleanName(rawName);
    if (!base) throw new GameError('Informe um apelido.');
    const existing = this.playerByPid(pid);
    if (existing) {
      if (existing.name !== base) existing.name = this.uniqueName(base, existing.pid);
      this.update();
      return existing;
    }
    const player = {
      pid: randomHex(16),
      id: randomHex(6),
      name: this.uniqueName(base),
      streams: new Set(),
      joinedAt: ++this._seq,
      lastSeen: Date.now(),
      // Entrou mas ainda não abriu o fluxo: conta como desconectado desde já.
      disconnectedAt: Date.now(),
      // Último `connected` avisado aos jogos (onPlayerJoin já leva o valor inicial).
      notifiedConnected: false,
    };
    this.players.set(player.pid, player);
    this.log(`jogador entrou: ${player.name}`);
    if (this.active) this._safe(() => this.active.instance.onPlayerJoin(this.publicPlayer(player)));
    this.update();
    return player;
  }

  removePlayer(player, reason) {
    if (!this.players.has(player.pid)) return;
    this.players.delete(player.pid);
    this.log(`jogador saiu (${reason}): ${player.name}`);
    if (this.active) this._safe(() => this.active.instance.onPlayerLeave(this.publicPlayer(player)));
    for (const s of player.streams) {
      if (reason === 'kick') s.send({ type: 'kicked' });
      s.close();
    }
    player.streams.clear();
    this.update();
  }

  /**
   * Ponto único do aviso `onPlayerStatus` (gancho opcional do jogo): só em transição real de
   * `connected` em relação ao último valor avisado, e nunca para jogador já removido da sala.
   * Chamado por attachPlayer, pelo fim dos fluxos e por sweepStale.
   */
  _notifyStatus(player) {
    if (this.players.get(player.pid) !== player) return;
    const connected = player.streams.size > 0;
    if (player.notifiedConnected === connected) return;
    player.notifiedConnected = connected;
    const instance = this.active && this.active.instance;
    if (instance && typeof instance.onPlayerStatus === 'function') {
      const pub = this.publicPlayer(player);
      this._safe(() => instance.onPlayerStatus(pub));
    }
  }

  /** Gancho opcional `holdsPlayer(id)` do jogo ativo: true = não remover por inatividade. */
  _isHeld(player) {
    const instance = this.active && this.active.instance;
    if (!instance || typeof instance.holdsPlayer !== 'function') return false;
    return this._safe(() => instance.holdsPlayer(player.id)) === true;
  }

  // ---------- conexões ----------

  attachHost(stream) {
    this.hostStreams.add(stream);
    stream.send(this.snapshotFor({ role: 'host' }));
    this.update();
    return () => {
      this.hostStreams.delete(stream);
      this.update();
    };
  }

  attachPlayer(pid, stream) {
    const player = this.playerByPid(pid);
    if (!player) {
      stream.send({ type: 'unknown' });
      stream.close();
      return () => {};
    }
    const wasConnected = player.streams.size > 0;
    player.lastSeen = Date.now();
    player.disconnectedAt = 0;
    player.streams.add(stream);
    stream.send(this.snapshotFor({ role: 'player', id: player.id, name: player.name }));
    this._notifyStatus(player);
    if (!wasConnected) this.update();
    return () => {
      if (!player.streams.delete(stream)) return;
      if (player.streams.size === 0) {
        player.disconnectedAt = Date.now();
        this._notifyStatus(player);
        this.update();
      }
    };
  }

  /** Registra sinal de vida do jogador. Retorna false se o pid não existe. */
  touch(pid) {
    const p = this.playerByPid(pid);
    if (!p) return false;
    p.lastSeen = Date.now();
    return true;
  }

  /**
   * Manutenção periódica dos jogadores:
   *  - fecha conexões sem sinal há mais de `maxAgeMs` (aparelho sumiu sem fechar a conexão);
   *  - remove da sala quem está desconectado há mais de `removeAfter.lobby` (sem jogo) ou
   *    `removeAfter.game` (com jogo — tolera tela bloqueada por mais tempo), exceto quem o jogo
   *    ativo retém pelo gancho opcional `holdsPlayer(id)` (ex.: sentado numa partida em andamento).
   */
  sweepStale(maxAgeMs, now = Date.now(), removeAfter = null) {
    let changed = false;
    for (const p of this.players.values()) {
      if (!p.streams.size || now - (p.lastSeen || 0) <= maxAgeMs) continue;
      const streams = Array.from(p.streams);
      p.streams.clear();
      for (const s of streams) (s.destroy || s.close).call(s);
      p.disconnectedAt = p.disconnectedAt || now;
      this._notifyStatus(p);
      changed = true;
      this.log(`conexão sem sinal encerrada: ${p.name}`);
    }
    if (removeAfter) {
      const limit = this.active ? removeAfter.game : removeAfter.lobby;
      for (const p of Array.from(this.players.values())) {
        if (p.streams.size || !p.disconnectedAt || now - p.disconnectedAt <= limit) continue;
        if (this._isHeld(p)) continue;
        this.removePlayer(p, 'timeout');
        changed = true;
      }
    }
    if (changed) this.update();
  }

  // ---------- difusão ----------

  /** Agenda um envio de `state` para todos (agrupado por ciclo do event loop). */
  update() {
    if (this._flushScheduled) return;
    this._flushScheduled = true;
    setTimeout(() => {
      this._flushScheduled = false;
      this.flush();
    }, 0);
  }

  flush() {
    if (this.hostStreams.size) {
      const snap = this.snapshotFor({ role: 'host' });
      for (const s of this.hostStreams) s.send(snap);
    }
    for (const p of this.players.values()) {
      if (!p.streams.size) continue;
      const snap = this.snapshotFor({ role: 'player', id: p.id, name: p.name });
      for (const s of p.streams) s.send(snap);
    }
  }

  /** Envia `msg` para: undefined = todos, 'host', ou id público de jogador. */
  sendTo(to, msg) {
    if (to === undefined || to === null || to === 'host') {
      for (const s of this.hostStreams) s.send(msg);
    }
    if (to === undefined || to === null) {
      for (const p of this.players.values()) for (const s of p.streams) s.send(msg);
    } else if (to !== 'host') {
      const p = this.playerById(to);
      if (p) for (const s of p.streams) s.send(msg);
    }
  }

  // ---------- jogos ----------

  _safe(fn) {
    try {
      return fn();
    } catch (err) {
      this.log(`erro no jogo: ${err && err.stack}`);
      return undefined;
    }
  }

  /** Objeto `ctx.session` do jogo: um por gameId, vive enquanto a sala existir. */
  _session(gameId) {
    let s = this.sessions.get(gameId);
    if (!s) {
      s = {};
      this.sessions.set(gameId, s);
    }
    return s;
  }

  startGame(gameId, rawOptions) {
    if (this.active) throw new GameError('Já existe um jogo em andamento. Encerre-o primeiro.', 409);
    const plugin = Object.prototype.hasOwnProperty.call(this.games, gameId) ? this.games[gameId] : null;
    if (!plugin) throw new GameError('Jogo não encontrado.', 404);
    const timers = new Set();
    const hub = this;
    const ctx = {
      players: () => hub.publicPlayers(),
      update: () => hub.update(),
      emit: (event, to) => hub.sendTo(to, { type: 'event', gameId, event }),
      toast: (message, level = 'info', to) => hub.sendTo(to, { type: 'toast', message, level }),
      random: () => hub.random(),
      now: () => hub.now(),
      session: this._session(gameId),
      setTimeout: (fn, ms) => {
        const h = setTimeout(() => {
          timers.delete(h);
          hub._safe(fn);
        }, ms);
        timers.add(h);
        return h;
      },
      clearTimeout: (h) => {
        clearTimeout(h);
        timers.delete(h);
      },
    };
    const options = normalizeOptions(plugin.meta.options, rawOptions);
    const instance = plugin.create(ctx, options);
    this.active = { id: gameId, plugin, instance, timers };
    this.log(`jogo iniciado: ${plugin.meta.name}`);
    this.update();
  }

  endGame() {
    if (!this.active) return;
    const { instance, timers, plugin } = this.active;
    for (const h of timers) clearTimeout(h);
    timers.clear();
    if (typeof instance.dispose === 'function') this._safe(() => instance.dispose());
    this.active = null;
    this.log(`jogo encerrado: ${plugin.meta.name}`);
    this.update();
  }

  /**
   * Executa uma ação. `actor` = {role:'host'} ou {role:'player', player}.
   * Lança GameError em caso de recusa.
   */
  action(actor, scope, type, payload) {
    const isHost = actor.role === 'host';
    payload = payload && typeof payload === 'object' ? payload : {};
    if (scope === 'lobby') {
      switch (type) {
        case 'startGame':
          if (!isHost) throw new GameError('Apenas o host pode iniciar jogos.', 403);
          this.startGame(payload.gameId, payload.options);
          return undefined;
        case 'endGame':
          if (!isHost) throw new GameError('Apenas o host pode encerrar jogos.', 403);
          this.endGame();
          return undefined;
        case 'kick': {
          if (!isHost) throw new GameError('Apenas o host pode remover jogadores.', 403);
          const p = this.playerById(payload.playerId);
          if (!p) throw new GameError('Jogador não encontrado.', 404);
          this.removePlayer(p, 'kick');
          return undefined;
        }
        case 'leave':
          if (isHost) throw new GameError('O host não pode sair da sala.');
          this.removePlayer(actor.player, 'leave');
          return undefined;
        default:
          throw new GameError('Ação desconhecida.');
      }
    }
    if (scope === 'game') {
      if (!this.active) throw new GameError('Nenhum jogo em andamento.', 404);
      if (typeof type !== 'string' || !type) throw new GameError('Ação desconhecida.');
      const gameActor = isHost
        ? { role: 'host' }
        : { role: 'player', id: actor.player.id, name: actor.player.name };
      try {
        return this.active.instance.onAction(gameActor, type, payload);
      } finally {
        // Mesmo ações recusadas podem ter mudado estado (ex.: registro de BINGO inválido).
        this.update();
      }
    }
    throw new GameError('Escopo inválido.');
  }

  /** Encerra a sala: avisa todos com `{type:'closed'}` e fecha os fluxos. */
  close() {
    this.endGame();
    const msg = { type: 'closed' };
    for (const s of this.hostStreams) {
      s.send(msg);
      s.close();
    }
    for (const p of this.players.values()) {
      for (const s of p.streams) {
        s.send(msg);
        s.close();
      }
    }
  }
}
