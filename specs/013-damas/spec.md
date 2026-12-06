# Feature Specification: Damas

**Feature Branch**: `013-damas` (o trabalho acontece na `main`, como nas features anteriores)

**Created**: 2026-12-06

**Status**: Draft

**Input**: User description: "Damas conforme a spec 003 (US4 e US8): duas variantes escolhidas pelo
host ao iniciar — oficial (padrão, Confederação Brasileira de Damas: captura obrigatória, captura
da maior quantidade, dama voadora) e caseira —, com os esclarecimentos já dados na 003. Computador
nos níveis fácil, médio e difícil. Base de partidas."

## Contexto

Esta feature é a etapa "Damas" do catálogo de jogos clássicos
([specs/003-jogos-classicos/spec.md](../003-jogos-classicos/spec.md), pendência P9). A 003 já
especifica as regras (FR-015), as histórias (US4 e US8) e a base de partidas, que está pronta desde
a 3.1.0 (três modos de formar partidas, espectadores, revanche, reconexão de 5 min, placar da sessão,
computador e demonstração; referência: Jogo da Velha). Aqui as regras das Damas são detalhadas o
suficiente para planejar, testar e validar o jogo, reaproveitando a base sem mudá-la para os outros
jogos.

Dependências irmãs, que podem chegar antes desta feature (sem bloqueá-la):

- [specs/007-tema-claro-escuro](../007-tema-claro-escuro/): tema claro e escuro. As Damas usam só as
  cores do tema (nenhuma cor fixa) e funcionam nos dois.
- [specs/008-animacoes](../008-animacoes/): animações da interface e dos jogos. Se existir, as
  animações das Damas seguem as regras dela; se não, seguem a regra atual (curtas e só com "reduzir
  movimento" desligado).

## Decisões do dono do produto (herdadas da spec 003)

Todas já respondidas na 003; esta spec só as aplica às Damas.

- **Variantes** (003, Clarifications, "Nas Damas, regra oficial brasileira ou regra caseira?"): as
  duas, à escolha do host ao iniciar; **padrão: oficial**.
- **Regra oficial** (003, FR-015): regras da Confederação Brasileira de Damas: 8×8, 12 pedras por
  jogador nas casas escuras das três primeiras fileiras, brancas começam, pedra anda uma casa na
  diagonal para a frente e captura para a frente e para trás, dama voadora, captura obrigatória e da
  maior quantidade (pedra e dama valem o mesmo; entre sequências com a mesma quantidade, o jogador
  escolhe), peças capturadas só saem ao fim do lance e cada uma só pode ser pulada uma vez, promoção
  só quando a pedra termina o lance na última fileira.
- **Regra caseira** (003, FR-015 e US4 cenário 5): igual à oficial, exceto que a dama anda uma casa
  por vez na diagonal (para a frente ou para trás) e captura só a peça vizinha, e a captura é
  obrigatória mas o jogador escolhe qual sequência fazer, sem a lei da quantidade.
- **Fim de partida** (003, FR-015): vitória quando o adversário fica sem peças ou sem nenhum lance
  possível; empate por acordo, pela mesma posição repetida três vezes com o mesmo jogador na vez, por
  20 lances seguidos só de damas sem captura nem movimento de pedra, e nos finais de até 2 damas
  contra 1 dama após 5 lances de cada jogador.
- **Computador** (003, Clarifications e FR-010c): em todos os jogos de duas pessoas, nos níveis
  fácil, médio e difícil; só jogadas legais; resposta em até 2 s; difícil vence médio e médio vence
  fácil em pelo menos 70% das partidas decididas; joga nas duas variantes; não entra na fila do
  "quem ganha fica".
- **Formar partidas** (003, Clarifications e FR-010a): os três modos (mesas simultâneas, escolha do
  host, quem ganha fica), à escolha do host e trocáveis entre rodadas.
- **Quem começa** (003, FR-007a): na primeira partida de cada mesa o host sorteia as cores; as
  brancas começam; na revanche, inverte-se quem começa.
- **Telas pequenas** (003, Edge Cases): o tabuleiro aparece sempre inteiro; quando as casas ficarem
  menores que 44 px, a jogada não pode exigir toque preciso numa casa pequena (selecionar e
  confirmar, ou ampliar só a região tocada); controles fora do tabuleiro mantêm 44 px.
- **Planejamento em fatias** (003, Clarifications e Assumptions): cada jogo ganha seu próprio ciclo
  de plano e tarefas, reaproveitando a base; na ordem de entrega, Damas vêm depois da Forca.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Partida de Damas entre duas pessoas na regra oficial (Priority: P1)

O host escolhe Damas, deixa a variante no padrão (oficial) e inicia num dos três modos. Cada
jogador vê o tabuleiro no próprio celular, com as suas peças embaixo, e joga na sua vez: toca uma
peça, vê os destinos possíveis destacados e escolhe o destino. Quando há captura, só as peças que
podem capturar ficam disponíveis e só as sequências que capturam o maior número de peças são
aceitas. Capturas múltiplas são feitas casa a casa, e as peças capturadas ficam marcadas até o fim
do lance. Quem chega à última fileira no fim do lance vira dama, que anda e captura à distância. A
partida termina com vitória, desistência ou empate, e o resultado aparece para todos.

**Why this priority**: é o coração da feature e a variante padrão; sem ela não há jogo. Também é a
parte de regras mais difícil (lei da quantidade, dama voadora, captura múltipla), que precisa estar
certa antes do resto.

**Independent Test**: com host e dois jogadores, iniciar Damas na variante oficial, jogar uma
partida até o fim passando por captura obrigatória, captura múltipla, lei da quantidade, promoção e
lance de dama voadora, e conferir que cada lance aparece no outro aparelho e na tela do host em
menos de 1 s.

**Acceptance Scenarios**:

1. **Given** uma partida nova, **When** o tabuleiro aparece, **Then** cada jogador tem 12 pedras nas
   casas escuras das três fileiras mais próximas dele, as brancas estão com quem foi sorteado e a vez
   é das brancas.
2. **Given** a vez do jogador e nenhuma captura disponível, **When** ele toca uma pedra que pode
   andar, **Then** os destinos (uma casa na diagonal para a frente) ficam destacados; **When** escolhe
   um destino, **Then** a pedra anda e a vez passa.
3. **Given** uma captura disponível, **When** o jogador tenta um movimento simples, **Then** o lance
   é recusado com o aviso "Captura obrigatória" e as peças que podem capturar ficam destacadas (003,
   US4 cenário 1).
4. **Given** duas sequências de captura, uma de 1 peça e outra de 3, **When** o jogador tenta a de
   1, **Then** o lance é recusado com um aviso da lei da quantidade ("Capture o maior número de
   peças") e o tabuleiro não muda.
5. **Given** duas sequências que capturam a mesma quantidade máxima, **When** o jogador escolhe
   qualquer uma, **Then** ela é aceita.
6. **Given** uma captura múltipla em andamento, **When** o jogador escolhe as casas de pouso uma a
   uma, **Then** as peças já puladas ficam marcadas como capturadas, continuam no tabuleiro até o fim
   do lance e não podem ser puladas de novo; **When** o lance termina, **Then** todas saem juntas.
7. **Given** uma pedra que termina o lance na última fileira, **Then** ela vira dama; **Given** uma
   pedra que passa pela última fileira durante uma captura múltipla e continua capturando, **Then**
   ela não é promovida (003, US4 cenário 2).
8. **Given** uma dama na variante oficial, **When** o caminho está livre, **Then** ela anda qualquer
   número de casas na diagonal, para a frente ou para trás, e captura uma peça à distância, podendo
   parar em qualquer casa livre depois dela (respeitada a lei da quantidade).
9. **Given** uma pedra, **When** ela tem captura para trás, **Then** a captura é aceita (pedra captura
   para a frente e para trás) e conta como obrigatória.
10. **Given** um jogador sem peças ou sem nenhum lance possível na sua vez, **Then** o adversário
    vence e o motivo aparece ("sem peças" ou "sem lances").
11. **Given** uma partida iniciada, **Then** a variante ("Regra oficial") aparece na tela de todos os
    jogadores, dos espectadores e do host, e em "Como jogar" (003, US4 cenário 6).
12. **Given** um lance aceito, **Then** todos os aparelhos que veem a mesa destacam o último lance
    (origem, destino, caminho e peças capturadas) até o lance seguinte.

---

### User Story 2 - Variante caseira (Priority: P2)

Ao iniciar Damas, o host troca a variante para **caseira**. A dama passa a andar uma casa por vez e
a capturar só a peça vizinha, e o jogador pode escolher qualquer captura disponível, sem a lei da
quantidade. O resto é igual à oficial.

**Why this priority**: muita gente aprendeu assim em casa e é a principal fonte de "isso não vale!"
entre os jogadores; é uma variação pequena sobre as regras da US1, por isso vem logo depois.

**Independent Test**: iniciar Damas na variante caseira e jogar posições preparadas com capturas de
quantidades diferentes e com uma dama, conferindo que a escolha livre é aceita e que a dama só anda
e captura a uma casa.

**Acceptance Scenarios**:

1. **Given** a variante caseira e capturas de quantidades diferentes, **When** o jogador escolhe a
   que captura menos, **Then** ela é aceita (003, US4 cenário 5).
2. **Given** a variante caseira e uma captura disponível, **When** o jogador tenta um movimento
   simples, **Then** ele é recusado com o aviso "Captura obrigatória" (003, US4 cenário 1).
3. **Given** uma dama na variante caseira, **Then** ela anda uma casa por vez na diagonal (para a
   frente ou para trás) e só captura uma peça vizinha, pousando na casa logo depois dela; lances à
   distância são recusados.
4. **Given** uma captura múltipla na variante caseira, **When** o jogador começa a sequência, **Then**
   ele precisa continuar capturando enquanto houver captura a partir da casa onde pousou (a escolha
   livre vale para qual sequência fazer, não para parar no meio).
5. **Given** a variante caseira, **Then** "Regra caseira" aparece na tela de todos e "Como jogar"
   explica as diferenças em relação à oficial.

---

### User Story 3 - Jogar contra o computador e demonstração (Priority: P2)

Quem está sozinho, sobrou no modo de mesas simultâneas ou está assistindo pode jogar Damas contra o
computador nos níveis fácil, médio e difícil, na variante escolhida pelo host. O host também pode
abrir na tela dele uma demonstração computador × computador.

**Why this priority**: resolve número ímpar e quem quer jogar sozinho, e é exigido pela 003 para
todo jogo de duas pessoas; depende das regras das US1 e US2.

**Independent Test**: com um único jogador na sala, iniciar Damas, escolher "contra o computador" em
cada nível e jogar até o fim; rodar séries automáticas entre os níveis nas duas variantes.

**Acceptance Scenarios**:

1. **Given** um jogador sem adversário, **When** escolhe jogar contra o computador e o nível,
   **Then** a partida começa sem outro aparelho, na variante escolhida pelo host (003, US8 cenário 1).
2. **Given** qualquer nível e qualquer variante, **Then** o computador só faz lances legais
   (inclusive a lei da quantidade na oficial) e responde em até 2 s no aparelho host de referência.
3. **Given** séries de partidas automáticas em cada variante, **Then** o difícil vence o médio e o
   médio vence o fácil em pelo menos 70% das partidas decididas (003, FR-010c).
4. **Given** a tela do host, **When** o host abre a demonstração e escolhe o nível de cada lado,
   **Then** uma partida computador × computador corre ali, com um ritmo que dá para acompanhar, e não
   conta no placar (003, FR-008 e FR-010d).
5. **Given** uma partida contra o computador terminada, **Then** o resultado aparece no placar da
   sessão separado das partidas entre jogadores (ex.: "vs. computador: 3V 1D").

---

### User Story 4 - Empates, desistência e fim de partida claros (Priority: P2)

Os jogadores podem propor e aceitar empate, desistir, e a partida empata sozinha nas situações
previstas pela regra (repetição tripla, 20 lances só de damas, finais curtos de damas). Quando uma
contagem de empate está correndo, os jogadores veem quantos lances faltam.

**Why this priority**: sem essas regras, finais de damas podem não acabar nunca, prendendo a mesa e a
fila do "quem ganha fica".

**Independent Test**: reproduzir posições preparadas para cada regra de empate e conferir o
resultado e o motivo; propor empate, recusar e aceitar entre dois aparelhos.

**Acceptance Scenarios**:

1. **Given** a vez de um jogador, **When** ele propõe empate, **Then** o adversário vê o pedido e pode
   aceitar ou recusar; **When** aceita, **Then** a partida termina empatada "por acordo"; **When**
   recusa ou simplesmente joga, **Then** o pedido some e a partida continua.
2. **Given** um pedido recusado, **When** o mesmo jogador tenta propor de novo antes de fazer outro
   lance, **Then** o pedido é recusado com mensagem clara (evita insistência).
3. **Given** a mesma posição pela terceira vez com o mesmo jogador na vez, **Then** a partida termina
   empatada "por repetição".
4. **Given** 20 lances seguidos de cada jogador só com damas, sem captura nem movimento de pedra,
   **Then** a partida termina empatada; enquanto a contagem corre, os jogadores veem quantos lances
   faltam.
5. **Given** um final de 1 ou 2 damas contra 1 dama, sem pedras, **When** cada jogador faz mais 5
   lances sem que a partida termine, **Then** ela termina empatada.
6. **Given** uma partida em andamento, **When** um jogador desiste (com confirmação), **Then** o
   adversário vence "por desistência".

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
e ausência de animação.

**Acceptance Scenarios**:

1. **Given** uma tela de 320 px de largura, **Then** o tabuleiro 8×8 aparece inteiro, sem rolagem
   horizontal, e os botões fora dele têm pelo menos 44 px.
2. **Given** casas menores que 44 px, **When** o jogador toca a peça e o destino, **Then** o lance
   aparece como prévia (peça no destino, peças capturadas marcadas) e só é enviado ao tocar
   "Confirmar"; "Cancelar" desfaz a seleção.
3. **Given** casas de 44 px ou mais (ex.: tablet), **When** o jogador escolhe o último pouso de um
   lance completo, **Then** o lance é enviado sem etapa de confirmação.
4. **Given** paisagem baixa, **Then** o tabuleiro cabe na altura da tela e as informações (vez,
   variante, botões) ficam ao lado, sem esconder o tabuleiro.
5. **Given** o tema claro ou o escuro, **Then** casas claras e escuras, peças brancas e pretas e os
   destaques (seleção, destinos, último lance, capturadas) se distinguem com contraste suficiente, e
   a dama tem uma marca própria (coroa) além da cor.
6. **Given** "reduzir movimento" desligado, **When** um lance é aceito, **Then** a peça desliza até o
   destino, as capturadas somem ao fim do lance e a promoção tem um destaque curto; **Given**
   "reduzir movimento" ligado, **Then** tudo muda de lugar sem movimento.
7. **Given** um leitor de tela, **Then** cada casa anuncia a coordenada e o conteúdo (ex.: "c3, pedra
   branca") e o último lance é anunciado.

### Edge Cases

- **Desconexão de um jogador**: a mesa espera; ele volta em até 5 min e a partida continua de onde
  parou, inclusive com um pedido de empate pendente. Depois de 5 min, o adversário pode reivindicar
  a vitória; contra o computador, a partida é encerrada sem resultado (003, FR-009).
- **Desconexão no meio da seleção**: lances só valem quando enviados completos; uma seleção ou
  prévia não confirmada é descartada ao reconectar, e o jogador escolhe de novo.
- **Host encerra o jogo no meio**: todas as mesas terminam sem vencedor e todos voltam ao lobby (003,
  Edge Cases).
- **Host fecha o app ou perde a rede**: as partidas em andamento se perdem com a sala, como nos
  outros jogos; os jogadores veem o aviso de conexão perdida da central; ninguém ganha nem perde
  ponto.
- **Jogador sai ou é removido**: a partida termina com vitória do adversário e a tela informa o
  motivo (003, Edge Cases).
- **Lances quase simultâneos**: o host processa o primeiro e recusa o outro ("Não é a sua vez").
- **Sequências que passam pelas mesmas casas**: o lance é identificado pelas casas de pouso em
  ordem; enquanto o que foi tocado for o começo de mais de uma sequência legal, a seleção continua
  aberta até ficar completa e sem ambiguidade.
- **Peça capturada no caminho**: uma peça já pulada no lance não pode ser pulada de novo e continua
  bloqueando a casa até o fim do lance (pode encerrar a sequência antes do esperado).
- **Promoção no meio da captura**: pedra que pousa na última fileira e ainda tem captura continua
  capturando como pedra e não é promovida.
- **Nenhum lance possível logo na vez**: a partida termina na hora com vitória do adversário, sem
  esperar o jogador tocar em nada.
- **Pedido de empate e lance**: se o adversário joga em vez de responder, o pedido é recusado
  automaticamente; o pedido nunca fica pendente entre partidas.
- **Revanche**: a nova partida começa com as cores invertidas (quem estava de pretas fica com as
  brancas e começa) e na mesma variante.
- **Variante trocada**: a variante vale para todo o jogo; para trocar, o host encerra e inicia Damas
  de novo (como as demais opções escolhidas ao iniciar).
- **Espectadores e host**: veem o tabuleiro com as brancas embaixo, a variante, de quem é a vez e o
  último lance; não veem a seleção ou a prévia de quem está jogando.
- **Celular de 320 px e paisagem baixa**: tabuleiro inteiro, controles de 44 px, selecionar e
  confirmar (US5); exceção à regra de 44 px já prevista na 003 e justificada no plano.
- **"Reduzir movimento" ligado**: nenhuma animação; o destaque do último lance continua (é estático).
- **Tema**: no claro e no escuro, nenhuma cor fixa; as cores vêm do tema da feature 007 (ou das cores
  atuais do app, se a 007 ainda não tiver chegado).
- **Demonstração muito longa**: as regras de empate garantem o fim; a demonstração pode ser fechada
  pelo host a qualquer momento.

## Requirements *(mandatory)*

### Functional Requirements

**Jogo e variantes**

- **FR-001**: A central MUST oferecer Damas no catálogo, com nome genérico, ícone e arte próprios,
  faixa de jogadores escrita ("Em duplas por mesa ou contra o computador"), descrição curta de até
  90 caracteres e uma cor da paleta que não repita a dos jogos vizinhos.
- **FR-002**: Ao iniciar Damas, o host MUST escolher a variante **oficial** (padrão) ou **caseira**; a
  variante vale para todas as mesas até o jogo ser encerrado.
- **FR-003**: A variante escolhida MUST aparecer na tela dos jogadores, dos espectadores e do host, e
  "Como jogar" MUST resumir as regras da variante em uso (na caseira, destacando as diferenças).

**Tabuleiro e peças**

- **FR-004**: O tabuleiro MUST ter 8×8 casas, com as peças só nas casas escuras e uma casa escura no
  canto inferior esquerdo de cada jogador; cada jogador começa com 12 pedras nas três fileiras mais
  próximas dele.
- **FR-005**: Cada jogador MUST ver as próprias peças embaixo; espectadores e host MUST ver as brancas
  embaixo.
- **FR-006**: As brancas MUST começar; na primeira partida de cada mesa as cores MUST ser sorteadas
  pelo host e, na revanche, invertidas.

**Movimentos (as duas variantes)**

- **FR-007**: A pedra MUST andar uma casa na diagonal, só para a frente, e capturar pulando uma peça
  adversária vizinha na diagonal para uma casa livre logo depois, para a frente ou para trás.
- **FR-008**: A captura MUST ser obrigatória; um movimento simples com captura disponível MUST ser
  recusado com o aviso "Captura obrigatória".
- **FR-009**: Uma captura múltipla MUST continuar enquanto houver captura a partir da casa de pouso;
  as peças capturadas MUST sair do tabuleiro só ao fim do lance e cada uma MUST poder ser pulada uma
  única vez.
- **FR-010**: A pedra MUST ser promovida a dama só quando termina o lance na última fileira; se passar
  por ela no meio de uma captura que continua, MUST seguir como pedra.

**Diferenças por variante**

- **FR-011 (oficial)**: A dama MUST ser voadora: anda qualquer número de casas livres na diagonal,
  para a frente ou para trás, e captura uma peça adversária à distância, pousando em qualquer casa
  livre depois dela na mesma diagonal.
- **FR-012 (oficial)**: Entre as capturas possíveis, MUST valer a lei da quantidade: só são aceitas
  as sequências que capturam o maior número de peças (pedra e dama valem o mesmo); entre sequências
  com a mesma quantidade, o jogador escolhe. Um lance que captura menos MUST ser recusado com aviso
  explicando a lei da quantidade.
- **FR-013 (caseira)**: A dama MUST andar uma casa por vez na diagonal (para a frente ou para trás) e
  capturar só uma peça vizinha, pousando na casa logo depois dela.
- **FR-014 (caseira)**: A captura MUST continuar obrigatória, mas o jogador MUST poder escolher
  qualquer sequência de captura disponível, sem a lei da quantidade; a sequência escolhida MUST ir
  até o fim (FR-009).

**Fim de partida**

- **FR-015**: Um jogador MUST vencer quando o adversário fica sem peças ou, na sua vez, sem nenhum
  lance possível; também MUST vencer por desistência do adversário e por reivindicação depois de 5
  min de desconexão do adversário (003, FR-009).
- **FR-016**: A partida MUST terminar empatada automaticamente: (a) quando a mesma posição (mesmas
  peças nas mesmas casas e mesmo jogador na vez) ocorre pela terceira vez; (b) após 20 lances
  seguidos de cada jogador só com damas, sem captura nem movimento de pedra; (c) num final com 1 ou 2
  damas contra 1 dama, sem pedras, após mais 5 lances de cada jogador. Estas regras valem nas duas
  variantes.
- **FR-017**: Enquanto as contagens (b) ou (c) estão correndo, os jogadores e espectadores MUST ver
  quantos lances faltam para o empate.
- **FR-018**: Na sua vez, um jogador MUST poder propor empate ao adversário humano, que aceita ou
  recusa; jogar um lance equivale a recusar. Um jogador MUST NOT propor de novo antes de fazer outro
  lance. Contra o computador não há proposta de empate.
- **FR-019**: Ao fim, todos MUST ver o resultado e o motivo (sem peças, sem lances, desistência,
  abandono, acordo, repetição, 20 lances de damas, final de damas).

**Interação e apresentação**

- **FR-020**: Na sua vez, o jogador MUST ver destacadas as peças que podem jogar (só as que podem
  capturar, quando houver captura) e, ao selecionar uma, os destinos possíveis; numa captura
  múltipla, MUST escolher as casas de pouso em ordem, com as peças já puladas marcadas.
- **FR-021**: Quando as casas do tabuleiro forem menores que 44 px, o lance MUST passar por uma prévia
  e só ser enviado ao tocar "Confirmar" (com "Cancelar" disponível); com casas de 44 px ou mais, o
  lance MUST ser enviado ao escolher o último pouso.
- **FR-022**: Todos os aparelhos que veem a mesa MUST destacar o último lance (origem, caminho,
  destino e peças capturadas) até o lance seguinte, e MUST indicar de quem é a vez.
- **FR-023**: O host MUST validar todo lance (vez, legalidade, lei da quantidade) e ser a única fonte
  do estado; lances inválidos MUST ser recusados com mensagem curta em português, sem mudar o
  tabuleiro.
- **FR-024**: As telas das Damas MUST funcionar de 320 px a tablets e em paisagem baixa, sem rolagem
  horizontal, com o tabuleiro sempre inteiro e controles fora dele com pelo menos 44 px.
- **FR-025**: Todas as cores do tabuleiro, das peças e dos destaques MUST vir do tema do app e
  funcionar nos temas claro e escuro, com contraste suficiente entre casas, entre peças das duas
  cores e entre peça e casa; a dama MUST ter uma marca além da cor.
- **FR-026**: Os movimentos de peças, a retirada das capturadas e a promoção MUST ter animações
  curtas que seguem as regras de animação do app e MUST NOT rodar com "reduzir movimento" ligado.
- **FR-027**: As casas MUST ter nome acessível com coordenada e conteúdo, e o último lance MUST ser
  anunciado a leitores de tela.

**Base de partidas e computador**

- **FR-028**: As Damas MUST usar a base de partidas sem mudar o comportamento dos outros jogos: os
  três modos (mesas simultâneas, escolha do host, quem ganha fica), espectadores, revanche,
  reconexão de 5 min, placar da sessão e "Como jogar". Recursos novos que a base precisar (como a
  proposta de empate) MUST ser opcionais para os demais jogos.
- **FR-029**: O adversário computador MUST jogar nas duas variantes, em três níveis (fácil, médio e
  difícil), só com lances legais, respondendo em até 2 s no aparelho host de referência, usando
  apenas a informação que um jogador humano teria; os níveis MUST ser ordenados (o difícil vence o
  médio e o médio vence o fácil em pelo menos 70% das partidas decididas de cada variante).
- **FR-030**: O host MUST poder abrir uma demonstração computador × computador na tela dele,
  escolhendo o nível de cada lado; ela MUST NOT contar no placar.

### Key Entities

- **Partida de Damas**: variante (oficial ou caseira), posição das peças (pedras e damas de cada
  cor), jogador da vez, último lance, histórico de posições (para a repetição), contadores de empate
  (lances só de damas; lances no final de damas), pedido de empate pendente e resultado com motivo.
- **Lance**: casa de origem, casas de pouso em ordem, peças capturadas e se houve promoção.
- **Peça**: cor (branca ou preta) e tipo (pedra ou dama).
- **Opções do jogo**: variante, escolhida pelo host ao iniciar.
- Reaproveitadas da base (003): mesa, assentos, espectadores, placar da sessão, nível do computador.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% das posições de teste das duas variantes têm o resultado certo: lances ilegais
  recusados e legais aceitos, incluindo captura obrigatória, lei da quantidade, captura para trás,
  dama voadora (oficial) e dama de uma casa (caseira), peça pulada uma só vez, retirada ao fim do
  lance, promoção só ao fim do lance, vitória sem peças ou sem lances e as três regras de empate.
- **SC-002**: Um lance aparece no aparelho do adversário, dos espectadores e na tela do host em menos
  de 1 s na rede local.
- **SC-003**: O computador faz só lances legais e responde em até 2 s no aparelho host de
  referência em 100% das jogadas das séries de teste, nas duas variantes e nos três níveis.
- **SC-004**: Nas séries automáticas de cada variante, o difícil vence o médio e o médio vence o fácil
  em pelo menos 70% das partidas decididas.
- **SC-005**: Uma pessoa que já sabe jogar damas, mas nunca usou a central, faz seu primeiro lance em
  menos de 1 min a partir do lobby, sem ajuda.
- **SC-006**: Em 320×568, 360×740 e paisagem baixa, o tabuleiro aparece inteiro, sem rolagem
  horizontal, e todos os controles fora dele têm pelo menos 44 px; em testes de toque nessas
  telas, nenhum lance é enviado para uma casa diferente da confirmada.
- **SC-007**: Nos temas claro e escuro, o contraste entre peças e casas e entre as duas cores de peça
  é de pelo menos 3:1, e os textos têm pelo menos 4,5:1.
- **SC-008**: Com "reduzir movimento" ligado, nenhuma animação das Damas roda (verificado por teste
  automático de layout).
- **SC-009**: Toda partida de teste termina (vitória ou empate); nenhuma série automática fica presa
  num final sem fim.
- **SC-010**: O dono do produto valida o jogo em pelo menos 2 aparelhos reais: uma partida completa em
  cada variante entre dois celulares, uma contra o computador, revanche, desistência, proposta de
  empate e reconexão (sair e voltar), aprovando a leitura do tabuleiro em 320 px e nos dois temas.

## Assumptions

- **Contagem de lances**: "20 lances" e "5 lances" contam lances de cada jogador (20 de cada lado,
  5 de cada lado), coerente com a redação da 003 para o final de damas ("após 5 lances de cada
  jogador").
- **Empates automáticos**: repetição tripla, 20 lances de damas e final de damas encerram a partida
  sozinhos, sem reivindicação (diferente do Xadrez, em que a 003 pede reivindicação); isso evita
  mesas presas num jogo informal.
- **Mesmas regras de empate nas duas variantes**: a 003 define a caseira como "igual à oficial,
  exceto" a dama e a lei da quantidade; por isso os empates automáticos valem também na caseira.
- **Captura múltipla na caseira**: a escolha livre vale para qual sequência começar; uma vez iniciada,
  a sequência vai até não haver mais captura (FR-009), como em casa e na oficial.
- **Proposta de empate**: só entre humanos; contra o computador o jogador pode desistir e valem os
  empates automáticos. A proposta é um recurso novo e opcional da base de partidas, que o Xadrez
  poderá reaproveitar.
- **Variante fixa no jogo**: como as demais opções escolhidas ao iniciar o jogo, trocar a variante exige
  encerrar e iniciar Damas de novo; o placar da sessão das Damas não é separado por variante.
- **Confirmação do lance**: só quando as casas ficam menores que 44 px (a maioria dos celulares em
  retrato); em telas maiores o lance sai direto para não pesar a partida.
- **Orientação do tabuleiro**: casa escura no canto inferior esquerdo de cada jogador e coordenadas
  de "a1" a "h8" vistas do lado das brancas, usadas só em textos acessíveis e testes.
- **Arte e textos**: tabuleiro, peças, coroa da dama, ícone e "Como jogar" são próprios do projeto,
  feitos com código; nenhum texto de regulamento é copiado.
- **Temas e animações**: se as features 007 e 008 ainda não tiverem chegado, as Damas usam as cores e
  a regra de animação atuais do app (curtas, só com "reduzir movimento" desligado) e passam a seguir
  as novas regras quando elas chegarem, sem mudança de regras do jogo.
- **Versão**: o número da versão do app que traz as Damas é definido no plano.
- **Dependências**: base de partidas da 003 (3.1.0), contrato de plugin com os metadados da 006
  (faixa de jogadores, descrição curta e cor) e regras da constituição (host autoritativo, plugin
  isolado, sem dependências de runtime, testes automatizados).

## Out of Scope

- Outras variantes (damas internacionais 10×10, damas italianas, "dama corre sem limite mas captura
  vizinha", pedra que captura só para a frente).
- Relógio de partida, histórico completo dos lances com notação, desfazer lance e análise da
  partida.
- Proposta de empate contra o computador e reivindicação manual de empates.
- Completar lugares vazios com o computador fora das regras da 003 e partidas entre salas diferentes.
- Ranking permanente: o placar vale enquanto a sala existir (003, Assumptions).
