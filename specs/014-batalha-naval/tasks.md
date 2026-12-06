---
description: "Lista de tarefas da feature 014 (Batalha Naval: frota, fase simultânea, informação oculta, computador e cliente)"
---

# Tasks: Batalha Naval

**Input**: Design documents from `/specs/014-batalha-naval/`

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md),
[data-model.md](./data-model.md), [contracts/naval-rules.md](./contracts/naval-rules.md),
[contracts/match-extensions.md](./contracts/match-extensions.md),
[contracts/naval-ui.md](./contracts/naval-ui.md), [quickstart.md](./quickstart.md)

**Tests**: incluídos e escritos **antes** da implementação — a constituição (princípio VI) exige
testes automatizados das regras de cada jogo; SC-002 pede 100% das frotas e tiros de teste; SC-003
pede 0 vazamentos em partidas inteiras; SC-004 pede 10 000 frotas aleatórias; SC-006 pede séries do
computador com semente fixa; SC-007/SC-009 pedem o E2E de layout; SC-008 pede os testes de
reconexão. Os testes do Jogo da Velha e do Bingo continuam intactos (regressão das extensões da
base).

**Organization**: tarefas agrupadas por história da [spec](./spec.md): **US1** (esconder a frota,
P1), **US2** (batalha, P1), **US3** (computador e demonstração, P2), **US4** (espectadores e tela do
host, P2) e **US5** (telas, tema, movimento e leitor de tela, P2). A base de partidas da 003
(`public/core/match/*`) só ganha as duas extensões **opcionais** de
[contracts/match-extensions.md](./contracts/match-extensions.md), feitas na fase Foundational.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: pode rodar em paralelo (arquivos diferentes, sem dependência de tarefa incompleta)
- **[Story]**: história da spec atendida (US1 … US5)
- Campos com restrição citam `data-model.md › Entidade.campo` (fonte canônica); a tarefa só repete
  uma regra quando a estreita.

## Path Conventions

Projeto único (plan.md › Structure Decision): frota em `public/core/games/naval-fleet.js`, computador
em `public/core/games/naval-ai.js`, regras em `public/core/games/naval.js`, extensões da base em
`public/core/match/turn-game.js` e `public/core/match/cpu.js`, interface comum em
`public/js/match-ui.js`, cliente em `public/games/naval/`, testes em `tests/` (`node --test`, via
`npm test`) e E2E de layout em `tests/e2e/layout.mjs` (Playwright, fora do `npm test`).

---

## Phase 1: Setup

**Purpose**: pastas, esqueletos e a situação das features 007/008/009 na `main`

- [ ] T001 Criar os esqueletos sem registrar o jogo em `index.js`: `public/core/games/naval-fleet.js`, `public/core/games/naval-ai.js` e `public/core/games/naval.js` com as exportações de contracts/naval-rules.md (funções que lançam "não implementado"); `public/games/naval/client.js` com `mount(root, api)` chamando `createMatchUI` com um `createBoard` vazio (contracts/naval-ui.md, topo); `public/games/naval/placement.js` vazio com o cabeçalho; `public/games/naval/style.css` só com o cabeçalho de seção
- [ ] T002 [P] Conferir na `main` se a 007 (tokens de tema e teste de cores fixas), a 008 (movimentos nomeados `entrar(pop)`, `destacar`, `recusar`, `selecionar`, `revelar`, `comemorar` e a opção "Reduzir animações"; `capturar` não é usado) e a 009 (`texts.win` em `public/js/match-ui.js`) já entraram, e se as Damas (013) já estão em `public/core/games/index.js`; registrar a situação e o mapeamento escolhido de aliases/movimentos como nota "Situação na implementação" nas Decisões 18, 19, 20 e 23 de `specs/014-batalha-naval/research.md`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: módulo da frota (usado pelo host, pelo cliente e pelo computador) e as duas extensões
opcionais da base (`waitingOn` e `info` do `viewFor`). Todas as histórias dependem disso.

**⚠️ CRITICAL**: nenhuma história começa antes desta fase.

- [ ] T003 [P] Testes da frota em `tests/naval-fleet.test.js` (escritos antes e falhando): `SIZE`, `SHIPS` na ordem e com os tamanhos de data-model.md › TipoDeNavio.id, TipoDeNavio.Nome, TipoDeNavio.Tamanho (17 casas no total); `label` para data-model.md › Coordenada.cell e Coordenada.rótulo ("A1" = 0, "C5" = 42, "J10" = 99); `shipCells` em `h`/`v` e `null` fora da grade (data-model.md › NavioPosicionado.cell, NavioPosicionado.dir); `validateFleet` com a ordem e as mensagens exatas de data-model.md › Frota (Validação) e research.md Decisão 8 — composição errada, id repetido ou desconhecido (data-model.md › NavioPosicionado.ship), `dir` inválido, `cell` fora de 0..99 ou não inteira, sai da grade, sobreposição, encostar em **cada uma das 8 direções** (um caso por direção), frota válida colada nas bordas e cantos aceita; `canPlace` de um candidato contra navios já colocados; `randomFleet(seeded(n))` em 10 000 sementes: 100% válidas, mesma semente ⇒ mesma frota, cada uma < 5 ms e o total medido na saída (SC-004); `DEFAULT_FLEET` válida e as 8 simetrias dela (`symmetries`) válidas e distintas; reserva usada quando `random` força recomeços (função `random` adversária) e sempre termina
- [ ] T004 Frota em `public/core/games/naval-fleet.js` (depois de T003): `SIZE`, `SHIPS` (data-model.md › TipoDeNavio.id, TipoDeNavio.Nome, TipoDeNavio.Tamanho), `label` (data-model.md › Coordenada.rótulo), `shipCells` (data-model.md › NavioPosicionado.cell, NavioPosicionado.dir), `validateFleet` e `canPlace` com vizinhança nas 8 direções sem atravessar a borda (data-model.md › Frota; research.md Decisão 8), `randomFleet(random)` por enumeração de todas as posições válidas do maior para o menor, até 100 recomeços e reserva `DEFAULT_FLEET` com uma das 8 simetrias sorteada (research.md Decisão 9), só com o `random` recebido; `symmetries(fleet)` (contracts/naval-rules.md › naval-fleet.js); módulo puro, sem importar nada do servidor (é importado pelo cliente)
- [ ] T005 [P] Testes das extensões da base em `tests/match-waiting.test.js` (escritos antes e falhando), com um jogo fictício "Simultâneo" (dois assentos escolhem um número ao mesmo tempo, depois turnos) montado com `tests/match-fixtures.js`: com o gancho, jogada de assento fora de `turn` aceita na fase simultânea e recusada **pela regra** na fase de turnos; `waiting` na visão da mesa igual a `rules.waitingOn` depois de cada jogada e `[]` no fim (data-model.md › Partida.waiting); `turn` `null` na fase simultânea sem terminar a partida; executor do computador age pelo primeiro assento de computador em `waiting` e vale `alive` por `waiting.includes(assento)`; mesa contra o computador e demonstração com dois computadores agindo um depois do outro na fase simultânea; `info` chega ao `viewFor` com `kind` (`pvp`/`cpu`/`demo`) e `outcome` corretos em fim normal, desistência, abandono, reivindicação após 5 min, `aborted` e demonstração; regressão: o Jogo da Velha (sem o gancho) produz visões, eventos e recusas ("Não é a sua vez.") idênticos byte a byte aos da 3.1.0 e sem o campo `waiting` (contracts/match-extensions.md › Testes)
- [ ] T006 Extensões em `public/core/match/turn-game.js` (depois de T005): gancho opcional `rules.waitingOn` — `syncMatch` grava `match.waiting` (data-model.md › Partida.waiting), `playMove` só aplica a recusa genérica de vez quando a regra **não** tem o gancho, `finishMatch` zera `waiting`; `buildTableView` passa `info = { kind, outcome }` (cópia) como terceiro argumento de `rules.viewFor` e expõe `waiting` (cópia) só nas mesas de jogos com o gancho; nada muda para regras sem o gancho (contracts/match-extensions.md › 1 e 2)
- [ ] T007 Computador na fase simultânea em `public/core/match/cpu.js` (depois de T006): assento a agir = primeiro assento de computador em `match.waiting` (ordem crescente) quando a regra tem o gancho, senão `match.turn` como hoje; jogada "ainda vale" por `match.waiting.includes(assento)`; reagendamento depois de cada jogada aceita (dois computadores no posicionamento agem um depois do outro); a reserva de 2 s usa `legalMoves(state, assento)` do assento em `waiting` (contracts/match-extensions.md › 1)
- [ ] T008 Rodar `npm test` (depois de T004 e T007): `tests/naval-fleet.test.js`, `tests/match-waiting.test.js`, `tests/velha*.test.js`, `tests/bingo.test.js` e `tests/match-*.test.js` verdes, sem mudar nenhum teste existente

**Checkpoint**: frota pronta e testada; a base aceita fases simultâneas e revelação controlada, com
os jogos atuais idênticos.

---

## Phase 3: User Story 1 — Esconder a frota (Priority: P1) 🎯 MVP (parte 1)

**Goal**: o jogo aparece no catálogo e abre a fase de posicionamento simultâneo: Aleatório, navio a
navio com prévia ajustável e Confirmar, motivos de recusa, Limpar, "Faltam N navios", Pronto e
"Editar frota"; cada lado vê do outro só "Posicionando…"/"Pronto"; a batalha começa com os dois
prontos.

**Independent Test**: com 2 aparelhos numa mesa, uma frota à mão e outra pelo Aleatório, tentar
posições inválidas (sobreposição, fora da grade, encostadas na diagonal), conferir que cada aparelho
vê só a própria frota e que a batalha começa quando os dois tocam Pronto (spec › US1;
quickstart.md › Manual — host no computador, passos 1–3).

### Tests for User Story 1

> Escrever primeiro e ver falhar antes de T014–T020.

- [ ] T009 [P] [US1] Testes da fase de posicionamento em `tests/naval.test.js`: `seats`, `seatLabels` ("Frota A", "Frota B"); `init` com os valores de data-model.md › EstadoNaval.phase, EstadoNaval.ready, EstadoNaval.fleets, EstadoNaval.grids, EstadoNaval.sunk, EstadoNaval.next, EstadoNaval.last, sem usar `random`; `ready` com frota válida marca o assento e guarda a frota; `ready` com frota inválida recusado com a mensagem de `validateFleet`; `ready` repetido ("Sua frota já está pronta."), `unready` sem estar pronto ("Sua frota ainda não está pronta."), `shot` no posicionamento ("Os navios ainda estão sendo posicionados."), tipo desconhecido ("Jogada inválida.") — todos sem mudar o estado (contracts/naval-rules.md › Recusas); `unready` mantém a frota só para o dono; os dois prontos ⇒ `phase = 'battle'`, `next = 0`, e `ready`/`unready` na batalha recusados ("A batalha já começou; a frota não muda mais."); `waitingOn` = assentos não prontos, depois `[next]` (data-model.md › Partida.waiting); `turn` `null` no posicionamento; `legalMoves` no posicionamento (8 `ready`, um por simetria de `DEFAULT_FLEET`, ou `unready`); `unready` que chega depois de o adversário ficar pronto e a batalha começar é recusado ("A batalha já começou; a frota não muda mais.") e a frota confirmada continua; `applyMove` não muda o estado recebido (estado congelado em profundidade); `viewFor` do posicionamento: pública só com `phase` e `ready` (grades vazias, `fleets: null`) e `mine` só na visão do próprio assento (data-model.md › Visão; contracts/naval-rules.md › Visão); `howTo()` com os 6 tópicos de research.md Decisão 23
- [ ] T010 [P] [US1] Testes do rascunho em `tests/naval-placement.test.js` (funções puras de `public/games/naval/placement.js`, sem DOM): `select`; `tapCell` cria a prévia já deslocada para caber na grade, escolhe o maior navio fora da grade quando nenhum está escolhido e transforma um navio colocado em prévia (data-model.md › RascunhoDePosicionamento.selected, RascunhoDePosicionamento.preview); `rotate` com pivô na primeira casa e motivo "O navio sai da grade."; `nudge` nas 4 direções e setas inativas quando sairiam da grade; `confirm` só com `reason === null` e motivos "Os navios não podem se sobrepor." / "Os navios não podem se encostar." (data-model.md › RascunhoDePosicionamento.reason, RascunhoDePosicionamento.placed); `remove`; `clear`; `randomize(seeded(n))` com 5 navios válidos; `missing()` → "Faltam 2 navios" / "Falta 1 navio" / `null`; `toFleet()` só com os 5; rascunho recarregado a partir de uma frota (`mine`); nenhuma operação muda o rascunho recebido
- [ ] T011 [P] [US1] Indistinguibilidade do posicionamento em `tests/naval-hidden.test.js` (research.md Decisão 7, parte 1 e 2): nas regras, duas frotas diferentes para o mesmo assento produzem a mesma visão do adversário e a mesma visão `null` (JSON idêntico), antes e depois de `ready`/`unready`; na central real (`Hub` de `public/core/hub.js` com fluxos falsos que serializam como o SSE, relógio e sorteio fixos), o mesmo roteiro com duas frotas diferentes grava para o adversário, dois espectadores e a tela do host **as mesmas** mensagens (visões, eventos `moved`, respostas de erro de `ready` inválido do dono não chegam aos outros), inclusive reconexão do dono já pronto (fluxo fechado e reaberto) e desistência no posicionamento (a partir daí só `fleets` difere); nenhuma visão de não dono contém `mine` (data-model.md › Visão.mine) nem `fleets` preenchido antes do fim (data-model.md › Visão.fleets)
- [ ] T012 [P] [US1] Caso da Batalha Naval em `tests/catalog-meta.test.js`: `playersLabel` "Em duplas por mesa ou contra o computador", `shortDescription` de uma frase com no máximo 90 caracteres, `color` da paleta e diferente dos vizinhos na ordem real do catálogo (teste de vizinhos da 006) — campos de contracts/naval-rules.md › Metadados e research.md Decisão 23; se o teste acusar repetição, a cor muda e a Decisão 23 recebe nota
- [ ] T013 [P] [US1] Cenário de posicionamento da Batalha Naval em `tests/e2e/layout.mjs` em 320×568 e 360×740 (retrato), para jogador: grade 10×10 inteira com rótulos A–J e 1–10, sem rolagem horizontal da página, botões dos navios, Girar, setas, Confirmar, Aleatório, Limpar, Pronto e "Editar frota" ≥ 44 px; um toque perto da borda cria a prévia dentro da grade; capturas em `tests/e2e/out/`

### Implementation for User Story 1

- [ ] T014 [US1] Fase de posicionamento em `public/core/games/naval.js` (depois de T004, T006 e T009): `rules.id`, `seats`, `seatLabels`, `init` (data-model.md › EstadoNaval.phase, EstadoNaval.ready, EstadoNaval.fleets, EstadoNaval.grids, EstadoNaval.sunk, EstadoNaval.next, EstadoNaval.last), `waitingOn` (data-model.md › Partida.waiting), `turn`, `applyMove` para `ready` (valida com `validateFleet` e guarda cópia da frota — data-model.md › Frota, NavioPosicionado.ship, NavioPosicionado.cell, NavioPosicionado.dir) e `unready`, com as recusas de contracts/naval-rules.md › Recusas por `GameError` e estado novo a cada jogada; transição para `battle` com `next = 0`; `legalMoves` do posicionamento (8 simetrias de `DEFAULT_FLEET` ou `unready`; contracts/naval-rules.md › Funções do contrato); `viewFor(state, seat, info)` montando a visão pública e acrescentando `mine` só para o próprio assento, `info` ausente tratado como `{ kind: 'pvp', outcome: null }` e `fleets: null` (data-model.md › Visão.mine, Visão.fleets); `outcome` devolvendo `null` (completado na US2); `ai` provisório (`ready` com `randomFleet` no posicionamento, primeiro tiro legal na batalha; substituído na US3)
- [ ] T015 [US1] Em `public/core/games/naval.js` (depois de T014): `howTo()` final com os 6 tópicos de research.md Decisão 23 (FR-004); `meta` completo de contracts/naval-rules.md › Metadados; `export const create = createTurnBasedGame(rules, meta)`
- [ ] T016 [P] [US1] Arte própria em `public/games/naval/icon.svg`: mar estilizado com um navio e uma marca de tiro, quadrada, paleta JuntaAí, sem marcas de terceiros (constituição, princípio V; FR-001)
- [ ] T017 [US1] Registrar a Batalha Naval em `public/core/games/index.js` (depois de T015 e T012): depois das Damas e antes do Resta Um (spec 003 › Assumptions; se as Damas ainda não estiverem, depois do último jogo de turnos registrado), e rodar `npm test` com `tests/naval.test.js`, `tests/catalog-meta.test.js` e `tests/match-*.test.js` verdes
- [ ] T018 [P] [US1] Rascunho em `public/games/naval/placement.js` (depois de T004 e T010): funções puras `select`, `tapCell`, `rotate`, `nudge`, `confirm`, `remove`, `clear`, `randomize(random)`, `missing()`, `toFleet()` e carga a partir de `mine` (data-model.md › RascunhoDePosicionamento.placed, RascunhoDePosicionamento.selected, RascunhoDePosicionamento.preview, RascunhoDePosicionamento.reason), usando `shipCells`, `canPlace` e `randomFleet` de `/core/games/naval-fleet.js`; cada operação devolve um rascunho novo
- [ ] T019 [US1] Tabuleiro de posicionamento em `public/games/naval/client.js` (depois de T017 e T018): `mount` com `texts: { win: 'Afundou toda a frota.' }`; `createBoard()` com a estrutura de contracts/naval-ui.md › Posicionamento (situação própria e do adversário a partir de `board.ready`, lista dos 5 navios com `aria-pressed`, grade própria com rótulos, barra da prévia com Girar/setas/Confirmar/Cancelar ou Retirar, motivo em texto, Aleatório com `randomFleet(Math.random)`, Limpar, Pronto inativo com "Faltam N navios", "Aguardando …" e "Editar frota" depois de Pronto); Pronto envia `play({ type: 'ready', fleet })` e mantém o rascunho se o host recusar (aviso da base); "Editar frota" envia `play({ type: 'unready' })` e recarrega o rascunho de `board.mine`; o rascunho vive por mesa e partida e é descartado quando a mesa muda ou uma nova partida começa; **nada** do rascunho vai ao host antes de Pronto (research.md Decisão 4)
- [ ] T020 [US1] Estilos base em `public/games/naval/style.css` (depois de T013 e T019): só aliases locais para variáveis do tema, sem valores fixos nem opacidade nas cores de estado, no mapeamento "sem a 007" de research.md Decisão 18 (`--naval-sea`, `--naval-line`, `--naval-ship`, `--naval-hit`, `--naval-miss`, `--naval-sunk`, `--naval-aim`, `--naval-ok`; contracts/naval-ui.md › Símbolos e cores; mapeamento anotado em T002); grade de 11 trilhas com tamanho `min(largura, altura)` disponível (vw/dvh com reserva vh) sem `:has()`; símbolos de navio próprio (segmentos arredondados ligados), prévia válida (contorno contínuo) e inválida (tracejado com ⚠); controles fora da grade ≥ 44 px; rodar `node tests/e2e/layout.mjs` (T013) e corrigir
- [ ] T021 [US1] Fumaça no navegador com `node server/index.js` (depois de T020): quickstart.md › Manual — host no computador, passos 1–3 (Como jogar, posicionamento à mão com prévia e motivos, Aleatório repetido, espectador e host vendo só "posicionando/pronto", Pronto → Editar frota → Pronto, batalha começa para as duas)

**Checkpoint**: posicionamento completo entre duas pessoas; `npm test` verde.

---

## Phase 4: User Story 2 — A batalha: disparar, acertar, afundar e vencer (Priority: P1) 🎯 MVP (parte 2)

**Goal**: tiros alternados com marcar e Disparar, avisos de água/acerto/afundou, acerto anônimo,
navios afundados e restantes, recusas sem perder a vez, vitória "Afundou toda a frota", frotas
reveladas no fim com resultado, estatísticas, revanche com posicionamento novo e desistência em
qualquer fase — com 0 vazamentos em todos os canais.

**Independent Test**: partida completa entre 2 aparelhos com água, acertos, os 5 navios afundados e
vitória; disparar fora da vez e numa casa já atingida e conferir a recusa sem perder a vez (spec ›
US2; quickstart.md › Manual — host no computador, passos 4–8).

### Tests for User Story 2

> Escrever primeiro e ver falhar antes de T026–T030.

- [ ] T022 [US2] Testes da batalha em `tests/naval.test.js` (depois de T009): resolução do tiro de contracts/naval-rules.md › Resolução do tiro com as transições de data-model.md › Grade de tiros recebidos (Caractere `.`→`o`/`x`/`#`) e seus invariantes; `last` com data-model.md › Tiro.by, Tiro.cell, Tiro.result e Tiro.ship **só** no afundamento; `sunk` na ordem do afundamento (data-model.md › EstadoNaval.sunk) e `remaining` na ordem de `SHIPS`; `next` alterna depois de água, acerto e afundamento (data-model.md › EstadoNaval.next); recusas com as mensagens exatas e sem mudar estado nem vez — fora da vez ("Aguarde sua vez."), casa repetida ("Você já atirou nessa casa."), `cell` ausente/não inteira/fora de 0..99 ("Escolha uma casa da grade."), dois `shot` seguidos do mesmo assento (o segundo é "Aguarde sua vez.") (SC-002); `outcome` `{ winner: 1 − s, reason: 'win', detail: { fleetSunk: s } }` ao afundar o 5º navio; `waitingOn` `[]` e `turn` `null` no fim; `stats` derivado (data-model.md › EstadoNaval, Derivados); `legalMoves(state, seat)` coerente com `applyMove` em 200 posições sorteadas com `seeded`; `viewFor` revela `fleets` só com `info.kind === 'demo'` ou `info.outcome` com `reason !== 'aborted'` (data-model.md › Visão.fleets); todas as listas da visão são cópias
- [ ] T023 [US2] Indistinguibilidade da batalha em `tests/naval-hidden.test.js` (depois de T011; research.md Decisão 7; SC-003): **regras** — 200 posições sorteadas com dois estados de mesma história pública e frotas escondidas diferentes (o adversário só atirou em casas de mesmo resultado nas duas) dão `viewFor(A, outro) === viewFor(B, outro)`, `viewFor(A, null) === viewFor(B, null)` e as mesmas mensagens de erro para os mesmos tiros inválidos; **central real** — o mesmo roteiro com duas frotas "equivalentes" grava para o adversário, dois espectadores e a tela do host mensagens idênticas byte a byte em todos os canais (visões, eventos `moved`/`finished`/`round`/`left`, respostas de erro, reconexão com fluxo fechado e reaberto, revanche com frota nova, desistência, abandono, reivindicação após 5 min com relógio simulado, rodada encerrada pelo host e jogo encerrado): até o fim, idênticas; depois do fim com resultado, diferem só em `fleets`; nos encerramentos `aborted` e no jogo encerrado, idênticas até o fim e sem revelação (FR-018, FR-021); revanche começa em `placement` sem nada da partida anterior e com quem começa invertido (FR-011); reconexão em < 5 min devolve a mesma frota, as mesmas grades e a mesma vez (SC-008)
- [ ] T024 [P] [US2] Testes em `tests/match-ui.test.js` (só se a 009 ainda não trouxe `texts.win`, conforme T002): `outcomeText` com `texts.win` acrescenta o motivo ("Você venceu! Afundou toda a frota.", "Ana venceu. Afundou toda a frota.") só com `outcome.reason === 'win'`; sem `texts.win`, todos os textos do Jogo da Velha iguais aos atuais; desistência e abandono mantêm os textos da base
- [ ] T025 [US2] Cenário de batalha da Batalha Naval em `tests/e2e/layout.mjs` (depois de T013) em 320×568 e 360×740: uma grade por vez com o seletor "Minha frota / Alvo" (dois botões ≥ 44 px), "Disparar em C5" ≥ 44 px depois de marcar uma casa, grade inteira sem rolagem horizontal, painel de resultado com tiros/acertos/pontaria visível; capturas em `tests/e2e/out/`

### Implementation for User Story 2

- [ ] T026 [US2] Em `public/js/match-ui.js` (depois de T024; só se a 009 ainda não o fez): `outcomeText(table, mySeat, texts)` com `texts.win` opcional, acrescentado só quando `outcome.reason === 'win'`, exatamente como contracts/match-extensions.md › 4 e a 009 especificam
- [ ] T027 [US2] Batalha em `public/core/games/naval.js` (depois de T014 e T022): `applyMove` do `shot` com a ordem de validação de contracts/naval-rules.md › Recusas (fase, vez, formato, casa repetida) e as mensagens de research.md Decisão 11, resolução nas grades (data-model.md › EstadoNaval.grids, Grade de tiros recebidos), afundamento com todas as casas em `#` e o navio em `sunk` (data-model.md › EstadoNaval.sunk), `last` (data-model.md › Tiro.by, Tiro.cell, Tiro.result, Tiro.ship), `next = 1 − seat` (data-model.md › EstadoNaval.next); `outcome` com `detail.fleetSunk`; `legalMoves` da batalha; `viewFor` com `next`, `grids`, `sunk`, `remaining`, `last`, `stats` e `fleets` só quando revelado (data-model.md › Visão.fleets), sempre cópias e função **só** da informação pública; as mensagens de erro não dependem da frota do adversário
- [ ] T028 [US2] Batalha no cliente em `public/games/naval/client.js` (depois de T019 e T027): contracts/naval-ui.md › Batalha — seletor "Minha frota / Alvo" em telas estreitas com troca automática para Alvo quando a vez do jogador chega; Alvo com `grids[outro]`/`sunk[outro]` (data-model.md › Visão, Grade de tiros recebidos, EstadoNaval.sunk), toque em casa `.` só marca (anel de mira), casas atingidas não marcam, "Disparar em C5" envia `play({ type: 'shot', cell })` e fica inativo até a resposta (toque duplo = um tiro), fora da vez Disparar inativo com "Aguarde sua vez"; Minha frota com `board.mine` e `grids[meu]`; chips "Restam: …" de cada lado a partir de `remaining` (data-model.md › EstadoNaval, Derivados); aviso a partir de `last` (data-model.md › Tiro.by, Tiro.cell, Tiro.result, Tiro.ship) ("Água", "Acertou!", "Afundou o Cruzador!") e, para o atingido, o navio derivado cruzando `last.cell` com `mine` ("O adversário acertou seu Cruzador em C5") num toast e na região `aria-live`, sem trocar a grade vista
- [ ] T029 [US2] Resultado no cliente em `public/games/naval/client.js` (depois de T028): painel com Tiros, Acertos e Pontaria (`round(100 × acertos ÷ tiros)` %, "—" sem tiros) de `board.stats` (data-model.md › EstadoNaval, Derivados) para cada jogador; com `board.fleets` (data-model.md › Visão.fleets), as duas grades mostram as frotas inteiras (casas não atingidas com o símbolo de navio); sem `fleets` (`aborted`), nada revelado; o vencedor vê o mascote "comemorando" do `match-ui.js` sem código novo no jogo (contracts/naval-ui.md › Resultado; FR-018, FR-032)
- [ ] T030 [US2] Estilos da batalha em `public/games/naval/style.css` (depois de T020 e T028): símbolos além da cor — água (ponto pequeno central), acerto (✕ grosso), afundado (casa cheia + ✕ + contorno contínuo do navio), casa marcada (anel grosso com mira) — só com os aliases de T020; seletor e botão Disparar ≥ 44 px; painel de resultado; rodar `node tests/e2e/layout.mjs` (T025) e corrigir
- [ ] T031 [US2] Fumaça no navegador com `node server/index.js` (depois de T026, T029 e T030): quickstart.md › Manual — host no computador, passos 4–8 (vez nos três aparelhos e no host, recusas, acerto anônimo, afundamento, nada da frota no JSON recebido pelo espectador e pelo host nas ferramentas do navegador, o host jogando no próprio painel (P7) vendo só a própria frota, vitória com frotas reveladas e estatísticas, revanche, reconexão, desistência no posicionamento, rodada encerrada sem revelação)

**Checkpoint**: US1 + US2 = Batalha Naval completa entre duas pessoas (MVP); `npm test` verde com
0 vazamentos.

---

## Phase 5: User Story 3 — Jogar contra o computador (Priority: P2)

**Goal**: computador fácil, médio e difícil que posiciona sozinho, atira só com a visão do assento,
responde em ≤ 2 s e fica ordenado por média de tiros (margem ≥ 5) e por confrontos diretos (≥ 70%);
demonstração computador × computador com as duas frotas só na tela do host.

**Independent Test**: num único aparelho, uma partida contra o computador em cada nível até o fim;
rodar `tests/naval-ai.test.js` e conferir legalidade, tempo, cegueira e ordenação (spec › US3;
quickstart.md › Manual — host no computador, passos 9–10).

### Tests for User Story 3

> Escrever primeiro e ver falhar antes de T035–T040.

- [ ] T032 [US3] Contrato do computador em `tests/naval-ai.test.js`: `chooseShot(view, seat, level, random)` devolve só `{ type: 'shot', cell }` em casa `.` da grade do adversário (data-model.md › Coordenada.cell, Grade de tiros recebidos), nunca repete e termina toda partida em ≤ 100 tiros; mesma visão + mesma semente ⇒ mesmo tiro; **cegueira** (research.md Decisão 13): 200 pares de estados com a mesma visão do assento e frotas adversárias diferentes dão o mesmo `ai.choose` com a mesma semente; conferência estática de que `public/core/games/naval-ai.js` não importa `naval.js`; comportamento por nível em posições montadas à mão — fácil não persegue sistematicamente (taxa de tiro vizinho de acerto aberto entre 20% e 50% em 1 000 sorteios), médio atira nas pontas livres de 2+ acertos alinhados e numa vizinha ortogonal com 1 acerto, difícil nunca atira em vizinha (8 direções) de navio afundado nem em diagonal de acerto aberto e escolhe a casa de maior densidade (research.md Decisão 12); `ai.choose` no posicionamento devolve `ready` com frota válida; maior duração de `ai.choose` ≤ 20 ms
- [ ] T033 [US3] Séries em `tests/naval-ai.test.js` (depois de T032; research.md Decisão 14; SC-006): 500 frotas de `randomFleet` com semente fixa, cada nível atirando sozinho contra as **mesmas** frotas — média(fácil) − média(médio) ≥ 5 e média(médio) − média(difícil) ≥ 5, todas as 1 500 partidas em ≤ 100 tiros sem tiro repetido, médias registradas na saída; 200 partidas completas difícil × médio e 200 médio × fácil pelas regras (computador posicionando e atirando dos dois lados, alternando quem começa) com o mais forte vencendo ≥ 70%; arquivo abaixo de ~15 s
- [ ] T034 [P] [US3] Computador com a base em `tests/naval.test.js` (depois de T022), com `tests/match-fixtures.js`: `playCpu` em cada nível para jogador sozinho, para quem sobrou nas mesas simultâneas e para quem espera na fila; a frota do computador fica pronta sozinha pelo `waiting` (data-model.md › Partida.waiting) com o atraso da base e sem ação do humano (FR-010; research.md Decisão 15); a reserva sorteada do `cpu.js` nunca é usada numa partida completa em cada nível; demonstração `demo {levels}`: os dois computadores posicionam e atiram até o fim, `fleets` presente **só** na visão do host (data-model.md › Visão.fleets) e fora do placar; partida contra o computador conta só em "vs. computador"; reconexão após 5 min contra o computador e saída do jogador da mesa contra o computador encerram sem resultado e sem revelação

### Implementation for User Story 3

- [ ] T035 [US3] Base do computador em `public/core/games/naval-ai.js` (depois de T032): leitura da visão do assento (grade do adversário, `sunk`, `remaining` — data-model.md › Visão, Grade de tiros recebidos, EstadoNaval.sunk), casas livres, grupos de acertos abertos (`x` ligados na ortogonal) e vizinhança; só o `random` recebido; nenhum import de `naval.js` (research.md Decisão 13)
- [ ] T036 [US3] Nível fácil em `public/core/games/naval-ai.js` (depois de T035): com acertos abertos, 35% das vezes uma vizinha ortogonal livre de um acerto aberto sorteado; senão casa livre sorteada (research.md Decisão 12)
- [ ] T037 [US3] Nível médio em `public/core/games/naval-ai.js` (depois de T035): sem acertos abertos, casa livre sorteada sem paridade; com acertos abertos, maior grupo (sorteio no empate), pontas livres da linha com 2+ casas alinhadas, senão vizinha ortogonal livre; não usa a regra de não encostar (research.md Decisão 12)
- [ ] T038 [US3] Nível difícil em `public/core/games/naval-ai.js` (depois de T037): exclusões (8 vizinhas de afundados, diagonais de acertos abertos), enumeração de posições dos navios de `remaining` que não passam por água/afundado/excluída e não encostam em acerto aberto fora delas, peso 1 sem acertos abertos e 50^k com eles, maior soma com sorteio no empate, recurso ao médio se tudo somar 0 (research.md Decisão 12)
- [ ] T039 [US3] `ai` final em `public/core/games/naval.js` (depois de T027 e T038): `rules.ai = { levels: ['facil', 'medio', 'dificil'], choose }` com `ready` + `randomFleet(random)` no posicionamento e `chooseShot(viewFor(state, seat, { kind: 'pvp', outcome: null }), seat, level, random)` na batalha (contracts/naval-rules.md › Computador), substituindo o provisório de T014
- [ ] T040 [US3] Calibração (depois de T033, T034 e T039): rodar `node --test tests/naval-ai.test.js tests/naval.test.js`; se a ordenação, a margem ou o tempo falharem, ajustar só os parâmetros da Decisão 12 (taxa do fácil, peso do difícil) e nunca afrouxar os critérios do teste; registrar as médias finais e os parâmetros numa nota "Valores finais" nas Decisões 12 e 14 de `specs/014-batalha-naval/research.md`
- [ ] T041 [US3] Fumaça no navegador com `node server/index.js` (depois de T040): quickstart.md › Manual — host no computador, passos 9–10 (três níveis, frota do computador pronta em < 1 s, pausa curta antes de cada tiro, médio persegue, difícil não atira em volta de afundados, demonstração difícil × fácil com frotas só no host e placar inalterado)

**Checkpoint**: US1–US3 funcionando juntas; `npm test` verde, incluindo as séries.

---

## Phase 6: User Story 4 — Assistir e acompanhar na tela do host (Priority: P2)

**Goal**: espectadores e tela do host veem as duas grades públicas, situação do posicionamento,
navios restantes por nome e de quem é a vez, nunca uma casa de navio não atingida, e as frotas
reveladas no fim; três modos e placar como no Jogo da Velha; carga com 4 mesas.

**Independent Test**: host e 3 aparelhos no modo "escolha do host": o espectador e a tela do host
acompanham os tiros em < 1 s sem ver a frota escondida e veem tudo revelado no fim (spec › US4;
quickstart.md › Manual — host no computador, passo 11).

### Tests for User Story 4

> Escrever primeiro e ver falhar antes de T044–T045.

- [ ] T042 [US4] Modos e espectadores em `tests/naval.test.js` (depois de T034): três modos com a Batalha Naval — mesas simultâneas com 6 jogadores formam 3 mesas e o espectador troca de mesa; "quem ganha fica" com 3 jogadores (vencedor fica, o próximo entra, novo `placement` para os dois); "escolha do host" com revanche; espectador que vira jogador recebe só a própria frota (`mine`) e nada da partida anterior (data-model.md › Visão.mine); placar conta vitórias e derrotas entre jogadores, "vs. computador" à parte, demonstração fora e nunca empate (data-model.md › Placar)
- [ ] T043 [P] [US4] Carga em `tests/match-load.test.js`: 8 jogadores em 4 mesas de Batalha Naval; a cada tiro, as visões do host e dos 8 montadas e serializadas em < 1 s; visão pública de uma mesa ≤ 1 KB em JSON e ≤ 1,4 KB com `fleets` e `mine` (research.md Decisão 22; SC-001)

### Implementation for User Story 4

- [ ] T044 [US4] Visão de espectador e da tela do host em `public/games/naval/client.js` (depois de T029): com `opts.mySeat === null`, os dois mares públicos ("Mar de Ana", "Mar de Bia") lado a lado em telas largas e com seletor nas estreitas, "Posicionando…"/"Pronto" de cada jogador no posicionamento, chips de navios restantes, de quem é a vez, frotas reveladas com `board.fleets` (data-model.md › Visão.fleets) no fim e na demonstração; `ready`, `next` e `remaining` de data-model.md › Visão; miniatura não tocável no cartão de mesa do host fora de "Minha jogada" (contracts/naval-ui.md › Papéis)
- [ ] T045 [US4] Estilos do espectador e do cartão do host em `public/games/naval/style.css` (depois de T030 e T044): duas grades públicas, miniatura do cartão sem rolagem horizontal, só aliases do tema
- [ ] T046 [US4] Fumaça no navegador com `node server/index.js` (depois de T045): quickstart.md › Manual — host no computador, passo 11 (mesas simultâneas com 6 abas, "quem ganha fica" com 3 abas, placar) e conferência do espectador durante e depois da partida

**Checkpoint**: US1–US4 funcionando juntas.

---

## Phase 7: User Story 5 — Confortável em qualquer tela, tema e preferência de movimento (Priority: P2)

**Goal**: grade inteira de 320 px a tablet e em paisagem baixa, seletor com troca automática ou duas
grades lado a lado, cores só do tema com símbolos e contraste, animações curtas só sem "reduzir
movimento" e sem repetição na reconexão, vibração curta e leitor de tela.

**Independent Test**: partida em 320×568, 360×740 e paisagem baixa, tema claro e escuro (se a 007
existir), "reduzir movimento" ligado e desligado (spec › US5; quickstart.md › Manual — app Android e
telas, passos 2–6).

### Tests for User Story 5

> Escrever primeiro e ver falhar antes de T049–T054.

- [ ] T047 [P] [US5] Em `tests/naval-placement.test.js` (depois de T010): `public/games/naval/style.css` sem cores fixas (`#hex`, `rgb(`, `hsl(`, nomes de cor), sem `:has()`, toda regra `animation`/`transition` de movimento dentro de `@media (prefers-reduced-motion: no-preference)` e só em `transform`/`opacity`; se a 007 trouxe um teste geral de cores fixas, incluir `public/games/naval/` nele em vez de duplicar
- [ ] T048 [US5] Cenários completos da Batalha Naval em `tests/e2e/layout.mjs` (depois de T025): 320×568, 360×740, paisagem baixa (568×320, 740×360) e tablet em paisagem (1280×800), para jogador (posicionamento e batalha), espectador e tela do host — grade inteira sem rolagem horizontal, controles fora da grade ≥ 44 px, seletor abaixo de 720 px e duas grades a partir de 720 px, em paisagem baixa grade e controles lado a lado sem rolar; girar (troca de viewport) mantém a casa marcada, a prévia e a grade escolhida; contraste ≥ 3:1 de água, acerto, afundado e navio contra o mar e ≥ 4,5:1 nos textos; com `reducedMotion: 'reduce'`, nenhuma animação em curso depois de um tiro; capturas nos dois temas se a 007 estiver na `main` (SC-007, SC-009)

### Implementation for User Story 5

- [ ] T049 [US5] Layout responsivo em `public/games/naval/style.css` (depois de T045 e T048): grade fluida pela menor dimensão, duas grades a partir de 720 px de largura, paisagem baixa (altura ≤ 500 px) com a grade pela altura e controles numa coluna ao lado, áreas seguras respeitadas (contracts/naval-ui.md › Tamanho e layout; research.md Decisão 17)
- [ ] T050 [US5] Persistência da interação em `public/games/naval/client.js` (depois de T044): a casa marcada, a prévia e a grade escolhida sobrevivem a rotação, redimensionamento e atualizações da visão da mesma partida; troca de tema durante a partida sem perder estado
- [ ] T051 [US5] Movimento em `public/games/naval/client.js` e `public/games/naval/style.css` (depois de T049 e T050): anima só as casas cujo código mudou entre duas visões seguidas da mesma mesa e partida com a página visível — nunca na primeira pintura, troca de mesa, reconexão ou volta do segundo plano; com a 008, `entrar(pop)` na marca nova (água e acerto), `destacar` nas casas do navio em sequência (afundou, ≤ 600 ms no total), `recusar` (tiro recusado), `selecionar` (Pronto), `revelar` na grade quando `fleets` chega no fim e a comemoração da base na vitória (FR-032), respeitando "Reduzir animações"; nunca `capturar` (tira o elemento do DOM); sem a 008, keyframes equivalentes só em `transform`/`opacity` sob `prefers-reduced-motion: no-preference`; a animação nunca atrasa a visão nem bloqueia toques (contracts/naval-ui.md › Movimento e vibração; research.md Decisão 19; FR-029)
- [ ] T052 [US5] Vibração em `public/games/naval/client.js` (depois de T051): `haptic()` da 006 (`public/js/platform.js`) com 15 ms ao disparar e 30 ms quando um navio próprio é atingido; falha em silêncio sem suporte (FR-030)
- [ ] T053 [US5] Leitor de tela em `public/games/naval/client.js` (depois de T052): cada casa como `<button>` com `aria-label` de contracts/naval-ui.md › Leitor de tela (Alvo e Minha frota, rótulo de data-model.md › Coordenada.rótulo), grades em `role="group"` com rótulo ("Minha frota", "Alvo: mar de Bia", "Mar de Ana"), região `aria-live="polite"` com resultados de tiros, situação do adversário no posicionamento, início da batalha e quem começa (FR-031; research.md Decisão 21)
- [ ] T054 [US5] Tema em `public/games/naval/style.css` (depois de T049 e T002): se a 007 estiver na `main`, apontar os aliases `--naval-*` para os tokens dela conforme a tabela de research.md Decisão 18 (`--board-cell`, `--board-line`, `--danger-text`, `--highlight-text`, `--ok-text`…; nunca as cores de preenchimento como traço sobre a casa) e conferir contraste ≥ 3:1 nos dois temas; se algum par falhar, propor o token no contrato da 007 em vez de criar cor no jogo; se não, manter o mapeamento para as variáveis atuais e registrar em research.md Decisão 18 (FR-028)
- [ ] T055 [US5] Rodar `node tests/e2e/layout.mjs` (T048) e `npm test` (T047) e corrigir em `public/games/naval/style.css` e `public/games/naval/client.js` o que falhar; fumaça no navegador com tamanhos emulados, "reduzir movimento" emulado e escala de cinza (quickstart.md › Manual — app Android e telas, passos 2–6, no navegador)

**Checkpoint**: todas as histórias funcionando juntas.

---

## Phase 8: Polish & Cross-Cutting Concerns

- [ ] T056 [P] Documentar as extensões da base: `rules.waitingOn` e o terceiro argumento `info` do `viewFor` em `specs/003-jogos-classicos/contracts/turn-rules.md`; o campo `waiting` da visão da mesa e um exemplo de `move` da Batalha Naval (`ready`, `unready`, `shot`) em `specs/003-jogos-classicos/contracts/match-protocol.md`; a Batalha Naval na lista do E2E em `specs/001-central-jogos-bingo/contracts/game-plugin.md` (plan.md › Source Code)
- [ ] T057 [P] Atualizar `README.md` (lista de jogos: Batalha Naval com posicionamento, informação oculta e computador em três níveis) e `specs/014-batalha-naval/checklists/requirements.md` se algo mudou na implementação
- [ ] T058 Rodar `node tests/e2e/layout.mjs` e `npm test`; corrigir os defeitos encontrados (em qualquer arquivo) até os dois passarem, com `tests/velha*.test.js`, `tests/bingo.test.js` e `tests/match-*.test.js` sem mudança de expectativa
- [ ] T059 `npx cap sync android` e `android/gradlew.bat assembleDebug` (assinado com a chave fixa); no emulador, instalar por cima da versão anterior (nome salvo e último jogo mantidos) e percorrer quickstart.md › Manual — app Android e telas, passos 1–6 e 8 (host que também joga), em 320 px e tablet, retrato e paisagem, com e sem "reduzir movimento"; demonstração difícil × difícil até o fim sem nenhum tiro acima de 2 s
- [ ] T060 Revisão independente (código, testes de vazamento, E2E e capturas), com atenção a qualquer caminho em que o estado bruto ou `match.history` possa chegar a uma visão, e correção dos achados; repetir `npm test` e o E2E depois das correções
- [ ] T061 Versão MINOR 3.x.0 definida no release (research.md Decisão 23) em `package.json`, `package-lock.json`, `public/core/api.js` (`VERSION`) e `android/app/build.gradle` (`versionCode` maior que o da última versão publicada e `versionName`); `tests/app-version.test.js` verde
- [ ] T062 Atualizar `PENDENCIAS.md` (P9: Batalha Naval entregue como teste; bugs descobertos; linha em "Histórico"); commit sem dados pessoais nem links de sessão (hooks `pre-commit` e `commit-msg`); CI verde, incluindo a conferência do certificado de assinatura; release `v3.x.0-teste` publicado como pré-lançamento
- [ ] T063 Dono do produto: validar quickstart.md › Manual — app Android e telas, passo 7, em **2 aparelhos reais** (SC-010) — partidas completas entre duas pessoas e contra o computador nos 3 níveis, reconexão, revanche e um espectador, aprovando o posicionamento, a troca de grades e os avisos em celular pequeno, e medindo o SC-005 com uma pessoa que nunca jogou (Aleatório + primeiro tiro < 1 min; 5 navios à mão em 360 px < 2 min sem navio fora da casa pretendida) — e registrar a aprovação em `PENDENCIAS.md`; só então marcar a Batalha Naval como concluída na P9 (até lá, o release continua como teste)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: sem dependências; T001 ∥ T002.
- **Foundational (Phase 2)**: depende de T001. Frota: T003 → T004. Base: T005 → T006 → T007.
  As duas trilhas correm em paralelo; T008 fecha a fase. **Bloqueia** todas as histórias.
- **US1 (Phase 3)**: depois da fase 2. Testes T009, T010, T011, T012 e T013 em paralelo.
  `naval.js`: T014 → T015; T016 em paralelo; T017 depois de T015 e T012; T018 depois de T010;
  T019 depois de T017 e T018; T020 depois de T013 e T019; T021 fecha a história.
- **US2 (Phase 4)**: depende da US1 (mesmo `naval.js`, mesmo `client.js` e a fase de batalha só
  existe depois do posicionamento). T022 depois de T009 (mesmo arquivo); T023 depois de T011; T024
  e T025 em paralelo com eles (T025 depois de T013). T026 depois de T024; T027 depois de T014 e T022;
  T028 → T029 (`client.js`); T030 depois de T020 e T028; T031 fecha.
- **US3 (Phase 5)**: depois da fase 2 para a IA (`naval-ai.js` só depende de `naval-fleet.js` e do
  formato da visão); T039 e T040 dependem de T027. `tests/naval-ai.test.js`: T032 → T033. IA:
  T035 → T036 ∥ T037 → T038 → T039 → T040 → T041. T034 depois de T022 (mesmo `tests/naval.test.js`).
- **US4 (Phase 6)**: depois da US2. T042 depois de T034 (mesmo arquivo); T043 em paralelo. T044
  depois de T029; T045 depois de T030 e T044; T046 fecha.
- **US5 (Phase 7)**: depois da US4 (mesmos `client.js` e `style.css`). T047 ∥ T048. `style.css`:
  T049 → T051 → T054; `client.js`: T050 → T051 → T052 → T053; T055 fecha.
- **Polish (Phase 8)**: depois das histórias. T056 ∥ T057; T058 → T059 → T060 → T061 → T062 →
  T063. T063 é a última e fecha a feature.

### Arquivos com um responsável por vez

- `public/core/games/naval.js`: T014 → T015 → T027 → T039.
- `public/core/games/naval-ai.js`: T035 → T036 → T037 → T038.
- `public/games/naval/client.js`: T019 → T028 → T029 → T044 → T050 → T051 → T052 → T053.
- `public/games/naval/style.css`: T020 → T030 → T045 → T049 → T051 → T054.
- `tests/naval.test.js`: T009 → T022 → T034 → T042.
- `tests/naval-hidden.test.js`: T011 → T023.
- `tests/naval-ai.test.js`: T032 → T033.
- `tests/naval-placement.test.js`: T010 → T047.
- `tests/e2e/layout.mjs`: T013 → T025 → T048.

### User Story Dependencies

- **US1 (P1)**: só da fundação; posicionamento jogável e testável sozinho (a batalha começa e para).
- **US2 (P1)**: depende da US1; junto com ela forma o MVP entre duas pessoas.
- **US3 (P2)**: a IA (T032–T038) só depende da fundação e pode andar em paralelo com US1/US2; a
  ligação ao jogo (T039–T041) espera a US2.
- **US4 (P2)**: depende da US2 (visão pública da batalha e resultado).
- **US5 (P2)**: depende da US4 (refina layout, movimento e acessibilidade de todos os papéis).

### Within Each User Story

- Testes escritos antes e falhando → regras/IA no núcleo → cliente (`client.js`) → estilos
  (`style.css`) → fumaça no navegador; checkpoint ao fim de cada fase.

### Parallel Opportunities

- Setup: T001 ∥ T002.
- Foundational: (T003 → T004) ∥ (T005 → T006 → T007).
- US1: T009 ∥ T010 ∥ T011 ∥ T012 ∥ T013; depois T014 ∥ T016 ∥ T018.
- US2: T024 ∥ T025 ∥ (T022, T023); depois T026 ∥ T027.
- US3: T032–T038 em paralelo com US1/US2 (arquivos próprios).
- US4: T042 ∥ T043.
- US5: T047 ∥ T048.
- Polish: T056 ∥ T057.

---

## Parallel Example: Foundational

```text
Agente A (frota):  T003 tests/naval-fleet.test.js → T004 public/core/games/naval-fleet.js
Agente B (base):   T005 tests/match-waiting.test.js → T006 turn-game.js → T007 cpu.js
```

## Parallel Example: User Story 1

```text
# Testes da US1 juntos (arquivos diferentes):
T009 tests/naval.test.js
T010 tests/naval-placement.test.js
T011 tests/naval-hidden.test.js
T012 tests/catalog-meta.test.js
T013 tests/e2e/layout.mjs

# Depois dos testes:
T014 public/core/games/naval.js | T016 public/games/naval/icon.svg | T018 public/games/naval/placement.js
```

## Parallel Example: User Story 2

```text
T022 tests/naval.test.js | T023 tests/naval-hidden.test.js | T024 tests/match-ui.test.js | T025 tests/e2e/layout.mjs
T026 public/js/match-ui.js | T027 public/core/games/naval.js
```

## Parallel Example: User Story 3 (enquanto US1/US2 seguem)

```text
Agente A (IA):      T032 → T033 tests/naval-ai.test.js; T035 → T036 → T037 → T038 naval-ai.js
Agente B (jogo):    T014 → T015 → T027 naval.js; T019 → T028 → T029 client.js
Depois dos dois:    T039 → T040 → T041
```

## Parallel Example: User Story 4 e 5

```text
T042 tests/naval.test.js | T043 tests/match-load.test.js
T047 tests/naval-placement.test.js | T048 tests/e2e/layout.mjs
```

---

## Implementation Strategy

### MVP First (User Stories 1 e 2)

1. Fase 1 (Setup) → Fase 2 (frota e extensões da base, com Jogo da Velha intacto).
2. Fase 3 (US1): posicionamento simultâneo com 0 vazamentos.
3. Fase 4 (US2): batalha, vitória, revelação, estatísticas, revanche — com a prova de
   indistinguibilidade em todos os canais.
4. **Parar e validar**: quickstart.md › Manual — host no computador, passos 1–8, e
   `node tests/e2e/layout.mjs`.

### Incremental Delivery

1. Setup + Foundational → base estendida, Jogo da Velha e Bingo intactos.
2. + US1 → posicionamento.
3. + US2 → partida completa entre pessoas (MVP).
4. + US3 → computador em três níveis e demonstração (o dono exige computador antes do release: 003 ›
   Assumptions › Ordem de entrega, então o release só sai com a US3).
5. + US4 → espectadores, tela do host, três modos e carga.
6. + US5 → telas, tema, movimento, vibração e leitor de tela.
7. Polish → documentação dos contratos, E2E, emulador, revisão, versão, release de teste e
   validação em 2 aparelhos reais (SC-010).

### Parallel Team Strategy

1. Duas pessoas na fundação (frota ∥ base).
2. Depois: A na IA (US3, `naval-ai.js` e `tests/naval-ai.test.js`), B nas regras e no cliente
   (US1 → US2), C nos testes de vazamento e E2E (T011, T013, T023, T025).
3. US4 e US5 em sequência no cliente (um responsável por `client.js` e `style.css`).

---

## Notes

- [P] = arquivos diferentes, sem dependência de tarefa incompleta.
- Mudanças na base limitadas a `public/core/match/turn-game.js` e `public/core/match/cpu.js`, sempre
  opcionais (sem o gancho, comportamento da 3.1.0); `public/core/hub.js`, `public/core/games/velha.js`,
  `public/core/games/bingo.js`, `server/` e `android/app/src/main/java/` não mudam (plan.md ›
  Structure Decision); se for preciso, registrar a razão em `research.md` antes.
- Nenhuma visão, evento, erro ou resposta de reconexão pode depender da frota escondida antes do fim
  com resultado: qualquer campo novo na visão entra também no teste de indistinguibilidade.
- Todo commit atualiza `PENDENCIAS.md` (hook `pre-commit`); nada de dados pessoais nem links de
  sessão em mensagens de commit (hook `commit-msg`).
- Textos, regras, nomes dos navios, arte e "Como jogar" escritos pelo projeto (constituição,
  princípio V).
