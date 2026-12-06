---
description: "Lista de tarefas da feature 007 (tema claro e escuro)"
---

# Tasks: Tema claro e escuro

**Input**: Design documents from `/specs/007-tema-claro-escuro/`

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md),
[data-model.md](./data-model.md), [contracts/theme-tokens.md](./contracts/theme-tokens.md),
[contracts/appearance-ui.md](./contracts/appearance-ui.md),
[contracts/native-theme.md](./contracts/native-theme.md), [quickstart.md](./quickstart.md)

**Tests**: incluídos e escritos **antes** da implementação — a constituição (princípio VI) pede
`node --test` para a lógica nova sem DOM (`parsePreference`, `resolveTheme`, `preferenceFromUrl`,
leitura/escrita tolerante, paridade do `theme-boot.js`), para a varredura de cores e o contraste dos
tokens e para os recursos Android; SC-001 a SC-007 são medidos pela suíte `tema` do E2E
(`tests/e2e/layout.mjs`, fora do `npm test`). Regras de jogo, protocolo e host Node não mudam
(FR-025): os testes existentes continuam passando sem alteração, exceto `tests/api.test.js`
(`playerUrl`) e `tests/app-version.test.js` (versão).

**Organization**: por história da spec — **US1** Escolher claro/escuro/automático (P1), **US2** Três
cores da marca (P1), **US3** Jogos e telas legíveis (P1), **US4** Barras, abertura e navegador (P2),
**US5** Base para os próximos jogos (P3).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: pode rodar em paralelo (arquivos diferentes, sem dependência de tarefa incompleta)
- **[Story]**: história da spec atendida (US1–US5)

## Path Conventions

Projeto único: telas em `public/*.html`, `public/js/` e `public/css/app.css`; clientes dos jogos em
`public/games/<id>/`; app Android em `android/app/`; testes em `tests/` (`node --test`); E2E em
`tests/e2e/layout.mjs` (capturas em `tests/e2e/out/`). `public/core/` e `server/` não mudam (exceto `VERSION` em `public/core/api.js`, na T043).

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: suíte de medição do tema e utilitários de teste usados por todas as histórias.

- [X] T001 Esqueleto da suíte `tema` em `tests/e2e/layout.mjs` (sem mudar as suítes existentes): registrar `tema` em `SUITES`/`suites` (aceita `--only tema`, roda nas viewports 320×640, 360×740 e 740×360); utilitários `withTheme(context, pref)` (grava `juntaai.theme` por `addInitScript` antes da página) e `withSystem(page, 'light'|'dark')` (`emulateMedia({ colorScheme })`); `contrastOf(el)` (cor do texto × primeiro fundo opaco dos ancestrais, luminância relativa WCAG 2.x; 4,5:1, ou 3:1 para texto ≥ 24 px ou ≥ 18,66 px em negrito); `boxesOf(page, selectors)` para comparar caixas entre temas; captura `007-<tela>-<tema>-<vp>.png`. Rodar contra a 3.2.2 e anotar as falhas esperadas (linha de base: só escuro, sem `data-theme`).
- [X] T002 [P] Utilitários de teste em `tests/theme-fixtures.js` (novo, no estilo de `tests/match-fixtures.js`): `fakeStorage({ throws, initial })`, `fakeMatchMedia(dark | null, { legacy })` (com `addEventListener`/`addListener` e disparo manual de `change`), `fakeDocument()` (raiz com `dataset`, `style`, `setAttribute` e um `meta[name="theme-color"]`), `fakeLocation(search)` e `runBoot(ctx)` que executa `public/js/theme-boot.js` num contexto `node:vm` com esses objetos e devolve os efeitos gravados.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: lógica de preferência testada, script de início, e a lista central de tokens com os dois
temas — a base de todas as histórias.

**⚠️ CRITICAL**: nenhuma história começa antes desta fase.

- [X] T003 [P] Testes das funções puras em `tests/theme.test.js` (novo, escrever antes): `THEME_KEY === 'juntaai.theme'` e `parsePreference` conforme [data-model.md](./data-model.md) › PreferenciaDeAparencia.preference (válidos; vazio, `null`, lixo, caixa diferente e valor de versão futura → `auto`); `resolveTheme` na tabela completa de data-model.md › TemaEfetivo (inclui `systemDark = null` → `light`), com `systemDark` conforme data-model.md › SistemaEscuro.systemDark; `preferenceFromUrl` conforme data-model.md › PreferenciaDeAparencia.origem da leitura (`?theme=dark`/`light` aceitos; `?theme=auto`, inválido, repetido ou ausente → `null`); `readPreference` (ordem `localStorage` › `sessionStorage` › `auto`; armazenamento que lança é pulado; nunca lança) e `writePreference` conforme data-model.md › PreferenciaDeAparencia.escrita (grava no primeiro que aceitar; `false` sem nenhum; nunca lança). Usar `tests/theme-fixtures.js` (T002).
- [X] T004 Testes de estado da página e de paridade em `tests/theme.test.js` (depois de T003, mesmo arquivo): `initTheme(win)` adota `window.__juntaaiTheme` sem recalcular; `setPreference` grava, aplica e é idempotente (mesmo tema → nenhum `juntaai:themechange`); ouvintes de data-model.md › TemaEfetivo › Transições (em `auto`, `change` do `matchMedia` e `juntaai:systemtheme` reaplicam; em `light`/`dark`, não trocam o tema); cada aplicação efetiva dispara `juntaai:themechange` com `{ theme, preference }` e chama `JuntaAiTheme.postMessage(theme)` quando existe, também uma vez em `initTheme` (data-model.md › MensagemDeBarras.quando e MensagemDeBarras.corpo); **paridade**: `runBoot` (T002) para toda a matriz preferência salva × `?theme=` × `__juntaaiSystemDark` (true/false/ausente/não booleano) × `matchMedia` (escuro/claro/ausente) × armazenamento (ok/lança/ausente) produz `data-theme`, `data-theme-pref`, `style.colorScheme`, `style.backgroundColor`, `meta[name="theme-color"]` e `window.__juntaaiTheme` iguais aos de `resolveTheme`/`THEME_BG`; com erro forçado (ex.: `document` que lança) aplica `light`/`auto` sem lançar; `?theme=` válido grava `juntaai.theme` (data-model.md › PreferenciaDeAparencia.escopo: na origem da página).
- [X] T005 [P] Testes dos tokens em `tests/theme-tokens.test.js` (novo, escrever antes), conforme [contracts/theme-tokens.md](./contracts/theme-tokens.md): (a) o trecho `tema:início…tema:fim` de `public/css/app.css` existe uma vez; os blocos `:root, :root[data-theme="dark"]` e `:root[data-theme="light"]` têm exatamente o mesmo conjunto de nomes (data-model.md › TokenDeCor.nome) e cada um declara `color-scheme`; (b) todo par da tabela "Pares de contraste verificados" atinge o mínimo nos dois temas (data-model.md › TokenDeCor.par; valores com `rgba` ficam fora, como no contrato); (c) os valores de cor dos blocos pertencem ao conjunto permitido de data-model.md › TokenDeCor.escuro e TokenDeCor.claro (paleta da 004, tons listados no contrato, menta, vermelho/coral e neutros — lista fixa no teste, igual à do contrato); (d) varredura de cores literais (`#rgb`, `#rrggbb`, `#rrggbbaa`, `rgb(a)(`, `hsl(a)(` — inclusive montados em template string —, `color-mix(` com cor literal dentro, `white`/`black` como valor; `transparent`, `currentColor`, `inherit` e `color-mix(` só com `var()` permitidos; `white-space` não é cor) e de `var(--x, <literal>)` em `public/css/app.css` fora do trecho, `public/games/*/style.css`, `public/games/*/client.js`, `public/js/*.js` (exceto `vendor/`), `public/*.html` e `public/core/games/*.js`, com as exceções de data-model.md › ExcecaoDeCor; (e) `THEME_BG` de `public/js/theme.js` e as cores de `public/js/theme-boot.js` iguais ao `--bg` de cada tema. A varredura (d) começa com uma lista `PENDING_MIGRATION` (trechos de `app.css` fora do bloco, `public/games/bingo/style.css`, `public/games/velha/style.css`, `public/games/bingo/client.js`, `public/js/ui.js`) que só pode diminuir; esvaziada em T028.
- [X] T006 Implementar `public/js/theme.js` (depois de T003 e T004) conforme [contracts/appearance-ui.md](./contracts/appearance-ui.md) › `public/js/theme.js`: `THEME_KEY`, `PREFERENCES`, `THEME_BG` (data-model.md › ExcecaoDeCor: única cópia JS dos valores de `--bg`); puras `parsePreference` (data-model.md › PreferenciaDeAparencia.preference), `resolveTheme` (data-model.md › TemaEfetivo, `systemDark` de data-model.md › SistemaEscuro.systemDark), `preferenceFromUrl` (data-model.md › PreferenciaDeAparencia.origem da leitura), `readPreference`/`writePreference` (data-model.md › PreferenciaDeAparencia.escrita); estado da página `initTheme(win)`, `getPreference`, `getTheme`, `setPreference` (grava, aplica `data-theme`, `data-theme-pref`, `colorScheme` e `theme-color`, limpa o `backgroundColor` inline do boot) e `onThemeChange` (devolve o cancelamento); ouvintes `matchMedia` (`addEventListener('change')` com reserva `addListener`) e `juntaai:systemtheme` (`detail.dark`); evento `juntaai:themechange`; `JuntaAiTheme.postMessage(theme)` quando existir (data-model.md › MensagemDeBarras.canal e MensagemDeBarras.corpo). Nada de rede, nenhum `transition` (research.md › Decisão 12).
- [X] T007 Implementar `public/js/theme-boot.js` (depois de T006; script clássico, sem `export`, tudo em `try`) conforme contracts/appearance-ui.md › `public/js/theme-boot.js`: preferência na ordem de data-model.md › PreferenciaDeAparencia.origem da leitura (aceita `?theme=` só com valor `light|dark` e grava em `juntaai.theme`, data-model.md › PreferenciaDeAparencia.escrita), sistema conforme data-model.md › SistemaEscuro.systemDark (`window.__juntaaiSystemDark` booleano › `matchMedia` › `false`), tema por data-model.md › TemaEfetivo, efeitos da tabela do contrato e `window.__juntaaiTheme = { preference, theme }`; em erro, `light`/`auto`; `?theme=` aceito em qualquer página (data-model.md › PreferenciaDeAparencia.origem da leitura). Se a 008 já tiver criado `public/js/prefs-boot.js`, não mexer nele: os dois coexistem (contracts/appearance-ui.md). T004 tem de passar.
- [X] T008 Lista central de tokens em `public/css/app.css` (depois de T005): reorganizar o `:root` atual entre `/* tema:início */` e `/* tema:fim */` em (1) `:root` com as constantes de marca `--navy`, `--orange`, `--sun`, `--cream`, os invariantes `--qr-bg`, `--qr-ink`, `--scanner-bg` e os tokens sem cor; (2) `:root, :root[data-theme="dark"]` com `color-scheme: dark` e todos os tokens de papel nos valores escuros; (3) `:root[data-theme="light"]` com `color-scheme: light` e os mesmos nomes nos valores claros — valores exatamente os de contracts/theme-tokens.md (superfícies e texto, ações e estados, blocos por jogo, tabuleiros/peças/lados, Bingo/cartela/celebração), conforme data-model.md › TokenDeCor.nome, TokenDeCor.escuro, TokenDeCor.claro e TokenDeCor.papel. Tokens antigos que mudam de nome ganham o novo nome em todas as regras de `app.css` no mesmo passo; `--navy-2` sai (usos → `--card`/`--board`; nos jogos, T024/T026). `--confetti-1..5` e `--avatar-*` entram nos blocos de tema na ordem do contrato; se a 008 já tiver declarado `--confetti-1..4` no `:root`, movê-los para os blocos (mesmos nomes) e manter os `--motion-*` dela como referências `var()`. Sem mudança visual no escuro além dos tokens novos. T005 (a, b, c, e) tem de passar.

**Checkpoint**: `npm test` verde (com `PENDING_MIGRATION` ainda preenchida); abrir `index.html` com `document.documentElement.dataset.theme = 'light'` no console já mostra o fundo creme.

---

## Phase 3: User Story 1 - Escolher entre claro, escuro ou automático (Priority: P1) 🎯 MVP

**Goal**: Aparência (Automático/Claro/Escuro) no Início, no painel do host e na tela do jogador;
escolha aplicada na hora, guardada no aparelho e sem nenhum quadro no tema errado.

**Independent Test**: com o sistema claro, abrir pela primeira vez (claro); escolher Escuro, fechar,
reabrir (escuro desde o 1º quadro); voltar para Automático e mudar o modo do sistema com o app aberto
(spec › US1).

### Tests for User Story 1 (escrever antes) ⚠️

- [X] T009 [P] [US1] Verificações de US1 na suíte `tema` de `tests/e2e/layout.mjs` (quickstart.md › Automático › 1º quadro e Troca ao vivo): 1º quadro — `addInitScript` guarda `data-theme` e o fundo calculado no primeiro `requestAnimationFrame` e eles batem com o tema final em central, host e jogador, com `juntaai.theme` = `dark` e sistema claro e o inverso, e sem preferência seguindo `colorScheme` emulado (SC-001); `#appearance` visível no Início, na `.topbar` do host e na do jogador, nome acessível "Aparência", alvo ≥ 44 px, e `.home-actions` continua com só 2 botões; Início → `#appearance` → opção Escuro = 2 toques, `data-theme` muda em ≤ 1 s, nome digitado em `#my-name` mantido e marcador em `window` mantido (sem recarregar) (SC-002); no jogador, trocar o tema não cria novo `EventSource`; `div.theme-options[role="radiogroup"]` com 3 `role="radio"`, a atual com `aria-checked="true"`, setas ↑/↓ movem; em Automático, mudar `colorScheme` troca `data-theme` em ≤ 1 s, em Claro/Escuro manual não troca; `localStorage` que lança (via `addInitScript`) não gera erro na página; abrir `/?app=1&theme=dark` aplica escuro, grava `juntaai.theme` naquela origem e a URL fica sem `theme`, `app` e `name`.
- [X] T010 [P] [US1] Casos de `playerUrl` em `tests/api.test.js` (escrever antes): `theme: 'dark'` e `'light'` acrescentam `theme=…` junto de `app` e `name`; `theme: 'auto'`, ausente ou inválido não acrescentam nada; os casos atuais continuam iguais.

### Implementation for User Story 1

- [X] T011 [US1] Script de início nas três páginas (depois de T007): em `public/index.html`, `public/host.html` e `public/play.html`, `<meta name="theme-color" content="#141b2d">` (manter/ajustar) seguido de `<script src="/js/theme-boot.js"></script>` **antes** do `<link>` de `css/app.css` (e antes do `prefs-boot.js` da 008, se existir), exatamente como em contracts/appearance-ui.md; nenhuma outra cor literal nos HTML (o `content` inicial do `theme-color` é a exceção de data-model.md › ExcecaoDeCor para `public/*.html`, e o teste de T005 confere que é igual ao `--bg` escuro).
- [X] T012 [P] [US1] Ícone `theme` em `public/js/icons.js` (meio sol, meia lua; traço 2 px, `currentColor`), desenhado no projeto.
- [X] T013 [US1] Criar `public/js/appearance.js` (depois de T006 e T012; se a 008 já o tiver criado, **estender** o existente, sem segundo botão nem segunda janela) conforme contracts/appearance-ui.md › Controle "Aparência": `appearanceButton()` → `button.icon-btn#appearance` (ícone `theme`, `aria-label`/`title` "Aparência", `aria-haspopup="dialog"`); `registerAppearanceSection({ id, order, render })` conforme data-model.md › SecaoDeAparencia.id, SecaoDeAparencia.order e SecaoDeAparencia.render, com a seção `tema` (ordem 10) registrada aqui; `openAppearance()` usando `modal('Aparência', …)` de `public/js/ui.js` (Esc, voltar do Android, toque fora); `div.theme-options[role="radiogroup"][aria-label="Tema"]` com `button.theme-option[role="radio"][data-pref]` Automático ("Segue o aparelho · agora: claro|escuro", atualizado por `onThemeChange` e pelos ouvintes do sistema), Claro e Escuro; marcada com `aria-checked="true"` + ícone `check`; toque chama `setPreference(pref)` (data-model.md › PreferenciaDeAparencia.escrita) e a janela fica aberta; setas ↑/↓; `div.appearance-extra` monta, em ordem, as outras seções registradas (a `movimento` da 008, se existir). Cancelar a inscrição em `onThemeChange` ao fechar.
- [X] T014 [US1] `playerUrl(base, { name, app, theme })` em `public/js/address.js` (depois de T010): acrescenta `theme` só com `light|dark` (data-model.md › PreferenciaDeAparencia.origem da leitura); `public/js/central-join.js` passa `theme: getPreference()` nas duas chamadas (entrar numa sala da lista/endereço e `#join-this-room`).
- [X] T015 [US1] `public/js/central.js` (depois de T013): `initTheme()` no início; botão `appearanceButton()` (se a 008 já o tiver posto, só conferir o lugar) no `.central-hero`, na linha do `.net-badge`, alinhado à direita, fora de `.home-actions`.
- [X] T016 [P] [US1] `public/js/host.js` (depois de T013): `initTheme()` no início; `appearanceButton()` na `.topbar` antes de `#voice`.
- [X] T017 [P] [US1] `public/js/player.js` (depois de T013): `initTheme()` no início; `appearanceButton()` na `.topbar` antes de `#leave` (visível no lobby e durante o jogo); remover `theme` da barra de endereço junto com `app` e `name` (`history.replaceState`), sem recarregar.
- [X] T018 [US1] Estilos da Aparência em `public/css/app.css` (depois de T008 e T015–T017): `#appearance` com alvo de 48 px; linha selo + botão no `.central-hero` sem estouro em 320 px e na paisagem baixa; `.theme-options`/`.theme-option` (largura total, altura ≥ 48 px, opção marcada com borda `--highlight-text` + fundo `--highlight-soft` + ícone, três pistas); nomes na `.topbar` do host e do jogador encurtam com reticências antes de empurrar os botões, inclusive na barra compacta de `body.in-game` em paisagem baixa; só tokens (nenhuma cor literal nova). Garantias da 005 mantidas (barras fixas ≤ 25% da altura).

**Checkpoint**: US1 testável sozinha (T009 passa; `node tests/e2e/layout.mjs --only tema` verde nas verificações de US1).

---

## Phase 4: User Story 2 - As três cores da marca aparecem nos dois temas (Priority: P1)

**Goal**: amarelo-sol visível no selo, no halo do mascote e nos destaques de estado; laranja e amarelo
só como preenchimento com texto marinho ou nos tons de texto derivados.

**Independent Test**: capturas do Início, Criar sala, Entrar, lobby do host e lobby do jogador nos
dois temas, com as três cores sem rolar e contraste de todo texto (spec › US2).

### Tests for User Story 2 (escrever antes) ⚠️

- [X] T019 [P] [US2] Verificações de US2 na suíte `tema` de `tests/e2e/layout.mjs` (quickstart.md › Três cores e Contraste): nas 5 telas da SC-003, nos dois temas e nas 3 viewports, sem rolar, ao menos um elemento visível com cor calculada (fundo, imagem de fundo, borda ou texto, inclusive `::after`) igual a `#141B2D`, `#FF6A3D` e `#FFC24A`, sem contar o conteúdo das `img` de marca; faixa da marca presente em `.topbar`/`.screen-head`/`.central-hero` com a mesma caixa nos dois temas (FR-010); `.net-badge` com fundo `--highlight`; mascote do Início, do radar e das esperas dentro de `.mascot-halo`; contraste de todo texto visível nessas telas (`contrastOf`, T001); `.app-game[data-color="cream"]` no claro com borda visível (≥ 3:1 contra `--bg`); jogo selecionado com `aria-pressed="true"`, anel e selo; `button.primary` com texto `--accent-ink` e, inativo, `--disabled-*` com contraste ≥ 4,5:1.

### Implementation for User Story 2

- [X] T020 [US2] Halo do mascote (depois de T008): `mascot(cls, pose, { halo })` em `public/js/icons.js` envolve a arte em `span.mascot-halo` (sem mudar a arte nem as poses da 006) e passa a ser chamado com halo em `public/js/central.js` (`.central-hero`), `public/js/central-join.js` (`.radar` e ajuda), `public/js/host.js`, `public/js/host-player.js` e `public/js/player.js` (`.wait-card` e esperas) e `public/js/match-ui.js` (`.match-win-mascot` em `.match-turn.won`).
- [X] T021 [US2] Cores da marca em `public/css/app.css` (depois de T018 e T020 — um responsável por vez no `app.css`), conforme contracts/appearance-ui.md › Superfícies e contracts/theme-tokens.md › Regras 1–3: faixa da marca (`::after` de 4 px, laranja + sol) em `.topbar`, `.screen-head` e `.central-hero` (FR-010; `--topbar-h` ajustado se preciso, barras ≤ 25%); `.net-badge` com fundo `--highlight` e texto `--highlight-ink`; `.mascot-halo` com disco `--halo-fill` e anel `--halo-ring` (mesmo tamanho de caixa nos dois temas); `.app-game[data-color]` com `--tint-*`/`--tint-*-soft` e borda `--tint-edge`, selecionado com anel `--highlight-text`, selo e fundo `--highlight-soft`; `button.primary` em `--accent`/`--accent-ink` e `:disabled` em `--disabled-bg`/`--disabled-ink`; `.match-table.my-turn .match-turn` e `.match-turn.won` com `--highlight`/`--highlight-ink` + ícone; todo laranja ou amarelo usado como texto, link ou ícone passa a `--accent-text`/`--highlight-text`; anel de foco em `--focus` (data-model.md › TokenDeCor.papel define cada uso).

**Checkpoint**: US1 + US2 juntas; T019 verde nos dois temas.

---

## Phase 5: User Story 3 - Jogos e telas de sala legíveis nos dois temas (Priority: P1)

**Goal**: painel do host, jogador, Bingo, Jogo da Velha com as telas de partida da 003, leitor de QR e
avisos legíveis nos dois temas; zero cores fixas fora dos tokens.

**Independent Test**: uma rodada de Bingo e uma partida de Jogo da Velha (com espectador e contra o
computador) em cada tema, conferindo cartela, bolas, tabuleiro, X e O, "sua vez", vitória, placar e
avisos (spec › US3).

### Tests for User Story 3 (escrever antes) ⚠️

- [X] T022 [P] [US3] Verificações de US3 na suíte `tema` de `tests/e2e/layout.mjs` (quickstart.md › Contraste, Mesmo layout e QR): contraste de todo texto visível nos dois temas em painel do host (lobby, convite, várias mesas, fila do "quem ganha fica", placar da sessão), jogador, Bingo (cartela com marcados, última bola, BINGO!), Jogo da Velha (vez, vitória, espectador, revanche, contra o computador), leitor de QR simulado e avisos (conexão perdida, sala encerrada, removido); X e O com cores diferentes e ≥ 3:1 contra a casa; marcado do Bingo com sinal além da cor e `.board-cell.last` com anel; caixas dos elementos principais iguais entre os temas (≤ 0,5 px) e sem estouro horizontal nas 3 viewports (SC-006); `img.qr` desenhado num `canvas` na página e decodificado com `/js/vendor/jsqr.mjs` nos dois temas, com fundo branco (SC-007, parte automática).

### Implementation for User Story 3

- [X] T023 [US3] Migrar os literais restantes de `public/css/app.css` (depois de T021) para os tokens de contracts/theme-tokens.md: avisos (`.toast`, conexão perdida, sala encerrada, removido) com `--ok-bg`/`--danger-bg`/`--card` e `--text`; `--ok-text`/`--danger-text` em textos de estado; modais e `--overlay`; `--shadow`; `.topbar` translúcida com `--topbar-bg`; cartão de convite com `--paper*`; `.qr-scanner` com `--scanner-bg` e textos `--text` sobre `--topbar-bg`; `img.qr` com `--qr-bg` e margem clara fixa; telas de partida da 003 (mesas, fila, placar, espectador, computador) só com tokens; remover os fallbacks `var(--x, literal)`. Retirar os trechos de `app.css` de `PENDING_MIGRATION` em `tests/theme-tokens.test.js`.
- [X] T024 [P] [US3] `public/games/bingo/style.css` (depois de T008): bolas `.l-B` … `.l-O` com `--ball-b` … `--ball-o`, brilho do gradiente com `--ball-shine`, face `--ball-face`, letra e número `--ball-ink`, borda `--ball-edge`; cartela com `--paper`, `--paper-cell`, `--paper-line`, `--paper-ink`; marcado com `--mark-bg`/`--mark-ink`/`--mark-edge` + sinal (FR-013); `.board-cell.last` com anel `--highlight-text`; regras de confete `.c0` … `.c4` com `--confetti-1` … `--confetti-5`; nenhum literal, nenhum fallback (data-model.md › TokenDeCor.papel). Retirar o arquivo de `PENDING_MIGRATION`.
- [X] T025 [P] [US3] `public/games/bingo/client.js` (depois de T024): confete usa as classes `.c0` … `.c4` em vez da lista de cores literais (research.md › Decisão 13); comportamento e quantidade iguais. Se a 008 já tiver substituído o confete pela celebração dela, só conferir que não sobrou literal. Retirar o arquivo de `PENDING_MIGRATION`.
- [X] T026 [P] [US3] `public/games/velha/style.css` (depois de T008): tabuleiro `--board`, casas `--board-cell`, linhas `--board-line`, X `--piece-a`, O `--piece-b`, linha vencedora `--board-win` + borda `--highlight-text`; sem `color-mix` e sem fallbacks; formas de X e O mantidas (FR-014). Retirar o arquivo de `PENDING_MIGRATION`.
- [X] T027 [US3] `avatar()` em `public/js/ui.js`: trocar o `style.background = hsl(…)` pelo mesmo hash em classes `.av0` … `.av5` (`hash % 6`) com `--avatar-1..6` e inicial `--avatar-ink` (contracts/theme-tokens.md; regras `.avatar.av*` em `public/css/app.css` depois de T023). Revisar os demais `public/js/*.js` apontados pela varredura de T005 (hoje nenhum outro) e conferir que `public/core/games/*.js` continua sem cores (hoje não tem; `public/core/` não muda). Retirar `public/js/ui.js` de `PENDING_MIGRATION`. Sem mudança de regra de jogo (FR-025).
- [X] T028 [US3] Modo estrito (depois de T023–T027): esvaziar e remover `PENDING_MIGRATION` em `tests/theme-tokens.test.js`, deixando só as exceções de data-model.md › ExcecaoDeCor (lista igual à de contracts/theme-tokens.md › Exceções registradas); `npm test` verde.

**Checkpoint**: US1–US3 juntas; T022 verde; `tests/theme-tokens.test.js` estrito (SC-005).

---

## Phase 6: User Story 4 - Barras do sistema, splash e navegador acompanham o tema (Priority: P2)

**Goal**: abertura e janela seguem o modo do sistema; ícones das barras seguem o tema em uso (inclusive
na sala de outro aparelho); `color-scheme` e `theme-color` no navegador.

**Independent Test**: no app, alternar Claro e Escuro e observar as barras; abrir com o sistema claro e
ver a abertura; abrir a tela do jogador no navegador nos dois temas (spec › US4).

### Tests for User Story 4 (escrever antes) ⚠️

- [X] T029 [P] [US4] Testes estáticos em `tests/theme-android.test.js` (novo, escrever antes), conforme [contracts/native-theme.md](./contracts/native-theme.md) e quickstart.md › Automático: `android/app/src/main/res/values/colors.xml` com `juntaai_background` `#F4F1EA` e `values-night/colors.xml` com `#141B2D`; `ic_launcher_background.xml` só com `ic_launcher_background` marinho; `styles.xml` com `windowBackground`, `windowSplashScreenBackground` e `android:background` da abertura em `@color/juntaai_background`, sem `@drawable/splash` e sem `windowLightStatusBar`/`statusBarColor`/`navigationBarColor` fixos; `capacitor.config.json` › `plugins.SystemBars.style === 'DEFAULT'`; `MainActivity.java` registra `ThemeBridge` antes de `super.onCreate` e usa `SystemBarStyle.auto`; `ThemeBridge.java` aceita só `"light"`/`"dark"` (data-model.md › MensagemDeBarras.corpo) e verifica `WebViewFeature.isFeatureSupported`; `build.gradle` declara `androidx.webkit:webkit:$androidxWebkitVersion`.
- [X] T030 [P] [US4] Verificações de navegador na suíte `tema` de `tests/e2e/layout.mjs`: em central, host e jogador, nos dois temas, `getComputedStyle(html).colorScheme` igual ao tema e `meta[name="theme-color"]` igual ao `--bg` calculado; após trocar o tema pela Aparência, os dois acompanham (FR-019).

### Implementation for User Story 4

- [X] T031 [P] [US4] Recursos Android conforme contracts/native-theme.md › Recursos: criar `android/app/src/main/res/values/colors.xml` (creme) e `android/app/src/main/res/values-night/colors.xml` (marinho); deixar só `ic_launcher_background` em `android/app/src/main/res/values/ic_launcher_background.xml`; ajustar `AppTheme.NoActionBar` (DayNight) e `AppTheme.NoActionBarLaunch` em `android/app/src/main/res/values/styles.xml`. Os PNGs `splash.png` ficam no repositório sem referência.
- [X] T032 [P] [US4] `capacitor.config.json`: `plugins.SystemBars.style` de `"DARK"` para `"DEFAULT"`.
- [X] T033 [P] [US4] `android/app/build.gradle`: `implementation "androidx.webkit:webkit:$androidxWebkitVersion"` (variável já existe em `android/variables.gradle`). Sem mudar versão aqui (fica para T043).
- [X] T034 [US4] Criar `android/app/src/main/java/com/juntaai/app/ThemeBridge.java` (depois de T033) conforme contracts/native-theme.md › Plugin `ThemeBridge`: `load()` pinta o fundo da WebView com `juntaai_background`, injeta `window.__juntaaiSystemDark=<bool>;` por `WebViewCompat.addDocumentStartJavaScript` (regra `*`, data-model.md › SistemaEscuro.systemDark) e registra `JuntaAiTheme` por `WebViewCompat.addWebMessageListener` (regra `*`, data-model.md › MensagemDeBarras.canal): `"light"` → ícones escuros, `"dark"` → ícones claros nas barras de status e navegação (`WindowInsetsControllerCompat`), na thread principal, guardando o último tema; outros valores ignorados (data-model.md › MensagemDeBarras.corpo). `handleOnConfigurationChanged` com modo noturno mudado: troca o script de início, repinta o fundo, dispara `juntaai:systemtheme` com `evaluateJavascript` e reaplica o último tema. Cada recurso só com `WebViewFeature.isFeatureSupported`. Comentário curto sobre a decisão de segurança (só troca a cor dos ícones; research.md › Decisão 7).
- [X] T035 [US4] `android/app/src/main/java/com/juntaai/app/MainActivity.java` (depois de T034): `registerPlugin(ThemeBridge.class)` junto do `LocalServerPlugin`, antes de `super.onCreate`; `EdgeToEdge.enable(this, SystemBarStyle.auto(TRANSPARENT, TRANSPARENT), SystemBarStyle.auto(TRANSPARENT, TRANSPARENT))`. `LocalServerPlugin` e `HostService` inalterados. T029 tem de passar.

**Checkpoint**: `npm test` verde com `tests/theme-android.test.js`; `npx cap sync android` e `android/gradlew.bat assembleDebug` compilam.

---

## Phase 7: User Story 5 - Base pronta para os próximos jogos (Priority: P3)

**Goal**: o contrato de plugin descreve os tokens e a regra "sem cores fixas" para as features 009 a
019; os contratos da central e da ponte nativa refletem o tema.

**Independent Test**: a varredura automática (T028) dá zero cores fixas fora das exceções; o contrato
de plugin lista os nomes de cor (spec › US5).

- [X] T036 [P] [US5] Seção "Cores e tema" em `specs/001-central-jogos-bingo/contracts/game-plugin.md`: resumo de contracts/theme-tokens.md (grupos de tokens com papel, regras 1–6, peças e lados com nome fixo, `canvas` lendo tokens e redesenhando em `juntaai:themechange`, proposta de token novo no contrato, exceções) com link para o contrato completo.
- [X] T037 [P] [US5] `specs/006-polimento-central/contracts/central-ui.md`: botão `#appearance` no `.central-hero` (não é terceira ação; `.home-actions` continua com 2), `.net-badge` em amarelo-sol e `.mascot-halo`.
- [X] T038 [P] [US5] Seção "ThemeBridge" em `specs/002-app-android/contracts/native-bridge.md`: resumo de contracts/native-theme.md (ganchos, mensagem `JuntaAiTheme`, evento `juntaai:systemtheme`, degradação sem `androidx.webkit`, nota de segurança).

**Checkpoint**: todas as histórias funcionando juntas.

---

## Phase 8: Polish & Cross-Cutting Concerns

- [X] T039 Completar `tests/e2e/layout.mjs`: capturas `007-<tela>-<tema>-<vp>.png` de todas as telas da suíte `tema` (Início, Criar sala, Entrar `searching`/`empty`/`found`, painel do host lobby e convite, lobby do jogador, Bingo, Jogo da Velha com várias mesas, espectador e computador, leitor de QR, avisos) em `tests/e2e/out/`; as suítes existentes (`central`, `app`, `catalog`, `history`, `rotation`, `host`, `player`, `polimento`) passam a rodar também com `juntaai.theme = 'light'` (garantias da 005/006 nos dois temas, FR-023).
- [X] T040 Rodar `node tests/e2e/layout.mjs` (todas as suítes) e `npm test`; corrigir os defeitos encontrados (em qualquer arquivo).
- [X] T041 [P] `README.md`: Aparência (Automático/Claro/Escuro, onde fica, tema por aparelho, não vai para o host), tema da sala de outro aparelho pela URL, barras e abertura no Android; `LICENSE`: linha das bibliotecas AndroidX (appcompat, core-splashscreen, webkit; Apache 2.0) na seção de terceiros (research.md › Decisão 16).
- [X] T042 `npm test`, `npx cap sync android`, `android/gradlew.bat assembleDebug` (assinado com a chave fixa) e emulador: percorrer [quickstart.md](./quickstart.md) › Manual — emulador 1–7 (sistema claro/escuro sem escolha, escolha manual diferente do sistema, Automático ao vivo com sala e partida abertas, sala de outro aparelho, Android 8, reduzir movimento) com capturas; ajustar o que falhar. — Feito no emulador API 37; o passo do Android 8 (API 26) fica para a validação do dono (T044).
- [X] T043 Revisão independente (código, contratos e E2E) e correção dos achados; versão 3.3.0 em `package.json`, `package-lock.json`, `public/core/api.js` (`VERSION`) e `android/app/build.gradle` (`versionCode 16`, `versionName "3.3.0"`) — ou a próxima MINOR/versionCode livre se a 008 sair antes (research.md › Decisão 15) — com `tests/app-version.test.js` ajustado; `PENDENCIAS.md` (P16: tema claro/escuro implementado, aguardando aparelho; Histórico); commit sem dados pessoais, CI verde (com a conferência do certificado) e release `v3.3.0-teste` como pré-lançamento.
- [ ] T044 Dono do produto: instalar a 3.3.0 **por cima** da 3.2.2 num aparelho real mantendo "Olá, <nome>" e o último jogo (SC-008); validar [quickstart.md](./quickstart.md) › Manual — 2 aparelhos reais (um no claro e outro no escuro, depois trocar; Início, criar e entrar, Bingo, Jogo da Velha com espectador e computador, QR lido nos dois temas, barras e abertura); aprovar as cores novas das bolas do Bingo e confirmar que o amarelo-sol aparece e o app não parece mais sombrio (SC-007, SC-009); registrar em `PENDENCIAS.md` e fechar a P16.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: sem dependências; T001 e T002 em paralelo.
- **Foundational (Phase 2)**: depois da Phase 1. T003 e T005 em paralelo; T004 depois de T003 (mesmo
  arquivo); T006 depois de T003/T004; T007 depois de T006; T008 depois de T005.
- **US1 (Phase 3)**: depois da Phase 2. T009, T010 e T012 em paralelo; T011 depois de T007; T013
  depois de T006 e T012; T014 depois de T010; T015, T016 e T017 depois de T013 (T016 ∥ T017); T018
  depois de T015–T017.
- **US2 (Phase 4)**: T019 pode começar junto com a US1; T020 depois de T008; T021 depois de T018 e
  T020.
- **US3 (Phase 5)**: T022 em paralelo com qualquer coisa; T024 e T026 depois de T008 (arquivos dos
  jogos, em paralelo com US1/US2); T025 depois de T024; T023 depois de T021; T027 depois de T005 e T023 (regras `.avatar.av*` no `app.css`);
  T028 por último na fase.
- **US4 (Phase 6)**: independe de US1–US3 no lado nativo (T029, T031, T032, T033 em paralelo assim que
  a Phase 2 termina); T034 depois de T033; T035 depois de T034. A mensagem para as barras já sai de
  `theme.js` (T006).
- **US5 (Phase 7)**: T036–T038 em paralelo, depois de T028 e T035 (os contratos descrevem o que foi
  implementado).
- **`public/css/app.css`**: T008 → T018 → T021 → T023 → T027, **um de cada vez** (mesmo arquivo).
- **`tests/e2e/layout.mjs`**: T001 → T009 → T019 → T022 → T030 → T039, um de cada vez.
- **`tests/theme-tokens.test.js`**: T005 → (T023, T024, T025, T026, T027 retiram itens de
  `PENDING_MIGRATION`, um de cada vez) → T028.
- **Polish (Phase 8)**: depois de todas as histórias; T044 é a última e fecha a feature.

### User Story Dependencies

- **US1** (P1): só a fundação. É o MVP.
- **US2** (P1): fundação; no `app.css`, vem depois dos estilos da US1 (T018). Comportamento
  independente.
- **US3** (P1): fundação; no `app.css`, depois da US2 (T021). Jogos (Bingo, Velha) independentes.
- **US4** (P2): fundação (`theme.js` envia o tema); lado nativo independente das outras.
- **US5** (P3): documenta o resultado de US3 e US4.

### Within Each User Story

- Testes (node e E2E) antes da implementação; JS da tela antes dos estilos da tela; um responsável por
  vez em `public/css/app.css`, `tests/e2e/layout.mjs` e `tests/theme-tokens.test.js`.

### Parallel Opportunities

```text
T001 tests/e2e/layout.mjs      | T002 tests/theme-fixtures.js
T003 tests/theme.test.js       | T005 tests/theme-tokens.test.js
T009 E2E US1 | T010 api.test.js | T012 icons.js ícone theme
T016 host.js | T017 player.js
T024 bingo/style.css | T026 velha/style.css | T029 theme-android.test.js | T031 res Android | T032 capacitor.config.json | T033 build.gradle
T036 game-plugin.md | T037 central-ui.md | T038 native-bridge.md
```

## Parallel Example: depois da fundação

```text
Agente A (dono do app.css e da Aparência): T011 → T013 → T015 → T018 → T020 → T021 → T023 → T027
Agente B (jogos):                           T024 → T025 ∥ T026
Agente C (Android):                         T029 ∥ T031 ∥ T032 ∥ T033 → T034 → T035
Agente D (testes E2E e unitários):          T009 → T010 → T019 → T022 → T030
Depois de todos:                            T028 → T036 ∥ T037 ∥ T038 → Phase 8
```

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Phase 1 + Phase 2 → preferência e tema testados, script de início, tokens dos dois temas.
2. US1 → Aparência no Início, no host e no jogador, sem quadro no tema errado.
3. Validar no navegador (E2E `--only tema`) e no emulador. Nesta altura o claro já funciona nas
   telas que usam tokens; Bingo e Velha ainda podem ter trechos escuros (resolvidos na US3).

### Incremental Delivery

1. US1 (escolha) → US2 (três cores) → US3 (jogos e telas, varredura estrita) → US4 (Android) →
   US5 (contratos).
2. Cada história mantém as garantias de layout da 005/006 nos dois temas (E2E).
3. Release 3.3.0 como teste (`v3.3.0-teste`) e validação em 2 aparelhos reais, começando pela
   atualização por cima da 3.2.2; a aprovação do dono fecha a P16.

### Notas

- Nenhuma tarefa mexe em `public/core/` (exceto `VERSION` em `public/core/api.js` na T043) nem em
  `server/` (FR-025).
- A 008 pode chegar antes: nesse caso a T013 estende o `appearance.js` dela (registra a seção `tema`,
  sem segundo botão), a T007/T011 põem o `theme-boot.js` ao lado do `prefs-boot.js` e a T008 move os
  `--confetti-*` dela para os blocos de tema; nenhuma transição de tema é criada aqui (research.md ›
  Decisões 11, 12 e 13).
