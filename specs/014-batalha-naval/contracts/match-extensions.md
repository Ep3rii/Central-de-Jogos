# Contrato: extensões opcionais da base de partidas (fase simultânea e revelação)

Estende [turn-rules.md](../../003-jogos-classicos/contracts/turn-rules.md) e
[match-protocol.md](../../003-jogos-classicos/contracts/match-protocol.md). Tudo aqui é **opcional e
retrocompatível**: uma regra que não declara os ganchos se comporta exatamente como na 3.1.0 (o Jogo
da Velha é o teste de regressão, com visões idênticas byte a byte). Usado pela Batalha Naval e
disponível a outros jogos. O Dominó ([017](../../017-domino/plan.md)) planeja uma extensão
multiassento própria em `turn-game.js`, independente destes ganchos; quem entrar depois ajusta a sua
sobre o código da outra, mantendo os testes das duas verdes.

## 1. `rules.waitingOn(state) → número[]` (opcional)

Assentos de quem a partida espera uma ação agora (pode ter mais de um, ou nenhum).

| Ponto da base | Sem o gancho (como hoje) | Com o gancho |
| --- | --- | --- |
| `syncMatch` | `match.turn = rules.turn(state)` | idem, e `match.waiting = rules.waitingOn(state)` |
| `playMove` | recusa "Não é a sua vez." se `match.turn !== seat` | **não** recusa pela vez: `rules.applyMove` decide (o contrato já exige que ela valide) |
| `finishMatch` | `match.turn = null` | idem, e `match.waiting = []` |
| `cpu.js` › assento a agir | `match.turn`, se for de computador | primeiro assento de computador em `match.waiting` (ordem crescente) |
| `cpu.js` › jogada ainda vale (`alive`) | `match.turn === assento` | `match.waiting.includes(assento)` |
| Visão da mesa | sem campo novo | `waiting: [..]` (cópia) |
| Evento `moved` | `{table, seat}` | idem (também para jogadas de fase simultânea) |

Regras:

- `rules.turn(state)` continua obrigatório; pode devolver `null` numa fase simultânea sem que a
  partida tenha terminado (o fim continua sendo só `outcome`). A interface comum mostra "de quem é a
  vez" só quando `turn` não é `null`.
- `waitingOn` não pode depender de informação secreta além do que já é público (ex.: na Batalha
  Naval, quem ainda não está pronto), porque vai na visão de todos.
- O executor do computador agenda um assento por vez; depois de cada jogada aceita, a base chama o
  agendamento de novo (já é assim), então dois computadores numa fase simultânea agem um depois do
  outro.
- `legalMoves(state, seat)` deve devolver jogadas para qualquer assento de `waitingOn` (a reserva do
  computador usa isso quando a IA falha).

## 2. Terceiro argumento do `viewFor`: `info`

```text
rules.viewFor(state, seat | null, info)
info = { kind: 'pvp' | 'cpu' | 'demo', outcome: null | { winner, reason, detail } }
```

- A base passa `info` em `buildTableView` (`kind` da Mesa e cópia de `match.outcome`).
- Regras que não usam o argumento continuam válidas; `info` pode faltar em chamadas diretas (testes,
  `ai.choose`), e a regra deve tratar a falta como `{ kind: 'pvp', outcome: null }`.
- Uso pela Batalha Naval: revela as frotas só com `kind === 'demo'` ou com `outcome` e
  `outcome.reason !== 'aborted'`.

## 3. Garantia de informação oculta (obrigatória para regras com segredo)

Para qualquer regra com informação oculta, por destinatário que não é o dono do segredo:

| Canal | Garantia |
| --- | --- |
| Visão (`state.game.view.tables[].board`) | vem só de `rules.viewFor` com o assento do destinatário ou `null`; o estado bruto e `match.history` nunca saem da base. |
| Eventos (`moved`, `finished`, `round`, `left`) | sem dados do jogo além de mesa, assento e resultado. |
| Erros | resposta HTTP só para quem enviou a ação; a mensagem depende só do que o remetente sabe. |
| Reconexão | o fluxo reaberto recebe a visão atual do destinatário, nada mais. |
| Revanche | nova partida com `init` novo; nada da partida anterior é reaproveitado. |
| Fim sem resultado (`aborted`) e jogo encerrado | nada é revelado. |

Verificação: teste de **indistinguibilidade** (research.md › Decisão 7) — mesma partida com segredos
diferentes ⇒ mesmas mensagens para quem não é o dono, até o fim com resultado.

## 4. Interface comum (`public/js/match-ui.js`)

- `texts.win` (opcional, definido pela [009](../../009-quatro-em-linha/contracts/quatro-board-ui.md)):
  com `outcome.reason === 'win'`, acrescenta o texto à frase de vitória. A Batalha Naval passa
  `texts: { win: 'Afundou toda a frota.' }`. Sem `texts.win`, nenhum texto muda.
- Nada mais muda: na fase simultânea `turn` é `null`, então "de quem é a vez" fica vazio e o
  tabuleiro do jogo mostra a situação do posicionamento; `canMove` continua falso fora da vez, e o
  tabuleiro decide a própria interatividade no posicionamento a partir de `board.phase` e `mySeat`
  (já passados em `update`); `play(move)` funciona em qualquer fase.

## Testes (`tests/match-waiting.test.js`)

- Jogo fictício "Simultâneo" (dois assentos escolhem um número ao mesmo tempo, depois turnos):
  jogadas fora da vez aceitas na fase simultânea, recusadas pela regra na fase de turnos; `waiting`
  na visão; computador agindo na fase simultânea e nos turnos; demonstração com dois computadores.
- Jogo da Velha: visões, eventos e recusas idênticos aos da 3.1.0 (sem o campo `waiting`).
- `info` chega ao `viewFor` com `kind` e `outcome` corretos em fim normal, desistência, abandono,
  reivindicação, `aborted` e demonstração.
