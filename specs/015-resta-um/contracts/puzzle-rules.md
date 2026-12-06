# Contrato: módulo de regras de quebra-cabeça (e as regras do Resta Um)

Cada quebra-cabeça individual (Resta Um agora; Sudoku, spec 016, depois) escreve **apenas** este
módulo, em `public/core/games/<id>.js`. A base de quebra-cabeças
(`public/core/match/puzzle-game.js`) o transforma num plugin comum (contrato
`specs/001-central-jogos-bingo/contracts/game-plugin.md`) com os modos corrida e livre, relógio do
host, reconexão, visão por destinatário e placar de corridas. É o equivalente, para quebra-cabeças,
do contrato [`turn-rules.md`](../../003-jogos-classicos/contracts/turn-rules.md) da 003.

```js
import { createPuzzleGame } from '../match/puzzle-game.js';
import { GameError } from '../errors.js';

export const rules = {
  id: 'resta-um',

  /** Desafio da corrida/livre. Mesmo resultado para todos numa corrida. `random()` em [0,1). */
  init(options, random) {},

  /** Aplica a jogada; devolve um estado NOVO. Lança GameError(msg pt-BR) se ilegal. */
  applyMove(state, move) {},

  /** Desfaz a última jogada; devolve um estado NOVO. Lança GameError se não houver jogada. */
  undo(state) {},

  /** 'playing' | 'stuck' (sem jogada possível) | 'perfect' (resolvido; a base encerra sozinha). */
  status(state) {},

  /** Lista de jogadas válidas (testes e marcação de destinos no cliente). */
  legalMoves(state) {},

  /** Resumo para o resultado e o ranking: { pegs, perfect, moves, rating }. */
  summary(state) {},

  /** Chave de ordenação dentro da faixa (números, comparados em ordem; menor é melhor). */
  rankKey(result) {},

  /** Visão do próprio tabuleiro para o dono (o host e os outros jogadores nunca recebem). */
  viewFor(state) {},

  /** Tela "Como jogar": tópicos curtos em pt-BR; pode citar o modo escolhido. */
  howTo(options) {},
};

export const meta = { id: 'resta-um', name: 'Resta Um', /* … ver research, Decisão 16 */ };
export const create = createPuzzleGame(rules, meta);
```

Campos opcionais reservados para o Sudoku (016), sem efeito no Resta Um: `lateJoin`
(`'spectate'` padrão | `'join'`), níveis e sorteio do desafio em `init(options, random)`. Acrescentá-los
não pode mudar o comportamento descrito aqui.

## Regras obrigatórias

- `applyMove` e `undo` **nunca** mudam o estado recebido; só usam o `random` injetado (determinismo).
- Mensagens de erro em português, curtas e exibíveis.
- `legalMoves` coerente com `applyMove` (testado: toda jogada listada é aceita; toda jogada aceita
  num conjunto de casos está na lista).
- `status` é `'perfect'` só no objetivo do jogo; `'stuck'` quando `legalMoves` é vazia e não é
  `'perfect'`.
- Todo quebra-cabeça fornece `howTo` e `rankKey`.

## Resta Um

### Tabuleiro

Grade 7×7 (`i = linha × 7 + coluna`), cruz de 33 casas; `null` fora da cruz, `1` peça, `0` vazia.

```text
      0  1  2  3  4  5  6
  0   .  .  ●  ●  ●  .  .
  1   .  .  ●  ●  ●  .  .
  2   ●  ●  ●  ●  ●  ●  ●
  3   ●  ●  ●  ○  ●  ●  ●      ○ = centro vazio (índice 24)
  4   ●  ●  ●  ●  ●  ●  ●
  5   .  .  ●  ●  ●  .  .
  6   .  .  ●  ●  ●  .  .
```

`init()` devolve sempre esse tabuleiro (Assumptions: um desafio só; `random` não é usado).

### Jogada

`move = { from, to }` (índices 0–48). A peça do meio é `over = (from + to) / 2`.

| Situação | Mensagem (`GameError`) |
| --- | --- |
| `from`/`to` não inteiros, fora de 0–48 ou fora da cruz | "Essa casa fica fora do tabuleiro." |
| `from` sem peça | "Escolha uma casa com peça." |
| Linha e coluna diferentes (diagonal ou qualquer outro desvio) | "Pulo na diagonal não vale: só na horizontal ou na vertical." |
| Mesma linha/coluna mas distância ≠ 2 | "A peça pula só por cima de uma vizinha, para a casa logo depois." |
| `over` vazia | "Só dá para pular por cima de uma peça." |
| `to` ocupada | "O destino precisa estar vazio." |
| `undo` sem jogadas | "Não há jogada para desfazer." |

Mensagens da base (não do módulo): "Espere a contagem terminar.", "Este tabuleiro já foi
encerrado.", "O resultado já foi registrado." (desfazer depois do fim), "Você não está nesta
corrida; espere a próxima." (espectador).

### Função pura para o cliente

`export function jumpsFrom(cells, from) → [{ to, over }]`: destinos válidos de uma peça, usada por
`legalMoves`, por `applyMove` (mesma regra) e pelo cliente para marcar destinos e recusar na hora a
peça sem pulo ("Essa peça não tem pulo"). O host continua validando toda jogada.

### `summary`

`{ pegs, perfect: pegs === 1 && cells[24] === 1, moves: moves.length, rating }`, com `rating`
escrito pelo projeto:

| Situação | Frase |
| --- | --- |
| Perfeito | "Perfeito! Uma peça, bem no centro." |
| 1 peça fora do centro | "1 peça: quase perfeito!" |
| 2 a 3 peças | "Muito bom! Faltou pouco." |
| 4 a 6 peças | "Boa! Dá para chegar mais perto." |
| 7 ou mais | "Valeu a tentativa. Que tal outra?" |

### `rankKey(result)`

- Faixa 1 (perfeito): `[timeMs]`.
- Faixa 2 (concluído): `[pegs, timeMs]`.
- Faixa 3 (não concluiu — desistiu ou terminou a corrida com pulo possível — ou jogando, ao vivo):
  `[pegs, lastChangeMs]`.

A faixa é decidida pela base (`completed`, `perfect`); o módulo devolve a chave da faixa recebida
em `result.tier`. `completed` não depende do módulo além de `status`: é `true` quando o tabuleiro
terminou em `'stuck'` ou `'perfect'` (na corrida, encerrar em `'playing'` é desistir; data-model ›
Tabuleiro, transições).

### `howTo(options)`

1. "Toque numa peça e depois numa casa marcada: ela pula por cima da vizinha, que sai do tabuleiro."
2. "Só vale pular na horizontal ou na vertical, sobre uma peça, para uma casa vazia."
3. "O objetivo é deixar uma peça só. Se ela ficar no centro, é vitória perfeita."
4. "Errou? Toque em Desfazer quantas vezes quiser. Sem pulos possíveis, escolha Desfazer ou Encerrar."
5. Corrida: "Corrida: todos começam juntos. Ganha quem fizer perfeito mais rápido; depois, quem
   deixar menos peças." — Livre: "Livre: cada um no seu ritmo. Toque em Novo desafio para recomeçar."
