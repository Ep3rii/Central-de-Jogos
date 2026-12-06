# Implementation Plan: Resta Um

**Branch**: `015-resta-um` (trabalho direto na `main`, como nas features anteriores) |
**Date**: 2026-12-06 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/015-resta-um/spec.md`

**Versão alvo**: 3.x.0 (definida no release), com `versionCode` maior que o da versão instalada
antes dela, assinada com a chave fixa e instalando por cima sem desinstalar.

**Depende de**: base de partidas da [spec 003](../003-jogos-classicos/plan.md) (3.1.0, já entregue:
`ctx.session`, `ctx.now`, `onPlayerStatus`, `holdsPlayer`) e metadados opcionais do plugin da
[feature 006](../006-polimento-central/contracts/central-ui.md) (3.2.2, já entregue). **Não espera**
pelas specs [007](../007-tema-claro-escuro/spec.md) (tema claro e escuro) e
[008](../008-animacoes/spec.md) (animações): usa só tokens de cor e, se a 008 já existir, os
movimentos nomeados dela (research, Decisões 10 e 11). A [spec 016](../016-sudoku/spec.md) (Sudoku)
reaproveita a base de quebra-cabeças criada aqui (research, Decisão 1).

## Summary

O Resta Um é o primeiro **quebra-cabeça individual** da central: cada jogador resolve o próprio
tabuleiro em cruz de 33 casas e o host guarda e valida todos os tabuleiros. O plano cria no núcleo
uma **base de quebra-cabeças** (`public/core/match/puzzle-game.js`), irmã da base de turnos da 003,
que transforma um módulo de regras de quebra-cabeça num plugin comum da central com os dois modos
de sala decididos pelo dono:

- **Corrida**: contagem de 3 s, mesmo tabuleiro para todos, relógio medido só pelo host
  (`ctx.now`), tempo-limite (3, 5, 10 min ou sem limite), ranking ao vivo na tela do host, regra de
  classificação do FR-013 com empates divididos, fim por todos concluírem, por tempo ou pelo host, e
  placar de corridas em `ctx.session`.
- **Livre**: cada um no seu ritmo, "Novo desafio" a qualquer hora, painel de progresso sem ranking.

Sobre ela, o módulo de regras do Resta Um (`public/core/games/resta-um.js`: tabuleiro 7×7 com 33
casas válidas, pulo ortogonal, desfazer pela base, "sem movimentos", vitória perfeita automática) e,
no cliente, uma **interface comum de quebra-cabeças** (`public/js/puzzle-ui.js`: contagem, relógio,
ranking, progresso, classificação final, placar, "Como jogar", controles do host) com o tabuleiro
desenhado por `public/games/resta-um/client.js`. Sem adversário computador e sem mesas.

## Technical Context

**Language/Version**: JavaScript ES2020 (ES modules, sem build) no núcleo e nas telas; HTML/CSS e
SVG; Node.js ≥ 20 para testes e host desktop (constituição, princípio IV); ≥ 24 só para gerar o APK.

**Primary Dependencies**: nenhuma nova. Capacitor 9.1 só no build.

**Storage**: memória do host (tabuleiros, corrida, modo livre); placar de corridas em `ctx.session`
(vive enquanto a sala existir). Nenhuma chave nova em `localStorage`.

**Testing**: `node --test` — regras do Resta Um (pulos legais e ilegais, desfazer, sem movimentos,
vitória perfeita por uma sequência fixa de 31 pulos), base de quebra-cabeças com relógio simulado
(`new Hub({ now })`: contagem, tempo-limite, classificação, empates, saídas, reconexão,
`holdsPlayer`, modo livre, troca de modo, placar entre `endGame`/`startGame`; prazos conferidos com
`ctx.now()` em toda ação e visão, e `t.mock.timers` só para o disparo sem ação), visão sem tabuleiros
alheios e carga de 8 jogadores; E2E de layout `tests/e2e/layout.mjs` (320, 360, 412 px, paisagem
baixa, reduzir movimento, contraste); emulador; 2 aparelhos reais (SC-009).

**Target Platform**: app Android 8+ (host e jogador, WebView) e navegadores móveis (jogador); host
desktop Node opcional.

**Project Type**: app móvel híbrido (Capacitor) + núcleo web compartilhado.

**Performance Goals**: jogada aceita visível no tabuleiro do jogador e no ranking do host em < 1 s
com 8 jogadores numa corrida (SC-001); relógio exibido sem mensagens por segundo (o cliente conta
localmente a partir de marcas de tempo do host); animações só em `transform`/`opacity`.

**Constraints**: offline/LAN; host autoritativo; tabuleiro inteiro de 320 px a tablet sem rolagem
horizontal; casas podem ficar abaixo de 44 px a 320 px (exceção justificada abaixo: dois toques e
casa inteira como alvo); controles fora do tabuleiro ≥ 44 px; paisagem baixa com tabuleiro,
contador, Desfazer e Encerrar juntos; sem `:has()` no essencial; sem cores fixas (tokens);
`prefers-reduced-motion` respeitado; contraste de peças e casas vazias ≥ 3:1 com o fundo do
tabuleiro (SC-007).

**Scale/Scope**: 1 jogo novo + base de quebra-cabeças reutilizável (Sudoku depois); sala de até
dezenas de jogadores; corrida testada com 8.

Não há itens "NEEDS CLARIFICATION": as decisões técnicas estão em [research.md](./research.md).

## Constitution Check

*GATE: passou antes da pesquisa e de novo depois do desenho.* Constituição JuntaAí v1.2.0.

| Princípio | Situação |
| --- | --- |
| I. Host local autoritativo | ✅ Todo pulo, desfazer e encerramento é validado por `rules.applyMove` na base, no host; o relógio da corrida é só o do host (`ctx.now`); o cliente só mostra o estado aceito e a seleção local da peça. |
| II. Mobile-first, 320 px, toque ≥ 44 px | ✅ com exceção justificada: a 320 px a grade 7×7 dá casas de ~40 px (e de ~25–30 px na paisagem baixa). Mitigação da spec (FR-025): a casa inteira é o alvo (sem espaços mortos), o pulo sempre exige dois toques (peça e destino marcado) e um toque errado nunca faz jogada; botões fora do tabuleiro ≥ 44 px. Reconexão de 5 min com o mesmo tabuleiro (FR-019). Ver "Complexity Tracking". |
| III. Jogos como plugins | ✅ O Resta Um é só um módulo de regras + cliente; a base de quebra-cabeças fica em `public/core/match/` e produz um plugin comum; nenhuma mudança no Bingo, no Jogo da Velha, na base de turnos ou no `hub.js`; usa só ganchos opcionais já existentes. |
| IV. Sem dependências de runtime | ✅ Nada novo no `package.json`; regras, ranking e relógio próprios; animações em CSS. |
| V. Conteúdo neutro e livre | ✅ Nome genérico "Resta Um", ícone SVG próprio, "Como jogar" e frases de avaliação escritos pelo projeto; jogo tradicional de domínio público. |
| VI. Testes automatizados | ✅ Regras, classificação, relógio, reconexão, placar e visão cobertos por `node --test` antes da entrega (SC-002, SC-003, SC-006, SC-008). |
| Identidade (chaves/IDs) | ✅ Nenhum identificador de rede ou armazenamento muda; id do jogo `resta-um`; assinatura fixa. |

**Reavaliação pós-design**: PASS. O data-model e os contratos mantêm o host como única fonte de
verdade, não acrescentam ganchos ao contrato de plugins e não vazam o tabuleiro de um jogador para
outro (visão por destinatário).

## Project Structure

### Documentation (this feature)

```text
specs/015-resta-um/
├── spec.md
├── plan.md                    # este arquivo
├── research.md                # Fase 0
├── data-model.md              # Fase 1
├── quickstart.md              # Fase 1
├── contracts/
│   ├── puzzle-rules.md        # módulo de regras de quebra-cabeça + regras do Resta Um
│   ├── puzzle-protocol.md     # ações, visão e eventos da base de quebra-cabeças
│   └── resta-um-ui.md         # contrato de interface do Resta Um (tabuleiro, telas, layout)
├── checklists/requirements.md
└── tasks.md                   # /speckit-tasks (próximo passo)
```

### Source Code (repository root)

```text
public/core/
├── match/
│   ├── puzzle-game.js         # NOVO — createPuzzleGame(rules, meta) → plugin: modos corrida/livre,
│   │                          #   tabuleiro por jogador, desfazer, contagem, tempo-limite, relógio
│   │                          #   do host, participantes, espectadores, holdsPlayer/onPlayerStatus,
│   │                          #   visão por destinatário, eventos
│   └── race.js                # NOVO — funções puras: rankRace (FR-013, empates divididos) e
│                              #   placar de corridas em ctx.session (registrar, visão)
├── games/
│   ├── index.js               # registra o Resta Um no catálogo
│   └── resta-um.js            # NOVO — regras (7×7, 33 casas, pulo, sem movimentos, perfeito),
│                              #   howTo, avaliação do resultado, meta (playersLabel,
│                              #   shortDescription, color, options: modo e tempo-limite)
└── (turn-game.js, tables.js, scoreboard.js, cpu.js, hub.js, api.js: sem mudança de lógica;
    api.js só recebe a versão nova)

public/js/
└── puzzle-ui.js               # NOVO — UI comum de quebra-cabeças: contagem 3-2-1, relógio local
                               #   ancorado no host, tempo que falta, ranking ao vivo (host e
                               #   espectador), progresso do modo livre, classificação final,
                               #   placar de corridas, "Como jogar", controles do host (modo,
                               #   tempo-limite, Nova corrida, Encerrar corrida) com confirmDialog
                               #   e pickerField; mascote (mascot(cls, pose)) e haptic

public/games/resta-um/         # NOVO — cliente do Resta Um
├── client.js                  # tabuleiro 7×7 dentro do puzzle-ui: seleção local, destinos
│                              #   marcados, Desfazer, Encerrar, "Sem movimentos", resultado
├── style.css                  # só tokens de cor; paisagem baixa; animações sob
│                              #   prefers-reduced-motion: no-preference (ou movimentos da 008)
└── icon.svg                   # arte própria (cartão da central)

public/css/app.css             # estilos comuns do puzzle-ui (.puzzle-*): ranking, relógio,
                               #   contagem, progresso — só tokens existentes (--card, --line,
                               #   --text, --muted, --accent, --highlight, --ok, --danger, --tint-*)

specs/001-central-jogos-bingo/contracts/game-plugin.md   # referência à base de quebra-cabeças
                                                         #   (sem ganchos novos)

android/app/build.gradle, package.json, package-lock.json, public/core/api.js   # versão 3.x.0
README.md, PENDENCIAS.md                                 # no commit da implementação

tests/
├── resta-um.test.js           # NOVO — regras: tabuleiro inicial, pulos legais/ilegais (diagonal,
│                              #   sobre vazia, destino ocupado, fora da cruz, depois de encerrar),
│                              #   imutabilidade, legalMoves × applyMove, sem movimentos, 1 peça
│                              #   fora do centro, perfeito pela sequência fixa, howTo, avaliação
├── resta-um-fixtures.js       # NOVO — sequência fixa de 31 pulos até a vitória perfeita (não é teste)
├── puzzle-race.test.js        # NOVO — contagem, início simultâneo, tempo do host, fim por todos /
│                              #   tempo / host, classificação FR-013 e empates, saída, chegada no
│                              #   meio (espectador), host jogando também, endGame sem resultado
├── puzzle-free.test.js        # NOVO — livre: começa na hora, Novo desafio, progresso sem ranking,
│                              #   troca de modo com descarte, livre não mexe no placar
├── puzzle-reconnect.test.js   # NOVO — relógio simulado: mesmo tabuleiro em até 5 min, tempo sem
│                              #   pausa, "sem conexão", "não concluiu", holdsPlayer com sweepStale
├── puzzle-scoreboard.test.js  # NOVO — placar de corridas; sobrevive a endGame + startGame
├── puzzle-load.test.js        # NOVO — 8 jogadores, visão em < 1 s (SC-001)
├── catalog-meta.test.js       # sem mudança (já percorre o catálogo; cobre o meta novo e a cor do
│                              #   vizinho)
└── e2e/layout.mjs             # checagens do Resta Um: 320/360/412 px, paisagem baixa, alvos ≥ 44 px
                               #   fora do tabuleiro, sem estouro, reduzir movimento, contraste
```

`server/` e `android/app/src/main/java/com/juntaai/app/LocalServerPlugin.java` não mudam: o
catálogo é o mesmo núcleo nos dois hosts e o protocolo HTTP/SSE não ganha nada novo.

**Structure Decision**: projeto único no layout atual (núcleo em `public/core/`, telas em
`public/js/` e `public/games/<id>/`). A base de quebra-cabeças é um arquivo novo ao lado da base de
turnos em `public/core/match/`, para o Sudoku (016) reaproveitar sem tocar na central nem no Resta
Um; a classificação e o placar de corridas ficam num módulo puro (`race.js`) para testes simples.

## Fases de implementação (para `/speckit-tasks`)

1. **Fundação**: `race.js` (classificação e placar puros) com testes; contrato da base
   (`createPuzzleGame`) com um quebra-cabeça fictício de teste; registro do jogo no catálogo com
   `meta` e ícone.
2. **US1 Resolver o tabuleiro (P1)**: regras do Resta Um + testes (sequência fixa de 31 pulos);
   modo livre mínimo para jogar sozinho; cliente com seleção, destinos marcados, Desfazer, Encerrar
   com confirmação, "Sem movimentos", resultado com avaliação; vibração no pulo aceito.
3. **US2 Corrida (P1)**: contagem, relógio do host, tempo-limite, fim por todos/tempo/host,
   classificação ao vivo e final, chegada no meio como espectador, saída, host jogando também;
   ranking na tela do host; mascote comemorando para o 1º.
4. **US3 Livre (P2)**: Novo desafio, painel de progresso sem ranking, "perfeito ×N", troca de modo
   com confirmação e descarte.
5. **US4 Placar e "Como jogar" (P3)**: placar de corridas em `ctx.session`, visão do placar,
   "Como jogar" no host e no jogador.
6. **Reconexão e retenção**: `onPlayerStatus`/`holdsPlayer` (corrida e livre), testes com relógio
   simulado.
7. **Polimento**: tokens de cor (e da 007, se existir), animações (008, se existir; senão CSS sob
   `prefers-reduced-motion: no-preference`), paisagem baixa, E2E de layout e capturas, teste de
   carga, revisão independente, versão 3.x.0, README e PENDENCIAS, emulador e 2 aparelhos reais
   (SC-009).

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
| --- | --- | --- |
| Casas do tabuleiro abaixo de 44 px a 320 px e na paisagem baixa (princípio II) | A cruz 7×7 precisa caber inteira e sem rolagem horizontal (FR-025); 7 × 44 px = 308 px não cabe com as margens da tela do jogador a 320 px. Na paisagem baixa (ex.: 568×320), a altura útil limita o tabuleiro e as casas ficam com cerca de 25–30 px (FR-026). | Rolagem ou zoom esconderiam parte do tabuleiro e quebram FR-025; um tabuleiro menor mudaria o jogo (FR-001). Mitigação: casa inteira como alvo, sem espaços mortos, dois toques (peça e destino marcado) e nenhum toque único faz jogada; acima de ~360 px as casas já passam de 44 px. |
| Base nova `puzzle-game.js` ao lado da base de turnos | Quebra-cabeças não têm vez, mesas nem assentos; o Sudoku (016) usa o mesmo jeito de jogar na sala. | Encaixar na base de turnos exigiria mesas de 1 assento e regras de vez falsas; escrever tudo dentro de `resta-um.js` faria o Sudoku duplicar corrida, livre, relógio e placar. |
