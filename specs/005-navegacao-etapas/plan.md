# Implementation Plan: Navegação em etapas e correções de layout

**Branch**: `005-navegacao-etapas` (trabalho direto na `main`, como nas features anteriores) |
**Date**: 2026-12-06 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/005-navegacao-etapas/spec.md`

## Summary

A central deixa de ser uma página longa (nome, catálogo, salas, QR e endereço juntos) e vira três
etapas numa mesma página: **Início** ("Olá, <nome>" + Criar sala / Entrar na sala), **Criar sala**
(nome da sala + grade de jogos + confirmar) e **Entrar na sala** (salas por perto, QR, endereço). A
etapa vem do histórico do navegador (`pushState`/`popstate`), e o "voltar" do Android segue a mesma
sequência. A lógica sem DOM vai para módulos testáveis (`central-nav.js`, `rooms-discovery.js`) e
a busca de salas passa a rodar só em Entrar (com uma busca curta só de nomes em Criar, para a
sugestão de nome não repetir salas da rede).

Junto, as correções do teste em aparelho, com a causa já reproduzida:

- **"Jogar também" do host**: casca em coluna com uma rolagem por área, mais a correção do
  empilhamento que fazia o BINGO! pintar por cima do topo.
- **Paisagem em telas menores**: uma faixa de altura baixa com tokens de altura, topo compacto e
  layouts de 2 colunas para cartela/tabuleiro e ações.
- **Status da busca**: era um estouro de grade causado por títulos de sala longos; também plural
  correto e dicas recolhíveis.

## Technical Context

**Language/Version**: JavaScript ES2020 (módulos ES, sem build), HTML/CSS; Java 21 (Android, sem
mudança prevista).

**Primary Dependencies**: nenhuma nova. Capacitor 9.1 (só build); plugin `LocalServer` existente
(NSD/HTTP/SSE); `@capacitor/app` para o `backButton`.

**Storage**: `localStorage` (`juntaai.name`, inalterada); `history.state` (etapa e rascunho);
`sessionStorage` (nomes de salas vistos na última busca).

**Testing**: `node --test` (unidade: `central-nav`, `rooms-discovery`); E2E de layout com
Playwright/Chromium fora do `npm test` (script `tests/e2e/layout.mjs`, usa `playwright-core` se
estiver disponível, sem entrar nas dependências do projeto; simula o app para os estados só do app;
capturas em `tests/e2e/out/`, ignorada pelo git); emulador Android e 2 aparelhos reais.

**Target Platform**: app Android (WebView, edge-to-edge) e navegador dos jogadores; host Node para
desenvolvimento.

**Project Type**: app móvel híbrido + web (PWA) com núcleo compartilhado.

**Performance Goals**: troca de etapa instantânea (sem recarregar a página); sala por perto visível
em até 5 s ao abrir Entrar.

**Constraints**: telas de 320 px; alvos ≥ 44 px; paisagem com 360 dp de altura (barras fixas ≤ 25%);
sem estouro horizontal; WebViews antigas: `dvh` com recuo para `vh`, layout essencial sem `:has()`.

**Scale/Scope**: 3 visões da central; telas do host e do jogador; 2 jogos (Bingo, Velha) e a grade
pronta para 12.

## Constitution Check

*GATE: passou antes da pesquisa e de novo depois do desenho.*

| Princípio | Situação |
| --- | --- |
| I. Host local autoritativo | ✅ Nada muda no host nem no protocolo; só telas do cliente. |
| II. Mobile-first, 320 px, toque ≥ 44 px | ✅ É o foco da feature (paisagem, 320 px, estouro); garantias no E2E. |
| III. Jogos como plugins | ✅ A grade lê o catálogo; os ajustes de paisagem dos jogos ficam no CSS de cada jogo, sem tocar nas regras. |
| IV. Sem dependências de runtime | ✅ Nenhuma dependência nova; o E2E usa Playwright só se instalado à parte. |
| V. Conteúdo neutro | ✅ Sem arte nova de terceiros. |
| VI. Testes automatizados | ✅ Lógica nova sem DOM coberta por `node --test`; regras de jogo inalteradas. |
| Identidade (chaves/IDs de rede) | ✅ `juntaai.name`, `_juntaai._tcp` e `/api/room` inalterados. |

Sem violações; "Complexity Tracking" vazio.

## Project Structure

### Documentation (this feature)

```text
specs/005-navegacao-etapas/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── central-navigation.md
│   └── layout.md
├── checklists/requirements.md
└── tasks.md             # /speckit-tasks
```

### Source Code (repository root)

```text
public/
├── index.html                 # casca da central (inalterada ou com data-view)
├── css/app.css                # tokens --topbar-h/--bottombar-h; visões da central; faixa LS;
│                              #   casca in-game do host; status/cartões de sala; janelas/seletor/
│                              #   avisos/QR em LS; recuos de área segura
├── js/
│   ├── central.js             # casca: cabeçalho do nome, roteador de visões, popstate, backButton,
│   │                          #   ?aviso, teclado; monta as três visões
│   ├── central-nav.js         # NOVO, sem DOM: viewFromState, backAction, canProceed, commitName,
│   │                          #   suggestedRoomName, finalRoomName, initialGame, createTarget,
│   │                          #   searchStatusText, playersText
│   ├── rooms-discovery.js     # NOVO: createDiscovery (NSD + sondagem /api/room), injetável
│   ├── central-create.js      # NOVO: visão Criar sala {el, enter, leave}
│   ├── central-join.js        # NOVO: visão Entrar na sala {el, enter, leave}
│   ├── host.js                # classe in-game na visão de jogo; abas com rolagem por área
│   └── platform.js            # (uniqueRoomName, savedName — reaproveitados)
└── games/
    ├── bingo/style.css        # z-index da barra do BINGO embutida; status sem 69px; faixa LS
    │                          #   (2 colunas, cartela pela altura); .log sem rolagem no painel
    └── velha/style.css        # faixa LS (tabuleiro ao lado das informações, pela altura),
                               #   inclusive no painel embutido

tests/
├── central-nav.test.js        # NOVO
├── rooms-discovery.test.js    # NOVO
└── e2e/layout.mjs             # NOVO (fora do npm test)
```

**Structure Decision**: mantém a estrutura atual (núcleo em `public/core/`, telas em `public/`).
A central ganha módulos por visão e dois módulos sem DOM; sem mudança de comportamento no núcleo, no
servidor Node ou no Android — só a troca de versão (`api.js`, `build.gradle`, `package.json`).

## Fases de implementação (para `/speckit-tasks`)

1. **Fundação**: `central-nav.js` e `rooms-discovery.js` com testes; tokens de altura no CSS.
2. **US1 Início + US2 Criar + US3 Entrar**: roteador e visões; busca só em Entrar e busca curta de
   nomes em Criar; status da busca e cartões corrigidos; navegador (Node) com aviso e "Entrar nesta
   sala".
3. **US4 Correções**: casca `in-game` do host e empilhamento do Bingo embutido; faixa LS em todas as
   telas e jogos; janelas/seletor/avisos/QR; área segura; rotação e teclado.
4. **Polimento**: E2E de layout com capturas; README e PENDENCIAS; emulador (S10e e Tab, retrato e
   paisagem); revisão independente; release 3.2.0 como teste; 2 aparelhos reais.

## Complexity Tracking

Sem violações da constituição.
