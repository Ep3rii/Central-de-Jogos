---
description: "Lista de tarefas da etapa 1 da feature 003 (base de partidas + Jogo da Velha + computador)"
---

# Tasks: Catálogo de jogos clássicos — etapa 1

**Input**: Design documents from `/specs/003-jogos-classicos/`

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md),
[data-model.md](./data-model.md), [contracts/turn-rules.md](./contracts/turn-rules.md),
[contracts/match-protocol.md](./contracts/match-protocol.md), [quickstart.md](./quickstart.md)

**Tests**: incluídos — a constituição (princípio VI) e o SC-006 exigem testes automatizados das regras
de cada jogo; o SC-007 exige séries do computador; o SC-008, teste de carga.

**Organization**: escopo da etapa 1 (Clarifications 2026-12-05): **US1** (partidas de dois jogadores
na sala — base de partidas), **US2** apenas no que se refere ao **Jogo da Velha**, e **US8**
(computador) no Jogo da Velha. As demais histórias (US2 Quatro em Linha/Reversi, US3–US7) ficam para
os próximos ciclos.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: pode rodar em paralelo (arquivos diferentes, sem dependência de tarefa incompleta)
- **[Story]**: história da spec atendida (US1, US2, US8)

## Path Conventions

Projeto único (plan.md › Structure Decision): núcleo em `public/core/`, telas em `public/js/` e
`public/games/<id>/`, testes em `tests/` (`node --test`).

---

## Phase 1: Setup

**Purpose**: estrutura de pastas e registro do jogo no catálogo

- [X] T001 Criar as pastas `public/core/match/` e `public/games/velha/` conforme plan.md › Source Code
- [X] T002 [P] Criar a arte própria do Jogo da Velha em `public/games/velha/icon.svg` (quadrada, paleta JuntaAí, sem marcas de terceiros — constituição princípio V)
- [X] T003 [P] Criar `public/games/velha/style.css` vazio com o cabeçalho de seção (identidade da feature 004: variáveis `--navy`, `--orange`, `--sun`, `--cream`)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: extensões opcionais do contrato de plugins na central e o núcleo mínimo da base de
partidas, sem os quais nenhuma história funciona.

**⚠️ CRITICAL**: nenhuma história começa antes desta fase.

- [X] T004 Em `public/core/hub.js`, criar um helper único que notifica `onPlayerStatus(player)` só em transição real de `connected` (guarda o último valor notificado por jogador), nunca depois de `removePlayer`, e chamá-lo de `attachPlayer`, do fim dos fluxos e de `sweepStale` (contracts/match-protocol.md › Extensões; research.md Decisão 4)
- [X] T005 Em `public/core/hub.js`, fazer `sweepStale` consultar o gancho opcional `holdsPlayer(id)` do jogo ativo e não remover quem estiver retido (data-model.md › Partida.disconnect, regra de reconexão)
- [X] T006 Em `public/core/hub.js`, acrescentar ao `ctx` os membros opcionais `ctx.now()` (padrão `Date.now`, injetável no construtor do Hub) e `ctx.session` (objeto por `gameId` mantido pela sala e preservado entre `endGame`/`startGame`) (data-model.md › Placar)
- [X] T007 [P] Documentar `onPlayerStatus`, `holdsPlayer`, `ctx.now` e `ctx.session` em `specs/001-central-jogos-bingo/contracts/game-plugin.md` (todos opcionais e retrocompatíveis)
- [X] T008 [P] Testes do hub em `tests/hub-extensions.test.js`: queda por `sweepStale` gera 1 aviso; kick/saída não geram aviso depois do `onPlayerLeave`; reconexão gera aviso de volta; `holdsPlayer` impede a remoção com os valores reais de `REMOVE_AFTER`; `ctx.session` sobrevive a `endGame` + `startGame`; o Bingo continua funcionando sem os ganchos
- [X] T009 [P] Regras do Jogo da Velha em `public/core/games/velha.js` seguindo contracts/turn-rules.md (`init`, `turn`, `applyMove`, `outcome` com `winLine`, `legalMoves`, `viewFor`, `howTo`), com o estado de data-model.md › Regras do Jogo da Velha (`cells`, `next`, `winLine`) e mensagens de erro em pt-BR (casa ocupada, fora da vez, partida terminada)
- [X] T010 [P] Testes das regras em `tests/velha.test.js`: vitória nas 8 linhas, velha, casa fora de 0–8, casa ocupada, fora da vez, jogada após o fim, `applyMove` sem mutar o estado, `legalMoves` coerente com `applyMove`
- [X] T011 Núcleo `createTurnBasedGame(rules, meta)` em `public/core/match/turn-game.js`: produz `{meta, create(ctx, options)}` compatível com game-plugin.md; uma mesa por enquanto; ações `move` e `resign`; visão por destinatário com `rules.viewFor(state, assento | null)` e `howTo`; eventos `moved`/`finished` (contracts/match-protocol.md › Visão e Eventos; data-model.md › Partida.state, Partida.turn, Partida.history, Partida.outcome, Partida.startedAt, Partida.endedAt — usar `ctx.now`)
- [X] T012 [P] Teste de informação oculta em `tests/match-hidden.test.js` com um jogo fictício que tem segredo por assento: a visão pública (espectadores e host) e a do outro assento não contêm o segredo (FR-005, SC-005)

**Checkpoint**: `npm test` verde; a central aceita jogos de turnos sem afetar o Bingo.

---

## Phase 3: User Story 1 — Partidas de dois jogadores na sala (Priority: P1) 🎯 MVP

**Goal**: o host forma partidas em três modos (mesas simultâneas, escolha do host, quem ganha fica),
com espectadores, revanche, placar da sessão, entrada/saída no meio da rodada e reconexão com prazo.

**Independent Test**: com host e três jogadores, iniciar o Jogo da Velha, jogar uma partida até o fim,
conferir jogada no outro aparelho em < 1 s, jogada fora da vez recusada e espectadores sem poder jogar
(spec US1; quickstart passos 2, 4–10, 12).

### Tests for User Story 1

- [X] T013 [P] [US1] Testes dos modos em `tests/match-tables.test.js`: sorteio de pares e de assentos (FR-007a); ímpar fica de fora com `benched`; prioridade no próximo sorteio; fila do "quem ganha fica" (perdedor ao fim, empate → os dois ao fim, novos ao fim, computador nunca entra); revanche com troca de assento; limites de rodada e troca de modo (só em `lobby`/`between`, a qualquer momento no `queue` com `aborted`); recusa com menos de 2 humanos (data-model.md › SessãoDeTurnos.mode, SessãoDeTurnos.phase, SessãoDeTurnos.queue, SessãoDeTurnos.benched, Assento.index, Mesa.rematch)
- [X] T014 [P] [US1] Testes de espectadores e entrada/saída em `tests/match-spectators.test.js`: `watch` troca de mesa e volta a `null` ao fim; demo nunca aparece para jogadores; saída com mesa pvp → `abandono`; entrada no meio da rodada → espectador `benched` (data-model.md › SessãoDeTurnos.watching, Mesa.kind, Entrada e saída de jogadores)
- [X] T015 [P] [US1] Testes de reconexão em `tests/match-reconnect.test.js` com relógio simulado (`ctx.now`): volta em < 5 min continua a partida; após 5 min `claimWin` gera `claimed`; `holdsPlayer` verdadeiro só enquanto sentado numa partida não terminada; `nextInQueue` no modo `queue` (data-model.md › Partida.disconnect, Partida.outcome)
- [X] T016 [P] [US1] Testes do placar em `tests/match-scoreboard.test.js`: V/D/E por resultado, `aborted` não conta, demo não conta, placar sobrevive a encerrar e reiniciar o jogo via `ctx.session`; host encerrando o jogo no meio de partidas → todas terminam sem vencedor, não contam no placar e nenhum timer (IA, reconexão) dispara depois (data-model.md › Placar; spec edge case "Host encerra o jogo no meio")

### Implementation for User Story 1

- [X] T017 [US1] Gerenciador de mesas em `public/core/match/tables.js`: modos `tables`/`host`/`queue`, fases e rodadas, sorteio de pares e de assentos com `ctx.random`, `benched`, fila, revanche com troca de assento, `watching` (data-model.md › SessãoDeTurnos.mode, SessãoDeTurnos.phase, SessãoDeTurnos.round, SessãoDeTurnos.tables, SessãoDeTurnos.queue, SessãoDeTurnos.benched, SessãoDeTurnos.watching, Mesa.id, Mesa.kind, Mesa.seats, Mesa.rematch, Assento.index, Assento.label)
- [X] T018 [US1] Placar da sessão em `public/core/match/scoreboard.js`, guardado em `ctx.session` (data-model.md › Placar)
- [X] T019 [US1] Integrar `tables.js` e `scoreboard.js` em `public/core/match/turn-game.js`: ações do host `setMode`, `startRound`, `endRound`, `nextInQueue` e do jogador `rematch`, `watch`, `claimWin`; visão completa (`mode`, `phase`, `round`, `tables`, `me`, `queue`, `scoreboard`) (contracts/match-protocol.md); e `dispose()` da base: quando o host encerra o jogo, as partidas em andamento terminam como `aborted` (não contam no placar), os timers da IA e da reconexão são cancelados e todos voltam ao lobby (spec edge case "Host encerra o jogo no meio")
- [X] T020 [US1] Entrada e saída em `public/core/match/turn-game.js` (`onPlayerJoin`/`onPlayerLeave`) conforme data-model.md › Entrada e saída de jogadores, emitindo o evento `left`
- [X] T021 [US1] Reconexão em `public/core/match/turn-game.js`: `onPlayerStatus` inicia/cancela o prazo de 5 min com `ctx.setTimeout` e `ctx.now`; `holdsPlayer(id)`; `claimable` na visão; cpu vencida → `aborted` (data-model.md › Partida.disconnect; research.md Decisão 4)
- [X] T022 [US1] Registrar o Jogo da Velha em `public/core/games/index.js` com `meta` (nome genérico, ícone, descrição, `minPlayers: 1`) e `create = createTurnBasedGame(rules, meta)` em `public/core/games/velha.js`
- [X] T023 [US1] Interface comum de mesas em `public/js/match-ui.js`: escolha de modo e início de rodada no host (seletor `picker.js`), escolha da dupla no modo `host`, lista de mesas, "de quem é a vez", placar, fila, espectar/trocar de mesa, revanche, reivindicar vitória, desistir, avisos de saída; confirmações com `confirmDialog` (research.md Decisão 7)
- [X] T024 [US1] Cliente do Jogo da Velha em `public/games/velha/client.js`: monta o `match-ui` e desenha o tabuleiro 3×3 (casas ≥ 44 px em 320 px), envia `move` com `{cell}`; atualização otimista desfeita em caso de erro
- [X] T025 [US1] Textos do "Jogar também" (P7) genéricos em `public/js/host.js` e `public/js/host-player.js` ("Você vai aparecer na lista de jogadores e jogar como todos." / "Quando o jogo começar, sua tela de jogo aparece aqui.") e conferir o host sentado numa mesa

**Checkpoint**: quickstart passos 2, 4–10 e 12 funcionam no navegador; testes da US1 verdes.

---

## Phase 4: User Story 2 — Jogo da Velha (Priority: P1)

**Goal**: o Jogo da Velha completo para quem joga: destaque da linha vencedora, "velha", "Como jogar",
arte no catálogo e boa leitura em celulares e tablets.

**Independent Test**: jogar uma partida completa e conferir detecção de vitória (linha destacada),
empate ("velha") e jogadas inválidas (spec US2 cenário 1; quickstart passos 3–4).

### Tests for User Story 2

- [X] T026 [P] [US2] Teste em `tests/velha.test.js` de `howTo(options)` (tópicos em pt-BR, não vazio) e de `viewFor(state, null)` igual ao estado público

### Implementation for User Story 2

- [X] T027 [US2] Tela "Como jogar" no `public/js/match-ui.js` a partir de `view.howTo`, acessível para jogador, espectador e host (FR-010)
- [X] T028 [US2] Em `public/games/velha/client.js` e `public/games/velha/style.css`: destaque da `winLine`, mensagem de "velha", marcas X/O na identidade JuntaAí, animação curta respeitando `prefers-reduced-motion`, rótulos acessíveis por casa ("linha 1, coluna 2, vazia") (data-model.md › Regras do Jogo da Velha.winLine)
- [X] T029 [US2] Layout responsivo do tabuleiro em `public/games/velha/style.css`: sem rolagem horizontal de 320 px ao tablet em paisagem (SC-004); tabuleiro e lista de mesas lado a lado em telas largas

**Checkpoint**: quickstart passos 3–4 completos; SC-003 (começar uma partida em < 1 min) conferido.

---

## Phase 5: User Story 8 — Jogar contra o computador (Priority: P1 no Jogo da Velha)

**Goal**: quem está sozinho ou sobrou joga contra o computador em três níveis; o host abre a
demonstração computador × computador.

**Independent Test**: iniciar uma partida contra o computador e jogar até o fim; o computador só faz
jogadas legais e responde em até 2 s (spec US8; quickstart passos 2, 11).

### Tests for User Story 8

- [X] T030 [P] [US8] Séries do computador em `tests/velha-ai.test.js` com semente fixa: médio e difícil nunca perdem (exaustivo contra todas as linhas do adversário); médio × fácil vence ≥ 70% das decididas em N = 200; difícil × médio só empates (critério de 70% atendido com 0 decididas, registrado no teste); todas as jogadas legais (research.md Decisão 5; SC-007)
- [X] T031 [P] [US8] Testes de mesas cpu e demo em `tests/match-cpu.test.js`: `playCpu` permitido só para quem não está numa mesa pvp em andamento; mesa cpu não segura a rodada e é encerrada como `aborted` na próxima; revanche cpu com aceite só do humano; demo só na visão do host; placar `vsCpu` separado (data-model.md › Mesa.kind, Assento.cpuLevel, Assento.playerId, Placar)

### Implementation for User Story 8

- [X] T032 [P] [US8] IA do Jogo da Velha em `public/core/games/velha.js` (`ai.choose`): difícil = minimax completo; médio = sorteia entre jogadas que não perdem; fácil = aleatório, completa vitória imediata em 50% das vezes, nunca bloqueia de propósito; usa só `viewFor(state, seat)` (research.md Decisão 5; data-model.md › Assento.cpuLevel)
- [X] T033 [US8] Executor do computador em `public/core/match/cpu.js`: chama `rules.ai.choose` (síncrono ou `Promise`) com atraso natural de 400–900 ms via `ctx.setTimeout`, valida e aplica a jogada como a de um humano; resposta total ≤ 2 s (FR-010c)
- [X] T034 [US8] Em `public/core/match/turn-game.js` e `tables.js`: ação `playCpu {level}` (mesa `cpu`), ações do host `demo {levels}`/`stopDemo` (mesa `demo`, um lance a cada ~1 s), regras de rodada e placar para mesas cpu/demo (contracts/match-protocol.md; data-model.md › Mesa.kind, Assento.cpuLevel, Assento.playerId — `null` no assento do computador)
- [X] T035 [US8] Em `public/js/match-ui.js`: convite "Jogar contra o computador" com seletor de nível (`picker.js`) para quem sobrou ou está sozinho; indicação "pensando…" na vez do computador; painel da demonstração no host com o nível de cada lado

**Checkpoint**: quickstart passos 2 e 11; testes da US8 verdes.

---

## Phase 6: Polish & Cross-Cutting Concerns

- [X] T036 [P] Teste de carga em `tests/match-load.test.js`: 8 jogadores simulados em 4 mesas simultâneas, montagem das visões e difusão em < 1 s (SC-008)
- [X] T037 [P] Atualizar `README.md` (seção de jogos: Jogo da Velha, modos de partida, computador) e `specs/003-jogos-classicos/checklists/requirements.md` se algo mudou
- [X] T038 Executar `npm test`, `npx cap sync android` e `android/gradlew assembleDebug`; E2E no emulador seguindo quickstart.md › Manual — app Android (320 px e tablet; host com "Jogar também" sentado numa mesa; jogador pelo navegador)
- [X] T039 Revisão independente (código + E2E) e correção dos achados; atualizar `PENDENCIAS.md` e publicar o APK como **teste** (`-teste`) com a CI verde
- [ ] T040 Validar o quickstart.md › Manual em **pelo menos dois aparelhos reais** (SC-006) e registrar o resultado em `PENDENCIAS.md`; só depois marcar a etapa 1 como concluída na P9 (até lá, o release continua como teste)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: sem dependências.
- **Foundational (Phase 2)**: depende do Setup; **bloqueia** todas as histórias. T004–T006 são
  sequenciais (mesmo arquivo `hub.js`); T007, T008, T009, T010 e T012 podem andar em paralelo; T011
  depende de T009.
- **US1 (Phase 3)**: depende da fase 2. T013, T014, T015 e T016 usam arquivos de teste diferentes e podem andar em paralelo. T017–T021 são sequenciais entre si (T019–T021 no mesmo
  `turn-game.js`); T022 depende de T011; T023 depende de T019; T024 depende de T023.
- **US2 (Phase 4)**: depende de T009, T023 e T024 (aproveita a interface de mesas).
- **US8 (Phase 5)**: depende de T019 (mesas) e T009 (regras); T032 pode começar logo após T009.
- **Polish (Phase 6)**: depois das histórias desejadas. T040 (aparelhos reais) é a última e fecha a etapa.

### User Story Dependencies

- **US1**: base de tudo nesta etapa (MVP).
- **US2**: usa a interface de mesas da US1, mas é testável sozinha (uma partida de Jogo da Velha).
- **US8**: usa as mesas da US1; testável sozinha (uma partida contra o computador).

### Within Each User Story

- Testes escritos antes e falhando; depois regras/núcleo → interface; checkpoint ao fim de cada fase.

### Parallel Opportunities

- Fase 2: T007, T008, T009/T010 e T012 em paralelo (arquivos diferentes).
- US1: testes T013–T016 em paralelo entre si.
- US8: T030, T031 e T032 em paralelo; T032 pode adiantar enquanto a US1 avança.
- Polish: T036 e T037 em paralelo.

---

## Parallel Example: User Story 1

```text
# Testes da US1 juntos (arquivos diferentes):
T013 tests/match-tables.test.js
T014 tests/match-spectators.test.js
T015 tests/match-reconnect.test.js
T016 tests/match-scoreboard.test.js

# Fase 2 em paralelo:
T008 tests/hub-extensions.test.js
T009 public/core/games/velha.js  →  T010 tests/velha.test.js
T012 tests/match-hidden.test.js
```

---

## Implementation Strategy

### MVP First (User Story 1)

1. Fase 1 (Setup) → Fase 2 (Foundational: extensões do hub, regras do Jogo da Velha, núcleo da base).
2. Fase 3 (US1): mesas, modos, espectadores, placar, reconexão, interface de mesas.
3. **Parar e validar**: quickstart passos 2, 4–10 e 12 no navegador.

### Incremental Delivery

1. Setup + Foundational → base pronta (Bingo intacto).
2. + US1 → partidas entre jogadores (MVP).
3. + US2 → Jogo da Velha completo ("Como jogar", destaque, layout).
4. + US8 → computador e demonstração.
5. Polish → carga, E2E no app, revisão, release de teste e validação em 2 aparelhos reais (SC-006).

### Próximos ciclos

Cada jogo de turnos seguinte (Quatro em Linha, Reversi, Damas, Batalha Naval, Xadrez) terá seu
próprio `/speckit-plan` + `/speckit-tasks`, reaproveitando `public/core/match/` e
`public/js/match-ui.js`; a Forca, os quebra-cabeças, o Dominó e o Ludo também ganham ciclos próprios.

---

## Notes

- [P] = arquivos diferentes, sem dependência de tarefa incompleta.
- Commit ao fim de cada fase, com `PENDENCIAS.md` atualizado (hook `pre-commit`).
- Nada de dados pessoais em mensagens de commit (hook `commit-msg`).
