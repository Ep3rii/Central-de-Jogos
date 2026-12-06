# Data Model: Dominó

Tudo vive na memória do host enquanto a sala existe (sem persistência). Identificadores de jogador
são os ids públicos da central. As entidades da base de partidas (SessãoDeTurnos, Mesa, Assento,
Partida, Placar) estão em [003 › data-model](../003-jogos-classicos/data-model.md); abaixo só o que
esta feature acrescenta a elas (extensão genérica, FR-028) e o estado das regras do Dominó.

## 1. Extensão da base de partidas (genérica)

### Mesa (campos novos)

| Campo | Tipo | Regras |
| --- | --- | --- |
| `seats` | Assento[] | Tamanho **por mesa**, entre `rules.minSeats` e `rules.seats` (antes: sempre `rules.seats`). |
| `teams` | `[[assento, assento], [assento, assento]] \| null` | `rules.teamSeats(seats.length)`; `null` quando o jogo não tem duplas ou a mesa não tem 4. |

### Partida (campos novos, só com `rules.absence === 'skip'`)

| Campo | Tipo | Regras |
| --- | --- | --- |
| `expired` | assento[] | Prazo de 5 min vencido; sai quando o jogador reconecta. |
| `out` | assento[] | Saiu da sala, foi removido ou desistiu; fica até o fim da partida. |
| `pause` | `{until: ms, ready: id[]} \| null` | Intervalo entre rodadas (`rules.interval`); `ready` = quem tocou "Próxima rodada". |

`away = expired ∪ out` é o que as regras recebem em `setAway`. Com `absence: 'claim'` (padrão),
nada disso existe e a Partida é a da 003.

### Resultado (`outcome`) normalizado

| Campo | Tipo | Regras |
| --- | --- | --- |
| `winners` | assento[] | Novo. Vazio = empate/sem vencedor. Se as regras só devolvem `winner`, vira `[winner]`. |
| `winner` | assento \| null | Mantido por compatibilidade: `winners[0]` ou `null`. |
| `reason` | `win \| draw \| resign \| abandono \| claimed \| aborted` | Como na 003. |
| `detail` | objeto \| null | Do jogo (no Dominó: modo, placar final). |

### Placar da sessão

`recordResult` usa `winners`: V para cada assento humano em `winners`, D para os demais assentos
humanos da mesa (inclusive quem saiu: abandono conta como derrota, spec Edge Cases). Sem empate de
partida no Dominó. `aborted` não conta (inalterado).

### Ações novas

| Quem | `type` | Quando vale |
| --- | --- | --- |
| host | `startRound {players, teams?}` | Modo `host` com `players` de 2 a `seats` ids conectados e distintos; `pair` continua aceito. |
| host | `redrawTeams {table}` | Mesa com duplas e partida terminada; sorteia os assentos de novo. |
| jogador | `ready {table}` | Partida em `pause`; jogador sentado e fora de `out`. |

Detalhes e mensagens: [contracts/match-multiseat.md](./contracts/match-multiseat.md).

## 2. Regras do Dominó (estado em `public/core/games/domino.js`)

### Peça

`[a, b]` com `0 ≤ b ≤ a ≤ 6` (forma canônica). 28 peças distintas. `valor = a × b` (FR-014); carroça
quando `a === b`. Texto acessível: `"seis e cinco"`, carroças `"carroça de três"`, branco = `"branco"`.

### Estado (`state`, nunca enviado a clientes)

| Campo | Tipo | Regras |
| --- | --- | --- |
| `n` | 2 \| 3 \| 4 | Assentos da mesa (`setup.seats`). |
| `teams` | `[[0, 2], [1, 3]] \| null` | Só com `n === 4`. |
| `sides` | assento[][] | Lados que vencem e pontuam juntos: as duplas, ou `[[0], [1], …]`. |
| `goal` | `'6-rodadas' \| '100-pontos'` | Opção `alvo` (padrão `'6-rodadas'`). |
| `deal` | int ≥ 1 | Rodada atual da partida. |
| `phase` | `'playing' \| 'pause' \| 'over'` | Ver transições. |
| `hands` | Peça[][] | Uma mão por assento. |
| `pile` | Peça[] | Monte em ordem sorteada; compra-se de `pile[0]`. Vazio com `n === 4`. |
| `line` | `{a, b, by}[]` | Peças orientadas da ponta esquerda para a direita: `line[i].b === line[i+1].a`; `by` = assento que jogou. |
| `next` | assento \| null | Vez; `null` fora de `playing`. |
| `opening` | Peça \| null | Peça obrigatória da primeira jogada da primeira rodada; `null` depois da abertura ou quando livre. |
| `last` | assento \| null | Quem fez a última jogada (para "quem trancou"). |
| `away` | assento[] | Recebido da base em `setAway`. |
| `log` | Evento[] | Últimos 12 eventos públicos, com `seq` crescente. |
| `drawn` | `{seat, tile} \| null` | Última compra (só aparece na visão do próprio comprador). |
| `wins` | int[] | Rodadas vencidas por lado (modo "6 rodadas"). |
| `points` | int[] | Pontos por lado (modo "100 pontos"). |
| `reveal` | FimDeRodada \| null | Preenchido no fim de cada rodada; mantido durante `pause` e `over`. |
| `starter` | assento \| null | Quem começa a próxima rodada (calculado no fim da rodada). |
| `result` | `{winners, reason: 'win', detail} \| null` | Fim da partida. |

### Evento (registro público)

| `type` | Campos | Texto anunciado |
| --- | --- | --- |
| `play` | `seat, tile, end` | "Ana jogou seis e cinco." |
| `buy` | `seat` (sem peça) | "Bruno comprou uma peça." |
| `pass` | `seat` | "Carla passou." |
| `skip` | `seat` | "Diego foi pulado." |
| `end` | `reason, side` | "Ana bateu." / "Jogo trancado." / "Jogo trancado empatado." |

### FimDeRodada (`reveal`)

| Campo | Tipo | Regras |
| --- | --- | --- |
| `reason` | `'batida' \| 'trancado' \| 'trancado-empate'` | FR-015. |
| `by` | assento | Quem bateu ou quem trancou (última jogada). |
| `side` | índice de lado \| null | Lado vencedor; `null` no empate. |
| `hands` | `{tile, value}[][]` | Todas as mãos, com o valor de cada peça. |
| `totals` | int[] | Total por assento. |
| `sideTotals` | int[] | Total por lado (dupla = soma das duas mãos). |
| `gained` | int | Pontos ganhos pelo lado vencedor (soma dos outros lados; 0 sem vencedor). Mostrado nos dois modos; só soma no "100 pontos". |
| `counted` | `{seat, tile, value}[]` | Peças contadas para o vencedor (mãos dos adversários; parceiro excluído). |

### Validação das jogadas (ordem das recusas)

1. Partida encerrada → "Esta partida já terminou." (base) · fora da vez → "Não é a sua vez." (base).
2. `phase !== 'playing'` → "A rodada terminou; aguarde a próxima."
3. `move.type` desconhecido → "Jogada inválida."
4. `play`: peça fora da mão → "Essa peça não está na sua mão."; abertura obrigatória diferente →
   "Comece com o 6|6." (ou a peça obrigatória); não encaixa → "Essa peça não encaixa."; encaixa nas
   duas pontas com resultados diferentes e sem `end` válido → "Escolha a ponta."
5. `buy`: `n === 4` → "Com 4 jogadores não há monte."; tem peça que encaixa → "Você tem peça para
   jogar."; monte vazio → "O monte acabou."

### Transições

```text
init ──► playing (deal 1, abertura obrigatória)
playing ──play/buy──► playing                         (vez seguinte com passes/pulos automáticos)
playing ──batida | trancado──► pause                  (reveal, placar da partida atualizado)
playing ──batida | trancado + meta atingida──► over   (result: vencedor da partida)
pause ──resume(random) [15 s ou todos prontos]──► playing (deal + 1, embaralha, starter abre livre)
qualquer ──setAway(seats)──► mesmo phase              (pula a vez se o assento da vez saiu)
```

- Partida termina **só** em `over` (regras) ou pela base (`abandono`, `aborted` pelo host).
- "6 rodadas": `over` quando um lado chega a 6 em `wins`; rodada empatada não soma.
- "100 pontos": `over` quando um lado chega a ≥ 100 em `points`.

### Invariantes (testados)

- `hands` + `pile` + `line` = as 28 peças, sem repetição, em todo estado.
- Em `playing`, `next` não está em `away` e tem peça que encaixa ou pode comprar.
- Com `n === 4`, `pile` está sempre vazio e a vez segue a ordem `0 → 1 → 2 → 3` (assentos vizinhos
  são de duplas diferentes); cada passe ou pulo aparece no `log`, então duas jogadas seguidas da
  mesma dupla só acontecem com um passe ou pulo do adversário entre elas.
- `viewFor(state, x)` nunca contém peça da mão de outro assento nem do monte fora de `reveal`.

## 3. Visão do tabuleiro (`board` = `viewFor(state, seat | null)`)

| Campo | Para quem | Conteúdo |
| --- | --- | --- |
| `n`, `teams`, `goal`, `deal`, `phase` | todos | Como no estado. |
| `line`, `ends` | todos | Linha e `{left, right}` (ou `null` antes da abertura). |
| `next`, `opening` | todos | Vez e peça obrigatória (pública). |
| `counts` | todos | Peças em cada mão. |
| `pile` | todos | **Só o número** de peças no monte (`null` com 4). |
| `wins`, `points`, `target` | todos | Placar da partida e meta (6 ou 100). |
| `away`, `log` | todos | Assentos pulados; eventos públicos. |
| `reveal` | todos, só em `pause`/`over` | FimDeRodada. |
| `mine` | só o próprio assento | `{hand, playable: [{tile, ends}], canBuy, drawn}`; `ends` lista `'left'` e/ou `'right'`. |

O intervalo entre rodadas (`pause: {until, ready}`) não vem das regras: a base o põe na visão da
mesa ([contracts/match-multiseat.md](./contracts/match-multiseat.md)).

## 4. "Como jogar" (`howTo(options)`)

Tópicos em pt-BR (FR-033, US5 cenário 4): peças e distribuição (7 cada; monte com 2 ou 3);
encaixe pelas pontas e escolha da ponta; quem começa (sena, maior carroça; depois, quem venceu);
compra uma por vez com 2 ou 3, passe com 4 ou monte vazio; batida; jogo trancado e menor total;
valor das peças pela multiplicação das pontas (branco = 0); duplas frente a frente com 4; e o modo
em uso com a meta ("Modo desta partida: 6 rodadas — vence quem ganhar 6 rodadas primeiro." ou
"… 100 pontos — …").
