---
description: "Lista de tarefas da feature 016 (Sudoku)"
---

# Tasks: Sudoku

**Input**: Design documents from `/specs/016-sudoku/`

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md),
[data-model.md](./data-model.md), [contracts/sudoku-rules.md](./contracts/sudoku-rules.md),
[contracts/sudoku-protocol.md](./contracts/sudoku-protocol.md),
[contracts/sudoku-ui.md](./contracts/sudoku-ui.md), [quickstart.md](./quickstart.md)

**Tests**: incluídos e obrigatórios — a constituição (princípio VI) e os SC-001, SC-002, SC-004,
SC-005 e SC-009 exigem testes automatizados do resolvedor, do gerador, do prazo, das regras, da visão
sem solução e da reconexão; o SC-003 exige teste de carga; o SC-006, o SC-007 e o SC-010 exigem as
checagens do E2E de layout. Em cada fase, os testes são escritos **antes** da implementação e devem
falhar até ela ficar pronta.

**Organization**: uma fase por história da [spec](./spec.md), em ordem de prioridade: **US1**
(resolver no próprio celular, P1, MVP), **US2** (corrida, P1), **US3** (lápis e ajudas, P2),
**US4** (modo livre, P2), **US5** (tela pequena, paisagem, tema e acessibilidade, P2), **US6**
(conexão, entradas e saídas, P3). O gerador, o resolvedor, o banco e o preparo em fatias ficam na
Fase 2, porque nenhuma história funciona sem um desafio pronto.

**Dependências de outras specs**: base de partidas da 003 (3.1.0: `ctx.now`, `ctx.session`,
`ctx.setTimeout`, `ctx.clearTimeout`, `onPlayerStatus`, `holdsPlayer`, tela "Como jogar") e
metadados da 006 (3.2.2: `playersLabel`, `shortDescription`, `color`, `mascot(cls, pose)`, `haptic`)
— já entregues. Specs 007 (tema) e 008 (animações): **não bloqueiam**; as tarefas usam só tokens de
cor e, se a 008 já existir, os movimentos nomeados dela (research › Decisões 13 e 14).

**Base de quebra-cabeças (015)**: `public/core/match/puzzle-game.js`, `public/core/match/race.js` e
`public/js/puzzle-ui.js` são criados pela **015 (Resta Um), dona da base**, que é entregue antes do Sudoku (ordem do
[ROADMAP](../ROADMAP-007-019.md); research › Decisão 1). O Sudoku **depende da 015** e só acrescenta
campos opcionais. A tarefa T001 confere a situação:

- **Situação A** — a base já existe (Resta Um entregue): as tarefas marcadas "(B: …)" só
  acrescentam os campos opcionais do Sudoku, sem mudar o comportamento do Resta Um, e os testes
  `tests/race.test.js`, `tests/puzzle-*.test.js` e `tests/resta-um*.test.js` continuam verdes.
- **Situação B** — a base não existe: **não ocorre na ordem do ROADMAP**. Se ainda assim acontecer
  (entrega fora da ordem, decisão do dono registrada no `PENDENCIAS.md`), as tarefas marcadas
  "(B: …)" executam as tarefas citadas de [specs/015-resta-um/tasks.md](../015-resta-um/tasks.md)
  exatamente pelos contratos da 015 (que continua dona: nomes, mensagens e eventos de lá), com um
  quebra-cabeça fictício nos testes no lugar do Resta Um.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: pode rodar em paralelo (arquivos diferentes, sem dependência de tarefa incompleta)
- **[Story]**: história da spec atendida (US1 a US6)

## Path Conventions

Projeto único (plan.md › Structure Decision): núcleo em `public/core/`, telas em `public/js/` e
`public/games/<id>/`, testes em `tests/` (`node --test`), E2E de layout em `tests/e2e/layout.mjs`,
ferramenta de desenvolvimento em `scripts/`. `server/` e `LocalServerPlugin.java` não mudam.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: pastas, arte, folha de estilo vazia e grades de teste do próprio projeto; nada de
lógica ainda.

- [ ] T001 Criar a pasta `public/games/sudoku/` e conferir se `public/core/match/puzzle-game.js`, `public/core/match/race.js`, `public/js/puzzle-ui.js` e `public/core/games/resta-um.js` já existem; registrar no início do trabalho se vale a Situação A ou B deste arquivo (plan.md › Depende de; research.md › Decisão 1)
- [ ] T002 [P] Criar a arte própria em `public/games/sudoku/icon.svg`: quadrada, grade 3×3 de blocos com alguns números em traço simples, `currentColor`/tokens onde a arte permitir, sem marcas nem fontes de terceiros (contracts/sudoku-ui.md; constituição, princípio V)
- [ ] T003 [P] Criar `public/games/sudoku/style.css` com o cabeçalho de seção e só variáveis locais que apontam para tokens (`--sdk-given-bg: var(--card-2)` etc., papéis de contracts/sudoku-ui.md › Papéis de cor), sem nenhuma cor literal (FR-031; research.md › Decisão 13)
- [ ] T004 [P] Criar `tests/sudoku-fixtures.js` (não é teste) com material montado pelo próprio projeto, nunca copiado de livros, sites ou aplicativos: um desafio fácil fixo com a solução (texto de 81 caracteres); para cada técnica de `TECHNIQUES` uma grade de candidatos em que ela elimina e outra em que não se aplica; uma grade com 0 soluções, uma com 2+ e uma que só se resolve com tentativa e erro; comentário explicando a origem (obtidas à mão ou por script descartável **fora do repositório**) e que os próprios testes as validam (research.md › Decisões 3, 7 e 23; FR-002)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: módulos puros da grade, do resolvedor e do gerador; banco de base; executor em fatias;
núcleo da base de quebra-cabeças com os campos opcionais `levels`, `secret` e `prepare`/`fallback`.
Sem isso nenhum jogador recebe um desafio.

**⚠️ CRITICAL**: nenhuma história começa antes desta fase.

### Testes da fundação ⚠️

- [ ] T005 [P] Testes da grade em `tests/sudoku-grid.test.js`: `rowOf`/`colOf`/`boxOf` nas 81 casas; `UNITS` com 27 unidades de 9 casas sem repetição; `PEERS` com exatamente 20 vizinhos por casa e sem a própria; `merged(givens, values)`; `conflicts` marca só casas com número repetido na mesma unidade (nunca compara com solução) e devolve conjunto vazio sem repetições; `digitCounts`; `isFull`; `completedUnits` só com unidades completas e sem repetição; `hasNote`/`toggleNote`/`notesList` para os bits 1–9 (contracts/sudoku-rules.md › Utilitários da grade; research.md › Decisão 2; FR-011)
- [ ] T006 [P] Testes do resolvedor em `tests/sudoku-solver.test.js` com `tests/sudoku-fixtures.js`: cada técnica de `techniques` com o caso que elimina (só candidatos impossíveis) e o caso que não se aplica; `grade(givens)` devolve `level` igual à camada mais alta usada e `steps` coerente; `maxLevel` limita as camadas; a grade de tentativa e erro termina com `solved: false`; `countSolutions` com 0, 1 e 2+ soluções e `first` igual à solução quando única; nenhuma função muda a entrada (contracts/sudoku-rules.md › Resolvedor e classificador; research.md › Decisões 3 e 7; FR-003) — depende de T004
- [ ] T007 [P] Testes do gerador em `tests/sudoku-generator.test.js` (SC-001): 100 desafios por nível com sementes fixas; 100% com `countSolutions(givens).count === 1` e `first === solution`; 100% com `grade(givens)` `solved: true` e `level` igual ao pedido; `givens` coincide com `solution` onde há número dado; fácil com pelo menos 36 números dados; média de números dados fácil > médio > difícil; fácil nunca usa técnica das camadas 2 e 3, médio usa pelo menos uma da 2 e nenhuma da 3, difícil usa pelo menos uma da 3; mesma semente → mesmo desafio; no fácil e no médio, casas dadas simétricas pela rotação de 180° (a passada de casas isoladas só existe no difícil) (data-model.md › Desafio.givens, Desafio.solution, Desafio.level; research.md › Decisões 4 e 23; SC-001)
- [ ] T008 [P] Testes do banco em `tests/sudoku-banco.test.js`: 24 pares por nível; cada par com solução única pelo contador, igual à solução guardada, e no nível do resolvedor; nenhum par repetido; 50 transformações sorteadas por `transform` mantêm unicidade, nível e coerência dados × solução; `fromBank(level, random, avoid)` não repete um desafio de base que esteja em `avoid` enquanto houver outro no nível (data-model.md › Banco de base.facil, Banco de base.medio, Banco de base.dificil; research.md › Decisão 6)
- [ ] T009 [P] Testes do prazo em `tests/sudoku-prazo.test.js` (SC-002): `runSliced` com relógio e `setTimeout` simulados cede entre fatias, respeita `sliceMs`, chama `onDone` com o valor final, `onError` em exceção, `onDeadline` quando `now() >= deadline` ao começar uma fatia, e `cancel()` impede chamadas posteriores; com relógio simulado, um iterador lento estoura o prazo de 2,5 s, cai no `fallback` e o total fica < 3 s; em tempo real no Node, 30 desafios por nível gerados sem prazo, nenhuma fatia de `prepareSteps` acima de 25 ms (com margem documentada) e nenhum desafio acima de 750 ms, registrando no log a taxa de uso do banco esperada (contracts/sudoku-rules.md › Executor em fatias; research.md › Decisões 5, 21 e 22; FR-004)

### Implementação da fundação

- [ ] T010 [P] Implementar `public/core/games/sudoku-grid.js` conforme contracts/sudoku-rules.md › Utilitários da grade: índice `linha × 9 + coluna`, `UNITS` e `PEERS` pré-calculados uma vez, funções puras sem nada secreto e só APIs comuns ao navegador e ao Node (data-model.md › Grade do jogador.notes — máscara de bits; research.md › Decisão 2) — depende de T005
- [ ] T011 Implementar a base de `public/core/games/sudoku-solver.js`: candidatos em máscara de bits, laço "técnica mais simples que avança, voltar ao início depois de cada avanço", `grade(givens, { maxLevel })` → `{ solved, level, steps, grid }`, `countSolutions(givens, limit = 2)` por retrocesso (casa com menos candidatos primeiro, para na segunda solução) e as técnicas da camada 1 (`nakedSingle`, `hiddenSingle`) exportadas em `techniques` (research.md › Decisões 3 e 7) — depende de T006, T010
- [ ] T012 Acrescentar a `public/core/games/sudoku-solver.js` as técnicas da camada 2 (`nakedPair`, `hiddenPair`, `pointing`, `boxLine`, `nakedTriple`), cada uma só eliminando candidatos impossíveis em qualquer solução (contracts/sudoku-rules.md › Resolvedor e classificador) — depende de T011
- [ ] T013 Acrescentar a `public/core/games/sudoku-solver.js` as técnicas da camada 3 (`hiddenTriple`, `xWing`, `swordfish`, `xyWing`) e fechar `TECHNIQUES`; `tests/sudoku-solver.test.js` todo verde (research.md › Decisão 3; FR-003) — depende de T012
- [ ] T014 Implementar `public/core/games/sudoku-generator.js`: `GIVENS`, `prepareSteps(level, random)` como iterador que cede a cada unidade de trabalho (passo da busca da solução, tentativa de retirada de par simétrico, passada final de casas isoladas, aceite) e termina com o desafio aceito; `generate(level, random)` síncrono; aceite só com `grade().level` exatamente igual ao nível e contador independente com uma solução igual à guardada; só o `random` injetado (data-model.md › Desafio.givens, Desafio.solution, Desafio.level; research.md › Decisão 4; FR-002; FR-003) — depende de T007, T013
- [ ] T015 Calibrar as faixas `GIVENS` de `public/core/games/sudoku-generator.js` com as séries de `tests/sudoku-generator.test.js` e o orçamento de `tests/sudoku-prazo.test.js` (medir tentativas e tempo por nível); se as faixas mudarem em relação a research.md › Decisão 4, registrar os valores e o motivo em `PENDENCIAS.md` no commit da fase (data-model.md › Desafio.givens — no fácil, pelo menos 36 números dados) — depende de T014
- [ ] T016 [P] Implementar `runSliced(iterator, { now, setTimeout, clearTimeout, sliceMs = 25, deadline, onDone, onDeadline, onError })` em `public/core/match/sliced.js`: puro, sem acesso a `ctx`, cede com `setTimeout(…, 0)` entre fatias, confere o prazo no começo de cada fatia, devolve `{ cancel() }` (contracts/sudoku-rules.md › Executor em fatias; research.md › Decisão 5) — depende de T009
- [ ] T017 Acrescentar a `public/core/games/sudoku-generator.js` `transform([givens, solution], random)` (permutação dos números, linhas dentro de faixas, colunas dentro de pilhas, faixas, pilhas e transposição) e `fromBank(level, random, avoid)` (contracts/sudoku-rules.md › Gerador; research.md › Decisão 6) — depende de T014
- [ ] T018 Criar `scripts/sudoku-banco.mjs` (Node puro, ferramenta de desenvolvimento, fora do app) que usa `generate` com semente fixa e grava `public/core/games/sudoku-banco.js` com cabeçalho (semente, data, "gerado pelo projeto; não editar à mão") e os 24 pares por nível; rodar o script uma vez e conferir `tests/sudoku-banco.test.js` verde (data-model.md › Banco de base.seed, Banco de base.facil, Banco de base.medio, Banco de base.dificil; research.md › Decisão 6; constituição, princípios IV e V) — depende de T015, T017, T008
- [ ] T019 Base de quebra-cabeças. (B: executar as tarefas T004–T008 de `specs/015-resta-um/tasks.md` — `rankRace` em `public/core/match/race.js` com `tests/race.test.js`, núcleo de `createPuzzleGame` em `public/core/match/puzzle-game.js` com `tests/puzzle-game.test.js` usando um quebra-cabeça fictício, e a seção da base em `specs/001-central-jogos-bingo/contracts/game-plugin.md`.) Situação A: rodar esses testes e conferir a base contra `specs/015-resta-um/contracts/puzzle-rules.md` e `puzzle-protocol.md` (research.md › Decisão 1)
- [ ] T020 Testes dos campos opcionais em `tests/puzzle-game.test.js` com dois quebra-cabeças fictícios, um **sem** campos opcionais (comportamento da 015 intacto) e um **com** `levels`, `secret`, `prepare` e `fallback`: `level` aceito nas opções e validado ("Nível inválido."); com `secret`, `applyMove`/`undo`/`init`/`status`/`progress` recebem só `publicChallenge` e `verify`/`result` só rodam no host; preparo pela fila única FIFO (um de cada vez), prazo de 2,5 s contado do pedido inclusive na fila, `fallback` ao vencer, reserva de um desafio por nível só com a fila vazia e reposta ao ser usada, `failed` após exceção ou 10 s sem resposta, `retryPrepare` cria pedido novo, `endGame` cancela fatias e temporizadores (nenhum dispara depois); `prep: { ms, source }` só na visão do host (data-model.md › Pedido de preparo.level, Pedido de preparo.for, Pedido de preparo.requestedAt, Pedido de preparo.state; Desafio.source, Desafio.prepMs; contracts/sudoku-rules.md › Campos opcionais da base) — depende de T019 (mesmo arquivo)
- [ ] T021 Em `public/core/match/puzzle-game.js`: campos opcionais `levels` e `secret` — mapa interno com o Desafio inteiro por `challengeId`, regras e visões recebem só `rules.publicChallenge(challenge)`, `verify`/`result` chamados só no host; nível nas opções do jogo; ausência dos campos mantém o comportamento da 015 (data-model.md › Desafio.id, Desafio.level, Desafio.solution — secreto; research.md › Decisão 8; FR-005) — depende de T020
- [ ] T022 Em `public/core/match/puzzle-game.js`: preparo com `rules.prepare`/`rules.fallback` pela fila única, executado com `runSliced` sobre `ctx.now`, `ctx.setTimeout` e `ctx.clearTimeout`; prazo de 2,5 s a partir de `requestedAt`; reserva por nível em segundo plano descartada no `endGame`; estado `failed` e ação de host `retryPrepare`; `prepMs` e `source` do último preparo em `prep` na visão do host; sem `prepare`, `init(options, random)` síncrono como no Resta Um (data-model.md › Pedido de preparo.level, Pedido de preparo.for, Pedido de preparo.requestedAt, Pedido de preparo.state; Desafio.source, Desafio.prepMs; contracts/sudoku-protocol.md › Ações do host; research.md › Decisão 5) — depende de T016, T021

**Checkpoint**: `npm test` verde (testes novos e antigos); Bingo, Jogo da Velha e, na Situação A, Resta
Um intactos; SC-001 e a parte automática do SC-002 cobertos.

---

## Phase 3: User Story 1 — Resolver um Sudoku no próprio celular (Priority: P1) 🎯 MVP

**Goal**: grade 9×9 com números dados travados, seleção em duas etapas, teclado próprio, apagar,
desfazer sem limite, cronômetro, número completo marcado no teclado, conclusão conferida pelo host
com mascote "comemorando" e vibração; jogável no modo livre mínimo, sem a solução sair do host.

**Independent Test**: host + 1 jogador, Sudoku no nível fácil em modo livre, num celular de 360 px:
seleção, entrada pelo teclado, apagar, desfazer, números dados travados, cronômetro e conclusão (spec
› US1; quickstart › Manual 3 e 7).

### Tests for User Story 1 ⚠️

> Escrever antes da implementação e confirmar que falham.

- [ ] T023 [P] [US1] Testes das regras em `tests/sudoku.test.js` com o desafio fixo de `tests/sudoku-fixtures.js` (FR-001): `init` com `values` e `notes` zerados e `history` vazio; `place` coloca, troca e "mesmo número apaga"; `erase` zera o número; jogada em casa com número dado recusada com "Este número faz parte do desafio."; validação de `cell` 0–80, `digit` 1–9 e `autoClear` booleano com "Jogada inválida."; jogada sem efeito aceita sem entrar no histórico; `undo` até o início e "Nada para desfazer."; `status` `playing`/`conflicts`/`full` só por repetição; `progress` com `toFill = 81 − dados`; `verify` e `result` (`correct`, `wrong`, `wrongCells`); `viewFor` sem `reveal` não contém `solution`, `correct`, `wrong` nem `wrongCells`; `publicChallenge` só com `{ id, level, givens }`; `summary` com `filled`/`toFill`; `moveEvent` devolve `['moved', { op, cell }]`; `finishable === false`; opção `limit` com valores em texto (`'0'`, `'10'`, `'15'`, `'20'`, `'30'`) e `normalizeOptions` de `public/core/hub.js` preservando `'10'` (não volta ao padrão); nenhuma função muda o estado recebido; `howTo` cita lápis, as duas opções, corrida × livre e que o destaque marca só repetições; `meta` com `shortDescription` de 65 caracteres terminada em ponto (data-model.md › Grade do jogador.values, Grade do jogador.history, Grade do jogador.fullConflicts; Alteração.op, Alteração.cell, Alteração.prevValue; contracts/sudoku-rules.md › Jogadas, Regras obrigatórias; SC-005)
- [ ] T024 [P] [US1] Testes do livre mínimo em `tests/sudoku-free.test.js` com o Sudoku real e `new Hub({ now })`: início com `mode: 'free'` pede um desafio no nível escolhido para cada jogador conectado, sem contagem; `me.preparing` verdadeiro até a grade chegar; grade `solving` com `startedAt` na entrega; jogadas validadas no host; grade completa com repetições → evento `fullConflicts` só para o dono, `fullConflicts: true` e sem conclusão; grade certa → `verify`, `status: 'solved'`, `finishedAt`, evento `boardDone {id, timeMs}` para o dono e o host; jogadas depois recusadas com "O desafio já terminou."; a visão leva `reveal` só depois de `solved` (data-model.md › Grade do jogador.status, Grade do jogador.startedAt, Grade do jogador.finishedAt; Modo livre.boards; contracts/sudoku-protocol.md › Eventos; FR-013; FR-014)
- [ ] T025 [P] [US1] Testes da solução escondida em `tests/sudoku-hidden.test.js` (SC-004), parte do livre: a cada mudança, serializar a visão de cada destinatário (jogador, host, host com "Jogar também") e cada evento emitido; nenhum contém o campo `solution` nem a solução como texto ou lista antes do fim da grade daquele jogador; depois, só a visão do próprio jogador a contém; a visão de um jogador nunca leva a grade de outro; a do host nunca leva grades (data-model.md › Desafio.solution; contracts/sudoku-protocol.md › Garantias; research.md › Decisão 8; FR-005)
- [ ] T026 [P] [US1] Testes das funções puras do cliente em `tests/sudoku-client.test.js` (mesmo esqueleto de `tests/match-ui.test.js` para importar no Node, sem DOM): tocar casa só devolve nova seleção, nunca jogada; tecla de número sem seleção → aviso local "Escolha uma casa."; com número dado selecionado → aviso local "Este número faz parte do desafio" e nenhuma jogada; com casa do jogador selecionada → `move {op:'place', cell, digit, autoClear}`; casas realçadas (linha, coluna, bloco e mesmo número); número que aparece 9 vezes marcado "completo" sem ser desativado; formato do cronômetro `m:ss` a partir de `serverNow` e `startedAt` (contracts/sudoku-ui.md › Grade, Teclado e botões; FR-006; FR-007; FR-012)
- [ ] T027 [P] [US1] Acrescentar ao `tests/e2e/layout.mjs` as checagens do Sudoku em retrato (jogador e host com "Jogar também"): 320×568 e 360×740 com a grade inteira, sem rolagem horizontal; teclado 1–9, Lápis, Apagar e Desfazer ≥ 44 px; cronômetro visível; tocar 20 casas sorteadas a 320 px não muda nenhum valor da grade (SC-007); capturas `tests/e2e/out/016-*.png` (contracts/sudoku-ui.md › Garantias conferidas pelo E2E; FR-030; SC-006)

### Implementation for User Story 1

- [ ] T028 [US1] Regras do Sudoku em `public/core/games/sudoku.js` conforme contracts/sudoku-rules.md › Módulo de regras: `init`, `applyMove` (`place` e `erase`; `note` e `autoClear` chegam na US3), `undo`, `status`, `progress`, `verify`, `result`, `viewFor` com `reveal`, `publicChallenge`; mensagens de `GameError` exatamente as do contrato; histórico empilhando uma Alteração por jogada que muda algo (data-model.md › Grade do jogador.challengeId, Grade do jogador.values, Grade do jogador.notes, Grade do jogador.history, Grade do jogador.fullConflicts; Alteração.op, Alteração.cell, Alteração.prevValue, Alteração.prevNotes; research.md › Decisões 9 e 10) — depende de T023
- [ ] T029 [US1] Em `public/core/games/sudoku.js`: `prepare`/`fallback` sobre `prepareSteps`/`fromBank` (id hex de 8 caracteres com o `random` injetado, `source` `'gerado'`/`'banco'`), campos opcionais `levels`, `limits`, `secret`, `howTo(options)` com texto próprio, `meta` da research.md › Decisão 20 (`playersLabel`, `shortDescription`, `color: 'mint'` (tabela de cores do catálogo em `specs/ROADMAP-007-019.md`), `options` `mode`/`level`/`limit` com padrões `race`/`facil`/`'0'`, valores de `limit` em texto como na 015; `finishable: false`, `summary`, `moveEvent`, `scoreKey`) e `create = createPuzzleGame(rules, meta)`; registrar em `public/core/games/index.js` depois do Resta Um, se existir; `tests/catalog-meta.test.js` existente deve passar (data-model.md › Desafio.id, Desafio.level, Desafio.source; Corrida.level, Corrida.limitMin — opções de início; FR-017; FR-018; FR-034) — depende de T028, T018, T022
- [ ] T030 [US1] Livre mínimo e conclusão em `public/core/match/puzzle-game.js` (B: como a T016 de `specs/015-resta-um/tasks.md`): no início em `free`, um pedido de preparo por jogador conectado (`for` = id) e em `onPlayerJoin`; grade entregue com `startedAt = ctx.now()`; após cada jogada aceita, `status` `'full'` → `verify` → `solved` com `finishedAt`, `'conflicts'` → `fullConflicts`; eventos `moved {op, cell}` (por `rules.moveEvent`), `undone` e `fullConflicts` só para o dono e `boardDone {id, timeMs}` para o dono e o host; `'full'` + `verify` equivale ao `'perfect'` da 015; `me.board` com `filled`, `toFill`, `canUndo` e `reveal` só depois do fim (data-model.md › Grade do jogador.startedAt, Grade do jogador.finishedAt, Grade do jogador.status; Modo livre.boards; contracts/sudoku-protocol.md › Visão, Eventos; FR-005; FR-014) — depende de T029, T024
- [ ] T031 [US1] Parte do jogador em `public/js/puzzle-ui.js` (B: como a T017 de `specs/015-resta-um/tasks.md`): linha de status com cronômetro local ancorado em `serverNow`, espaço do tabuleiro, `toast` com a mensagem do host em erro, "Preparando desafio…" com `mascot(cls, 'esperando')` enquanto `me.preparing`, área de conclusão com tempo final e `mascot(cls, 'comemorando')` (contracts/sudoku-ui.md › Telas por papel e fase; FR-015) — depende de T030
- [ ] T032 [US1] Cliente em `public/games/sudoku/client.js`: `mount(root, api)` sobre o `puzzle-ui`; grade de 81 `<button>` com seleção em duas etapas, realce de linha, coluna, bloco e mesmo número; teclado 2×6 (`1 2 3 4 5 Lápis` / `6 7 8 9 Apagar Desfazer`, Lápis ainda sem efeito até a US3) com números completos marcados; Apagar (`erase`), Desfazer (`undo`, inativo sem `canUndo`); aviso local para número dado; conclusão com `api.vibrate`/`haptic` curto sem erro sem suporte; funções puras exportadas cobertas por T026; nenhum `<input>`, `<select>` puro, `confirm()` ou `alert()` (contracts/sudoku-ui.md › Grade, Teclado e botões; FR-006 a FR-008; FR-012; FR-015) — depende de T026, T031
- [ ] T033 [US1] Estilos da grade e do teclado em retrato em `public/games/sudoku/style.css`: grade com `aspect-ratio: 1` e `width: min(100%, altura disponível)` usando `--topbar-h`, `--bottombar-h` e `var(--ingame-chrome-h, 90px)`; casa = botão cobrindo a célula, sem `gap` tocável, linhas finas por `--line` e grossas entre blocos por `--text`; dado com peso 800 + fundo próprio, jogador com peso 500; seleção com borda grossa, linha/coluna/bloco com `--tint-sun-soft`, mesmo número com sublinhado + `--tint-orange-soft`; teclas ≥ 44 px; sem `:has()` no essencial (contracts/sudoku-ui.md › Grade, Papéis de cor; FR-030; FR-031) — depende de T032

**Checkpoint**: `npm test` verde com T023–T026; `node tests/e2e/layout.mjs` com T027 verde;
quickstart › Manual 3 e 7 funcionando no navegador em modo livre. **MVP entregável** (Sudoku jogável
sozinho no modo livre).

---

## Phase 4: User Story 2 — Corrida com a sala inteira (Priority: P1)

**Goal**: preparo com "Preparando desafio…", mesmo desafio para todos, contagem de 3 s sem números
dados, tempo-limite, ranking ao vivo por casas preenchidas, fim por todos/tempo/host, classificação
final com "não concluiu" por certas e erradas, solução revelada, placar com pódios e resolvidos,
"Nova corrida".

**Independent Test**: host + 2 jogadores, corrida no fácil com 10 min: um conclui e o outro não;
mesma grade nos dois, ranking do host atualizado em < 1 s, classificação final com quem terminou à
frente (spec › US2; quickstart › Manual 2, 6–8).

### Tests for User Story 2 ⚠️

- [ ] T034 [P] [US2] Testes da corrida em `tests/sudoku-race.test.js` com relógio simulado (`new Hub({ now })`): início em `race` entra em `preparing`; `countdownEndsAt = pronto + 3000`; todos os participantes com o mesmo `challengeId`; `givens` ausente na contagem e presente em `racing`; jogadas na contagem recusadas com "Espere a contagem terminar."; `startRace` validado ("Nível inválido.", "Tempo-limite inválido.", "Nenhum jogador conectado para a corrida.", "Já há uma corrida em andamento."), com `limit` em número ou texto; opção de início `limit: '10'` gera `limitMin: 10`; `race.ranking` vazio na visão de participante durante `preparing`/`countdown`/`racing` e completo para o host; ranking ao vivo por casas preenchidas, nunca por certas; concluído com `place` e `timeMs`; tempos iguais ao décimo de segundo dividem a colocação; fim por todos (`all`), por `endsAt` (`time`) e por `endRace` (`host`); `endRace` em `preparing` ou na contagem cancela a corrida sem classificação nem placar (`race: null`); todos os participantes saindo cancelam sem placar; grades não concluídas viram `unfinished`; classificação final por certas, depois menos erradas, depois nome (pt-BR, sem diferenciar maiúsculas e acentos); `correct`/`wrong` só em `finished`; `reveal` com `wrongCells` só depois do fim; removido sai do ranking e da classificação; `endGame` no meio sem classificação nem placar e nenhum temporizador dispara depois; placar `played`/`wins`/`podiums`/`solved` gravado uma vez por corrida e preservado entre `endGame` e `startGame`; "Nova corrida" troca nível e limite (data-model.md › Corrida.phase, Corrida.level, Corrida.limitMin, Corrida.challengeId, Corrida.countdownEndsAt, Corrida.startedAt, Corrida.endsAt, Corrida.ranking, Corrida.endedBy; Linha do ranking.place, Linha do ranking.filled, Linha do ranking.toFill, Linha do ranking.timeMs, Linha do ranking.status, Linha do ranking.correct, Linha do ranking.wrong; Placar de corridas.rows, Placar de corridas.order; FR-019 a FR-023; FR-025; FR-029)
- [ ] T035 [US2] Acrescentar a `tests/sudoku-hidden.test.js` a parte da corrida: em `preparing`, `countdown` e `racing`, nenhuma visão (jogador, host, host com "Jogar também") nem evento (`countdown`, `raceStarted`, `moved`, `undone`, `boardDone`, `raceFinished`) contém a solução, casas certas ou erradas; quem concluiu antes do fim **não** recebe `reveal` até a corrida terminar; em `finished`, cada jogador recebe só a própria solução revelada (data-model.md › Desafio.solution; Linha do ranking.correct, Linha do ranking.wrong; research.md › Decisão 8; SC-004) — depende de T025 (mesmo arquivo)
- [ ] T036 [P] [US2] Teste de carga em `tests/sudoku-load.test.js`: corrida com 8 jogadores simulados, uma jogada de cada; montagem das visões do host e dos 8 jogadores a cada jogada em < 1 s (research.md › Decisão 21; SC-003)
- [ ] T037 [P] [US2] Acrescentar a `tests/race.test.js`: `rankRace` passa `phase` `'live'`/`'final'` a `rankKey`; um `rankKey` fictício que ignora `phase` mantém a chave única da 015; `recordResult(row, entry, place)` chamado depois das colunas comuns ao gravar o placar; colunas extras aparecem na visão do placar (data-model.md › Placar de corridas.rows; contracts/sudoku-rules.md › Campos opcionais da base)
- [ ] T038 [P] [US2] Acrescentar ao `tests/e2e/layout.mjs`: host em `preparing` (mascote "esperando"), ranking ao vivo e classificação final com botões ≥ 44 px; jogador na contagem com a grade vazia; jogador com a solução revelada e casas erradas marcadas; capturas `tests/e2e/out/016-*.png` (contracts/sudoku-ui.md › Telas por papel e fase; SC-006)

### Implementation for User Story 2

- [ ] T039 [US2] Em `public/core/match/race.js` (B: criar também `recordRace`/`scoreboardView` como a T035 de `specs/015-resta-um/tasks.md`): `rankRace(entries, rankKey, phase)` repassando `phase` e mantendo empates divididos (1, 1, 3); gravação do placar chamando `rules.recordResult(row, entry, place)` depois de `played` e `wins`; ordem da visão do placar com as colunas extras (data-model.md › Placar de corridas.rows, Placar de corridas.order; research.md › Decisões 12 e 16) — depende de T037
- [ ] T040 [US2] Em `public/core/games/sudoku.js`: `rankKey(entry, phase)` com as chaves da research.md › Decisão 12 (concluiu `[0, floor(tempo/100)]`; ao vivo `[1, −preenchidas]`; final `[1, −certas, erradas, nome normalizado]`, nome comparado com `localeCompare` em pt-BR sem diferenciar maiúsculas e acentos) e `recordResult` com `podiums` (1º a 3º) e `solved` (concluiu) (data-model.md › Linha do ranking.place, Linha do ranking.filled, Linha do ranking.timeMs, Linha do ranking.correct, Linha do ranking.wrong, Linha do ranking.name; Placar de corridas.rows) — depende de T034
- [ ] T041 [US2] Corrida em `public/core/match/puzzle-game.js` (B: como as T025, T027 e T036 de `specs/015-resta-um/tasks.md`): início em `race` e `startRace {level, limit}` → `preparing` com um pedido de preparo `for: 'race'`; participantes = conectados no início; `countdown` quando o desafio fica pronto (gerado, reserva ou banco); `startedAt = countdownEndsAt`, `endsAt` com `limitMin` validado contra `rules.limits`; `givens` fora da visão na contagem; fim por todos, tempo ou `endRace` (na contagem, sem classificação); `result()` só no fim para quem não concluiu; ranking por `rankRace` com `'live'` e `'final'`; `correct`/`wrong` só em `finished`; `reveal` de cada grade em `finished`; eventos `countdown`, `raceStarted`, `boardDone {id, timeMs, place}` (dono e host) e `raceFinished {raceId, endedBy, winners}`; `race.ranking` vazio para participantes até `finished` (regra da 015); placar gravado uma vez; `endGame` cancela tudo sem placar (data-model.md › Corrida.phase, Corrida.level, Corrida.limitMin, Corrida.challengeId, Corrida.countdownEndsAt, Corrida.startedAt, Corrida.endsAt, Corrida.participants, Corrida.ranking, Corrida.endedBy; Linha do ranking.id, Linha do ranking.toFill, Linha do ranking.status, Linha do ranking.connected; Grade do jogador.status — `unfinished`; contracts/sudoku-protocol.md › Ações do host, Visão, Eventos; FR-019 a FR-023; FR-029) — depende de T034, T035, T036, T039, T040
- [ ] T042 [US2] Interface da corrida em `public/js/puzzle-ui.js` (B: como as T024 com `tests/puzzle-ui.test.js`, T028 e T037 de `specs/015-resta-um/tasks.md`): host em `preparing` com "Preparando desafio…", mascote "esperando" e "Tentar de novo" quando `prepareFailed`; ranking ao vivo com posição, nome, barra `preenchidas/a preencher`, tempo, "sem conexão", colocação e tempo final; tempo que falta; "Encerrar corrida" com `confirmDialog`; classificação final com "não concluiu", certas e erradas; placar com corridas, vitórias, pódios e resolvidos; "Nova corrida" com nível e tempo-limite por `pickerField`; tudo ≥ 44 px e sem mostrar grades no host (contracts/sudoku-ui.md › Telas por papel e fase; FR-020; FR-021; FR-023; FR-025) — depende de T041
- [ ] T043 [US2] Em `public/games/sudoku/client.js`: contagem 3-2-1 com a grade vazia no lugar; ao concluir na corrida, "Você terminou em Nº lugar" com mascote "comemorando" e a própria grade visível até o fim; em `finished`, solução revelada (casas vazias com o número da solução em estilo secundário, casas erradas com cor + "×") (contracts/sudoku-ui.md › Telas por papel e fase; FR-022) — depende de T042, T033
- [ ] T044 [US2] Estilos da solução revelada e das casas erradas em `public/games/sudoku/style.css` (`--muted`, `--danger` + "×") e estilos comuns de contagem, ranking e classificação (`.puzzle-*`) em `public/css/app.css` (B: como a T029 de `specs/015-resta-um/tasks.md`), só tokens, linha destacada sem depender só de cor (contracts/sudoku-ui.md › Papéis de cor) — depende de T043

**Checkpoint**: T034–T038 verdes; quickstart › Manual 2 e 6–8 funcionando no navegador com host + 2
jogadores.

---

## Phase 5: User Story 3 — Anotações a lápis e ajudas de conferência (Priority: P2)

**Goal**: lápis com estado visível por mais de uma pista, anotações em posição fixa, limpeza
automática, anotações escondidas e de volta, destaque de conflitos local e opções guardadas no
aparelho.

**Independent Test**: num desafio médio, lápis ligado, candidatos em várias casas, colocar um número
e ver as anotações iguais sumirem na linha, coluna e bloco; ligar e desligar o destaque com um número
repetido (spec › US3; quickstart › Manual 4–5).

### Tests for User Story 3 ⚠️

- [ ] T045 [US3] Acrescentar a `tests/sudoku.test.js`: `note` liga e desliga o bit; `note` em casa com número recusado com "Apague o número da casa para anotar."; `note` em número dado recusado; `place` com `autoClear: true` retira o número das anotações dos 20 vizinhos e com `false` não; `autoClear` ausente vale `true`; anotações da própria casa ficam escondidas com número e voltam com `erase` ou `undo`; `erase` sem número zera as anotações; `undo` restaura de uma vez todas as máscaras limpas automaticamente (data-model.md › Grade do jogador.notes; Alteração.prevNotes; Opções do jogador.autoClear; research.md › Decisão 9; FR-009; FR-010) — depende de T023 (mesmo arquivo)
- [ ] T046 [P] [US3] Testes das opções em `tests/sudoku-prefs.test.js` com armazenamento injetável: padrões `{ conflicts: true, autoClear: true }` sem chave, com JSON inválido, com tipos errados e sem armazenamento; gravação em `juntaai.sudoku`; leitura depois de gravar; nenhuma exceção sem armazenamento (data-model.md › Opções do jogador.conflicts, Opções do jogador.autoClear; research.md › Decisão 19; FR-016)
- [ ] T047 [US3] Acrescentar a `tests/sudoku-client.test.js`: com o lápis ligado, tecla de número devolve `move {op:'note'}`; com o lápis desligado, `place` leva `autoClear` da opção; conflitos calculados com `sudoku-grid.js` só a partir da própria grade e só com `conflicts` ligado; `aria-label` com ", repetido" só com o destaque ligado; com o destaque desligado e a grade completa com repetições, só a mensagem geral, sem indicar casas (contracts/sudoku-ui.md › Teclado e botões, Leitor de tela; FR-011; FR-013) — depende de T026 (mesmo arquivo)

### Implementation for User Story 3

- [ ] T048 [US3] Em `public/core/games/sudoku.js`: `applyMove` com `op: 'note'` e com `autoClear` no `place`; Alteração guardando as máscaras anteriores de todas as casas que mudaram; anotações da casa preservadas sob número (data-model.md › Grade do jogador.notes; Alteração.prevNotes; Opções do jogador.autoClear — enviado em cada `place`; contracts/sudoku-rules.md › Jogadas) — depende de T045
- [ ] T049 [P] [US3] Criar `public/games/sudoku/prefs.js` sem DOM: `loadPrefs(storage)` e `savePrefs(storage, prefs)` com a chave `juntaai.sudoku`, padrões quando a chave falta, é inválida ou o armazenamento não existe (data-model.md › Opções do jogador.conflicts, Opções do jogador.autoClear; constituição › Identidade, prefixo `juntaai.`) — depende de T046
- [ ] T050 [US3] Em `public/games/sudoku/client.js`: botão Lápis com `aria-pressed`, ícone preenchido, texto "Lápis ligado" a partir de 360 px e teclado com números menores enquanto ligado; anotações em grade 3×3 de posição fixa, escondidas com número; `autoClear` das opções em cada `place`; destaque de conflitos local com `conflicts()` de `/core/games/sudoku-grid.js`; folha "Opções" com dois interruptores ("Destacar números repetidos", "Limpar anotações automaticamente") gravados por `prefs.js`; aviso do evento `fullConflicts` ("A grade está completa, mas há números repetidos") (contracts/sudoku-ui.md › Grade, Teclado e botões; FR-009 a FR-011; FR-013; FR-016) — depende de T047, T048, T049, T043
- [ ] T051 [US3] Em `public/games/sudoku/style.css`: anotações pequenas em `--muted` na grade 3×3; conflito com `--danger` + sublinhado ondulado + marca "!" no canto; Lápis ativo com segunda pista além da cor; folha de opções com interruptores ≥ 44 px (contracts/sudoku-ui.md › Papéis de cor; FR-011; FR-031) — depende de T050

**Checkpoint**: T045–T047 verdes; quickstart › Manual 4–5 no navegador, incluindo recarregar a aba
com a opção desligada.

---

## Phase 6: User Story 4 — Modo livre: cada um no seu ritmo (Priority: P2)

**Goal**: desafio próprio por jogador, nível escolhido no "Novo desafio" com confirmação ao
abandonar, pausa com grade oculta, painel do host com nível, progresso, tempo e resolvidos, troca de
modo.

**Independent Test**: host + 2 jogadores no livre; um resolve um fácil e pede um médio enquanto o
outro segue; um pausa e continua; o host vê nível, progresso, tempo e resolvidos (spec › US4;
quickstart › Manual 11).

### Tests for User Story 4 ⚠️

- [ ] T052 [US4] Acrescentar a `tests/sudoku-free.test.js`: desafio diferente por jogador no `defaultLevel`; `newBoard {level}` com nível próprio; `newBoard` com grade em andamento a marca `abandoned` (com `reveal` daquela grade); `newBoard` com preparo pendente recusado com "Seu desafio está sendo preparado."; `newBoard` na corrida recusado com a mensagem da base da 015 ("Na corrida, o tabuleiro é um só. Use Desfazer."); `pause` → `paused`, `givens` fora da visão e tempo parado; jogadas pausado recusadas com "Continue o desafio para jogar."; `resume` soma `pausedMs`; `pause` na corrida recusado com "Na corrida não há pausa."; `solvedCount` +1 a cada `solved`; visão `free` só para o host, como **lista** (forma da 015) com `level`, `filled`, `toFill`, `startedAt`, `pausedMs`, `pausedAt`, `status`, `solvedCount`, `connected`, `preparing`, e `freeLevel` à parte; pausado, `givens`, `values` e `notes` fora da visão; `finish` recusado com "No Sudoku, complete a grade ou peça um novo desafio." e grade abandonada não soma em `solvedCount`; `setMode {mode: 'free'}` recusado em `countdown`/`racing` ("Encerre a corrida antes de trocar de modo.") e aceito em `preparing`/`finished`; `setMode {mode: 'race'}` descarta as grades do livre sem placar; o livre não grava `ctx.session.races` (data-model.md › Modo livre.defaultLevel, Modo livre.boards, Modo livre.solvedCount, Modo livre.levelOf; Grade do jogador.pausedMs, Grade do jogador.pausedAt, Grade do jogador.status — `paused`, `abandoned`; contracts/sudoku-protocol.md › Ações do jogador; FR-024; FR-025) — depende de T024 (mesmo arquivo)
- [ ] T053 [US4] Acrescentar a `tests/puzzle-ui.test.js` (funções puras): tempo exibido no livre descontando `pausedMs` e a pausa em curso; linha do painel do host com nível, progresso, tempo, "pausado", resolvidos e "sem conexão" em texto + ícone (data-model.md › Grade do jogador.pausedMs, Grade do jogador.pausedAt; contracts/sudoku-ui.md › Telas por papel e fase) — depende de T042 (arquivo criado ou ampliado ali)

### Implementation for User Story 4

- [ ] T054 [US4] Em `public/core/match/puzzle-game.js` (B: como a T031 de `specs/015-resta-um/tasks.md`): campo opcional `pausable` com `pause`/`resume` só no livre; `newBoard {level}` por jogador com nível validado e `abandoned`; `levelOf`, `solvedCount` e `defaultLevel`; bloco `free` na visão do host em forma de lista (como a 015) e `freeLevel`; `finishable: false` recusando `finish`; `setMode {mode, level?, limit?}` com as recusas da 015 (contracts/sudoku-protocol.md › Ações do host) (data-model.md › Modo livre.defaultLevel, Modo livre.boards, Modo livre.solvedCount, Modo livre.levelOf; Grade do jogador.pausedMs, Grade do jogador.pausedAt, Grade do jogador.status; contracts/sudoku-protocol.md › Ações do host, Ações do jogador; research.md › Decisão 11) — depende de T052, T041
- [ ] T055 [US4] Em `public/js/puzzle-ui.js` (B: como a T032 de `specs/015-resta-um/tasks.md`): painel do livre no host (nível, progresso, tempo atual, "pausado", resolvidos, "sem conexão", sem ranking); cartão "Pausado" com "Continuar"; "Novo desafio" com seletor de nível por `pickerField` (padrão do host marcado) e `confirmDialog('Abandonar este desafio?', …)` quando a grade está em andamento; "Trocar modo" do host com `confirmDialog` quando há grades em andamento (contracts/sudoku-ui.md › Telas por papel e fase, Teclado e botões; FR-024) — depende de T053, T054
- [ ] T056 [US4] Em `public/games/sudoku/client.js`: "Pausar" na linha de status só no livre (≥ 44 px), grade e teclado ocultos enquanto pausado; seleção local e lápis preservados ao continuar (contracts/sudoku-ui.md › Telas por papel e fase; US4 › cenário 5) — depende de T055, T050

**Checkpoint**: T052–T053 verdes; quickstart › Manual 11 no navegador.

---

## Phase 7: User Story 5 — Jogar bem em tela pequena, paisagem e qualquer tema (Priority: P2)

**Goal**: paisagem baixa com grade e teclado lado a lado, tokens de tema (e os da 007, se existir),
contraste ≥ 4,5:1, estados distinguíveis em escala de cinza, animações só sem "reduzir movimento" (ou
pelas regras da 008) e leitor de tela.

**Independent Test**: jogar em 320×568, 360×740 e paisagem baixa, com tema claro e escuro (se a 007
existir) e com "reduzir movimento"; nenhum toque coloca número por engano (spec › US5; quickstart ›
Manual Android 3–7).

### Tests for User Story 5 ⚠️

- [ ] T057 [P] [US5] Completar `tests/e2e/layout.mjs` para o Sudoku: paisagem baixa (~740×360 e 568×320) com grade, teclado 3×3, Lápis/Apagar/Desfazer e cronômetro visíveis sem rolar; Opções e Pausar ≥ 44 px; contraste dos números ≥ 4,5:1 em casa normal, destacada, mesmo número, selecionada e em conflito, em cada tema disponível; captura em escala de cinza para revisão; `prefers-reduced-motion: reduce` emulado sem animação em curso depois de colocar um número e concluir; manter as garantias de layout da 005 e da 006 (contracts/sudoku-ui.md › Garantias conferidas pelo E2E; FR-030 a FR-032; SC-006; SC-010)
- [ ] T058 [US5] Acrescentar a `tests/sudoku-client.test.js`: `aria-label` das casas nos formatos "Linha L, coluna C, N, dado", "Linha L, coluna C, N" e "Linha L, coluna C, vazia, anotações 2 e 6"; foco itinerante com setas (bordas sem sair da grade); nome do Lápis "Lápis ligado"/"Lápis desligado"; casas de linha, coluna ou bloco completas (`completedUnits`) só disparam o movimento "destacar" com o destaque de conflitos ligado (contracts/sudoku-ui.md › Leitor de tela, Movimento; research.md › Decisões 14 e 18; FR-033) — depende de T047 (mesmo arquivo)

### Implementation for User Story 5

- [ ] T059 [US5] Paisagem baixa em `public/games/sudoku/style.css`: `@media (orientation: landscape) and (max-height: 500px)` com a grade à esquerda do tamanho da altura disponível e, à direita, cronômetro, teclado 3×3 (1–9) e a linha Lápis/Apagar/Desfazer, tudo ≥ 44 px e sem rolar; classe própria no contêiner, sem `:has()` (contracts/sudoku-ui.md › Teclado e botões; research.md › Decisão 17; FR-030) — depende de T051
- [ ] T060 [US5] Tema em `public/games/sudoku/style.css`: se a spec 007 já existir, trocar os papéis de cor pelos tokens dela (contracts/sudoku-ui.md › Papéis de cor, coluna "Com a 007"; laranja e amarelo nunca como cor de texto sobre creme); senão, conferir que só há tokens atuais e nenhuma cor literal; troca de tema no meio do desafio sem perder seleção nem progresso (FR-031; research.md › Decisão 13; SC-010) — depende de T059
- [ ] T061 [US5] Leitor de tela em `public/games/sudoku/client.js`: `role="grid"`, 9 `role="row"`, `aria-label` e `aria-selected` nas casas, foco itinerante (uma casa com `tabindex=0`) com setas movendo a seleção, região `aria-live="polite"` para conclusão, grade completa com repetições e avisos; rotação do aparelho sem perder seleção nem lápis (contracts/sudoku-ui.md › Leitor de tela; research.md › Decisão 18; FR-033) — depende de T058, T056
- [ ] T062 [US5] Animações em `public/games/sudoku/client.js`, `public/games/sudoku/style.css` e `public/js/puzzle-ui.js`: com a 008, os movimentos nomeados "selecionar", "entrar", "recusar", "destacar", "contar tempo", "comemorar" e "revelar" dentro dos limites dela; sem a 008, `@keyframes` próprios só em `transform`/`opacity` dentro de `@media (prefers-reduced-motion: no-preference)` com as durações da research.md › Decisão 14; disparo pelo evento `moved` e pelas mudanças de fase; nunca mudam o tamanho das casas nem a área de toque, terminam no estado da visão e não animam ao reconectar; com "reduzir movimento", contagem só troca os números e o mascote fica parado (contracts/sudoku-ui.md › Movimento; FR-032) — depende de T060, T061

**Checkpoint**: T057–T058 verdes; E2E completo verde em retrato, paisagem e com "reduzir
movimento".

---

## Phase 8: User Story 6 — Quedas de conexão, entradas e saídas no meio do jogo (Priority: P3)

**Goal**: quem cai volta para a mesma grade com números, anotações, histórico e tempo; "Reconectando…"
bloqueia a grade; quem entra no meio da corrida joga com o mesmo desafio e o tempo desde o início;
quem não volta fica "não concluiu".

**Independent Test**: no meio de uma corrida, bloquear a tela de um jogador por 1 min e voltar; depois
entrar com um terceiro aparelho e conferir que ele recebe o mesmo desafio (spec › US6; quickstart ›
Manual 9–10).

### Tests for User Story 6 ⚠️

- [ ] T063 [P] [US6] Testes de reconexão em `tests/sudoku-reconnect.test.js` com relógio simulado e os valores reais de `REMOVE_AFTER`: queda e volta após 1 e 4 min com a mesma grade, anotações, histórico (`canUndo`) e tempo; na corrida, o tempo continua e `connected: false` aparece no ranking; quem não volta até o fim fica `unfinished` pela posição do progresso; `holdsPlayer(id)` verdadeiro só para participante em `preparing`/`countdown`/`racing` e `hub.sweepStale` não o remove; participante desconectado sem concluir segura o fim por "todos"; no livre, `holdsPlayer` falso, remoção normal de 5 min e grade descartada se removido (data-model.md › Corrida.participants; Linha do ranking.connected, Linha do ranking.status; Grade do jogador.history; research.md › Decisão 15; FR-026; FR-027; SC-009)
- [ ] T064 [US6] Acrescentar a `tests/sudoku-race.test.js`: com `lateJoin: 'join'`, quem entra ou se conecta pela primeira vez em `preparing`/`countdown`/`racing` vira participante com o mesmo `challengeId` e `startedAt` da corrida e aparece no ranking; depois do fim, espera a próxima corrida vendo a classificação; o quebra-cabeça fictício sem `lateJoin` continua espectador (data-model.md › Corrida.participants; Grade do jogador.startedAt — `startedAt` da corrida; FR-028) — depende de T034 (mesmo arquivo)

### Implementation for User Story 6

- [ ] T065 [US6] Em `public/core/match/puzzle-game.js` (B: como a T026 de `specs/015-resta-um/tasks.md`): campo opcional `lateJoin: 'join'` em `onPlayerJoin`/`onPlayerStatus`; `holdsPlayer(id)` para participantes em `preparing`/`countdown`/`racing`; `onPlayerStatus` marcando `connected` no ranking; `onPlayerLeave` tirando do ranking e da classificação, evento `left` para o host e fim da corrida se era o último sem concluir (data-model.md › Corrida.participants; Linha do ranking.connected; Grade do jogador.startedAt; contracts/sudoku-rules.md › Campos opcionais da base; research.md › Decisão 15) — depende de T063, T064, T054
- [ ] T066 [US6] "Reconectando…" em `public/js/puzzle-ui.js` e `public/games/sudoku/client.js`: sobreposição sobre a área do jogo, grade e teclado inativos enquanto sem conexão; ao voltar, a visão redesenha tudo sem animar, preservando a seleção local e o lápis (contracts/sudoku-ui.md › Conexão; FR-026) — depende de T065, T062

**Checkpoint**: T063–T064 verdes; quickstart › Manual 9–10 no navegador.

---

## Phase 9: Polish & Cross-Cutting Concerns

**Purpose**: contratos da base atualizados, documentação, E2E completo, build, revisão, release de
teste e aprovação do dono.

- [ ] T067 [P] Incorporar os campos opcionais (`levels`, `limits`, `prepare`/`fallback`, `secret`, `lateJoin: 'join'`, `pausable`, `finishable`, `summary` com desafio público, `moveEvent`, `legalMoves` opcional, `scoreKey`, `rankKey` com `phase`, `recordResult`, `newBoard` com `level`, `retryPrepare`, fase `preparing`, `freeLevel`) a `specs/015-resta-um/contracts/puzzle-rules.md` e `specs/015-resta-um/contracts/puzzle-protocol.md`; citar o Sudoku como exemplo de quebra-cabeça com níveis em `specs/001-central-jogos-bingo/contracts/game-plugin.md` (sem gancho novo); se algo mudou na implementação, atualizar `specs/016-sudoku/contracts/` e `specs/016-sudoku/checklists/requirements.md` (plan.md › Source Code)
- [ ] T068 [P] Atualizar `README.md` (seção de jogos: Sudoku, três níveis com desafios próprios de solução única, corrida e livre, lápis e opções, placar de corridas) e mencionar `node scripts/sudoku-banco.mjs` como ferramenta de desenvolvimento
- [ ] T069 Rodar `node tests/e2e/layout.mjs` e `npm test` completos; corrigir os defeitos encontrados (em qualquer arquivo da feature) — depois de T066
- [ ] T070 `npm test`, `npx cap sync android`, `android/gradlew.bat assembleDebug` (assinado com a chave fixa) e emulador em retrato e paisagem, com e sem "reduzir movimento": percorrer o [quickstart.md](./quickstart.md) › Manual (host no computador 1–13 e app Android 1–7) com capturas, host no app, jogador pelo navegador e host com "Jogar também"; ler `prep.ms`/`prep.source` na visão do host no emulador como verificação prévia do SC-002 — depois de T069
- [ ] T071 Revisão independente (código + E2E) e correção dos achados: nenhuma visão nem evento com a solução antes do fim (SC-004), resolvedor e gerador nunca importados pelo cliente (só `sudoku-grid.js`), nenhuma cor literal, nenhum `:has()` essencial, nenhum `<input>` na tela do jogo, banco gerado pelo projeto e nenhum desafio, texto ou arte de terceiros, nenhum dado pessoal ou caminho de máquina nos arquivos da feature — depois de T070
- [ ] T072 Versão 3.x.0 (definida no release, maior que a instalada antes): `package.json`, `package-lock.json`, `VERSION` em `public/core/api.js` e `versionCode`/`versionName` em `android/app/build.gradle` (`versionCode` maior que o anterior); `PENDENCIAS.md` (P9: Sudoku implementado, aguardando aparelho real; faixas de `GIVENS` calibradas, se mudaram; linha em "Histórico"); commit sem dados privados (hooks `pre-commit` e `commit-msg`); CI verde, incluindo a conferência do certificado da chave fixa; release `v3.x.0-teste` como pré-lançamento — depois de T071
- [ ] T073 Dono do produto: instalar a 3.x.0 **por cima** da versão anterior e validar em **2 aparelhos reais** o quickstart.md › Manual app Android 8–9: uma corrida completa com tempo-limite (um jogador conclui e o outro não) e uma partida no modo livre, aprovando a jogabilidade em tela pequena, o lápis, o destaque de conflitos e o ranking do host (SC-011); observar uma pessoa que já conhece Sudoku e não leu "Como jogar" começar a preencher a grade em menos de 30 s depois de recebê-la (SC-008); 10 corridas por nível no aparelho host de referência (o mais modesto) com `prep.ms` < 3000 em todas (SC-002); registrar o resultado em `PENDENCIAS.md` e só então marcar o Sudoku como concluído na P9 — última tarefa

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: sem dependências; T002, T003 e T004 em paralelo depois de T001.
- **Foundational (Phase 2)**: depois do Setup; **bloqueia** todas as histórias. Testes T005–T009 em
  paralelo (T006 usa T004). Cadeia do núcleo: T010 → T011 → T012 → T013 → T014 → T015/T017 → T018.
  T016 (`sliced.js`) em paralelo com o resolvedor. Base: T019 → T020 → T021 → T022 (T022 também
  depois de T016); a base pode andar em paralelo com a cadeia do gerador.
- **US1 (Phase 3)**: depois da Fase 2. Testes T023–T027 em paralelo. T028 → T029 → T030 → T031 →
  T032 → T033.
- **US2 (Phase 4)**: depois da US1. Testes T034, T036, T037 e T038 em paralelo; T035 depois de T025
  (mesmo arquivo). T039 e T040 em paralelo (arquivos diferentes); T041 depois deles; T042 → T043 →
  T044.
- **US3 (Phase 5)**: depois da US1; o núcleo (T045, T048) e `prefs.js` (T046, T049) não dependem da
  US2, mas T050 espera T043 (mesmo `client.js`).
- **US4 (Phase 6)**: depois da US2 (`setMode` e `newBoard` convivem com a corrida). T052 → T054;
  T053 → T055; T056 depois de T055 e T050.
- **US5 (Phase 7)**: depois da US3 e da US4 (estiliza e anima telas já existentes). T057 em paralelo;
  T059 → T060 → T062; T061 depois de T058 e T056.
- **US6 (Phase 8)**: depois da US2 (corrida) e da US4 (`puzzle-game.js` em sequência). T063 e T064
  antes de T065; T066 depois de T065 e T062.
- **Polish (Phase 9)**: depois das histórias desejadas. T067 e T068 em paralelo; T069 → T070 → T071
  → T072; **T073 é a última** e fecha a feature.

### Arquivos compartilhados (um de cada vez)

- `public/core/match/puzzle-game.js`: T019 → T021 → T022 → T030 → T041 → T054 → T065.
- `public/js/puzzle-ui.js`: T031 → T042 → T055 → T062 → T066.
- `public/games/sudoku/client.js`: T032 → T043 → T050 → T056 → T061 → T062 → T066.
- `public/games/sudoku/style.css`: T003 → T033 → T044 → T051 → T059 → T060 → T062.
- `public/core/games/sudoku.js`: T028 → T029 → T040 → T048.
- `public/core/games/sudoku-solver.js`: T011 → T012 → T013.
- `public/core/games/sudoku-generator.js`: T014 → T015 → T017.
- `public/core/match/race.js`: T019 → T039.
- `tests/sudoku.test.js`: T023 → T045. `tests/sudoku-client.test.js`: T026 → T047 → T058.
  `tests/sudoku-free.test.js`: T024 → T052. `tests/sudoku-race.test.js`: T034 → T064.
  `tests/sudoku-hidden.test.js`: T025 → T035. `tests/puzzle-game.test.js`: T019 → T020.
  `tests/e2e/layout.mjs`: T027 → T038 → T057.

### User Story Dependencies

- **US1**: base de tudo (MVP); depende só da fundação.
- **US2**: usa a grade e o cliente da US1; testável sozinha (uma corrida completa).
- **US3**: usa a US1; no núcleo é independente da US2.
- **US4**: usa a US1 e convive com a corrida da US2 (troca de modo).
- **US5**: estiliza, anima e torna acessíveis as telas da US1 a US4.
- **US6**: usa a corrida da US2; o caso do livre usa a US4.

### Within Each User Story

- Testes escritos antes e falhando → regras/núcleo (`sudoku.js`, `race.js`, `puzzle-game.js`) →
  interface (`puzzle-ui.js`, `client.js`) → estilos; checkpoint ao fim de cada fase.

---

## Parallel Example: Fundação

```text
# Testes juntos (depois de T004):
T005 tests/sudoku-grid.test.js
T006 tests/sudoku-solver.test.js
T007 tests/sudoku-generator.test.js
T008 tests/sudoku-banco.test.js
T009 tests/sudoku-prazo.test.js

# Implementação em três agentes:
Agente A (resolvedor e gerador): T010 → T011 → T012 → T013 → T014 → T015 → T017 → T018
Agente B (fatias):               T016
Agente C (base):                 T019 → T020 → T021 → T022 (espera T016)
```

## Parallel Example: User Story 1

```text
# Testes juntos:
T023 tests/sudoku.test.js
T024 tests/sudoku-free.test.js
T025 tests/sudoku-hidden.test.js
T026 tests/sudoku-client.test.js
T027 tests/e2e/layout.mjs

# Depois, em sequência (cada um destrava o seguinte):
T028 sudoku.js → T029 sudoku.js + index.js → T030 puzzle-game.js → T031 puzzle-ui.js → T032 client.js → T033 style.css
```

## Parallel Example: User Story 2 e User Story 3

```text
# US2, testes juntos:
T034 tests/sudoku-race.test.js
T036 tests/sudoku-load.test.js
T037 tests/race.test.js
T038 tests/e2e/layout.mjs

# US2 e US3 no núcleo, em paralelo:
Agente A: T039 race.js ∥ T040 sudoku.js → T041 puzzle-game.js → T042 → T043 → T044
Agente B: T046 tests/sudoku-prefs.test.js → T049 prefs.js
          T045 tests/sudoku.test.js → T048 sudoku.js (depois de T040, mesmo arquivo)
# T050 e T051 esperam T043.
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Fase 1 (Setup) → Fase 2 (grade, resolvedor, gerador calibrado, banco, fatias, base com `levels`,
   `secret` e preparo).
2. Fase 3 (US1): regras do Sudoku, registro no catálogo, livre mínimo com conclusão conferida pelo
   host, `puzzle-ui` do jogador, cliente e estilos em retrato.
3. **Parar e validar**: `npm test` (inclusive SC-001, SC-002 automático, SC-004 do livre e SC-005), E2E
   de retrato e quickstart › Manual 3 e 7 no navegador. O Sudoku já é jogável sozinho no modo livre.

### Incremental Delivery

1. Setup + Foundational → desafios próprios, únicos e no nível, prontos em < 3 s (Bingo, Jogo da
   Velha e Resta Um intactos).
2. + US1 → Sudoku jogável (MVP).
3. + US2 → corrida com ranking ao vivo, classificação final e placar (o objetivo de grupo).
4. + US3 → lápis, limpeza automática, destaque de conflitos e opções locais.
5. + US4 → livre completo com pausa, nível próprio e troca de modo.
6. + US5 → paisagem baixa, tema, contraste, animações e leitor de tela.
7. + US6 → reconexão, "Reconectando…" e entrada no meio da corrida.
8. Polish → contratos da base, README, E2E completo, build, revisão, release `-teste` e aprovação em
   2 aparelhos reais (SC-011) com a medição do preparo no aparelho de referência (SC-002).

### Reaproveitamento

O Resta Um (spec 015) continua usando `public/core/match/puzzle-game.js`, `public/core/match/race.js`
e `public/js/puzzle-ui.js` sem mudança de comportamento: tudo o que o Sudoku acrescenta é opcional e
coberto por testes com um quebra-cabeça fictício sem esses campos (T020, T037, T064). O executor em
fatias (`sliced.js`) fica disponível para outros jogos com preparo demorado.

---

## Notes

- [P] = arquivos diferentes, sem dependência de tarefa incompleta.
- Commit ao fim de cada fase, com `PENDENCIAS.md` atualizado (hook `pre-commit`) e `npm test` verde.
- Nada de dados pessoais, links de sessão ou caminhos de máquina em commits e arquivos (hook
  `commit-msg`; repositório público).
- Desafios, banco, textos, "Como jogar" e arte são do projeto (constituição, princípio V; FR-002);
  as grades de `tests/sudoku-fixtures.js` são montadas pelo projeto.
- O resolvedor nunca vira dica nem vai para o cliente (spec › Fora de escopo); o cliente importa só
  `/core/games/sudoku-grid.js`.
- `tests/sudoku-client.test.js` e `tests/sudoku-fixtures.js` não estão na lista do plan.md › Project
  Structure; foram acrescentados para testar sem DOM as funções puras do cliente e para guardar as
  grades de teste do resolvedor, como na 015.
