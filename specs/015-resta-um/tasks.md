---
description: "Lista de tarefas da feature 015 (Resta Um + base de quebra-cabeças)"
---

# Tasks: Resta Um

**Input**: Design documents from `/specs/015-resta-um/`

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md),
[data-model.md](./data-model.md), [contracts/puzzle-rules.md](./contracts/puzzle-rules.md),
[contracts/puzzle-protocol.md](./contracts/puzzle-protocol.md),
[contracts/resta-um-ui.md](./contracts/resta-um-ui.md), [quickstart.md](./quickstart.md)

**Tests**: incluídos e obrigatórios — a constituição (princípio VI) e os SC-002, SC-003, SC-006 e
SC-008 exigem testes automatizados das regras, da classificação, da reconexão e do placar; o SC-001
exige teste de carga; o SC-005 e o SC-007 exigem as checagens do E2E de layout. Em cada fase, os
testes são escritos **antes** da implementação e devem falhar até ela ficar pronta.

**Organization**: uma fase por história da [spec](./spec.md), em ordem de prioridade: **US1**
(resolver o tabuleiro, P1, MVP), **US2** (corrida, P1), **US3** (livre, P2), **US4** (placar e
"Como jogar", P3). A reconexão e a retenção na sala (FR-019, plano › fase 6) ficam na US2, que é
onde elas mudam o resultado (tempo sem pausa, "não concluiu"); o caso do modo livre é coberto no
mesmo teste.

**Dependências de outras specs**: base de partidas da 003 (3.1.0: `ctx.now`, `ctx.session`,
`ctx.setTimeout`, `onPlayerStatus`, `holdsPlayer`) e metadados da 006 (3.2.2: `playersLabel`,
`shortDescription`, `color`, `mascot(cls, pose)`, `haptic`) — já entregues. Specs 007 (tema) e 008
(animações): **não bloqueiam**; as tarefas usam só tokens de cor e, se a 008 já existir, os
movimentos nomeados dela (research › Decisões 10 e 11). Esta feature é a **dona** da base de
quebra-cabeças (`public/core/match/puzzle-game.js`, `public/core/match/race.js`,
`public/js/puzzle-ui.js`); a spec 016 (Sudoku) vem depois, depende dela e só acrescenta campos
opcionais (research › Decisão 1; `specs/ROADMAP-007-019.md`).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: pode rodar em paralelo (arquivos diferentes, sem dependência de tarefa incompleta)
- **[Story]**: história da spec atendida (US1, US2, US3, US4)

## Path Conventions

Projeto único (plan.md › Structure Decision): núcleo em `public/core/`, telas em `public/js/` e
`public/games/<id>/`, testes em `tests/` (`node --test`), E2E de layout em `tests/e2e/layout.mjs`.
`server/` e `LocalServerPlugin.java` não mudam.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: pastas, arte e folha de estilo do jogo; nada de lógica ainda.

- [ ] T001 Criar a pasta `public/games/resta-um/` e conferir que `public/core/match/puzzle-game.js` e `public/core/match/race.js` ainda não existem (esta feature os cria; se existirem por entrega fora da ordem, a Fase 2 confere contra os contratos desta pasta, que continuam valendo, e completa o que faltar) (plan.md › Source Code; research.md › Decisão 1)
- [ ] T002 [P] Criar a arte própria em `public/games/resta-um/icon.svg`: quadrada, cruz de peças com uma peça destacada no centro, `currentColor`/tokens onde a arte permitir, sem marcas de terceiros (contracts/resta-um-ui.md › Catálogo; constituição, princípio V)
- [ ] T003 [P] Criar `public/games/resta-um/style.css` com o cabeçalho de seção e só variáveis de tema (`--card`, `--card-2`, `--text`, `--line`, `--accent`, `--highlight`, `--ok`, `--danger`, ou os tokens da 007 se ela já existir), sem nenhuma cor literal (FR-027; research.md › Decisão 10)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: classificação pura da corrida e o núcleo da base de quebra-cabeças (um tabuleiro por
jogador guardado no host, jogada, desfazer, encerrar, visão por destinatário), testados com um
quebra-cabeça fictício. Sem isso nenhuma história funciona.

**⚠️ CRITICAL**: nenhuma história começa antes desta fase.

- [ ] T004 [P] Testes da classificação em `tests/race.test.js` (função pura, sem hub): faixa 1 por `timeMs`, faixa 2 por `pegs` e depois `timeMs`, faixa 3 por `pegs` e depois `lastChangeMs`; faixa 1 sempre acima da 2 e a 2 acima da 3; empate exato divide a posição (1, 1, 3); quem ainda joga entra na faixa 3 ao vivo; chave fornecida por um `rankKey` fictício; lista vazia e um jogador só (data-model.md › Posição.place, Posição.tier, Posição.state, Posição.pegs, Posição.timeMs; Resultado.lastChangeMs; FR-013; SC-003)
- [ ] T005 Implementar `rankRace(entries, rankKey)` em `public/core/match/race.js`: função pura, sem acesso a `ctx`, que decide a faixa por `completed`/`perfect`, ordena pela chave lexicográfica de `rankKey({...result, tier})` e aplica ranking de competição (data-model.md › Posição.place, Posição.tier, Posição.state; research.md › Decisão 6) — depende de T004
- [ ] T006 [P] Testes do núcleo da base em `tests/puzzle-game.test.js` com um quebra-cabeça fictício mínimo (2–3 jogadas até `perfect`, uma jogada que leva a `stuck`) e `new Hub({ now })`: `createPuzzleGame(rules, meta)` devolve `{meta, create}` compatível com game-plugin.md; `move`/`undo`/`finish` validados no host, erro `400` com a mensagem do módulo e tabuleiro intacto; `applyMove` nunca recebe o estado do host para mutar (cópia preservada); `perfect` encerra sozinho; `move`/`undo`/`finish` em `done` recusados com "Este tabuleiro já foi encerrado."; `stuck` → `undo` volta a `playing`; resultado congelado depois de `done`; visão: o jogador recebe só o próprio `me.board`, nunca o de outro; o host não recebe tabuleiros; `lateJoin` ausente equivale a `'spectate'` (contracts/puzzle-rules.md › Regras obrigatórias; contracts/puzzle-protocol.md › Visão; FR-003; FR-015)
- [ ] T007 Implementar o núcleo de `createPuzzleGame(rules, meta)` em `public/core/match/puzzle-game.js`: sessão com `boards` (Map por id público), abertura de tabuleiro com `rules.init(options, ctx.random)`, ações de jogador `move {from, to}`, `undo` e `finish` passando por `rules.applyMove`/`rules.undo`/`rules.status`, encerramento automático em `perfect`, `Resultado` montado com `rules.summary` + tempos do host (`ctx.now`) e `completed` decidido por `rules.status` no instante do encerramento (`stuck`/`perfect` → `true`; `playing` → `false` na corrida, `true` no livre), eventos `jumped`/`undone` só para o dono e `boardDone` para o dono e o host, visão por destinatário com `serverNow`, `howTo` e `me.board` via `rules.viewFor` (`canUndo`, `pegs`, `moves`, `openedAt`, `result`) (data-model.md › SessãoDeQuebraCabeça.gameId, SessãoDeQuebraCabeça.boards; Tabuleiro.playerId, Tabuleiro.state, Tabuleiro.status, Tabuleiro.openedAt, Tabuleiro.lastChangeAt, Tabuleiro.result; Resultado.pegs, Resultado.perfect, Resultado.timeMs, Resultado.moves, Resultado.completed, Resultado.lastChangeMs, Resultado.rating; contracts/puzzle-protocol.md › Ações do jogador, Eventos) — depende de T006
- [ ] T008 [P] Documentar a base de quebra-cabeças em `specs/001-central-jogos-bingo/contracts/game-plugin.md`: `createPuzzleGame(rules, meta)` produz um plugin comum, usa só ganchos opcionais já existentes (`ctx.now`, `ctx.session`, `ctx.setTimeout`, `onPlayerStatus`, `holdsPlayer`) e remete a `specs/015-resta-um/contracts/puzzle-rules.md`; nenhum gancho novo (plan.md › Constitution Check, princípio III)

**Checkpoint**: `npm test` verde (testes novos e antigos); Bingo e Jogo da Velha intactos.

---

## Phase 3: User Story 1 — Resolver o Resta Um no próprio celular (Priority: P1) 🎯 MVP

**Goal**: o tabuleiro em cruz completo para um jogador: pulos validados pelo host, contador de
peças, desfazer ilimitado, "Sem movimentos" com Desfazer/Encerrar, encerramento com confirmação,
vitória perfeita automática e resultado com frase de avaliação; jogável no modo livre mínimo.

**Independent Test**: host + 1 jogador, Resta Um no modo livre: pulos válidos e inválidos, contador,
Desfazer até o início, "Sem movimentos", Encerrar e resultado; repetir a sequência fixa e ver a
vitória perfeita (spec › US1; quickstart › Manual 1–3).

### Tests for User Story 1 ⚠️

> Escrever antes da implementação e confirmar que falham.

- [ ] T009 [P] [US1] Criar `tests/resta-um-fixtures.js` (não é teste) exportando a sequência fixa de 31 pulos `{from, to}` que leva do tabuleiro inicial a uma peça no centro, obtida uma vez à mão ou por script descartável **fora do repositório**; comentário explicando a origem e que o próprio teste a valida (research.md › Decisão 12; SC-002)
- [ ] T010 [P] [US1] Testes das regras em `tests/resta-um.test.js`: `init` com 49 posições, 33 válidas, 32 peças e o centro `24` vazio; pulos legais nos 4 sentidos; recusas com as mensagens exatas do contrato (fora de 0–48/fora da cruz, `from` sem peça, diagonal, distância ≠ 2, `over` vazia, destino ocupado); `applyMove` e `undo` sem mutar o estado recebido; `legalMoves` coerente com `applyMove` e com `jumpsFrom`; `undo` até o início e "Não há jogada para desfazer."; `status` `stuck` com várias peças e com 1 peça fora do centro; a sequência de `tests/resta-um-fixtures.js` termina em `perfect` com `summary.moves = 31`; as 5 frases de `rating` por faixa de peças; `rankKey` das 3 faixas; `howTo` nos dois modos (5 tópicos, texto próprio) (data-model.md › EstadoResta.cells, EstadoResta.moves; Resultado.rating; contracts/puzzle-rules.md › Resta Um; SC-002) — depende de T009
- [ ] T011 [P] [US1] Testes do modo livre mínimo em `tests/puzzle-free.test.js` com o Resta Um real: jogo iniciado com `mode: 'free'` dá tabuleiro na hora a cada jogador da sala, inclusive quem está desconectado no início (encontra o tabuleiro ao reconectar, sem `onPlayerJoin`), sem contagem nem `race`; quem entra depois (`onPlayerJoin`) recebe tabuleiro na hora; jogador do livre sem tabuleiro ganha um na primeira visão ou ação; `finish` em `playing` no livre dá `completed: true`; partida solo inteira (pulo, desfazer, `stuck`, `finish`) com resultado `completed: true` e tempo medido por `ctx.now` simulado (data-model.md › SessãoDeQuebraCabeça.mode, SessãoDeQuebraCabeça.race; Tabuleiro.openedAt; FR-017)
- [ ] T012 [P] [US1] Testes do toque em dois passos em `tests/resta-um-client.test.js` (função pura exportada pelo cliente, sem DOM, com o mesmo esqueleto de `tests/match-ui.test.js` para importar no Node): tocar peça com pulo seleciona e devolve os destinos de `jumpsFrom`; tocar peça sem pulo devolve o aviso "Essa peça não tem pulo" sem seleção; tocar destino marcado devolve `move {from, to}`; tocar outra peça troca a seleção; tocar a mesma peça ou casa vazia não marcada cancela/não faz nada; nenhum toque único gera jogada (FR-009; FR-025)
- [ ] T013 [P] [US1] Acrescentar ao `tests/e2e/layout.mjs` as checagens do Resta Um em retrato (jogador, host com "Jogar também"): tabuleiro 7×7 inteiro sem rolagem horizontal em 320×640, 360×740 e 412×915; casas tocáveis cobrindo a célula inteira, sem espaço morto entre elas; Desfazer, Encerrar e Novo desafio ≥ 44 px; as 16 posições fora da cruz não tocáveis; capturas `tests/e2e/out/015-*.png` (FR-025; SC-005; quickstart.md › Automático)

### Implementation for User Story 1

- [ ] T014 [US1] Regras do Resta Um em `public/core/games/resta-um.js` seguindo contracts/puzzle-rules.md: `init`, `applyMove` (validação na ordem do data-model, `over = (from + to) / 2`), `undo`, `status`, `legalMoves`, função pura exportada `jumpsFrom(cells, from)`, `summary` com as frases de avaliação, `rankKey` por faixa, `viewFor`, `howTo(options)`; mensagens de `GameError` exatamente as do contrato (data-model.md › EstadoResta.cells, EstadoResta.moves; Resultado.pegs, Resultado.perfect, Resultado.moves, Resultado.rating) — depende de T010
- [ ] T015 [US1] Em `public/core/games/resta-um.js`, `meta` da Decisão 16 (`id: 'resta-um'`, `name: 'Resta Um'`, ícone de reserva, `playersLabel`, `shortDescription` ≤ 90 caracteres terminando em frase completa, `color: 'orange'` (tabela de cores do catálogo em `specs/ROADMAP-007-019.md`), `minPlayers: 1`, `options` `mode` (`'race'`/`'free'`) e `limit` com valores **texto** `'3'`, `'5'`, `'10'`, `'0'` e padrões `'race'` e `'5'`, porque o formulário do host envia texto e `normalizeOptions` compara com `===`) e `create = createPuzzleGame(rules, meta)`; registrar em `public/core/games/index.js` (data-model.md › SessãoDeQuebraCabeça.mode, SessãoDeQuebraCabeça.limitMin; contracts/puzzle-protocol.md › Opções no início; FR-031; research.md › Decisão 16) — `tests/catalog-meta.test.js` existente deve passar
- [ ] T016 [US1] Modo livre mínimo em `public/core/match/puzzle-game.js`: leitura das opções `mode`/`limit` no `create(ctx, options)` (`limit` convertido com `Number`), abertura de tabuleiro para cada jogador da sala (conectado ou não) no início do modo livre e em `onPlayerJoin`, criação sob demanda para jogador do livre sem tabuleiro na primeira visão ou ação, `me.role: 'free'` na visão (data-model.md › SessãoDeQuebraCabeça.mode, SessãoDeQuebraCabeça.limitMin, SessãoDeQuebraCabeça.free; Tabuleiro.openedAt — instante de abertura no livre; contracts/puzzle-protocol.md › Retenção e conexão, `onPlayerJoin`) — depende de T007 e T011
- [ ] T017 [US1] Interface comum `createPuzzleUI(root, api, { createBoard, texts })` em `public/js/puzzle-ui.js`, parte do jogador: barra de status (peças restantes e meu tempo), espaço do tabuleiro, área de resultado (peças, tempo `m:ss`, frase `rating`), `toast` com a mensagem do host em erro, mascote `mascot(cls, 'comemorando')` no perfeito, sobreposições em `document.body` (contracts/resta-um-ui.md › puzzle-ui.js; FR-004; FR-008; FR-030)
- [ ] T018 [US1] Cliente do Resta Um em `public/games/resta-um/client.js`: `mount(root, api)` sobre o `puzzle-ui`; grade 7×7 de `<button>` só nas 33 casas válidas com `aria-label` ("Linha 3, coluna 4: peça" / "vazia" / "destino possível"); função pura exportada de toque em dois passos usando `jumpsFrom` (coberta por T012); envio de `move` com espera da resposta antes de outra jogada; contador "N peças"; Desfazer (desativado sem jogadas); Encerrar com `confirmDialog('Encerrar o tabuleiro?', 'O resultado vale como está.', { confirmLabel: 'Encerrar' })` e, na corrida com pulo possível, o mesmo botão como "Desistir" com a confirmação do contrato ("não concluiu"); faixa "Sem movimentos" com Desfazer e Encerrar em destaque; vibração `api.vibrate(15)` no evento `jumped`, sem erro sem suporte (contracts/resta-um-ui.md › Tabuleiro, Vibração; FR-005 a FR-007; FR-009; FR-025; FR-029) — depende de T014, T017
- [ ] T019 [US1] Estilos do tabuleiro em `public/games/resta-um/style.css`: grade com `aspect-ratio: 1` e largura `min(100%, altura disponível)` usando `--topbar-h`, `--bottombar-h` e `var(--ingame-chrome-h, 90px)`; botão cobrindo a célula inteira; peça = disco cheio, casa vazia = anel, selecionada = contorno grosso, destino = ponto central + borda tracejada; só tokens; classes postas pelo cliente, sem `:has()` no essencial; funciona em `.host-pane` e `.host-play-pane` (contracts/resta-um-ui.md › Cores e forma, Layout; FR-025; FR-027)
- [ ] T020 [US1] Estilos comuns `.puzzle-*` (barra de status, resultado, faixa "Sem movimentos") em `public/css/app.css`, só com tokens existentes (`--card`, `--line`, `--text`, `--muted`, `--accent`, `--highlight`, `--ok`, `--danger`, `--tint-*`) (plan.md › Source Code)

**Checkpoint**: `npm test` verde com T010–T012; `node tests/e2e/layout.mjs` com T013 verde; quickstart
› Manual 1–3 funcionando no navegador. **MVP entregável** (Resta Um jogável no modo livre).

---

## Phase 4: User Story 2 — Corrida: todos começam juntos e o host mostra o ranking ao vivo (Priority: P1)

**Goal**: corrida com contagem de 3 s, relógio só do host, tempo-limite, ranking ao vivo na tela do
host e dos espectadores, fim por todos/tempo/host, classificação final igual para todos, chegada no
meio como espectador, saída com aviso, host jogando também, e reconexão com o tempo sem pausa.

**Independent Test**: host + 3 jogadores, corrida de 3 min: um perfeito, um encerra com 3 peças, um
deixa o tempo acabar; conferir ranking ao vivo no host e a classificação final (spec › US2;
quickstart › Manual 4–6, 8, 10).

### Tests for User Story 2 ⚠️

- [ ] T021 [P] [US2] Testes da corrida em `tests/puzzle-race.test.js` com relógio simulado (`new Hub({ now })`): jogo iniciado em `race` começa em `countdown` com `countdownEndsAt = now + 3000`; `move` na contagem recusado com "Espere a contagem terminar."; em `racing`, todos com o mesmo tabuleiro inicial e `startedAt = countdownEndsAt`; `timeMs` medido pelo host; fim por todos concluírem (`endedBy 'all'`), por `endsAt` (`'time'`) e por `endRace` (`'host'`); ao terminar, tabuleiros não `done` viram "não concluiu" (`completed: false`); classificação do FR-013 igual em todas as visões no `finished`; participante recebe `race.ranking` vazio durante a corrida e nunca o tabuleiro de outro; espectador e host recebem o ranking ao vivo; quem chega no meio é espectador e recebe "Você não está nesta corrida; espere a próxima." ao agir; saída de participante → `departed` + evento `left`, fora do ranking, e corrida termina se era o último jogando; host com "Jogar também" participa; `startRace` recusado em andamento e sem jogador conectado; `endGame` no meio descarta a corrida sem resultado e nenhum timer dispara depois; `undo` depois do fim → "O resultado já foi registrado."; `finish` em `playing` na corrida = desistir (`completed: false`, faixa 3, abaixo de um concluído com mais peças); tabuleiro em `stuck` no fim do tempo conta como concluído; `endRace` na contagem cancela sem resultado e sem placar (`race: null`, nenhum `timeMs` negativo); iniciar o jogo em `race` sem ninguém conectado lança "Nenhum jogador conectado para a corrida." e o jogo não começa; `startRace {limit}` aceita `3`/`'3'` e recusa valor fora da lista com "Tempo-limite inválido."; prazos aplicados ao avançar o relógio simulado e fazer qualquer ação ou visão (sem esperar tempo real), e o disparo sem ação conferido com `t.mock.timers` do `node:test` (data-model.md › Corrida.id, Corrida.phase, Corrida.participants, Corrida.names, Corrida.countdownEndsAt, Corrida.startedAt, Corrida.endsAt, Corrida.endedBy, Corrida.ranking; SessãoDeQuebraCabeça.departed; FR-011 a FR-016; FR-020; FR-021; FR-023; SC-003)
- [ ] T022 [P] [US2] Testes de reconexão em `tests/puzzle-reconnect.test.js` com relógio simulado (`new Hub({ now })` + `t.mock.timers` quando o fim da corrida precisa disparar sem ação) e os valores reais de `REMOVE_AFTER`: queda e volta em até 5 min com o mesmo tabuleiro; tempo da corrida sem pausa; `state: 'offline'` no ranking e volta a `playing`; quem não volta até o fim fica "não concluiu" (faixa 3); `holdsPlayer(id)` verdadeiro só para participante em `countdown`/`racing`, e `hub.sweepStale` não o remove; no livre, `holdsPlayer` falso, remoção normal e tabuleiro novo ao voltar depois de removido (data-model.md › Posição.state; Corrida.participants; contracts/puzzle-protocol.md › Retenção e conexão; FR-019; SC-006)
- [ ] T023 [P] [US2] Teste de carga em `tests/puzzle-load.test.js`: corrida com 8 jogadores simulados fazendo pulos; montagem das visões do host e dos 8 jogadores a cada jogada em < 1 s (SC-001; research.md › Decisão 15)
- [ ] T024 [P] [US2] Testes das funções puras do relógio e do ranking em `tests/puzzle-ui.test.js` (mesmo esqueleto de `tests/match-ui.test.js`): deslocamento `serverNow − Date.now()`; tempo corrido e tempo que falta a partir de `startedAt`/`endsAt` com deslocamento; formato `m:ss` (0:00, 9:59, 10:00, sem negativos); rótulo com texto + ícone de cada `state` ("jogando", "concluiu", "perfeito", "sem conexão", "não concluiu") (data-model.md › Posição.state; contracts/resta-um-ui.md › puzzle-ui.js)

### Implementation for User Story 2

- [ ] T025 [US2] Corrida em `public/core/match/puzzle-game.js`: início em `race` (ou `startRace {limit?}`) com participantes = conectados no instante, nomes guardados, `countdownEndsAt = now + 3000`, liberação e tempo-limite agendados com `ctx.setTimeout` e também conferidos com `ctx.now()` no início de toda ação e visão; `create` em `race` sem ninguém conectado lança `GameError`; recusas de `startRace` ("Já há uma corrida em andamento.", "Nenhum jogador conectado para a corrida.", "Tempo-limite inválido."); jogadas na contagem recusadas; fim por todos `done`, por tempo e por `endRace` (ação de host), encerrando os tabuleiros restantes (`stuck` → concluído, `playing` → "não concluiu"); `endRace` na contagem cancela a corrida (`race: null`) sem resultado; `ranking` por `rankRace` ao vivo e final; eventos `countdown`, `raceStarted`, `raceFinished {winners}`; `dispose()`/`endGame` cancela timers e descarta a corrida sem resultado (data-model.md › Corrida.id, Corrida.phase, Corrida.participants, Corrida.names, Corrida.countdownEndsAt, Corrida.startedAt, Corrida.endsAt, Corrida.endedBy, Corrida.ranking; SessãoDeQuebraCabeça.race, SessãoDeQuebraCabeça.limitMin; Tabuleiro.openedAt — `race.startedAt` na corrida; contracts/puzzle-protocol.md › Ações do host, Eventos; research.md › Decisões 5 e 6) — depende de T005, T021
- [ ] T026 [US2] Entrada, saída e retenção em `public/core/match/puzzle-game.js`: `onPlayerJoin` durante a corrida → espectador (`me.role: 'spectator'`, `rules.lateJoin` padrão `'spectate'`); ações de espectador recusadas; `onPlayerLeave` tira da corrida, grava o nome em `departed`, emite `left` só para o host, descarta o tabuleiro e termina a corrida se era o último jogando; `holdsPlayer(id)` e `onPlayerStatus(player)` conforme o contrato (corrida e livre) (data-model.md › SessãoDeQuebraCabeça.departed; Corrida.participants; Posição.state; contracts/puzzle-protocol.md › Retenção e conexão; research.md › Decisões 7 e 8; FR-016; FR-019; FR-020) — depende de T025, T022
- [ ] T027 [US2] Visão da corrida em `public/core/match/puzzle-game.js`: bloco `race` com `countdownEndsAt`, `startedAt`, `endsAt`, `endedBy`, `ranking` (vazio para participante durante `countdown`/`racing`, completo para host e espectador, igual para todos em `finished`) e `departed` só na visão do host; `me.role: 'racer'` (contracts/puzzle-protocol.md › Visão, Regras de visibilidade; FR-014; FR-015) — depende de T025
- [ ] T028 [US2] Interface da corrida em `public/js/puzzle-ui.js` (funções puras exportadas cobertas por T024): contagem "3, 2, 1" em sobreposição; relógio local ancorado no host, atualizado no máximo a cada 250 ms e parado em segundo plano; tempo que falta; ranking ao vivo (host e espectador) com posição, nome, peças, tempo e situação em texto + ícone; avisos "X saiu da sala" no host; classificação final para todos com a minha linha destacada; espectador com "Acompanhando a corrida" e `mascot(cls, 'esperando')`; `mascot(cls, 'comemorando')` para quem ficou em 1º (inclusive empate); controles do host "Nova corrida" (tempo-limite com `pickerField`) e "Encerrar corrida" com `confirmDialog`, todos ≥ 44 px (contracts/resta-um-ui.md › puzzle-ui.js; FR-014; FR-015; FR-030) — depende de T027
- [ ] T029 [US2] Estilos de contagem, relógio, ranking e classificação final (`.puzzle-*`) em `public/css/app.css`, só tokens; linha destacada sem depender só de cor — depende de T020

**Checkpoint**: testes T021–T024 verdes; quickstart › Manual 4–6, 8 e 10 funcionando no navegador
com host + 2 jogadores.

---

## Phase 5: User Story 3 — Livre: cada um no seu ritmo, o host acompanha (Priority: P2)

**Goal**: "Novo desafio" a qualquer hora, painel de progresso do host sem classificação, "perfeito ×N"
e troca de modo pelo host com confirmação e descarte.

**Independent Test**: host + 2 jogadores no livre; um termina e começa um novo desafio enquanto o
outro joga; o host vê o progresso de cada um sem posições (spec › US3; quickstart › Manual 7).

### Tests for User Story 3 ⚠️

- [ ] T030 [US3] Acrescentar a `tests/puzzle-free.test.js`: `newBoard` troca o tabuleiro por um inicial na hora (o anterior, se não `done`, descartado sem contar); `newBoard` na corrida recusado com "Na corrida, o tabuleiro é um só. Use Desfazer."; `free` só na visão do host, sem `place` nem ordem de classificação, com `pegs`, `finished`, `perfect` e `connected`; perfeito no livre incrementa "perfeito ×N" e só o dono recebe `boardDone` como comemoração; `setMode` para `free` recusado em `countdown`/`racing` com "Encerre a corrida antes de trocar de modo."; `setMode` para `free` depois de uma corrida dá tabuleiro inicial a todo jogador da sala; `setMode` para `race` descarta os tabuleiros do livre e inicia a contagem; o livre não cria nem altera `ctx.session.races` (data-model.md › ProgressoLivre.finished, ProgressoLivre.perfect; SessãoDeQuebraCabeça.free, SessãoDeQuebraCabeça.mode — transições de modo; FR-010; FR-017; FR-018) — depende de T011 (mesmo arquivo)

### Implementation for User Story 3

- [ ] T031 [US3] Em `public/core/match/puzzle-game.js`: ação de jogador `newBoard`; progresso por jogador (`finished`, `perfect`) atualizado ao encerrar no livre; bloco `free` na visão do host; ação de host `setMode {mode, limit?}` com as transições do data-model (para `free`: tabuleiro inicial para todo jogador da sala; para `race`: descarta tabuleiros e chama o mesmo início de `startRace`) (data-model.md › ProgressoLivre.finished, ProgressoLivre.perfect; SessãoDeQuebraCabeça.free, SessãoDeQuebraCabeça.mode, SessãoDeQuebraCabeça.limitMin; contracts/puzzle-protocol.md › Ações do host, Ações do jogador) — depende de T030, T025
- [ ] T032 [US3] Em `public/js/puzzle-ui.js`: painel de progresso do host (peças atuais, terminados, "perfeito ×N", conexão; sem posições nem destaque de 1º); meus terminados e "perfeito ×N" no jogador; controle de modo (Corrida/Livre) do host com `confirmDialog('Trocar para corrida?', 'Os tabuleiros em andamento serão descartados.', { confirmLabel: 'Trocar', danger: true })` quando há tabuleiros em andamento (contracts/resta-um-ui.md › puzzle-ui.js; FR-010; FR-018) — depende de T031, T028
- [ ] T033 [US3] Em `public/games/resta-um/client.js`: botão "Novo desafio" (≥ 44 px) depois de encerrar no livre, enviando `newBoard` (contracts/resta-um-ui.md › Tabuleiro; FR-017) — depende de T031, T018

**Checkpoint**: T030 verde; quickstart › Manual 7 (parte do livre e troca de modo) no navegador.

---

## Phase 6: User Story 4 — Placar da sessão e "Como jogar" (Priority: P3)

**Goal**: placar de corridas mantido enquanto a sala existir (entre `endGame` e `startGame`) e a tela
"Como jogar" para todos.

**Independent Test**: duas corridas com 3 jogadores, voltar ao lobby, iniciar o Resta Um de novo e
ver o placar mantido; abrir "Como jogar" no celular e no host (spec › US4; quickstart › Manual 7).

### Tests for User Story 4 ⚠️

- [ ] T034 [P] [US4] Testes do placar em `tests/puzzle-scoreboard.test.js`: funções puras de `race.js` (registrar uma corrida e montar a visão) e integração com o hub: `played` +1 para cada participante presente no fim (incluindo "não concluiu"); `wins` +1 para todos que dividem o 1º lugar; `best`/`bestPerfect` pelo menor número de peças (com o mesmo número, perfeito substitui não perfeito); `perfect` +1 por perfeito em corrida; gravado uma vez só por corrida; corrida descartada por `endGame`, quem saiu no meio e o modo livre não gravam; placar sobrevive a `endGame` + `startGame` na mesma sala; outra sala começa vazia; ordem da visão por `wins`, `perfect`, `best` e chegada, com zeros para quem está na sala sem corridas (data-model.md › PlacarDeCorridas.rows, PlacarDeCorridas.order; Corrida.counted; FR-022)

### Implementation for User Story 4

- [ ] T035 [US4] Placar em `public/core/match/race.js`: `recordRace(session, race)` (só com resultado, protegido por `counted`) e `scoreboardView(session, players)`, guardados em `ctx.session.races` (data-model.md › PlacarDeCorridas.rows, PlacarDeCorridas.order; Corrida.counted; research.md › Decisão 9) — depende de T034, T005
- [ ] T036 [US4] Em `public/core/match/puzzle-game.js`: gravar o placar ao virar `finished` e incluir `scoreboard` na visão de todos (data-model.md › Corrida.counted; contracts/puzzle-protocol.md › Visão) — depende de T035, T025
- [ ] T037 [US4] Em `public/js/puzzle-ui.js`: botão "Placar" (modal com corridas, vitórias, melhor resultado e perfeitos) e botão "Como jogar" (modal a partir de `view.howTo`) para jogador, espectador e host, ≥ 44 px (contracts/resta-um-ui.md › puzzle-ui.js; FR-022; FR-024; US4 › cenário 4) — depende de T036, T032

**Checkpoint**: T034 verde; placar e "Como jogar" conferidos no navegador.

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: paisagem baixa, tema, animações, E2E completo, documentação, build, revisão, release de
teste e aprovação do dono.

- [ ] T038 [P] Paisagem baixa em `public/games/resta-um/style.css`: `@media (orientation: landscape) and (max-height: 500px)` com o tabuleiro à esquerda limitado pela altura visível e a coluna com contador, tempo, Desfazer e Encerrar à direita, sem rolar (contracts/resta-um-ui.md › Layout; FR-026)
- [ ] T039 Tema: se a spec 007 já existir, trocar os papéis de cor de `public/games/resta-um/style.css` e dos `.puzzle-*` em `public/css/app.css` pelos tokens dela (superfície, cor de peça, linha, ação, destaque, sucesso); senão, conferir que só há tokens atuais e nenhuma cor literal (FR-027; research.md › Decisão 10) — depois de T038
- [ ] T040 Animações em `public/games/resta-um/style.css`, `public/games/resta-um/client.js` e `public/js/puzzle-ui.js`: com a 008, usar os movimentos nomeados "selecionar", "deslocar peça", "capturar", "recusar", "contar tempo" e "comemorar" dentro dos limites dela; sem a 008, `@keyframes` próprios só em `transform`/`opacity` dentro de `@media (prefers-reduced-motion: no-preference)` (seleção ≈ 120 ms, pulo e saída ≈ 200 ms, tremido ≈ 200 ms); disparo pelos eventos `jumped`/`undone`/`countdown`/`raceFinished`; nunca bloqueiam toques, terminam no estado da visão atual e não repetem o passado ao reconectar (contracts/resta-um-ui.md › Movimento; FR-028; research.md › Decisão 11) — depois de T039
- [ ] T041 Completar `tests/e2e/layout.mjs` para o Resta Um: paisagem baixa 740×360 e 568×320 com tabuleiro, contador, Desfazer e Encerrar visíveis sem rolar; espectador e host (ranking, progresso, controles ≥ 44 px); `prefers-reduced-motion: reduce` sem animação em curso; contraste de peça e anel ≥ 3:1 com o fundo do tabuleiro em cada tema disponível; capturas `tests/e2e/out/015-*.png`; manter todas as garantias de layout da 005 e da 006 (SC-005; SC-007) — depois de T040
- [ ] T042 Rodar `node tests/e2e/layout.mjs` e `npm test`; corrigir os defeitos encontrados (em qualquer arquivo da feature)
- [ ] T043 [P] Atualizar `README.md` (seção de jogos: Resta Um, modos corrida e livre, placar de corridas) e, se algo mudou na implementação, os contratos em `specs/015-resta-um/contracts/` e `specs/015-resta-um/checklists/requirements.md`
- [ ] T044 `npm test`, `npx cap sync android`, `android/gradlew.bat assembleDebug` (assinado com a chave fixa) e emulador em retrato e paisagem, com e sem "reduzir movimento": percorrer o [quickstart.md](./quickstart.md) › Manual 1–10 com capturas (host no app, jogador pelo navegador, host com "Jogar também")
- [ ] T045 Revisão independente (código + E2E) e correção dos achados; conferir que nenhuma cor literal, `:has()` essencial, dado pessoal ou caminho de máquina entrou nos arquivos da feature
- [ ] T046 Versão 3.x.0 (definida no release, maior que a instalada antes): `package.json`, `package-lock.json`, `VERSION` em `public/core/api.js` e `versionCode`/`versionName` em `android/app/build.gradle` (`versionCode` maior que o anterior); `PENDENCIAS.md` (P9: Resta Um implementado, aguardando aparelho real; linha em "Histórico"); commit sem dados privados (hooks `pre-commit` e `commit-msg`); CI verde, incluindo a conferência do certificado da chave fixa; release `v3.x.0-teste` como pré-lançamento
- [ ] T047 Dono do produto: instalar a 3.x.0 **por cima** da versão anterior e validar o quickstart.md › Manual em **2 aparelhos reais** (uma corrida e uma rodada no livre, com desfazer, sem movimentos, desistir, reconexão e o ranking na tela do host); cronometrar uma pessoa que nunca jogou até o primeiro pulo (< 30 s só com a tela e o "Como jogar", SC-004); aprovar o jogo (SC-009) e registrar o resultado em `PENDENCIAS.md`; só então marcar o Resta Um como concluído na P9

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: sem dependências; T002 e T003 em paralelo depois de T001.
- **Foundational (Phase 2)**: depois do Setup; **bloqueia** todas as histórias. T004, T006 e T008 em
  paralelo; T005 depois de T004; T007 depois de T006.
- **US1 (Phase 3)**: depois da Fase 2. Testes T009, T011, T012 e T013 em paralelo; T010 depois de
  T009. T014 → T015 (mesmo arquivo); T016 depois de T007 e T011; T017 → T018 → T019; T020 pode
  andar em paralelo com T018/T019 (outro arquivo).
- **US2 (Phase 4)**: depois da US1 (usa o cliente, o `puzzle-ui` e o Resta Um registrado). Testes
  T021–T024 em paralelo. T025 → T026 → T027 (mesmo `puzzle-game.js`); T028 depois de T027; T029
  depois de T020.
- **US3 (Phase 5)**: depois da US2 (troca para corrida usa o início de corrida). T030 depois de T011
  (mesmo arquivo); T031 → T032; T033 depois de T031.
- **US4 (Phase 6)**: depois da US2 (o placar nasce do fim da corrida); pode andar em paralelo com a
  US3 até T037, que depende de T032 (mesmo `puzzle-ui.js`).
- **Polish (Phase 7)**: depois das histórias desejadas. T038 → T039 → T040 (mesmo `style.css`);
  T041 → T042; T043 em paralelo; T044 → T045 → T046; **T047 é a última** e fecha a feature.

### Arquivos compartilhados (um de cada vez)

- `public/core/match/puzzle-game.js`: T007 → T016 → T025 → T026 → T027 → T031 → T036.
- `public/js/puzzle-ui.js`: T017 → T028 → T032 → T037 → T040.
- `public/css/app.css`: T020 → T029 → T039.
- `public/games/resta-um/style.css`: T003 → T019 → T038 → T039 → T040.
- `public/core/match/race.js`: T005 → T035.
- `tests/puzzle-free.test.js`: T011 → T030.

### User Story Dependencies

- **US1**: base de tudo (MVP); depende só da fundação.
- **US2**: usa o tabuleiro da US1; testável sozinha (uma corrida completa).
- **US3**: usa a US1 e o início de corrida da US2 (troca de modo); o livre em si é testável sem a US2.
- **US4**: usa o fim de corrida da US2; independente da US3 no núcleo.

### Within Each User Story

- Testes escritos antes e falhando → regras/núcleo (`resta-um.js`, `race.js`, `puzzle-game.js`) →
  interface (`puzzle-ui.js`, `client.js`) → estilos; checkpoint ao fim de cada fase.

---

## Parallel Example: Fundação e User Story 1

```text
# Fase 2 (arquivos diferentes):
T004 tests/race.test.js            → T005 public/core/match/race.js
T006 tests/puzzle-game.test.js     → T007 public/core/match/puzzle-game.js
T008 specs/001-central-jogos-bingo/contracts/game-plugin.md

# Testes da US1 juntos:
T009 tests/resta-um-fixtures.js    → T010 tests/resta-um.test.js
T011 tests/puzzle-free.test.js
T012 tests/resta-um-client.test.js
T013 tests/e2e/layout.mjs

# Implementação da US1 em dois agentes:
Agente A (núcleo): T014 → T015 → T016
Agente B (tela):   T017 → T018 → T019   ∥   T020 (app.css)
```

## Parallel Example: User Story 2

```text
# Testes juntos:
T021 tests/puzzle-race.test.js
T022 tests/puzzle-reconnect.test.js
T023 tests/puzzle-load.test.js
T024 tests/puzzle-ui.test.js

# Depois:
Agente A (núcleo): T025 → T026 → T027
Agente B (tela):   T029 (app.css)  →  T028 (quando T027 terminar)
```

## Parallel Example: US3 e US4

```text
Agente A: T030 → T031 → T032 → T033
Agente B: T034 → T035 → T036   (T037 espera T032)
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Fase 1 (Setup) → Fase 2 (classificação pura e núcleo da base com quebra-cabeça fictício).
2. Fase 3 (US1): regras do Resta Um com a sequência fixa de 31 pulos, registro no catálogo, livre
   mínimo, `puzzle-ui` do jogador, cliente e estilos em retrato.
3. **Parar e validar**: `npm test`, E2E de retrato e quickstart › Manual 1–3 no navegador. O Resta
   Um já é jogável sozinho no modo livre.

### Incremental Delivery

1. Setup + Foundational → base de quebra-cabeças pronta (Bingo e Jogo da Velha intactos).
2. + US1 → Resta Um jogável (MVP).
3. + US2 → corrida com ranking ao vivo e reconexão (o objetivo de grupo).
4. + US3 → livre completo e troca de modo.
5. + US4 → placar de corridas e "Como jogar".
6. Polish → paisagem baixa, tema, animações, E2E completo, build, revisão, release `-teste` e
   aprovação em 2 aparelhos reais (SC-009).

### Reaproveitamento

O Sudoku (spec 016) usa `public/core/match/puzzle-game.js`, `public/core/match/race.js` e
`public/js/puzzle-ui.js` sem mudar o comportamento descrito aqui; diferenças dele entram como campos
opcionais do contrato `contracts/puzzle-rules.md` (research › Decisão 1).

---

## Notes

- [P] = arquivos diferentes, sem dependência de tarefa incompleta.
- Commit ao fim de cada fase, com `PENDENCIAS.md` atualizado (hook `pre-commit`) e `npm test` verde.
- Nada de dados pessoais, links de sessão ou caminhos de máquina em commits e arquivos (hook
  `commit-msg`; repositório público).
- Textos, frases de avaliação, "Como jogar" e arte são do projeto (constituição, princípio V).
- A sequência fixa de 31 pulos é gerada fora do repositório; nenhum solucionador entra no código.
