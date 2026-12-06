# Feature Specification: Quiz

**Feature Branch**: `012-quiz`

**Created**: 2026-12-06

**Status**: Draft

**Input**: User description: "P9 relembrar os jogos ditos na implementação e adicionar jogo quiz aos
jogos, iniciar um speckit de cada e esperar implementação." Jogo novo pedido pelo dono do produto,
fora do catálogo da spec 003 (que lista onze jogos clássicos).

## Visão geral

O Quiz é um jogo de perguntas e respostas para a sala toda, como o Bingo: qualquer número de
pessoas joga ao mesmo tempo. A cada pergunta, cada jogador vê o enunciado e as alternativas **no
próprio celular** e toca na que acha certa; a tela do host mostra o tempo, quem já respondeu e o
placar, e funciona sem TV. Acertar dá pontos, e acertar rápido dá mais. Depois de cada pergunta
aparece o placar e, no fim da rodada, o pódio com o mascote comemorando.

As perguntas vêm de um **banco próprio do projeto** (em português do Brasil, conteúdo neutro, por
categoria) e o host também pode **escrever as perguntas da festa**.

## Decisões do dono do produto

- **Onde se responde**: cada jogador vê a pergunta e as alternativas no próprio celular; a tela do
  host mostra o tempo, quem respondeu e o placar (funciona sem TV).
- **Pontuação**: acerto + bônus de rapidez; placar depois de cada pergunta e pódio no fim.
- **Origem das perguntas**: banco escrito pelo projeto (pt-BR, conteúdo neutro, por categorias como
  conhecimentos gerais, Brasil, ciências, geografia, esportes e entretenimento, sem propriedade
  intelectual de terceiros) **e** perguntas escritas pelo host para a festa.
- **Formato**: jogo da sala toda (como o Bingo), qualquer número de jogadores; poses do mascote no
  pódio.

## Decisões herdadas da spec 003 (catálogo de jogos clássicos)

O Quiz não está no catálogo da spec 003, mas segue as decisões dela que valem para qualquer jogo:

- **Ciclo próprio** (Clarifications 2026-12-05, Q4): cada jogo novo ganha seu próprio ciclo de
  plano e tarefas, reaproveitando a base existente.
- **Sem modos de partida de dois jogadores nem computador** (Clarifications, Q1 e Q3; FR-014 da
  Forca): os três modos de formar partidas e o adversário computador valem para jogos de duas
  pessoas. O Quiz, como a Forca, é jogado pela sala toda numa única rodada.
- **Host autoritativo** (FR-003, FR-006): o host valida cada resposta, conta o tempo, sorteia as
  perguntas e a ordem das alternativas.
- **Informação oculta** (FR-005, SC-005): nenhum aparelho recebe a resposta certa antes da revelação.
- **Quem escreveu não pontua** (FR-014, "quem escolheu a palavra não pode adivinhar"): o host que
  joga não pontua nas perguntas que ele mesmo escreveu.
- **Empate compartilhado** (FR-014, modo livre: "empate: vitória compartilhada").
- **Placar da sessão** (FR-008) e **persistência só enquanto a sala existir** (Assumptions).
- **Reconexão em até 5 min** (FR-009) e **"Como jogar"** (FR-010).
- **Host encerra no meio**: todos voltam ao lobby sem vencedor (Edge Cases).
- **Banco próprio, sem palavrões, por categoria** (Assumptions, banco de palavras da Forca).
- **Celular de 320 px**: tudo inteiro e sem rolagem horizontal; controles com pelo menos 44 px
  (Edge Cases; constituição, princípio II).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Responder perguntas no próprio celular, com o host conduzindo (Priority: P1)

O host cria uma sala de Quiz, escolhe as opções (ou aceita as sugeridas) e inicia a rodada. Cada
pergunta começa com um aviso curto ("Pergunta 3 de 10 · Ciências"); em seguida, o enunciado e as
alternativas aparecem ao mesmo tempo em todos os celulares e o tempo começa a correr. Cada jogador
toca numa alternativa e ela fica travada. A tela do host mostra a contagem regressiva, a pergunta e
quem já respondeu (sem dizer o quê). Quando o tempo acaba ou todos respondem, a resposta certa é
revelada: no celular, cada um vê se acertou; no host, quantas pessoas escolheram cada alternativa.

**Why this priority**: é o jogo em si; sem esse fluxo não há Quiz.

**Independent Test**: com host e dois jogadores, iniciar uma rodada de 3 perguntas do banco,
responder (uma certa, uma errada, uma sem responder) e conferir enunciado, tempo, "quem respondeu",
revelação e fim da rodada.

**Acceptance Scenarios**:

1. **Given** uma sala de Quiz com jogadores, **When** o host inicia a rodada, **Then** todos veem o
   aviso da pergunta e, depois dele, o enunciado e as alternativas aparecem juntos em todos os
   celulares e o tempo começa.
2. **Given** uma pergunta aberta, **When** um jogador toca numa alternativa, **Then** ela fica
   marcada como escolhida, não pode ser trocada e o celular mostra "Resposta enviada".
3. **Given** uma pergunta aberta, **When** um jogador responde, **Then** o nome dele aparece como
   "respondeu" na tela do host, sem mostrar a alternativa escolhida, e o contador "N de M
   responderam" sobe.
4. **Given** todos os jogadores conectados já responderam, **When** a última resposta chega,
   **Then** a pergunta fecha antes do fim do tempo.
5. **Given** o tempo esgotado no relógio do host (passada a tolerância de rede de 0,5 s), **When** um
   jogador tenta responder, **Then** a resposta é recusada com o aviso "O tempo acabou" e conta como
   sem resposta.
6. **Given** a pergunta fechada, **When** a resposta é revelada, **Then** cada celular mostra a
   alternativa certa e se o jogador acertou, errou ou não respondeu; o host mostra quantas pessoas
   escolheram cada alternativa.
7. **Given** a última pergunta revelada, **When** a rodada termina, **Then** todos veem o resultado
   final (US2) e o host pode iniciar uma nova rodada ou trocar de jogo.

---

### User Story 2 - Pontos por acerto e rapidez, placar a cada pergunta e pódio (Priority: P1)

Acertar vale pontos, e quem acerta mais rápido ganha mais. Depois de cada revelação aparece o
placar: na tela do host, a classificação com os pontos e quem subiu; no celular, os pontos ganhos na
pergunta, o total e a posição do jogador. No fim da rodada, o pódio mostra os três primeiros com o
mascote comemorando, e cada jogador vê a própria colocação.

**Why this priority**: é a decisão do dono que torna o Quiz uma competição de festa; sem placar e
pódio, as perguntas não têm desfecho.

**Independent Test**: com tempos de resposta controlados, conferir os pontos de cada pergunta, a
ordem do placar, um empate e o pódio no fim de uma rodada de 3 perguntas.

**Acceptance Scenarios**:

1. **Given** um acerto, **When** os pontos são calculados, **Then** o jogador ganha entre 500 e 1000
   pontos: 1000 se respondeu no instante em que a pergunta abriu, caindo de forma proporcional até
   500 no último instante do tempo.
2. **Given** um erro ou nenhuma resposta, **Then** o jogador ganha 0 ponto na pergunta (nunca perde
   pontos).
3. **Given** a revelação de uma pergunta, **When** o placar aparece, **Then** o host mostra a
   classificação (pelo menos os 5 primeiros, com rolagem para os demais) e cada celular mostra
   "+pontos", total e posição ("Você está em 4º de 12").
4. **Given** dois jogadores com o mesmo total, **Then** eles dividem a mesma posição no placar e no
   pódio (ex.: dois em 1º lugar, o próximo em 3º).
5. **Given** o fim da rodada, **When** o pódio aparece, **Then** a tela do host mostra os três
   primeiros lugares (com empates) e o mascote "comemorando" junto ao 1º lugar; quem ficou em 1º vê
   o mascote "comemorando" no celular, e os demais veem a própria colocação.
6. **Given** o fim da rodada, **Then** o placar da sessão registra, por jogador, as vitórias (1º
   lugar, inclusive dividido) e os pódios, e mantém isso entre rodadas enquanto a sala existir.

---

### User Story 3 - Banco de perguntas próprio, por categoria, sem repetir na sessão (Priority: P2)

O host escolhe as categorias (por padrão, todas), a quantidade de perguntas e o tempo por pergunta.
As perguntas vêm de um banco escrito pelo projeto, revisado para ter uma única resposta certa e
conteúdo neutro. Durante a sessão, nenhuma pergunta do banco se repete.

**Why this priority**: o banco é o que permite jogar sem preparo; a US1 pode ser testada com um
banco pequeno, mas a experiência real depende de volume e variedade.

**Independent Test**: jogar três rodadas seguidas de 10 perguntas com todas as categorias e conferir
que as 30 perguntas são diferentes; jogar uma rodada só com "Ciências" e conferir que todas são
dessa categoria.

**Acceptance Scenarios**:

1. **Given** a tela de opções do Quiz, **Then** o host escolhe uma ou mais categorias (padrão:
   todas), a quantidade de perguntas (5, 10, 15 ou 20; padrão 10) e o tempo por pergunta (10, 20 ou
   30 s; padrão 20 s).
2. **Given** perguntas do banco, **Then** cada uma tem exatamente 4 alternativas e uma única certa,
   e a ordem das alternativas é sorteada pelo host a cada vez que a pergunta é usada (a mesma ordem
   para todos os jogadores).
3. **Given** uma sessão em que perguntas já foram usadas, **When** uma nova rodada começa, **Then**
   nenhuma pergunta já usada nesta sala é sorteada de novo.
4. **Given** categorias escolhidas sem perguntas inéditas suficientes para a rodada, **When** o host
   inicia, **Then** ele é avisado ("Restam 4 perguntas inéditas nessas categorias") e escolhe entre
   jogar só com as inéditas, incluir outras categorias ou liberar as já usadas.
5. **Given** a rodada em andamento, **Then** cada pergunta mostra a categoria dela no aviso e no
   enunciado.

---

### User Story 4 - Perguntas da festa, escritas pelo host (Priority: P2)

Antes de uma rodada, o host abre "Perguntas da festa" e escreve as próprias perguntas (ex.: sobre
os aniversariantes ou a turma). Ao iniciar, escolhe a origem: só o banco, só as da festa, ou as duas
misturadas. As perguntas da festa só saem do aparelho do host quando são feitas.

**Why this priority**: é uma decisão do dono e o que torna cada festa única, mas o jogo já funciona
sem elas.

**Independent Test**: escrever 3 perguntas (uma com 2 alternativas e duas com 4), jogar uma rodada
"só as da festa" e conferir que aparecem como escritas, que a certa é revelada corretamente e que o
host, jogando também, não pontua nelas.

**Acceptance Scenarios**:

1. **Given** o editor "Perguntas da festa", **When** o host escreve uma pergunta, **Then** informa o
   enunciado (até 140 caracteres), de 2 a 4 alternativas (até 60 caracteres cada) e marca qual é a
   certa.
2. **Given** uma pergunta com enunciado vazio, menos de 2 alternativas, alternativas repetidas
   (ignorando maiúsculas, acentos e espaços nas pontas) ou sem a certa marcada, **When** o host tenta
   salvar, **Then** ela é recusada com uma mensagem que diz o que falta.
3. **Given** perguntas da festa salvas, **Then** o host pode listar, editar, apagar e reordenar, e
   cada uma mostra se já foi usada nesta sessão.
4. **Given** a origem "misturar", **When** a rodada começa, **Then** as perguntas da festa entram
   primeiro na seleção (até a quantidade escolhida) e o restante vem do banco, em ordem sorteada.
5. **Given** a origem "só as da festa" e menos perguntas da festa **inéditas na sessão** que a
   quantidade escolhida, **When** o host inicia, **Then** ele é avisado antes de começar e escolhe
   entre jogar só com as inéditas ou liberar as já usadas (como no banco, US3 cenário 4); sem
   escolha, nenhuma pergunta da festa se repete.
6. **Given** uma pergunta da festa em jogo, **Then** ela aparece com a etiqueta "Da festa" no lugar
   da categoria, e o texto aparece exatamente como foi escrito (sem formatação nem links).
7. **Given** o host usando "Jogar também", **When** uma pergunta da festa é feita, **Then** o celular
   dele mostra "Você escreveu esta pergunta" no lugar das alternativas e ele não pontua nela; as
   demais perguntas valem normalmente.

---

### User Story 5 - Host sem TV, "Jogar também" e quem chega ou cai no meio (Priority: P3)

A tela do host serve de painel numa mesa, sem TV: tempo grande, pergunta, quem respondeu e placar.
O host pode pausar, pular uma pergunta com problema ou encerrar. Ele também pode jogar pelo "Jogar
também". Quem chega no meio entra na próxima pergunta; quem cai volta sem perder os pontos.

**Why this priority**: são situações comuns numa festa, mas dependem do fluxo das US1 e US2.

**Independent Test**: durante uma rodada, pausar e retomar, pular uma pergunta, fazer um terceiro
aparelho entrar na sala no meio e derrubar a conexão de um jogador por 1 min; conferir pontos e
placar.

**Acceptance Scenarios**:

1. **Given** uma pergunta aberta, **When** o host toca em "Pausar", **Then** o tempo para em todos os
   aparelhos, as alternativas ficam bloqueadas com o aviso "Pausado pelo host" e, ao retomar, o tempo
   continua de onde parou (o bônus de rapidez desconta só o tempo corrido).
2. **Given** uma pergunta aberta ou revelada, **When** o host toca em "Pular pergunta" e confirma,
   **Then** ela é anulada para todos (ninguém ganha nem perde pontos com ela) e a próxima começa.
3. **Given** a revelação de uma pergunta, **When** o "avanço automático" está ligado (padrão),
   **Then** a próxima pergunta começa sozinha depois do placar (cerca de 8 s); **When** está
   desligado, **Then** o host toca em "Próxima pergunta".
4. **Given** uma rodada em andamento, **When** um jogador entra na sala, **Then** ele vê "Você entra
   na próxima pergunta", aparece no placar com 0 ponto e passa a responder a partir da pergunta
   seguinte.
5. **Given** um jogador que perdeu a conexão, **When** volta em até 5 min, **Then** continua na
   rodada com os pontos que tinha; as perguntas perdidas contam como sem resposta.
6. **Given** o host com "Jogar também", **Then** ele responde como qualquer jogador, e o painel do
   host não mostra a resposta certa antes da revelação.

### Edge Cases

- **Um jogador só**: o Quiz funciona com 1 jogador (treino); placar e pódio mostram só ele.
- **Sala sem jogadores**: o host é avisado de que precisa de pelo menos 1 jogador (ou de ligar
  "Jogar também") antes de iniciar.
- **Respostas quase simultâneas**: cada jogador tem uma única resposta por pergunta; a primeira que
  chega ao host vale e as seguintes do mesmo jogador são recusadas sem mudar nada.
- **Resposta que chega no limite do tempo**: vale o relógio do host, com uma **tolerância de rede de
  0,5 s**: a resposta que chega até 0,5 s depois do fim do tempo (o jogador tocou com o tempo ainda
  correndo na própria tela) é aceita e vale o mínimo de um acerto (500); a que chega depois disso é
  recusada ("O tempo acabou") e conta como sem resposta. A revelação espera essa tolerância.
- **Justiça da rapidez com atraso de rede**: o bônus é calculado pelo instante de chegada ao host
  (o celular nunca informa o próprio tempo, pois o host é a única fonte da verdade). Na rede local o
  atraso típico é de décimos de segundo, o que vale poucos pontos (com 20 s, 0,1 s = 2,5 pontos); o
  host que joga no próprio aparelho tem atraso quase nulo, e essa pequena vantagem é aceita.
- **Todos os aptos desconectados ao mesmo tempo** (ex.: queda do Wi‑Fi): a pergunta **não** fecha
  antes da hora; o tempo corre normalmente e o host pode pausar. Só fecha logo após abrir quando não
  há nenhum apto (ex.: só o host jogando numa pergunta da festa).
- **Todos os jogadores saem no meio da rodada**: a rodada termina sem pódio e sem registro no placar
  da sessão, e o host volta às opções do Quiz com o aviso "Todos saíram; a rodada foi encerrada".
- **Só as da festa com só o host jogando**: o host é avisado de que ninguém pode responder às
  perguntas que ele escreveu e a rodada não começa.
- **Ninguém pontuou na rodada**: o pódio mostra "Ninguém pontuou nesta rodada", ninguém vê o mascote
  "comemorando" e o placar da sessão não ganha vitórias nem pódios (evita "todos em 1º" com zero).
- **Jogador desconectado durante uma pergunta**: não bloqueia o fechamento antecipado (US1, cenário
  4), que considera só os conectados; aparece como "desconectado" na tela do host.
- **Jogador que sai ou é removido**: sai do placar e do pódio; os pontos dele não contam.
- **Jogador que não volta em 5 min**: é removido da sala como em qualquer jogo (FR-009 da spec 003)
  e sai do placar.
- **Host encerra o jogo no meio**: a rodada termina sem pódio e sem registro no placar da sessão;
  todos voltam ao lobby.
- **Host perde a conexão ou fecha o app**: a sala fecha, como em qualquer jogo; as perguntas da festa
  continuam salvas no aparelho do host.
- **Banco esgotado nas categorias escolhidas**: aviso ao host com as opções da US3 (cenário 4);
  nunca repete sem o host liberar.
- **Pergunta da festa editada ou apagada durante a rodada**: não afeta a rodada em andamento (a
  rodada usa a versão do momento em que começou).
- **Texto longo**: enunciado até 140 caracteres e alternativas até 60, sempre inteiros (sem
  reticências), quebrando em mais linhas e reduzindo o tamanho da letra até um mínimo legível.
- **Celular de 320 px em retrato**: enunciado, tempo e as alternativas empilhadas aparecem sem
  rolagem horizontal, cada alternativa com pelo menos 44 px de altura.
- **Paisagem baixa** (celular deitado): enunciado em cima, alternativas em grade 2×2 e tempo visível,
  sem rolar.
- **Reduzir movimento ligado**: barra de tempo, revelação e pódio aparecem sem animação de movimento
  (troca direta ou só mudança de cor/opacidade), com a contagem numérica sempre visível.
- **Tema claro e escuro** (spec 007, se já entregue): alternativas, acerto, erro e tempo seguem o
  tema escolhido com contraste de texto de pelo menos 4,5:1 nos dois; o certo e o errado nunca são
  indicados só por cor (há ícone e texto: "Certa", "Sua resposta").
- **Alternativas identificáveis sem cor**: cada uma tem letra (A, B, C, D) além da cor, para quem não
  distingue cores e para o host dizer "a resposta era a C".
- **Muitos jogadores**: com mais nomes do que cabem na tela do host, "quem respondeu" mostra o
  contador e os nomes em lista rolável; o placar mostra os primeiros e a posição de cada um.
- **Nomes repetidos**: seguem a regra de nomes da sala (sufixo para diferenciar), sem tratamento
  especial no Quiz.

## Requirements *(mandatory)*

### Functional Requirements

**Catálogo e opções**

- **FR-001**: O Quiz MUST aparecer no catálogo da central como jogo da sala toda, com nome "Quiz",
  arte própria, faixa de jogadores "Para quantos quiserem", descrição curta de uma frase completa
  (até 90 caracteres) e uma cor de bloco da paleta, conforme o contrato de metadados da spec 006.
- **FR-002**: Ao iniciar, o host MUST poder escolher: categorias (uma ou mais; padrão todas),
  quantidade de perguntas (5, 10, 15 ou 20; padrão 10), tempo por pergunta (10, 20 ou 30 s; padrão
  20 s), origem (banco, perguntas da festa ou misturar; padrão banco, ou misturar quando houver
  perguntas da festa) e avanço automático (padrão ligado). Os seletores e confirmações usam a
  identidade visual do app.
- **FR-003**: O Quiz MUST aceitar de 1 jogador até o limite de jogadores da sala, sem modos de formar
  partidas e sem adversário computador.
- **FR-004**: O Quiz MUST ter uma tela "Como jogar" com as regras resumidas, incluindo a pontuação.

**Fluxo da pergunta**

- **FR-005**: Cada pergunta MUST começar com um aviso de 3 s (número da pergunta, total e categoria
  ou "Da festa"); depois dele, o enunciado e as alternativas MUST ser liberados para todos ao mesmo
  tempo, e o tempo começa a contar no host.
- **FR-006**: Cada jogador MUST poder enviar uma única resposta por pergunta, com um toque; a
  resposta não pode ser trocada.
- **FR-007**: O host MUST ser a única fonte do tempo e das respostas: registra o instante de chegada
  de cada resposta e recusa respostas fora do tempo, repetidas, de quem entrou depois de a pergunta
  abrir, durante a pausa ou de quem escreveu a pergunta da festa, com mensagem em português. Respostas
  que chegam até 0,5 s depois do fim do tempo (tolerância de rede) MUST ser aceitas e valer como
  respondidas no último instante.
- **FR-008**: A pergunta MUST fechar quando o tempo (mais a tolerância de rede) acabar ou quando
  todos os jogadores conectados e aptos a responder tiverem respondido, o que vier primeiro; se
  nenhum apto estiver conectado, MUST esperar o tempo (não fecha antes); se não houver nenhum apto,
  fecha logo após abrir.
- **FR-009**: Enquanto a pergunta estiver aberta, a tela do host MUST mostrar a contagem regressiva,
  o enunciado, as alternativas (sem marcar a certa) e quem já respondeu com o contador "N de M
  responderam", sem revelar o que cada um escolheu.
- **FR-010**: Nenhum aparelho de jogador, espectador ou tela do host MUST receber a alternativa certa
  antes da revelação; perguntas da festa MUST NOT ser enviadas a nenhum jogador antes de serem
  feitas.
- **FR-011**: Na revelação, cada celular MUST mostrar a alternativa certa, a resposta do jogador e o
  resultado (acertou, errou ou sem resposta); a tela do host MUST mostrar a alternativa certa e
  quantas pessoas escolheram cada uma.
- **FR-012**: As alternativas MUST ser identificadas por letra (A, B, C, D) e por cor do tema; certo
  e errado MUST ser indicados também por ícone e texto, nunca só por cor.

**Pontuação, placar e pódio**

- **FR-013**: Um acerto MUST valer `500 + 500 × (tempo restante ÷ tempo total)` pontos, arredondado
  para inteiro (de 500 a 1000), com o tempo medido na chegada da resposta ao host e o tempo restante
  nunca abaixo de 0 (resposta na tolerância vale 500); erro ou falta de resposta vale 0. Pontos nunca
  são negativos. O tempo em pausa não conta.
- **FR-014**: Depois de cada revelação, MUST aparecer o placar da rodada: no host, a classificação
  com total de cada jogador; no celular, os pontos da pergunta, o total e a posição.
- **FR-015**: Jogadores com o mesmo total MUST dividir a posição (classificação com empates: 1º, 1º,
  3º); o pódio mostra todos os que estão nas três primeiras posições **com mais de 0 ponto**; se
  ninguém pontuou, o pódio mostra "Ninguém pontuou nesta rodada".
- **FR-016**: No fim da rodada, o host MUST mostrar o pódio com o mascote na pose "comemorando" junto
  ao 1º lugar; o celular de quem ficou em 1º (com mais de 0 ponto) MUST mostrar o mascote
  "comemorando", e os demais, a própria colocação com o mascote na pose padrão.
- **FR-017**: O placar da sessão MUST acumular, por jogador, rodadas vencidas (1º lugar, inclusive
  dividido) e pódios, só para quem fez mais de 0 ponto, enquanto a sala existir; rodadas encerradas
  pelo host no meio (ou porque todos saíram) não contam.

**Banco de perguntas**

- **FR-018**: O projeto MUST fornecer um banco próprio de perguntas em português do Brasil com pelo
  menos seis categorias (Conhecimentos gerais, Brasil, Ciências, Geografia, Esportes e
  Entretenimento), pelo menos 50 perguntas por categoria e níveis fácil, médio e difícil
  distribuídos em cada categoria.
- **FR-019**: Cada pergunta do banco MUST ter enunciado de até 140 caracteres, exatamente 4
  alternativas de até 60 caracteres, uma única resposta certa e inequívoca, e conteúdo que não mude
  com o tempo (nada de "atual", recordes vigentes ou datas futuras).
- **FR-020**: O conteúdo do banco MUST ser neutro e próprio (constituição, princípio V): sem
  palavrões, sem política partidária nem religião em disputa, sem marcas, empresas, clubes,
  entidades (federações, comitês, partidos) nem nomes de competições ou eventos organizados por
  elas, sem obras comerciais (filmes, séries, músicas, jogos, personagens), sem citações de textos de
  pessoas e sem pessoas vivas; esportes e entretenimento tratam de regras, objetos, número de
  jogadores, modalidades, história geral, instrumentos, gêneros, folclore e cultura popular.
- **FR-021**: O host MUST sortear as perguntas da rodada e a ordem das alternativas de cada pergunta
  (a mesma para todos os jogadores).
- **FR-022**: Nenhuma pergunta, do banco **ou da festa**, MUST se repetir dentro da mesma sala
  enquanto ela existir; quando não houver perguntas inéditas suficientes, o host MUST ser avisado
  antes de iniciar e escolher entre jogar com menos perguntas, incluir outras categorias (no banco) ou
  liberar as já usadas.

**Perguntas da festa**

- **FR-023**: O host MUST poder criar, editar, apagar e reordenar perguntas da festa, com enunciado
  de 1 a 140 caracteres, de 2 a 4 alternativas não vazias de até 60 caracteres, distintas entre si
  (ignorando maiúsculas, acentos e espaços nas pontas) e exatamente uma marcada como certa.
- **FR-024**: As perguntas da festa MUST ficar salvas só no aparelho do host (sobrevivem a fechar a
  sala e o app) até o host apagá-las, e cada uma MUST indicar se já foi usada na sessão atual.
- **FR-025**: Perguntas da festa MUST ser exibidas como texto simples, exatamente como escritas, com
  a etiqueta "Da festa"; na origem "misturar", elas entram primeiro na seleção e o restante vem do
  banco, tudo em ordem sorteada.
- **FR-026**: O host que joga pelo "Jogar também" MUST NOT pontuar nas perguntas da festa (todas são
  escritas por ele); nelas, o celular dele mostra "Você escreveu esta pergunta" e ele não entra no
  total de quem precisa responder.

**Controle do host e conexão**

- **FR-027**: O host MUST poder pausar e retomar a pergunta, pular uma pergunta (anulada para todos,
  com confirmação) e encerrar o jogo (todos voltam ao lobby sem pódio).
- **FR-028**: Com o avanço automático ligado, a próxima pergunta MUST começar cerca de 8 s depois da
  revelação; desligado, só quando o host tocar em "Próxima pergunta".
- **FR-029**: Quem entra na sala durante uma rodada MUST entrar no placar com 0 ponto e responder a
  partir da próxima pergunta que abrir.
- **FR-030**: Quem perde a conexão MUST manter seus pontos e voltar à rodada em até 5 min (FR-009 da
  spec 003); as perguntas perdidas contam como sem resposta. Quem sai ou é removido MUST sair do
  placar.
- **FR-031**: Com "Jogar também", o host MUST responder como qualquer jogador, e o painel do host
  MUST continuar sem mostrar a resposta certa antes da revelação.

**Tela, tema, movimento e toque**

- **FR-032**: As telas do Quiz MUST cumprir as garantias de layout das features 005 e 006: de 320 px
  a tablets, paisagem baixa, sem rolagem horizontal, controles com pelo menos 44 px; enunciado e
  alternativas inteiros, sem reticências.
- **FR-033**: As cores do Quiz MUST vir dos tokens de tema do app (sem cores fixas próprias do jogo),
  para funcionar nos temas claro e escuro da spec 007 quando ela existir, com contraste de texto de
  pelo menos 4,5:1.
- **FR-034**: Animações (barra de tempo, revelação, subida do placar, pódio) MUST ser curtas, seguir
  as regras da spec 008 quando ela existir e rodar só quando o aparelho não pede "reduzir
  movimento"; com ele ligado, a informação continua completa sem movimento.
- **FR-035**: Enviar uma resposta MUST gerar uma vibração curta quando o aparelho suportar, sem falhar
  nem atrasar o envio quando não suportar.
- **FR-036**: A tela do jogador MUST mostrar o mascote "esperando" enquanto aguarda os outros
  responderem ou a próxima pergunta.

### Key Entities

- **Pergunta**: enunciado, alternativas (4 no banco; de 2 a 4 nas da festa), qual é a certa,
  categoria (ou "Da festa"), nível (no banco), identificador estável.
- **Banco de perguntas**: conjunto próprio do projeto, agrupado por categoria e nível, entregue com o
  app (sem internet).
- **Pergunta da festa**: pergunta escrita pelo host, guardada só no aparelho dele, com a marca "usada
  nesta sessão".
- **Rodada de Quiz**: opções escolhidas (categorias, quantidade, tempo, origem, avanço automático),
  lista de perguntas sorteadas com a ordem das alternativas, pergunta atual e fase (aviso, aberta,
  pausada, revelada, placar, pódio).
- **Resposta**: jogador, pergunta, alternativa escolhida, instante de chegada no host, pontos ganhos.
- **Placar da rodada**: total e posição de cada jogador, com empates.
- **Placar da sessão**: rodadas vencidas e pódios por jogador, enquanto a sala existir.
- **Perguntas usadas na sessão**: identificadores das perguntas já feitas nesta sala, para não
  repetir.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: O enunciado e as alternativas aparecem em todos os celulares e na tela do host com
  diferença de menos de 1 s entre eles; uma resposta aparece como "respondeu" na tela do host em
  menos de 1 s, na rede local.
- **SC-002**: 100% dos casos de teste de pontuação (acerto no início, no meio e no fim do tempo,
  erro, sem resposta, pausa, pergunta pulada, empates, host em pergunta da festa) dão o resultado
  das regras FR-013 a FR-017.
- **SC-003**: Nenhum aparelho de jogador ou espectador e nenhuma tela do host recebe a resposta certa
  antes da revelação, e nenhum jogador recebe uma pergunta da festa antes de ela ser feita
  (verificado por testes automatizados).
- **SC-004**: Um host que nunca usou o Quiz inicia uma rodada com as opções sugeridas em menos de
  1 min a partir de Criar sala, e um jogador responde a primeira pergunta sem explicação.
- **SC-005**: Uma rodada de 10 perguntas com as opções sugeridas termina em até 6 min.
- **SC-006**: O banco tem pelo menos 300 perguntas (50 por categoria nas 6 categorias), 100% delas
  conferidas contra as regras de conteúdo (FR-019 e FR-020) e de formato; três rodadas seguidas de
  10 perguntas com todas as categorias trazem 30 perguntas diferentes.
- **SC-007**: Em 320×568 em retrato e em paisagem baixa, uma pergunta de 140 caracteres com 4
  alternativas de 60 caracteres aparece inteira, sem rolagem e com alvos de pelo menos 44 px; em
  todos os temas disponíveis, o texto tem contraste de pelo menos 4,5:1.
- **SC-008**: Com 30 jogadores simulados respondendo ao mesmo tempo, todas as respostas são
  registradas e o placar aparece em menos de 1 s após a revelação.
- **SC-009**: O host escreve uma pergunta da festa com 4 alternativas em menos de 1 min, e 100% dos
  casos inválidos da US4 (cenário 2) são recusados com a mensagem certa.
- **SC-010**: O dono do produto valida em 2 aparelhos reais (host com "Jogar também" e um jogador)
  uma rodada completa com perguntas do banco e da festa, uma reconexão no meio, a pausa e o pódio
  com o mascote, e aprova o Quiz para entrar no catálogo.

## Assumptions

- **Valores padrão escolhidos** (não decididos pelo dono; ver perguntas em aberto da entrega): 10
  perguntas por rodada, 20 s por pergunta, 4 alternativas no banco, aviso de 3 s antes de cada
  pergunta, avanço automático de ~8 s e pontuação de 500 a 1000 por acerto.
- **Uma resposta, um toque**: tocar numa alternativa já envia a resposta, sem botão de confirmar, como
  nos quizzes de festa conhecidos; a vibração e o "Resposta enviada" confirmam o toque.
- **Tela do host**: além do tempo, de quem respondeu e do placar (decisão do dono), mostra o
  enunciado e as alternativas sem a certa, para quem estiver olhando o host acompanhar; nunca mostra a
  certa antes da revelação, o que permite ao host jogar com o banco de forma justa.
- **Relógio**: vale o instante em que a resposta chega ao host, com tolerância de rede de 0,5 s no fim
  do tempo; na rede local, a diferença para o toque é de décimos de segundo e vale poucos pontos.
  O celular não informa o próprio tempo de resposta (seria possível trapacear e o host é a única
  fonte da verdade).
- **Resposta certa e banco público**: o banco faz parte do código aberto do projeto e vai dentro do
  app; a garantia de "ninguém recebe a certa antes da revelação" (FR-010, SC-003) é do que o host
  envia durante o jogo. As perguntas da festa, que são o conteúdo realmente secreto, nunca saem do
  host antes de serem feitas.
- **Perguntas da festa no aparelho do host**: guardadas só nele, como o nome salvo; não vão para a
  rede até serem feitas e não são compartilhadas entre aparelhos. O conteúdo é de responsabilidade de
  quem escreve; a central não filtra palavras.
- **Pessoas no banco**: fatos históricos sobre pessoas falecidas há muito tempo são aceitos quando
  forem de conhecimento escolar; pessoas vivas, celebridades, atletas, clubes e marcas ficam fora.
- **Fatos**: o banco é escrito e revisado pelo projeto, sem copiar listas de perguntas de livros,
  sites ou programas; fatos em si não têm direito autoral, mas o texto das perguntas é próprio.
- **Persistência**: placar da rodada, placar da sessão e perguntas usadas valem enquanto a sala
  existir; só as perguntas da festa ficam no aparelho do host depois disso.
- **Dependências**: base da central (salas, "Jogar também", reconexão, placar da sessão da spec 003),
  metadados do catálogo, poses do mascote e vibração da spec 006 e garantias de layout da spec 005.
  As specs 007 (tema claro e escuro) e 008 (animações) podem ser entregues antes ou depois: o Quiz usa
  os tokens de tema existentes e respeita "reduzir movimento" desde já, sem esperar por elas.
- **Cor no catálogo**: `mint` sugerida, para não repetir a cor dos jogos vizinhos; a ordem final do
  catálogo é decidida no plano.
- **Versão**: o Quiz entra numa versão 3.x do app (definida no plano), sem mudar identificadores de
  rede nem a forma de instalar por cima.

## Fora de escopo

- Perguntas com imagem, áudio ou vídeo; perguntas de resposta digitada, verdadeiro ou falso do banco
  (só nas da festa, com 2 alternativas) e mais de uma resposta certa.
- Equipes, sequência de acertos (*streak*), bônus extras, "poderes" ou apostas de pontos.
- Leitura das perguntas em voz alta e efeitos sonoros (podem vir com a spec 008 ou depois).
- Jogadores enviando perguntas; importar ou exportar perguntas da festa; compartilhar perguntas entre
  aparelhos ou baixar pacotes de perguntas da internet.
- Ranking permanente, contas ou histórico depois que a sala fecha.
- Adversário computador e os modos de formar partidas da spec 003.
- Moderação automática do texto das perguntas da festa.
