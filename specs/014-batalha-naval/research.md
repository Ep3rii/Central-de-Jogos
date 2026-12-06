# Research: Batalha Naval

Escopo: a Batalha Naval como jogo de turnos sobre a base de partidas da 3.1.0
([003 › research](../003-jogos-classicos/research.md), Decisões 1–10). As decisões da 003 continuam
valendo; abaixo só o que é próprio da Batalha Naval ou o que ela exige da base. Todas as incógnitas
do Technical Context estão resolvidas aqui.

## Decisão 1 — Identificador, arquivos e divisão do núcleo

- **Decisão**: id `naval`. Três módulos no núcleo: `naval-fleet.js` (navios, coordenadas, validação,
  sorteio), `naval-ai.js` (escolha do tiro a partir da visão) e `naval.js` (contrato `turn-rules.md`,
  `meta`, `create`, registrado em `index.js`). Cliente em `public/games/naval/` com `client.js`,
  `placement.js` (funções puras do rascunho), `style.css` e `icon.svg`.
- **Rationale**: a validação e o sorteio são usados no host (autoridade) e no aparelho (motivo
  imediato e botão Aleatório sem ida ao host); o cliente já importa módulos do núcleo
  (`central-create.js` importa `../core/games/index.js`). Separar o computador num arquivo que só
  recebe a visão torna a cegueira à frota adversária verificável (Decisão 13).
- **Alternatives considered**: um arquivo só (como o Jogo da Velha) — mistura sorteio, validação,
  IA e visão num arquivo grande e obriga o cliente a importar a IA; id `batalha-naval` — válido, mas
  `naval` é mais curto nos nomes de arquivo e de classe CSS.

## Decisão 2 — Coordenadas e codificação da grade

- **Decisão**: casa = inteiro `cell` de 0 a 99, linha a linha (`cell = linha × 10 + coluna`, linha e
  coluna de 0 a 9). Rótulo exibido: letra da coluna A–J + número da linha 1–10 (`cell 42` = "C5").
  Navio posicionado = `{ ship, cell, dir }`, em que `cell` é a casa de cima (vertical) ou da esquerda
  (horizontal) e `dir` é `'h'` ou `'v'`. A grade de tiros recebidos por um assento é uma **string de
  100 caracteres**: `.` não atirada, `o` água, `x` acerto em navio que ainda não afundou, `#` casa de
  navio afundado. Tiro = `{ type: 'shot', cell }`.
- **Rationale**: mesmo formato de jogada do Jogo da Velha (`{cell}`), estado pequeno e serializável;
  a string mantém a visão de uma mesa abaixo de 1 KB mesmo com as duas grades (a base difunde todas
  as mesas a todos os aparelhos a cada mudança); comparar visões byte a byte nos testes de vazamento
  fica trivial.
- **Alternatives considered**: matriz 10×10 de objetos — 5 a 10 vezes maior em JSON; lista de tiros
  `[{cell, result}]` — exige reconstruir a grade no cliente e cresce até 200 itens; coordenadas
  `{row, col}` — duas validações e um formato a mais sem ganho.

## Decisão 3 — Fase simultânea: gancho opcional `rules.waitingOn`

- **Decisão**: a base ganha o gancho **opcional** `rules.waitingOn(state) → número[]` (assentos de
  quem a partida espera uma ação). Na Batalha Naval: posicionamento → assentos ainda não prontos;
  batalha → `[next]`; fim → `[]`. `rules.turn(state)` continua existindo e devolve `null` no
  posicionamento e o assento da vez na batalha. Com o gancho:
  - `playMove` **não** aplica a recusa genérica "Não é a sua vez." — a regra decide em `applyMove`
    (que já precisa validar a vez pelo contrato); assim um jogador pronto pode mandar
    `{type:'unready'}` mesmo sem estar em `waitingOn`, e a Batalha Naval responde com as mensagens
    da própria spec ("Aguarde sua vez.");
  - a Partida guarda `match.waiting`, e o executor do computador (`cpu.js`) age pelo primeiro assento
    de computador em `match.waiting` (no posicionamento, o computador manda a frota e sai da lista;
    na demonstração, os dois computadores posicionam um depois do outro);
  - a visão da mesa ganha o campo `waiting` (só quando a regra tem o gancho).
  Sem o gancho, tudo fica como hoje (`turn` único, recusa na base), o que um teste de regressão do
  Jogo da Velha prova com visões idênticas byte a byte.
- **Rationale**: FR-003 e FR-009 (posicionamento simultâneo), FR-010 (computador pronto sem ação do
  humano), FR-012 e FR-014 (vez na batalha). O gancho é genérico; o Dominó (017) planeja hoje uma
  extensão multiassento própria (`017-domino/contracts/match-multiseat.md`), sem `waitingOn`, e as
  duas mexem em `turn-game.js`: quem entrar depois ajusta a sua sobre o código da outra, mantendo
  `tests/match-waiting.test.js` e os testes da 017 verdes.
- **Alternatives considered**: (a) `rules.actors(state)` usado para validar **e** para o computador —
  um jogador pronto precisa poder agir (editar) sem que o computador seja chamado de novo para um
  assento pronto, então "quem pode agir" e "de quem se espera ação" são coisas diferentes; (b)
  posicionamento alternado por turnos — dobra a espera e contraria FR-003; (c) posicionar antes de
  `createMatch`, fora da partida — duplicaria na base a reconexão, a desistência, o abandono e o
  computador dessa fase; (d) mandar o computador posicionar dentro de `init` — `init` não sabe quais
  assentos são do computador, e a revanche troca assentos.

## Decisão 4 — Só a frota completa vai ao host; o rascunho fica no aparelho

- **Decisão**: no posicionamento há só duas jogadas: `{type:'ready', fleet}` (frota completa; o host
  valida e marca o assento pronto) e `{type:'unready'}` ("Editar frota": desmarca, a frota fica
  guardada só para o dono). O rascunho (navio escolhido, prévia, navios já colocados) vive em
  `placement.js` na memória da página. Ao reconectar, o jogador recupera a frota confirmada pela
  visão própria (`mine`); o rascunho sem Pronto sobrevive a quedas de rede sem recarregar a página
  (está na memória) e se perde se a página for recarregada, como a spec admite.
- **Rationale**: FR-020 proíbe revelar o progresso do posicionamento além de "posicionando/pronto";
  mandar navio por navio geraria um evento `moved` por navio e entregaria o progresso pelo simples
  ritmo das atualizações. Também reduz o tráfego e deixa a prévia instantânea.
- **Alternatives considered**: enviar cada navio e filtrar na visão — o evento `moved` e o número de
  atualizações continuariam vazando o progresso; guardar o rascunho em `localStorage` — chave nova
  sem necessidade e um rascunho velho poderia reaparecer em outra partida.

## Decisão 5 — Revelação controlada pela base: terceiro argumento `info` do `viewFor`

- **Decisão**: a base passa a chamar `rules.viewFor(state, seat, info)` com
  `info = { kind: 'pvp'|'cpu'|'demo', outcome: null | { winner, reason, detail } }`. A Batalha Naval
  revela as duas frotas (`fleets`) quando `info.kind === 'demo'` (a demonstração só existe na visão
  do host) ou quando `info.outcome` existe e `info.outcome.reason !== 'aborted'` (fim por vitória,
  desistência, abandono ou reivindicação). Encerramentos sem resultado (`aborted`: rodada encerrada,
  troca de modo, próximo da fila, mesa contra o computador interrompida) e o fim do jogo pelo host
  (a sessão some) não revelam nada. Jogos que ignoram o terceiro argumento (Jogo da Velha e os
  demais) não mudam.
- **Rationale**: FR-018, FR-021 e FR-025. Desistência e abandono são decididos pela base
  (`finishMatch`), sem passar por `applyMove`; a regra não teria como saber que a partida acabou nem
  como acabou.
- **Alternatives considered**: a base mudar o estado da regra no fim (ex.: `state.revealed = true`) —
  quebra a regra de que só `applyMove` muda o estado; revelar no cliente — exigiria mandar as frotas
  antes da hora; revelar também no `aborted` — contraria FR-018 e FR-021.
- **Nota sobre "daquela mesa"**: a base envia a cada aparelho a visão pública de todas as mesas
  (para a lista de mesas e a troca de mesa do espectador). Depois do fim com resultado, as frotas
  daquela mesa deixam de ser segredo; elas podem ir nos dados de outros aparelhos da sala, mas só são
  desenhadas por quem abre aquela mesa (jogadores, espectadores dela e a tela do host).

## Decisão 6 — O que cada destinatário vê

- **Decisão**: visão pública (adversário, espectadores, tela do host) = fase, situação de cada
  assento (`ready`), vez (`next`, só na batalha), as duas grades de tiros recebidos (Decisão 2),
  navios afundados com posição (`sunk`), navios restantes por id (`remaining`), último tiro (`last`:
  quem atirou, casa, resultado e, só no afundamento, qual navio), estatísticas (tiros e acertos de
  cada assento) e `fleets` só quando revelado (Decisão 5). Visão do jogador = visão pública + `mine`
  (a própria frota, mesmo depois de "Editar frota"). Nada mais.
  - **Acerto anônimo**: no acerto sem afundamento, a casa vira `x` e `last.ship` não existe; quem foi
    atingido descobre o navio cruzando `last.cell` com `mine` no próprio aparelho ("O adversário
    acertou seu Cruzador em C5").
  - **Afundamento público**: a última casa transforma todas as casas do navio em `#`, `sunk` ganha
    `{ship, cell, dir}` e o navio sai de `remaining`. Como todas as casas já foram atingidas, nada
    novo é revelado além do nome (regra tradicional, FR-016).
- **Rationale**: FR-015, FR-016, FR-019, FR-020; a visão do jogador derivada da pública garante que
  o adversário nunca recebe nada que o espectador não receba.
- **Alternatives considered**: mandar ao atingido `last.ship` também no acerto — seria uma visão
  diferente por assento para o mesmo tiro, com risco de ir à visão pública por engano; derivar no
  aparelho é seguro porque o dono já tem a frota.

## Decisão 7 — Prova de não vazamento por indistinguibilidade

- **Decisão**: além de verificações estruturais (nenhuma chave `mine` ou `fleets` preenchida na
  visão de quem não é o dono antes do fim), o teste principal (SC-003) é de **indistinguibilidade**:
  1. **Regras**: para posições sorteadas, monta dois estados com a mesma história pública e frotas
     escondidas diferentes (o adversário só atirou em casas que dão o mesmo resultado nas duas) e
     exige `viewFor(estadoA, outro) === viewFor(estadoB, outro)` e `viewFor(A, null) === viewFor(B,
     null)` (JSON idêntico), e as mesmas mensagens de erro para os mesmos tiros inválidos.
  2. **Central real** (`Hub` com fluxos falsos que serializam como o SSE, relógio e sorteio fixos):
     roda o mesmo roteiro de partida duas vezes, mudando só a frota escondida de um assento entre
     duas frotas "equivalentes" para os tiros do roteiro, e grava **tudo** o que chega ao
     adversário, a dois espectadores e à tela do host — visões, eventos, respostas de erro,
     reconexão (fluxo fechado e reaberto), revanche (nova frota), desistência, abandono, reivindicação
     após 5 min e encerramento pelo host. As duas gravações devem ser idênticas até o fim da partida
     e, depois do fim com resultado, diferir apenas no campo `fleets`; nas partidas encerradas sem
     resultado, idênticas até o fim.
- **Rationale**: uma busca por "casas de navio" no JSON deixaria passar vazamentos indiretos
  (orientação, ordem dos navios, contagem de mensagens, tamanho do texto de erro). A
  indistinguibilidade cobre todos os canais de uma vez: se nada muda quando o segredo muda, nada do
  segredo chegou.
- **Alternatives considered**: só testes estruturais — frágeis a campos novos; revisão manual — não
  é repetível.

## Decisão 8 — Validação da frota e mensagens

- **Decisão**: `validateFleet(fleet)` devolve `null` (válida) ou a primeira mensagem, nesta ordem:
  1. formato: lista de exatamente 5 itens, um de cada navio → "A frota precisa ter os 5 navios.";
     id desconhecido → "Navio desconhecido."; `dir` fora de `h`/`v` → "Escolha horizontal ou
     vertical."; `cell` fora de 0..99 → "Escolha uma casa da grade.";
  2. "O navio sai da grade.";
  3. "Os navios não podem se sobrepor.";
  4. "Os navios não podem se encostar." (qualquer das 8 casas vizinhas de um navio ocupada por outro).
  O cliente usa a mesma função (por navio, com `canPlace(draftFleet, ship)`) para mostrar o motivo na
  prévia; o host repete a validação no `ready`.
- **Rationale**: FR-006, SC-002; mensagens curtas da spec (US1, cenário 4).
- **Alternatives considered**: código de erro traduzido no cliente — a base já exibe a mensagem da
  `GameError` como aviso; manter o mesmo caminho.

## Decisão 9 — Frota aleatória com término garantido

- **Decisão**: `randomFleet(random)` coloca os navios do maior para o menor; para cada um, lista
  **todas** as posições válidas (2 orientações × posições) dado o que já foi colocado e sorteia uma
  com `random()`. Se um navio ficar sem posição (raro com 10×10 e 17 casas), recomeça; depois de 100
  recomeços, devolve `DEFAULT_FLEET` transformada por uma das 8 simetrias do quadrado (sorteada), que
  preserva a validade. Usa só o `random` recebido (determinismo nos testes). No aparelho, o botão
  Aleatório chama a mesma função com `Math.random`.
- **Rationale**: SC-004 (10 000 frotas, 100% válidas, < 0,5 s); FR-010 (frota do computador);
  listar as posições válidas evita laços de tentativa e erro sem limite.
- **Alternatives considered**: sortear posição e testar até servir — sem limite de tempo; um
  catálogo fixo de frotas — previsível e fácil de decorar.

## Decisão 10 — Quem começa, revanche e fases

- **Decisão**: `init` cria `{ phase: 'placement', ready: [false, false], … , next: 0 }`; com os dois
  prontos, a fase vira `battle` e o assento 0 atira primeiro. A base já sorteia os assentos na
  primeira partida de cada dupla (`drawSeats`) e os troca na revanche (`rotateSeats`), então "sorteado
  pelo host" e "inverte na revanche" (FR-011) saem da base sem código novo. A revanche chama `init`
  de novo: frotas vazias, nada reaproveitado (FR-021).
- **Rationale**: mesmo mecanismo do Jogo da Velha (assento 0 começa); nenhuma regra nova na base.
- **Alternatives considered**: a regra sortear quem começa — duplicaria o que a base já faz e
  quebraria a inversão na revanche.

## Decisão 11 — Recusas, mensagens e a mensagem da base

- **Decisão**: mensagens da regra (`GameError`): "Os navios ainda estão sendo posicionados." (tiro no
  posicionamento), "Aguarde sua vez." (tiro fora da vez), "Escolha uma casa da grade." (fora da grade
  ou formato), "Você já atirou nessa casa." (repetido, sem perder a vez), "A batalha já começou; a
  frota não muda mais." (`ready`/`unready` na batalha), "Sua frota já está pronta." (`ready` repetido),
  "Sua frota ainda não está pronta." (`unready` sem Pronto), "Jogada inválida." (tipo desconhecido).
  A recusa depois do fim vem da base ("Esta partida já terminou."), que corresponde ao "A partida
  terminou." da spec; a base não é mudada por causa da diferença de redação.
- **Rationale**: FR-014; toque duplo em Disparar: o primeiro tiro passa a vez e o segundo recebe
  "Aguarde sua vez." sem mudar nada (caso-limite da spec).
- **Alternatives considered**: mudar a mensagem da base — mudaria o texto do Jogo da Velha sem
  necessidade.

## Decisão 12 — Computador: algoritmos dos três níveis

Todos os níveis recebem só a visão do assento (`chooseShot(view, seat, level, random)`), atiram só em
casas `.` da grade do adversário e usam só o `random` injetado. "Acerto aberto" = casa `x` (acertada,
navio ainda não afundado). A frota do computador é sorteada por `randomFleet` em todos os níveis.

- **Fácil (casual)**: com acertos abertos, em 35% das vezes atira numa casa ortogonal livre vizinha
  de um acerto aberto sorteado; no resto, numa casa livre qualquer, sorteada. Não segue linha nem
  insiste. Média esperada: ~85–92 tiros.
- **Médio (caça e persegue)**: sem acertos abertos, casa livre sorteada (sem paridade). Com acertos
  abertos, pega o grupo (casas `x` ligadas na ortogonal) maior, sorteando no empate: com 2 ou mais
  casas alinhadas, atira numa das pontas livres da linha; com uma casa (ou pontas bloqueadas), numa
  vizinha ortogonal livre. Não usa a regra de não encostar. Média esperada: ~60–68 tiros.
- **Difícil (densidade de probabilidade com exclusões)**: exclui as casas vizinhas (8 direções) de
  navios afundados e as **diagonais** de acertos abertos (navios são retos e não se encostam, então
  nenhuma casa diagonal a um acerto pode ter navio). Para cada navio restante (tamanhos conhecidos por
  `remaining`), enumera todas as posições que não passam por água, afundado ou casa excluída e que
  não encostam num acerto aberto fora delas. Sem acertos abertos, cada posição vale 1; com acertos
  abertos, só contam as posições que cobrem pelo menos um, com peso 50^k (k = acertos cobertos). Atira
  na casa livre de maior soma, sorteando no empate. Se tudo somar 0 (não deveria), usa o médio. Média
  esperada: ~42–50 tiros.
- **Rationale**: FR-022 a FR-024 e US3 (casual / persegue / descarta o impossível e prefere o mais
  provável). A enumeração tem no máximo 5 × 180 posições por tiro: bem abaixo de 1 ms no Node.
- **Alternatives considered**: difícil por amostragem de frotas completas consistentes (Monte Carlo) —
  um pouco melhor, mas lento e com tempo variável; médio com paridade de tabuleiro de xadrez — aproxima
  demais o médio do difícil e reduz a margem da ordenação.

## Decisão 13 — Computador cego à frota adversária

- **Decisão**: `rules.ai.choose(state, seat, level, random)` faz só
  `chooseShot(rules.viewFor(state, seat, { kind: 'pvp', outcome: null }), seat, level, random)` na
  batalha e `{ type: 'ready', fleet: randomFleet(random) }` no posicionamento. `naval-ai.js` não
  importa `naval.js` nem recebe o estado. Teste: pares de estados com a mesma visão do assento e
  frotas adversárias diferentes produzem o mesmo tiro com a mesma semente (200 posições sorteadas).
- **Rationale**: FR-022 e regra do contrato `turn-rules.md` ("`ai.choose` só usa o que `viewFor`
  revelaria").
- **Alternatives considered**: confiar em revisão de código — não é verificável automaticamente.

## Decisão 14 — Como os níveis são medidos nos testes

- **Decisão**: duas séries determinísticas (sementes fixas), em `tests/naval-ai.test.js`:
  1. **Média de tiros (critério da spec 014, SC-006)**: 500 frotas sorteadas por `randomFleet` com
     semente fixa; cada nível atira sozinho contra as **mesmas** 500 frotas (mesma semente por frota
     nos três níveis), usando o estado das regras com a vez devolvida ao atirador após cada tiro (o
     outro lado não atira). Exige média(fácil) − média(médio) ≥ 5 e média(médio) − média(difícil)
     ≥ 5 (ordenação estrita com margem, para não depender de ruído), e que todas as 1 500 partidas
     terminem em no máximo 100 tiros sem tiro repetido. As médias medidas ficam registradas na saída
     do teste.
  2. **Regra dos 70% da spec 003 (FR-010c)**: 200 partidas completas difícil × médio e 200 médio ×
     fácil pelas regras (computador posicionando e atirando dos dois lados), alternando quem começa;
     o nível mais forte vence pelo menos 70% (não há empate na Batalha Naval).
  **Tempo**: o maior tempo de `ai.choose` medido nas séries fica ≤ 20 ms no Node dos testes (folga
  grande para o limite de 2 s com o atraso de 400–900 ms da base no aparelho host). O total das séries
  fica abaixo de ~15 s no `npm test`.
- **Rationale**: a spec 014 fixa a ordenação estatística por média de tiros (decisão do dono); a
  spec 003 fixa a regra dos 70% para todos os jogos de duas pessoas; medir os dois cumpre as duas.
- **Alternatives considered**: só confrontos diretos — mede sorte de quem começa junto; só médias —
  deixaria de cumprir o texto do FR-010c da 003.

## Decisão 15 — Pausa e prontidão do computador

- **Decisão**: o computador usa o atraso natural da base (400–900 ms sorteado, `cpu.js`) antes de
  cada tiro — é a "pausa mínima perceptível da ordem de meio segundo" que a spec deixou para o plano —
  e o mesmo atraso para mandar a frota no posicionamento, ficando "Pronto" em menos de 1 s sem nenhuma
  ação do humano. Na demonstração, o passo fixo de ~1 s da base vale para posicionar e atirar.
- **Rationale**: FR-010, FR-023; nenhum código de tempo novo.
- **Alternatives considered**: frota do computador com atraso zero — exigiria uma exceção no executor
  para um ganho imperceptível.

## Decisão 16 — Interação de posicionamento

- **Decisão**: lista dos 5 navios em botões ≥ 44 px (nome, tamanho em quadradinhos e estado). Tocar
  uma casa com um navio escolhido (ou, sem escolha, o próximo maior ainda fora da grade) cria a
  **prévia** com a primeira casa ali, já deslocada para caber na grade; Girar (pivô na primeira casa),
  setas ← ↑ → ↓ (uma casa por toque; inativas quando sairiam da grade), Confirmar e Cancelar ficam
  numa barra de ≥ 44 px. Prévia inválida aparece com traço de perigo e o motivo escrito (girar pode
  sair da grade: "O navio sai da grade."), e Confirmar fica inativo com o motivo. Tocar um navio
  colocado o transforma em prévia (mover/girar) com "Retirar". Botões Aleatório, Limpar e Pronto
  ("Faltam 2 navios" quando inativo; "Editar frota" depois de pronto, até a batalha começar).
- **Rationale**: FR-007, FR-008, FR-009; SC-005 (nenhum navio fora da casa pretendida em 360 px).
- **Alternatives considered**: arrastar navios — gesto impreciso em casas de ~26 px e difícil para
  leitor de tela; tocar a casa e o navio ir direto — exige acertar a casa pequena de primeira.

## Decisão 17 — Layout: uma grade com seletor ou duas lado a lado

- **Decisão**: tamanho da grade = `min(largura disponível, altura disponível)` (11 trilhas: rótulos +
  10 casas; trilha de rótulo menor), por CSS (`min()`, `vw`/`dvh` com reserva `vh`) e media queries
  — sem `:has()` e sem container queries no essencial. Com largura de página ≥ 720 px, as duas grades
  ficam lado a lado (Minha frota e Alvo; para espectadores, o mar de cada jogador); abaixo disso, uma
  grade por vez com o seletor "Minha frota / Alvo" (dois botões ≥ 44 px, `aria-pressed`). Em paisagem
  baixa (altura ≤ 500 px, como na 005) a grade usa a altura e os controles vão para uma coluna ao
  lado. Troca automática para Alvo quando a vez do jogador chega; tiros recebidos geram aviso (toast
  e região `aria-live`) sem trocar a grade. No posicionamento, só a própria grade aparece.
- **Rationale**: FR-026, FR-027, SC-007; mesmos limites de layout da 005/006 verificados no E2E.
- **Alternatives considered**: duas grades pequenas empilhadas em 320 px — casas de ~13 px, ilegíveis;
  medir o espaço por JavaScript — o CSS resolve e o E2E mede.

## Decisão 18 — Cores do tema e símbolos

- **Decisão**: `style.css` do jogo define só aliases locais que apontam para variáveis do tema, em
  dois mapeamentos fixos (o resto do CSS usa só os aliases):

  | Alias | Sem a 007 (app só escuro, 3.2.2) | Com a 007 ([theme-tokens.md](../007-tema-claro-escuro/contracts/theme-tokens.md)) |
  | --- | --- | --- |
  | `--naval-sea` | `var(--card-2)` | `var(--board-cell)` |
  | `--naval-line` | `var(--line)` | `var(--board-line)` |
  | `--naval-ship` | `var(--muted)` | `var(--muted)` |
  | `--naval-hit` | `var(--danger)` | `var(--danger-text)` |
  | `--naval-miss` | `var(--text)` | `var(--text)` |
  | `--naval-sunk` | `var(--line)` | `var(--line)` |
  | `--naval-aim` | `var(--highlight)` | `var(--highlight-text)` |
  | `--naval-ok` | `var(--ok)` | `var(--ok-text)` |

  Com a 007, as cores de preenchimento (`--danger`, `--highlight`, `--ok`) **não** servem para
  traço sobre a casa clara: `--danger` (#FF7A7A) sobre `--board-cell` claro (#FFFCF5) fica abaixo de
  3:1; por isso os aliases usam as variantes `-text`, que a 007 garante legíveis nos dois temas.
  Nenhum token novo é necessário (regra 4 da 007); se o E2E acusar contraste < 3:1 em algum par,
  o token é proposto no contrato da 007, nunca criado no CSS do jogo. Sem opacidade nas cores de
  estado (opacidade derruba o contraste medido). Cada
  estado tem símbolo além da cor: água = ponto pequeno; acerto = ✕ grosso; afundado = casa cheia com
  ✕ e contorno contínuo do navio; navio próprio = segmentos arredondados; casa marcada = anel grosso
  com mira; prévia válida = traço contínuo; prévia inválida = traço tracejado com ⚠. Teste
  automático procura cores fixas (`#hex`, `rgb(`, `hsl(`, nomes de cor) no `style.css` do jogo.
- **Rationale**: FR-028, SC-009 (escala de cinza, contraste ≥ 3:1 medido no E2E nos dois temas).
- **Alternatives considered**: cores próprias do jogo (azul do mar) — quebram no tema claro e fogem da
  paleta da 004.

## Decisão 19 — Animações e vibração

- **Decisão**: se a 008 existir, usar os movimentos nomeados que ela reserva para a Batalha Naval
  ([motion-api.md › Uso esperado](../008-animacoes/contracts/motion-api.md)): água e acerto →
  `entrar(el, { from: 'pop' })` na marca nova, conforme o resultado vindo do host (220 ms); afundou
  → `destacar` nas casas do navio em sequência (240 ms por casa, ≤ 600 ms no total); tiro recusado →
  `recusar` na casa marcada (300 ms); Pronto → `selecionar` (160 ms); revelação das frotas no fim →
  `revelar` na grade, só quando a visão passa a ter `fleets` (300 ms); vitória → a comemoração da
  base (`match-ui.js`, mascote "comemorando"; com a 008, `comemorar({ mascotEl })`). **Nunca**
  `capturar` (tira o elemento do DOM, e as casas do navio afundado ficam na grade). Sem a 008,
  keyframes CSS equivalentes, com os mesmos limites, só em `transform`/`opacity` dentro de
  `@media (prefers-reduced-motion: no-preference)`. Anima só as casas cujo código mudou entre
  duas visões seguidas **da mesma mesa e partida** com a tela visível (mesma técnica do Jogo da Velha):
  ao reconectar, trocar de mesa ou voltar do segundo plano, nada é repetido. A animação nunca atrasa o
  estado. Vibração com `haptic()` da 006 (`public/js/platform.js`): 15 ms ao disparar; 30 ms quando um navio próprio é atingido;
  falha em silêncio sem suporte.
- **Rationale**: FR-029, FR-030, FR-032; regras FR-005 a FR-010 da 008 (sem fila, sem bloquear
  toques, sem revelar informação oculta pelo movimento: a animação só usa o que já está na visão).
- **Alternatives considered**: animar o tiro voando da grade ao alvo — mais longo, cruza as duas grades
  (que nem sempre estão na tela) e não acrescenta informação.

## Decisão 20 — Resultado, motivo e estatísticas

- **Decisão**: `outcome` da regra = `{ winner: 1 − s, reason: 'win', detail: { fleetSunk: s } }` quando
  todos os navios do assento `s` afundaram. O texto do motivo usa `texts.win: 'Afundou toda a frota.'`
  no `outcomeText` do `match-ui.js` (extensão opcional da 009: acrescenta o texto à frase de vitória;
  sem `texts.win` nada muda). Desistência, abandono e reivindicação usam os textos da base. O
  tabuleiro mostra, com o resultado, o painel de cada jogador: tiros, acertos e pontaria
  (`round(100 × acertos ÷ tiros)` %, "—" sem tiros), calculados das grades públicas.
- **Rationale**: FR-017, FR-018; mesma extensão que a 009 já planeja, sem duplicar ganchos
  (`texts.outcome` da 013 também serviria; quem chegar primeiro implementa e a outra reusa).
- **Alternatives considered**: estatísticas no placar da sessão — a spec as limita à tela de resultado.

## Decisão 21 — Leitor de tela

- **Decisão**: cada casa é um `<button>` com `aria-label` "C5, água" / "C5, acerto" / "C5, Cruzador
  afundado" / "C5, ainda não atirado" (alvo) e "C5, seu Cruzador" / "C5, seu Cruzador, atingido" /
  "C5, tiro na água" (minha frota); grade em `role="group"` com rótulo ("Alvo: mar de Bia"); sem papel
  `grid` (exigiria navegação por setas, como decidido no Jogo da Velha). Resultados de tiros,
  "Bia já posicionou a frota", início da batalha e quem começa vão para uma região `aria-live="polite"`.
- **Rationale**: FR-031; US5 cenário 7.
- **Alternatives considered**: `role="grid"` com setas — mais trabalho e testes sem pedido da spec.

## Decisão 22 — Desempenho e tamanho da visão

- **Decisão**: visão pública de uma mesa ≤ 1 KB em JSON (duas strings de 100 caracteres + listas
  curtas); com frotas reveladas e `mine`, ≤ 1,4 KB. O teste de carga da base ganha um caso com 8
  jogadores em 4 mesas de Batalha Naval: cada tiro monta e serializa as visões de todos (host + 8) em
  < 1 s com folga (SC-001).
- **Rationale**: a base difunde todas as mesas a todos a cada mudança.
- **Alternatives considered**: difundir só a mesa alterada — mudança de protocolo desnecessária no
  tamanho atual.

## Decisão 23 — Metadados, "Como jogar" e versão

- **Decisão**: `meta = { id: 'naval', name: 'Batalha Naval', icon: '🚢', description: 'Esconda sua
  frota numa grade 10×10 e afunde a do adversário, um tiro por vez. Mesas simultâneas, escolha do host
  ou quem ganha fica.', minPlayers: 1, maxPlayers: 200, playersLabel: 'Em duplas por mesa ou contra o
  computador', shortDescription: 'Esconda sua frota e afunde a do adversário, tiro a tiro.' (56
  caracteres), color: 'sun', options: [] }`. A cor `sun` evita repetir o vizinho imediato (Damas,
  `cream`) e os vizinhos já planejados em `mint`; o teste de vizinhos da 006 (`gameColor`) confirma na
  implementação com a ordem real do catálogo, e a cor muda se ele acusar repetição. "Como jogar" (6
  tópicos): grade e frota; não encostar; posicionar (à mão ou Aleatório) e Pronto; um tiro por vez,
  alternado mesmo acertando; avisos Água/Acertou/Afundou; vence quem afundar toda a frota, e as frotas
  aparecem no fim. Versão: **3.x.0 (definida no release)**, MINOR, com `versionCode` maior que o da
  versão instalada anterior e assinatura fixa.
- **Rationale**: FR-001, FR-004; regra de metadados da 006.
- **Alternatives considered**: opções de variante (salva, grade maior) — fora de escopo.
