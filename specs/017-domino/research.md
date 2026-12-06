# Research: Dominó

Decisões técnicas da etapa do Dominó da [spec 003](../003-jogos-classicos/spec.md) (pendência P9).
As decisões da base de partidas ([003 › research](../003-jogos-classicos/research.md), Decisões 1 a
10) continuam valendo e não são repetidas aqui. Não restou nenhum ponto em aberto: tudo o que a
[spec](./spec.md) não fixou foi decidido abaixo, com o motivo e as alternativas.

## Decisão 1 — Identificador, registro e opção de partida

- **Decisão**: id `domino` (sem acento: arquivos `public/core/games/domino.js` e
  `public/games/domino/`; a tela mostra "Dominó"). Registrado em `public/core/games/index.js` na
  ordem de entrega da 003 (depois do Sudoku, se ele já estiver registrado; antes do Ludo). O modo de
  partida é uma **opção do plugin** (`meta.options`), escolhida pelo host em Criar sala/lobby como as
  opções do Bingo: chave `alvo`, tipo `select`, valores `'6-rodadas'` (padrão) e `'100-pontos'`.
  O rótulo na tela é **"Meta da partida"** (não "Modo de partida"), porque o `match-ui` já usa
  "Modo de partida" no seletor de formação das mesas ("Uma mesa" / "Mesas simultâneas") e os dois
  controles aparecem para o host; nos textos da spec, "modo de partida" continua sendo o nome da
  regra.
- **Motivo**: a regra de `index.js` aceita só `[a-z0-9-]`; a opção do plugin já tem seletor, texto
  de ajuda e normalização pela central (`game-plugin.md`), e chega às regras em `init(options, …)`
  sem nenhuma ação nova. Trocar de modo exige encerrar e iniciar o jogo de novo; o placar da sessão
  sobrevive (`ctx.session`).
- **Alternativas**: modo por mesa no `startRound` (permitiria mesas com modos diferentes ao mesmo
  tempo, o que a spec não pede e complica o placar e o "Como jogar"); ação `setGoal` entre rodadas
  de mesas (mais um controle no painel do host para um caso raro).

## Decisão 2 — Onde fica a extensão da base de partidas (FR-028)

- **Decisão**: estender `public/core/match/turn-game.js` e `public/core/match/tables.js` com
  **campos opcionais** no módulo de regras, todos com padrão igual ao comportamento atual
  ([contracts/match-multiseat.md](./contracts/match-multiseat.md)):

  | Campo de `rules` | Padrão (Jogo da Velha) | Dominó |
  | --- | --- | --- |
  | `minSeats` | igual a `seats` | `2` (com `seats: 4`) |
  | `teamSeats(n)` | ausente (sem duplas) | `n === 4 ? [[0, 2], [1, 3]] : null` |
  | `seatLabels` | lista fixa | função `(n, teams) → string[]` |
  | `teamLabels` | ausente | `['Dupla Laranja', 'Dupla Amarela']` |
  | `modes` | `['tables', 'host', 'queue']` | `['host', 'tables']` |
  | `rematchSeats` | `'rotate'` | `'keep'` |
  | `absence` | `'claim'` | `'skip'` (exige `setAway`) |
  | `interval(state)` / `resume(state, random)` | ausentes | intervalo entre rodadas |
  | `init(options, random, setup)` | 3º argumento ignorado | usa `setup.seats` e `setup.teams` |
  | `outcome().winners` | ausente (usa `winner`) | lista de assentos vencedores |

- **Motivo**: princípio III — o Jogo da Velha e o Bingo continuam sem nenhuma linha alterada e os
  testes atuais da base passam como estão (SC-010); o Ludo (spec 018) reaproveita `minSeats`,
  `modes`, `absence: 'skip'` e `winners` sem mudar nada aqui. Cada campo é pequeno e testado com um
  jogo fictício (`tests/match-multiseat.test.js`), como a 003 fez com o "Rápido".
- **Alternativas**: (a) uma segunda base só para jogos de 2 a 4 — duplicaria espectadores, placar,
  reconexão e interface; (b) o Dominó controlar mesas e duplas sozinho — viola a 003 (mesas são da
  base) e o Ludo teria de repetir tudo; (c) `seats` virar objeto `{min, max}` — quebraria a validação
  e o código que lê `rules.seats` como número.
- **Ordem de entrega e nomes compartilhados com a 018**: a 003 entrega o Dominó antes do Ludo, e a
  [research da 018](../018-ludo/research.md) (Decisão sobre a base) diz que, se a 017 chegar antes,
  os nomes da 017 valem. O contrato do Ludo
  ([018 › match-seats](../018-ludo/contracts/match-seats.md)) usa outros nomes para as mesmas ideias;
  a correspondência é:

  | 017 (este contrato) | 018 (match-seats) |
  | --- | --- |
  | `seatLabels(n, teams)` (função) | `seatLabelsFor(n)` |
  | `init(options, random, {seats, teams})` | `init(options, random, {seatCount, starter})` |
  | `startRound {players: [ids], teams?}` | `startRound {seats: [{id} \| {cpu}]}` |
  | `rematchSeats: 'keep'` | `keepSeatsOnRematch: true` + `starterOf` |
  | `absence: 'skip'` + `setAway(state, seats)` (conjunto completo) | `seatStatus(state, seat, 'active' \| 'skipped' \| 'left')` |
  | fim automático por abandono quando só um lado fica ativo | `claimWin` pelo único ativo |

  Regra (revisão entre specs 007–019, `specs/ROADMAP-007-019.md`): a **017 é a dona** e vem antes
  do Ludo. O contrato da 018 foi reescrito como lista de acréscimos sobre este (com a tabela acima
  como correspondência dos nomes antigos): `setup.starter` + `starterOf`, `random` em `applyMove`,
  3º argumento `out` em `setAway(state, seats, out)` (o Dominó o ignora), `absenceEnd: 'claim'`
  (padrão `'abandon'`, que é o fim automático daqui) e o computador misto (`{cpu: nível}` em
  `startRound {players}`, `demo/playCpu {levels}`, `replaceWithCpu`, `former`, `withCpu`). Nada
  disso muda o Dominó.

## Decisão 3 — Formação das mesas nos dois modos

- **Decisão**:
  - **Uma mesa** = modo `host` da base, generalizado: `startRound {players: [ids], teams?}` com 2 a
    `seats` jogadores conectados e distintos ("Escolha de 2 a 4 jogadores conectados."). O payload
    antigo `{pair}` continua valendo para o Jogo da Velha. Rótulo na tela: "Uma mesa".
  - **Mesas simultâneas** = modo `tables`: quando `minSeats < seats`, a base usa
    `groupSizes(N, min, max)` — `k = ⌈N / max⌉` mesas, tamanhos `⌊N / k⌋` ou `⌈N / k⌉` (diferem em no
    máximo 1), maiores primeiro — e `drawGroups` sorteia quem vai para cada mesa, com prioridade para
    `benched` como hoje. Ninguém sobra (com `min = 2` e `N ≥ 2` sempre cabe). Com `min = max` a base
    usa o `drawPairs` atual, sem mudança.
  - **Quem ganha fica** não é oferecido: `rules.modes` filtra o seletor e `setMode` recusa
    ("Modo não disponível neste jogo.").
- **Conferência** (US4 cenário 1): 5 → 3 + 2; 6 → 3 + 3; 7 → 4 + 3; 8 → 4 + 4; 9 → 3 + 3 + 3;
  10 → 4 + 3 + 3; 2, 3, 4 → uma mesa.
- **Alternativas**: encher mesas de 4 e deixar o resto numa mesa menor (7 → 4 + 3 igual, mas
  9 → 4 + 4 + 1, que não joga); sempre mesas de 4 com quem sobra assistindo (contraria FR-021).

## Decisão 4 — Duplas e ordem da mesa

- **Decisão**: com 4 assentos, as duplas são os assentos `{0, 2}` (Dupla Laranja) e `{1, 3}` (Dupla
  Amarela); como a vez gira 0 → 1 → 2 → 3, os parceiros ficam frente a frente e cada assento é
  seguido por um adversário (FR-005); quando esse adversário passa ou é pulado, a vez chega ao
  parceiro de quem jogou, sem mudar a ordem. A base guarda `table.teams` e passa `setup.teams` às regras.
  - Uma mesa, `teams: 'draw'` (padrão) ou ausente: a base sorteia a ordem dos 4 nos assentos.
  - Uma mesa, `teams: [[a, b], [c, d]]` (escolha do host): `a` e `b` vão para `{0, 2}` e `c` e `d`
    para `{1, 3}`, com a ordem dentro de cada dupla sorteada.
  - Mesas simultâneas: a ordem sorteada pelo `drawGroups` já define as duplas (sorteio, US4 cenário
    2).
  - Nova ação do host `redrawTeams {table}` (só em mesa de 4 com a partida terminada e sem nova
    partida começada): sorteia de novo os assentos; o "jogar de novo" seguinte usa as duplas novas
    (FR-020).
- **Motivo**: a regra "parceiros frente a frente" vira uma propriedade fixa dos índices, simples de
  testar; a cor de cada dupla vem do índice, não do jogador.

## Decisão 5 — Várias rodadas dentro de uma partida e intervalo entre rodadas

- **Decisão**: a **partida** da base é a partida inteira de Dominó (todas as rodadas); o estado das
  regras guarda a rodada atual (`deal`), o placar da partida e a revelação do fim de rodada. Ao fim
  de uma rodada que não encerra a partida, as regras entram na fase `pause` (`turn` = `null`,
  `outcome` = `null`) e `rules.interval(state)` devolve `ROUND_PAUSE_MS` = 15 000 ms. A base agenda
  `rules.resume(state, random)` (embaralha e distribui a nova rodada com o `random` injetado) ao fim
  do prazo **ou** antes, quando todos os jogadores humanos conectados e não pulados da mesa tocam
  "Próxima rodada" (nova ação do jogador `ready {table}`). A visão da mesa traz
  `pause: {until, ready: [ids]}`.
- **Nome no código**: `deal` (rodada do Dominó) para não confundir com `sess.round` (rodada de
  mesas da base). Na tela, "rodada" é a do Dominó; a da base aparece como "rodada de mesas".
- **Motivo**: o fim de rodada precisa ficar na tela tempo suficiente para conferir as peças
  contadas (FR-015, FR-018), mas sem travar a mesa se alguém sair do aparelho; o `random` só chega
  às regras pela base (constituição I, contrato turn-rules). Partidas como unidade da base mantêm o
  placar da sessão correto: conta a partida, não a rodada (FR-026).
- **Alternativas**: (a) rodada = partida da base, com a base somando o placar da partida — exigiria
  um conceito de "série" na base só para o Dominó; (b) próxima rodada como jogada de quem começa —
  quem não começa não consegue fechar a revelação e, se quem começa estiver pulado, a mesa trava;
  (c) semente própria no estado para embaralhar dentro de `applyMove` — contraria "só usa o
  `random` injetado".

## Decisão 6 — Desconexão, saída e "pulado" (FR-025)

- **Decisão**: com `absence: 'skip'`, a base guarda por partida dois conjuntos: `expired` (prazo de
  5 min vencido; sai do conjunto quando o jogador reconecta) e `out` (saiu da sala, foi removido ou
  desistiu; fica até o fim da partida). Sempre que `expired ∪ out` muda, a base chama
  `rules.setAway(state, seats)`, que devolve um estado novo: as regras pulam esses assentos ao passar
  a vez (como um passe, anunciado "<nome> foi pulado") e os ignoram no teste de jogo trancado
  ("nenhum jogador **ativo** pode jogar nem comprar"); as peças deles continuam na mão e contam. Se o
  assento da vez entra no conjunto, a vez passa na hora.
  - **Fim por abandono**: depois de cada mudança, se só um lado (jogador ou dupla) tem algum assento
    fora de `expired ∪ out`, a base encerra a partida com `{winners: assentos desse lado, reason:
    'abandono'}`. Com 2 jogadores, isso acontece 5 min depois da queda de um deles, sem reivindicar.
  - **Desistir** (`resign`) vira "Sair da partida": o assento entra em `out` (conta como derrota no
    placar da sessão; o jogador pode assistir a outras mesas).
  - `claimWin` não existe nesse modo (`claimable` sempre `null`); `holdsPlayer` e "mesa em andamento
    do jogador" ignoram assentos em `out`.
  - O jogador que reconecta depois dos 5 min sai de `expired`; como a vez nunca para num assento
    pulado, ele volta a jogar na vez seguinte dele (003 › FR-009).
- **Abertura obrigatória com quem começa pulado**: se o dono da peça de abertura (sena, maior
  carroça ou maior peça) for pulado antes de abrir, a abertura fica livre para o próximo jogador
  ativo, que pode abrir com qualquer peça.
- **Motivo**: a spec 003 manda pular (não encerrar) em jogos de mais de dois; com dois, "restar um
  só ativo" resolve o caso sem regra especial. Saber quem está ausente é da base (conexão); o efeito
  na vez é das regras.
- **Alternativas**: a base aplicar uma jogada "passe" pelo ausente (as regras do Dominó não têm
  passe manual, e o trancado ainda precisaria saber quem está ativo); encerrar a partida como no
  Jogo da Velha (contraria a 003 para 3+ jogadores).

## Decisão 7 — Regras do jogo: algoritmos

- **Peças**: `[a, b]` com `a ≥ b` (forma canônica), 28 no total; valor `a × b`; carroça `a === b`.
  Identificador na jogada e nos testes: o próprio par (`{tile: [6, 5]}`; `[5, 6]` é aceito e
  normalizado).
- **Embaralhar e distribuir**: `shuffle` de Fisher–Yates com o `random` injetado (o mesmo de
  `tables.js`); 7 peças por assento na ordem dos assentos; o resto forma o monte, comprado do topo.
- **Abertura da primeira rodada** (FR-003): procura a sena; senão a maior carroça; senão a peça de
  maior soma (empate: maior ponta). Quem tem a peça começa e `state.opening` guarda a peça
  obrigatória (pública: "Ana começa: tem o 6|6").
- **Encaixe** (FR-006, FR-007): uma peça cabe na ponta `e` se tem o número `e`. Se cabe nas duas
  pontas e o resultado é diferente (só acontece quando a peça é `left|right` com `left ≠ right`), a
  jogada precisa de `end`; senão a base aceita sem `end` e escolhe a única forma (ou a direita, quando
  as duas dão o mesmo resultado).
- **Vez seguinte e passe automático** (FR-009, FR-010): depois de uma jogada, percorre os assentos
  a partir do seguinte, na ordem da mesa, e termina testando **quem acabou de jogar** (ele pode ter
  outra peça que encaixa: com 2 jogadores, se o outro passa, a vez volta para ele): assento pulado → registra "pulado" e segue; tem peça
  que encaixa → é a vez dele; não tem, mas pode comprar (2 ou 3 jogadores e monte com peças) → é a
  vez dele (ele toca "Comprar"); não tem e não pode comprar → registra "passou" e segue. Se a volta
  completa (incluindo quem jogou) termina sem ninguém, é **jogo trancado**.
- **Compra**: só para o assento da vez, sem peça que encaixe, com monte não vazio e 2 ou 3
  jogadores; tira a peça do topo para a mão; se ela não encaixa e o monte acabou, a vez passa
  (passe automático) pelo mesmo percurso.
- **Fim de rodada** (FR-012 a FR-018): batida (mão vazia depois da jogada) ou trancado. Lados = cada
  assento sozinho ou as duplas. Total de um lado = soma dos valores das mãos dos seus assentos.
  Batida: vence o lado de quem bateu. Trancado: vence o lado de menor total; empate no menor total →
  ninguém. Pontos ganhos = soma dos totais dos **outros** lados. "6 rodadas": +1 vitória ao lado
  vencedor; partida termina em 6. "100 pontos": soma os pontos; partida termina em ≥ 100.
- **Quem começa a rodada seguinte** (FR-004): quem bateu; no trancado vencido por jogador sozinho,
  ele; por dupla, o parceiro de menor total na mão (empate: o primeiro na ordem da mesa a partir de
  quem fez a última jogada, inclusive); trancado empatado: quem fez a última jogada. Se esse assento
  estiver pulado, o primeiro ativo depois dele. Abre com qualquer peça.
- **Garantia de término** (SC-005): cada jogada tira uma peça das mãos e cada compra tira uma do
  monte; o percurso da vez é limitado a `n` assentos; logo cada rodada termina em no máximo
  28 jogadas + 14 compras. A partida termina porque toda rodada não empatada soma 1 vitória (modo 6
  rodadas) ou pontos ≥ 0 — e rodadas empatadas ou de 0 ponto não podem se repetir para sempre na
  prática; os testes de simulação fixam um teto (Decisão 11) para pegar qualquer laço.

## Decisão 8 — Informação oculta (FR-023, SC-004)

- **Decisão**: `viewFor(state, seat)` monta a visão do zero, campo a campo (nunca copia o estado e
  apaga partes): pública = linha, pontas, contagem de cada mão, tamanho do monte, placar da partida,
  registro público (jogadas com a peça, compras sem a peça, passes, pulos), abertura obrigatória e,
  só na fase `pause` ou com a partida encerrada, as mãos reveladas com valores e totais. `mine` (só
  quando `seat` é um índice) = a própria mão, as peças que encaixam agora com as pontas possíveis,
  `canBuy` e a última peça comprada por ele. O monte (peças e ordem) **nunca** sai do host, nem no
  fim da rodada.
- **Eventos**: `moved` continua só com `{table, seat}`; nenhum evento leva peça.
- **Host**: o painel do host recebe a visão pública (`seat = null`); o "Jogar também" é um jogador
  comum e recebe só a própria mão. Testado em `tests/domino-hidden.test.js` serializando a visão de
  cada destinatário e procurando qualquer peça de outra mão ou do monte.
- **Alternativas**: filtrar no cliente (proibido pela 003 › FR-005); revelar o monte no fim da rodada
  (a spec não pede e só aumenta o que precisa ser testado).

## Decisão 9 — Computador

- **Decisão**: **não há computador** no Dominó (spec FR-027; 003 › Clarifications, US8,
  Assumptions › Computador). O módulo de regras não exporta `ai`; a base já devolve "Este jogo não
  tem adversário computador." para `playCpu` e `demo`. Duas mudanças genéricas para jogos sem
  computador: a visão passa a ter `cpu: boolean` (o `match-ui` esconde o convite "Jogar contra o
  computador" e a demonstração) e a recusa de rodada com menos de 2 jogadores usa um texto sem
  computador ("São necessários 2 jogadores."). Nada muda no Jogo da Velha (tem `ai`).
- **Medição de níveis**: não se aplica (sem níveis). Os testes de simulação usam um **jogador
  automático de teste** (escolhe ao acaso entre `legalMoves`, com semente fixa) que existe só em
  `tests/`, não é entregue no app e não é um adversário.

## Decisão 10 — Interface do tabuleiro

- **Decisão**: cliente `public/games/domino/client.js` dentro do `match-ui`
  ([contracts/domino-board-ui.md](./contracts/domino-board-ui.md)):
  - **Linha da mesa em serpentina**: as peças ficam em fileiras que alternam o sentido (ida e
    volta), com as carroças atravessadas; o tamanho da peça diminui até caber a linha inteira (28
    peças) na área disponível, sem rolagem horizontal. A linha não é tocável (não precisa de 44 px).
    O cálculo (`lineLayout(count, doubles, width, height)`) é puro, em
    `public/games/domino/layout.js` (sem importações, testável em Node).
  - **Pontas abertas** em dois selos grandes com o número das pontas, sempre visíveis acima da mão.
  - **Mão**: peças em pé com pelo menos 44 × 76 px, em quantas fileiras precisar (7 peças em
    320 px ocupam 2 fileiras); acima de 3 fileiras, só a área da mão rola na vertical. As que
    encaixam ficam destacadas (borda e marca, não só cor).
  - **Escolha de ponta**: quando necessária, dois botões ≥ 44 px "Encostar no 3" / "Encostar no 5"
    abaixo da mão, sem toque na linha.
  - **Comprar**: botão ≥ 44 px só com 2 ou 3 jogadores, ativo quando `mine.canBuy`.
  - **Paisagem baixa**: linha à esquerda, mão e botões à direita, pontas e vez sempre visíveis.
- **Motivo**: FR-029/SC-006 e a experiência do Jogo da Velha e do Quatro em Linha (alvo de toque é
  o objeto da mão, não o tabuleiro).
- **Alternativas**: linha com rolagem horizontal (proibida pela constituição II); escolher a ponta
  tocando na linha (alvos minúsculos em 320 px); arrastar a peça (difícil com leitor de tela e em
  telas pequenas).

## Decisão 11 — Testes de simulação e duração (SC-005)

- **Decisão**: `tests/domino-sim.test.js` joga partidas completas com o jogador automático de teste
  (Decisão 9) e sementes fixas: 50 partidas para cada combinação de 2, 3 e 4 jogadores × "6 rodadas"
  e "100 pontos" (300 partidas). A cada passo confere a conservação das 28 peças (mãos + monte +
  linha, sem repetição), que `legalMoves` e `applyMove` concordam e que nenhuma rodada passa de
  28 jogadas + 14 compras; cada partida tem de terminar com vencedor em no máximo 200 rodadas. Mede
  também o número médio de jogadas por partida no modo "100 pontos" e o mostra no relatório do
  teste, com limite folgado (média entre 40 e 400 jogadas), só para detectar uma contagem errada;
  a duração real (≈ 16/15/25 min) é conferida pelo dono no aparelho (SC-011).
- **Alternativas**: medir tempo de relógio (depende da máquina); simulação sem semente (resultados
  que mudam a cada execução).

## Decisão 12 — Tema, movimento e cores

- **Decisão**: o `style.css` do Dominó só usa variáveis de `public/css/app.css` (`--card`,
  `--card-2`, `--line`, `--text`, `--muted`, `--highlight`, `--accent`, `--tint-orange`,
  `--tint-sun` e suas versões `-soft`); se a feature 007 estiver na `main`, usa os papéis de cor dela
  ([007 › theme-tokens](../007-tema-claro-escuro/contracts/theme-tokens.md)): mesa = `--board`,
  face da peça = `--piece-light`, pontos e borda = `--piece-light-edge` (peça sempre clara com
  pontos escuros nos dois temas, como uma peça de dominó real), linha divisória = `--board-line`,
  destaques = `--highlight`; e passa na varredura de cores fixas de `tests/theme-tokens.test.js`
  (que cobre `public/games/*/style.css` e `public/games/*/client.js`). Sem a 007: face = `--card-2`,
  pontos = `--text` (contraste ≥ 3:1, conferido no E2E). Duplas: "Dupla Laranja" (`--tint-orange`,
  marca ●) e "Dupla Amarela" (`--tint-sun`, marca ◆), sempre com rótulo e marca.
- **Movimento**: se a 008 estiver na `main`, usa as funções de `public/js/motion.js`
  ([008 › motion-api](../008-animacoes/contracts/motion-api.md), linha "017 Dominó"): `deslocar`
  (da mão até a ponta, para quem jogou), `entrar` (peça nova na linha para os outros; para os
  outros, a compra entra **de costas** no contador da mão de quem comprou, sem face), `revelar`
  (a face da peça comprada, só para o dono; e as mãos no fim da rodada, quando a visão de todos já
  as tem), `destacar` (contador do monte na compra) e `comemorar` (fim da partida, para o
  vencedor). Sem a
  008, uma animação local mínima com `@media (prefers-reduced-motion: no-preference)`, só em
  `transform`/`opacity`, ≤ 300 ms, escrita para ser trocada pelos nomeados sem mudar a lógica. Nenhum
  movimento mostra a face de uma peça que o destinatário não pode ver (008 › FR-028).
- **Motivo**: FR-031 e FR-032 da spec; Edge Cases de tema e de "reduzir movimento".

## Decisão 13 — Ficha do catálogo

- **Decisão**: `meta` com `name: 'Dominó'`, `icon: '🔳'` (reserva; a central usa
  `public/games/domino/icon.svg`, arte própria: duas peças cruzadas), `minPlayers: 2`,
  `maxPlayers: 200`, `playersLabel: 'De 2 a 4 por mesa; com 4, em duplas'`, `shortDescription:
  'Encaixe as peças pelas pontas e bata antes dos outros.'` (53 caracteres, uma frase),
  `description` completa com os dois modos de partida e as mesas, e `color`: **creme** por padrão
  (spec, Assumptions). Confirmado pela tabela de cores do catálogo em `specs/ROADMAP-007-019.md` (vizinhos
  Resta Um `orange`, Sudoku `mint`, Ludo `sun`, Xadrez `orange`); o teste de vizinhos de
  `catalog-meta.test.js` garante.
- **Motivo**: FR-034, contrato de metadados da 006; `minPlayers: 2` faz o lobby avisar o host antes
  de iniciar com 1 jogador (FR-027).

## Decisão 14 — Versão

- **Decisão**: **3.x.0 (definida no release)** — próxima MINOR livre depois da versão publicada no
  momento, com `versionCode` seguinte e a chave fixa (instala por cima). A 3.3.0 e a 3.4.0 estão
  reservadas para a 007 (tema) e a 008 (animações) nos planos delas; se o Dominó sair antes de uma
  delas, usa a primeira MINOR acima das reservadas (ex.: 3.5.0), como os planos dos outros jogos. Nenhum identificador de rede
  ou armazenamento muda; nenhuma chave nova em `localStorage` (a `juntaai.lastGame` da 006 passa a
  poder guardar `domino`).
