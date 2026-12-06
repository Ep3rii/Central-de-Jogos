---
description: "Lista de tarefas da feature 005 (navegação em etapas e correções de layout)"
---

# Tasks: Navegação em etapas e correções de layout

**Input**: Design documents from `/specs/005-navegacao-etapas/`

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md),
[data-model.md](./data-model.md), [contracts/central-navigation.md](./contracts/central-navigation.md),
[contracts/layout.md](./contracts/layout.md), [quickstart.md](./quickstart.md)

**Tests**: incluídos — a constituição (princípio VI) pede `node --test` para a lógica nova sem DOM
(`central-nav.js`, `rooms-discovery.js`); o SC-005/SC-006 pede verificação por captura, coberta pelo
E2E de layout (fora do `npm test`).

**Organization**: por história da spec — **US1** Início, **US2** Criar sala, **US3** Entrar na sala,
**US4** correções de layout do teste ("Jogar também", paisagem, rotação). Todas P1; a ordem abaixo é
a de dependência.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: pode rodar em paralelo (arquivos diferentes, sem dependência de tarefa incompleta)
- **[Story]**: história da spec atendida (US1–US4)

## Path Conventions

Projeto único (plan.md › Structure Decision): telas em `public/js/` e `public/css/`, CSS dos jogos em
`public/games/<id>/style.css`, testes em `tests/` (`node --test`), E2E em `tests/e2e/`.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: base de verificação e tokens de altura usados por todas as histórias.

- [X] T001 Criar o esqueleto do E2E de layout em `tests/e2e/layout.mjs` (nunca `*.test.mjs`, para o `npm test` não o pegar): resolve `playwright-core` se disponível (senão sai com mensagem explicando como obtê-lo sem gravar no `package.json`, ex.: `npm i --no-save playwright-core`), sobe `node server/index.js --port <porta>` com tempo limite e visita `/central` (central), `/host` (host) e `/` (jogador); lista de viewports (320×640, 360×740, 412×915, 800×1280, 1280×800, 640×360, 740×360, 915×412); **app simulado** injetado com `page.addInitScript` (`window.Capacitor.isNativePlatform()` verdadeiro e um `LocalServer` falso que anuncia salas fictícias, inclusive uma com nome de 40 caracteres, com `/api/room` atendido por `page.route`) para cobrir lista de salas, status da busca e `#room-name`; helpers de asserção do contracts/layout.md › Faixa de paisagem baixa (estouro horizontal, soma das barras fixas ≤ 25%, ação principal visível, cartela/tabuleiro + ação juntos, áreas roláveis sem interseção); capturas em `tests/e2e/out/` (acrescentar ao `.gitignore`)
- [X] T002 [P] Acrescentar os tokens `--topbar-h` e `--bottombar-h` em `:root` de `public/css/app.css` e trocar pelos tokens só as alturas fixas que continuam depois da reorganização (`top: calc(69px + …)` e o aviso de 100 px em `public/games/bingo/style.css`, e as do host) (contracts/layout.md › Tokens), sem mudar a aparência atual; os espaços reservados da barra antiga da central (176/180/124 px) saem junto com ela em T009–T012

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: lógica sem DOM, busca de salas reutilizável e a casca da central com roteador de etapas.

**⚠️ CRITICAL**: US1–US3 dependem desta fase; US4 só depende da Phase 1.

- [X] T003 [P] Testes em `tests/central-nav.test.js` (escrever antes): `viewFromState` (ausente/desconhecido → `inicio`; data-model.md › Etapa.view), `backAction` em todas as combinações (contracts/central-navigation.md › "Voltar"), `commitName` (vazio mantém o anterior, só espaços = vazio, até 20 caracteres contando caracteres; data-model.md › PerfilLocal.name), `canProceed`, `suggestedRoomName`/`finalRoomName` (sem repetir nomes vistos, até 40, vazio → sugestão; data-model.md › RascunhoDeSala.room), `initialGame` (data-model.md › RascunhoDeSala.game), `createTarget` (app × navegador, codificação), `searchStatusText` (0/1/N/erro, sem "(s)"; data-model.md › StatusDaBusca), `playersText`
- [X] T004 [P] Testes em `tests/rooms-discovery.test.js` (escrever antes) com plugin e `fetch` falsos e relógio injetado: sala encontrada/perdida, sondagem com tempo limite, `seq` descarta resposta velha, 3 falhas seguidas removem, atualização periódica, `stop()` para tudo, `restart()` começa do zero, `probe: false` (só nomes, sem sondar), não sondar com a página oculta (`isVisible` injetado), `knownNames()` (data-model.md › SalaPorPerto.info, SalaPorPerto.status, SalaPorPerto.seq, SalaPorPerto.fails)
- [X] T005 Implementar `public/js/central-nav.js` (sem DOM; reaproveita `uniqueRoomName` de `public/js/platform.js` e `MAX_ROOM_NAME` de `public/core/hub.js`) até T003 passar
- [X] T006 Implementar `public/js/rooms-discovery.js` (`createDiscovery({server, listen, fetch, timers, isVisible, onChange, probe})` com `start/stop/restart/rooms/knownNames`), movendo a lógica de busca e sondagem de `public/js/central.js` (consulta `/api/room` com 3 s de limite, atualização a cada 8 s; data-model.md › SalaPorPerto.name, SalaPorPerto.host, SalaPorPerto.port, SalaPorPerto.info, SalaPorPerto.status, SalaPorPerto.seq, SalaPorPerto.fails), até T004 passar; a central atual continua funcionando com o módulo
- [X] T007 Reescrever `public/js/central.js` como casca: roteador `show(view)` com `enter/leave` por visão, atributo `data-view`, `pushState`/`popstate`/carga a partir do `history.state` e seta `.screen-back`, ouvinte `backButton` com `backAction` e trava de toque duplo, `?aviso=` (contracts/central-navigation.md › URL e histórico, "Voltar"; data-model.md › Etapa.view), o `pagehide` (para a busca e remove os ouvintes do plugin) e o `pageshow` com `persisted` (recarrega; a visão volta pelo `history.state`), e a correção do `visualViewport` (maior altura reiniciada quando a largura muda, sem tirar o foco nem confirmar um nome pela metade; research.md › Decisão 10)
- [X] T008 Estilos base das etapas em `public/css/app.css`: `.screen`, `.screen-head` com `.screen-back` (≥ 44 px) e título da etapa, colunas `minmax(0, 1fr)`, sem recuo de área segura duplicado em `.central`

**Checkpoint**: `npm test` verde; a casca troca de etapa pelo histórico.

---

## Phase 3: User Story 1 - Início limpo com dois caminhos (Priority: P1) 🎯 MVP

**Goal**: início só com marca, "Olá, <nome>" (ou campo aberto na primeira vez) e os botões Criar sala / Entrar na sala.

**Independent Test**: abrir sem nome salvo e com nome salvo; conferir campo, saudação, lápis, botões inativos/ativos e o aviso `?aviso=` (quickstart.md › Manual 1, 2, 12).

- [X] T009 [US1] Visão Início em `public/js/central.js`: cabeçalho com estados sem-nome/com-nome/editando (`#my-name`, `#edit-name`; salvar só com `commitName` ao confirmar — Concluir/Enter ou perder o foco —, removendo a gravação a cada tecla de hoje — data-model.md › PerfilLocal.name), `#create-room` e `#join-room` inativos com a dica "Digite seu nome para continuar" até haver nome, abrindo Criar/Entrar com `pushState`; sem catálogo, lista de salas ou endereço no início; aviso `?aviso=` sem esconder os dois botões (FR-015); sem o contador " · N por perto"
- [X] T010 [US1] Estilos do Início em `public/css/app.css`: cabeçalho compacto, dois botões grandes no fluxo (sem barra fixa), aviso e avisos temporários sem cobrir os botões; faixa LS com marca e nome à esquerda e os botões à direita (contracts/layout.md › Faixa de paisagem baixa)

**Checkpoint**: início funcional; Criar/Entrar já abrem (ainda que vazias).

---

## Phase 4: User Story 2 - Criar sala: nome da sala e escolha do jogo (Priority: P1)

**Goal**: tela Criar com "Nome da sala" (só no app), grade de jogos com seleção única e confirmar.

**Independent Test**: criar sala de Bingo e de Jogo da Velha, com nome sugerido e editado; "voltar" do painel não reabre Criar (quickstart.md › Manual 3, 4).

- [X] T011 [US2] Visão Criar em `public/js/central-create.js` (`{el, enter, leave}`), montada pela casca: `#room-name` só no app com a sugestão e regra de edição (data-model.md › RascunhoDeSala.room, RascunhoDeSala.roomTouched), grade do catálogo com nome, faixa de jogadores e descrição, seleção única e jogo inicial (data-model.md › RascunhoDeSala.game), `#confirm-create` "Criar sala de <Jogo>" inativo sem jogo, confirmar com `finalRoomName` + `createTarget` + `location.replace`, rascunho em `replaceState`; no app, busca curta só de nomes (~3 s, modo sem sondagem do `rooms-discovery`) mais os nomes da última busca de Entrar em `sessionStorage` (`juntaai.seenRooms`; data-model.md › SalaPorPerto.name), parada no `leave` (research.md › Decisão 4)
- [X] T012 [US2] Estilos de Criar em `public/css/app.css`: a grade rola junto com a página (sem caixa de rolagem própria), ≥ 2 colunas a 360 px, barra de confirmar de um botão fixa embaixo e sempre visível (SC-004), sem a trava de 720 px da barra; faixa LS com barra de ~68 px e grade em mais colunas

**Checkpoint**: criar sala pelo fluxo novo.

---

## Phase 5: User Story 3 - Entrar na sala: salas por perto, QR e endereço (Priority: P1)

**Goal**: tela Entrar com lista de salas (busca só aqui), QR e endereço; status e dicas sem quebrar.

**Independent Test**: entrar pelas três formas com um host na rede; sem host, estado vazio legível; nome de sala de 40 caracteres a 320 px sem estouro (quickstart.md › Manual 5–8).

- [X] T013 [US3] Visão Entrar em `public/js/central-join.js` (`{el, enter, leave}`): `#salas` com `discovery.restart()` no `enter` e `stop()` no `leave`/oculto/`pagehide`, reinício em `visibilitychange`/`localnetworkgranted` só nesta visão (contracts/central-navigation.md › Busca de salas; data-model.md › SalaPorPerto.info, SalaPorPerto.status), cartões com o título do anúncio e entrada pelo endereço anunciado (data-model.md › SalaPorPerto.name, SalaPorPerto.host, SalaPorPerto.port), `.search-status` com `searchStatusText` (data-model.md › StatusDaBusca), dicas em `<details>`, `#scan-qr` e `#room-address` com o comportamento da 3.1.0, nomes vistos salvos em `sessionStorage` (`juntaai.seenRooms`); no navegador, aviso da busca do app e, num host Node, "Entrar nesta sala"
- [X] T014 [US3] Estilos de Entrar em `public/css/app.css`: `.search-status` (uma linha, erro até 2 linhas), cartões de sala com `min-width: 0` e reticências no título, cabeçalho do painel que quebra linha ou mostra só o ícone de atualizar abaixo de 360 px (contracts/layout.md › Status da busca e cartões de sala); faixa LS com a lista ao lado de QR + endereço a partir de 640 px

**Checkpoint**: fluxo completo Início → Criar / Entrar.

---

## Phase 6: User Story 4 - Correções de layout do teste em aparelho (Priority: P1)

**Goal**: "Jogar também" sem sobreposição; todas as telas e jogos reorganizados em paisagem baixa; rotação sem perda de estado.

**Independent Test**: E2E de layout nos 8 tamanhos; no emulador S10e em paisagem, percorrer todas as telas; no host com "Jogar também", rolar painel e jogada (quickstart.md › Manual 9–11).

- [X] T015 [US4] Casca da visão de jogo do host: classe `in-game` controlada por uma função única em `public/js/host.js` que envolve **toda** troca de conteúdo de `#app` (visão de jogo, lobby, sala encerrada, chave, erro, início no app) — ligada só quando o conteúdo é a visão de jogo —, abas com `aria-controls` e rolagem guardada por área; regras em `public/css/app.css` (página com altura da tela `100vh`/`100dvh`, topo/barra do jogo/abas fixos, `.host-pane` e `.host-play-pane` como únicas rolagens, lado a lado com `align-items: stretch`, `isolation: isolate` na área embutida); na faixa LS, barra do jogo e abas numa linha só (título com reticências, botões só ícone, abas "Painel"/"Minha jogada" na mesma linha), somando com o topo ≤ 90 px a 360 px de altura (contracts/layout.md › Visão de jogo do host)
- [X] T016 [US4] Bingo embutido (depois de T015; antes de T018, mesmo arquivo): `z-index: auto` na regra `.host-play-pane .claim-bar` de `public/css/app.css` e, em `public/games/bingo/style.css`, barra de status aderente com `top: 0` relativa à área (nunca 69 px), regra de avisos do Bingo sem valer para o painel embutido, `.log` sem rolagem própria dentro do painel; celebração/confete fora da área isolada
- [X] T017 [US4] Faixa LS geral em `public/css/app.css`: topo compacto (≤ 53 px, botões de 44 px), `main` com respiro menor, entrada do jogador com marca ao lado do formulário, lobby do host com QR limitado pela altura ao lado da lista, janelas com ação principal sempre visível, seletor como cartão centralizado, avisos no canto superior direito, leitor de QR com painel lateral, recuos de área segura nas laterais da barra do BINGO e das janelas (research.md › Decisão 9)
- [X] T018 [P] [US4] Bingo em LS em `public/games/bingo/style.css`: host com bola limitada pela altura e "Sortear número" visível; jogador (e painel embutido) em 2 colunas, cartela dimensionada pela altura à esquerda e bola + BINGO! à direita, células ≥ 44 px com topo de 53 px; layout essencial por classes, sem `:has()`
- [X] T019 [P] [US4] Jogo da Velha em LS em `public/games/velha/style.css`: jogador, painel embutido e host com o tabuleiro ao lado das informações, tabuleiro dimensionado pela altura, sem excluir `.is-embedded` na faixa LS; layout essencial por uma classe definida por JS (ex.: `has-board` posta por `public/js/match-ui.js`), sem `:has()`
- [X] T020 [US4] Rotação e teclado (depois de T007 e T011): garantir que nenhuma tela reconstrói visões em `resize` (central, host, jogador, `public/js/match-ui.js`, clientes dos jogos), que a barra fixa volta depois de girar com o teclado aberto e que, em LS com o teclado aberto, o campo em edição (`#my-name`, `#room-name`, `#room-address`) continua visível (FR-014; spec › Edge Cases)

**Checkpoint**: E2E de layout sem falhas.

---

## Phase 7: Polish & Cross-Cutting Concerns

- [X] T021 Completar `tests/e2e/layout.mjs` com os fluxos do quickstart.md › Automático (Início/Criar/Entrar, `?aviso=`, entrada do jogador, lobby e jogo do host com Bingo e Velha, "Jogar também" com as duas abas e lado a lado, janelas, seletor, leitor de QR), checagem de rotação (FR-014), nome de sala de 40 caracteres a 320 px (com o app simulado), catálogo simulado com 12 jogos a 360×740 (≥ 2 colunas, grade ≤ 3 alturas de tela, `#confirm-create` visível — SC-004), histórico (`pushState` → `replace` ao criar; volta do jogador para Entrar; volta pelo cache do navegador recarrega e restaura a visão) e tela do jogador aberta direto por `/?name=…` inalterada
- [X] T022 Rodar o E2E de layout e corrigir os defeitos encontrados (em qualquer arquivo de tela/CSS); guardar as capturas do SC-005
- [X] T023 [P] Atualizar `README.md` (fluxo Início → Criar / Entrar, nome da sala só no app) e a seção de contrato de plugin se a faixa LS pedir algo dos jogos novos em `specs/001-central-jogos-bingo/contracts/game-plugin.md`
- [X] T024 `npm test`, `npx cap sync android`, `android/gradlew.bat assembleDebug` e E2E no emulador (S10e 1080×2280 densidade 480 e Tab 1600×2560 densidade 320, retrato e paisagem): fluxo novo, "voltar" do Android em cada etapa (Criar/Entrar → Início → minimizar), busca de salas, "Jogar também", jogos em paisagem; medir SC-001/SC-002 (toques)
- [X] T025 Revisão independente (código + E2E) e correção dos achados; versão 3.2.0 em `package.json`, `package-lock.json`, `public/core/api.js` e `android/app/build.gradle` (`versionName "3.2.0"`, `versionCode 13`); atualizar `PENDENCIAS.md` e publicar o APK como **teste** com a CI verde
- [X] T026 Validar o quickstart.md › Manual em **pelo menos 2 aparelhos reais** (SC-007) e registrar em `PENDENCIAS.md`; só então tirar a P17 das pendências (até lá, o release continua como teste)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: sem dependências. T001 e T002 em paralelo.
- **Foundational (Phase 2)**: depois da Phase 1 (T008 usa os tokens). T003/T004 em paralelo; T005
  depois de T003; T006 depois de T004; T007 depois de T005 e T006.
- **US1 (Phase 3)**: depois da Phase 2.
- **US2 (Phase 4)** e **US3 (Phase 5)**: depois da US1 (abertas pelos botões do Início); podem andar
  em paralelo entre si (arquivos de visão diferentes; os estilos em `app.css` devem ser feitos por um
  responsável por vez).
- **US4 (Phase 6)**: depende da Phase 1; T020 depende também de T007 e T011. T015 antes de T016;
  T016 antes de T018 (mesmo arquivo); T017 antes de T018/T019; T018 e T019 em paralelo. Tarefas em
  `public/css/app.css` (T008, T010, T012, T014, T015, T016, T017) são feitas **uma de cada vez**, mesmo
  entre histórias diferentes.
- **Polish (Phase 7)**: depois de todas as histórias. T026 é a última e fecha a feature.

### User Story Dependencies

- US1 → US2, US3. US4 independente, exceto T020 (depende de T007 e T011) e os estilos LS das telas
  da central (já incluídos em T010, T012 e T014).

### Within Each User Story

- Testes da lógica (Phase 2) antes da implementação; visão (JS) antes dos estilos da visão.

### Parallel Opportunities

```text
T001 tests/e2e/layout.mjs        | T002 tokens (app.css, bingo/style.css)
T003 tests/central-nav.test.js   | T004 tests/rooms-discovery.test.js
T011 central-create.js           | T013 central-join.js
T018 bingo LS                    | T019 velha LS
```

## Parallel Example: Foundational + US4

```text
Agente A (dono do app.css): T003 → T005 → T006 (com T004) → T007 → T008 → US1 → US2/US3 → T015 → T016 → T017
Agente B (CSS dos jogos):   T018 ∥ T019 (depois de T017) → T020 (depois de T007 e T011)
```

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Phase 1 + Phase 2 → casca e lógica testadas.
2. US1 → início limpo (Criar/Entrar podem reaproveitar provisoriamente o conteúdo atual).
3. Validar o início no navegador e no emulador.

### Incremental Delivery

1. US1 → US2 → US3: fluxo completo da central.
2. US4 em paralelo: correções de layout.
3. Polish: E2E, emulador, revisão, release de teste e validação em 2 aparelhos reais (SC-007).

## Notes

- Nenhuma mudança de comportamento no núcleo (`public/core/`), no protocolo, no servidor Node ou no
  Android — só a troca de versão (`api.js`, `build.gradle`, `package.json`).
- Commits atualizam `PENDENCIAS.md` (hook); E2E fica fora do `npm test`.
- Seguir a identidade: `picker.js` para seletores, `confirmDialog` para confirmações, `icons.js`.
