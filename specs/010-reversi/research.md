# Research: Reversi

Escopo: o Reversi como terceiro jogo de turnos sobre a base de partidas da 3.1.0
([003 › research](../003-jogos-classicos/research.md), Decisões 1–10). As decisões da 003 continuam
valendo; abaixo só o que é próprio do Reversi.

## Decisão 1 — Nada muda na base de partidas

- **Decisão**: o Reversi é só um módulo de regras (`public/core/games/reversi.js`) + cliente
  (`public/games/reversi/`). Nenhuma extensão do contrato `turn-rules.md` nem do `match-ui.js`.
- **Motivo**: a base já tem tudo o que o Reversi precisa: `turn(state)` pode devolver o mesmo
  assento duas vezes seguidas (o `cpu.schedule` é chamado depois de cada jogada e olha
  `match.turn`, então o computador joga de novo quando o humano passa); `viewFor(state, seat)` é
  montado por destinatário (casas válidas só para quem está na vez); `seatLabels` dá "Pretas" e
  "Brancas" ao "Sua vez (Pretas)" e ao resultado; a revanche troca os jogadores de assento, logo
  troca as cores (assento 0 = pretas = quem começa).
- **Alternativas**: (a) ação `pass` explícita do jogador — exigiria um toque impossível de evitar
  e contraria FR-009 ("sem ação do jogador"); (b) passe controlado pela base com um gancho novo
  `rules.autoPass` — mudança na base sem necessidade, já que o passe é determinado pelo estado.

## Decisão 2 — Representação do tabuleiro e coordenadas

- **Decisão**: `cells` é um vetor de 64 posições, linha a linha, de cima para baixo; cada casa vale
  `0` (pretas, assento 0), `1` (brancas, assento 1) ou `null`. Coordenada `índice = (linha − 1) × 8 +
  coluna`, com colunas a–h = 0–7 e linhas 1–8 de cima para baixo (notação usual do jogo). Assim
  d4 = 27, e4 = 28, d5 = 35, e5 = 36: brancas em 27 e 36, pretas em 28 e 35 (FR-004). Jogada:
  `{ cell: 0..63 }`, mesmo formato do Jogo da Velha.
- **Motivo**: estado pequeno e serializável (a base manda um retrato a cada mudança), fácil de
  testar e de copiar na busca da IA; o mesmo formato de jogada do Jogo da Velha simplifica o
  cliente.
- **Alternativas**: bitboards de 64 bits (dois `BigInt` ou quatro inteiros de 32 bits) — mais
  rápidos na IA, mas o estado vai ao cliente como JSON e a legibilidade dos testes cai; ficam como
  otimização interna da IA, se a medição do difícil pedir (Decisão 6).

## Decisão 3 — Passe automático e fim de partida dentro de `applyMove`

- **Decisão**: `applyMove(state, seat, move)` coloca a peça, vira as peças (Decisão 4) e decide a
  vez seguinte:
  1. se o adversário tem jogada → `next = adversário`, `pass = null`;
  2. senão, se o próprio jogador tem jogada → `next = seat` e `pass = { seat: adversário, ply }`
     (o adversário passou; o aviso fica até a jogada seguinte);
  3. senão → partida termina: `end = 'full'` (64 peças), `'wipeout'` (uma cor sem peças) ou
     `'blocked'` (casas vazias, ninguém joga — inclui "dois passes seguidos").
  `outcome(state)` lê `end` e as contagens. A posição inicial sempre tem jogada para as pretas, então
  `init` nunca passa.
- **Motivo**: o passe é consequência do estado, não uma escolha; resolvê-lo junto com a jogada faz o
  passe acontecer mesmo com o jogador desconectado (spec › Edge Cases), sem timer e sem toque, e o
  "dois passes seguidos" vira fim imediato. `ply` (número de jogadas feitas) distingue um passe novo
  de um antigo para o aviso e para os leitores de tela.
- **Alternativas**: passar a vez só quando o jogador abre a tela — dependeria de conexão; esperar
  um tempo antes de passar — atrasa a partida sem ganho.

## Decisão 4 — Viradas

- **Decisão**: para a casa jogada, percorrer as 8 direções; em cada uma, acumular peças adversárias
  contíguas e só confirmar a sequência se ela terminar numa peça do jogador antes de casa vazia ou da
  borda. As peças viradas são a união das sequências confirmadas, calculadas uma vez a partir do
  tabuleiro **antes** da jogada (sem cadeia, FR-007). A mesma função gera `legalMoves` (casa vazia
  com pelo menos uma virada) e a prévia `flips` de cada jogada válida, o que garante a coerência
  testada em FR-032.
- **Mensagens de recusa** (FR-008), curtas e em pt-BR: "A partida já terminou.", "Não é a sua vez."
  (já da base), "Escolha uma casa do tabuleiro.", "Essa casa já está ocupada.", "Essa jogada não
  vira nenhuma peça.".

## Decisão 5 — Visão por assento: casas válidas e prévia vêm do host

- **Decisão**: `viewFor(state, seat)` devolve para todos: `cells`, `next`, `counts`, `last`
  (`{cell, flips}` da última jogada), `pass`, `end`. Somente quando `seat === next` e a partida não
  terminou, a visão inclui `moves: [{ cell, flips: [..] }]`. A visão pública (`seat = null`) e a do
  adversário nunca trazem `moves` (FR-014).
- **Motivo**: princípio I (o cliente não recalcula regras; a prévia é a do host, então a prévia
  sempre coincide com o resultado) e FR-014 (marcas só no aparelho de quem joga). O tamanho é
  pequeno (no máximo ~30 jogadas com poucas viradas).
- **Alternativas**: o cliente importar `reversi.js` e calcular as jogadas — duplicaria a autoridade
  e abriria espaço para divergência entre prévia e resultado.
- **IA**: `ai.choose` lê `viewFor(state, seat)` (o tabuleiro é público; FR-027), como no Jogo da
  Velha.

## Decisão 6 — Computador: algoritmos dos três níveis

Avaliação comum (do ponto de vista de quem joga), escrita pelo projeto:

- **Tabela posicional** simétrica: cantos +100; casas vizinhas do canto na diagonal (X) −50; vizinhas
  do canto na borda (C) −20; demais bordas +5 a +10; casas internas −2 a +1. Uma casa X ou C deixa de
  ser penalizada quando o canto correspondente já está ocupado pelo mesmo jogador.
- **Mobilidade**: `10 × (jogadas minhas − jogadas dele) / (jogadas minhas + jogadas dele + 1)`.
- **Cantos**: `25 × (cantos meus − cantos dele)`.
- **Fim de partida**: posição terminal vale `±10 000 + diferença de peças` (vitória/derrota) ou `0`
  (empate).

Níveis (todos usam só o `random` injetado; desempate por sorteio entre as jogadas de mesmo valor):

- **Fácil**: em 60% das vezes, jogada legal sorteada; em 40%, a jogada que **vira mais peças**
  (gulosa, estrategicamente fraca: entrega cantos e mobilidade). Nunca procura cantos de propósito.
  Iniciantes que seguem as casas marcadas vencem com frequência (US2, cenário 5).
- **Médio**: busca de **2 meios-lances** (minha jogada + melhor resposta dele) só com a tabela
  posicional; entre as jogadas a até 3 pontos da melhor, sorteia (variedade).
- **Difícil**: negamax com **poda alfa-beta em aprofundamento iterativo** (profundidade 1, 2, 3 … até
  8), ordenação de jogadas por cantos primeiro e pela profundidade anterior, avaliação completa
  (tabela + mobilidade + cantos); com **≤ 12 casas vazias**, tenta resolver o final de forma exata
  (diferença final de peças). Limite de **40 000 nós por decisão**: vale a melhor jogada da última
  profundidade completa (ou a do final exato, se terminou). O passe entra na busca como um nó sem
  jogada.
- **Por que orçamento de nós e não de tempo**: `ai.choose(state, seat, level, random)` não recebe
  relógio, e um limite em nós é determinístico (mesma semente → mesma partida nos testes) e
  proporcional ao tempo em qualquer aparelho. O valor de 40 000 é calibrado na implementação para
  ficar ≤ 600 ms no aparelho host de referência (≈ 4× o tempo medido em Node no computador de
  desenvolvimento); com o atraso natural máximo de 900 ms, a resposta fica ≤ 1,5 s (FR-025).
- **Se a ordenação dos níveis não atingir 70%** na série completa, o ajuste depende do par que falhou
  (o fácil nunca fica mais forte e o difícil nunca passa do teto de tempo):
  - **difícil × médio** (ou difícil × fácil): primeiro aumentar o orçamento do difícil até o teto de
    tempo; se não bastar, reduzir o médio a 1 meio-lance e conferir de novo médio × fácil.
  - **médio × fácil**: fortalecer o médio sem chegar ao difícil — somar a mobilidade à avaliação do
    médio e, se ainda faltar, estreitar o sorteio "até 3 pontos da melhor" para "até 1 ponto" —;
    depois conferir de novo difícil × médio.
  Ajuste registrado no `tasks.md` e no `PENDENCIAS.md`.
- **Alternativas**: MCTS (aleatório, mais difícil de tornar determinístico e de ordenar níveis com
  pouca CPU); tabelas de abertura (conteúdo de terceiros e espaço); `Promise` com busca em partes
  (aceito pelo contrato, mas desnecessário com o orçamento acima; fica para o Xadrez).

## Decisão 7 — Jogada em dois passos (exceção de 44 px)

- **Decisão**: o cliente mede a largura real de uma casa (`getBoundingClientRect` ao montar e a cada
  `resize`/troca de orientação). Com **casa < 44 px**: tocar uma casa marcada a **seleciona** (contorno
  forte + prévia das peças que vão virar) e mostra "Jogar aqui" (botão ≥ 44 px, abaixo do tabuleiro
  no retrato e ao lado em paisagem baixa); tocar outra casa marcada troca a seleção; tocar casa não
  marcada não faz nada e mantém a seleção. Com **casa ≥ 44 px**: um toque numa casa marcada envia a
  jogada, e a prévia aparece ao passar o dedo/ponteiro e no foco do teclado. A regra é uma função
  pura `needsConfirm(cellPx) = cellPx < 44` (testada).
- **Motivo**: a 003 já prevê a exceção; a constituição pede alvos ≥ 44 px — o alvo que **dispara a
  jogada** passa a ser o botão. A prévia obrigatória (FR-015) vem de graça na seleção.
- **Alternativas**: lupa ou zoom ao tocar (complexo, esconde o tabuleiro); arrastar a peça (ruim com
  casas pequenas); sempre dois passos (atrasa quem tem tela grande, contra a Assumption da spec).
- **Toque duplo**: o botão fica inativo enquanto a jogada está em envio (`pending`); um segundo envio
  que escape é recusado pelo host como fora da vez (spec › Edge Cases).

## Decisão 8 — Medir a ordenação dos níveis e o tempo nos testes

- **Regra da 003** (FR-010c): o nível mais forte vence o mais fraco em pelo menos 70% das partidas
  **decididas** (empates fora da conta).
- **Séries**: pares de partidas com a **mesma abertura sorteada** (4 lances legais aleatórios, 2 de
  cada lado, com semente fixa) jogadas duas vezes com as cores trocadas, para não favorecer quem
  começa. Pares de níveis: médio × fácil, difícil × médio e difícil × fácil.
- **Tamanho**: série completa = **200 partidas por par** (100 aberturas × 2 cores), ativada com
  `JUNTAAI_FULL_SERIES=1` e obrigatória antes do release (SC-005; quickstart). No `npm test` padrão,
  série curta de **40 partidas por par** (20 aberturas × 2) com as mesmas sementes e o mesmo limiar,
  para manter o `npm test` rápido (o difícil leva dezenas de milissegundos por jogada em Node; 200
  partidas do par difícil × médio passam de 1 min).
- **Tempo**: o teste registra o maior tempo de `ai.choose` em todas as jogadas das séries e falha se
  passar de **250 ms** em Node. Conta: no aparelho host de referência a escolha leva ≈ 4× o tempo do
  Node (Decisão 6), logo ≤ 1 000 ms; somada ao atraso natural máximo de 900 ms, a resposta fica
  ≤ 1,9 s < 2 s (FR-025). A meta de calibração é ≤ 150 ms em Node (≤ 600 ms no aparelho); o limiar de
  250 ms dá margem para máquinas de CI mais lentas sem deixar passar uma IA que estoure os 2 s. O
  valor medido é informado na saída do teste. O fator ≈ 4× é uma hipótese conferida no quickstart
  (demonstração difícil × difícil no aparelho de referência); se o fator real for maior, o orçamento
  de nós cai na mesma proporção (T025).
- **Outros testes da IA**: só jogadas legais (inclusive em posições com passe); não muda o estado
  recebido; mesma escolha a partir do estado ou de `viewFor(state, seat)`; difícil e médio tomam um
  canto disponível em posições preparadas; difícil acha o final exato em posições com ≤ 8 casas
  vazias (cabem com folga no orçamento de 40 000 nós; com 9–12 vazias a busca exata pode não terminar
  e vale a última profundidade completa, sem teste de exatidão); fácil × fácil termina sempre.

## Decisão 9 — Cores: só nomes de cor do tema

- **Decisão**: `style.css` do Reversi usa apenas `var(--…)`, sem fallback literal, e **só nomes já
  definidos no contrato de cores da 007**
  ([theme-tokens.md](../007-tema-claro-escuro/contracts/theme-tokens.md) › "Tabuleiros, peças e
  lados" e "Ações e estados"); nenhum nome novo:

  | Elemento | Nome de cor | Pista além da cor |
  | --- | --- | --- |
  | Moldura/fundo do tabuleiro | `--board` | — |
  | Casa | `--board-cell`, linhas `--board-line` | — |
  | Peça preta | `--piece-dark` + borda `--piece-dark-edge` | disco preenchido |
  | Peça branca | `--piece-light` + borda `--piece-light-edge` | disco preenchido |
  | Casa marcada (`.hint`) | ponto central `--highlight-text` | forma (ponto) |
  | Casa selecionada (`.selected`) | contorno grosso `--accent-text` | `aria-pressed` + espessura |
  | Prévia (`.preview`) | anel interno tracejado `--accent-text` | traço |
  | Última jogada (`.last`) | contorno `--highlight-text` | contorno contínuo |
  | Peças viradas (`.flipped`) | marca de canto `--highlight-text` | forma (canto) |
  | Foco | anel `--focus` | — |

  - **Se a 007 já tiver chegado**: os nomes acima existem nos dois temas; nada a acrescentar. Se a
    implementação precisar de uma cor sem nome, ela é **proposta no contrato da 007** (regra 4 de
    theme-tokens.md), com valor nos dois temas e par de contraste, nunca criada no CSS do jogo.
  - **Se a 007 não tiver chegado**: acrescentar ao `:root` de `public/css/app.css` exatamente esses
    nomes, com os **valores do tema escuro do contrato da 007** (`--board` `#222B42`, `--board-cell`
    `#1A2236`, `--board-line` `#36405E`, `--piece-dark`/`-edge` `#141B2D`/`#F4F1EA`,
    `--piece-light`/`-edge` `#F4F1EA`/`#141B2D`, `--highlight-text` `#FFC24A`, `--accent-text`
    `#FF6A3D`; `--focus` só se ainda não existir), num bloco comentado "nomes da 007 adiantados pelo
    Reversi". Quando a 007 chegar, ela move esses nomes para os blocos de tema (mesmos nomes e
    valores no escuro) e dá os do claro, sem mudar o CSS do Reversi. Nomes diferentes dos da 007 (ex.:
    `--board-bg`, `--move-hint`) são proibidos: criariam uma segunda lista de cores.
- **Contraste** (FR-020, SC-008), com a mesma regra da 007 (theme-tokens.md › Regra dos lados): cada
  peça se distingue da casa pelo **preenchimento ou pela borda** com ≥ 3:1 — no escuro a peça preta
  (`#141B2D`) quase some na casa (`#1A2236`) e vale a borda creme; no claro, a peça branca (`#FFFCF5`)
  some na casa (`#FFFCF5`) e vale a borda marinho. A casa marcada se distingue da comum pelo ponto
  `--highlight-text` com ≥ 3:1 sobre `--board-cell` (escuro `#FFC24A`/`#1A2236`; claro
  `#8A5A00`/`#FFFCF5`). Medido por teste que lê os valores em `app.css` (luminância relativa da WCAG,
  maior dos dois contrastes da peça) e nas capturas do E2E. `--tint-mint` foi descartado para o
  ponto: no claro fica abaixo de 3:1 sobre a casa creme.
- **Arte do cartão** (`icon.svg`): segue a regra das artes dos jogos atuais (cores da marca fixas no
  SVG, como `public/games/velha/icon.svg`); se a 007 tratar as artes de jogo como exceção registrada,
  vale a mesma exceção; se exigir variação por tema, a arte usa as mesmas cores da marca que já
  passam contraste nos dois fundos.
- **Alternativas**: verde de feltro tradicional — fora da identidade (004) e da regra de cores; cores
  próprias no `style.css` do jogo — proibido pela 007 (FR-020); nomes próprios de tabuleiro do
  Reversi (`--board-bg`, `--move-hint`…) — divergiriam da lista da 007 e obrigariam a renomear.

## Decisão 10 — Movimento: virada curta e opcional

- **Decisão**: colocação da peça (escala 0,6 → 1) e virada (rotação no eixo Y em duas metades, cor
  trocada no meio), em sequência a partir da casa jogada, 40 ms entre peças, **sequência inteira ≤
  600 ms** (corte no tempo total, não por peça). Aviso de passe entra com opacidade (≤ 200 ms).
  - **Com a 008**: usar os movimentos nomeados que o contrato dela reserva ao Reversi
    ([motion-api.md](../008-animacoes/contracts/motion-api.md)): `entrar` (pop) na peça jogada e
    `virar` nas viradas, com os atrasos de `flipSchedule(n)` (sequência ≤ 600 ms) no lugar dos 40 ms
    acima, e respeitar `html[data-motion="reduce"]` (opção "Reduzir animações") além de
    `prefers-reduced-motion`.
  - **Sem a 008**: CSS dentro de `@media (prefers-reduced-motion: no-preference)`, como na 3.2.2.
- **Sempre**: só `transform`/`opacity`; o estado mostrado é o da visão recebida (uma visão nova
  encerra a animação em andamento no estado novo); primeira pintura de uma mesa, reconexão e
  espectador que entra no meio **não animam** (comparação com a última pintura, como no
  `velha/client.js`); destaque da última jogada e das viradas é estático (contorno/realce), então
  com movimento reduzido nada se perde (FR-017, SC-009).

## Decisão 11 — Acessibilidade

- **Decisão**: tabuleiro como grupo rotulado ("Tabuleiro do Reversi") de botões (sem `role="grid"`,
  como no Jogo da Velha); cada casa com `aria-label` "d4, branca", "c3, vazia, jogada possível",
  "f5, preta, última jogada", "e6, branca, virou"; casa selecionada com `aria-pressed="true"`. Uma
  região `aria-live="polite"` no tabuleiro anuncia jogada aceita ("Pretas em c4, viraram 3 peças"),
  passe ("Brancas sem jogada — a vez passou") e fim ("Pretas 35 × 29 Brancas"). Ordem de foco linha
  a linha. Coordenadas não desenhadas em 320 px (Assumption da spec).

## Decisão 12 — Metadados do catálogo e textos

- **Decisão**: `meta = { id: 'reversi', name: 'Reversi', icon: '⚫', minPlayers: 1, maxPlayers: 200,
  playersLabel: 'Em duplas por mesa ou contra o computador', shortDescription: 'Vire as peças do
  adversário e termine com mais peças no tabuleiro 8×8.', color: 'cream', description: (frase longa
  com os modos), options: [] }`. `seatLabels: ['Pretas', 'Brancas']`. "Como jogar" com 5 tópicos
  (posição inicial, quem começa e troca na revanche, como virar, passe automático, fim e contagem).
  Resultado: a base mostra vencedor/motivo; o cliente acrescenta a contagem final ("Pretas 35 × 29
  Brancas") e o motivo do fim ("tabuleiro cheio", "ninguém pode jogar", "sem peças") a partir de
  `board.counts` e `board.end` — sem mudar `match-ui.js`.
- **Cor `cream`**: o teste de vizinhos da 006 (`tests/catalog-meta.test.js`) exige cor diferente da
  anterior e da que está duas posições antes. Catálogo hoje: Bingo `sun`, Jogo da Velha `orange`; a
  spec 009 (Quatro em Linha) escolheu `mint` e é entregue antes na ordem da 003. Se o Reversi vier
  logo depois do Jogo da Velha, não pode ser `orange` nem `sun`; se vier depois do Quatro em Linha,
  não pode ser `mint` nem `orange`. `cream` atende os dois casos; `mint` falharia no segundo.
  Se a ordem real do catálogo for outra na entrega, vale a cor que o teste aceitar, registrada aqui.

## Decisão 13 — Desempenho no host

- **Decisão**: `applyMove` e `legalMoves` são O(64 × 8) por chamada; a visão de cada destinatário
  calcula `moves` só para o assento da vez. A IA é síncrona e bloqueia o host durante a escolha:
  com o orçamento da Decisão 6, cada bloqueio fica ≤ 600 ms no aparelho de referência, o que mantém
  as jogadas das outras mesas abaixo de 1 s (SC-001, SC-011). `reversi-match.test.js` mede a montagem
  das visões com 8 jogadores em 4 mesas, como o `match-load.test.js` da 003.
- **Alternativas**: Web Worker no host — a WebView do host e o Node têm APIs diferentes para isso
  (princípio "núcleo sem APIs exclusivas"); fica para o Xadrez, se precisar.

## Decisão 14 — Versão

- **Decisão**: versão 3.x.0 (MINOR, jogo novo), definida no release conforme a ordem em que 007, 008,
  009 e 010 forem entregues; `versionCode` = o seguinte ao da versão instalada; `package.json`,
  `package-lock.json`, `build.gradle` e `api.js` iguais (`tests/app-version.test.js`). Assinatura com
  a chave fixa; instala por cima sem desinstalar.
