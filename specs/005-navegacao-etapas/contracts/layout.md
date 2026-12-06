# Contrato: layout (paisagem, "Jogar também", status da busca)

Referências: [research](../research.md) (Decisões 7–9), spec FR-009, FR-012, FR-013, SC-005/006.

## Tokens (`:root` em `public/css/app.css`)

| Token | Padrão | Faixa LS | Uso |
| --- | --- | --- | --- |
| `--topbar-h` | 69px | 53px | barra de status fixa do jogador, cálculos de altura de tabuleiro/cartela |
| `--bottombar-h` | 0px | conforme a tela | avisos (`.toasts`), `padding-bottom` de `main`, `scroll-margin-bottom` |

Nenhum CSS novo usa alturas fixas de outras barras (ex.: `69px`, `180px`, `176px`).

## Faixa de paisagem baixa (LS)

`@media (orientation: landscape) and (max-height: 500px)`, presente em `app.css`,
`games/bingo/style.css` e `games/velha/style.css`. Layout essencial não depende de `:has()`
(WebViews antigas ignoram): usar classes definidas por JS (ex.: `has-board` posta por `match-ui.js`).

Garantias por tela em LS (verificadas pelo E2E):

1. Sem estouro horizontal (`scrollWidth <= clientWidth`).
2. Barras fixas/aderentes visíveis somam ≤ 25% da altura.
3. Ação principal visível sem rolar: Início (`#create-room`, `#join-room`), Criar
   (`#confirm-create`), entrada do jogador (botão Entrar), host Bingo ("Sortear número"), janelas
   (botão principal), seletor (lista), leitor de QR (cancelar).
4. Jogo: Bingo do jogador — cartela inteira **e** BINGO! visíveis juntos (células ≥ 44 px com topo
   de 53 px); Jogo da Velha — tabuleiro inteiro e status visíveis juntos.
5. Alvos de toque ≥ 44 px (constituição II).

## Visão de jogo do host ("Jogar também")

- Classe `in-game` na página do host só enquanto a visão de jogo está montada.
- Em `in-game`: página com altura da tela (`100vh`, depois `100dvh`), `overflow: hidden`; topo,
  barra do jogo e abas fixos; `.host-pane` e `.host-play-pane` são os **únicos** contêineres de
  rolagem, cada um no seu espaço (`overflow-y: auto; overscroll-behavior: contain; min-height: 0`).
- `.host-play-pane` com `isolation: isolate`: nada de dentro pinta por cima do topo, da barra do
  jogo ou das abas. Barras aderentes do jogo embutido usam `top: 0` relativo à área.
- Cada área guarda sua posição de rolagem ao trocar de aba.
- `in-game` é controlada por uma função única que envolve toda troca de conteúdo da página do host
  (lobby, sala encerrada, chave, erro): fora da visão de jogo, a página volta à rolagem normal.
- Em LS: topo compacto + **uma** linha com a barra do jogo e as abas (título com reticências, botões
  só ícone, abas na mesma linha), somando ≤ 90 px a 360 px de altura (cumpre os 25%).
- Garantia (E2E): rolando cada área até o fim, em 360×740, 740×360, 412×915, 800×1280 e 1280×800,
  `elementsFromPoint` sobre topo/barra/abas nunca devolve um nó de dentro das áreas, as áreas não se
  intersectam e a página não rola (`scrollHeight <= innerHeight`).
- Sobreposições fixas (janelas, avisos, celebração do Bingo) ficam fora da área isolada.

## Criar sala

- A grade rola junto com a página; o botão de confirmar fica numa barra fixa embaixo.
- Garantia (E2E, catálogo simulado com 12 jogos a 360×740): ≥ 2 colunas, grade ≤ 3 alturas de tela,
  `#confirm-create` visível.

## Status da busca e cartões de sala

- Colunas da central com `minmax(0, 1fr)`; cartões com `min-width: 0`; título com reticências.
- `.search-status`: uma linha (erro até 2 linhas), plural correto, `role="status"`.
- Dicas em `<details>` recolhível; cabeçalho do painel quebra linha ou mostra só o ícone de
  atualizar abaixo de 360 px.
- Garantia (E2E, com o app simulado): nome de sala de 40 caracteres a 320 px sem estouro horizontal.

## E2E

`tests/e2e/layout.mjs` (fora do `npm test`; nunca `*.test.mjs`) visita `/central`, `/host` e `/` no
host Node; os estados só do app (lista de salas, status, `#room-name`) usam um app simulado
(`window.Capacitor` + `LocalServer` falso, `/api/room` por `page.route`). Capturas em
`tests/e2e/out/` (ignorada pelo git).
