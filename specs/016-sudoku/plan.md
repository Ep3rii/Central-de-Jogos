# Implementation Plan: Sudoku

**Branch**: `016-sudoku` (trabalho direto na `main`, como nas features anteriores) |
**Date**: 2026-12-06 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/016-sudoku/spec.md`

**Versão alvo**: 3.x.0 (definida no release), com `versionCode` maior que o da versão instalada
antes dela, assinada com a chave fixa e instalando por cima sem desinstalar.

**Depende de**:

- base de partidas da [spec 003](../003-jogos-classicos/plan.md) (3.1.0, já entregue: `ctx.now`,
  `ctx.session`, `onPlayerStatus`, `holdsPlayer`, tela "Como jogar");
- metadados opcionais do plugin e poses do mascote da
  [feature 006](../006-polimento-central/contracts/central-ui.md) (3.2.2, já entregue);
- contrato de layout da [feature 005](../005-navegacao-etapas/contracts/layout.md) (paisagem baixa,
  `--topbar-h`, `--bottombar-h`, `--ingame-chrome-h`);
- **base de quebra-cabeças** do [plano 015](../015-resta-um/plan.md) (`puzzle-game.js`, `race.js`,
  `puzzle-ui.js`): quem for implementado primeiro (Resta Um ou Sudoku) a cria; o Sudoku acrescenta
  só campos **opcionais** ao contrato, sem mudar o comportamento do Resta Um (research, Decisão 1).

**Não espera** pelas specs [007](../007-tema-claro-escuro/spec.md) (tema claro e escuro) e
[008](../008-animacoes/spec.md) (animações): usa só tokens de cor e, se a 008 já existir, os
movimentos nomeados dela (research, Decisões 13 e 14).

## Summary

O Sudoku é o segundo quebra-cabeça individual da central. Cada jogador resolve a própria grade 9×9 no
celular; o host guarda todas as grades, confere a conclusão e é o único que conhece a solução. O
plano tem quatro peças:

- **Gerador e classificador próprios** no núcleo (`public/core/games/sudoku-*.js`): solução
  completa sorteada por busca com retrocesso; remoção de números em pares simétricos enquanto um
  **resolvedor lógico** consegue terminar a grade só com as técnicas permitidas para o nível; o
  nível é a técnica mais difícil que o resolvedor precisou usar (fácil = só "únicos"; médio = pelo
  menos uma técnica intermediária; difícil = pelo menos uma avançada; nunca tentativa e erro). A
  geração roda **em fatias curtas** no host, com prazo de 2,5 s; se o prazo vencer, o desafio vem
  de um **banco de base gerado pelo próprio projeto**, embaralhado por transformações que preservam
  solução única e nível (research, Decisões 2 a 6).
- **Base de quebra-cabeças** (015) com os campos opcionais que o Sudoku precisa: níveis, preparo
  demorado do desafio (`prepare` em fatias + `fallback`), segredo que só o host guarda (solução),
  entrada no meio da corrida **jogando** (`lateJoin: 'join'`), pausa no modo livre, novo desafio por
  jogador com nível próprio, classificação com chave ao vivo e chave final diferentes.
- **Regras do Sudoku** (`public/core/games/sudoku.js`): colocar, apagar, anotar, desfazer sem limite,
  limpeza automática de anotações (opção enviada pelo cliente em cada jogada), números dados
  travados, "completa com repetições" e conclusão conferida pelo host.
- **Cliente** (`public/games/sudoku/`): grade com seleção em duas etapas (a casa só seleciona; o
  teclado próprio coloca), teclado 2 × 6 com alvos ≥ 44 px a 320 px, lápis com estado por mais de
  uma pista, destaque de conflitos calculado no próprio aparelho (sem solução), opções locais
  (`juntaai.sudoku`), leitor de tela, paisagem baixa com grade e teclado lado a lado, só tokens de
  cor e animações sob "reduzir movimento".

Sem adversário computador, sem mesas e sem revanche (003 › Clarifications, 3ª pergunta).

## Technical Context

**Language/Version**: JavaScript ES2020 (ES modules, sem build) no núcleo e nas telas; HTML/CSS e
SVG; Node.js ≥ 20 para testes, host desktop e o script de desenvolvimento que gera o banco de base
(constituição, princípio IV); ≥ 24 só para gerar o APK.

**Primary Dependencies**: nenhuma nova. Gerador, resolvedor lógico e contador de soluções próprios.
Capacitor 9.1 só no build.

**Storage**: memória do host (desafios com solução, grades, corrida, modo livre); placar de corridas
em `ctx.session` (vive enquanto a sala existir); banco de base como dado estático no núcleo
(`sudoku-banco.js`, gerado pelo projeto); `localStorage` do jogador com a chave nova
`juntaai.sudoku` (destaque de conflitos e limpeza automática; nunca vai para a rede).

**Testing**: `node --test` — utilitários da grade (vizinhos, conflitos), cada técnica do resolvedor
em grades de candidatos montadas pelo projeto, classificador, contador de soluções, gerador em
séries de 100 desafios por nível com sementes fixas (SC-001), prazo e banco com relógio simulado
(SC-002), banco de base (único e no nível certo, também depois das transformações), regras
(colocar, apagar, anotar, desfazer, limpeza automática, dados travados, completa com repetições,
conclusão), corrida e livre na base com relógio simulado (`new Hub({ now })`), visão sem solução
(SC-004), reconexão e `holdsPlayer`, carga de 8 jogadores (SC-003), opções locais; E2E de layout
`tests/e2e/layout.mjs` (320×568, 360×740, paisagem baixa, alvos ≥ 44 px, contraste, reduzir
movimento); emulador; 2 aparelhos reais (SC-011).

**Target Platform**: app Android 8+ (host e jogador, WebView) e navegadores móveis (jogador); host
desktop Node opcional.

**Project Type**: app móvel híbrido (Capacitor) + núcleo web compartilhado.

**Performance Goals**: desafio pronto em < 3 s em qualquer nível (SC-002; garantido pelo prazo de
2,5 s + banco); fatias de geração de no máximo 25 ms, para o host continuar respondendo aos outros
jogadores enquanto gera; jogada visível na grade do jogador e progresso no ranking do host em < 1 s
com 8 jogadores (SC-003); relógio exibido sem mensagens por segundo (marcas de tempo do host);
animações só em `transform`/`opacity`.

**Constraints**: offline/LAN; host autoritativo; solução nunca sai do host antes do fim (FR-005);
grade inteira de 320 px a tablet sem rolagem horizontal; casas de ~33 px a 320 px (exceção
justificada abaixo: seleção em duas etapas); teclado e botões ≥ 44 px; paisagem baixa com grade,
teclado e cronômetro juntos; sem teclado do sistema; sem `:has()` no essencial; sem cores fixas
(tokens); `prefers-reduced-motion` respeitado; contraste de números ≥ 4,5:1 inclusive em casas
destacadas (SC-010).

**Scale/Scope**: 1 jogo novo + 3 módulos puros de núcleo (grade, resolvedor, gerador) + banco de
base + campos opcionais na base de quebra-cabeças; sala de até dezenas de jogadores; corrida testada
com 8.

Não há itens "NEEDS CLARIFICATION": as decisões técnicas estão em [research.md](./research.md).

## Constitution Check

*GATE: passou antes da pesquisa e de novo depois do desenho.* Constituição JuntaAí v1.2.0.

| Princípio | Situação |
| --- | --- |
| I. Host local autoritativo | ✅ Desafios gerados no host; solução guardada só no host; toda jogada validada por `rules.applyMove` na base; conclusão conferida pelo host contra a solução; relógio da corrida é só o do host (`ctx.now`). O cliente calcula sozinho apenas o destaque de conflitos, que usa só a própria grade (não decide nada). |
| II. Mobile-first, 320 px, toque ≥ 44 px | ✅ com exceção justificada: a 320 px as casas da grade 9×9 ficam com ~33 px. Mitigação (FR-006, FR-030): tocar uma casa só seleciona, colocar ou apagar exige o teclado próprio ou os botões grandes (≥ 44 px); a casa inteira é o alvo, sem espaços mortos. Reconexão com a mesma grade, anotações e tempo (FR-026). Ver "Complexity Tracking". |
| III. Jogos como plugins | ✅ O Sudoku é módulo de regras + cliente; gerador, resolvedor e banco são arquivos do próprio jogo (`sudoku-*.js`); a base de quebra-cabeças recebe só campos opcionais; nada muda no Bingo, no Jogo da Velha, no Resta Um nem no `hub.js`. |
| IV. Sem dependências de runtime | ✅ Nada novo no `package.json`; algoritmos próprios; o script que gera o banco é ferramenta de desenvolvimento em Node puro, fora do app. |
| V. Conteúdo neutro e livre | ✅ Desafios gerados pela central e pelo próprio projeto (banco), nunca copiados; nome genérico "Sudoku"; ícone SVG e "Como jogar" próprios; técnicas de resolução são métodos gerais, implementados do zero. |
| VI. Testes automatizados | ✅ Regras, técnicas, classificação, unicidade, prazo, visão sem solução, corrida, livre, reconexão e placar cobertos por `node --test` antes da entrega (SC-001 a SC-005, SC-009). |
| Identidade (chaves/IDs) | ✅ Chave local nova com o prefixo `juntaai.` (`juntaai.sudoku`); nenhum identificador de rede muda; id do jogo `sudoku`; assinatura fixa. |

**Reavaliação pós-design** (revista na análise de consistência): PASS. Os nomes de ações, eventos e
campos de visão do Sudoku seguem os da base da 015 (`newBoard`, `finish`, `endedBy`, `raceStarted`,
`boardDone`, `raceFinished`, `free` em lista, ranking vazio para participantes durante a corrida,
`setMode` recusado em corrida); os valores de `limit` nas opções de início são texto, como exige o
`normalizeOptions` atual; tudo o que é do Sudoku entra como campo opcional. O data-model e os contratos mantêm o host como única fonte de
verdade, a solução fora de qualquer visão ou evento antes do fim, nenhum gancho novo no contrato de
plugins e a grade de um jogador invisível para os outros.

## Project Structure

### Documentation (this feature)

```text
specs/016-sudoku/
├── spec.md
├── plan.md                    # este arquivo
├── research.md                # Fase 0
├── data-model.md              # Fase 1
├── quickstart.md              # Fase 1
├── contracts/
│   ├── sudoku-rules.md        # módulo de regras, gerador, classificador e campos opcionais da base
│   ├── sudoku-protocol.md     # ações, visão e eventos do Sudoku na base de quebra-cabeças
│   └── sudoku-ui.md           # contrato de interface: grade, teclado, telas, layout, tema, movimento
├── checklists/requirements.md
└── tasks.md                   # /speckit-tasks (próximo passo)
```

### Source Code (repository root)

```text
public/core/
├── games/
│   ├── index.js               # registra o Sudoku no catálogo (depois do Resta Um, se já existir)
│   ├── sudoku.js              # NOVO — regras (colocar, apagar, anotar, desfazer, limpeza
│   │                          #   automática, status, progresso, resultado, rankKey), howTo, meta
│   │                          #   (playersLabel, shortDescription, color, options: modo, nível,
│   │                          #   tempo-limite) e create = createPuzzleGame(rules, meta)
│   ├── sudoku-grid.js         # NOVO — funções puras compartilhadas com o cliente: índices,
│   │                          #   linhas/colunas/blocos, vizinhos, conflitos, contagem por número,
│   │                          #   grade completa, máscaras de anotação
│   ├── sudoku-solver.js       # NOVO — candidatos em máscara de bits; técnicas por nível;
│   │                          #   grade(puzzle) → {solved, level, steps}; countSolutions(limite 2)
│   ├── sudoku-generator.js    # NOVO — solução completa sorteada; remoção simétrica guiada pelo
│   │                          #   resolvedor; prepareSteps(level, random) (iterador em fatias);
│   │                          #   transform(desafio, random); fromBank(level, random)
│   └── sudoku-banco.js        # NOVO — banco de base gerado pelo projeto (24 por nível, texto de
│                              #   81 caracteres: dados e solução); só dados
└── match/
    ├── puzzle-game.js         # base da 015 (pré-requisito; a 015 é a dona) + campos
    │                          #   opcionais: levels, prepare/fallback em fatias com prazo e "Tentar
    │                          #   de novo", segredo do desafio, lateJoin 'join', pausable,
    │                          #   newBoard por jogador com nível, recordResult,
    │                          #   finishable, summary/moveEvent/scoreKey; ações, eventos
    │                          #   (raceStarted, boardDone, raceFinished) e forma da visão
    │                          #   iguais aos da 015
    ├── race.js                # base da 015: rankRace com chave ao vivo e chave final (rules.rankKey)
    │                          #   e empates; placar de corridas com colunas extras do jogo
    └── sliced.js              # NOVO — runSliced(iterator, {now, setTimeout, sliceMs, deadline}):
                               #   executa um iterador em fatias, com prazo; puro e testável

(turn-game.js, tables.js, scoreboard.js, cpu.js, hub.js: sem mudança; api.js só recebe a versão)

public/js/
└── puzzle-ui.js               # base da 015 + pausa (grade oculta), seletor de nível do "Novo
                               #   desafio", painel do livre com nível e resolvidos, "Preparando
                               #   desafio…" e "Tentar de novo" do host

public/games/sudoku/           # NOVO — cliente do Sudoku
├── client.js                  # grade 9×9 (role="grid", foco itinerante), seleção, realces,
│                              #   teclado 2×6 / 3×3 em paisagem, lápis, apagar, desfazer, conflitos
│                              #   locais, opções, conclusão, solução revelada, leitor de tela
├── prefs.js                   # NOVO — lê e grava `juntaai.sudoku` com armazenamento injetável
│                              #   (padrões quando não há armazenamento); sem DOM, testável
├── style.css                  # só tokens de cor (papéis do contrato de UI); paisagem baixa;
│                              #   animações sob prefers-reduced-motion: no-preference (ou 008)
└── icon.svg                   # arte própria (cartão da central)

public/css/app.css             # nada específico do Sudoku (estilos comuns .puzzle-* vêm da 015)

scripts/sudoku-banco.mjs       # NOVO — ferramenta de desenvolvimento (Node puro): gera o banco de
                               #   base com semente fixa usando o mesmo gerador e grava
                               #   public/core/games/sudoku-banco.js

specs/001-central-jogos-bingo/contracts/game-plugin.md   # cita o Sudoku como exemplo de
                                                         #   quebra-cabeça com níveis (sem gancho novo)
specs/015-resta-um/contracts/puzzle-rules.md,
specs/015-resta-um/contracts/puzzle-protocol.md          # no commit da implementação: incorporar
                                                         #   os campos opcionais descritos em
                                                         #   contracts/sudoku-rules.md e
                                                         #   contracts/sudoku-protocol.md

android/app/build.gradle, package.json, package-lock.json, public/core/api.js   # versão 3.x.0
README.md, PENDENCIAS.md, LICENSE (sem mudança de terceiros)   # no commit da implementação

tests/
├── sudoku-grid.test.js        # NOVO — índices, vizinhos (20 por casa), conflitos só por repetição,
│                              #   contagem por número, grade completa
├── sudoku-solver.test.js      # NOVO — cada técnica isolada em grades de candidatos do projeto;
│                              #   classificador (nível = técnica mais difícil usada); "não resolve"
│                              #   quando faltaria tentativa e erro; countSolutions (0, 1, 2+)
├── sudoku-generator.test.js   # NOVO — SC-001: 100 desafios por nível (sementes fixas): solução
│                              #   única por contagem independente, nível certo, dados da solução,
│                              #   faixa de números dados, determinismo pela semente
├── sudoku-prazo.test.js       # NOVO — SC-002: fatias ≤ 25 ms, prazo de 2,5 s com relógio simulado
│                              #   cai no banco; tempo real medido em Node (orçamento abaixo)
├── sudoku-banco.test.js       # NOVO — banco: 24 por nível, únicos e no nível; transformações
│                              #   preservam unicidade e nível; sem repetição do mesmo desafio
├── sudoku.test.js             # NOVO — regras: colocar, trocar, mesmo número apaga, apagar
│                              #   anotações, dados travados, anotar só em casa vazia, limpeza
│                              #   automática ligada/desligada, anotações escondidas e de volta,
│                              #   desfazer até o início, completa com repetições, resolvida,
│                              #   imutabilidade, howTo, meta
├── sudoku-race.test.js        # NOVO — mesmo desafio para todos, grade só depois da contagem,
│                              #   jogadas na contagem recusadas, entrada no meio jogando, ranking
│                              #   ao vivo por casas preenchidas, empates ao décimo de segundo, fim
│                              #   por todos / tempo / host, classificação final (certas, erradas,
│                              #   nome), solução revelada só no fim, removido sai, endGame sem
│                              #   resultado, placar
├── sudoku-free.test.js        # NOVO — desafio por jogador, nível próprio, Novo desafio, pausa
│                              #   (grade fora da visão, tempo parado), resolvidos, troca de modo
├── sudoku-hidden.test.js      # NOVO — SC-004: nenhuma visão nem evento (jogador, host,
│                              #   espectador) contém a solução antes do fim
├── sudoku-reconnect.test.js   # NOVO — mesma grade, anotações, histórico e tempo em até 5 min;
│                              #   holdsPlayer na corrida; "não concluiu"; livre com remoção normal
├── sudoku-load.test.js        # NOVO — 8 jogadores, uma jogada por jogador, visões em < 1 s (SC-003)
├── sudoku-prefs.test.js       # NOVO — padrões, gravação, armazenamento ausente ou inválido
├── catalog-meta.test.js       # sem mudança (já percorre o catálogo: textos e cor do vizinho)
└── e2e/layout.mjs             # checagens do Sudoku: 320×568, 360×740, paisagem baixa, alvos
                               #   ≥ 44 px fora da grade, sem estouro, contraste dos números
                               #   (SC-010), reduzir movimento, capturas nos dois temas (se a 007
                               #   existir)
```

`server/` e `android/app/src/main/java/com/juntaai/app/LocalServerPlugin.java` não mudam: o
catálogo é o mesmo núcleo nos dois hosts e o protocolo HTTP/SSE não ganha nada novo.

**Structure Decision**: projeto único no layout atual (núcleo em `public/core/`, telas em
`public/js/` e `public/games/<id>/`). Gerador, resolvedor e utilitários da grade ficam em arquivos
`sudoku-*.js` ao lado das regras, para serem testados sem DOM e para o cliente importar só
`sudoku-grid.js` (conflitos e vizinhos), nunca dados secretos. A base de quebra-cabeças continua a
da 015, com campos opcionais; o executor em fatias (`sliced.js`) é genérico e fica na base.

## Fases de implementação (para `/speckit-tasks`)

1. **Fundação (núcleo puro)**: `sudoku-grid.js`; `sudoku-solver.js` com as técnicas por nível e
   `countSolutions`, testados com grades de candidatos do projeto; `sudoku-generator.js` com
   semente; calibração das faixas de números dados (research, Decisão 4); `sliced.js`; script do
   banco e `sudoku-banco.js`; testes SC-001, SC-002 e do banco.
2. **Base de quebra-cabeças**: a 015 (dona) já entregou `puzzle-game.js`, `race.js` e
   `puzzle-ui.js` (pré-requisito, ver `specs/ROADMAP-007-019.md`); acrescentar os campos opcionais
   do Sudoku ([contracts/sudoku-rules.md](./contracts/sudoku-rules.md) › Campos opcionais da base),
   com testes que provam que o Resta Um não muda.
3. **US1 Resolver no próprio celular (P1)**: regras do Sudoku + testes; modo livre mínimo; cliente
   com grade, seleção em duas etapas, teclado, apagar, desfazer, dados travados, cronômetro,
   conclusão com mascote "comemorando" e vibração.
4. **US2 Corrida (P1)**: preparo com "Preparando desafio…", contagem de 3 s, grade só no início,
   tempo-limite, ranking ao vivo do host por casas preenchidas, fim por todos/tempo/host,
   classificação final, solução revelada, placar de corridas, "Nova corrida".
5. **US3 Lápis e ajudas (P2)**: lápis com estado acessível, limpeza automática, anotações escondidas
   e de volta, destaque de conflitos local, opções guardadas em `juntaai.sudoku`.
6. **US4 Livre (P2)**: desafio por jogador, nível próprio, "Novo desafio" com confirmação, pausa,
   painel do host com nível, progresso, tempo e resolvidos.
7. **US5 Tela pequena, paisagem, tema e acessibilidade (P2)**: teclado 2 × 6 a 320 px, paisagem
   baixa lado a lado, tokens de cor (e da 007, se existir), animações (008, se existir; senão CSS sob
   `prefers-reduced-motion: no-preference`), leitor de tela, E2E de layout e contraste.
8. **US6 Conexão (P3)**: reconexão com grade, anotações e tempo; "Reconectando…"; entrada no meio da
   corrida; `holdsPlayer`; testes com relógio simulado.
9. **Polimento e entrega**: teste de carga, revisão independente (inclusive da visão sem solução),
   versão 3.x.0, README e PENDENCIAS, emulador e 2 aparelhos reais com medição do preparo no
   aparelho host (SC-002, SC-011).

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
| --- | --- | --- |
| Casas da grade abaixo de 44 px a 320 px (princípio II) | A grade 9×9 precisa caber inteira, sem rolagem horizontal, a partir de 320 px (FR-030); 9 × 44 px = 396 px não cabe. A 320 px cada casa fica com ~33 px; só acima de ~420 px de largura útil as casas passam de 44 px. | Rolagem ou zoom escondem parte da grade e quebram FR-030; ampliar a região tocada (lupa) exige um gesto a mais em toda jogada e foi deixado como alternativa (spec › Assumptions). Mitigação adotada: seleção em duas etapas (FR-006) — tocar casa errada só muda a seleção, visível e corrigível; números só entram pelo teclado (≥ 44 px); a casa inteira é o alvo, sem espaços mortos; o E2E confere que nenhum toque na grade altera o conteúdo (SC-007). |
| Banco de base de desafios gravado no núcleo, além do gerador | Garantir 100% dos desafios em < 3 s (SC-002) e 100% no nível certo (SC-001) mesmo quando a geração do nível difícil demora num aparelho lento ou com o app em segundo plano. | Só o gerador: o difícil depende de sorte (aceita-se só a grade que exige técnica avançada) e um aparelho de entrada pode passar de 3 s; gerar antes e guardar só na memória não cobre o primeiro desafio nem 8 jogadores pedindo ao mesmo tempo no livre. O banco é gerado pelo próprio projeto com o mesmo código (não é lista de terceiros, FR-002) e cada uso é embaralhado por transformações que preservam unicidade e nível. |
