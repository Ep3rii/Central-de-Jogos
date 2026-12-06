---
description: "Lista de tarefas da feature 011 (Jogo da Forca, jogo da sala toda no modelo do Bingo)"
---

# Tasks: Jogo da Forca

**Input**: Design documents from `/specs/011-forca/`

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md),
[data-model.md](./data-model.md), [contracts/forca-protocol.md](./contracts/forca-protocol.md),
[contracts/forca-words.md](./contracts/forca-words.md), [contracts/forca-ui.md](./contracts/forca-ui.md),
[quickstart.md](./quickstart.md)

**Tests**: incluídos — a constituição (princípio VI) e o SC-002 exigem testes automatizados de todas
as regras; o SC-003, teste de sigilo da palavra; o SC-005/SC-006, testes do banco e do sorteio; o
SC-001, teste de carga; o SC-007/SC-008, verificações de layout e contraste no E2E. Em cada
história, os testes vêm **antes** e devem falhar até a implementação. Não há computador nem níveis
(research.md Decisão 14), portanto não há série de IA.

**Organization**: uma fase por história da spec, na ordem de prioridade: **US1** (turnos com palavra
do banco, P1 — MVP), **US2** (modo livre, P2), **US3** (palavra de um jogador com rodízio, P2) e
**US4** (rodadas seguidas, categorias, placar da sessão e "telão", P3). A Forca é um plugin próprio
no modelo do Bingo: `public/core/hub.js`, `public/core/match/*`, `public/js/match-ui.js`, `server/*` e
`android/*` **não mudam** (fora a versão no release; research.md Decisão 1).

**Dependências externas**: specs 001, 003 (ganchos `onPlayerStatus`, `ctx.now`, `ctx.session`), 004,
005 e 006, já entregues. As specs [007](../007-tema-claro-escuro/spec.md) (tema) e
[008](../008-animacoes/spec.md) (animações) **não bloqueiam**: as tarefas T053 e T054 dizem o que
fazer com e sem elas.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: pode rodar em paralelo (arquivos diferentes, sem dependência de tarefa incompleta)
- **[Story]**: história da spec atendida (US1, US2, US3, US4)
- Citações de campos: `data-model.md › Entidade.campo` (fonte canônica das regras de cada campo)

## Path Conventions

Projeto único (plan.md › Structure Decision): regras puras em `public/core/games/forca-regras.js`,
banco em `public/core/games/forca-palavras.js`, plugin em `public/core/games/forca.js`, cliente em
`public/games/forca/`, testes em `tests/` (`node --test`), E2E em `tests/e2e/layout.mjs` (fora do
`npm test`).

---

## Phase 1: Setup

**Purpose**: arquivos do jogo, arte do cartão e esqueleto de estilo

- [ ] T001 Criar a pasta `public/games/forca/` e os arquivos vazios `public/core/games/forca.js`, `public/core/games/forca-regras.js` e `public/core/games/forca-palavras.js`, cada um com o cabeçalho de comentário apontando para o contrato que implementa (`specs/011-forca/contracts/forca-protocol.md`, `forca-words.md`), conforme plan.md › Source Code
- [ ] T002 [P] Criar a arte própria do cartão em `public/games/forca/icon.svg` (quadrada, trave da forca e três lacunas com uma letra, sem boneco, traço simples com as cores da paleta 004 fixas no SVG como em `public/games/velha/icon.svg`; sem marcas nem conteúdo de terceiros — constituição princípio V; contracts/forca-ui.md › Cartão na central)
- [ ] T003 [P] Criar `public/games/forca/style.css` com o cabeçalho de seção e a regra "só `var(--…)` e `currentColor`: proibido hexadecimal, `rgb()`/`hsl()` e nomes de cor" (research.md Decisão 9; contracts/forca-ui.md › Cores e tema)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: utilitários de teste, funções puras de palavras e letras, banco de palavras e esqueleto do
plugin registrado no catálogo. Usados por todas as histórias.

**⚠️ CRITICAL**: nenhuma história começa antes desta fase.

- [ ] T004 [P] Criar `tests/forca-fixtures.js` (não é `*.test.js`): reaproveita `fakeCtx`, `seeded`, `P`, `player`, `HOST`, `joinPlayer`, `leavePlayer`, `setConnected` e `throwsGame` de `tests/match-fixtures.js`; acrescenta `forcaCtx(opts)` (o `fakeCtx` com `toast` que **registra** cada aviso em `ctx.toasts` como `{message, level, to}`, já que o `fakeCtx` original descarta avisos e o SC-003 precisa conferi-los), `setupForca(ids, {words, ...ctxOpts})` (cria a Forca com `create(ctx, {}, { categories })` de `public/core/games/forca.js`; `words` monta um banco de teste de uma categoria — é assim que o teste fixa a palavra, sem nada na visão), `hostDo(game, type, payload)`, `guess(game, id, letter)`, `guessWord(game, id, word)` e `viewOf(game, who)` (data-model.md › JogoDaForca.categories)
- [ ] T005 [P] Testes das funções puras de palavras em `tests/forca-regras.test.js` (devem falhar): `baseOf` (`Ã`→`A`, `Ç`→`C`, `Ü`→`U`, `-`/espaço→`null`); `normalizeForCompare` (`'pé-de-moleque'`→`'PEDEMOLEQUE'`, `'A ÇÃO'`→`'ACAO'`); `letterOf` (`'a'`, `'ã'`, `'ç'` válidos; `''`, `'ab'`, `'1'`, `'ñ'`, `'è'` → `null`; `'e\u0301'` (e + acento combinante) vale `'E'`); `buildChars` (separadores com `sep: true` e `base: null`); `validateWord` com cada uma das 7 regras na ordem e a mensagem exata do primeiro problema, e o resultado em maiúsculas com acentos e hífen (`'pé-de-moleque'`→`'PÉ-DE-MOLEQUE'`, também quando os acentos chegam como caracteres combinantes, pela normalização `NFC`); `validateHint` (vazia → `null`, 31 caracteres, caractere inválido, mantém maiúsculas/minúsculas) (contracts/forca-words.md › Funções, Regras de `validateWord`, Regras de `validateHint`; data-model.md › Caractere.ch, Caractere.base, Caractere.sep)
- [ ] T006 Implementar e exportar `baseOf`, `normalizeForCompare`, `letterOf`, `validateWord`, `validateHint` e `buildChars` em `public/core/games/forca-regras.js`, com `normalize('NFC')` na entrada, `normalize('NFD')` para achar a base e o alfabeto do contrato (research.md Decisão 4; data-model.md › Caractere.ch, Caractere.base, Caractere.sep); T005 passa
- [ ] T007 [P] Testes do banco em `tests/forca-palavras.test.js` (devem falhar): ≥ 6 categorias com `id` único em `[a-z-]` e `name` não vazio; ≥ 30 palavras por categoria; toda palavra passa em `validateWord` e já está na forma devolvida por ele; nenhuma duplicata por `normalizeForCompare` no banco inteiro; pelo menos uma palavra com espaço e uma com hífen; lista de termos proibidos escrita pelo próprio teste ausente de toda palavra normalizada (contracts/forca-words.md › Banco; data-model.md › Banco de palavras.CATEGORIES[], Banco de palavras.words[]; SC-005)
- [ ] T008 Escrever o banco próprio em `public/core/games/forca-palavras.js` (`export const CATEGORIES`): `animais`, `frutas-comidas`, `paises`, `casa`, `profissoes`, `esportes`, com os nomes de exibição da data-model e ≥ 30 palavras comuns do português do Brasil cada, escritas pelo projeto, em maiúsculas com acentos, algumas com espaço ou hífen; sem palavrões, ofensas, marcas, personagens ou nomes de pessoas reais (data-model.md › Banco de palavras.CATEGORIES[], Banco de palavras.words[]; FR-004; constituição princípio V); T007 passa (depende de T006)
- [ ] T009 [P] Caso novo em `tests/catalog-meta.test.js`: a Forca está no catálogo com `playersLabel` "Sozinho ou com a sala toda" (sem "1+"), `shortDescription` com no máximo 90 caracteres terminando em ponto, `color` `sun` (ou, se a ordem real de registro for outra, a cor da paleta que passa no teste de vizinhos já existente — research.md Decisão 9) e `minPlayers: 1`; `meta.options` vazio conferido em `games.forca.meta` (o `catalog()` não expõe `options`) (contracts/forca-protocol.md › Plugin; FR-029)
- [ ] T010 Esqueleto do plugin em `public/core/games/forca.js`: `meta` exatamente como contracts/forca-protocol.md › Plugin; `create(ctx, options, deps = {})` com `deps.categories` (padrão `CATEGORIES`), a fase inicial `setup`, as opções padrão, `roundNo = 0`, `round = null` e os campos de `ctx.session` (`wins`, `used`, `lastBankKey`, `lastStarterId`, `lastOrder`, `lastChooserId`) inicializados direto nele sem apagar o que já existir; ação do host `setOptions` (parcial, só em `setup`/`over`, "Opção inválida." para valor desconhecido); visão base por destinatário (`gameId`, `phase`, `options`, `categories`, `canUsePlayerWord`, `playerWordHint`, `howTo: []`, `round: null`, `scoreboard: []`, `me` só para jogadores com `reason: 'not-started'`) (data-model.md › JogoDaForca.phase, JogoDaForca.options, JogoDaForca.roundNo, JogoDaForca.round, JogoDaForca.session, JogoDaForca.categories, Opções.mode, Opções.source, Opções.category)
- [ ] T011 Registrar a Forca em `public/core/games/index.js` (import de `./forca.js` e entrada no fim da lista `plugins`, depois do último jogo já registrado — na ordem das specs, depois do Reversi; `specs/ROADMAP-007-019.md`); T009 passa e `npm test` continua verde para Bingo e Jogo da Velha (depende de T010)

**Checkpoint**: a Forca aparece no catálogo e abre na fase `setup`; regras de palavras e banco testados.

---

## Phase 3: User Story 1 — Rodada em turnos com palavra do banco (Priority: P1) 🎯 MVP

**Goal**: o host inicia a Forca com as opções padrão (turnos, banco, qualquer categoria); todos veem
lacunas, dica, forca, "Erros: N de 6" e de quem é a vez; o jogador da vez palpita letra ou chuta a
palavra; a rodada termina em vitória (última lacuna ou chute certo) ou sem vencedor (6 erros ou
ninguém mais pode adivinhar). Funciona com uma pessoa sozinha.

**Independent Test**: com o host e 2 jogadores (e depois com 1 só), jogar rodadas completas no modo
turnos (spec US1 cenários 1–12; quickstart.md › Manual passos 1–7 e 10).

### Tests for User Story 1 ⚠️

> Escrever primeiro e confirmar que falham.

- [ ] T012 [P] [US1] Testes das regras da rodada em `tests/forca-regras.test.js`: `applyLetter(round, letter)` revela todas as ocorrências pela base (`A` em `AÇÃO` revela `A` e `Ã`; `C` revela `Ç`), letra errada soma 1 em `errors`, letra já em `hits`/`misses` é recusada sem erro; `applyWord(round, guess)` com e sem acentos (`acao` acerta `AÇÃO`, `beija flor` acerta `BEIJA-FLOR`), errado soma 1 erro e põe o jogador em `out`; `isComplete`; `checkEnd` devolve `hanged` com 6 erros, `solved`/`guessed` com `by` e `winners`, `no-guessers` quando ninguém pode adivinhar, e a precedência palavra completa > `hanged` > `no-guessers` (último jogador chuta errado no 6º erro → `hanged`); `nextTurn(order, fromId, canPlay)` pula `out` e desconectados e devolve `null` quando ninguém conectado pode; `pickStarter(order, lastStarterId, lastOrder, canPlay)` avança uma posição por rodada e, se `lastStarterId` saiu, começa o seguinte a ele em `lastOrder` que ainda está na `order` (data-model.md › Rodada.hits, Rodada.misses, Rodada.errors, Rodada.out, Rodada.turn, Rodada.starterId, SessãoDaForca.lastOrder, Resultado.winners, Resultado.reason, Resultado.by; data-model.md › Ciclo da vez, Regras de validação da rodada)
- [ ] T013 [P] [US1] Testes do sorteio em `tests/forca-palavras.test.js`: `drawWord` com `seeded` — 30 sorteios seguidos numa categoria de 30 dão 30 palavras distintas; o 31º não repete o 30º e as chaves da categoria saem de `used`; "Qualquer categoria" não repete até esgotar o banco; a chave tem a forma `"<categoria>:<índice>"` e `categoryName` é o nome da categoria da palavra sorteada (contracts/forca-words.md › Sorteio sem repetir; data-model.md › SessãoDaForca.used, SessãoDaForca.lastBankKey, Rodada.bankKey; SC-006)
- [ ] T014 [P] [US1] Testes do plugin em `tests/forca-plugin.test.js` (com `tests/forca-fixtures.js`): `startRound` com padrão → `playing`, `hint.kind: 'category'`, `errors: 0`, `turn` = primeiro da sala; "Não há jogadores na sala." com 0 jogadores; "A rodada já começou."; recusas na ordem exata do contrato ("A rodada não está em andamento.", "Você saiu desta rodada.", "Aguarde a sua vez.", "Escolha uma letra de A a Z.", "Essa letra já foi usada.") sem mudar o estado; letra repetida mantém a vez; todo palpite aceito passa a vez; 6 erros → `over` com `hanged` e a palavra; chute certo vence; chute errado → `out` e a vez passa; última lacuna vence; todos em `out` → `no-guessers`; jogador sozinho joga todas as vezes; `startRound` em `over` sorteia outra palavra e começa o jogador seguinte; `skipTurn` do host passa a vez sem erro, sem mudar `last`, com evento `turn {skipped: true}`, e é recusado fora de `playing`, no modo livre ("Só no modo turnos.") e com a rodada pausada ("Ninguém está na vez."); eventos `round`, `guess`, `turn` e `over` com os dados do contrato (contracts/forca-protocol.md › Ações do host, Ações do jogador, Eventos)
- [ ] T015 [US1] Testes de conexão no modo turnos em `tests/forca-plugin.test.js` (mesmo arquivo de T014): queda do jogador da vez → a vez passa; desconectado é pulado; todos que adivinham desconectados → `turn: null`, `paused: true`, erros inalterados; volta → retoma a partir do último que palpitou; entra no meio → fim de `order`; sai no meio → sai de `order`, palpites já feitos valem, evento `left` com o nome, e se era a vez a vez avança; reavaliação de `no-guessers` (data-model.md › Entrada e saída de jogadores; Rodada.order, Rodada.turn, Rodada.paused)
- [ ] T016 [P] [US1] Teste de sigilo em `tests/forca-hidden.test.js` (SC-003): com palavra do banco e várias letras jogadas, em `setup`, `playing` e antes de `over`, o JSON da visão do host e de cada jogador e de todo evento e aviso enviado não contém a palavra, sua forma normalizada, o `bankKey`, nem a letra de uma lacuna não revelada na posição correspondente; `round.slots[i].ch` é `null` para lacunas; `outcome.word` só em `over` (contracts/forca-protocol.md › Garantias de sigilo; data-model.md › Rodada.secret, Rodada.chars, Rodada.bankKey, Resultado.word)
- [ ] T017 [P] [US1] Testes do modelo de tela em `tests/forca-ui.test.js` (funções de `public/games/forca/model.js`, sem DOM): `keyState(view, letter)` (`free`/`hit`/`miss`, `disabled` quando `!me.canGuess`), `reasonText(view)` para cada `me.reason` do contrato, `wordAriaLabel(slots)` ("Palavra de 6 letras: B, lacuna, …", espaço → "espaço", hífen → "hífen"), `announceText(event)` para letra certa/errada e chute certo/errado, `statusText(view)` ("Sua vez!" / "Vez de Ana" / resultado) e `chunks(slots)` (grupos entre espaços; quebra permitida só depois de hífen) (research.md Decisões 11 e 12; contracts/forca-ui.md › Elementos, Jogador)
- [ ] T018 [P] [US1] Cenários da Forca em `tests/e2e/layout.mjs`: host inicia a Forca com as opções padrão e 1 jogador (cenário do banco) e, para a palavra mais longa, com 2 jogadores e a fonte "De um jogador", em que o escolhido digita `PARALELEPÍPEDO DE PEDRAS` (24 caracteres, trecho de 14; o banco não permite fixar a palavra no E2E); em 320×568, 360×640 e 640×360 (paisagem baixa) sem rolagem horizontal; `.forca-status`, `.forca-hint`, `svg.forca-gallows`, `.forca-errors`, `.forca-word` (com a palavra de 24 caracteres na visão de quem adivinha), as 26 `button.forca-key` e `button.forca-guess-word` visíveis sem rolar a página do jogador; teclas ≥ 44×44 px; a palavra não quebra dentro de um trecho; host em `.host-pane` e "Jogar também" em `.host-play-pane` sem estouro; capturas em `tests/e2e/out/` (contracts/forca-ui.md › Layout; SC-007)

### Implementation for User Story 1

- [ ] T019 [US1] Implementar e exportar `applyLetter`, `applyWord`, `isComplete` e `checkEnd` em `public/core/games/forca-regras.js`, devolvendo o `Palpite` aceito ou um erro com a mensagem do contrato, sem efeito colateral fora da rodada recebida (data-model.md › Rodada.hits, Rodada.misses, Rodada.errors, Rodada.out, Rodada.chars, Palpite.by, Palpite.kind, Palpite.letter, Palpite.result, Palpite.count, Resultado.winners, Resultado.reason, Resultado.by); parte de T012 passa
- [ ] T020 [US1] Implementar e exportar `nextTurn` e `pickStarter` em `public/core/games/forca-regras.js` (data-model.md › Ciclo da vez; Rodada.order, Rodada.turn, Rodada.starterId, Rodada.paused, SessãoDaForca.lastStarterId, SessãoDaForca.lastOrder; research.md Decisão 5); T012 passa
- [ ] T021 [US1] Implementar e exportar `drawWord(categories, category, used, lastKey, random)` em `public/core/games/forca-regras.js` conforme contracts/forca-words.md › Sorteio sem repetir (data-model.md › SessãoDaForca.used, SessãoDaForca.lastBankKey, Rodada.bankKey; research.md Decisão 8); T013 passa
- [ ] T022 [US1] Em `public/core/games/forca.js`: ação do host `startRound` com fonte banco (cópia das opções na rodada, `drawWord` com `ctx.random`, `hint` da categoria, `order` = ordem da sala, `starterId` por `pickStarter`, `startedAt` por `ctx.now()`, fase `playing`, evento `round`); visão por destinatário com `round` público (`slots` só com separadores e letras de `hits`; todos preenchidos em `over`), `letters`, `hits`, `misses`, `errors`, `maxErrors: 6`, `order` com `connected`/`out`, `turn`, `paused`, `last` com o nome, `outcome`; `me` com `role`, `canGuess`, `reason` (data-model.md › Rodada.no, Rodada.mode, Rodada.source, Rodada.category, Rodada.secret, Rodada.chars, Rodada.hint, Rodada.bankKey, Rodada.order, Rodada.starterId, Rodada.last, Rodada.outcome, Rodada.startedAt, Rodada.endedAt; contracts/forca-protocol.md › Visão); T016 passa
- [ ] T023 [US1] Em `public/core/games/forca.js`: ações do jogador `guess` e `guessWord` no modo turnos com as recusas na ordem do contrato (`GameError`), aplicação por `applyLetter`/`applyWord`, avanço da vez por `nextTurn` depois de todo palpite aceito, fim por `checkEnd` (fase `over`, `outcome` com `names` e `word`, `endedAt`), `ctx.session.lastStarterId`/`lastOrder`, `ctx.session.used`/`lastBankKey`, ação do host `skipTurn` com as recusas do contrato, eventos `guess`, `turn` e `over` (data-model.md › Regras de validação da rodada, Transições de `phase`; Resultado.winners, Resultado.reason, Resultado.by, Resultado.word, Resultado.names; SessãoDaForca.lastStarterId, SessãoDaForca.lastOrder, SessãoDaForca.used, SessãoDaForca.lastBankKey); T014 passa (depende de T019–T022)
- [ ] T024 [US1] Em `public/core/games/forca.js`: `onPlayerJoin`, `onPlayerLeave` e `onPlayerStatus` no modo turnos conforme data-model.md › Entrada e saída de jogadores (pular, pausar, retomar, fim de `order`, evento `left`, reavaliar `no-guessers`); sem `holdsPlayer` (data-model.md › Rodada.order, Rodada.turn, Rodada.paused, Rodada.out); T015 passa
- [ ] T025 [P] [US1] Implementar `public/games/forca/model.js` (funções puras sem DOM: `keyState`, `reasonText`, `wordAriaLabel`, `announceText`, `statusText`, `chunks`) com os textos em pt-BR de contracts/forca-ui.md › Jogador; T017 passa
- [ ] T026 [US1] Tela do jogador em `public/games/forca/client.js` (`mount(root, api)`): raiz `.forca[data-phase][data-mode][data-role]`; `.forca-status`, `.forca-hint`, `svg.forca-gallows` gerado por código com trave e `.part-1`…`.part-6` (cores só por `currentColor`/classes, `aria-hidden="true"`), `.forca-errors`, `.forca-word[role="img"]` com `.forca-chunk`/`.forca-slot`/`.forca-sep`, `.forca-keys` com 26 `button.forca-key[data-letter]` (`.hit` + ícone `check`, `.miss` + ícone `close` e texto riscado, `aria-label`), `button.forca-guess-word` na última linha da grade abrindo `modal` com `#forca-guess`, `.forca-live[aria-live="polite"]`, `.forca-result` com `mascot('mascot forca-win-mascot', 'comemorando')` só para quem venceu; tecla "pendente" até a resposta, recusa → `toast` com a mensagem do host; `haptic()` ao enviar palpite ou chute; vibração longa só para quem vence; sem jogada otimista (contracts/forca-ui.md › Elementos, Jogador; research.md Decisões 12 e 16)
- [ ] T027 [US1] Painel do host em `public/games/forca/client.js`: em `setup`/`over`, cartão `.forca-options` com `pickerField` (`/js/picker.js`) para Modo, Palavra e Categoria com os padrões marcados, botão "Começar rodada" (`setup`) / "Próxima rodada" (`over`) enviando `setOptions` + `startRound`; em `playing`, "telão" básico (palavra grande com `clamp()`, forca, contador, letras usadas, vez com a ordem) e `button.forca-skip` "Pular a vez" (modo turnos, com `turn` definido, `confirmDialog`); o host vê sempre a visão pública, inclusive em "Jogar também"; nada de `<select>`, `confirm()`, `alert()` ou `prompt()` nativos (contracts/forca-ui.md › Host; research.md Decisão 2)
- [ ] T028 [US1] Estilos em `public/games/forca/style.css`: retrato com grade de 6 colunas e "Chutar a palavra" nas 4 colunas livres da última linha, teclas ≥ 44 px, forca ≤ 96 px ao lado de dica e contador, palavra com tamanho pelo trecho mais longo e `.forca-chunk` sem quebra interna; paisagem baixa (`orientation: landscape` e `max-height: 500px`) em duas colunas com teclado de 7 colunas e "Chutar" nas 2 colunas livres; teclas usadas com fundo de sucesso/perigo, letra e marca em `--navy` (sem a 007) ou `--ok-bg`/`--danger-bg` + `--text` + `--ok-text`/`--danger-text` (com a 007), nunca `--ok`/`--danger` como cor de texto ou marca, mais marca e risco; trave em `--muted`, boneco e lacunas em `--text`; alturas com `--topbar-h`, `--bottombar-h`, `--ingame-chrome-h`; sem `:has()` no essencial; só tokens (research.md Decisões 9 e 11; contracts/forca-ui.md › Layout, Cores e tema); T018 passa

**Checkpoint**: quickstart.md › Manual passos 1–7 e 10 funcionam no navegador; testes da US1 verdes;
a Forca já é jogável (MVP).

---

## Phase 4: User Story 2 — Modo livre: todos ao mesmo tempo, com pontos (Priority: P2)

**Goal**: no modo livre, todos palpitam ao mesmo tempo; letra certa vale 1 ponto por ocorrência para
quem chegou primeiro, letra errada bloqueia quem errou por 3 s, chute certo vale 3 pontos e completa
a palavra; vence quem tiver mais pontos (empate compartilhado).

**Independent Test**: com o host e 3 jogadores no modo livre, tocar a mesma letra em dois aparelhos,
errar e tentar palpitar logo depois, chutar a palavra e conferir pontos, bloqueio, erros e vencedor
(spec US2 cenários 1–7; quickstart.md › Manual passo 8).

### Tests for User Story 2 ⚠️

- [ ] T029 [P] [US2] Testes em `tests/forca-regras.test.js`: pontos por ocorrência (`A` em `BANANA` = 3), chute certo +3, `winnersByPoints(points, presentIds)` com maior total e empate compartilhado, sem vencedor quando a rodada termina por `hanged`/`no-guessers`; `lockSecondsLeft(lockedUntil, now)` arredonda para cima (data-model.md › Rodada.points, Rodada.lockedUntil, Palpite.count, Resultado.winners)
- [ ] T030 [P] [US2] Testes do modo livre em `tests/forca-plugin.test.js` com relógio simulado (`ctx.advance`): todos palpitam sem vez; duas letras iguais seguidas → a segunda recebe "Essa letra já foi usada." sem erro nem bloqueio; letra errada → 1 erro, "Aguarde 3 s." logo depois, "Aguarde 2 s." após 1000 ms, aceito após 3000 ms, `ctx.setTimeout` agenda a atualização; evento `locked {ms}` só para quem errou; `me.lockMs` decresce; chute certo +3 e `over` com vencedores por pontos; empate → vitória compartilhada; chute errado → `out` mantendo pontos e ainda concorrendo; 6 erros → sem vencedor; queda mantém pontos; entra no meio com 0 ponto; sai da sala → sai de `points` e `lockedUntil` (contracts/forca-protocol.md › Ações do jogador, Eventos; data-model.md › Rodada.points, Rodada.lockedUntil)
- [ ] T031 [P] [US2] Caso do modo livre em `tests/forca-hidden.test.js`: os mesmos invariantes de T016 com vários jogadores palpitando, incluindo o evento `locked` e chutes errados (o texto do chute errado nunca vaza a palavra) (SC-003)
- [ ] T032 [P] [US2] Testes em `tests/forca-ui.test.js`: `pointsList(view)` em ordem decrescente com "nome — N pts", `reasonText` para `locked` com contagem local a partir de `me.lockMs` ("Aguarde 3 s" → "Aguarde 1 s"), `statusText` no modo livre e `announceText` com pontos ("Ana: letra A, certa, 3 vezes") (contracts/forca-ui.md › Pontos, Jogador)

### Implementation for User Story 2

- [ ] T033 [US2] Implementar e exportar `winnersByPoints` e `lockSecondsLeft` e a pontuação por ocorrência/chute em `public/core/games/forca-regras.js` (data-model.md › Rodada.points, Rodada.lockedUntil, Palpite.count, Resultado.winners; research.md Decisão 6); T029 passa
- [ ] T034 [US2] Modo livre em `public/core/games/forca.js`: palpites na ordem de chegada sem vez, recusa "Aguarde N s." antes da recusa de letra (ordem do contrato), `lockedUntil[id] = ctx.now() + 3000` com `ctx.setTimeout(ctx.update, 3000)`, evento `locked` para quem errou, `points` na visão em ordem decrescente, `me.lockMs`, fim com `winnersByPoints` entre os jogadores ainda na sala; entrada/queda/saída no modo livre conforme data-model.md › Entrada e saída de jogadores (data-model.md › Rodada.points, Rodada.lockedUntil, Rodada.order, Rodada.out, Resultado.winners); T030 e T031 passam
- [ ] T035 [US2] Cliente do modo livre em `public/games/forca/client.js`, `public/games/forca/model.js` e `public/games/forca/style.css`: `.forca-points` (jogador e "telão"), contagem regressiva local a partir de `me.lockMs` com o teclado inativo e o motivo visível, sem depender do relógio do aparelho; `pointsList` em `model.js`; T032 passa

**Checkpoint**: quickstart.md › Manual passo 8; testes da US2 verdes; US1 continua verde.

---

## Phase 5: User Story 3 — Palavra escolhida por um jogador, com rodízio (Priority: P2)

**Goal**: com a fonte "Palavra de um jogador" e pelo menos 2 jogadores conectados, um jogador
(sorteado na primeira rodada, depois o próximo da sala) digita a palavra e uma dica opcional; só ele
vê a palavra até o fim; o host pode passar a vez de escolher ou usar uma palavra do banco.

**Independent Test**: com o host e 3 jogadores, escolher "De um jogador", digitar palavras inválidas
e uma com acento e hífen, jogar a rodada, conferir o sigilo e o rodízio (spec US3 cenários 1–7;
quickstart.md › Manual passo 9).

### Tests for User Story 3 ⚠️

- [ ] T036 [P] [US3] Testes em `tests/forca-regras.test.js`: `pickChooser(players, lastChooserId, random)` sorteia na primeira vez e depois passa ao próximo conectado na ordem da sala, pulando desconectados; devolve `null` sem candidato (data-model.md › SessãoDaForca.lastChooserId, Rodada.chooserId; research.md Decisão 7)
- [ ] T037 [P] [US3] Testes em `tests/forca-plugin.test.js`: `setOptions {source: 'player'}` e `startRound` com 1 conectado → "Precisa de pelo menos 2 jogadores."; `canUsePlayerWord: false` e `playerWordHint` na visão; com 3, `startRound` → `choosing` e evento `choosing`; `setWord` de outro → "Não é a sua vez de escolher a palavra."; `setWord` inválido → mensagem de forca-words.md sem mudar a fase; `setWord {word: 'pé-de-moleque', hint}` → `playing` com `PÉ-DE-MOLEQUE` e `hint.kind: 'typed'`; sem dica → `hint.kind: 'player'` ("Palavra de `<nome>`"); quem escolheu recebe "Quem escolheu a palavra não palpita." e não entra em `order`; próxima rodada → próximo conectado escolhe; `passChooser` e "Não há outro jogador para escolher."; `useBank` começa com palavra do banco sem avançar o rodízio; `lastChooserId` só muda quando a palavra é confirmada, então `cancelRound` depois de uma palavra confirmada passa o papel ao seguinte na próxima rodada; queda de quem escolhe antes de confirmar passa o papel; ninguém disponível → `choosing` sem quem escolha; quem escolheu sai em `playing` → a rodada continua; só sobra quem escolheu → `no-guessers`; host em "Jogar também" escolhe quando chega a vez dele (data-model.md › Opções.source, Rodada.chooserId, Rodada.hint, SessãoDaForca.lastChooserId; contracts/forca-protocol.md › Ações do host, Ações do jogador)
- [ ] T038 [P] [US3] Casos de palavra digitada em `tests/forca-hidden.test.js`: em `choosing` e `playing`, `me.word` só existe na visão do `chooserId`; a visão do host (também com o host jogando junto e não sendo quem escolheu), a dos outros jogadores e todos os eventos e avisos não contêm a palavra nem a forma normalizada; a dica digitada não é verificada como segredo; `ctx.toasts` também é conferido (contracts/forca-protocol.md › Garantias de sigilo; data-model.md › Rodada.secret, Rodada.chooserId; SC-003)
- [ ] T039 [P] [US3] Testes em `tests/forca-ui.test.js`: `chooseState(view)` (formulário para quem escolhe; "`<nome>` está escolhendo a palavra" para os demais; texto do host sem ninguém disponível), `reasonText` para `chooser`, `secretText(view, shown)` ("Sua palavra: ••••" escondida; "Sua palavra: PÉ-DE-MOLEQUE" só com `shown`) e `wordFieldHidden(inHostPane)` (campo oculto por padrão dentro de `.host-play-pane`) (contracts/forca-ui.md › Escolher palavra, Palavra de quem escolheu)

### Implementation for User Story 3

- [ ] T040 [US3] Implementar e exportar `pickChooser` em `public/core/games/forca-regras.js` (data-model.md › SessãoDaForca.lastChooserId, Rodada.chooserId); T036 passa
- [ ] T041 [US3] Fase `choosing` em `public/core/games/forca.js`: `startRound` com fonte jogador (mínimo de 2 conectados), ação do jogador `setWord` com `validateWord`/`validateHint` no host e as mensagens do contrato, ações do host `passChooser` e `useBank`, `ctx.session.lastChooserId` atualizado só no `setWord` aceito, recusa de palpite de quem escolheu, `me.word` e `role: 'chooser'` só para quem escolheu em `playing`, `canUsePlayerWord`/`playerWordHint` na visão, eventos `choosing` e `round` (data-model.md › Opções.source, Rodada.chooserId, Rodada.secret, Rodada.hint, SessãoDaForca.lastChooserId; research.md Decisão 7)
- [ ] T042 [US3] Conexão de quem escolhe em `public/core/games/forca.js`: queda antes de confirmar passa o papel (`pickChooser`), ninguém disponível mantém `choosing` sem quem escolha, saída em `playing` não interrompe a rodada, só restar quem escolheu → `no-guessers` (data-model.md › Entrada e saída de jogadores; Rodada.chooserId, Resultado.reason); T037 e T038 passam
- [ ] T043 [US3] Cliente da palavra de um jogador em `public/games/forca/client.js`, `public/games/forca/model.js` e `public/games/forca/style.css`: `form.forca-choose` com `#forca-word` (`autocapitalize="characters"`, `maxlength=24`), `#forca-hint` (`maxlength=30`), "Confirmar palavra" e erro do host em `.field-error`; para os demais, "`<nome>` está escolhendo a palavra" com `mascot(…, 'esperando')`; `button.forca-word-toggle` (campo `#forca-word` como `type="password"` por padrão dentro de `.host-play-pane`); `.forca-secret` só para quem escolheu, escondida por padrão, com `button.forca-secret-toggle` "Mostrar minha palavra" que revela por 5 s (tela compartilhada; research.md Decisão 7); no host, "Passar a vez de escolher" e "Usar palavra do banco" (este como principal quando ninguém está disponível) e a opção "De um jogador" desabilitada com a dica quando `canUsePlayerWord` é falso; `chooseState`, `secretText` e `wordFieldHidden` em `model.js`; T039 passa (contracts/forca-ui.md › Escolher palavra, Host)

**Checkpoint**: quickstart.md › Manual passo 9; testes da US3 verdes; US1 e US2 continuam verdes.

---

## Phase 6: User Story 4 — Rodadas seguidas, categorias e placar da sessão (Priority: P3)

**Goal**: o host troca modo, fonte e categoria entre rodadas, cancela rodadas e encerra o jogo com a
palavra revelada; o "telão" mostra a rodada completa e o placar da sessão, que sobrevive a encerrar e
iniciar a Forca de novo na mesma sala; "Como jogar" segue o modo e a fonte.

**Independent Test**: jogar 3 rodadas trocando modo e categoria, conferir palavras sem repetir, a
categoria respeitada e o placar (inclusive vitória compartilhada); cancelar uma rodada e encerrar o
jogo no meio (spec US4 cenários 1–6; quickstart.md › Manual passos 11–13).

### Tests for User Story 4 ⚠️

- [ ] T044 [P] [US4] Testes em `tests/forca-regras.test.js`: `howTo(mode, source)` devolve tópicos em pt-BR não vazios e diferentes para turnos/livre e banco/jogador; `addWins(wins, winnerIds, names)` soma 1 a cada vencedor e atualiza o nome; `scoreboardView(wins, presentPlayers)` inclui presentes com 0 e quem venceu e saiu, ordenado por vitórias e depois por ordem de chegada ao placar (data-model.md › SessãoDaForca.wins; FR-023, FR-024)
- [ ] T045 [P] [US4] Testes em `tests/forca-plugin.test.js`: `setOptions` em `playing`/`choosing` → "Termine a rodada antes de mudar as opções."; troca de modo, fonte e categoria em `over` vale na próxima rodada; categoria específica respeitada na dica; vitória soma 1 e vitória compartilhada soma 1 a cada vencedor; `hanged`, `no-guessers` e `cancelRound` não somam; `cancelRound` → `over` com `reason: 'cancelled'` e palavra revelada se existir; `endGame` + `startGame('forca')` na mesma sala (com `Hub` real) preservam `wins`, `used` e o rodízio; `dispose()` com rodada em andamento envia o aviso "Jogo encerrado. A palavra era <PALAVRA>." e nada conta no placar; sem rodada em andamento, nenhum aviso; `howTo` na visão muda com as opções (data-model.md › SessãoDaForca.wins, SessãoDaForca.used, SessãoDaForca.lastStarterId, SessãoDaForca.lastChooserId, Resultado.reason; research.md Decisão 13)
- [ ] T046 [P] [US4] Cenário do "telão" em `tests/e2e/layout.mjs`: host com rodada em andamento mostra palavra grande, forca, contador, letras usadas certas e erradas, vez (ou pontos) e `.forca-scoreboard` visível; botão "Cancelar rodada" pede confirmação pelo diálogo da marca; tela do host sem estouro em retrato e paisagem (contracts/forca-ui.md › Host; FR-023)

### Implementation for User Story 4

- [ ] T047 [US4] Implementar e exportar `howTo`, `addWins` e `scoreboardView` em `public/core/games/forca-regras.js`, com os textos de "Como jogar" escritos pelo projeto (data-model.md › SessãoDaForca.wins; constituição princípio V); T044 passa
- [ ] T048 [US4] Sessão em `public/core/games/forca.js`: placar em `ctx.session.wins` atualizado no fim de rodadas com vencedor, `scoreboard` e `howTo` na visão, ação do host `cancelRound` (só em `choosing`/`playing`, sem placar), recusa de `setOptions` durante a rodada, `dispose()` com `ctx.toast` revelando a palavra só quando havia rodada não terminada com palavra definida (data-model.md › JogoDaForca.session, SessãoDaForca.wins, Resultado.reason, Resultado.names; research.md Decisão 13); T045 passa e T016/T038 continuam verdes
- [ ] T049 [US4] Cliente da sessão em `public/games/forca/client.js`: `button.forca-howto` abrindo `modal` com `view.howTo`; `.forca-scoreboard` recolhido em `details` no jogador e sempre visível no host; "Cancelar rodada" com `confirmDialog` (`danger`); seletor de Categoria escondido com fonte jogador; "telão" completo (letras usadas em duas linhas, ordem com a vez ou pontos, placar) (contracts/forca-ui.md › Host, Elementos)
- [ ] T050 [US4] Estilos do "telão" e do placar em `public/games/forca/style.css` (palavra com `font-size: clamp(…)`, colunas em telas largas, só tokens); T046 passa

**Checkpoint**: quickstart.md › Manual passos 11–13; todas as histórias verdes juntas.

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: carga, cores e tema, animações, documentação, validação completa, build, revisão,
versão e entrega.

- [ ] T051 [P] Teste de carga em `tests/forca-load.test.js` seguindo o padrão de `tests/match-load.test.js`: Hub real com 12 jogadores, rodada em turnos e outra no modo livre; um palpite → visão do host + 12 visões montadas e serializadas em JSON em < 1 s (meta esperada ≪ 100 ms) (SC-001, FR-030; research.md Decisão 15)
- [ ] T052 [P] Guarda de cores em `tests/forca-ui.test.js`: ler `public/games/forca/style.css` e `public/games/forca/client.js` e falhar se houver hexadecimal, `rgb(`/`hsl(` ou nome de cor CSS em propriedades de cor (o `icon.svg` é a exceção registrada) (FR-027; research.md Decisão 9)
- [ ] T053 Animações em `public/games/forca/style.css` e `public/games/forca/client.js` (FR-028; research.md Decisão 10): `.forca-slot.fresh` (revelar, ≤ 250 ms), `.part-N.fresh` (desenhar parte, ≤ 250 ms), `.forca-key.shake` (recusa, ≤ 200 ms) e entrada de `.forca-win-mascot` (≤ 400 ms), só `transform`/`opacity`, só dentro de `@media (prefers-reduced-motion: no-preference)`, durações por `var(--dur-…, <padrão>)`; `fresh` só para o que mudou desde a última pintura, nunca na primeira pintura, reconexão ou volta do segundo plano; ao perder, a forca só fica completa. **Se a 008 já estiver na `main`**: ela prevalece — trocar os movimentos próprios por `revelar`, `recusar`, `entrar` e `comemorar` de `/js/motion.js` (contracts/forca-ui.md › Animações), com as durações e limites dela (ex.: `revelar` 300 ms), a opção "Reduzir animações" e as regras de replay e de fila definidas por ela, e acrescentar a Forca à verificação de animações da 008; **se não**, manter os padrões e registrar em `PENDENCIAS.md` (no release, T059) a adoção pela 008
- [ ] T054 Tema e contraste em `tests/e2e/layout.mjs` (FR-027, SC-008): medir nas capturas da Forca contraste ≥ 4,5:1 do texto e ≥ 3:1 do traço da forca e das lacunas contra `--card`, e conferir com "reduzir movimento" emulado que nenhuma animação de deslocamento roda. **Se a 007 já estiver na `main`**: medir nos temas claro e escuro e, se faltar algum nome de cor, acrescentá-lo **na lista central da 007** com valor nos dois temas (nunca no CSS do jogo); **se não**, medir no tema atual e registrar no release (T059) que a medição no tema claro fica para a validação da 007
- [ ] T055 [P] Atualizar `README.md` (Jogo da Forca na lista de jogos: sozinho ou com a sala toda, turnos ou livre, palavra do banco ou de um jogador, placar da sessão) e, se a implementação mudou algo, `specs/011-forca/contracts/forca-protocol.md`, `specs/011-forca/contracts/forca-words.md`, `specs/011-forca/contracts/forca-ui.md` e `specs/011-forca/checklists/requirements.md`
- [ ] T056 Rodar `node tests/e2e/layout.mjs` (cenários de T018, T046 e T054 e todos os anteriores, garantias da 005 e da 006 incluídas) e `npm test`; corrigir os defeitos encontrados em qualquer arquivo da Forca
- [ ] T057 `npm test`, `npx cap sync android`, `android/gradlew.bat assembleDebug` (assinado com a chave fixa) e emulador (celular e tablet, retrato e paisagem baixa, com e sem "reduzir movimento"): percorrer quickstart.md › Manual passos 1–14 com o host no app e jogadores pelo navegador, instalando por cima da versão anterior sem desinstalar; capturas em `tests/e2e/out/`
- [ ] T058 Revisão independente (código + E2E + capturas) com foco em autoridade do host (nenhuma regra no cliente), sigilo da palavra em visões, eventos e avisos, ordem das recusas, cores só por tokens, animações só sob "reduzir movimento" desligado e conteúdo do banco; corrigir os achados e repetir `npm test`
- [ ] T059 Versão 3.x.0 (MINOR seguinte à última entregue, conforme a ordem de entrega das specs 007–012) em `package.json`, `package-lock.json`, `public/core/api.js` (`VERSION`) e `android/app/build.gradle` (`versionCode` = o seguinte ao último publicado, `versionName`); `tests/app-version.test.js` verde; `PENDENCIAS.md` (P9: Forca entregue em teste; pendências de T053/T054 se a 007/008 ainda não existirem; achados abertos; linha no Histórico); commit sem dados pessoais (hooks `pre-commit` e `commit-msg`), CI verde **com a conferência do certificado** do APK e release `v3.x.0-teste` como pré-lançamento
- [ ] T060 Dono do produto: instalar a 3.x.0 por cima da anterior e validar quickstart.md › Manual — app Android e aparelhos reais em **pelo menos 2 aparelhos reais** (rodada em turnos com banco, modo livre, palavra digitada com rodízio, desconexão e volta, "Jogar também" do host, encerramento pelo host, 320 px, paisagem e, se a 007 existir, os dois temas) (SC-009); revisar e aprovar o banco de palavras (SC-005); registrar o resultado em `PENDENCIAS.md`; só depois marcar a Forca como concluída na P9 (até lá, o release continua como teste)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: sem dependências. T002 e T003 em paralelo depois de T001.
- **Foundational (Phase 2)**: depende do Setup; **bloqueia** todas as histórias. T004, T005, T007 e
  T009 em paralelo (arquivos diferentes); T006 depois de T005; T008 depois de T006 e T007; T010
  depois de T006 e T008; T011 depois de T010.
- **US1 (Phase 3)**: depende da Phase 2. Testes T012, T013, T014, T016, T017 e T018 em paralelo; T015
  depois de T014 (mesmo arquivo). Implementação: T019 → T020 → T021 (mesmo `forca-regras.js`); T022
  → T023 → T024 (mesmo `forca.js`, depois de T019–T021); T025 em paralelo com as regras; T026 →
  T027 (mesmo `client.js`, depois de T022 e T025); T028 depois de T026.
- **US2 (Phase 4)**: depende da US1 (usa a rodada, o cliente e os mesmos arquivos). T029–T032 em
  paralelo; T033 → T034 → T035.
- **US3 (Phase 5)**: depende da US1; independe da US2 no comportamento, mas edita os mesmos arquivos
  (`forca-regras.js`, `forca.js`, `client.js`), então US2 e US3 andam **uma de cada vez** nesses
  arquivos. T036–T039 em paralelo; T040 → T041 → T042 → T043.
- **US4 (Phase 6)**: depende da US1; para os testes de `cancelRound`/placar com fonte jogador e modo
  livre, depois de US2 e US3. T044–T046 em paralelo; T047 → T048 → T049 → T050.
- **Polish (Phase 7)**: depois das histórias desejadas. T051, T052 e T055 em paralelo; T053 e T054
  antes de T056; T056 → T057 → T058 → T059; **T060 é a última** e fecha a feature.

### User Story Dependencies

- **US1 (P1)**: base de tudo nesta feature (MVP): rodada em turnos com palavra do banco, tela do
  jogador e painel do host.
- **US2 (P2)**: usa a rodada e o cliente da US1; testável sozinha (uma rodada no modo livre).
- **US3 (P2)**: usa a rodada e o cliente da US1; testável sozinha (uma rodada com palavra digitada
  no modo turnos).
- **US4 (P3)**: usa a US1; os casos combinados (placar no modo livre, cancelar em `choosing`) pedem
  US2 e US3 prontas.

### Within Each User Story

- Testes escritos antes e falhando → regras puras (`forca-regras.js`) → plugin (`forca.js`) →
  modelo de tela (`model.js`) → cliente (`client.js`) → estilos (`style.css`) → checkpoint.

### Parallel Opportunities

- Phase 1: T002 ∥ T003.
- Phase 2: T004 ∥ T005 ∥ T007 ∥ T009.
- US1: testes T012 ∥ T013 ∥ T014 ∥ T016 ∥ T017 ∥ T018; T025 (`model.js`) em paralelo com T019–T024.
- US2: T029 ∥ T030 ∥ T031 ∥ T032. US3: T036 ∥ T037 ∥ T038 ∥ T039. US4: T044 ∥ T045 ∥ T046.
- Polish: T051 ∥ T052 ∥ T055.

---

## Parallel Example: User Story 1

```text
# Testes da US1 juntos (arquivos diferentes):
T012 tests/forca-regras.test.js
T013 tests/forca-palavras.test.js
T014 tests/forca-plugin.test.js      (depois T015 no mesmo arquivo)
T016 tests/forca-hidden.test.js
T017 tests/forca-ui.test.js
T018 tests/e2e/layout.mjs

# Implementação em duas frentes:
Agente A (núcleo):  T019 → T020 → T021 → T022 → T023 → T024
Agente B (tela):    T025 (model.js) → [espera T022] → T026 → T027 → T028
```

## Parallel Example: fundação

```text
T004 tests/forca-fixtures.js | T005 tests/forca-regras.test.js | T007 tests/forca-palavras.test.js | T009 tests/catalog-meta.test.js
T006 forca-regras.js → T008 forca-palavras.js → T010 forca.js → T011 index.js
```

---

## Implementation Strategy

### MVP First (User Story 1)

1. Phase 1 (Setup) → Phase 2 (Foundational: regras de palavras, banco, esqueleto registrado).
2. Phase 3 (US1): rodada em turnos com palavra do banco, sigilo, tela do jogador, painel do host,
   layout em 320 px e paisagem baixa.
3. **Parar e validar**: quickstart.md › Manual passos 1–7 e 10 no navegador; `npm test` e o E2E da
   Forca verdes. Neste ponto a Forca já é jogável sozinho ou em grupo.

### Incremental Delivery

1. Setup + Foundational → Forca no catálogo (Bingo e Jogo da Velha intactos).
2. + US1 → turnos com palavra do banco (MVP).
3. + US2 → modo livre com pontos e bloqueio de 3 s.
4. + US3 → palavra de um jogador com rodízio e sigilo.
5. + US4 → opções entre rodadas, placar da sessão, cancelar/encerrar, "Como jogar", "telão".
6. Polish → carga, tema, animações, E2E, APK, revisão, release de teste e validação do dono em 2
   aparelhos reais (SC-009) com aprovação do banco (SC-005).

### Parallel Team Strategy

Depois da fundação, um agente fica com o núcleo (`forca-regras.js` → `forca.js`) e outro com a tela
(`model.js` → `client.js` → `style.css`), sempre com os testes da história escritos antes. US2 e US3
podem ser escritas em paralelo nos arquivos de teste, mas a implementação nos arquivos compartilhados
segue uma de cada vez.

---

## Notes

- [P] = arquivos diferentes, sem dependência de tarefa incompleta.
- Nenhuma mudança em `public/core/hub.js`, `public/core/match/*`, `public/js/match-ui.js`,
  `server/*` ou `android/*` fora a versão (plan.md › Sem mudanças). Se alguma tarefa parecer exigir,
  parar e registrar em `PENDENCIAS.md` antes.
- Commit ao fim de cada fase, com `PENDENCIAS.md` atualizado (hook `pre-commit`); nada de dados
  pessoais em mensagens de commit (hook `commit-msg`).
- Conteúdo (palavras, categorias, "Como jogar", arte) escrito pelo projeto (constituição princípio V).
