# Contrato: base de partidas com mesas de 2 a 4 lugares (acréscimos do Ludo)

**Dona da extensão**: a feature 017 (Dominó), em
[017 › contracts/match-multiseat.md](../../017-domino/contracts/match-multiseat.md). O Ludo **depende
da 017** (ordem do [ROADMAP](../../ROADMAP-007-019.md)) e usa os nomes dela sem criar nomes
paralelos. Este documento descreve só o que o Ludo **acrescenta** à extensão da 017, sempre como
campo opcional, com padrão igual ao comportamento atual: o Jogo da Velha, o Quatro em Linha e o
Dominó continuam idênticos, e as suítes deles passam sem alteração (SC-010). Na implementação, estes
acréscimos entram no contrato da 017 e nos dois contratos da 003
([turn-rules](../../003-jogos-classicos/contracts/turn-rules.md),
[match-protocol](../../003-jogos-classicos/contracts/match-protocol.md)). Exigido pelo FR-028.

## Correspondência de nomes (versões anteriores deste documento → 017)

Os demais documentos da 018 usam os nomes da coluna da direita; onde um texto antigo ainda citar a
coluna da esquerda, vale a da direita.

| Antes (018) | Nome que vale (017 + acréscimo do Ludo) |
| --- | --- |
| `seatLabelsFor(n)` | `seatLabels(n, teams)` (função; `teams` é `null` no Ludo) |
| `init(options, random, {seatCount, starter})` | `init(options, random, {seats, teams, starter})` — `starter` é acréscimo do Ludo |
| `startRound {seats: [{id} \| {cpu}]}` | `startRound {players: [id \| {cpu: nível}]}` — itens `{cpu}` são acréscimo do Ludo |
| `keepSeatsOnRematch: true` + `starterOf` | `rematchSeats: 'keep'` + `starterOf(state)` (acréscimo do Ludo) |
| `seatStatus(state, seat, 'active' \| 'skipped' \| 'left')` | `absence: 'skip'` + `setAway(state, seats, out)` — 3º argumento `out` é acréscimo do Ludo |
| `claimWin` pelo único ativo | `absenceEnd: 'claim'` (acréscimo do Ludo; padrão da 017: `'abandon'`) |
| `drawGroups(ids, benched, random, min, max)` | `drawGroups(ids, benched, random, {min, max})` + `groupSizes` da 017 |
| visão `seats[i].status` | visão da 017 `seats[i].away` / `seats[i].out` + `connected`; o cliente deriva a situação (abaixo) |
| "Este jogo não tem esse modo." | "Modo não disponível neste jogo." (017) |
| "Nem todos os jogadores estão na sala." | "Um jogador desta mesa saiu da sala." (017) |

Situação derivada no cliente (`seatSituation(seat)` em `public/games/ludo/client.js`, pura):
`out` → `'left'`; `away` → `'skipped'`; desconectado dentro do prazo → `'waiting'`; senão
`'active'`. Nenhum campo `status` novo na visão.

## Campos opcionais acrescentados ao módulo de regras

| Campo | Padrão | Uso no Ludo |
| --- | --- | --- |
| `init(options, random, setup)` → `setup.starter` | `null` (sorteio como na 017) | Índice do lugar que começa (revanche). |
| `applyMove(state, seat, move, random)` | 4º argumento ignorado | Sorteios durante a partida (dado). |
| `starterOf(state)` | ausente | Com `rematchSeats: 'keep'`, a revanche passa `setup.starter = (starterOf + 1) % n`. |
| `setAway(state, seats, out)` | 3º argumento ignorado (Dominó) | `seats` é o conjunto completo de ausentes (como na 017); `out ⊆ seats` são os que saíram da partida (peças do Ludo saem do tabuleiro). |
| `absenceEnd` | `'abandon'` (fim automático da 017) | `'claim'`: sem fim automático; o único lugar com pessoa fora de `away ∪ out` pode reivindicar (abaixo). |

`validateRules` (acréscimos): `starterOf` só com `rematchSeats: 'keep'`; `absenceEnd` ∈
`['abandon', 'claim']` e só com `absence: 'skip'`; itens `{cpu}` em `startRound` só com `rules.ai`.

## Ações acrescentadas ou ampliadas

| `type` | `payload` | Efeito |
| --- | --- | --- |
| `startRound` (modo `host`) | `{players: [id \| {cpu: nível}]}` | Com `rules.ai`: 2 a `seats` itens, pessoas distintas e conectadas, **pelo menos 2 pessoas** ("Escolha de 2 a 4 participantes, com pelo menos 2 pessoas."); nível válido para cada computador. Mesa `pvp`, `withCpu` se houver computador; lugares sorteados entre os itens (cores, FR-003). Sem itens `{cpu}` vale a regra e a mensagem da 017. |
| `demo` | `{levels: [nível × n]}` | `n` de `minSeats` a `seats` ("Escolha de 2 a 4 níveis."). |
| `replaceWithCpu` | `{table, seat, level}` | Só em partida em andamento de mesa `pvp`, lugar de pessoa em `away` ou `out` ("Só dá para passar ao computador o lugar de quem saiu ou foi pulado."). Grava `former`, põe `cpuLevel`, `playerId = null`, chama `setAway` sem esse lugar e agenda o computador. |
| `playCpu` (jogador) | `{level}` ou `{levels: [nível × (n − 1)]}` | `n` de `minSeats` a `seats`; mesa `cpu` com a pessoa num lugar sorteado e os computadores nos outros, na ordem dos níveis. |
| `claimWin` (jogador) | `{table}` | Com `absenceEnd: 'claim'`: permitido quando o lugar de quem pede é o **único** com pessoa fora de `away ∪ out`, e não há computador na mesa ("Ainda há jogadores ativos nesta partida."). Motivo `claimed`. Com `'abandon'`: regra da 017 ("Não há vitória a reivindicar nesta mesa."). |
| `resign` | `{table}` | Com `absence: 'skip'`: o lugar entra em `out` (como na 017); a partida continua; conta derrota no fim. |

## Ausência com computador na mesa

Acréscimo à tabela "Ausência com `absence: 'skip'`" da 017:

| Evento | Efeito |
| --- | --- |
| Fim do prazo, mesa `cpu` | `aborted` (como hoje). |
| Nenhuma pessoa fora de `away ∪ out` e há computador na mesa | `aborted` (computadores não jogam sozinhos). |
| Nenhuma pessoa na mesa (todas `out`) | `aborted`. |
| `absenceEnd: 'claim'` | Sem o fim automático por abandono da 017; `table.claimable = {seat, at, by}` quando só um lugar com pessoa resta ativo. |

`holdsPlayer` segue a 017 (ignora lugares em `out`).

## Visão (campos acrescentados)

```text
table.withCpu  = bool
table.seats[i].former = { id, name } | null
table.claimable = { seat, at, by? }    // `by`: lugar que pode reivindicar (com absenceEnd 'claim')
```

Os demais campos (`seatRange`, `modes`, `cpu`, `seats[i].label/team/away/out`, `winners`, `pause`)
são os da 017; no Ludo `cpu: true`, `team: null` e `pause: null`.

## Revanche

- Com `rematchSeats: 'keep'` (017) e `starterOf`: mesmos lugares e níveis; `table.nextStarter =
  (starterOf(anterior) + 1) % n`; `init(…, {seats: n, teams: null, starter: nextStarter})`.
- Exige todas as pessoas da partida (inclusive o `former` de um lugar passado ao computador, que
  volta ao seu lugar) na sala; senão é recusada com a mensagem da 017 ("Um jogador desta mesa saiu
  da sala.") e o host inicia uma nova rodada. Lugares do computador desde o início continuam com o
  mesmo nível.
- Aceite: todas essas pessoas; na mesa `cpu`, basta a pessoa (como hoje).

## Placar (`scoreboard.js`, vale para todos os jogos)

`recordResult` passa a considerar `former` e `withCpu` (tabela em
[data-model.md](../data-model.md) › Placar), sobre o `winners` da 017. Mesas sem esses campos têm o
resultado de hoje.

## Garantias testadas (`tests/match-seats.test.js`)

- Jogo fictício de 3 lugares (no próprio arquivo, sobre o "Roda" da 017 quando servir) com
  `absence: 'skip'`, `absenceEnd: 'claim'`, `rematchSeats: 'keep'` + `starterOf` e sorteio em
  `applyMove`: "uma mesa" com 2 pessoas + 1 computador, saída no meio (mesa continua), 5 min →
  `away`, volta, `replaceWithCpu`, `claimWin` com um só ativo, `aborted` sem pessoas ativas,
  revanche que mantém lugares e roda quem começa, placar de cada caso, `setAway` com `out`.
- `drawGroups` e `groupSizes` já são testados pela 017 (`tests/match-multiseat.test.js`); aqui só a
  prioridade de `benched` com mesas de 3 lugares.
- Regras sem os campos novos (Jogo da Velha, "Rápido", "Roda" da 017): comportamento idêntico (as
  suítes atuais não mudam).
