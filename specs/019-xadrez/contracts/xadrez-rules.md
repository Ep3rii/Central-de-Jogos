# Contrato: módulo de regras do Xadrez

Implementa o contrato [turn-rules](../../003-jogos-classicos/contracts/turn-rules.md) em
`public/core/games/xadrez.js`, com as extensões opcionais de
[base-extensions.md](./base-extensions.md). Motor em `xadrez-engine.js` e computador em `xadrez-ai.js`
(internos; só `xadrez.js` é registrado). Estado e visão: [data-model.md](../data-model.md).

```js
export const rules = {
  id: 'xadrez',
  seats: 2,
  seatLabels: ['Brancas', 'Pretas'],      // assento 0 começa; a base sorteia e inverte na revanche

  init(options, random) {},               // posição inicial oficial (não usa random)
  turn(state) {},                         // state.turn
  applyMove(state, seat, move) {},        // lance de peça ou reivindicação; estado NOVO; GameError em pt-BR
  outcome(state) {},                      // state.result (mate, afogamento, empates automáticos, reivindicação)
  legalMoves(state, seat) {},             // [{from, to, promo?}] — sem reivindicações
  viewFor(state, seat) {},                // data-model › Visão do tabuleiro
  howTo(options) {},                      // tópicos em pt-BR; cita o relógio escolhido

  clock: {                                // base-extensions.md › Relógio
    initialMs(options) {},                // 0 | 300000 | 600000 | 900000
    onTimeout(state, seat) {},            // {winner, reason:'win', detail:{cause:'tempo'}} | empate 'tempoSemMate'
  },
  drawOffer: true,                        // contrato da 013 (só na vez); base-extensions.md › 3

  ai: {
    levels: ['facil', 'medio', 'dificil'],
    limitMs(level) {},                    // 2000 | 2000 | 5000 (base-extensions.md › Tempo do computador)
    choose(state, seat, level, random, opts) {},  // Promise<lance> (busca em partes) com .cancel()
  },
};

// Puras, exportadas para o cliente e os testes:
export function squareLabel(sq, piece) {}          // "e4, cavalo branco" | "e4, vazia"
export function moveAnnouncement(entry, seat) {}   // "Pretas: cavalo de g8 para f6. Xeque!"
export function outcomeLabel(outcome, mySeat) {}   // texto do resultado (research, Decisão 18)

export const meta = { id: 'xadrez', name: 'Xadrez', /* … research, Decisão 20 */ options: [/* relógio */] };
export const create = createTurnBasedGame(rules, meta);
```

## Lance

| Lance | Exemplo | Observações |
| --- | --- | --- |
| Peça | `{from: 'g1', to: 'f3'}` | Casas `[a-h][1-8]`. |
| Captura *en passant* | `{from: 'e5', to: 'd6'}` | Só no lance seguinte ao avanço duplo (`state.ep`). |
| Roque | `{from: 'e1', to: 'g1'}` / `{from: 'e8', to: 'c8'}` | Sempre pelo rei; tocar a torre não é atalho. |
| Promoção | `{from: 'a7', to: 'b8', promo: 'cavalo'}` | `promo` ∈ `dama`, `torre`, `bispo`, `cavalo`. |
| Reivindicação | `{claim: 'repeticao'}` / `{claim: 'cinquenta'}` | Só na vez do jogador (a base confere a vez). |

## Erros

`applyMove` lança `GameError` com estas mensagens, na ordem de verificação (a base confere antes o
relógio — "Seu tempo acabou." — e a vez — "Não é a sua vez."):

| Situação | Mensagem |
| --- | --- |
| Partida já terminada | "A partida já terminou." |
| Formato inválido (casa fora de `a1…h8`, campos desconhecidos, `claim` desconhecido) | "Lance inválido." |
| Origem vazia ou com peça do adversário | "Escolha uma peça sua." |
| Destino fora do movimento da peça (inclui roque sem direito, casas ocupadas, rei passando por casa atacada, *en passant* fora de hora) | "Essa peça não pode ir para essa casa." |
| Rei já em xeque e o lance não resolve | "Seu rei está em xeque." |
| Lance deixaria o próprio rei em xeque (cravada, rei para casa atacada) | "Esse lance deixa o seu rei em xeque." |
| Peão na última fileira sem `promo` (ou `promo` inválido) | "Escolha a peça da promoção." |
| `promo` em lance que não é promoção | "Só um peão na última fileira é promovido." |
| Reivindicação sem a condição | "Não é possível reivindicar empate agora." |

Roque com o rei em xeque cai em "Essa peça não pode ir para essa casa." (o roque não é um destino do
rei nessa posição) e o cliente explica pelo `blocked`/aviso local "Não é possível rocar agora.".

## Resultado

`outcome(state)` devolve `state.result`: `null` ou `{winner, reason: 'win' | 'draw', detail: {cause}}`
com `cause` ∈ `xequeMate`, `afogamento`, `material`, `repeticao3`, `repeticao5`, `cinquenta`,
`setentaCinco`. Ordem de avaliação depois de cada lance: mate → afogamento → material insuficiente →
5ª repetição → 75 lances (um mate sempre vence o limite). Resultados de tempo, acordo, desistência,
abandono e ausência vêm da base (data-model › Resultado).

**Material insuficiente** (automático): rei × rei; rei e bispo × rei; rei e cavalo × rei; rei e um
bispo × rei e um bispo, os dois bispos em casas da mesma cor. Qualquer outra combinação continua.

**`clock.onTimeout(state, seat)`**: empate `{winner: null, reason: 'draw', detail: {cause:
'tempoSemMate'}}` quando, só pelo material, o adversário de `seat` não consegue dar xeque-mate com
nenhuma sequência de lances legais: (a) o adversário tem só o rei; ou (b) as peças do adversário além do
rei são só bispos, todos em casas da mesma cor, e as de `seat` além do rei são no máximo bispos nessa
mesma cor (sem peões, cavalos, torres, damas nem bispos da outra cor). Nos demais casos →
`{winner: 1 − seat, reason: 'win', detail: {cause: 'tempo'}}` (ex.: rei e cavalo contra rei e peão, ou
rei e bispo contra rei e bispo da outra cor, em que o mate ainda é possível). Bloqueios de peões e outras
posições mortas não são analisados (spec › Assumptions).

## Garantias (testadas)

- `applyMove` não muda o estado recebido (estado congelado nos testes) e não usa `random`.
- Para toda posição de teste, o conjunto de `legalMoves` é exatamente o conjunto de lances de peça
  aceitos por `applyMove`; reivindicações ficam de fora por definição.
- A contagem de lances legais (perft) das 6 posições de referência confere até a profundidade 4
  (research, Decisão 14).
- `viewFor(state, null)` não tem `legal`, `blocked` nem `claims`; `viewFor(state, s)` só os tem quando
  `s === state.turn`.
- `howTo(options)` fala de movimentos, roque, *en passant*, promoção, xeque e mate, empates automáticos
  × reivindicados, proposta de empate, desistência e do relógio escolhido ("Sem relógio" ou "N minutos
  para cada jogador, sem acréscimo; quem zera perde, a não ser que o adversário não tenha material
  para dar mate").

## Computador (`ai`)

- `choose(state, seat, level, random, opts?)` devolve uma `Promise` do lance (com `cancel()`); a busca
  roda em fatias de ~25 ms (`runSliced`). `opts.timeLimitMs` (prazo de parede) e `opts.signal`
  (cancelamento) são opcionais; sem eles, o resultado depende só da posição, do nível e do `random`.
- Exportações para testes: `chooseSync(state, seat, level, random, {budget?})` (mesmo resultado, sem
  fatias) e `benchmark()` (medição no aparelho; research, Decisão 13).
- Só lances de `legalMoves` (inclui roque, *en passant* e as 4 promoções); nunca reivindica nem propõe
  empate (FR-042).
- Algoritmo, níveis e orçamentos: research, Decisões 11 a 13; tabela em data-model › Nível do
  computador.
