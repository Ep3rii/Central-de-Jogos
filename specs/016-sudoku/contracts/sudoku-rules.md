# Contrato: regras do Sudoku, gerador e classificador

O Sudoku escreve um **módulo de regras de quebra-cabeça** em `public/core/games/sudoku.js`,
transformado em plugin por `createPuzzleGame(rules, meta)` (base da
[015](../../015-resta-um/plan.md), contrato `puzzle-rules.md` dela). Este documento define o módulo
do Sudoku, os módulos puros de apoio e os **campos opcionais** que ele acrescenta à base. Campos não
citados seguem o contrato da 015.

Todos os módulos usam só APIs comuns ao navegador e ao Node, só o `random` injetado e nunca mudam o
estado recebido.

## Módulo de regras (`sudoku.js`)

```js
import { createPuzzleGame } from '../match/puzzle-game.js';
import { GameError } from '../errors.js';

export const rules = {
  id: 'sudoku',

  // ---- campos opcionais da base (padrão = comportamento do Resta Um) ----
  levels: ['facil', 'medio', 'dificil'],
  limits: [0, 10, 15, 20, 30],          // minutos; 0 = sem limite
  lateJoin: 'join',                     // entra na corrida jogando, tempo desde startedAt
  pausable: true,                       // a base só permite pausa no modo livre
  secret: true,                         // o desafio tem parte só do host (solution)
  finishable: false,                    // a ação `finish` da 015 é recusada no Sudoku

  /** Preparo demorado: iterador em fatias; o último valor é o Desafio completo. */
  prepare({ level }, random) {},        // → Iterator<undefined, Desafio>
  /** Resposta imediata quando o prazo vence (banco transformado). */
  fallback({ level }, random) {},       // → Desafio
  /** Só a parte pública: { id, level, givens }. */
  publicChallenge(challenge) {},

  // ---- grade do jogador ----
  /** Grade nova para o desafio (só a parte pública é necessária). */
  init(publicChallenge) {},             // → { challengeId, values, notes, history }
  /** Aplica { op, cell, digit?, autoClear? }; devolve grade NOVA; lança GameError (pt-BR). */
  applyMove(board, move, publicChallenge) {},
  /** Desfaz a última alteração; lança GameError('Nada para desfazer.') se vazia. */
  undo(board) {},
  /** 'playing' | 'conflicts' | 'full' — só com a grade e os dados (sem solução). */
  status(board, publicChallenge) {},
  /** Progresso exibido: { filled, toFill }. */
  progress(board, publicChallenge) {},
  /** Resumo exigido pela base da 015 (ranking e `boardDone`): { filled, toFill, timeMs? }. */
  summary(board, publicChallenge) {},
  /** Evento de jogada aceita (a base emite para o dono): ['moved', { op, cell }]. */
  moveEvent(move) {},

  // ---- só no host, recebem o Desafio com a solução ----
  /** true se a grade completa é igual à solução. */
  verify(board, challenge) {},
  /** No fim: { correct, wrong, wrongCells: int[] }. */
  result(board, challenge) {},

  /** Visão da grade; reveal = Desafio completo SÓ depois do fim daquela grade. */
  viewFor(board, publicChallenge, { reveal = null } = {}) {},

  /** Chave de classificação (research, Decisão 12). phase: 'live' | 'final'. */
  rankKey(entry, phase) {},
  /** Colunas próprias do placar de corridas: podiums, solved. */
  recordResult(row, entry, place) {},
  /** Ordem do placar na visão: [−wins, −podiums, −solved] (empate: ordem de chegada). */
  scoreKey(row) {},

  /** Tela "Como jogar" (003 › FR-010): regras, lápis, opções, corrida × livre. */
  howTo(options) {},
};

export const meta = {
  id: 'sudoku', name: 'Sudoku', icon: '🔢',
  description: 'Grade 9×9 com solução única em três níveis: cada um resolve no próprio celular, em corrida com a sala ou no seu ritmo.',
  minPlayers: 1, maxPlayers: 200,
  playersLabel: 'Cada um na sua grade, em corrida ou no seu ritmo',
  shortDescription: 'Complete a grade 9×9 sem repetir números, em corrida com a turma.',
  color: 'mint', // tabela de cores do catálogo em specs/ROADMAP-007-019.md (vizinhos: sun, orange, cream)
  options: [
    { key: 'mode',  label: 'Modo', type: 'select', default: 'race',
      choices: [{ value: 'race', label: 'Corrida' }, { value: 'free', label: 'Livre' }] },
    { key: 'level', label: 'Nível', type: 'select', default: 'facil',
      choices: [{ value: 'facil', label: 'Fácil' }, { value: 'medio', label: 'Médio' }, { value: 'dificil', label: 'Difícil' }] },
    { key: 'limit', label: 'Tempo-limite', type: 'select', default: '0',
      choices: [{ value: '0', label: 'Sem limite' }, { value: '10', label: '10 min' }, { value: '15', label: '15 min' },
                { value: '20', label: '20 min' }, { value: '30', label: '30 min' }] },
  ],
};
// Valores de `limit` em TEXTO, como na 015: o formulário do host envia o valor do <select> como
// texto e normalizeOptions (public/core/hub.js) compara com ===; um número aqui faria a escolha do
// host virar o padrão sem aviso. A base converte com Number e compara com rules.limits.

export const create = createPuzzleGame(rules, meta);
```

### Jogadas (`applyMove`)

| `move` | Efeito | Recusa (GameError) |
| --- | --- | --- |
| `{op:'place', cell, digit, autoClear}` | Casa com `digit` → vazia; senão → `digit`. Com `autoClear`, retira `digit` das anotações dos 20 vizinhos. Anotações da própria casa ficam guardadas (escondidas). | Número dado: "Este número faz parte do desafio." |
| `{op:'note', cell, digit}` | Liga/desliga o bit `digit` em `notes[cell]`. | Número dado (mesma mensagem); casa com número: "Apague o número da casa para anotar." |
| `{op:'erase', cell}` | Com número: zera o número. Sem número: zera as anotações. Sem nada: aceito sem histórico. | Número dado (mesma mensagem). |

Validação comum: `cell` inteiro 0–80, `digit` inteiro 1–9, `autoClear` booleano (ausente = `true`)
— senão "Jogada inválida.". Toda jogada que muda algo empilha uma Alteração
([data-model](../data-model.md) › Alteração). Recusas de estado (contagem, pausa, grade terminada,
sem conexão) são da base ([sudoku-protocol.md](./sudoku-protocol.md)).

### Regras obrigatórias

- `applyMove`, `undo` e `init` nunca recebem a solução; `status` decide "completa com repetições"
  só por repetição (003 › FR-018).
- `viewFor` sem `reveal` não contém `solution`, `correct`, `wrong` nem `wrongCells`.
- `rankKey(entry, 'live')` usa só `filled`, `status` e `timeMs`; nunca `correct`/`wrong`.
- O Sudoku **não** fornece `legalMoves` (obrigatório só para quebra-cabeças de movimento, como o
  Resta Um): qualquer número de 1 a 9 numa casa sem número dado é jogada aceita; o contrato da 015
  passa a tratar `legalMoves` como opcional ao incorporar estes campos (T067).
- `status` do Sudoku (`'playing' | 'conflicts' | 'full'`) é traduzido pela base com `secret`:
  `'full'` + `verify` verdadeiro equivale ao `'perfect'` da 015 (encerra a grade como concluída);
  `'conflicts'` equivale a `'playing'` mais o evento `fullConflicts`; não existe `'stuck'`.
- `howTo` cita o lápis, as duas opções, a diferença corrida × livre e que o destaque marca só
  repetições.

## Utilitários da grade (`sudoku-grid.js`) — também usados pelo cliente

```js
export const CELLS = 81;
export const rowOf = (i) => …, colOf = (i) => …, boxOf = (i) => …;
export const UNITS;                    // 27 listas de 9 casas (linhas, colunas, blocos)
export const PEERS;                    // 81 listas de 20 vizinhos
export function merged(givens, values) {}       // int[81] com dados + jogador
export function conflicts(grid) {}              // Set de casas com número repetido na unidade
export function digitCounts(grid) {}            // int[10]: quantas vezes cada número aparece
export function isFull(grid) {}
export function completedUnits(grid) {}         // unidades completas e sem repetição (animação)
export const hasNote = (mask, d) => …, toggleNote = (mask, d) => …, notesList = (mask) => …;
```

Sem nada secreto: o cliente importa este módulo por `/core/games/sudoku-grid.js`.

## Resolvedor e classificador (`sudoku-solver.js`) — só no host e nos testes

```js
export const TECHNIQUES = {
  1: ['nakedSingle', 'hiddenSingle'],
  2: ['nakedPair', 'hiddenPair', 'pointing', 'boxLine', 'nakedTriple'],
  3: ['hiddenTriple', 'xWing', 'swordfish', 'xyWing'],
};
/** Resolve com técnicas até `maxLevel`, sempre a mais simples que avança. */
export function grade(givens, { maxLevel = 3 } = {}) {}
//  → { solved: bool, level: 1|2|3|0, steps: {técnica: vezes}, grid: string(81) }
/** Busca com retrocesso; para ao achar `limit` soluções. */
export function countSolutions(givens, limit = 2) {}   // → { count, first: string(81) | null }
/** Cada técnica também é exportada isoladamente para testes: (candidatos) → eliminações. */
export const techniques = { nakedSingle, hiddenSingle, nakedPair, … };
```

- **Classificação**: fácil ⇔ `solved && level === 1`; médio ⇔ `solved && level === 2`; difícil ⇔
  `solved && level === 3`. `solved: false` nunca é aceito (exigiria tentativa e erro).
- Cada técnica só elimina candidatos impossíveis em qualquer solução (testado com casos positivos e
  negativos por técnica).

## Gerador (`sudoku-generator.js`) — só no host, nos testes e no script do banco

```js
export const GIVENS = { facil: [36, 40], medio: [28, 33], dificil: [0, 30] };  // metas iniciais
/** Iterador: cede a cada unidade de trabalho; termina com um Desafio aceito. */
export function* prepareSteps(level, random) {}
/** Atalho síncrono (testes e script): percorre prepareSteps até o fim. */
export function generate(level, random) {}
/** Transformação aleatória que preserva unicidade e nível. */
export function transform([givens, solution], random) {}
/** Desafio do banco do nível, transformado. */
export function fromBank(level, random, avoid = new Set()) {}
```

Etapas e aceite: research, Decisão 4. O Desafio aceito sempre satisfaz:
`countSolutions(givens).count === 1`, `first === solution` e `grade(givens).level` = nível pedido.

## Executor em fatias (`public/core/match/sliced.js`) — genérico

```js
/**
 * Executa `iterator` em fatias de até `sliceMs`, cedendo com `setTimeout(…, 0)` entre elas.
 * Se `now() >= deadline` ao começar uma fatia, para e chama `onDeadline()`.
 * Devolve { cancel() }. `onDone(valor)` com o valor final do iterador; `onError(erro)`.
 */
export function runSliced(iterator, { now, setTimeout, clearTimeout, sliceMs = 25, deadline, onDone, onDeadline, onError }) {}
```

A base usa `ctx.now`, `ctx.setTimeout` e `ctx.clearTimeout` (cancelados pela central no `endGame`).

## Campos opcionais da base de quebra-cabeças (resumo para incorporar à 015)

| Campo | Efeito na base quando presente |
| --- | --- |
| `levels` | Aceita `level` nas opções, em `startRace` e em `newBoard`; visão leva o nível. |
| `limits` | Lista de tempos-limite aceitos em `startRace` (minutos; 0 = sem limite). |
| `prepare` + `fallback` | Preparo pela fila única com `runSliced`, prazo de 2,5 s a partir do pedido (banco ao vencer), reserva de um desafio por nível em segundo plano, fase `preparing`, `failed` após erro ou 10 s, ação `retryPrepare`. Sem eles: `init(options, random)` síncrono, como no Resta Um. |
| `secret` | A base guarda o Desafio inteiro fora das visões; passa `publicChallenge` às regras; chama `verify`/`result` só no host e `viewFor(…, { reveal })` só depois do fim daquela grade. |
| `lateJoin: 'join'` | Quem entra ou se conecta durante `preparing`/`countdown`/`racing` vira participante, com `startedAt` da corrida. Padrão `'spectate'`. |
| `pausable` | Ações `pause`/`resume` no livre; recusadas na corrida. |
| `rankKey(entry, phase)` | `phase` `'live'` durante a corrida e `'final'` na classificação; se a função ignorar `phase`, vale a mesma chave (Resta Um). |
| `recordResult(row, entry, place)` | Chamado por `race.js` ao gravar o placar, depois das colunas comuns. |
| `newBoard` com `level` no livre | O jogador escolhe o nível do próximo desafio; com `levels` ausente, o pedido ignora `level`. |
| `finishable: false` | A ação `finish` da 015 é recusada ("No Sudoku, complete a grade ou peça um novo desafio."). Padrão `true`. |
| `summary(board, publicChallenge)` | Recebe o desafio público quando há `secret`; sem `secret`, `summary(state)` como na 015. |
| `moveEvent(move)` | Nome e dados do evento de jogada aceita; sem ele, a base usa o evento da 015 (`jumped`). |
| `legalMoves` opcional | Ausente: a base não o consulta (validação só em `applyMove`). |
| `scoreKey(row)` | Ordem do placar na visão; sem ele, a ordem da 015 (`wins`, `perfect`, `best`). Com `recordResult`, a base grava só `played` e `wins` e delega o resto às regras; sem ele, a base grava as colunas da 015 (`best`, `bestPerfect`, `perfect`) como hoje, sem mudar o Resta Um. O placar é por jogo (`ctx.session` é um por `gameId` em `hub.js`), então as colunas dos dois jogos nunca se misturam. |
| fase `preparing` | Só com `prepare`: `holdsPlayer` e `lateJoin` valem também nela; `endRace` nela cancela sem placar. |

Testes da base rodam com um quebra-cabeça fictício **sem** esses campos para provar que o
comportamento do Resta Um não muda.
