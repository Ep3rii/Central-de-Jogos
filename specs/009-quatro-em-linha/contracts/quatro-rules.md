# Contrato: módulo de regras do Quatro em Linha

Arquivo: `public/core/games/quatro.js`. Implementa o contrato genérico
[turn-rules](../../003-jogos-classicos/contracts/turn-rules.md) e é transformado em plugin por
`createTurnBasedGame(rules, meta)` (`public/core/match/turn-game.js`). Estado, jogada e resultado:
[data-model.md](../data-model.md).

## Exportações

```js
import { GameError } from '../errors.js';
import { createTurnBasedGame } from '../match/turn-game.js';

export const COLS = 7, ROWS = 6;

export const rules = {
  id: 'quatro',
  seats: 2,
  seatLabels: ['Laranja', 'Amarelo'],      // o assento 0 (Laranja) sempre começa

  init(options, random) {},                 // grade vazia, next 0, moves 0, last null, winCells null
  turn(state) {},                           // null se terminou, senão state.next
  applyMove(state, seat, move) {},          // move = { col: 0..6 }; estado NOVO ou GameError
  outcome(state) {},                        // null | { winner, reason: 'win'|'draw', detail }
  legalMoves(state, seat) {},               // [{col}] das colunas com topo livre, ou []
  viewFor(state, seat) {},                  // cópia de { cells, next, moves, last, winCells }
  howTo(options) {},                        // 5 tópicos em pt-BR (data-model › "Como jogar")
  ai: {
    levels: ['facil', 'medio', 'dificil'],
    choose(state, seat, level, random) {},  // { col } legal, síncrono, sem relógio
  },
};

/** "Coluna 4, 2 casas livres" | "Coluna 4, 1 casa livre" | "Coluna 4, cheia". */
export function columnLabel(state, col) {}

/** "Laranja jogou na coluna 4, linha 2 de baixo para cima." (a partir de state.last). */
export function moveAnnouncement(state, seatLabels) {}

export const meta = { id: 'quatro', name: 'Quatro em Linha', /* … data-model › Ficha */ };
export const create = createTurnBasedGame(rules, meta);
```

## Regras obrigatórias (além das do contrato genérico)

- `applyMove` valida na ordem: terminada → vez → coluna válida → coluna cheia, com as mensagens
  exatas do data-model; nunca muda o estado recebido; não usa `random`.
- A peça ocupa a casa livre mais baixa (maior índice de linha) da coluna.
- `winCells` contém **todas** as casas das sequências de 4 ou mais, nas 4 direções, que passam pela
  última peça (linhas de 5+ inteiras; linhas duplas unidas), ordenadas e sem repetição.
- `outcome` dá vitória antes de empate: a 42ª peça que forma linha é vitória.
- `legalMoves(state, seat)` é coerente com `applyMove` (toda jogada listada é aceita e toda coluna
  não listada é recusada) — testado em posições aleatórias.
- `viewFor` é igual para todos os assentos e para `null` (sem informação oculta), e sempre cópia.

## Computador (`ai.choose`)

Algoritmos e medição: [research.md](../research.md), Decisões 5 e 6. Garantias testáveis:

| Garantia | Fácil | Médio | Difícil |
| --- | --- | --- | --- |
| Só jogadas legais | ✅ | ✅ | ✅ |
| Completa vitória imediata | ~50% (40–60% em 1 000 sorteios) | 100% | 100% |
| Bloqueia ameaça imediata única (sem vitória própria) | só por acaso (0% < x < 40%) | 100% | 100% |
| Evita coluna que entrega a vitória (quando há outra) | não | 100% | 100% |
| Busca | nenhuma (sorteio com peso no centro) | negamax prof. 2 + margem de sorteio | alfa-beta iterativo, prof. ≤ 8, ≤ 150 000 nós |
| Ordenação (≥ 70% das decididas, semente fixa) | — | vence o fácil (N = 200) | vence o médio e o fácil (N = 40 cada) |
| Tempo de `ai.choose` (dev) | ≪ 1 100 ms | ≪ 1 100 ms | < 1 100 ms, meta ≤ 300 ms |
| Tempo de `ai.choose` (aparelho de referência) | — | — | ≤ 500 ms (busca síncrona: bloqueia o host enquanto pensa) |
| Variedade (FR-015) | sorteio | ≥ 10 sequências distintas em 20 partidas | ≥ 3 em 10 partidas (abertura variada) |

- Decide só pelo que `viewFor(state, seat)` mostra (o mesmo resultado a partir do estado ou da visão).
- Usa apenas o `random` recebido; mesma entrada e mesma sequência de sorteios → mesma jogada.
- É **síncrono**: o `cpu.js` não interrompe uma busca lenta (a jogada de reserva sorteada só entra
  quando `choose` lança erro, devolve `null` ou jogada ilegal). O limite de tempo vem do teto de
  nós determinístico (research.md, Decisões 5, 6 e 15).
- Devolve `null` se a partida terminou ou não há coluna livre (a base trata).

## Integração com a base (sem mudança nela)

- Ação do jogador: `move` com `payload: { table, move: { col } }`
  ([match-protocol](../../003-jogos-classicos/contracts/match-protocol.md)).
- Erros de `applyMove` voltam como `400` com a mensagem em pt-BR e aparecem como aviso no cliente.
- Eventos `moved`, `finished`, `round`, `left`, placar, modos, revanche, reconexão, demonstração:
  exatamente como no Jogo da Velha.
