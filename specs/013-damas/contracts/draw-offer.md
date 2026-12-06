# Contrato: proposta de empate (extensão opcional da base de partidas)

Extensão **opcional e retrocompatível** de
[`match-protocol.md`](../../003-jogos-classicos/contracts/match-protocol.md) e
[`turn-rules.md`](../../003-jogos-classicos/contracts/turn-rules.md), criada pelas Damas (FR-018,
FR-028) e reaproveitável pelo Xadrez (019). Na implementação, esses dois contratos da 003 ganham uma
seção que aponta para este documento.

## Ativação

O módulo de regras declara `drawOffer: true`. Sem isso (Jogo da Velha, jogos fictícios dos testes,
demais jogos), nada muda: as ações abaixo são recusadas com `Este jogo não tem proposta de empate.` e a
visão das mesas não ganha campos.

## Ações do jogador (`as: "player"`, `scope: "game"`)

| `type` | `payload` | Efeito |
| --- | --- | --- |
| `offerDraw` | `{table}` | Propõe empate ao adversário. |
| `answerDraw` | `{table, accept: bool}` | Aceita (`true`) ou recusa (`false`) o pedido pendente. |

### `offerDraw` — recusas (`400`, pt-BR)

| Situação | Mensagem |
| --- | --- |
| Jogo sem `drawOffer` | `Este jogo não tem proposta de empate.` |
| Mesa inexistente, não sentado, partida não começada ou terminada | mensagens atuais de `requireSeat` |
| Mesa `cpu` ou `demo` | `Contra o computador não há proposta de empate.` |
| Não é a vez de quem propõe | `Você só pode propor empate na sua vez.` |
| Já há pedido pendente (de qualquer lado) | `Já há um pedido de empate em aberto.` |
| Quem propõe está em `drawBlocked` | `Seu pedido foi recusado; faça um lance antes de propor de novo.` |

Aceita: `match.drawOffer = {seat}`; evento `drawOffer` para o adversário.

### `answerDraw` — recusas

| Situação | Mensagem |
| --- | --- |
| Jogo sem `drawOffer` | `Este jogo não tem proposta de empate.` |
| Mesa inexistente, não sentado (espectador, host), partida não começada ou terminada | mensagens atuais de `requireSeat` |
| Sem pedido pendente | `Não há pedido de empate.` |
| Quem responde é quem propôs | `Aguarde a resposta do adversário.` |

Aceitar: `finish(table, {winner: null, reason: 'draw', detail: {cause: 'acordo'}})` (placar: empate
para os dois; no "quem ganha fica", os dois vão ao fim da fila, como qualquer empate). Recusar:
`drawOffer = null`, o proponente entra em `drawBlocked`; evento `drawDeclined` para o proponente.

## Efeitos em ações existentes

- `move` aceito do **adversário** de quem propôs, com pedido pendente: equivale a recusar (mesmo efeito
  de `answerDraw {accept: false}`).
- `move` aceito de qualquer assento: retira esse assento de `drawBlocked`.
- O proponente pode fazer o seu lance com o pedido pendente; o pedido continua até a resposta ou o
  lance do adversário.
- Fim da partida (qualquer motivo), `startMatch` (revanche, novo confronto) e `dispose`: limpam
  `drawOffer` e `drawBlocked`.
- Reconexão: o pedido pendente continua (está na Partida, que sobrevive à queda).

## Visão da mesa (só quando `rules.drawOffer`)

```text
tables[i].drawOffer   = null | { seat }    // pedido pendente
tables[i].drawBlocked = [seat, ...]        // quem não pode propor até jogar
```

Iguais para jogadores, espectadores e host (não há segredo).

## Eventos (`ctx.emit`)

| `kind` | Dados | Para |
| --- | --- | --- |
| `drawOffer` | `{table, seat}` | o adversário (id público) |
| `drawDeclined` | `{table, seat}` | quem propôs (id público) |

O fim por acordo usa o evento `finished` já existente.

## Cliente comum (`public/js/match-ui.js`)

- Mostra "Propor empate" (≥ 44 px) nas ações da mesa de quem está sentado, só quando a visão da mesa
  tem o campo `drawOffer`, é a vez dele, a mesa é `pvp`, não há pedido e ele não está em `drawBlocked`.
  Com bloqueio, o botão aparece desativado com a dica "Faça um lance antes de propor de novo".
- Com pedido do adversário: aviso no cartão "X propõe empate" com "Aceitar empate" e "Recusar"
  (≥ 44 px), e vibração curta ao chegar o evento `drawOffer`. O próprio proponente vê "Empate proposto,
  aguardando resposta".
- Espectadores e host veem só o aviso "Empate proposto por X".
- Um aviso novo (`drawDeclined`) mostra "X recusou o empate.".

## Testes (`tests/match-draw-offer.test.js`)

- Jogo fictício "Rápido" com `drawOffer: true`: propor, aceitar (empate por acordo no placar), recusar,
  bloqueio até o próximo lance, recusa implícita pelo lance do adversário, pedido que sobrevive à
  reconexão, limpeza na revanche e no fim por desistência, recusa em mesa `cpu`/`demo`, fora da vez,
  pedido duplicado, resposta de quem propôs.
- Jogo da Velha (sem `drawOffer`): ações recusadas e visão sem os campos novos (regressão).
