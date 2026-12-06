---
description: "Lista de tarefas da feature 018 (Ludo: mesas de 2 a 4, regras com dado no host, barreiras, computador, tabuleiro e ficha)"
---

# Tasks: Ludo

**Input**: Design documents from `/specs/018-ludo/`

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md),
[data-model.md](./data-model.md), [contracts/ludo-rules.md](./contracts/ludo-rules.md),
[contracts/match-seats.md](./contracts/match-seats.md), [contracts/ludo-ui.md](./contracts/ludo-ui.md),
[quickstart.md](./quickstart.md)

**Tests**: incluídos e escritos **antes** da implementação. A constituição (princípio VI) exige
testes automatizados das regras de cada jogo. Além disso:

- SC-002 e SC-003 pedem 100% dos casos com dado programado;
- SC-004 pede a distribuição do dado do host;
- SC-005 e SC-009 pedem séries do computador com semente fixa;
- SC-007 pede o E2E de layout;
- SC-010 pede as suítes do Bingo, do Jogo da Velha e da base de partidas intactas.

**Organization**: as tarefas seguem as histórias da [spec](./spec.md):

| História | Conteúdo | Prioridade |
| --- | --- | --- |
| US1 | Partida entre 2 a 4 pessoas numa mesa | P1 |
| US2 | Barreiras opcionais | P2 |
| US3 | Computador para completar lugares | P2 |
| US4 | Ficha no catálogo e "Como jogar" | P2 |
| US5 | Mesas simultâneas de 2 a 4 | P3 |

A fase 2 faz o ajuste **genérico e opcional** da base de partidas (`public/core/match/*`) para
mesas de 2 a 4 lugares (FR-028, [contracts/match-seats.md](./contracts/match-seats.md)). Se a
feature 017 (Dominó) já tiver entregado parte desse ajuste, as tarefas só conferem o que ela fez e
acrescentam o que falta (research.md Decisão 9). Se os nomes da 017 forem diferentes, os dela valem.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: pode rodar em paralelo (arquivos diferentes, sem dependência de tarefa incompleta).
- **[Story]**: história da spec atendida (US1 a US5).
- Campos com restrição citam `data-model.md › Entidade.campo`, que é a fonte canônica. A tarefa só
  repete uma regra quando a estreita.

## Path Conventions

Projeto único (plan.md › Structure Decision):

- regras em `public/core/games/ludo.js`, IA em `public/core/games/ludo-ai.js`;
- cliente em `public/games/ludo/` (`client.js`, `geometry.js`, `style.css`, `icon.svg`);
- interface comum em `public/js/match-ui.js`, base em `public/core/match/`;
- testes em `tests/` (`node --test`, via `npm test`);
- E2E de layout em `tests/e2e/layout.mjs` (Playwright, fora do `npm test`).

---

## Phase 1: Setup

**Purpose**: esqueletos, ajudantes de teste e a situação das features 007, 008 e 017 na `main`.

- [ ] T001 Criar os esqueletos, **sem** registrar o jogo em `public/core/games/index.js`:
  - `public/core/games/ludo.js` com as exportações de contracts/ludo-rules.md (`rules`, `meta`,
    `create`), cujas funções lançam "não implementado";
  - `public/core/games/ludo-ai.js` com `distinctOptions`, `exposure`, `scoreMove` e `choose`, que
    também lançam "não implementado";
  - `public/games/ludo/client.js` com `mount(root, api)` chamando `createMatchUI` com um
    `createBoard` vazio;
  - `public/games/ludo/geometry.js` só com as constantes vazias de contracts/ludo-ui.md › Geometria,
    sem DOM e sem imports;
  - `public/games/ludo/style.css` só com o cabeçalho de seção.
- [ ] T002 [P] Conferir na `main` a situação das features das quais esta depende, e registrar o
  resultado como nota "Situação na implementação" nas Decisões 9, 15 e 16 de
  `specs/018-ludo/research.md`:
  - **007**: tokens `--board`, `--board-cell`, `--board-line`, `--side-1…4`, `--side-edge` e teste
    de cores fixas;
  - **008**: movimentos `rolarDado`, `deslocar`, `capturar` e `data-motion`;
  - **017** (obrigatória, ver [ROADMAP](../ROADMAP-007-019.md)): a extensão de
    `specs/017-domino/contracts/match-multiseat.md` (`minSeats`, `modes`, `seatLabels(n, teams)`,
    `setup`, `drawGroups`/`groupSizes`, `absence: 'skip'` + `setAway`, `rematchSeats`, `winners`)
    e o jogo fictício "Roda" de `tests/match-fixtures.js` já estão na `main`. Se não estiverem, o
    Ludo espera a 017 (não cria nomes paralelos).

  Os nomes valem conforme a tabela "Correspondência de nomes" de
  [contracts/match-seats.md](./contracts/match-seats.md).
- [ ] T003 [P] Acrescentar ajudantes em `tests/match-fixtures.js`, sem mudar os atuais:
  - `dieRandom(faces)`: `random` em fila que faz `1 + floor(random() × 6)` devolver as faces
    pedidas e lança erro se a fila acabar, para os testes do dado programado;
  - gerador com semente fixa (mulberry32). Se o `seeded` atual já for adequado, reaproveitá-lo;
  - ajudante para sentar N jogadores numa mesa de N lugares.

---

## Phase 2: Foundational — base de partidas com mesas de 2 a 4 (Blocking Prerequisites)

**Purpose**: o ajuste genérico de [contracts/match-seats.md](./contracts/match-seats.md) **sem** o
computador misto, que fica na US3. Todo campo novo tem padrão igual ao comportamento atual.

**⚠️ CRITICAL**: nenhuma história começa antes desta fase. O Jogo da Velha não pode mudar (SC-010).

- [ ] T004 Testes dos acréscimos do Ludo, parte 1, em `tests/match-seats.test.js` (escritos antes e
  falhando). Usam um jogo fictício de 3 lugares definido no próprio arquivo sobre a extensão da 017
  (`seats: 3`, `minSeats: 2`, `seatLabels(n, teams)`, `absence: 'skip'` + `setAway`,
  `absenceEnd: 'claim'`, `rematchSeats: 'keep'`, `starterOf`, sorteio dentro de `applyMove`).
  Cobrem:
  - `validateRules` dos acréscimos: `starterOf` só com `rematchSeats: 'keep'`, `absenceEnd` só com
    `absence: 'skip'`, itens `{cpu}` só com `rules.ai`;
  - `init(options, random, setup)` recebendo `{seats, teams, starter}`;
  - `applyMove` recebendo o `random` do host;
  - `startRound {players: [id…]}` com 2 a `seats` pessoas (regra e mensagem da 017) e, com
    computador, a mensagem "Escolha de 2 a 4 participantes, com pelo menos 2 pessoas." (a parte
    do computador misto é testada na US3);
  - lugares sorteados entre os itens (data-model.md › Lugar.index, Lugar.label);
  - prioridade de `benched` com mesas de 3 lugares (`drawGroups`/`groupSizes` em si já são
    testados pela 017);
  - com `minSeats === seats`, o `drawPairs` atual sem mudança.
- [ ] T005 Testes dos acréscimos do Ludo, parte 2, em `tests/match-seats.test.js` (depois de T004):
  - **revanche** com `rematchSeats: 'keep'` + `starterOf`: mesmos lugares e
    `setup.starter = (starterOf + 1) % n` (data-model.md › Mesa.nextStarter). É recusada com "Um
    jogador desta mesa saiu da sala." (mensagem da 017) se alguém saiu;
  - **ausência** (data-model.md › Lugar; visão `away`/`out` da 017), com relógio simulado:
    - queda → desconectado dentro do prazo (situação derivada `waiting`);
    - 5 min → `away` em mesa `pvp` (`setAway` com o conjunto completo);
    - volta → sai de `away`;
    - `onPlayerLeave` → `out` com evento `left`, `setAway(state, seats, out)` com o lugar em
      `out`, e mesa que continua;
    - `resign` → `out`;
    - todas as pessoas `out` → `aborted`; nenhuma pessoa ativa com computador na mesa → `aborted`;
  - **`claimWin`** com `absenceEnd: 'claim'`: só quando o pedinte é o único lugar com pessoa fora de
    `away ∪ out`, com `claimable.by` e a mensagem "Ainda há jogadores ativos nesta partida."; sem o
    fim automático por abandono da 017;
  - **`holdsPlayer`**: `true` para quem está `away`;
  - **placar** de mesa `pvp` de 3 lugares: V para o vencedor e D para os outros, inclusive quem saiu
    ou foi pulado (data-model.md › Placar);
  - **regressão**: regras sem os acréscimos (Jogo da Velha, "Rápido", "Roda" da 017) mantêm o
    comportamento atual e as suítes `tests/match-*.test.js` e `tests/match-multiseat.test.js` passam
    sem alteração.
- [ ] T006 Acréscimos em `public/core/match/turn-game.js` sobre a extensão da 017 (depois de T004):
  - `validateRules` com `starterOf`, `absenceEnd` e itens `{cpu}` (contracts/match-seats.md ›
    Campos opcionais acrescentados);
  - `createMatch` passa `setup.starter` a `init`, e `playMove` passa o `random` do host a
    `applyMove`;
  - `startRound {players}` aceita itens `{cpu: nível}` no modo `host` quando há `rules.ai`
    (data-model.md › Lugar.playerId, Lugar.name).

  Nada de `minSeats`, `modes`, `seatLabels`, `drawGroups` ou `setMode` é recriado: vêm da 017.
- [ ] T007 [P] Em `public/core/match/tables.js` (depois de T004): só conferir que `drawGroups` da 017
  dá prioridade a `benched` com `max: 3`; nenhuma função nova.
- [ ] T008 Revanche em `public/core/match/turn-game.js` (depois de T005 e T006). Com
  `rematchSeats: 'keep'` (017) e `starterOf`:
  - mantém lugares e níveis;
  - grava `table.nextStarter = (starterOf(estadoAnterior) + 1) % n`
    (data-model.md › Mesa.nextStarter) e chama `init(…, {seats: n, teams: null, starter: nextStarter})`;
  - exige todas as pessoas da partida na sala (mensagem da 017).

  Sem `starterOf`, a revanche segue a 017 (`'keep'`) ou a 003 (`'rotate'`).
- [ ] T009 Ausência em `public/core/match/turn-game.js` (depois de T008), só quando
  `rules.absence === 'skip'`:
  - `setAway(state, seats, out)` com o 3º argumento (lugares em `out`);
  - com `absenceEnd: 'claim'`: sem o fim automático por abandono; `claimWin` com `claimable.by` só
    quando o pedinte é o único lugar com pessoa ativa e não há computador;
  - `aborted` quando nenhuma pessoa resta ativa e há computador, ou quando todas estão em `out`;
  - `holdsPlayer` como na 017.

  Sem `absenceEnd`, o caminho da 017 não muda (contracts/match-seats.md › Ausência com computador
  na mesa).
- [ ] T010 [P] Em `public/core/match/scoreboard.js` (depois de T005): `recordResult` para mesa `pvp`
  de N lugares, com V para o vencedor e D para todas as outras pessoas, inclusive quem saiu ou foi
  pulado (data-model.md › Placar, linha "Mesa `pvp` sem computador"). Com 2 lugares, o resultado é
  idêntico ao atual.
- [ ] T011 [P] Incorporar os acréscimos de [contracts/match-seats.md](./contracts/match-seats.md) ao contrato da 017 (`specs/017-domino/contracts/match-multiseat.md`) e aos contratos da 003:
  - campos opcionais em `specs/003-jogos-classicos/contracts/turn-rules.md`;
  - ações e campos de visão novos em `specs/003-jogos-classicos/contracts/match-protocol.md`;
  - em cada um, nota de que valem para qualquer jogo e não mudam o Jogo da Velha.
- [ ] T012 Rodar `npm test` (depois de T006–T010). Devem passar `tests/match-seats.test.js` (partes 1
  e 2) e, **sem nenhuma alteração**, `tests/velha*.test.js`, `tests/bingo.test.js`,
  `tests/match-*.test.js` (inclusive `tests/match-multiseat.test.js` da 017) e `tests/catalog-meta.test.js` (SC-010).

**Checkpoint**: a base aceita mesas de 2 a 4 lugares e a situação de cada lugar, e todos os jogos
atuais continuam idênticos.

---

## Phase 3: User Story 1 — Partida de Ludo entre 2 a 4 pessoas numa mesa (Priority: P1) 🎯 MVP

**Goal**: no modo "uma mesa", de 2 a 4 pessoas jogam uma partida completa com o dado sorteado no
host, barreiras desligadas, revanche, reconexão e saída.

**Independent Test**: com host e 4 jogadores (abas ou aparelhos), iniciar o Ludo em "uma mesa" e
jogar até o fim. Conferir:

- o sorteio de quem começa;
- a saída só com 6, a jogada extra com 6 e a perda da vez no terceiro 6;
- a captura, as casas seguras e o número exato para o centro;
- o passe e a jogada automáticos;
- o vencedor e a revanche.

Referências: spec › US1; quickstart.md › 3, passos 3–9 sem computador.

### Tests for User Story 1

> Escrever primeiro e ver falhar antes de T019–T028.

- [ ] T013 [P] [US1] Testes de geometria em `tests/ludo-geometry.test.js`, que importa só
  `public/games/ludo/geometry.js`:
  - 52 casas únicas no `TRACK`, cada uma vizinha da seguinte por lado ou canto;
  - `TRACK[13c]` encosta na base da cor `c` (data-model.md › Constantes do tabuleiro.START);
  - `TRACK[(13c + 50) % 52]` encosta em `HOME[c][0]` (data-model.md › Constantes do
    tabuleiro.LAST_TRACK);
  - `HOME[c]` com 5 casas e `HOME[c][4]` encostando no centro (data-model.md › Constantes do
    tabuleiro.HOME_FIRST, Constantes do tabuleiro.HOME_LAST);
  - `SAFE` igual a {0, 8, 13, 21, 26, 34, 39, 47} (data-model.md › Constantes do tabuleiro.SAFE,
    Constantes do tabuleiro.STAR);
  - nenhuma sobreposição entre trilho, retas, bases e centro;
  - `cellOf` para progresso −1, 0, 50, 51, 55 e 56;
  - `rotate` aplicado 4 vezes = identidade;
  - `turnsFor(3) = 0` e `turnsFor(c)` põe a cor `c` no canto inferior esquerdo.
- [ ] T014 [P] [US1] Testes das regras, parte 1, em `tests/ludo.test.js`, com o `dieRandom` de T003:
  - **constantes e configuração**: `rules.seats = 4`, `minSeats = 2`, `seatLabels(n, teams)` para 2, 3 e 4
    (data-model.md › Constantes do tabuleiro.COLORS_FOR, EstadoDoLudo.colors),
    `modes = ['tables', 'host']`, `rematchSeats: 'keep'`;
  - **`init`** com `setup.starter = null` (data-model.md › EstadoDoLudo.n, EstadoDoLudo.pieces,
    EstadoDoLudo.status, EstadoDoLudo.phase, EstadoDoLudo.opening):
    - fase `opening` com todas as peças em −1;
    - sorteio de quem começa com maior único;
    - empate no maior, em que só os empatados lançam de novo, na ordem horária a partir do lugar 0;
    - `starter` e `turn` ao fim (data-model.md › EstadoDoLudo.starter, EstadoDoLudo.turn);
  - **`init`** com `setup.starter = k`: fase `play` com a vez de `k`;
  - **lançamento** (data-model.md › EstadoDoLudo.die, EstadoDoLudo.seq, EstadoDoLudo.awaiting):
    `die` de 1 a 6 vindo só do `random`, `seq` + 1 a cada lançamento e um campo `die` enviado na
    jogada ignorado (FR-005);
  - **6 seguidos** (data-model.md › EstadoDoLudo.sixes): `sixes` sobe com 6 e zera quando a vez
    passa;
  - **terceiro 6**: `last.kind = 'third-six'`, a vez passa e as jogadas anteriores ficam;
  - **passe**: 0 jogadas → passe com `reason` em pt-BR, ou novo lançamento se foi 6, que conta para
    os 6 seguidos (data-model.md › ÚltimaJogada.kind, ÚltimaJogada.reason, ÚltimaJogada.again);
  - **jogada automática**: 1 jogada distinta (inclusive várias peças na base com 6) é aplicada na
    hora com `auto: true` e a peça de menor número (data-model.md › ÚltimaJogada.auto,
    Opção.piece, Opção.pieces);
  - **escolha**: com ≥ 2 jogadas, `awaiting = 'piece'` e `last.kind = 'choose'`;
  - **recusas**: as 8 mensagens exatas de data-model.md › Validação, na ordem, sem mudar estado nem
    vez (SC-002);
  - **peça de outra cor** (SC-002): uma jogada com `seat`/`color` de outro lugar só considera as
    peças de quem enviou (data-model.md › Validação), e nenhuma peça de outro lugar muda.
- [ ] T015 [US1] Testes das regras, parte 2, em `tests/ludo.test.js` (depois de T014):
  - **jogadas** com barreiras desligadas (data-model.md › Opção.kind, Opção.from, Opção.to,
    Opção.captures, Opção.safe, EstadoDoLudo.options):
    - saída para 0 com 6, inclusive com peça adversária na saída;
    - andar;
    - captura simples e múltipla em casa comum (data-model.md › ÚltimaJogada.captured);
    - nada de captura nas 8 casas seguras, na reta final e no centro;
    - peça de lugar `left` nem captura nem é capturada;
    - número exato para 56 e peça indisponível quando `p + d > 56`;
    - peças na mesma posição agrupadas numa só opção;
  - **fim da partida**: quarta peça no centro → `phase = 'over'`, `winner` e
    `outcome = {winner, reason: 'win', detail: {home}}` (data-model.md › EstadoDoLudo.winner;
    FR-015);
  - **`setAway`**: `skipped` e `left` passam a vez se era dele e descartam `awaiting = 'piece'`;
    em `opening`, o lugar sai de `contenders`; `left → active` faz as peças guardadas reaparecerem
    (data-model.md › Transições);
  - **próxima vez** em ordem horária pulando `skipped` e `left`, e vez parada sem lugar ativo;
  - **`viewFor`**: igual para os lugares 0..n−1 e `null`, sempre cópia, com −2 para peças de lugar
    `left` e `home: int[n]`;
  - **imutabilidade**: `applyMove` não muda o estado recebido (estado congelado em profundidade);
  - **`legalMoves`**: coerente com `applyMove` em 300 posições geradas com semente fixa;
  - **`starterOf`**;
  - **textos puros** `describeLast(last, labels)` e `describePiece(state, seat, piece)` com as frases
    de research.md Decisão 17 ("Azul tirou 6 e saiu da base.", "Laranja tirou 4, andou com a peça 2
    e capturou uma peça do Verde.", "Peça 2 do Laranja, casa 14 do trilho", "na reta final,
    faltam 2", …).
- [ ] T016 [P] [US1] Testes de integração com a base em `tests/ludo-match.test.js` (com
  `tests/match-fixtures.js`):
  - **"uma mesa"** com 2, 3 e 4 pessoas por `startRound {players}`: os outros assistem, as cores são
    sorteadas e o limite é de 4;
  - **revanche** com as mesmas cores e o próximo em sentido horário começando
    (data-model.md › Mesa.nextStarter), e recusada com "Um jogador desta mesa saiu da sala." quando
    alguém da partida saiu (FR-025);
  - **queda e volta**: queda → "aguardando" → volta em < 5 min continua; 5 min → `skipped` com a vez
    passando sozinha → volta joga na próxima vez dele;
  - **saída** no meio: peças fora, a partida continua e o placar dá D a quem saiu;
  - **`claimWin`** só com um lugar ativo;
  - **host encerra** → `aborted`, fora do placar;
  - **dado** (SC-004): 60 000 lançamentos pelo `random` do host com cada face entre 15,7% e 17,7%; um
    `move` com `die` enviado pelo jogador não muda o número;
  - **toques e jogadas simultâneas**: dois `roll` seguidos valem um lançamento; ações quase
    simultâneas → só a do lugar da vez;
  - **visão** igual para jogadores, espectadores e host.
- [ ] T017 [P] [US1] Casos **novos** em `tests/match-ui.test.js` (os existentes não mudam), para
  jogos com `seatRange.max > 2`:
  - modo `host` rotulado "Uma mesa" e só os modos de `view.modes` no seletor;
  - escolha de 2 a 4 participantes com recusa local de repetidos e de menos de 2 pessoas;
  - `turnText` "Vez de Ana (Verde)" e `outcomeText` "Ana (Verde) venceu.";
  - situação do lugar: "aguardando", "pulado", "saiu";
  - com 2 lugares, todos os textos atuais idênticos.
- [ ] T018 [P] [US1] Suíte `ludo` em `tests/e2e/layout.mjs`, chamada com `--only ludo`:
  - tamanhos 320×640, 360×740, 740×360 e 1024×768, nos temas disponíveis;
  - jogador e host;
  - tabuleiro inteiro visível e sem rolagem horizontal;
  - "Jogar o dado" com ≥ 48 px e cada controle de jogada com ≥ 44 px;
  - em 740×360, tabuleiro e painel lado a lado sem rolar;
  - com `prefers-reduced-motion: reduce`, zero animações durante uma jogada;
  - capturas em `tests/e2e/out/018-ludo-*.png` (SC-007; contracts/ludo-ui.md › Garantias).

### Implementation for User Story 1

- [ ] T019 [P] [US1] Geometria em `public/games/ludo/geometry.js` (depois de T013): `SIZE`, `TRACK`,
  `HOME`, `BASE`, `CENTER`, `CENTER_SLOT`, `SAFE`, `cellOf`, `rotate` e `turnsFor`, com os valores de
  research.md Decisão 2 (data-model.md › Constantes do tabuleiro.TRACK_LEN, Constantes do
  tabuleiro.START, Constantes do tabuleiro.STAR, Constantes do tabuleiro.SAFE). Sem DOM e sem
  imports.
- [ ] T020 [US1] Regras, parte 1, em `public/core/games/ludo.js` (depois de T014):
  - constantes (data-model.md › Constantes do tabuleiro.TRACK_LEN, Constantes do
    tabuleiro.LAST_TRACK, Constantes do tabuleiro.HOME_FIRST, Constantes do tabuleiro.HOME_LAST,
    Constantes do tabuleiro.CENTER, Constantes do tabuleiro.BASE, Constantes do
    tabuleiro.COLORS_FOR);
  - `rules.id`, `seats`, `minSeats`, `seatLabels` (função `(n, teams)`), `modes`, `rematchSeats: 'keep'` e
    `starterOf` (data-model.md › EstadoDoLudo.starter);
  - `init(options, random, setup)` (data-model.md › EstadoDoLudo.n, EstadoDoLudo.colors,
    EstadoDoLudo.pieces, EstadoDoLudo.status, EstadoDoLudo.phase, EstadoDoLudo.opening,
    EstadoDoLudo.turn);
  - `turn`;
  - `applyMove` com a validação na ordem de data-model.md › Validação e `GameError`;
  - lançamento com `rollDie(random)` (data-model.md › EstadoDoLudo.die, EstadoDoLudo.seq,
    EstadoDoLudo.sixes, EstadoDoLudo.awaiting);
  - fase `opening` conforme contracts/ludo-rules.md › Lançamento, itens 1–2;
  - estado novo a cada jogada.
- [ ] T021 [US1] Regras, parte 2, em `public/core/games/ludo.js` (depois de T015 e T020):
  - cálculo das jogadas distintas com barreiras desligadas, conforme contracts/ludo-rules.md ›
    Jogadas possíveis (data-model.md › Opção.piece, Opção.pieces, Opção.kind, Opção.from, Opção.to,
    Opção.captures, Opção.safe; EstadoDoLudo.options);
  - captura de todas as peças de outras cores em casa comum, sem bônus;
  - passe, jogada automática, terceiro 6 e jogar de novo (data-model.md › ÚltimaJogada.seat,
    ÚltimaJogada.die, ÚltimaJogada.kind, ÚltimaJogada.piece, ÚltimaJogada.from, ÚltimaJogada.to,
    ÚltimaJogada.captured, ÚltimaJogada.auto, ÚltimaJogada.again, ÚltimaJogada.reason;
    EstadoDoLudo.last);
  - fim com a quarta peça (data-model.md › EstadoDoLudo.winner) e `outcome` com `detail.home`;
  - `legalMoves`;
  - `viewFor` como cópia, igual para todos e com −2 para peças de lugar `left`;
  - `setAway` conforme data-model.md › Transições e contracts/ludo-rules.md › setAway;
  - funções puras exportadas `describeLast` e `describePiece` (research.md Decisão 17; já listadas
    nas exportações de contracts/ludo-rules.md).
- [ ] T022 [US1] Em `public/core/games/ludo.js` (depois de T021), versões provisórias:
  - `meta` com `id`, `name: 'Ludo'`, `icon`, `minPlayers`, `maxPlayers`, `playersLabel`,
    `shortDescription` e `description` de research.md Decisão 18, `color: 'sun'` (tabela de cores do catálogo em `specs/ROADMAP-007-019.md`) e
    `options: []` (a US2 acrescenta `barreiras`);
  - `howTo` provisório com o objetivo;
  - `rules.ai` provisório com `levels` (data-model.md › Lugar.cpuLevel) e `choose` que devolve
    `{type:'roll'}` ou a primeira opção. A US3 o substitui;
  - `export const create = createTurnBasedGame(rules, meta)`.

  Depois, registrar em `public/core/games/index.js` depois do Dominó, se já registrado, e antes do
  Xadrez (research.md Decisão 1), e rodar `npm test`: `tests/ludo.test.js`,
  `tests/ludo-geometry.test.js`, `tests/catalog-meta.test.js` e as suítes atuais verdes.
- [ ] T023 [US1] Em `public/js/match-ui.js` (depois de T017 e T012), para `seatRange.max > 2`:
  - modo `host` rotulado "Uma mesa" com a descrição de contracts/ludo-ui.md › Ajustes no
    `match-ui.js`;
  - só os modos de `view.modes`;
  - de `min` a `max` seletores de participantes com recusa local (data-model.md › Mesa.seats);
  - `turnText` e `outcomeText` para N lugares;
  - situação de cada lugar na lista (data-model.md › Lugar, `seats[].status`).

  Com 2 lugares, nada muda.
- [ ] T024 [P] [US1] **Só se a 007 ainda não estiver na `main`** (nota de T002): acrescentar ao
  `:root` de `public/css/app.css` os tokens `--board`, `--board-cell`, `--board-line`, `--side-1…4`,
  `--side-edge`, `--highlight-ink`, `--highlight-text` e `--accent-text` com os valores do bloco
  escuro do contrato da 007, com os mesmos nomes (research.md Decisão 15; contracts/ludo-ui.md ›
  Tema). Se a 007 já existir, não mexer em `app.css`.
- [ ] T025 [US1] Tabuleiro em `public/games/ludo/client.js` (depois de T019, T022 e T023):
  - `mount` com `texts` (`win`: "levou as 4 peças ao centro");
  - `createBoard()` com a grade 15×15 a partir de `geometry.js`, girada por `turnsFor(minhaCor)` só
    para o jogador sentado: casas do trilho, saídas com seta e marca de forma da cor, estrelas,
    retas finais, bases com a marca de forma e centro (contracts/ludo-ui.md › Elementos; FR-013);
  - peças `button.ludo-piece` com número e marca de forma; 2 por casa lado a lado; 3 ou mais com o
    selo "×N"; peças de lugar `left` ocultas; peças de lugar `skipped` esmaecidas com "pulado"
    (data-model.md › EstadoDoLudo.pieces, EstadoDoLudo.colors, EstadoDoLudo.status);
  - dado `div.ludo-die` com `aria-label="Dado: N"` e "–" antes do primeiro lançamento, e lista do
    sorteio na fase `opening` (data-model.md › EstadoDoLudo.die, EstadoDoLudo.opening);
  - tabuleiro com `role="group"` e `aria-label="Tabuleiro do Ludo"`;
  - `aria-label` das peças por `describePiece`.
- [ ] T026 [US1] Comportamento em `public/games/ludo/client.js` (depois de T025):
  - **"Jogar o dado"**: habilitado só na minha vez com `awaiting === 'roll'` (data-model.md ›
    EstadoDoLudo.awaiting), com `haptic()`, e desabilitado até a resposta do host;
  - **controles de jogada**: um botão por opção ("Tirar peça da base", "Peça N: andar D", "… e
    capturar", "Peça N: chegar ao centro"; data-model.md › EstadoDoLudo.options);
  - **atalho**: tocar numa peça jogável aciona a opção dela; tocar numa que não pode andar mostra
    "Essa peça não pode andar com D.";
  - **linha da última jogada** por `describeLast` (data-model.md › EstadoDoLudo.last), com
    "aguardando [nome]", "[nome] foi pulado" e "[nome] saiu da partida";
  - **leitor de tela**: frase na região `aria-live` do `match-ui` só quando `seq` muda
    (data-model.md › EstadoDoLudo.seq);
  - **resultado**: linha "No centro: Laranja 4 · Verde 2 · …" e mascote "comemorando" para o
    vencedor (FR-041).
- [ ] T027 [US1] Estilos em `public/games/ludo/style.css` (depois de T018 e T025):
  - **cores**: só os tokens de contracts/ludo-ui.md › Tema e nenhuma cor literal; saídas e retas
    finais com fundo `--board-cell` e camada `::before` em `var(--side-N)` com `opacity: .35`, sem
    `color-mix()` (restrição da 007 para WebViews antigas); peças em `--side-1…4` com borda
    `--side-edge`; anel `--highlight-text` na peça jogável e na última jogada;
  - **casas seguras** (FR-013): estrela SVG com `currentColor` nas 4 estrelas e seta + marca de
    forma da cor nas 4 casas de saída, para não depender só da cor;
  - **marcas de forma** por `clip-path` (Laranja círculo, Amarelo triângulo, Verde quadrado, Azul
    losango);
  - **retrato**: tabuleiro `aspect-ratio: 1` com lado = largura útil, com o dado, os controles e a
    última jogada abaixo;
  - **paisagem baixa**: lado = altura útil (`--ingame-chrome-h`) e painel ao lado;
  - **tablet**: até 560 px;
  - **toque**: controles com ≥ 44 px e "Jogar o dado" com ≥ 48 px (contracts/ludo-ui.md › Layout).
- [ ] T028 [US1] Movimento em `public/games/ludo/client.js` e `public/games/ludo/style.css` (depois de
  T026 e T027):
  - **com a 008**: `rolarDado` quando `seq` muda, `deslocar` com `cells = min(d, 6)` e `capturar` no
    fantasma da peça capturada;
  - **sem a 008**: giro CSS de 400 ms, `transform` de 300 ms e opacidade de 200 ms no fantasma, só
    dentro de `@media (prefers-reduced-motion: no-preference)`;
  - **sempre**: estado final primeiro; nada anima na primeira pintura, na troca de mesa nem na
    reconexão (compara `seq`); nada anima com `data-motion="reduce"`; nenhuma animação bloqueia
    toques (FR-038; contracts/ludo-ui.md › Movimento; research.md Decisão 16).
- [ ] T029 [US1] Fumaça no navegador com `node server/index.js` (depois de T016 e T022–T028):
  - quickstart.md › 3, passos 3–9, sem computador, com 4 abas, e a revanche aceita do passo 10
    (ainda com barreiras desligadas);
  - conferir a olho que número e jogada aparecem em todas as abas em < 1 s (SC-001);
  - cronometrar de Criar sala até o primeiro lançamento com 4 lugares (< 1 min, SC-006);
  - rodar `node tests/e2e/layout.mjs --only ludo` (T018) e corrigir em
    `public/games/ludo/style.css` o que falhar.

**Checkpoint**: US1 funcional e testável sozinha; `npm test` verde (computador provisório).

---

## Phase 4: User Story 2 — Barreiras opcionais (Priority: P2)

**Goal**: o host liga "Barreiras" ao iniciar o jogo. Com ela ligada, duas peças da mesma cor de um
lugar não pulado formam uma barreira que ninguém passa nem captura.

**Independent Test**: com dado programado e numa partida real, formar uma barreira e conferir:

- que nenhuma peça passa nem para nela;
- que a saída fica bloqueada;
- que ela se desfaz.

Repetir com a opção desligada.

Referências: spec › US2; quickstart.md › 3, passo 10.

### Tests for User Story 2

- [ ] T030 [US2] Casos de barreiras em `tests/ludo.test.js` (depois de T015), com dado programado
  (data-model.md › EstadoDoLudo.barriers, Opção.forms):
  - **desligadas**: passa por duas peças da mesma cor e captura as duas;
  - **ligadas**:
    - não passa nem para em barreira própria ou adversária;
    - a saída bloqueada por barreira impede tirar peça da base, mas permite andar com outra;
    - a barreira se desfaz quando uma das peças sai;
    - peças de lugar `skipped` não formam barreira;
    - reta final e centro nunca têm barreira;
    - `forms` aparece na opção que forma barreira;
  - **recusas** de passar ou parar numa barreira (SC-002);
  - **`howTo`**: `howTo({barreiras: true})` e `howTo({barreiras: false})` trazem a linha de
    barreiras correspondente.
- [ ] T031 [P] [US2] Em `tests/ludo-match.test.js` (depois de T016):
  - a opção `barreiras` do `meta.options` chega a `init` e à visão (`board.barriers`);
  - ela vale para as revanches;
  - encerrar o jogo e iniciar de novo com outra opção mantém o placar da sessão (research.md
    Decisão 8).

### Implementation for User Story 2

- [ ] T032 [US2] Barreiras em `public/core/games/ludo.js` (depois de T030 e T021):
  - `meta.options = [{key: 'barreiras', type: 'boolean', label: 'Barreiras', default: false}]`;
  - `init` lê `options.barreiras === true` (data-model.md › EstadoDoLudo.barriers);
  - definição de barreira e teste do caminho `p+1…p+d` casa a casa no trilho comum, inclusive na
    saída (contracts/ludo-rules.md › Jogadas possíveis);
  - `Opção.forms` (data-model.md › Opção.forms);
  - linha de barreiras em `howTo(options)`.
- [ ] T033 [US2] Em `public/games/ludo/client.js` e `public/games/ludo/style.css` (depois de T032 e
  T028):
  - selo "Barreiras ligadas" ou "Barreiras desligadas" acima do tabuleiro, a partir de
    `board.barriers` (data-model.md › EstadoDoLudo.barriers);
  - texto "Peça N: formar barreira" quando `Opção.forms` (data-model.md › Opção.forms);
  - barreira destacada no tabuleiro só por tokens.

  Conferir que o formulário de opções do host (`public/js/host.js`, já usado pelo Bingo) mostra o
  campo booleano desligado por padrão. Se não mostrar, registrar o defeito em `research.md` antes de
  mudar o `host.js`.
- [ ] T034 [US2] Fumaça no navegador (depois de T031 e T033): quickstart.md › 3, passo 10, com o selo
  e "Como jogar" mostrando "ligadas", formação, bloqueio e desfazer. Acrescentar ao E2E `ludo` de
  `tests/e2e/layout.mjs` a conferência de que o selo está visível.

**Checkpoint**: US1 e US2 funcionando juntas; `npm test` verde.

---

## Phase 5: User Story 3 — Computador para completar lugares (Priority: P2)

**Goal**: o computador em três níveis completa lugares em "uma mesa", joga contra uma pessoa
sozinha (1 a 3 adversários), roda a demonstração de 2 a 4 e assume o lugar de quem saiu ou foi
pulado, com o placar do FR-027.

**Independent Test**: uma pessoa sozinha joga contra 3 computadores de níveis diferentes, e
`tests/ludo-ai.test.js` confere a legalidade, o tempo, as preferências e a ordenação.

Referências: spec › US3; quickstart.md › 1 e › 3, passos 7, 8, 12 e 13.

### Tests for User Story 3

> Escrever primeiro e ver falhar antes de T040–T045.

- [ ] T035 [P] [US3] Testes de contrato e preferências em `tests/ludo-ai.test.js`:
  - **contrato**:
    - `choose` devolve `{type:'roll'}` com `awaiting === 'roll'` e sempre uma jogada de
      `legalMoves`;
    - não muda o estado (congelado);
    - dá a mesma resposta a partir do estado e de `viewFor`, e com a mesma sequência de sorteios;
    - usa só o `random` recebido (data-model.md › Lugar.cpuLevel);
  - **`exposure`**: probabilidades exatas com adversário a 1–6, 7–12 e 13–17 casas atrás; zero em
    casa segura, na reta final e atrás de barreira (research.md Decisão 12);
  - **preferências do FR-032**, em posições montadas à mão:
    - médio e difícil capturam em 100% quando há captura;
    - preferem o centro e a saída da base com 6;
    - o difícil escolhe a casa segura em vez da exposta;
    - o fácil, em 200 sorteios da mesma posição com captura, escolhe outra jogada ao menos uma vez;
  - **tempo**: maior duração de `choose` ≤ 50 ms.
- [ ] T036 [US3] Séries em `tests/ludo-ai.test.js` (depois de T035), direto nas regras, com
  mulberry32 de semente fixa como `random` do dado e da IA (research.md Decisão 13):
  - **ordenação (FR-031)**: 400 partidas de 2 lugares por par, barreiras desligadas, metade com
    cada nível no lugar 0. Aprovação: difícil × fácil ≥ 260/400, difícil × médio ≥ 220/400 e médio
    × fácil ≥ 220/400. As taxas são impressas na saída;
  - **séries só de computadores (SC-009)**: 400 partidas distribuídas entre 2, 3 e 4 lugares ×
    barreiras ligadas e desligadas × níveis sorteados. 100% terminam com vencedor antes de 10 000
    ações;
  - **legalidade**: toda resposta está em `legalMoves`;
  - o arquivo termina em até ~60 s no computador de desenvolvimento.
- [ ] T037 [P] [US3] Casos do computador misto em `tests/match-seats.test.js` (depois de T005), com o
  jogo fictício de 3 lugares:
  - `startRound {players}` com itens `{cpu: nível}` (data-model.md › Lugar.cpuLevel, Lugar.playerId)
    e `withCpu` (data-model.md › Mesa.withCpu);
  - `playCpu {levels}` com n de 2 a 3 e `playCpu {level}` antigo (data-model.md › Mesa.kind);
  - `demo {levels}` com "Escolha de 2 a 4 níveis.";
  - `replaceWithCpu` só para lugar `skipped` ou `left`, com a mensagem do contrato, gravando
    `former` (data-model.md › Lugar.former);
  - `aborted` quando nenhuma pessoa ativa resta e há computador;
  - **placar** em todos os casos de data-model.md › Placar: `withCpu` → `vsCpu`; `former` → D;
    computador vencedor → D para todas as pessoas; demo fora.
- [ ] T038 [P] [US3] Casos do computador em `tests/ludo-match.test.js` (depois de T031;
  data-model.md › Lugar.cpuLevel, Lugar.former, Mesa.withCpu, Mesa.kind, Placar):
  - "uma mesa" com 2 pessoas + 2 computadores;
  - pessoa sozinha contra 1, 2 e 3 computadores;
  - demonstração de 2 a 4 só na visão do host e fora do placar;
  - passar ao computador o lugar de quem saiu (as peças voltam) e de quem foi pulado (quem volta
    assiste);
  - contra só computadores, ausência de 5 min → `aborted`;
  - placar do FR-027;
  - **tempo**: cada ação do computador em ≤ 2 s com relógio simulado (FR-030);
  - **fallback**: a jogada sorteada de reserva do `cpu.js` nunca é usada numa partida completa em
    cada nível.
- [ ] T039 [P] [US3] Casos **novos** em `tests/match-ui.test.js` (depois de T017):
  - "Computador (fácil/médio/difícil)" em cada seletor de participante;
  - "Jogar contra o computador" com 1 a `max − 1` adversários e o nível de cada um;
  - demonstração de `min` a `max` níveis ("Lugar 1 (Laranja)");
  - botão "Passar ao computador" no cartão do host só para lugar `skipped` ou `left`;
  - "Computador (médio) no lugar de Ana".

### Implementation for User Story 3

- [ ] T040 [US3] Em `public/core/games/ludo-ai.js` (depois de T035), conforme contracts/ludo-rules.md
  › Computador e research.md Decisão 12 (data-model.md › Opção.captures, Opção.safe, Opção.kind):
  - `distinctOptions(state, seat)`;
  - `exposure(state, seat, piece)` pelas combinações do dado dos adversários que jogam antes da
    próxima vez, com `1 − Π(1 − pᵢ)`;
  - `scoreMove(state, seat, option)` com os pesos iniciais.

  Tudo só a partir de `viewFor`, síncrono e sem relógio.
- [ ] T041 [US3] Em `public/core/games/ludo-ai.js` (depois de T040):
  - `choose(state, seat, level, random)`:
    - **fácil**: sorteio uniforme;
    - **médio**: prioridades captura > centro > sair da base > segura ou reta final > peça mais
      adiantada, com empate sorteado;
    - **difícil**: maior `scoreMove`, com empate sorteado.

  Depois, em `public/core/games/ludo.js`, substituir o `rules.ai` provisório de T022 por
  `{levels: ['facil', 'medio', 'dificil'], choose}` importado de `ludo-ai.js` (data-model.md ›
  Lugar.cpuLevel).
- [ ] T042 [US3] Calibração (depois de T036 e T041):
  - rodar `node --test tests/ludo-ai.test.js`;
  - ajustar só os pesos e as prioridades em `public/core/games/ludo-ai.js` (nunca os limites do
    teste) até atingir a meta de projeto de ≥ 72% (difícil × fácil) e ≥ 60% (pares vizinhos), com
    `choose` ≤ 50 ms;
  - registrar os pesos finais e as taxas obtidas numa nota "Valores finais" na Decisão 12 de
    `specs/018-ludo/research.md`;
  - se os limites do teste não forem alcançados, seguir research.md Decisão 13 (registrar no
    `PENDENCIAS.md` e levar ao dono; nunca baixar os limites sozinho).
- [ ] T043 [US3] Computador misto em `public/core/match/turn-game.js` (depois de T037 e T009):
  - `startRound {players}` aceitando `{cpu: nível}`, com pelo menos 2 pessoas e `table.withCpu`
    (data-model.md › Mesa.withCpu, Lugar.cpuLevel, Lugar.playerId);
  - `playCpu {levels}` com n de `minSeats` a `seats` e o lugar da pessoa sorteado, mantendo
    `playCpu {level}` (data-model.md › Mesa.kind);
  - `demo {levels}`;
  - `replaceWithCpu {table, seat, level}` com `former`, `setAway` sem o lugar e agendamento do
    computador (data-model.md › Lugar.former);
  - `aborted` quando nenhuma pessoa ativa resta e há computador;
  - visão com `withCpu` e `seats[].former`.

  `public/core/match/cpu.js` não muda.
- [ ] T044 [P] [US3] Em `public/core/match/scoreboard.js` (depois de T037 e T010): `recordResult` com
  `withCpu` e `former` conforme data-model.md › Placar (data-model.md › Mesa.withCpu, Lugar.former).
  Mesas sem esses campos têm o resultado atual.
- [ ] T045 [US3] Em `public/js/match-ui.js` (depois de T039 e T023):
  - seletores de participantes com "Computador (nível)";
  - "Jogar contra o computador" com o número de adversários e os níveis;
  - demonstração de 2 a 4;
  - "Passar ao computador" + nível no cartão do host;
  - texto "Computador (nível) no lugar de [nome]";
  - "pensando…" na vez do computador.
- [ ] T046 [US3] Fumaça no navegador (depois de T038 e T041–T045): quickstart.md › 3, passos 3, 7, 8,
  12 e 13. Inclui:
  - completar a mesa com o computador (médio);
  - passar o lugar de Caio ao computador;
  - placar em "vs. computador";
  - sozinho contra 3 níveis;
  - demonstração com 4 computadores fora do placar.

**Checkpoint**: US1 a US3 funcionando juntas; `npm test` verde, incluindo as séries.

---

## Phase 6: User Story 4 — Ficha no catálogo e "Como jogar" (Priority: P2)

**Goal**: ficha própria em Criar sala (arte, faixa de jogadores, descrição curta e cor que não
repete os vizinhos) e "Como jogar" completo, indicando as barreiras.

**Independent Test**: abrir Criar sala em 320 px e conferir a ficha; abrir "Como jogar" numa partida
com barreiras ligadas e em outra com barreiras desligadas (spec › US4).

### Tests for User Story 4

- [ ] T047 [P] [US4] Caso do Ludo em `tests/catalog-meta.test.js`:
  - faixa de jogadores igual a "De 2 a 4 por mesa, com o computador completando lugares", sem "1+";
  - descrição curta de uma frase, com no máximo 90 caracteres;
  - cor da paleta (`sun`, `orange`, `cream` ou `mint`) diferente dos vizinhos na ordem final da
    grade de 2 colunas (research.md Decisão 18; FR-040).
- [ ] T048 [US4] Em `tests/ludo.test.js` (depois de T030): `howTo(options)` devolve, em pt-BR e na
  ordem de contracts/ludo-rules.md › howTo, os tópicos:
  - objetivo e quem começa;
  - sair com 6 e jogar de novo com 6;
  - três 6 seguidos;
  - captura e casas seguras;
  - reta final e número exato;
  - passe automático;
  - barreiras ligadas ou desligadas;
  - pulado depois de sair ou de 5 min desconectado (FR-039).

### Implementation for User Story 4

- [ ] T049 [P] [US4] Arte própria em `public/games/ludo/icon.svg`: tabuleiro em cruz estilizado com
  um dado, quadrado, só com as cores da paleta da marca (feature 004) e sem marcas de terceiros
  (constituição, princípio V). O ícone é arte de marca, exceção do teste de cores fixas da 007.
- [ ] T050 [US4] Em `public/core/games/ludo.js` (depois de T047, T048 e T032):
  - `meta` final com `playersLabel`, `shortDescription` e `description` completa (modos e
    barreiras);
  - `color: 'sun'` (research.md Decisão 18; tabela de cores do catálogo em
    `specs/ROADMAP-007-019.md`);
  - `howTo(options)` final, substituindo o provisório de T022.
- [ ] T051 [US4] Em `tests/e2e/layout.mjs` (depois de T018): captura de Criar sala em 320×640 e
  360×740 com o cartão do Ludo (faixa, descrição em no máximo 2 linhas, cor diferente dos vizinhos)
  e da tela "Como jogar" aberta numa partida. Conferir no navegador que a descrição completa chega
  ao leitor de tela (`aria-describedby`).

**Checkpoint**: US1 a US4 funcionando juntas.

---

## Phase 7: User Story 5 — Mesas simultâneas de 2 a 4 jogadores (Priority: P3)

**Goal**: com 5 ou mais pessoas, a central forma mesas equilibradas de 2 a 4 que jogam ao mesmo
tempo. O host vê o andamento de cada mesa, e quem não joga escolhe qual mesa assistir.

**Independent Test**: com 7 jogadores simulados, iniciar "mesas simultâneas" e conferir:

- a divisão em 4 + 3;
- as duas partidas correndo ao mesmo tempo;
- a troca de mesa do espectador;
- o fim da rodada.

Referências: spec › US5; quickstart.md › 3, passo 11.

### Tests for User Story 5

- [ ] T052 [US5] Casos de mesas simultâneas em `tests/ludo-match.test.js` (depois de T038):
  - `startRound` no modo `tables` com 5, 7 e 9 jogadores → 3+2, 4+3 e 3+3+3, sem sobra
    (data-model.md › SessãoDeTurnos.mode, Mesa.seats);
  - partidas independentes;
  - espectador e quem terminou trocam de mesa;
  - revanche dentro da rodada com as regras de T016;
  - fim da rodada quando todas terminam ou o host encerra;
  - nova rodada com novo sorteio;
  - **carga (SC-008)**: 8 jogadores em 2 mesas de 4 com a visão montada e difundida em < 1 s.

### Implementation for User Story 5

- [ ] T053 [US5] Em `public/games/ludo/client.js` (depois de T026) e `public/js/match-ui.js` (depois
  de T045):
  - miniatura do tabuleiro sem controles e sem giro para o painel do host com várias mesas;
  - por mesa: cores, jogadores, vez e peças no centro de cada cor (data-model.md ›
    EstadoDoLudo.pieces, EstadoDoLudo.turn, EstadoDoLudo.colors);
  - descrição "O sorteio forma mesas de 2 a 4 e todas jogam ao mesmo tempo." no seletor de modo.
- [ ] T054 [US5] Em `public/games/ludo/style.css` (depois de T053 e T033): tamanho e grade da
  miniatura no painel do host, só com tokens, sem rolagem horizontal em 1024×768. Acrescentar ao E2E
  `ludo` de `tests/e2e/layout.mjs` a captura do painel do host com 2 mesas.
- [ ] T055 [US5] Fumaça no navegador (depois de T052–T054): quickstart.md › 3, passo 11, com 5 a 7
  abas.

**Checkpoint**: todas as histórias funcionando juntas.

---

## Phase 8: Polish & Cross-Cutting Concerns

- [ ] T056 [P] Atualizar a documentação:
  - `README.md`: lista de jogos com o Ludo, mesas de 2 a 4, barreiras opcionais, computador em três
    níveis, cores com marca de forma;
  - `specs/018-ludo/checklists/requirements.md`, se algo mudou na implementação.
- [ ] T057 Tema e movimento (depois de T028, T033 e T054):
  - conferir que `public/games/ludo/style.css` e `client.js` não têm nenhuma cor literal fora dos
    tokens (hex, `rgb()`, `hsl()` ou nome de cor) nem `color-mix()`; o `icon.svg` só usa cores da
    paleta da 004 (exceção de arte de marca da 007);
  - **com a 007**: incluir o jogo no teste automático de cores fixas da 007 e medir o contraste peça
    × casa ≥ 3:1 nos dois temas, nas capturas claro e escuro de T018 (FR-037);
  - **com a 008**: conferir "Reduzir animações";
  - **sem elas**: conferir o fallback com `prefers-reduced-motion` emulado (FR-038).
- [ ] T058 Rodar `node tests/e2e/layout.mjs --only ludo` e `npm test` e corrigir os defeitos
  encontrados, em qualquer arquivo, até os dois passarem. Os casos já existentes de
  `tests/velha*.test.js`, `tests/bingo.test.js`, `tests/match-*.test.js` e `tests/match-ui.test.js`
  devem ficar inalterados (só acréscimos de T017 e T039) (SC-010).
- [ ] T059 Gerar o APK com `npx cap sync android` e `android/gradlew.bat assembleDebug`, assinado
  com a chave fixa. No emulador:
  - instalar por cima da versão anterior, mantendo o nome salvo e o último jogo;
  - percorrer quickstart.md › 3 e › 4 em 320 px e tablet, retrato e paisagem baixa, com e sem
    "reduzir movimento" e com o leitor de tela (dado, vez, jogada, captura, chegada ao centro);
  - no aparelho host de referência, rodar a demonstração com 4 computadores difíceis até o fim,
    cronometrando as ações mais demoradas (nenhuma > 2 s, FR-030);
  - com o host no emulador e 2 jogadores (app e navegador) na rede local, conferir que cada número
    do dado e cada jogada aparecem nos jogadores, num espectador e no host em < 1 s (SC-001).
- [ ] T060 Revisão independente (código + E2E + capturas) e correção dos achados, com atenção à
  garantia de que o dado nunca vem do cliente (SC-004) e de que a base não mudou para o Jogo da
  Velha (SC-010). Repetir `npm test` e o E2E depois das correções.
- [ ] T061 Versão MINOR 3.x.0, definida no release: a próxima MINOR livre e **nunca a 3.3.0 nem a 3.4.0**,
  reservadas pela 007 e pela 008 (research.md Decisão 19). Atualizar `package.json`, `package-lock.json`,
  `public/core/api.js` (`VERSION`) e `android/app/build.gradle` (`versionCode` seguinte ao último
  publicado e `versionName`), e deixar `tests/app-version.test.js` verde.
- [ ] T062 Fechar a entrega:
  - atualizar `PENDENCIAS.md`: P9, etapa do Ludo entregue como teste; bugs descobertos, inclusive
    qualquer travamento das séries de SC-009 (research.md Decisão 20); linha em "Histórico";
  - commit sem dados pessoais nem links de sessão (hooks `pre-commit` e `commit-msg`);
  - CI verde, incluindo a conferência do certificado de assinatura;
  - release `v3.x.0-teste` publicado como pré-lançamento.
- [ ] T063 Dono do produto: validar quickstart.md › 4 em **2 aparelhos reais** (SC-011):
  - partidas entre pessoas e com computadores completando até 4 lugares;
  - barreiras desligadas e ligadas;
  - revanche;
  - reconexão (sair e voltar em < 5 min; > 5 min → pulado);
  - passar ao computador o lugar de quem saiu;
  - encerrar no meio.

  Registrar a aprovação em `PENDENCIAS.md`. Só então marcar o Ludo como concluído na P9; até lá, o
  release continua como teste.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: sem dependências; T001 ∥ T002 ∥ T003. T002 deve terminar antes da fase 2,
  porque decide o que já veio da 017.
- **Foundational (Phase 2)**: depende de T002 e T003. **Bloqueia** todas as histórias.
  - `tests/match-seats.test.js`: T004 → T005.
  - `turn-game.js`: T006 → T008 → T009, com a ligação de `drawGroups` de T007 depois de T006.
  - T007 e T010 em paralelo com `turn-game.js`.
  - T011 a qualquer momento da fase.
  - T012 fecha a fase.
- **US1 (Phase 3)**: depois da fase 2.
  - Testes T013, T014, T016, T017 e T018 em paralelo; T015 depois de T014 (mesmo arquivo).
  - T019 ∥ T020.
  - `ludo.js`: T020 → T021 → T022.
  - T023 depois de T017.
  - T024 a qualquer momento.
  - `client.js`: T025 → T026; `style.css`: T027 depois de T025; T028 depois de T026 e T027.
  - T029 fecha a história.
- **US2 (Phase 4)**: depois de T021 (regras) e, para a tela, de T028.
  - T030 depois de T015; T031 depois de T016.
  - T032 → T033 → T034.
- **US3 (Phase 5)**: depois da fase 2 e de T022 (`rules.ai` provisório). A IA independe do cliente
  da US1.
  - `ludo-ai.test.js`: T035 → T036.
  - T037 depois de T005; T038 depois de T031; T039 depois de T017.
  - `ludo-ai.js`: T040 → T041 → T042.
  - T043 e T044 em paralelo (arquivos diferentes); T045 depois de T023.
  - T046 fecha a história.
- **US4 (Phase 6)**: depois de T022.
  - T047 ∥ T049; T048 depois de T030 (mesmo `tests/ludo.test.js`).
  - T050 depois de T032, T047 e T048.
  - T051 depois de T018.
- **US5 (Phase 7)**: depois de T007 (`drawGroups`) e de T026.
  - T052 depois de T038.
  - T053 depois de T045; T054 depois de T053; T055 fecha a história.
- **Polish (Phase 8)**: depois das histórias desejadas.
  - T056 em paralelo com o resto.
  - T057 → T058 → T059 → T060 → T061 → T062 → T063. T063 é a última e fecha a feature.

### Arquivos com um responsável por vez

| Arquivo | Ordem |
| --- | --- |
| `public/core/match/turn-game.js` | T006 → T007 (ligação) → T008 → T009 → T043 |
| `public/core/match/scoreboard.js` | T010 → T044 |
| `public/core/games/ludo.js` | T020 → T021 → T022 → T032 → T041 (ligação da IA) → T050 |
| `public/core/games/ludo-ai.js` | T040 → T041 → T042 |
| `public/js/match-ui.js` | T023 → T045 → T053 |
| `public/games/ludo/client.js` | T025 → T026 → T028 → T033 → T053 |
| `public/games/ludo/style.css` | T027 → T028 → T033 → T054 |
| `tests/ludo.test.js` | T014 → T015 → T030 → T048 |
| `tests/ludo-match.test.js` | T016 → T031 → T038 → T052 |
| `tests/match-seats.test.js` | T004 → T005 → T037 |
| `tests/match-ui.test.js` | T017 → T039 |
| `tests/e2e/layout.mjs` | T018 → T034 → T051 → T054 |

### User Story Dependencies

- **US1 (P1)**: só da fundação; é o MVP (o jogo entre pessoas, barreiras desligadas).
- **US2 (P2)**: das regras da US1 (T021). É testável sozinha com dado programado e numa partida
  entre pessoas.
- **US3 (P2)**: da fundação e do registro do jogo (T022). A IA e a base mista independem do cliente
  da US1; os controles no `match-ui.js` vêm depois de T023.
- **US4 (P2)**: do registro do jogo (T022) e, para a linha de barreiras do "Como jogar", de T032.
- **US5 (P3)**: de `drawGroups` (T007) e do cliente da US1 (T026); não depende do computador, mas
  T053 espera T045 por usar o mesmo `match-ui.js`.

### Within Each User Story

Testes escritos antes e falhando → base ou regras no núcleo → IA → `match-ui.js` → cliente
(`client.js`) → estilos (`style.css`) → fumaça no navegador. Há um checkpoint ao fim de cada fase.

### Parallel Opportunities

- **Setup**: T001 ∥ T002 ∥ T003.
- **Fundação**: T007 ∥ T010 ∥ T011, enquanto `turn-game.js` anda (T006 → T008 → T009).
- **US1**: T013 ∥ T014 ∥ T016 ∥ T017 ∥ T018 e, depois dos testes, T019 ∥ T020 ∥ T023 ∥ T024.
- **US3**: T035 ∥ T037 ∥ T038 ∥ T039. A IA (T040–T042) pode andar em paralelo com o cliente da US1
  (T025–T028) e T043 ∥ T044.
- **US4**: T047 ∥ T049, em paralelo com US2 e US3.
- **Polish**: T056 ∥ T057.

---

## Parallel Example: Foundational

```text
# Depois de T004/T005 (testes da base):
Agente A (turn-game.js): T006 → T008 → T009
Agente B:                T007 public/core/match/tables.js
Agente C:                T010 public/core/match/scoreboard.js | T011 contratos da 003
```

## Parallel Example: User Story 1

```text
# Testes da US1 juntos (arquivos diferentes):
T013 tests/ludo-geometry.test.js
T014 tests/ludo.test.js
T016 tests/ludo-match.test.js
T017 tests/match-ui.test.js
T018 tests/e2e/layout.mjs

# Depois dos testes:
T019 public/games/ludo/geometry.js | T020 public/core/games/ludo.js | T023 public/js/match-ui.js | T024 public/css/app.css
```

## Parallel Example: User Story 3

```text
# Testes da US3 juntos:
T035 tests/ludo-ai.test.js | T037 tests/match-seats.test.js | T038 tests/ludo-match.test.js | T039 tests/match-ui.test.js

# Enquanto a US1 faz cliente e estilos:
Agente A (ludo-ai.js):    T040 → T041 → T042
Agente B (base):          T043 public/core/match/turn-game.js | T044 public/core/match/scoreboard.js
Agente C (cliente US1):   T025 → T026 → T027 → T028
```

## Parallel Example: User Story 4

```text
T047 tests/catalog-meta.test.js | T049 public/games/ludo/icon.svg
```

---

## Implementation Strategy

### MVP First (User Story 1)

1. Fase 1 (Setup) → Fase 2 (base com mesas de 2 a 4, Jogo da Velha intacto).
2. Fase 3 (US1): regras com dado no host, tabuleiro, controles ≥ 44 px, revanche, reconexão e saída.
3. **Parar e validar**: quickstart.md › 3, passos 3–9 sem computador, e
   `node tests/e2e/layout.mjs --only ludo`.

### Incremental Delivery

1. Setup + Foundational → base genérica pronta e suítes atuais verdes (SC-010).
2. + US1 → partidas entre 2 a 4 pessoas (MVP).
3. + US2 → barreiras opcionais.
4. + US3 → computador em três níveis, mesa mista, demonstração e placar do FR-027.
5. + US4 → arte, ficha conferida e "Como jogar" final.
6. + US5 → mesas simultâneas e painel do host.
7. Polish → tema e movimento conforme a 007 e a 008, E2E, emulador, revisão, versão, release de
   teste e validação em 2 aparelhos reais (SC-011).

A spec permite entregar o jogo sem a US3 se o dono preferir (spec › Decisões, Computador). Nesse
caso, o release de teste sai depois da US4, com o `rules.ai` provisório de T022 sem uso no
`match-ui.js`, e a US3 entra num release seguinte.

### Parallel Team Strategy

1. Uma pessoa faz a fundação (`turn-game.js` tem um responsável por vez).
2. Depois:
   - A: regras (`ludo.js`, US1 → US2);
   - B: IA e base mista (US3);
   - C: cliente, estilos e E2E (US1 → US5);
   - D: testes de integração, ficha e arte (T016, T038, T047–T049).

---

## Notes

- [P] = arquivos diferentes, sem dependência de tarefa incompleta.
- Nada muda em `public/core/hub.js`, `public/core/match/cpu.js`, `public/core/games/velha.js`,
  `public/core/games/bingo.js`, `server/` e `android/app/src/main/java/` (plan.md › Structure
  Decision). Se for preciso mudar, registrar a razão em `research.md` antes.
- O dado é sorteado só em `applyMove` com o `random` do host. Qualquer número vindo do cliente é
  ignorado (princípio I, SC-004).
- Todo commit atualiza `PENDENCIAS.md` (hook `pre-commit`), e as mensagens de commit não levam dados
  pessoais nem links de sessão (hook `commit-msg`).
- Textos, regras, arte e "Como jogar" são escritos pelo projeto (constituição, princípio V).
