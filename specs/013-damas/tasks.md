---
description: "Lista de tarefas da feature 013 (Damas sobre a base de partidas da 3.1.0)"
---

# Tasks: Damas

**Input**: Design documents from `/specs/013-damas/`

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md),
[data-model.md](./data-model.md), [contracts/damas-rules.md](./contracts/damas-rules.md),
[contracts/draw-offer.md](./contracts/draw-offer.md), [contracts/damas-ui.md](./contracts/damas-ui.md),
[quickstart.md](./quickstart.md)

**Tests**: incluídos — a constituição (princípio VI) exige `node --test` para regras, computador e
protocolo; SC-001, SC-003, SC-004 e SC-009 são medidos por testes automáticos; SC-006, SC-007 e SC-008,
pelo E2E de layout (`tests/e2e/layout.mjs`, fora do `npm test`). Em cada fase, os testes vêm **antes**
e devem falhar até a implementação.

**Organization**: uma fase por história da spec, na ordem de prioridade: **US1** partida oficial entre
duas pessoas (P1), **US2** variante caseira (P2), **US3** computador e demonstração (P2), **US4**
empates, desistência e fim claro (P2), **US5** tabuleiro confortável, tema e movimento (P3).

**Dependências externas**: spec 003 (base de partidas, pronta na 3.1.0) e spec 006 (metadados do
plugin, prontos). As specs [007](../007-tema-claro-escuro/spec.md) (tema) e
[008](../008-animacoes/spec.md) (animações) **não bloqueiam**: T019, T047 e T048 dizem o que fazer com
e sem elas.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: pode rodar em paralelo (arquivos diferentes, sem dependência de tarefa incompleta)
- **[Story]**: história da spec atendida (US1–US5)
- Citações de campos: `data-model.md › Entidade.campo`, com estes nomes para as seções do
  [data-model.md](./data-model.md): **Casa** (Casa e coordenadas), **Peça**, **EstadoDamas**,
  **Lance**, **LanceLegal**, **LanceAplicado**, **Contadores** (Contadores de empate), **Resultado**,
  **PropostaDeEmpate** (Proposta de empate), **OpcoesDoJogo** (Opções do jogo), **Visao** (Visão do
  tabuleiro) e **Selecao** (Seleção no cliente). O data-model é a fonte canônica das regras de cada
  campo; as tarefas só citam.

## Path Conventions

Projeto único (plan.md › Structure Decision): regras em `public/core/games/damas-engine.js`,
`public/core/games/damas-ai.js` e `public/core/games/damas.js` (só este registrado em
`public/core/games/index.js`); proposta de empate em `public/core/match/turn-game.js`; interface comum
em `public/js/match-ui.js`; cliente em `public/games/damas/`; testes em `tests/` (`node --test`); E2E em
`tests/e2e/layout.mjs`.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: arte, posições de teste compartilhadas e linha de base.

- [ ] T001 [P] Criar `public/games/damas/icon.svg`: arte própria (duas peças sobrepostas, uma com coroa), mesmo viewBox e traço dos ícones de `public/games/velha/`, cores só da paleta (navy, orange, sun, cream), `<title>` "Damas"; nada de terceiros (constituição V).
- [ ] T002 [P] Criar `tests/damas-fixtures.js`: descrições textuais de posições preparadas (um diagrama 8×8 por string, fileira 8 em cima, com `b`/`B`/`p`/`P`/`.` conforme data-model.md › Peça.caractere e casas escuras conforme data-model.md › Casa.escura) para todos os casos do SC-001 listados em quickstart.md › Automático (captura obrigatória, captura para trás, captura múltipla, peça pulada bloqueando, lei da quantidade com 1×3 e com dois máximos iguais, dama voadora, dama de uma casa, promoção ao fim e passagem pela última fileira no meio, sem peças, sem lances, final 2×1 e 1×1); `deepFreeze(obj)`; reexportar `seeded` de `tests/match-fixtures.js`.
- [ ] T003 Rodar `npm test` e `node tests/e2e/layout.mjs` na 3.2.2 sem nenhuma mudança e anotar em "Notas" no fim deste `specs/013-damas/tasks.md` a linha de base (testes, falhas conhecidas, tempo total do `npm test`), usada para conferir que a série curta do computador não pesa o `npm test`.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: o motor puro (`damas-engine.js`), fonte única de verdade das regras para o módulo de
regras, o computador e os testes (research.md Decisões 1–3 e 5).

**⚠️ CRITICAL**: nenhuma história começa antes desta fase.

- [ ] T004 [P] Testes do motor em `tests/damas.test.js` (seção "motor", escrever antes, devem falhar): `isDark`, `coord`, `square` e `START_BOARD` conforme data-model.md › Casa.índice, Casa.escura, Casa.coordenada e EstadoDamas.board; `positionFrom` com as posições de `tests/damas-fixtures.js`; `generateMoves(board, side, variant)` nas duas variantes conforme data-model.md › LanceLegal.from, LanceLegal.path, LanceLegal.captured, LanceLegal.promotes e o "Conjunto legal" (pedra para a frente; captura para trás; captura múltipla só como sequência completa; peça pulada continua bloqueando e não é pulada de novo; casa de origem livre durante o lance; dama voadora com pouso em qualquer casa livre depois da peça na oficial; dama de uma casa na caseira; só capturas quando há captura; só máximos na oficial; todas as completas na caseira; promoção só ao fim; pedra que pousa na última fileira no meio da sequência continua como pedra); `applyToBoard` retira `captured` só ao fim; `positionKey(board, next)`.
- [ ] T005 [P] Testes dos contadores do motor em `tests/damas-draws.test.js` (seção "motor", escrever antes): `advance(state, lance)` atualiza data-model.md › EstadoDamas.seen (posição inicial conta 1; zera em lance irreversível), EstadoDamas.kingMoves (soma em meio-lance só de dama sem captura; zera em movimento de pedra ou captura), EstadoDamas.endgame (entra em `0` na configuração de final de damas; recomeça em captura dentro dela; `null` fora), EstadoDamas.plies, EstadoDamas.next e EstadoDamas.lastMove conforme data-model.md › LanceAplicado.seat, LanceAplicado.captured e LanceAplicado.promoted; `drawCause(state)` devolve `'repeticao'` na 3ª ocorrência com o mesmo lado na vez (e não com o lado trocado), `'damas-20'` com `kingMoves = 40`, `'final-damas'` com `endgame = 10`, senão `null` (conforme data-model.md › Resultado.detail.cause); `advance` não muda o estado recebido (estado congelado).
- [ ] T006 Implementar em `public/core/games/damas-engine.js` (depois de T004): `START_BOARD`, `isDark(i)`, `coord(i)`, `square(coord)`, `positionKey(board, next)` e `positionFrom(desc)` conforme data-model.md › Casa.índice, Casa.escura, Casa.coordenada, Peça.caractere e EstadoDamas.board; só APIs comuns ao navegador e ao Node (sem dependências).
- [ ] T007 Implementar `generateMoves(board, side, variant)` em `public/core/games/damas-engine.js` (depois de T006): busca em profundidade de capturas nas 4 diagonais (research.md Decisão 3), devolvendo itens conforme data-model.md › LanceLegal.from, LanceLegal.path, LanceLegal.captured e LanceLegal.promotes; filtro da lei da quantidade só para data-model.md › EstadoDamas.variant = `'oficial'`; geração de uma posição em < 1 ms (plan.md › Performance Goals).
- [ ] T008 Implementar `applyToBoard(board, lance)`, `advance(state, lance)` e `drawCause(state)` em `public/core/games/damas-engine.js` (depois de T005 e T007): estado novo a cada chamada, atualizando data-model.md › EstadoDamas.seen, EstadoDamas.kingMoves, EstadoDamas.endgame, EstadoDamas.plies, EstadoDamas.next e EstadoDamas.lastMove (forma de data-model.md › LanceAplicado.seat, LanceAplicado.captured, LanceAplicado.promoted); `drawCause` exportado porque o computador também o usa (research.md Decisão 11), como já está na tabela "Arquivos" de contracts/damas-rules.md.

**Checkpoint**: T004 e T005 verdes; o motor gera e aplica lances completos nas duas variantes.

---

## Phase 3: User Story 1 - Partida de Damas entre duas pessoas na regra oficial (Priority: P1) 🎯 MVP

**Goal**: Damas no catálogo, variante oficial (padrão), lance validado no host, tabuleiro orientado pelo
assento, seleção por pousos em ordem, último lance destacado, fim por vitória ou empate automático com
o motivo.

**Independent Test**: spec › US1 › Independent Test (host + 2 jogadores, uma partida oficial até o fim
com captura obrigatória, múltipla, lei da quantidade, promoção e dama voadora; lance visível em < 1 s).

### Tests for User Story 1 ⚠️

- [ ] T009 [P] [US1] Testes das regras em `tests/damas.test.js` (seção "regras — oficial", escrever antes): `rules.init` conforme data-model.md › EstadoDamas.variant (padrão e valor desconhecido → `'oficial'`), EstadoDamas.board, EstadoDamas.next (sempre 0), EstadoDamas.seen; `turn`; `applyMove` aceita só lances iguais (mesmo `from` e `path`) a um item de `legalMoves` conforme data-model.md › Lance.from e Lance.path, ignora campos extras e recusa com cada mensagem de contracts/damas-rules.md › Erros, **na ordem** da tabela, sem mudar o tabuleiro; `outcome` na ordem sem peças → sem lances → repetição → 20 lances → final de damas conforme data-model.md › Resultado.winner, Resultado.reason e Resultado.detail.cause (vitória "sem lances" logo no início da vez); `viewFor` conforme data-model.md › Visao.variant, Visao.board, Visao.next, Visao.lastMove, Visao.mustCapture e Visao.moves (só para `seat === next`; `[]` para o outro e para `null`; sem referências do estado); coerência `legalMoves` × `applyMove` amostrada em 200 posições aleatórias com `seeded`; `applyMove` e `viewFor` com estado congelado; `howTo({variant:'oficial'})` com os tópicos de contracts/damas-rules.md › Como jogar.
- [ ] T010 [P] [US1] Testes do catálogo em `tests/catalog-meta.test.js`: Damas presente com `playersLabel` "Em duplas por mesa ou contra o computador", `shortDescription` ≤ 90 caracteres terminando em ponto, `color` da paleta sem repetir a dos vizinhos no catálogo, opção conforme data-model.md › OpcoesDoJogo.variant (`select`, valores `oficial`/`caseira`, padrão `oficial`, `description` em cada escolha); `public/games/damas/style.css` sem nenhuma cor literal (hex, `rgb(`/`rgba(`/`hsl(`, nomes de cor CSS) — research.md Decisão 13.
- [ ] T011 [P] [US1] Testes da seleção em `tests/damas-selection.test.js` (novo, escrever antes): `playable(moves)`, `nextLandings(moves, from, path)`, `jumpedSoFar(moves, from, path)` e `completeMove(moves, from, path)` conforme data-model.md › LanceLegal.path e LanceLegal.captured, incluindo duas sequências que passam pelas mesmas casas (lance só completo quando único) e um caminho que é prefixo de outro; `needsConfirm(43) === true`, `needsConfirm(44) === false`; transições de data-model.md › Selecao.estado (`idle` → `picking` → `preview`/envio; Cancelar → `idle`; outra peça jogável recomeça).
- [ ] T012 [P] [US1] Testes em `tests/match-ui.test.js`: a função pura já exportada `outcomeText(table, mySeat, texts)` passa a usar `texts.outcome(table, mySeat)` quando ele existe e devolve texto, e mantém o texto atual quando devolve `null` ou quando o gancho não existe (Jogo da Velha e `texts.draw` sem mudança de texto; testes atuais de `outcomeText` intactos).

### Implementation for User Story 1

- [ ] T013 [US1] Implementar `rules` em `public/core/games/damas.js` (depois de T008 e T009): `id`, `seats: 2`, `seatLabels: ['Brancas','Pretas']`, `init(options, random)` conforme data-model.md › EstadoDamas.variant, EstadoDamas.board, EstadoDamas.next, EstadoDamas.lastMove, EstadoDamas.seen, EstadoDamas.kingMoves, EstadoDamas.endgame e EstadoDamas.plies; `turn`; `legalMoves`; `applyMove` com a ordem de verificação de research.md Decisão 4 (a mensagem da caseira fica para T022); `outcome` usando `drawCause` do motor, conforme data-model.md › Resultado.detail.cause; `viewFor` conforme data-model.md › Visao.variant, Visao.board, Visao.next, Visao.lastMove, Visao.mustCapture e Visao.moves (o campo `counters` entra em T037). Sem `drawOffer` ainda (T037).
- [ ] T014 [US1] Em `public/core/games/damas.js` (depois de T013): `howTo(options)` da oficial (texto próprio, sem copiar regulamento), `meta` exatamente como contracts/damas-rules.md › `meta` (opção conforme data-model.md › OpcoesDoJogo.variant) e `create = createTurnBasedGame(rules, meta)`.
- [ ] T015 [US1] Registrar `damas` em `public/core/games/index.js` (depois de T014) na posição pela ordem das specs (depois do Quiz 012 ou do último jogo de número menor já registrado; `specs/ROADMAP-007-019.md`); se a ordem final puser outro `cream` ao lado, trocar `meta.color` (regra da 006) e manter T010 verde.
- [ ] T016 [P] [US1] Implementar `public/games/damas/selection.js` (depois de T011): `playable`, `nextLandings`, `jumpedSoFar`, `completeMove` e `needsConfirm(cellPx)` como funções puras, sem DOM e sem regra de jogo (só leem data-model.md › Visao.moves).
- [ ] T017 [P] [US1] Em `public/js/match-ui.js` (depois de T012): gancho opcional `texts.outcome(table, mySeat)` dentro do `outcomeText` existente (research.md Decisão 15); sem o gancho, comportamento atual.
- [ ] T018 [US1] Criar `public/games/damas/client.js` (depois de T016 e T017): `mount(root, api)` com `createMatchUI(root, api, { createBoard, texts: { outcome: damasOutcomeText } })`; `createBoard()` com a estrutura e as classes de contracts/damas-ui.md › Estrutura e classes (`.damas`, `.damas-variant` com "Regra oficial"/"Regra caseira", `.damas-board` com `role="group"`, `button.damas-sq` com `data-sq` só nas casas escuras, `span.damas-sq.light`, `.damas-piece.white/.black/.king`, aviso `.damas-must` quando data-model.md › Visao.mustCapture e é a vez de quem olha); orientação de contracts/damas-ui.md › Orientação (`.flipped` para `mySeat === 1`); interação de contracts/damas-ui.md › Interação passos 1–7 com estados conforme data-model.md › Selecao.estado, enviando `opts.play({from, path})` ao completar o lance (a prévia com "Confirmar" entra em T045); destaque estático do último lance (`.last-from`, `.last-path`, `.last-captured`) conforme data-model.md › Visao.lastMove; `damasOutcomeText` para `sem-pecas` e `sem-lances` (os textos de empate entram em T041), `null` para motivos da base.
- [ ] T019 [US1] Criar `public/games/damas/style.css` (depois de T018): tabuleiro quadrado inteiro de 320 px a tablet (largura `min(100% do cartão, altura disponível)` com `--topbar-h`, `--bottombar-h` e `--ingame-chrome-h`, como em `public/games/velha/`); bloco de variáveis `--damas-*` no `.damas-board` apontando só para tokens do tema (research.md Decisão 13: sem a 007, `--card-2`, `--bg-2`, `--cream`, `--navy`, `--sun`, `--highlight`, `--accent`, `--danger`; com a 007, os tokens dela); peças com contorno de contraste e coroa da dama em CSS/SVG; estados com pista por forma além da cor (anel, ponto, hachura); nenhuma cor literal (T010); sem `:has()` no essencial; incluir a folha em `client.js` como no Jogo da Velha.
- [ ] T020 [US1] Validar no navegador o quickstart.md › Manual — host no computador, passos 1–6 e 8 (com envio direto, sem prévia), e corrigir os defeitos encontrados nos arquivos das Damas.

**Checkpoint**: T009–T012 verdes; partida oficial completa entre duas abas, com espectador e host.

---

## Phase 4: User Story 2 - Variante caseira (Priority: P2)

**Goal**: o host escolhe "Caseira" ao iniciar; dama de uma casa, escolha livre da captura (até o fim
da sequência), selo e "Como jogar" com as diferenças.

**Independent Test**: spec › US2 › Independent Test (posições preparadas na caseira com capturas de
quantidades diferentes e com dama).

### Tests for User Story 2 ⚠️

- [ ] T021 [US2] Testes em `tests/damas.test.js` (seção "regras — caseira", escrever antes): com data-model.md › EstadoDamas.variant = `'caseira'`, captura menor aceita; movimento simples com captura recusado ("Captura obrigatória."); dama anda e captura só a uma casa e o lance à distância é recusado com "Na regra caseira, a dama anda uma casa por vez."; sequência iniciada precisa ir até o fim ("Continue capturando…"); empates automáticos iguais aos da oficial; `viewFor` com data-model.md › Visao.variant = `'caseira'`; `howTo({variant:'caseira'})` começa com "Diferenças em relação à regra oficial:" e troca os dois tópicos (contracts/damas-rules.md › Como jogar).

### Implementation for User Story 2

- [ ] T022 [US2] Em `public/core/games/damas.js` (depois de T021): mensagem da caseira para dama andando ou capturando à distância, no lugar previsto da ordem de research.md Decisão 4 (depois de "Capture o maior número de peças." e antes de "Esse lance não é permitido.").
- [ ] T023 [US2] `howTo(options)` da caseira em `public/core/games/damas.js` (depois de T022), texto próprio com as diferenças em relação à oficial.
- [ ] T024 [US2] Conferir no painel do host (`public/js/host.js` › `optionField` → `pickerField`) que a opção "Regra" aparece com as descrições de contracts/damas-rules.md › `meta` sem mudança de código da central; em `public/games/damas/client.js`, o selo `.damas-variant` lê data-model.md › Visao.variant para jogadores, espectadores e host (FR-003).
- [ ] T025 [US2] Validar o quickstart.md › Manual — host no computador, passo 12, e corrigir os defeitos encontrados.

**Checkpoint**: T021 verde; a mesma sala troca de variante encerrando e iniciando Damas de novo.

---

## Phase 5: User Story 3 - Jogar contra o computador e demonstração (Priority: P2)

**Goal**: computador nos níveis fácil, médio e difícil nas duas variantes, só lances legais, tempo
previsível, ordem dos níveis medida; demonstração no host.

**Independent Test**: spec › US3 › Independent Test (um jogador contra o computador em cada nível;
séries automáticas nas duas variantes).

### Tests for User Story 3 ⚠️

- [ ] T026 [P] [US3] Testes do computador em `tests/damas-ai.test.js` (novo, escrever antes): `choose(state, seat, level, random)` devolve sempre um item de `legalMoves` conforme data-model.md › Lance.from e Lance.path (inclusive lei da quantidade na oficial e dama de uma casa na caseira), `null` sem lances, não muda o estado (congelado), mesmo resultado com a mesma semente; `NODE_BUDGET` exportado com `facil`, `medio`, `dificil`; tempo ≤ 250 ms por chamada no Node em posições de meio-jogo e de final de damas de `tests/damas-fixtures.js`, nas duas variantes e nos três níveis.
- [ ] T027 [P] [US3] Testes da base com Damas em `tests/match-cpu.test.js`: `playCpu` cria mesa `cpu` na variante escolhida pelo host e o computador responde com lance legal; demonstração com nível de cada lado corre até o fim e não conta no placar; partida contra o computador aparece separada no placar ("vs. computador").
- [ ] T028 [US3] Séries em `tests/damas-ai.test.js` (depois de T026, mesmo arquivo): para cada variante, difícil × médio e médio × fácil com `seeded`, cores alternadas, 2 primeiros lances de cada lado sorteados; contar vitórias, empates e decididas; exigir 100% de lances legais, ≤ 250 ms por chamada, término antes de 1 000 meio-lances (SC-009), nível mais forte com ≥ 70% das decididas e ≥ 25% de partidas decididas (research.md Decisão 12); N = 12 por par e variante no `npm test`; N = 100 com `JUNTAAI_SERIE_LONGA=1`.

### Implementation for User Story 3

- [ ] T029 [US3] Implementar `evaluate(state, seat, level)` em `public/core/games/damas-ai.js` (depois de T026): pesos de research.md Decisão 11 (pedra 100; dama 300 na oficial e 200 na caseira conforme data-model.md › EstadoDamas.variant; avanço; termos extras só no difícil), empates das regras = 0 via `drawCause` do motor; importa só `damas-engine.js` (sem importação circular).
- [ ] T030 [US3] Implementar a busca em `public/core/games/damas-ai.js` (depois de T029): negamax com alfa-beta sobre `generateMoves`, ordenação (mais capturas, promoção, centro), extensão de lance único (máx. 4), tabela de transposição só no difícil criada a cada chamada, orçamento em nós `NODE_BUDGET`, níveis fácil/médio/difícil de research.md Decisão 11, sorteios só com o `random` recebido, decisão só com informação pública (o EstadoDamas, sem nada oculto; contracts/damas-rules.md › Computador), incluindo data-model.md › EstadoDamas.seen, EstadoDamas.kingMoves e EstadoDamas.endgame para tratar empates na busca.
- [ ] T031 [US3] Ligar `ai: { levels: ['facil','medio','dificil'], choose }` em `rules` de `public/core/games/damas.js` (depois de T030); T026 e T027 verdes.
- [ ] T032 [US3] Calibrar `NODE_BUDGET` e o sorteio do fácil até T028 passar com folga nas duas variantes e o tempo máximo ficar ≤ 250 ms no Node; fixar os valores em `public/core/games/damas-ai.js` e anotar em "Notas" deste `specs/013-damas/tasks.md` (orçamentos, porcentagens da série curta, maior tempo, tempo total do `npm test` comparado com T003).
- [ ] T033 [US3] Validar o quickstart.md › Manual — host no computador, passos 9 e 11 (sem o item de proposta de empate, que é da US4), e corrigir os defeitos encontrados.

**Checkpoint**: T026–T028 verdes; jogar contra o computador e abrir a demonstração funcionam.

---

## Phase 6: User Story 4 - Empates, desistência e fim de partida claros (Priority: P2)

**Goal**: contadores visíveis, resultado com o motivo, proposta de empate como extensão opcional da
base, desistência da base.

**Independent Test**: spec › US4 › Independent Test (posições preparadas para cada empate; propor,
recusar e aceitar entre dois aparelhos).

### Tests for User Story 4 ⚠️

- [ ] T034 [P] [US4] Testes de empate nas regras em `tests/damas-draws.test.js` (seção "regras", escrever antes): sequências de `applyMove` que levam à repetição tripla com o mesmo lado na vez, aos 20 lances de damas de cada jogador (e zeram com movimento de pedra ou captura) e ao final 2×1 e 1×1 após 5 lances de cada (recomeça com captura dentro da configuração), com `outcome` conforme data-model.md › Resultado.detail.cause; `viewFor(...).counters` conforme data-model.md › Contadores.kingMovesLeft e Contadores.endgameLeft (fórmulas e `null`) em pontos-chave da contagem, iguais para todos os assentos e para `null`.
- [ ] T035 [P] [US4] Testes da proposta de empate em `tests/match-draw-offer.test.js` (novo, escrever antes): todos os casos de contracts/draw-offer.md › Testes com o "Rápido" (`quickRules` de `tests/match-fixtures.js` estendido com `drawOffer: true` dentro do teste) — propor, aceitar (`{winner: null, reason: 'draw', detail: {cause: 'acordo'}}`, empate no placar e fim da fila no "quem ganha fica"), recusar, bloqueio até o próximo lance, recusa implícita pelo lance do adversário, pedido que sobrevive à reconexão, limpeza no fim por desistência e na revanche, recusa em mesa `cpu`/`demo`, fora da vez, pedido duplicado, resposta de quem propôs — conforme data-model.md › PropostaDeEmpate.drawOffer e PropostaDeEmpate.drawBlocked, com as mensagens exatas do contrato e os eventos `drawOffer`/`drawDeclined`; Jogo da Velha (sem `drawOffer`): ações recusadas com "Este jogo não tem proposta de empate." e visão das mesas sem os campos novos.
- [ ] T036 [P] [US4] Testes em `tests/match-ui.test.js`: nova função pura exportada `drawOfferUi(table, mySeat)` devolve o estado da interface de contracts/draw-offer.md › Cliente comum (`hidden`, `can-offer`, `blocked`, `waiting`, `incoming`, `spectator`) a partir de data-model.md › PropostaDeEmpate.drawOffer e PropostaDeEmpate.drawBlocked; `hidden` quando a mesa não tem o campo `drawOffer` (Jogo da Velha) ou não é `pvp`.

### Implementation for User Story 4

- [ ] T037 [US4] Em `public/core/games/damas.js` (depois de T034): `counters` em `viewFor` conforme data-model.md › Contadores.kingMovesLeft e Contadores.endgameLeft; `drawOffer: true` em `rules`.
- [ ] T038 [US4] Proposta de empate opcional em `public/core/match/turn-game.js` (depois de T035): ações `offerDraw`/`answerDraw` com as recusas e mensagens de contracts/draw-offer.md; campos data-model.md › PropostaDeEmpate.drawOffer e PropostaDeEmpate.drawBlocked na Partida e na visão das mesas **só** com `rules.drawOffer`; recusa implícita no lance do adversário; saída de `drawBlocked` no próprio lance; limpeza em `finish`, `startMatch` e `dispose`; eventos `drawOffer` e `drawDeclined`; aceitar encerra pelo `finish` existente; nada muda para jogos sem a flag (`REASONS` e placar intactos).
- [ ] T039 [US4] Em `public/js/match-ui.js` (depois de T036 e T038): `drawOfferUi`; botão "Propor empate" (≥ 44 px; desativado com a dica "Faça um lance antes de propor de novo" quando bloqueado); aviso "X propõe empate" com "Aceitar empate" e "Recusar" (≥ 44 px) e `haptic()` ao chegar `drawOffer`; "Empate proposto, aguardando resposta" para quem propôs; "Empate proposto por X" para espectadores e host; aviso "X recusou o empate." em `drawDeclined`; desistência com confirmação continua a da base.
- [ ] T040 [US4] Estilos do pedido de empate no cartão da mesa em `public/css/app.css` (depois de T039): só tokens do tema, botões ≥ 44 px, sem quebrar a faixa de paisagem baixa da 005.
- [ ] T041 [US4] Em `public/games/damas/client.js` (depois de T037): `.damas-counter` com "Empate em N lances de cada (20 lances de damas)" / "(final de damas)", oculto quando os dois de data-model.md › Contadores são `null`, com os dois correndo mostra o de menor N (empate: final de damas; contracts/damas-ui.md › Estrutura e classes), visível para jogadores, espectadores e host; `damasOutcomeText` com os textos de research.md Decisão 15 para `repeticao`, `damas-20`, `final-damas` e `acordo`.
- [ ] T042 [P] [US4] Documentar a extensão nos contratos da 003: seção "Proposta de empate (opcional)" apontando para `specs/013-damas/contracts/draw-offer.md` em `specs/003-jogos-classicos/contracts/match-protocol.md` (ações e campos da visão) e em `specs/003-jogos-classicos/contracts/turn-rules.md` (`rules.drawOffer`).
- [ ] T043 [US4] `npm test` completo (regressão de `velha*`, `bingo`, `match-*` e `match-load` sem mudança de resultado) e validação do quickstart.md › Manual — host no computador, passos 7, 10 e 13; corrigir os defeitos encontrados.

**Checkpoint**: T034–T036 verdes; Jogo da Velha e Bingo sem mudança de comportamento.

---

## Phase 7: User Story 5 - Tabuleiro confortável em qualquer celular, tema e movimento (Priority: P3)

**Goal**: selecionar e confirmar com casa < 44 px, paisagem baixa, cores do tema com contraste
medido, animações curtas sob as regras do app, leitor de tela.

**Independent Test**: spec › US5 › Independent Test (320×568, paisagem baixa, temas claro e escuro,
"reduzir movimento" ligado).

### Tests for User Story 5 ⚠️

- [ ] T044 [P] [US5] Cenários das Damas em `tests/e2e/layout.mjs` (escrever antes, sem mudar os existentes): `jogador-damas`, `host-damas` e `embutido-damas` em 320×568, 360×740, 412×915 e paisagem baixa (faixa da 005) — tabuleiro e `.match-status` juntos e inteiros, sem estouro horizontal, botões fora do tabuleiro ≥ 44 px; casa < 44 px → `.damas-preview` aparece e o lance só sai em `.damas-confirm` (destino enviado = destino confirmado; `.damas-cancel` limpa); casa ≥ 44 px (tablet) → envio direto; com `reducedMotion: 'reduce'`, nenhuma animação em execução depois de um lance (`document.getAnimations()` vazio no `.damas`); contraste medido entre peça (contorno) e casa e entre as duas cores de peça ≥ 3:1 e textos ≥ 4,5:1 (SC-007); acessibilidade (FR-027): toda `button.damas-sq` tem `aria-label` com a coordenada (data-model.md › Casa.coordenada) e o conteúdo, casas claras `aria-hidden`, e `.damas-live` muda de texto depois de um lance; capturas em `tests/e2e/out/` nos dois temas quando a 007 existir (senão, só no tema atual).

### Implementation for User Story 5

- [ ] T045 [US5] Em `public/games/damas/client.js` (depois de T044): medir a casa (`getBoundingClientRect().width / 8`) ao montar e a cada mudança de tamanho (`ResizeObserver`, com `resize` de reserva); com `needsConfirm`, estado `preview` conforme data-model.md › Selecao.estado (peça mostrada no destino, capturadas marcadas, `button.damas-confirm` e `button.damas-cancel` em `.damas-preview`); estado `sending` até a visão nova ou o erro; descartar seleção e prévia a cada visão nova que mude mesa, tabuleiro ou vez e na reconexão (spec › Edge Cases).
- [ ] T046 [US5] Em `public/games/damas/style.css` (depois de T045): `.damas-preview` e botões ≥ 44 px junto do tabuleiro; bloco `@media (orientation: landscape) and (max-height: 500px)` com tabuleiro na altura disponível e selo, contador, vez e botões ao lado; funcionamento dentro de `.host-pane` e `.host-play-pane` ("Jogar também").
- [ ] T047 [US5] Tema em `public/games/damas/style.css` (depois de T046): se `specs/007-tema-claro-escuro` já estiver implementada, apontar o bloco `--damas-*` para os tokens de peças/lados e de estados de jogo dela; senão, manter os tokens atuais (research.md Decisão 13); ajustar até as medidas de contraste de T044 passarem nos temas disponíveis; coroa visível nas duas cores de peça (FR-025).
- [ ] T048 [US5] Animações em `public/games/damas/client.js` e `public/games/damas/style.css` (depois de T045 e T047): só quando data-model.md › Visao.lastMove muda depois da primeira pintura da mesma mesa — peça desliza pelos pousos (≤ 400 ms no total), capturadas somem ao fim, destaque curto na promoção; se `specs/008-animacoes` já estiver implementada, usar os movimentos nomeados dela ("deslocar peça", "capturar", "destacar") e o "Reduzir animações" do app; senão, `transform`/`opacity` dentro de `@media (prefers-reduced-motion: no-preference)`; sem animação na primeira pintura, troca de mesa e reconexão; visão nova no meio termina a animação no estado atual (research.md Decisão 14).
- [ ] T049 [US5] Acessibilidade em `public/games/damas/client.js` (depois de T048): `aria-label` das casas escuras com coordenada e conteúdo e os sufixos de contracts/damas-ui.md › Acessibilidade (coordenadas conforme data-model.md › Casa.coordenada); casas claras `aria-hidden`; região `.damas-live` (`aria-live="polite"`, visualmente oculta) anunciando o último lance ("Brancas: c3 para d4"; "Pretas: e5 captura em d4 e b2, vira dama") e a mudança de faixa do contador; Confirmar/Cancelar com texto.
- [ ] T050 [US5] Rodar `node tests/e2e/layout.mjs` (cenários de T044 e todos os anteriores, garantias da 005 e da 006 incluídas) e corrigir os defeitos encontrados nos arquivos das Damas.

**Checkpoint**: T044 verde; quickstart.md › Manual — app Android, item de leitura em 320 px, pronto
para o emulador.

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: documentação, validação completa, build, revisão, versão e entrega.

- [ ] T051 [P] Atualizar `README.md`: Damas na lista de jogos (variantes oficial e caseira, empates automáticos e proposta de empate, computador em três níveis, selecionar e confirmar em celulares pequenos).
- [ ] T052 [P] Atualizar os contratos se a implementação mudou algo: `specs/013-damas/contracts/damas-rules.md` (tabela "Arquivos" com qualquer nome exportado novo; orçamentos finais), `specs/013-damas/contracts/damas-ui.md`, `specs/013-damas/contracts/draw-offer.md`, `specs/013-damas/checklists/requirements.md`, e listar Damas entre os jogos verificados pelo E2E em `specs/001-central-jogos-bingo/contracts/game-plugin.md`.
- [ ] T053 Rodar `node tests/e2e/layout.mjs` e `npm test` completos; corrigir os defeitos encontrados em qualquer arquivo; conferir que o tempo do `npm test` continua próximo da linha de base de T003.
- [ ] T054 Rodar a série longa `JUNTAAI_SERIE_LONGA=1 node --test tests/damas-ai.test.js` (no PowerShell: `$env:JUNTAAI_SERIE_LONGA='1'; node --test tests/damas-ai.test.js`; N = 100 por par e por variante) e anotar em "Notas" deste `specs/013-damas/tasks.md` vitórias, empates, porcentagem das decididas por par e variante e o maior tempo de `choose` (medida oficial de SC-004; SC-003 e SC-009).
- [ ] T055 `npm test`, `npx cap sync android`, `android/gradlew.bat assembleDebug` (assinado com a chave fixa) e emulador (celular e tablet, retrato e paisagem, com e sem "reduzir movimento"; host com "Jogar também" sentado numa mesa; jogador pelo navegador): percorrer quickstart.md › Manual — app Android, instalando por cima da versão anterior sem desinstalar; capturas em `tests/e2e/out/`.
- [ ] T056 Revisão independente (código + E2E + capturas) com foco em autoridade do host (nenhuma regra no cliente; `moves` só na visão de quem joga), proposta de empate opcional sem efeito nos outros jogos, cores só por tokens do tema, animação só do lance novo e tempo do computador; corrigir os achados e repetir `npm test`.
- [ ] T057 Versão 3.x.0 (MINOR seguinte à última entregue, conforme a ordem de entrega das specs 007–012; research.md Decisão 19) em `package.json`, `package-lock.json`, `public/core/api.js` (`VERSION`) e `android/app/build.gradle` (`versionCode` = o seguinte ao instalado, `versionName`); `tests/app-version.test.js` verde; `PENDENCIAS.md` (P9: Damas entregue em teste; achados abertos; resolvidos com data; linha no Histórico); commit sem dados pessoais nem links de sessão (hooks `pre-commit` e `commit-msg`), CI verde **com a conferência do certificado** do APK e release `v3.x.0-teste` como pré-lançamento.
- [ ] T058 Dono do produto: instalar a 3.x.0 por cima da anterior e validar quickstart.md › Manual — app Android em **2 aparelhos reais** (SC-010): uma partida completa em cada variante entre os dois celulares, uma contra o computador, revanche, desistência, proposta de empate (recusar e aceitar), reconexão (sair e voltar), leitura do tabuleiro em 320 px (ou o menor aparelho) com "Confirmar" e em paisagem baixa, temas claro e escuro (se a 007 existir) e "reduzir movimento"; SC-005: uma pessoa que sabe jogar damas e nunca usou a central faz o primeiro lance em menos de 1 min a partir do lobby, sem ajuda (cronometrado); registrar o resultado em `PENDENCIAS.md`; só depois marcar as Damas como concluídas na P9 (até lá, o release continua como teste).

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: sem dependências; T001 e T002 em paralelo; T003 a qualquer momento antes de T032.
- **Foundational (Phase 2)**: depois de T002. T004 e T005 em paralelo; T006 → T007 → T008 (mesmo
  arquivo), com T008 depois de T005.
- **US1 (Phase 3)**: depois da Phase 2. Testes T009–T012 em paralelo; T013 → T014 → T015 (mesmo
  arquivo/registro); T016 e T017 em paralelo entre si e com T013; T018 depois de T016 e T017; T019
  depois de T018; T020 por último.
- **US2 (Phase 4)**: depois de T014 (mesmo `damas.js`) e T018 (selo no cliente).
- **US3 (Phase 5)**: depois da Phase 2 e de T013 (para `legalMoves`/`viewFor`); T026 e T027 em
  paralelo; T028 depois de T026; T029 → T030 → T031 → T032.
- **US4 (Phase 6)**: depois de T013 (regras) e T017 (`match-ui.js`); T034, T035 e T036 em paralelo;
  T038 (base) independe das Damas e pode começar logo após T035.
- **US5 (Phase 7)**: depois de T018/T019 e de T041 (mesmo `client.js`).
- **Polish (Phase 8)**: depois de todas as histórias; T054 depois de T032; T058 é a última e fecha a
  feature.

### Arquivos compartilhados (um de cada vez)

- `public/core/games/damas.js`: T013 → T014 → T022 → T023 → T031 → T037.
- `public/games/damas/client.js`: T018 → T024 → T041 → T045 → T048 → T049.
- `public/games/damas/style.css`: T019 → T046 → T047 → T048.
- `public/js/match-ui.js`: T017 → T039.
- `tests/damas.test.js`: T004 → T009 → T021. `tests/damas-draws.test.js`: T005 → T034.
  `tests/damas-ai.test.js`: T026 → T028. `tests/match-ui.test.js`: T012 → T036.

### User Story Dependencies

- **US1 (P1)**: só a fundação. É o MVP.
- **US2 (P2)**: usa o `damas.js` e o cliente da US1; testável sozinha com posições preparadas.
- **US3 (P2)**: usa o motor e as regras da US1; as séries terminam graças aos empates automáticos, que
  já estão no `outcome` da US1 (via `drawCause` do motor, T008/T013).
- **US4 (P2)**: usa as regras da US1; a proposta de empate na base (T035, T038) é independente das
  Damas e testada com o "Rápido".
- **US5 (P3)**: usa o cliente da US1 e os textos da US4.

### Within Each User Story

- Testes primeiro e falhando; motor → regras → registro → cliente → estilos → validação manual.

### Parallel Opportunities

```text
Fase 1:  T001 icon.svg                 | T002 damas-fixtures.js
Fase 2:  T004 damas.test.js (motor)    | T005 damas-draws.test.js (motor)
US1:     T009 damas.test.js | T010 catalog-meta.test.js | T011 damas-selection.test.js | T012 match-ui.test.js
         T016 selection.js  | T017 match-ui.js  (ambos em paralelo com T013 damas.js)
US3:     T026 damas-ai.test.js | T027 match-cpu.test.js
US4:     T034 damas-draws.test.js | T035 match-draw-offer.test.js | T036 match-ui.test.js | T042 contratos da 003
Polish:  T051 README.md | T052 contratos
```

---

## Parallel Example: User Story 1

```text
# Testes da US1 juntos (arquivos diferentes):
Task: "T009 Testes das regras (oficial) em tests/damas.test.js"
Task: "T010 Testes do catálogo em tests/catalog-meta.test.js"
Task: "T011 Testes da seleção em tests/damas-selection.test.js"
Task: "T012 Testes de outcomeText com texts.outcome em tests/match-ui.test.js"

# Implementação em paralelo:
Agente A: T013 → T014 → T015   (public/core/games/damas.js, index.js)
Agente B: T016                 (public/games/damas/selection.js)
Agente C: T017                 (public/js/match-ui.js)
Depois:   T018 → T019 → T020   (client.js, style.css, validação)
```

## Parallel Example: depois da US1

```text
Agente A (damas.js e cliente): T021 → T022 → T023 → T024 → T025
Agente B (computador):         T026 ∥ T027 → T028 → T029 → T030 → T031 → T032
Agente C (base):               T035 ∥ T036 → T038 → T039 → T040 → T042
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Phase 1 + Phase 2 → motor testado nas duas variantes.
2. US1 → Damas oficiais entre duas pessoas, com espectadores, revanche, último lance destacado e fim
   por vitória ou empate automático.
3. **STOP and VALIDATE**: quickstart.md › Manual passos 1–6 e 8 no navegador; `npm test` verde.

### Incremental Delivery

1. US1 (oficial) → US2 (caseira) → US3 (computador e demonstração) → US4 (contadores, motivo do
   resultado e proposta de empate) → US5 (confirmar em telas pequenas, paisagem, tema, movimento,
   leitor de tela).
2. Cada história mantém verdes os testes anteriores e as garantias de layout da 005/006.
3. Release 3.x.0 como teste e validação em 2 aparelhos reais (T058); só então a P9 marca as Damas como
   concluídas.

### Parallel Team Strategy

1. Todos: Setup + Foundational.
2. Depois da US1: um agente na caseira e no cliente, outro no computador, outro na proposta de empate
   da base (ver "Parallel Example: depois da US1").
3. US5 e o polimento ficam com quem cuida do cliente, por compartilharem `client.js` e `style.css`.

---

## Notes

- [P] = arquivos diferentes, sem dependência de tarefa incompleta; [USn] = história da spec.
- Nenhuma tarefa adiciona dependência de runtime (constituição IV) nem conteúdo de terceiros
  (constituição V).
- Todo commit atualiza `PENDENCIAS.md` (regra do repositório); mensagens sem dados pessoais nem links
  de sessão.
- Anotações de T003, T032 e T054 entram abaixo durante a implementação.
