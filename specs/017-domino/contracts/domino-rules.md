# Contrato: módulo de regras do Dominó

Arquivo: `public/core/games/domino.js`. Implementa
[turn-rules](../../003-jogos-classicos/contracts/turn-rules.md) com a extensão de
[match-multiseat](./match-multiseat.md) e vira plugin por `createTurnBasedGame(rules, meta)`.
Estado e visão: [data-model.md](../data-model.md). Decisões: [research.md](../research.md).

## Exportações

```js
import { GameError } from '../errors.js';
import { createTurnBasedGame } from '../match/turn-game.js';

export const ROUND_PAUSE_MS = 15000;
export const TILES;                         // as 28 peças canônicas [a, b], a ≥ b
export function tileValue([a, b]) {}        // a × b
export function tileLabel([a, b]) {}        // "seis e cinco", "carroça de três", "branco e dois"
export function describe(event, names) {}   // texto pt-BR de um Evento público (leitores de tela)

export const rules = {
  id: 'domino',
  seats: 4,
  minSeats: 2,
  teamSeats(n) {},                          // n === 4 ? [[0, 2], [1, 3]] : null
  seatLabels(n, teams) {},                  // com duplas: ['Laranja', 'Amarela', 'Laranja', 'Amarela']; senão ''
  teamLabels: ['Dupla Laranja', 'Dupla Amarela'],
  modes: ['host', 'tables'],
  rematchSeats: 'keep',
  absence: 'skip',

  init(options, random, setup) {},          // deal 1, abertura obrigatória (FR-003)
  turn(state) {},                           // state.next ou null fora de 'playing'
  applyMove(state, seat, move) {},          // {type:'play', tile:[a,b], end?:'left'|'right'} | {type:'buy'}
  outcome(state) {},                        // null | { winners, reason: 'win', detail: {goal, wins, points} }
  legalMoves(state, seat) {},               // todas as jogadas aceitas por applyMove
  viewFor(state, seat) {},                  // data-model.md › Visão (seat null = pública)
  howTo(options) {},                        // data-model.md › "Como jogar"
  setAway(state, seats) {},
  interval(state) {},                       // ROUND_PAUSE_MS em 'pause'; senão null
  resume(state, random) {},                 // nova rodada; starter abre com qualquer peça
  // sem `ai` (FR-027)
};

export const meta = {
  id: 'domino',
  name: 'Dominó',
  icon: '🔳',
  description: 'Duplo-seis de 2 a 4 jogadores, com duplas na mesa de 4. Encaixe as peças pelas pontas, compre do monte quando faltar e bata primeiro. Partidas de 6 rodadas ou de 100 pontos, com uma mesa ou várias ao mesmo tempo.',
  minPlayers: 2,
  maxPlayers: 200,
  playersLabel: 'De 2 a 4 por mesa; com 4, em duplas',
  shortDescription: 'Encaixe as peças pelas pontas e bata antes dos outros.',
  color: 'cream',                           // research, Decisão 13 (ajuste se um vizinho repetir)
  options: [{
    key: 'alvo', label: 'Meta da partida', type: 'select', default: '6-rodadas',
    choices: [
      { value: '6-rodadas', label: '6 rodadas', description: 'Vence quem ganhar 6 rodadas primeiro.' },
      { value: '100-pontos', label: '100 pontos', description: 'Quem vence a rodada soma as peças que sobraram com os adversários (multiplicação das pontas). Vence quem chegar a 100.' },
    ],
  }],
};

export const create = createTurnBasedGame(rules, meta);
```

## Jogadas

| Jogada | Aceita quando | Efeito |
| --- | --- | --- |
| `{type: 'play', tile, end?}` | Peça na mão do assento da vez; respeita `opening`; encaixa em `end` (ou na única ponta possível) | Peça sai da mão para a ponta; `last = seat`; batida → fim de rodada; senão vez seguinte com passes/pulos automáticos (research, Decisão 7). |
| `{type: 'buy'}` | 2 ou 3 jogadores, sem peça que encaixe, monte com peças | `pile[0]` vai para a mão; `drawn = {seat, tile}`; evento `buy`; se agora não tem jogada e o monte acabou, passe automático. |

`end` é obrigatório só quando a peça é `[x, y]` com pontas `x` e `y` diferentes (os dois lados
dão resultado diferente). Com uma só forma de encaixe ou com resultados iguais, `end` é ignorado
(a peça vai para a única ponta possível ou, com resultados iguais, para a direita). Com `end`
obrigatório e apontando para uma ponta onde a peça não encaixa, a recusa é "Escolha a ponta.".
A primeira peça de cada rodada não tem ponta.

## Fim de rodada e de partida

| Caso | `reveal.reason` | Vencedor da rodada | Pontos (`gained`) | Começa a próxima |
| --- | --- | --- | --- | --- |
| Mão vazia | `batida` | Lado de quem bateu | Soma das mãos dos outros lados | Quem bateu |
| Ninguém ativo joga nem compra, menor total único | `trancado` | Lado de menor total | Soma das mãos dos outros lados | O jogador (ou o parceiro de menor mão; empate: o primeiro a partir de quem trancou) |
| Idem, empate no menor total | `trancado-empate` | — | 0 | Quem trancou |

Placar: "6 rodadas" soma 1 em `wins[lado]`; "100 pontos" soma `gained` em `points[lado]`.
Fim de partida quando `wins[lado] === 6` ou `points[lado] ≥ 100`: `phase = 'over'`,
`outcome = {winners: sides[lado], reason: 'win', detail: {goal, wins, points}}`.

## Mensagens de recusa (pt-BR, `GameError`)

"A rodada terminou; aguarde a próxima." · "Jogada inválida." · "Essa peça não está na sua mão." ·
"Comece com o 6|6." (com a peça obrigatória da vez) · "Essa peça não encaixa." · "Escolha a
ponta." · "Com 4 jogadores não há monte." · "Você tem peça para jogar." · "O monte acabou."
Fora da vez e partida encerrada: mensagens da base.

## Garantias testadas

- `applyMove`, `setAway` e `resume` nunca mudam o estado recebido; sorteios só com o `random`
  recebido (mesma semente → mesmas mãos).
- `legalMoves(state, seat)` = exatamente as jogadas que `applyMove` aceita (inclui as duas pontas
  quando `end` é obrigatório e `buy` quando permitido); `[]` fora da vez.
- Conservação das 28 peças e invariantes de [data-model.md](../data-model.md).
- `viewFor` segue a tabela de visão: nada de mãos alheias nem do monte (SC-004).
- `tileValue` confere a tabela da spec: 1|6 = 6, 3|3 = 9, 6|5 = 30, 6|6 = 36, qualquer branco = 0.
