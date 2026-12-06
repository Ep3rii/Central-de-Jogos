# Contrato: base de partidas com mesas de 2 a 4 assentos (extensão genérica)

Estende, sem quebrar, os contratos da 003:
[turn-rules](../../003-jogos-classicos/contracts/turn-rules.md) (módulo de regras) e
[match-protocol](../../003-jogos-classicos/contracts/match-protocol.md) (ações, visão e eventos).
Feito pelo Dominó (FR-028) e reaproveitado pelo Ludo ([spec 018](../../018-ludo/spec.md)). Todo
campo novo é **opcional**; sem ele, a base se comporta exatamente como na 3.1.0 (Jogo da Velha e
jogos de duas pessoas inalterados, SC-010). Ao implementar, o conteúdo deste arquivo é copiado para
os dois contratos da 003.

**Coordenação com o Ludo**: esta feature é a **dona** da extensão e vem antes do Ludo
([ROADMAP](../../ROADMAP-007-019.md)). O contrato da 018
([match-seats](../../018-ludo/contracts/match-seats.md)) usa os nomes daqui e lista só os acréscimos
opcionais do Ludo (`setup.starter`/`starterOf`, `random` em `applyMove`, `setAway(state, seats,
out)`, `absenceEnd: 'claim'`, computador misto), que entram neste contrato quando o Ludo for
implementado ([research.md › Decisão 2](../research.md)).

## 1. Módulo de regras: campos novos

```js
export const rules = {
  id: 'domino',
  seats: 4,                                 // máximo de assentos por mesa (como antes)
  minSeats: 2,                              // NOVO: mínimo (padrão = seats)
  teamSeats(n) { return n === 4 ? [[0, 2], [1, 3]] : null; },   // NOVO: duplas por tamanho
  seatLabels(n, teams) { /* NOVO: pode ser função; '' = sem rótulo */ },
  teamLabels: ['Dupla Laranja', 'Dupla Amarela'],              // NOVO
  modes: ['host', 'tables'],                // NOVO: modos oferecidos (padrão: os três)
  rematchSeats: 'keep',                     // NOVO: 'rotate' (padrão) | 'keep'
  absence: 'skip',                          // NOVO: 'claim' (padrão) | 'skip'

  init(options, random, setup) {},          // NOVO 3º argumento: { seats: n, teams }
  setAway(state, seats) {},                 // NOVO (obrigatório com absence 'skip'): estado novo
  interval(state) {},                       // NOVO opcional: ms de pausa ou null
  resume(state, random) {},                 // NOVO (obrigatório com interval): estado novo
  outcome(state) {},                        // pode devolver { winners: [assentos], reason, detail }
  // turn, applyMove, legalMoves, viewFor, howTo: como na 003
};
```

### Regras de validação (`validateRules`, erro de programação)

- `minSeats` inteiro com `2 ≤ minSeats ≤ seats`.
- `teamSeats(n)` devolve `null` ou duas listas disjuntas que cobrem `0..n-1`.
- `seatLabels`: lista com `seats` itens (como antes) **ou** função; a base chama
  `seatLabels(n, teams)` e espera `n` textos.
- `modes` ⊆ `['tables', 'host', 'queue']`, não vazio; `queue` só com `minSeats === seats`.
- `absence === 'skip'` exige `setAway`; `interval` exige `resume` (e vice-versa).

### Garantias que as regras dão

- `setAway`, `resume` e `applyMove` nunca mudam o estado recebido; só `resume` e `init` sorteiam, e
  só com o `random` recebido.
- `setAway(state, seats)`: assentos em `seats` são pulados quando a vez chegaria a eles; se a vez
  atual é de um deles, passa na hora. Recebe sempre o conjunto completo (não incremental).
- `interval(state)` só devolve número quando `turn(state) === null` e `outcome(state) === null`.
- `outcome().winners` lista os assentos vencedores (a dupla inteira); `[]` com `reason: 'draw'` é
  empate.

## 2. Comportamento da base

### Mesas e modos

| Situação | Comportamento |
| --- | --- |
| `setMode` com modo fora de `rules.modes` | Recusa "Modo não disponível neste jogo." |
| Sessão nova | Modo inicial = `rules.modes[0]` se `'tables'` não estiver na lista (padrão atual: `tables`). |
| `startRound` no modo `host` | `players`: 2 a `seats` ids conectados e distintos, senão "Escolha de 2 a 4 jogadores conectados." (o número vem de `minSeats`/`seats`). `pair` continua aceito (= `players` com 2). |
| Mesa de 4 com duplas, `teams` ausente ou `'draw'` | Ordem dos 4 sorteada; duplas = `teamSeats(4)`. |
| `teams: [[a, b], [c, d]]` | Os 4 ids de `players`, cada um uma vez; `a`, `b` nos assentos da 1ª dupla e `c`, `d` nos da 2ª, ordem interna sorteada. Inválido → "Forme duas duplas com os quatro jogadores." |
| `startRound` no modo `tables` com `minSeats < seats` | `groupSizes(N, minSeats, seats)` + `drawGroups` (prioridade de `benched`); ninguém sobra. |
| `startRound` com menos de 2 conectados | `NEED_TWO` (com computador) ou "São necessários 2 jogadores." (sem `rules.ai`). |
| `rematch` com `rematchSeats: 'keep'` | Mesmos assentos e duplas; nova partida quando todos os humanos da mesa aceitam. Se algum deles saiu da sala: "Um jogador desta mesa saiu da sala." (o Jogo da Velha mantém "O adversário saiu da sala."). |
| `redrawTeams {table}` (host) | Só mesa com `teams` e partida terminada, antes de nova partida: sorteia a ordem; limpa os aceites de revanche. Senão "Só dá para sortear as duplas entre partidas." |

`groupSizes(N, min, max)`: `k = ⌈N / max⌉`; os `N mod k` primeiros grupos com `⌈N / k⌉`, os demais
com `⌊N / k⌋`. Função pura em `tables.js`, exportada.

### Ausência com `absence: 'skip'`

| Evento | Efeito |
| --- | --- |
| Jogador desconecta | Prazo de 5 min como hoje (`disconnect`); a mesa espera se a vez for dele. |
| Prazo vence | Assento entra em `expired`; `setAway`; evento `moved`. |
| Reconecta | Sai de `expired` (e do `disconnect`); `setAway`. |
| Sai da sala / removido / `resign` | Assento entra em `out` (permanente na partida); evento `left`; `setAway`. |
| Depois de cada mudança | Se só um lado tem assento fora de `expired ∪ out`: fim com `{winners: esse lado, reason: 'abandono'}`. Se nenhum: `aborted`. |
| `claimWin` | "Não há vitória a reivindicar nesta mesa." (`claimable` sempre `null`). |
| `holdsPlayer`, mesa ativa do jogador | Ignoram assentos em `out`: quem saiu da partida pode assistir a outras mesas. |

### Intervalo entre rodadas

Depois de cada jogada (ou `setAway`) que deixa `turn = null` sem resultado: se
`rules.interval(state)` devolve `ms`, a base grava `pause = {until: now + ms, ready: []}` e agenda
`resume`. `ready {table}` acrescenta o jogador; quando todos os humanos sentados, conectados e fora
de `out` estão em `ready`, o `resume` acontece na hora. `resume` → `syncMatch`, evento `resumed`.
`endRound`, `dispose` e o fim da partida cancelam o timer.

Recusas de `ready`: "Você não está jogando nesta mesa.", "Não há intervalo agora.".

## 3. Visão (`state.game.view`): campos novos

```text
{
  …campos da 003…,
  modes: ['host', 'tables'],              // modos oferecidos (seletor do host)
  seatRange: { min: 2, max: 4 },          // para o seletor "Uma mesa"
  cpu: false,                             // o jogo tem computador?
  tables: [{
    …campos da 003…,
    seats: [{ …, label: '' | 'Laranja' | …, team: 0 | 1 | null, away: bool, out: bool }],
    teams: [[0, 2], [1, 3]] | null,
    teamLabels: ['Dupla Laranja', 'Dupla Amarela'] | null,
    outcome: null | { winner, winners: [assentos], reason, detail },
    pause: null | { until: ms, ready: [ids] }
  }]
}
```

Sem duplas, sem ausência e sem intervalo, os campos novos vêm com valores neutros (`team: null`,
`away: false`, `out: false`, `teams: null`, `pause: null`, `winners: [winner]` ou `[]`).

## 4. Eventos novos

| `kind` | Dados | Quando |
| --- | --- | --- |
| `resumed` | `{table}` | Nova rodada depois do intervalo (para animação de distribuição). |

`moved` continua `{table, seat}` (sem a jogada), inclusive para passes e pulos automáticos.

## 5. `match-ui.js`: opções novas de `createMatchUI(root, api, { createBoard, texts })`

| `texts.*` | Uso | Padrão (Jogo da Velha) |
| --- | --- | --- |
| `modes` | `{host: {label, description}, tables: {…}}` | Textos de `MODE_CHOICES`. |
| `rematch` / `rematchWait` | Botão e espera | "Revanche" / texto atual. |
| `resign` / `resignConfirm` | Botão e confirmação | "Desistir" / "O adversário vence esta partida." |
| `ready` | Botão do intervalo com segundos | — (só aparece com `table.pause`). |
| `win` | Motivo da vitória: texto fixo (opção criada pela [009](../../009-quatro-em-linha/contracts/quatro-board-ui.md), anexado ao texto de vitória) **ou**, acréscimo desta feature, função `(outcome, table) → texto` | Sem `win`: texto atual. |

E, sem novas opções: seletor de 2 a `seatRange.max` jogadores no modo `host` (lista com caixas
≥ 44 px) e, com 4 marcados e `teams`, a escolha "Sortear duplas" / "Eu escolho" (cada jogador
recebe Laranja ou Amarela, 2 e 2); cartões de mesa com assentos agrupados por dupla ("Dupla
Laranja: Ana e Carla × Dupla Amarela: Bruno e Diego") e marca "pulado"; convite e demonstração do
computador escondidos com `cpu: false`; botão do host "Sortear duplas de novo" em mesa de 4
terminada; `outcomeText` com `winners` ("Dupla Laranja venceu: Ana e Carla."); `turnText` sem
parênteses quando o rótulo é vazio. Para `createBoard`, `opts` ganha `ready()` (envia `ready`).
