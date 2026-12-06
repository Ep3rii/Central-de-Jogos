# Feature Specification: Resta Um

**Feature Branch**: `015-resta-um`

**Created**: 2026-12-06

**Status**: Draft

**Input**: User description: "Resta Um (quebra-cabeça de pular peças), conforme a US5 da spec 003:
um tabuleiro por aparelho, mostra as peças restantes no fim, vitória perfeita = uma peça no centro.
Decidir como um quebra-cabeça individual vive numa sala (cada um joga o seu tabuleiro, o host vê o
progresso e o ranking)."

## Visão geral

O Resta Um é o primeiro quebra-cabeça individual da central (o Sudoku, spec 016, vem depois e
reaproveita o mesmo jeito de jogar na sala). Cada pessoa resolve **o seu próprio tabuleiro** no
celular; ninguém espera a vez de ninguém. A sala serve para **jogar junto**: no modo **corrida**,
todos começam ao mesmo tempo e a tela do host mostra um ranking ao vivo; no modo **livre**, cada um
joga no seu ritmo e o host só acompanha o progresso.

É um jogo tradicional de domínio público: a central usa o nome genérico "Resta Um", arte própria e
textos próprios ("Como jogar" escrito pelo projeto).

## Decisões do dono do produto (herdadas da spec 003)

Estas decisões foram tomadas na [spec 003](../003-jogos-classicos/spec.md) e valem aqui sem mudança:

- **Modos da sala**: corrida e livre, à escolha do host (003 › Clarifications, sessão 2026-12-05:
  "Modos corrida e livre, à escolha do host"; 003 › US5 e FR-010b).
- **Corrida**: mesmo desafio para todos ao mesmo tempo; o host define um tempo-limite ou encerra
  manualmente; termina quando todos concluem ou quando o tempo acaba; quem não concluiu fica abaixo
  de quem concluiu, ordenado pelo progresso (003 › FR-010b). No Resta Um, a classificação é por ordem
  de conclusão e, sem conclusão perfeita, por menos peças restantes e depois menor tempo (003 › US5,
  cenário 3).
- **Livre**: cada um no seu ritmo, sem competição; "novo desafio" reinicia o tabuleiro; a tela do
  host mostra só o progresso de cada um (003 › US5 e FR-017).
- **Regras**: tabuleiro em cruz de 33 casas com o centro vazio; pulo ortogonal; contagem das peças
  restantes; opção de desfazer; sem movimentos possíveis, o jogador escolhe entre desfazer e
  encerrar; na corrida, vale o resultado ao encerrar ou no fim do tempo (003 › FR-017). Vitória
  perfeita: uma peça no centro (003 › US5, cenário 1).
- **Reconexão**: na corrida, o tempo do jogador continua contando durante a desconexão e, se ele não
  voltar até o fim, aparece como "não concluiu" (003 › FR-009).
- **Placar da sessão**: conta as colocações nas corridas e vale enquanto a sala existir (003 ›
  FR-008 e Assumptions › Persistência).
- **Sem adversário computador**: o computador é só para jogos de duas pessoas (003 › Clarifications
  e FR-010c); o Resta Um não usa os modos de mesas do FR-010a.
- **Telas pequenas**: tabuleiro sempre inteiro, sem rolagem horizontal; casas menores que 44 px não
  podem exigir toque preciso; controles fora do tabuleiro com pelo menos 44 px (003 › Edge Cases).
- **Direitos**: nome genérico, arte e textos próprios (003 › Assumptions › Direitos; constituição,
  princípio V).

## Dependências com outras specs

- **Spec 007 (tema claro e escuro)** e **spec 008 (animações)** podem ser entregues antes deste
  jogo. O Resta Um usa sempre as cores do tema (nunca cores fixas) e, se a 008 existir, segue as
  regras de animação dela. Se ainda não existirem, vale o tema escuro atual e a regra de animação
  da feature 006 (animações só quando o aparelho não pede "reduzir movimento"). Este jogo não espera
  por elas.
- **Base de partidas da spec 003** (3.1.0): reaproveita o placar da sessão, a reconexão de 5 min e
  a regra de "jogador mantido na sala enquanto o jogo precisa dele". Não usa mesas, revanche nem
  fila, que são dos jogos de duas pessoas.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Resolver o Resta Um no próprio celular (Priority: P1)

Um jogador abre o Resta Um e vê o tabuleiro em cruz com 32 peças e o centro vazio. Ele toca numa
peça, vê para onde ela pode pular, toca no destino e a peça pulada sai. Um contador mostra quantas
peças restam. Ele pode desfazer quantas jogadas quiser. Quando não há mais movimentos, o jogo avisa e
ele escolhe entre desfazer e encerrar; o resultado mostra quantas peças restaram e se foi uma
vitória perfeita (uma peça só, no centro).

**Why this priority**: é o jogo em si. Sem ele, nenhum modo de sala faz sentido; sozinho, já entrega
valor (um jogador sozinho na sala pode jogar).

**Independent Test**: com o host e um jogador, iniciar o Resta Um no modo livre e jogar uma partida
inteira: conferir pulos válidos e inválidos, o contador de peças, o desfazer, o aviso de "sem
movimentos" e o resultado final; repetir uma sequência conhecida que termina com uma peça no centro e
conferir a vitória perfeita.

**Acceptance Scenarios**:

1. **Given** um tabuleiro novo, **When** exibido, **Then** ele tem 33 casas em forma de cruz, 32
   peças e o centro vazio, e o contador mostra "32 peças".
2. **Given** uma peça com uma vizinha ortogonal ocupada e a casa seguinte vazia, **When** o jogador
   toca a peça e depois o destino, **Then** a peça pula, a vizinha sai do tabuleiro e o contador
   diminui 1.
3. **Given** uma peça selecionada, **When** exibida, **Then** os destinos válidos ficam marcados por
   mais de uma pista além da cor (ex.: contorno e marca); **Given** uma peça sem pulo possível,
   **When** tocada, **Then** ela não fica selecionada e um aviso curto diz "Essa peça não tem pulo".
4. **Given** um pulo diagonal, para casa ocupada, para fora da cruz ou sobre uma casa vazia, **When**
   tentado, **Then** é recusado com mensagem em português e o tabuleiro não muda.
5. **Given** jogadas feitas, **When** o jogador toca "Desfazer", **Then** a última jogada volta
   (peça pulada de volta e contador +1); desfazer pode ser repetido até o tabuleiro inicial.
6. **Given** nenhum pulo possível e mais de uma peça (ou uma peça fora do centro), **When** a última
   jogada termina, **Then** aparece "Sem movimentos" com as opções "Desfazer" e "Encerrar".
7. **Given** uma única peça restante no centro, **When** a última jogada termina, **Then** o
   tabuleiro é encerrado automaticamente como **vitória perfeita**, com o mascote comemorando.
8. **Given** o jogador encerra, **When** o resultado aparece, **Then** ele mostra as peças restantes,
   o tempo e uma frase de avaliação própria (ex.: "1 peça: quase perfeito!").
9. **Given** o tabuleiro em andamento no modo livre, **When** o jogador toca "Encerrar" antes de
   ficar sem movimentos, **Then** uma confirmação da marca pergunta se quer mesmo encerrar e,
   confirmando, o resultado vale como está. **Given** a mesma situação numa corrida, **When** o
   jogador toca "Desistir", **Then** a confirmação avisa que o resultado vale como "não concluiu"
   e, confirmando, o tabuleiro é encerrado assim (US2 › cenário 6).

---

### User Story 2 - Corrida: todos começam juntos e o host mostra o ranking ao vivo (Priority: P1)

O host escolhe o Resta Um, o modo **corrida** e o tempo-limite. Ao iniciar, todos os jogadores
conectados veem uma contagem regressiva curta e começam o mesmo tabuleiro ao mesmo tempo. A tela do
host mostra um ranking ao vivo com cada jogador, as peças restantes, o tempo e a situação (jogando,
concluiu, sem conexão). Quando todos concluem ou o tempo acaba, aparece a classificação final para
todos, e a corrida entra no placar da sessão.

**Why this priority**: é o que transforma um quebra-cabeça solitário em jogo de grupo, o objetivo da
central. Vem logo depois do jogo em si.

**Independent Test**: com o host e três jogadores, iniciar uma corrida de 3 min; um jogador consegue
a vitória perfeita, outro encerra com 3 peças, o terceiro não encerra; conferir o ranking ao vivo no
host durante a corrida e a classificação final quando o tempo acaba.

**Acceptance Scenarios**:

1. **Given** o host escolhendo o Resta Um, **When** inicia o jogo, **Then** escolhe o modo (corrida
   ou livre) e, na corrida, o tempo-limite (3, 5 ou 10 min, ou "sem limite"; padrão 5 min).
2. **Given** a corrida iniciada, **When** os aparelhos recebem o início, **Then** todos veem a mesma
   contagem "3, 2, 1" e o tabuleiro libera para todos no mesmo instante, com o relógio contado pelo
   host.
3. **Given** a corrida em andamento, **When** um jogador faz uma jogada, **Then** o ranking do host
   atualiza as peças restantes dele em menos de 1 s.
4. **Given** a corrida em andamento, **When** exibida no celular do jogador, **Then** ele vê o
   próprio tempo, as próprias peças restantes e o tempo que falta, mas não o tabuleiro dos outros.
5. **Given** jogadores que concluíram, **When** o ranking é ordenado, **Then** vem primeiro quem fez
   vitória perfeita (por menor tempo), depois os demais concluídos por menos peças restantes e, no
   empate, por menor tempo.
6. **Given** o tempo-limite acabou, **When** a corrida termina, **Then** quem não encerrou fica
   abaixo de todos os concluídos, como "não concluiu", ordenado pelo progresso (menos peças
   restantes e, no empate, quem chegou nelas primeiro).
7. **Given** todos os participantes concluíram, **When** o último encerra, **Then** a corrida termina
   sem esperar o tempo-limite.
8. **Given** a corrida "sem limite", **When** o host toca "Encerrar corrida" (com confirmação),
   **Then** a corrida termina e vale a regra do cenário 6 para quem ainda jogava.
9. **Given** a corrida terminada, **When** a classificação final aparece, **Then** todos os
   aparelhos e a tela do host mostram a mesma ordem, e o vencedor vê o mascote comemorando.
10. **Given** a corrida terminada, **When** o host toca "Nova corrida", **Then** começa outra corrida
    com o mesmo tempo-limite (ou outro, se ele trocar), e o modo pode ser trocado para livre.

---

### User Story 3 - Livre: cada um no seu ritmo, o host acompanha (Priority: P2)

No modo **livre**, cada jogador começa o tabuleiro quando abre o jogo, sem contagem e sem relógio de
competição. Ao terminar, pode tocar "Novo desafio" e começar de novo sem esperar ninguém. A tela do
host mostra, para cada jogador, as peças restantes do tabuleiro atual e quantos tabuleiros ele já
terminou, sem ranking.

**Why this priority**: serve de aquecimento e de passatempo enquanto o grupo se junta; é mais simples
que a corrida e reaproveita o jogo da US1.

**Independent Test**: com o host e dois jogadores no modo livre, um termina e começa um novo desafio
enquanto o outro ainda joga; conferir que ninguém espera ninguém e que o host mostra o progresso
de cada um sem ordem de classificação.

**Acceptance Scenarios**:

1. **Given** o modo livre, **When** o jogador abre o jogo, **Then** o tabuleiro já está liberado,
   sem contagem regressiva.
2. **Given** um tabuleiro encerrado no modo livre, **When** o jogador toca "Novo desafio", **Then**
   um tabuleiro inicial aparece na hora, sem esperar os demais.
3. **Given** o modo livre, **When** a tela do host é exibida, **Then** ela mostra cada jogador com as
   peças restantes do tabuleiro atual e o número de tabuleiros terminados, sem posições nem
   destaque de "primeiro lugar".
4. **Given** o modo livre, **When** um jogador termina com vitória perfeita, **Then** só ele vê a
   comemoração, e a tela do host marca o feito ao lado do nome (ex.: "perfeito ×1").
5. **Given** o modo livre, **When** o host troca para corrida, **Then** os tabuleiros em andamento
   são descartados (com confirmação do host) e a corrida começa com a contagem para todos.

---

### User Story 4 - Placar da sessão e "Como jogar" (Priority: P3)

O placar da sessão guarda as colocações de cada um nas corridas enquanto a sala existir, e todo
mundo pode abrir "Como jogar" com as regras resumidas.

**Why this priority**: dá continuidade a uma noite de jogos (quem ganhou mais corridas), mas o jogo
funciona sem isso.

**Independent Test**: fazer duas corridas seguidas com três jogadores, voltar ao lobby, iniciar o
Resta Um de novo e conferir que o placar continua; abrir "Como jogar" no celular e no host.

**Acceptance Scenarios**:

1. **Given** corridas terminadas, **When** o placar é exibido, **Then** ele mostra por jogador o
   número de corridas disputadas, de vitórias (1º lugar), o melhor resultado (menos peças) e o número
   de vitórias perfeitas.
2. **Given** o host encerrou o Resta Um e depois o iniciou de novo na mesma sala, **When** o placar
   é exibido, **Then** os números anteriores continuam lá.
3. **Given** o modo livre, **When** jogadores terminam tabuleiros, **Then** isso não altera o placar
   de corridas.
4. **Given** qualquer tela do jogo, **When** o usuário toca "Como jogar", **Then** vê as regras em
   poucas linhas (pulo ortogonal, peça pulada sai, objetivo de deixar uma peça no centro, desfazer e
   os dois modos), com texto próprio.

### Edge Cases

- **Jogador perde a conexão no meio da corrida**: o tabuleiro dele fica guardado no host; ao voltar
  em até 5 min, continua de onde parou. O tempo dele continua contando. Se a corrida acabar antes de
  ele voltar, aparece como "não concluiu" com o progresso que tinha. No ranking do host, ele aparece
  como "sem conexão" enquanto estiver fora.
- **Jogador perde a conexão no modo livre**: ao voltar em até 5 min, encontra o mesmo tabuleiro;
  depois disso vale a remoção normal da sala e, se voltar, começa um tabuleiro novo.
- **Jogador entra na sala durante uma corrida**: não entra na corrida em andamento; vê o ranking
  ao vivo como espectador, com o mascote "esperando", e participa da próxima corrida. No modo livre,
  começa a jogar na hora.
- **Jogador sai ou é removido durante a corrida**: some do ranking ao vivo com o aviso "X saiu da
  sala"; a corrida dele não conta no placar. Se era o último ainda jogando, a corrida termina.
- **Host encerra o jogo no meio da corrida**: a corrida termina sem resultado (não conta no placar)
  e todos voltam ao lobby, como nos outros jogos.
- **Host fecha o app ou sai da rede**: vale o comportamento atual da central (a sala deixa de
  existir e os jogadores veem o aviso de conexão perdida); não há como retomar a corrida em outro
  aparelho.
- **Host jogando também** ("Jogar também"): o host pode resolver o próprio tabuleiro e entra no
  ranking como qualquer jogador; o painel com o ranking continua acessível.
- **Corrida com um jogador só**: funciona; ele é o 1º lugar se concluir, e a corrida conta no placar.
- **Nenhum jogador conectado**: o host é avisado antes de iniciar a corrida (como nos outros jogos,
  ao iniciar com menos que o mínimo).
- **Dois toques rápidos** (duas jogadas enviadas quase juntas): o host processa na ordem de chegada
  e recusa a que ficou inválida; o tabuleiro do jogador sempre volta a refletir o estado do host.
- **Desfazer depois do fim do tempo ou depois de encerrar**: recusado; o resultado já está
  registrado.
- **Tempo acaba com o tabuleiro em "Sem movimentos"**: a posição já é final, então conta como
  concluída (faixa dos concluídos), como se o jogador tivesse tocado "Encerrar".
- **Desistir no meio da corrida**: o tabuleiro é encerrado como "não concluiu" com as peças que
  tinha; desistir nunca deixa o jogador acima de quem concluiu.
- **Host encerra a corrida durante a contagem 3-2-1**: a corrida é cancelada sem resultado (não
  conta no placar) e ninguém recebe tempo nem posição.
- **Tabuleiro inteiro desfeito e jogado de novo** durante a corrida: permitido; o tempo não para.
- **Empate exato no ranking** (mesmas peças e mesmo tempo): os dois dividem a posição.
- **Tela de 320 px**: o tabuleiro aparece inteiro, sem rolagem horizontal. Se as casas ficarem
  menores que 44 px, a área de toque de cada casa é a casa inteira (sem espaços mortos entre elas) e
  um toque errado nunca faz uma jogada: o pulo sempre exige escolher a peça e depois um destino
  marcado. Botões (Desfazer, Encerrar, Novo desafio, Como jogar) mantêm pelo menos 44 px.
- **Paisagem baixa** (celular deitado): o tabuleiro e as ações principais (contador, Desfazer,
  Encerrar) aparecem juntos e inteiros, lado a lado, sem rolar.
- **"Reduzir movimento" ligado**: o pulo, a saída da peça, a contagem e a comemoração aparecem sem
  movimento (troca direta de estado); a informação é a mesma.
- **Tema claro e escuro** (spec 007): peças, casas vazias, peça selecionada e destinos possíveis
  ficam distinguíveis nos dois temas e não só pela cor (peça cheia × casa vazia em anel; seleção com
  contorno; destino com marca).
- **Aparelho sem vibração**: a vibração curta do pulo simplesmente não acontece, sem erro.
- **Troca de modo com tabuleiros em andamento**: o host confirma antes; os tabuleiros em andamento
  são descartados e não contam.

## Requirements *(mandatory)*

### Functional Requirements

**Regras do tabuleiro**

- **FR-001**: O jogo MUST usar o tabuleiro em cruz de 33 casas (braços de 3 casas de largura), com
  32 peças e a casa central vazia no início.
- **FR-002**: Uma jogada MUST ser um pulo ortogonal (horizontal ou vertical) de uma peça sobre uma
  peça vizinha para a casa vazia logo depois; a peça pulada MUST sair do tabuleiro. Qualquer outro
  movimento MUST ser recusado com mensagem em português, sem mudar o tabuleiro.
- **FR-003**: O host MUST validar todas as jogadas e guardar o estado oficial de cada tabuleiro; o
  aparelho do jogador só mostra o que o host aceitou (constituição, princípio I).
- **FR-004**: O jogo MUST mostrar sempre a quantidade de peças restantes.
- **FR-005**: O jogador MUST poder desfazer jogadas, uma por vez, até o tabuleiro inicial, enquanto
  o tabuleiro não estiver encerrado.
- **FR-006**: Quando não houver pulo possível, o jogo MUST avisar "Sem movimentos" e oferecer
  "Desfazer" e "Encerrar"; com uma única peça no centro, MUST encerrar sozinho como vitória perfeita.
- **FR-007**: O jogador MUST poder encerrar o tabuleiro a qualquer momento, com confirmação; o
  resultado vale como está. Na corrida, só conta como **concluído** o tabuleiro encerrado sem
  movimentos possíveis (ou perfeito); encerrar antes disso é **desistir** e vale como "não
  concluiu" (faixa 3 do FR-013), e a confirmação diz isso.
- **FR-008**: O resultado de um tabuleiro MUST registrar as peças restantes, se a última peça está
  no centro (vitória perfeita), o tempo e o número de jogadas.
- **FR-009**: Ao selecionar uma peça, o jogo MUST marcar os destinos válidos com pelo menos duas
  pistas além da cor; tocar uma peça sem pulo MUST mostrar um aviso curto em vez de selecioná-la.

**Modos da sala**

- **FR-010**: Ao iniciar o Resta Um, o host MUST escolher o modo **corrida** (padrão) ou **livre**, e
  MUST poder trocar de modo entre corridas ou durante o modo livre (com confirmação quando há
  tabuleiros em andamento).
- **FR-011 (Corrida)**: o host MUST escolher o tempo-limite entre 3, 5 (padrão) e 10 min ou "sem
  limite"; todos os jogadores conectados no início MUST receber o mesmo tabuleiro inicial e começar
  no mesmo instante, depois de uma contagem regressiva de 3 s; o tempo de cada um MUST ser medido
  pelo host, do início da corrida até o encerramento do tabuleiro.
- **FR-012 (Corrida)**: a corrida MUST terminar quando todos os participantes encerrarem, quando o
  tempo-limite acabar ou quando o host tocar "Encerrar corrida" (com confirmação). "Encerrar
  corrida" durante a contagem 3-2-1 MUST cancelar a corrida sem resultado e sem placar.
- **FR-013 (Corrida)**: a classificação MUST seguir esta ordem: (1) vitórias perfeitas, por menor
  tempo; (2) demais concluídos (encerrados sem movimentos possíveis), por menos peças restantes e
  depois menor tempo; (3) "não concluiu" (desistiu, tempo acabou ou corrida encerrada pelo host com
  pulos ainda possíveis), por menos peças restantes e depois por quem chegou a essa quantidade
  primeiro. Empate exato divide a posição.
- **FR-014 (Corrida)**: a tela do host MUST mostrar o ranking ao vivo com nome, peças restantes,
  tempo e situação (jogando, concluiu, perfeito, sem conexão, não concluiu) de cada participante, e
  o tempo que falta.
- **FR-015 (Corrida)**: o jogador MUST ver o próprio tempo, as próprias peças restantes e o tempo que
  falta; MUST NOT ver o tabuleiro dos outros. Ao fim, todos MUST ver a mesma classificação final.
- **FR-016 (Corrida)**: quem entra na sala durante uma corrida MUST acompanhar o ranking como
  espectador e entrar na próxima corrida.
- **FR-017 (Livre)**: cada jogador MUST começar o tabuleiro ao abrir o jogo, sem contagem, e MUST
  poder tocar "Novo desafio" para reiniciar quando quiser, sem esperar os demais.
- **FR-018 (Livre)**: a tela do host MUST mostrar, por jogador, as peças restantes do tabuleiro
  atual, o número de tabuleiros terminados e as vitórias perfeitas, sem classificação.

**Sala, conexão e placar**

- **FR-019**: Jogadores que perdem a conexão MUST reencontrar o mesmo tabuleiro se voltarem em até
  5 min; durante uma corrida, o jogador MUST continuar na sala até a corrida terminar, o tempo dele
  MUST continuar contando e, se não voltar a tempo, ele MUST aparecer como "não concluiu".
- **FR-020**: Jogador que sai ou é removido durante a corrida MUST sair do ranking com aviso, e a
  corrida dele MUST NOT contar no placar.
- **FR-021**: Se o host encerrar o jogo durante uma corrida, ela MUST terminar sem resultado e sem
  contar no placar.
- **FR-022**: O placar da sessão MUST registrar, por jogador, corridas disputadas, vitórias (1º
  lugar, incluindo empates no 1º lugar), melhor resultado e vitórias perfeitas nas corridas, e MUST
  ser mantido entre um encerramento e um novo início do jogo na mesma sala. O modo livre MUST NOT
  alterar o placar.
- **FR-023**: O host MUST poder jogar também ("Jogar também") e, nesse caso, participar do ranking
  como qualquer jogador.

**Interface**

- **FR-024**: O jogo MUST ter a tela "Como jogar" com as regras resumidas e os dois modos, em texto
  próprio.
- **FR-025**: O tabuleiro MUST aparecer inteiro e sem rolagem horizontal de 320 px a tablets; a
  área de toque de cada casa MUST ser a casa inteira; o pulo MUST sempre exigir dois toques (peça e
  destino marcado), de modo que um toque impreciso nunca faça uma jogada; controles fora do
  tabuleiro MUST ter pelo menos 44 px.
- **FR-026**: Na paisagem baixa, o tabuleiro, o contador e as ações Desfazer e Encerrar MUST
  aparecer juntos e inteiros, sem rolar.
- **FR-027**: O jogo MUST usar as cores do tema do app (claro e escuro, quando a spec 007 existir),
  sem cores fixas próprias; peça, casa vazia, peça selecionada e destino possível MUST ser
  distinguíveis também sem cor (forma ou contorno).
- **FR-028**: Animações (pulo, saída da peça, contagem, comemoração) MUST seguir as regras da spec
  008 quando ela existir e, em qualquer caso, MUST NOT rodar quando o aparelho pede "reduzir
  movimento".
- **FR-029**: Um pulo aceito MUST gerar uma vibração curta quando o aparelho suportar, sem falhar
  quando não suportar.
- **FR-030**: O mascote MUST aparecer comemorando na vitória perfeita e para o 1º lugar da corrida,
  e esperando para quem aguarda a próxima corrida.
- **FR-031**: O Resta Um MUST aparecer no catálogo com nome genérico, ícone próprio, faixa de
  jogadores escrita (ex.: "Cada um no seu celular, em corrida ou no seu ritmo"), descrição curta de
  até 90 caracteres terminando em frase completa e uma cor de bloco da paleta que não repita a do
  jogo vizinho.

### Key Entities

- **Tabuleiro de Resta Um**: as 33 casas (com peça ou vazias), a lista de jogadas feitas (para
  desfazer), a peça selecionada (só no aparelho), a situação (jogando, sem movimentos, encerrado) e
  o resultado. Um por jogador; guardado no host.
- **Resultado de tabuleiro**: peças restantes, vitória perfeita (sim/não), tempo, número de jogadas,
  se foi concluído ou ficou "não concluiu".
- **Corrida**: participantes (quem estava conectado no início), instante de início, tempo-limite (ou
  sem limite), situação (contagem, em andamento, terminada) e a classificação calculada a partir dos
  resultados.
- **Sessão do modo livre**: por jogador, o tabuleiro atual, o número de tabuleiros terminados e as
  vitórias perfeitas; não vira placar.
- **Placar da sessão** (já existe na base da 003): ganha, para o Resta Um, corridas disputadas,
  vitórias, melhor resultado e vitórias perfeitas por jogador, enquanto a sala existir.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Uma jogada aceita aparece no tabuleiro do jogador e no ranking do host em menos de 1 s
  na rede local, com até 8 jogadores numa corrida.
- **SC-002**: 100% dos pulos ilegais dos casos de teste (diagonal, sobre casa vazia, para casa
  ocupada, para fora da cruz, depois de encerrar) são recusados e 100% dos legais aceitos; uma
  sequência conhecida de 31 pulos termina como vitória perfeita em 100% das execuções.
- **SC-003**: Em 100% dos casos de teste de classificação (perfeitos, concluídos, não concluídos,
  empates, saídas), a ordem final segue o FR-013 e é a mesma em todos os aparelhos.
- **SC-004**: Na sessão de aprovação em aparelho real (SC-009), uma pessoa que nunca jogou faz o
  primeiro pulo em menos de 30 s depois de o tabuleiro aparecer, só com a tela e o "Como jogar"
  (cronometrado pelo dono).
- **SC-005**: O tabuleiro aparece inteiro e sem rolagem horizontal em 320, 360 e 412 px de largura e
  em paisagem baixa; em paisagem baixa, tabuleiro, contador, Desfazer e Encerrar ficam visíveis sem
  rolar; nenhum botão fora do tabuleiro tem menos de 44 px.
- **SC-006**: Um jogador que se desconecta e volta em até 5 min reencontra o mesmo tabuleiro em 100%
  dos casos de teste, com o tempo da corrida contado sem pausa.
- **SC-007**: Com "reduzir movimento" ligado, nenhuma animação do jogo roda; nos temas disponíveis,
  peças e casas vazias têm contraste de pelo menos 3:1 com o fundo do tabuleiro.
- **SC-008**: As regras do Resta Um e a classificação da corrida são entregues com testes
  automatizados (constituição, princípio VI).
- **SC-009**: Em 2 aparelhos reais, o dono joga uma corrida e uma rodada no modo livre (incluindo
  desfazer, sem movimentos, reconexão e o ranking na tela do host) e aprova o jogo antes de ele ser
  marcado como concluído.

## Assumptions

- **Modo padrão**: corrida, por ser o que junta o grupo; o livre fica a um toque. A spec 003 não
  definiu o padrão.
- **Tempo-limite**: opções 3, 5 e 10 min ou "sem limite", padrão 5 min. Uma solução perfeita tem 31
  pulos; um jogador casual costuma levar de 3 a 10 min, então 5 min cria pressão sem frustrar.
- **Um desafio só**: o "mesmo desafio para todos" do Resta Um é sempre o tabuleiro clássico com o
  centro vazio; não há níveis nem sorteio (diferente do Sudoku). "Novo desafio" no modo livre volta
  a esse tabuleiro.
- **Contagem regressiva** de 3 s para todos começarem juntos; o tempo de cada um é medido pelo host,
  então a diferença de rede entre aparelhos não muda a classificação.
- **Encerrar a qualquer momento** (com confirmação) é permitido, além do encerramento "sem
  movimentos" da 003. Na corrida, para não abrir brecha (encerrar cedo com muitas peças passaria à
  frente de quem ainda joga com poucas), só é "concluído" o tabuleiro sem movimentos possíveis;
  encerrar antes é "desistir" e vale como "não concluiu". Isso segue a 003 › FR-017 ("sem
  movimentos possíveis, o jogador escolhe entre desfazer e encerrar"). Se o tempo acabar com o
  tabuleiro já sem movimentos, ele conta como concluído (a posição é final).
- **Encerrar corrida na contagem**: cancela sem resultado, porque ninguém jogou ainda.
- **Desfazer ilimitado**, também na corrida: o custo é o tempo, que não para.
- **Espectadores**: quem chega no meio da corrida vê só o ranking, não os tabuleiros dos outros;
  assistir ao tabuleiro de outro jogador fica para depois.
- **Placar**: só corridas contam (colocações, como na 003 › FR-008); o modo livre mostra progresso e
  vitórias perfeitas, mas não entra no placar.
- **Sem adversário computador e sem mesas**: o Resta Um não usa o FR-010a nem o FR-010c da 003.
- **Visual**: tema e animações vêm das specs 007 e 008 quando existirem; o mascote usa as poses da
  feature 006 (comemorando, esperando).
- **Plataforma**: segue a constituição (host local autoritativo, jogos como plugins, mobile primeiro,
  sem internet) e o contrato de plugins com os metadados opcionais da feature 006.

## Out of Scope

- Outros tabuleiros (francês de 37 casas, triangular, tamanhos diferentes) e posições iniciais
  alternativas.
- Dicas, solucionador automático ou "mostrar solução".
- Adversário computador e modos de mesas dos jogos de duas pessoas.
- Assistir ao tabuleiro de outro jogador ao vivo.
- Recordes permanentes, histórico entre sessões ou contas (o placar vive só enquanto a sala existe).
- Arrastar a peça como forma de jogar (o jogo usa dois toques; arrastar pode vir depois).
