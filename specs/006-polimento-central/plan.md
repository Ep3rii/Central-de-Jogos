# Implementation Plan: Polimento de UI/UX da central

**Branch**: `006-polimento-central` (trabalho direto na `main`, como nas features anteriores) |
**Date**: 2026-12-06 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/006-polimento-central/spec.md`

## Summary

Ganhos rápidos e busca com radar da [análise crítica](../005-navegacao-etapas/analise_critica.md),
sem mudar a estrutura de etapas da 005:

- **Criar sala**: jogo pré-selecionado (último criado, `juntaai.lastGame`), grade antes do nome da
  sala, faixa de jogadores e descrição curta escritas por cada jogo (metadados opcionais no plugin),
  cor de destaque por jogo da paleta, selecionado com três pistas, botão inativo neutro.
- **Entrar na sala**: uma tela com fases (`searching` → radar com o mascote; `empty` → QR como ação
  principal + ajuda; `found` → lista em destaque) e o endereço recolhido em "Outras formas de entrar".
- **Início**: selo "Rede local · sem internet" e mascote em cima, botões embaixo.
- **Personalidade**: três poses SVG próprias do mascote, animações curtas em CSS que respeitam
  "reduzir movimento", vibração curta nas ações principais.
- **Versão 3.2.2** (versionCode 15), assinada com a chave fixa: primeira atualização por cima da 3.2.1.

## Technical Context

**Language/Version**: JavaScript ES2020 (módulos ES, sem build), HTML/CSS, SVG; Android só no
manifesto (permissão `VIBRATE`).

**Primary Dependencies**: nenhuma nova. Capacitor 9.1 (só build).

**Storage**: `localStorage` (`juntaai.name` inalterada; nova `juntaai.lastGame`).

**Testing**: `node --test` (`central-nav` e catálogo); E2E de layout `tests/e2e/layout.mjs`
(Playwright fora do `npm test`, app simulado); emulador; 2 aparelhos reais; atualização por cima da
3.2.1.

**Target Platform**: app Android (WebView) e navegador dos jogadores.

**Project Type**: app móvel híbrido + web com núcleo compartilhado.

**Performance Goals**: animações só em `transform`/`opacity`; radar parado fora da fase `searching`.

**Constraints**: garantias de layout da 005 (320 px, paisagem baixa, alvos ≥ 44 px, sem estouro);
contraste ≥ 4,5:1; sem `:has()` no essencial; `prefers-reduced-motion` respeitado.

**Scale/Scope**: 3 visões da central, 3 telas de espera/vitória, 2 jogos (cores prontas para 12).

## Constitution Check

*GATE: passou antes da pesquisa e de novo depois do desenho.*

| Princípio | Situação |
| --- | --- |
| I. Host local autoritativo | ✅ Nada muda no host nem no protocolo. |
| II. Mobile-first, 320 px, toque ≥ 44 px | ✅ Foco da feature (polegar, contraste); garantias da 005 mantidas no E2E. |
| III. Jogos como plugins | ✅ Textos e cor de cada jogo vêm do próprio plugin (campos opcionais no `meta`); contrato do plugin atualizado; a central só lê. |
| IV. Sem dependências de runtime | ✅ Vibração pela WebView (`navigator.vibrate` + permissão), animações em CSS; nada novo no `package.json`. |
| V. Conteúdo neutro e livre | ✅ Poses do mascote desenhadas no projeto, mesma arte base; nenhuma arte de terceiros. |
| VI. Testes automatizados | ✅ Lógica nova sem DOM (`initialGame`, `gameColor`, `joinPhase`) e metadados cobertos por `node --test`. |
| Identidade (chaves/IDs) | ✅ Chave nova com prefixo `juntaai.`; `applicationId`, NSD e `/api/room` inalterados; assinatura fixa (P18). |

Sem violações; "Complexity Tracking" vazio.

## Project Structure

### Documentation (this feature)

```text
specs/006-polimento-central/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/central-ui.md
├── checklists/requirements.md
└── tasks.md             # /speckit-tasks
```

### Source Code (repository root)

```text
public/
├── core/games/
│   ├── index.js            # catalog() repassa playersLabel, shortDescription, color
│   ├── bingo.js            # meta: textos e cor
│   └── velha.js            # meta: textos e cor ("Em duplas por mesa ou contra o computador")
├── icons/
│   ├── mascote-procurando.svg   # NOVO
│   ├── mascote-esperando.svg    # NOVO
│   └── mascote-comemorando.svg  # NOVO
├── css/app.css             # tokens --tint-*; Início (selo, ações embaixo); cartões coloridos;
│                           #   selecionado; botão inativo neutro; radar; fases de Entrar;
│                           #   "Outras formas de entrar"; animações com reduced-motion; LS
├── js/
│   ├── central-nav.js      # initialGame(games, lastId), gameColor, joinPhase, LAST_GAME_KEY
│   ├── central.js          # Início: selo, mascote, ordem, placeholder; haptic nos botões
│   ├── central-create.js   # grade antes do nome; pré-seleção; grava lastGame ao confirmar; cores
│   ├── central-join.js     # fases (searching/empty/found/browser), radar, ajuda, details
│   ├── icons.js            # mascot(cls, pose)
│   ├── platform.js         # haptic()
│   ├── host.js, host-player.js, player.js  # pose "esperando" / "comemorando"
│   └── match-ui.js         # pose "comemorando" na vitória (Jogo da Velha)
└── games/bingo/client.js   # pose "comemorando" no BINGO! confirmado do jogador

android/app/src/main/AndroidManifest.xml   # uses-permission VIBRATE
android/app/build.gradle, package.json, package-lock.json, public/core/api.js  # 3.2.2 / 15

tests/
├── central-nav.test.js     # casos novos
├── catalog-meta.test.js    # NOVO: metadados opcionais dos jogos
└── e2e/layout.mjs          # garantias novas (SC-002..SC-006)
specs/001-central-jogos-bingo/contracts/game-plugin.md  # campos opcionais do meta
```

**Structure Decision**: mesma estrutura; a lógica nova sem DOM fica em `central-nav.js` (já testado),
os textos dos jogos nos plugins, e a arte em `public/icons/`.

## Fases de implementação (para `/speckit-tasks`)

1. **Fundação**: testes e funções puras (`initialGame` com lembrança, `gameColor`, `joinPhase`);
   metadados dos jogos + `catalog()`; `mascot(cls, pose)` e as 3 poses SVG; `haptic()` e permissão.
2. **US1 Criar sala**: ordem, pré-seleção, gravação ao confirmar, cartões com cor/textos, selecionado,
   botão inativo neutro.
3. **US2 Entrar**: fases, radar, ajuda com ações, QR principal no `empty`, "Outras formas de entrar".
4. **US3 Início**: selo, mascote, ações embaixo, títulos menores, placeholder.
5. **US4 Personalidade**: poses em espera e vitória, animações, vibração nas ações.
6. **Polimento**: E2E com as garantias novas e capturas; README; emulador; revisão independente;
   versão 3.2.2 / 15; release como teste; atualização por cima da 3.2.1 e 2 aparelhos reais.

## Complexity Tracking

Sem violações da constituição.
