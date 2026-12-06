# Feature Specification: Reversi

**Feature Branch**: `010-reversi` (trabalho feito na `main`, como nas features anteriores)

**Created**: 2026-12-06

**Status**: Draft

**Input**: Pendência P9 e catálogo da feature 003
([spec 003](../003-jogos-classicos/spec.md), US2 e US8, FR-013): "Reversi, 2 jogadores, 8×8, com
adversário computador nos níveis fácil, médio e difícil; passa a vez quando não há jogada válida;
termina quando nenhum dos dois pode jogar. Construído sobre a base de partidas." Terceiro jogo na
ordem de entrega da 003 (depois do Jogo da Velha e do Quatro em Linha). Versão atual do app: 3.2.2.

## Decisões do dono do produto (herdadas da spec 003)

Estas decisões já foram tomadas e valem para o Reversi sem nova consulta:

- **Formar partidas** (003 › Clarifications, Q1; FR-010a): os três modos — mesas simultâneas,
  escolha do host e quem ganha fica —, à escolha do host e trocáveis entre rodadas.
- **Computador** (003 › Clarifications, Q3; US8; FR-010c; FR-010d): todo jogo de duas pessoas tem
  adversário computador em **fácil, médio e difícil**, com ordenação de níveis (≥ 70% das partidas
  decididas), resposta em até 2 s, só jogadas legais, sem entrar na fila do "quem ganha fica", e
  demonstração computador × computador na tela do host.
- **Planejamento em fatias** (003 › Clarifications, Q4; Assumptions): cada jogo ganha seu próprio
  ciclo de especificação, plano e tarefas, reaproveitando a base de partidas da etapa 1 (3.1.0).
- **Regras** (003 › US2, cenário 3; FR-013): 8×8; posição inicial com brancas em d4 e e5 e pretas em
  d5 e e4; **pretas começam**; jogada válida só se virar peças; **passe automático**; fim com o
  tabuleiro cheio ou quando nenhum dos dois pode jogar; vence quem tiver mais peças; quantidades
  iguais = empate.
- **Cores e revanche** (003 › FR-007a; FR-007): na primeira partida de cada mesa o host sorteia quem
  fica com cada cor; na revanche (só nos modos "escolha do host" e "mesas simultâneas"),
  inverte-se quem começa.
- **Reconexão** (003 › FR-009): 5 min para voltar; depois disso o adversário pode reivindicar a
  vitória; contra o computador a partida é encerrada sem resultado.
- **Telas pequenas** (003 › Edge Cases): tabuleiro sempre inteiro em 320 px; com casas menores que
  44 px, a jogada não pode exigir toque preciso numa casa pequena (exceção à regra de 44 px da
  constituição, a justificar no plano).
- **Direitos** (003 › Assumptions): nome genérico "Reversi", arte e textos próprios, sem o nome
  comercial registrado de versões vendidas do jogo.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Partida de Reversi entre dois jogadores na sala (Priority: P1)

O host cria (ou troca para) o Reversi, escolhe como formar as partidas e inicia a rodada. Cada
jogador da mesa vê no celular o tabuleiro 8×8, a sua cor, o placar de peças ao vivo e de quem é a
vez. Na sua vez, as casas onde ele pode jogar aparecem marcadas; ele escolhe uma, vê quais peças
vão virar e confirma. As peças do adversário presas na linha viram para a sua cor, no aparelho dele
e no do adversário, nos espectadores e na tela do host. Quando um jogador não tem jogada, a vez
passa sozinha e todos são avisados. Quando nenhum dos dois pode jogar, a partida termina e o
resultado mostra a contagem final.

**Why this priority**: é o jogo em si; sem ele não há nada a entregar. Valida que a base de
partidas da 3.1.0 suporta um jogo com regras de captura e passe sem mudar a base.

**Independent Test**: com host e dois jogadores em "escolha do host", jogar uma partida completa até
o fim e conferir: casas válidas marcadas, peças viradas em todas as direções, recusa de jogada
inválida e fora da vez, passe automático com aviso, fim com contagem e resultado (vitória ou
empate), placar da sessão atualizado.

**Acceptance Scenarios**:

1. **Given** o início de uma partida, **When** o tabuleiro aparece, **Then** há duas brancas (d4 e
   e5) e duas pretas (d5 e e4) no centro, o placar mostra 2 × 2 e a vez é das pretas.
2. **Given** a vez de um jogador, **When** o tabuleiro é exibido no aparelho dele, **Then** todas as
   casas onde ele pode jogar estão marcadas, e só elas.
3. **Given** a vez de um jogador em jogada de dois passos, **When** ele escolhe uma casa marcada,
   **Then** vê antes de confirmar quais peças vão virar; **When** confirma (ou, em tela com casas de
   44 px ou mais, toca a casa), **Then** a peça é colocada e todas as peças
   adversárias presas em linha reta (horizontal, vertical ou diagonal, em todas as direções ao mesmo
   tempo) viram para a cor dele.
4. **Given** a vez de um jogador, **When** ele tenta jogar numa casa ocupada ou numa casa que não
   vira nenhuma peça, **Then** a jogada é recusada com uma mensagem clara em português e o
   tabuleiro não muda.
5. **Given** a vez de um jogador, **When** o adversário tenta jogar, **Then** a jogada é recusada
   ("Não é a sua vez.") e o tabuleiro não muda.
6. **Given** uma jogada aceita, **When** ela termina, **Then** a casa jogada e as peças viradas
   ficam destacadas até a próxima jogada, em todos os aparelhos.
7. **Given** um jogador sem nenhuma jogada válida e o adversário com jogada, **When** chega a vez
   dele, **Then** a vez passa automaticamente para o adversário, sem exigir toque, e todos veem o
   aviso "<cor> sem jogada — a vez passou".
8. **Given** nenhum dos dois com jogada válida (tabuleiro cheio ou não), **When** isso acontece,
   **Then** a partida termina e todos veem a contagem final (ex.: "Pretas 35 × 29 Brancas"); vence
   quem tem mais peças; com quantidades iguais, é empate.
9. **Given** um jogador que fica sem nenhuma peça no tabuleiro, **When** isso acontece, **Then** a
   partida termina imediatamente com vitória do adversário.
10. **Given** uma partida terminada, **Then** o placar da sessão na tela do host é atualizado
    (vitória, derrota ou empate de cada um).
11. **Given** uma partida em andamento, **When** um jogador desiste, **Then** a partida termina com
    vitória do adversário e o motivo "desistência" aparece para todos.

---

### User Story 2 - Jogar Reversi contra o computador (Priority: P1)

Quem está sem adversário (sozinho na sala, número ímpar nas mesas simultâneas, espectador na
escolha do host ou na fila do "quem ganha fica") escolhe jogar contra o computador e o nível
(fácil, médio ou difícil). O computador joga como um adversário comum: só jogadas legais, passa a
vez quando não tem jogada, e responde rápido. O host pode deixar uma demonstração computador ×
computador rodando na tela dele.

**Why this priority**: decisão do dono (003, Q3): o computador é entregue junto com cada jogo de
duas pessoas; resolve números ímpares e quem quer jogar sozinho.

**Independent Test**: com um único jogador na sala, iniciar contra o computador em cada nível e
jogar até o fim; numa série automática de partidas, conferir a ordenação dos níveis e o tempo de
resposta.

**Acceptance Scenarios**:

1. **Given** um jogador sem adversário, **When** escolhe "Jogar contra o computador" e um nível,
   **Then** a partida começa sem outro aparelho, com as cores sorteadas.
2. **Given** a vez do computador, **When** ele joga, **Then** a jogada é legal e chega em até 2 s no
   aparelho host de referência.
3. **Given** o computador sem jogada válida, **When** chega a vez dele, **Then** ele passa a vez com
   o mesmo aviso de um jogador humano.
4. **Given** séries automáticas de partidas entre níveis, **Then** o difícil vence o médio e o médio
   vence o fácil em pelo menos 70% das partidas decididas.
5. **Given** o nível fácil, **When** um iniciante joga com atenção às casas marcadas, **Then** ele
   consegue vencer com frequência (o fácil não escolhe sempre a melhor jogada).
6. **Given** a tela do host, **When** ele inicia a demonstração computador × computador escolhendo o
   nível de cada lado, **Then** a partida roda sozinha só na tela dele, num ritmo que dá para
   acompanhar, e não conta no placar da sessão.
7. **Given** uma partida contra o computador terminada, **Then** o resultado aparece separado no
   placar da sessão ("vs. computador").

---

### User Story 3 - Acompanhar e organizar a sessão de Reversi (Priority: P2)

Com mais de duas pessoas na sala, o host usa os modos de partida da base: mesas simultâneas (todas
as duplas jogam ao mesmo tempo, quem sobra assiste ou joga contra o computador), escolha do host
(ele escolhe a dupla, os demais assistem) ou quem ganha fica (fila). Espectadores escolhem qual
mesa assistir e veem o tabuleiro, o placar de peças, de quem é a vez e os avisos de passe. A tela
do host mostra todas as mesas e o placar da sessão.

**Why this priority**: os modos já existem na base (3.1.0); aqui o Reversi só precisa funcionar
bem dentro deles, inclusive com partidas mais longas que as do Jogo da Velha.

**Independent Test**: com host e 5 jogadores, rodar uma rodada em mesas simultâneas (2 mesas + 1 vs.
computador), depois uma rodada em "quem ganha fica", conferindo espectadores, fila, revanche e
placar.

**Acceptance Scenarios**:

1. **Given** o modo mesas simultâneas com 5 jogadores, **When** o host inicia a rodada, **Then**
   formam-se 2 mesas de Reversi e o quinto jogador escolhe assistir ou jogar contra o computador.
2. **Given** um espectador, **When** escolhe uma mesa, **Then** vê o tabuleiro atual, o placar de
   peças, a vez e o destaque da última jogada, sem casas marcadas para jogar e sem poder jogar.
3. **Given** uma partida terminada em "escolha do host" ou "mesas simultâneas", **When** os dois
   aceitam a revanche, **Then** uma nova partida começa com as cores trocadas (quem jogou de brancas
   passa a jogar de pretas e começa).
4. **Given** o modo "quem ganha fica", **When** a partida termina com vencedor, **Then** o vencedor
   permanece e o próximo da fila entra; **When** termina empatada, **Then** os dois vão para o fim da
   fila.
5. **Given** a tela do host com várias mesas, **Then** cada mesa mostra os nomes, as cores, o placar
   de peças e de quem é a vez, e o tabuleiro é legível no tamanho reduzido.
6. **Given** qualquer aparelho, **When** o jogador abre "Como jogar" do Reversi, **Then** vê as
   regras resumidas: posição inicial, como virar peças, passe automático, fim e contagem.

---

### User Story 4 - Jogar confortável em qualquer tela, tema e preferência de movimento (Priority: P2)

O tabuleiro 8×8 cabe inteiro num celular de 320 px e em paisagem baixa. Como as casas ficam menores
que 44 px, nenhuma jogada exige acertar uma casa pequena de primeira: o jogador escolhe a casa e
confirma num botão grande. As peças pretas e brancas e as casas marcadas se distinguem bem no tema
claro e no escuro. Quem pediu ao aparelho para reduzir movimento vê as peças mudarem de cor sem
animação, sem perder a informação de quais viraram.

**Why this priority**: a constituição exige 320 px e alvos de 44 px; o tema (spec 007) e as
animações (spec 008) podem chegar antes deste jogo e ele precisa se comportar bem com elas.

**Independent Test**: jogar uma partida em 320×568 retrato, numa tela em paisagem baixa e num
tablet; repetir com o tema claro e o escuro e com "reduzir movimento" ligado.

**Acceptance Scenarios**:

1. **Given** um celular de 320 px de largura, **When** a partida é exibida, **Then** o tabuleiro
   aparece inteiro, sem rolagem horizontal, com a vez e o placar de peças visíveis.
2. **Given** casas menores que 44 px, **When** o jogador toca uma casa marcada, **Then** ela fica
   selecionada com a prévia das peças que vão virar e a jogada só é enviada ao tocar "Jogar aqui"
   (botão com pelo menos 44 px); tocar outra casa marcada troca a seleção.
3. **Given** casas menores que 44 px, **When** o jogador toca perto de uma casa marcada mas acerta
   uma casa não marcada, **Then** nada é enviado e a seleção anterior (se houver) continua.
4. **Given** casas com 44 px ou mais (ex.: tablet), **When** o jogador toca uma casa marcada,
   **Then** a jogada é feita com um único toque.
5. **Given** uma tela em paisagem baixa, **When** a partida é exibida, **Then** o tabuleiro inteiro
   e o botão de confirmar ficam visíveis sem rolar, com placar e vez ao lado do tabuleiro.
6. **Given** o tema claro ou o escuro, **When** a partida é exibida, **Then** peças pretas, peças
   brancas, casas vazias, casas marcadas e o destaque da última jogada se distinguem entre si.
7. **Given** "reduzir movimento" desligado, **When** peças viram, **Then** a virada é animada de
   forma curta; **Given** "reduzir movimento" ligado, **Then** as peças trocam de cor sem movimento e
   o destaque das peças viradas continua aparecendo.
8. **Given** um leitor de tela, **When** o jogador percorre o tabuleiro, **Then** cada casa é
   anunciada com a coordenada e o conteúdo (ex.: "d4, branca", "c3, vazia, jogada possível") e cada
   jogada aceita é anunciada com quantas peças viraram.

### Edge Cases

- **Desconexão do jogador da vez**: a mesa espera até 5 min; ao voltar, ele encontra o tabuleiro
  atual (sem repetir animações) e a seleção não confirmada é descartada. Depois de 5 min, o
  adversário pode reivindicar a vitória (003 › FR-009).
- **Desconexão de quem não está na vez**: o adversário continua jogando; se a vez voltar para o
  desconectado (inclusive por passe), a mesa espera por ele.
- **Desconexão contra o computador**: depois de 5 min, a partida é encerrada sem resultado.
- **Passe com o jogador desconectado**: o passe é automático e não depende de conexão; o aviso fica
  visível para quem voltar ("Brancas passaram a vez").
- **Dois passes seguidos**: quando o jogador que recebeu a vez por passe também não tem jogada, a
  partida termina na hora (fim por bloqueio), mesmo com casas vazias.
- **Tabuleiro cheio**: fim normal; o contador mostra 64 peças no total.
- **Jogador zerado**: um jogador sem peças não pode jogar e o outro também não (não há o que
  virar); a partida termina com vitória do adversário, como qualquer fim por bloqueio.
- **Empate**: 32 × 32 no tabuleiro cheio ou contagens iguais num fim por bloqueio; ninguém vence;
  no "quem ganha fica", os dois vão para o fim da fila (003 › US1).
- **Toques repetidos**: dois toques rápidos em "Jogar aqui" enviam uma jogada só; a segunda é
  recusada como fora da vez, sem mudar o tabuleiro.
- **Jogada enquanto a animação anterior roda**: o estado do tabuleiro é sempre o do host; a animação
  em andamento é encurtada ou pulada para mostrar o estado novo, sem atrasar a vez.
- **Saída ou remoção de um jogador**: a partida termina com vitória do adversário e a tela informa o
  motivo (003 › Edge Cases).
- **Host encerra o jogo no meio**: todas as partidas terminam sem vencedor e todos voltam ao lobby.
- **Host sai (app do host fechado ou aparelho desligado)**: a sala deixa de existir; jogadores veem
  o aviso de conexão perdida da central e as partidas não são retomadas (comportamento atual da
  central, sem mudança).
- **Espectador entra no meio**: vê o estado atual e o placar de peças, sem reprodução das jogadas
  anteriores.
- **Tela do host com muitas mesas**: o tabuleiro reduzido mostra as cores das peças sem precisar de
  toque; detalhes ficam ao abrir a mesa.
- **Paisagem baixa com teclado ou barras do sistema**: o botão de confirmar nunca fica escondido
  atrás das barras fixas (garantias da feature 005).
- **Tema trocado no meio da partida** (se a spec 007 existir): o tabuleiro muda de cores na hora,
  sem perder a seleção nem o estado.
- **Sem as specs 007 e 008**: o jogo usa as cores atuais do app pelos mesmos nomes de cor do tema e
  as animações curtas só com "reduzir movimento" desligado, como na 3.2.2.

## Requirements *(mandatory)*

### Functional Requirements

**Catálogo e início**

- **FR-001**: O Reversi MUST aparecer no catálogo da central como jogo de duas pessoas, com nome
  genérico "Reversi", ícone e arte próprios, faixa de jogadores escrita ("Em duplas por mesa ou
  contra o computador"), descrição curta de até 90 caracteres que caiba em 2 linhas a 320 px e uma
  cor de bloco da paleta do app (contrato de metadados da feature 006).
- **FR-002**: O Reversi MUST usar a base de partidas existente (mesas, modos, espectadores, revanche,
  reconexão, placar da sessão, computador e demonstração) sem exigir mudança na lógica de outro jogo.
- **FR-003**: O Reversi MUST ter uma tela "Como jogar" com as regras resumidas: posição inicial,
  quem começa, como virar peças, passe automático, fim da partida e contagem.

**Regras** (003 › FR-013)

- **FR-004**: O tabuleiro MUST ter 8×8 casas e começar com brancas em d4 e e5 e pretas em d5 e e4.
- **FR-005**: As pretas MUST começar. Na primeira partida de cada mesa, o host MUST sortear quem fica
  com cada cor; na revanche, as cores MUST ser trocadas.
- **FR-006**: Uma jogada MUST ser aceita só numa casa vazia que prenda, em pelo menos uma das 8
  direções, uma sequência contínua de uma ou mais peças adversárias entre a casa jogada e outra peça
  do jogador.
- **FR-007**: Ao aceitar uma jogada, o host MUST virar todas as peças adversárias presas em todas as
  direções válidas a partir da casa jogada, e só elas (peças viradas não provocam novas viradas em
  cadeia).
- **FR-008**: Jogadas inválidas (casa ocupada, casa que não vira peça, fora da vez, partida
  terminada) MUST ser recusadas com mensagem curta em português, sem mudar o tabuleiro.
- **FR-009**: Quando o jogador da vez não tem jogada válida e o adversário tem, a vez MUST passar
  automaticamente, sem ação do jogador, e todos os aparelhos da mesa (jogadores, espectadores, host)
  MUST mostrar um aviso de passe.
- **FR-010**: A partida MUST terminar quando nenhum dos dois tem jogada válida (tabuleiro cheio,
  dois passes seguidos ou um jogador sem peças). Vence quem tiver mais peças; com quantidades
  iguais, MUST ser empate. As casas vazias não são somadas a ninguém.
- **FR-011**: O resultado MUST mostrar o vencedor (ou empate), o motivo (contagem, desistência,
  abandono, reivindicação por desconexão) e a contagem final de peças de cada cor.
- **FR-012**: Os jogadores MUST poder desistir da partida; a desistência dá a vitória ao adversário.

**Interface da partida**

- **FR-013**: Todos os aparelhos MUST mostrar de quem é a vez (nome e cor) e o placar de peças ao
  vivo de cada cor.
- **FR-014**: Na vez do jogador, o aparelho dele MUST marcar todas as casas de jogada válida, e só
  elas; espectadores, o adversário e a tela do host MUST NOT ver essas marcas como algo tocável.
- **FR-015**: Na jogada em dois passos (FR-016), o jogador MUST ver a prévia das peças que vão virar
  ao escolher a casa, antes de confirmar. Na jogada de toque único (casas de 44 px ou mais), a prévia
  MUST aparecer ao passar o ponteiro ou ao focar a casa pelo teclado, quando o aparelho tiver esses
  meios; num toque direto, as peças viradas ficam destacadas logo depois (FR-017).
- **FR-016**: Quando as casas do tabuleiro ficam menores que 44 px, a jogada MUST ser feita em dois
  passos (escolher a casa marcada e confirmar num botão de pelo menos 44 px); com casas de 44 px ou
  mais, um toque numa casa marcada MUST bastar. Botões e controles fora do tabuleiro MUST ter pelo
  menos 44 px.
- **FR-017**: A última jogada (casa jogada e peças viradas) MUST ficar destacada em todos os
  aparelhos até a jogada seguinte, por um meio que não dependa só de animação.
- **FR-018**: O tabuleiro MUST aparecer inteiro e sem rolagem horizontal de 320 px a tablets em
  paisagem, e em paisagem baixa o tabuleiro, a vez e o botão de confirmar MUST ficar visíveis sem
  rolar (garantias de layout da feature 005).
- **FR-019**: Cada casa MUST ter um nome acessível com a coordenada (colunas a–h, linhas 1–8) e o
  conteúdo, incluindo "jogada possível" na vez do jogador; jogadas aceitas e passes MUST ser
  anunciados a leitores de tela.

**Tema e animações**

- **FR-020**: Todas as cores do tabuleiro, das peças, das marcas e dos destaques MUST vir dos nomes
  de cor do tema do app (spec 007, quando existir), sem cores fixas próprias do jogo e sem criar
  nomes de cor fora da lista central, e MUST manter, nos temas claro e escuro, contraste de pelo
  menos 3:1 entre cada peça e a casa (pelo preenchimento ou pela borda da peça) e entre a marca da
  casa marcada e a casa comum.
- **FR-021**: As peças pretas e brancas MUST se distinguir também por um contorno ou borda, para
  continuarem legíveis em qualquer tema e em escala de cinza.
- **FR-022**: A virada de peças, a colocação da peça e o aviso de passe MAY ser animados, seguindo as
  regras da spec 008 quando existir; toda animação MUST ser curta (a sequência de uma jogada termina
  em até 600 ms), MUST NOT atrasar a vez nem a chegada do estado, e MUST NOT rodar com "reduzir
  movimento" ligado.
- **FR-023**: O vencedor MUST ver o mascote "comemorando" ao fim da partida, como no Jogo da Velha;
  jogadas aceitas MAY gerar a vibração curta da central quando o aparelho suportar.

**Computador** (003 › FR-010c, FR-010d)

- **FR-024**: O Reversi MUST oferecer adversário computador nos níveis fácil, médio e difícil, que
  só faz jogadas legais e passa a vez quando não tem jogada.
- **FR-025**: O computador MUST responder em até 2 s por jogada no aparelho host de referência,
  incluindo qualquer pausa artificial para parecer natural.
- **FR-026**: Os níveis MUST ser ordenados: em séries de partidas automáticas, o difícil vence o
  médio e o médio vence o fácil em pelo menos 70% das partidas decididas.
- **FR-027**: O computador MUST decidir usando só o que um jogador humano veria no mesmo lugar (no
  Reversi, o tabuleiro inteiro é público) e MUST NOT entrar na fila do "quem ganha fica".
- **FR-028**: O host MUST poder iniciar na tela dele uma demonstração computador × computador do
  Reversi, escolhendo o nível de cada lado; ela MUST NOT contar no placar da sessão.

**Sessão e conexão** (003 › FR-007, FR-008, FR-009, FR-010a)

- **FR-029**: O host MUST poder usar os três modos (mesas simultâneas, escolha do host, quem ganha
  fica) e trocar entre rodadas; a revanche MUST ser oferecida só nos modos "escolha do host" e "mesas
  simultâneas".
- **FR-030**: O placar da sessão MUST contar vitórias, derrotas e empates do Reversi entre jogadores
  e, separadamente, contra o computador.
- **FR-031**: Jogadores que perdem a conexão MUST poder voltar à partida em até 5 min e encontrar o
  estado atual; depois disso valem as regras do 003 › FR-009 (reivindicar vitória; contra o
  computador, encerrar sem resultado; no "quem ganha fica", o host pode chamar o próximo).
- **FR-032**: As regras do Reversi MUST ter testes automatizados cobrindo posição inicial, viradas
  nas 8 direções e em várias direções ao mesmo tempo, recusas, passe, dois passes, tabuleiro cheio,
  jogador sem peças, empate e a coerência entre a lista de jogadas legais e a aceitação de jogadas.

### Key Entities

- **Partida de Reversi**: tabuleiro 8×8 (cada casa vazia, preta ou branca), cor de cada assento
  (pretas = quem começa), de quem é a vez, última jogada (casa e peças viradas), último passe (se
  houver), contagem de peças, resultado (vencedor ou empate, motivo, contagem final).
- **Jogada**: a casa escolhida (coordenada a–h, 1–8) por um assento; as peças viradas são
  consequência calculada pelo host.
- **Aviso de passe**: qual cor passou a vez e quando; mostrado até a jogada seguinte.
- **Mesa, placar da sessão, computador e demonstração**: os da base de partidas (spec 003), sem
  campos novos além da contagem de peças exibida.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Uma jogada aceita aparece no aparelho do adversário, nos espectadores e na tela do host
  em menos de 1 s na rede local.
- **SC-002**: 100% das jogadas legais dos casos de teste são aceitas e 100% das ilegais recusadas,
  com o conjunto de peças viradas idêntico ao esperado em todos os casos (incluindo viradas em várias
  direções na mesma jogada).
- **SC-003**: Em 100% das posições de teste com um jogador sem jogada, a vez passa sozinha; em 100%
  das posições sem jogada para os dois, a partida termina com a contagem correta; nenhuma partida
  fica parada esperando um toque impossível.
- **SC-004**: O computador responde em até 2 s em 100% das jogadas das séries de teste, nos três
  níveis.
- **SC-005**: Em séries de pelo menos 200 partidas automáticas por par de níveis, o difícil vence o
  médio e o médio vence o fácil em pelo menos 70% das partidas decididas.
- **SC-006**: Em 320×568 (retrato), em paisagem baixa e em tablet, o tabuleiro aparece inteiro, sem
  rolagem horizontal, e todos os controles fora do tabuleiro têm pelo menos 44 px.
- **SC-007**: Em telas com casas menores que 44 px, 0 jogadas são enviadas sem o toque de
  confirmação nos testes de interface.
- **SC-008**: Nos temas claro e escuro, cada peça tem contraste de pelo menos 3:1 com a casa (pelo
  preenchimento ou pela borda) e a marca da casa marcada tem pelo menos 3:1 com a casa comum.
- **SC-009**: Com "reduzir movimento" ligado, nenhuma animação de movimento roda durante uma partida
  completa, e o destaque da última jogada continua visível.
- **SC-010**: Uma pessoa que nunca jogou Reversi no app faz a primeira jogada em menos de 1 min a
  partir do início da partida, só com as casas marcadas e "Como jogar".
- **SC-011**: Com 8 jogadores em mesas simultâneas, as 4 partidas de Reversi correm ao mesmo tempo
  com jogadas aparecendo em menos de 1 s.
- **SC-012**: Em 2 aparelhos reais, o dono do produto joga partidas entre jogadores e contra o
  computador (nos três níveis), com revanche, passe, desconexão e volta, e aprova o jogo antes de ele
  ser marcado como concluído.

## Assumptions

- **Base pronta**: a base de partidas da etapa 1 da spec 003 (3.1.0) está implementada e é reusada
  como está; se o Reversi precisar de algo novo nela, será uma extensão opcional e retrocompatível,
  registrada no plano.
- **Independência das specs 007 e 008**: o Reversi pode ser entregue antes ou depois do tema claro e
  escuro (007) e das animações (008). Ele usa só nomes de cor do tema (não cores fixas) e, se a 008
  existir, segue as regras dela; se não, usa animações curtas apenas com "reduzir movimento"
  desligado, como na 3.2.2.
- **Casas marcadas sempre ligadas**: marcar as jogadas válidas é o padrão das versões digitais e
  ajuda iniciantes; não há opção para desligar nesta etapa.
- **Dois passos só em casas pequenas**: em celulares (casas abaixo de 44 px) a jogada é escolher +
  confirmar; em telas maiores, um toque basta. É a forma de cumprir a exceção de 44 px prevista na
  003 sem atrasar quem tem tela grande.
- **Contagem sem casas vazias**: o resultado é a contagem das peças no tabuleiro; a regra de torneio
  que soma as casas vazias ao vencedor não é usada (não muda quem vence).
- **Cor de bloco no catálogo**: padrão "cream". O teste de vizinhos da feature 006
  (`catalog-meta.test.js`: cores diferentes na mesma linha, na mesma coluna e em sequência) aceita
  "cream" nas duas ordens possíveis de entrega: logo depois do Jogo da Velha (laranja, com o Bingo
  amarelo duas posições antes) ou depois do Quatro em Linha da spec 009 ("mint", com o Jogo da Velha
  laranja duas posições antes). "mint" falharia no segundo caso.
- **Tabuleiro**: em tons da paleta do app (não o verde tradicional de feltro), para seguir a
  identidade da feature 004 e o tema; peças preta e branca mantêm o significado das cores das regras.
- **Coordenadas**: não aparecem desenhadas no tabuleiro do celular (falta espaço em 320 px); ficam
  nos nomes acessíveis e na tela "Como jogar".
- **Pausa do computador**: a mesma faixa de "pensar" do Jogo da Velha, dentro do limite de 2 s.
- **Versão**: o número da versão do app que traz o Reversi é definido no plano, com código de versão
  maior que o da versão instalada e assinatura com a chave fixa.
- **Diretório**: esta feature usa `specs/010-reversi/`, conforme a numeração fixada para as specs 007
  a 019.

## Out of Scope

- Tabuleiros de outros tamanhos (6×6, 10×10) e posições iniciais alternativas.
- Relógio por jogador e limite de tempo por jogada.
- Desfazer jogada, dicas de melhor jogada e análise da partida.
- Histórico de jogadas, reprodução da partida e notação exportável.
- Completar mesas vazias com o computador fora das situações já previstas na base (US8 da 003).
- Placar permanente entre sessões ou ranking (o placar vale enquanto a sala existir).
- Mudanças no protocolo de rede, no host Node ou no Android além do necessário para registrar o
  jogo e a versão.
