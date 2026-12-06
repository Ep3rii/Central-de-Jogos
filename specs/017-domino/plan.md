# Implementation Plan: Dominó

**Branch**: `017-domino` (trabalho direto na `main`, como nas features anteriores) |
**Date**: 2026-12-06 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/017-domino/spec.md`

## Summary

Primeiro jogo da central com **mais de dois jogadores por mesa**, **duplas**, **partidas de várias
rodadas** e **mão oculta** (etapa do Dominó da [spec 003](../003-jogos-classicos/spec.md),
pendência P9). Duas partes:

- **Extensão genérica da base de partidas** (FR-028), em `public/core/match/`, só com campos
  opcionais no módulo de regras ([contracts/match-multiseat.md](./contracts/match-multiseat.md)):
  mesas de `minSeats` a `seats` assentos, duplas (`teamSeats`), modos oferecidos por jogo (`modes`),
  "uma mesa" com 2 a 4 escolhidos pelo host (`startRound {players, teams}`), mesas simultâneas
  equilibradas (`groupSizes`/`drawGroups`), vencedores múltiplos no resultado e no placar
  (`winners`), ausência que **pula** o jogador em vez de encerrar (`absence: 'skip'` + `setAway`),
  intervalo entre rodadas com "Próxima rodada" (`interval`/`resume` + ação `ready`), "jogar de
  novo" com os mesmos assentos (`rematchSeats: 'keep'`) e novo sorteio de duplas (`redrawTeams`).
  Sem nenhum desses campos, a base é a da 3.1.0: Jogo da Velha e Bingo não mudam (SC-010). O Ludo
  (spec 018) reaproveita a mesma extensão.
- **O jogo**: regras em `public/core/games/domino.js` ([contracts/domino-rules.md](./contracts/domino-rules.md)):
  duplo-seis, 7 peças, compra uma a uma com 2 ou 3, passe automático, abertura pela sena, encaixe com
  escolha de ponta, batida, jogo trancado pelo menor total, valor = multiplicação das pontas, modos
  "6 rodadas" e "100 pontos" (opção `alvo` do plugin), visão por assento sem mãos alheias nem monte.
  Cliente em `public/games/domino/` dentro do `match-ui` ([contracts/domino-board-ui.md](./contracts/domino-board-ui.md)):
  linha em serpentina sem rolagem horizontal, pontas em destaque, mão com peças ≥ 44 px, botões de
  ponta e Comprar, revelação do fim de rodada com valores, anúncios para leitores de tela, só cores
  do tema e movimentos da 008 (ou locais mínimos).
- **Sem computador** (FR-027): o módulo não tem `ai`; a interface esconde convite e demonstração.
- **Versão**: **3.x.0 (definida no release)**, MINOR, sem mudar identificadores de rede nem de
  armazenamento; nunca a 3.3.0 nem a 3.4.0, reservadas para a 007 e a 008 (research, Decisão 14).

## Technical Context

**Language/Version**: JavaScript ES2020 (módulos ES, sem build) no núcleo e no cliente; HTML/CSS e
SVG; Node.js ≥ 20 para testes e host desktop. Nada muda no Java do plugin Android.

**Primary Dependencies**: nenhuma nova. Embaralhamento (Fisher–Yates de `tables.js`), regras,
cálculo da serpentina e desenho das peças são código do projeto. Capacitor 9 só no build do APK.

**Storage**: memória do host enquanto a sala existe (mesas, estado das partidas e placar em
`ctx.session`). Nenhuma chave nova em `localStorage`; a `juntaai.lastGame` (006) passa a poder
guardar `domino`.

**Testing**: `node --test` — regras (`tests/domino.test.js`), informação oculta
(`tests/domino-hidden.test.js`), simulação de partidas completas (`tests/domino-sim.test.js`),
integração com a base (`tests/domino-match.test.js`), extensão genérica com jogo fictício
(`tests/match-multiseat.test.js`), cálculo da serpentina (`tests/domino-layout.test.js`),
`match-ui` e catálogo. E2E `tests/e2e/layout.mjs` (Playwright, fora do `npm test`) nos 9 tamanhos;
emulador; 2 aparelhos reais (SC-011).

**Target Platform**: app Android 8+ (host e jogador, WebView) e navegadores móveis (jogador); host
desktop Node opcional.

**Project Type**: app móvel híbrido + web com núcleo compartilhado.

**Performance Goals**: jogada, compra ou passe visível em < 1 s em todos os aparelhos (SC-001);
8 jogadores em 2 mesas de 4 simultâneas sem atraso (SC-008); montar a visão de um destinatário
≤ 5 ms no computador de desenvolvimento (estado de 28 peças); serpentina recalculada em ≤ 16 ms.

**Constraints**: offline/LAN; host autoritativo; nenhuma peça de outra mão nem do monte em visão,
evento ou animação (FR-023, SC-004); 320 px sem rolagem horizontal, peças da mão e botões ≥ 44 px;
paisagem baixa com linha, pontas e vez visíveis juntas; sem cores fixas (007); animações só em
`transform`/`opacity`, desligadas com "reduzir movimento" (008); o Jogo da Velha e o Bingo não
podem mudar de comportamento (FR-028).

**Scale/Scope**: base +~250 linhas (`turn-game.js`, `tables.js`, `scoreboard.js`); regras ~450
linhas; cliente ~500 linhas + `layout.js` ~80; `match-ui.js` +~150; 6 arquivos de teste novos e 4
ajustados. Mesas de até 4; salas de dezenas de jogadores.

**Computer opponent**: não há (spec FR-027; research, Decisão 9). Nenhum nível a medir; os testes de
simulação usam um jogador automático de teste que só existe em `tests/`.

**Dependências entre specs**:

- **Obrigatórias (já entregues)**: [003](../003-jogos-classicos/plan.md) (base de partidas, 3.1.0)
  e [006](../006-polimento-central/plan.md) (metadados do catálogo, poses do mascote, `haptic()`,
  3.2.2).
- **Opcionais, sem bloqueio**: [007](../007-tema-claro-escuro/spec.md) (tema claro/escuro: usa os
  papéis de cor se já estiverem na `main`) e [008](../008-animacoes/plan.md) (movimentos nomeados
  "deslocar peça", "entrar", "destacar", "revelar", "comemorar"; sem ela, animação local mínima
  trocável).
- **Compartilhada**: [018 Ludo](../018-ludo/spec.md) usa a extensão da base definida aqui. A 017 é a
  **dona** da extensão e vem antes do Ludo (ordem do `specs/ROADMAP-007-019.md`); o contrato da 018
  (`match-seats.md`) foi alinhado aos nomes daqui e descreve só os acréscimos do Ludo (computador
  misto, `setAway(state, seats, out)`, `absenceEnd: 'claim'`, `starterOf`), todos opcionais e sem
  efeito no Dominó.
- **Ordem de catálogo**: registrado depois do Sudoku ([016](../016-sudoku/spec.md)) e antes do Ludo,
  conforme os que já estiverem em `index.js` na implementação.

Não há pontos pendentes de esclarecimento: todas as decisões estão em [research.md](./research.md).

## Constitution Check

*GATE: passou antes da pesquisa e de novo depois do desenho.* Constituição JuntaAí v1.2.0.

| Princípio | Situação |
| --- | --- |
| I. Host local autoritativo | ✅ Embaralhar, distribuir e cada compra acontecem no host com `ctx.random`; toda jogada passa por `rules.applyMove`; passes e pulos são calculados no host; o cliente só mostra a jogada otimista e a desfaz se o host recusar. Mãos e monte nunca saem do host (research, Decisão 8). |
| II. Mobile-first, 320 px, toque ≥ 44 px | ✅ Peças da mão ≥ 44 × 76 px e botões (Comprar, Encostar, Próxima rodada) ≥ 44 px; a linha da mesa não é tocável e encolhe em serpentina sem rolagem horizontal; mão de 21 rola só na própria área; paisagem baixa em duas colunas (research, Decisão 10). Reconexão de 5 min herdada da base, agora com "pulado". |
| III. Jogos como plugins | ✅ Regras e cliente próprios (`domino.js`, `public/games/domino/`). A extensão da base é genérica, opcional e retrocompatível; nenhuma linha de `velha.js`, `bingo.js` ou `hub.js` muda; os testes atuais da base e dos jogos passam sem alteração (SC-010). |
| IV. Sem dependências de runtime | ✅ Nada no `package.json`; tudo é código do projeto. |
| V. Conteúdo neutro e livre | ✅ Nome genérico "Dominó"; peças, ícone SVG e textos próprios; regras escritas com palavras do projeto. |
| VI. Testes automatizados | ✅ Regras, contagem, informação oculta, simulação, extensão da base e catálogo cobertos por `node --test` antes da entrega (SC-002 a SC-005, SC-009, SC-010). |
| Identidade (chaves/IDs) | ✅ Nenhum identificador de rede ou armazenamento muda; versão MINOR. |

Sem violações; "Complexity Tracking" vazio.

*Reavaliação pós-design*: PASS. O design ([data-model.md](./data-model.md), [contracts/](./contracts/))
mantém o host como única fonte de verdade (o `random` só chega às regras em `init` e `resume`, pela
base), não acrescenta dependências e só **acrescenta** campos opcionais ao contrato de regras e à
visão; os dois contratos da 003 recebem o texto da extensão na implementação.

## Project Structure

### Documentation (this feature)

```text
specs/017-domino/
├── spec.md
├── plan.md                    # este arquivo
├── research.md                # Fase 0
├── data-model.md              # Fase 1
├── quickstart.md              # Fase 1
├── contracts/
│   ├── match-multiseat.md     # extensão genérica da base (regras, ações, visão, eventos, match-ui)
│   ├── domino-rules.md        # módulo de regras do Dominó: jogadas, fim de rodada, recusas, meta
│   └── domino-board-ui.md     # cliente: estrutura, toque, tamanhos, acessibilidade, tema, movimento
├── checklists/requirements.md
└── tasks.md                   # /speckit-tasks (próximo passo)
```

### Source Code (repository root)

```text
public/core/match/
├── turn-game.js             # validateRules (minSeats, teamSeats, seatLabels função, teamLabels,
│                            #   modes, rematchSeats, absence/setAway, interval/resume);
│                            #   normalizeOutcome com winners; createTable com tamanho e teams;
│                            #   createMatch passa setup {seats, teams} a init; startRound com
│                            #   players/teams e grupos; setMode filtra modos; rematch 'keep';
│                            #   ações redrawTeams (host) e ready (jogador); expired/out + setAway
│                            #   + fim por abandono; intervalo com timer cancelável; activeTable e
│                            #   holdsPlayer ignoram `out`; visão com modes, seatRange, cpu, teams,
│                            #   teamLabels, away/out por assento e pause; evento resumed
├── tables.js                # groupSizes(N, min, max) e drawGroups(ids, benched, random, {min, max});
│                            #   NEED_TWO_NO_CPU; drawPairs inalterado
├── scoreboard.js            # recordResult usa outcome.winners (V para todos os vencedores)
└── cpu.js                   # inalterado

public/core/games/
├── domino.js                # NOVO — regras, setAway, interval/resume, howTo, tileValue, tileLabel,
│                            #   describe, meta (opção `alvo`), create (contracts/domino-rules.md)
└── index.js                 # registra `domino` (depois do Sudoku, antes do Ludo, se presentes)

public/games/domino/         # NOVO — cliente (contracts/domino-board-ui.md)
├── client.js                # mount → createMatchUI com textos do Dominó; createBoard: status,
│                            #   chips, linha, pontas, mão, Comprar, escolha de ponta, revelação,
│                            #   aria-live; jogada otimista; movimentos (008 ou locais)
├── layout.js                # lineLayout() puro, sem importações (testado em Node)
├── style.css                # só tokens do tema; 320 px; paisagem baixa em 2 colunas;
│                            #   animações sob prefers-reduced-motion: no-preference
└── icon.svg                 # arte própria do cartão (duas peças cruzadas)

public/js/match-ui.js        # modos filtrados por view.modes e rótulos por texts.modes; seletor
                             #   "Uma mesa" de 2 a seatRange.max com duplas (Sortear / Eu escolho);
                             #   chips agrupados por dupla e marca "pulado"; outcomeText com winners;
                             #   turnText sem rótulo vazio; texts.rematch/resign/resignConfirm/ready/
                             #   win; botão "Próxima rodada (N s)" com table.pause; "Sortear duplas
                             #   de novo" no host; convite/demonstração do computador só com view.cpu;
                             #   dica de 2 jogadores sem computador; opts.ready() para o tabuleiro
public/css/app.css           # estilos genéricos do match-ui: lista de seleção de jogadores (≥ 44 px),
                             #   chips de dupla, marca "pulado", botão do intervalo (só tokens)

tests/
├── domino.test.js           # NOVO — regras, contagem, recusas, abertura, compra/passe, trancado,
│                            #   quem começa, metas, setAway, imutabilidade, legalMoves × applyMove,
│                            #   howTo, tileLabel, describe
├── domino-hidden.test.js    # NOVO — visões de assento, parceiro, espectador, host e "Jogar
│                            #   também" + eventos, em todas as fases (SC-004)
├── domino-sim.test.js       # NOVO — 300 partidas com semente fixa; conservação; término (SC-005)
├── domino-match.test.js     # NOVO — com a base: modos, grupos, duplas, intervalo, pulado,
│                            #   abandono, jogar de novo, redrawTeams, placar, carga (SC-008/009)
├── domino-layout.test.js    # NOVO — lineLayout em 288/328/700 px, 1 a 28 peças
├── match-multiseat.test.js  # NOVO — extensão genérica com jogo fictício de 2 a 4 assentos
├── match-fixtures.js        # jogo fictício "Roda" (2–4 assentos, duplas, skip, intervalo)
├── match-ui.test.js         # casos novos: winners/duplas, rótulo vazio; Velha inalterado
├── catalog-meta.test.js     # caso novo: ficha do Dominó; vizinhos sem cor repetida
└── e2e/layout.mjs           # cenários do Dominó nos 9 tamanhos (mão de 7 e 21, linha de 28)

specs/003-jogos-classicos/contracts/turn-rules.md      # campos opcionais da extensão
specs/003-jogos-classicos/contracts/match-protocol.md  # ações players/teams/redrawTeams/ready,
                                                       #   visão nova, evento resumed, exemplo de move
README.md                    # lista de jogos
PENDENCIAS.md                # P9: etapa do Dominó entregue (no commit da implementação)
package.json, package-lock.json, android/app/build.gradle, public/core/api.js
                             # versão 3.x.0 e versionCode seguinte, no release
```

Nada muda em `public/core/hub.js`, `public/core/match/cpu.js`, `public/core/games/velha.js`,
`public/core/games/bingo.js`, `public/games/velha/`, `public/games/bingo/`, `server/` e
`android/app/src/main/java/` (o host Node e o app servem `public/` como está; o catálogo vem de
`index.js`).

**Structure Decision**: mesmo layout dos jogos anteriores (princípio III): regras num único módulo
do núcleo, testável em Node sem DOM; o cliente só desenha a mesa dentro do `match-ui`; a folha do
jogo só é carregada com o jogo ativo (`public/js/games.js`). A extensão multiassento fica na base
(`public/core/match/`) porque é de mesas, não do Dominó, e o Ludo a reaproveita; os estilos novos
do `match-ui` ficam em `app.css`, junto dos atuais (`.match-seats`, `.match-pair-fields`). O cálculo
da serpentina fica em `layout.js` sem importações para ser testado em Node (o `client.js` importa
`/js/ui.js` por caminho absoluto, que o Node não resolve).

## Fases de implementação (para `/speckit-tasks`)

1. **Fundação — extensão da base (testes primeiro)**: jogo fictício "Roda" em `match-fixtures.js`;
   `match-multiseat.test.js`; `groupSizes`/`drawGroups`/`NEED_TWO_NO_CPU` em `tables.js`;
   `winners` em `turn-game.js` e `scoreboard.js`; tamanhos de mesa, duplas, modos, `players`/
   `teams`, `rematchSeats`, `redrawTeams`, `absence: 'skip'` com `expired`/`out`/abandono,
   `interval`/`resume`/`ready`, campos novos da visão e evento `resumed`. Rodar todos os testes atuais
   da base e do Jogo da Velha sem alteração (SC-010) antes de seguir.
2. **US1 Partida de 2 ou 3 com compra (P1)**: `domino.test.js` (peças, distribuição, abertura,
   encaixe, recusas, compra, passe, batida, trancado, quem começa, "6 rodadas"); `domino.js`
   (regras, `viewFor`, `setAway`, `interval`/`resume`, `howTo`, textos); registro em `index.js`;
   `domino-hidden.test.js`; cliente (`client.js`, `layout.js` + `domino-layout.test.js`,
   `style.css`); `match-ui.js` (textos, "Uma mesa" de 2 a 4, botão do intervalo, `cpu: false`,
   `outcomeText`/`turnText`) com `match-ui.test.js`.
3. **US2 "100 pontos" (P1)**: casos de contagem e de meta ≥ 100 em `domino.test.js`; revelação com
   peças contadas, pontos ganhos e acumulado no cliente; `domino-sim.test.js` nos dois modos.
4. **US3 Duplas com 4 (P2)**: casos de dupla (alternância, passe sem monte, batida e trancado por
   dupla, quem começa no trancado de dupla); seletor de duplas no `match-ui` ("Sortear" / "Eu
   escolho"), chips por dupla, "Sortear duplas de novo"; placar da sessão para os dois da dupla.
5. **US4 Mesas simultâneas e espectadores (P2)**: `domino-match.test.js` (5 a 10 jogadores, painel
   do host público, espectador trocando de mesa, rodada de mesas até todas terminarem, carga de 8).
6. **US5 Ficha e "Como jogar" (P3)**: `icon.svg`, `meta` (faixa, descrição curta, cor conforme
   research, Decisão 13), caso em `catalog-meta.test.js`; conferir `howTo` com o modo na tela.
7. **Tema e movimento**: com a 007 na `main`, trocar para os papéis de cor e rodar o teste de cores
   fixas; com a 008, usar os movimentos nomeados e "Reduzir animações"; senão, conferir as
   animações locais com `prefers-reduced-motion`.
8. **Polimento e entrega**: cenários em `layout.mjs` e capturas; emulador; revisão independente;
   contratos da 003, README, PENDENCIAS (P9); versão 3.x.0; teste do dono em 2 aparelhos reais
   (SC-011) antes de marcar como concluído.

## Complexity Tracking

Sem violações da constituição.
