# Contrato: preferência de aparência e controle "Aparência" (3.3.0)

Complementa [central-ui.md](../../006-polimento-central/contracts/central-ui.md) (Início com só duas
ações) e [layout.md](../../005-navegacao-etapas/contracts/layout.md) (320 px, paisagem baixa, alvos
≥ 44 px), que continuam valendo nos dois temas. Cores: [theme-tokens.md](./theme-tokens.md). Lado
nativo: [native-theme.md](./native-theme.md). Modelo: [data-model.md](../data-model.md).

## Armazenamento local

| Chave | Valor | Escrita |
| --- | --- | --- |
| `juntaai.theme` | `auto` \| `light` \| `dark` | Ao tocar numa opção da Aparência; ou ao abrir `play.html` com `?theme=` válido. |

Ausente, inválido ou desconhecido = `auto`. Sem `localStorage`: `sessionStorage`; sem nenhum: só na
memória da página. Nunca é enviado ao host (nenhuma ação, `POST`, SSE ou campo de `/api/room`).

## `public/js/theme-boot.js` (script clássico)

Incluído no `<head>` de `index.html`, `host.html` e `play.html`, **antes** de `css/app.css`:

```html
<meta name="theme-color" content="#141b2d" />
<script src="/js/theme-boot.js"></script>
<link rel="stylesheet" href="/css/app.css" />
```

Se a 008 já tiver incluído `prefs-boot.js` (movimento), os dois scripts clássicos coexistem, ambos
antes de `css/app.css` (`theme-boot.js` primeiro); nenhum lê nem escreve o atributo do outro.

O `?theme=` é aceito em qualquer das três páginas (o script é o mesmo); só `playerUrl` o gera e só
`player.js` o remove da barra de endereço.

Ordem de decisão da preferência: `?theme=auto|light|dark` na URL (grava em `juntaai.theme`) ›
`localStorage` › `sessionStorage` › `auto`. Sistema escuro: `window.__juntaaiSystemDark` (se for
booleano) › `matchMedia('(prefers-color-scheme: dark)').matches` › `false`.

Efeitos, todos antes da primeira pintura:

| Alvo | Valor |
| --- | --- |
| `<html data-theme>` | `light` \| `dark` |
| `<html data-theme-pref>` | `auto` \| `light` \| `dark` |
| `<html>.style.colorScheme` | igual ao tema |
| `<html>.style.backgroundColor` | `#F4F1EA` (claro) / `#141B2D` (escuro) — iguais a `--bg` |
| `meta[name="theme-color"]` | idem |
| `window.__juntaaiTheme` | `{ preference, theme }` |

Nunca lança; em qualquer erro, aplica `light` com preferência `auto`.

## `public/js/theme.js` (módulo ES)

```js
export const THEME_KEY = 'juntaai.theme';
export const PREFERENCES = ['auto', 'light', 'dark'];
export const THEME_BG = { light: '#f4f1ea', dark: '#141b2d' };

// puras (testadas sem DOM)
export function parsePreference(raw) {}            // → 'auto' | 'light' | 'dark'
export function resolveTheme(pref, systemDark) {}  // systemDark: true | false | null → 'light' | 'dark'
export function preferenceFromUrl(search) {}       // '?theme=dark' → 'dark'; inválido/ausente → null
export function readPreference(storages) {}        // primeira leitura válida; nunca lança
export function writePreference(storages, pref) {} // → true se gravou em algum; nunca lança

// página
export function initTheme(win = window) {}        // adota window.__juntaaiTheme e liga os ouvintes
export function getPreference() {}
export function getTheme() {}
export function setPreference(pref) {}            // grava, aplica e notifica; idempotente
export function onThemeChange(cb) {}              // → função para cancelar
```

- Ouvintes ligados por `initTheme`: `matchMedia(…).addEventListener('change')` (reserva:
  `addListener`) e `window` › `juntaai:systemtheme` (`detail.dark`, vindo do app). Em `auto`, reaplicam
  o tema; em `light`/`dark`, só atualizam o texto "agora: …" da Aparência.
- Cada aplicação efetiva (tema mudou) atualiza os mesmos alvos do `theme-boot.js` (exceto
  `backgroundColor`, que volta a vir do CSS), dispara `window` › `juntaai:themechange` com
  `detail = { theme, preference }` e, se existir `window.JuntaAiTheme`, chama
  `JuntaAiTheme.postMessage(theme)`. Também envia uma vez em `initTheme` (barras certas ao abrir cada
  página).
- Nada recarrega: campos, sala, conexão SSE e partida continuam (FR-006).

`initTheme()` é chamado no início de `central.js`, `host.js` e `player.js`.

## URL do jogador

`playerUrl(base, { name, app, theme })` (`public/js/address.js`): acrescenta `theme=auto|light|dark`
com a preferência atual, inclusive `auto` (assim a volta ao Automático chega à sala que já guardou
Claro ou Escuro). `?theme=auto` é aceito e gravado como os outros. `central-join.js` passa
`theme: getPreference()`.
`player.js` remove `theme` da barra de endereço junto com `app` e `name`.

## Controle "Aparência" (`public/js/appearance.js`)

```js
export function appearanceButton() {} // → button.icon-btn#appearance
export function openAppearance() {}   // → função para fechar
export function registerAppearanceSection({ id, order, render }) {} // seções extras (008)
```

Compatível com a 008 ([motion-ui.md › Folha "Aparência"](../../008-animacoes/contracts/motion-ui.md)
e data-model.md › SecaoDeAparencia): esta feature registra a seção `tema` (ordem 10) com o
radiogroup abaixo; a 008 registra `movimento` (ordem 20). **Se a 008 já tiver criado
`appearance.js`**, esta feature não cria outro arquivo nem outro botão: só registra a seção `tema`
no módulo existente e acrescenta o que faltar (`openAppearance`, `div.appearance-extra`).

| Elemento | Regras |
| --- | --- |
| `button.icon-btn#appearance` | Ícone `theme` (novo em `icons.js`: meio sol, meia lua; traço 2 px, `currentColor`), `aria-label="Aparência"`, `title="Aparência"`, `aria-haspopup="dialog"`, alvo ≥ 48 px. Abre `openAppearance()`. Um só botão por tela, mesmo com a 008. |
| Janela | `modal('Aparência', …)` de `ui.js` (pilha, Esc, voltar do Android via `backAction` › `modalOpen`, toque fora). |
| `div.theme-options[role="radiogroup"][aria-label="Tema"]` | Três `button.theme-option[role="radio"]` com `data-pref`, `aria-checked`, altura ≥ 48 px, largura total: **Automático** ("Segue o aparelho · agora: claro\|escuro"), **Claro**, **Escuro**. |
| Opção marcada | `aria-checked="true"` + ícone `check` + borda `--highlight-text` + fundo `--highlight-soft` (três pistas). |
| Toque numa opção | `setPreference(pref)` na hora; a janela fica aberta mostrando o resultado. Setas ↑/↓ movem entre as opções (padrão de radiogroup). |
| `div.appearance-extra` | Depois da seção `tema`; recebe, em ordem, as seções registradas por outras features (`movimento` da 008). Vazio se nenhuma outra estiver registrada. |

Onde o botão aparece:

| Tela | Lugar |
| --- | --- |
| Início (`index.html`) | `.central-hero`, na linha do `.net-badge`, alinhado à direita. Não entra em `.home-actions` (continuam só Criar sala e Entrar na sala). |
| Painel do host (`host.html`) | `.topbar`, antes de `#voice`; também na visão de jogo, em qualquer tamanho (sem outro caminho durante o jogo: em paisagem estreita quem encolhe é o título do jogo). |
| Tela do jogador (`play.html`) | `.topbar`, antes de `#leave` (visível dentro da sala, inclusive durante o jogo). |

Garantias da 005 continuam: cabeçalhos sem estouro em 320 px e na paisagem baixa (o nome do
jogador/da sala encurta com reticências antes de empurrar botões), barras fixas ≤ 25% da altura.

## Superfícies que mudam de aparência (ganchos para o E2E)

| Seletor | Exigência nos dois temas |
| --- | --- |
| `.net-badge` | Fundo `--highlight`, texto `--highlight-ink` (amarelo-sol visível sem rolar). |
| `.topbar::after`, `.screen-head::after`, `.central-hero::after` | Faixa da marca de 4 px (laranja + amarelo-sol, [theme-tokens.md](./theme-tokens.md)); decorativa, mesma caixa nos dois temas, não aumenta a altura das barras fixas além de 4 px (≤ 25% da altura mantido). |
| `.avatar` | Classe `.av0` … `.av5` (mesmo hash do nome) com `--avatar-*` e inicial `--avatar-ink`; sem `style` inline de cor. |
| `.mascot` dentro de `.central-hero`, `.radar`, `.wait-card`, `.host-play-wait`, `.match-turn.won`, `.bingo-celebrate-stack` (celebração do Bingo) e `.hero` (entrada do jogador, chave do host, sala encerrada, erro ao criar a sala): todo mascote | Sobre um halo (pseudo-elemento ou envoltório `.mascot-halo`, novo) com `--halo-fill` + anel `--halo-ring`. |
| `.app-game[data-color]` | Cor do bloco + `--tint-edge` no claro; selecionado com 3 pistas (006). |
| `button.primary` / `:disabled` | `--accent`/`--accent-ink`; inativo `--disabled-*`. |
| `.match-table.my-turn .match-turn`, `.match-turn.won` | Preenchimento `--highlight` + texto `--highlight-ink` + ícone. |
| `.velha-cell.mark-a` / `.mark-b` / `.win` | `--piece-a` / `--piece-b` / `--board-win` + borda `--highlight-text`; casas `--board-cell` sobre `--board`. |
| `.card .cell.marked` / `.win` / `.free`, `.board-cell.on` / `.last`, `.ball` (`.l-B` … `.l-O`) | Cartela em `--paper*`; marcado com `--mark-*` + sinal; última bola (`.board-cell.last`) com anel `--highlight-text`; bolas com `--ball-*`. |
| `img.qr` | Fundo `--qr-bg`, margem clara, em qualquer tema. |
| `.qr-scanner` | `--scanner-bg`; textos com `--text` sobre `--topbar-bg`. |
| Avisos (`.toast`, conexão perdida, sala encerrada, removido) | `--ok-bg`/`--danger-bg`/`--card` com `--text`; mesmo texto e comportamento. |

## Eventos

| Evento (`window`) | `detail` | Quem dispara |
| --- | --- | --- |
| `juntaai:themechange` | `{ theme, preference }` | `theme.js`, a cada tema aplicado. |
| `juntaai:systemtheme` | `{ dark: boolean }` | App Android ([native-theme.md](./native-theme.md)), ao mudar o modo do sistema. |
