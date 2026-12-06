# Research: Navegação em etapas e correções de layout

Levantamento feito no código da 3.1.0, com reprodução no navegador (Node host + Chromium
headless, viewports 320×640 a 1280×800 e paisagem 640×360, 740×360 e 915×412). Referências de
linha são da 3.1.0.

## Decisão 1 — Três etapas numa mesma página, guiadas pelo histórico

- **Decision**: a central (`index.html` / `/central`) continua uma página só, com três visões
  (`inicio`, `criar`, `entrar`). Abrir Criar/Entrar faz `history.pushState({juntaaiView})` sem mudar
  a URL; `popstate` mostra a visão de `history.state`; "Criar sala" confirma com `location.replace`
  para o host (substitui a entrada Criar, então o "voltar" do host cai no Início); entrar numa sala
  usa `location.href` (o "voltar" do navegador volta para Entrar).
- **Rationale**: o ciclo da busca (NSD), os ouvintes do plugin, o `pagehide`/`pageshow` e o "voltar"
  do Android ficam num lugar só; não precisa de rotas novas no host Node nem no app; troca de etapa
  sem piscar a página. Verificado no Chromium: `pushState` + `location.replace` deixa o Início
  embaixo; a volta do jogador restaura `history.state = {juntaaiView:'entrar'}`.
- **Alternatives considered**: páginas separadas (`criar.html`, `entrar.html`) — duplicaria a
  montagem dos ouvintes do plugin e do "voltar" em cada página, exigiria rotas novas no Node e no
  Capacitor e pisca a tela a cada etapa. Hash (`#criar`) — polui o endereço compartilhável e mistura
  com os links `?aviso=`.

## Decisão 2 — "Voltar" do Android decide pelo `history.state`, nunca por `canGoBack`

- **Decision**: com um ouvinte `backButton` registrado, o Capacitor **não** chama
  `webView.goBack()` (AppPlugin `handleOnBackPressed`). O ouvinte da central decide, em ordem:
  leitor de QR aberto → fecha; janela (`.modal-overlay`/seletor) aberta → envia Escape; visão ≠
  início → `history.back()` (com trava contra toque duplo até o `popstate`); início →
  `minimizeApp()` (ou `exitApp()`). A seta "voltar" da tela faz `history.back()` se
  `history.state?.juntaaiView` existe; senão `replaceState(null)` + mostrar início (cobre visão
  restaurada sem entrada empilhada).
- **Rationale**: `canGoBack` fica verdadeiro depois de idas e voltas ao jogador (entradas antigas
  deixadas pelo `location.replace` de `player.js`), então decidir por ele faria o "voltar" do Início
  navegar para páginas velhas em vez de minimizar.
- **Alternatives considered**: deixar o Capacitor tratar (sem ouvinte) — o app nunca minimiza no
  Início e o leitor de QR não fecha.

## Decisão 3 — Lógica sem DOM em módulos testáveis

- **Decision**: `public/js/central-nav.js` (puro): `viewFromState`, `backAction`, `canProceed`,
  `commitName`, `suggestedRoomName`, `finalRoomName`, `initialGame`, `createTarget`,
  `searchStatusText`, `playersText`. `public/js/rooms-discovery.js`: `createDiscovery({server,
  listen, fetch, timers, isVisible, onChange, probe})` com `start/stop/restart/rooms/knownNames`
  (`probe: false` = só nomes anunciados, sem sondar) e a lógica atual de
  sondagem (`/api/room` com 3 s, `seq`, 3 falhas removem, atualização a cada 8 s), injetável para
  `node --test` com plugin e `fetch` falsos. `central.js` vira a casca (montagem, roteador, ouvintes).
- **Rationale**: a constituição (VI) pede testes com `node --test`; `central.js` importa módulos que
  exigem DOM e hoje não tem teste nenhum.
- **Alternatives considered**: testar só por E2E — lento, frágil e fora do `npm test`.

## Decisão 4 — Busca: lista completa só em Entrar; Criar faz uma busca curta só de nomes

- **Decision**: a lista de salas por perto (com sondagem `/api/room`) roda só enquanto Entrar está
  aberta e visível; volta a zero ao reabrir. Criar, no app, roda uma busca curta (~3 s) só de nomes
  anunciados (sem sondar), para sugerir "Sala de <nome>" sem repetir; os nomes da última sessão de
  Entrar ficam em `sessionStorage` (`juntaai.seenRooms`). A sugestão é recalculada enquanto o usuário não editou o campo, e
  o nome final passa por `uniqueRoomName` ao confirmar. O contador " · N por perto" do botão do
  início sai (exigiria busca no início).
- **Rationale**: resolve o conflito entre FR-004 (evitar nomes já vistos) e FR-008 (busca só em
  Entrar): sem nomes da rede, o NSD renomearia o anúncio ("… (2)") e os jogadores veriam dois títulos
  iguais vindos de `/api/room`.
- **Alternatives considered**: busca contínua no início (gasta bateria e polui); ignorar a rede na
  sugestão (títulos duplicados).

## Decisão 5 — Nome da sala só no app

- **Decision**: o campo "Nome da sala" aparece só no app. No navegador servido por um host Node, a
  tela Criar mostra só a grade e o host Node segue com o nome dele (o hub Node não recebe nome de
  sala, `server/app.js:111`).
- **Rationale**: um campo sem efeito confunde. Levar o nome ao host Node fica fora do escopo.

## Decisão 6 — Nome do usuário: saudação + edição, salvo ao confirmar

- **Decision**: com nome salvo, cabeçalho "Olá, <nome>" + botão lápis (≥ 44 px, `aria-label`
  "Editar nome"); sem nome, o campo aparece aberto, com os dois botões inativos e a dica "Digite seu
  nome para continuar". Confirmar (Concluir/Enter ou perder o foco) salva com `commitName`: vazio
  mantém o anterior; até 20 caracteres (contando caracteres, não bytes). Chave `juntaai.name`
  inalterada.
- **Rationale**: decisão do dono do produto; evita gravar a cada tecla um nome pela metade.

## Decisão 7 — Status da busca e cartões de sala: correção da causa

- **Decision**: a quebra vem de um "estouro de grade": `.central` usa uma coluna implícita `auto` e o
  título do cartão de sala é `white-space: nowrap` dentro de um botão; títulos com 27+ caracteres a
  320 px (31+ a 360 px) alargam a página inteira. Correção: colunas `minmax(0, 1fr)` e
  `min-width: 0` nos cartões (reticências passam a funcionar); status numa classe própria
  `.search-status` (uma linha, erro limitado a 2 linhas com o texto completo acessível), plural
  correto ("1 sala encontrada" / "N salas encontradas"), sem "Procurando…" junto do estado vazio,
  dicas recolhíveis (`<details>`) e cabeçalho do painel que quebra linha ou vira só ícone abaixo de
  360 px.
- **Rationale**: nomes de sala chegam a 40 caracteres + " (n)", então o estouro é comum (falharia o
  SC-005).

## Decisão 8 — "Jogar também": casca em coluna com uma rolagem por área

- **Decision**: na visão de jogo do host, a página vira uma casca em coluna com altura da tela
  (`height: 100vh; height: 100dvh`, `overflow: hidden`): topo, barra do jogo e abas fixos (`flex:
  none`) e cada área (`.host-pane`, `.host-play-pane`) com sua própria rolagem (`overflow-y: auto`,
  `overscroll-behavior: contain`, `min-height: 0`). Lado a lado (≥ 1100 px) com `align-items:
  stretch`. O lobby e as telas de entrada continuam com a rolagem normal da página (classe
  `in-game` ligada só na visão de jogo).
- **Causa da sobreposição (reproduzida)**: (1) `.claim-bar` do Bingo mantém `z-index: 20`
  (`bingo/style.css:438`) e, como item de um contêiner flex, cria contexto de empilhamento mesmo
  estático no painel embutido — o BINGO! pinta por cima da barra de status fixa (z 5) e do topo
  (z 10); (2) tudo rola numa rolagem só: lado a lado, rolar o painel arrasta a jogada; nas abas, abas
  e barra do jogo somem sob o topo e a posição de rolagem vaza entre abas; (3) a barra de status usa
  `top: calc(69px + …)` fixo, que quebra quando o topo muda de altura.
- **Correções diretas**: `z-index: auto` e `isolation: isolate` na área embutida; barra de status do
  painel embutido fixa no topo da própria área (`top: 0`), nunca 69 px; regra de avisos do Bingo
  embutido não empurra os avisos do host; `.log` do Bingo sem rolagem própria dentro do painel.
- **Alternatives considered**: só ajustar `z-index` — resolve o desenho por cima, mas não a rolagem
  acoplada nem as abas que somem.

## Decisão 9 — Paisagem: uma faixa de altura baixa e tokens de altura

- **Decision**: uma faixa `@media (orientation: landscape) and (max-height: 500px)` (abreviada LS) em
  `app.css`, `bingo/style.css` e `velha/style.css`; tokens `--topbar-h` (69 px; 53 px em LS) e
  `--bottombar-h` substituem as alturas fixas espalhadas (`69px` da barra de status, avisos em
  180/124/100 px, `padding-bottom: 176px`, `scroll-margin-bottom: 180px`). Em LS:
  - topo compacto (≤ 53 px, botões de 44 px);
  - Início em 2 colunas (marca e nome à esquerda, os dois botões à direita, sem barra fixa);
  - Criar com barra de confirmar de um botão (~68 px);
  - Entrar com a lista de salas ao lado de QR + endereço (≥ 640 px de largura);
  - entrada do jogador com marca ao lado do formulário (botão "Entrar" acima da dobra);
  - lobby do host com QR (limitado pela altura) ao lado da lista;
  - Bingo do host com bola limitada pela altura (`34dvh`) e "Sortear número" visível;
  - **Bingo do jogador em 2 colunas**: cartela dimensionada pela altura à esquerda, bola + BINGO! à
    direita (cartela e BINGO juntos, células ≥ 44 px com topo de 53 px);
  - Jogo da Velha (jogador, host e painel embutido) com tabuleiro ao lado das informações, dimensionado
    pela altura;
  - janelas com ação principal sempre visível (rodapé fixo na janela), seletor como cartão
    centralizado, avisos no canto superior direito, leitor de QR com painel lateral;
  - recuos de área segura aplicados uma vez (remove o duplicado em `.central`) e nas laterais da
    barra do BINGO e das janelas.
- **Rationale**: hoje todos os pontos de quebra são por largura; um celular deitado recebe o layout de
  retrato esticado: barras fixas somam 45–57% da altura e cartela/tabuleiro ficam abaixo da dobra.
  Sem estouro horizontal medido em paisagem — o problema é vertical.
- **Alternatives considered**: esconder o topo durante o jogo (fica como recurso de reserva se, no
  aparelho real, as células do Bingo caírem abaixo de 44 px); `:has()` para o layout essencial (evitado
  — WebViews antigas ignoram; usar classes definidas por JS).

## Decisão 10 — Rotação e teclado

- **Decision**: a Activity não é recriada na rotação (`configChanges` no manifesto), então basta não
  reconstruir visões em `resize`. O rascunho (nome da sala, jogo, campo editado) vai em
  `history.replaceState` a cada mudança (sobrevive a recarga e bfcache). Correção: o "maior altura
  vista" do `visualViewport` (que esconde a barra fixa com o teclado aberto) passa a ser reiniciado
  quando a largura muda — hoje, depois de girar, `body.typing` pode ficar preso e esconder a barra.

## Decisão 11 — Verificação

- **Decision**: testes `node --test` para `central-nav.js` e `rooms-discovery.js`; script E2E
  (Playwright, fora do `npm test`) com as asserções: sem estouro horizontal; barras fixas ≤ 25% da
  altura; ações principais visíveis no topo da tela; cartela/tabuleiro e ação juntos em paisagem; áreas
  roláveis sem interseção (FR-012); estado mantido ao girar (FR-014); nome de sala de 40 caracteres a
  320 px. Capturas para o SC-005. Depois, emulador (S10e e Tab) e 2 aparelhos reais (SC-007).
