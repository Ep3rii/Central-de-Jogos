# Feature Specification: Sudoku

**Feature Branch**: `016-sudoku`

**Created**: 2026-12-06

**Status**: Draft

**Input**: Pendência P9 e spec 003 (catálogo de jogos clássicos), história 5: "Sudoku, 1 por aparelho:
grade 9×9 com alvos de toque de 44 px (caso de borda da spec 003: seleção ou ampliação em telas
pequenas), desafios gerados com solução única em níveis de dificuldade, anotações (lápis), opções
de conferência de erros. Na sala, todos recebem o mesmo desafio e o host vê o progresso e o
ranking."

## Visão geral

O Sudoku é o segundo quebra-cabeça individual do catálogo (o primeiro é o Resta Um, spec
[015-resta-um](../015-resta-um/spec.md)). Cada pessoa resolve a grade no próprio celular; a sala dá o
clima de festa: numa **corrida**, todos recebem o mesmo desafio ao mesmo tempo e a tela do host
mostra quem está na frente; no modo **livre**, cada um joga no seu ritmo. Os desafios são gerados
pela própria central, sempre com solução única, em três níveis.

## Decisões do dono do produto

Herdadas da spec [003-jogos-classicos](../003-jogos-classicos/spec.md), sem reabrir:

- **Modos corrida e livre, à escolha do host** (003 › Clarifications, sessão 2026-12-05, 2ª
  pergunta; 003 › US5; 003 › FR-010b). Na corrida, o host define um tempo-limite ou encerra
  manualmente; ela termina quando todos concluem ou quando o tempo acaba, e quem não concluiu fica
  abaixo de quem concluiu, ordenado pelo progresso.
- **Regras do Sudoku** (003 › FR-018): grade 9×9 com solução única em três níveis; cada número de 1
  a 9 exatamente uma vez em cada linha, coluna e bloco 3×3; números dados não podem ser alterados;
  anotações (lápis); o destaque de conflitos marca **só números repetidos** na mesma linha, coluna
  ou bloco, **sem comparar com a solução**; cronômetro.
- **Sem adversário computador**: o computador é só para os jogos de duas pessoas (003 ›
  Clarifications, 3ª pergunta; 003 › FR-010c). O Sudoku não usa os modos de mesas do FR-010a.
- **Telas pequenas** (003 › Edge Cases): o tabuleiro aparece inteiro e sem rolagem horizontal a
  partir de 320 px; quando as casas ficam menores que 44 px, a jogada não pode exigir toque preciso
  numa casa pequena (selecionar e confirmar, ou ampliar a região tocada); controles fora do tabuleiro
  mantêm pelo menos 44 px. É uma exceção à regra de 44 px da constituição, a justificar no plano.
- **Reconexão** (003 › FR-009): na corrida, o tempo de quem caiu continua contando e, se ele não
  voltar até o fim, aparece como "não concluiu".
- **Placar da sessão** (003 › FR-008): conta as colocações nas corridas.
- **Desafios próprios** (003 › Assumptions): gerados pela central, nunca copiados de livros ou
  sites.
- **Tempo de geração** (003 › SC-010): um novo desafio, em qualquer nível, fica pronto em menos de
  3 s no aparelho host de referência.
- **Progresso ao vivo** (003 › SC-009): o progresso de cada jogador aparece no ranking da tela do
  host em menos de 1 s.
- **Entrega e validação** (003 › SC-006): testes automatizados das regras e validação em pelo menos
  dois aparelhos reais antes de marcar o jogo como concluído.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Resolver um Sudoku no próprio celular (Priority: P1)

Uma pessoa recebe uma grade 9×9 com alguns números já dados. Ela toca numa casa vazia para
selecioná-la (a casa, a linha, a coluna e o bloco ficam destacados) e toca um número no teclado
numérico grande, abaixo ou ao lado da grade. Pode apagar, desfazer e trocar números à vontade. Um
cronômetro mostra o tempo. Quando a grade fica completa e certa, aparece a conclusão com o tempo e
o mascote comemorando.

**Why this priority**: É o jogo em si; sem ele não existe corrida nem modo livre. Serve de MVP
mesmo com uma só pessoa na sala.

**Independent Test**: Com host e um jogador, iniciar o Sudoku no nível fácil, preencher a grade até
o fim num celular de 360 px e conferir seleção, entrada pelo teclado, apagar, desfazer, números
dados travados, cronômetro e detecção de conclusão.

**Acceptance Scenarios**:

1. **Given** um desafio recém-recebido, **When** a grade aparece, **Then** os números dados se
   distinguem dos números do jogador por mais de uma pista (peso da fonte e fundo, não só a cor) e
   o cronômetro começa em 0:00.
2. **Given** uma casa vazia, **When** o jogador a toca, **Then** ela fica selecionada, com a linha,
   a coluna e o bloco destacados; nenhum número é colocado só por tocar a casa.
3. **Given** uma casa selecionada, **When** o jogador toca um número no teclado, **Then** o número
   aparece na casa e todas as outras casas com o mesmo número ficam realçadas.
4. **Given** uma casa com número dado, **When** o jogador a toca e depois um número do teclado,
   **Then** o número dado não muda e uma mensagem curta diz "Este número faz parte do desafio".
5. **Given** uma casa preenchida pelo jogador, **When** ele toca "Apagar" ou o mesmo número de novo,
   **Then** a casa fica vazia.
6. **Given** qualquer sequência de jogadas, **When** o jogador toca "Desfazer", **Then** a última
   alteração (número ou anotação) é revertida, quantas vezes ele quiser, até o início do desafio.
7. **Given** um número que já aparece 9 vezes na grade, **When** o teclado é exibido, **Then** esse
   número aparece marcado como completo, mas continua tocável.
8. **Given** a grade completa e de acordo com as regras, **When** o último número é colocado,
   **Then** o host confirma a conclusão, o cronômetro para, aparece o tempo final com o mascote
   "comemorando" e uma vibração curta (se houver suporte).
9. **Given** a grade completa mas com algum número repetido numa linha, coluna ou bloco, **When** o
   último número é colocado, **Then** não há conclusão: aparece "A grade está completa, mas há
   números repetidos" e o cronômetro continua.

---

### User Story 2 - Corrida com a sala inteira (Priority: P1)

O host escolhe o Sudoku, o modo **corrida**, o nível e, se quiser, um tempo-limite. Todos os
jogadores recebem **o mesmo desafio** no mesmo instante, após uma contagem regressiva curta. A tela
do host mostra o ranking ao vivo: posição, nome, progresso e tempo de cada um. Quem termina aparece
com o tempo final na ordem de conclusão. A corrida acaba quando todos concluem, quando o tempo
acaba ou quando o host encerra; então todos veem a classificação final.

**Why this priority**: É o que transforma um passatempo solitário em jogo de grupo, o objetivo da
central; foi decisão do dono na spec 003 (modo corrida).

**Independent Test**: Com host e dois jogadores, iniciar uma corrida no nível fácil com tempo-limite
de 10 min, um jogador terminar e o outro não; conferir que os dois receberam a mesma grade, que o
ranking do host atualiza em menos de 1 s e que a classificação final põe quem terminou à frente.

**Acceptance Scenarios**:

1. **Given** uma sala com jogadores, **When** o host inicia o Sudoku em modo corrida, **Then** ele
   escolhe o nível (fácil, médio ou difícil) e o tempo-limite (sem limite, 10, 15, 20 ou 30 min) e
   vê "Preparando desafio…" até a grade ficar pronta.
2. **Given** a corrida iniciada, **When** a grade chega aos aparelhos, **Then** todos recebem
   exatamente o mesmo desafio, e o cronômetro de todos começa junto depois de uma contagem
   regressiva de 3 s.
3. **Given** a corrida em andamento, **When** um jogador coloca ou apaga um número, **Then** o
   progresso dele (casas preenchidas sobre casas a preencher) muda no ranking do host em menos de
   1 s.
4. **Given** um jogador que conclui, **When** o host confirma a grade, **Then** ele aparece no
   ranking com a colocação e o tempo final, e no aparelho dele aparece "Você terminou em 2º lugar"
   (por exemplo) com o mascote comemorando.
5. **Given** um tempo-limite, **When** o tempo acaba, **Then** a corrida termina para todos: quem
   concluiu fica na ordem de conclusão e quem não concluiu fica abaixo, ordenado pela quantidade de
   casas certas (desempate: menor número de casas erradas, depois ordem alfabética do nome).
6. **Given** a corrida sem tempo-limite, **When** o host toca "Encerrar corrida", **Then** ela
   termina com a mesma regra de classificação do cenário 5.
7. **Given** a corrida terminada, **Then** cada jogador vê a classificação final e a própria grade
   com a solução revelada (casas erradas marcadas), e o placar da sessão registra as colocações.
8. **Given** a corrida terminada, **When** o host toca "Nova corrida", **Then** ele pode trocar o
   nível, o tempo-limite ou o modo, e todos recebem um novo desafio igual para todos.

---

### User Story 3 - Anotações a lápis e ajudas de conferência (Priority: P2)

Para os níveis médio e difícil, o jogador precisa anotar candidatos. Um botão "Lápis" alterna entre
colocar números e anotar números pequenos na casa. Nas opções do jogo, ele escolhe se quer o
destaque de conflitos e a limpeza automática das anotações.

**Why this priority**: Sem anotações, os níveis médio e difícil ficam frustrantes; as ajudas
melhoram a experiência, mas o jogo funciona sem elas.

**Independent Test**: Num desafio médio, ligar o lápis, anotar candidatos em várias casas, colocar
um número e conferir que as anotações iguais na mesma linha, coluna e bloco somem; ligar e desligar
o destaque de conflitos com um número repetido na grade.

**Acceptance Scenarios**:

1. **Given** o lápis ligado e uma casa vazia selecionada, **When** o jogador toca números, **Then**
   eles aparecem pequenos na casa, em posição fixa (1 no canto superior esquerdo até 9 no inferior
   direito); tocar de novo um número anotado o remove.
2. **Given** o lápis ligado, **When** exibido, **Then** o botão "Lápis" mostra claramente que está
   ativo (estado e texto acessível "lápis ligado"), não só pela cor.
3. **Given** a limpeza automática ligada (padrão), **When** o jogador coloca um número numa casa,
   **Then** esse número sai das anotações das casas da mesma linha, coluna e bloco.
4. **Given** uma casa com anotações, **When** o jogador coloca um número nela, **Then** as anotações
   da casa ficam escondidas enquanto houver número e voltam se ele apagar o número ou desfizer.
5. **Given** o destaque de conflitos ligado (padrão), **When** um número se repete na mesma linha,
   coluna ou bloco, **Then** as casas repetidas ficam marcadas com cor e um sinal visual além da cor
   (por exemplo, sublinhado ou ícone); números que só estão errados em relação à solução **não** são
   marcados.
6. **Given** o destaque de conflitos desligado, **When** há números repetidos, **Then** nada é
   marcado durante o jogo; só a mensagem do cenário 9 da história 1 aparece com a grade completa.
7. **Given** as opções do jogo, **When** o jogador as muda, **Then** a escolha vale para os próximos
   desafios neste aparelho.

---

### User Story 4 - Modo livre: cada um no seu ritmo (Priority: P2)

O host escolhe o modo **livre**. Cada jogador recebe o próprio desafio no nível escolhido pelo host,
pode trocar de nível e pedir um novo desafio quando quiser, sem competição. A tela do host mostra o
progresso de cada um e quantos desafios cada um já resolveu.

**Why this priority**: Atende quem quer jogar sem pressão e serve de "aquecimento" entre outros
jogos (003 › US5), mas depende da história 1 e não é o destaque de grupo.

**Independent Test**: Com host e dois jogadores em modo livre, um resolver um desafio fácil e pedir
outro no nível médio, enquanto o outro segue no primeiro; conferir que um não espera o outro e que a
tela do host mostra progresso e resolvidos de cada um.

**Acceptance Scenarios**:

1. **Given** o modo livre, **When** o jogo começa, **Then** cada jogador recebe um desafio no nível
   escolhido pelo host, que pode ser diferente do desafio dos outros.
2. **Given** um jogador que concluiu um desafio, **When** toca "Novo desafio", **Then** escolhe o
   nível (o do host vem marcado) e recebe um novo desafio sem esperar ninguém.
3. **Given** um jogador no meio de um desafio, **When** toca "Novo desafio", **Then** o app pede
   confirmação ("Abandonar este desafio?") antes de trocar.
4. **Given** o modo livre, **When** o host olha a tela dele, **Then** vê, para cada jogador, o nível
   atual, o progresso, o tempo do desafio atual e quantos desafios já resolveu, sem ranking de
   corrida.
5. **Given** o modo livre, **When** o jogador toca "Pausar", **Then** a grade fica oculta e o
   cronômetro para até ele tocar "Continuar" (na corrida não há pausa).

---

### User Story 5 - Jogar bem em tela pequena, paisagem e qualquer tema (Priority: P2)

A grade cabe inteira em um celular de 320 px; o teclado numérico, o lápis, apagar e desfazer têm
pelo menos 44 px. Em paisagem baixa, a grade fica de um lado e o teclado do outro. O jogo segue o
tema claro ou escuro do app e as animações respeitam "reduzir movimento".

**Why this priority**: É o que torna o Sudoku jogável nos celulares reais da festa; a regra de 44 px
da constituição só tem exceção aqui se a jogada continuar fácil.

**Independent Test**: Jogar um desafio em 320×568, em 360×740, em paisagem baixa (altura de cerca de
360 px), com o tema claro e o escuro, e com "reduzir movimento" ligado; conferir que nenhum toque
coloca um número por engano.

**Acceptance Scenarios**:

1. **Given** uma tela de 320 px de largura em retrato, **When** o desafio é exibido, **Then** a
   grade 9×9 aparece inteira, sem rolagem horizontal, e o teclado (1 a 9), "Lápis", "Apagar" e
   "Desfazer" têm alvos de pelo menos 44 px.
2. **Given** casas menores que 44 px, **When** o jogador toca a casa errada, **Then** só muda a
   seleção (que é visível e pode ser corrigida com outro toque); nenhum número é colocado ou apagado
   sem um toque no teclado ou nos botões grandes.
3. **Given** paisagem baixa, **When** o desafio é exibido, **Then** a grade e o teclado aparecem lado
   a lado, sem rolar, e o cronômetro continua visível.
4. **Given** o tema claro ou o escuro (spec [007-tema-claro-escuro](../007-tema-claro-escuro/spec.md)),
   **When** o jogo é exibido, **Then** grade, números dados, números do jogador, anotações, seleção e
   conflitos seguem o tema e continuam distinguíveis entre si, inclusive em escala de cinza.
5. **Given** "reduzir movimento" ligado, **When** um número é colocado, uma linha se completa ou o
   desafio é concluído, **Then** nenhuma animação de movimento roda; o resultado aparece direto.
6. **Given** um leitor de tela, **When** o foco passa por uma casa, **Then** ela é anunciada com
   linha, coluna e conteúdo (ex.: "Linha 3, coluna 5, 7, dado" ou "vazia, anotações 2 e 6").

---

### User Story 6 - Quedas de conexão, entradas e saídas no meio do jogo (Priority: P3)

Celulares bloqueiam a tela e trocam de rede. Quem cai volta para a mesma grade, com números e
anotações, sem perder nada. Quem entra na sala no meio de uma corrida pode participar com o mesmo
desafio.

**Why this priority**: Exigência da constituição (reconexão automática) e da spec 003 (FR-009), mas
é caso de borda em relação às histórias principais.

**Independent Test**: No meio de uma corrida, bloquear a tela de um jogador por 1 min e voltar;
conferir grade, anotações e tempo. Depois, entrar com um terceiro aparelho e conferir que ele recebe
o mesmo desafio.

**Acceptance Scenarios**:

1. **Given** um jogador que perdeu a conexão, **When** volta, **Then** encontra a mesma grade com
   todos os números e anotações e o cronômetro correto (na corrida, o tempo continuou contando).
2. **Given** a conexão caída, **When** o jogador tenta mexer na grade, **Then** aparece
   "Reconectando…" e a grade não aceita jogadas até a conexão voltar.
3. **Given** uma corrida em que um jogador caiu e não voltou, **When** a corrida termina, **Then**
   ele aparece como "não concluiu", na posição dada pelo progresso que tinha.
4. **Given** uma corrida em andamento, **When** alguém entra na sala, **Then** recebe o mesmo
   desafio da corrida, com o cronômetro contando desde o início da corrida, e aparece no ranking.
5. **Given** o modo livre, **When** um jogador volta depois de cair, **Then** continua o desafio
   que estava resolvendo.

### Edge Cases

- **Host encerra o jogo no meio** (003 › Edge Cases): a corrida termina sem classificação, ninguém
  ganha colocação no placar e todos voltam ao lobby com o aviso "O host encerrou o jogo".
- **Host fecha o app ou sai da rede**: a sala deixa de existir, como em todos os jogos; os jogadores
  veem o aviso de sala encerrada da central. O desafio em andamento não é recuperado.
- **Jogador removido pelo host no meio da corrida**: sai do ranking e não entra na classificação.
- **Corrida com um só jogador**: funciona normalmente; ele fica em 1º se concluir.
- **Todos concluem antes do tempo-limite**: a corrida termina na hora, sem esperar o tempo.
- **Dois jogadores concluem quase juntos**: a ordem é dada pelo tempo medido pelo host; tempos
  iguais ao décimo de segundo dividem a mesma colocação.
- **Grade completa sem repetições, mas diferente da solução**: não acontece, porque o desafio tem
  solução única (uma grade completa sem repetições é a solução); mesmo assim, a conclusão é sempre
  conferida pelo host.
- **Toque na casa errada em tela pequena**: só muda a seleção; o teclado é o único caminho para
  colocar números (US5, cenário 2).
- **Casa dada selecionada**: serve para realçar o número; o teclado não altera a casa (US1, cenário
  4).
- **Geração demorada no host**: o host vê "Preparando desafio…"; se passar de 10 s, aparece "Tentar
  de novo" e nenhum jogador recebe grade incompleta.
- **Paisagem baixa com teclado virtual do sistema**: o Sudoku não abre o teclado do sistema (usa só
  o teclado numérico próprio), então a grade não é empurrada para fora da tela.
- **Rotação do aparelho no meio do desafio**: a grade, a seleção e o lápis continuam iguais.
- **Tema trocado no meio do desafio**: a grade muda de cores na hora, sem perder seleção nem
  progresso.
- **"Reduzir movimento" ligado**: contagem regressiva vira só números trocando, sem animação;
  comemoração mostra o mascote parado.
- **Navegador sem vibração**: nada vibra e nada quebra.
- **Aparelho do host também jogando** ("Jogar também"): o host joga com o mesmo desafio e aparece
  no ranking como os demais; o painel e a grade seguem as garantias de layout da feature 005.
- **Opções do jogo sem armazenamento local**: valem os padrões (destaque de conflitos e limpeza
  automática ligados), sem erro.
- **Host troca de modo no meio da corrida**: não é possível; ele encerra a corrida antes (com
  classificação) e depois troca para o livre, como no Resta Um.
- **Todos os participantes saem da sala no meio da corrida**: a corrida é cancelada sem
  classificação nem placar.
- **Desistir no Sudoku**: não há "encerrar como está"; na corrida, quem não termina fica "não
  concluiu" no fim; no livre, o jogador pede um novo desafio (a grade abandonada não conta como
  resolvida).

## Requirements *(mandatory)*

### Functional Requirements

#### Regras e desafios

- **FR-001**: O jogo MUST apresentar uma grade 9×9 dividida em 9 blocos 3×3, com números dados que
  não podem ser alterados, e considerar resolvida a grade completa em que cada número de 1 a 9
  aparece exatamente uma vez em cada linha, coluna e bloco (003 › FR-018).
- **FR-002**: A central MUST gerar os desafios ela mesma, sem lista fixa copiada de terceiros, e todo
  desafio MUST ter exatamente uma solução.
- **FR-003**: Os desafios MUST vir em três níveis, fácil, médio e difícil, classificados pelas
  técnicas de raciocínio necessárias para resolvê-los: o fácil se resolve só achando a casa onde um
  número é a única opção; o médio exige pelo menos uma técnica intermediária (ex.: pares ou
  candidatos alinhados num bloco); o difícil exige pelo menos uma técnica avançada. Nenhum nível
  MUST exigir tentativa e erro.
- **FR-004**: Um novo desafio, em qualquer nível, MUST ficar pronto em menos de 3 s no aparelho host
  de referência (003 › SC-010).
- **FR-005**: O host MUST ser a única fonte do estado de cada grade e MUST conferir a conclusão; a
  solução MUST NOT ser enviada a nenhum aparelho de jogador, espectador ou à tela do host antes do
  fim do desafio daquele jogador (na corrida, antes do fim da corrida).

#### Jogar

- **FR-006**: O jogador MUST colocar números em duas etapas: tocar uma casa (só seleciona) e tocar um
  número no teclado numérico próprio do jogo; tocar uma casa MUST NOT alterar o conteúdo dela.
- **FR-007**: Ao selecionar uma casa, o jogo MUST destacar a linha, a coluna e o bloco dela e realçar
  as outras casas com o mesmo número.
- **FR-008**: O jogo MUST oferecer "Apagar" e "Desfazer" (sem limite de passos dentro do desafio,
  incluindo anotações).
- **FR-009**: O jogo MUST oferecer anotações a lápis: até 9 números pequenos por casa, em posições
  fixas, alternadas pelo botão "Lápis", cujo estado é visível por mais de uma pista.
- **FR-010**: A limpeza automática de anotações (ligada por padrão) MUST retirar o número colocado
  das anotações das casas da mesma linha, coluna e bloco; o jogador MUST poder desligá-la.
- **FR-011**: O destaque de conflitos (ligado por padrão) MUST marcar só números repetidos na mesma
  linha, coluna ou bloco, MUST NOT comparar com a solução (003 › FR-018), e o jogador MUST poder
  desligá-lo. A marcação MUST usar uma pista além da cor.
- **FR-012**: O teclado MUST indicar os números que já aparecem 9 vezes na grade, sem desativá-los.
- **FR-013**: Com a grade completa e com repetições, o jogo MUST avisar que há números repetidos, sem
  indicar quais quando o destaque de conflitos estiver desligado, e o cronômetro MUST continuar.
- **FR-014**: Cada desafio MUST ter um cronômetro visível durante o jogo, que para na conclusão; o
  tempo oficial é o medido pelo host.
- **FR-015**: Ao concluir, o jogador MUST ver o tempo final (e a colocação, na corrida), o mascote
  "comemorando" e, se o aparelho suportar, uma vibração curta.
- **FR-016**: As opções do jogador (destaque de conflitos, limpeza automática) MUST ficar guardadas
  só neste aparelho e valer para os próximos desafios.
- **FR-017**: O jogo MUST ter a tela "Como jogar" com as regras resumidas, o uso do lápis e as
  diferenças entre corrida e livre (003 › FR-010).

#### Sala: corrida e livre

- **FR-018**: Ao iniciar o Sudoku, o host MUST escolher o modo (corrida ou livre) e o nível; na
  corrida, também o tempo-limite (sem limite, 10, 15, 20 ou 30 min). Padrões: corrida, fácil, sem
  limite.
- **FR-019**: Na corrida, todos os jogadores MUST receber exatamente o mesmo desafio e começar juntos
  após uma contagem regressiva de 3 s; o host MUST poder encerrar a corrida a qualquer momento.
- **FR-020**: Na corrida, a tela do host MUST mostrar um ranking ao vivo com nome, progresso (casas
  preenchidas sobre casas a preencher), tempo e, para quem concluiu, a colocação e o tempo final;
  cada mudança MUST aparecer em menos de 1 s (003 › SC-009).
- **FR-021**: A corrida MUST terminar quando todos concluírem, quando o tempo-limite acabar ou quando
  o host encerrar. A classificação final MUST pôr quem concluiu em ordem de conclusão e, abaixo, quem
  não concluiu, ordenado pela quantidade de casas certas (desempate: menos casas erradas, depois
  ordem alfabética), marcado "não concluiu" (003 › FR-010b).
- **FR-022**: Ao fim da corrida, cada jogador MUST ver a classificação e a própria grade com a
  solução revelada e as casas erradas marcadas.
- **FR-023**: O placar da sessão MUST registrar as colocações de cada jogador nas corridas de Sudoku
  (003 › FR-008).
- **FR-024**: No modo livre, cada jogador MUST receber o próprio desafio, poder escolher o nível e
  pedir um novo desafio quando quiser (com confirmação se estiver no meio de um), e pausar o
  cronômetro com a grade oculta. A tela do host MUST mostrar, por jogador, nível, progresso, tempo
  atual e quantidade de desafios resolvidos.
- **FR-025**: Entre desafios, o host MUST poder iniciar nova corrida ou trocar de modo, nível e
  tempo-limite.

#### Conexão e ciclo de vida

- **FR-026**: Quem perde a conexão MUST reencontrar a mesma grade, com números, anotações e tempo, ao
  voltar; enquanto desconectado, a grade MUST NOT aceitar jogadas e MUST mostrar "Reconectando…".
- **FR-027**: Na corrida, o tempo de quem caiu MUST continuar contando; se não voltar até o fim, ele
  MUST aparecer como "não concluiu" (003 › FR-009).
- **FR-028**: Quem entra na sala durante uma corrida MUST receber o mesmo desafio, com o tempo
  contado desde o início da corrida.
- **FR-029**: Se o host encerrar o jogo no meio, todos MUST voltar ao lobby sem classificação nem
  registro no placar.

#### Tela, tema e movimento

- **FR-030**: A grade MUST aparecer inteira e sem rolagem horizontal a partir de 320 px de largura,
  em retrato e em paisagem baixa (grade e teclado lado a lado); o teclado e os botões do jogo MUST
  ter alvos de pelo menos 44 px. Casas menores que 44 px são a exceção prevista na 003 e só valem
  com a seleção em duas etapas do FR-006.
- **FR-031**: Todas as cores do jogo MUST vir do tema do app (claro ou escuro, spec 007), sem cores
  fixas; números dados, números do jogador, anotações, seleção, realce e conflitos MUST continuar
  distinguíveis entre si nos dois temas e em escala de cinza.
- **FR-032**: As animações do jogo (número colocado, linha, coluna ou bloco completos, contagem
  regressiva, conclusão) MUST seguir as regras da spec [008-animacoes](../008-animacoes/spec.md)
  quando existirem e, em qualquer caso, MUST NOT rodar com "reduzir movimento" ligado.
- **FR-033**: Cada casa MUST ser anunciada por leitores de tela com linha, coluna, conteúdo e se o
  número é dado.
- **FR-034**: O jogo MUST entrar no catálogo como plugin, com faixa de jogadores escrita (ex.: "Cada
  um no seu celular, em corrida ou no seu ritmo"), descrição curta de uma frase com até 90
  caracteres (ex.: "Complete a grade 9×9 sem repetir números, em corrida com a turma.") e uma cor de
  bloco da paleta que respeite a regra de vizinhos da feature 006.

### Key Entities

- **Desafio de Sudoku**: grade inicial (números dados), nível, solução (só no host) e identificador;
  na corrida, um único desafio para a sala inteira; no livre, um por jogador.
- **Grade do jogador**: números colocados, anotações por casa, histórico para desfazer, início e fim
  do tempo, estado (resolvendo, pausado, concluído, não concluiu); guardada no host para sobreviver a
  quedas de conexão.
- **Corrida**: modo, nível, tempo-limite, instante de início, desafio comum, participantes e
  classificação (ordem de conclusão, depois progresso).
- **Progresso**: casas preenchidas sobre casas a preencher (exibido ao vivo) e casas certas (usado
  só na classificação final de quem não concluiu).
- **Opções do jogador**: destaque de conflitos e limpeza automática das anotações; preferência local
  do aparelho.
- **Placar da sessão** (já existe, 003): ganha as colocações nas corridas de Sudoku.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Em séries automáticas de pelo menos 100 desafios por nível, 100% têm solução única e
  100% se encaixam na classificação do nível (FR-003), sem exigir tentativa e erro.
- **SC-002**: 100% dos desafios gerados ficam prontos em menos de 3 s no aparelho host de
  referência, em qualquer nível.
- **SC-003**: Numa corrida com 8 jogadores, todos recebem a mesma grade e o progresso de cada um
  aparece no ranking do host em menos de 1 s após cada jogada.
- **SC-004**: Nenhum aparelho de jogador ou espectador e nenhuma tela do host recebe a solução antes
  do fim do desafio (verificado por testes automatizados).
- **SC-005**: 100% das jogadas dos casos de teste das regras são tratadas corretamente: números dados
  intocáveis, conflitos marcados só para repetições, conclusão aceita só com a grade certa e
  recusada com repetições.
- **SC-006**: Em 320×568, 360×740 e em paisagem baixa, a grade aparece inteira sem rolagem
  horizontal e todos os controles fora da grade medem pelo menos 44 px.
- **SC-007**: Em testes de uso em 320 px, nenhum toque fora do teclado coloca ou apaga um número.
- **SC-008**: Uma pessoa que já conhece Sudoku começa a preencher a grade em menos de 30 s depois de
  receber o desafio, sem ler instruções.
- **SC-009**: Um jogador que cai e volta em até 5 min reencontra 100% dos números e anotações.
- **SC-010**: Em cada tema disponível (o escuro atual e, quando a spec 007 existir, também o claro),
  o texto dos números dados e do jogador tem contraste de pelo menos 4,5:1 contra o fundo da casa,
  incluindo casas destacadas, selecionadas, com o mesmo número e em conflito.
- **SC-011**: Em 2 aparelhos reais, o dono joga uma corrida completa (com tempo-limite, um jogador
  concluindo e outro não) e uma partida no modo livre, e aprova a jogabilidade em tela pequena, o
  lápis, o destaque de conflitos e o ranking do host.

## Assumptions

- **Dependências**: usa a base da spec 003 (sala, reconexão de 5 min, placar da sessão, tela "Como
  jogar"); a base de quebra-cabeças (modos corrida e livre, ranking ao vivo do host) é compartilhada
  com a spec [015-resta-um](../015-resta-um/spec.md) e quem for implementada primeiro a cria; segue
  o contrato de plugin com os metadados da feature 006 e as poses do mascote.
- **Tema e animações**: se a spec 007 (tema claro e escuro) ou a 008 (animações) chegarem antes,
  o Sudoku usa os tokens de tema e as regras de animação delas; se não, usa os tokens de cor atuais
  do app e animações curtas só com "reduzir movimento" desligado, sem bloquear a entrega.
- **Seleção em duas etapas**: é a forma escolhida para cumprir o caso de borda da 003 (casas
  menores que 44 px a 320 px: cerca de 34 px). A ampliação da região tocada fica como alternativa
  para o plano, se a seleção se mostrar difícil nos testes em aparelho.
- **Progresso exibido**: o ranking ao vivo mostra casas **preenchidas**, não casas **certas**, para
  que ninguém use a tela do host para saber se acertou; as casas certas só definem a ordem de quem
  não concluiu, no fim.
- **Níveis**: a quantidade aproximada de números dados (por exemplo, 36 ou mais no fácil e 30 ou
  menos no difícil) é decidida no plano; o que define o nível é a técnica exigida (FR-003).
- **Tempo-limite**: as opções 10, 15, 20 e 30 min cobrem do fácil ao difícil numa festa; "sem limite"
  é o padrão porque o host pode encerrar quando quiser.
- **Contagem regressiva de 3 s** na corrida, para ninguém começar antes; no modo livre não há
  contagem.
- **Entrada atrasada na corrida**: o tempo conta desde o início da corrida, o que é justo com quem
  começou na hora e simples de explicar.
- **Pausa só no modo livre**: na corrida o tempo é de todos e corre junto; uma pausa individual
  bagunçaria o ranking ao vivo.
- **Opções do jogador** ficam no armazenamento local do aparelho, como o nome salvo; não vão para a
  rede.
- **Persistência**: desafios, tempos e colocações valem enquanto a sala existir, sem histórico
  permanente nem recordes, como o resto da central (003 › Assumptions).
- **Versão**: a versão do app (MINOR) e o código de versão são definidos no plano, seguindo a
  sequência a partir da 3.2.2.

## Fora de escopo

- Outros tamanhos (4×4, 6×6, 16×16) e variantes (diagonal, "assassino", com regiões irregulares).
- Conferir números contra a solução durante o jogo, dicas que revelam números ou "resolver
  automaticamente" (003 › FR-018 limita o destaque a repetições).
- Adversário computador e partidas de duas pessoas no Sudoku (003 › Clarifications).
- Resolver a mesma grade em grupo (cooperativo) ou ver a grade de outro jogador durante a corrida.
- Desafio do dia, recordes pessoais, histórico entre sessões e compartilhamento de resultados.
- Desafios copiados de livros, sites ou aplicativos de terceiros.
- Digitar números pelo teclado do sistema ou por voz.
