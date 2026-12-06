# Data Model: tema claro e escuro

Só dados locais do aparelho e valores de estilo; nada novo na rede, no protocolo, no estado da sala
ou nas regras de jogo (FR-025). Contratos: [appearance-ui.md](./contracts/appearance-ui.md),
[theme-tokens.md](./contracts/theme-tokens.md), [native-theme.md](./contracts/native-theme.md).

## PreferenciaDeAparencia (nova)

| Campo | Tipo | Regras |
| --- | --- | --- |
| `preference` | `'auto' \| 'light' \| 'dark'` | Chave local `juntaai.theme` (prefixo da constituição). Padrão e valor de qualquer leitura ausente, inválida ou desconhecida: `auto` (FR-002). |
| origem da leitura | URL › `localStorage` › `sessionStorage` › padrão | `?theme=auto\|light\|dark` é aceito por qualquer página (o `theme-boot.js` é o mesmo nas três), mas só `playerUrl` o gera, e só `play.html` o remove da barra de endereço; `auto` também é aceito e gravado, para a volta ao Automático chegar à sala que já guardou Claro ou Escuro; valor inválido ou repetido é ignorado. |
| escrita | — | Ao tocar numa opção da Aparência (`setPreference`) e ao abrir uma página com `?theme=` válido (na prática, `play.html` vindo de `playerUrl`). Tenta `localStorage`, depois `sessionStorage`; quem recusa a gravação (ex.: cota cheia) tem o valor antigo apagado, se der, para não vencer a leitura seguinte; se ambos falham, vale só na página (sem erro). |
| escopo | origem (endereço) | Uma por origem do navegador: `http://localhost` no app; `http://<ip>:<porta>` na sala de outro aparelho (que recebe a escolha do app pela URL). |

Nunca é enviada ao host nem aos outros jogadores (FR-004); trocar não gera nenhuma requisição.

## SistemaEscuro (derivado)

`systemDark: true | false | null`, lido nesta ordem:

1. `window.__juntaaiSystemDark` (booleano injetado pelo app Android antes dos scripts da página);
2. `matchMedia('(prefers-color-scheme: dark)').matches` (se `matchMedia` existir);
3. `null` (sem informação: Android 8 e 9, navegadores antigos).

Atualizado por `matchMedia` › `change` e por `juntaai:systemtheme` (`detail.dark`, do app).

## TemaEfetivo (derivado)

`resolveTheme(preference, systemDark)`:

| `preference` | `systemDark` | Tema |
| --- | --- | --- |
| `light` | qualquer | `light` |
| `dark` | qualquer | `dark` |
| `auto` | `true` | `dark` |
| `auto` | `false` ou `null` | `light` (FR-007) |

Gravado em `<html data-theme>`; determina os tokens de cor, `color-scheme`, `theme-color` e, no app,
os ícones das barras do sistema.

### Transições

```text
            abrir página (theme-boot.js, antes da 1ª pintura)
                           │
                           ▼
   ┌──────────── TemaEfetivo = resolveTheme(pref, systemDark) ─────────────┐
   │                                                                       │
   │  setPreference(p)            sistema mudou                            │
   │  (toque na Aparência)        (matchMedia / juntaai:systemtheme)       │
   │        │                            │                                 │
   │        ▼                            ▼                                 │
   │  grava p; recalcula          pref = auto? → recalcula                 │
   │                              pref ≠ auto? → mantém (só atualiza       │
   │                                             "agora: …" da Aparência)  │
   │        │                            │                                 │
   │        └──────────┬─────────────────┘                                 │
   │                   ▼                                                   │
   │   tema mudou? → aplica (data-theme, color-scheme, theme-color),       │
   │                 dispara juntaai:themechange, JuntaAiTheme.postMessage │
   │   igual?      → nada                                                  │
   └───────────────────────────────────────────────────────────────────────┘
```

Nenhuma transição recarrega a página, toca em campos, na conexão SSE, na sala ou na partida (FR-006).

## TokenDeCor (novo, estilo)

| Campo | Tipo | Regras |
| --- | --- | --- |
| `nome` | `--<papel>` | Mesmo conjunto de nomes nos blocos escuro e claro (teste). |
| `escuro`, `claro` | cor CSS | Só cores da paleta da 004 (marinho, laranja, amarelo-sol, creme), tons derivados delas e as cores de apoio (menta, vermelho/coral, neutros); nenhuma cor de marca nova (FR-008). |
| `papel` | texto | Uso permitido (preenchimento, texto, borda, peça…), conforme [theme-tokens.md](./contracts/theme-tokens.md). |
| `par` | (frente, fundo, mínimo)? | Pares de contraste verificados: 4,5:1 para texto, 3:1 para texto grande, ícones, bordas necessárias e peças (FR-011, FR-014). |

Grupos: constantes de marca (invariantes), superfícies e texto, ações e estados, blocos por jogo,
tabuleiros/peças/lados, Bingo/cartela/celebração, invariantes (QR, leitor).

## ExcecaoDeCor (nova, lista fixa)

Arquivos ou trechos onde cor literal é permitida (FR-020): o trecho de tokens de `app.css`,
`theme-boot.js`/`theme.js` (fundo inicial e `theme-color`, iguais a `--bg`), QR (`qrSvg` e gerador
vendorizado), o `content` inicial de `<meta name="theme-color">` em `public/*.html` (igual a `--bg` escuro, sobrescrito pelo `theme-boot.js`), artes de marca (`public/icons/*.svg`, `public/games/*/icon.svg`), `manifest.webmanifest`
e recursos Android. A lista vive no teste e no contrato; aumentar a lista exige atualizar os dois.

## MensagemDeBarras (nova, app Android)

| Campo | Valores | Regras |
| --- | --- | --- |
| canal | objeto `JuntaAiTheme` (`addWebMessageListener`) | Disponível em qualquer origem da WebView do app. |
| corpo | `'light' \| 'dark'` | Outros valores ignorados. `light` → ícones escuros; `dark` → ícones claros, nas barras de status e de navegação. |
| quando | `initTheme()` e cada tema aplicado | Idempotente. |

## Preferências locais existentes (inalteradas)

`juntaai.name`, `juntaai.lastGame`, `juntaai.pid`, `juntaai.seenRooms` continuam como estão e
sobrevivem à atualização para 3.3.0 (SC-008). A 008 acrescenta a sua preferência de "Reduzir
animações" (`juntaai.reduceMotion`) como seção `movimento` da mesma janela Aparência
(`registerAppearanceSection`, ver SecaoDeAparencia abaixo), com chave própria; as duas chaves são
independentes.

## SecaoDeAparencia (compartilhada com a 008)

Mesmo modelo de [008 › data-model.md › SecaoDeAparencia](../008-animacoes/data-model.md):

| Campo | Tipo | Regras |
| --- | --- | --- |
| `id` | string | `tema` (esta feature), `movimento` (008). Único; registrar de novo substitui. |
| `order` | number | `tema` = 10, `movimento` = 20. |
| `render` | `() => Node` | Monta o conteúdo da seção a cada abertura da janela. |

A seção `tema` é a primeira; as demais seções registradas são montadas em ordem dentro de
`div.appearance-extra`.
