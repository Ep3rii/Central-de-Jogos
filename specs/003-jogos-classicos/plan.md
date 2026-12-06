# Implementation Plan: Catálogo de jogos clássicos — etapa 1

**Branch**: `003-jogos-classicos` | **Date**: 2026-12-06 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/003-jogos-classicos/spec.md`

**Escopo deste plano** (Clarifications, 2026-12-05): **etapa 1** — base de partidas (mesas, três
modos de formar partidas, espectadores, placar, reconexão, revanche), **Jogo da Velha** e
**computador** em três níveis, incluindo a demonstração computador × computador. Os demais jogos
terão cada um seu próprio ciclo de plano e tarefas, reaproveitando esta base.

## Summary

Criar no núcleo compartilhado uma **base de partidas por turnos** (`public/core/match/`) que recebe
um módulo de regras (estado, jogadas legais, resultado, visão por assento, IA) e produz um plugin
comum da central — sem mudar o Bingo e com quatro extensões **opcionais** e retrocompatíveis no
contrato de plugins: aviso de conexão de jogador (`onPlayerStatus`), retenção de quem está sentado
numa partida (`holdsPlayer`), relógio injetável (`ctx.now`) e placar preservado na sala
(`ctx.session`). Sobre ela, o **Jogo da Velha** com computador
(minimax) e, no cliente, uma **interface comum de mesas** (`public/js/match-ui.js`) usada por todos
os futuros jogos de turnos, na identidade JuntaAí (seletor e confirmações próprios).

## Technical Context

**Language/Version**: JavaScript ES2020 (ES modules, sem build) no núcleo e nas telas; Java 17 no
plugin Android (sem mudanças previstas nesta etapa); Node.js ≥ 20 para testes e host desktop
(constituição, princípio IV); ≥ 24 só para gerar o APK (Capacitor CLI).

**Primary Dependencies**: nenhuma nova. Núcleo e telas sem bibliotecas; Capacitor 9 só no build.

**Storage**: memória do host (sala); `localStorage` no cliente (`juntaai.*`). Placar só da sessão.

**Testing**: `node --test` — regras do Jogo da Velha, base de partidas (modos, fila, revanche,
prazo de reconexão com relógio simulado, espectadores, informação oculta, placar), séries
automáticas do computador; E2E no emulador (host no app, jogadores no app e no navegador).

**Target Platform**: app Android 8+ (host e jogador) e navegadores móveis (jogador); host desktop
Node opcional.

**Project Type**: mobile app (Capacitor) + núcleo web compartilhado.

**Performance Goals**: jogada visível em < 1 s (SC-001); 8 jogadores em 4 mesas simultâneas sem
atraso perceptível (SC-008); computador responde em ≤ 2 s (FR-010c).

**Constraints**: offline/LAN; host autoritativo; ≥ 320 px; toque ≥ 44 px; sem dados secretos na
visão pública (FR-005).

**Scale/Scope**: sala de até dezenas de jogadores; etapa 1 = 1 jogo de turnos + base reutilizável.

Não há itens "NEEDS CLARIFICATION": as decisões técnicas estão em [research.md](./research.md).

## Constitution Check

*Gate antes da Fase 0 e reavaliado após a Fase 1.* Constituição JuntaAí v1.2.0.

| Princípio | Atendimento | Situação |
| --- | --- | --- |
| I. Host local autoritativo | Toda jogada é validada pela base + `rules.applyMove` no host; sorteios (quem começa) e IA rodam no host. | ✅ |
| II. Mobile-first, zero instalação | Tabuleiro 3×3 com casas ≥ 44 px em 320 px; jogadores pelo navegador continuam sem instalar nada; reconexão mantém a partida (FR-009). | ✅ |
| III. Jogos como plugins | A base produz um plugin comum; o Jogo da Velha é só um módulo de regras + cliente; nada muda no Bingo. Extensão do contrato é **opcional** e retrocompatível. | ✅ |
| IV. Sem dependências de runtime | Nenhuma biblioteca nova; minimax próprio. | ✅ |
| V. Conteúdo neutro e livre | Nome genérico "Jogo da Velha", arte própria em SVG. | ✅ |
| VI. Testes automatizados | Testes de regras, da base e séries da IA antes de cada entrega (SC-002, SC-007). | ✅ |

**Resultado**: PASS. A exceção ao toque de 44 px prevista na spec não é necessária nesta etapa
(research, Decisão 8) e será justificada no plano dos jogos 8×8.

*Reavaliação pós-design*: PASS — o design (data-model, contratos) mantém o host como única fonte
de verdade, não adiciona dependências e preserva o contrato de plugins com extensões opcionais.

## Project Structure

### Documentation (this feature)

```text
specs/003-jogos-classicos/
├── spec.md
├── plan.md              # este arquivo (etapa 1)
├── research.md          # Fase 0
├── data-model.md        # Fase 1
├── quickstart.md        # Fase 1
├── contracts/
│   ├── turn-rules.md    # módulo de regras de jogo de turnos
│   └── match-protocol.md# ações, visão e eventos dos jogos de turnos
├── checklists/requirements.md
└── tasks.md             # /speckit-tasks (próximo passo)
```

### Source Code (repository root)

```text
public/core/
├── match/                       # NOVO — base de partidas por turnos
│   ├── turn-game.js             # createTurnBasedGame(rules, meta) → plugin (create(ctx, options))
│   ├── tables.js                # modos (tables/host/queue), rodadas, fila, sorteio, revanche
│   ├── scoreboard.js            # placar da sessão (pvp e vs. computador)
│   └── cpu.js                   # chama rules.ai com atraso natural, valida e aplica a jogada
├── games/
│   ├── index.js                 # registra o Jogo da Velha no catálogo
│   └── velha.js                 # NOVO — regras + IA (minimax) + "Como jogar" do Jogo da Velha
└── hub.js                       # helper único que notifica onPlayerStatus (attach, detach,
                                 #   sweepStale; ignorado após removePlayer); holdsPlayer (não
                                 #   remove jogador sentado); ctx.now; ctx.session (placar)

public/js/
├── match-ui.js                  # NOVO — UI comum de mesas: lista, vez, placar, fila, espectar,
│                                #        revanche, jogar contra o computador, reivindicar vitória,
│                                #        "Como jogar"
├── host.js                      # texto do "Jogar também" genérico (sem "cartela")
└── host-player.js               # "Quando o jogo começar, sua tela de jogo aparece aqui." 

public/games/velha/              # NOVO — cliente do Jogo da Velha
├── client.js                    # desenha o tabuleiro 3×3 dentro do match-ui
├── style.css
└── icon.svg                     # arte própria (cartão da central)

specs/001-central-jogos-bingo/contracts/game-plugin.md   # documenta onPlayerStatus e ctx.now

tests/
├── velha.test.js                # regras do Jogo da Velha
├── match-tables.test.js         # modos, fila, rodadas, revanche (troca de assento), limites de
│                                #   rodada e troca de modo
├── match-spectators.test.js     # espectadores (troca de mesa, volta à lista), entrada/saída no
│                                #   meio da rodada
├── match-cpu.test.js            # mesas cpu e demo (rodadas, revanche, placar vsCpu, demo só no host)
├── match-reconnect.test.js      # prazo de 5 min, reivindicação, relógio simulado; holdsPlayer
│                                #   com hub.sweepStale e REMOVE_AFTER reais; avisos de conexão
├── match-scoreboard.test.js     # regras do placar; sobrevive a endGame + startGame
├── match-load.test.js           # 8 jogadores simulados, 4 mesas, visão em < 1 s (SC-008)
├── match-hidden.test.js         # visão pública sem dados secretos (jogo fictício com segredo)
└── velha-ai.test.js             # séries do computador (níveis ordenados, nunca perde, tempo)
```

**Structure Decision**: projeto único, seguindo o layout atual (núcleo em `public/core/`, telas em
`public/js/` e `public/games/<id>/`). A base de partidas é um subdiretório do núcleo para ser
reutilizada pelos próximos 8 jogos de turnos sem tocar na central.

## Complexity Tracking

Sem violações da constituição a justificar.
