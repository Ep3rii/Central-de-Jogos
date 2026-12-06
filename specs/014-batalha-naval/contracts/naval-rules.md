# Contrato: regras da Batalha Naval (`public/core/games/naval*.js`)

Implementa o contrato de jogo de turnos da 003
([turn-rules.md](../../003-jogos-classicos/contracts/turn-rules.md)) com as extensões opcionais de
[match-extensions.md](./match-extensions.md). Transporte: `POST /api/action` com `scope: "game"`,
`type: "move"`, `payload: { table, move }` ([match-protocol.md](../../003-jogos-classicos/contracts/match-protocol.md)).
Entidades e transições: [data-model.md](../data-model.md).

## `naval-fleet.js` (puro; importado pelo host e pelo cliente)

```js
export const SIZE = 10;
export const SHIPS;                       // [{ id, name, size }] na ordem de data-model.md
export function label(cell);              // 42 → "C5"
export function shipCells(placed);        // [cells] ou null se sair da grade
export function validateFleet(fleet);     // null (válida) | mensagem pt-BR (primeira falha)
export function canPlace(placed, candidate); // null | mensagem: candidato contra navios já colocados
export function randomFleet(random);      // Frota válida; só usa random(); termina sempre
export const DEFAULT_FLEET;               // frota válida fixa (base das simetrias de reserva)
export function symmetries(fleet);        // as 8 simetrias do quadrado aplicadas à frota (todas válidas)
```

## Jogadas (`move`)

| `move` | Fase | Quem | Efeito |
| --- | --- | --- | --- |
| `{ type: 'ready', fleet: [{ship, cell, dir}] ×5 }` | `placement` | assento não pronto | Valida a frota; guarda; `ready[seat] = true`. Com os dois prontos: `phase = 'battle'`, `next = 0`. |
| `{ type: 'unready' }` | `placement` | assento pronto | `ready[seat] = false`; a frota fica guardada só para o dono (`mine`). |
| `{ type: 'shot', cell }` | `battle` | `seat === next` | Resolve o tiro na grade do outro; `next = 1 − seat` sempre. |

### Recusas (`GameError`, estado e vez inalterados)

| Situação | Mensagem |
| --- | --- |
| `move` sem `type` conhecido | "Jogada inválida." |
| `ready` com frota inválida | mensagem de `validateFleet` (ex.: "Os navios não podem se encostar.") |
| `ready` com o assento já pronto | "Sua frota já está pronta." |
| `unready` sem estar pronto | "Sua frota ainda não está pronta." |
| `ready`/`unready` na batalha | "A batalha já começou; a frota não muda mais." |
| `shot` no posicionamento | "Os navios ainda estão sendo posicionados." |
| `shot` fora da vez | "Aguarde sua vez." |
| `shot` com `cell` ausente, não inteira ou fora de 0..99 | "Escolha uma casa da grade." |
| `shot` em casa já atingida | "Você já atirou nessa casa." |
| qualquer jogada depois do fim | "Esta partida já terminou." (base) |

As recusas dependem só do que o próprio remetente sabe (fase, vez, os próprios tiros, a própria
frota): nenhuma mensagem de erro varia com a frota do adversário.

### Resolução do tiro

1. Casa `.` sem navio → `o`; `last = {by, cell, result: 'agua'}`.
2. Casa `.` com navio que ainda tem outra casa intacta → `x`; `last = {by, cell, result: 'acerto'}`
   (sem `ship`).
3. Casa `.` que é a última intacta do navio → todas as casas do navio viram `#`; o navio entra em
   `sunk`; `last = {by, cell, result: 'afundou', ship}`.

## Funções do contrato

| Função | Comportamento |
| --- | --- |
| `seats` | `2`; `seatLabels: ['Frota A', 'Frota B']` (aparecem em "Sua vez (Frota A)" e no cartão da mesa; o assento 0, Frota A, começa a batalha). |
| `init(options, random)` | `{ phase: 'placement', ready: [false, false], fleets: [null, null], grids: ['.'×100, '.'×100], sunk: [[], []], next: 0, last: null }`. Não usa `random`. |
| `waitingOn(state)` | `placement` → assentos com `ready` falso; `battle` → `[next]`; com resultado → `[]`. |
| `turn(state)` | `battle` sem resultado → `next`; senão `null`. |
| `applyMove(state, seat, move)` | Tabela acima; devolve estado **novo**; nunca muda o recebido. |
| `outcome(state)` | `null` ou `{ winner: 1 − s, reason: 'win', detail: { fleetSunk: s } }` quando `sunk[s]` tem os 5. |
| `legalMoves(state, seat)` | `placement`: um `{type:'ready', fleet}` para cada uma das 8 simetrias de `DEFAULT_FLEET` (todas válidas; a reserva do `cpu.js` sorteia entre elas, então a frota de reserva do computador não é sempre a mesma) se não pronto, `[{type:'unready'}]` se pronto; `battle` na vez: um `shot` por casa `.` da grade do outro; senão `[]`. Coerente com `applyMove` (testado). |
| `viewFor(state, seat, info)` | Visão abaixo. `info` pode faltar (equivale a `{ kind: 'pvp', outcome: null }`). |
| `howTo(options)` | 6 tópicos em pt-BR (research.md › Decisão 23). |
| `ai` | `{ levels: ['facil', 'medio', 'dificil'], choose }`. |

## Visão (`table.board`)

```text
{
  phase: 'placement' | 'battle',
  ready: [bool, bool],
  next: 0 | 1 | null,                 // null no posicionamento e no fim
  grids: [string(100), string(100)],  // tiros recebidos por assento: . o x #
  sunk: [[{ship, cell, dir}], [...]], // navios afundados (públicos)
  remaining: [[id], [id]],            // ids ainda não afundados, na ordem de SHIPS
  last: null | { by, cell, result, ship? },
  stats: [{ shots, hits }, { shots, hits }],
  fleets: null | [Frota, Frota],      // revelado: demo, ou fim com reason ≠ 'aborted'
  mine?: Frota | null                 // SÓ na visão do próprio assento
}
```

Regras obrigatórias:

- A visão pública (`seat` = `null` ou o outro assento) é **função apenas da informação pública**:
  duas partidas com a mesma sequência de resultados de tiros e a mesma situação de posicionamento
  produzem o mesmo JSON, quaisquer que sejam as frotas escondidas (teste de indistinguibilidade).
- `mine` só existe quando `seat` é o assento do destinatário; o campo nem aparece nas outras visões.
- Todas as listas e strings são cópias novas (ninguém mexe no estado pela visão).

## Computador

```js
// naval-ai.js — não importa naval.js e nunca recebe o estado bruto.
export function chooseShot(view, seat, level, random); // → { type: 'shot', cell }

// naval.js
ai.choose(state, seat, level, random) =
  state.phase === 'placement'
    ? { type: 'ready', fleet: randomFleet(random) }
    : chooseShot(viewFor(state, seat, { kind: 'pvp', outcome: null }), seat, level, random);
```

Algoritmos dos níveis: [research.md › Decisão 12](../research.md#decisão-12--computador-algoritmos-dos-três-níveis).
Medição: [research.md › Decisão 14](../research.md#decisão-14--como-os-níveis-são-medidos-nos-testes).

Garantias testadas:

- só atira em casas `.` da grade do adversário; nunca repete; sempre termina em ≤ 100 tiros;
- mesma visão + mesma semente ⇒ mesmo tiro, com frotas adversárias diferentes (cegueira);
- `ai.choose` ≤ 20 ms no Node dos testes; resposta total ≤ 2 s pela base (atraso de 400–900 ms);
- média de tiros em 500 frotas: fácil − médio ≥ 5 e médio − difícil ≥ 5;
- confrontos diretos (200 partidas por par): difícil vence o médio e o médio vence o fácil em ≥ 70%.

## Metadados (`meta`)

```js
export const meta = {
  id: 'naval',
  name: 'Batalha Naval',
  icon: '🚢',
  description: 'Esconda sua frota numa grade 10×10 e afunde a do adversário, um tiro por vez. Mesas simultâneas, escolha do host ou quem ganha fica.',
  minPlayers: 1,
  maxPlayers: 200,
  playersLabel: 'Em duplas por mesa ou contra o computador',
  shortDescription: 'Esconda sua frota e afunde a do adversário, tiro a tiro.',
  color: 'sun',          // confirmado pelo teste de vizinhos da 006 na ordem real do catálogo
  options: [],
};
export const create = createTurnBasedGame(rules, meta);
```
