# Feature Specification: Dominó

**Feature Branch**: `017-domino`

**Created**: 2026-12-06

**Status**: Draft

**Input**: User description: "Dominó conforme a US6 da spec 003: 2 a 4 jogadores, mãos ocultas,
regras de compra do monte, regras de jogo trancado, modo '100 pontos' com a multiplicação das
pontas (decisão da spec 003: 1|6 = 6, 3|3 = 9, branco = 0, também para decidir o jogo trancado).
Computador só se a spec 003 disser (a US8 cobre só jogos de duas pessoas); decidir e registrar o
caso de completar lugares." Continuação da pendência P9 (etapa do Dominó da
[spec 003](../003-jogos-classicos/spec.md)).

## Visão geral

O Dominó é o primeiro jogo da central com **mais de dois jogadores numa mesma partida** e o
segundo com **informação oculta** (depois da Batalha Naval): cada jogador vê só a própria mão, e o
monte fica escondido de todos. Usa o jogo duplo-seis (28 peças), de 2 a 4 jogadores; com 4, joga-se
em duplas, com os parceiros frente a frente.

Uma **partida** tem várias **rodadas**. Vence a rodada quem **bater** (jogar a última peça da mão)
ou, se o jogo **trancar**, quem tiver menos pontos na mão. A partida é decidida por acúmulo, no modo
escolhido pelo host: **6 rodadas** (padrão) ou **100 pontos**.

O jogo reaproveita a base de partidas entregue na 3.1.0 (espectadores, reconexão de 5 min, placar
da sessão, encerramento pelo host, "Como jogar"). Como a base nasceu para mesas de dois assentos,
esta feature acrescenta a ela, de forma genérica, o que o Dominó e depois o Ludo
([spec 018](../018-ludo/spec.md)) precisam: mesas de 2 a 4 assentos, duplas e os modos de mesa
"uma mesa" e "mesas simultâneas" (003 › FR-002a), sem mudar o comportamento do Jogo da Velha nem dos
outros jogos de duas pessoas.

## Decisões do dono do produto (herdadas da spec 003)

Todas já respondidas nas *Clarifications* e nos requisitos da
[spec 003](../003-jogos-classicos/spec.md); nenhuma dúvida nova foi aberta. Escolhas feitas aqui por
padrão estão em *Assumptions*.

- **Nome e arte** (003 › Visão geral, Assumptions › Direitos): nome genérico "Dominó"; arte das
  peças e textos próprios, sem marcas comerciais.
- **Jogo e jogadores** (003 › US6, FR-019): duplo-seis (28 peças), 2 a 4 jogadores, 7 peças por
  jogador; com 4, duplas com os parceiros frente a frente.
- **Sem peça para jogar** (003 › Clarifications, Q "No Dominó, quem não tem peça passa a vez ou
  compra do monte?"; FR-019): com 4 jogadores (todas as peças distribuídas) passa a vez; com 2 ou 3,
  compra do monte, uma peça por vez, até poder jogar, e só passa quando o monte acabar.
- **Monte oculto** (003 › FR-019, FR-005): espectadores e host veem só quantas peças restam.
- **Saída** (003 › FR-019): na primeira rodada começa quem tem a sena (6|6) ou, se ninguém tiver, a
  maior carroça; nas seguintes, quem venceu a rodada anterior.
- **Vitória na rodada** (003 › FR-019): bater, isto é, jogar todas as peças da mão.
- **Valor de uma peça** (003 › Clarifications, Q "No modo '100 pontos' do Dominó, cada peça vale a
  soma ou a multiplicação das pontas?"; FR-019): a **multiplicação** das duas pontas (1|6 = 6,
  3|3 = 9, 6|5 = 30, 6|6 = 36; qualquer peça com branco vale 0), também para decidir o jogo trancado.
- **Jogo trancado** (003 › FR-019, US6 cenário 1): ninguém pode jogar nem comprar; vence a rodada a
  dupla (ou jogador) com o menor total de pontos nas mãos; em empate, ninguém vence a rodada e começa
  a próxima quem trancou.
- **Partida por acúmulo** (003 › Clarifications; FR-019; US6 cenário 2): o host escolhe ao iniciar
  entre **6 rodadas** (padrão: vence quem vencer 6 rodadas primeiro) e **100 pontos** (o vencedor de
  cada rodada ganha o total de pontos das peças que sobraram nas mãos dos adversários; vence quem
  chegar a 100 primeiro). O placar mostra o valor de cada peça contada ao fim da rodada.
- **Duração esperada** (003 › Clarifications, simulação do dono): no modo "100 pontos", cerca de
  16 min com 2, 15 com 3 e 25 com 4 jogadores, a 6 s por jogada.
- **Formar as mesas** (003 › FR-002a): o host escolhe entre **uma mesa** (ele escolhe de 2 a 4
  participantes; os demais assistem) e **mesas simultâneas** (a central forma mesas equilibradas de
  2 a 4 jogadores). Com 4, as duplas são sorteadas ou escolhidas pelo host. O modo "quem ganha fica"
  é só dos jogos de duas pessoas (003 › FR-010a) e não se aplica.
- **Espectadores** (003 › FR-002b): nas mesas simultâneas, quem não está jogando escolhe a mesa que
  assiste e pode trocar a qualquer momento.
- **Sorteios pelo host** (003 › FR-006): embaralhamento e distribuição das peças.
- **Desconexão e saída** (003 › FR-009, Edge Cases): a mesa espera até 5 min; depois, o jogador
  passa a ser **pulado**. Quem sai ou é removido no meio da partida também é pulado, e a tela informa
  o motivo.
- **Placar da sessão** (003 › FR-008): vitórias e derrotas entre jogadores enquanto a sala existir.
- **Computador** (003 › Clarifications, Q "Quais jogos têm adversário computador?"; US8;
  Assumptions › Computador): o computador é só dos jogos de duas pessoas; no Dominó, completar
  lugares vazios com o computador fica para uma etapa futura. **Esta feature não tem computador.**
- **Ordem de entrega** (003 › Assumptions): o Dominó vem depois do Sudoku e antes do Ludo e ganha seu
  próprio ciclo de plano e tarefas.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Partida de Dominó entre 2 ou 3 jogadores, com compra do monte (Priority: P1)

O host cria uma sala de Dominó, escolhe o modo "uma mesa" e os participantes (2 ou 3), deixa o modo
de partida em "6 rodadas" e inicia. Cada jogador vê no celular **só a sua mão**, a linha de peças da
mesa com as duas pontas abertas bem visíveis, quantas peças cada adversário tem, quantas restam no
monte e de quem é a vez. Na sua vez, toca numa peça que encaixa e ela vai para a ponta certa; se a
peça encaixa nas duas pontas, ele escolhe a ponta. Sem peça que encaixe, toca em **Comprar** até
conseguir jogar; com o monte vazio e sem jogada, passa a vez automaticamente. Quem bate vence a
rodada; se o jogo trancar, vence quem tiver menos pontos na mão. Ao fim de cada rodada, todas as mãos
são reveladas com o valor de cada peça, e a partida continua até alguém vencer 6 rodadas.

**Why this priority**: é o jogo em si, no formato que funciona com o menor número de pessoas e que
exercita todas as regras de exceção (compra, passe, trancado, saída). Com esta história, o Dominó
já pode ser jogado e validado em dois aparelhos.

**Independent Test**: com host e dois jogadores, iniciar uma partida em "uma mesa" no modo
"6 rodadas", jogar rodadas até a vitória conferindo a mão oculta, a compra uma peça por vez, a recusa
de compra com peça jogável, o passe com monte vazio, a batida, o jogo trancado (com posição de teste)
e o fim da partida na sexta rodada vencida.

**Acceptance Scenarios**:

1. **Given** uma sala com 2 ou mais jogadores e o Dominó escolhido, **When** o host inicia a partida
   em "uma mesa" com 2 participantes, **Then** cada um recebe 7 peças que só ele vê, o monte fica com
   14 peças ocultas e os demais da sala assistem.
2. **Given** 3 participantes, **When** a partida começa, **Then** cada um recebe 7 peças e o monte
   fica com 7 peças ocultas.
3. **Given** a primeira rodada, **When** as peças são distribuídas, **Then** começa quem tem a sena
   (6|6), que é obrigado a abri-la; se ninguém tem a sena, começa quem tem a maior carroça, que é
   obrigado a abri-la; todos veem quem começa e por quê.
4. **Given** a vez de um jogador e uma peça da mão que encaixa numa só ponta, **When** ele toca na
   peça, **Then** ela é jogada nessa ponta e a vez passa ao próximo; **Given** uma peça que encaixa
   nas duas pontas com números diferentes, **When** ele toca na peça, **Then** escolhe a ponta antes
   de a jogada valer.
5. **Given** a vez de um jogador, **When** ele tenta jogar uma peça que não encaixa em nenhuma
   ponta, **Then** a jogada é recusada com a mensagem "Essa peça não encaixa." e nada muda.
6. **Given** 2 ou 3 jogadores e uma mão sem peça que encaixe, **When** o jogador toca em
   **Comprar**, **Then** recebe uma peça do monte (que só ele vê), todos veem o monte diminuir em 1 e
   a mão dele aumentar em 1, e ele pode jogar se a peça encaixar ou comprar de novo se não.
7. **Given** uma mão com alguma peça que encaixa, **When** o jogador tenta comprar, **Then** a compra
   é recusada com a mensagem "Você tem peça para jogar.".
8. **Given** 2 ou 3 jogadores, o monte vazio e uma mão sem peça que encaixe, **Then** a vez passa
   automaticamente e todos veem o aviso "<nome> passou".
9. **Given** um jogador que joga a última peça da mão, **Then** ele vence a rodada ("bateu") e todas
   as mãos são reveladas a todos, com o valor de cada peça.
10. **Given** uma posição em que nenhum jogador pode jogar e o monte está vazio, **Then** a rodada
    termina como **jogo trancado**: as mãos são reveladas, o total de cada um é a soma do valor
    (multiplicação das pontas) das suas peças, e vence a rodada quem tem o menor total.
11. **Given** um jogo trancado com empate no menor total, **Then** ninguém vence a rodada, ela não
    conta no placar da partida e a rodada seguinte começa com quem fez a última jogada (quem
    trancou).
12. **Given** uma rodada vencida (por batida ou trancado), **When** a rodada seguinte começa,
    **Then** as peças são embaralhadas e distribuídas de novo e quem venceu a rodada anterior começa,
    podendo abrir com qualquer peça.
13. **Given** o modo "6 rodadas", **When** um jogador vence a sexta rodada, **Then** a partida
    termina com a vitória dele, o resultado aparece para todos e o vencedor vê o mascote
    "comemorando".
14. **Given** uma partida terminada, **When** todos os jogadores da mesa aceitam jogar de novo,
    **Then** começa uma nova partida com os mesmos participantes e o placar da partida zerado.

---

### User Story 2 - Modo "100 pontos" com a multiplicação das pontas (Priority: P1)

Ao iniciar, o host pode trocar o modo de partida para **100 pontos**. A cada rodada, quem vence
ganha o total de pontos das peças que sobraram nas mãos dos adversários, cada peça valendo a
multiplicação das suas pontas (peças com branco valem 0). O fim da rodada mostra, para cada
adversário, as peças contadas com o valor de cada uma, o total ganho e o placar acumulado. Vence a
partida quem chegar a 100 primeiro.

**Why this priority**: é a decisão específica do dono para o Dominó (003 › Clarifications) e muda
toda a contagem; precisa estar correta desde a primeira entrega.

**Independent Test**: com posições de teste e numa partida real de 2 jogadores, conferir a contagem
de cada fim de rodada (batida e trancado) contra a tabela de valores, e jogar até um jogador passar
de 100.

**Acceptance Scenarios**:

1. **Given** o modo "100 pontos" e um jogador que bate, **When** os adversários ficaram com 6|5, 3|3
   e 2|0, **Then** ele ganha 30 + 9 + 0 = 39 pontos e o fim de rodada mostra cada peça com o seu
   valor.
2. **Given** uma peça com branco (ex.: 0|6 ou 0|0), **Then** ela vale 0 em toda contagem.
3. **Given** o modo "100 pontos" e um jogo trancado com vencedor, **Then** quem tem o menor total na
   mão vence a rodada e ganha o total das mãos dos adversários.
4. **Given** um jogador com 92 pontos, **When** vence uma rodada que vale 12, **Then** chega a 104 e
   vence a partida (basta chegar a 100 ou mais).
5. **Given** um jogador que vence uma rodada em que todos os adversários só tinham peças com branco,
   **Then** ele vence a rodada (e começa a seguinte), mas ganha 0 ponto.
6. **Given** uma partida em andamento, **When** qualquer pessoa da sala (jogador, espectador ou host)
   olha o placar, **Then** vê o modo da partida ("6 rodadas" ou "100 pontos") e a situação de cada
   jogador ou dupla nesse modo.

---

### User Story 3 - Quatro jogadores em duplas (Priority: P2)

Com 4 participantes, todas as 28 peças são distribuídas e não há monte. As duplas são sorteadas ou
escolhidas pelo host antes de iniciar; os parceiros sentam frente a frente, então depois de cada
jogador vem um adversário. Quem não tem peça que encaixe passa a vez. A rodada é da dupla: se um dos parceiros bate,
a dupla vence; no jogo trancado, compara-se o total das duas mãos de cada dupla. Placar, modo
"6 rodadas" e modo "100 pontos" contam por dupla.

**Why this priority**: é a forma mais tradicional de jogar no Brasil e a que reúne mais gente numa
mesa, mas depende das regras da história 1 estarem prontas.

**Independent Test**: com 4 jogadores (aparelhos ou abas do navegador), jogar uma partida com
duplas sorteadas e outra com duplas escolhidas pelo host, conferindo a ordem da vez, o passe
automático, a vitória da dupla na batida e no trancado e a contagem por dupla nos dois modos.

**Acceptance Scenarios**:

1. **Given** 4 participantes, **When** o host inicia a partida, **Then** escolhe entre sortear as
   duplas ou formá-las ele mesmo, e cada jogador vê quem é o seu parceiro e quem são os adversários.
2. **Given** 4 jogadores, **Then** cada um recebe 7 peças, não existe monte e o botão Comprar não
   aparece.
3. **Given** a ordem da mesa, **Then** os parceiros ficam frente a frente e a vez passa de cada
   jogador para o adversário seguinte na mesa; **Given** que esse adversário passa (ou é pulado),
   **Then** a vez segue para o parceiro de quem jogou, sem mudar a ordem.
4. **Given** 4 jogadores e uma mão sem peça que encaixe, **Then** a vez passa automaticamente e
   todos veem o aviso "<nome> passou".
5. **Given** um jogador que bate, **Then** a dupla dele vence a rodada; no modo "100 pontos", a dupla
   ganha o total das peças que sobraram nas mãos dos **dois adversários** (as peças do parceiro não
   contam).
6. **Given** um jogo trancado com 4 jogadores, **Then** soma-se o valor das peças das duas mãos de
   cada dupla e vence a dupla com o menor total; em empate, ninguém vence a rodada e começa a
   seguinte quem trancou.
7. **Given** a primeira rodada, **Then** quem tem a sena começa (com 4 jogadores todas as peças estão
   distribuídas, então alguém sempre tem a sena); nas seguintes, começa quem bateu ou, no trancado
   com vencedor, o jogador da dupla vencedora com o menor total na mão (em empate dentro da dupla,
   o que joga primeiro na ordem da mesa a partir de quem trancou).
8. **Given** a partida terminada, **Then** os dois jogadores da dupla vencedora recebem a vitória
   no placar da sessão e os dois da outra, a derrota.

---

### User Story 4 - Várias mesas ao mesmo tempo e espectadores (Priority: P2)

Com muita gente na sala, o host escolhe **mesas simultâneas**: a central divide os jogadores em
mesas equilibradas de 2 a 4 e todas jogam ao mesmo tempo. Quem não está jogando (ou já terminou)
escolhe qual mesa assistir. A tela do host mostra todas as mesas só com a informação pública (linha
da mesa, peças em cada mão, monte e placar), e o placar da sessão reúne os resultados de todas.

**Why this priority**: aproveita a sala cheia, que é o uso típico da central, mas uma única mesa
(histórias 1 a 3) já entrega o jogo.

**Independent Test**: com 7 jogadores (aparelhos ou abas), iniciar em "mesas simultâneas" e
conferir a divisão em uma mesa de 4 e uma de 3, as duas partidas correndo ao mesmo tempo, a tela do
host sem nenhuma peça secreta e um espectador trocando de mesa.

**Acceptance Scenarios**:

1. **Given** N jogadores (N ≥ 2) e o modo "mesas simultâneas", **When** o host inicia, **Then** a
   central forma o menor número de mesas possível com no máximo 4 jogadores cada, com tamanhos que
   diferem em no máximo 1 (ex.: 5 → 3 + 2; 6 → 3 + 3; 7 → 4 + 3; 8 → 4 + 4; 9 → 3 + 3 + 3), e
   sorteia quem vai para cada mesa.
2. **Given** uma mesa de 4 formada nas mesas simultâneas, **Then** as duplas são sorteadas.
3. **Given** as mesas em andamento, **When** um espectador escolhe uma mesa, **Then** vê a linha da
   mesa, quantas peças tem cada mão, o monte, de quem é a vez e o placar da partida, sem ver nenhuma
   peça de mão nem do monte; ele pode trocar de mesa a qualquer momento.
4. **Given** uma mesa que termina antes das outras, **Then** os jogadores dela veem o resultado e
   passam a poder assistir às outras mesas; a rodada de mesas termina quando todas terminam ou
   quando o host a encerra.
5. **Given** a tela do host, **Then** ela mostra todas as mesas com a informação pública e o placar
   da sessão.
6. **Given** o modo "uma mesa", **When** o host escolhe de 2 a 4 participantes, **Then** só eles
   jogam e os demais assistem.

---

### User Story 5 - Ficha no catálogo e "Como jogar" (Priority: P3)

O Dominó aparece em Criar sala com nome, ícone e arte próprios, uma faixa de jogadores escrita para
ele, uma descrição curta e uma cor de bloco da paleta. Dentro do jogo, "Como jogar" resume as regras
em poucos tópicos, incluindo o modo de partida escolhido.

**Why this priority**: ajuda a encontrar e entender o jogo, mas não bloqueia a partida.

**Independent Test**: abrir Criar sala em 320 px e conferir a ficha; abrir "Como jogar" durante uma
partida em cada modo.

**Acceptance Scenarios**:

1. **Given** Criar sala, **When** a ficha do Dominó é exibida, **Then** a faixa de jogadores diz que
   se joga de 2 a 4, com duplas na mesa de 4 (nunca "1+ jogadores").
2. **Given** a ficha em 320 px, **Then** a descrição curta ocupa no máximo 2 linhas, termina numa
   frase completa e o texto completo fica disponível para leitores de tela.
3. **Given** a grade de jogos, **Then** a cor do Dominó é da paleta do app e não repete a dos jogos
   vizinhos.
4. **Given** uma partida em andamento, **When** o jogador abre "Como jogar", **Then** vê as regras
   resumidas (encaixe, saída, compra ou passe conforme o número de jogadores, batida, jogo trancado,
   valor das peças pela multiplicação das pontas) e o modo de partida em uso com a sua meta.

### Edge Cases

- **Jogador desconecta no meio da partida**: a mesa espera até 5 min e todos veem quem está
  desconectado e o tempo que falta; se ele volta, recupera a própria mão e a partida continua de onde
  parou. Depois de 5 min, ele passa a ser **pulado**: quando chega a vez dele, a vez passa sem
  jogada. Se voltar depois, deixa de ser pulado na vez seguinte dele (003 › FR-009).
- **Jogador pulado e jogo trancado**: as peças de quem está sendo pulado continuam na mão dele
  (ocultas) e contam no total do jogo trancado e nos pontos do adversário que vencer a rodada. O jogo
  é considerado trancado quando nenhum jogador ativo pode jogar nem comprar.
- **Jogador sai ou é removido da sala no meio da partida**: passa a ser pulado até o fim da partida,
  com o motivo na tela (003 › Edge Cases). Se restar um só jogador ativo (ou só uma dupla com
  jogadores ativos), a partida termina com a vitória dele (ou dela) por abandono, e o abandono conta
  como derrota de quem saiu no placar da sessão.
- **Os dois jogadores de uma dupla desconectam**: a mesa espera os 5 min; se nenhum dos dois volta,
  a outra dupla vence a partida por abandono.
- **Host encerra o jogo no meio**: todas as mesas terminam sem vencedor, nada conta no placar da
  sessão e todos voltam ao lobby.
- **Host perde a conexão ou fecha o app**: como em toda a central, a sala depende do host; os
  jogadores veem o aviso de conexão perdida e reconectam quando o host volta, sem jogadas aceitas
  enquanto isso.
- **Jogo iniciado com menos de 2 jogadores**: o host é avisado antes de iniciar e o jogo não começa
  (sem computador para completar a mesa).
- **Sala com mais de 4 jogadores no modo "uma mesa"**: o host escolhe no máximo 4; os demais
  assistem.
- **"Jogar de novo" depois que alguém da mesa saiu da sala**: não há nova partida com os mesmos
  assentos; quem pede vê "Um jogador desta mesa saiu da sala." e o host inicia uma nova rodada
  (escolhendo os participantes de novo). Quem só tocou "Sair da partida" e continua na sala ainda
  pode aceitar.
- **Jogador entra na sala durante a partida**: entra como espectador e pode jogar na próxima partida
  (ou na próxima rodada de mesas).
- **Toques rápidos e duplos**: dois toques seguidos na mesma peça ou no Comprar valem uma só ação; o
  segundo é recusado se a vez já passou ou se a peça já foi jogada.
- **Jogadas simultâneas**: o host aceita só a ação do jogador da vez.
- **Primeira rodada com 2 ou 3 jogadores sem nenhuma carroça nas mãos** (todas as carroças no
  monte): começa quem tem a peça de maior valor de pontas somadas (empate: a que tem a maior ponta),
  e ela é obrigatória na abertura.
- **Muitas peças na mão** (2 jogadores podem passar de 7 até 21 peças comprando): a mão aparece
  inteira, quebrando em mais linhas, sem rolagem horizontal e com cada peça mantendo alvo de toque
  ≥ 44 px; se não couber na altura, só a área da mão rola na vertical, e a linha da mesa, as pontas
  abertas e o indicador de vez continuam visíveis.
- **Linha da mesa longa** (até 28 peças): a linha inteira aparece sem rolagem horizontal, fazendo
  curvas ou diminuindo as peças; os números das duas pontas abertas aparecem sempre em destaque,
  legíveis mesmo com as peças pequenas, porque a escolha da ponta não depende de tocar na linha.
- **Celular de 320 px**: mesa, mão, pontas, contadores e botões aparecem sem rolagem horizontal;
  peças da mão e botões (Comprar, escolha de ponta, Como jogar) têm pelo menos 44 px.
- **Paisagem baixa** (ex.: 740×360): a linha da mesa e a mão ficam visíveis ao mesmo tempo (por
  exemplo, lado a lado), com o indicador de vez e as pontas abertas sempre visíveis, sem rolagem
  horizontal.
- **Cores e acessibilidade**: as duplas se distinguem também por rótulo e forma (não só pela cor);
  as peças mostram pontos legíveis em escala de cinza e com daltonismo; leitores de tela anunciam
  cada peça pelos números ("seis e cinco"), as pontas abertas, a jogada de cada jogador, compras
  (sem revelar a peça aos outros), passes e o resultado da rodada.
- **Tema claro ou escuro** (feature [007](../007-tema-claro-escuro/spec.md), se já entregue): mesa,
  peças, destaques, duplas e indicador de vez usam as cores do tema ativo e mantêm o contraste nos
  dois temas; sem a 007, o jogo segue o tema escuro atual.
- **Reduzir movimento**: a peça aparece direto na ponta, a compra aparece direto na mão e o fim da
  rodada aparece sem movimento; com movimento permitido, as animações seguem as regras da feature
  [008](../008-animacoes/spec.md) quando ela existir.
- **Informação oculta em todos os canais**: um jogador nunca recebe a mão de outro (nem do
  parceiro) nem a ordem do monte, mesmo nos dados enviados ao aparelho; espectadores e a tela do host
  recebem só a informação pública até o fim da rodada, quando as mãos são reveladas. O host que
  também joga ("Jogar também") vê no painel só a informação pública e, na sua aba de jogador, só a
  própria mão.

## Requirements *(mandatory)*

### Functional Requirements

#### Peças, distribuição e saída

- **FR-001**: O jogo MUST usar as 28 peças do duplo-seis (todas as combinações de 0 a 6, cada uma
  uma vez), com 2 a 4 jogadores por mesa e 7 peças por jogador (003 › FR-019).
- **FR-002**: A cada rodada o host MUST embaralhar e distribuir as peças (003 › FR-006); as que
  sobram (14 com 2 jogadores, 7 com 3, nenhuma com 4) formam o monte, oculto para todos.
- **FR-003**: Na primeira rodada da partida, MUST começar quem tem a sena (6|6) ou, se ninguém tiver,
  a maior carroça, e a primeira jogada MUST ser essa peça; se nenhuma carroça estiver nas mãos, vale
  a peça de maior soma de pontas (empate: a de maior ponta).
- **FR-004**: Nas rodadas seguintes, MUST começar quem venceu a rodada anterior (no trancado com
  vitória de dupla, o jogador da dupla com o menor total na mão; em empate dentro da dupla, o que
  joga primeiro na ordem da mesa a partir de quem trancou), podendo abrir com qualquer peça; depois
  de um trancado empatado, MUST começar quem trancou.
- **FR-005**: Com 4 jogadores, MUST haver duas duplas com os parceiros frente a frente, sorteadas ou
  escolhidas pelo host (003 › FR-002a, FR-019); a ordem da mesa MUST alternar as duplas (cada
  assento é seguido por um adversário). Passes e pulos automáticos seguem essa ordem, então dois
  parceiros podem jogar um logo depois do outro quando o adversário entre eles passa ou é pulado.
  Com 2 ou 3 jogadores, cada um joga por si.

#### Jogadas, compra e passe

- **FR-006**: A mesa MUST formar uma única linha com duas pontas abertas; uma jogada MUST encaixar
  uma peça da mão numa ponta cujo número seja igual a um dos lados da peça. As carroças entram na
  linha como as demais peças (sem abrir novas pontas).
- **FR-007**: Quando a peça encaixa nas duas pontas com resultados diferentes, o jogador MUST
  escolher a ponta; quando há uma só forma de encaixar, a jogada MUST valer com um toque na peça.
- **FR-008**: Jogada fora da vez, com peça que não está na mão, com peça que não encaixa, com a
  rodada terminada ou que não respeita a abertura obrigatória (FR-003) MUST ser recusada com mensagem
  curta em português, sem mudar a mesa nem a vez (003 › FR-003).
- **FR-009**: Com 2 ou 3 jogadores, quem não tem peça que encaixe MUST comprar do monte uma peça por
  vez (ação "Comprar" do jogador) até poder jogar; a compra MUST ser recusada quando o jogador tem
  peça que encaixa; depois de comprar uma peça que encaixa, o jogador MUST jogar (não pode passar).
- **FR-010**: O passe MUST ser automático e anunciado a todos ("<nome> passou") quando o jogador da
  vez não tem peça que encaixe e não pode comprar (4 jogadores, ou monte vazio com 2 ou 3).
- **FR-011**: Jogadores, espectadores e host MUST ver de quem é a vez, a linha da mesa, os números
  das duas pontas abertas, quantas peças tem cada mão, quantas restam no monte e o placar da
  partida; cada jogador MUST ver a própria mão e quais das suas peças encaixam agora.

#### Fim da rodada e da partida

- **FR-012**: A rodada MUST terminar com vitória de quem bater (jogar a última peça da mão), ou da
  dupla dele.
- **FR-013**: A rodada MUST terminar como **jogo trancado** quando nenhum jogador ativo pode jogar
  nem comprar; o total de cada jogador (ou dupla, somando as duas mãos) MUST ser a soma do valor das
  peças na mão, e vence a rodada o menor total; em empate no menor total, ninguém vence a rodada.
- **FR-014**: O valor de uma peça MUST ser a multiplicação das suas duas pontas (1|6 = 6, 3|3 = 9,
  6|5 = 30, 6|6 = 36; qualquer peça com branco vale 0), em todos os modos e no jogo trancado (003 ›
  Clarifications).
- **FR-015**: Ao fim de cada rodada, todas as mãos MUST ser reveladas a todos, com o valor de cada
  peça, o total de cada mão (e de cada dupla) e o motivo do fim ("bateu", "jogo trancado" ou "jogo
  trancado empatado").
- **FR-016**: O host MUST escolher o modo de partida ao iniciar: **6 rodadas** (padrão) ou
  **100 pontos**. No modo "6 rodadas", vence a partida quem (jogador ou dupla) vencer 6 rodadas
  primeiro; rodadas empatadas não contam.
- **FR-017**: No modo "100 pontos", quem vence a rodada MUST ganhar o total do valor das peças que
  sobraram nas mãos dos adversários (com 4 jogadores, as dos dois adversários; as do parceiro não
  contam), tanto na batida quanto no trancado; vence a partida quem chegar a 100 ou mais primeiro.
- **FR-018**: O fim de rodada no modo "100 pontos" MUST mostrar as peças contadas com o valor de cada
  uma, o total ganho na rodada e o placar acumulado (003 › FR-019).
- **FR-019**: O resultado da partida MUST informar o vencedor (jogador ou dupla), o modo e o motivo
  ("6 rodadas", "100 pontos" ou abandono); o vencedor MUST ver o mascote "comemorando" (feature 006).
- **FR-020**: Ao fim de uma partida, a mesa MUST poder jogar de novo quando todos os seus jogadores
  humanos aceitarem: nova partida com os mesmos participantes, as mesmas duplas (o host pode
  sorteá-las de novo) e o placar da partida zerado.

#### Mesas, espectadores e base de partidas

- **FR-021**: O host MUST poder escolher entre **uma mesa** (ele escolhe de 2 a 4 participantes; os
  demais assistem) e **mesas simultâneas** (a central forma o menor número de mesas com até 4
  jogadores, com tamanhos que diferem em no máximo 1, sorteando os lugares) (003 › FR-002a). O modo
  "quem ganha fica" MUST NOT ser oferecido no Dominó.
- **FR-022**: Nas mesas simultâneas, quem não está jogando (inclusive quem já terminou) MUST poder
  escolher qual mesa assistir e trocar a qualquer momento; a rodada de mesas termina quando todas
  terminam ou quando o host a encerra (003 › FR-002b, FR-010a).
- **FR-023**: Cada jogador MUST receber apenas a própria mão; nenhum aparelho (de jogador, de
  espectador ou do painel do host) MUST receber a mão de outro jogador nem as peças ou a ordem do
  monte antes do fim da rodada (003 › FR-005).
- **FR-024**: O host MUST validar todas as ações e ser a única fonte do estado da partida (003 ›
  FR-003).
- **FR-025**: Quem perde a conexão MUST poder voltar em até 5 min e recuperar a própria mão; durante
  a espera a mesa para na vez dele; depois de 5 min, ou se ele sair ou for removido da sala, ele
  MUST ser pulado. Se restar um só jogador ativo (ou uma só dupla com jogador ativo), a partida MUST
  terminar com a vitória dele (ou dela) por abandono (003 › FR-009, Edge Cases).
- **FR-026**: O placar da sessão MUST contar a partida de Dominó: vitória para o vencedor (ou para os
  dois da dupla vencedora) e derrota para os demais participantes; rodadas não contam
  individualmente; partidas encerradas pelo host não contam (003 › FR-008).
- **FR-027**: O jogo MUST NOT oferecer adversário computador nem completar lugares com o computador
  (003 › Assumptions › Computador); o início MUST ser recusado com menos de 2 jogadores, com aviso ao
  host.
- **FR-028**: A base de partidas MUST passar a aceitar, de forma genérica e reaproveitável pelo Ludo,
  mesas de 2 a 4 assentos, duplas, partidas com várias rodadas e os modos "uma mesa" e "mesas
  simultâneas"; essa extensão MUST NOT mudar o comportamento nem exigir mudança nas regras do Jogo da
  Velha, do Bingo ou de outro jogo já entregue (constituição, princípio III).

#### Tela e catálogo

- **FR-029**: Em telas a partir de 320 px de largura e em paisagem baixa, mesa, mão, pontas
  abertas, contadores e botões MUST aparecer sem rolagem horizontal; cada peça da mão e cada botão
  MUST ter alvo de toque de pelo menos 44 px; a escolha da ponta MUST usar botões de pelo menos
  44 px, sem exigir toque preciso na linha da mesa.
- **FR-030**: Peças, duplas e o resultado MUST ser legíveis sem depender só da cor, e a vez, as
  pontas abertas, as jogadas, compras (sem revelar a peça), passes e o fim da rodada MUST ser
  anunciados a leitores de tela.
- **FR-031**: Mesa, peças e destaques MUST usar as cores do tema do app (sem cores fixas próprias do
  jogo), funcionando no tema escuro atual e no tema claro quando a feature 007 existir.
- **FR-032**: A jogada de uma peça, a compra e a revelação das mãos MUST ser animações curtas que não
  atrasam a próxima ação e MUST NOT rodar com "reduzir movimento" ligado; quando a feature 008
  existir, MUST seguir as regras de animação dela.
- **FR-033**: O jogo MUST ter tela "Como jogar" com as regras resumidas em português e o modo de
  partida em uso (003 › FR-010).
- **FR-034**: A ficha do catálogo MUST ter nome genérico, ícone e arte próprios, faixa de jogadores
  escrita para o jogo, descrição curta (uma frase, até 2 linhas em 320 px) e uma cor de bloco da
  paleta diferente das dos jogos vizinhos (feature 006).

### Key Entities

- **Peça**: par de números de 0 a 6 (28 peças distintas); é carroça quando os dois números são
  iguais; valor = multiplicação das pontas.
- **Mão**: peças de um jogador, visíveis só para ele até o fim da rodada.
- **Monte**: peças não distribuídas, em ordem sorteada, ocultas para todos (só a quantidade é
  pública).
- **Linha da mesa**: sequência de peças jogadas, com as duas pontas abertas.
- **Assento**: lugar na ordem da mesa (2 a 4); com 4, pertence a uma das duas duplas.
- **Dupla**: dois assentos frente a frente que vencem e pontuam juntos.
- **Rodada**: distribuição, quem começa, jogadas, compras e passes, e o fim (batida, trancado com
  vencedor ou trancado empatado), com as mãos reveladas e a contagem.
- **Partida de Dominó**: modo ("6 rodadas" ou "100 pontos"), rodadas, placar acumulado por jogador
  ou dupla e resultado.
- **Ficha do catálogo**: nome, ícone, faixa de jogadores, descrição curta, descrição completa e cor
  de bloco.
- Reaproveitadas da base de partidas, com a extensão do FR-028: **Mesa**, **Espectador**, **Placar
  da sessão** (003 › Key Entities).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Uma jogada, compra ou passe aparece nos aparelhos dos outros jogadores, dos
  espectadores e na tela do host em menos de 1 s na rede local.
- **SC-002**: 100% das ações ilegais dos casos de teste (fora da vez, peça que não encaixa, peça que
  não é da mão, abertura errada, compra com peça jogável, compra com 4 jogadores ou monte vazio,
  ação com a rodada terminada) são recusadas e 100% das legais são aceitas.
- **SC-003**: 100% das posições de teste de fim de rodada têm o resultado e a contagem corretos:
  batida com 2, 3 e 4 jogadores; trancado com vencedor e empatado, por jogador e por dupla; peças com
  branco valendo 0; pontos no modo "100 pontos" iguais à soma das multiplicações das pontas das mãos
  adversárias.
- **SC-004**: Em testes automatizados de todas as visões (cada jogador, parceiro, espectador e painel
  do host), nenhum aparelho recebe uma peça da mão de outro jogador nem do monte antes do fim da
  rodada.
- **SC-005**: Partidas simuladas automaticamente até o fim, com 2, 3 e 4 jogadores e nos dois modos,
  terminam sempre com um vencedor, sem rodada travada e sem peça repetida ou perdida (as 28 peças
  sempre somam mãos + monte + mesa).
- **SC-006**: Em 320 px, 360 px e paisagem baixa (740×360), com mãos de 7 e de 21 peças e linha de
  28 peças, a tela não tem rolagem horizontal, as pontas abertas e o indicador de vez ficam
  visíveis e as peças da mão e os botões têm pelo menos 44 px.
- **SC-007**: Uma pessoa que já usou outro jogo da central começa uma partida de Dominó em menos de
  1 min a partir de Criar sala.
- **SC-008**: Com 8 jogadores no modo "mesas simultâneas", as 2 mesas de 4 correm ao mesmo tempo com
  ações aparecendo em menos de 1 s.
- **SC-009**: Um jogador que sai e volta em até 5 min recupera a própria mão e a partida em 100% dos
  testes de reconexão; depois de 5 min, é pulado sem travar a mesa.
- **SC-010**: O Jogo da Velha, o Bingo e os demais jogos já entregues continuam passando em todos os
  seus testes automáticos, sem mudança nas suas regras.
- **SC-011**: Em 2 aparelhos reais, o dono joga partidas de Dominó com 2 jogadores nos modos
  "6 rodadas" e "100 pontos", incluindo compra do monte, passe com monte vazio, batida, jogo
  trancado, jogar de novo, reconexão (sair e voltar) e encerrar no meio, confere ao menos uma
  partida de 3 ou 4 jogadores completando os lugares com abas do navegador, e aprova o jogo antes de
  ele ser marcado como concluído (003 › SC-006).

## Assumptions

- **Sem computador**: a spec 003 dá computador só aos jogos de duas pessoas (Clarifications, US8) e
  deixa para uma etapa futura completar lugares vazios no Dominó (Assumptions › Computador). Por isso
  o Dominó precisa de pelo menos 2 jogadores humanos, mesmo quando a mesa tem 2 lugares.
- **Uma única linha, sem "pontas" extras**: as carroças entram na linha como as outras peças (não
  abrem quatro pontas), como no dominó mais jogado no Brasil; o desenho pode mostrá-las atravessadas.
- **Abertura obrigatória**: na primeira rodada, quem começa é obrigado a abrir com a sena (ou a maior
  carroça); sem carroças nas mãos (possível com 2 ou 3 jogadores), vale a peça de maior soma de
  pontas, para nunca ser preciso redistribuir.
- **Comprar é uma ação do jogador**: cada compra é um toque em "Comprar" (uma peça por vez, como na
  spec 003), para que todos acompanhem; o passe, que não tem escolha, é automático.
- **Peças que encaixam em destaque**: a mão destaca as peças que podem ser jogadas agora; é
  informação que o próprio jogador já tem e ajuda iniciantes.
- **Quem começa depois de um trancado vencido por dupla**: o jogador da dupla vencedora com menos
  pontos na mão (empate: o primeiro na ordem da mesa a partir de quem trancou).
- **Placar da partida no modo "6 rodadas"**: rodadas trancadas empatadas não contam para ninguém.
- **Jogar de novo**: substitui a "revanche" dos jogos de dois; exige o aceite de todos os humanos da
  mesa e mantém as duplas, salvo novo sorteio pelo host. Quem começa a nova partida segue a regra
  da sena (FR-003).
- **Placar da sessão**: conta só partidas (vitória e derrota); não há empate de partida no Dominó.
- **Sem tempo-limite por jogada**: como nos outros jogos de turno; o host pode encerrar a partida
  parada.
- **Cores**: as duplas usam laranja e amarelo-sol da paleta (feature 004), com rótulos "Dupla
  Laranja" e "Dupla Amarela"; com 2 ou 3 jogadores, cada jogador é identificado pelo nome. A cor de
  bloco no catálogo é **creme** por padrão; o plano confirma a ordem do catálogo e ajusta para não
  repetir a cor dos vizinhos.
- **Extensão da base de partidas**: o Dominó é o primeiro jogo de 2 a 4 jogadores na ordem de
  entrega (003 › Assumptions); por isso esta feature faz a extensão genérica do FR-028, que o Ludo
  (spec 018) reaproveita, acrescentando só campos opcionais próprios; o Ludo vem depois (a 017 é a
  dona da extensão).
- **Interface**: reaproveita a interface comum de partidas da etapa 1 (lista de mesas, indicador de
  vez, placar, espectadores), mudando a mesa, a mão e a ficha do jogo.
- **Persistência**: placar só enquanto a sala existir, como o resto da central.
- **Temas e animações**: as features 007 (tema claro/escuro) e 008 (animações) podem ser entregues
  antes ou depois desta; o jogo usa as cores do tema e respeita "reduzir movimento" desde já, sem
  depender delas.
- **Versão**: o jogo entra numa versão MINOR do app, definida no plano; não muda identificadores de
  rede nem de armazenamento.

## Out of Scope

- Adversário computador e completar lugares vazios com o computador (etapa futura, 003 ›
  Assumptions).
- Variantes regionais além das decididas na spec 003: dominó de pontas múltiplas (carroças que abrem
  novas pontas, "all fives"), contagem pela soma das pontas, pontos por "batida de carroça" ou
  "lá-e-lô", compra com 4 jogadores, jogos com mais de 4 lugares e duplo-nove.
- Modo "quem ganha fica" e partidas de duplas com 3 ou 5 jogadores.
- Tempo-limite por jogada ou relógio.
- Desfazer jogada.
- Dicas de estratégia ou sugestão de jogada além do destaque das peças que encaixam.
- Histórico permanente de partidas, ranking entre sessões ou contas.
- Os demais jogos do catálogo da spec 003, cada um com seu próprio ciclo.
