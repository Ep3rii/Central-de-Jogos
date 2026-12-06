# Contrato: módulo de regras do Ludo

Arquivo `public/core/games/ludo.js` (IA em `public/core/games/ludo-ai.js`). Segue o
[contrato de regras de turnos](../../003-jogos-classicos/contracts/turn-rules.md) com os campos
opcionais de [match-seats.md](./match-seats.md). Estado e validação: [data-model.md](../data-model.md).

```js
export const rules = {
  id: 'ludo',
  seats: 4,                                  // máximo por mesa
  minSeats: 2,
  seatLabels: ['Laranja', 'Amarelo', 'Verde', 'Azul'],
  seatLabels(n, teams) {},                       // 2 → ['Laranja','Verde']; 3 → ['Laranja','Amarelo','Verde']; 4 → as 4
  modes: ['tables', 'host'],                 // sem "quem ganha fica" (spec › Out of Scope)
  rematchSeats: 'keep',                  // revanche mantém as cores (FR-025)
  starterOf(state) {},                       // state.starter

  init(options, random, setup) {},           // setup = {seats, teams, starter|null}; starter null → fase opening
  turn(state) {},                            // null se over; senão state.turn
  applyMove(state, seat, move, random) {},   // move = {type:'roll'} | {type:'piece', piece:0..3}
  outcome(state) {},                         // null | {winner, reason:'win', detail:{home:int[n]}}
  legalMoves(state, seat) {},                // [{type:'roll'}] | [{type:'piece', piece}] (uma por opção distinta) | []
  viewFor(state, seat) {},                   // cópia pública (sem informação oculta), igual para todos
  setAway(state, seats, out) {},             // 017 + 3º arg. do Ludo: em seats → 'skipped', em out → 'left', demais 'active'
  howTo(options) {},
  ai: { levels: ['facil', 'medio', 'dificil'], choose(state, seat, level, random) {} },
};
export const meta = { id: 'ludo', name: 'Ludo', /* research, Decisão 18 */ options: [
  { key: 'barreiras', type: 'boolean', label: 'Barreiras', default: false },
] };
export const create = createTurnBasedGame(rules, meta);

// Textos puros (research, Decisão 17), usados pelo cliente e testados em Node:
export function describeLast(last, labels) {}        // frase da última jogada em pt-BR
export function describePiece(state, seat, piece) {}  // rótulo da peça para leitores de tela
```

## Lançamento (`{type: 'roll'}`)

1. `die = 1 + floor(random() × 6)`; `seq += 1`.
2. **Fase `opening`**: registra `opening.rolls[seat] = die`; a vez vai ao próximo `contender` que
   ainda não lançou; depois do último, se o maior é único → `phase = 'play'`, `turn = starter =
   maior`, `awaiting = 'roll'`, `sixes = 0`; se há empate no maior → `contenders = empatados`,
   `rolls` zerados para eles, vez ao primeiro empatado em ordem horária a partir do lugar 0.
   Lançamentos de `opening` não movem peças, não dão novo lançamento e não mexem em `sixes`.
3. **Fase `play`**:
   - se `die === 6` e `sixes === 2` → `last.kind = 'third-six'`, vez passa (FR-008);
   - senão, se `die === 6` → `sixes += 1`;
   - calcula `options` (abaixo). 0 → `last.kind = 'pass'` com `reason`; se `die === 6`, mesmo lugar
     lança de novo (`again: true`), senão a vez passa. 1 → aplica (`auto: true`). ≥ 2 →
     `awaiting = 'piece'`, `last.kind = 'choose'`.
4. Depois de aplicar uma jogada: se o lugar chegou a 4 peças no centro → `phase = 'over'`,
   `winner = seat`; senão, com `die === 6` → `awaiting = 'roll'` do mesmo lugar; senão, próxima vez
   (`sixes = 0`).

## Jogadas possíveis com o número `d` (peça de progresso `p` do lugar `s`)

- `p === 56`: nenhuma.
- `p === −1`: só com `d === 6` → `to = 0` (casa de saída); recusada se houver **barreira** na casa
  de saída (barreiras ligadas). Peça adversária na saída não impede (casa segura).
- `p + d > 56`: nenhuma (número exato, FR-009).
- Barreiras ligadas: para cada passo `q` de `p + 1` até `p + d` que ainda está no trilho comum
  (`q ≤ 50`), se a casa global tem barreira (definição abaixo) → jogada indisponível. Vale para
  barreira própria também.
- Destino no trilho comum, não seguro, com peças de outras cores (lugares `active` ou `skipped`;
  `left` não está no tabuleiro) → `captures` = todas elas (FR-012). Em casa segura, convivem.
- Reta final (51–55) e centro: exclusivos da cor; nunca há captura nem barreira (FR-014).
- Barreira: duas (ou mais, só depois de passar ao computador) peças da mesma cor numa casa do trilho
  comum, `barriers === true` e lugar **não** `skipped` (FR-021).
- Jogadas distintas: agrupadas por `p` (mesma posição = mesmo efeito); a representante é a peça de
  menor número.

## Captura e efeitos

- Peças capturadas voltam para −1 (`last.captured` com o progresso de onde saíram).
- Sem bônus por captura ou por chegar ao centro (spec › Assumptions).

## `setAway(state, seats, out)`

| De → para | Efeito |
| --- | --- |
| `active` → `skipped` | Peças ficam (podem ser capturadas; não formam barreira). Se era a vez dele: descarta `awaiting = 'piece'` e passa a vez. Em `opening`, sai de `contenders` (e, se era o último a lançar, a volta fecha). |
| `active`/`skipped` → `left` | Peças ficam guardadas mas fora do tabuleiro (ignoradas em captura, barreira, desenho). Passa a vez se era dele. |
| `skipped` → `active` | Volta a jogar na próxima vez dele. |
| `left` → `active` | Só quando a base passa o lugar ao computador: peças reaparecem nas posições guardadas, sem capturar ninguém. |

Sem nenhum lugar `active`: a vez fica parada; `turn` continua devolvendo o lugar atual (a base não
agenda ninguém, porque o lugar não tem pessoa ativa nem computador).

## `viewFor(state, seat)`

Igual para todos (`seat` é ignorado): `{n, colors, labels, barriers, phase, pieces (com −2 para
peças de lugar 'left'), status, turn, awaiting, die, sixes, options, opening, last, seq, winner,
home: int[n]}` — cópias, nunca o objeto interno.

## `outcome(state)`

`phase === 'over'` → `{winner, reason: 'win', detail: {home}}` (peças no centro de cada lugar,
FR-015). Fins por desistência, reivindicação ou encerramento vêm da base.

## `howTo(options)`

Tópicos curtos (FR-039), na ordem: objetivo (levar as 4 peças ao centro); quem começa (maior número
no dado; empate, só os empatados jogam de novo; na revanche, o próximo em sentido horário); sair da
base só com 6; com 6, escolher entre sair ou andar e jogar de novo; três 6 seguidos perdem a vez;
captura fora das casas seguras (saídas e estrelas); reta final da sua cor e número exato para o
centro; sem jogada possível, a vez passa sozinha; "Barreiras: ligadas — duas peças da sua cor na
mesma casa bloqueiam a passagem de todos" ou "Barreiras: desligadas"; quem sai ou fica 5 min
desconectado é pulado.

## Computador (`ludo-ai.js`, research Decisões 12 e 13)

```js
export function distinctOptions(state, seat) {}       // = state.options (recalculado se preciso)
export function exposure(state, seat, piece) {}        // chance de captura antes da próxima vez (0..1)
export function scoreMove(state, seat, option) {}      // pontuação do nível difícil
export function choose(state, seat, level, random) {}  // {type:'roll'} | {type:'piece', piece}
```

| Nível | `awaiting === 'roll'` | `awaiting === 'piece'` |
| --- | --- | --- |
| `facil` | `{type:'roll'}` | sorteio uniforme entre as opções distintas |
| `medio` | `{type:'roll'}` | prioridade: captura (maior progresso capturado) > centro > sair da base > casa segura/reta final > peça mais adiantada no trilho comum; empate sorteado |
| `dificil` | `{type:'roll'}` | maior `scoreMove` (pesos da research, Decisão 12); empate sorteado |

Garantias testadas: resposta sempre em `legalMoves`; só usa `viewFor(state, seat)`; síncrono;
≤ 50 ms por chamada; usa só o `random` recebido; ordenação FR-031 (≥ 65% / ≥ 55% / ≥ 55% em 400
partidas de 2 lugares por par, semente fixa, metade com cada nível no lugar 0); preferências FR-032.

## Mensagens (pt-BR, FR-016)

"Não é a sua vez.", "A partida já terminou.", "Jogue o dado primeiro.", "Escolha qual peça vai
andar.", "Escolha uma peça.", "Essa peça não pode andar com N.", "Você está fora desta partida.",
"Jogada inválida.".
