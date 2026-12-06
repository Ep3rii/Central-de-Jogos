# Contrato: módulo de regras das Damas

Implementa o contrato [`turn-rules.md`](../../003-jogos-classicos/contracts/turn-rules.md) da 003.
Transporte, envelope, ações da base (`move`, `resign`, `rematch`, `playCpu`, `watch`, `claimWin`,
ações do host) e visão das mesas: [`match-protocol.md`](../../003-jogos-classicos/contracts/match-protocol.md).
Proposta de empate: [draw-offer.md](./draw-offer.md). Estruturas: [data-model.md](../data-model.md).

## Arquivos

| Arquivo | Exporta | Papel |
| --- | --- | --- |
| `public/core/games/damas-engine.js` | `START_BOARD`, `isDark(i)`, `coord(i)`, `square(coord)`, `generateMoves(board, side, variant)`, `applyToBoard(board, lance)`, `positionKey(board, next)`, `advance(state, lance)`, `drawCause(state)`, `positionFrom(desc)` | Motor puro (sem regra de vez, sem erros de usuário). `drawCause` devolve `'repeticao' \| 'damas-20' \| 'final-damas' \| null` e é usado pelo `outcome` e pelo computador. `positionFrom` monta estados de teste. |
| `public/core/games/damas-ai.js` | `choose(state, seat, level, random)`, `NODE_BUDGET`, `evaluate(state, seat, level)` | Computador (research, Decisão 11). |
| `public/core/games/damas.js` | `rules`, `meta`, `create` | Módulo registrado no catálogo. |

Só APIs comuns ao navegador e ao Node.

## `rules`

```js
export const rules = {
  id: 'damas',
  seats: 2,
  seatLabels: ['Brancas', 'Pretas'],   // o assento 0 (brancas) sempre começa
  drawOffer: true,                     // liga a proposta de empate da base (draw-offer.md)
  init(options, random) {},            // { variant, board: START_BOARD, next: 0, lastMove: null, seen, kingMoves: 0, endgame: null, plies: 0 }
  turn(state) {},                      // outcome(state) ? null : state.next
  applyMove(state, seat, move) {},     // estado novo ou GameError (ver Erros)
  outcome(state) {},                   // ver Resultado
  legalMoves(state, seat) {},          // LanceLegal[]; [] fora da vez ou com a partida terminada
  viewFor(state, seat) {},             // ver Visão
  howTo(options) {},                   // ver Como jogar
  ai: { levels: ['facil', 'medio', 'dificil'], choose },
};
```

### Lance

```text
move = { from: 0..63, path: [0..63, ...] }      // casas escuras; pousos em ordem
```

`applyMove` aceita o lance só se `from` e `path` forem iguais aos de um item de
`legalMoves(state, seat)`. Campos extras são ignorados. Efeito: move a peça pelos pousos, retira as
peças de `captured` **ao fim**, promove se `promotes`, atualiza `lastMove`, `seen`, `kingMoves`,
`endgame`, `plies` e passa a vez.

### Regras de geração (resumo; detalhes em research, Decisão 3)

| Item | Oficial | Caseira |
| --- | --- | --- |
| Pedra anda | 1 casa diagonal para a frente | igual |
| Pedra captura | vizinha, para a frente e para trás | igual |
| Dama anda | qualquer nº de casas livres, 4 diagonais | 1 casa, 4 diagonais |
| Dama captura | à distância; pousa em qualquer casa livre depois da peça | só vizinha; pousa logo depois |
| Captura obrigatória | sim | sim |
| Lei da quantidade | só sequências de maior nº de peças (pedra = dama) | não: qualquer sequência completa |
| Sequência | vai até não haver captura; peça pulada fica até o fim e não é pulada de novo | igual |
| Promoção | só se termina o lance na última fileira | igual |

### Erros

`GameError` com estas mensagens (pt-BR, curtas), na ordem de verificação:

| Situação | Mensagem |
| --- | --- |
| Partida terminada | `A partida já terminou.` |
| Fora da vez | `Não é a sua vez.` |
| `move` sem `from` inteiro 0–63 ou `path` vazio/com casa inválida | `Lance inválido.` |
| `from` sem peça do jogador | `Escolha uma das suas peças.` |
| Há captura e o lance é movimento simples | `Captura obrigatória.` |
| O lance é prefixo de uma captura legal | `Continue capturando: a sequência ainda não terminou.` |
| Oficial: sequência completa válida, mas com menos capturas que o máximo | `Capture o maior número de peças.` |
| Caseira: dama andando ou capturando à distância | `Na regra caseira, a dama anda uma casa por vez.` |
| Qualquer outro lance fora da lista | `Esse lance não é permitido.` |

A base acrescenta antes `Esta partida já terminou.` e `Não é a sua vez.` (`playMove`); a mensagem das
regras aparece igual.

### Resultado

```text
null                                                    // em andamento
{ winner: 0|1, reason: 'win',  detail: { cause: 'sem-pecas' | 'sem-lances' } }
{ winner: null, reason: 'draw', detail: { cause: 'repeticao' | 'damas-20' | 'final-damas' } }
```

Ordem: sem peças → sem lances → repetição → 20 lances de damas → final de damas. Empate por acordo
(`cause: 'acordo'`) é produzido pela base (draw-offer.md).

### Visão (`viewFor(state, seat)`)

```text
{
  variant: 'oficial' | 'caseira',
  board: string(64),                 // '.', 'b', 'B', 'p', 'P'
  next: 0 | 1,
  lastMove: null | { seat, from, path: [..], captured: [..], promoted },
  mustCapture: bool,
  moves: [{ from, path: [..], captured: [..], promotes }],   // só quando seat === next; senão []
  counters: { kingMovesLeft: int | null, endgameLeft: int | null }
}
```

Sem informação oculta: `viewFor(state, null)` (espectadores, host, demonstração) é igual, com
`moves: []`. Cópias: a visão nunca expõe referências do estado.

### Como jogar (`howTo(options)`)

Tópicos curtos, escritos pelo projeto, mencionando a variante em uso:

- Oficial: tabuleiro e posição inicial; brancas começam e, na revanche, as cores trocam; pedra anda
  para a frente e captura para a frente e para trás; captura obrigatória e da maior quantidade;
  captura múltipla, peças saem ao fim; promoção só ao terminar na última fileira; dama voadora;
  vitória (sem peças ou sem lances); empates automáticos e proposta de empate.
- Caseira: os mesmos tópicos, trocando "dama voadora" por "dama anda e captura uma casa por vez" e "da
  maior quantidade" por "você escolhe qual captura fazer", com uma frase inicial "Diferenças em relação
  à regra oficial: …".

### Computador (`ai.choose(state, seat, level, random)`)

- Síncrono; devolve um Lance de `legalMoves(state, seat)` ou `null` se não houver.
- Usa só informação pública: as Damas não têm informação oculta (a visão pública só omite `moves`),
  então o computador lê o estado (`board`, `next`, `variant`, `seen`, `kingMoves`, `endgame`), que
  equivale ao que todo jogador da mesa viu (tabuleiro e histórico da partida), conforme
  `turn-rules.md` ("para jogos sem informação oculta, pode devolver o próprio estado"). `seen` é
  necessário para a busca tratar a repetição como empate. Usa só o `random` recebido; não muda o estado.
- Níveis e orçamentos: research, Decisão 11. Constantes exportadas em `NODE_BUDGET`
  (`{ facil, medio, dificil }`), usadas pelos testes.
- Garantias medidas por `tests/damas-ai.test.js`: 100% legal; ≤ 250 ms por chamada no Node;
  ordem dos níveis ≥ 70% das decididas nas duas variantes (research, Decisão 12).

## `meta`

```js
export const meta = {
  id: 'damas',
  name: 'Damas',
  icon: '⚪',
  description: 'Damas no tabuleiro 8×8, na regra oficial ou caseira. Mesas simultâneas, escolha do host ou quem ganha fica, e computador em três níveis.',
  minPlayers: 1,
  maxPlayers: 200,
  playersLabel: 'Em duplas por mesa ou contra o computador',
  shortDescription: 'Damas 8×8 na regra oficial ou caseira, com computador.',   // ≤ 90, termina em ponto
  color: 'cream',
  options: [{
    key: 'variant', label: 'Regra', type: 'select', default: 'oficial',
    choices: [
      { value: 'oficial', label: 'Oficial', description: 'Dama voadora e captura da maior quantidade.' },
      { value: 'caseira', label: 'Caseira', description: 'Dama anda uma casa e você escolhe a captura.' },
    ],
  }],
};
export const create = createTurnBasedGame(rules, meta);
```

## Invariantes testadas

- `legalMoves` coerente com `applyMove`: todo lance listado é aceito; nenhum lance fora da lista é
  aceito (amostragem em posições aleatórias com semente).
- `applyMove` e `viewFor` não mudam o estado recebido (estado congelado nos testes).
- Toda peça capturada estava no caminho e era do adversário; nenhuma casa é pulada duas vezes.
- A soma das peças só diminui em capturas; pedras só se movem para a frente fora de capturas.
