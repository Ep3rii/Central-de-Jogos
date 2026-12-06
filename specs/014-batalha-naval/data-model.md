# Data Model: Batalha Naval

Complementa o modelo da base de partidas ([003 › data-model](../003-jogos-classicos/data-model.md):
SessãoDeTurnos, Mesa, Assento, Partida, Placar), que não muda, a não ser pelos campos opcionais
marcados como **novo (base)**. Formatos exatos das jogadas e visões:
[contracts/naval-rules.md](./contracts/naval-rules.md).

## Coordenada

| Campo | Tipo | Regra |
| --- | --- | --- |
| `cell` | inteiro 0..99 | `linha × 10 + coluna`, linha e coluna 0..9, de cima para baixo e da esquerda para a direita. |
| rótulo | texto | Coluna A–J + linha 1–10: `cell 0` = "A1", `cell 42` = "C5", `cell 99` = "J10". Só exibição. |

Vizinhas ortogonais: até 4; vizinhas nas 8 direções: até 8 (sem passar da borda).

## TipoDeNavio (constante `SHIPS`)

| `id` | Nome | Tamanho |
| --- | --- | --- |
| `porta-avioes` | Porta-aviões | 5 |
| `encouracado` | Encouraçado | 4 |
| `cruzador` | Cruzador | 3 |
| `submarino` | Submarino | 3 |
| `destroier` | Destróier | 2 |

Ordem fixa (maior para o menor; empate na ordem acima). Total: 17 casas. Todos os nomes pedem o
artigo "o" ("Afundou o Destróier!").

## NavioPosicionado

| Campo | Tipo | Regra |
| --- | --- | --- |
| `ship` | id de `SHIPS` | Cada id aparece uma vez por frota. |
| `cell` | Coordenada | Primeira casa: a de cima (vertical) ou a da esquerda (horizontal). |
| `dir` | `'h'` \| `'v'` | Horizontal ocupa `cell … cell + tamanho − 1` na mesma linha; vertical, `cell, cell + 10, …`. |

Casas do navio = `shipCells({ship, cell, dir})`. Secreto até afundar; as casas não atingidas são
secretas até o fim da partida com resultado.

## Frota

Lista de exatamente 5 NavioPosicionado, um de cada tipo.

**Validação** (`validateFleet`, host e aparelho; primeira falha vence):

1. formato e composição (5 navios, ids conhecidos e sem repetição, `dir` válido, `cell` 0..99);
2. cada navio dentro da grade;
3. sem casas em comum entre navios;
4. nenhuma casa de um navio entre as 8 vizinhas de uma casa de outro navio.

Mensagens: [research.md › Decisão 8](./research.md#decisão-8--validação-da-frota-e-mensagens).

## Grade de tiros recebidos (pública)

String de 100 caracteres por assento (`grids[s]` = o mar do assento `s`, com os tiros que **ele
recebeu**):

| Caractere | Significado | Transição |
| --- | --- | --- |
| `.` | ainda não atirada | → `o` (tiro sem navio), `x` (tiro em navio que não afundou) ou `#` (tiro que afunda) |
| `o` | água | final |
| `x` | acerto em navio que ainda não afundou | → `#` quando a última casa do navio é atingida |
| `#` | casa de navio afundado | final |

Invariantes: cada `x`/`#` está numa casa de navio da frota do assento; cada `o` não está; as casas
de um navio afundado são todas `#`; nenhum navio não afundado tem casa `#`.

## Tiro (último tiro, `last`)

| Campo | Tipo | Regra |
| --- | --- | --- |
| `by` | 0 \| 1 | Quem atirou. |
| `cell` | Coordenada | Casa atingida na grade do outro assento. |
| `result` | `'agua'` \| `'acerto'` \| `'afundou'` | Resultado decidido pelo host. |
| `ship` | id \| ausente | **Só** quando `result === 'afundou'`. |

Público. O histórico de tiros não é guardado à parte: as grades já contêm tudo o que é público; a
base guarda `match.history` (com as jogadas, inclusive frotas) só no host, e ele nunca entra em visão.

## EstadoNaval (estado da regra, dentro de `Partida.state`; só no host)

| Campo | Tipo | Regra |
| --- | --- | --- |
| `phase` | `'placement'` \| `'battle'` | Começa em `placement`. |
| `ready` | `[bool, bool]` | Assento pronto (frota confirmada). |
| `fleets` | `[Frota \| null, Frota \| null]` | Última frota enviada por cada assento; fixa a partir de `battle`. |
| `grids` | `[string, string]` | Grades de tiros recebidos (acima). |
| `sunk` | `[[NavioPosicionado], [NavioPosicionado]]` | Navios afundados de cada assento, na ordem em que afundaram. |
| `next` | 0 \| 1 | Assento que atira; o assento 0 começa a batalha. |
| `last` | Tiro \| null | Último tiro aceito. |

Derivados (não guardados): `remaining[s]` = ids de `SHIPS` fora de `sunk[s]`; `stats[s]` =
`{ shots: casas ≠ '.' em grids[1 − s], hits: casas 'x' ou '#' em grids[1 − s] }`.

## Partida (base) — campos novos

| Campo | Tipo | Regra |
| --- | --- | --- |
| `waiting` **novo (base)** | número[] | `rules.waitingOn(state)` depois de cada jogada; `[]` no fim. Só existe quando a regra tem o gancho. |

`turn` continua: `null` no posicionamento, `next` na batalha, `null` no fim.

## Visão (o que cada destinatário recebe em `table.board`)

| Destinatário | `seat` do `viewFor` | Conteúdo |
| --- | --- | --- |
| Adversário, espectadores, tela do host | outro assento ou `null` | **Pública**: `phase`, `ready`, `next` (batalha), `grids`, `sunk`, `remaining`, `last`, `stats`, `fleets` (só revelado). |
| Jogador | o próprio assento | Pública + `mine` (a própria frota ou `null`). |
| Tela do host, mesa de demonstração | `null` com `info.kind = 'demo'` | Pública + `fleets` sempre. |

`fleets` (as duas frotas) só aparece quando `info.kind === 'demo'` ou `info.outcome` existe com
`reason !== 'aborted'`; caso contrário o campo vale `null`. A visão do adversário é exatamente a
visão pública (o assento só muda `mine`).

A visão da mesa (base) ganha `waiting` **novo (base)** (cópia de `match.waiting`), só nos jogos com o
gancho; no posicionamento ela é a lista de quem ainda não está pronto, o que já é público.

## RascunhoDePosicionamento (só no aparelho do jogador, `placement.js`)

| Campo | Tipo | Regra |
| --- | --- | --- |
| `placed` | NavioPosicionado[] | Navios já confirmados no rascunho (válidos entre si). |
| `selected` | id \| null | Navio escolhido para a prévia. |
| `preview` | `{ship, cell, dir}` \| null | Posição em ajuste. |
| `reason` | texto \| null | Motivo da prévia inválida (mensagens da Decisão 8). |

Operações puras (cada uma devolve um rascunho novo): `select`, `tapCell` (cria a prévia já dentro da
grade, ou pega um navio colocado), `rotate`, `nudge(dir)`, `confirm` (só com `reason === null`),
`remove`, `clear`, `randomize(random)`, `missing()` → "Faltam N navios" / "Falta 1 navio" / `null`,
`toFleet()` (só com os 5). Vive na memória da página, por mesa; é descartado quando a mesa muda ou
uma nova partida começa na mesa; é recarregado de `mine` quando o jogador volta a editar.

## Transições

```text
            (init; revanche; nova partida)
                      │
                      ▼
 ┌────────────── placement ───────────────┐
 │ ready(s, frota válida): ready[s]=true   │
 │ unready(s): ready[s]=false              │
 │ waiting = assentos com ready=false      │
 └──────────┬─────────────────────────────┘
            │ ready[0] && ready[1]
            ▼
 ┌──────────────── battle ────────────────┐
 │ shot(next, cell livre): grade do outro  │
 │   '.'→'o' | '.'→'x' | navio todo → '#'  │
 │ next = 1 − next (sempre)                │
 │ waiting = [next]                        │
 └──────────┬─────────────────────────────┘
            │ todos os navios de s afundados
            ▼
   fim (outcome da regra: winner 1−s, 'win')        → frotas reveladas
   fim pela base: resign | abandono | claimed       → frotas reveladas
   fim pela base: aborted (rodada/modo/fila/cpu)    → nada revelado
   jogo encerrado pelo host / sala acaba            → sessão descartada, nada revelado
```

Desistência, abandono e reivindicação valem nas duas fases. A revanche só existe depois de um fim
com resultado (regra da base) e começa de novo em `placement` com `init` (frotas vazias) e os
jogadores trocados de assento, logo quem começa a batalha inverte.

## Placar

Sem mudança: a Batalha Naval conta vitórias e derrotas entre jogadores, as partidas contra o
computador em `vsCpu`, e a demonstração não conta. Não há empate. Tiros, acertos e pontaria não vão
ao placar.
