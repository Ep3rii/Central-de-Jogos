---
description: "Lista de tarefas da feature 017 (Dominó e extensão multiassento da base de partidas)"
---

# Tasks: Dominó

**Input**: Design documents from `/specs/017-domino/`

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md),
[data-model.md](./data-model.md), [contracts/match-multiseat.md](./contracts/match-multiseat.md),
[contracts/domino-rules.md](./contracts/domino-rules.md),
[contracts/domino-board-ui.md](./contracts/domino-board-ui.md), [quickstart.md](./quickstart.md)

**Tests**: incluídos — a constituição (princípio VI) exige `node --test` para regras, informação
oculta, protocolo e a extensão da base; SC-002 a SC-005, SC-008 a SC-010 são medidos por testes
automáticos; SC-006, pelo E2E de layout (`tests/e2e/layout.mjs`, fora do `npm test`); SC-011, pelo
dono em 2 aparelhos reais. Em cada fase, os testes vêm **antes** e devem falhar até a implementação.
Não há computador (FR-027): nenhuma tarefa de níveis; a simulação usa um jogador automático que só
existe em `tests/`.

**Organization**: uma fase por história da spec, na ordem de prioridade: **US1** partida de 2 ou 3
com compra do monte (P1), **US2** modo "100 pontos" (P1), **US3** quatro jogadores em duplas (P2),
**US4** mesas simultâneas e espectadores (P2), **US5** ficha no catálogo e "Como jogar" (P3). Tema,
movimento e layout fino ficam no polimento (atravessam todas as histórias).

**Dependências externas**: spec 003 (base de partidas, 3.1.0) e spec 006 (metadados do plugin,
poses do mascote, `haptic()`, 3.2.2) — prontas. As specs [007](../007-tema-claro-escuro/spec.md)
(tema) e [008](../008-animacoes/spec.md) (animações) **não bloqueiam**: T056 e T057 dizem o que
fazer com e sem elas. A [spec 018 (Ludo)](../018-ludo/spec.md) depende da extensão da base
criada aqui (a 017 é a dona) e acrescenta campos opcionais depois.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: pode rodar em paralelo (arquivos diferentes, sem dependência de tarefa incompleta)
- **[Story]**: história da spec atendida (US1–US5)
- Citações de campos: `data-model.md › Entidade.campo`, com estes nomes para as seções do
  [data-model.md](./data-model.md): **Mesa** (Mesa, campos novos), **Partida** (Partida, campos
  novos), **Resultado** (Resultado normalizado), **PlacarDaSessao** (Placar da sessão), **Acoes**
  (Ações novas: `Acoes.startRound`, `Acoes.redrawTeams`, `Acoes.ready`), **Peca**, **Estado**
  (Estado das regras), **Evento** (Evento do registro público), **FimDeRodada**, **Validacao**
  (Validação das jogadas), **Transicoes**, **Invariantes**, **Visao** (Visão do tabuleiro) e
  **ComoJogar**. O data-model é a fonte canônica das regras de cada campo; as tarefas só citam.

## Path Conventions

Projeto único: base de partidas em `public/core/match/`, regras em `public/core/games/`, cliente em
`public/games/domino/`, interface comum de partidas em `public/js/match-ui.js` e
`public/css/app.css`, testes em `tests/` (`node --test`), E2E em `tests/e2e/layout.mjs`. Nada muda
em `public/core/hub.js`, `public/core/match/cpu.js`, `public/core/games/velha.js`,
`public/core/games/bingo.js`, `public/games/velha/`, `public/games/bingo/`, `server/` e
`android/app/src/main/java/` (plan.md › Project Structure).

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: linha de base, arte própria e jogo fictício usados por todas as fases.

- [ ] T001 Linha de base: rodar `npm test` na `main` atual e anotar em "Notas" deste `specs/017-domino/tasks.md` o número de testes, o tempo total e a lista de arquivos `tests/velha*.test.js`, `tests/bingo.test.js` e `tests/match-*.test.js` (referência de SC-010); conferir em `public/core/match/turn-game.js` se a extensão de [contracts/match-multiseat.md](./contracts/match-multiseat.md) já existe (procurar `minSeats`, `absence`, `interval`, `winners`); a 017 é a dona da extensão (ROADMAP-007-019), então ela é criada aqui com os nomes deste contrato — se algum campo já existir (entregue fora da ordem), só escrever os testes e completar o que faltar, sem criar nomes paralelos.
- [ ] T002 [P] Ícone próprio em `public/games/domino/icon.svg`: duas peças do duplo-seis cruzadas (pontos desenhados pelo projeto), mesmo `viewBox` e estilo de traço de `public/games/velha/icon.svg`, `<title>Dominó</title>`; cores só da paleta da feature 004 (research.md Decisão 13). Arte própria, sem terceiros.
- [ ] T003 [P] Em `tests/match-fixtures.js` (sem mudar o que já existe): jogo fictício "Roda" (`rodaRules`, `rodaMeta`, `createRoda`) com `seats: 4`, `minSeats: 2`, `teamSeats(n)` = `n === 4 ? [[0, 2], [1, 3]] : null`, `seatLabels` como função, `teamLabels`, `modes: ['host', 'tables']`, `rematchSeats: 'keep'`, `absence: 'skip'` + `setAway`, `interval`/`resume` (pausa a cada 3 jogadas, `resume` usando o `random` recebido) e `outcome` com `winners` (lado que chega a N jogadas), sem `ai`; e `randomPlayer(rules, random)` genérico (escolhe ao acaso entre `rules.legalMoves(state, seat)`), usado só por testes (research.md Decisão 9).

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: extensão genérica da base de partidas (FR-028), testada com o jogo fictício "Roda",
sem mudar o Jogo da Velha nem o Bingo. Contrato: [contracts/match-multiseat.md](./contracts/match-multiseat.md).

**⚠️ CRITICAL**: nenhuma história começa antes desta fase; T014 fecha a fase com a regressão.

- [ ] T004 [P] Testes em `tests/match-multiseat.test.js` (novo, escrever antes) — validação e mesas: `validateRules` com os erros de programação de contracts/match-multiseat.md › Regras de validação (`minSeats` fora de `2..seats`; `teamSeats` que não cobre `0..n-1` ou com listas sobrepostas; `seatLabels` função com `n` textos; `modes` vazio, desconhecido ou com `queue` e `minSeats < seats`; `absence: 'skip'` sem `setAway`; `interval` sem `resume` e vice-versa); `groupSizes(N, 2, 4)` para N = 2 a 10 conforme research.md Decisão 3 (5 → [3, 2], 7 → [4, 3], 9 → [3, 3, 3], 10 → [4, 3, 3]; maiores primeiro; soma = N); `drawGroups` determinístico com `seeded()`, ninguém sobra, prioridade de `benched`; `drawPairs` inalterado para `min = max`.
- [ ] T005 Testes em `tests/match-multiseat.test.js` (depois de T004) — partida e placar com "Roda": mesa com tamanho entre `minSeats` e `seats` (data-model.md › Mesa.seats) e `teams` só com 4 (data-model.md › Mesa.teams); `setup {seats, teams}` chega ao `init`; `setMode` recusa modo fora de `rules.modes` ("Modo não disponível neste jogo.") e a sessão nova começa no primeiro modo oferecido; `startRound {players}` no modo `host` com 2, 3 e 4 ids e as recusas de data-model.md › Acoes.startRound ("Escolha de 2 a 4 jogadores conectados." com 1, 5, repetidos ou desconectados); `pair` continua aceito; `teams: 'draw'`/ausente sorteia, `teams: [[a, b], [c, d]]` põe `a`, `b` em {0, 2} e `c`, `d` em {1, 3}, inválido → "Forme duas duplas com os quatro jogadores."; com menos de 2 conectados e sem `ai`: "São necessários 2 jogadores."; `outcome` com `winners` normalizado conforme data-model.md › Resultado.winners e Resultado.winner (`winner` só → `[winner]`); placar conforme data-model.md › PlacarDaSessao (V para todos os `winners`, D para os demais humanos, inclusive quem saiu; `aborted` não conta); `rematch` com `rematchSeats: 'keep'` mantém assentos e duplas e exige o aceite de todos os humanos (recusa "Um jogador desta mesa saiu da sala." quando um deles saiu; o texto do Jogo da Velha não muda); `redrawTeams` conforme data-model.md › Acoes.redrawTeams (só mesa com `teams` e partida terminada; limpa aceites; senão "Só dá para sortear as duplas entre partidas.").
- [ ] T006 Testes em `tests/match-multiseat.test.js` (depois de T005) — ausência, intervalo e visão com "Roda": desconexão espera 5 min (relógio de `fakeCtx`); prazo vencido → assento em data-model.md › Partida.expired, `setAway` chamado com o conjunto completo, evento `moved`; reconexão tira de `expired`; saída da sala, remoção e `resign` → data-model.md › Partida.out (permanente), evento `left`; um só lado fora de `expired ∪ out` → fim `{winners, reason: 'abandono'}`; nenhum → `aborted`; com 2 jogadores, abandono automático 5 min depois da queda; `claimWin` → "Não há vitória a reivindicar nesta mesa."; `holdsPlayer` e a mesa ativa ignoram `out` (quem saiu assiste a outra mesa); intervalo conforme data-model.md › Partida.pause (`until = now + interval`, `ready` cresce com `ready {table}`, `resume` na hora quando todos os humanos sentados, conectados e fora de `out` estão prontos, ou no prazo; evento `resumed {table}`; `endRound`, `dispose` e fim da partida cancelam o timer); recusas de data-model.md › Acoes.ready ("Você não está jogando nesta mesa.", "Não há intervalo agora."); visão com `modes`, `seatRange`, `cpu: false`, `teams`, `teamLabels`, assentos com `label`/`team`/`away`/`out`, `outcome.winners` e `pause` (contracts/match-multiseat.md › 3); com o "Rápido" (`quickRules`) os campos novos vêm neutros e nenhum campo antigo muda.
- [ ] T007 [P] Em `public/core/match/tables.js` (depois de T004): `groupSizes(N, min, max)` exportada conforme contracts/match-multiseat.md › Mesas e modos; `drawGroups(ids, benched, random, {min, max})` com Fisher–Yates do próprio arquivo e prioridade de `benched`; constante `NEED_TWO_NO_CPU = 'São necessários 2 jogadores.'`; `drawPairs` sem mudança.
- [ ] T008 [P] Em `public/core/match/scoreboard.js` (depois de T005): `recordResult` usa `outcome.winners` conforme data-model.md › PlacarDaSessao (V para cada humano em `winners`, D para os demais humanos da mesa, inclusive os de `out`); sem `winners`, comportamento atual por `winner`; `aborted` continua fora.
- [ ] T009 Em `public/core/match/turn-game.js` (depois de T004 e T005): `validateRules` com os campos opcionais de contracts/match-multiseat.md › 1 (`minSeats`, `teamSeats`, `seatLabels` função, `teamLabels`, `modes`, `rematchSeats`, `absence`/`setAway`, `interval`/`resume`); `normalizeOutcome` com data-model.md › Resultado.winners e Resultado.winner (compatível com `winner` só); padrões iguais à 3.1.0 quando o campo falta.
- [ ] T010 Em `public/core/match/turn-game.js` (depois de T007 e T009): `createTable` com tamanho por mesa (data-model.md › Mesa.seats) e `teams` de `rules.teamSeats(n)` (data-model.md › Mesa.teams); `createMatch` passa `setup {seats, teams}` ao `init`; `startRound` no modo `host` com `players`/`teams` conforme data-model.md › Acoes.startRound (e `pair` como antes); no modo `tables` com `minSeats < seats`, `groupSizes` + `drawGroups`; recusa sem `ai` com `NEED_TWO_NO_CPU`; `setMode` e modo inicial filtrados por `rules.modes`; `rematch` com `rematchSeats: 'keep'`; ação do host `redrawTeams` conforme data-model.md › Acoes.redrawTeams.
- [ ] T011 Em `public/core/match/turn-game.js` (depois de T006 e T010): `absence: 'skip'` — conjuntos data-model.md › Partida.expired e Partida.out por partida; `rules.setAway(state, expired ∪ out)` a cada mudança (prazo vencido, reconexão, saída, remoção, `resign`), seguido de `syncMatch`; fim por abandono / `aborted` conforme contracts/match-multiseat.md › Ausência; `claimable` sempre `null` e recusa de `claimWin`; `holdsPlayer` e mesa ativa ignoram `out`. Com `absence: 'claim'` (padrão) nenhum caminho novo é executado.
- [ ] T012 Em `public/core/match/turn-game.js` (depois de T011): intervalo entre rodadas — depois de cada jogada ou `setAway` que deixa `turn = null` sem resultado, `rules.interval(state)` → data-model.md › Partida.pause; timer cancelável (`clock` injetado como os prazos atuais); ação do jogador `ready {table}` conforme data-model.md › Acoes.ready; `resume(state, ctx.random)` no prazo ou com todos prontos → `syncMatch` + evento `resumed {table}`; cancelamento em `endRound`, `dispose` e fim da partida.
- [ ] T013 Em `public/core/match/turn-game.js` (depois de T012): visão da extensão conforme contracts/match-multiseat.md › 3 — `modes`, `seatRange {min, max}`, `cpu: !!rules.ai`; por mesa `teams` (data-model.md › Mesa.teams), `teamLabels`, assentos com `label` (de `seatLabels(n, teams)`; `''` = sem rótulo), `team`, `away` (data-model.md › Partida.expired), `out` (data-model.md › Partida.out), `outcome` com `winners` (data-model.md › Resultado.winners) e `pause` (data-model.md › Partida.pause); valores neutros quando o jogo não declara os campos; `moved` continua `{table, seat}` sem a jogada.
- [ ] T014 Regressão da fundação: `npm test` completo — `tests/match-multiseat.test.js` verde e `tests/velha*.test.js`, `tests/bingo.test.js`, `tests/match-*.test.js` e `tests/match-ui.test.js` passando **sem nenhuma alteração** e com o mesmo número de testes da linha de base de T001 (SC-010); corrigir só em `public/core/match/`.

**Checkpoint**: base multiassento pronta; Jogo da Velha e Bingo idênticos à 3.2.2.

---

## Phase 3: User Story 1 - Partida de Dominó entre 2 ou 3 jogadores, com compra do monte (Priority: P1) 🎯 MVP

**Goal**: o Dominó jogável em "uma mesa" com 2 ou 3 jogadores no modo "6 rodadas": mão oculta,
abertura obrigatória, encaixe com escolha de ponta, compra uma a uma, passe automático, batida,
jogo trancado, revelação com valores, intervalo entre rodadas e "Jogar de novo".

**Independent Test**: spec › US1 › Independent Test; quickstart.md › 3, passos 1 a 5.

### Tests for User Story 1 (escrever antes, devem falhar)

- [ ] T015 [P] [US1] Testes em `tests/domino.test.js` (novo) — peças e rodada com 2 e 3 jogadores (estados montados à mão e `seeded()` de `tests/match-fixtures.js`): `TILES` com 28 peças canônicas distintas (data-model.md › Peca); `tileValue` (1|6 = 6, 3|3 = 9, 6|5 = 30, 6|6 = 36, branco = 0); `tileLabel` ("seis e cinco", "carroça de três", "branco e dois"); `init` com 7 peças por assento e monte de 14 / 7 conforme data-model.md › Estado.hands e Estado.pile; mesma semente → mesmas mãos; abertura conforme data-model.md › Estado.opening (sena; senão maior carroça; senão maior soma, empate pela maior ponta) e Estado.next; `play` com e sem `end` (data-model.md › Estado.line, encadeamento `line[i].b === line[i+1].a`; `[5, 6]` normalizado; mesmo resultado → direita); todas as recusas e a ordem de data-model.md › Validacao com as mensagens exatas de contracts/domino-rules.md › Mensagens de recusa (SC-002); `buy` tira `pile[0]`, registra data-model.md › Estado.drawn e evento `buy` sem peça (data-model.md › Evento.type); recusa de compra com peça jogável e com monte vazio; depois de comprar peça que encaixa, a vez continua dele; passe automático com monte vazio e evento `pass` (research.md Decisão 7); batida e trancado com vencedor e empatado por jogador, com data-model.md › FimDeRodada.reason, FimDeRodada.by, FimDeRodada.side, FimDeRodada.hands, FimDeRodada.totals e FimDeRodada.gained; quem começa a rodada seguinte (data-model.md › Estado.starter: quem bateu, menor total, quem trancou no empate); data-model.md › Estado.phase passa a `pause` com `interval(state) === ROUND_PAUSE_MS` e `turn(state) === null`; `resume(state, random)` embaralha de novo, `deal + 1`, `opening = null` e o `starter` abre com qualquer peça; "6 rodadas": data-model.md › Estado.wins, rodada empatada não soma, `over` em 6 com `outcome = {winners, reason: 'win', detail}` (data-model.md › Estado.result); `setAway` pula a vez (evento `skip`), libera a abertura obrigatória se o dono dela for pulado (research.md Decisão 6) e o trancado ignora pulados mas conta as peças deles; `applyMove`, `setAway` e `resume` não mudam o estado recebido; `legalMoves` igual ao conjunto aceito por `applyMove` (inclui as duas pontas quando `end` é obrigatório e `buy`); invariantes de data-model.md › Invariantes; `describe(evento, nomes)` com os textos de data-model.md › Evento.
- [ ] T016 [P] [US1] Testes em `tests/domino-hidden.test.js` (novo): para 2 e 3 jogadores, em `playing` (antes e depois de compras), `pause` e `over`, serializar `viewFor(state, s)` de cada assento, `viewFor(state, null)` (espectador e painel do host) e, pela base (`setupGame` com `createDomino`), a visão de jogador, espectador, host e "Jogar também"; nenhuma peça de outra mão nem do monte aparece antes de data-model.md › Visao.reveal; data-model.md › Visao.pile é só número; data-model.md › Visao.mine só na visão do próprio assento (com `hand`, `playable`, `canBuy`, `drawn`); `drawn` de um jogador nunca na visão de outro; eventos `moved` e `log` sem peça de compra; o monte (peças e ordem) não aparece nem em `pause`/`over` (research.md Decisão 8; SC-004).
- [ ] T017 [P] [US1] Testes em `tests/domino-layout.test.js` (novo): `lineLayout(count, doubles, width, height)` de `public/games/domino/layout.js` para 1 a 28 peças, com e sem carroças, em 288, 328 e 700 px de largura — nenhuma peça passa da largura, meia-peça ≥ 14 px, fileiras alternam o sentido (serpentina), carroças atravessadas ocupam a medida certa, mesma entrada → mesma saída (contracts/domino-board-ui.md › Regras de tela, "Linha").
- [ ] T018 [P] [US1] Testes em `tests/match-ui.test.js` (casos novos, sem mudar os existentes): `outcomeText` com `winners` de um jogador e com `reason: 'abandono'`; `turnText` sem parênteses quando o rótulo do assento é `''`; `texts.modes`, `texts.rematch`, `texts.resign`, `texts.resignConfirm`, `texts.ready` e `texts.win` substituem os padrões; modos exibidos filtrados por `view.modes`; com `view.cpu === false` não há convite nem demonstração do computador; textos do Jogo da Velha iguais aos de antes.
- [ ] T019 [P] [US1] Testes em `tests/domino-match.test.js` (novo) — Dominó com a base (`fakeCtx`, `setupGame` com `createDomino`): "uma mesa" com 2 e 3 jogadores (`startRound {players}`), demais da sala assistem; modo `queue` recusado; menos de 2 conectados → "São necessários 2 jogadores."; jogada otimista recusada não muda a visão; toques duplos (`play` repetido, `buy` repetido) valem uma vez; fim de rodada → `pause` de 15 s na visão da mesa, "Próxima rodada" (`ready`) de todos antecipa e o prazo também resume, evento `resumed`; partida de "6 rodadas" até o fim com `outcome.winners`, placar da sessão (data-model.md › PlacarDaSessao) e "Jogar de novo" com os mesmos assentos (`rematchSeats: 'keep'`), placar da partida zerado e abertura pela sena de novo; desconexão de 5 min → pulado (`away: true`), volta → joga na vez seguinte dele; com 2 jogadores, abandono 5 min depois da queda; "Sair da partida" (`resign`) → `out`, derrota no placar; host encerra no meio → nada conta (SC-009).

### Implementation for User Story 1

- [ ] T020 [US1] Em `public/core/games/domino.js` (novo; depois de T015): exportações de contracts/domino-rules.md › Exportações — `ROUND_PAUSE_MS`, `TILES`, `tileValue`, `tileLabel`; `rules` com `id`, `seats: 4`, `minSeats: 2`, `modes: ['host', 'tables']`, `rematchSeats: 'keep'`, `absence: 'skip'`; embaralhar com Fisher–Yates e o `random` recebido; `init(options, random, setup)` com data-model.md › Estado.n (de `setup.seats`), Estado.goal (opção `alvo`, padrão `'6-rodadas'`), Estado.deal, Estado.phase, Estado.hands, Estado.pile, Estado.line, Estado.opening, Estado.next, Estado.wins, Estado.points, Estado.log e Estado.sides (cada assento sozinho por enquanto; duplas na US3).
- [ ] T021 [US1] Em `public/core/games/domino.js` (depois de T020): `turn`, `applyMove` (`play` e `buy`) com a ordem de recusas de data-model.md › Validacao e as mensagens de contracts/domino-rules.md; percurso da vez com passes e pulos automáticos (research.md Decisão 7) registrando data-model.md › Evento.type `pass`/`skip` e Estado.last; Estado.drawn na compra; fim de rodada por batida ou trancado preenchendo data-model.md › FimDeRodada (reason, by, side, hands, totals, sideTotals, gained, counted) em Estado.reveal; Estado.starter; modo "6 rodadas" com Estado.wins; transição para `pause` ou `over` conforme data-model.md › Transicoes; `outcome` com Estado.result; log com os últimos 12 eventos e `seq` crescente (data-model.md › Estado.log).
- [ ] T022 [US1] Em `public/core/games/domino.js` (depois de T021): `legalMoves`; `viewFor(state, seat)` montada do zero, campo a campo, conforme data-model.md › Visao (n, teams, goal, deal, phase, line, ends, next, opening, counts, pile só número, wins, points, target, away, log, reveal só em `pause`/`over`, mine só para o próprio assento); `setAway(state, seats)` com Estado.away e passagem imediata da vez; `interval` (só em `pause`) e `resume(state, random)` (nova rodada; Estado.opening = `null`; `starter` ativo ou o primeiro ativo depois dele); `describe(event, names)`; `howTo(options)` com os tópicos de data-model.md › ComoJogar; `meta` de contracts/domino-rules.md (com `options` de `alvo`) e `create = createTurnBasedGame(rules, meta)`; sem `ai` (FR-027).
- [ ] T023 [US1] Registrar `domino` em `public/core/games/index.js` (depois de T022): depois do Sudoku e antes do Ludo, se presentes (research.md Decisão 1); `catalog()` repassa os metadados como para os outros jogos.
- [ ] T024 [P] [US1] `lineLayout(count, doubles, width, height)` em `public/games/domino/layout.js` (novo; depois de T017): função pura sem importações, devolve fileiras (posição, sentido, peça atravessada) e o tamanho da peça; encolhe até caber a linha inteira; nunca passa da largura (research.md Decisão 10).
- [ ] T025 [P] [US1] Em `public/js/match-ui.js` (depois de T013 e T018): `texts.modes`, `texts.rematch`/`rematchWait`, `texts.resign`/`resignConfirm`, `texts.ready` e `texts.win` aceitando também função `(outcome, table)` além do texto fixo da 009 (que continua igual) com os padrões atuais; seletor de modos filtrado por `view.modes`; no modo `host`, seletor de 2 a `view.seatRange.max` jogadores (lista com caixas ≥ 44 px) que envia `startRound {players}` (data-model.md › Acoes.startRound); dica "São necessários 2 jogadores." sem computador; convite e demonstração do computador só com `view.cpu`; `outcomeText` com data-model.md › Resultado.winners e `reason: 'abandono'`; `turnText` sem rótulo vazio; marca "pulado" nos assentos com `away`/`out`; botão "Próxima rodada (N s)" com data-model.md › Partida.pause (some para quem já está em `ready`); `opts.ready()` para o tabuleiro; Jogo da Velha sem mudança visível.
- [ ] T026 [US1] Estilos genéricos do `match-ui` em `public/css/app.css` (depois de T025): lista de seleção de jogadores (linhas ≥ 44 px), marca "pulado", botão do intervalo com contagem; só tokens do tema; sem quebrar a faixa de paisagem baixa da 005 nem os estilos atuais (`.match-seats`, `.match-pair-fields`).
- [ ] T027 [US1] Cliente em `public/games/domino/client.js` (novo; depois de T022, T024 e T025): `mount(root, api)` → `createMatchUI` com os `texts` de contracts/domino-board-ui.md › `mount`; `createBoard()` com a estrutura de contracts/domino-board-ui.md › Estrutura da mesa (`.domino-status` com vez, placar da partida, rodada e monte; `.domino-seats` com nome, nº de peças e "desconectado (m:ss)"/"pulado"; `.domino-line` em serpentina com `lineLayout`, recalculada em `resize`, `role="img"` e resumo; `.domino-ends` com os dois números grandes; `.domino-hand` com `button.domino-tile` ≥ 44 × 76 px, classe `fits` + marca ▲ para as de data-model.md › Visao.mine; `.domino-actions` com Comprar só quando data-model.md › Visao.pile não é `null`, ativo com `mine.canBuy` e desabilitado até a resposta, e "Encostar no X"/"Encostar no Y" quando a peça tem duas pontas; abertura obrigatória no status e só a peça obrigatória ativa); jogada otimista (some da mão; volta com a recusa); `.domino-reveal` com motivo, cada mão com "a|b = valor", totais (data-model.md › FimDeRodada.hands e FimDeRodada.totals) e o botão do intervalo da base; `.domino-live` (`aria-live="polite"`) anunciando novos `log` por `seq` com `describe`, "Sua vez" uma vez por vez e a própria compra com a peça; mascote "comemorando" para o vencedor (`mascot(cls, 'comemorando')` de `public/js/icons.js`, feature 006); `haptic()` de `public/js/platform.js` ao jogar e comprar; host e espectador sem mão e sem ações.
- [ ] T028 [US1] Estilos em `public/games/domino/style.css` (novo; depois de T027): grade em coluna no retrato; peças desenhadas com os tokens de cor de `public/css/app.css` (research.md Decisão 12; nenhum `#rrggbb`); mão em várias fileiras, rolando só `.domino-hand` na vertical quando passa de 3 fileiras; `.domino-ends` e status sempre visíveis; 320 px sem rolagem horizontal; peças da mão até 56 × 98 px a partir de 800 px.
- [ ] T029 [US1] `npm test` completo e quickstart.md › 3, passos 1 a 5, no navegador com o host desktop (`node server/index.js`) e 2 e 3 abas; corrigir os defeitos encontrados.

**Checkpoint**: Dominó de 2 ou 3 jogadores em "6 rodadas" jogável de ponta a ponta — MVP.

---

## Phase 4: User Story 2 - Modo "100 pontos" com a multiplicação das pontas (Priority: P1)

**Goal**: contagem pela multiplicação das pontas, pontos ganhos por rodada, placar acumulado e fim
em 100 ou mais, com o fim de rodada mostrando cada peça contada.

**Independent Test**: spec › US2 › Independent Test; quickstart.md › 3, passo 6.

### Tests for User Story 2 (escrever antes, devem falhar)

- [ ] T030 [P] [US2] Testes em `tests/domino.test.js` (casos novos): modo `'100-pontos'` (data-model.md › Estado.goal) — batida com adversários com 6|5, 3|3 e 2|0 → data-model.md › FimDeRodada.gained = 39 e FimDeRodada.counted com cada peça e valor; peças com branco valem 0; trancado com vencedor ganha a soma das mãos dos outros lados; 92 + 12 → 104 em data-model.md › Estado.points e partida `over` com `detail.goal`; vitória de 0 ponto conta como vitória da rodada e define o `starter`; empate no trancado não soma; data-model.md › Visao.target = 100 (e 6 no outro modo); `howTo({alvo: '100-pontos'})` com a frase do modo (data-model.md › ComoJogar).
- [ ] T031 [P] [US2] Testes em `tests/domino-sim.test.js` (novo): com `randomPlayer` de `tests/match-fixtures.js` e sementes fixas, 50 partidas para cada combinação de 2 e 3 jogadores × "6 rodadas" e "100 pontos"; a cada passo, conservação das 28 peças (data-model.md › Invariantes), `legalMoves` × `applyMove` em acordo, `next` fora de `away` com jogada ou compra possível; nenhuma rodada passa de 28 jogadas + 14 compras; toda partida termina com vencedor em no máximo 200 rodadas; média de jogadas por partida no "100 pontos" no relatório, entre 40 e 400 (research.md Decisão 11; SC-005).

### Implementation for User Story 2

- [ ] T032 [US2] Em `public/core/games/domino.js` (depois de T030): modo "100 pontos" — data-model.md › FimDeRodada.gained e FimDeRodada.counted somados em data-model.md › Estado.points; fim em ≥ 100; `outcome.detail = {goal, wins, points}`; data-model.md › Visao.target; `howTo` com o modo em uso. Rodar T031 até passar.
- [ ] T033 [US2] Em `public/games/domino/client.js` e `public/games/domino/style.css` (depois de T027, T028 e T032): status com o placar do modo ("Ana 2 · Bruno 1" ou "Ana 46 · Bruno 30") e o nome do modo visível para jogador, espectador e host (US2 cenário 6); `.domino-reveal` com as peças contadas para o vencedor e o valor de cada uma, o total ganho e o placar acumulado (data-model.md › FimDeRodada.counted, FimDeRodada.gained, Visao.points); `texts.win` ("Venceu 6 rodadas." / "Chegou a 104 pontos.").
- [ ] T034 [US2] `npm test` e quickstart.md › 3, passo 6 (partida de "100 pontos" até passar de 100); corrigir os defeitos encontrados.

**Checkpoint**: US1 e US2 juntas — Dominó de 2 ou 3 nos dois modos.

---

## Phase 5: User Story 3 - Quatro jogadores em duplas (Priority: P2)

**Goal**: mesa de 4 sem monte, duplas frente a frente sorteadas ou escolhidas pelo host, vitória e
contagem por dupla, "Sortear duplas de novo" e placar da sessão para os dois da dupla.

**Independent Test**: spec › US3 › Independent Test; quickstart.md › 3, passo 7.

### Tests for User Story 3 (escrever antes, devem falhar)

- [ ] T035 [P] [US3] Testes em `tests/domino.test.js` (casos novos, `setup {seats: 4, teams: [[0, 2], [1, 3]]}`): `rules.teamSeats`, `seatLabels(4, teams)` = Laranja/Amarela alternados e `''` sem duplas; data-model.md › Estado.teams e Estado.sides com duplas; 7 peças cada e data-model.md › Estado.pile vazio; `buy` → "Com 4 jogadores não há monte."; a vez segue a ordem da mesa (assentos vizinhos de duplas diferentes) e, quando o adversário passa, vai ao parceiro de quem jogou, com o passe no `log`; passe automático sem monte; sena sempre nas mãos na primeira rodada; batida do parceiro vence a dupla e data-model.md › FimDeRodada.gained soma só as mãos dos dois adversários (FimDeRodada.counted sem o parceiro); trancado por dupla com data-model.md › FimDeRodada.sideTotals, vencedor e empate; quem começa depois de trancado de dupla (parceiro de menor mão; empate: o primeiro a partir de quem trancou) e depois de empate (quem trancou); `outcome.winners` com os dois assentos da dupla; data-model.md › Visao.teams.
- [ ] T036 [P] [US3] Testes em `tests/domino-match.test.js` (casos novos): "uma mesa" com 4 e `teams` ausente/`'draw'` (sorteio) e `teams: [[a, b], [c, d]]` (escolha do host), parceiros em {0, 2} e {1, 3}; `teams` inválido recusado; visão com `teams`, `teamLabels` e `team` por assento; `redrawTeams` só entre partidas e "Jogar de novo" seguinte com as duplas novas; placar da sessão com V para os dois da dupla vencedora e D para os dois da outra (data-model.md › PlacarDaSessao); os dois de uma dupla desconectados por 5 min → a outra dupla vence por abandono; um da dupla fora → ele é pulado e a partida segue.
- [ ] T037 [P] [US3] Testes em `tests/match-ui.test.js` (casos novos): `outcomeText` com duplas ("Dupla Laranja venceu: Ana e Carla."); texto dos assentos agrupados por dupla ("Dupla Laranja: Ana e Carla × Dupla Amarela: Bruno e Diego"); payload de `startRound` montado pelo seletor com 4 jogadores em "Sortear" (`teams: 'draw'`) e em "Eu escolho" (2 e 2).

### Implementation for User Story 3

- [ ] T038 [US3] Em `public/core/games/domino.js` (depois de T035): `teamSeats`, `seatLabels` (função), `teamLabels` de contracts/domino-rules.md; data-model.md › Estado.teams e Estado.sides a partir de `setup.teams`; mesa de 4 sem monte e recusa de `buy`; totais e vencedor por lado (data-model.md › FimDeRodada.sideTotals, FimDeRodada.side); FimDeRodada.counted e FimDeRodada.gained sem o parceiro; regra do `starter` para duplas (data-model.md › Estado.starter); `outcome.winners` com a dupla inteira.
- [ ] T039 [US3] Em `public/js/match-ui.js` (depois de T025 e T037): com 4 marcados e `view` de jogo com duplas, escolha "Sortear duplas" / "Eu escolho" (cada jogador recebe Laranja ou Amarela, 2 e 2, botões ≥ 44 px) que envia `startRound {players, teams}` (data-model.md › Acoes.startRound); cartões de mesa com assentos agrupados por dupla, rótulo e marca (● / ◆), não só cor; botão do host "Sortear duplas de novo" em mesa de 4 terminada (data-model.md › Acoes.redrawTeams); `outcomeText` com o nome da dupla.
- [ ] T040 [US3] Estilos em `public/css/app.css` (depois de T026 e T039): chips de dupla com `--tint-orange`/`--tint-sun` e versões `-soft`, sempre com rótulo e marca; seletor de duplas ≥ 44 px em 320 px e em paisagem baixa.
- [ ] T041 [US3] Em `public/games/domino/client.js` e `public/games/domino/style.css` (depois de T033 e T038): chips de `.domino-seats` com a marca da dupla (● Laranja / ◆ Amarela), "parceiro" para o próprio par e ordem da mesa; sem Comprar com 4; `.domino-reveal` com o total de cada dupla (data-model.md › FimDeRodada.sideTotals) e placar por dupla no status.
- [ ] T042 [US3] Em `tests/domino-sim.test.js` (depois de T038): acrescentar 4 jogadores × os dois modos (completa as 300 partidas de research.md Decisão 11), com a vez seguindo a ordem `0 → 1 → 2 → 3` (duas jogadas seguidas da mesma dupla só com passe ou pulo do adversário entre elas no `log`) e `pile` sempre vazio (data-model.md › Invariantes).
- [ ] T043 [US3] `npm test` e quickstart.md › 3, passo 7 (4 abas, "Eu escolho" e depois "Sortear duplas de novo"); corrigir os defeitos encontrados.

**Checkpoint**: Dominó de 2 a 4 em "uma mesa", nos dois modos.

---

## Phase 6: User Story 4 - Várias mesas ao mesmo tempo e espectadores (Priority: P2)

**Goal**: "Mesas simultâneas" com mesas equilibradas de 2 a 4, espectadores escolhendo a mesa,
painel do host só com informação pública e placar da sessão reunindo todas as mesas.

**Independent Test**: spec › US4 › Independent Test; quickstart.md › 3, passos 8 e 9.

### Tests for User Story 4 (escrever antes, devem falhar)

- [ ] T044 [US4] Testes em `tests/domino-match.test.js` (casos novos; depois de T036): "mesas simultâneas" com 5 a 10 jogadores formando as mesas de research.md Decisão 3 (5 → 3 + 2, 7 → 4 + 3, 9 → 3 + 3 + 3) com data-model.md › Mesa.seats e Mesa.teams sorteadas na mesa de 4; espectador escolhe e troca de mesa a qualquer momento e recebe só a visão pública; painel do host com todas as mesas e nenhuma peça de mão nem do monte; mesa que termina antes → seus jogadores podem assistir às outras; rodada de mesas termina quando todas terminam ou o host encerra; quem saiu da partida (`out`) pode assistir a outra mesa; jogador que entra durante a partida vira espectador; encerrar pelo host → todas sem vencedor e nada no placar; carga com 8 jogadores em 2 mesas de 4: cada ação reflete na visão de todos em < 1 s e montar a visão de um destinatário ≤ 5 ms (plan.md › Performance Goals; SC-008); reconexão em até 5 min recupera a própria mão em todas as mesas (SC-009).

### Implementation for User Story 4

- [ ] T045 [US4] Ajustes na base revelados por T044 em `public/core/match/turn-game.js` e `public/core/match/tables.js` (depois de T044): só o que for preciso para a rodada de mesas de tamanhos diferentes (fim da rodada de mesas, `benched`, espectadores por mesa), mantendo `tests/match-multiseat.test.js` e a regressão de T014 verdes.
- [ ] T046 [US4] Em `public/games/domino/client.js` e `public/games/domino/style.css` (depois de T041): mesa para host e espectador sem `.domino-hand` e sem ações; cartões de mesa do painel do host com a linha em miniatura (mesmo `lineLayout`), contadores de peças, monte e placar da partida (contracts/domino-board-ui.md › Regras de tela, "Host / espectador"); nenhuma face fora da linha e de `reveal`.
- [ ] T047 [US4] `npm test` e quickstart.md › 3, passos 8 e 9 (7 abas em "Mesas simultâneas", troca de mesa, painel do host; aba fechada no meio → espera, pulado e abandono com 2); corrigir os defeitos encontrados.

**Checkpoint**: sala cheia jogando em várias mesas, com espectadores.

---

## Phase 7: User Story 5 - Ficha no catálogo e "Como jogar" (Priority: P3)

**Goal**: ficha própria em Criar sala (ícone, faixa, descrição curta, cor) e "Como jogar" com o modo
em uso.

**Independent Test**: spec › US5 › Independent Test.

### Tests for User Story 5 (escrever antes, devem falhar)

- [ ] T048 [P] [US5] Testes em `tests/catalog-meta.test.js` (caso novo, sem mudar os existentes): ficha do Dominó com `playersLabel` sem "1+" e com "2 a 4", `shortDescription` com no máximo 90 caracteres numa frase terminada em ponto, `color` da paleta e diferente das de seus vizinhos em `catalog()`, `description` completa presente.
- [ ] T049 [P] [US5] Testes em `tests/domino.test.js` (casos novos): `howTo(options)` com todos os tópicos de data-model.md › ComoJogar (peças e distribuição, encaixe e escolha de ponta, quem começa, compra ou passe conforme o número de jogadores, batida, trancado, valor pela multiplicação das pontas, duplas com 4) e a frase do modo para `'6-rodadas'` e `'100-pontos'`.

### Implementation for User Story 5

- [ ] T050 [US5] Em `public/core/games/domino.js` (depois de T048 e T049): `meta` final de contracts/domino-rules.md (`playersLabel`, `shortDescription`, `description`, `options`); `color` `'cream'` (tabela de cores do catálogo em `specs/ROADMAP-007-019.md`); completar os tópicos de `howTo`.
- [ ] T051 [US5] Conferir em Criar sala (320 px) a ficha do Dominó com `public/games/domino/icon.svg`, faixa e descrição curta em até 2 linhas, descrição completa para leitores de tela, e o "Como jogar" durante uma partida em cada modo; cronometrar, com alguém que já usou outro jogo da central, o caminho de Criar sala até a primeira peça distribuída em "Uma mesa" com 2 jogadores: menos de 1 min (SC-007), anotando o tempo nas Notas; corrigir textos em `public/core/games/domino.js` se preciso.

**Checkpoint**: todas as histórias funcionando juntas.

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: layout em todos os tamanhos, tema, movimento, contratos, documentação, build, revisão,
versão e validação do dono.

- [ ] T052 [P] Cenários do Dominó em `tests/e2e/layout.mjs` (sem mudar os existentes): jogador e "Minha jogada" do host nos 9 tamanhos do script (320×640, 360×740, 412×915, 800×1280, 1280×800, 568×320, 640×360, 740×360, 915×412), com mão de 7 e de 21 peças e linha de 28 (posições montadas por teste) — nenhuma rolagem horizontal; cada `.domino-tile` da mão e cada botão (Comprar, Encostar, Próxima rodada, Como jogar) ≥ 44 px; `.domino-ends` e o indicador de vez visíveis sem rolar, inclusive em paisagem baixa; com mão de 21, só `.domino-hand` rola; com `reducedMotion: 'reduce'`, nenhuma animação em execução no `.domino` depois de uma jogada; contraste dos pontos sobre a face da peça ≥ 3:1; capturas em `tests/e2e/out/` (nos dois temas se a 007 já existir) (SC-006).
- [ ] T053 Paisagem baixa em `public/games/domino/style.css` (depois de T046 e T052): bloco `@media (orientation: landscape) and (max-height: 500px)` com a linha à esquerda e pontas, mão e botões à direita; vez e pontas sempre visíveis; funcionamento dentro de `.host-pane` e `.host-play-pane` ("Jogar também").
- [ ] T054 Acessibilidade em `public/games/domino/client.js` (depois de T053): `aria-label` das peças com `tileLabel` + ", encaixa"; resumo da linha e das pontas ("Ponta 3, início · Ponta 5, fim"); duplas por rótulo e marca; anúncios de vez, jogadas, compras dos outros sem a peça, passes, pulos e fim de rodada pela `.domino-live` (FR-030); conferir com leitor de tela no emulador.
- [ ] T055 [P] Documentar a extensão nos contratos da 003, copiando o conteúdo de [contracts/match-multiseat.md](./contracts/match-multiseat.md): campos opcionais do módulo de regras em `specs/003-jogos-classicos/contracts/turn-rules.md`; ações `startRound {players, teams}`, `redrawTeams`, `ready`, campos novos da visão, evento `resumed` e um exemplo de `move` do Dominó em `specs/003-jogos-classicos/contracts/match-protocol.md`.
- [ ] T056 Tema em `public/games/domino/style.css` e `public/css/app.css` (depois de T053): se `specs/007-tema-claro-escuro` já estiver implementada na `main`, trocar para os papéis de cor dela (mesa `--board`, face `--piece-light`, pontos e borda `--piece-light-edge`, divisória `--board-line`; research.md Decisão 12) e rodar a varredura de cores fixas de `tests/theme-tokens.test.js` (cobre `public/games/domino/style.css` e `client.js`); senão, manter só os tokens atuais (research.md Decisão 12); nenhum `#rrggbb` no `style.css` do Dominó; ajustar até o contraste de T052 passar nos temas disponíveis.
- [ ] T057 Movimento em `public/games/domino/client.js` e `public/games/domino/style.css` (depois de T054 e T056): se `specs/008-animacoes` já estiver implementada, usar as funções de `public/js/motion.js` conforme `specs/008-animacoes/contracts/motion-api.md` (linha "017 Dominó") e contracts/domino-board-ui.md › Tema e movimento (`deslocar` na jogada própria; `entrar` na jogada dos outros, na compra própria e na nova rodada; `revelar` da face comprada só para o dono e das mãos no fim da rodada; compra dos outros = `entrar` de costas no contador + `destacar` no monte; `comemorar` na vitória) e o "Reduzir animações" do app (`data-motion="reduce"`); senão, animação local mínima em `transform`/`opacity`, ≤ 300 ms, dentro de `@media (prefers-reduced-motion: no-preference)`, escrita para ser trocada pelos nomeados; nada anima na primeira pintura, na troca de mesa e na reconexão; nenhum movimento mostra a face de peça que o destinatário não pode ver; nenhuma animação atrasa um toque (contracts/domino-board-ui.md › Tema e movimento; FR-032).
- [ ] T058 [P] Atualizar `README.md`: Dominó na lista de jogos (2 a 4, duplas com 4, compra do monte, modos "6 rodadas" e "100 pontos", uma mesa ou mesas simultâneas, sem computador).
- [ ] T059 [P] Atualizar os documentos da feature se a implementação mudou algo: `specs/017-domino/contracts/domino-rules.md`, `specs/017-domino/contracts/domino-board-ui.md`, `specs/017-domino/contracts/match-multiseat.md` e `specs/017-domino/checklists/requirements.md`; listar o Dominó entre os jogos verificados pelo E2E em `specs/001-central-jogos-bingo/contracts/game-plugin.md`.
- [ ] T060 Rodar `node tests/e2e/layout.mjs` (cenários de T052 e todas as garantias anteriores da 005 e da 006) e `npm test` completos; corrigir os defeitos encontrados em qualquer arquivo; conferir que o tempo do `npm test` continua próximo da linha de base de T001.
- [ ] T061 `npm test`, `npx cap sync android`, `android/gradlew.bat assembleDebug` (assinado com a chave fixa) e emulador (celular e tablet, retrato e paisagem, com e sem "reduzir movimento"; host com "Jogar também" sentado numa mesa; jogadores pelo navegador): percorrer quickstart.md › 3 e › 4, instalando por cima da versão anterior sem desinstalar; capturas em `tests/e2e/out/`.
- [ ] T062 Revisão independente (código + E2E + capturas) com foco em: autoridade do host (embaralhar e comprar só com `ctx.random`; nenhuma regra no cliente); informação oculta (visão montada do zero; nenhuma peça alheia ou do monte em visão, evento ou animação); extensão da base opcional e sem efeito no Jogo da Velha e no Bingo; cores só por tokens do tema; alvos ≥ 44 px; corrigir os achados e repetir `npm test`.
- [ ] T063 Versão 3.x.0 (MINOR livre seguinte à última entregue no momento, nunca a 3.3.0 nem a 3.4.0 reservadas para a 007 e a 008; research.md Decisão 14) em `package.json`, `package-lock.json`, `public/core/api.js` (`VERSION`) e `android/app/build.gradle` (`versionCode` = o seguinte ao publicado, `versionName`); `tests/app-version.test.js` verde; `PENDENCIAS.md` (P9: Dominó entregue em teste; achados abertos; resolvidos com data; linha no Histórico); commit sem dados pessoais nem links de sessão (hooks `pre-commit` e `commit-msg`), CI verde **com a conferência do certificado** do APK e release `v3.x.0-teste` como pré-lançamento.
- [ ] T064 Dono do produto: instalar a 3.x.0 por cima da anterior e validar quickstart.md › 4 em **2 aparelhos reais** (SC-011): partidas de 2 jogadores em "6 rodadas" e "100 pontos" com compra do monte, passe com monte vazio, batida, jogo trancado, "Jogar de novo", reconexão (sair e voltar) e encerrar no meio; ao menos uma partida de 3 ou 4 jogadores completando os lugares com abas do navegador; leitura da mesa em 320 px (ou o menor aparelho) e em paisagem baixa; temas claro e escuro (se a 007 existir) e "reduzir movimento"; registrar o resultado em `PENDENCIAS.md`; só depois marcar o Dominó como concluído na P9 (até lá, o release continua como teste).

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: sem dependências; T001, T002 e T003 em paralelo.
- **Foundational (Phase 2)**: depois de T001 e T003. T004 primeiro (mesmo arquivo de T005 e T006);
  T007 depois de T004; T008 depois de T005; T009 → T010 → T011 → T012 → T013 (mesmo
  `turn-game.js`); T014 fecha a fase. **Bloqueia todas as histórias.**
- **US1 (Phase 3)**: depois de T014. Testes T015–T019 em paralelo; T020 → T021 → T022 → T023
  (`domino.js`, `index.js`); T024 e T025 em paralelo entre si e com T020; T026 depois de T025; T027
  depois de T022, T024 e T025; T028 depois de T027; T029 por último.
- **US2 (Phase 4)**: depois de T022 (mesmo `domino.js`) e T027/T028 (cliente). T030 e T031 em
  paralelo; T032 → T033 → T034.
- **US3 (Phase 5)**: depois de T032 (mesmo `domino.js`), T033 (cliente) e T025 (`match-ui.js`).
  T035, T036 e T037 em paralelo; T038, T039 depois dos seus testes; T040 depois de T039; T041 depois
  de T038; T042 depois de T038; T043 por último.
- **US4 (Phase 6)**: depois de T036 (mesmo `domino-match.test.js`) e T041 (cliente). T044 → T045 →
  T046 → T047.
- **US5 (Phase 7)**: depois de T022; T048 e T049 em paralelo; T050 → T051. Pode correr junto da
  US4 (arquivos diferentes, exceto `domino.js`, que só T050 toca nesta fase).
- **Polish (Phase 8)**: depois de todas as histórias; T055, T058 e T059 em paralelo a qualquer
  momento depois de T047; T063 depois de T060–T062; T064 é a última e fecha a feature.

### Arquivos compartilhados (um de cada vez)

- `public/core/match/turn-game.js`: T009 → T010 → T011 → T012 → T013 → T045.
- `public/core/games/domino.js`: T020 → T021 → T022 → T032 → T038 → T050.
- `public/games/domino/client.js`: T027 → T033 → T041 → T046 → T054 → T057.
- `public/games/domino/style.css`: T028 → T033 → T041 → T046 → T053 → T056 → T057.
- `public/js/match-ui.js`: T025 → T039. `public/css/app.css`: T026 → T040 → T056.
- `tests/match-multiseat.test.js`: T004 → T005 → T006. `tests/domino.test.js`: T015 → T030 → T035
  → T049. `tests/domino-match.test.js`: T019 → T036 → T044. `tests/domino-sim.test.js`: T031 →
  T042. `tests/match-ui.test.js`: T018 → T037.

### User Story Dependencies

- **US1 (P1)**: só a fundação. É o MVP.
- **US2 (P1)**: usa as regras e o cliente da US1; testável sozinha com posições preparadas.
- **US3 (P2)**: usa as regras e o cliente da US1/US2 e o seletor do `match-ui` da US1; as duplas da
  base já vêm da fundação (T010).
- **US4 (P2)**: usa a fundação (grupos, espectadores) e o cliente; com só 2 ou 3 por mesa já é
  testável depois da US1, mas a mesa de 4 sorteada depende da US3.
- **US5 (P3)**: só das regras da US1; independe das demais.

### Within Each User Story

- Testes primeiro e falhando; regras → registro → `match-ui` → cliente → estilos → validação no
  navegador.

### Parallel Opportunities

```text
Fase 1:  T001 linha de base | T002 icon.svg | T003 match-fixtures.js ("Roda", randomPlayer)
Fase 2:  T007 tables.js | T008 scoreboard.js   (em paralelo com a sequência de turn-game.js)
US1:     T015 domino.test.js | T016 domino-hidden.test.js | T017 domino-layout.test.js
         T018 match-ui.test.js | T019 domino-match.test.js
         T024 layout.js | T025 match-ui.js   (em paralelo com T020 domino.js)
US2:     T030 domino.test.js | T031 domino-sim.test.js
US3:     T035 domino.test.js | T036 domino-match.test.js | T037 match-ui.test.js
US5:     T048 catalog-meta.test.js | T049 domino.test.js   (com a US4 em andamento)
Polish:  T052 layout.mjs | T055 contratos da 003 | T058 README.md | T059 documentos da feature
```

---

## Parallel Example: User Story 1

```text
# Testes da US1 juntos (arquivos diferentes):
Task: "T015 Testes das regras em tests/domino.test.js"
Task: "T016 Testes de informação oculta em tests/domino-hidden.test.js"
Task: "T017 Testes da serpentina em tests/domino-layout.test.js"
Task: "T018 Testes do match-ui em tests/match-ui.test.js"
Task: "T019 Testes com a base em tests/domino-match.test.js"

# Implementação em paralelo:
Agente A: T020 → T021 → T022 → T023   (public/core/games/domino.js, index.js)
Agente B: T024                        (public/games/domino/layout.js)
Agente C: T025 → T026                 (public/js/match-ui.js, public/css/app.css)
Depois:   T027 → T028 → T029          (client.js, style.css, validação)
```

## Parallel Example: depois da US2

```text
Agente A (regras e cliente): T035 → T038 → T041 → T042 → T043
Agente B (match-ui):         T037 → T039 → T040
Agente C (base e mesas):     T036 → T044 → T045 (depois de T041: T046 → T047)
Agente D (catálogo):         T048 ∥ T049 → T050 → T051   (T050 espera T038 no domino.js)
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Phase 1 + Phase 2 → base multiassento testada com o jogo fictício; Jogo da Velha e Bingo
   inalterados (T014).
2. US1 → Dominó de 2 ou 3 em "uma mesa" no modo "6 rodadas", com compra, passe, batida, trancado,
   intervalo, pulado e "Jogar de novo".
3. **STOP and VALIDATE**: quickstart.md › 3, passos 1 a 5, no navegador; `npm test` verde.

### Incremental Delivery

1. US1 (2–3 jogadores, 6 rodadas) → US2 ("100 pontos") → US3 (duplas com 4) → US4 (mesas
   simultâneas e espectadores) → US5 (ficha e "Como jogar").
2. Cada história mantém verdes os testes anteriores, a regressão do Jogo da Velha e do Bingo (SC-010)
   e as garantias de layout da 005/006.
3. Polimento (layout fino, tema, movimento, contratos), release 3.x.0 como teste e validação do dono
   em 2 aparelhos reais (T064); só então a P9 marca o Dominó como concluído.

### Parallel Team Strategy

1. Todos: Setup + Foundational (um agente em `turn-game.js`; outros em `tables.js`, `scoreboard.js`
   e nos testes).
2. US1: regras, serpentina e `match-ui` em paralelo (ver "Parallel Example: User Story 1").
3. Depois da US2: regras/cliente, `match-ui`, base/mesas e catálogo em paralelo (ver "Parallel
   Example: depois da US2").
4. Polimento com quem cuida do cliente, por compartilhar `client.js` e `style.css`.

---

## Notes

- [P] = arquivos diferentes, sem dependência de tarefa incompleta; [USn] = história da spec.
- Nenhuma tarefa adiciona dependência de runtime (constituição IV) nem conteúdo de terceiros
  (constituição V); textos de regras, ícone e peças são do projeto.
- O Ludo (018) reaproveita a Phase 2 e vem depois (a 017 é a dona da extensão; ROADMAP-007-019).
- Todo commit atualiza `PENDENCIAS.md` (regra do repositório); mensagens sem dados pessoais nem links
  de sessão.
- Anotações de T001 (linha de base) e de T031/T042 (média de jogadas da simulação) entram abaixo
  durante a implementação.
