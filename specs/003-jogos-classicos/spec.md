# Feature Specification: Catálogo de jogos clássicos

> Produto renomeado para JuntaAí na v3.0.0; o texto abaixo mantém o nome da época.

**Feature Branch**: `003-jogos-classicos`

**Created**: 2026-12-05

**Status**: Draft

**Input**: User description: "os proximos jogos serão: Xadrez, Jogo Da Forca, Damas, Jogo da Velha, Ludo, Batalha Naval, Domino, Quatro em Linha, Reversi, Resta Um, Sudoku. Sugira jogos sem direitos autorais e tire suas duvidas quantos aos jogos listados."

## Visão geral

A central passa a oferecer onze jogos clássicos, além do Bingo. Todos são jogos tradicionais de
domínio público: as **regras** não são protegidas por direito autoral, mas **nomes comerciais,
marcas e artes** de versões vendidas no mercado são. Por isso a central usa sempre o nome genérico
de cada jogo e arte própria.

| Jogo | Jogadores | Tipo |
| --- | --- | --- |
| Jogo da Velha | 2 | turnos, tabuleiro 3×3 |
| Jogo da Forca | 1+ (palavra do banco ou escolhida por um jogador) | adivinhação |
| Quatro em Linha | 2 | turnos, grade 7×6 com gravidade |
| Reversi | 2 | turnos, tabuleiro 8×8 |
| Damas | 2 | turnos, tabuleiro 8×8 |
| Batalha Naval | 2 | turnos, informação oculta |
| Resta Um | 1 por aparelho | quebra-cabeça |
| Sudoku | 1 por aparelho | quebra-cabeça |
| Dominó | 2 a 4 | turnos, mãos ocultas |
| Ludo | 2 a 4 | turnos, dado |
| Xadrez | 2 | turnos, tabuleiro 8×8 |

## Clarifications

### Session 2026-12-05

- Q: Como formar as partidas de 2 jogadores com mais de 2 pessoas na sala? → A: Os três modos (mesas simultâneas, escolha do host, quem ganha fica), à escolha do host (registrado no /speckit-specify).
- Q: Como funcionam os quebra-cabeças na sala? → A: Modos corrida e livre, à escolha do host (registrado no /speckit-specify).
- Q: Quais jogos têm adversário computador? → A: Todos os jogos de duas pessoas, incluindo Xadrez, nos níveis fácil, médio e difícil (registrado no /speckit-specify).
- Q: O plano técnico cobre os 11 jogos ou só a primeira etapa? → A: Só a etapa 1 (base de partidas + Jogo da Velha + computador); cada jogo seguinte ganha seu próprio ciclo de plano e tarefas.
- Q: Nas Damas, regra oficial brasileira ou regra caseira? → A: As duas, à escolha do host ao iniciar (padrão: oficial).
- Q: No Dominó, quem não tem peça passa a vez ou compra do monte? → A: Com 4 (duplas) passa a vez; com 2 ou 3, compra do monte até poder jogar e passa quando o monte acabar. Vence a rodada quem bater (jogar todas as peças da mão); a partida é decidida por acúmulo, à escolha do host: vencer 6 rodadas ou somar 100 pontos (soma das peças que sobraram nas mãos dos adversários).
- Q: Na Forca com várias pessoas, palpites em turnos ou livres (todos ao mesmo tempo)? → A: Os dois modos, à escolha do host ao iniciar (padrão: turnos).
- Q: No Ludo, a peça sai da base só com 6 ou também com 1, e as barreiras valem? → A: Sai só com 6; barreiras desligadas por padrão, com opção do host para ativá-las.
- Q: No modo "100 pontos" do Dominó, cada peça vale a soma ou a multiplicação das pontas? → A: A multiplicação (ex.: 1|6 = 6, 3|3 = 9, 6|5 = 30; peças com branco valem 0), também para decidir o jogo trancado. Simulação: partidas cerca de 25% mais curtas que com a soma (≈16 min com 2, 15 com 3 e 25 com 4 jogadores, a 6 s por jogada).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Partidas de dois jogadores na sala (Priority: P1)

O host escolhe um jogo de duas pessoas (por exemplo, Jogo da Velha) e, ao iniciar, escolhe **como
formar as partidas** entre os jogadores da sala. Os três modos estão sempre disponíveis e podem ser
trocados entre rodadas:

- **Mesas simultâneas**: a sala se divide em pares e todos jogam ao mesmo tempo; com número ímpar,
  quem sobra assiste ou joga contra o computador (US8). A tela do host mostra todas as mesas.
- **Escolha do host**: o host escolhe os dois jogadores; os demais assistem à partida.
- **Quem ganha fica**: uma partida por vez; o vencedor enfrenta o próximo da fila e quem perde vai
  para o fim da fila. Em empate, os dois vão para o fim da fila e entram os dois primeiros (com 3
  jogadores, isso faz o que esperava enfrentar um dos que empataram). Quem entra na sala durante a
  sessão vai para o fim da fila. A fila aparece para todos.

Cada jogador vê o tabuleiro no seu celular e joga na sua vez. Quem não está jogando acompanha como
espectador (escolhendo qual mesa assistir, no modo de mesas simultâneas). A tela do host mostra as
partidas e o placar da sessão.

**Why this priority**: Nove dos onze jogos são de dois ou mais jogadores por turnos. Essa base é
pré-requisito para todos eles.

**Independent Test**: Com host e três jogadores, iniciar o Jogo da Velha, jogar uma partida até o
fim e conferir que a jogada de um aparece no outro em menos de 1 s, que jogadas fora da vez são
recusadas e que espectadores veem a partida sem poder jogar.

**Acceptance Scenarios**:

1. **Given** uma sala com jogadores, **When** o host inicia um jogo de duas pessoas, **Then** ele
   escolhe o modo (mesas simultâneas, escolha do host ou quem ganha fica) e cada jogador sabe se
   está jogando (e contra quem) ou assistindo.
2. **Given** uma partida em andamento, **When** um jogador tenta jogar fora da sua vez ou fazer uma
   jogada ilegal, **Then** a jogada é recusada com uma mensagem clara e o tabuleiro não muda.
3. **Given** uma partida terminada nos modos "escolha do host" ou "mesas simultâneas", **When** os
   dois aceitam a revanche, **Then** uma nova partida começa com as cores ou a vez de começar
   invertidas.
4. **Given** um jogador que perdeu a conexão no meio da partida, **When** ele volta em até 5 min,
   **Then** a partida continua de onde parou; **When** não volta, **Then** vale a regra do FR-009.
5. **Given** o modo "mesas simultâneas" com 5 jogadores, **Then** formam-se 2 mesas e o quinto
   jogador assiste ou joga contra o computador.
6. **Given** o modo "quem ganha fica", **When** uma partida termina com vencedor, **Then** o vencedor
   permanece e o próximo da fila entra automaticamente.
7. **Given** o modo "escolha do host", **When** o host escolhe dois jogadores, **Then** só eles jogam
   e os demais assistem.

---

### User Story 2 - Jogo da Velha, Quatro em Linha e Reversi (Priority: P1)

Jogos de regras curtas e partidas rápidas, ideais para validar a base de partidas.

**Why this priority**: São os mais simples de aprender e de testar; entregam valor logo.

**Independent Test**: Jogar uma partida completa de cada um e conferir detecção de vitória, empate
e jogadas inválidas.

**Acceptance Scenarios**:

1. **Jogo da Velha**: **Given** três marcas iguais em linha, coluna ou diagonal, **Then** a vitória é
   anunciada e a linha destacada; **Given** o tabuleiro cheio sem vencedor, **Then** dá "velha" (empate).
2. **Quatro em Linha**: **Given** uma coluna cheia, **When** o jogador tenta soltar uma peça nela,
   **Then** a jogada é recusada; **Given** quatro peças da mesma cor alinhadas em qualquer direção,
   **Then** a vitória é anunciada.
3. **Reversi**: **Given** um jogador sem jogada válida, **Then** ele passa a vez automaticamente;
   **Given** nenhum dos dois com jogada válida, **Then** vence quem tem mais peças.

---

### User Story 3 - Jogo da Forca (Priority: P1)

Um jogador (ou o banco de palavras da central) define uma palavra secreta e os demais tentam
adivinhá-la letra a letra, com um limite de erros.

**Why this priority**: Funciona com qualquer número de pessoas e é um ótimo jogo de grupo para a
tela do host.

**Independent Test**: Iniciar uma rodada com palavra do banco, errar e acertar letras e conferir o
desenho da forca, as letras usadas e o fim de jogo.

**Acceptance Scenarios**:

1. **Given** uma palavra com acentos (ex.: "AÇÃO"), **When** um jogador escolhe a letra "A",
   **Then** todas as variantes acentuadas da letra são reveladas.
2. **Given** 6 erros, **Then** a rodada termina e a palavra é revelada.
3. **Given** um jogador que escolheu a palavra, **Then** ele não pode adivinhar nessa rodada.
4. **Modo turnos** (padrão): **Given** a vez de um jogador, **Then** só ele pode palpitar; os demais
   veem de quem é a vez.
5. **Modo livre**: **Given** dois jogadores que tocam a mesma letra certa quase ao mesmo tempo,
   **Then** o host aceita o primeiro que chegar e só ele pontua; **Given** a palavra completa,
   **Then** vence quem tiver mais pontos na rodada (empate: vitória compartilhada).

---

### User Story 4 - Damas e Batalha Naval (Priority: P2)

**Damas**: duas variantes à escolha do host ao iniciar: **oficial** (padrão, regras da Confederação
Brasileira de Damas: captura obrigatória e da maior quantidade, dama voadora) e **caseira** (dama
anda uma casa por vez e captura só a peça vizinha; captura obrigatória, mas sem exigir a maior
quantidade). **Batalha Naval**: cada
jogador posiciona sua frota em segredo numa grade 10×10 e os dois se alternam disparando.

**Why this priority**: Regras mais longas, mas muito conhecidos. A Batalha Naval exercita a
informação oculta (cada um vê só a sua frota), que o Dominó também vai usar.

**Independent Test**: Jogar uma partida de cada até o fim, com capturas múltiplas e promoção a dama
nas Damas, e acertos, afundamentos e vitória na Batalha Naval.

**Acceptance Scenarios**:

1. **Damas**: **Given** uma captura disponível, **When** o jogador tenta um movimento simples,
   **Then** ele é recusado com o aviso "captura obrigatória" (nas duas variantes).
2. **Damas**: **Given** uma pedra que termina o lance na última fileira, **Then** ela vira dama;
   **Given** uma pedra que passa pela última fileira durante uma captura múltipla e continua
   capturando, **Then** ela não é promovida.
3. **Batalha Naval**: **Given** a fase de posicionamento, **Then** cada jogador posiciona os navios
   (sem sobreposição nem fora da grade) e só vê a própria frota durante toda a partida.
4. **Batalha Naval**: **Given** todos os navios de um jogador afundados, **Then** o adversário vence.
5. **Damas (caseira)**: **Given** a variante caseira, **When** existem capturas de quantidades
   diferentes, **Then** o jogador pode escolher qualquer uma; **Given** uma dama, **Then** ela só anda
   ou captura a uma casa de distância.
6. **Damas**: **Given** uma partida iniciada, **Then** a variante escolhida aparece na tela de todos e
   em "Como jogar".

---

### User Story 5 - Resta Um e Sudoku (Priority: P2)

Quebra-cabeças individuais: cada jogador resolve no próprio celular. Ao iniciar, o host escolhe o
modo:

- **Corrida**: todos recebem o mesmo desafio ao mesmo tempo; vence quem terminar primeiro. A tela do
  host mostra o ranking ao vivo (progresso, tempo e, no Resta Um, peças restantes).
- **Livre**: cada um joga no seu ritmo, sem competição; pode pedir um novo desafio quando quiser. A
  tela do host mostra só o progresso de cada um.

**Why this priority**: Não dependem de turnos entre jogadores e servem de "aquecimento" entre outros
jogos.

**Independent Test**: Resolver um Resta Um e um Sudoku do começo ao fim e conferir validação de
movimentos, contagem de tempo e detecção de conclusão.

**Acceptance Scenarios**:

1. **Resta Um**: **Given** o tabuleiro em cruz de 33 casas, **When** uma peça pula outra adjacente
   para uma casa vazia, **Then** a peça pulada sai; **Given** nenhum movimento possível, **Then** o
   jogo termina mostrando quantas peças restaram (vitória perfeita: uma peça no centro).
2. **Sudoku**: **Given** um desafio em nível fácil, médio ou difícil, **Then** ele tem solução única;
   **When** o jogador completa a grade corretamente, **Then** o tempo é registrado.
3. **Corrida**: **Given** o modo corrida, **Then** todos recebem exatamente o mesmo desafio e a
   classificação é por ordem de conclusão (no Resta Um, sem conclusão perfeita, por menos peças
   restantes e depois menor tempo).
4. **Livre**: **Given** o modo livre, **When** um jogador termina, **Then** ele pode começar outro
   desafio sem esperar os demais.

---

### User Story 6 - Dominó e Ludo (Priority: P3)

**Dominó**: duplo-seis (28 peças), 2 a 4 jogadores (com 4, em duplas). Com 4, quem não tem peça
passa a vez; com 2 ou 3, compra do monte até poder jogar. Vence a rodada quem bater (jogar todas as
peças da mão); a partida é decidida por acúmulo (6 rodadas vencidas ou 100 pontos, à escolha do
host). **Ludo**: 2 a 4
jogadores, dado de seis faces, sair da base só com 6, capturar peça adversária manda-a de volta,
barreiras opcionais (desligadas por padrão), vence quem leva as quatro peças ao centro.

**Why this priority**: Até quatro jogadores numa mesma partida e mais regras de exceção; dependem da
base de partidas (US1) estar madura.

**Independent Test**: Jogar uma partida completa de cada com 4 jogadores.

**Acceptance Scenarios**:

1. **Dominó**: **Given** 4 jogadores e uma mão sem peça que encaixe, **Then** o jogador passa a vez;
   **Given** 2 ou 3 jogadores e uma mão sem peça que encaixe, **Then** o jogador compra do monte até
   poder jogar e só passa quando o monte acabar; **Given** o jogo trancado, **Then** vence a rodada a
   dupla (ou jogador) com menos pontos na mão.
2. **Dominó**: **Given** um jogador que joga sua última peça, **Then** ele (ou a dupla) vence a
   rodada; **Given** o modo "6 rodadas", **Then** vence a partida quem vencer 6 rodadas primeiro;
   **Given** o modo "100 pontos", **Then** quem vence a rodada ganha os pontos das peças que sobraram
   nas mãos dos adversários, cada peça valendo a multiplicação das suas pontas (ex.: 6|5 = 30, 3|3 = 9,
   2|0 = 0), e vence a partida quem chegar a 100 primeiro.
3. **Ludo**: **Given** o dado, **Then** ele é sorteado pelo host (nunca no celular do jogador) e
   aparece para todos; **Given** um 6, **Then** o jogador joga de novo.
4. **Ludo**: **Given** todas as peças de um jogador na base e um resultado diferente de 6, **Then** a
   vez passa; **Given** barreiras desligadas (padrão), **When** duas peças da mesma cor estão na mesma
   casa, **Then** as outras peças podem passar por elas; **Given** barreiras ligadas, **Then**
   nenhuma peça passa nem captura ali.

---

### User Story 7 - Xadrez (Priority: P3)

Xadrez com as regras oficiais completas: roque, *en passant*, promoção, xeque, xeque-mate e todos os
empates (afogamento, acordo, repetição tripla, regra dos 50 lances, material insuficiente).
Relógio opcional configurado pelo host.

**Why this priority**: É o mais complexo de validar; vale entregá-lo com a base já testada pelos
outros jogos.

**Independent Test**: Reproduzir partidas e posições conhecidas (roques, *en passant*, promoção,
mates e empates) e conferir que o resultado é o oficial.

**Acceptance Scenarios**:

1. **Given** um rei em xeque, **When** o jogador tenta um lance que não o tira do xeque, **Then** o
   lance é recusado.
2. **Given** um peão que chega à última fileira, **Then** o jogador escolhe a peça de promoção.
3. **Given** a mesma posição pela terceira vez (mesmo jogador da vez e mesmos direitos de roque e
   *en passant*) ou 50 lances de cada lado sem captura nem movimento de peão, **Then** o jogador da
   vez pode reivindicar o empate; **Given** a quinta repetição ou 75 lances nessas condições,
   **Then** o empate é automático.
4. **Given** o relógio ligado e o tempo de um jogador zerado, **Then** ele perde, exceto se o
   adversário não puder dar xeque-mate com nenhuma sequência de lances legais (ex.: adversário só com
   o rei), caso em que é empate.

---

### User Story 8 - Jogar contra o computador (Priority: P1 no Jogo da Velha; nos demais, junto com cada jogo)

Um jogador sem adversário (sozinho na sala ou número ímpar de jogadores) pode jogar contra o
computador em **todos os jogos de duas pessoas**: Jogo da Velha, Quatro em Linha, Reversi, Damas,
Batalha Naval e Xadrez. Há três níveis: **fácil**, **médio** e **difícil**. O host também pode
iniciar uma partida demonstrativa "computador × computador" na tela dele.

**Why this priority**: Resolve números ímpares e quem quer jogar sozinho; é entregue junto com
cada jogo de duas pessoas, mas depende da base de partidas.

**Independent Test**: Iniciar uma partida contra o computador e jogar até o fim; o computador só faz
jogadas legais e responde em até 2 s.

**Acceptance Scenarios**:

1. **Given** um jogador sem adversário, **When** escolhe jogar contra o computador e o nível,
   **Then** a partida começa sem precisar de outro aparelho.
2. **Given** qualquer nível, **Then** o computador só faz jogadas legais e responde em até 2 s
   (até 5 s no Xadrez difícil).
3. **Given** os três níveis, **Then** eles seguem a ordenação do FR-010c (o difícil vence o médio e
   o médio vence o fácil em pelo menos 70% das partidas automáticas); no Jogo da Velha, os níveis
   médio e difícil nunca perdem.

### Edge Cases

- Jogador sai ou é removido no meio da partida: a partida termina com vitória do adversário (jogos
  de dois) ou o jogador é pulado (Dominó e Ludo), e a tela informa o motivo.
- Número ímpar de jogadores no modo "mesas simultâneas": quem sobra escolhe entre assistir e
  jogar contra o computador; na rodada seguinte o rodízio dá prioridade a quem ficou de fora.
- "Quem ganha fica" com só dois jogadores: funciona como revanches seguidas.
- Jogo iniciado com menos jogadores que o mínimo: o host é avisado antes de iniciar.
- Host encerra o jogo no meio: todas as partidas terminam sem vencedor e todos voltam ao lobby.
- Jogada enviada ao mesmo tempo por dois jogadores: o host processa uma e recusa a outra (fora da
  vez).
- Celular de 320 px: o tabuleiro aparece sempre inteiro e sem rolagem horizontal. Quando as casas
  ficarem menores que 44 px (tabuleiros 8×8, Sudoku 9×9, Batalha Naval 10×10), a jogada não pode
  exigir toque preciso numa casa pequena (ex.: selecionar e confirmar, ou ampliar só a região
  tocada). Botões e controles fora do tabuleiro mantêm pelo menos 44 px. Esta é uma exceção à regra
  de 44 px da constituição e deve ser justificada no plano. Na Batalha Naval, o jogador alterna entre
  a própria grade e a do adversário.
- Informação oculta (Batalha Naval, Dominó): um jogador nunca recebe a frota ou a mão do outro, nem
  mesmo nos dados enviados ao aparelho.

## Requirements *(mandatory)*

### Functional Requirements

**Base de partidas (todos os jogos)**

- **FR-001**: A central MUST permitir que o host escolha qualquer um dos onze jogos no catálogo,
  com nome genérico, ícone e arte próprios.
- **FR-002**: A central MUST formar partidas de acordo com o número de jogadores de cada jogo e
  indicar a cada pessoa se ela está jogando ou assistindo.
- **FR-002a**: No Dominó e no Ludo, o host MUST poder escolher entre "uma mesa" (ele escolhe de 2 a
  4 participantes; os demais assistem) e "mesas simultâneas" (a central forma mesas equilibradas de
  2 a 4 jogadores). No Dominó com 4, as duplas são sorteadas ou escolhidas pelo host.
- **FR-002b**: No modo mesas simultâneas, quem não está jogando (inclusive quem já terminou sua
  partida) MUST poder escolher qual mesa assistir e trocar a qualquer momento; quando a mesa
  assistida termina, vê o resultado e volta à lista de mesas.
- **FR-003**: O host MUST validar todas as jogadas (vez, legalidade) e ser a única fonte do estado
  do jogo; jogadas inválidas MUST ser recusadas com mensagem em português.
- **FR-004**: Os jogos de turnos MUST indicar claramente de quem é a vez em todos os aparelhos.
- **FR-005**: Em jogos com informação oculta, cada jogador MUST receber apenas o que ele pode ver;
  espectadores e a tela do host recebem só a informação pública (na Batalha Naval, os tiros e seus
  resultados; no Dominó, a mesa e a quantidade de peças de cada mão) até o fim da partida, quando
  tudo pode ser revelado.
- **FR-006**: Sorteios (dado, embaralhamento, posição inicial) MUST ser feitos pelo host.
- **FR-007**: Ao fim de cada partida MUST aparecer o resultado (vitória, derrota, empate e o
  motivo). A revanche só é oferecida nos modos "escolha do host" e "mesas simultâneas" (nas mesas,
  dentro da rodada atual).
- **FR-007a**: Na primeira partida de cada mesa, o host MUST sortear quem fica com cada cor ou lugar.
  Começam: X no Jogo da Velha, a primeira cor no Quatro em Linha, as pretas no Reversi, as brancas
  nas Damas e no Xadrez, o jogador sorteado na Batalha Naval e quem tirar o maior número no dado no
  Ludo (no Dominó, ver FR-019). Na revanche, inverte-se quem começa.
- **FR-008**: A tela do host MUST mostrar as partidas em andamento e um placar da sessão, que conta
  vitórias, derrotas e empates entre jogadores e as colocações nas corridas; as partidas contra o
  computador aparecem separadas (ex.: "vs. computador: 3V 1D") e as demonstrações computador ×
  computador não contam.
- **FR-009**: Jogadores que perdem a conexão MUST poder voltar à partida em até 5 min; durante a
  desconexão a mesa espera (no Xadrez com relógio, o tempo dele continua correndo). Depois de 5 min:
  nos jogos de duas pessoas, o adversário pode reivindicar a vitória; no Dominó e no Ludo, o jogador
  passa a ser pulado; contra o computador, a partida é encerrada sem resultado. No "quem ganha
  fica", o host pode encerrar a partida parada e chamar o próximo. Na corrida, o tempo do jogador
  continua contando e, se ele não voltar até o fim, aparece como "não concluiu".
- **FR-010**: Cada jogo MUST ter uma tela "Como jogar" com as regras resumidas.
- **FR-010a**: Nos jogos de duas pessoas, o host MUST poder escolher entre os modos "mesas
  simultâneas", "escolha do host" e "quem ganha fica", e trocar de modo entre rodadas. Nas mesas
  simultâneas, uma rodada termina quando todas as mesas terminam ou quando o host a encerra; na
  rodada seguinte, os pares são refeitos por sorteio, com prioridade para quem ficou de fora ou jogou
  contra o computador.
- **FR-010b**: Nos quebra-cabeças (Resta Um e Sudoku), o host MUST poder escolher entre os modos
  "corrida" (mesmo desafio para todos, ranking ao vivo) e "livre" (cada um no seu ritmo). Na
  corrida, o host define um tempo-limite ou encerra manualmente; ela termina quando todos concluem
  ou quando o tempo acaba, e quem não concluiu fica abaixo de quem concluiu, ordenado pelo
  progresso.
- **FR-010c**: Todos os jogos de duas pessoas MUST oferecer adversário computador em três níveis
  (fácil, médio e difícil), que joga apenas jogadas legais e responde em até 2 s (até 5 s no Xadrez
  difícil) num aparelho host de referência. Os níveis são ordenados: em séries de partidas
  automáticas, o difícil vence o médio e o médio vence o fácil em pelo menos 70% das partidas
  decididas de cada jogo; no Jogo da Velha, os níveis médio e difícil nunca perdem. O computador
  decide usando apenas a informação que um jogador humano teria no mesmo lugar (na Batalha Naval,
  nunca usa a posição da frota adversária; ali o critério é estatístico: em média, o difícil afunda
  a frota com menos tiros que o médio, e o médio com menos tiros que o fácil). O computador não
  entra na fila do "quem ganha fica".
- **FR-010d**: O host MUST poder iniciar na tela dele uma partida demonstrativa computador ×
  computador em qualquer jogo de duas pessoas, escolhendo o nível de cada lado.

**Regras por jogo**

- **FR-011 (Jogo da Velha)**: 3×3, vitória por linha, coluna ou diagonal; empate ("velha").
- **FR-012 (Quatro em Linha)**: grade 7 colunas × 6 linhas com gravidade; vitória com quatro em
  linha horizontal, vertical ou diagonal; empate com a grade cheia.
- **FR-013 (Reversi)**: 8×8; posição inicial com brancas em d4 e e5 e pretas em d5 e e4; pretas
  começam. Jogada válida só se virar peças; passe automático. Fim com o tabuleiro cheio ou quando
  nenhum dos dois pode jogar; vence quem tiver mais peças e, com quantidades iguais, é empate.
- **FR-014 (Jogo da Forca)**: palavra do banco de palavras em português (por categoria) ou digitada
  por um jogador; 6 erros por rodada, compartilhados pelo grupo. O host escolhe o modo ao iniciar:
  **Turnos** (padrão): um palpite por vez, na ordem dos jogadores; na sua vez, o jogador escolhe uma
  letra ou chuta a palavra inteira. Chute certo vence a rodada; chute errado conta 1 erro e tira esse
  jogador da rodada. Vence quem completar a palavra. **Livre**: todos palpitam ao mesmo tempo; o host
  aceita os palpites na ordem em que chegam. Cada letra certa vale 1 ponto por ocorrência na palavra
  para quem a enviou primeiro; letra errada conta 1 erro para o grupo e deixa quem errou 3 s sem
  poder palpitar; chute da palavra certo vale 3 pontos e completa a palavra, chute errado conta 1 erro
  e tira esse jogador da rodada. Ao completar a palavra, vence quem tiver mais pontos na rodada
  (empate: vitória compartilhada). Nos dois modos: letra já usada é recusada e não conta erro; com 6
  erros, a rodada termina sem vencedor e a palavra é revelada. A letra
  base revela as variantes acentuadas e o C revela o Ç. Espaços e hífens aparecem desde o início, e
  palavras digitadas aceitam só letras, espaço e hífen. A Forca é jogada pela sala toda numa única
  rodada e não usa os modos do FR-010a nem o adversário computador. Com palavra do banco, todos
  adivinham e um jogador pode jogar sozinho; com palavra digitada, o papel de quem escolhe a palavra
  passa para o próximo jogador a cada rodada.
- **FR-015 (Damas)**: o host MUST escolher a variante ao iniciar: **oficial** (padrão) ou
  **caseira**. **Caseira**: igual à oficial, exceto que a dama anda uma casa por vez na diagonal (para
  a frente ou para trás) e captura só a peça vizinha, e a captura é obrigatória mas o jogador escolhe
  qual sequência fazer, sem a lei da quantidade. O computador joga nas duas variantes. **Oficial**:
  regras da Confederação Brasileira de Damas: 8×8, 12 pedras por jogador nas
  casas escuras das três primeiras fileiras; brancas começam. A pedra anda uma casa na diagonal para
  a frente e captura para a frente e para trás; a dama é voadora. A captura é obrigatória e da maior
  quantidade (pedra e dama valem o mesmo; entre sequências com a mesma quantidade, o jogador
  escolhe); as peças capturadas só saem do tabuleiro ao fim do lance e cada uma só pode ser pulada
  uma vez. Promoção só quando a pedra termina o lance na última fileira. **Vitória**: o adversário
  fica sem peças ou sem nenhum lance possível. **Empate**: por acordo; pela mesma posição repetida
  três vezes com o mesmo jogador na vez; por 20 lances seguidos só de damas, sem captura nem
  movimento de pedra; nos finais de até 2 damas contra 1 dama, após 5 lances de cada jogador.
- **FR-016 (Batalha Naval)**: grade 10×10, frota de 5 navios (tamanhos 5, 4, 3, 3 e 2), só na
  horizontal ou na vertical, dentro da grade, sem sobreposição e sem encostar uns nos outros (nem na
  diagonal). Um tiro por vez, alternado, mesmo quando acerta; tiro numa casa já atingida é recusado
  sem perder a vez. Avisos de "água", "acertou" e "afundou" (informando qual navio).
- **FR-017 (Resta Um)**: tabuleiro em cruz de 33 casas com o centro vazio; pulo ortogonal; contagem
  das peças restantes e opção de desfazer. Sem movimentos possíveis, o jogador escolhe entre desfazer
  e encerrar; na corrida, vale o resultado ao encerrar ou no fim do tempo. No modo livre, "novo
  desafio" reinicia o tabuleiro.
- **FR-018 (Sudoku)**: grade 9×9 com solução única em três níveis; o jogador preenche a grade para
  que cada número de 1 a 9 apareça exatamente uma vez em cada linha, coluna e bloco 3×3; os números
  dados não podem ser alterados. Anotações (lápis); o destaque de conflitos marca só números
  repetidos na mesma linha, coluna ou bloco, sem comparar com a solução; cronômetro.
- **FR-019 (Dominó)**: duplo-seis, 2 a 4 jogadores, 7 peças por jogador; com 4, duplas com os
  parceiros frente a frente. **Sem peça para jogar**: com 4 jogadores (todas as peças distribuídas),
  passa a vez; com 2 ou 3, compra do monte, uma peça por vez, até poder jogar, e só passa quando o
  monte acabar. O monte é informação oculta (espectadores e host veem só quantas peças restam).
  **Saída**: na primeira rodada começa quem tem a sena (6-6) ou, se ninguém tiver, a maior carroça;
  nas seguintes, quem venceu a rodada anterior. **Vitória na rodada**: bater, isto é, jogar todas as
  peças da mão. **Valor de uma peça**: a multiplicação das suas duas pontas (ex.: 1|6 = 6, 3|3 = 9,
  6|5 = 30, 6|6 = 36; qualquer peça com branco vale 0). **Jogo trancado** (ninguém pode jogar nem
  comprar): vence a rodada a dupla (ou jogador) com o menor total de pontos nas mãos, somando o valor
  de cada peça; em empate, ninguém vence a rodada e começa a próxima quem trancou. **Partida** (por acúmulo, o host escolhe o modo ao iniciar): **6 rodadas**, vence quem
  vencer 6 rodadas primeiro (padrão); ou **100 pontos**, a cada rodada o vencedor ganha o total de
  pontos das peças que sobraram nas mãos dos adversários (valor de cada peça = multiplicação das
  pontas), e vence quem chegar a 100 primeiro. O placar mostra o valor de cada peça contada ao fim da
  rodada.
- **FR-020 (Ludo)**: 2 a 4 jogadores, quatro peças cada; começa quem tirar o maior número no dado.
  Com 6, o jogador escolhe entre tirar uma peça da base ou andar com outra, e joga de novo; três 6
  seguidos fazem perder a vez. Para entrar no centro é preciso o número exato. Sem movimento
  possível, a vez passa automaticamente. Parar numa casa com peça adversária a manda de volta para a
  base, exceto nas casas seguras (a casa de saída de cada cor e as casas marcadas com estrela). Uma
  peça só sai da base com 6. **Barreiras** (opção do host ao iniciar, desligadas por padrão): quando
  ligadas, duas peças da mesma cor na mesma casa formam uma barreira que nenhuma peça pode passar nem
  capturar; quando desligadas, as peças passam normalmente. A partida termina quando o primeiro
  jogador leva as quatro peças ao centro.
- **FR-021 (Xadrez)**: regras oficiais completas (movimentos, roque, *en passant*, promoção, xeque,
  mate, afogamento, repetição tripla, 50 lances, material insuficiente, desistência e empate por
  acordo) e relógio opcional (ex.: 5, 10 ou 15 min por jogador). Repetição tripla e 50 lances:
  empate por reivindicação; quinta repetição e 75 lances: empate automático. Material insuficiente
  gera empate automático: rei contra rei; rei e bispo ou rei e cavalo contra rei; rei e bispo contra
  rei e bispo com bispos em casas da mesma cor.

### Key Entities

- **Partida**: jogo, participantes (com papel/cor), estado do tabuleiro, de quem é a vez, histórico
  de jogadas, resultado.
- **Mesa**: agrupamento de jogadores de uma partida dentro da sala; espectadores associados.
- **Placar da sessão**: vitórias, derrotas e empates por jogador e por jogo enquanto a sala existir.
- **Banco de palavras** (Forca): palavras em português agrupadas por categoria.
- **Desafio** (Sudoku, Resta Um): configuração inicial, nível, tempo de cada jogador.
- **Rodada e partida de Dominó**: cada rodada termina com uma batida ou com o jogo trancado; a partida
  acumula rodadas vencidas ou pontos por jogador/dupla até a meta do modo escolhido.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Uma jogada aparece no aparelho do adversário e na tela do host em menos de 1 s na
  rede local.
- **SC-002**: 100% das jogadas ilegais dos casos de teste de cada jogo são recusadas e 100% das
  legais aceitas (inclui as posições especiais do Xadrez e das Damas).
- **SC-003**: Uma pessoa que nunca usou a central começa uma partida de Jogo da Velha em menos de
  1 min a partir do lobby.
- **SC-004**: Todas as telas de jogo funcionam sem rolagem horizontal de 320 px a tablets em
  paisagem.
- **SC-005**: Nenhum aparelho de jogador ou espectador e nenhuma tela do host recebe dados secretos
  de um jogador antes do fim da partida (verificado por testes automatizados).
- **SC-006**: Cada jogo é entregue com testes automatizados das suas regras e validado em pelo
  menos dois aparelhos reais antes de ser marcado como concluído.
- **SC-007**: Os critérios do FR-010c (tempo de resposta, ordenação dos níveis, Jogo da Velha sem
  derrotas nos níveis médio e difícil) são cumpridos em 100% das séries de teste de cada jogo.
- **SC-008**: Com 8 jogadores no modo "mesas simultâneas", as 4 partidas correm ao mesmo tempo sem
  atraso perceptível (jogadas aparecem em menos de 1 s).
- **SC-009**: No modo corrida, o progresso de cada jogador aparece no ranking da tela do host em
  menos de 1 s.
- **SC-010**: Um novo desafio de Sudoku, em qualquer nível, fica pronto em menos de 3 s no aparelho
  host de referência.

## Assumptions

- **Direitos**: as regras dos onze jogos são de domínio público. A central usa nomes genéricos
  ("Quatro em Linha", "Reversi", "Batalha Naval") e evita marcas comerciais de versões vendidas
  (ex.: nomes registrados de fabricantes de brinquedos), além de usar arte e textos próprios.
- **Ordem de entrega** (uma etapa por vez, cada uma testável): base de partidas + Jogo da Velha →
  Quatro em Linha → Reversi → Jogo da Forca → Damas → Batalha Naval → Resta Um → Sudoku → Dominó →
  Ludo → Xadrez. A etapa 1 inclui os três modos de formar partidas; cada etapa de jogo de duas
  pessoas inclui o computador nos três níveis; a etapa dos quebra-cabeças inclui os modos corrida e
  livre.
- **Planejamento em fatias**: esta especificação vale para os 11 jogos, mas o planejamento técnico
  e as tarefas são feitos por etapa. O primeiro ciclo de plano e tarefas cobre só a etapa 1 (base de
  partidas com os três modos, mesas e espectadores, placar da sessão, Jogo da Velha e computador nos
  três níveis). Cada jogo seguinte ganha seu próprio ciclo de plano e tarefas, reaproveitando a base.
- **Variantes regionais**: Damas têm as variantes oficial e caseira (FR-015); o Dominó tem os modos
  de partida "6 rodadas" e "100 pontos" e compra do monte só com 2 ou 3 jogadores (FR-019); a Forca
  tem os modos turnos e livre (FR-014); o Ludo tem barreiras opcionais (FR-020); outras variantes
  ficam para depois.
- **Banco de palavras da Forca**: lista própria em português, sem palavrões, com categorias (ex.:
  animais, frutas, países, objetos).
- **Desafios de Sudoku**: gerados pela própria central (não copiados de livros ou sites).
- **Persistência**: placares valem enquanto a sala existir (sem contas nem histórico permanente),
  como o resto da central.
- **Computador**: roda no aparelho do host (sem internet), como o resto da central; no Dominó e
  no Ludo, completar lugares vazios com o computador fica para uma etapa futura.
- **Plataforma**: tudo segue a constituição (host local autoritativo, jogos como plugins, mobile
  primeiro, sem internet) e o contrato de plugins existente, que poderá ganhar recursos comuns de
  "partida por turnos".

## Sugestões de jogos de domínio público (para próximas features)

Jogos tradicionais sem direitos autorais sobre as regras, que combinam com a central:

- **Trilha (Moinho)**: tabuleiro antigo para 2 jogadores; formar trios para retirar peças adversárias.
- **Mancala (Kalah/Ouri)**: semeadura em covas, 2 jogadores, muito antigo.
- **Pontinhos (pontos e caixas)**: ligar pontos e fechar quadrados; 2 a 4 jogadores.
- **Gamão**: 2 jogadores, dados, corrida com bloqueios.
- **Cinco em Linha (Gomoku)**: como o jogo da velha, em grade grande, cinco em linha.
- **Go**: tabuleiro 9×9 ou 13×13 para partidas curtas.
- **Cobras e Escadas**: corrida com dado para crianças, 2 a 6 jogadores.
- **Senha (adivinhe o código)**: um jogador cria um código de cores e o outro deduz pelas pistas.
- **Campo Minado**: quebra-cabeça individual (regras livres; arte própria).
- **Stop/Adedonha**: letra sorteada e categorias, para o grupo todo.
- **Jogos de cartas tradicionais**: Truco, Buraco, Sueca, Burro, Paciência e Batalha (baralho comum).
- **General (jogo de dados)**: cinco dados, combinações e tabela de pontos (nome genérico, sem
  marcas comerciais).
