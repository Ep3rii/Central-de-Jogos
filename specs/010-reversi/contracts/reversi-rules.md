# Contrato: módulo de regras do Reversi

Implementa o contrato genérico [turn-rules.md](../../003-jogos-classicos/contracts/turn-rules.md)
em `public/core/games/reversi.js`. Ações, visão da mesa e eventos são os de
[match-protocol.md](../../003-jogos-classicos/contracts/match-protocol.md), **sem acréscimos**: a
jogada é a ação `move` com `{table, move: {cell}}`; não existe ação de passe. Estado e transições:
[data-model.md](../data-model.md).

```js
import { GameError } from '../errors.js';
import { createTurnBasedGame } from '../match/turn-game.js';

export const rules = {
  id: 'reversi',
  seats: 2,
  seatLabels: ['Pretas', 'Brancas'],   // assento 0 = pretas = começa (FR-005)

  init(options, random) {},            // posição inicial (FR-004); não usa random
  turn(state) {},                      // state.next, ou null se state.end
  applyMove(state, seat, move) {},     // coloca, vira, resolve passe/fim; estado NOVO
  outcome(state) {},                   // null | {winner, reason: 'win'|'draw', detail: {counts, end}}
  legalMoves(state, seat) {},          // [{cell}] em ordem de casa; [] fora da vez ou no fim
  viewFor(state, seat) {},             // ver "Visão"; `moves` só para o assento da vez
  howTo(options) {},                   // 5 tópicos em pt-BR (FR-003)
  ai: { levels: ['facil', 'medio', 'dificil'], choose(state, seat, level, random) {} },
};

export const meta = { id: 'reversi', name: 'Reversi', /* … */ color: 'cream', options: [] };
export const create = createTurnBasedGame(rules, meta);
```

Também exportados (puros, para testes e IA): `idx(col, row)`, `coord(cell)` → `"d4"`,
`flipsOf(cells, seat, cell)`, `countOf(cells)`.

## Coordenadas

`cell = (linha − 1) × 8 + coluna`, colunas `a..h` = 0..7, linhas `1..8` de cima para baixo.
`coord(27) === 'd4'`, `coord(28) === 'e4'`, `coord(35) === 'd5'`, `coord(36) === 'e5'`.

## Jogada

| Entrada | Resultado |
| --- | --- |
| partida terminada | `GameError('A partida já terminou.')` |
| `seat ≠ next` | `GameError('Não é a sua vez.')` (a base já recusa antes com a mesma frase) |
| `move` sem `cell` inteiro em 0..63 | `GameError('Escolha uma casa do tabuleiro.')` |
| casa ocupada | `GameError('Essa casa já está ocupada.')` |
| casa vazia sem virada | `GameError('Essa jogada não vira nenhuma peça.')` |
| casa válida | novo estado: peça colocada, **todas** as sequências presas nas 8 direções viradas (sem cadeia), `ply + 1`, `last`, e vez/passe/fim conforme [data-model › Transições](../data-model.md) |

Garantias testadas: `applyMove` não muda o estado recebido; `legalMoves(state, next)` = conjunto
exato das casas que `applyMove` aceita (verificado em posições geradas com semente); as casas
viradas são exatamente `flipsOf` calculado antes da jogada.

## Passe e fim (sem ação do jogador)

- O passe acontece **dentro** da jogada do adversário: depois dela, se quem receberia a vez não tem
  jogada e quem jogou tem, `next` continua com quem jogou e `pass = {seat: quemPassou, ply}`.
- Se nenhum dos dois tem jogada, `end` é preenchido e `outcome` decide pela contagem.
- Como `turn(state)` pode devolver o mesmo assento em seguida, a base agenda de novo o computador
  quando a vez continua com ele (comportamento atual de `cpu.schedule`); nenhuma mudança na base.

## Resultado

```text
{ winner: 0 | 1 | null, reason: 'win' | 'draw',
  detail: { counts: [pretas, brancas], end: 'full' | 'wipeout' | 'blocked' } }
```

## Visão (`table.board`)

```text
{
  cells: (0|1|null)[64],
  next: 0|1,
  counts: [pretas, brancas],
  last: { cell, seat, flips: [casa…] } | null,
  pass: { seat, ply } | null,
  end: null | 'full' | 'wipeout' | 'blocked',
  moves?: [{ cell, flips: [casa…] }]     // só se seat === next e end === null
}
```

## Computador

- `choose` decide a partir de `viewFor(state, seat)` (FR-027), só com o `random` injetado, sem
  relógio; devolve `{cell}` legal; não muda o estado.
- Níveis e orçamentos: [research](../research.md), Decisão 6; resposta total ≤ 2 s com o atraso
  natural da base (400–900 ms; demonstração: passo de ~1 s).
- Ordenação medida conforme [research](../research.md), Decisão 8 (≥ 70% das decididas; 200 partidas
  por par na série completa).

## "Como jogar" (`howTo()`)

1. O tabuleiro tem 8×8 casas e começa com duas peças pretas e duas brancas no centro, em diagonal.
2. As pretas sempre começam. Na revanche, os jogadores trocam de cor, então quem começa inverte.
3. Jogue numa casa vazia que prenda, em linha reta (horizontal, vertical ou diagonal), uma ou mais
   peças do adversário entre a sua peça nova e outra peça sua: todas as peças presas viram para a sua
   cor. As casas onde você pode jogar aparecem marcadas.
4. Se você não tiver nenhuma jogada, a vez passa sozinha para o adversário.
5. A partida termina quando ninguém pode jogar. Vence quem tiver mais peças; com quantidades iguais,
   é empate.

## Metadados (`meta`)

| Campo | Valor |
| --- | --- |
| `id` / `name` | `'reversi'` / `'Reversi'` |
| `icon` | `'⚫'` (reserva; o cartão usa `public/games/reversi/icon.svg`) |
| `description` | "Tabuleiro 8×8: prenda as peças do adversário entre as suas para virá-las. Vence quem terminar com mais peças. Mesas simultâneas, escolha do host ou quem ganha fica." |
| `shortDescription` | "Vire as peças do adversário e termine com mais peças no tabuleiro 8×8." (≤ 90, uma frase) |
| `playersLabel` | "Em duplas por mesa ou contra o computador" |
| `color` | `'cream'` (research.md Decisão 12: vale nas duas ordens de entrega com a 009) |
| `minPlayers` / `maxPlayers` / `options` | `1` / `200` / `[]` |
