---
description: "Lista de tarefas da feature 012 (Quiz)"
---

# Tasks: Quiz

**Input**: Design documents from `/specs/012-quiz/`

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md),
[data-model.md](./data-model.md), [contracts/quiz-protocol.md](./contracts/quiz-protocol.md),
[contracts/quiz-bank.md](./contracts/quiz-bank.md), [contracts/quiz-ui.md](./contracts/quiz-ui.md),
[quickstart.md](./quickstart.md)

**Tests**: incluídos e escritos **antes** da implementação. A constituição (princípio VI) pede
`node --test` para regras, pontuação, protocolo e validação; SC-002, SC-003, SC-006, SC-008 e SC-009
são medidos por testes automatizados; SC-007 é medido pelo E2E de layout (`tests/e2e/layout.mjs`,
fora do `npm test`). O Quiz não tem adversário computador (research.md, Decisão 13): não há tarefas
de IA nem séries de taxa de vitória.

**Organization**: por história da spec — **US1** Responder no próprio celular (P1), **US2** Pontos,
placar e pódio (P1), **US3** Banco por categoria sem repetir (P2), **US4** Perguntas da festa (P2),
**US5** Host sem TV, "Jogar também", quem chega ou cai (P3).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: pode rodar em paralelo (arquivos diferentes, sem dependência de tarefa incompleta)
- **[Story]**: história da spec atendida (US1–US5)
- Campos com regras citam `data-model.md › Entidade.campo`; a regra canônica está lá e não é
  repetida aqui, exceto quando a tarefa a estreita.

## Path Conventions

Projeto único (plan.md › Structure Decision): regras em `public/core/games/quiz.js`, dados e
validação compartilhada em `public/core/quiz/`, cliente em `public/games/quiz/`, painel do host em
`public/js/`, testes em `tests/` (`node --test`), E2E em `tests/e2e/layout.mjs`. Nada muda em
`public/core/hub.js`, `public/core/match/`, `bingo.js`, `velha.js`, `public/js/match-ui.js`,
`public/css/app.css`, `server/` nem `LocalServerPlugin.java` (plan.md › Project Structure).

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: pastas, arte e folha de estilos vazia do jogo.

- [ ] T001 Criar as pastas `public/core/quiz/` e `public/games/quiz/` conforme plan.md › Source Code
- [ ] T002 [P] Arte própria do cartão em `public/games/quiz/icon.svg` (quadrada, mesma linguagem visual de `public/games/velha/icon.svg`, `<title>` em pt-BR, sem marcas nem símbolos de programas de perguntas de terceiros — constituição, princípio V)
- [ ] T003 [P] Criar `public/games/quiz/style.css` com o cabeçalho de seção e a regra do arquivo em comentário: só variáveis do tema (`--card`, `--text`, `--muted`, `--tint-*`, `--tint-*-soft`, `--ok`, `--danger`, `--highlight`), nenhuma cor fixa (FR-033; research.md, Decisão 11)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: validação compartilhada das perguntas da festa, formato do banco com um lote inicial,
esqueleto do plugin com a fase `setup` e o catálogo, identificação do host que joga e o cliente
mínimo. Tudo o que as histórias usam.

**⚠️ CRITICAL**: nenhuma história começa antes desta fase.

- [ ] T004 [P] Testes em `tests/quiz-party.test.js` (novo; escrever antes, só a parte de `party.js`): `PARTY_LIMITS` igual ao de contracts/quiz-bank.md; `normalizeAlt` ("São Paulo" = " sao  paulo "); `cleanPartyText` remove caracteres de controle e espaços das pontas; `validatePartyQuestion` conforme data-model.md › Pergunta da festa.text, Pergunta da festa.alts e Pergunta da festa.correct — cada caso inválido da US4 cenário 2 devolve a mensagem do data-model na **ordem** de checagem documentada lá (SC-009), alternativas vazias no meio são descartadas e `correct` é reindexado em `value`
- [ ] T005 Implementar `public/core/quiz/party.js` (depois de T004): `PARTY_LIMITS`, `normalizeAlt`, `cleanPartyText`, `validatePartyQuestion` conforme contracts/quiz-bank.md › Perguntas da festa e data-model.md › Pergunta da festa.text, Pergunta da festa.alts, Pergunta da festa.correct; sem imports (é importado pelo núcleo e pelo cliente)
- [ ] T006 [P] Testes de formato em `tests/quiz-bank.test.js` (novo; escrever antes): todas as linhas da tabela "Regras verificadas" de contracts/quiz-bank.md **exceto** "Volume" e "Sorteio" (que entram em T037): ids únicos com o padrão do contrato e prefixo igual à categoria, nível válido, enunciado e alternativas dentro dos limites e iguais ao próprio `trim`, sem `<`, `>`, `\n`, `\t`, 4 alternativas distintas por `normalizeAlt`, lista de termos proibidos (sem diferenciar maiúsculas e acentos), nenhuma "Todas/Nenhuma das anteriores"; `CATEGORIES` com os 6 ids e rótulos; mínimo provisório de 5 perguntas por categoria
- [ ] T007 Criar `public/core/quiz/bank.js` (depois de T005 e T006): `CATEGORIES` conforme data-model.md › Categoria.id e Categoria.label e `QUESTIONS` no formato de linha de contracts/quiz-bank.md, com um lote inicial de 5 perguntas por categoria (30 no total, níveis variados) conforme data-model.md › Pergunta do banco.id, Pergunta do banco.category, Pergunta do banco.level, Pergunta do banco.text e Pergunta do banco.alts; texto próprio revisado com o checklist de conteúdo do contrato; módulo só de dados, sem imports
- [ ] T008 [P] Caso novo em `tests/host-player.test.js` (escrever antes): getter `id` devolve o id público do jogador "Jogar também" atual, `null` antes de entrar e de novo `null` ao sair (quickstart.md › Automático)
- [ ] T009 Getter `id` em `public/js/host-player.js` e membro opcional `hostPlayerId: () => hostPlayer.id` no `api` do painel montado por `public/js/host.js` (depois de T008; research.md, Decisão 6; contracts/quiz-protocol.md › Extensão do `api`)
- [ ] T010 [P] Documentar `api.hostPlayerId()` (opcional, só no painel do host, retrocompatível) em `specs/001-central-jogos-bingo/contracts/game-plugin.md`
- [ ] T011 [P] Utilitários de teste em `tests/quiz-fixtures.js` (no molde de `tests/match-fixtures.js`): `ctx` falso com relógio controlado (`now`), fila de temporizadores (`setTimeout`/`clearTimeout` e `advance(ms)`), `random` com semente, captura de `emit` e de `broadcast`, fábrica de jogadores (`connected`), `act(type, payload, as)` e leitura das visões de host e de cada jogador; opção de banco injetável (lista curta controlada) para os testes de fluxo
- [ ] T012 Testes do esqueleto em `tests/quiz.test.js` (novo; escrever antes; depois de T011): `meta` igual a contracts/quiz-protocol.md › `meta` (`options: []`, `color: 'mint'`, `shortDescription` ≤ 90 caracteres); estado inicial com data-model.md › Rodada.phase = `setup` e Rodada.index = −1; visão de `setup` com `howTo` (inclui a regra de pontuação, FR-004), `categories`, `round: null`, `question: null`; visão do host com `bankAvailable`, `bankTotal`, `usedPartyIds`, `stagedCount`, `session`; ação desconhecida → "Ação desconhecida."; `ctx.session` inicializado com data-model.md › Sessão do Quiz.used e Sessão do Quiz.scoreboard vazios e preservado se já existir
- [ ] T013 Esqueleto de `public/core/games/quiz.js` (depois de T005, T007 e T012): `meta` do contrato, `create(ctx)` com a fase `setup` (data-model.md › Rodada.phase, Rodada.index, Rodada.timer = `null`), `howTo` em pt-BR, inicialização de `ctx.session` (data-model.md › Sessão do Quiz.used, Sessão do Quiz.scoreboard), `viewFor` com os campos comuns e os só do host para `setup`, `dispose()` cancelando o temporizador, `_internal` vazio exportado para os testes; importa `../quiz/bank.js` e `../quiz/party.js`; erros com `GameError` de `public/core/errors.js`
- [ ] T014 Registrar o Quiz em `public/core/games/index.js` na posição pela ordem das specs (depois da Forca 011 ou do último jogo de número menor já registrado; no fim, na ordem do `specs/ROADMAP-007-019.md`) (depois de T013) e rodar `tests/catalog-meta.test.js` com `color: 'mint'` (tabela de cores do catálogo do ROADMAP); se a ordem real diferir e a vizinhança falhar, aplicar a regra de troca do ROADMAP (research.md, Decisão 12)
- [ ] T015 Cliente mínimo (depois de T013): `public/games/quiz/client.js` com `mount(root, api)` que escolhe a tela por `api.role`, aplica classes de fase no contêiner (sem `:has()`) e repassa `update` e eventos; `public/games/quiz/player-screen.js` com a fase `setup` ("O host está preparando o Quiz", `mascot(cls, 'esperando')`, "Como jogar"); `public/games/quiz/host-panel.js` com a fase `setup` mínima: opções padrão (todas as categorias, 10 perguntas, 20 s, origem banco, avanço ligado) e os botões "Começar rodada" e "Como jogar" (≥ 44 px); textos sempre com `textContent` (helper `h` de `public/js/ui.js`)

**Checkpoint**: `npm test` verde (incluindo `tests/catalog-meta.test.js` e `tests/host-player.test.js`);
o Quiz aparece em Criar sala e abre na fase `setup` no host e no jogador; Bingo e Jogo da Velha
intactos.

---

## Phase 3: User Story 1 - Responder perguntas no próprio celular, com o host conduzindo (Priority: P1) 🎯 MVP

**Goal**: aviso de 3 s, pergunta aberta com tempo no relógio do host, resposta única por toque,
"quem respondeu" no host, fechamento antecipado e revelação, sem a certa sair do host antes da hora.

**Independent Test**: com host e dois jogadores, rodada de 3 perguntas do banco; responder uma certa,
uma errada e deixar uma sem resposta; conferir enunciado, tempo, "quem respondeu", revelação e fim
da rodada (spec › US1).

### Tests for User Story 1 ⚠️

> Escrever primeiro e ver falhar antes de T020.

- [ ] T016 [P] [US1] Fluxo em `tests/quiz.test.js` (depois de T012): `startRound` com 2 jogadores → `intro` com `text`/`alts` nulos → 3 s → `open` com `remainingMs`/`durationMs` → respostas → `reveal` → … → fim da última (vai para `podium`); recusa de `startRound` sem jogadores com a mensagem do contrato; fechamento antecipado quando todos os aptos conectados respondem (FR-008); `answer` aceito devolve `{accepted: true}` e as recusas de contracts/quiz-protocol.md › Ações do jogador na ordem do contrato ("Esta pergunta já fechou." para `q` antigo, "O tempo acabou." para a pergunta atual já fechada, "Esta pergunta ainda não abriu.", "Você já respondeu.", "Alternativa inválida."), conforme data-model.md › Resposta.questionIndex, Resposta.pos e Resposta.atElapsedMs; tolerância de rede: resposta em `durationMs + 499` aceita e em `durationMs + 500` (temporizador ainda não rodado) recusada com "O tempo acabou." (data-model.md › Resposta.atElapsedMs); com todos os aptos desconectados a pergunta **não** fecha antes do tempo, e com `eligible` vazio fecha logo após abrir (FR-008); rodada padrão de 10 perguntas sem respostas termina em ≤ 360 s no relógio simulado (SC-005); a primeira resposta vale e as seguintes não mudam nada; eventos `intro`, `open`, `answered` (só para `'host'`) e `reveal`
- [ ] T017 [P] [US1] Informação oculta em `tests/quiz-hidden.test.js` (novo; depois de T011): duas instâncias com a mesma semente que diferem **só** na alternativa certa de cada pergunta produzem visões JSON idênticas (host e cada jogador) em `intro`, `open` e com respostas registradas, até `reveal` (SC-003); antes de `reveal`, nenhuma visão tem `correct`, `counts`, `order` nem escolhas de outro jogador; a visão de um jogador nunca contém a escolha de outro; o grafo de imports a partir de `public/games/quiz/client.js` (lido com `fs`, seguindo `import` estáticos e dinâmicos) não alcança `public/core/quiz/bank.js`
- [ ] T018 [P] [US1] E2E em `tests/e2e/layout.mjs` (sem mudar o que já existe): jogador do Quiz na fase `open` em 320×568 retrato com enunciado de 140 caracteres e 4 alternativas de 60 — sem rolagem horizontal nem vertical, nenhuma reticência (`text-overflow`/`…`), cada alternativa ≥ 44 px de altura, enunciado ≥ 17 px e alternativas ≥ 15 px (SC-007; quickstart.md › Automático); painel do host em 360×740 na fase `open` com o tempo e "N de M responderam" visíveis sem rolar; rodar e anotar as falhas esperadas (linha de base)

### Implementation for User Story 1

- [ ] T019 [US1] `startRound` com origem banco em `public/core/games/quiz.js` (depois de T016): valida as opções conforme data-model.md › Opções.categories, Opções.count, Opções.seconds, Opções.source e Opções.auto ("Opção inválida.", "Escolha pelo menos uma categoria.", sem jogadores → mensagem do contrato); fixa data-model.md › Rodada.settings; monta data-model.md › Rodada.questions (1–20) copiando data-model.md › PerguntaEmJogo.id, PerguntaEmJogo.origin, PerguntaEmJogo.category, PerguntaEmJogo.text e PerguntaEmJogo.alts do banco (sorteio provisório simples com `ctx.random`; o sorteio sem repetir é T039); refaz data-model.md › Rodada.roster com todos os jogadores da sala e `joinedAtIndex = 0`; vai para `intro`
- [ ] T020 [US1] Fases e temporizadores em `public/core/games/quiz.js` (depois de T019): `intro` (3 s) → `open` (`seconds` + `GRACE_MS` de 500 ms, research.md › Decisão 3) → `reveal` (4 s) → próxima `intro`, ou `podium` depois da última (US2 acrescenta `scores`), sempre com `ctx.setTimeout` guardado em data-model.md › Rodada.timer e `ctx.now()`; na abertura sorteia data-model.md › PerguntaEmJogo.order (Fisher-Yates com `ctx.random`) e calcula data-model.md › PerguntaEmJogo.correctPos (só em memória), zera data-model.md › PerguntaEmJogo.elapsedMs, grava data-model.md › PerguntaEmJogo.openedAt e congela data-model.md › PerguntaEmJogo.eligible; avança data-model.md › Rodada.index; transições conforme data-model.md › Transições; eventos `intro`, `open`, `reveal`
- [ ] T021 [US1] Ação `answer` em `public/core/games/quiz.js` (depois de T020): recusas na ordem de contracts/quiz-protocol.md › Ações do jogador; registra em data-model.md › PerguntaEmJogo.answers a primeira resposta com data-model.md › Resposta.playerId, Resposta.questionIndex, Resposta.pos e Resposta.atElapsedMs; aceita até `durationMs + GRACE_MS` e recusa "O tempo acabou." depois, pelo relógio do host; evento `answered` só para o host; depois de cada resposta, fecha a pergunta se há ao menos um apto conectado e todos os aptos **conectados** já responderam; com `eligible` vazio fecha logo após abrir; com todos os aptos desconectados espera o tempo (research.md, Decisão 5)
- [ ] T022 [US1] Visões em `public/core/games/quiz.js` (depois de T021): campos comuns, só do host (`answered` sem a alternativa, `counts` só a partir de `reveal`, `hostPlayerId`) e só do jogador (`me.canAnswer`, `me.reason`, `me.choice` próprio, `me.result` a partir de `reveal`) conforme contracts/quiz-protocol.md › Visão; `question.correct` só em `reveal`/`scores`/`podium`; `remainingMs` calculado no instante da visão; letras A–D em `alts`; nada derivado de data-model.md › PerguntaEmJogo.order ou PerguntaEmJogo.correctPos antes de `reveal` (T017 tem de passar)
- [ ] T023 [P] [US1] Tela do jogador em `public/games/quiz/player-screen.js` (depois de T015 e T022): `intro` ("Pergunta 3 de 10" e categoria, grande); `open` com cabeçalho (nº, categoria, segundos em número + barra), enunciado e botões `button` com letra e nome acessível "A: texto"; ao tocar: `api.vibrate(15)` **antes** do envio e sem esperar por ele (FR-035), botão marcado "Sua resposta", demais desativados, "Resposta enviada" e `mascot(cls, 'esperando')` (FR-036); recusa do host mostrada como aviso; `reveal` com ✓ "Certa", ✗ "Sua resposta" e o texto do resultado ("Acertou!", "Não foi desta vez", "Sem resposta") em região `aria-live="polite"`; classes de degrau de letra por comprimento (enunciado ≤ 60/≤ 100/≤ 140; alternativa ≤ 30/≤ 60) postas pelo JS (research.md, Decisão 11)
- [ ] T024 [P] [US1] Painel do host em `public/games/quiz/host-panel.js` (depois de T015 e T022): `intro` ("Pergunta 3 de 10 · Ciências" grande); `open` com tempo em número grande + barra, enunciado, alternativas A–D **sem marcar a certa**, "N de M responderam" e lista rolável de nomes com estado (respondeu · ainda não), destaque do nome no evento `answered`; `reveal` com a certa (✓ "Certa") e barras com o número de quem escolheu cada alternativa (contracts/quiz-ui.md › Painel do host)
- [ ] T025 [US1] Contagem regressiva no cliente em `public/games/quiz/client.js` (depois de T023 e T024): conta para baixo a partir de `remainingMs` no recebimento de cada visão (sem comparar relógios de aparelhos), ressincroniza a cada `update`, para em fase diferente de `open`; aviso `polite` só nos 5 s finais e o número dos segundos sempre visível (contracts/quiz-ui.md › Acessibilidade)
- [ ] T026 [US1] Estilos base em `public/games/quiz/style.css` (depois de T003, T023 e T024): retrato com alternativas empilhadas, degraus de letra (mínimo 17 px no enunciado e 15 px nas alternativas), `overflow-wrap: anywhere` sem reticências, alternativas ≥ 44 px, alturas com `--topbar-h`, `--bottombar-h` e `var(--ingame-chrome-h, 90px)`; cores A/B/C/D com `--tint-orange`, `--tint-sun`, `--tint-mint`, `--tint-cream` (fundo `-soft`), certa e errada com borda e ícone `--ok`/`--danger` e rótulo em `--text` (nunca `--ok`/`--danger` como cor de texto); só tokens do tema (contracts/quiz-ui.md › Garantias)
- [ ] T027 [US1] Fumaça no navegador com o host Node (`npm start`) e 2 abas de jogador: rodada de 3 perguntas (uma certa, uma errada, uma sem resposta); rodar `npm test` e T018 até passarem

**Checkpoint**: US1 testável sozinha (T016, T017 e T018 verdes); o Quiz já é jogável de ponta a ponta
sem pontos.

---

## Phase 4: User Story 2 - Pontos por acerto e rapidez, placar a cada pergunta e pódio (Priority: P1)

**Goal**: 500–1000 pontos por acerto, placar depois de cada revelação, classificação com empates,
pódio com o mascote e placar da sessão.

**Independent Test**: com tempos de resposta controlados, conferir os pontos de cada pergunta, a
ordem do placar, um empate e o pódio no fim de uma rodada de 3 perguntas (spec › US2).

### Tests for User Story 2 ⚠️

- [ ] T028 [P] [US2] Testes em `tests/quiz-scoring.test.js` (novo; escrever antes; depois de T011): `_internal.score` com acerto em 0 ms = 1000, na metade = 750, no último ms ≈ 500, na tolerância de rede (`durationMs` a `durationMs + 499`) = 500 e nunca fora de 500–1000; erro e sem resposta = 0 (SC-002); `_internal.rank` com empates (1º, 1º, 3º) e desempate de exibição pelo nome em pt-BR; linha do placar com `total`, `rank`, `delta` e `up` conforme data-model.md › Placar da rodada; pódio só com `rank ≤ 3` e total > 0; rodada em que ninguém pontuou → `podium` vazio e nenhuma vitória; fase `scores` de 4 s com avanço automático; placar da sessão (vitórias e pódios) preservado entre `endGame` e `startGame` com o `Hub` real (`new Hub({ now })`) e **sem** contar rodada encerrada no meio (FR-017)
- [ ] T029 [P] [US2] E2E em `tests/e2e/layout.mjs`: painel do host em 360×740 e 1280×800 nas fases `scores` (pelo menos os 5 primeiros visíveis, resto rolável) e `podium` (empate lado a lado, mascote `comemorando` junto ao 1º); tela do jogador em `scores` e `podium` a 320×568 sem rolagem horizontal

### Implementation for User Story 2

- [ ] T030 [US2] Pontuação e classificação em `public/core/games/quiz.js` (depois de T028): no fechamento de cada pergunta preenche data-model.md › PerguntaEmJogo.points com a fórmula de data-model.md › Resposta (FR-013); `_internal.score` e `_internal.rank`; totais e linhas do placar conforme data-model.md › Placar da rodada.total, Placar da rodada.rank, Placar da rodada.delta e Placar da rodada.up (`up` comparado com a classificação depois da pergunta anterior); total soma só perguntas com data-model.md › PerguntaEmJogo.voided falso
- [ ] T031 [US2] Fase `scores` e `podium` em `public/core/games/quiz.js` (depois de T030): `reveal` (4 s) → `scores` (4 s com data-model.md › Opções.auto ligado; sem ele espera `next`, implementado na US5) → `intro`; última → `podium`; ao chegar ao `podium`, atualiza data-model.md › Sessão do Quiz.scoreboard (vitória = rank 1 com total > 0; pódio = rank ≤ 3 com total > 0) como objeto simples; ação `setup` em `podium` volta às opções; evento `podium`; `dispose()` antes do pódio não grava nada na sessão
- [ ] T032 [US2] Visões de placar em `public/core/games/quiz.js` (depois de T031): `scores` (com `connected`) a partir de `reveal`, `podium` só em `podium`, `me.points`, `me.total`, `me.rank`, `me.of`, `me.session` e `session` do host (só quem está na sala) conforme contracts/quiz-protocol.md › Visão
- [ ] T033 [P] [US2] Tela do jogador em `public/games/quiz/player-screen.js` (depois de T032): `reveal` com "+pontos"; `scores` com "+840 nesta pergunta", total e "Você está em 4º de 12" e mascote `esperando`; `podium` com `mascot(cls, 'comemorando')` e "Você venceu!"/"Vitória dividida!" para o 1º, colocação "Você ficou em 5º de 12" com mascote `padrao` para os demais e os três primeiros listados (FR-016)
- [ ] T034 [P] [US2] Painel do host em `public/games/quiz/host-panel.js` (depois de T032): `scores` com a classificação (≥ 5 visíveis, resto rolável), `+pontos` e destaque de quem subiu, contagem do avanço automático; `podium` com 1º, 2º e 3º (empatados lado a lado), `mascot(cls, 'comemorando')` junto ao 1º em sobreposição em `document.body`, placar completo, placar da sessão e "Ninguém pontuou nesta rodada" quando for o caso; botão "Nova rodada" (ação `setup`); placar da sessão também na fase `setup`
- [ ] T035 [US2] Estilos de placar e pódio em `public/games/quiz/style.css` (depois de T026, T033 e T034): lista do placar, destaque de quem subiu, pódio com degraus e empates lado a lado; só tokens do tema
- [ ] T036 [US2] Fumaça no navegador: rodada de 3 perguntas com empate e com ninguém pontuando; "Nova rodada" mantém o placar da sessão; rodar `npm test` e T029 até passarem

**Checkpoint**: US1 + US2 = Quiz completo com pontuação (MVP de competição).

---

## Phase 5: User Story 3 - Banco de perguntas próprio, por categoria, sem repetir na sessão (Priority: P2)

**Goal**: opções completas no `setup`, banco de ≥ 300 perguntas revisadas, sorteio uniforme sem
repetir na sala e aviso de inéditas insuficientes.

**Independent Test**: três rodadas seguidas de 10 perguntas com todas as categorias trazem 30
perguntas diferentes; uma rodada só com "Ciências" traz só Ciências (spec › US3).

### Tests for User Story 3 ⚠️

- [ ] T037 [P] [US3] Volume e sorteio em `tests/quiz-bank.test.js` (depois de T006): trocar o mínimo provisório pelas linhas "Volume" e "Sorteio" de contracts/quiz-bank.md (≥ 50 por categoria, ≥ 10 de cada nível por categoria, ≥ 300 no total, conforme data-model.md › Categoria; três rodadas de 10 com todas as categorias trazem 30 ids diferentes); rodada só com `ciencias` só traz `ciencias-*`; inéditas insuficientes → recusa "Restam N perguntas inéditas nessas categorias." sem `onShortage`, rodada menor com `'fewer'` e completada com usadas menos recentes com `'repeat'`; `bankAvailable` e `bankTotal` na visão do host em `setup` diminuem conforme data-model.md › Sessão do Quiz.used; pergunta pulada e perguntas abertas antes de `endGame` contam como usadas; ordem das alternativas igual para todos e sorteada de novo quando a pergunta se repete com `'repeat'`
- [ ] T038 [P] [US3] E2E em `tests/e2e/layout.mjs`: painel do host em `setup` a 320×568 e 360×740 — categorias como botões alternáveis (`aria-pressed`) ≥ 44 px, seletores de quantidade e tempo, "Começar rodada" visível; diálogo de inéditas insuficientes a 320 px sem rolagem horizontal

### Implementation for User Story 3

- [ ] T039 [US3] Sorteio sem repetir em `public/core/games/quiz.js` (depois de T037 e T019): `_internal.pickQuestions` com amostra uniforme sem reposição entre as inéditas das categorias de data-model.md › Opções.categories, embaralhada com Fisher-Yates e `ctx.random`; inéditas segundo data-model.md › Sessão do Quiz.used, gravado no instante em que cada pergunta **abre** (e também ao ser pulada); `onShortage` `'fewer'`/`'repeat'` e recusa sem ele (research.md, Decisão 10); `bankAvailable` e `bankTotal` na visão do host; rótulo da categoria em `question.label` e no evento `intro`; substitui o sorteio provisório de T019
- [ ] T040 [US3] Opções completas em `public/games/quiz/host-panel.js` (depois de T039): categorias como botões alternáveis com o número de inéditas ("Ciências · 48") e "Todas"; quantidade (5/10/15/20) e tempo (10/20/30 s) com `pickerField` de `public/js/picker.js`; "Avanço automático" como caixa; defaults de data-model.md › Opções.categories, Opções.count, Opções.seconds e Opções.auto; antes de enviar, se faltam inéditas, `confirmDialog`/modal com "Restam N perguntas inéditas nessas categorias" e as três escolhas (jogar só com as inéditas, voltar e incluir outras categorias, liberar as já usadas) mapeadas para `onShortage` (US3 cenário 4)
- [ ] T041 [US3] Estilos das opções em `public/games/quiz/style.css` (depois de T035 e T040): grade de categorias que quebra linha a 320 px, estados `aria-pressed`, alvos ≥ 44 px; só tokens do tema
- [ ] T042 [US3] Banco, lote 1 em `public/core/quiz/bank.js` (depois de T007): completar `gerais` e `brasil` até ≥ 50 perguntas cada, com ≥ 10 de cada nível, conforme data-model.md › Pergunta do banco.id, Pergunta do banco.category, Pergunta do banco.level, Pergunta do banco.text e Pergunta do banco.alts (ids seguintes, nunca reaproveitados); texto próprio; revisar o lote inteiro com o checklist de conteúdo de contracts/quiz-bank.md (FR-019, FR-020) antes de seguir
- [ ] T043 [US3] Banco, lote 2 em `public/core/quiz/bank.js` (depois de T042): completar `ciencias` e `geografia` com as mesmas regras e revisão de T042 (nada de populações exatas, recordes ou fatos que mudam)
- [ ] T044 [US3] Banco, lote 3 em `public/core/quiz/bank.js` (depois de T043): completar `esportes` (regras, número de jogadores, objetos, história geral; sem clubes, seleções por resultado recente nem atletas) e `entretenimento` (instrumentos, gêneros, folclore, festas e brincadeiras populares; sem obras comerciais nem personagens) com as mesmas regras e revisão de T042; `tests/quiz-bank.test.js` inteiro verde (SC-006)

**Checkpoint**: US3 testável sozinha (T037 e T038 verdes; três rodadas sem repetir no navegador).

---

## Phase 6: User Story 4 - Perguntas da festa, escritas pelo host (Priority: P2)

**Goal**: editor no aparelho do host, armazenamento local, envio em lotes só ao começar, origens
banco/festa/misturar, etiqueta "Da festa" e o host autor sem pontos.

**Independent Test**: escrever 3 perguntas (uma com 2 alternativas e duas com 4), jogar "só as da
festa" e conferir texto, revelação e que o host, jogando também, não pontua nelas (spec › US4).

### Tests for User Story 4 ⚠️

- [ ] T045 [P] [US4] `party-store` em `tests/quiz-party.test.js` (depois de T004): com `Storage` simulado — gravar e ler `{ v: 1, items }` na chave `juntaai.quizParty`, valor ilegível ou de versão desconhecida → `{ items: [], error: 'unreadable' }` sem apagar o valor original, limite de 50, `newPartyId` no formato de data-model.md › Pergunta da festa.id e mantido ao editar, falha de gravação devolvida ao chamador, `pickForRound` conforme contracts/quiz-bank.md › Armazenamento: só as inéditas na ordem do editor (no máximo `count`) e `unusedAvailable`; com `allowUsed`, completa com as usadas, as menos recentes primeiro (FR-022)
- [ ] T046 [P] [US4] Protocolo das perguntas da festa em `tests/quiz-party.test.js` (depois de T011): `stageParty` com 1–5 itens válidos guarda em `staged`; um item inválido recusa o lote inteiro ("Pergunta da festa inválida: <motivo>.") sem guardar nenhum; mais de 20 → "Até 20 perguntas da festa por rodada."; `clearParty`; `stageParty`/`clearParty` fora de `setup` recusados; `startRound` com `source: 'party'` e menos perguntas que `count` joga com as enviadas; sem nenhuma → "Não há perguntas da festa para esta rodada."; id da festa já em data-model.md › Sessão do Quiz.used sem `onShortage: 'repeat'` → "Esta pergunta da festa já foi usada nesta sala." e aceito com `'repeat'`; origem `party` com o host como único jogador → "Ninguém pode responder: só quem escreveu as perguntas está na sala."; `mix` coloca as da festa primeiro na seleção e completa com o banco, lista final embaralhada; a rodada usa a cópia do momento do `startRound`; preparadas que não entraram são descartadas; `usedPartyIds` na visão do host
- [ ] T047 [P] [US4] Autor e informação oculta em `tests/quiz-hidden.test.js` (depois de T017): nenhuma visão nem evento contém texto de pergunta da festa preparada (`staged`) ou futura da rodada antes de ela abrir; com `setHostPlayer` apontando para um jogador, nas perguntas da festa ele fica fora de `eligible`, recebe `me.reason: 'author'`, "Você escreveu esta pergunta." ao tentar responder, não conta em `eligibleCount` e fica com 0 ponto; nas do banco responde e pontua normalmente; id inexistente em `setHostPlayer` → `null`
- [ ] T048 [P] [US4] E2E em `tests/e2e/layout.mjs`: editor "Perguntas da festa" a 320×568 — lista, formulário com 4 alternativas e escolha da certa, botões "Subir", "Descer", "Editar", "Apagar", "Salvar" e "Cancelar" ≥ 44 px, sem rolagem horizontal; jogador vendo uma pergunta "Da festa" de 2 alternativas e a tela "Você escreveu esta pergunta"

### Implementation for User Story 4

- [ ] T049 [P] [US4] `public/games/quiz/party-store.js` (depois de T005 e T045): `PARTY_KEY`, `loadParty`, `saveParty`, `newPartyId`, `pickForRound` conforme contracts/quiz-bank.md › Armazenamento e data-model.md › Pergunta da festa.id, Pergunta da festa.text, Pergunta da festa.alts e Pergunta da festa.correct (cada item validado com `validatePartyQuestion` antes de gravar; armazenamento `{ v: 1, items }` até 50); `Storage` injetável; nunca acessa a rede
- [ ] T050 [US4] Ações `stageParty`, `clearParty` e `setHostPlayer` em `public/core/games/quiz.js` (depois de T046 e T047): revalida cada item com `validatePartyQuestion` e guarda cópias limpas em data-model.md › Rodada.staged (máx. 20; esvaziado em `startRound` e ao voltar a `setup`); `setHostPlayer` define data-model.md › Rodada.hostPlayerId (também aceito dentro de `startRound`), valendo na hora conforme contracts/quiz-protocol.md › Ações do host (sai de `eligible` numa pergunta da festa aberta, com a resposta descartada); `startRound` recusa ids da festa já usados sem `onShortage: 'repeat'` e a origem `party` com o host como único jogador
- [ ] T051 [US4] Origens `party` e `mix` em `public/core/games/quiz.js` (depois de T039 e T050): `startRound` com `partyIds` monta as perguntas da festa com data-model.md › PerguntaEmJogo.origin = `party` e PerguntaEmJogo.category = `null`, `question.label` "Da festa"; em `mix`, as da festa primeiro e o resto do banco; ids da festa entram em data-model.md › Sessão do Quiz.used ao abrir; na abertura, data-model.md › PerguntaEmJogo.eligible exclui data-model.md › Rodada.hostPlayerId nas perguntas da festa (FR-026); `me.reason: 'author'` e recusa "Você escreveu esta pergunta."
- [ ] T052 [US4] Editor em `public/games/quiz/party-editor.js` (depois de T049): modal de `public/js/ui.js` com a lista na ordem salva ("Usada nesta sessão" conforme `usedPartyIds`), "Editar", "Apagar" (`confirmDialog`), "Subir" e "Descer"; formulário com `textarea` (`maxlength` 140 e contador), 4 campos de alternativa (`maxlength` 60, os 2 primeiros obrigatórios), escolha da certa por botões de opção ≥ 44 px, "Salvar" e "Cancelar"; mensagens de `validatePartyQuestion` junto do campo; "Nova pergunta" some ao chegar a 50 ("Limite de 50 perguntas da festa neste aparelho."); avisos "Não foi possível ler as perguntas salvas" e "Não foi possível salvar a pergunta neste aparelho." (contracts/quiz-ui.md › Editor)
- [ ] T053 [US4] Origem e envio no painel em `public/games/quiz/host-panel.js` (depois de T040, T051 e T052): grupo de 3 botões Banco · Da festa · Misturar com padrão conforme data-model.md › Opções.source (`mix` quando há perguntas da festa salvas); botão "Perguntas da festa (N)" abre o editor; ao começar: `clearParty`, `pickForRound` com `usedPartyIds` da visão, `stageParty` em lotes de até 5 e só então `startRound` com `partyIds` e `hostPlayerId`; na origem "Da festa", quando há menos perguntas da festa inéditas que a quantidade, aviso antes de começar ("Restam N perguntas da festa inéditas") com "Jogar só com as inéditas" e "Liberar as já usadas" (`allowUsed` e `onShortage: 'repeat'`; spec › US4 cenário 5); a cada `update`, compara `api.hostPlayerId?.()` com `hostPlayerId` da visão e envia `setHostPlayer` quando mudar (o membro é opcional: ausente → `null`)
- [ ] T054 [US4] Tela do jogador e estilos (depois de T051 e T053): em `public/games/quiz/player-screen.js`, etiqueta "Da festa" no aviso e no cabeçalho, 2–3 alternativas sem buracos e "Você escreveu esta pergunta" no lugar das alternativas quando `me.reason === 'author'`; em `public/games/quiz/style.css`, editor (lista, formulário, contador) e alternativas em 2–3 itens, só tokens do tema
- [ ] T055 [US4] Fumaça no navegador com "Jogar também" ligado no host: escrever 3 perguntas (uma com 2 alternativas), tentar salvar uma inválida, jogar "Misturar" e "Só as da festa"; recarregar o painel e conferir que as perguntas continuam salvas; rodar `npm test` e T048 até passarem

**Checkpoint**: US4 testável sozinha (T045–T048 verdes).

---

## Phase 7: User Story 5 - Host sem TV, "Jogar também" e quem chega ou cai no meio (Priority: P3)

**Goal**: pausar, pular, próxima, avanço automático, entrada no meio, queda e volta, saída e carga de
30 jogadores.

**Independent Test**: durante uma rodada, pausar e retomar, pular uma pergunta, fazer um terceiro
aparelho entrar no meio e derrubar a conexão de um jogador por 1 min; conferir pontos e placar
(spec › US5).

### Tests for User Story 5 ⚠️

- [ ] T056 [P] [US5] Controle em `tests/quiz.test.js` (depois de T016): `pause` só em `open` ("Só dá para pausar com a pergunta aberta."), `answer` em pausa → "Pausado pelo host.", `resume` continua do tempo restante e o bônus desconta só o tempo corrido fora da pausa (conforme data-model.md › PerguntaEmJogo.openedAt e PerguntaEmJogo.elapsedMs); `skip` em `intro`, `open`, `paused`, `reveal` e `scores` anula a pergunta (data-model.md › PerguntaEmJogo.voided; totais recalculados, `me.result: 'voided'`) e vai para a próxima `intro` ou `podium`; `next` em `reveal` e `scores`; `setAuto` liga/desliga e, ligado em `scores`, agenda os 4 s; sem avanço automático `scores` espera `next`; eventos `paused`, `resumed`, `skipped`
- [ ] T057 [P] [US5] Conexão em `tests/quiz.test.js` (depois de T016): `onPlayerJoin` durante a rodada entra no placar com 0 e `joinedAtIndex` conforme data-model.md › Rodada.roster (em `intro`, a pergunta atual; nas demais fases, a seguinte), `me.reason: 'late'` e recusa "Você entra na próxima pergunta."; `onPlayerStatus` (queda) do último apto que faltava fecha a pergunta antes do tempo quando outro apto conectado já respondeu, mas a queda de **todos** os aptos não fecha (o tempo corre até o fim); volta em menos de 5 min mantém id, pontos e posição e as perguntas perdidas ficam sem resposta; `onPlayerLeave` tira do `roster`, de `eligible` e do placar e anula `hostPlayerId` se era ele; a saída do último jogador do `roster` durante a rodada volta a `setup` sem pódio nem registro na sessão e avisa o host ("Todos saíram; a rodada foi encerrada."); `onPlayerJoin` em `setup`/`podium` não muda o `roster`
- [ ] T058 [P] [US5] Carga em `tests/quiz-load.test.js` (novo): 30 jogadores no `Hub` real respondendo à mesma pergunta; as 30 respostas registradas e as visões com o placar geradas em < 1 s após a revelação (SC-008)

### Implementation for User Story 5

- [ ] T059 [US5] Ações `pause`, `resume`, `skip`, `next` e `setAuto` em `public/core/games/quiz.js` (depois de T056): pausa guarda data-model.md › PerguntaEmJogo.elapsedMs, cancela data-model.md › Rodada.timer e congela `remainingMs`; retomada grava data-model.md › PerguntaEmJogo.openedAt e agenda o restante; `skip` marca data-model.md › PerguntaEmJogo.voided e conta a pergunta em data-model.md › Sessão do Quiz.used; `next` e `setAuto` conforme data-model.md › Opções.auto e contracts/quiz-protocol.md › Ações do host; eventos `paused`, `resumed`, `skipped`; `me.reason: 'paused'`
- [ ] T060 [US5] Ganchos de conexão em `public/core/games/quiz.js` (depois de T057 e T059): `onPlayerJoin`, `onPlayerStatus` e `onPlayerLeave` conforme data-model.md › Entrada, saída e conexão, com data-model.md › Rodada.roster (`joinedAtIndex`) e data-model.md › Rodada.hostPlayerId; reavaliação do fechamento antecipado na queda e na saída (com ao menos um apto conectado); `roster` vazio durante a rodada → `setup` com o aviso ao host (data-model.md › Transições); sem `holdsPlayer` (a central já retém por 5 min — research.md, Decisão 5); `connected` nas linhas de `answered` e `scores`
- [ ] T061 [P] [US5] Controles no painel em `public/games/quiz/host-panel.js` (depois de T053 e T059): "Pausar"/"Continuar", faixa "Pausado"; "Pular pergunta" com `confirmDialog` ("Pular esta pergunta?" / "Ninguém ganha pontos com ela."); "Próxima" em `reveal` e "Próxima pergunta" em `scores`; "Avanço automático" em `scores` (`setAuto`); estados "desconectado" e "entra na próxima" na lista de quem respondeu; contador e lista rolável com muitos jogadores
- [ ] T062 [P] [US5] Tela do jogador em `public/games/quiz/player-screen.js` (depois de T054 e T059): `paused` com alternativas bloqueadas, faixa "Pausado pelo host" e tempo parado; "Você entra na próxima pergunta" para `me.reason: 'late'`; "Pergunta anulada" no resultado; ao reconectar, mostra o estado atual da visão sem repetir animações
- [ ] T063 [US5] Fumaça no navegador com 3 abas: pausar e retomar, pular antes e depois da revelação, desligar o avanço automático e usar "Próxima pergunta", entrar com a terceira aba no meio e fechar/reabrir uma aba de jogador em menos de 5 min; rodar `npm test` até passar

**Checkpoint**: todas as histórias funcionando juntas.

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: layout completo, tema e movimento, E2E com capturas, revisão de conteúdo, versão,
release de teste e validação do dono.

- [ ] T064 Estilos finais em `public/games/quiz/style.css` (depois de T041, T054, T061 e T062): paisagem baixa (`@media (orientation: landscape) and (max-height: 500px)`: enunciado em cima, alternativas 2×2, tempo visível, sem rolar); painel do host em paisagem baixa (tempo, contador e controles sem rolar); painel largo a partir de 720 px (pergunta e quem respondeu lado a lado); movimento só em `transform`/`opacity`, ≤ 300 ms na interface, dentro de `@media (prefers-reduced-motion: no-preference)` — barra contínua, certa cresce levemente na revelação, subida no placar e entrada do pódio, disparados por classes que `client.js` põe nos eventos `open`, `reveal` e `podium` (nunca pela visão); com movimento reduzido, barra por degraus de 1 s sem transição (FR-034; contracts/quiz-ui.md › Movimento)
- [ ] T065 Tema e movimento das specs irmãs (depois de T064): se a [spec 007](../007-tema-claro-escuro/spec.md) estiver na `main`, trocar os tokens de `public/games/quiz/style.css` pelos papéis documentados por ela no contrato de plugin, incluir o Quiz no teste automático de cores fixas da 007 e conferir contraste ≥ 4,5:1 nos dois temas; se a [spec 008](../008-animacoes/spec.md) estiver, trocar o CSS de movimento pelos movimentos nomeados dela em `public/games/quiz/client.js` (`contarTempo` na barra, `selecionar`, `revelar`, `entrar(dim)`, `animateList`, `destacar`, `stagger` + `entrar(pop)` e `comemorar({mascotEl})` no pódio; contracts/quiz-ui.md › Movimento) e respeitar "Reduzir animações"; sem elas, manter os tokens da 3.2.2 e `prefers-reduced-motion` (FR-033, FR-034)
- [ ] T066 Completar `tests/e2e/layout.mjs`: jogador em 568×320 paisagem baixa (grade 2×2, nada rola, alvos ≥ 44 px); painel do host em 740×360 paisagem baixa na fase `open` (tempo, "N de M responderam", "Pausar" e "Pular pergunta" visíveis sem rolar; contracts/quiz-ui.md › Painel do host em paisagem baixa); contraste do texto ≥ 4,5:1 nas alternativas, na certa e na errada em todos os temas disponíveis; `reducedMotion: 'reduce'` sem animação rodando na barra de tempo, na revelação e no pódio; capturas em `tests/e2e/out/` (pergunta aberta, revelação, placar, pódio, editor) em 320×568, 360×740, 568×320 e 1280×800; todas as garantias da 005 e da 006 mantidas
- [ ] T067 [P] Revisão de conteúdo do banco em `public/core/quiz/bank.js`: releitura completa das ≥ 300 perguntas contra o checklist de contracts/quiz-bank.md (uma única certa, fato que não muda, sem marcas/entidades/nomes de competições/obras comerciais/citações/pessoas vivas/política/religião, erradas plausíveis; FR-020); corrigir ou retirar (deixando o id vago) o que falhar; separar a amostra de 30 perguntas (5 por categoria) para o dono (quickstart.md › Manual 10)
- [ ] T068 [P] Atualizar `README.md` (lista de jogos: Quiz, para quantos quiserem; banco próprio por categoria; perguntas da festa guardadas só no aparelho do host na chave `juntaai.quizParty`) e `specs/012-quiz/checklists/requirements.md` e os contratos em `specs/012-quiz/contracts/` se algo mudou na implementação
- [ ] T069 Rodar `node tests/e2e/layout.mjs` e `npm test`; corrigir os defeitos encontrados (em qualquer arquivo) até os dois passarem, com `tests/bingo.test.js`, `tests/velha*.test.js` e `tests/match-*.test.js` inalterados
- [ ] T070 `npx cap sync android` e `android/gradlew.bat assembleDebug` (assinado com a chave fixa); no emulador, instalar **por cima** da versão anterior (nome salvo e último jogo mantidos) e percorrer quickstart.md › Manual 1–9 em 320 px e tablet, retrato e paisagem, com e sem "reduzir movimento", com host em "Jogar também" e um jogador pelo navegador
- [ ] T071 Revisão independente (código + E2E + capturas + amostra do banco) e correção dos achados; repetir `npm test` e o E2E depois das correções
- [ ] T072 Versão MINOR 3.x.0 definida no release (plan.md › Versão alvo; a 3.3.0 e a 3.4.0 ficam com a 007 e a 008; números previstos em `specs/ROADMAP-007-019.md`) em `package.json`, `package-lock.json`, `public/core/api.js` (`VERSION`) e `android/app/build.gradle` (`versionCode` seguinte ao último publicado, hoje 15, e `versionName`); `tests/app-version.test.js` verde
- [ ] T073 Atualizar `PENDENCIAS.md` (P9: Quiz entregue como teste; bugs descobertos; linha em "Histórico"); commit sem dados pessoais nem caminhos da máquina (hooks `pre-commit` e `commit-msg`); CI verde, incluindo a conferência do certificado de assinatura; release `v3.x.0-teste` publicado como pré-lançamento
- [ ] T074 Dono do produto: validar quickstart.md › Manual 2–7 em **2 aparelhos reais** (host com "Jogar também" e um jogador; SC-010) — rodada completa com perguntas do banco e da festa, reconexão no meio, pausa e pódio com o mascote — ler a amostra do banco (Manual 10) e registrar a aprovação em `PENDENCIAS.md`; só então marcar o Quiz como concluído na P9 (até lá, o release continua como teste)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: sem dependências; T002 e T003 em paralelo depois de T001.
- **Foundational (Phase 2)**: depois da Phase 1; **bloqueia** todas as histórias. T004, T006, T008,
  T010 e T011 em paralelo. T005 depois de T004; T007 depois de T005 e T006; T009 depois de T008;
  T012 depois de T011; T013 depois de T005, T007 e T012; T014 e T015 depois de T013.
- **US1 (Phase 3)**: depois da Phase 2. Testes T016, T017 e T018 em paralelo. `quiz.js`: T019 →
  T020 → T021 → T022. T023 ∥ T024 depois de T022; T025 depois dos dois; T026 depois de T023 e T024;
  T027 fecha a história.
- **US2 (Phase 4)**: depende de T020–T022 (fases e visões da US1). T028 ∥ T029; `quiz.js`: T030 →
  T031 → T032; T033 ∥ T034; T035 depois deles; T036 fecha.
- **US3 (Phase 5)**: depende de T019 (substitui o sorteio provisório). T037 ∥ T038; T039 → T040 →
  T041. O conteúdo do banco (T042 → T043 → T044, mesmo arquivo) pode começar logo depois de T007,
  em paralelo com US1 e US2.
- **US4 (Phase 6)**: depende de T039 (sorteio da origem banco, usado por `mix`). T045 ∥ T046 ∥ T047 ∥
  T048; T049 pode começar logo depois de T005 e T045; `quiz.js`: T050 → T051; T052 depois de T049;
  T053 depois de T040, T051 e T052; T054 → T055.
- **US5 (Phase 7)**: depende de T031 (fase `scores`). T056 ∥ T057 ∥ T058; `quiz.js`: T059 → T060;
  T061 ∥ T062 depois de T059; T063 fecha.
- **Polish (Phase 8)**: depois das histórias desejadas. T067 e T068 em paralelo; T064 → T065 → T066 →
  T069 → T070 → T071 → T072 → T073 → T074. T074 é a última e fecha a feature.

### Arquivos compartilhados (um responsável por vez)

- `public/core/games/quiz.js`: T013 → T019 → T020 → T021 → T022 → T030 → T031 → T032 → T039 → T050
  → T051 → T059 → T060.
- `public/games/quiz/host-panel.js`: T015 → T024 → T034 → T040 → T053 → T061.
- `public/games/quiz/player-screen.js`: T015 → T023 → T033 → T054 → T062.
- `public/games/quiz/style.css`: T003 → T026 → T035 → T041 → T054 → T064 → T065.
- `public/core/quiz/bank.js`: T007 → T042 → T043 → T044 → T067.
- `tests/quiz.test.js`: T012 → T016 → T056 → T057.
- `tests/quiz-party.test.js`: T004 → T045 → T046.
- `tests/quiz-hidden.test.js`: T017 → T047.
- `tests/quiz-bank.test.js`: T006 → T037.
- `tests/e2e/layout.mjs`: T018 → T029 → T038 → T048 → T066.

### User Story Dependencies

- **US1 (P1)**: só da fundação; é o MVP (o jogo de ponta a ponta, sem pontos).
- **US2 (P1)**: usa as fases e visões da US1; testável sozinha com tempos controlados.
- **US3 (P2)**: usa o `startRound` da US1; testável sozinha (três rodadas sem repetir). O conteúdo do
  banco é independente e pode ser escrito desde a fundação.
- **US4 (P2)**: usa o sorteio da US3 para a origem `mix`; a origem `party` é testável sozinha.
- **US5 (P3)**: usa a fase `scores` da US2; testável sozinha numa rodada com pausa, pulo e reconexão.

### Within Each User Story

- Testes escritos antes e falhando → núcleo (`quiz.js`) → telas (`player-screen.js`,
  `host-panel.js`) → estilos (`style.css`) → fumaça no navegador; checkpoint ao fim de cada fase.

### Parallel Opportunities

```text
Fase 2:  T004 quiz-party.test.js | T006 quiz-bank.test.js | T008 host-player.test.js | T010 game-plugin.md | T011 quiz-fixtures.js
US1:     T016 quiz.test.js | T017 quiz-hidden.test.js | T018 e2e/layout.mjs ; depois T023 player-screen.js | T024 host-panel.js
US2:     T028 quiz-scoring.test.js | T029 e2e/layout.mjs ; depois T033 player-screen.js | T034 host-panel.js
US3:     T037 quiz-bank.test.js | T038 e2e/layout.mjs ; conteúdo T042–T044 em paralelo com US1/US2
US4:     T045 | T046 | T047 | T048 (testes) ; T049 party-store.js em paralelo com T050/T051
US5:     T056 | T057 | T058 (testes) ; T061 host-panel.js | T062 player-screen.js
Polish:  T067 revisão do banco | T068 README e contratos
```

---

## Parallel Example: User Story 1

```text
# Testes da US1 juntos (arquivos diferentes):
T016 tests/quiz.test.js           (fluxo, recusas, fechamento antecipado)
T017 tests/quiz-hidden.test.js    (visões idênticas, imports do cliente)
T018 tests/e2e/layout.mjs         (320×568 com o texto mais longo)

# Depois do núcleo (T019 → T022), as duas telas juntas:
T023 public/games/quiz/player-screen.js
T024 public/games/quiz/host-panel.js
```

## Parallel Example: dois agentes depois da fundação

```text
Agente A (núcleo e telas): T016–T027 (US1) → T028–T036 (US2) → T037–T041 (US3)
Agente B (conteúdo):       T042 → T043 → T044 (banco, com revisão por lote) → T049 (party-store)
```

---

## Implementation Strategy

### MVP First (User Story 1)

1. Phase 1 (Setup) + Phase 2 (Foundational): validação da festa, banco inicial de 30 perguntas,
   esqueleto do plugin no catálogo, `api.hostPlayerId()`, cliente mínimo.
2. Phase 3 (US1): pergunta no celular, tempo no host, revelação, informação oculta testada.
3. **Parar e validar**: rodada de 3 perguntas no navegador com 2 jogadores (US1 › Independent Test).

### Incremental Delivery

1. Setup + Foundational → Quiz no catálogo, abre em `setup` (Bingo e Jogo da Velha intactos).
2. + US1 → jogável sem pontos (MVP técnico).
3. + US2 → pontos, placar e pódio (MVP de festa; já daria um release de teste).
4. + US3 → opções completas e banco de ≥ 300 perguntas sem repetir.
5. + US4 → perguntas da festa.
6. + US5 → pausa, pulo, avanço manual, entrada e queda no meio, carga de 30 jogadores.
7. Polish → paisagem, painel largo, tema e movimento, E2E com capturas, revisão do banco, versão
   3.x.0, release `-teste` e validação do dono em 2 aparelhos reais (SC-010).

### Notes

- O banco (T042–T044) é o trabalho mais longo e não depende do código: começar cedo, em lotes
  revisados com o checklist de contracts/quiz-bank.md.
- Nenhuma tarefa muda `public/core/hub.js`, a base de partidas, o Bingo, o Jogo da Velha,
  `public/css/app.css`, o host Node ou o servidor Java; se a implementação precisar, parar e
  registrar em `PENDENCIAS.md` antes.
- Commits seguem as regras do `CLAUDE.md` (cada commit atualiza `PENDENCIAS.md`; `npm test` verde).
