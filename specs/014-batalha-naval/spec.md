# Feature Specification: Batalha Naval

**Feature Branch**: `014-batalha-naval`

**Created**: 2026-12-06

**Status**: Draft

**Input**: User description: "Batalha Naval conforme a spec 003 (US4 e US8): 2 jogadores, informação
oculta, grade 10×10, fase de posicionamento da frota (manual e aleatória), acertos, afundamentos e
vitória; computador nos níveis fácil, médio e difícil. A informação oculta nunca pode vazar para o
outro jogador nem para os espectadores pelo protocolo (filtragem no host). Usa a base de partidas."

## Visão geral

Sexta etapa do catálogo de jogos clássicos ([spec 003](../003-jogos-classicos/spec.md), pendência
P9). Cada jogador esconde sua frota numa grade 10×10 e os dois se alternam disparando na grade do
outro até que uma frota inteira seja afundada. É o primeiro jogo da central com **informação
oculta**: o que cada jogador vê depende de quem ele é, e o Dominó
([017-domino](../017-domino/)) vai seguir o mesmo caminho.

O jogo usa a base de partidas já entregue na 3.1.0 (três modos de formar partidas, espectadores,
revanche, reconexão de 5 min, placar da sessão, computador e demonstração), sem mudar as regras de
outros jogos. A partida tem duas fases: **posicionamento** (os dois jogadores ao mesmo tempo) e
**batalha** (por turnos).

## Decisões do dono do produto (herdadas da spec 003)

Todas já respondidas; esta spec não reabre nenhuma.

- **Regras da frota e dos tiros** (spec 003, FR-016): grade 10×10; frota de 5 navios de tamanhos 5,
  4, 3, 3 e 2; só na horizontal ou na vertical, dentro da grade, sem sobreposição e **sem encostar
  uns nos outros, nem na diagonal**. Um tiro por vez, **alternado mesmo quando acerta**; tiro numa
  casa já atingida é recusado **sem perder a vez**. Avisos de "água", "acertou" e "afundou",
  informando qual navio.
- **Informação oculta** (spec 003, FR-005 e caso-limite "Informação oculta"): cada jogador só vê a
  própria frota durante toda a partida; o adversário, os espectadores e a tela do host recebem só a
  informação pública (os tiros e seus resultados) até o fim da partida, quando tudo pode ser
  revelado. Nada secreto vai nem mesmo nos dados enviados ao aparelho.
- **Modos de formar partidas** (spec 003, Clarifications e FR-010a): mesas simultâneas, escolha do
  host e quem ganha fica, à escolha do host e trocáveis entre rodadas.
- **Quem começa** (spec 003, FR-007a): na primeira partida de cada mesa, o jogador sorteado pelo
  host; na revanche, inverte-se quem começa.
- **Computador** (spec 003, Clarifications, US8 e FR-010c): todos os jogos de duas pessoas têm
  adversário computador nos níveis fácil, médio e difícil, entregue junto com o jogo; ele só faz
  jogadas legais, responde em até 2 s e decide **sem nunca usar a posição da frota adversária**. Na
  Batalha Naval, a ordenação dos níveis é **estatística**: em média, o difícil afunda a frota com
  menos tiros que o médio, e o médio com menos tiros que o fácil.
- **Demonstração** (spec 003, FR-010d): o host pode abrir computador × computador na tela dele.
- **Reconexão** (spec 003, FR-009): quem perde a conexão volta em até 5 min; depois disso o
  adversário pode reivindicar a vitória; contra o computador, a partida é encerrada sem resultado.
- **Telas pequenas** (spec 003, caso-limite "Celular de 320 px"): o tabuleiro aparece sempre inteiro
  e sem rolagem horizontal; como as casas da grade 10×10 ficam menores que 44 px, a jogada não pode
  exigir toque preciso (ex.: selecionar e confirmar); controles fora da grade mantêm 44 px; o
  jogador **alterna entre a própria grade e a do adversário**.
- **Ordem de entrega e planejamento em fatias** (spec 003, Assumptions): a Batalha Naval vem depois
  das Damas e antes do Resta Um, e ganha seu próprio ciclo de plano e tarefas.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Esconder a frota (Priority: P1)

Quando a partida começa, cada jogador vê a própria grade vazia e a lista dos 5 navios. Ele pode
tocar **Aleatório** para receber uma frota pronta (e sortear de novo quantas vezes quiser) ou
posicionar navio por navio: escolhe o navio, gira entre horizontal e vertical, toca onde quer
colocá-lo, ajusta pela prévia e confirma. Navios que se sobrepõem, saem da grade ou encostam em
outro navio não podem ser confirmados, e a tela diz o porquê. Com os 5 navios na grade, o jogador
toca **Pronto**. Os dois posicionam ao mesmo tempo; cada um vê só se o outro já está pronto.

**Why this priority**: sem frota posicionada não existe partida; é também onde o segredo nasce, e
a garantia de que ele não vaza começa aqui.

**Independent Test**: com 2 aparelhos numa mesa, posicionar uma frota à mão e outra pelo
Aleatório, tentar posições inválidas (sobreposição, fora da grade, navios encostados na diagonal) e
conferir que são recusadas, que cada aparelho vê só a própria frota e que a batalha começa quando os
dois tocam Pronto.

**Acceptance Scenarios**:

1. **Given** o início de uma partida, **When** a tela de posicionamento abre, **Then** o jogador vê
   a própria grade 10×10 vazia, com colunas A–J e linhas 1–10, e os 5 navios a posicionar com nome e
   tamanho.
2. **Given** a tela de posicionamento, **When** o jogador toca Aleatório, **Then** aparece uma frota
   completa e válida (5 navios, sem sobreposição, dentro da grade, sem navios encostados, nem na
   diagonal); **When** toca de novo, **Then** outra frota válida substitui a anterior.
3. **Given** um navio escolhido, **When** o jogador toca uma casa, **Then** aparece uma prévia do
   navio naquela posição e orientação, que ele pode girar, deslocar e confirmar com botões de pelo
   menos 44 px, sem precisar acertar uma casa pequena de primeira.
4. **Given** uma prévia que sai da grade, sobrepõe ou encosta (inclusive na diagonal) em outro
   navio, **When** o jogador tenta confirmar, **Then** a confirmação é recusada e a tela explica o
   motivo ("O navio sai da grade.", "Os navios não podem se encostar.").
5. **Given** um navio já posicionado, **When** o jogador o toca, **Then** pode movê-lo, girá-lo ou
   retirá-lo da grade; "Limpar" retira todos.
6. **Given** a frota incompleta, **Then** o botão Pronto fica inativo, com dica do que falta
   ("Faltam 2 navios").
7. **Given** um jogador que tocou Pronto e o adversário ainda posicionando, **When** ele quer mudar
   algo, **Then** pode tocar "Editar frota" e voltar a posicionar; **When** os dois estão prontos,
   **Then** a batalha começa para os dois ao mesmo tempo e a frota não muda mais.
8. **Given** a fase de posicionamento, **Then** cada jogador vê do adversário apenas
   "Posicionando…" ou "Pronto", e os espectadores e a tela do host veem só essa mesma situação dos
   dois jogadores.

---

### User Story 2 - A batalha: disparar, acertar, afundar e vencer (Priority: P1)

Na sua vez, o jogador vê a grade de **alvo** (o mar do adversário, com seus tiros anteriores),
escolhe uma casa e toca **Disparar**. O resultado aparece para os dois: água, acertou ou afundou
(com o nome do navio). A vez passa sempre para o outro, mesmo quando acerta. Fora da vez, o jogador
acompanha a própria frota e vê onde o adversário atirou. Quem afundar primeiro os 5 navios do outro
vence, e então as duas frotas são reveladas.

**Why this priority**: é o jogo em si; junto com a US1 forma o menor produto jogável entre duas
pessoas.

**Independent Test**: jogar uma partida completa entre 2 aparelhos, com água, acertos, cada um dos 5
navios afundado e a vitória; tentar disparar fora da vez e numa casa já atingida e conferir que é
recusado sem perder a vez.

**Acceptance Scenarios**:

1. **Given** a batalha começou, **Then** começa o jogador sorteado pelo host (na primeira partida da
   mesa) e os dois aparelhos indicam claramente de quem é a vez.
2. **Given** a vez do jogador, **When** ele escolhe uma casa da grade de alvo, **Then** a casa fica
   marcada e só o toque em Disparar (≥ 44 px) envia o tiro; antes disso ele pode trocar de casa.
3. **Given** um tiro numa casa sem navio, **Then** os dois veem "Água" naquela casa e a vez passa.
4. **Given** um tiro numa casa com navio que ainda não afundou, **Then** o atirador vê "Acertou!"
   sem saber qual navio foi atingido, o alvo vê qual navio seu foi atingido, e a vez passa.
5. **Given** um tiro que atinge a última casa intacta de um navio, **Then** os dois veem o aviso de
   afundamento com o nome do navio (ex.: "Afundou o Cruzador!"), as casas desse navio aparecem
   como afundadas na grade de alvo do atirador e a vez passa.
6. **Given** uma casa em que o jogador já atirou, **When** ele tenta disparar nela, **Then** o tiro
   é recusado ("Você já atirou nessa casa.") e continua sendo a vez dele.
7. **Given** a vez do adversário, **When** o jogador tenta disparar, **Then** o tiro é recusado
   ("Aguarde sua vez.") e nada muda.
8. **Given** o último navio de um jogador afundado, **Then** a partida termina com vitória de quem
   disparou, ambos veem o resultado com o motivo ("Afundou toda a frota") e as duas frotas
   completas são reveladas para os jogadores e espectadores daquela mesa.
9. **Given** a tela de resultado, **Then** aparecem para cada jogador o número de tiros, de acertos
   e a pontaria (acertos ÷ tiros).
10. **Given** uma partida terminada nos modos "escolha do host" ou "mesas simultâneas", **When** os
    dois aceitam a revanche, **Then** começa uma nova partida com nova fase de posicionamento e
    quem começa a batalha invertido.
11. **Given** uma partida em andamento (em qualquer fase), **When** um jogador toca "Desistir" e
    confirma, **Then** o adversário vence ("Desistência").

---

### User Story 3 - Jogar contra o computador (Priority: P2)

Quem está sem adversário (sozinho na sala, sobrando nas mesas simultâneas, assistindo na escolha do
host ou esperando na fila) pode jogar Batalha Naval contra o computador em três níveis. O computador
posiciona a frota dele sozinho e fica pronto na hora; na batalha, dispara depois de uma pausa curta
para o jogador perceber a jogada. O host também pode assistir a uma demonstração computador ×
computador na tela dele.

**Why this priority**: obrigatório para todo jogo de duas pessoas (spec 003, FR-010c) e resolve
números ímpares, mas o jogo entre duas pessoas (US1 e US2) já entrega valor sozinho.

**Independent Test**: num único aparelho, iniciar uma partida contra o computador em cada nível,
jogar até o fim e conferir tiros legais e tempo de resposta; rodar séries automáticas e conferir a
ordenação dos níveis pelo número médio de tiros.

**Acceptance Scenarios**:

1. **Given** um jogador sem adversário, **When** escolhe jogar contra o computador e o nível,
   **Then** a partida começa sem outro aparelho, com a frota do computador já pronta e escondida.
2. **Given** qualquer nível, **Then** o computador só dispara em casas ainda não atingidas e
   responde em até 2 s (com uma pausa mínima perceptível, para o tiro não parecer instantâneo).
3. **Given** o nível **fácil**, **Then** os tiros parecem casuais e ele não persegue de forma
   sistemática um navio atingido.
4. **Given** o nível **médio**, **When** acerta um navio que não afundou, **Then** os próximos tiros
   procuram o resto daquele navio nas casas vizinhas até afundá-lo.
5. **Given** o nível **difícil**, **Then** além de perseguir navios atingidos, ele evita casas que
   as regras já descartam (vizinhas de navios afundados, espaços pequenos demais para os navios que
   restam) e prefere as casas mais prováveis.
6. **Given** os três níveis em séries automáticas contra as mesmas frotas sorteadas, **Then** o
   número médio de tiros para afundar a frota inteira é menor no difícil que no médio e menor no
   médio que no fácil.
7. **Given** o host na tela dele, **When** inicia a demonstração escolhendo o nível de cada lado,
   **Then** vê os dois computadores posicionarem e dispararem até o fim, com as duas frotas
   visíveis (só na tela do host), sem contar no placar.

---

### User Story 4 - Assistir e acompanhar na tela do host (Priority: P2)

Quem não está jogando escolhe uma mesa para assistir e vê as duas grades de alvo daquela partida:
os tiros de cada lado e seus resultados, os navios já afundados e de quem é a vez, mas nunca a
posição de navios ainda não descobertos. A tela do host mostra as mesas em andamento e o placar da
sessão, como no Jogo da Velha.

**Why this priority**: torna a Batalha Naval um jogo de grupo, nos três modos da base; depende da
US2.

**Independent Test**: com host e 3 aparelhos no modo "escolha do host", jogar uma partida e conferir
que o espectador e a tela do host acompanham os tiros em menos de 1 s sem nunca ver a frota
escondida, e que veem tudo revelado no fim.

**Acceptance Scenarios**:

1. **Given** um espectador ou a tela do host durante o posicionamento, **Then** veem só
   "Posicionando…" ou "Pronto" para cada jogador.
2. **Given** um espectador ou a tela do host durante a batalha, **Then** veem, para cada jogador, a
   grade de tiros recebidos com água, acertos e navios afundados, os navios que restam a cada um
   (por nome) e de quem é a vez, mas nenhuma casa de navio não atingida.
3. **Given** a partida terminou, **Then** o espectador e a tela do host veem as duas frotas
   reveladas e o resultado.
4. **Given** o modo "mesas simultâneas" com 6 jogadores, **Then** formam-se 3 mesas, a tela do host
   mostra as 3 e cada espectador escolhe qual assistir e troca quando quiser.
5. **Given** o modo "quem ganha fica", **When** uma partida termina com vencedor, **Then** ele
   permanece, o próximo da fila entra e uma nova fase de posicionamento começa para os dois.
6. **Given** o placar da sessão, **Then** as partidas de Batalha Naval contam vitórias e derrotas
   entre jogadores, as partidas contra o computador aparecem separadas e as demonstrações não
   contam.

---

### User Story 5 - Confortável em qualquer tela, tema e preferência de movimento (Priority: P2)

O jogo cabe inteiro num celular de 320 px e num celular deitado, alterna entre "Minha frota" e
"Alvo" com um toque (e automaticamente quando a vez muda), usa as cores do tema escolhido no app
(claro ou escuro) e anima tiros e afundamentos só quando o aparelho permite movimento.

**Why this priority**: a grade 10×10 é a maior da central até aqui e aparece nos celulares de todos
os jogadores; sem isso a partida fica impraticável em aparelhos pequenos.

**Independent Test**: jogar uma partida em 320×568, em 360×740 e em paisagem baixa, com tema claro e
escuro e com "reduzir movimento" ligado e desligado, conferindo grade inteira, alvos de toque,
legibilidade de água/acerto/afundado e ausência de animação com movimento reduzido.

**Acceptance Scenarios**:

1. **Given** um celular de 320 px em retrato, **Then** a grade inteira (10×10, com coordenadas)
   aparece sem rolagem horizontal, e Disparar, Aleatório, Pronto, Girar e a troca de grade têm pelo
   menos 44 px.
2. **Given** a tela de batalha em retrato estreito, **Then** uma grade aparece por vez e um
   seletor "Minha frota / Alvo" alterna entre elas; **When** chega a vez do jogador, **Then** a
   tela mostra a grade de alvo; **When** o adversário dispara, **Then** o jogador é avisado do
   resultado na própria frota (ex.: "O adversário acertou seu Cruzador em C5") sem perder a grade
   que está vendo.
3. **Given** uma tela larga (tablet ou paisagem com espaço), **Then** as duas grades aparecem lado a
   lado.
4. **Given** um celular em paisagem baixa, **Then** a grade cabe na altura sem rolagem e os
   controles ficam ao lado dela.
5. **Given** o tema claro ou o escuro (quando existir, spec [007](../007-tema-claro-escuro/)),
   **Then** mar, navio, água, acerto e afundado usam as cores do tema e continuam distinguíveis;
   **Given** escala de cinza, **Then** acerto, água e afundado se distinguem também pela forma
   (símbolo), não só pela cor.
6. **Given** "reduzir movimento" desligado, **When** um tiro cai, **Then** há uma animação curta
   (respingo na água, impacto no acerto, navio afundando), seguindo as regras de animação da spec
   [008](../008-animacoes/) quando existir; **Given** "reduzir movimento" ligado, **Then** o
   resultado aparece direto, sem movimento.
7. **Given** um leitor de tela, **When** o jogador navega pela grade, **Then** cada casa é lida com a
   coordenada e o estado ("C5, acerto"; "D7, ainda não atirado").

### Edge Cases

- **Desconexão no posicionamento**: a mesa espera até 5 min. A frota já confirmada (Pronto) é
  mantida; o que estava sendo posicionado sem Pronto pode ter de ser refeito (com Aleatório à mão).
  Depois de 5 min, o adversário pode reivindicar a vitória (spec 003, FR-009).
- **Desconexão na batalha**: a mesa espera até 5 min sem que ninguém possa disparar no lugar do
  ausente; ao voltar, o jogador recupera a própria frota, os tiros dos dois lados e a vez exatamente
  como estavam. Depois de 5 min, o adversário pode reivindicar a vitória; contra o computador, a
  partida é encerrada sem resultado.
- **Os dois desconectam**: a mesa espera; quem voltar primeiro aguarda o outro dentro do prazo.
- **Jogador sai ou é removido** (em qualquer fase): o adversário vence por abandono e a tela informa
  o motivo; as frotas são reveladas só para aquela mesa, como num fim normal. Contra o computador,
  a partida é encerrada sem resultado e nada é revelado (regra da base de partidas).
- **Host que também joga no próprio aparelho**: o aparelho host guarda as duas frotas porque é a
  autoridade da partida; a tela de jogador do host recebe só a visão filtrada, como qualquer outro
  jogador, e nenhuma tela do host mostra a frota do adversário antes do fim.
- **"Editar frota" no instante em que o adversário fica pronto**: vale a ordem de chegada ao host;
  se a batalha já começou, a edição é recusada ("A batalha já começou; a frota não muda mais.") e a
  frota confirmada continua valendo.
- **Host encerra o jogo no meio**: todas as partidas terminam sem vencedor, todos voltam ao lobby e
  nenhuma frota é revelada.
- **Host sai (fecha o app ou a sala)**: a sala acaba para todos, como na central; nada é guardado e
  nenhuma frota é revelada.
- **Toque duplo em Disparar** ou dois envios quase juntos: o host aceita o primeiro e recusa o
  segundo como fora da vez, sem mudar o tabuleiro.
- **Tiro enviado no instante em que a partida termina** (adversário desistiu ou saiu): é recusado
  com "Esta partida já terminou." (mensagem da base de partidas).
- **Aleatório repetido muitas vezes**: cada toque gera uma frota válida, sem travar a tela.
- **Revanche ou nova partida com os mesmos jogadores**: a frota anterior não é reaproveitada nem
  revelada antes da hora; cada partida começa com posicionamento novo.
- **Espectador que vira jogador** (fila do "quem ganha fica" ou nova rodada): o que ele viu como
  espectador era só informação pública; ao sentar, recebe só a própria frota.
- **Jogador em retrato que gira o aparelho no meio da partida**: a partida continua; a disposição
  troca (uma grade com seletor ou duas lado a lado) sem perder a casa marcada.
- **Troca de tema durante a partida**: as cores mudam na hora, sem reiniciar nem perder o estado.
- **Menos de 2 humanos e ninguém escolhe o computador**: vale o aviso da base ao host ("São
  necessários 2 jogadores; quem está sozinho pode jogar contra o computador").

## Requirements *(mandatory)*

### Functional Requirements

**Catálogo e partida**

- **FR-001**: O catálogo MUST oferecer a Batalha Naval com nome genérico, ícone e arte próprios,
  faixa de jogadores escrita ("Em duplas por mesa ou contra o computador"), descrição curta de até
  90 caracteres terminada em frase completa e uma cor de bloco da paleta do app.
- **FR-002**: A Batalha Naval MUST funcionar nos três modos da base de partidas (mesas simultâneas,
  escolha do host, quem ganha fica), com espectadores, revanche, reconexão, desistência,
  reivindicação de vitória e placar da sessão, com o mesmo comportamento já validado no Jogo da
  Velha.
- **FR-003**: Cada partida MUST ter duas fases: **posicionamento** (os dois jogadores ao mesmo
  tempo, sem vez) e **batalha** (por turnos), e todos os aparelhos MUST indicar em que fase a
  partida está e, na batalha, de quem é a vez.
- **FR-004**: O jogo MUST ter uma tela "Como jogar" com as regras resumidas: grade, frota, regra de
  não encostar, posicionamento, tiros alternados, avisos e vitória.

**Posicionamento**

- **FR-005**: A frota MUST ter 5 navios com nome e tamanho: Porta-aviões (5), Encouraçado (4),
  Cruzador (3), Submarino (3) e Destróier (2).
- **FR-006**: O host MUST aceitar uma frota só se todos os navios estiverem dentro da grade 10×10,
  na horizontal ou na vertical, sem sobreposição e sem casas vizinhas a outro navio em nenhuma das 8
  direções; frotas inválidas MUST ser recusadas com mensagem em português.
- **FR-007**: O jogador MUST poder posicionar navio por navio (escolher, girar, deslocar, confirmar,
  mover, retirar e limpar) e MUST poder pedir uma frota aleatória válida quantas vezes quiser.
- **FR-008**: O posicionamento manual MUST NOT exigir toque preciso numa casa pequena: o toque mostra
  uma prévia ajustável, e a confirmação é feita por um controle de pelo menos 44 px.
- **FR-009**: O botão Pronto MUST ficar inativo com a frota incompleta, com dica do que falta;
  depois de Pronto, o jogador MUST poder voltar a editar enquanto o adversário não estiver pronto.
  A batalha MUST começar quando os dois estiverem prontos, e a frota MUST ficar fixa a partir daí.
- **FR-010**: Na mesa contra o computador, a frota do computador MUST ser sorteada pelo host e
  ficar pronta imediatamente.

**Batalha**

- **FR-011**: Na primeira partida de cada mesa, MUST começar a batalha o jogador sorteado pelo host;
  na revanche, MUST começar o outro (spec 003, FR-007a).
- **FR-012**: Cada turno MUST ter exatamente um tiro, numa casa da grade do adversário; a vez MUST
  passar ao outro depois de qualquer tiro aceito, inclusive acertos e afundamentos.
- **FR-013**: O tiro MUST ser escolhido em dois passos (marcar a casa e tocar Disparar), e o jogador
  MUST poder trocar a casa marcada antes de disparar.
- **FR-014**: O host MUST recusar, com mensagem em português e sem mudar o estado nem a vez: tiro
  fora da vez, tiro numa casa em que o jogador já atirou, tiro fora da grade e tiro com a partida
  fora da fase de batalha.
- **FR-015**: Cada tiro aceito MUST produzir um aviso para os dois jogadores: "Água", "Acertou!" ou
  "Afundou o Cruzador!" (com o nome do navio). No acerto sem afundamento, o atirador MUST NOT saber
  qual navio atingiu; o jogador atingido MUST ver qual navio seu foi acertado.
- **FR-016**: Quando um navio afunda, todas as casas dele MUST aparecer como afundadas na grade de
  alvo do atirador e na visão pública; os nomes dos navios que ainda restam a cada jogador MUST
  estar visíveis para todos.
- **FR-017**: A partida MUST terminar quando todos os navios de um jogador estiverem afundados, com
  vitória do outro e o motivo "Afundou toda a frota"; desistência, abandono e reivindicação após 5
  min seguem a base de partidas.
- **FR-018**: Ao fim da partida, a tela de resultado MUST mostrar para cada jogador o total de
  tiros, de acertos e a pontaria, e as duas frotas MUST ser reveladas para os jogadores, os
  espectadores e a tela do host daquela mesa. Partidas encerradas sem resultado pelo host (rodada
  encerrada ou jogo encerrado) MUST NOT revelar as frotas.

**Informação oculta**

- **FR-019**: O host MUST ser a única fonte da posição das frotas e MUST enviar a cada aparelho só o
  que ele pode ver: ao jogador, a própria frota, os tiros dos dois lados e seus resultados; ao
  adversário, aos espectadores e à tela do host, só a informação pública (situação do
  posicionamento, tiros, resultados, navios afundados e navios restantes por nome).
- **FR-020**: Nenhuma mensagem enviada a um aparelho que não seja o do dono da frota — estado,
  atualização, aviso, evento, mensagem de erro, resposta de reconexão ou dado da revanche — MUST
  conter, antes do fim da partida, a posição de qualquer casa de navio ainda não atingida, a
  orientação de um navio não afundado, qual navio foi atingido num acerto sem afundamento, nem o
  progresso do posicionamento além de "posicionando" ou "pronto".
- **FR-021**: A frota de um jogador MUST NOT ser revelada a ninguém nas partidas encerradas sem
  resultado, e MUST NOT ser reaproveitada em revanches ou novas partidas.
- **FR-022**: O computador MUST decidir seus tiros usando só o que um jogador humano naquele lugar
  veria (seus tiros, resultados, navios afundados e regras do jogo), nunca a frota adversária.

**Computador e demonstração**

- **FR-023**: O jogo MUST oferecer o computador nos níveis fácil, médio e difícil, para quem pode
  jogar contra o computador segundo a base de partidas; o computador MUST disparar só em casas
  ainda não atingidas e MUST responder em até 2 s no aparelho host de referência, com uma pausa
  mínima perceptível antes de cada tiro.
- **FR-024**: Os níveis MUST ser ordenados de forma estatística: em séries automáticas, o número
  médio de tiros para afundar a frota inteira MUST ser menor no difícil que no médio e menor no
  médio que no fácil. O nível médio MUST perseguir um navio atingido até afundá-lo; o difícil MUST,
  além disso, descartar casas que as regras tornam impossíveis.
- **FR-025**: O host MUST poder abrir uma demonstração computador × computador na tela dele,
  escolhendo o nível de cada lado; na demonstração, as duas frotas MAY aparecer, porque ela só
  existe na tela do host e não conta no placar.

**Telas, tema e movimento**

- **FR-026**: A grade MUST aparecer inteira, com coordenadas (colunas A–J, linhas 1–10), sem rolagem
  horizontal de 320 px a tablets em paisagem e em paisagem baixa; controles fora da grade MUST ter
  pelo menos 44 px. As casas da grade podem ficar menores que 44 px, compensadas pelos FR-008 e
  FR-013 (exceção já prevista na spec 003, a justificar no plano).
- **FR-027**: Em telas estreitas, o jogador MUST alternar entre "Minha frota" e "Alvo" com um toque;
  a tela MUST mostrar o Alvo quando a vez dele chega e MUST avisar o resultado de cada tiro recebido
  na própria frota; em telas largas, as duas grades MUST aparecer lado a lado.
- **FR-028**: Água, acerto, afundado, navio, casa marcada e casa ainda não atingida MUST se
  distinguir por forma ou símbolo além da cor, e MUST usar as cores do tema do app (spec
  [007](../007-tema-claro-escuro/) quando existir), sem cores fixas que quebrem no tema claro ou no
  escuro.
- **FR-029**: Animações de tiro, acerto, afundamento e vitória MUST ser curtas, MUST seguir as
  regras da spec [008](../008-animacoes/) quando existir e MUST NOT rodar com "reduzir movimento"
  ligado.
- **FR-030**: Ao disparar e quando um navio do jogador é atingido, o aparelho MAY dar uma vibração
  curta (até 30 ms), sem atrasar nem falhar quando não houver suporte.
- **FR-031**: Cada casa MUST ser exposta a leitores de tela com coordenada e estado.
- **FR-032**: Ao vencer, o jogador MUST ver o mascote "comemorando", como no Jogo da Velha.

### Key Entities

- **Navio**: nome, tamanho, posição da primeira casa e orientação (horizontal ou vertical), casas
  atingidas e se afundou. Secreto para todos menos o dono até afundar (e até o fim da partida, para
  as casas não atingidas).
- **Frota**: os 5 navios de um jogador numa partida, mais a situação do posicionamento ("posicionando"
  ou "pronto").
- **Tiro**: quem disparou, coordenada, resultado (água, acerto, afundou) e, no afundamento, qual
  navio. Público.
- **Partida de Batalha Naval**: a partida da base (mesa, assentos, vez, resultado, revanche,
  reconexão) com fase (posicionamento ou batalha), as duas frotas, os tiros dos dois lados e as
  estatísticas de cada jogador (tiros, acertos, pontaria).
- **Visão**: o que cada destinatário recebe — do jogador (própria frota + público), pública
  (espectadores e tela do host) e da demonstração (tudo, só na tela do host).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Um tiro aparece no aparelho do adversário, nos espectadores e na tela do host em menos
  de 1 s na rede local.
- **SC-002**: 100% das frotas e dos tiros inválidos dos casos de teste (sobreposição, fora da grade,
  navios encostados em cada uma das 8 direções, tiro repetido, fora da vez, fora da fase) são
  recusados, e 100% dos válidos aceitos.
- **SC-003**: Em testes automatizados que percorrem partidas inteiras (posicionamento, batalha,
  reconexão, desistência, abandono, encerramento pelo host e revanche), nenhuma mensagem enviada ao
  adversário, a espectadores ou à tela do host contém, antes do fim da partida, uma casa de navio não
  atingida, a orientação de um navio não afundado ou qual navio foi atingido num acerto: 0 vazamentos.
- **SC-004**: Em 10 000 frotas aleatórias, 100% são válidas, e cada toque em Aleatório mostra uma
  frota nova em menos de 0,5 s.
- **SC-005**: Uma pessoa que nunca jogou na central posiciona a frota (pelo Aleatório) e faz o
  primeiro tiro em menos de 1 min a partir do início da partida; posicionando à mão, coloca os 5
  navios num celular de 360 px em menos de 2 min sem nenhum navio parar fora da casa pretendida.
- **SC-006**: O computador responde em até 2 s em 100% dos tiros das séries de teste, só dispara em
  casas válidas e, em séries de pelo menos 500 frotas sorteadas por nível, a média de tiros para
  afundar a frota é estritamente menor no difícil que no médio e no médio que no fácil.
- **SC-007**: Em 320×568, 360×740, paisagem baixa e tablet em paisagem, a grade aparece inteira, sem
  rolagem horizontal, e todos os controles fora da grade têm pelo menos 44 px.
- **SC-008**: Ao voltar dentro de 5 min, o jogador encontra exatamente a mesma partida (própria
  frota, tiros dos dois lados, vez) em 100% dos testes de reconexão.
- **SC-009**: Água, acerto e afundado são distinguíveis em escala de cinza e nos dois temas, com
  contraste de pelo menos 3:1 contra o mar; com "reduzir movimento" ligado, nenhuma animação de
  movimento roda.
- **SC-010**: Em 2 aparelhos reais, o dono joga partidas completas entre duas pessoas e contra o
  computador (nos 3 níveis), com reconexão, revanche e um espectador, e aprova o posicionamento, a
  troca de grades e os avisos em celular pequeno antes de a etapa ser marcada como concluída.

## Assumptions

- **Nomes dos navios**: Porta-aviões, Encouraçado, Cruzador, Submarino e Destróier são nomes
  genéricos de tipos de navio, sem marca; a arte dos navios e do mar é própria do projeto, gerada
  pelo próprio app (constituição, princípio V).
- **Sem bônus por acerto**: a regra "acertou, joga de novo" não é usada (decisão do dono na spec
  003, FR-016).
- **Acerto anônimo**: num acerto sem afundamento, o atirador não sabe qual navio atingiu (regra
  tradicional); o nome só é anunciado ao afundar, como pede a spec 003.
- **Navio afundado é público**: ao afundar, as casas do navio já foram todas atingidas, então
  mostrá-lo inteiro não revela nada novo; mostrar os navios restantes por nome segue a regra
  tradicional de anunciar o afundamento.
- **Revelação no fim**: as frotas são reveladas a todos da mesa ao fim com resultado (spec 003,
  FR-005 permite); partidas encerradas sem resultado não revelam nada.
- **Posicionamento simultâneo e sem limite de tempo**: os dois posicionam ao mesmo tempo; não há
  relógio de posicionamento nem de tiro, como nos outros jogos da central; quem demora é
  resolvido pelas regras de desconexão e pela desistência.
- **Editar depois de Pronto**: permitido enquanto o adversário não estiver pronto; com os dois
  prontos, a batalha começa e a frota fica fixa.
- **Posicionamento não confirmado**: só a frota confirmada com Pronto precisa sobreviver a uma
  reconexão; o rascunho pode ser mantido no aparelho, mas não é garantido.
- **Aleatório no aparelho**: o botão Aleatório só sugere uma posição ao próprio jogador, que pode
  posicionar como quiser; por isso ele pode ser sorteado no aparelho, sem ferir a regra de que
  sorteios são feitos pelo host (spec 003, FR-006), que vale para o que afeta o resultado. O host
  valida a frota enviada e sorteia a frota do computador.
- **Aparelho host**: o host é a autoridade (constituição, princípio I) e por isso guarda as frotas
  na memória do aparelho; "nada secreto nos dados enviados" vale para todo dado que o host entrega a
  uma tela ou a outro aparelho, inclusive a tela de jogador do próprio host. Inspecionar a
  memória do app com ferramentas de depuração fica fora do escopo, como nos outros jogos.
- **Computador**: posiciona a frota de forma aleatória em todos os níveis; os níveis diferem só nos
  tiros. A pausa mínima antes do tiro (da ordem de meio segundo) é definida no plano.
- **Estatísticas**: tiros, acertos e pontaria aparecem só na tela de resultado da partida; o placar
  da sessão continua contando só vitórias, derrotas e empates (a Batalha Naval não tem empate).
- **Base de partidas**: a fase simultânea de posicionamento pode exigir uma extensão opcional e
  retrocompatível da base (hoje cada partida tem sempre um assento da vez); a forma é decidida no
  plano, sem mudar o comportamento do Jogo da Velha.
- **Dependências opcionais**: o tema claro/escuro ([007](../007-tema-claro-escuro/)) e as regras de
  animação ([008](../008-animacoes/)) podem chegar antes ou depois desta etapa; o jogo usa as cores
  do tema por nome desde já e só anima sob "reduzir movimento" desligado, sem esperar por elas.
- **Versão**: entregue numa nova versão MINOR do app, com número definido no plano.
- **Persistência**: nada é guardado depois que a sala acaba, como no resto da central.

## Fora de escopo

- Variantes: tiros em salva (vários por turno), "acertou, joga de novo", frotas ou grades de outros
  tamanhos, navios que podem se encostar, navios em diagonal.
- Mais de 2 jogadores na mesma partida ou equipes.
- Relógio de posicionamento ou de tiro.
- Sons e trilha.
- Histórico permanente, rankings entre sessões ou replays.
- Bate-papo entre os jogadores.
