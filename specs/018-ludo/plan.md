# Implementation Plan: Ludo

**Branch**: `018-ludo` (trabalho direto na `main`, como nas features anteriores) |
**Date**: 2026-12-06 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/018-ludo/spec.md`

## Summary

Jogo de corrida com dado para 2 a 4 pessoas por mesa (etapa do Ludo da
[spec 003](../003-jogos-classicos/spec.md), pendência P9), sobre a base de partidas da 3.1.0:

- **Regras** em `public/core/games/ludo.js`, no contrato de
  [turn-rules](../003-jogos-classicos/contracts/turn-rules.md) com duas extensões opcionais: o dado é
  uma jogada `{type: 'roll'}` sorteada **dentro de `applyMove` com o `random` do host** (o aparelho do
  jogador só pede o lançamento), e a escolha da peça é a jogada `{type: 'piece', piece}`. Trilho comum
  de 52 casas, reta final de 5, centro a 56 passos da saída, saída só com 6, novo lançamento com 6,
  terceiro 6 perde a vez, captura fora das casas seguras (4 saídas + 4 estrelas), número exato para o
  centro, passe e jogada únicos automáticos, barreiras opcionais (opção de jogo, desligada por
  padrão), sorteio de quem começa pelo maior dado com desempate só entre os empatados.
- **Base de partidas, ajuste genérico** (FR-028), todo opcional e sem efeito no Jogo da Velha: mesas
  de **2 a 4 lugares** (`minSeats`), rótulos por tamanho de mesa (`seatLabels(n, teams)`), `random` e
  `setup` (número de lugares e quem começa) passados às regras, revanche que **mantém os lugares** e
  passa o início ao próximo em sentido horário, modos permitidos por jogo (`modes`), mesas
  simultâneas equilibradas de 2 a 4 (`drawGroups`), situação de cada lugar (`setAway`: ativo,
  pulado, saiu) com **pular** em vez de reivindicar depois de 5 min, lugares do computador numa mesa
  com pessoas ("uma mesa" completada, sozinho contra 1 a 3, demonstração de 2 a 4) e **passar o lugar
  ao computador** no meio da partida, com o placar do FR-027. O Dominó (feature 017) é o dono da
  extensão de mesas de 2 a 4 e vem antes; o Ludo reaproveita o que ela entregou e só acrescenta o
  que falta (computador misto, 3º argumento de `setAway`, `absenceEnd: 'claim'`, `starterOf`).
- **Computador** em `public/core/games/ludo-ai.js`: fácil ao acaso entre as jogadas distintas; médio
  guloso por prioridades (captura > centro > sair da base > casa segura > peça mais adiantada);
  difícil por avaliação com pesos e **risco de captura** calculado pelas combinações do dado de cada
  adversário que joga antes da próxima vez.
  Ordenação medida em séries de 400 partidas de 2 lugares com semente fixa (FR-031: 65% / 55% / 55%).
- **Cliente** em `public/games/ludo/` dentro de `public/js/match-ui.js` (generalizado para 2 a 4
  lugares): tabuleiro em cruz numa grade 15×15 que cabe inteira em 320 px e em paisagem baixa, girado
  para a cor do jogador ficar embaixo à esquerda; peças com número e marca de forma além da cor;
  "Jogar o dado" e "Peça N: andar X" como botões ≥ 44 px fora do tabuleiro; só cores do tema
  (`--side-1…4`, `--board*`, `--highlight-text`; sem `color-mix()`); casas de saída com seta e marca
  de forma; movimentos `rolarDado`, `deslocar` e `capturar` da feature 008 quando
  existir, nada com movimento reduzido.
- **Ficha do catálogo**: "Ludo", faixa "De 2 a 4 por mesa, com o computador completando lugares",
  descrição curta própria, ícone SVG próprio; cor de bloco **amarelo-sol** (`sun`), pela tabela de cores do
  catálogo em `specs/ROADMAP-007-019.md` (vizinhos Dominó `cream` e Xadrez `orange`; research,
  Decisão 18).
- **Versão**: **3.x.0 (definida no release)**, MINOR, sem mudar identificadores de rede nem de
  armazenamento.

**Depende de**: 003 (base de partidas, `match-ui`, computador, placar), 004 (paleta), 006 (metadados
do catálogo, `mascot(cls, pose)`, `haptic()`). **Coordena com** 007 (tokens `--side-*` e `--board*`;
sem ela, esta feature cria esses tokens só no bloco escuro com os mesmos nomes e valores),
008 (movimentos nomeados; sem ela, animações CSS curtas dentro de
`prefers-reduced-motion: no-preference`) Depende também da **017** (dona da extensão de mesas de 2 a 4,
[match-multiseat](../017-domino/contracts/match-multiseat.md)): a 017 é entregue antes e o Ludo só
acrescenta ([contracts/match-seats.md](./contracts/match-seats.md)). 007 e 008 não bloqueiam.

## Technical Context

**Language/Version**: JavaScript ES2020 (módulos ES, sem build) no núcleo e no cliente; HTML/CSS e
SVG; Node.js ≥ 20 para testes e host desktop (≥ 24 só para gerar o APK). Nada muda no Java do
plugin Android nem no `server/`.

**Primary Dependencies**: nenhuma nova. Regras, geometria do tabuleiro, IA e desenho são código do
projeto. Capacitor 9 só no build.

**Storage**: memória do host enquanto a sala existe (mesas, partidas e placar em `ctx.session`, como
no Jogo da Velha). Nenhuma chave nova em `localStorage`; a `juntaai.lastGame` (006) passa a poder
guardar `ludo`.

**Testing**: `node --test`:

- `tests/ludo.test.js` — regras com dado programado (saída com 6, novo lançamento, terceiro 6,
  captura simples e múltipla, casas seguras, reta final exata, passe e jogada automáticos,
  barreiras ligadas/desligadas, sorteio de quem começa e desempate, fim com a quarta peça, lugar
  pulado/saiu/voltou, ações ilegais);
- `tests/ludo-geometry.test.js` — 52 casas únicas e vizinhas, retas finais, casas seguras, giro;
- `tests/ludo-ai.test.js` — legalidade, preferências do FR-032, ordenação do FR-031 (400 partidas
  por par, semente fixa), tempo de `ai.choose`, séries só de computadores (SC-009);
- `tests/ludo-match.test.js` — integração com a base: "uma mesa" de 2 a 4, completar com o
  computador, sozinho contra 1 a 3, mesas simultâneas (5 → 3+2, 7 → 4+3, 9 → 3+3+3), revanche que
  mantém cores e roda quem começa, reconexão de 5 min → pulado, saída → peças fora, passar o lugar
  ao computador, reivindicar com um só lugar ativo, placar do FR-027, dado só do host (SC-004),
  visão igual para todos, carga com 8 jogadores (SC-008);
- `tests/match-seats.test.js` — a extensão genérica da base com um jogo fictício de 3 lugares, e a
  garantia de que o Jogo da Velha não muda (SC-010; os testes atuais `match-*.test.js`,
  `velha*.test.js` continuam passando sem alteração);
- `tests/catalog-meta.test.js` (já cobre todo jogo registrado, inclusive a cor dos vizinhos);
- E2E de layout `tests/e2e/layout.mjs` (Playwright, fora do `npm test`) com a suíte `ludo`;
  emulador; 2 aparelhos reais (SC-011).

**Target Platform**: app Android 8+ (host e jogador, WebView) e navegadores móveis (jogador); host
desktop Node opcional.

**Project Type**: app móvel híbrido + web com núcleo compartilhado.

**Performance Goals**: dado e jogada visíveis em < 1 s em todos os aparelhos (SC-001); 8 jogadores
em 2 mesas de 4 sem atraso (SC-008); computador ≤ 2 s por ação no aparelho host de referência,
contando o atraso natural de até 900 ms do `cpu.js` (meta de projeto: `ai.choose` ≤ 20 ms; medido
≤ 50 ms no teste); animações do jogo ≤ 600 ms e nunca atrasam a próxima ação.

**Constraints**: host autoritativo (dado nunca no cliente); 320 px e paisagem baixa (740×360) sem
rolagem horizontal; controles de jogada ≥ 44 px (casas do tabuleiro menores, exceção justificada na
Complexity Tracking); só cores do tema; `prefers-reduced-motion` (e `data-motion="reduce"` da 008)
respeitados; nenhum ajuste na base pode mudar o comportamento do Jogo da Velha (SC-010).

**Scale/Scope**: 1 jogo novo (16 peças, 72 casas de caminho + 4 bases + centro), ajuste genérico de
uma base usada por todos os jogos de turnos, 3 níveis do computador, mesas de 2 a 4 lugares, até
dezenas de jogadores na sala.

**Computer opponent**: sim (US3). Algoritmos em [research.md](./research.md) (Decisões 9 e 10) e
contrato em [contracts/ludo-rules.md](./contracts/ludo-rules.md) › Computador. Medição dos níveis:
séries de 400 partidas de 2 lugares por par de níveis, semente fixa, metade das partidas com cada
nível no lugar 0, barreiras desligadas (padrão); aprovação se difícil × fácil ≥ 65% de vitórias do
difícil, difícil × médio ≥ 55% e médio × fácil ≥ 55% (FR-031; o Ludo não tem empate). O teste
registra as taxas obtidas na saída para acompanhar a margem.

Não há itens "NEEDS CLARIFICATION": as decisões técnicas estão em [research.md](./research.md).

## Constitution Check

*GATE: passou antes da pesquisa e de novo depois do desenho.* Constituição JuntaAí v1.2.0.

| Princípio | Situação |
| --- | --- |
| I. Host local autoritativo | ✅ O dado é sorteado em `applyMove` com o `random` do host (`ctx.random`); a ação do jogador é só `{type: 'roll'}` e qualquer número enviado por ele é ignorado (SC-004). Toda jogada é validada pela base + regras; computador, sorteio de cores e de mesas rodam no host. |
| II. Mobile-first, 320 px, toque ≥ 44 px, reconexão | ✅ com exceção justificada: as casas do tabuleiro ficam com ~19 px em 320 px, mas **nenhuma jogada exige tocar numa casa** — "Jogar o dado" e "Peça N: andar X" são botões ≥ 44 px fora do tabuleiro; tocar na peça é só atalho (ver Complexity Tracking). Reconexão: retrato completo a cada visão, prazo de 5 min e "pulado" (FR-026). |
| III. Jogos como plugins | ✅ Regras + cliente próprios; ajustes na base são **opcionais e genéricos** (campos novos no módulo de regras, ações novas no protocolo de partidas) e não mudam Bingo nem Jogo da Velha (FR-028, SC-010, `match-seats.test.js`). A central (`hub.js`) não muda. |
| IV. Sem dependências de runtime | ✅ Nada novo no `package.json`; IA, geometria e desenho próprios. |
| V. Conteúdo neutro e livre | ✅ Nome genérico "Ludo", ícone e tabuleiro desenhados no projeto (CSS/SVG), textos de "Como jogar" escritos pelo projeto. |
| VI. Testes automatizados | ✅ Regras, geometria, IA, integração com a base e a extensão genérica cobertas por `node --test` com dado programado e semente fixa. |
| Identidade (chaves/IDs) | ✅ Nenhuma chave nova; NSD, `/api/room` e `applicationId` inalterados; versão MINOR assinada com a chave fixa. |

**Resultado**: PASS, com a exceção de toque registrada na Complexity Tracking (prevista na spec 003,
Edge Cases, e na spec 018, Edge Cases e FR-035).

*Reavaliação pós-design*: PASS — data-model e contratos mantêm o host como única fonte do dado e do
estado, a visão é a mesma para todos (sem informação oculta), a base continua retrocompatível
(todo campo novo tem padrão igual ao comportamento atual) e não há dependência nova.

## Project Structure

### Documentation (this feature)

```text
specs/018-ludo/
├── spec.md
├── plan.md                    # este arquivo
├── research.md                # Fase 0: decisões
├── data-model.md              # Fase 1: estado do Ludo, lugares, mesas de 2 a 4, placar
├── quickstart.md              # Fase 1: validação automática e manual
├── contracts/
│   ├── ludo-rules.md          # módulo de regras: jogadas, validação, geometria, computador
│   ├── match-seats.md         # extensão genérica da base: mesas de 2 a 4, lugares, computador misto
│   └── ludo-ui.md             # tela do tabuleiro, controles, acessibilidade, tema e movimento
├── checklists/requirements.md
└── tasks.md                   # /speckit-tasks (próximo passo)
```

### Source Code (repository root)

```text
public/core/
├── games/
│   ├── ludo.js                # NOVO — regras (estado, dado, jogadas, barreiras, setAway,
│   │                          #   viewFor, howTo), meta e create = createTurnBasedGame(rules, meta)
│   ├── ludo-ai.js             # NOVO — computador: jogadas distintas, avaliação, risco, 3 níveis
│   └── index.js               # registra o Ludo (depois do Dominó, se já existir; antes do Xadrez)
└── match/                     # ajuste genérico (contracts/match-seats.md); tudo opcional
    ├── turn-game.js           # validateRules (minSeats, seatLabels(n, teams), modes, setAway,
    │                          #   rematchSeats: 'keep'/starterOf); createMatch/playMove passam
    │                          #   random e setup; createTable(…, seatCount); startRound {players};
    │                          #   playCpu {levels}; demo de 2 a 4; replaceWithCpu; prazo de 5 min →
    │                          #   pular; saída/desistência sem encerrar a mesa; claimWin com um só
    │                          #   lugar ativo; visão com seatRange, modes, seats[].status/former
    ├── tables.js              # drawGroups (2 a 4, equilibrado); modeChangeError com modes
    └── scoreboard.js          # recordResult: withCpu → vsCpu; former → derrota (FR-027)
                               # cpu.js: sem mudança (já aceita qualquer jogada; o random chega
                               #   pelas regras via playMove)

public/js/
└── match-ui.js                # rótulo "Uma mesa" quando maxSeats > 2; só os modos de view.modes;
                               #   escolha de 2 a 4 participantes com "Computador (nível)" por lugar;
                               #   "Jogar contra o computador" com 1 a 3 adversários; demonstração
                               #   de 2 a 4; "Passar ao computador" no cartão do host; outcomeText e
                               #   turnText para N lugares; situação do lugar (aguardando, pulado,
                               #   saiu, computador no lugar de X)

public/games/ludo/             # NOVO — cliente
├── client.js                  # mount(root, api) → createMatchUI(…, { createBoard, texts })
├── geometry.js                # NOVO, sem DOM e sem imports: trilho 15×15, retas, bases, centro,
│                              #   casas seguras, giro por cor (importado pelos testes em Node)
├── style.css                  # grade, casas, peças, marcas de forma, dado, controles; só tokens
└── icon.svg                   # arte própria (cartão do catálogo)

public/css/app.css             # SÓ se a 007 ainda não existir: tokens --board, --board-cell,
                               #   --board-line, --side-1…4, --side-edge, --highlight-ink,
                               #   --highlight-text, --accent-text (valores escuros do contrato
                               #   da 007), para o jogo nunca ter cor fixa

tests/
├── ludo.test.js               # NOVO
├── ludo-geometry.test.js      # NOVO
├── ludo-ai.test.js            # NOVO
├── ludo-match.test.js         # NOVO
├── match-seats.test.js        # NOVO (jogo fictício de 3 lugares + garantias do Jogo da Velha)
├── match-fixtures.js          # helpers: dado programado (random em fila), mesas de N lugares
└── e2e/layout.mjs             # suíte `ludo`: 320×640, 360×740, 740×360, tablet; temas; reduzido

specs/003-jogos-classicos/contracts/turn-rules.md      # campos opcionais novos do módulo de regras
specs/003-jogos-classicos/contracts/match-protocol.md  # ações e campos de visão novos
package.json, package-lock.json, public/core/api.js, android/app/build.gradle   # 3.x.0 / código +1
README.md, PENDENCIAS.md       # jogo novo; P9 (etapa do Ludo) ao concluir
```

Sem mudanças em `public/core/hub.js`, `server/`, `android/app/src/main/java/` (o `LocalServerPlugin`
serve os arquivos novos de `public/` como qualquer outro), Bingo e Jogo da Velha.

**Structure Decision**: mesma estrutura dos jogos anteriores (regras em `public/core/games/`, cliente
em `public/games/ludo/`, interface comum em `match-ui.js`). A IA fica num arquivo irmão
(`ludo-ai.js`) porque é maior que as regras e é testada à parte; a geometria fica no cliente
(`geometry.js`, sem DOM nem imports) porque só a tela precisa de coordenadas — as regras trabalham
com progresso 0–56 — e os testes em Node a importam diretamente. O ajuste da base fica nos arquivos
atuais de `public/core/match/`, sem arquivo novo, porque cada ponto é uma variação pequena de uma
função existente.

## Fases de implementação (para `/speckit-tasks`)

1. **Fundação — base de partidas com 2 a 4 lugares** (bloqueia US1, US3, US5): sobre a extensão
   da 017 (`minSeats`, `seatLabels(n, teams)`, `setup`, `createTable` com N lugares, `startRound
   {players}`, `drawGroups`, `modes`, já na `main`), acrescentar `random` em `applyMove`, `setup.starter`,
   `rematchSeats: 'keep'` +
   `starterOf`, `setAway` (pular, saiu, voltou), desistência e saída sem encerrar a mesa,
   `claimWin` generalizado; `match-seats.test.js` primeiro (jogo fictício de 3 lugares) e toda a
   suíte atual verde (SC-010).
2. **US1 — regras e partida de 2 a 4 pessoas (P1)**: `geometry.js` + testes; `ludo.js` (estado,
   sorteio de quem começa, dado, jogadas, captura, casas seguras, reta final, passe e jogada
   automáticos, fim) + testes com dado programado; `match-ui.js` para N lugares ("Uma mesa", lista
   de participantes, vez, resultado); cliente (`client.js`, `style.css`) com tabuleiro, dado,
   controles ≥ 44 px, última jogada, giro por cor, acessibilidade; revanche.
3. **US2 — barreiras (P2)**: opção `barreiras` no `meta.options`; formação, bloqueio de passagem e
   de parada, saída bloqueada, desfazer, pulado não forma barreira; "Barreiras ligadas" na tela e no
   "Como jogar"; testes.
4. **US3 — computador (P2)**: `ludo-ai.js` (3 níveis) + testes de legalidade, preferências, tempo e
   séries; na base, lugares do computador em "uma mesa", `playCpu {levels}`, demonstração de 2 a 4,
   `replaceWithCpu`; placar do FR-027 (`withCpu`, `former`); controles no `match-ui.js`.
5. **US4 — catálogo e "Como jogar" (P2)**: `meta` (nome, ícone, `playersLabel`, `shortDescription`,
   `color`), `icon.svg`, registro no `index.js`, `howTo(options)`.
6. **US5 — mesas simultâneas (P3)**: `drawGroups` no modo `tables`, painel do host com cores, vez e
   peças no centro por mesa, troca de mesa dos espectadores, revanche dentro da rodada; carga
   (SC-008).
7. **Polimento**: tokens de tema (com ou sem 007), movimento (com ou sem 008), E2E `ludo`, contratos
   da 003 atualizados, README, revisão independente, versão 3.x.0, emulador, atualização por cima da
   versão instalada e 2 aparelhos reais (SC-011); registro no `PENDENCIAS.md` (P9, etapa do Ludo).

## Complexity Tracking

| Exceção | Por que é necessária | Alternativa mais simples rejeitada porque |
| --- | --- | --- |
| Casas do tabuleiro < 44 px (≈ 19 px em 320 px; ≈ 18 px em 740×360) — princípio II | O tabuleiro do Ludo tem 15 casas de lado e precisa aparecer inteiro (FR-035). | Rolagem ou zoom esconderiam parte do trilho e quebrariam a leitura do jogo; tabuleiro simplificado mudaria o jogo. A jogada **nunca** depende de tocar numa casa: dado e escolha da peça são botões ≥ 44 px fora do tabuleiro (FR-035, SC-007), verificados no E2E. |
| Ajuste da base de partidas (mesas de 2 a 4, situação do lugar, computador misto) — princípio III | Ludo (e Dominó) têm mesas de 2 a 4 e regras de pular jogador que a base de 2 lugares não tinha (FR-026, FR-028). | Implementar mesas próprias dentro do Ludo duplicaria espectadores, revanche, placar e reconexão; o ajuste é genérico, opcional e coberto por `match-seats.test.js` + a suíte atual sem mudança. |
