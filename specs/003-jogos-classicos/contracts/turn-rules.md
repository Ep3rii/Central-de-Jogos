# Contrato: módulo de regras de jogo de turnos

Cada jogo de turnos (Jogo da Velha agora; Quatro em Linha, Reversi, Damas, Batalha Naval, Xadrez
depois) escreve **apenas** este módulo, em `public/core/games/<id>.js`. A base de partidas
(`public/core/match/`) o transforma num plugin comum (contrato
`specs/001-central-jogos-bingo/contracts/game-plugin.md`) com mesas, modos, espectadores, placar,
reconexão e computador.

```js
import { createTurnBasedGame } from '../match/turn-game.js';
import { GameError } from '../errors.js';

export const rules = {
  id: 'velha',
  seats: 2,                         // assentos por mesa
  seatLabels: ['X', 'O'],           // marca de cada assento (o assento 0 começa)
  // `init` sempre começa pelo assento 0; inverter quem começa (revanche) é trabalho da base,
  // trocando os jogadores de assento.

  /** Estado inicial. `random()` em [0,1) — único sorteio permitido. */
  init(options, random) {},

  /** Índice do assento da vez, ou null se a partida terminou. */
  turn(state) {},

  /** Aplica a jogada; devolve um estado NOVO. Lança GameError(msg pt-BR) se ilegal. */
  applyMove(state, seat, move) {},

  /** null (em andamento) ou { winner: índice | null (empate), reason, detail? }. */
  outcome(state) {},

  /** Lista de jogadas legais do assento (usada pela IA e por testes). */
  legalMoves(state, seat) {},

  /** Visão do estado para `seat` (índice) ou `null` = pública (espectadores e host). */
  viewFor(state, seat) {},

  /** Tela "Como jogar" (FR-010): tópicos curtos em pt-BR; pode citar as opções escolhidas. */
  howTo(options) {},

  /** Adversário computador. Pode devolver a jogada ou uma Promise dela. */
  ai: {
    levels: ['facil', 'medio', 'dificil'],
    choose(state, seat, level, random) {},
  },
};

export const meta = { id: 'velha', name: 'Jogo da Velha', icon: '❌', description: '…', minPlayers: 1, maxPlayers: 200, options: [] };
export const create = createTurnBasedGame(rules, meta);
```

## Regras obrigatórias

- `applyMove` **nunca** muda o estado recebido e só usa o `random` injetado (determinismo nos testes).
- Mensagens de erro em português, curtas e exibíveis (FR-003).
- `viewFor(state, null)` não pode conter nada secreto de nenhum assento (FR-005). Para jogos sem
  informação oculta, pode devolver o próprio estado.
- `ai.choose` só usa o que `viewFor(state, seat)` revelaria a um humano naquele assento (FR-010c).
- `legalMoves` precisa ser coerente com `applyMove` (testado automaticamente).
- Todo jogo fornece `howTo` (FR-010).
