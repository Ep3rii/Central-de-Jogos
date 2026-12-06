# Data Model: Quatro em Linha

Tudo vive na memória do host enquanto a sala existe (sem persistência). Mesa, Assento, Partida,
Sessão de turnos e Placar são os da base de partidas, **sem mudança**:
[003 › data-model](../003-jogos-classicos/data-model.md). Este documento define só o que é do
Quatro em Linha.

## Constantes

| Nome | Valor | Uso |
| --- | --- | --- |
| `COLS` | 7 | Colunas, numeradas 0..6 da esquerda para a direita (na tela: 1..7). |
| `ROWS` | 6 | Linhas, numeradas 0..5 **de cima para baixo** (na tela e nos anúncios: "linha 1" = a de baixo). |
| `CELLS` | 42 | Casas; índice `i = linha × 7 + coluna`. |
| `CONNECT` | 4 | Peças em linha para vencer. |
| `DIRECTIONS` | `[[0,1],[1,0],[1,1],[1,-1]]` | Horizontal, vertical, diagonal ↘, diagonal ↗ (Δlinha, Δcoluna). |

## EstadoQuatro (`state` da Partida; `rules.init` devolve o inicial)

| Campo | Tipo | Regras |
| --- | --- | --- |
| `cells` | `(0 \| 1 \| null)[42]` | Assento dono de cada casa; `null` = vazia. Invariante de gravidade: se a casa `(l, c)` tem peça e `l < 5`, a casa `(l + 1, c)` também tem. |
| `next` | `0 \| 1` | Assento da vez; começa sempre 0 (Laranja). Depois de uma jogada, `1 − assento`. |
| `moves` | int 0..42 | Peças na grade; igual ao número de casas não nulas. |
| `last` | `{col, row} \| null` | Casa da última peça (para animação, anúncio e checagem de vitória). `null` no início. |
| `winCells` | `int[] \| null` | Índices (crescentes, sem repetição) de todas as peças das linhas de 4+ formadas pela última jogada; `null` se não houve vitória. |

Estado inicial: `cells` 42 × `null`, `next: 0`, `moves: 0`, `last: null`, `winCells: null`.
`init(options, random)` não sorteia nada (as cores são sorteadas pela base ao sentar os jogadores).

## Jogada

| Campo | Tipo | Regras |
| --- | --- | --- |
| `col` | int | 0..6. A peça vai para a maior linha `l` com `cells[l × 7 + col] === null`. |

**Validação** (`applyMove(state, seat, move)`, nesta ordem; erro = `GameError` com a mensagem):

| Condição | Mensagem |
| --- | --- |
| `outcome(state) !== null` | "A partida já terminou." |
| `seat !== state.next` | "Não é a sua vez." |
| `move` ausente, sem `col`, ou `move.col` não é inteiro em 0..6 | "Escolha uma coluna da grade." |
| `cells[col]` (linha 0) ocupada | "Coluna cheia." |

Recusa nunca muda o estado (FR-003). Aceite devolve estado novo com a peça, `moves + 1`, `last`,
`next` trocado e `winCells` recalculado (Decisão 4 do [research](./research.md)).

## Resultado (`outcome(state)`)

| Situação | Valor |
| --- | --- |
| Em andamento | `null` |
| `winCells` não nulo | `{ winner: cells[winCells[0]], reason: 'win', detail: { winCells, lines: n } }` — `lines` = quantas direções formaram linha (1 ou mais). |
| `moves === 42` sem `winCells` | `{ winner: null, reason: 'draw', detail: { full: true } }` |

Motivos da base (`resign`, `abandono`, `claimed`, `aborted`) são aplicados pela base, não pelas
regras, e seguem o placar da 003 sem mudança.

`turn(state)` = `null` se há resultado, senão `next`. `legalMoves(state, seat)` = `[]` se há
resultado ou não é a vez; senão `{col}` de cada coluna com a casa do topo vazia, da esquerda para a
direita.

## Visão (`viewFor(state, seat)`)

Sem informação oculta: para qualquer `seat` (inclusive `null`), uma **cópia** de
`{cells, next, moves, last, winCells}`. Chega ao cliente como `table.board` (contrato
[match-protocol](../003-jogos-classicos/contracts/match-protocol.md)).

## Assentos (`seatLabels`)

| Índice | Rótulo | Peça na tela | Começa |
| --- | --- | --- | --- |
| 0 | `Laranja` | disco liso, `--q-piece-a` (papel `--piece-a` da 007, reserva `--orange`) | Sim (primeira partida de cada dupla: assentos sorteados pela base; revanche: jogadores trocam de assento) |
| 1 | `Amarelo` | disco com anel interno vazado (≈ 45% do diâmetro, na cor da casa `--q-cell`), `--q-piece-b` (papel `--piece-b` da 007, reserva `--sun`) | Não |

## Nível do computador e estado interno da IA

| Campo | Tipo | Regras |
| --- | --- | --- |
| `level` | `'facil' \| 'medio' \| 'dificil'` | Vem do assento (`cpuLevel`), como no Jogo da Velha. |
| Grade de busca | colunas + alturas (interno) | Montada a partir de `viewFor(state, seat)` a cada escolha; descartada no fim. |
| Tabela de transposição | `Map` (interno, só difícil) | Chave = grade + vez; limpa a cada escolha. |
| Teto | profundidade máx. 8, 150 000 nós (ponto de partida) | Determinístico; calibrável só para baixo (research, Decisão 5). É o que limita o tempo: a busca é síncrona e o `cpu.js` não a interrompe; metas ≤ 300 ms (dev) e ≤ 500 ms (aparelho de referência). |

`ai.choose(state, seat, level, random)` devolve `{col}` legal ou `null` se não há jogada (partida
terminada). Não muda o estado recebido e não usa relógio.

## Ficha do catálogo (`meta`)

| Campo | Valor |
| --- | --- |
| `id` | `quatro` |
| `name` | Quatro em Linha |
| `icon` | `🟠` (reserva; o cartão usa `public/games/quatro/icon.svg`) |
| `description` | Solte peças na grade 7×6 e forme quatro em linha antes do adversário. Mesas simultâneas, escolha do host ou quem ganha fica. |
| `playersLabel` | Em duplas por mesa ou contra o computador |
| `shortDescription` | Solte as peças e forme quatro em linha antes do adversário. (≤ 90 caracteres, uma frase) |
| `color` | `mint` |
| `minPlayers` / `maxPlayers` | 1 / 200 (como o Jogo da Velha) |
| `options` | `[]` |

## "Como jogar" (`howTo()`)

Tópicos curtos (FR-022, US3 cenário 4), em pt-BR:

1. Dois jogadores se revezam soltando uma peça por vez numa grade de 7 colunas e 6 linhas: um com a
   cor laranja, o outro com a amarela.
2. Toque numa coluna: a peça cai até a casa livre mais baixa. Coluna cheia não aceita peça.
3. Vence quem formar primeiro quatro peças da sua cor em linha: na horizontal, na vertical ou na
   diagonal.
4. Se as 42 casas forem preenchidas sem ninguém fazer quatro em linha, a partida empata.
5. A laranja sempre começa. Na revanche, os jogadores trocam de cor, então quem começa inverte.

## Transições da partida

```text
init ──applyMove (sem linha, moves < 42)──▶ em andamento (next alterna)
  em andamento ──applyMove forma 4+──▶ finished {reason: 'win'}
  em andamento ──applyMove com moves = 42 sem linha──▶ finished {reason: 'draw'}
  em andamento ──base: resign / abandono / claimed / aborted──▶ finished (motivo da base)
finished ──revanche aceita (base)──▶ init com assentos trocados
```
