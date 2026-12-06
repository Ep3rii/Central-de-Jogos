# Implementation Plan: Quiz

**Branch**: `012-quiz` (trabalho direto na `main`, como nas features anteriores) |
**Date**: 2026-12-06 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/012-quiz/spec.md`

**Versão alvo**: 3.x.0 (definida no release; a 3.3.0 e a 3.4.0 estão reservadas para as features 007 e 008; números previstos em `specs/ROADMAP-007-019.md`), MINOR, com
`versionCode` maior que o da versão instalada no momento da entrega (hoje 3.2.2 / 15) e assinatura
com a chave fixa, instalável por cima.

**Depende de** (já entregues, obrigatórias): [spec 003](../003-jogos-classicos/spec.md) (`ctx.now`,
`ctx.session` para o placar da sessão, `onPlayerStatus`, reconexão de 5 min da central),
[spec 005](../005-navegacao-etapas/spec.md) (garantias de layout) e
[spec 006](../006-polimento-central/spec.md) (metadados do catálogo, poses do mascote, vibração).
**Não bloqueia em**: [spec 007](../007-tema-claro-escuro/spec.md) (tema claro/escuro) e
[spec 008](../008-animacoes/spec.md) (animações): se chegarem antes, o Quiz usa os nomes de cor e os
movimentos delas; se não, usa os tokens da 3.2.2 e `prefers-reduced-motion`
([research](./research.md), Decisão 11). Irmã mais próxima: [spec 011](../011-forca/spec.md)
(Forca, também da sala toda), sem dependência entre as duas.

## Summary

Jogo de perguntas e respostas da **sala toda**, como o Bingo, escrito como plugin próprio
(`public/core/games/quiz.js`), **sem** a base de partidas por turnos e **sem mudar** `hub.js`, a base
de partidas, o Bingo, o Jogo da Velha, o host Node ou o servidor Java. O host conduz tudo no próprio
relógio (`ctx.now`/`ctx.setTimeout`): aviso de 3 s, pergunta aberta com tempo, pausa, revelação,
placar e pódio; pontua `500 + 500 × restante ÷ duração` por acerto, medido na chegada ao host com
tolerância de rede de 0,5 s no fim do tempo (research, Decisões 3 e 4); classifica com empates; guarda em
`ctx.session` o placar da sessão e as perguntas já usadas (sem repetir na sala). A resposta certa e
as perguntas da festa nunca saem do host antes da hora, garantido por teste de visões idênticas.

As perguntas vêm de um **banco próprio** (`public/core/quiz/bank.js`, ≥ 300 perguntas em 6
categorias, verificado por teste) e das **perguntas da festa**, guardadas só no aparelho do host
(`localStorage` `juntaai.quizParty`) e enviadas ao núcleo em lotes só ao começar a rodada. As opções
ficam dentro do jogo (fase `setup`). O host que joga é identificado por uma ação de host
(`setHostPlayer`) a partir de um membro opcional novo do `api` do painel (`api.hostPlayerId()`), para
não pontuar nas próprias perguntas. Cliente com painel do host sem TV, tela do jogador a 320 px e em
paisagem baixa, cores só do tema, movimento só com "reduzir movimento" desligado e vibração ao
responder.

## Technical Context

**Language/Version**: JavaScript ES2020 (módulos ES, sem build) no núcleo e no cliente; HTML/CSS/SVG.
Node.js ≥ 20 para testes e host desktop. Sem mudanças em Java (Android) nem em `server/`.

**Primary Dependencies**: nenhuma nova. Capacitor 9.1 só no build.

**Storage**: memória do host (rodada); `ctx.session` da central (placar da sessão e perguntas usadas,
enquanto a sala existir); `localStorage` do aparelho do host com a chave nova `juntaai.quizParty`
(perguntas da festa, até 50).

**Testing**: `node --test` — `tests/quiz.test.js`, `tests/quiz-scoring.test.js`,
`tests/quiz-hidden.test.js`, `tests/quiz-bank.test.js`, `tests/quiz-party.test.js`,
`tests/quiz-load.test.js`, mais `tests/catalog-meta.test.js` e `tests/host-player.test.js`
existentes; relógio e temporizadores simulados (`new Hub({ now })` e `ctx` falso com fila de
temporizadores); E2E de layout `tests/e2e/layout.mjs` (Playwright fora do `npm test`); emulador; 2
aparelhos reais (SC-010).

**Target Platform**: app Android 8+ (host e jogador, WebView) e navegadores móveis (jogador); host
desktop Node opcional.

**Project Type**: app móvel híbrido (Capacitor) + núcleo web compartilhado.

**Performance Goals**: pergunta e "respondeu" visíveis em < 1 s (SC-001); 30 jogadores respondendo
ao mesmo tempo com placar em < 1 s após a revelação (SC-008); rodada padrão ≈ 5,3 min no pior caso, com a tolerância de rede de 0,5 s
(SC-005, research Decisão 3); barra de tempo só com `transform`.

**Constraints**: offline/LAN; host autoritativo (tempo, sorteio, validação, pontos); corpo de
requisição ≤ 16 KB (perguntas da festa em lotes de 5); ≥ 320 px sem rolagem horizontal; alvos
≥ 44 px; texto inteiro sem reticências; contraste ≥ 4,5:1; sem cores fixas no CSS do jogo; animações
só com `prefers-reduced-motion: no-preference`; sem `:has()` no essencial.

**Scale/Scope**: de 1 a 200 jogadores por sala (testado com 30); 1 plugin + 1 banco de ≥ 300
perguntas; 2 telas (painel do host com editor, tela do jogador); 1 membro opcional novo no `api` do
cliente.

Não há itens "NEEDS CLARIFICATION": as decisões técnicas estão em [research.md](./research.md). O
Quiz **não tem adversário computador** (FR-003): não há algoritmo de IA nem série de taxa de vitória
(research, Decisão 13).

## Constitution Check

*GATE: passou antes da pesquisa e de novo depois do desenho.* Constituição JuntaAí v1.2.0.

| Princípio | Situação |
| --- | --- |
| I. Host local autoritativo | ✅ Tempo, sorteio de perguntas e alternativas, validação das respostas, pontos, placar e pódio só no host (`ctx.now`, `ctx.random`). Banco embarcado, sem internet. Resposta certa e perguntas da festa nunca enviadas antes da hora (teste de visões idênticas). |
| II. Mobile-first, 320 px, toque ≥ 44 px | ✅ Pergunta de 140 + 4 × 60 caracteres inteira em 320×568 e em paisagem baixa, alternativas ≥ 44 px (SC-007, E2E); jogadores pelo navegador sem instalar; reconexão de 5 min da central mantém os pontos. |
| III. Jogos como plugins | ✅ Regras em `public/core/games/quiz.js` (+ dados em `public/core/quiz/`), cliente em `public/games/quiz/`; nada muda em outro jogo nem no hub. Única extensão: `api.hostPlayerId()` **opcional** no painel do host, documentada em `game-plugin.md`. |
| IV. Sem dependências de runtime | ✅ Nenhuma biblioteca; banco é um módulo ES de dados; nada novo no `package.json`. |
| V. Conteúdo neutro e livre | ✅ Banco escrito pelo projeto, sem marcas, obras comerciais, pessoas vivas nem política/religião em disputa; regras de formato e termos proibidos testados, conteúdo revisado com checklist; ícone SVG próprio. Perguntas da festa ficam só no aparelho do host. |
| VI. Testes automatizados | ✅ Regras, pontuação, informação oculta, banco, perguntas da festa e carga cobertos por `node --test` antes de cada entrega. |
| Identidade (chaves/IDs) | ✅ Chave nova com prefixo `juntaai.` (`juntaai.quizParty`); `applicationId`, NSD e `/api/room` inalterados; assinatura fixa. |

Sem violações; "Complexity Tracking" vazio.

*Reavaliação pós-design*: PASS — data-model e contratos mantêm o host como única fonte da verdade,
não adicionam dependências e só acrescentam um membro opcional e retrocompatível ao `api` do cliente.

## Project Structure

### Documentation (this feature)

```text
specs/012-quiz/
├── spec.md
├── plan.md              # este arquivo
├── research.md          # Fase 0
├── data-model.md        # Fase 1
├── quickstart.md        # Fase 1
├── contracts/
│   ├── quiz-protocol.md # ações, visão, eventos, extensão api.hostPlayerId()
│   ├── quiz-bank.md     # formato e regras do banco; validação e armazenamento das perguntas da festa
│   └── quiz-ui.md       # telas do host e do jogador, layout, tema, movimento
├── checklists/requirements.md
└── tasks.md             # /speckit-tasks (próximo passo)
```

### Source Code (repository root)

```text
public/core/
├── games/
│   ├── index.js            # registra o Quiz no catálogo (fim da lista; cor conferida pelo teste de vizinhos)
│   └── quiz.js             # NOVO — meta (playersLabel, shortDescription, color 'mint', options: []),
│                           #   create(ctx): fases, temporizadores, respostas, pontuação, ranking,
│                           #   sorteio sem repetir (ctx.session.used), placar da sessão, visões,
│                           #   eventos, howTo; _internal para testes (score, rank, pickQuestions)
└── quiz/
    ├── bank.js             # NOVO — CATEGORIES + QUESTIONS (≥ 300, só dados; não importado pelo cliente)
    └── party.js            # NOVO — PARTY_LIMITS, normalizeAlt, cleanPartyText, validatePartyQuestion
                            #   (sem dependências; usado pelo núcleo e pelo editor)

public/games/quiz/          # NOVO — cliente
├── client.js               # mount(root, api): escolhe painel do host ou tela do jogador; repassa eventos
├── host-panel.js           # setup (categorias, quantidade, tempo, origem, avanço), aviso de inéditas,
│                           #   pergunta/quem respondeu, pausa/pular/próxima, placar, pódio, sessão;
│                           #   stageParty em lotes + startRound; setHostPlayer quando muda
├── player-screen.js        # aviso, pergunta, toque único com vibração, revelação, placar, pódio
├── party-editor.js         # modal "Perguntas da festa": listar, criar, editar, apagar, subir/descer
├── party-store.js          # localStorage 'juntaai.quizParty' (Storage injetável), ids, pickForRound
├── style.css               # só tokens do tema; degraus de letra; paisagem baixa; reduced-motion
└── icon.svg                # arte própria do cartão

public/js/
├── host.js                 # api do painel: hostPlayerId: () => hostPlayer.id (membro opcional)
└── host-player.js          # getter `id` (id público do jogador do host ou null)

specs/001-central-jogos-bingo/contracts/game-plugin.md   # documenta api.hostPlayerId() (opcional)

tests/
├── quiz.test.js            # NOVO — fluxo, fases, recusas, pausa, pular, próxima, entrada/queda/saída
├── quiz-scoring.test.js    # NOVO — pontuação, empates, pódio, placar da sessão com Hub real
├── quiz-hidden.test.js     # NOVO — visões idênticas antes da revelação; perguntas da festa; imports do cliente
├── quiz-bank.test.js       # NOVO — formato, volume, termos proibidos, sorteio sem repetir, inéditas
├── quiz-party.test.js      # NOVO — validação, normalização, party-store, stageParty, origens
├── quiz-load.test.js       # NOVO — 30 jogadores simulados (SC-008)
├── host-player.test.js     # caso novo: getter id
└── e2e/layout.mjs          # garantias do Quiz (320×568, paisagem baixa, painel, editor, contraste,
                            #   reduced-motion, capturas)

package.json, package-lock.json, android/app/build.gradle, public/core/api.js   # versão 3.x.0 no release
README.md, PENDENCIAS.md                                                         # no commit da entrega
```

Sem mudanças em: `public/core/hub.js`, `public/core/api.js` (exceto `VERSION`), `public/core/match/`,
`public/core/games/bingo.js`, `public/core/games/velha.js`, `public/js/match-ui.js`,
`public/css/app.css`, `server/`, `android/app/src/main/java/com/juntaai/app/LocalServerPlugin.java`.

**Structure Decision**: projeto único no layout atual. O plugin fica em `public/core/games/quiz.js`
como os demais; os dados e a validação compartilhada ficam num subdiretório `public/core/quiz/`
(como `public/core/match/` na 003) para o cliente importar só `party.js`, nunca o banco. O cliente é
dividido em módulos por tela porque painel do host, tela do jogador e editor são independentes e
juntos passariam de 800 linhas.

## Fases de implementação (para `/speckit-tasks`)

1. **Fundação**: `party.js` (limites, normalização, validação) e testes; esqueleto de `quiz.js` com
   `meta`, `howTo`, fase `setup` e registro no catálogo; `bank.js` com um lote inicial (≥ 5 por
   categoria) e o teste de formato; getter `id` em `host-player.js` e `api.hostPlayerId()` em
   `host.js`, com o contrato `game-plugin.md` atualizado.
2. **US1 Pergunta no celular (P1)**: fases `intro`/`open`/`reveal`, temporizadores, resposta única,
   recusas, fechamento antecipado, visões sem a certa (teste de visões idênticas), eventos; cliente
   do jogador (pergunta, toque, vibração, revelação) e painel do host (tempo, quem respondeu,
   contagem por alternativa).
3. **US2 Pontos, placar e pódio (P1)**: pontuação, ranking com empates, fase `scores`, pódio com o
   mascote, placar da sessão em `ctx.session`; telas de placar e pódio.
4. **US3 Banco (P2)**: banco completo (≥ 300, em lotes revisados com o checklist), sorteio uniforme
   sem repetir, `bankAvailable`, aviso de inéditas e `onShortage`; teste das 3 rodadas sem repetir.
5. **US4 Perguntas da festa (P2)**: `party-store.js`, editor, `stageParty` em lotes, origens `party`
   e `mix`, etiqueta "Da festa", autor sem pontos e "Você escreveu esta pergunta".
6. **US5 Controle e conexão (P3)**: pausar/continuar, pular com confirmação, próxima, avanço
   automático, entrada no meio, queda e volta, saída; teste de carga com 30 jogadores.
7. **Polimento**: `style.css` (degraus de letra, paisagem baixa, painel largo, tema, reduced-motion,
   eventos de movimento), `icon.svg`, E2E de layout e capturas, revisão de conteúdo do banco,
   revisão independente, README e PENDENCIAS (P9), versão 3.x.0 / `versionCode` seguinte, APK no
   emulador, atualização por cima e validação do dono em 2 aparelhos reais (SC-010).

## Complexity Tracking

Sem violações da constituição.
