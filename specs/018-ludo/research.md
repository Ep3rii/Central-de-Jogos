# Research: Ludo

Decisões técnicas da feature 018. As decisões do dono (regras, barreiras, dado no host, modos de
mesa, placar, reconexão) estão na [spec](./spec.md) › "Decisões do dono do produto"; aqui ficam só
as escolhas de implementação e os valores que a spec deixou para o plano.

## Decisão 1 — Identificador, arquivos e registro

- **Decision**: id `ludo`; regras em `public/core/games/ludo.js`, IA em
  `public/core/games/ludo-ai.js`, cliente em `public/games/ludo/` (`client.js`, `geometry.js`,
  `style.css`, `icon.svg`). Registro em `public/core/games/index.js` depois do Dominó (se já
  registrado) e antes do Xadrez, seguindo a ordem da spec 003.
- **Rationale**: mesmo layout dos jogos anteriores (princípio III); `ludo-ai.js` separado porque a
  avaliação e o risco são maiores que as regras e têm testes próprios.
- **Alternatives considered**: IA dentro de `ludo.js` (como no Jogo da Velha) — arquivo grande e
  testes misturados; geometria no núcleo — as regras não precisam de coordenadas.

## Decisão 2 — Geometria do tabuleiro (valores que a spec deixou para o plano)

- **Decision**: grade 15×15, linhas e colunas 0–14, cores em sentido horário a partir do canto
  superior esquerdo: **0 Laranja** (superior esquerdo), **1 Amarelo** (superior direito), **2 Verde**
  (inferior direito), **3 Azul** (inferior esquerdo). O trilho comum é a lista fixa de 52 casas em
  sentido horário, começando na casa de saída do Laranja `(6,1)`:
  `(6,1)…(6,5)`, `(5,6)…(0,6)`, `(0,7)`, `(0,8)…(5,8)`, `(6,9)…(6,14)`, `(7,14)`, `(8,14)…(8,9)`,
  `(9,8)…(14,8)`, `(14,7)`, `(14,6)…(9,6)`, `(8,5)…(8,0)`, `(7,0)`, `(6,0)` (5+6+1+6+6+1+6+6+1+6+6+1+1
  = 52). A casa de saída da cor `c` é o índice `13c` do trilho; a estrela da cor `c` é `13c + 8`
  (índices 8, 21, 34, 47 → `(2,6)`, `(6,12)`, `(12,8)`, `(8,2)`); saídas nos índices 0, 13, 26, 39
  → `(6,1)`, `(1,8)`, `(8,13)`, `(13,6)`. Retas finais: Laranja `(7,1)…(7,5)`,
  Amarelo `(1,7)…(5,7)`, Verde `(7,13)…(7,9)`, Azul `(13,7)…(9,7)`; centro = bloco `(6..8, 6..8)`;
  bases = blocos 6×6 dos cantos.
- **Rationale**: tabuleiro em cruz tradicional (spec › Assumptions › Geometria), 13 casas por braço,
  estrela 8 casas depois de cada saída (posição tradicional), fácil de verificar em teste (casas
  únicas, vizinhas por lado ou canto, 4 retas de 5, 8 casas seguras).
- **Alternatives considered**: tabuleiro desenhado como caminho livre em SVG — mais bonito, mas
  difícil de garantir o encaixe em 320 px e de testar.

## Decisão 3 — Cores por tamanho de mesa

- **Decision**: `seatLabels(n, teams)`: 2 → `['Laranja', 'Verde']` (cantos opostos, FR-003); 3 →
  `['Laranja', 'Amarelo', 'Verde']`; 4 → as quatro. O lugar `i` da mesa fica com a `i`-ésima cor da
  lista, e a ordem dos lugares é a ordem horária. O sorteio de "quem fica com cada cor" (FR-003,
  003 › FR-007a) é o sorteio de lugares que a base já faz (`drawSeats`) na primeira partida da mesa.
- **Rationale**: reaproveita o sorteio existente; ordem horária = ordem dos índices, então "próximo
  em sentido horário" é `(i + 1) % n`.
- **Alternatives considered**: sortear também qual par de cantos opostos (Laranja/Verde ou
  Amarelo/Azul) — não muda o jogo e complica a tela.

## Decisão 4 — Estado e progresso das peças

- **Decision**: cada peça guarda só o **progresso** relativo à própria cor: `-1` base; `0…50` trilho
  comum (casa global `(13c + p) % 52`); `51…55` reta final; `56` centro. As regras nunca usam
  coordenadas. Estado completo em [data-model.md](./data-model.md) (fase, lugares, peças, vez, dado,
  6 seguidos, opções pendentes, última jogada, sequência).
- **Rationale**: as regras de captura, barreira, número exato e chegada viram contas simples sobre
  inteiros; FR-001 (56 passos) fica explícito.
- **Alternatives considered**: posição global para todas as peças — exige converter na reta final e
  na entrada da base.

## Decisão 5 — O dado é uma jogada sorteada pelo host

- **Decision**: a vez de um lugar tem dois momentos, `awaiting: 'roll'` e `awaiting: 'piece'`. A
  ação do jogador é `move {type: 'roll'}`; o número é sorteado **dentro de `applyMove`** com o
  `random` do host, que a base passa como quarto argumento (`applyMove(state, seat, move, random)`;
  extensão opcional do contrato, ignorada pelo Jogo da Velha). Campos como `die`/`value` vindos do
  cliente são ignorados. `rollDie(random) = 1 + floor(random() × 6)` com o `ctx.random` da central
  (`Math.random` no host).
- **Rationale**: FR-005 e princípio I; a base já valida "é a vez dele" antes de chamar as regras, e
  o dado programado nos testes é só um `random` em fila.
- **Alternatives considered**: ação nova `roll` na base — duplicaria validação de vez e o caminho do
  computador; sortear o dado ao entrar na vez (sem toque) — a spec pede o toque em "Jogar o dado".

## Decisão 6 — Quem começa (FR-004) e revanche (FR-025)

- **Decision**: a partida nova começa na fase `opening` quando `setup.starter` é `null`: cada lugar
  em jogo, na ordem horária a partir do lugar 0, faz `{type: 'roll'}`; ao fim da volta, o maior
  começa; empate no maior → só os empatados lançam de novo, na mesma ordem, até haver um único maior.
  Lugares pulados não lançam. Depois, fase `play` com a vez de quem venceu o sorteio.
  Na revanche, a base mantém os lugares (`rematchSeats: 'keep'`) e passa
  `setup.starter = (starterOf(estadoAnterior) + 1) % n`; não há sorteio de quem começa.
- **Rationale**: spec US1 cenários 2 e 13, FR-004, FR-025; o sorteio de quem começa também é
  visível e auditável (cada número aparece para todos).
- **Alternatives considered**: lançamentos simultâneos de todos — exige um momento "todos" que a
  base de turnos não tem; rodar os lugares como no Jogo da Velha — trocaria as cores, contra o FR-025.

## Decisão 7 — Jogadas distintas, jogada automática e passe

- **Decision**: depois de um lançamento, as regras listam as peças que podem andar e agrupam as que
  estão **na mesma posição** (mesmo progresso) como uma só jogada distinta (ex.: tirar da base
  qualquer uma de várias peças). 0 jogadas → passe automático (ou novo lançamento, se foi 6), com o
  motivo em `last`; 1 jogada distinta → aplicada na hora com a peça de menor número do grupo; 2 ou
  mais → `awaiting: 'piece'` com a lista `options` na visão. Tudo dentro do mesmo `applyMove`, então
  o lançamento e a jogada automática chegam juntos à tela (SC-001).
- **Rationale**: FR-010, FR-011 e o ritmo de 4 jogadores; peças na mesma casa são equivalentes em
  todos os efeitos (inclusive barreira e captura).
- **Alternatives considered**: sempre pedir o toque — lento e repetitivo com 4 pessoas.

## Decisão 8 — Barreiras como opção do jogo

- **Decision**: `meta.options = [{key: 'barreiras', type: 'boolean', label: 'Barreiras', default:
  false}]`, escolhida pelo host no formulário que já existe ao iniciar o jogo (`host.js`), passada a
  `init`/`howTo`. Vale para todas as partidas e revanches do jogo; para mudar, o host encerra o jogo e
  o inicia de novo — o placar da sessão continua (`ctx.session`). A visão de cada mesa leva
  `board.barriers` para a tela mostrar "Barreiras ligadas/desligadas".
  Regras com barreiras ligadas: duas peças da mesma cor de um lugar **não pulado** na mesma casa do
  trilho comum formam barreira; nenhuma peça passa por ela nem para nela (caminho `p+1…p+d` testado
  casa a casa, só no trilho comum), inclusive para sair da base; barreira não é capturada; desfaz-se
  quando uma das peças sai.
- **Rationale**: FR-018 a FR-021 sem mudar a base; o formulário de opções já existe e já é usado
  pelo Bingo.
- **Alternatives considered**: ação `setOptions` entre rodadas — mais flexível, mas acrescenta
  estado e tela à base só para um jogo; pode vir depois se o dono pedir.

## Decisão 9 — Base de partidas com 2 a 4 lugares (ajuste genérico, FR-028)

- **Decision**: campos **opcionais** no módulo de regras, todos com padrão igual ao comportamento
  atual (detalhes em [contracts/match-seats.md](./contracts/match-seats.md)):
  - `seats` passa a ser o máximo; `minSeats` (padrão `seats`); `seatLabels(n, teams)` (padrão
    `seatLabels`);
  - `init(options, random, setup)` com `setup = {seats, teams, starter}`;
    `applyMove(state, seat, move, random)`;
  - `modes` (padrão os três); o Ludo declara `['tables', 'host']` e a interface mostra o modo `host`
    como **"Uma mesa"** quando `seats > 2`;
  - `rematchSeats: 'keep'` + `starterOf(state)` (padrão: rodar os lugares, como hoje);
  - `setAway(state, seats, out)` (padrão: ausente → comportamento de 2 lugares atual).
  Mesas simultâneas com `minSeats < seats` usam `drawGroups`: `k = ceil(N / seats)` mesas, tamanhos
  `floor(N/k)` ou `ceil(N/k)` (diferença ≤ 1), jogadores sorteados com prioridade a quem ficou de
  fora antes, ninguém sobra para N ≥ `minSeats` (5 → 3+2; 7 → 4+3; 8 → 4+4; 9 → 3+3+3). Com
  `minSeats === seats` continua o `drawPairs` atual.
  **Coordenação com a 017 (revisão entre specs 007–019)**: a 017 (Dominó) é a **dona** da extensão
  ([017 › match-multiseat](../017-domino/contracts/match-multiseat.md)) e vem antes do Ludo na ordem
  do [ROADMAP](../ROADMAP-007-019.md). O Ludo depende dela, usa os nomes dela (`minSeats`, `modes`,
  `seatLabels(n, teams)`, `setup = {seats, teams}`, `drawGroups`/`groupSizes`, `startRound
  {players}`, `rematchSeats: 'keep'`, `absence: 'skip'` + `setAway`, mensagens) e acrescenta só o
  que lhe é próprio: `setup.starter` + `starterOf`, `random` em `applyMove`, 3º argumento `out` em
  `setAway`, `absenceEnd: 'claim'`, computador misto (`{cpu: nível}`, `demo/playCpu {levels}`,
  `replaceWithCpu`, `former`, `withCpu`). A tabela de correspondência com os nomes antigos desta
  spec está em [contracts/match-seats.md](./contracts/match-seats.md).
- **Rationale**: princípio III e SC-010: o Jogo da Velha não declara nada novo e segue o caminho
  atual, verificado pela suíte existente sem alteração.
- **Alternatives considered**: mesas próprias dentro do Ludo — duplicação de espectadores, revanche,
  placar e reconexão; uma segunda base "multiplayer" — dois caminhos para manter.

## Decisão 10 — Situação dos lugares: aguardando, pulado, saiu

- **Decision**: com `rules.absence === 'skip'` presente, a base deixa de encerrar a mesa por saída e de
  oferecer reivindicação depois de 5 min contra um só ausente; em vez disso:
  - **queda**: a vez espera (a base não faz nada; "aguardando [nome]" na visão, `status: 'waiting'`);
  - **5 min sem voltar** (mesa com 2 ou mais pessoas): `setAway` com o lugar em `seats` — as
    regras passam a pular o lugar (se era a vez dele, a vez avança; peças ficam, podem ser
    capturadas, não formam barreira); ao reconectar, `setAway` sem o lugar e ele joga na próxima
    vez dele;
  - **saída/remoção** ou **desistência**: `setAway` com o lugar em `out` na hora — peças saem do tabuleiro
    (ficam guardadas no estado, ignoradas em captura, barreira e desenho); a partida continua;
  - **um só lugar ativo** (todos os outros pulados ou saíram, nenhum computador): o que resta pode
    reivindicar a vitória (`claimWin`, motivo `claimed`); o host pode encerrar;
  - **nenhuma pessoa ativa** com computador nos outros lugares (mesa `cpu` ou mesa mista em que todas
    as pessoas estão puladas ou saíram): a partida termina sem resultado (`aborted`), como na 003;
  - **todos pulados, sem computador**: a vez fica parada (nada a jogar) até alguém voltar,
    reivindicar ou o host encerrar.
- **Rationale**: spec Edge Cases e FR-026; mantém a garantia da 003 de que a central não remove
  quem está sentado (`holdsPlayer`) enquanto a partida não termina.
- **Alternatives considered**: encerrar a partida inteira quando alguém sai — contra a spec;
  terminar automaticamente quando só resta um — a spec diz "pode reivindicar".

## Decisão 11 — Computador na mesa e placar (FR-027, FR-029)

- **Decision**:
  - "Uma mesa": `startRound {seats: [{id} | {cpu: nível}]}` com 2 a 4 itens e **pelo menos 2
    pessoas** (com 1 pessoa, o caminho é "jogar contra o computador"); mesa `pvp` com
    `withCpu: true` se houver computador.
  - Sozinho (ou espectador): `playCpu {levels: [nível × (n − 1)]}` com n de 2 a 4; mesa `cpu`; o
    lugar da pessoa é sorteado; `playCpu {level}` continua valendo (n = 2) para os jogos atuais.
  - Demonstração: `demo {levels}` com 2 a 4 níveis.
  - `replaceWithCpu {table, seat, level}` (host): só para lugar `skipped` ou `left` de partida em
    andamento; guarda `former = {id, name}` no lugar, chama `setAway` sem o lugar (peças de
    quem saiu voltam para onde estavam; se dividirem uma casa com peças de outra cor, convivem até
    alguém sair dela) e agenda o computador; quem voltar depois assiste.
  - Placar: `withCpu` ou `kind: 'cpu'` → tudo em `vsCpu`; lugar com `former` → derrota para o
    `former`; computador vencedor → derrota para todas as pessoas; quem saiu conta derrota;
    `aborted` e demo não contam.
  - Mesas simultâneas não usam computador (só pessoas sorteadas), como hoje.
- **Rationale**: US3 e FR-027/FR-029; `kind` continua com os três valores atuais, então o
  comportamento da 003 (mesa `cpu` não segura a rodada, prazo termina em `aborted`) vale sem
  mudança.
- **Alternatives considered**: um quarto `kind` (`mixed`) — espalharia condições por toda a base;
  computador completando mesas simultâneas — a spec não pede e mudaria o equilíbrio das mesas.

## Decisão 12 — Computador: algoritmo por nível

- **Decision**: `ai.choose(state, seat, level, random)` devolve `{type: 'roll'}` quando
  `awaiting === 'roll'`; quando `awaiting === 'piece'`, avalia cada jogada distinta de `options`:
  - **Fácil**: sorteio uniforme entre as jogadas distintas (pode deixar de capturar, FR-032).
  - **Médio**: prioridade fixa, empate sorteado: (1) captura (a que manda de volta a peça mais
    adiantada); (2) chegar ao centro; (3) sair da base; (4) parar em casa segura ou entrar na reta
    final; (5) andar com a peça mais adiantada que ainda está no trilho comum. Não olha risco.
  - **Difícil**: maior pontuação `S`, empate sorteado:
    `S = 60·captura + 0,5·progressoCapturado + 50·centro + 30·entraReta + 35·saiBase + 15·seguro
    − 10·deixaSeguro − Σ_peças (progresso + 20)·P(capturada antes da minha próxima vez) + 0,5·d`,
    em que `P` é a chance de a peça ser capturada pelos adversários que jogam antes da próxima vez
    deste lugar, calculada pelas combinações do dado com a mesma peça adversária no trilho comum a
    `k` casas atrás (1 ≤ k ≤ 6: 1/6; 7 ≤ k ≤ 12 via 6 + (k − 6): 1/36; 13 ≤ k ≤ 17 via 6 + 6 +
    (k − 12): 1/216, porque o terceiro 6 perde a vez), zero em casa segura, na reta final e atrás de
    barreira, e combinada como `1 − Π(1 − pᵢ)` (aproximação que ignora o uso do 6 em outra peça). Pesos iniciais acima; podem ser recalibrados pelas
    séries, nunca os limites do teste.
  Tudo síncrono e só com o que a visão pública mostra (o Ludo não tem informação oculta).
- **Rationale**: o dado domina o Ludo; heurísticas com risco são o que diferencia jogadores. Custo
  ≤ 4 jogadas × ≤ 12 peças adversárias por chamada (microssegundos).
- **Alternatives considered**: expectimax de 2 lances — ganho pequeno sobre o risco de um lance com
  custo bem maior; Monte Carlo — não determinístico sem semente e lento no aparelho.

## Decisão 13 — Como os níveis, o tempo e as séries são medidos

- **Decision**: `tests/ludo-ai.test.js` joga partidas direto nas regras (sem timers da base) com um
  gerador próprio de semente fixa (mulberry32) usado como `random` do host (dado) e da IA:
  - **Ordenação (FR-031)**: 400 partidas de 2 lugares por par (difícil × fácil, difícil × médio,
    médio × fácil), barreiras desligadas, metade com cada nível no lugar 0; aprovação com
    ≥ 260/400 (65%), ≥ 220/400 (55%) e ≥ 220/400 (55%). O teste imprime as taxas. Meta de projeto
    para a calibração: ≥ 72% e ≥ 60%, para manter margem de cerca de 2 desvios. Se a calibração dos
    pesos não alcançar os limites do teste (o dado pode tornar o par difícil × médio próximo de
    50%), a implementação **não** baixa os limites: registra as taxas obtidas no `PENDENCIAS.md` e
    leva ao dono a decisão (novos limites no FR-031 ou um difícil mais forte, por exemplo com
    expectimax de 1 lance).
  - **Legalidade**: toda resposta de `ai.choose` em todas as séries está em `legalMoves`.
  - **Preferências (FR-032)**: posições montadas à mão — captura disponível (médio e difícil
    capturam em 100%), chegada ao centro, saída da base com 6, casa segura vs. exposta (difícil
    escolhe a segura); fácil, em 200 sorteios da mesma posição com captura, escolhe ao menos uma vez
    outra jogada.
  - **Tempo (FR-030)**: maior tempo de `ai.choose` nas séries ≤ 50 ms; o limite de 2 s com o atraso
    natural (400–900 ms) é garantido pelo `cpu.js` e conferido em `ludo-match.test.js` com relógio
    simulado.
  - **Séries só de computadores (SC-009)**: 400 partidas no total, distribuídas entre 2, 3 e 4
    lugares × barreiras ligadas/desligadas × níveis sorteados; 100% terminam com vencedor antes de
    10 000 ações (limite que só um travamento alcança; uma partida de 4 tem algumas centenas).
- **Rationale**: semente fixa = teste reproduzível (003, research Decisão 5); 400 partidas dão erro
  padrão de cerca de 2,5 pontos.
- **Alternatives considered**: séries pela base com timers simulados — mais lentas sem ganho;
  sementes aleatórias no `npm test` — falhas intermitentes.

## Decisão 14 — Tela, toque e tamanhos

- **Decision**: tabuleiro como grade CSS 15×15 (`aspect-ratio: 1`) com as casas do caminho, as bases
  e o centro como elementos da grade; peças como botões posicionados na mesma grade (até 2 peças por
  casa lado a lado; 3 ou mais com selo "×N"). Lado do tabuleiro = `min(largura disponível, altura
  disponível)`; em 320 px ≈ 296 px (≈ 19,7 px por casa); em 740×360 o tabuleiro ocupa a altura e o
  painel (dado, vez, controles, última jogada) fica ao lado. **Giro**: o jogador vê o tabuleiro
  girado de 90° em 90° para que a própria cor fique no canto inferior esquerdo (as coordenadas são
  giradas em `geometry.js`, sem `rotate` no CSS, para os textos das peças ficarem de pé); host e
  espectadores veem sem giro. Controles: "Jogar o dado" (principal, ≥ 48 px, `haptic()`), e com
  escolha pendente um botão por jogada distinta ("Tirar peça da base", "Peça 2: andar 4",
  "Peça 3: andar 4 e capturar", "Peça 1: chegar ao centro"), todos ≥ 44 px; tocar numa peça que pode
  andar é atalho para o mesmo botão; tocar numa que não pode mostra "Essa peça não pode andar com
  N." sem mudar nada.
- **Rationale**: FR-034, FR-035, SC-007; a exceção de toque do princípio II fica restrita a
  um atalho opcional.
- **Alternatives considered**: SVG com `viewBox` — escala bem, mas os movimentos da 008 e o foco por
  teclado ficam mais simples com elementos HTML; zoom/rolagem do tabuleiro — contra o FR-035.

## Decisão 15 — Peças, cores do tema e marcas de forma

- **Decision**: cores só por tokens (FR-037): Laranja `--side-1`, Amarelo `--side-2`, Verde
  `--side-3`, Azul `--side-4`, borda `--side-edge`; tabuleiro `--board`, `--board-cell`,
  `--board-line`; anel da peça jogável e destaque da última jogada em `--highlight-text` (a 007
  reserva `--highlight` e `--accent` para preenchimento, com o `-ink` correspondente; como borda sobre
  a casa clara eles não chegam a 3:1); casas de saída e retas finais com fundo `--board-cell` e uma
  camada `::before` em `var(--side-N)` com `opacity: .35`, **sem `color-mix()`**, que o plano da 007
  proíbe no essencial por causa de WebViews antigas (Android 8). Se a 007 ainda não existir, esta
  feature acrescenta ao `:root` de `app.css` os tokens que faltam (`--board`, `--board-cell`,
  `--board-line`, `--side-1…4`, `--side-edge`, `--highlight-ink`, `--highlight-text`,
  `--accent-text`) com os valores do bloco escuro do contrato da 007 (mesmos nomes; a 007 só
  acrescenta o bloco claro). Marcas de forma (FR-036): Laranja círculo, Amarelo triângulo, Verde
  quadrado, Azul losango, desenhadas em CSS (`clip-path`) na peça e na base; estrela das casas
  seguras em SVG inline com `currentColor`; casa de saída com seta + marca de forma da cor (FR-013:
  segura sem depender só da cor). Peça mostra o número 1–4. O `icon.svg` do catálogo é arte de
  marca (exceção da 007) e usa só cores da paleta da 004.
- **Rationale**: tokens e regras de lados da 007 (`--side-*`, nome do lado não muda com o tema);
  distinção em escala de cinza pela forma.
- **Alternatives considered**: cores próprias do jogo — proibidas pela FR-037 e pelo teste de tokens
  da 007.

## Decisão 16 — Movimento

- **Decision**: com a 008: `rolarDado(dieEl)` (560 ms) quando `board.seq` muda com um lançamento
  novo; `deslocar(peçaEl, retânguloAntigo, {cells})` casa a casa limitado a 600 ms no total;
  `capturar(peçaEl)` no fantasma da peça capturada enquanto a peça real já está na base; tudo
  "estado final primeiro" (o DOM já mostra o número e a posição do host). Sem a 008: `@keyframes`
  curtas (giro do dado 400 ms, deslocamento por `transform` 300 ms) dentro de
  `@media (prefers-reduced-motion: no-preference)`. Primeira pintura, troca de mesa e reconexão não
  animam (compara `board.seq` com o último visto). Jogada automática e lançamento chegam juntos: o
  dado e a peça animam ao mesmo tempo.
- **Rationale**: FR-038, contrato `motion-api.md` da 008 (linha "018 Ludo").
- **Alternatives considered**: animar casa a casa por timers — atrasaria a próxima ação.

## Decisão 17 — Acessibilidade e textos

- **Decision**: região `aria-live="polite"` (a do `match-ui`) com a última jogada em frase completa
  ("Azul tirou 6 e saiu da base.", "Laranja tirou 4, andou com a peça 2 e capturou uma peça do
  Verde.", "Amarelo tirou 3 e não tem jogada; a vez passa.", "Verde tirou o terceiro 6 seguido e
  perdeu a vez.", "Laranja levou a peça 1 ao centro."); peças com `aria-label` "Peça 2 do Laranja,
  casa 14 do trilho" / "na base" / "na reta final, faltam 2" / "no centro"; dado com
  `aria-label="Dado: 4"`. Tabuleiro como grupo rotulado (sem `role="grid"`), como no Jogo da Velha.
- **Rationale**: FR-034, FR-036.

## Decisão 18 — Catálogo

- **Decision**: `meta`: `name: 'Ludo'`, `icon: '🎲'` (o cartão usa `icon.svg` próprio),
  `minPlayers: 1`, `maxPlayers: 200`, `playersLabel: 'De 2 a 4 por mesa, com o computador
  completando lugares'`, `shortDescription: 'Corrida com dado: leve suas quatro peças ao centro.'`
  (≤ 90 caracteres, frase completa), `description` completa com modos e barreiras, `options` da
  Decisão 8. Cor de bloco: **`sun`** (tabela de cores do catálogo em
  `specs/ROADMAP-007-019.md`: Sudoku `mint` e Dominó `cream` antes, Xadrez `orange` depois),
  conferida pelo `catalog-meta.test.js`.
- **Rationale**: FR-040, US4; o teste já existente impede a repetição.

## Decisão 19 — Versão e entrega

- **Decision**: **3.x.0 (definida no release)** — próxima MINOR depois da versão publicada no
  momento (3.3.0 e 3.4.0 estão reservadas para a 007 e a 008), `versionCode` +1, chave fixa, instalação por cima. Em
  `package.json`, `package-lock.json`, `public/core/api.js` e `android/app/build.gradle`
  (verificado por `tests/app-version.test.js`).
- **Rationale**: jogo novo sem mudança de identificadores = MINOR (constituição › Identidade).

## Decisão 20 — Desempenho e riscos

- **Decision**: estado pequeno (16 inteiros + metadados); visão por destinatário igual para todos
  (sem segredo), montada pela base como hoje; meta SC-008 conferida em teste de carga com 8
  jogadores simulados em 2 mesas de 4. **Risco**: com barreiras ligadas, uma combinação rara poderia
  deixar todos sem jogada por muitas voltas; a série de SC-009 mede isso (limite de 10 000 ações). Se
  aparecer travamento real, ele é registrado no `PENDENCIAS.md` e levado ao dono antes de qualquer
  regra nova (nenhuma variante foi decidida).
- **Rationale**: SC-001, SC-008, SC-009.
