---
description: "Lista de tarefas da feature 010 (Reversi sobre a base de partidas da 3.1.0)"
---

# Tasks: Reversi

**Input**: Design documents from `/specs/010-reversi/`

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md),
[data-model.md](./data-model.md), [contracts/reversi-rules.md](./contracts/reversi-rules.md),
[contracts/reversi-ui.md](./contracts/reversi-ui.md), [quickstart.md](./quickstart.md)

**Tests**: incluídos — a constituição (princípio VI) e o FR-032 exigem testes automatizados das
regras; o FR-026/SC-005 exige séries do computador; o SC-011, teste de carga; o SC-006/SC-007/SC-008/
SC-009, verificações de layout no E2E. Em cada história, os testes vêm **antes** e devem falhar até a
implementação.

**Organization**: uma fase por história da spec, na ordem de prioridade: **US1** (partida entre dois
jogadores, P1), **US2** (computador, P1), **US3** (sessão: modos, espectadores, revanche, fila, P2) e
**US4** (telas, tema, movimento e acessibilidade, P2). A base de partidas (`public/core/match/*`) e o
`public/js/match-ui.js` **não mudam** (research.md Decisão 1).

**Dependências externas**: spec 003 (base de partidas, obrigatória, já na 3.1.0). As specs
[007](../007-tema-claro-escuro/spec.md) (tema) e [008](../008-animacoes/spec.md) (animações) **não
bloqueiam**: as tarefas T004 e T037 dizem o que fazer com e sem elas.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: pode rodar em paralelo (arquivos diferentes, sem dependência de tarefa incompleta)
- **[Story]**: história da spec atendida (US1, US2, US3, US4)
- Citações de campos: `data-model.md › Entidade.campo` (fonte canônica das regras de cada campo)

## Path Conventions

Projeto único (plan.md › Structure Decision): regras em `public/core/games/reversi.js`, cliente em
`public/games/reversi/`, testes em `tests/` (`node --test`), E2E em `tests/e2e/layout.mjs` (fora do
`npm test`).

---

## Phase 1: Setup

**Purpose**: pastas, arte e esqueleto de estilo do jogo

- [ ] T001 Criar a pasta `public/games/reversi/` e o arquivo `public/core/games/reversi.js` vazio com o cabeçalho de comentário (contratos `specs/010-reversi/contracts/reversi-rules.md` e `turn-rules.md` da 003), conforme plan.md › Source Code
- [ ] T002 [P] Criar a arte própria do cartão em `public/games/reversi/icon.svg` (quadrada, peças em diagonal num tabuleiro estilizado, cores da marca fixas no SVG como em `public/games/velha/icon.svg`, sem marcas nem nomes comerciais — constituição princípio V; research.md Decisão 9 › Arte do cartão)
- [ ] T003 [P] Criar `public/games/reversi/style.css` com o cabeçalho de seção e a regra "só `var(--…)`: proibido hexadecimal, `rgb()` e nomes de cor" (contracts/reversi-ui.md › Cores)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: nomes de cor do tabuleiro e funções puras de coordenadas e viradas, usadas pelas regras
(US1), pela IA (US2) e pelo cliente (US1/US4).

**⚠️ CRITICAL**: nenhuma história começa antes desta fase.

- [ ] T004 Nomes de cor do tabuleiro (research.md Decisão 9; contrato `specs/007-tema-claro-escuro/contracts/theme-tokens.md`): **se a 007 já tiver chegado**, conferir que `--board`, `--board-cell`, `--board-line`, `--piece-dark`, `--piece-dark-edge`, `--piece-light`, `--piece-light-edge`, `--highlight-text`, `--accent-text` e `--focus` existem nos dois temas (nada a criar; cor que faltar é proposta no contrato da 007, nunca no CSS do jogo); **se não**, acrescentar esses mesmos nomes ao `:root` de `public/css/app.css`, num bloco comentado, com os valores do tema escuro do contrato da 007 listados na Decisão 9 (sem inventar nomes como `--board-bg` ou `--move-hint`)
- [ ] T005 [P] Testes das funções puras em `tests/reversi.test.js`: `idx(col,row)` e `coord(cell)` (`coord(27) === 'd4'`, 28 = e4, 35 = d5, 36 = e5, cantos a1/h1/a8/h8), `countOf(cells)` e `flipsOf(cells, seat, cell)` com sequência em cada uma das 8 direções, sequência interrompida por casa vazia ou borda e casa já ocupada → `[]` (data-model.md › EstadoReversi.cells; contracts/reversi-rules.md › Coordenadas)
- [ ] T006 Implementar e exportar `idx`, `coord`, `countOf` e `flipsOf` em `public/core/games/reversi.js`, com as viradas em ordem de distância da casa jogada e calculadas sobre o tabuleiro **antes** da jogada, sem cadeia (data-model.md › EstadoReversi.cells, EstadoReversi.last; research.md Decisões 2 e 4); T005 passa

**Checkpoint**: `npm test` verde; os nomes de cor existem e as funções puras estão testadas.

---

## Phase 3: User Story 1 — Partida de Reversi entre dois jogadores na sala (Priority: P1) 🎯 MVP

**Goal**: o host inicia o Reversi e dois jogadores jogam uma partida completa: casas válidas
marcadas só para quem joga, prévia das viradas, viradas em todas as direções, recusas claras, passe
automático com aviso, fim com contagem e resultado, placar da sessão e desistência.

**Independent Test**: com host e dois jogadores em "escolha do host", jogar uma partida até o fim e
conferir casas marcadas, viradas, recusa de jogada inválida e fora da vez, passe automático com
aviso, fim com contagem ("Pretas N × M Brancas") e placar da sessão atualizado (spec US1;
quickstart.md › Manual — host no computador, passos 1–7).

### Tests for User Story 1

> Escrever primeiro; devem falhar até T010–T016.

- [ ] T007 [US1] Testes de jogada em `tests/reversi.test.js`: posição inicial (d4/e5 brancas, d5/e4 pretas, `counts` 2 × 2, vez das pretas, `ply` 0, `last`/`pass`/`end` nulos); viradas em várias direções na mesma jogada; sem cadeia; as 5 recusas com as mensagens exatas de contracts/reversi-rules.md › Jogada (`GameError`, estado inalterado); `applyMove` nunca altera o estado recebido (estado congelado) (FR-004–FR-008; SC-002)
- [ ] T008 [US1] Testes de passe e fim em `tests/reversi.test.js` com posições montadas à mão: passe automático com `pass = {seat, ply}` e `next` mantido com quem jogou; `pass` volta a `null` na jogada seguinte; dois passes seguidos → `end = 'blocked'` com casas vazias; tabuleiro cheio → `'full'` (64 peças); jogador zerado → `'wipeout'`; empate 32 × 32 e empate em bloqueio → `outcome` com `winner: null, reason: 'draw'`; invariantes `count(0) + count(1) = 4 + ply` e "cada casa de `last.flips` tem a cor de `last.seat`" em partidas aleatórias com semente (`seeded` de `tests/match-fixtures.js`) (FR-009, FR-010; SC-003)
- [ ] T009 [US1] Testes de coerência e visão em `tests/reversi.test.js`: em posições geradas com semente, `legalMoves(state, next)` = exatamente as casas que `applyMove` aceita e `[]` fora da vez ou no fim; as viradas aplicadas = `flipsOf` antes da jogada; `viewFor(state, next)` traz `moves` com `flips` iguais aos aplicados; `viewFor(state, outro)` e `viewFor(state, null)` nunca trazem `moves`; `howTo()` com 5 tópicos em pt-BR; `meta` conforme contracts/reversi-rules.md › Metadados (`shortDescription` ≤ 90 caracteres, uma frase) (FR-003, FR-014, FR-032)
- [ ] T010 [P] [US1] Testes de integração em `tests/reversi-match.test.js` (padrão de `tests/match-tables.test.js` e `tests/match-fixtures.js`): partida pvp completa pela base com `createTurnBasedGame(rules, meta)` até `finished` com contagem; jogada fora da vez recusada com "Não é a sua vez."; visão pública e do adversário sem `moves`; desistência → vitória do adversário; placar da sessão com V/D/E do Reversi (FR-002, FR-011, FR-012, FR-030)

### Implementation for User Story 1

- [ ] T011 [US1] Em `public/core/games/reversi.js`: `rules.init` (posição inicial; não usa `random`) e `rules.turn` (`next`, ou `null` com `end`) (data-model.md › EstadoReversi.cells, EstadoReversi.next, EstadoReversi.ply, EstadoReversi.last, EstadoReversi.pass, EstadoReversi.end)
- [ ] T012 [US1] Em `public/core/games/reversi.js`: `rules.applyMove(state, seat, move)` com as recusas e a transição aceita (peça, viradas, `ply + 1`, `last`, vez/passe/fim) exatamente como data-model.md › Transições, devolvendo estado novo (data-model.md › Jogada.cell, EstadoReversi.next, EstadoReversi.ply, EstadoReversi.last, EstadoReversi.pass, EstadoReversi.end; research.md Decisão 3)
- [ ] T013 [US1] Em `public/core/games/reversi.js`: `rules.outcome(state)` (data-model.md › ResultadoReversi.winner, ResultadoReversi.reason, ResultadoReversi.detail) e `rules.legalMoves(state, seat)` em ordem de casa
- [ ] T014 [US1] Em `public/core/games/reversi.js`: `rules.viewFor(state, seat)` com cópias (nunca referências ao estado) e `moves` só para o assento da vez sem fim (data-model.md › VisãoReversi.cells, VisãoReversi.next, VisãoReversi.counts, VisãoReversi.last, VisãoReversi.pass, VisãoReversi.end, VisãoReversi.moves; research.md Decisão 5)
- [ ] T015 [US1] Em `public/core/games/reversi.js`: `rules.howTo()` com os 5 tópicos de contracts/reversi-rules.md › "Como jogar", `seatLabels: ['Pretas', 'Brancas']`, `meta` (research.md Decisão 12; cor `cream`) e `create = createTurnBasedGame(rules, meta)`; registrar o jogo em `public/core/games/index.js` na posição pela ordem das specs (depois do Quatro em Linha, se já estiver; senão depois do Jogo da Velha; `specs/ROADMAP-007-019.md`); conferir que `tests/catalog-meta.test.js` passa sem mudança; T007–T010 passam
- [ ] T016 [US1] Cliente em `public/games/reversi/client.js`: `mount` com `createMatchUI(root, api, { createBoard, texts: { draw } })` (contracts/reversi-ui.md); `createBoard()` com `div.reversi`, placar de peças ao vivo, aviso de passe/fim ("Brancas sem jogada — a vez passou"; "Pretas 35 × 29 Brancas · ninguém pode jogar"), 64 `button.reversi-cell[data-cell]` com peça, classes `.hint` (só com `canMove`), `.last`, `.flipped`, e jogada por toque único numa casa marcada com envio otimista desfeito na recusa (data-model.md › Estado do cliente.pending; VisãoReversi.moves, VisãoReversi.last, VisãoReversi.pass, VisãoReversi.counts, VisãoReversi.end); sem importar `reversi.js` (o cliente não recalcula regras)
- [ ] T017 [US1] Estilo base em `public/games/reversi/style.css`: tabuleiro quadrado 8×8 com `--board`/`--board-cell`/`--board-line`, peças com preenchimento e borda (`--piece-dark`/`-edge`, `--piece-light`/`-edge`, FR-021), ponto `--highlight-text` na casa marcada, contorno `--highlight-text` da última jogada e marca de canto das viradas, peça translúcida em `.pending` — só `var(--…)` sem fallback literal, nomes conforme contracts/reversi-ui.md › Estados de uma casa (FR-017, FR-020)
- [ ] T018 [US1] Em `public/games/reversi/client.js`: prévia das viradas da casa sob o ponteiro e no foco do teclado (classe `.preview`, a partir de `moves[].flips`), vibração curta `haptic()` de `public/js/platform.js` quando a jogada **do próprio jogador** é aceita, e conferir no navegador que o mascote "comemorando" do `match-ui` aparece para o vencedor (FR-015, FR-023)

**Checkpoint**: quickstart.md › Manual — host no computador, passos 1–7, no navegador em tela larga;
T005–T010 verdes.

---

## Phase 4: User Story 2 — Jogar Reversi contra o computador (Priority: P1)

**Goal**: computador nos níveis fácil, médio e difícil, só com jogadas legais, passe automático,
resposta ≤ 2 s, níveis ordenados, e demonstração computador × computador no host.

**Independent Test**: com um único jogador, jogar contra o computador em cada nível até o fim; a
série automática confere a ordenação dos níveis e o tempo de resposta (spec US2; quickstart.md ›
Automático › Computador e passo 9 do Manual).

### Tests for User Story 2

> Escrever primeiro; devem falhar até T022–T025.

- [ ] T019 [P] [US2] Testes do computador em `tests/reversi-ai.test.js` (padrão de `tests/velha-ai.test.js`): `ai.levels` com os três níveis; só jogadas legais nos três níveis, inclusive logo após um passe; estado recebido congelado e inalterado; mesma escolha a partir do estado ou de `viewFor(state, seat)` com a mesma semente; médio e difícil tomam um canto disponível em posições preparadas; difícil acha o final exato em posições com ≤ 8 casas vazias; fácil × fácil sempre termina (research.md Decisão 8)
- [ ] T020 [US2] Séries em `tests/reversi-ai.test.js`: pares médio × fácil, difícil × médio e difícil × fácil com a mesma abertura sorteada (4 lances legais com semente fixa) jogada duas vezes com as cores trocadas; série curta de 40 partidas por par no `npm test` e completa de 200 com `JUNTAAI_FULL_SERIES=1`; nível mais forte vence ≥ 70% das decididas; maior tempo de `ai.choose` < 250 ms em Node (research.md Decisão 8: ≈ 4× no aparelho + 900 ms de atraso ≤ 2 s), impresso na saída junto com as porcentagens (FR-024–FR-026; SC-004, SC-005)
- [ ] T021 [P] [US2] Testes de mesa cpu e demonstração em `tests/reversi-match.test.js` com relógio/timers simulados: mesa cpu em que o humano fica sem jogada e o computador joga duas vezes seguidas (reagendado pela base, sem mudança nela); computador sem jogada → passe com o mesmo `pass` do humano; demonstração difícil × fácil só na visão do host e fora do placar; placar `vsCpu` separado; computador nunca entra na fila do "quem ganha fica" (FR-027, FR-028, FR-030)

### Implementation for User Story 2

- [ ] T022 [US2] Avaliação em `public/core/games/reversi.js`: tabela posicional simétrica (cantos, casas X e C com exceção de canto próprio ocupado, bordas, interior), mobilidade, cantos e valor terminal, como research.md Decisão 6 (escrita pelo projeto, sem tabelas de terceiros)
- [ ] T023 [US2] Níveis fácil e médio em `public/core/games/reversi.js` (`rules.ai.choose` a partir de `viewFor(state, seat)`, só com o `random` injetado): fácil = 60% sorteio / 40% a que mais vira; médio = 2 meios-lances com a tabela posicional e sorteio entre as jogadas a até 3 pontos da melhor (data-model.md › Computador.levels, Computador.choose; research.md Decisão 6)
- [ ] T024 [US2] Nível difícil em `public/core/games/reversi.js`: negamax com alfa-beta em aprofundamento iterativo (1 … 8), ordenação por cantos e pela profundidade anterior, passe como nó sem jogada, final exato com ≤ 12 casas vazias e limite de 40 000 nós por decisão (vale a última profundidade completa) (data-model.md › Computador.choose; research.md Decisão 6)
- [ ] T025 [US2] Calibrar com T019–T021: medir o maior tempo de escolha em Node e ajustar o orçamento do difícil (meta ≤ 150 ms em Node ≈ ≤ 600 ms no aparelho de referência; limiar do teste 250 ms); se a ordenação não atingir 70% num par, aplicar a regra por par de research.md Decisão 6 (nunca fortalecer o fácil nem passar do teto de tempo) e registrar o ajuste nas notas deste `specs/010-reversi/tasks.md`
- [ ] T026 [US2] Conferir no navegador (sem mudar `public/js/match-ui.js`) o convite "Jogar contra o computador" com os três níveis, o "pensando…" na vez do computador e a demonstração difícil × difícil no host com lances a cada ~1 s em `public/games/reversi/client.js`; ajustar só o cliente do Reversi se o tabuleiro não reagir bem a duas jogadas seguidas do computador

**Checkpoint**: quickstart.md › Automático (computador) e passo 9 do Manual; T019–T021 verdes.

---

## Phase 5: User Story 3 — Acompanhar e organizar a sessão de Reversi (Priority: P2)

**Goal**: o Reversi funciona bem nos três modos da base, com espectadores, revanche com cores
trocadas, fila com empate, reconexão (inclusive com passe enquanto o jogador está fora) e a tela do
host com várias mesas legíveis.

**Independent Test**: com host e 5 jogadores, uma rodada em mesas simultâneas (2 mesas + 1 contra o
computador) e outra em "quem ganha fica", conferindo espectadores, fila, revanche e placar (spec
US3; quickstart.md › Manual — host no computador, passo 8).

### Tests for User Story 3

> Escrever primeiro; devem falhar até T029–T030 onde houver comportamento do Reversi envolvido.

- [ ] T027 [US3] Testes de sessão em `tests/reversi-match.test.js`: mesas simultâneas com 5 jogadores (2 mesas pvp + quem sobra assiste ou joga contra o computador); revanche aceita pelos dois troca os assentos e, com eles, as cores (quem era brancas começa de pretas); "quem ganha fica" com vencedor (fica) e com empate (os dois ao fim da fila); espectador vê `cells`, `counts`, `last` e `pass`, sem `moves`; reconexão com relógio simulado em que o adversário joga e o desconectado "passa" enquanto está fora — ao voltar, a visão traz o `pass` e a vez correta; após 5 min, reivindicação na mesa pvp e, na mesa contra o computador, encerramento sem resultado (`aborted`) fora do placar (FR-005, FR-029, FR-031; data-model.md › VisãoReversi.pass)
- [ ] T028 [US3] Teste de carga em `tests/reversi-match.test.js` (como `tests/match-load.test.js`): 8 jogadores em 4 mesas de Reversi simultâneas, montagem das visões de todos e difusão de uma jogada em < 1 s (SC-001, SC-011; research.md Decisão 13)

### Implementation for User Story 3

- [ ] T029 [US3] Em `public/games/reversi/client.js` e `public/games/reversi/style.css`: tabuleiro reduzido nas mesas do host só por CSS, com o seletor da base `.match-ui.is-host .reversi` (o `createBoard` não recebe o papel; sem `.hint` nem botão porque a visão pública não tem `moves`; cores das peças legíveis sem toque) e mesa de espectador (sem casas tocáveis); placar de peças com nome e cor de quem está na vez (FR-013, FR-014; contracts/reversi-ui.md › Layout)
- [ ] T030 [US3] Em `public/games/reversi/client.js`: resultado final com contagem e motivo do fim ("tabuleiro cheio", "ninguém pode jogar", "sem peças") a partir de `board.counts` e `board.end`, mantendo o motivo de desistência/abandono/reivindicação dado pela base com a contagem do momento (FR-011; data-model.md › ResultadoReversi.detail, VisãoReversi.end); conferir "Como jogar" no jogador, espectador e host (FR-003)

**Checkpoint**: quickstart.md › Manual — host no computador, passos 5 e 8; T027–T028 verdes.

---

## Phase 6: User Story 4 — Jogar confortável em qualquer tela, tema e preferência de movimento (Priority: P2)

**Goal**: tabuleiro inteiro de 320 px a tablet e em paisagem baixa; jogada em dois passos com casas
< 44 px; cores do tema com contraste ≥ 3:1 nos dois temas; virada animada só com movimento
permitido; leitores de tela.

**Independent Test**: jogar em 320×568, paisagem baixa e tablet; repetir com tema claro e escuro (se a
007 existir) e com "reduzir movimento" ligado (spec US4; quickstart.md › E2E de layout e Manual —
app, passos 5–6).

### Tests for User Story 4

> Escrever primeiro; devem falhar até T034–T038.

- [ ] T031 [P] [US4] Testes das funções puras do cliente em `tests/reversi-client.test.js`, importando `public/games/reversi/board-view.js` (sem DOM): `needsConfirm(43.9) === true`, `needsConfirm(44) === false`; rótulo acessível de cada casa ("d4, branca", "c3, vazia, jogada possível", "f5, preta, última jogada", "e6, branca, virou", ", selecionada"); textos de anúncio de jogada, passe e fim; seleção descartada quando a casa sai de `moves`, a mesa muda ou `canMove` cai; decisão "animar ou não" (primeira pintura, troca de mesa e reconexão não animam); anúncio não repetido para o mesmo `ply` (data-model.md › Estado do cliente.cellPx, Estado do cliente.selected, Estado do cliente.shown, Estado do cliente.announcedPly)
- [ ] T032 [P] [US4] Teste de contraste em `tests/reversi-theme.test.js`: lê os valores dos nomes de cor de T004 em `public/css/app.css` (e de cada tema da 007, se existir) e confere, com a luminância relativa, para cada peça o **maior** contraste entre preenchimento × `--board-cell` e borda × `--board-cell` ≥ 3:1 (`--piece-dark`/`--piece-dark-edge`, `--piece-light`/`--piece-light-edge`), e `--highlight-text` × `--board-cell` ≥ 3:1 (ponto da casa marcada); e confere que `public/games/reversi/style.css` só usa nomes da lista de T004 e não tem hexadecimal, `rgb()`/`hsl()`, fallback literal em `var()` nem nomes de cor (FR-020, FR-021; SC-008)
- [ ] T033 [US4] Cenários `reversi` em `tests/e2e/layout.mjs` (reusar `checkNoHorizontalOverflow`, `checkVisibleWithoutScroll`, `checkTapTargets`, `cellsMin` e o fluxo do Jogo da Velha em `hostFlow`): tabuleiro inteiro sem rolagem horizontal em 320×568, 360×640, 640×320 e 800×1280; controles fora do tabuleiro ≥ 44 px; em 320 px, tocar uma casa marcada não envia jogada até "Jogar aqui" (0 envios sem confirmação) e tocar outra marcada troca a seleção; em tablet, um toque envia; em paisagem baixa, tabuleiro, vez e "Jogar aqui" visíveis sem rolar e fora das barras fixas; contraste medido nas capturas em cada tema disponível; com `reducedMotion: 'reduce'`, nenhuma animação roda e `.last`/`.flipped` aparecem; capturas em `tests/e2e/out/` (FR-016, FR-018; SC-006–SC-009)

### Implementation for User Story 4

- [ ] T034 [US4] Funções puras em `public/games/reversi/board-view.js` (sem DOM nem imports absolutos, para rodar no Node): `needsConfirm`, `cellLabel`, textos de anúncio, regra de descarte da seleção e decisão de animação (data-model.md › Estado do cliente.cellPx, Estado do cliente.selected, Estado do cliente.shown, Estado do cliente.announcedPly; research.md Decisões 7 e 11); `client.js` passa a usá-las; T031 passa
- [ ] T035 [US4] Jogada em dois passos em `public/games/reversi/client.js`: medir a largura da casa ao montar, em `resize` e na troca de orientação; com casa < 44 px, classe `.confirm-mode`, toque em casa marcada seleciona/troca (`.selected`, `aria-pressed="true"`, `.preview` das viradas), toque em casa não marcada mantém a seleção, botão `button.reversi-confirm` "Jogar aqui" envia `play({cell: selected})` e fica inativo durante `pending`; com casa ≥ 44 px, toque único (data-model.md › Estado do cliente.cellPx, Estado do cliente.selected, Estado do cliente.pending; contracts/reversi-ui.md › Interação; FR-015, FR-016)
- [ ] T036 [US4] Layout em `public/games/reversi/style.css`: tabuleiro quadrado com largura `min(largura disponível, altura disponível − controles)`; retrato (placar e aviso acima, tabuleiro, "Jogar aqui" abaixo) e paisagem baixa (tabuleiro à esquerda, coluna à direita); botão e controles ≥ 44 px; nada atrás das barras fixas (garantias da 005); foco visível em casas e botão (FR-016, FR-018; contracts/reversi-ui.md › Layout)
- [ ] T037 [US4] Movimento em `public/games/reversi/client.js` e `public/games/reversi/style.css`: colocação (escala 0,6 → 1) e viradas em sequência a partir da casa jogada, 40 ms entre peças, sequência inteira ≤ 600 ms; aviso de passe com opacidade ≤ 200 ms; só `transform`/`opacity`; **com a 008**, usar `entrar` (pop) na peça jogada e `virar` nas viradas com `flipSchedule(n)` (`specs/008-animacoes/contracts/motion-api.md`), as durações e a opção "Reduzir animações" (`html[data-motion="reduce"]`) dela; **sem a 008**, CSS só dentro de `@media (prefers-reduced-motion: no-preference)`; visão nova durante a animação termina na hora no estado novo; sem animação na primeira pintura, troca de mesa, reconexão e espectador entrando (data-model.md › Estado do cliente.shown; research.md Decisão 10; FR-022; SC-009)
- [ ] T038 [US4] Acessibilidade em `public/games/reversi/client.js`: tabuleiro `role="group"` com `aria-label="Tabuleiro do Reversi"`, `aria-label` de cada casa via `cellLabel`, ordem de foco linha a linha, região `aria-live="polite"` com um anúncio por `ply`/passe/fim ("Pretas em c4, viraram 3 peças.", "Brancas sem jogada — a vez passou.", "Fim: Pretas 35 × 29 Brancas.") (data-model.md › Estado do cliente.announcedPly; FR-019); seleção e estado preservados na troca de tema (só CSS)

**Checkpoint**: E2E `reversi` verde nos 4 tamanhos; T031–T033 verdes; quickstart.md › Manual — app,
passos 5–6 conferíveis no emulador.

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: documentação, validação completa, build, revisão, versão e entrega.

- [ ] T039 [P] Atualizar `README.md` (Reversi na lista de jogos: regras resumidas, computador em três níveis, jogada em dois passos no celular) e, se a implementação mudou algo, `specs/010-reversi/contracts/reversi-rules.md`, `specs/010-reversi/contracts/reversi-ui.md` e `specs/010-reversi/checklists/requirements.md`
- [ ] T040 Rodar `node tests/e2e/layout.mjs` (cenários de T033 e todos os anteriores, garantias da 005 e da 006 incluídas) e `npm test`; corrigir os defeitos encontrados em qualquer arquivo do Reversi
- [ ] T041 Rodar a série completa `JUNTAAI_FULL_SERIES=1 node --test tests/reversi-ai.test.js` (200 partidas por par) e anotar nas notas deste `specs/010-reversi/tasks.md` as porcentagens dos três pares e o maior tempo de escolha (SC-004, SC-005)
- [ ] T042 `npm test`, `npx cap sync android`, `android/gradlew.bat assembleDebug` (assinado com a chave fixa) e emulador (celular e tablet, retrato e paisagem, com e sem "reduzir movimento"): percorrer quickstart.md › Manual — app, passos 1–6, instalando por cima da versão anterior sem desinstalar; capturas em `tests/e2e/out/`
- [ ] T043 Revisão independente (código + E2E + capturas) com foco em autoridade do host (nenhuma regra no cliente), cores só por nomes do tema, `moves` só na visão de quem joga e tempo do computador; corrigir os achados e repetir `npm test`
- [ ] T044 Versão 3.x.0 (MINOR seguinte à última entregue, conforme a ordem de entrega de 007/008/009/010; research.md Decisão 14) em `package.json`, `package-lock.json`, `public/core/api.js` (`VERSION`) e `android/app/build.gradle` (`versionCode` = o seguinte ao instalado, `versionName`); `tests/app-version.test.js` verde; `PENDENCIAS.md` (P9: Reversi entregue em teste; achados abertos; linha no Histórico); commit sem dados pessoais (hooks `pre-commit` e `commit-msg`), CI verde **com a conferência do certificado** do APK e release `v3.x.0-teste` como pré-lançamento
- [ ] T045 Dono do produto: instalar a 3.x.0 por cima da anterior e validar quickstart.md › Manual — app em **2 aparelhos reais** (pvp e contra o computador nos três níveis, revanche, passe, desconexão e volta, paisagem baixa, tema, "reduzir movimento", TalkBack) (SC-012); medir com cronômetro uma pessoa que nunca jogou Reversi no app fazendo a primeira jogada em menos de 1 min só com as casas marcadas e "Como jogar" (SC-010) e conferir a jogada chegando ao outro aparelho em menos de 1 s na rede local (SC-001); registrar o resultado em `PENDENCIAS.md`; só depois marcar o Reversi como concluído na P9 (até lá, o release continua como teste)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: sem dependências. T002 e T003 em paralelo depois de T001.
- **Foundational (Phase 2)**: depende do Setup; **bloqueia** todas as histórias. T004 e T005 em
  paralelo; T006 depende de T005 (teste primeiro).
- **US1 (Phase 3)**: depende da fase 2. T007–T009 no mesmo arquivo (sequenciais); T010 em paralelo
  com eles. T011 → T012 → T013 → T014 → T015 (mesmo arquivo `reversi.js`); T016 depende de T014;
  T017 depende de T004 e pode andar com T016; T018 depende de T016.
- **US2 (Phase 4)**: depende de T015 (regras completas e registradas). T019 e T021 em paralelo; T020
  depois de T019 (mesmo arquivo). T022 → T023 → T024 → T025 (mesmo arquivo); T026 depende de T016.
- **US3 (Phase 5)**: depende de T015 e T016; T027 e T028 no mesmo arquivo `reversi-match.test.js`
  que T010/T021 — escrever em sequência com eles (T028 vem depois de T027, sem [P]). T029 → T030 (mesmo `client.js`).
- **US4 (Phase 6)**: depende de T016 e T017. T031, T032 e T033 em paralelo (arquivos diferentes);
  T034 antes de T035, T037 e T038; T035–T038 tocam `client.js`/`style.css` e são sequenciais.
- **Polish (Phase 7)**: depois das histórias desejadas. T039 em paralelo com T040/T041; T044 depois
  de T040–T043; **T045 é a última** e fecha a feature.

### User Story Dependencies

- **US1 (P1)**: base de tudo nesta feature (MVP): regras + tabuleiro jogável.
- **US2 (P1)**: usa as regras da US1 (T015); testável sozinha (uma partida contra o computador).
- **US3 (P2)**: usa regras e cliente da US1; o comportamento de sessão vem da base, então é
  testável sozinha pelos testes de integração e por uma rodada com 5 jogadores.
- **US4 (P2)**: usa o cliente da US1; testável sozinha pelo E2E de layout e pelos testes puros.
- US2, US3 e US4 podem andar em paralelo depois da US1, desde que as tarefas que tocam
  `public/games/reversi/client.js` e `style.css` sejam feitas uma de cada vez.

### Within Each User Story

- Testes escritos antes e falhando; depois regras/IA → cliente → estilo; checkpoint ao fim de cada
  fase.

### Parallel Opportunities

- Setup: T002 e T003.
- Fase 2: T004 e T005.
- US1: T010 em paralelo com T007–T009; T017 em paralelo com T016.
- US2: T019 e T021 (arquivos diferentes); T022–T024 podem começar enquanto a US1 termina o cliente.
- US4: T031, T032 e T033 (três arquivos de teste diferentes).
- Polish: T039 com T040/T041.

---

## Parallel Example: User Story 1

```text
# Testes da US1 (arquivos diferentes):
T007–T009 tests/reversi.test.js         (em sequência, mesmo arquivo)
T010      tests/reversi-match.test.js

# Cliente e estilo:
T016 public/games/reversi/client.js
T017 public/games/reversi/style.css
```

## Parallel Example: User Story 2

```text
T019 tests/reversi-ai.test.js        →  T020 (mesmo arquivo)
T021 tests/reversi-match.test.js
T022–T024 public/core/games/reversi.js  (em sequência)
```

## Parallel Example: User Story 4

```text
T031 tests/reversi-client.test.js
T032 tests/reversi-theme.test.js
T033 tests/e2e/layout.mjs
```

---

## Implementation Strategy

### MVP First (User Story 1)

1. Fase 1 (Setup) → Fase 2 (nomes de cor e funções puras).
2. Fase 3 (US1): regras completas, registro no catálogo, tabuleiro jogável com toque único.
3. **Parar e validar**: quickstart.md › Manual — host no computador, passos 1–7, em tela larga; T005–T010
   verdes.

### Incremental Delivery

1. Setup + Foundational → funções de tabuleiro testadas.
2. + US1 → partida entre jogadores (MVP).
3. + US2 → computador nos três níveis e demonstração.
4. + US3 → sessão completa (modos, revanche, fila, reconexão com passe, carga).
5. + US4 → celular de 320 px com dois passos, paisagem baixa, tema, movimento e leitores de tela.
6. Polish → E2E, série completa, APK no emulador, revisão, versão 3.x.0, release de teste e
   validação em 2 aparelhos reais (SC-012).

Observação: em celulares de 320 px, o MVP da US1 já é jogável, mas a exceção de 44 px só fica
cumprida com a US4 (T035); por isso nenhum release sai antes da US4.

---

## Notes

- [P] = arquivos diferentes, sem dependência de tarefa incompleta.
- `public/games/reversi/board-view.js` (funções puras do cliente, para que `needsConfirm`, rótulos e
  anúncios sejam testáveis no Node, já que `client.js` importa `/js/match-ui.js` por caminho
  absoluto) e os testes `tests/reversi-client.test.js` e `tests/reversi-theme.test.js` constam de
  plan.md › Source Code.
- Calibração do computador (T025) e resultado da série completa (T041): anotar aqui.
- Commit ao fim de cada fase, com `PENDENCIAS.md` atualizado (hook `pre-commit`).
- Nada de dados pessoais nem links de sessão em mensagens de commit (hook `commit-msg`).
