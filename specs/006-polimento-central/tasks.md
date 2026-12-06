---
description: "Lista de tarefas da feature 006 (polimento de UI/UX da central)"
---

# Tasks: Polimento de UI/UX da central

**Input**: Design documents from `/specs/006-polimento-central/`

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md),
[data-model.md](./data-model.md), [contracts/central-ui.md](./contracts/central-ui.md),
[quickstart.md](./quickstart.md)

**Tests**: incluídos — a constituição (princípio VI) pede `node --test` para a lógica nova sem DOM
(`initialGame`, `gameColor`, `joinPhase`) e para os metadados dos jogos; SC-002 a SC-006 são medidos
pelo E2E de layout (fora do `npm test`).

**Organization**: por história da spec — **US1** Criar sala (P1), **US2** Entrar na sala (P1),
**US3** Início (P2), **US4** Personalidade (P3).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: pode rodar em paralelo (arquivos diferentes, sem dependência de tarefa incompleta)
- **[Story]**: história da spec atendida (US1–US4)

## Path Conventions

Projeto único: telas em `public/js/` e `public/css/app.css`, regras dos jogos em `public/core/games/`,
arte em `public/icons/`, testes em `tests/` (`node --test`), E2E em `tests/e2e/layout.mjs`.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: base de medição e tokens de cor usados por todas as histórias.

- [X] T001 Acrescentar a `tests/e2e/layout.mjs` (sem mudar o que já existe) as verificações da 006 do [quickstart.md](./quickstart.md) › Automático: Início (centro dos botões abaixo de 50% da altura, maior vazio contínuo ≤ 25%, `.net-badge` visível), contraste do texto do botão inativo ≥ 4,5:1 (Início com `name: ''`), Criar (um `aria-pressed="true"` ao abrir, `.app-games` antes de `#room-name`, `.app-game-desc` em ≤ 2 linhas e sem reticências a 320/360/412, nenhum "1+ jogadores" no Jogo da Velha), Entrar com o app simulado (`#salas[data-phase]`: `searching` com `.radar` no início, `empty` com `#scan-qr.primary` em ≤ 12 s sem salas; `found` com a lista e `#scan-qr` não primário; no máximo 1 botão `.primary` visível), `reducedMotion: 'reduce'` sem animação no `.radar`. Rodar contra a 3.2.1 e anotar as falhas esperadas (linha de base).
- [X] T002 [P] Tokens em `:root` de `public/css/app.css`: `--tint-sun`, `--tint-orange`, `--tint-cream`, `--tint-mint` (cores da paleta; `mint` = `--ok`) e versões suaves `--tint-*-soft` em rgba pré-calculado (sem `color-mix`); tokens do botão inativo neutro (`--disabled-bg: var(--card-2)`, `--disabled-ink: var(--muted)`). Sem mudança visual ainda.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: lógica sem DOM testada, metadados dos jogos, arte do mascote e vibração — usados por
todas as histórias.

**⚠️ CRITICAL**: nenhuma história começa antes desta fase.

- [X] T003 [P] Testes em `tests/central-nav.test.js` (escrever antes): `initialGame(games, lastId)` conforme [data-model.md](./data-model.md) › PreferenciaUltimoJogo.lastGame e RascunhoDeSala.game (lembrado existente; lembrado removido → primeiro; sem lembrança → primeiro; 1 jogo → ele; catálogo vazio → `null`); `gameColor(game, index)` conforme data-model.md › JogoDoCatalogo.color (cor declarada válida; inválida ignorada; ciclo; com 12 jogos numa grade de 2 colunas, índices i±1 na mesma linha e i±2 nunca repetem cor); `joinPhase({native, count, error, elapsedMs})` conforme data-model.md › FaseDeEntrar (todas as linhas da tabela, limite exato de 10000 ms, erro antecipa `empty`, `count > 0` vence erro); `LAST_GAME_KEY === 'juntaai.lastGame'`.
- [X] T004 [P] Testes em `tests/catalog-meta.test.js` (novo, escrever antes): cada jogo de `catalog()` tem `playersLabel` não vazio, `shortDescription` conforme [data-model.md](./data-model.md) › JogoDoCatalogo.shortDescription (≤ 90 caracteres, uma frase terminando em ponto, sem "…") e `color` conforme data-model.md › JogoDoCatalogo.color; `description` completa continua presente; o Jogo da Velha não usa "1+" no `playersLabel`; jogos vizinhos no catálogo não repetem `gameColor`.
- [X] T005 Implementar em `public/js/central-nav.js`: `LAST_GAME_KEY`, `initialGame(games, lastId)` (nova assinatura; atualizar os testes antigos da 005 que esperavam `null` com 2+ jogos), `gameColor(game, index)` com `GAME_COLORS = ['sun','orange','cream','mint']` e `joinPhase(...)` com `EMPTY_AFTER_MS = 10000` (depois de T003).
- [X] T006 Metadados dos jogos (depois de T004): `playersLabel`, `shortDescription` e `color` em `meta` de `public/core/games/bingo.js` ("Para quantos quiserem", "75 bolas: o host sorteia e cada um marca a cartela no celular.", `sun`) e `public/core/games/velha.js` ("Em duplas por mesa ou contra o computador", "O clássico 3×3, com várias mesas ao mesmo tempo.", `orange`); `catalog()` em `public/core/games/index.js` repassa os três campos; documentar os campos opcionais em `specs/001-central-jogos-bingo/contracts/game-plugin.md`.
- [X] T007 [P] Poses do mascote: criar `public/icons/mascote-procurando.svg` (lupa + arcos de radar), `public/icons/mascote-esperando.svg` (olhar de lado + ampulheta pequena) e `public/icons/mascote-comemorando.svg` (braços para cima + confete nas cores da paleta) a partir de `public/icons/mascote.svg` (mesmo viewBox, traço e cores; `<title>` em pt-BR); `mascot(cls, pose)` em `public/js/icons.js` (pose ∈ data-model.md › PoseDoMascote; classe `pose-<pose>`; pose desconhecida = padrão). Arte própria, sem terceiros.
- [X] T008 [P] Vibração: `haptic(ms = 15)` em `public/js/platform.js` (`navigator.vibrate` dentro de `try`, silencioso sem suporte) e `<uses-permission android:name="android.permission.VIBRATE" />` em `android/app/src/main/AndroidManifest.xml`.

**Checkpoint**: `npm test` verde; poses abrem no navegador.

---

## Phase 3: User Story 1 - Criar sala com um toque a menos (Priority: P1) 🎯 MVP

**Goal**: jogo lembrado pré-selecionado, grade antes do nome, textos confiáveis, cor por jogo,
selecionado claro e botão inativo neutro.

**Independent Test**: criar uma sala de Jogo da Velha, voltar, abrir Criar de novo e confirmar com
um toque; conferir textos, cores e o botão (spec › US1).

- [X] T009 [US1] Em `public/js/central-create.js`: grade `.app-games` antes do campo `#room-name`; seleção inicial `initialGame(games, localStorage[LAST_GAME_KEY])` quando não há rascunho no histórico (o rascunho da 005 continua tendo prioridade — data-model.md › RascunhoDeSala.game); gravar `juntaai.lastGame` só ao confirmar, antes do `location.replace` (data-model.md › PreferenciaUltimoJogo.lastGame; armazenamento indisponível não quebra); cartões com `data-color=gameColor(g, i)`, `.app-game-players` com `playersLabel ?? playersText(g)` e `.app-game-desc` com `shortDescription ?? description`, descrição completa em `aria-describedby` e `title`; nome acessível do cartão inclui "selecionado" quando `aria-pressed="true"`; `haptic()` no confirmar.
- [X] T010 [US1] Estilos de Criar em `public/css/app.css` (depois de T002 e T009): cartão com faixa/anel na cor `data-color` e bloco da arte com fundo `--tint-*-soft`; selecionado com anel de 3 px + selo de confirmação (já existe) + fundo levemente mais claro; descrição com no máximo 2 linhas sem `line-clamp` (o texto curto é que cabe); botão principal inativo neutro (`--disabled-bg`/`--disabled-ink`, sem `opacity`) com `.action-hint` visível; manter a faixa de paisagem baixa e o botão fixo da 005.

**Checkpoint**: US1 testável sozinha (T001 › verificações de Criar passam).

---

## Phase 4: User Story 2 - Entrar com busca viva e próximo passo (Priority: P1)

**Goal**: radar enquanto procura; QR como ação principal quando nada aparece; lista em destaque
quando há salas; endereço em "Outras formas de entrar".

**Independent Test**: abrir Entrar sem host (radar → QR principal + ajuda); abrir um host (lista em
destaque) — spec › US2.

- [X] T011 [US2] Em `public/js/central-join.js` (depois de T005 e T007): `#salas` com `data-phase` de `joinPhase` (data-model.md › FaseDeEntrar); relógio desde o último `restart()` (zera em `enter`, `resume` e "Procurar de novo"), reavaliado a cada 1 s só enquanto `searching` e parado em `leave`/`pause`; fase `searching`: `.radar` com `mascot('mascot', 'procurando')` + `.search-status`; fase `empty`: mascote padrão, `.join-help` com as causas comuns (mesma Wi‑Fi, host com o painel aberto, rede de visitantes) e o botão `#search-again` ("Procurar de novo"); fase `found`: `.rooms-list` em destaque; `#scan-qr` ganha a classe `primary` só em `empty`; endereço dentro de `details.other-ways` ("Outras formas de entrar"), fechado por padrão e aberto quando `addressError` é preenchido; fase `browser` como na 3.2.1; `haptic()` em `#scan-qr` e nos cartões de sala. Remover os três cartões empilhados (uma coluna com hierarquia).
- [X] T012 [US2] Estilos de Entrar em `public/css/app.css` (depois de T010 — um responsável por vez no `app.css`): radar (anéis concêntricos com `transform`/`opacity`, só em `@media (prefers-reduced-motion: no-preference)`), mascote centralizado, `.join-help`, `.rooms-list` em destaque, barra de ação com `#scan-qr` primário na fase `empty`, `details.other-ways`; paisagem baixa com radar ≤ 28% da altura e lista ao lado do QR (como na 005).

**Checkpoint**: US2 testável sozinha (T001 › verificações de Entrar passam).

---

## Phase 5: User Story 3 - Início vivo e alcançável (Priority: P2)

**Goal**: selo e mascote em cima, ações embaixo, títulos menores, dica de nome de pessoa.

**Independent Test**: Início em 360×740 e 412×915 (posição dos botões e vazio) — spec › US3.

- [X] T013 [US3] Em `public/js/central.js`: visão Início com `.net-badge` ("Rede local · sem internet", ícone `network`), mascote e saudação/campo em cima e `.home-actions` (Criar sala, Entrar na sala) por último; placeholder de `#my-name` "Como a galera te chama?"; dica `.action-hint` quando os botões estão inativos; `haptic()` no clique de `#create-room` e `#join-room`.
- [X] T014 [US3] Estilos do Início em `public/css/app.css` (depois de T012): coluna com `min-height` da área útil (`100vh` com recuo de `100dvh`, menos `--topbar-h`) e `.home-actions` com `margin-top: auto`; títulos ~20% menores; mascote maior preenchendo o espaço de cima sem passar de 25% de vazio contínuo; manter as 2 colunas da faixa de paisagem baixa da 005 com os botões visíveis.

**Checkpoint**: US3 testável sozinha (T001 › verificações do Início passam).

---

## Phase 6: User Story 4 - Personalidade e resposta ao toque (Priority: P3)

**Goal**: poses em espera e vitória, animações curtas com "reduzir movimento".

**Independent Test**: percorrer espera e vitória vendo as poses; tocar as ações num aparelho real e
sentir a vibração — spec › US4.

- [X] T015 [P] [US4] Pose "esperando" (depois de T007): `public/js/host.js` (sala sem jogadores, `wait-card`), `public/js/host-player.js` ("Jogar também" aguardando) e `public/js/player.js` (jogador aguardando o jogo começar) usam `mascot(..., 'esperando')`.
- [X] T016 [P] [US4] Pose "comemorando" (depois de T007): vitória do próprio jogador no Bingo em `public/games/bingo/client.js` (BINGO! confirmado), vitória no Jogo da Velha em `public/js/match-ui.js` (fim de partida com o próprio jogador vencedor) e o anúncio do vencedor no host (onde o host já mostra o vencedor); sem telas novas.
- [X] T017 [US4] Animações em `public/css/app.css` (depois de T014): balanço suave do mascote "esperando", pulo curto do "comemorando" (≤ 600 ms, uma vez), tudo em `@media (prefers-reduced-motion: no-preference)`; tamanhos das poses na faixa de paisagem baixa.

**Checkpoint**: todas as histórias funcionando juntas.

---

## Phase 7: Polish & Cross-Cutting Concerns

- [X] T018 Completar `tests/e2e/layout.mjs`: as verificações de T001 passam a valer para a 3.2.2, mais capturas das três poses (busca, espera, vitória) e das telas Início/Criar/Entrar em 320×640, 360×740, 412×915 e 740×360 em `tests/e2e/out/`; manter todas as garantias da 005 (FR-018).
- [X] T019 Rodar o E2E e `npm test`; corrigir os defeitos encontrados (em qualquer arquivo).
- [X] T020 [P] Atualizar `README.md` (Criar sala com jogo lembrado, Entrar com radar/QR/"Outras formas de entrar", vibração e permissão `VIBRATE`, poses do mascote) e o contrato em `specs/006-polimento-central/contracts/central-ui.md` se algo mudou na implementação.
- [X] T021 `npm test`, `npx cap sync android`, `android/gradlew.bat assembleDebug` (assinado com a chave fixa) e emulador: S10e e Tab em retrato e paisagem, com e sem "reduzir movimento"; percorrer o [quickstart.md](./quickstart.md) › Manual 2–8 com capturas.
- [X] T022 Revisão independente (código + E2E) e correção dos achados; versão 3.2.2 (`package.json`, `package-lock.json`, `public/core/api.js`, `android/app/build.gradle` com `versionCode 15`); `PENDENCIAS.md` (P19 implementada); commit, CI verde (com a conferência do certificado) e release `v3.2.2-teste` como pré-lançamento.
- [ ] T023 Dono do produto: instalar a 3.2.2 **por cima** da 3.2.1 num aparelho real mantendo "Olá, <nome>" (SC-007; fecha a P18), validar o quickstart.md › Manual em **2 aparelhos reais** e aprovar as poses e a nova Entrar (SC-008); registrar em `PENDENCIAS.md`.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: sem dependências; T001 e T002 em paralelo.
- **Foundational (Phase 2)**: depois da Phase 1. T003, T004, T007 e T008 em paralelo; T005 depois de
  T003; T006 depois de T004.
- **US1 (Phase 3)** e **US2 (Phase 4)**: depois da Phase 2; os JS (T009, T011) podem andar em paralelo
  (arquivos diferentes). US3 (Phase 5) independe de US1/US2 no JS.
- **US4 (Phase 6)**: T015 e T016 depois de T007, em paralelo entre si e com as outras histórias.
- **`public/css/app.css`**: T002 → T010 → T012 → T014 → T017, **um de cada vez** (mesmo arquivo).
- **Polish (Phase 7)**: depois de todas as histórias; T023 é a última e fecha a feature.

### User Story Dependencies

- US1, US2, US3 e US4 são independentes entre si no comportamento; só compartilham o `app.css`
  (ordem acima) e a fundação.

### Within Each User Story

- Testes da lógica (Phase 2) antes da implementação; JS da visão antes dos estilos da visão.

### Parallel Opportunities

```text
T001 tests/e2e/layout.mjs        | T002 tokens (app.css)
T003 central-nav.test.js         | T004 catalog-meta.test.js | T007 poses SVG + icons.js | T008 haptic + manifesto
T009 central-create.js           | T011 central-join.js      | T013 central.js
T015 host/host-player/player.js  | T016 bingo client + match-ui.js
```

## Parallel Example: depois da fundação

```text
Agente A (dono do app.css): T009 → T010 → T012 → T014 → T017
Agente B (JS):              T011 ∥ T013 → T015 ∥ T016
```

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Phase 1 + Phase 2 → lógica e metadados testados, poses e vibração prontas.
2. US1 → Criar sala com jogo lembrado e textos corretos.
3. Validar no navegador e no emulador.

### Incremental Delivery

1. US1 (Criar) → US2 (Entrar com radar) → US3 (Início) → US4 (poses e animações).
2. Cada história mantém as garantias de layout da 005 (E2E).
3. Release 3.2.2 como teste e validação em 2 aparelhos reais, começando pela atualização por cima da
   3.2.1.
