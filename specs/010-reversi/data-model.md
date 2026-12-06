# Data Model: Reversi

Tudo vive na memória do host enquanto a sala existe (sem persistência). Sessão, Mesa, Assento,
Partida, placar e demonstração são os da base de partidas
([003 › data-model](../003-jogos-classicos/data-model.md)) e **não ganham campos**. Abaixo, só o
estado do Reversi (o `match.state` de cada Partida) e o que dele sai na visão.

## EstadoReversi (`match.state`)

Objeto serializável, nunca alterado no lugar: `applyMove` devolve um estado novo.

| Campo | Tipo | Regras |
| --- | --- | --- |
| `cells` | `(0 \| 1 \| null)[64]` | Linha a linha, de cima para baixo; `índice = (linha − 1) × 8 + coluna` (a–h = 0–7). `0` = preta (assento 0), `1` = branca (assento 1). Início: 27 (d4) e 36 (e5) = 1; 28 (e4) e 35 (d5) = 0; resto `null` (FR-004). |
| `next` | `0 \| 1` | Assento da vez. Começa em `0` (pretas, FR-005). Depois de uma jogada, ver "Transições". Sem significado quando `end ≠ null`. |
| `ply` | int ≥ 0 | Jogadas feitas (passes não contam). Começa em 0. |
| `last` | `{ cell, seat, flips: int[] } \| null` | Última jogada: casa, quem jogou e casas viradas (em ordem de distância, para a animação). `null` no início (FR-017). |
| `pass` | `{ seat, ply } \| null` | O assento `seat` ficou sem jogada logo após a jogada número `ply`; a vez voltou a quem jogou. Some (`null`) na jogada seguinte (FR-009). |
| `end` | `null \| 'full' \| 'wipeout' \| 'blocked'` | Motivo do fim por regra: 64 peças; uma cor sem peças; casas vazias e ninguém joga (inclui dois passes seguidos) (FR-010). |

**Invariantes**

- `count(0) + count(1) = 4 + ply` (cada jogada acrescenta exatamente uma peça).
- `end = null` ⇒ o assento `next` tem ao menos uma jogada legal.
- `end ≠ null` ⇒ nenhum assento tem jogada legal.
- `pass ≠ null` ⇒ `pass.seat ≠ next` e `pass.seat` não tem jogada legal.
- Toda casa em `last.flips` tem a cor de `last.seat`.

**Valores derivados** (não guardados): `counts = [peças pretas, peças brancas]`; `legalMoves(seat)`;
`flipsOf(cells, seat, cell)` (mesma assinatura do contrato de regras).

### Transições (`applyMove(state, seat, {cell})`)

```text
recusas (GameError, estado não muda):
  end ≠ null                       → "A partida já terminou."
  seat ≠ next                      → "Não é a sua vez."          (a base recusa antes)
  cell fora de 0..63 / não inteiro → "Escolha uma casa do tabuleiro."
  cells[cell] ≠ null               → "Essa casa já está ocupada."
  flipsOf(cells, seat, cell) vazio → "Essa jogada não vira nenhuma peça."

aceita:
  cells' = cells com cell = seat e cada casa de flips = seat
  ply' = ply + 1; last' = {cell, seat, flips}
  o = 1 − seat
  se o tem jogada em cells'            → next' = o,    pass' = null,           end' = null
  senão se seat tem jogada em cells'   → next' = seat, pass' = {seat: o, ply'}, end' = null
  senão                                → end' = 'full'    se 64 peças
                                         'wipeout' se count(o) = 0 ou count(seat) = 0
                                         'blocked' caso contrário
                                         pass' = null
```

Estado da Partida (base) a partir do estado do Reversi:

```text
em andamento (turn = next) ──jogada aceita──▶ em andamento (turn = o | seat)
          │                                   │
          └──────────── jogada que zera opções dos dois ──▶ terminada (outcome por contagem)
em andamento ──resign / abandono / claimed / aborted (base)──▶ terminada
```

## ResultadoReversi (`rules.outcome(state)`)

| Situação | `winner` | `reason` | `detail` |
| --- | --- | --- | --- |
| `end = null` | — | — | `outcome` devolve `null` |
| `end ≠ null`, contagens diferentes | assento com mais peças | `'win'` | `{ counts: [p, b], end }` |
| `end ≠ null`, contagens iguais | `null` | `'draw'` | `{ counts: [p, b], end }` |

Casas vazias não somam para ninguém (FR-010). Desistência, abandono, reivindicação e encerramento
sem resultado continuam sendo da base (`resign`, `abandono`, `claimed`, `aborted`); nesses casos a
contagem exibida é a do tabuleiro no momento (FR-011).

## VisãoReversi (`rules.viewFor(state, seat)` → `table.board`)

| Campo | Para quem | Conteúdo |
| --- | --- | --- |
| `cells` | todos | cópia de `state.cells` |
| `next` | todos | assento da vez (ou o último, se terminou) |
| `counts` | todos | `[pretas, brancas]` (FR-013) |
| `last` | todos | cópia de `state.last` |
| `pass` | todos | cópia de `state.pass` |
| `end` | todos | `state.end` |
| `moves` | **só** quando `seat === next` e `end = null` | `[{ cell, flips: int[] }]`, em ordem de casa (FR-014, FR-015) |

A visão pública (`seat = null`: host e espectadores) e a do adversário nunca têm `moves`. Não há
informação oculta no Reversi; `moves` é omitido só para não oferecer jogadas a quem não pode jogar.

## Jogada (`move`)

| Campo | Tipo | Regras |
| --- | --- | --- |
| `cell` | int 0..63 | Casa vazia com pelo menos uma virada para o assento da vez (FR-006). |

## Computador (`rules.ai`)

| Campo | Valor |
| --- | --- |
| `levels` | `['facil', 'medio', 'dificil']` |
| `choose(state, seat, level, random)` | devolve `{cell}` legal a partir de `viewFor(state, seat)`; `null` se não houver jogada (a base não chama nesse caso, porque a vez nunca fica com quem não tem jogada). |

Parâmetros por nível (detalhes em [research](./research.md), Decisão 6):

| Nível | Busca | Avaliação | Orçamento |
| --- | --- | --- | --- |
| `facil` | nenhuma: 60% sorteio, 40% a que mais vira | — | 1 geração de jogadas |
| `medio` | 2 meios-lances, sorteio entre as até 3 pontos da melhor | tabela posicional | ≤ ~1 000 nós |
| `dificil` | alfa-beta, aprofundamento iterativo até 8; final exato com ≤ 12 vazias | tabela + mobilidade + cantos | 40 000 nós por decisão |

## Estado do cliente (só no aparelho; nunca vai à rede)

| Campo | Tipo | Regras |
| --- | --- | --- |
| `cellPx` | número | Largura medida de uma casa; `needsConfirm = cellPx < 44` (FR-016). |
| `selected` | int \| null | Casa marcada escolhida e ainda não confirmada; descartada quando a visão nova não tem mais essa casa em `moves`, quando a mesa muda, ao reconectar e ao perder a vez. |
| `pending` | `{cell, seat}` \| null | Jogada enviada sem resposta (otimista; desfeita se recusada). Bloqueia novo envio. |
| `shown` | `(0\|1\|null)[64]` \| null | Última pintura, para animar só o que mudou (primeira pintura e troca de mesa não animam). |
| `announcedPly` | int \| null | Último `ply`/passe anunciado ao leitor de tela, para não repetir anúncios. |
