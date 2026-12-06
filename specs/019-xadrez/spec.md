# Feature Specification: Xadrez

**Feature Branch**: `019-xadrez` (o trabalho acontece na `main`, como nas features anteriores)

**Created**: 2026-12-06

**Status**: Draft

**Input**: User description: "Xadrez conforme a spec 003 (US7 e US8): regras oficiais completas (roque,
*en passant*, promoção, xeque, xeque-mate e todos os tipos de empate), relógio opcional, computador
nos níveis fácil, médio e difícil (até 5 s por lance no difícil, num celular intermediário, conforme
a 003), sem motor de terceiros a menos que tenha licença permissiva e seja registrado no LICENSE
(preferir motor próprio). Base de partidas."

## Contexto

Esta feature é a etapa "Xadrez" do catálogo de jogos clássicos
([specs/003-jogos-classicos/spec.md](../003-jogos-classicos/spec.md), pendência P9) e a última da
ordem de entrega da 003. A 003 já especifica as regras (FR-021), as histórias (US7 e US8) e a base de
partidas, pronta desde a 3.1.0 (três modos de formar partidas, espectadores, revanche, reconexão de
5 min, placar da sessão, computador e demonstração; referência: Jogo da Velha). Aqui as regras do
Xadrez, o relógio e o computador são detalhados o suficiente para planejar, testar e validar o jogo,
reaproveitando a base sem mudá-la para os outros jogos.

Dependências irmãs, que podem chegar antes desta feature (sem bloqueá-la):

- [specs/007-tema-claro-escuro](../007-tema-claro-escuro/): tema claro e escuro. O Xadrez usa só as
  cores do tema (nenhuma cor fixa) e funciona nos dois.
- [specs/008-animacoes](../008-animacoes/): animações da interface e dos jogos. Se existir, as
  animações do Xadrez seguem as regras dela (durações, "reduzir movimento" e "Reduzir animações");
  se não, seguem a regra atual (curtas e só com "reduzir movimento" desligado).
- [specs/013-damas](../013-damas/): se chegar antes, traz a proposta de empate e a desistência como
  recursos opcionais da base, que o Xadrez reaproveita; se não, o Xadrez os traz da mesma forma.

## Decisões do dono do produto (herdadas da spec 003)

Todas já respondidas na 003; esta spec só as aplica ao Xadrez.

- **Regras** (003, FR-021 e US7): regras oficiais completas: movimentos, roque, *en passant*,
  promoção, xeque, xeque-mate, afogamento, repetição tripla, 50 lances, material insuficiente,
  desistência e empate por acordo.
- **Empates por reivindicação e automáticos** (003, FR-021 e US7 cenário 3): repetição tripla (mesma
  posição, mesmo jogador da vez e mesmos direitos de roque e *en passant*) e 50 lances de cada lado
  sem captura nem movimento de peão: empate **por reivindicação** do jogador da vez; quinta repetição
  e 75 lances: empate **automático**.
- **Material insuficiente** (003, FR-021): empate automático nos casos rei contra rei; rei e bispo ou
  rei e cavalo contra rei; rei e bispo contra rei e bispo com os bispos em casas da mesma cor.
- **Relógio** (003, FR-021 e US7): opcional, configurado pelo host (ex.: 5, 10 ou 15 min por
  jogador). Tempo zerado: perde, exceto se o adversário não puder dar xeque-mate com nenhuma
  sequência de lances legais (ex.: adversário só com o rei), caso em que é empate (003, US7 cenário 4).
- **Desconexão com relógio** (003, FR-009): durante a desconexão a mesa espera, mas no Xadrez com
  relógio o tempo de quem saiu continua correndo. Depois de 5 min, o adversário pode reivindicar a
  vitória; contra o computador, a partida é encerrada sem resultado.
- **Computador** (003, Clarifications "Quais jogos têm adversário computador?", FR-010c e US8):
  inclui o Xadrez, nos níveis fácil, médio e difícil; só lances legais; resposta em até 2 s, **até 5 s
  no Xadrez difícil**, no aparelho host de referência; difícil vence médio e médio vence fácil em pelo
  menos 70% das partidas decididas; usa só a informação que um jogador humano teria; não entra na
  fila do "quem ganha fica"; roda no aparelho do host, sem internet (003, Assumptions).
- **Demonstração** (003, FR-010d e FR-008): o host pode abrir uma partida computador × computador na
  tela dele, escolhendo o nível de cada lado; ela não conta no placar.
- **Formar partidas** (003, Clarifications e FR-010a): os três modos (mesas simultâneas, escolha do
  host, quem ganha fica), à escolha do host e trocáveis entre rodadas.
- **Quem começa** (003, FR-007a): na primeira partida de cada mesa o host sorteia as cores; as
  brancas começam; na revanche, inverte-se quem começa.
- **Telas pequenas** (003, Edge Cases): o tabuleiro aparece sempre inteiro, sem rolagem horizontal;
  quando as casas ficarem menores que 44 px, a jogada não pode exigir toque preciso numa casa pequena
  (selecionar e confirmar, ou ampliar só a região tocada); controles fora do tabuleiro mantêm 44 px.
- **Planejamento em fatias e ordem** (003, Clarifications e Assumptions): cada jogo ganha seu próprio
  ciclo de plano e tarefas, reaproveitando a base; o Xadrez é o último da ordem de entrega ("o mais
  complexo de validar", 003, US7).
- **Direitos e arte** (003, Assumptions; constituição, princípio V): regras de domínio público; nome
  genérico, arte e textos próprios.
- **Motor do computador** (pedido desta feature; constituição, princípio IV): preferir motor próprio;
  um motor de terceiros só entra com licença permissiva, vendorizado e registrado na seção de
  terceiros do LICENSE.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Partida de Xadrez entre duas pessoas, sem relógio (Priority: P1)

O host escolhe Xadrez e inicia num dos três modos, sem relógio (padrão). Cada jogador vê o tabuleiro
no próprio celular, com as suas peças embaixo, e joga na sua vez: toca uma peça, vê os destinos
legais destacados e escolhe o destino. Os lances especiais (roque, *en passant*, promoção) funcionam
como no xadrez oficial, lances que deixariam o próprio rei em xeque são recusados e o xeque é
avisado. A partida termina em xeque-mate, afogamento, desistência ou num dos empates, e o resultado
aparece para todos com o motivo.

**Why this priority**: é o coração da feature; sem as regras completas e corretas não há jogo. É
também a parte mais difícil de validar (003, US7), por isso vem antes de relógio e computador.

**Independent Test**: com host e dois jogadores, iniciar Xadrez sem relógio e jogar uma partida até o
fim passando por roque dos dois lados, *en passant*, promoção, xeque e xeque-mate, conferindo que cada
lance aparece no outro aparelho e na tela do host em menos de 1 s; reproduzir posições preparadas
para cada regra.

**Acceptance Scenarios**:

1. **Given** uma partida nova, **When** o tabuleiro aparece, **Then** as peças estão na posição
   inicial oficial, as brancas estão com quem foi sorteado e a vez é das brancas.
2. **Given** a vez do jogador, **When** ele toca uma peça sua, **Then** só os destinos legais ficam
   destacados (inclusive capturas, roque e *en passant* quando possíveis); **When** escolhe um
   destino, **Then** o lance é feito e a vez passa.
3. **Given** um rei em xeque, **When** o jogador tenta um lance que não o tira do xeque, **Then** o
   lance é recusado com o aviso "Seu rei está em xeque" e o tabuleiro não muda (003, US7 cenário 1).
4. **Given** uma peça cravada, **When** o jogador tenta movê-la deixando o próprio rei em xeque,
   **Then** o lance é recusado com o aviso "Esse lance deixa o seu rei em xeque".
5. **Given** rei e torre que nunca se moveram, casas entre eles livres, rei fora de xeque e nenhuma
   casa por onde o rei passa ou onde chega atacada, **When** o jogador move o rei duas casas na
   direção da torre, **Then** o roque é feito (pequeno ou grande) e a torre pula para o outro lado do
   rei; **When** qualquer dessas condições falha, **Then** o roque não aparece entre os destinos e é
   recusado.
6. **Given** um peão adversário que acabou de avançar duas casas e parou ao lado de um peão do
   jogador, **When** o jogador captura *en passant* no lance seguinte, **Then** o lance é aceito e o
   peão adversário sai; **When** o jogador deixa passar esse lance, **Then** a captura *en passant*
   deixa de estar disponível.
7. **Given** um peão que chega à última fileira, **Then** o jogador escolhe entre dama, torre, bispo
   e cavalo antes de o lance ser enviado; não há escolha automática (003, US7 cenário 2).
8. **Given** um lance que dá xeque, **Then** o rei atacado fica destacado em todos os aparelhos e o
   aviso "Xeque" aparece (também para leitores de tela).
9. **Given** um jogador em xeque e sem lances legais, **Then** a partida termina com vitória do
   adversário "por xeque-mate"; **Given** um jogador sem xeque e sem lances legais, **Then** a
   partida termina empatada "por afogamento".
10. **Given** um lance aceito, **Then** todos os aparelhos que veem a mesa destacam o último lance
    (casa de origem e de destino) até o lance seguinte.
11. **Given** uma partida em andamento, **Then** jogadores, espectadores e host veem de quem é a vez,
    as peças capturadas de cada lado e a lista de lances da partida.

---

### User Story 2 - Empates, reivindicação, proposta e desistência (Priority: P1)

Os jogadores podem desistir e propor empate; o jogador da vez pode reivindicar empate por repetição
tripla ou pela regra dos 50 lances quando ela se aplica; a partida empata sozinha por quinta
repetição, 75 lances ou material insuficiente. O resultado sempre mostra o motivo.

**Why this priority**: faz parte das "regras oficiais completas" pedidas na 003 e garante que toda
partida termine, inclusive as demonstrações e as partidas contra o computador; sem isso, finais
podem prender a mesa e a fila do "quem ganha fica".

**Independent Test**: reproduzir posições e sequências preparadas para cada tipo de empate e conferir
o resultado e o motivo; propor empate, recusar e aceitar entre dois aparelhos; desistir.

**Acceptance Scenarios**:

1. **Given** a mesma posição pela terceira vez (mesmo jogador da vez, mesmos direitos de roque e de
   *en passant*), **When** é a vez do jogador, **Then** aparece o botão "Reivindicar empate
   (repetição)"; **When** ele reivindica, **Then** a partida termina empatada "por repetição"
   (003, US7 cenário 3).
2. **Given** 50 lances de cada lado sem captura nem movimento de peão, **When** é a vez do jogador,
   **Then** ele pode reivindicar o empate "pela regra dos 50 lances"; **When** não reivindica,
   **Then** a partida continua normalmente.
3. **Given** a mesma posição pela quinta vez, ou 75 lances de cada lado sem captura nem movimento de
   peão, **Then** a partida termina empatada sozinha, sem reivindicação (003, US7 cenário 3); **Given**
   que o lance que completa os 75 lances dá xeque-mate, **Then** vale o xeque-mate.
4. **Given** uma captura que deixa rei contra rei, rei e bispo contra rei, rei e cavalo contra rei,
   ou rei e bispo contra rei e bispo com os bispos em casas da mesma cor, **Then** a partida termina
   empatada "por material insuficiente" na hora (003, FR-021).
5. **Given** a vez de um jogador contra outro humano, **When** ele propõe empate, **Then** o
   adversário vê o pedido e pode aceitar ou recusar; **When** aceita, **Then** a partida termina
   empatada "por acordo"; **When** recusa ou simplesmente joga, **Then** o pedido some e a partida
   continua.
6. **Given** um pedido recusado, **When** o mesmo jogador tenta propor de novo antes de fazer outro
   lance, **Then** o pedido é recusado com mensagem clara.
7. **Given** uma partida em andamento, **When** um jogador desiste (com confirmação), **Then** o
   adversário vence "por desistência".
8. **Given** faltando 10 lances ou menos para os 50 ou para os 75 lances sem captura nem movimento de
   peão, **Then** jogadores e espectadores veem quantos lances faltam (FR-016).

---

### User Story 3 - Relógio opcional (Priority: P2)

Ao iniciar o Xadrez, o host escolhe "Sem relógio" (padrão) ou um tempo por jogador: 5, 10 ou 15 min.
Com relógio, cada aparelho mostra o tempo dos dois lados; o tempo de quem está na vez corre; quem
zera o tempo perde, exceto quando o adversário não tem como dar xeque-mate.

**Why this priority**: é opcional na 003 e acrescenta ritmo, mas a partida já é completa sem ele;
depende das regras das US1 e US2.

**Independent Test**: iniciar o Xadrez com relógio de 5 min entre dois aparelhos, conferir que os
relógios andam e param na troca de vez, deixar um tempo zerar com e sem material de mate do
adversário e desconectar um jogador com o relógio correndo.

**Acceptance Scenarios**:

1. **Given** o host iniciando o Xadrez, **When** escolhe o relógio, **Then** as opções são "Sem
   relógio" (padrão), "5 min", "10 min" e "15 min" por jogador, e a escolha vale para todas as mesas
   entre pessoas até o jogo ser encerrado.
2. **Given** uma partida com relógio, **Then** jogadores, espectadores e host veem os dois tempos; o
   relógio das pretas começa a correr depois do primeiro lance das brancas e o das brancas depois do
   primeiro lance das pretas (FR-022); a partir daí, só corre o tempo do jogador da vez.
3. **Given** um lance aceito, **Then** o tempo de quem jogou para e o do adversário começa a correr, em
   todos os aparelhos.
4. **Given** o tempo de um jogador zerado, **Then** ele perde "por tempo", exceto se o adversário não
   puder dar xeque-mate com nenhuma sequência de lances legais, caso em que é empate "tempo esgotado
   sem material para mate" (003, US7 cenário 4).
5. **Given** um jogador desconectado numa partida com relógio, **Then** o tempo dele continua correndo
   (003, FR-009); **When** o tempo zera antes de ele voltar, **Then** vale o cenário 4.
6. **Given** os últimos 30 s de um jogador, **Then** o relógio dele ganha um destaque que não depende
   só da cor (ícone ou texto) e, nos últimos 10 s, mostra décimos de segundo.
7. **Given** um relógio ligado, **When** a partida é contra o computador ou é uma demonstração,
   **Then** não há relógio (ver Assumptions).

---

### User Story 4 - Jogar contra o computador e demonstração (Priority: P2)

Quem está sozinho, sobrou no modo de mesas simultâneas ou está assistindo pode jogar Xadrez contra o
computador nos níveis fácil, médio e difícil. O host também pode abrir na tela dele uma demonstração
computador × computador.

**Why this priority**: resolve número ímpar e quem quer jogar sozinho, e é exigido pela 003 para todo
jogo de duas pessoas; depende das regras das US1 e US2.

**Independent Test**: com um único jogador na sala, iniciar Xadrez, escolher "contra o computador" em
cada nível e jogar até o fim; medir o tempo de resposta no aparelho host de referência; rodar séries
automáticas entre os níveis.

**Acceptance Scenarios**:

1. **Given** um jogador sem adversário, **When** escolhe jogar contra o computador e o nível,
   **Then** a partida começa sem outro aparelho, com as cores sorteadas (003, US8 cenário 1).
2. **Given** qualquer nível, **Then** o computador só faz lances legais, inclusive roque, *en
   passant* e promoção (escolhendo a peça), e responde em até 2 s nos níveis fácil e médio e em até
   5 s no difícil, no aparelho host de referência (003, US8 cenário 2).
3. **Given** séries de partidas automáticas, **Then** o difícil vence o médio e o médio vence o fácil
   em pelo menos 70% das partidas decididas (003, FR-010c e US8 cenário 3).
4. **Given** o computador pensando, **Then** o jogador vê que é a vez do computador e um indicador de
   espera; a interface continua respondendo, e lances de outras mesas continuam aparecendo em menos
   de 1 s.
5. **Given** a tela do host, **When** o host abre a demonstração e escolhe o nível de cada lado,
   **Then** uma partida computador × computador corre ali, com um ritmo que dá para acompanhar, e não
   conta no placar (003, FR-008 e FR-010d).
6. **Given** uma partida contra o computador terminada, **Then** o resultado aparece no placar da
   sessão separado das partidas entre jogadores (ex.: "vs. computador: 3V 1D").
7. **Given** uma partida contra o computador, **Then** o jogador pode desistir e reivindicar empates,
   e valem os empates automáticos; não há proposta de empate ao computador.

---

### User Story 5 - Tabuleiro confortável em qualquer celular, tema e movimento (Priority: P3)

O tabuleiro aparece inteiro em celulares de 320 px e em paisagem baixa. Como as casas ficam menores
que 44 px, o lance é feito em duas etapas (selecionar e confirmar) para evitar toques errados. As
cores do tabuleiro e das peças vêm do tema e funcionam no claro e no escuro. Os movimentos das peças
são animados de forma curta, e nada se mexe com "reduzir movimento" ligado.

**Why this priority**: é o que torna o jogo agradável no aparelho real, mas depende das regras e da
partida das histórias anteriores.

**Independent Test**: jogar uma partida em 320×568, em paisagem baixa (faixa da feature 005), nos
temas claro e escuro e com "reduzir movimento" ligado, conferindo tabuleiro inteiro, alvos, contraste
e ausência de animação; jogar com leitor de tela.

**Acceptance Scenarios**:

1. **Given** uma tela de 320 px de largura, **Then** o tabuleiro 8×8 aparece inteiro, sem rolagem
   horizontal, e os botões fora dele (incluindo relógios, lista de lances e escolha de promoção) têm
   pelo menos 44 px de alvo.
2. **Given** casas menores que 44 px, **When** o jogador toca a peça e o destino, **Then** o lance
   aparece como prévia (peça no destino, peça capturada marcada) e só é enviado ao tocar
   "Confirmar"; "Cancelar" desfaz a seleção.
3. **Given** casas de 44 px ou mais (ex.: tablet), **When** o jogador escolhe o destino, **Then** o
   lance é enviado sem etapa de confirmação (na promoção, depois de escolher a peça).
4. **Given** uma promoção, **Then** as quatro opções aparecem como botões grandes (≥ 44 px) com nome
   escrito, fora do tabuleiro ou sobre ele sem cobrir os relógios.
5. **Given** paisagem baixa, **Then** o tabuleiro cabe na altura da tela e as informações (vez,
   relógios, peças capturadas, botões) ficam ao lado, sem esconder o tabuleiro.
6. **Given** o tema claro ou o escuro, **Then** casas claras e escuras, peças brancas e pretas e os
   destaques (seleção, destinos, último lance, xeque) se distinguem com contraste suficiente, e cada
   tipo de peça é reconhecível pela forma, não só pela cor.
7. **Given** "reduzir movimento" (ou "Reduzir animações", da feature 008) desligado, **When** um lance
   é aceito, **Then** a peça desliza até o destino (no roque, rei e torre; na captura, a capturada
   some) e o xeque tem um destaque curto; **Given** a opção ligada, **Then** tudo muda de lugar sem
   movimento e o xeque continua indicado de forma estática.
8. **Given** um leitor de tela, **Then** cada casa anuncia a coordenada e o conteúdo (ex.: "e4, cavalo
   branco"), e o último lance, o xeque e o resultado são anunciados.

### Edge Cases

- **Desconexão de um jogador**: a mesa espera; ele volta em até 5 min e a partida continua de onde
  parou, inclusive com pedido de empate pendente e relógios atualizados. Com relógio, o tempo dele
  continua correndo. Depois de 5 min, o adversário pode reivindicar a vitória; contra o computador, a
  partida é encerrada sem resultado (003, FR-009).
- **Tempo zera durante a desconexão**: o resultado sai na hora pelo tempo (US3 cenário 4), sem
  esperar os 5 min.
- **Desconexão no meio da seleção ou da promoção**: lances só valem quando enviados completos; uma
  seleção, prévia ou escolha de promoção não confirmada é descartada ao reconectar.
- **Host encerra o jogo no meio**: todas as mesas terminam sem vencedor, os relógios param e todos
  voltam ao lobby (003, Edge Cases).
- **Host fecha o app ou perde a rede**: as partidas em andamento se perdem com a sala, como nos outros
  jogos; os jogadores veem o aviso de conexão perdida da central; ninguém ganha nem perde ponto.
- **Host em segundo plano**: o relógio é sempre o do host; se o aparelho do host pausar a sala, o
  comportamento é o da central para salas pausadas e nenhum tempo é descontado de quem não estava na
  vez.
- **Jogador sai ou é removido**: a partida termina com vitória do adversário e a tela informa o motivo
  (003, Edge Cases).
- **Lances quase simultâneos**: o host processa o primeiro e recusa o outro ("Não é a sua vez").
- **Lance enviado com o tempo já zerado**: o host decide pelo seu relógio; se o tempo zerou antes de o
  lance chegar, vale o tempo esgotado e o lance é descartado.
- **Jogador que não faz o primeiro lance (com relógio)**: antes do primeiro lance das brancas nenhum
  relógio corre, então a mesa espera como numa partida sem relógio: o adversário pode desistir, o host
  pode encerrar o jogo e, se o jogador desconectar, vale a reivindicação depois de 5 min.
- **Xeque-mate e 75 lances ou quinta repetição no mesmo lance**: vale o xeque-mate.
- **Promoção com captura e promoção que dá xeque-mate**: tratadas como um único lance, com o resultado
  avaliado depois da promoção.
- **Roque com torre já movida e de volta à casa original**: o direito de roque daquele lado foi perdido
  e não volta.
- **Repetição e *en passant***: posições só contam como iguais se os direitos de roque e a
  possibilidade real de *en passant* também forem iguais.
- **Reivindicação fora da vez**: só o jogador da vez reivindica; o botão não aparece para o adversário
  nem para espectadores.
- **Pedido de empate e lance**: se o adversário joga em vez de responder, o pedido é recusado
  automaticamente; o pedido nunca fica pendente entre partidas.
- **Revanche**: a nova partida começa com as cores invertidas e com o mesmo relógio escolhido.
- **Relógio trocado**: a opção vale para todo o jogo; para trocar, o host encerra e inicia o Xadrez de
  novo (como as demais opções escolhidas ao iniciar).
- **Várias mesas contra o computador no modo de mesas simultâneas**: o computador de uma mesa não
  atrasa as outras; lances humanos continuam aparecendo em menos de 1 s.
- **Espectadores e host**: veem o tabuleiro com as brancas embaixo, os relógios, a lista de lances e o
  último lance; não veem a seleção, a prévia nem a escolha de promoção de quem está jogando.
- **Celular de 320 px e paisagem baixa**: tabuleiro inteiro, controles de 44 px, selecionar e
  confirmar (US5); exceção à regra de 44 px já prevista na 003 e justificada no plano.
- **"Reduzir movimento" ligado**: nenhuma animação; destaques do último lance e do xeque continuam
  (estáticos) e o relógio continua mudando de número (não é animação).
- **Tema**: no claro e no escuro, nenhuma cor fixa; as cores vêm do tema da feature 007 (ou das cores
  atuais do app, se a 007 ainda não tiver chegado).
- **Demonstração muito longa**: a quinta repetição, os 75 lances e o material insuficiente garantem o
  fim; a demonstração pode ser fechada pelo host a qualquer momento.

## Requirements *(mandatory)*

### Functional Requirements

#### Jogo e catálogo

- **FR-001**: A central MUST oferecer Xadrez no catálogo, com nome genérico, ícone e arte próprios,
  faixa de jogadores escrita ("Em duplas por mesa ou contra o computador"), descrição curta de até
  90 caracteres e uma cor da paleta que não repita a dos jogos vizinhos.
- **FR-002**: Ao iniciar o Xadrez, o host MUST escolher o relógio: "Sem relógio" (padrão), "5 min",
  "10 min" ou "15 min" por jogador; a escolha vale para todas as mesas entre pessoas até o jogo ser
  encerrado e aparece na tela dos jogadores, dos espectadores e do host.
- **FR-003**: "Como jogar" MUST resumir os movimentos das peças, os lances especiais (roque, *en
  passant*, promoção), xeque e xeque-mate, os tipos de empate (quais são automáticos e quais são
  reivindicados) e o relógio, com texto próprio.

#### Tabuleiro e peças

- **FR-004**: O tabuleiro MUST ter 8×8 casas, com uma casa clara no canto inferior direito de cada
  jogador, e a posição inicial oficial (rei, dama, torres, bispos, cavalos e 8 peões de cada lado).
- **FR-005**: Cada jogador MUST ver as próprias peças embaixo; espectadores e host MUST ver as brancas
  embaixo.
- **FR-006**: As brancas MUST começar; na primeira partida de cada mesa as cores MUST ser sorteadas
  pelo host e, na revanche, invertidas.

#### Movimentos

- **FR-007**: Cada peça MUST mover-se conforme as regras oficiais: rei uma casa em qualquer direção;
  dama em linha reta e diagonal; torre em linha reta; bispo em diagonal; cavalo em "L", pulando
  peças; peão uma casa para a frente (duas no primeiro movimento, com as duas casas livres) e
  capturando uma casa na diagonal para a frente. Peças (exceto o cavalo) MUST NOT pular outras.
- **FR-008**: Nenhum lance MUST deixar o próprio rei em xeque; lances assim MUST ser recusados com
  mensagem curta ("Seu rei está em xeque" quando o rei já estava em xeque; "Esse lance deixa o seu
  rei em xeque" nos demais casos).
- **FR-009**: O roque MUST ser permitido só quando o rei e a torre envolvida nunca se moveram, as
  casas entre eles estão livres, o rei não está em xeque e não passa nem chega a uma casa atacada; o
  jogador o faz movendo o rei duas casas na direção da torre.
- **FR-010**: A captura *en passant* MUST ser permitida só no lance imediatamente seguinte ao avanço
  duplo do peão adversário que parou ao lado do peão que captura.
- **FR-011**: Um peão que chega à última fileira MUST ser promovido a dama, torre, bispo ou cavalo, à
  escolha do jogador, no mesmo lance; não há escolha automática.

#### Fim de partida

- **FR-012**: A partida MUST terminar com vitória por xeque-mate, por desistência do adversário, por
  tempo esgotado do adversário (FR-023) e por reivindicação depois de 5 min de desconexão do
  adversário (003, FR-009).
- **FR-013**: A partida MUST terminar empatada automaticamente por: (a) afogamento; (b) material
  insuficiente nos casos rei contra rei, rei e bispo contra rei, rei e cavalo contra rei, e rei e
  bispo contra rei e bispo com os bispos em casas da mesma cor; (c) mesma posição pela quinta vez;
  (d) 75 lances de cada lado sem captura nem movimento de peão. Se o lance que completa (c) ou (d) dá
  xeque-mate, vale o xeque-mate.
- **FR-014**: Na sua vez, o jogador MUST poder reivindicar empate quando a posição atual ocorreu pela
  terceira vez ou quando houve 50 lances de cada lado sem captura nem movimento de peão; a
  reivindicação válida MUST encerrar a partida empatada. O botão de reivindicar MUST aparecer só
  quando a reivindicação é válida.
- **FR-015**: Duas posições MUST contar como iguais só quando têm as mesmas peças nas mesmas casas, o
  mesmo jogador da vez, os mesmos direitos de roque e a mesma possibilidade de captura *en passant*.
- **FR-016**: Quando faltam 10 lances ou menos para os 50 ou para os 75 lances, jogadores e
  espectadores MUST ver quantos lances faltam.
- **FR-017**: Na sua vez, um jogador MUST poder propor empate ao adversário humano, que aceita ou
  recusa; jogar um lance equivale a recusar. Um jogador MUST NOT propor de novo antes de fazer outro
  lance. Contra o computador não há proposta de empate.
- **FR-018**: Um jogador MUST poder desistir a qualquer momento da partida, com confirmação.
- **FR-019**: Ao fim, todos MUST ver o resultado e o motivo (xeque-mate, desistência, tempo,
  abandono, afogamento, material insuficiente, repetição reivindicada, quinta repetição, 50 lances
  reivindicados, 75 lances, acordo, tempo esgotado sem material para mate).

#### Relógio

- **FR-020**: Com relógio, cada jogador MUST começar com o tempo escolhido, sem acréscimo por lance.
- **FR-021**: O relógio MUST ser decidido pelo host: o tempo de cada lado e o momento em que zera são
  os do host, e os aparelhos MUST mostrar os tempos com diferença de no máximo 1 s em relação a ele.
- **FR-022**: O relógio das pretas MUST começar a correr depois do primeiro lance das brancas, e o das
  brancas depois do primeiro lance das pretas; a partir daí, só corre o tempo do jogador da vez.
- **FR-023**: Quando o tempo de um jogador zera, ele MUST perder, exceto se o adversário não puder dar
  xeque-mate com nenhuma sequência de lances legais, caso em que a partida MUST terminar empatada.
- **FR-024**: Com o jogador desconectado, o tempo dele MUST continuar correndo (003, FR-009).
- **FR-025**: Os últimos 30 s de cada lado MUST ter um destaque que não dependa só da cor, e os
  últimos 10 s MUST mostrar décimos de segundo.

#### Interação e apresentação

- **FR-026**: Na sua vez, ao selecionar uma peça, o jogador MUST ver destacados só os destinos legais
  dela; peças sem lance legal MUST indicar isso ao serem tocadas, sem enviar nada.
- **FR-027**: Quando as casas do tabuleiro forem menores que 44 px, o lance MUST passar por uma prévia
  e só ser enviado ao tocar "Confirmar" (com "Cancelar" disponível); com casas de 44 px ou mais, o
  lance MUST ser enviado ao escolher o destino (e a peça, na promoção).
- **FR-028**: A escolha de promoção MUST oferecer as quatro peças como botões de pelo menos 44 px, com
  nome escrito e acessível.
- **FR-029**: Todos os aparelhos que veem a mesa MUST destacar o último lance (origem e destino) e o
  rei em xeque, indicar de quem é a vez e mostrar as peças capturadas de cada lado.
- **FR-030**: Todos os aparelhos que veem a mesa MUST oferecer a lista de lances da partida em
  notação algébrica com as letras das peças em português (R, D, T, B, C), sem ocupar o espaço do
  tabuleiro em telas pequenas.
- **FR-031**: O host MUST validar todo lance, reivindicação, proposta e desistência (vez, legalidade,
  tempo) e ser a única fonte do estado; ações inválidas MUST ser recusadas com mensagem curta em
  português, sem mudar o tabuleiro.
- **FR-032**: As telas do Xadrez MUST funcionar de 320 px a tablets e em paisagem baixa, sem rolagem
  horizontal, com o tabuleiro sempre inteiro e controles fora dele com pelo menos 44 px.
- **FR-033**: Todas as cores do tabuleiro, das peças e dos destaques MUST vir do tema do app e
  funcionar nos temas claro e escuro, com contraste suficiente entre casas, entre peças das duas
  cores e entre peça e casa; cada tipo de peça MUST ser reconhecível pela forma.
- **FR-034**: Os movimentos de peças, as capturas, o roque e o xeque MUST ter animações curtas que
  seguem as regras de animação do app (feature 008, se existir) e MUST NOT rodar com "reduzir
  movimento" ligado; ao reconectar, o jogador vê o estado atual sem repetir animações.
- **FR-035**: As casas MUST ter nome acessível com coordenada e conteúdo, e o último lance, o xeque e o
  resultado MUST ser anunciados a leitores de tela.

#### Base de partidas e computador

- **FR-036**: O Xadrez MUST usar a base de partidas sem mudar o comportamento dos outros jogos: os
  três modos (mesas simultâneas, escolha do host, quem ganha fica), espectadores, revanche,
  reconexão de 5 min, placar da sessão e "Como jogar". Recursos novos que a base precisar (relógio,
  reivindicação de empate e, se ainda não existirem, proposta de empate e desistência com confirmação)
  MUST ser opcionais para os demais jogos.
- **FR-037**: O adversário computador MUST jogar em três níveis (fácil, médio e difícil), só com
  lances legais (inclusive roque, *en passant* e promoção com escolha da peça), usando apenas a
  informação que um jogador humano teria, e responder em até 2 s nos níveis fácil e médio e em até
  5 s no difícil, no aparelho host de referência (celular intermediário).
- **FR-038**: Os níveis MUST ser ordenados: em séries de partidas automáticas, o difícil vence o médio
  e o médio vence o fácil em pelo menos 70% das partidas decididas.
- **FR-039**: Enquanto o computador pensa, o host MUST continuar processando as ações das outras mesas
  e da sala sem atraso perceptível, e o jogador MUST ver que é a vez do computador.
- **FR-040**: O computador MUST ser feito pelo projeto; um motor de terceiros só MUST entrar se tiver
  licença permissiva, vendorizado, sem download em execução e registrado na seção de terceiros do
  LICENSE.
- **FR-041**: O host MUST poder abrir uma demonstração computador × computador na tela dele,
  escolhendo o nível de cada lado, com um ritmo que dá para acompanhar; ela MUST NOT contar no placar.
- **FR-042**: O computador MUST NOT entrar na fila do "quem ganha fica" e MUST NOT propor nem
  reivindicar empate; as partidas contra ele terminam pelas regras de vitória e de empate automático
  ou pela desistência ou reivindicação do jogador.

### Key Entities

- **Partida de Xadrez**: posição das peças, jogador da vez, direitos de roque de cada lado, casa de
  *en passant* disponível, contador de lances sem captura nem movimento de peão, histórico de
  posições (para a repetição), lista de lances, peças capturadas, relógios (se houver), pedido de
  empate pendente e resultado com motivo.
- **Lance**: casa de origem, casa de destino, peça movida, peça capturada (se houver), tipo especial
  (roque, *en passant*, promoção com a peça escolhida) e se deu xeque ou xeque-mate.
- **Peça**: cor (brancas ou pretas) e tipo (rei, dama, torre, bispo, cavalo, peão).
- **Relógio**: tempo inicial escolhido, tempo restante de cada lado e de quem está correndo.
- **Opções do jogo**: relógio, escolhido pelo host ao iniciar.
- Reaproveitadas da base (003): mesa, assentos, espectadores, placar da sessão, nível do computador.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% das posições de teste têm o resultado certo: lances ilegais recusados e legais
  aceitos, incluindo peça cravada, xeque, roque (pequeno e grande, permitido e proibido em cada
  condição), *en passant* (no lance certo e fora dele), promoção nas quatro peças, xeque-mate,
  afogamento, material insuficiente (os quatro casos), repetição tripla e quinta repetição, 50 e 75
  lances e tempo esgotado com e sem material para mate.
- **SC-002**: A contagem de todos os lances legais até 4 lances de profundidade, a partir da posição
  inicial e de pelo menos 5 posições de referência com roques, *en passant* e promoções, coincide
  com os valores conhecidos publicamente para essas posições.
- **SC-003**: Um lance aparece no aparelho do adversário, dos espectadores e na tela do host em menos
  de 1 s na rede local.
- **SC-004**: O computador faz só lances legais e responde em até 2 s (fácil e médio) e até 5 s
  (difícil) no aparelho host de referência em 100% das jogadas das séries de teste.
- **SC-005**: Nas séries automáticas, o difícil vence o médio e o médio vence o fácil em pelo menos
  70% das partidas decididas.
- **SC-006**: Com 8 jogadores em mesas simultâneas e pelo menos uma mesa contra o computador no nível
  difícil, os lances das outras mesas continuam aparecendo em menos de 1 s.
- **SC-007**: Com relógio, o tempo mostrado em cada aparelho difere do tempo do host em no máximo 1 s,
  e o fim por tempo é anunciado em até 1 s depois de o tempo zerar.
- **SC-008**: Uma pessoa que já sabe jogar xadrez, mas nunca usou a central, faz seu primeiro lance em
  menos de 1 min a partir do lobby, sem ajuda.
- **SC-009**: Em 320×568, 360×740 e paisagem baixa, o tabuleiro aparece inteiro, sem rolagem
  horizontal, e todos os controles fora dele têm pelo menos 44 px; em testes de toque nessas telas,
  nenhum lance é enviado para uma casa diferente da confirmada.
- **SC-010**: Nos temas claro e escuro, o contraste entre peças e casas e entre as duas cores de peça
  é de pelo menos 3:1, e os textos têm pelo menos 4,5:1.
- **SC-011**: Com "reduzir movimento" ligado, nenhuma animação do Xadrez roda (verificado por teste
  automático de layout).
- **SC-012**: Toda partida de teste termina (vitória ou empate); nenhuma série automática nem
  demonstração passa de 75 lances sem captura nem movimento de peão ou de cinco repetições.
- **SC-013**: O dono do produto valida o jogo em pelo menos 2 aparelhos reais: uma partida completa
  entre dois celulares sem relógio (com roque, *en passant* e promoção), uma com relógio de 5 min, uma
  contra o computador em cada nível, revanche, desistência, proposta de empate e reconexão (sair e
  voltar), aprovando a leitura do tabuleiro em 320 px e nos dois temas.

## Assumptions

- **Relógio sem acréscimo**: só tempo fixo por jogador (5, 10 ou 15 min), como nos exemplos da 003;
  acréscimo por lance fica fora do escopo.
- **Início do relógio**: nenhum relógio corre antes do primeiro lance; o primeiro lance das brancas
  é livre, para ninguém perder tempo enquanto a mesa se forma. Depois dele liga o relógio das pretas
  (o primeiro lance das pretas já conta tempo) e, depois do primeiro lance das pretas, o das brancas
  (FR-022). Registrado para o dono revisar no teste em aparelho.
- **Relógio só entre pessoas**: contra o computador e na demonstração não há relógio; o limite de
  tempo do computador é o da FR-037.
- **"Sem material para mate" no tempo esgotado**: o host decide pelo material: empata quando o
  adversário de quem zerou tem só o rei, ou quando o adversário tem só rei e bispos, todos em casas da
  mesma cor, e quem zerou tem só rei e, no máximo, bispos nessa mesma cor (nenhuma sequência de lances
  legais leva a mate nesses casos). Nos demais casos quem zerou perde, inclusive quando o mate só
  seria possível com a "ajuda" de quem zerou (ex.: rei e cavalo contra rei e peão), como no critério
  oficial. Posições sem mate possível só por causa da estrutura (ex.: peões travados) não são
  analisadas e contam como derrota por tempo; registrado para o dono revisar.
- **Empates por posição morta além dos quatro casos**: só os casos de material insuficiente listados
  na 003 são automáticos; outras posições sem possibilidade de mate (ex.: peões travados) terminam
  por acordo, reivindicação ou pelas regras de 75 lances e quinta repetição.
- **Reivindicação**: feita pelo jogador da vez sobre a posição atual; a reivindicação "anunciando o
  lance que vai repetir" do regulamento fica fora, porque o botão aparece assim que a condição vale.
- **Proposta de empate e desistência**: recursos opcionais da base de partidas, compartilhados com as
  Damas (013); contra o computador só desistência e reivindicação.
- **Roque pelo rei**: o roque é feito movendo o rei duas casas; tocar a torre depois do rei não é
  atalho para o roque (evita ambiguidade).
- **Notação**: a lista de lances usa notação algébrica com letras das peças em português (R, D, T, B,
  C; peão sem letra), xeque "+", xeque-mate "#" e roques "O-O" e "O-O-O"; não há exportação.
- **Confirmação do lance**: só quando as casas ficam menores que 44 px (a maioria dos celulares em
  retrato); em telas maiores o lance sai direto.
- **Orientação e coordenadas**: casa clara no canto inferior direito de cada jogador; coordenadas de
  "a1" a "h8" vistas do lado das brancas, exibidas discretamente na borda do tabuleiro e usadas nos
  textos acessíveis e na lista de lances.
- **Aparelho host de referência**: celular Android intermediário, o mesmo usado nas medições da 003;
  o plano registra o modelo e o método de medição.
- **Computador próprio**: o projeto escreve o próprio motor (busca e avaliação simples); nenhum motor
  de terceiros é previsto. Se o plano concluir que um motor de terceiros é necessário, ele só entra
  com licença permissiva, vendorizado e registrado no LICENSE (FR-040).
- **Cor de bloco no catálogo**: laranja (`orange`). Na ordem do catálogo (Bingo, Jogo da Velha, 009
  a 019) os vizinhos são Dominó (creme) e Ludo (amarelo-sol), e a regra de vizinhos da feature 006
  impede creme; tabela completa em `specs/ROADMAP-007-019.md` (revisão entre specs; antes, creme).
- **Arte e textos**: tabuleiro, peças (desenhadas pelo projeto com código, sem fontes nem imagens de
  terceiros), ícone e "Como jogar" são próprios do projeto; nenhum texto de regulamento é copiado.
- **Temas e animações**: se as features 007 e 008 ainda não tiverem chegado, o Xadrez usa as cores e a
  regra de animação atuais do app (curtas, só com "reduzir movimento" desligado) e passa a seguir as
  novas regras quando elas chegarem, sem mudança de regras do jogo.
- **Versão**: o número da versão do app que traz o Xadrez é definido no plano.
- **Dependências**: base de partidas da 003 (3.1.0), contrato de plugin com os metadados da 006 (faixa
  de jogadores, descrição curta e cor) e regras da constituição (host autoritativo, plugin isolado,
  sem dependências de runtime, testes automatizados).

## Out of Scope

- Variantes (Xadrez 960, xadrez com handicap, partidas com posição inicial escolhida).
- Relógio com acréscimo ou atraso por lance, controles de tempo por etapas e relógio contra o
  computador.
- Desfazer lance, dicas, análise da partida, avaliação na tela, aberturas nomeadas e problemas de
  xadrez.
- Exportar ou importar partidas em formatos de arquivo de xadrez e histórico permanente: o placar
  vale enquanto a sala existir (003, Assumptions).
- Lances antecipados (feitos antes da vez) e arrastar peças como forma de jogar (o toque é a forma
  oficial; arrastar pode ser estudado depois).
- Empate automático por posição morta além dos quatro casos de material insuficiente da 003.
- Proposta de empate ao computador e partidas entre salas diferentes.
