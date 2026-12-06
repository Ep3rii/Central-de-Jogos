# Research: Animações na interface e nos jogos

Levantamento no código da 3.2.2 (`public/css/app.css`, `public/games/*/style.css`,
`public/games/*/client.js`, `public/js/central*.js`, `match-ui.js`, `ui.js`, `player.js`, `host.js`,
`net.js`, `picker.js`, `tests/e2e/layout.mjs`) e nas specs [003](../003-jogos-classicos/spec.md),
[004](../004-identidade-juntaai/spec.md), [005](../005-navegacao-etapas/spec.md),
[006](../006-polimento-central/spec.md) e [007](../007-tema-claro-escuro/spec.md).

## Estado atual (o que já se move na 3.2.2)

| Onde | Como | Problema frente à spec |
| --- | --- | --- |
| Radar de Entrar, balanço/pulo do mascote, onda do Início | `@keyframes juntaai-*` dentro de `@media (prefers-reduced-motion: no-preference)` | Só respeita o aparelho (sem opção do app); durações soltas. |
| Bola do Bingo (`ball-pop` 550–600 ms), carimbo (`dab` 180 ms), BINGO! pronto (`ready` infinito), `pulse`, confete (`fall` 2–3,5 s + 0,6 s de atraso) | CSS do jogo, fora de `no-preference` (só o bloco global `reduce` encurta para 0,001 ms) | Celebração fica 6 s na tela (> 3 s); confete com 6 cores fixas fora da paleta; a bola anima na **primeira pintura** (`lastCurrent` começa `undefined`), ou seja, repete ao reconectar. |
| Jogo da Velha: `velha-pop` 220 ms, `velha-win` 900 ms × 2 | CSS + diferença `shown`/`fresh` no cliente (primeira pintura não anima) | Vitória pisca 1,8 s em repetição; transição de `background-color`. |
| Toasts (`rise` 200 ms + `.out` 300 ms), seletor (`picker-*` 180–220 ms, com `forwards`), `fade` 150 ms | CSS | Durações próprias; ok nos limites. |
| Selo de jogo selecionado (`juntaai-pop` 220 ms) e troca de fase de Entrar (`juntaai-fade-in` 280 ms) | CSS em `no-preference` (006) | Durações soltas; nomes fora do prefixo `motion-`. |
| Caixa de seleção `label.check input` (`background-color`, `border-color`) | `transition` | Cor (FR-003). |
| Botões (`transform 0.08s, filter, background`), cartões (`border-color`, `box-shadow`), Bingo (`background 0.3s`) | `transition` | Cor, filtro e sombra não são `transform`/`opacity` (FR-003). |
| Pensando do computador (`match-think` 1 s infinito) | CSS em `no-preference` | Ok (laço permitido, FR-006). |
| Troca de etapa da central, lobby, ida para o jogo | `fill()` troca o conteúdo na hora | Sem movimento (P19). |

Ninguém mais anima por JS; não há biblioteca de terceiros.

## Decisão 1 — Técnica: Web Animations API para movimentos disparados, CSS só para pressão e laços

- **Decision**: todo movimento disparado por um evento (troca de etapa, item novo, jogada, sorteio,
  resultado) usa `Element.animate()` através de `public/js/motion.js`. CSS fica com: pressão
  (`:active`, uma transição de `transform`/`opacity`), laços de espera/atenção (`@keyframes motion-*`:
  radar, mascote esperando/procurando, pensando, BINGO! pronto) e transições de `opacity` de estado
  (empate esmaecido). Todos com durações por token.
- **Rationale**: a WAAPI é nativa (constituição IV), permite **interromper** (`cancel()`/`finish()`,
  FR-007), dar um **nome** à animação (`id`, lido pelos testes em `document.getAnimations()`),
  calcular durações em tempo de execução (queda proporcional à distância, sequência de viradas) e
  decidir **antes** se vai animar (reduzir, suspensão). A WebView do app é Chromium atualizável pela
  loja (Android ≥ 8, `minSdkVersion` 26) e os navegadores móveis atuais suportam `animate`,
  `Animation.finished` e `getAnimations`; sem a API (navegador muito antigo), `motion.js` simplesmente
  não anima — o estado final já está no DOM (Decisão 2), então nada quebra.
- **Alternatives considered**: só classes CSS + `animationend` (sem duração calculada, difícil
  interromper e repetir a mesma classe, eventos perdidos quando o elemento sai); laço próprio com
  `requestAnimationFrame` (mais código, roda no thread principal); biblioteca de animação vendorizada
  (dependência e licença para algo que a plataforma já faz).

## Decisão 2 — "Estado final primeiro": a animação nunca segura o estado

- **Decision**: toda atualização aplica primeiro o estado recebido do host no DOM (texto, classes,
  `disabled`, `aria-*`) e só então anima **a partir de** uma aparência invertida (deslocado,
  transparente, menor) **até** a aparência normal. Keyframes nunca usam `fill: 'forwards'`; o último
  quadro é sempre a aparência natural do elemento. Animações com atraso (sequências, linha
  vencedora, viradas) usam `fill: 'backwards'`, para que o primeiro quadro valha durante o atraso
  (sem o elemento aparecer, sumir e entrar de novo); `fill: 'forwards'` e `'both'` nunca são usados.
  Consequências:
  - interromper = `cancel()` → o elemento já está no estado final (FR-007);
  - um toque durante a animação vale no primeiro toque, pois o elemento real já está no lugar e com
    os ouvintes (FR-005);
  - a latência da jogada (SC-001 da 003, SC-005) não muda: a casa já tem a marca no quadro em que a
    visão chega; a animação é decorativa;
  - leitores de tela leem o estado final de imediato.
- **Saídas** (sair, capturar, a face antiga de virar/revelar, a etapa anterior da central): o
  elemento real sai do DOM na hora; um **fantasma** (`cloneNode`, `aria-hidden`, `inert`,
  `pointer-events: none`) é posicionado com `getBoundingClientRect()` numa camada fixa
  `div.motion-layer` (filha do `<body>`, `position: fixed; inset: 0; overflow: hidden`) e removido
  ao fim ou no cancelamento. Assim a saída não ocupa espaço no layout (FR-003), não cria rolagem
  horizontal (a camada recorta; FR-029) e não é anunciada de novo (fica fora de regiões `aria-live`).
- **Rationale**: FR-003, FR-005, FR-007, FR-013, SC-004, SC-005; é a técnica FLIP sem estado
  intermediário.
- **Alternatives considered**: animar e só depois aplicar o estado (atrasa o host e perde toques);
  manter o elemento antigo no fluxo até o fim (empurra o layout).

## Decisão 3 — Tokens e limites

- **Decision** (valores em `motion-core.js` e espelhados em `:root` no `app.css`; um teste garante a
  igualdade):

  | Token | Valor | Uso |
  | --- | --- | --- |
  | `--dur-press` | 80 ms | pressionar (retorno ≤ 100 ms) |
  | `--dur-fast` | 120 ms | saídas curtas, contador |
  | `--dur-base` | 200 ms | entradas, seleção, avisos |
  | `--dur-long` | 280 ms | etapas da central, troca para o jogo, destaques |
  | `--dur-game` | 320 ms | movimentos de peça típicos |
  | `--dur-game-max` | 600 ms | teto de um movimento/sequência de jogo |
  | `--dur-celebrate` | 2400 ms | confete + pulo; a sobreposição fecha sozinha em 3000 ms |
  | `--ease-enter` | `cubic-bezier(0.2, 0.8, 0.2, 1)` | entrar (desacelera) |
  | `--ease-exit` | `cubic-bezier(0.4, 0, 1, 1)` | sair (acelera) |
  | `--ease-move` | `cubic-bezier(0.4, 0, 0.2, 1)` | deslocar, virar |
  | `--ease-bounce` | `cubic-bezier(0.3, 1.45, 0.5, 1)` | saltar (bola, marca, carimbo) |
  | `--ease-fall` | `cubic-bezier(0.55, 0, 1, 0.45)` | cair (acelera como gravidade) |
  | `--ease-linear` | `linear` | contar tempo, queda do confete |

  Limites (`LIMITS`): `ui` 300 ms, `game` 600 ms, `celebrate` 3000 ms, `press` 100 ms,
  `list` 400 ms (lista inteira visível), `stagger` 40 ms por item. Os limites incluem o atraso
  (`delay + duration`).
- **Rationale**: dentro dos tetos da spec (Assumptions › Valores padrão), com folga de 20 ms em
  interface; 280 ms nas etapas é perceptível sem parecer lento em uso repetido.
- **Alternatives considered**: 150 ms em tudo (pouco perceptível para peças); 400 ms nas etapas
  (estoura o teto de 300 ms do dono).

## Decisão 4 — Reduzir animações: aparelho OU app, antes do primeiro quadro

- **Decision**:
  - Estado efetivo `resolveMotion({ osReduce, appReduce, hidden, suspended })` →
    `{ enabled, reason }`, com `reason ∈ 'os' | 'app' | 'hidden' | 'suspended' | null`; basta um pedir
    menos movimento (FR-010–FR-012).
  - `public/js/prefs-boot.js` (script **clássico**, síncrono, no `<head>` de `index.html`,
    `host.html` e `play.html`, antes do CSS pintar) lê `juntaai.reduceMotion` e
    `matchMedia('(prefers-reduced-motion: reduce)')` e grava `<html data-motion="reduce|full">`; ouve
    a mudança do ajuste do aparelho. Armazenamento indisponível → desligada, sem erro.
  - CSS: o bloco global existente de `prefers-reduced-motion: reduce` (durações 0,001 ms, uma
    iteração) passa a valer também para `:root[data-motion="reduce"]`. Os laços continuam
    declarados dentro de `@media (prefers-reduced-motion: no-preference)` **e**
    `:root[data-motion="full"]`. Com 0,001 ms, animações terminam na hora e `animationend` continua
    chegando para quem depende dele (seletor).
  - JS: `motion.play()` consulta `motionEnabled()` e, se desligado, não cria animação, não cria
    fantasma e resolve na hora (o estado final já está no DOM).
  - A opção do app grava `"1"` ou remove a chave e muda o atributo na hora (sem recarregar;
    US3 AS2); `onMotionChange()` avisa quem tem laços em JS (nenhum hoje).
- **Rationale**: FR-010–FR-013, SC-003; o mesmo padrão "antes do primeiro quadro" que a 007 precisa
  para o tema (FR-005 da 007) — o `prefs-boot.js` é o lugar natural para o tema também.
- **Alternatives considered**: só `@media` (não atende à opção do app); módulo ES no `<head>`
  (módulos são adiados e o primeiro quadro sairia com a preferência errada); `animation: none`
  global (quebra quem espera `animationend`).

## Decisão 5 — Onde fica a opção: folha "Aparência" compartilhada com a 007

- **Decision**: `public/js/appearance.js` cria o botão de ícone **Aparência** (alvo ≥ 44 px, nome
  acessível "Aparência") no cabeçalho do Início, da tela do jogador (`play.html`, também no
  navegador) e do painel do host, e abre uma folha (`modal()` existente) com **seções registradas**:
  `registerAppearanceSection({ id, order, render })`. A 008 registra `movimento` com o interruptor
  "Reduzir animações" (`input type="checkbox" role="switch"`, rótulo clicável de 44 px). A 007
  registra `tema` (Automático/Claro/Escuro) com ordem anterior. Quem chegar primeiro cria o módulo;
  quem chegar depois só registra a sua seção (Edge case "Feature 007 ainda não entregue").
  Com o ajuste do aparelho ligado: interruptor marcado e desabilitado, com a nota "O aparelho já pede
  menos movimento." (FR-012, US3 AS6).
- **Rationale**: FR-011 (mesmo lugar da escolha de tema, no app e no navegador); 007 Assumptions
  (controle Aparência no cabeçalho do Início, na tela do jogador e no painel do host); não cria uma
  terceira ação principal no Início (decisão da 006).
- **Alternatives considered**: interruptor solto no Início (concorre com as ações principais); tela de
  configurações própria (uma etapa a mais na navegação da 005).

## Decisão 6 — Sem replay: primeira pintura estática + suspensão

- **Decision**: duas regras complementares.
  1. **Primeira pintura**: todo componente que anima por diferença de estado guarda a última visão
     pintada e **não anima** quando não havia visão anterior (montagem, troca de mesa no mesmo
     cartão, troca de jogo). O Jogo da Velha já faz isso (`shown`/`fresh`); o Bingo passa a fazer
     (corrige o pulo da bola ao reabrir); `match-ui`, listas do lobby e salas de Entrar seguem a
     mesma regra (FR-008).
  2. **Suspensão**: `suspendMotion(ms)` desliga o movimento por um intervalo. Ao voltar a conexão
     (`setStatus('online')` depois de offline ou na primeira conexão), a suspensão vale **até o
     primeiro `state` recebido depois disso ser pintado**: quem pinta (`player.js`, `host.js`,
     `host-player.js`) chama `resumeMotion()` num `requestAnimationFrame` após aplicar esse estado;
     teto de 3000 ms para não ficar suspenso se o estado nunca vier. Assim, uma rede lenta (estado
     chegando depois de 800 ms) não faz a diferença de visão reanimar jogadas passadas. No
     `visibilitychange` para `visible`, sem queda de conexão, a suspensão é de 800 ms (se a conexão
     tiver caído, vale a regra anterior). Enquanto a página está oculta,
     o estado efetivo é `hidden` (nenhuma animação nasce e os laços CSS ficam pausados por
     `:root[data-visible="false"]`, FR-006).
- **Rationale**: FR-008, SC-008, edge case "Reconexão e retorno do segundo plano". Eventos (`ev`)
  não são reenviados pelo hub na reconexão (só o `state`), então celebrações não se repetem.
- **Alternatives considered**: o host marcar "eventos novos" com número de sequência (muda o
  protocolo, fora do escopo); comparar horários (relógios dos aparelhos divergem).

## Decisão 7 — Etapas da central com sentido

- **Decision**: `show(name)` em `central.js` passa a calcular o sentido com `stepDirection(from, to)`
  (`VIEWS` = início 0, criar/entrar 1; maior = avançar). A etapa nova entra com `entrar` a partir de
  `translateX(±24px)` e opacidade 0 (280 ms, `--ease-enter`); a anterior vira fantasma e sai com
  `sair` para o lado oposto (120 ms). `.central` recebe `overflow-x: clip` (com `hidden` de
  reserva). Um `pointerdown` em qualquer lugar da central, ou uma nova chamada de `show()`, cancela
  a transição em curso (US1 AS3). `popstate` e o "voltar" do Android usam o mesmo caminho, sempre
  com sentido "voltar"; o histórico da 005 não muda (só a pintura).
- **Rationale**: FR-014, US1 AS1–AS3; 24 px deixa claro o sentido sem varrer a tela inteira (menos
  custo e nenhum risco de rolagem).
- **Alternatives considered**: deslizar a largura toda (mais pesado, mostra fundo vazio em paisagem);
  View Transitions API (suporte desigual nas WebViews e navegadores dos jogadores).

## Decisão 8 — Listas: diferença por chave, FLIP e sequência curta

- **Decision**:
  - `listDiff(prevKeys, nextKeys)` → `{ entered, left, kept }` (puro).
  - `animateList(container, keyOf, rebuild)` (DOM): mede os itens antes, roda `rebuild()` (o
    `fill()` de hoje continua igual), mede depois; itens novos fazem `entrar`; itens que ficaram e
    mudaram de lugar fazem `deslocar` do lugar antigo (FLIP); itens que saíram viram fantasmas com
    `sair`. Uma chamada nova durante a anterior cancela tudo e recomeça a partir do estado atual —
    rajadas terminam ≤ 300 ms após a última mudança (FR-019, US4 AS3).
  - Primeira aparição de uma lista (grade de Criar, salas na fase `found`): `staggerDelays(n)`
    distribui atrasos de 40 ms por item, comprimidos para que `delay + 200 ms ≤ 400 ms` com qualquer
    `n` (o último item começa no máximo em 200 ms); itens já tocáveis desde o primeiro quadro
    (FR-017). Atualizações periódicas da lista de salas (a cada 8 s) só animam as salas novas.
  - Contador de jogadores: `destacar` (escala 1 → 1,15 → 1, 280 ms) só quando o número muda.
- **Rationale**: o lobby redesenha a lista inteira a cada `state` (`renderLobby`, `renderPlayers`);
  manter o `fill()` e medir em volta é a menor mudança.
- **Alternatives considered**: reescrever as listas como componentes com reconciliação (mais código
  em telas estáveis).

## Decisão 9 — Bingo

- **Decision**:
  - **Sorteio** (host e jogadores): a bola nova faz `entrar` com variante `saltar` (escala 0,4 → 1,
    opacidade 0 → 1, `--ease-bounce`, 450 ms); a bola anterior entra no histórico com `entrar` da
    esquerda (200 ms). Primeira pintura sem movimento; dois sorteios seguidos cancelam a animação
    anterior (FR-007).
  - **Marcar/desmarcar**: `selecionar` (escala 1,25 → 1, 160 ms) ao marcar; desmarcar com recuo
    (escala 0,9 → 1, 120 ms). A classe `marked` muda no mesmo toque (otimista, como hoje).
  - **Pronto**: o laço `motion-pulsar` (escala 1 → 1,06, 900 ms, alternado) só enquanto `.ready`.
  - **BINGO! confirmado**: `comemorar()` da biblioteca: mascote "comemorando" com pulo (560 ms) e
    confete de 36 peças nas cores do tema (`--confetti-1..4` = sol, laranja, creme, menta), quedas
    de 1,6–2,2 s com atraso ≤ 0,4 s (≤ 2,6 s); a sobreposição fecha sozinha em 3 s ou com um toque.
    Depois dela, o anúncio estático (faixa do vencedor, já existente) continua. Demais jogadores e
    host: só a faixa/anúncio com `entrar` + `destacar`, sem confete (US2 AS4).
  - **BINGO! recusado** (erro do `send('claim')`): `recusar` no botão (tremido 0 → −8 → 8 → −6 →
    6 → 0 px, 300 ms) junto do aviso.
  - **Reduzido**: bola, marca e faixa aparecem prontas; celebração vira a faixa estática com o
    mascote na pose "comemorando", sem confete (FR-013).
- **Rationale**: FR-022, FR-004 (celebração ≤ 3 s), FR-009 (sem as 6 cores fixas), SC-006 (menos
  peças de confete).

## Decisão 10 — Partidas por turnos e Jogo da Velha

- **Decision** (em `match-ui.js`, igual para todos os jogos de turnos; os tabuleiros só cuidam das
  peças):
  - **Jogada** (Velha): a casa nova faz `entrar` variante `pop` (escala 0,6 → 1, opacidade, 220 ms,
    `--ease-bounce`); a jogada do computador usa exatamente o mesmo caminho (FR-025). O `fresh` atual
    vira chamada à biblioteca; a classe `placed` e o `velha-pop` saem.
  - **Linha vencedora**: `destacar` em cada casa com atrasos 0/120/240 ms e 240 ms cada (fim em
    480 ms ≤ 600 ms); depois as casas ficam com a classe `win` estática (FR-023).
  - **Empate**: `.is-draw` (já existe) com opacidade 0,6 estática; o esmaecer é `entrar` variante
    `dim` (opacidade 1 → opacidade natural do elemento, 280 ms), pela biblioteca, para gerar o evento
    de teste como os demais momentos; a transição CSS de `opacity` sai.
  - **Sua vez**: `destacar` uma vez no `.match-turn` quando passa a ser a vez do jogador (mesma
    chave que hoje dispara a vibração); o texto continua a informação principal (FR-024, US2 AS8).
  - **Início da partida** (cartão novo ou mesa nova no cartão): o tabuleiro faz `entrar` (280 ms) e o
    assento de quem começa recebe `destacar`.
  - **Resultado** (motivos de `outcome.reason` da base de partidas): vitória normal ou por `resign` —
    pulo no `img.match-win-mascot` que já existe (`comemorar({ mascotEl, confetti: false })`, sem
    sobreposição, ≤ 600 ms); perdedor e `draw` sem celebração; `abandono` e `claimed` (adversário
    ausente por mais de 5 min) — texto do motivo + `destacar` no resultado, mascote parado, sem pulo
    nem confete (FR-027); `aborted` (encerrado pelo host) — nenhuma celebração, volta ao lobby com a
    transição normal.
  - **Revanche**: o tabuleiro antigo vira fantasma com `sair` (120 ms) e o novo faz `entrar`
    (280 ms); o assento de quem começa (invertido, FR-007a da 003) recebe `destacar`.
  - **Pensando**: laço `motion-aguardar` dos três pontos (já existe; passa a usar tokens).
  - **Painel do host com 2 ou mais mesas**: cada jogada só faz `destacar` curto no cartão da mesa
    (anel por `opacity` de um `::after`) e a marca da casa; transições de tabuleiro inteiro (início,
    revanche, linha em sequência) ficam estáticas nesse modo (edge case "Muitas mesas").
- **Rationale**: FR-023–FR-027, SC-005; o evento `moved` da 003 continua disponível mas não é
  necessário — a diferença de visão já identifica a casa nova, também para espectadores e host
  (FR-026).

## Decisão 11 — Biblioteca para os jogos 009–019

- **Decision**: além de entrar/sair/pressionar/selecionar/destacar/recusar/comemorar, a biblioteca
  traz (detalhes em [contracts/motion-api.md](./contracts/motion-api.md)):
  - `deslocar(el, from)`: FLIP da posição antiga para a nova; duração
    `slideDuration(casas) = min(400, 180 + 40 × casas)`; sem mudar o tamanho do tabuleiro.
  - `cair(el, rows)`: de cima da coluna até a casa; `dropDuration(rows) = min(500, 160 + 45 × rows)`,
    `--ease-fall`.
  - `virar(els, applyFace)`: cada peça 300 ms (escala X 1 → 0 no fantasma da face antiga, 0 → 1 na
    nova); `flipSchedule(n)` dá os atrasos com passo de 60 ms comprimido para que o total seja
    ≤ 600 ms.
  - `capturar(el)`: fantasma encolhe e some (240 ms).
  - `rolarDado(el)`: o número sorteado pelo host já está no DOM; o dado gira 2 voltas com leve escala
    (≤ 560 ms) e para nele — nenhum número falso aparece (US5 AS4).
  - `revelar(el, applyContent)`: como virar, para cartas/peças escondidas; só é chamado quando a
    **visão daquele assento** passa a mostrar o conteúdo (FR-028): o movimento nunca carrega dado que
    a visão não tem.
  - `contarTempo(bar, { endsAt, total })`: barra com `scaleX` linear até 0 no tempo restante (relógio
    do host convertido pela diferença informada na visão); o texto com os segundos continua sendo a
    referência; reduzido → barra só muda a cada segundo, sem transição.
- **Regra para os jogos**: usar só movimentos nomeados; um movimento novo entra na biblioteca (e no
  `MOTIONS`), com teste, antes de ser usado (FR-031).
- **Rationale**: FR-002, FR-031, US5.

## Decisão 12 — Cores do movimento vêm do tema

- **Decision**: keyframes só têm `transform` e `opacity` — nunca cor. Brilho, anel e confete são
  elementos/pseudo-elementos cuja cor vem de tokens (`--motion-glow: var(--highlight)`,
  `--motion-ring: var(--accent)`, `--confetti-1..4`). Trocar o tema no meio de uma animação troca a
  cor na hora (FR-009, edge case "Tema claro e escuro"). A troca de tema em si é instantânea (a 007,
  FR-022, permite até 200 ms, mas uma transição de cor violaria FR-003 desta feature).
- **Alternatives considered**: transição de cor nas trocas de tema (fora de `transform`/`opacity`).

## Decisão 13 — Migração dos CSS (FR-003, FR-032)

- **Decision**: removidas as transições de `filter`, `background`, `background-color`,
  `border-color`, `box-shadow` e `color` (o estado muda na hora; o movimento fica com escala/opacidade).
  Pressionar = `transform: scale(0.96)` + `opacity: 0.88` no próprio elemento (sem `filter` e sem
  pseudo-elemento: as casas do Bingo são botões e já usam `::after` para a marca). Keyframes
  renomeados para `motion-*` e reescritos com tokens; `velha-pop`, `velha-win`, `ball-pop`, `dab`,
  `pulse`, `ready`, `fall`, `rise`, `fade`, `picker-*`, `juntaai-*` somem ou viram `motion-*`.
  `motion-css.test.js` falha se algum CSS de `public/` tiver: propriedade animada fora de
  `transform`/`opacity`; duração literal fora dos tokens (exceto `0.001ms` do bloco reduzido);
  `infinite` fora da lista de laços permitidos (radar, mascote esperando/procurando, pensando,
  pulsar, onda do Início).
- **Rationale**: uma regra verificável por teste, em vez de revisão visual.

## Decisão 14 — Acessibilidade

- **Decision**: fantasmas com `aria-hidden="true"` e `inert`, fora de regiões `aria-live`;
  nenhuma animação move o foco; o conteúdo real entra uma vez no DOM (anunciado uma vez, como hoje).
  Celebrações mantêm `role="alert"` só na sobreposição (uma vez). O interruptor tem rótulo, estado e
  nota descritiva (`aria-describedby`).
- **Rationale**: edge case "Leitores de tela".

## Decisão 15 — Verificação

- **Decision**:
  - `node --test`: `motion-core.test.js` (tokens = `:root` do CSS; todo `MOMENTS[i].motion` existe em
    `MOTIONS`; `maxMs` dentro de `LIMITS` da categoria; keyframes de `MOTIONS` só com
    `transform`/`opacity`/`offset`/`easing`; `staggerDelays` ≤ 400 ms para n = 1..200;
    `dropDuration` ≤ 500; `flipSchedule` ≤ 600; `slideDuration` ≤ 400; `listDiff`; `stepDirection`),
    `motion-prefs.test.js` (`resolveMotion` em todas as combinações; leitura com armazenamento que
    lança) e `motion-css.test.js` (Decisão 13).
  - E2E (suíte `movimento` em `tests/e2e/layout.mjs`): um script de início registra os eventos
    `juntaai:motion` (`{ name, moment, duration, delay }`) e consulta `document.getAnimations()`;
    percorre o catálogo `MOMENTS` com host + 2 jogadores (2 contextos) para SC-001, SC-002 e SC-004;
    repete com `reducedMotion: 'reduce'` e com `juntaai.reduceMotion = "1"` exigindo 0 eventos e 0
    animações em execução 50 ms depois de cada troca (SC-003); mede o tempo jogada → marca no outro
    contexto (< 1 s, SC-005); amostra `scrollWidth` durante animações em 320×640 e 568×320 (SC-007);
    reconecta com `context.setOffline` e simula retorno do segundo plano sem eventos de jogada
    repetidos (SC-008); com a CPU desacelerada 4× (CDP `Emulation.setCPUThrottlingRate`), mede os
    intervalos de `requestAnimationFrame` durante as transições (média ≥ 55 quadros/s, nenhum
    > 100 ms; indicativo para SC-006). A tela de amostras da US5 é montada pelo E2E dentro de uma
    página servida (importa `/js/motion.js` e cria elementos de teste) — nada vai para o APK.
  - Manual: emulador, atualização por cima e 2 aparelhos reais (SC-006 no aparelho intermediário do
    dono, SC-009).
- **Rationale**: FR-030; mesma divisão das 005/006 (lógica no `npm test`, navegador no E2E).

## Decisão 16 — Versão e ordem de entrega

- **Decision**: versão **3.4.0** — a 007 fixou a 3.3.0 (FR-026 dela, `versionCode` 16) e a ordem
  prevista é P16 (tema) antes de P19 (animações); `versionCode` = anterior + 1 (17 depois da 3.3.0).
  Se o dono decidir publicar a 008 antes, ela não toma a 3.3.0 por conta própria: a troca é decidida
  no release, registrada no `PENDENCIAS.md` e aplicada às duas specs juntas. Assinada com a
  chave fixa, instalando por cima e preservando `juntaai.name`, `juntaai.lastGame` e a preferência
  de tema (FR-033). Se a 007 ainda não existir, as cores vêm dos tokens da 004 (`--highlight`,
  `--accent`, `--cream`, `--ok`), que a 007 depois redefine por tema sem mudar nomes usados aqui.
- **Rationale**: Assumptions › Ordem de entrega.
