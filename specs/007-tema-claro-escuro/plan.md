# Implementation Plan: Tema claro e escuro

**Branch**: `007-tema-claro-escuro` (trabalho direto na `main`, como nas features anteriores) |
**Date**: 2026-12-06 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/007-tema-claro-escuro/spec.md`

## Summary

Resposta à P16 ("só 2 das 3 cores aparecem", "app sombrio", "deveria ter modo claro e escuro"):

- **Dois temas completos** sobre os mesmos tokens CSS: o escuro atual (fundo marinho) e um claro
  novo (fundo creme, texto marinho), escolhidos por `html[data-theme]`. Mesmo layout nos dois
  (garantias da 005/006 valem igual).
- **Aparência**: Automático (padrão, segue o aparelho), Claro ou Escuro, num ícone discreto no Início,
  no painel do host e na tela do jogador; preferência só local em `juntaai.theme`, aplicada **antes da
  primeira pintura** por um script clássico no `<head>`, e levada pela URL ao entrar na sala de outro
  aparelho.
- **Amarelo-sol presente**: selo da rede local, halo do mascote, "sua vez", selecionado, vencedor,
  marcados do Bingo, nos dois temas; laranja e amarelo só como preenchimento com texto marinho, e tons
  escuros derivados quando precisam ser texto no claro.
- **Tudo vem de tokens**: as cores literais de `app.css`, do Bingo e do Jogo da Velha migram para a
  lista central; teste automático barra cores fora dela e confere os contrastes; o contrato de plugin
  ganha a lista para os jogos 009 a 019.
- **Android**: abertura e janela seguem o modo do sistema (`values-night`); um plugin nativo pequeno
  (`ThemeBridge`) informa o modo do sistema à página e ajusta os ícones das barras ao tema em uso,
  inclusive na sala de outro aparelho.
- **Versão 3.3.0** (versionCode 16), assinada com a chave fixa, por cima da 3.2.2.

## Technical Context

**Language/Version**: JavaScript ES2020 (módulos ES, sem build) + um script clássico
(`theme-boot.js`), HTML/CSS; Java (mesmo nível do Capacitor 9, Java 21) no app Android (plugin `ThemeBridge`, `MainActivity`), recursos
XML (`values-night`).

**Primary Dependencies**: nenhuma nova no runtime web. Capacitor 9.1 (só build; plugin `SystemBars`
do núcleo passa a `style: "DEFAULT"`). `androidx.webkit` declarado no app (já vinha no APK pelo
`capacitor-android`).

**Storage**: `localStorage`/`sessionStorage` com a chave nova `juntaai.theme`; `juntaai.name`,
`juntaai.lastGame` e demais inalteradas.

**Testing**: `node --test` (novos: `tests/theme.test.js`, `tests/theme-tokens.test.js`,
`tests/theme-android.test.js`; ajustes em `tests/api.test.js` para `playerUrl` e em
`tests/app-version.test.js`); E2E `tests/e2e/layout.mjs` com a suíte nova `tema` (Playwright fora do
`npm test`); emulador Android (modo do sistema claro/escuro, Android 8 e 14+); 2 aparelhos reais;
atualização por cima da 3.2.2.

**Target Platform**: app Android 8+ (WebView do sistema) e navegador dos jogadores (Chrome/Safari/
Firefox móveis); host Node só serve o arquivo novo, sem mudança de código.

**Project Type**: app móvel híbrido + web com núcleo compartilhado.

**Performance Goals**: troca de tema em 1 quadro (só troca de atributo, sem recarregar e sem
transição); acompanhar o sistema em ≤ 1 s; nenhum custo extra por quadro durante o jogo.

**Constraints**: nenhum quadro no tema errado (script síncrono antes do CSS); contraste ≥ 4,5:1 (texto)
e ≥ 3:1 (texto grande, ícones, peças, bordas necessárias); mesmas caixas nos dois temas; sem
`light-dark()`, `color-mix()` ou `:has()` no essencial (WebViews antigas); nada de tema na rede.

**Scale/Scope**: 3 páginas (central, host, jogador), ~100 linhas com cor literal a migrar (54 em
`app.css`, 35 no Bingo, 11 no Jogo da Velha, 1 lista em `bingo/client.js`, 1 `hsl()` em `ui.js`), ~70 tokens por tema, 2
jogos adaptados, contrato pronto para os 11 jogos seguintes.

**Dependências entre specs**: usa a paleta da [004](../004-identidade-juntaai/spec.md), as garantias e
o E2E da [005](../005-navegacao-etapas/), as cores por jogo, o selo, as poses e o
[contrato da central](../006-polimento-central/contracts/central-ui.md) da 006, e as telas de partida
da [003](../003-jogos-classicos/) (mesas, espectador, placar, revanche, computador). Não depende da
[008](../008-animacoes/spec.md), mas coordena com ela: a janela Aparência é compartilhada
(`registerAppearanceSection`, seção `tema` = 10, `movimento` = 20 da 008; um só botão `#appearance`),
os tokens `--confetti-1..4` têm a mesma ordem nas duas, e nenhuma transição de tema é criada aqui.
Se a 008 chegar antes, esta feature **estende** o `appearance.js` dela (sem criar outro botão),
acrescenta `theme-boot.js` ao lado do `prefs-boot.js` e move `--confetti-*` para os blocos de tema
([research.md › Decisão 11 e 13](./research.md)). As specs
[009](../009-quatro-em-linha/) a 019 consomem o [contrato de tokens](./contracts/theme-tokens.md).

## Constitution Check

*GATE: passou antes da pesquisa e de novo depois do desenho.*

| Princípio | Situação |
| --- | --- |
| I. Host local autoritativo | ✅ Tema é só aparência local; nada muda no host, no protocolo, em `/api/room` ou nas regras (FR-025). Nenhuma requisição ao trocar o tema. |
| II. Mobile-first, 320 px, toque ≥ 44 px | ✅ Mesmo layout nos dois temas; botão Aparência e opções com 48 px; E2E em 320×640, 360×740 e 740×360 nos dois temas; reconexão não é afetada. |
| III. Jogos como plugins | ✅ Jogos só usam tokens; a central não conhece cores de jogo; contrato de plugin ganha a seção "Cores e tema"; nenhum jogo muda a lógica de outro. |
| IV. Sem dependências de runtime | ✅ Nada novo no `package.json` nem no host Node; `androidx.webkit` já fazia parte do APK (Apache 2.0) e passa a ser declarado e registrado no `LICENSE`. |
| V. Conteúdo neutro e livre | ✅ Valores de cor e ícone `theme` desenhados no projeto; nenhuma arte de terceiros; QR continua do gerador vendorizado. |
| VI. Testes automatizados | ✅ Lógica pura (`parsePreference`, `resolveTheme`, `preferenceFromUrl`, leitura/escrita tolerante) com `node --test`, paridade com o script de início em `node:vm`, varredura de cores literais e contraste dos tokens; regras de jogo e protocolo intocados. |
| Identidade (chaves/IDs) | ✅ Chave nova `juntaai.theme` com o prefixo; `applicationId`, NSD, `app: "juntaai"` e chaves existentes inalterados; assinatura fixa. |

Sem violações; "Complexity Tracking" vazio.

## Project Structure

### Documentation (this feature)

```text
specs/007-tema-claro-escuro/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── theme-tokens.md      # tokens, valores nos dois temas, pares de contraste, exceções
│   ├── appearance-ui.md     # preferência, theme-boot.js, theme.js, Aparência, eventos
│   └── native-theme.md      # recursos Android, ThemeBridge, barras e abertura
├── checklists/requirements.md
└── tasks.md                 # /speckit-tasks
```

### Source Code (repository root)

```text
public/
├── index.html, host.html, play.html   # meta theme-color; <script src="/js/theme-boot.js"> antes do CSS
├── css/app.css                 # bloco tema:início…tema:fim (marca, escuro, claro); 28 literais
│                               #   migrados; .net-badge sol; halo do mascote; borda dos blocos no
│                               #   claro; foco; avisos; QR fixo; .theme-option/.appearance-*;
│                               #   remoção dos fallbacks literais
├── js/
│   ├── theme-boot.js           # NOVO (clássico): preferência → data-theme antes da 1ª pintura
│   ├── theme.js                # NOVO: funções puras + initTheme/setPreference/onThemeChange,
│   │                           #   ouvintes do sistema, JuntaAiTheme.postMessage
│   ├── appearance.js           # NOVO (ou estendido, se a 008 vier antes): appearanceButton(),
│   │                           #   openAppearance(), registerAppearanceSection(); seção `tema`
│   ├── ui.js                   # avatar() por classes .av0…av5 (sem hsl() literal)
│   ├── icons.js                # ícone 'theme'
│   ├── central.js              # initTheme(); botão Aparência no .central-hero
│   ├── central-join.js         # playerUrl(…, { theme: getPreference() })
│   ├── address.js              # playerUrl aceita `theme` (só light|dark)
│   ├── host.js                 # initTheme(); botão Aparência na topbar
│   └── player.js               # initTheme(); botão na topbar; remove ?theme= da URL
├── games/
│   ├── bingo/style.css         # bolas --ball-*, cartela --paper-*, marcados --mark-*, sem literais
│   ├── bingo/client.js         # confete por classes .c0…c4 (sem lista de cores)
│   └── velha/style.css         # --board*, --piece-a/b, --board-win; sem fallbacks e color-mix
└── (core/, server/ inalterados)

android/app/
├── build.gradle                # androidx.webkit; versionCode 16 / versionName 3.3.0
└── src/main/
    ├── java/com/juntaai/app/
    │   ├── ThemeBridge.java    # NOVO: dica do sistema, JuntaAiTheme, barras, fundo da WebView
    │   └── MainActivity.java   # registerPlugin(ThemeBridge); EdgeToEdge com SystemBarStyle.auto
    └── res/
        ├── values/colors.xml          # NOVO: juntaai_background creme
        ├── values-night/colors.xml    # NOVO: juntaai_background marinho
        ├── values/ic_launcher_background.xml  # só a cor do ícone
        └── values/styles.xml          # janela/abertura por @color/juntaai_background; sem barras fixas
capacitor.config.json            # SystemBars.style "DEFAULT"
package.json, package-lock.json, public/core/api.js   # 3.3.0

tests/
├── theme.test.js               # NOVO: puras + paridade do theme-boot.js em node:vm
├── theme-tokens.test.js        # NOVO: literais fora dos tokens, nomes iguais, contraste dos pares
├── theme-android.test.js       # NOVO (estático): values-night, estilos, SystemBars DEFAULT,
│                               #   registro do ThemeBridge, EdgeToEdge auto
├── api.test.js                 # playerUrl com theme
├── app-version.test.js         # versionCode > 15 a partir da 3.3.0
└── e2e/layout.mjs              # suíte `tema` (capturas 007-*, contraste, 3 cores, caixas, 1º quadro, QR)

specs/001-central-jogos-bingo/contracts/game-plugin.md   # seção "Cores e tema" (resumo de theme-tokens.md)
specs/006-polimento-central/contracts/central-ui.md      # botão Aparência no Início
specs/002-app-android/contracts/native-bridge.md         # seção ThemeBridge
README.md, LICENSE (AndroidX), PENDENCIAS.md             # no fechamento
```

**Structure Decision**: mesma estrutura. A lógica nova sem DOM fica em `public/js/theme.js` (testada
por `node --test`), a aplicação antecipada em `public/js/theme-boot.js` (testada por paridade), a UI
em `public/js/appearance.js`, todas as cores em `app.css` entre os marcadores de tema, e o lado nativo
num plugin separado (`ThemeBridge`) para não misturar tema com o servidor da sala (`LocalServerPlugin`).

## Fases de implementação (para `/speckit-tasks`)

1. **Fundação** (bloqueia as histórias):
   - `theme.js` com as funções puras e `tests/theme.test.js` (matriz preferência × sistema × URL ×
     armazenamento quebrado); `theme-boot.js` e o teste de paridade em `node:vm`.
   - `app.css`: separar constantes de marca, bloco escuro (valores atuais reorganizados com os papéis
     novos `--accent-text`, `--highlight-text`, `--line-strong`, `--focus`, `--ok-text`…) e bloco
     claro, conforme [theme-tokens.md](./contracts/theme-tokens.md); `tests/theme-tokens.test.js`
     com os pares de contraste e nomes iguais (a varredura de literais entra em modo estrito na fase 4).
2. **US1 — escolher o tema (P1)**: script no `<head>` das 3 páginas; `initTheme()` em `central.js`,
   `host.js`, `player.js`; ícone `theme`; `appearance.js` (botão + janela + radiogroup + lugar da 008);
   botão no Início, painel do host e jogador; ouvintes do sistema; `playerUrl` com `theme` e limpeza da
   URL em `player.js`.
3. **US2 — três cores da marca (P1)**: faixa da marca (laranja + sol) em `.topbar`, `.screen-head` e
   `.central-hero`; selo em `--highlight`; halo do mascote; "sua vez", vencedor e
   selecionado com `--highlight`; blocos por jogo com `--tint-edge` no claro; botão principal e inativo;
   links e textos laranja/amarelo trocados por `--accent-text`/`--highlight-text`.
4. **US3 — telas e jogos legíveis (P1)**: migrar os 28 literais restantes de `app.css` (avisos, foco,
   modais, topbar translúcida, convite, leitor de QR, QR fixo), `bingo/style.css` + confete em
   `client.js`, avatares em `ui.js`, `velha/style.css` (sem `color-mix` e sem fallbacks), telas de partida da 003 (mesas,
   fila, placar, espectador, computador); ligar a varredura estrita de literais.
5. **US4 — Android e navegador (P2)**: `values`/`values-night`, estilos, `capacitor.config.json`,
   `MainActivity` (`SystemBarStyle.auto`), `ThemeBridge.java`, `androidx.webkit` no Gradle,
   `tests/theme-android.test.js`; `color-scheme` e `theme-color` já cobertos na fase 2.
6. **US5 — base para os próximos jogos (P3)**: seção "Cores e tema" em `game-plugin.md`;
   `central-ui.md` e `native-bridge.md` atualizados.
7. **Polimento**: suíte `tema` no E2E e capturas; README (Aparência, tema por aparelho); `LICENSE`
   (AndroidX); revisão independente; versão 3.3.0 / 16; emulador (claro/escuro do sistema, Android 8 e
   14+, troca ao vivo, sala remota); release como teste; atualização por cima da 3.2.2 e validação em 2
   aparelhos reais (SC-008, SC-009); `PENDENCIAS.md` (P16).

## Complexity Tracking

Sem violações da constituição.
