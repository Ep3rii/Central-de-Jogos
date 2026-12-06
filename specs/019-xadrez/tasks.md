---
description: "Lista de tarefas da feature 019 (Xadrez sobre a base de partidas da 3.1.0)"
---

# Tasks: Xadrez

**Input**: Design documents from `/specs/019-xadrez/`

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md),
[data-model.md](./data-model.md), [contracts/xadrez-rules.md](./contracts/xadrez-rules.md),
[contracts/base-extensions.md](./contracts/base-extensions.md),
[contracts/xadrez-ui.md](./contracts/xadrez-ui.md), [quickstart.md](./quickstart.md)

**Tests**: incluídos — a constituição (princípio VI) exige `node --test` para regras, computador e
protocolo. SC-001, SC-002, SC-004 (legalidade e orçamento), SC-006, SC-007 e SC-012 são medidos por
testes do `npm test`; SC-005 e SC-012 completos, pelas séries `tests/xadrez-series.mjs` (fora do
`npm test`); SC-009, SC-010 e SC-011, pelo E2E de layout (`tests/e2e/layout.mjs`, fora do `npm test`)
e por `tests/xadrez-theme.test.js`; SC-004 no aparelho, pelo `benchmark()`; SC-003, SC-008 e SC-013,
pelo dono em aparelhos reais (T073), além da verificação automática do SC-003 em T014 e T047. Em cada
fase, os testes vêm **antes** e devem falhar até a implementação.

**Organization**: uma fase por história da spec, na ordem de prioridade: **US1** partida entre duas
pessoas sem relógio (P1), **US2** empates, reivindicação, proposta e desistência (P1), **US3** relógio
opcional (P2), **US4** computador e demonstração (P2), **US5** tabuleiro confortável, tema e movimento
(P3).

**Dependências externas**: spec 003 (base de partidas, 3.1.0) e spec 006 (metadados do plugin, 3.2.2),
já entregues. As irmãs [007](../007-tema-claro-escuro/spec.md) (tema),
[008](../008-animacoes/spec.md) (animações) e [013](../013-damas/plan.md) (proposta de empate,
`texts.outcome`, `drawOfferUi`) **não bloqueiam**: T004 registra quais já estão na `main` e as
tarefas T019, T021, T025, T027, T029, T030, T031, T057, T058, T061 e T062 dizem o que fazer com e sem elas (research.md
Decisão 21).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: pode rodar em paralelo (arquivos diferentes, sem dependência de tarefa incompleta)
- **[Story]**: história da spec atendida (US1–US5)
- Citações de campos: `data-model.md › Entidade.campo`, com estes nomes para as seções do
  [data-model.md](./data-model.md): **Estado** (Estado da partida de Xadrez), **ChavePosicao** (Chave
  de posição), **Lance** (Lance, entrada de `applyMove`; `Lance.claim` é a forma "Reivindicação"),
  **Peca** (Peça: `Peca.cor`, `Peca.tipo`), **Resultado** (`Resultado.winner`, `Resultado.reason`,
  `Resultado.detail.cause`), **Relogio** (Relógio da partida), **PedidoDeEmpate** (Pedido de empate),
  **Opcoes** (Opções do jogo), **VisaoTabuleiro** (Visão do tabuleiro), **VisaoMesa** (Visão da mesa,
  acréscimos da base), **NivelComputador** (Nível do computador: `NivelComputador.profundidade`,
  `NivelComputador.orcamento`, `NivelComputador.escolha`, `NivelComputador.limitMs`) e
  **EstadoCliente** (Estado do cliente: `EstadoCliente.estado`, `EstadoCliente.needsConfirm`). O
  data-model é a fonte canônica das regras de cada campo; as tarefas só citam.

## Path Conventions

Projeto único (plan.md › Structure Decision): motor em `public/core/games/xadrez-engine.js`, computador
em `public/core/games/xadrez-ai.js`, contrato de regras em `public/core/games/xadrez.js` (só este
registrado em `public/core/games/index.js`); extensões opcionais da base em
`public/core/match/turn-game.js` e `public/core/match/cpu.js`; interface comum em
`public/js/match-ui.js`; tokens em `public/css/app.css`; cliente em `public/games/xadrez/`; testes em
`tests/` (`node --test`); séries em `tests/xadrez-series.mjs`; E2E em `tests/e2e/layout.mjs`.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: arte própria das peças, posições de teste compartilhadas e linha de base.

- [ ] T001 [P] Criar `public/games/xadrez/pieces.js`: `pieceSvg(type, color)` devolvendo `<svg>` com caminhos desenhados pelo projeto para as 6 peças conforme data-model.md › Peca.tipo (silhuetas distintas de research.md Decisão 16: coroa com cruz, coroa de pontas, ameias, mitra com corte, cabeça de cavalo, peão redondo) e classe `pc-w`/`pc-b` conforme data-model.md › Peca.cor; sem nenhuma cor no desenho (preenchimento e contorno vêm do CSS), sem fontes nem caracteres de xadrez, sem DOM global (string ou `createElementNS` a partir de um `document` recebido).
- [ ] T002 [P] Criar `public/games/xadrez/icon.svg` (depois de T001 ou junto, com o mesmo caminho do cavalo): cavalo estilizado sobre casas alternadas, mesmo viewBox e traço dos ícones de `public/games/velha/`, cores só da paleta (navy, orange, sun, cream), `<title>` "Xadrez"; arte própria (constituição V).
- [ ] T003 [P] Criar `tests/xadrez-fixtures.js`: posições preparadas em FEN, com nome, para todos os itens do SC-001 listados em quickstart.md › 1 (`xadrez-engine.test.js` e `xadrez.test.js`): peça cravada, rei em xeque (lance que não resolve), roque pequeno e grande permitido e cada condição que o proíbe (rei movido, torre movida e de volta, casa ocupada, rei em xeque, casa de passagem atacada, casa de chegada atacada, torre capturada), *en passant* no lance certo, um lance depois e o que expõe o rei na fileira, promoção nas 4 peças com e sem captura e promoção que dá mate, mate em 1 e em 2, afogamento, os 4 casos de material insuficiente e casos parecidos que continuam (bispos em cores diferentes, dois cavalos), material para o tempo esgotado (adversário só com o rei; rei e bispos de uma cor contra rei e bispos da mesma cor; rei e cavalo contra rei e peão; rei e bispo contra rei e bispo da outra cor; rei e dois cavalos contra rei), repetição com direitos de roque e *en passant* diferentes, `halfmove` 99/100/149/150; `deepFreeze(obj)`; reexportar `seeded` de `tests/match-fixtures.js`.
- [ ] T004 Rodar `npm test` e `node tests/e2e/layout.mjs` na versão atual sem nenhuma mudança e anotar em "Notas" no fim deste `specs/019-xadrez/tasks.md`: a linha de base (testes, falhas conhecidas, tempo total do `npm test`) e quais irmãs já estão na `main` — 007 (tokens de tema e teste de cores fixas), 008 (movimentos nomeados e "Reduzir animações"), 013 (`rules.drawOffer`, `texts.outcome` dentro de `outcomeText`, `drawOfferUi`, `tests/match-draw-offer.test.js`), 009 (`texts.win`) — com a coluna de research.md Decisão 21 que vale para cada uma.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: o motor puro (`xadrez-engine.js`), fonte única das regras para o módulo de regras, o
computador e os testes (research.md Decisões 2, 3, 6, 10 e 14).

**⚠️ CRITICAL**: nenhuma história começa antes desta fase (plan.md › Fases, item 1).

- [ ] T005 [P] Testes do motor em `tests/xadrez-engine.test.js` (novo, escrever antes, devem falhar): conversão casa ↔ índice e `positionFrom`/`toFen` ida e volta com as posições de `tests/xadrez-fixtures.js`; conversão estado ↔ motor conforme data-model.md › Estado.board, Estado.castling, Estado.ep, Estado.halfmove e Estado.fullmove; lances de cada peça (FR-007, sem pular peças, cavalo pula); cravada e xeque (só lances que resolvem); roque pequeno e grande e cada condição que proíbe (FR-009), com perda definitiva do direito conforme data-model.md › Estado.castling (torre movida e de volta, torre capturada na casa original); *en passant* só no lance seguinte e o que expõe o rei (FR-010) conforme data-model.md › Estado.ep; promoção gerando as 4 peças com e sem captura (FR-011); `make`/`unmake` devolvem a posição idêntica; `isAttacked`; chave conforme data-model.md › ChavePosicao (casa ep só com captura *en passant* legal); material insuficiente nos 4 casos e nos parecidos que continuam; SAN em português (R, D, T, B, C; `x`, `=D`, `+`, `#`, `O-O`, `O-O-O`, desambiguação por coluna, fileira e ambas; *en passant* sem sufixo — research.md Decisão 10); Zobrist incremental igual ao recalculado do zero e exato em `Number` (52 bits).
- [ ] T006 [P] Testes de contagem em `tests/xadrez-perft.test.js` (novo, escrever antes): as 6 posições e os valores de research.md Decisão 14, profundidades 1 a 4, conferidos com a tabela pública na implementação; arquivo inteiro < 30 s no computador de desenvolvimento (SC-002).
- [ ] T007 Implementar a base de `public/core/games/xadrez-engine.js` (depois de T005): tabuleiro 0x88 (`Int8Array(128)`), casas `"a1"…"h8"`, `positionFrom(fen)`/`toFen(pos)`, conversão de/para o estado serializável conforme data-model.md › Estado.board (índice `fileira × 8 + coluna`, letras FEN, exatamente um rei de cada cor, nenhum peão nas fileiras 1 e 8), Estado.turn, Estado.castling, Estado.ep, Estado.halfmove e Estado.fullmove; `isAttacked(pos, sq, byColor)`; só APIs comuns ao navegador e ao Node, sem dependências.
- [ ] T008 Implementar em `public/core/games/xadrez-engine.js` (depois de T007): geração pseudolegal por peça, roque (direito, casas vazias, rei não atacado na origem, na passagem e na chegada), *en passant*, promoção em 4 lances; `make`/`unmake` com pilha de desfazer atualizando direitos de roque (nunca voltam), casa ep, `halfmove` e `fullmove`; legais por "fazer e conferir o rei" (research.md Decisão 3); `legalMoves(pos)` < 0,2 ms por posição no Node (plan.md › Performance Goals).
- [ ] T009 Implementar em `public/core/games/xadrez-engine.js` (depois de T008): `positionKey(pos)` conforme data-model.md › ChavePosicao; Zobrist de 52 bits (duas metades de 26 bits, tabela gerada com semente fixa por gerador próprio) mantido em `make`/`unmake`; `insufficientMaterial(pos)` (os 4 casos de FR-013 b); `san(pos, move)` em português; `perft(pos, depth)`. T005 e T006 verdes.

**Checkpoint**: T005 e T006 verdes (inclusive profundidade 4 das 6 posições); o motor gera, aplica e
desfaz lances legais completos.

---

## Phase 3: User Story 1 - Partida de Xadrez entre duas pessoas, sem relógio (Priority: P1) 🎯 MVP

**Goal**: Xadrez no catálogo; lance validado no host com as mensagens da spec; tabuleiro orientado
pelo assento; destinos legais destacados; roque, *en passant* e promoção com escolha da peça; xeque
avisado; fim por xeque-mate e afogamento; último lance, capturadas e lista de lances para todos.

**Independent Test**: spec › US1 › Independent Test (host + 2 jogadores, partida sem relógio até o fim
com roque dos dois lados, *en passant*, promoção, xeque e mate; lance visível em < 1 s).

### Tests for User Story 1 ⚠️

- [ ] T010 [P] [US1] Testes das regras em `tests/xadrez.test.js` (novo, seção "regras", escrever antes): `rules.init` conforme data-model.md › Estado (estado inicial completo, sem usar `random`); `turn`; `applyMove` com lances de peça conforme data-model.md › Lance.from, Lance.to e Lance.promo, recusando com cada mensagem de contracts/xadrez-rules.md › Erros **na ordem** da tabela, sem mudar o estado (estado congelado); atualização de data-model.md › Estado.log, Estado.last (no roque, as casas do rei), Estado.captured e Estado.inCheck; `outcome` com mate e afogamento conforme data-model.md › Resultado.detail.cause (`xequeMate`, `afogamento`) e promoção que dá mate avaliada depois da promoção; coerência `legalMoves` × `applyMove` em 200 posições sorteadas com `seeded`; `viewFor` conforme data-model.md › VisaoTabuleiro.board, VisaoTabuleiro.checkSq, VisaoTabuleiro.log, VisaoTabuleiro.legal e VisaoTabuleiro.blocked (mapas só para `seat === state.turn`; ausentes para o outro assento e para `null`; promoção aparece uma vez em `legal`; `blocked` inclui o roque recusado por xeque, casa de passagem ou de chegada atacada, e não inclui roque sem direito ou com casa ocupada); `squareLabel`, `moveAnnouncement` (incluindo roque e "Xeque!") e `outcomeLabel` para mate e afogamento (textos de research.md Decisão 18); `howTo({relogio: 'sem'})` com os tópicos de contracts/xadrez-rules.md › Garantias.
- [ ] T011 [P] [US1] Testes do catálogo em `tests/catalog-meta.test.js`: Xadrez presente, por último na grade, com `playersLabel` "Em duplas por mesa ou contra o computador", `shortDescription` ≤ 90 caracteres, `color` da paleta que não repete a dos vizinhos (research.md Decisão 20); `public/games/xadrez/style.css`, `client.js` e `pieces.js` sem nenhuma cor literal (hex, `rgb(`/`rgba(`/`hsl(`, nomes de cor CSS).
- [ ] T012 [P] [US1] Testes da seleção em `tests/xadrez-selection.test.js` (novo, escrever antes): `orientation(mySeat)` e `squaresInViewOrder` (pretas embaixo só para `mySeat === 1`; casa clara no canto inferior direito — FR-004, FR-005); `reduce` com todas as transições de data-model.md › EstadoCliente.estado (`idle`, `selected`, `promo`, `preview`, `sending`; tocar a mesma peça ou Cancelar → `idle`; outra peça sua troca a seleção; destino bloqueado → aviso e continua `selected`; visão nova → `idle`; recusa → `selected(from)`); `needsConfirm(43) === true` e `needsConfirm(44) === false` conforme data-model.md › EstadoCliente.needsConfirm; `isPromotion`; `moveFrom` monta `{from, to, promo?}` conforme data-model.md › Lance.from, Lance.to e Lance.promo.
- [ ] T013 [P] [US1] Testes em `tests/match-ui.test.js`: gancho `texts.outcome(table, mySeat)` lido dentro de `outcomeText(table, mySeat, texts)` (contracts/base-extensions.md › 4) — texto substitui o padrão; `null` ou ausência mantém o texto atual do Jogo da Velha (testes atuais de `outcomeText` intactos). Se a 013 já trouxe o gancho (T004), só acrescentar um caso com o Xadrez.
- [ ] T014 [P] [US1] Testes da integração com a base em `tests/xadrez-match.test.js` (novo, seção "partida", escrever antes): Xadrez com `createTurnBasedGame` nos três modos (mesas simultâneas, escolha do host, quem ganha fica); cores sorteadas na primeira partida e invertidas na revanche (FR-006); lance aceito aparece na visão de jogador, espectador e host; lance fora da vez recusado ("Não é a sua vez."); espectador e host sem `legal`/`blocked`; jogador sai → vitória do adversário (`abandono`).

### Implementation for User Story 1

- [ ] T015 [US1] Implementar `rules` em `public/core/games/xadrez.js` (depois de T009 e T010): `id: 'xadrez'`, `seats: 2`, `seatLabels: ['Brancas','Pretas']`; `init` conforme data-model.md › Estado.board, Estado.turn, Estado.castling, Estado.ep, Estado.halfmove, Estado.fullmove, Estado.reps, Estado.log, Estado.last, Estado.captured, Estado.inCheck e Estado.result; `turn`; `legalMoves`; `applyMove` com a ordem de research.md Decisão 4 conforme data-model.md › Lance.from, Lance.to e Lance.promo, devolvendo estado novo com Estado.log (SAN do motor), Estado.last, Estado.captured, Estado.inCheck e Estado.reps (zerada em lance irreversível; máximo de itens conforme o data-model); `outcome` com mate e afogamento conforme data-model.md › Resultado.winner, Resultado.reason e Resultado.detail.cause (os empates automáticos e a reivindicação entram em T028); `viewFor` conforme data-model.md › VisaoTabuleiro.board, VisaoTabuleiro.turn, VisaoTabuleiro.last, VisaoTabuleiro.inCheck, VisaoTabuleiro.captured, VisaoTabuleiro.fullmove, VisaoTabuleiro.halfmove, VisaoTabuleiro.checkSq, VisaoTabuleiro.log, VisaoTabuleiro.legal e VisaoTabuleiro.blocked (sem `reps`, `castling`, `ep`; < 8 KB por mesa — research.md Decisão 22).
- [ ] T016 [US1] Em `public/core/games/xadrez.js` (depois de T015): funções puras exportadas `squareLabel`, `moveAnnouncement` e `outcomeLabel` (research.md Decisões 18 e 19; textos de empate e tempo completados em T028 e T041); `howTo(options)` com texto próprio (movimentos, roque, *en passant*, promoção, xeque e mate, empates automáticos × reivindicados, proposta de empate, desistência; relógio completado em T041); `meta` de research.md Decisão 20 (sem a opção de relógio ainda) e `create = createTurnBasedGame(rules, meta)`.
- [ ] T017 [US1] Registrar `xadrez` por último em `public/core/games/index.js` (depois de T016); com `color: 'orange'` (research.md Decisão 20; tabela de cores do catálogo em `specs/ROADMAP-007-019.md`) e manter T011 verde; se a ordem real do catálogo diferir da do ROADMAP, aplicar a regra de troca de lá e anotar em "Notas".
- [ ] T018 [P] [US1] Implementar `public/games/xadrez/selection.js` (depois de T012): `orientation`, `squaresInViewOrder`, `reduce` (máquina de data-model.md › EstadoCliente.estado), `needsConfirm(cellPx)` conforme data-model.md › EstadoCliente.needsConfirm, `isPromotion`, `moveFrom`; funções puras, sem DOM e sem regra de xadrez (só leem data-model.md › VisaoTabuleiro.legal e VisaoTabuleiro.blocked).
- [ ] T019 [P] [US1] Em `public/js/match-ui.js` (depois de T013): se a 013 ainda não trouxe, gancho opcional `texts.outcome(table, mySeat)` dentro da função pura já exportada `outcomeText(table, mySeat, texts)`, que já é usada no cartão da mesa, na lista de mesas do host e na demonstração (contracts/base-extensions.md › 4; mesmo contrato da 013); se já existe, nada muda aqui.
- [ ] T020 [US1] Criar `public/games/xadrez/client.js` (depois de T001, T016, T018 e T019): `mount(root, api)` com `createMatchUI(root, api, { createBoard, texts: { outcome } })` usando `outcomeLabel`; `createBoard()` → `{el, update(table, opts), destroy()}` com a estrutura de contracts/xadrez-ui.md › Estrutura do DOM (`.xz-wrap`, `.xz-side.xz-top`/`.xz-bottom` com capturadas conforme data-model.md › VisaoTabuleiro.captured, `.xz-board[role=group]` com 64 `button.xz-sq[data-sq]` na ordem de `squaresInViewOrder`, peças de `pieceSvg`, `.xz-actions`, `details.xz-moves` com pares numerados de data-model.md › VisaoTabuleiro.log, `.sr-only[aria-live=polite]`); comportamento de contracts/xadrez-ui.md › Comportamento (interativo só com `opts.canMove` e `legal`; avisos "Esta peça não tem lance agora.", mensagem do `blocked` e "Não é possível rocar agora."; promoção com Dama, Torre, Bispo e Cavalo ≥ 44 px e nome escrito; envio direto `opts.play({from, to, promo?})` — a prévia com "Confirmar" entra em T059; "Enviando…" sem lance otimista; recusa volta a `selected`); destaques estáticos de último lance e xeque conforme data-model.md › VisaoTabuleiro.last e VisaoTabuleiro.checkSq; folha incluída como no Jogo da Velha.
- [ ] T021 [P] [US1] Tokens de tabuleiro (depois de T004; research.md Decisão 16): usar só os nomes da 007 (`--board`, `--board-cell`, `--board-cell-alt`, `--board-line`, `--piece-light`, `--piece-light-edge`, `--piece-dark`, `--piece-dark-edge`, `--highlight-text`, `--highlight-soft`, `--accent-text`, `--danger-text`). **Se a 007 já estiver na `main`**, nada a criar (cor que faltar é proposta no contrato da 007). **Se não**, acrescentar os nomes que faltarem ao bloco de reserva do `:root` de `public/css/app.css` (criado pelo Reversi, 010 › T004, se ele já tiver chegado) com os valores escuros da 007; nunca criar nomes próprios como `--board-light` ou `--board-check`. Contraste medido em T058 e ajustado em T061.
- [ ] T022 [US1] Criar `public/games/xadrez/style.css` (depois de T020 e T021): só `var(--token)` sem valores de reserva fixos; tabuleiro quadrado inteiro de 320 px a tablet com lado `min(largura útil, altura útil)` (com `--topbar-h`, `--bottombar-h` e `--ingame-chrome-h`, como em `public/games/velha/`), até 560 px; casas claras/escuras; casas `--board-cell`/`--board-cell-alt`; peças `.pc-w` (preenchimento `--piece-light`, contorno `--piece-light-edge`) e `.pc-b` (preenchimento `--piece-dark`, contorno `--piece-dark-edge`); destaques com pista de forma além da cor (moldura de seleção, ponto em destino vazio, anel em captura, moldura no último lance, anel grosso + ícone no xeque); coordenadas discretas na borda; botões de `.xz-actions` ≥ 44 px; sem `:has()` no essencial; T011 verde.
- [ ] T023 [US1] Validar no navegador com `npm start` (quickstart.md › 4, sem relógio): host + duas abas de jogador + uma de espectador, partida com roque dos dois lados, *en passant*, promoção escolhendo a peça, xeque, mensagens de cravada e de xeque, mate e afogamento por posição preparada; revanche com cores invertidas; corrigir os defeitos em `public/core/games/xadrez.js` e `public/games/xadrez/`.

**Checkpoint**: T005–T014 verdes; partida completa entre duas abas, com espectador e host.

---

## Phase 4: User Story 2 - Empates, reivindicação, proposta e desistência (Priority: P1)

**Goal**: empates automáticos (material, quinta repetição, 75 lances) na ordem certa, reivindicação de
repetição tripla e 50 lances pelo jogador da vez, contagens visíveis, proposta de empate só na vez,
desistência com confirmação e resultado sempre com o motivo.

**Independent Test**: spec › US2 › Independent Test (posições e sequências preparadas para cada empate;
propor, recusar e aceitar entre dois aparelhos; desistir).

### Tests for User Story 2 ⚠️

- [ ] T024 [P] [US2] Testes de empate em `tests/xadrez.test.js` (seção "empates", escrever antes): material insuficiente nos 4 casos logo após a captura e casos parecidos que continuam; repetição tripla e quinta com direitos de roque e *en passant* diferentes (FR-015, data-model.md › ChavePosicao); 50 lances reivindicados e 75 automáticos com data-model.md › Estado.halfmove 99/100/149/150; mate no lance que completa os 75 e na quinta repetição vale como mate (ordem de data-model.md › Resultado); `{claim}` conforme data-model.md › Lance.claim aceito só com a condição e recusado com "Não é possível reivindicar empate agora."; `legalMoves` sem reivindicações; `viewFor` conforme data-model.md › VisaoTabuleiro.repCount, VisaoTabuleiro.toFifty, VisaoTabuleiro.toSeventyFive (fórmulas de research.md Decisão 6; `null` fora de 1–10; iguais para todos) e VisaoTabuleiro.claims (só para o assento da vez); `outcomeLabel` para `material`, `repeticao3`, `repeticao5`, `cinquenta`, `setentaCinco` e `acordo`.
- [ ] T025 [P] [US2] Testes da proposta de empate em `tests/match-draw-offer.test.js` com o "Rápido" (`quickRules` de `tests/match-fixtures.js` estendido dentro do teste): se a 013 ainda não trouxe o arquivo, criá-lo exatamente com os casos de `specs/013-damas/contracts/draw-offer.md` › Testes (resumo em contracts/base-extensions.md › 3: propor, aceitar → `{winner: null, reason: 'draw', detail: {cause: 'acordo'}}`, recusar, bloqueio até o próximo lance, recusa implícita pelo lance do adversário, pedido que sobrevive à reconexão, limpeza no fim e na revanche, proibido em mesa `cpu`/`demo`, fora da vez ("Você só pode propor empate na sua vez."), pedido duplicado, resposta de quem propôs, mensagens exatas da 013, eventos `drawOffer`/`drawDeclined`) conforme data-model.md › PedidoDeEmpate.drawOffer e PedidoDeEmpate.drawBlocked; se já existe, nada a acrescentar (o Xadrez não muda o contrato); Jogo da Velha sem `drawOffer` continua sem os campos na visão.
- [ ] T026 [P] [US2] Testes em `tests/xadrez-match.test.js` (seção "empates"): reivindicação passa pela ação `move` da base e encerra empatada no placar; proposta só na vez ("Você só pode propor empate na sua vez."); bloqueio até novo lance ("Seu pedido foi recusado; faça um lance antes de propor de novo."); aceite com `outcomeLabel` "Empate por acordo." lido de data-model.md › Resultado.detail.cause; contra o computador "Contra o computador não há proposta de empate." e reivindicação aceita; desistência → `resign` com vitória do adversário; pedido nunca passa para a revanche.
- [ ] T027 [P] [US2] Testes em `tests/match-ui.test.js`: se a 013 ainda não trouxe, `drawOfferUi(table, mySeat)` com os estados da interface (`hidden`, `can-offer`, `blocked`, `waiting`, `incoming`, `spectator`) a partir de data-model.md › VisaoMesa.drawOffer e VisaoMesa.drawBlocked, com `can-offer` só na vez do jogador (contrato da 013); se já existe, nada a acrescentar.

### Implementation for User Story 2

- [ ] T028 [US2] Em `public/core/games/xadrez.js` (depois de T024): empates automáticos depois de cada lance na ordem mate → afogamento → material → quinta repetição → 75 lances conforme data-model.md › Resultado.detail.cause e Estado.result; reivindicação conforme data-model.md › Lance.claim, Estado.reps e Estado.halfmove (sem entrar em Estado.log); `viewFor` com data-model.md › VisaoTabuleiro.repCount, VisaoTabuleiro.toFifty, VisaoTabuleiro.toSeventyFive e VisaoTabuleiro.claims; `rules.drawOffer = true`; `outcomeLabel` com os textos de empate de research.md Decisão 18.
- [ ] T029 [US2] Proposta de empate em `public/core/match/turn-game.js` (depois de T025): se a 013 ainda não trouxe, implementar a extensão completa de contracts/base-extensions.md › 3 (ações `offerDraw`/`answerDraw`, campos conforme data-model.md › PedidoDeEmpate.drawOffer e PedidoDeEmpate.drawBlocked na Partida e conforme data-model.md › VisaoMesa.drawOffer e VisaoMesa.drawBlocked só com `rules.drawOffer`, proposta só na vez, recusa implícita, limpeza em `finish`, `startMatch` e `dispose`, eventos `drawOffer` e `drawDeclined`, mensagens exatas da 013, aceite pelo `finish` existente); se já existe, nada muda aqui; nada muda para jogos sem a flag (`REASONS` e placar intactos).
- [ ] T030 [US2] Em `public/js/match-ui.js` (depois de T019, T027 e T029): se a 013 ainda não trouxe, a interface de `specs/013-damas/contracts/draw-offer.md` › Cliente comum sem mudança: `drawOfferUi`, botão "Propor empate" (≥ 44 px) só na vez do jogador (desativado com a dica "Faça um lance antes de propor de novo" quando bloqueado), aviso "X propõe empate" com "Aceitar empate" e "Recusar" (≥ 44 px) e `haptic()`, "Empate proposto, aguardando resposta" para quem propôs, "Empate proposto por X" para espectadores e host e "X recusou o empate." em `drawDeclined`; se já existe, nada muda aqui; sem botão em mesas `cpu`/`demo`; desistência com confirmação continua a da base.
- [ ] T031 [P] [US2] Estilos do pedido de empate em `public/css/app.css` (depois de T030, só se a 013 ainda não os trouxe): só tokens do tema, botões ≥ 44 px, sem quebrar a faixa de paisagem baixa da 005.
- [ ] T032 [US2] Em `public/games/xadrez/client.js` (depois de T020 e T028): botões "Reivindicar empate (repetição)" e "Reivindicar empate (50 lances)" só quando data-model.md › VisaoTabuleiro.claims vale `true`, com confirmação curta, enviando `opts.play({claim})` conforme data-model.md › Lance.claim; `p.xz-count` ("Faltam N lances para a regra dos 50 lances." / "… dos 75 lances.") a partir de data-model.md › VisaoTabuleiro.toFifty e VisaoTabuleiro.toSeventyFive, visível para jogadores, espectadores e host.
- [ ] T033 [US2] `npm test` completo (regressão de `velha*`, `bingo`, `match-*` e `match-load` sem mudança de resultado) e validação no navegador de quickstart.md › 6 item 2 (propor e recusar, propor de novo antes de jogar, aceitar, desistir, repetir 3 vezes e reivindicar); corrigir os defeitos em `public/core/games/xadrez.js`, `public/core/match/turn-game.js`, `public/js/match-ui.js` e `public/games/xadrez/client.js`.

**Checkpoint**: T024–T027 verdes; Jogo da Velha e Bingo sem mudança de comportamento; toda partida
entre pessoas termina pelas regras.

---

## Phase 5: User Story 3 - Relógio opcional (Priority: P2)

**Goal**: opção "Sem relógio"/5/10/15 min escolhida pelo host; relógio decidido pelo host como extensão
opcional da base, só em mesas entre pessoas; fim por tempo (com empate sem material para mate);
desconexão não pausa; destaque dos 30 s e décimos nos 10 s.

**Independent Test**: spec › US3 › Independent Test (5 min entre dois aparelhos; relógios trocam;
tempo zerado com e sem material de mate; desconexão com o relógio correndo).

### Tests for User Story 3 ⚠️

- [ ] T034 [US3] Em `tests/match-fixtures.js`: "Rápido" com `clock` opcional (`initialMs(options)` e `onTimeout` simples) e um contexto de relógio simulado (`now()` controlável e `setTimeout`/`clearTimeout` que disparam ao avançar o tempo), sem mudar o comportamento dos usos atuais.
- [ ] T035 [US3] Testes do relógio na base em `tests/match-clock.test.js` (novo, depois de T034, escrever antes): todos os itens de contracts/base-extensions.md › 1 com data-model.md › Relogio.initialMs, Relogio.remaining (nunca negativo), Relogio.running, Relogio.since e Relogio.timer — nada corre antes do 1º lance e o das pretas liga depois do 1º lance das brancas (FR-022); troca a cada lance; fim pelo timer com `onTimeout`; ação com o tempo zerado encerra e é recusada ("Seu tempo acabou."); `resign` aceito com tempo restante; desconexão não pausa e o tempo pode zerar antes dos 5 min; `claimWin` depois dos 5 min com tempo restante; revanche com o mesmo `initialMs`; fim por outro motivo, `endRound` e `dispose` cancelam o timer; mesas `cpu`/`demo` sem relógio; visão conforme data-model.md › VisaoMesa.clock (`remaining` descontado até `at`); Jogo da Velha sem `clock` na visão.
- [ ] T036 [P] [US3] Testes em `tests/xadrez.test.js` (seção "relógio"): `clock.initialMs` para cada valor de data-model.md › Opcoes.relogio (padrão e valor desconhecido → 0); `clock.onTimeout` → `tempoSemMate` quando o adversário tem só o rei e quando o adversário só tem bispos de uma cor e quem zerou só tem, no máximo, bispos dessa mesma cor; `tempo` nos demais casos, inclusive rei e cavalo contra rei e peão, rei e bispo contra rei e bispo da outra cor e rei e dois cavalos contra rei (posições de T003; contracts/xadrez-rules.md › Resultado; Assumptions da spec); `howTo` com e sem relógio; `outcomeLabel` para `tempo` (vencedor e perdedor) e `tempoSemMate`.
- [ ] T037 [P] [US3] Testes em `tests/match-ui.test.js`: `formatClock(ms)` puro e exportado (`"5:00"`, `"0:42"`, `"9,4"` abaixo de 10 s, nunca negativo, arredondamento que não mostra 0 antes de zerar) e a regra do destaque de 30 s (contracts/base-extensions.md › 5).
- [ ] T038 [P] [US3] Testes em `tests/xadrez-match.test.js` (seção "relógio"): Xadrez com `relogio: '5'` em mesa `pvp` tem `clock`; mesa contra o computador e demonstração não têm; reconexão recebe o tempo atual com o relógio correndo; tempo zerado durante a desconexão encerra na hora com `onTimeout`; revanche com o mesmo relógio.
- [ ] T039 [P] [US3] Testes em `tests/catalog-meta.test.js`: opção conforme data-model.md › Opcoes.relogio (`select`, valores `sem`/`5`/`10`/`15`, padrão `sem`, rótulos "Sem relógio", "5 min", "10 min", "15 min").

### Implementation for User Story 3

- [ ] T040 [US3] Relógio opcional em `public/core/match/turn-game.js` (depois de T029 e T035): `match.clock` só com `rules.clock`, mesa `pvp` e `initialMs(options) > 0`, conforme data-model.md › Relogio.initialMs, Relogio.remaining, Relogio.running, Relogio.since e Relogio.timer e as transições do data-model; tempo sempre calculado com `ctx.now()`; timer `ctx.setTimeout` reagendado a cada troca e cancelado no fim, em `endRound`, em `dispose` e quando a mesa sai; conferência do autor antes de `move`, `offerDraw` e `answerDraw`; visão conforme data-model.md › VisaoMesa.clock; nada muda para jogos sem `rules.clock`.
- [ ] T041 [US3] Em `public/core/games/xadrez.js` (depois de T028 e T036): `rules.clock` (`initialMs`, `onTimeout`) conforme data-model.md › Opcoes.relogio e Resultado.detail.cause (`tempo`, `tempoSemMate`); opção de relógio em `meta.options` (research.md Decisão 9); `howTo(options)` cita a escolha; `outcomeLabel` com os textos de tempo.
- [ ] T042 [US3] Relógios em `public/js/match-ui.js` (depois de T030 e T037): `formatClock` exportado; tempo em cada linha de assento quando a visão traz data-model.md › VisaoMesa.clock; contagem local só do relógio `running` a partir do instante de recebimento (1 s; 100 ms nos 10 s finais), parada quando `running` é `null`; moldura no relógio que corre; `.clock-low` com ícone e "Pouco tempo" anunciado uma vez; `role="timer"` com rótulo completo; o mesmo para espectadores, host e "Jogar também".
- [ ] T043 [P] [US3] Estilos do relógio em `public/css/app.css` (depois de T042): só tokens, moldura e `.clock-low` com pista por forma e texto, troca de número sem animação, legível em 320 px e na faixa de paisagem baixa.
- [ ] T044 [US3] Validar no navegador (quickstart.md › 4 com "5 min"): relógios andam e trocam nas três abas, destaque dos 30 s e décimos nos 10 s deixando um relógio de 5 min chegar ao fim, tempo zerado com e sem material de mate (adversário só com o rei), aba fechada com o relógio correndo; corrigir os defeitos em `public/core/match/turn-game.js`, `public/js/match-ui.js` e `public/core/games/xadrez.js`.

**Checkpoint**: T034–T039 verdes; jogos sem `rules.clock` sem mudança.

---

## Phase 6: User Story 4 - Jogar contra o computador e demonstração (Priority: P2)

**Goal**: computador próprio em três níveis, só lances legais, busca em partes que não trava o host,
limite de 5 s no difícil com prazo de parede e cancelamento, ordem dos níveis medida; demonstração no
host fora do placar.

**Independent Test**: spec › US4 › Independent Test (um jogador contra o computador em cada nível;
tempo no aparelho de referência; séries automáticas entre os níveis).

### Tests for User Story 4 ⚠️

- [ ] T045 [P] [US4] Testes do computador em `tests/xadrez-ai.test.js` (novo, escrever antes; < 30 s): todos os itens de research.md Decisão 13 › "No `npm test`" — lance sempre em `legalMoves` em 200 posições de partidas fácil × fácil (inclui roque, *en passant* e as 4 promoções com `promo`); táticas com 100% de acerto no médio e no difícil em 10 sementes (mate em 1, mate em 2 no difícil, peça de graça, dama atacada, promover) e mate mais curto no difícil; posições em que o único lance legal é um roque ou uma captura *en passant* → o computador o joga (prova que lê `castling` e `ep` do estado); nunca devolve `{claim}`; mesma semente → mesmo lance; estado congelado; contagem de nós ≤ data-model.md › NivelComputador.orcamento + 1 iteração de quiescência; `runSync` e `runSliced` devolvem o mesmo lance; prazo de parede de 50 ms devolve lance legal; `cancel()` e `signal.aborted` interrompem sem resolver; 4 partidas fácil × médio terminam pelas regras.
- [ ] T046 [P] [US4] Testes em `tests/match-cpu.test.js` (casos novos): `rules.ai.limitMs(level)` usado no lugar de `CPU_LIMIT_MS` e padrão 2 000 sem ele; `opts.timeLimitMs = limite − atraso − 300` e `opts.signal` repassados ao 5º argumento; cancelamento (fim, encerramento, revanche, saída, `cancelAll`) marca o sinal, chama `answer.cancel?.()` e ignora resposta tardia; demonstração mantém o passo fixo; Jogo da Velha inalterado.
- [ ] T047 [P] [US4] Testes em `tests/xadrez-match.test.js` (seção "computador"): `playCpu` em cada nível com cores sorteadas e sem relógio; resultado no placar `vsCpu` separado; demonstração com nível de cada lado não conta no placar e termina; com 8 jogadores em 4 mesas e uma contra o difícil, ações humanas das outras mesas processadas enquanto a busca corre, cada uma esperando no máximo uma fatia (SC-006).
- [ ] T048 [P] [US4] Criar `tests/xadrez-series.mjs` (fora do `npm test`; `node --test tests/xadrez-series.mjs`): séries de research.md Decisão 13 com `seeded`, `runSync`, sem prazo, cores alternadas — médio × fácil (N = 60), difícil × médio (N = 40), difícil × fácil (N = 20) com o mais forte ≥ 70% das decididas e ≥ 10 decididas; fácil × fácil com vitórias dos dois lados; limite de segurança de 1 200 meios-lances que **falha** o teste (SC-012) e confere que nenhuma partida passa de 150 meios-lances sem captura nem movimento de peão nem chega à sexta repetição; imprime vitórias, empates e o maior tempo de `choose` por nível; exige ≤ 50/250/1 100 ms no computador de desenvolvimento.

### Implementation for User Story 4

- [ ] T049 [US4] Implementar a avaliação em `public/core/games/xadrez-ai.js` (depois de T009 e T045): material, tabelas de posição escritas pelo projeto com interpolação por fase, par de bispos, peões dobrados, isolados e passados (research.md Decisão 11); material insuficiente → 0; importa só `xadrez-engine.js`.
- [ ] T050 [US4] Implementar a busca em `public/core/games/xadrez-ai.js` (depois de T049): negamax alfa-beta com aprofundamento iterativo, quiescência (capturas e promoções, "stand pat"), ordenação (TT, MVV-LVA, promoções, 2 matadores por profundidade), TT em `Map` por Zobrist (≤ 200 000 entradas, limpa a cada escolha), extensão de xeque, valores de mate por ply, repetição (`reps` e caminho) e `halfmove ≥ 100` valendo 0; níveis conforme data-model.md › NivelComputador.profundidade, NivelComputador.orcamento e NivelComputador.escolha; sorteios só com o `random` recebido; posição montada a partir de data-model.md › Estado.board, Estado.turn, Estado.castling, Estado.ep, Estado.halfmove e Estado.reps (não de `viewFor`, que não leva roque nem *en passant* — research.md Decisão 11).
- [ ] T051 [US4] Em `public/core/games/xadrez-ai.js` (depois de T050): busca como gerador nos nós com profundidade restante ≥ 3; `runSync(gen)` e `runSliced(gen, {sliceMs: 25})` com `MessageChannel` (ou `setTimeout(0)`) e mesmo resultado; prazo de parede (`opts.timeLimitMs`) que devolve o melhor lance da última iteração completa; cancelamento por `opts.signal` e `cancel()`; `choose(state, seat, level, random, opts)` → `Promise` com `.cancel()`; exportações `chooseSync(state, seat, level, random, {budget?})` e `benchmark()` (3 níveis em 12 posições fixas com `runSliced`, maior tempo por nível) — research.md Decisões 12 e 13.
- [ ] T052 [US4] Extensão em `public/core/match/cpu.js` (depois de T046): limite por nível de `rules.ai.limitMs?.(level)` (padrão `CPU_LIMIT_MS`); 5º argumento `{timeLimitMs, signal}` com `signal = {aborted: boolean}`; ao cancelar, marca o sinal e chama `answer.cancel?.()`; rede de segurança da jogada sorteada mantida para os outros jogos (contracts/base-extensions.md › 2).
- [ ] T053 [US4] Em `public/core/match/turn-game.js` (depois de T040 e T052): repassar os cancelamentos de mesa (fim, encerramento pelo host, revanche, saída, mesa que sai da sessão) ao executor de `cpu.js`, garantindo que nenhuma busca continue depois do fim; T046 e T047 verdes.
- [ ] T054 [US4] Em `public/core/games/xadrez.js` (depois de T041 e T051): `ai: { levels: ['facil','medio','dificil'], limitMs, choose }` com `limitMs` conforme data-model.md › NivelComputador.limitMs; T045 verde.
- [ ] T055 [US4] Calibrar com `node --test tests/xadrez-series.mjs` (depois de T048 e T054): ajustar data-model.md › NivelComputador.profundidade, NivelComputador.orcamento e NivelComputador.escolha só nos sentidos permitidos por research.md Decisão 13 até as séries e os tempos do computador de desenvolvimento passarem; fixar os valores em `public/core/games/xadrez-ai.js` e no teste, e anotar em "Notas" deste `specs/019-xadrez/tasks.md` (valores finais, vitórias/empates/decididas por série, maiores tempos, tempo total do `npm test` comparado com T004).
- [ ] T056 [US4] Validar no navegador (quickstart.md › 4): uma partida contra o computador em cada nível (difícil respondendo sem travar a outra mesa aberta em outra aba), reivindicação e desistência contra o computador, sem "Propor empate", demonstração difícil × fácil aberta e fechada pelo host; corrigir os defeitos em `public/core/games/xadrez-ai.js`, `public/core/match/cpu.js` e `public/games/xadrez/client.js`.

**Checkpoint**: T045–T047 verdes; séries de T048 verdes; jogar contra o computador e abrir a
demonstração funcionam.

---

## Phase 7: User Story 5 - Tabuleiro confortável em qualquer celular, tema e movimento (Priority: P3)

**Goal**: selecionar e confirmar com casa < 44 px, paisagem baixa, cores só do tema com contraste
medido, animações curtas sob as regras do app, leitor de tela.

**Independent Test**: spec › US5 › Independent Test (320×568, paisagem baixa, temas claro e escuro,
"reduzir movimento" ligado, leitor de tela).

### Tests for User Story 5 ⚠️

- [ ] T057 [P] [US5] Cenários do Xadrez em `tests/e2e/layout.mjs` (escrever antes, sem mudar os existentes): jogador, host e "Jogar também" em 320×568, 360×740, 568×320, 740×360 e tablet — tabuleiro inteiro junto da vez, sem rolagem horizontal, controles fora do tabuleiro (Confirmar, Cancelar, promoção, reivindicar, propor empate, desistir, lista de lances, relógios) ≥ 44 px; em 320×568, toque em peça e destino mostra a prévia e nada é enviado antes de "Confirmar" (destino enviado = destino confirmado; "Cancelar" limpa); em tablet, envio direto; promoção com 4 botões ≥ 44 px sem cobrir os relógios; com `reducedMotion: 'reduce'` (e "Reduzir animações", se a 008 existir), `document.getAnimations()` vazio depois de um lance; capturas em `tests/e2e/out/` nos dois temas quando a 007 existir (senão, no tema atual).
- [ ] T058 [P] [US5] Testes de tema em `tests/xadrez-theme.test.js` (novo, escrever antes): lê os tokens de tabuleiro de `public/css/app.css` (nos dois blocos de tema, se a 007 existir) e aplica a luminância da WCAG — peça × casa (4 pares, contando o contorno) e peça × peça ≥ 3:1, textos sobre o tabuleiro ≥ 4,5:1 (SC-010); se a 007 tiver tabela de pares no teste dela, acrescentar os pares lá e aqui só conferir que o CSS/JS do jogo não tem cor literal.

### Implementation for User Story 5

- [ ] T059 [US5] Em `public/games/xadrez/client.js` (depois de T032 e T057): medir a casa (`getBoundingClientRect().width / 8`) ao montar e a cada mudança de tamanho (`ResizeObserver`, com `resize` de reserva) conforme data-model.md › EstadoCliente.needsConfirm; com prévia, estado `preview` conforme data-model.md › EstadoCliente.estado (peça desenhada no destino, capturada marcada, origem esmaecida, barra "Confirmar"/"Cancelar" em `.xz-actions`); `sending` até a visão nova ou a recusa; descartar seleção, prévia e promoção a cada visão nova, reconexão e troca de mesa (spec › Edge Cases).
- [ ] T060 [US5] Em `public/games/xadrez/style.css` (depois de T059): tabuleiro que "vaza" o cartão em retrato estreito (`margin-inline: calc(50% − 50vw)` menos áreas seguras, ~312 px em 320 px — research.md Decisão 15); bloco de paisagem baixa (faixa LS da 005) com o lado = altura útil, tabuleiro à esquerda e lados, relógios, ações e lista à direita, roláveis na vertical; funcionamento dentro de `.host-pane` e `.host-play-pane`; miniatura não tocável na lista de mesas do host.
- [ ] T061 [US5] Tema em `public/css/app.css` e `public/games/xadrez/style.css` (depois de T021, T058 e T060): se a 007 já estiver na `main`, conferir os nomes da 007 nos dois temas (o bloco de reserva de T021 sai, porque a 007 o absorve); senão, manter o bloco de reserva de T021; ajustar até T058 e as medidas de T057 passarem nos temas disponíveis; cada peça reconhecível pela forma nas duas cores (FR-033).
- [ ] T062 [US5] Animações em `public/games/xadrez/client.js` e `public/games/xadrez/style.css` (depois de T059 e T061): só quando data-model.md › VisaoTabuleiro.last muda com o tabuleiro já na tela na mesma mesa (`fresh`) — se a 008 estiver na `main`, "deslocar peça" (no roque, rei e torre juntos), "capturar" e "destacar" no rei em xeque, respeitando "Reduzir animações"; senão, FLIP local de 180 ms, captura com `opacity` em 120 ms e pulso de 2 × 300 ms, dentro de `@media (prefers-reduced-motion: no-preference)` e fora de `[data-motion="reduce"]` (research.md Decisão 17); só `transform`/`opacity`; nada na primeira pintura, reconexão ou troca de mesa; visão nova termina a animação no estado final; nada atrasa a próxima ação.
- [ ] T063 [US5] Acessibilidade em `public/games/xadrez/client.js` (depois de T062): rótulo do tabuleiro ("Tabuleiro de xadrez, você joga de brancas/pretas"); `aria-label` de cada casa com `squareLabel` + sufixos de contracts/xadrez-ui.md › Acessibilidade; ordem de foco igual à visual; região `aria-live` anunciando `moveAnnouncement`, xeque, pedido de empate recebido e resultado com motivo; botões com texto visível.
- [ ] T064 [US5] Rodar `node tests/e2e/layout.mjs` (cenários de T057 e todos os anteriores, garantias da 005 e da 006 incluídas) e `node --test tests/xadrez-theme.test.js`; corrigir os defeitos em `public/games/xadrez/` e `public/css/app.css`.

**Checkpoint**: T057 e T058 verdes; pronto para o emulador.

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: documentação, validação completa, build, medição no aparelho, revisão, versão e entrega.

- [ ] T065 [P] Atualizar `README.md`: Xadrez na lista de jogos (regras oficiais completas, empates automáticos e reivindicados, proposta de empate, relógio opcional de 5/10/15 min, computador em três níveis e demonstração, selecionar e confirmar em celulares pequenos).
- [ ] T066 [P] Documentar as extensões nos contratos: `rules.clock`, `rules.ai.limitMs` e o 5º argumento de `choose` em `specs/003-jogos-classicos/contracts/turn-rules.md`; `clock` na visão da mesa e o lance de reivindicação em `specs/003-jogos-classicos/contracts/match-protocol.md` (apontando para `specs/019-xadrez/contracts/base-extensions.md`); se a 013 ainda não documentou a proposta de empate, a seção dela apontando para `specs/013-damas/contracts/draw-offer.md` (como na T042 da 013); Xadrez entre os jogos verificados pelo E2E em `specs/001-central-jogos-bingo/contracts/game-plugin.md`; atualizar `specs/019-xadrez/contracts/xadrez-rules.md`, `specs/019-xadrez/contracts/xadrez-ui.md` e `specs/019-xadrez/data-model.md` com os nomes exportados e os valores finais de T055.
- [ ] T067 Rodar `npm test` e `node tests/e2e/layout.mjs` completos; corrigir os defeitos em qualquer arquivo; conferir que o tempo do `npm test` continua próximo da linha de base de T004 (perft e IA < 30 s cada).
- [ ] T068 Rodar a série completa `node --test tests/xadrez-series.mjs` na versão final da IA e anotar em "Notas" deste `specs/019-xadrez/tasks.md` vitórias, empates, porcentagem das decididas por série e os maiores tempos (SC-005, SC-012).
- [ ] T069 `npm test`, `npx cap sync android`, `android/gradlew.bat assembleDebug` (assinado com a chave fixa) e emulador (celular e tablet, retrato e paisagem, com e sem "reduzir movimento"; host com "Jogar também" sentado numa mesa; jogador pelo navegador): percorrer quickstart.md › 4 e 6 no que o emulador permite, instalando por cima da versão anterior sem desinstalar; capturas em `tests/e2e/out/`.
- [ ] T070 Medição no aparelho host de referência (quickstart.md › 3, SC-004; requer o celular de referência conectado por USB): `benchmark()` pelo `chrome://inspect` com fácil e médio ≤ 1 100 ms e difícil ≤ 4 100 ms, e demonstração difícil × difícil por 40 lances sem lance acima de ~5 s; se falhar, reduzir orçamentos (research.md Decisão 13), repetir T068 e esta tarefa; anotar o modelo do aparelho e os números em "Notas" deste `specs/019-xadrez/tasks.md`.
- [ ] T071 Revisão independente (código + E2E + capturas + números de T068 e T070) com foco em autoridade do host (nenhuma regra no cliente; `legal`/`blocked`/`claims` só para o assento da vez; relógio só do host), extensões da base opcionais sem efeito nos outros jogos, busca que não trava o host e é cancelada no fim, cores só por tokens do tema, animação só do lance novo e nenhum conteúdo de terceiros (`LICENSE` inalterado), cobrindo `public/core/games/xadrez*.js`, `public/core/match/`, `public/js/match-ui.js`, `public/css/app.css` e `public/games/xadrez/`; corrigir os achados e repetir `npm test`.
- [ ] T072 Versão 3.x.0 (MINOR seguinte à última entregue; research.md Decisão 24) em `package.json`, `package-lock.json`, `public/core/api.js` (`VERSION`) e `android/app/build.gradle` (`versionCode` = o seguinte ao instalado, `versionName`); `tests/app-version.test.js` verde; `PENDENCIAS.md` (P9: Xadrez entregue em teste, fechando os jogos da 003; achados abertos; resolvidos com data; linha no Histórico com as séries de T068 e a medição de T070; o início do relógio (primeiro lance das brancas livre, FR-022) e o critério de "sem material para mate" no tempo esgotado (spec › Assumptions) para o dono revisar no teste em aparelho — research.md Decisão 9); commit sem dados pessoais nem links de sessão (hooks `pre-commit` e `commit-msg`), CI verde **com a conferência do certificado** do APK e release `v3.x.0-teste` como pré-lançamento.
- [ ] T073 Dono do produto: instalar a 3.x.0 por cima da anterior e validar quickstart.md › 6 em **2 aparelhos reais** (SC-013, e SC-003 e SC-008 no mesmo roteiro): uma pessoa que sabe xadrez e nunca usou a central faz o primeiro lance em < 1 min a partir do lobby, sem ajuda (SC-008); lance visível no outro aparelho e na tela do host em < 1 s (SC-003); partida completa sem relógio entre os dois celulares (roque, *en passant*, promoção), proposta de empate (recusar, propor de novo, aceitar), desistência, reivindicação por repetição, relógio de 5 min (30 s, 10 s, desconexão e volta), uma partida contra o computador em cada nível, revanche com cores invertidas e mesmo relógio, leitura do tabuleiro em 320 px (ou o menor aparelho) com "Confirmar" e em paisagem baixa, temas claro e escuro (se a 007 existir) e "reduzir movimento"; registrar o resultado em `PENDENCIAS.md`; só depois marcar o Xadrez como concluído na P9 (até lá, o release continua como teste).

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: sem dependências; T001, T002 e T003 em paralelo (T002 reaproveita o cavalo de
  T001); T004 antes de T019, T021, T025 e T029 (decide reuso das irmãs).
- **Foundational (Phase 2)**: depois de T003. T005 e T006 em paralelo; T007 → T008 → T009 (mesmo
  arquivo). Bloqueia todas as histórias.
- **US1 (Phase 3)**: depois da Phase 2. Testes T010–T014 em paralelo; T015 → T016 → T017; T018, T019
  e T021 em paralelo entre si e com T015; T020 depois de T001, T016, T018 e T019; T022 depois de T020
  e T021; T023 por último.
- **US2 (Phase 4)**: depois de T016 (mesmo `xadrez.js`) e T020 (cliente). T024–T027 em paralelo; T029
  (base) independe do Xadrez e pode começar logo após T025.
- **US3 (Phase 5)**: depois da US2 na base (T029, mesmo `turn-game.js`; a conferência do relógio
  cobre `offerDraw`/`answerDraw`) e de T028 (mesmo `xadrez.js`). T034 → T035; T036–T039 em paralelo.
- **US4 (Phase 6)**: depois da Phase 2 e de T028 — as séries e as partidas fácil × médio só terminam
  graças aos empates automáticos da US2. T045–T048 em paralelo; T049 → T050 → T051; T052 → T053
  (depois de T040); T054 depois de T041 e T051; T055 depois de T048 e T054.
- **US5 (Phase 7)**: depois de T032 (mesmo `client.js`) e T022; T057 e T058 em paralelo.
- **Polish (Phase 8)**: depois de todas as histórias; T068 depois de T055; T070 depois de T069;
  T072 depois de T067, T068, T070 e T071; T073 é a última e fecha a feature.

### Arquivos compartilhados (um de cada vez)

- `public/core/games/xadrez-engine.js`: T007 → T008 → T009.
- `public/core/games/xadrez.js`: T015 → T016 → T028 → T041 → T054.
- `public/core/games/xadrez-ai.js`: T049 → T050 → T051 → T055.
- `public/core/match/turn-game.js`: T029 → T040 → T053.
- `public/js/match-ui.js`: T019 → T030 → T042.
- `public/css/app.css`: T021 → T031 → T043 → T061.
- `public/games/xadrez/client.js`: T020 → T032 → T059 → T062 → T063.
- `public/games/xadrez/style.css`: T022 → T060 → T061 → T062.
- `tests/xadrez.test.js`: T010 → T024 → T036. `tests/xadrez-match.test.js`: T014 → T026 → T038 →
  T047. `tests/match-ui.test.js`: T013 → T027 → T037. `tests/catalog-meta.test.js`: T011 → T039.

### User Story Dependencies

- **US1 (P1)**: só a fundação. É o MVP.
- **US2 (P1)**: usa as regras e o cliente da US1; a proposta de empate na base (T025, T029) é
  independente do Xadrez e testada com o "Rápido".
- **US3 (P2)**: usa as regras da US1 e a extensão de proposta de empate da US2 (a conferência do
  relógio cobre as ações de empate); o relógio na base é testado sozinho com o "Rápido".
- **US4 (P2)**: usa o motor, as regras da US1 e os empates automáticos da US2 (término garantido);
  independe do relógio (mesas `cpu` não têm relógio), mas T053 vem depois de T040 por compartilhar
  `turn-game.js`.
- **US5 (P3)**: usa o cliente da US1 e os controles da US2 e da US3.

### Within Each User Story

- Testes primeiro e falhando; motor → regras → registro → base → cliente → estilos → validação manual.

### Parallel Opportunities

```text
Fase 1:  T001 pieces.js | T002 icon.svg | T003 xadrez-fixtures.js
Fase 2:  T005 xadrez-engine.test.js | T006 xadrez-perft.test.js
US1:     T010 xadrez.test.js | T011 catalog-meta.test.js | T012 xadrez-selection.test.js
         | T013 match-ui.test.js | T014 xadrez-match.test.js
         T018 selection.js | T019 match-ui.js | T021 app.css   (em paralelo com T015 xadrez.js)
US2:     T024 xadrez.test.js | T025 match-draw-offer.test.js | T026 xadrez-match.test.js | T027 match-ui.test.js
US3:     T036 xadrez.test.js | T037 match-ui.test.js | T038 xadrez-match.test.js | T039 catalog-meta.test.js
US4:     T045 xadrez-ai.test.js | T046 match-cpu.test.js | T047 xadrez-match.test.js | T048 xadrez-series.mjs
US5:     T057 e2e/layout.mjs | T058 xadrez-theme.test.js
Polish:  T065 README.md | T066 contratos
```

---

## Parallel Example: User Story 1

```text
# Testes da US1 juntos (arquivos diferentes):
Task: "T010 Testes das regras em tests/xadrez.test.js"
Task: "T011 Testes do catálogo em tests/catalog-meta.test.js"
Task: "T012 Testes da seleção em tests/xadrez-selection.test.js"
Task: "T013 Testes de texts.outcome em tests/match-ui.test.js"
Task: "T014 Testes da integração em tests/xadrez-match.test.js"

# Implementação em paralelo:
Agente A: T015 → T016 → T017   (public/core/games/xadrez.js, index.js)
Agente B: T018                 (public/games/xadrez/selection.js)
Agente C: T019 → T021          (public/js/match-ui.js, public/css/app.css)
Depois:   T020 → T022 → T023   (client.js, style.css, validação)
```

## Parallel Example: depois da US1

```text
Agente A (regras e cliente):  T024 → T028 → T032 → T033 → T036 → T041
Agente B (base):              T025 ∥ T027 → T029 → T030 → T031 → T034 → T035 → T040 → T042 → T043
Agente C (computador):        T045 ∥ T048 → T049 → T050 → T051   (T054 e T055 depois de T041;
                                                                   T052 → T053 depois de T040)
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Phase 1 + Phase 2 → motor provado pelo perft (SC-002) e pelas posições preparadas.
2. US1 → Xadrez entre duas pessoas, com espectadores, revanche, último lance, xeque, mate e
   afogamento.
3. **STOP and VALIDATE**: T023 no navegador; `npm test` verde.
4. A US2 (também P1) vem logo em seguida e é obrigatória antes de qualquer release: sem os empates
   automáticos, partidas podem não terminar e prender a fila do "quem ganha fica".

### Incremental Delivery

1. US1 (regras e partida) → US2 (empates, reivindicação, proposta, desistência) → US3 (relógio) →
   US4 (computador e demonstração) → US5 (confirmar em telas pequenas, paisagem, tema, movimento,
   leitor de tela).
2. Cada história mantém verdes os testes anteriores, a regressão do Jogo da Velha e do Bingo e as
   garantias de layout da 005/006.
3. Release 3.x.0 como teste e validação em 2 aparelhos reais (T073); só então a P9 marca o Xadrez como
   concluído.

### Parallel Team Strategy

1. Todos: Setup + Foundational (o motor é o caminho crítico).
2. Depois da US1: um agente nas regras e no cliente, outro nas extensões da base (proposta de empate,
   relógio, executor do computador), outro no computador (ver "Parallel Example: depois da US1").
3. US5 e o polimento ficam com quem cuida do cliente, por compartilharem `client.js` e `style.css`.

---

## Notes

- [P] = arquivos diferentes, sem dependência de tarefa incompleta; [USn] = história da spec.
- Nenhuma tarefa adiciona dependência de runtime (constituição IV) nem conteúdo de terceiros
  (constituição V); o `LICENSE` não muda.
- Todo commit atualiza `PENDENCIAS.md` (regra do repositório); mensagens sem dados pessoais nem links
  de sessão.
- Anotações de T004, T017, T055, T068 e T070 entram abaixo durante a implementação.
