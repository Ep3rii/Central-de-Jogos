# Feature Specification: Ludo

**Feature Branch**: `018-ludo`

**Created**: 2026-12-06

**Status**: Draft

**Input**: User description: "Ludo conforme a US6 da spec 003: 2 a 4 jogadores, dado, a peça sai da
base só com 6, barreiras desligadas por padrão com opção do host para ligá-las (clarification da
003), vence quem leva as quatro peças ao centro. Dado sorteado no host. Computador para completar
lugares: decidir e registrar." Continuação da pendência P9 (etapa do Ludo da
[spec 003](../003-jogos-classicos/spec.md)).

## Visão geral

O Ludo é o jogo de corrida com dado da central: de 2 a 4 jogadores, cada um com quatro peças de uma
cor, que saem da base, dão a volta no tabuleiro em cruz e entram pela reta final da própria cor até o
centro. O dado é sempre sorteado pelo host e aparece para todos. Parar numa casa com peça adversária
a manda de volta para a base, exceto nas casas seguras. Vence quem levar primeiro as quatro peças ao
centro.

Diferente dos jogos de duas pessoas, uma mesa de Ludo tem de 2 a 4 lugares. O jogo reaproveita a
base de partidas entregue na 3.1.0 (espectadores, revanche, reconexão de 5 min, placar da sessão,
encerramento pelo host, demonstração na tela do host) e usa os modos de formar partidas que o dono
definiu para o Dominó e o Ludo: **uma mesa** e **mesas simultâneas** (003 › FR-002a). Esta feature
acrescenta as regras, as mesas de 2 a 4 lugares, o computador para completar lugares, a tela do
tabuleiro e a ficha do catálogo.

## Decisões do dono do produto (herdadas da spec 003)

Todas já respondidas nas *Clarifications* e nos requisitos da
[spec 003](../003-jogos-classicos/spec.md); nenhuma dúvida nova foi aberta.

- **Regras de saída e barreiras** (003 › Clarifications, Q8 "No Ludo, a peça sai da base só com 6 ou
  também com 1, e as barreiras valem?"): a peça **sai só com 6**; **barreiras desligadas por padrão**,
  com opção do host para ligá-las.
- **Regras gerais** (003 › US6 e FR-020): 2 a 4 jogadores, quatro peças cada; dado de seis faces; com
  6, o jogador escolhe entre tirar uma peça da base ou andar com outra, e joga de novo; três 6
  seguidos fazem perder a vez; número exato para entrar no centro; sem movimento possível, a vez passa
  automaticamente; parar numa casa com peça adversária a manda de volta à base, exceto nas casas
  seguras (a casa de saída de cada cor e as casas marcadas com estrela); com barreiras ligadas, duas
  peças da mesma cor na mesma casa formam uma barreira que nenhuma peça pode passar nem capturar; a
  partida termina quando o primeiro jogador leva as quatro peças ao centro.
- **Dado no host** (003 › FR-006 e US6 cenário 3): o dado é sorteado pelo host, nunca no celular do
  jogador, e aparece para todos.
- **Quem começa** (003 › FR-007a): no Ludo começa quem tirar o maior número no dado; na primeira
  partida de cada mesa o host sorteia quem fica com cada cor ou lugar.
- **Modos de formar partidas** (003 › FR-002a e FR-002b): "uma mesa" (o host escolhe de 2 a 4
  participantes; os demais assistem) e "mesas simultâneas" (a central forma mesas equilibradas de 2 a
  4 jogadores); quem não joga escolhe qual mesa assistir e troca quando quiser.
- **Revanche** (003 › FR-007): oferecida nos modos em que o host escolhe os jogadores e nas mesas
  simultâneas (dentro da rodada atual).
- **Desconexão e saída** (003 › FR-009 e Edge Cases): a mesa espera o jogador desconectado por até
  5 min; depois disso, no Ludo, ele passa a ser **pulado**. Quem sai ou é removido no meio da partida
  é pulado e a tela informa o motivo.
- **Placar** (003 › FR-008): vitórias e derrotas entre jogadores; partidas com o computador aparecem
  separadas ("vs. computador"); demonstrações não contam.
- **Encerramento pelo host** (003 › Edge Cases): todas as partidas terminam sem vencedor e todos
  voltam ao lobby.
- **Como jogar** (003 › FR-010) e **nome genérico, arte e textos próprios** (003 › FR-001,
  Assumptions › Direitos).
- **Computador** (003 › Assumptions › Computador): no Ludo, completar lugares vazios com o computador
  ficou "para uma etapa futura". **Decisão desta spec**: essa etapa é esta; o computador entra aqui,
  como história separada e de prioridade menor que o jogo entre pessoas (US3), para que o jogo possa
  ser entregue sem ela se o dono preferir. Ver Assumptions.
- **Validação** (003 › SC-006): o jogo só é marcado como concluído depois de testes automáticos das
  regras e validação em pelo menos dois aparelhos reais.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Partida de Ludo entre 2 a 4 pessoas numa mesa (Priority: P1)

O host cria uma sala de Ludo, escolhe o modo "uma mesa", marca de 2 a 4 participantes e inicia a
partida. O host sorteia as cores; cada jogador vê no celular o tabuleiro em cruz, sabe qual é a sua
cor e de quem é a vez. Para decidir quem começa, todos jogam o dado e começa quem tirar o maior
número. Na sua vez, o jogador toca em "Jogar o dado"; o host sorteia o número, que aparece para
todos. Se houver mais de uma jogada possível, o jogador escolhe qual peça mover; a peça anda o número
de casas tirado. Com 6, pode tirar uma peça da base (ou andar com outra) e joga de novo. Parar numa
casa com peça adversária fora das casas seguras manda essa peça de volta para a base. Vence quem
levar primeiro as quatro peças ao centro.

**Why this priority**: é o jogo em si. Sem esta história não há nada para entregar; com ela, um grupo
de 2 a 4 pessoas já joga uma partida completa com as regras do dono, barreiras desligadas (padrão).

**Independent Test**: com host e quatro jogadores (ou dois aparelhos e o host jogando no mesmo
aparelho), iniciar o Ludo no modo "uma mesa" e jogar uma partida até o fim, conferindo: sorteio de
quem começa, saída só com 6, jogada extra com 6, perda da vez no terceiro 6 seguido, captura,
casas seguras, número exato para o centro, passe automático sem jogada possível e anúncio do
vencedor. Regras e casos raros são conferidos também por testes automáticos com dados programados.

**Acceptance Scenarios**:

1. **Given** uma sala com dois ou mais jogadores e o Ludo escolhido, **When** o host escolhe "uma
   mesa", marca de 2 a 4 participantes e inicia, **Then** cada participante vê a sua cor e quem são
   os adversários, e os demais veem que estão assistindo.
2. **Given** o início da partida, **When** todos jogam o dado para decidir quem começa, **Then**
   começa quem tirou o maior número; **Given** um empate no maior número, **Then** só os empatados
   jogam de novo até haver um único maior; a ordem segue em sentido horário a partir de quem começa.
3. **Given** a vez de um jogador, **When** ele toca em "Jogar o dado", **Then** o número é sorteado
   pelo host e aparece ao mesmo tempo para jogadores, espectadores e host; **When** outro jogador
   toca em "Jogar o dado" fora da sua vez, **Then** nada é sorteado e ele vê que não é a sua vez.
4. **Given** todas as peças de um jogador na base, **When** o dado dá de 1 a 5, **Then** nenhuma peça
   se move e a vez passa automaticamente, com o número visível para todos.
5. **Given** um 6, **When** o jogador tem peças na base e peças no trilho, **Then** ele escolhe entre
   tirar uma peça da base para a sua casa de saída ou andar 6 casas com outra peça; depois da jogada,
   joga o dado de novo.
6. **Given** dois 6 seguidos do mesmo jogador, **When** o terceiro lançamento também dá 6, **Then**
   esse terceiro 6 não é usado, a vez passa ao próximo e as jogadas feitas com os dois primeiros 6
   continuam valendo.
7. **Given** uma peça que para numa casa comum (não segura) com uma ou mais peças de um adversário,
   **Then** as peças do adversário naquela casa voltam para a base dele e a tela de todos informa a
   captura.
8. **Given** uma peça que para numa casa segura (casa de saída de qualquer cor ou casa com estrela)
   ocupada por peça adversária, **Then** nenhuma peça é capturada e as duas ficam na casa.
9. **Given** uma peça na reta final da própria cor, **When** o número do dado é maior que o número de
   casas que faltam até o centro, **Then** essa peça não pode se mover com esse número; **When** é
   exato, **Then** a peça entra no centro.
10. **Given** um número de dado com o qual nenhuma peça do jogador pode se mover, **Then** a vez
    passa automaticamente (ou, se o número foi 6, o jogador joga de novo), com o motivo visível.
11. **Given** um lançamento em que só existe uma jogada possível (ou em que todas as jogadas possíveis
    levam ao mesmo resultado, como tirar da base uma de várias peças iguais), **Then** a jogada é feita
    sozinha, sem exigir toque, e aparece para todos.
12. **Given** uma jogada que leva a quarta peça de um jogador ao centro, **Then** a partida termina
    com vitória dele em todos os aparelhos, o vencedor vê o mascote "comemorando" e o resultado mostra
    quantas peças cada jogador tinha no centro.
13. **Given** uma partida terminada no modo "uma mesa", **When** todos os participantes humanos
    aceitam a revanche, **Then** começa uma nova partida com as mesmas cores e começa o jogador
    seguinte, em sentido horário, a quem começou a partida anterior.
14. **Given** a vez de um jogador com mais de uma jogada possível, **When** ele toca numa peça que não
    pode se mover com esse número, **Then** a jogada é recusada com mensagem curta e ele continua
    podendo escolher.

---

### User Story 2 - Barreiras opcionais (Priority: P2)

Ao iniciar a partida, o host pode ligar a opção **Barreiras** (desligada por padrão). Com ela ligada,
duas peças da mesma cor na mesma casa do trilho formam uma barreira: nenhuma peça (nem da mesma cor)
passa por ela ou para nela, e ela não pode ser capturada. A opção escolhida aparece na tela de todos e
em "Como jogar".

**Why this priority**: é uma decisão do dono (003 › Clarifications, Q8) que muda a estratégia, mas a
partida já é completa sem ela, porque o padrão é desligado.

**Independent Test**: iniciar uma partida com Barreiras ligadas e, com dados programados nos testes
automáticos e numa partida real, formar uma barreira e conferir que outras peças não passam nem param
nela; repetir com Barreiras desligadas e conferir que as peças passam normalmente.

**Acceptance Scenarios**:

1. **Given** a tela de iniciar o Ludo, **Then** a opção "Barreiras" aparece desligada; **When** o
   host a liga e inicia, **Then** todos veem "Barreiras ligadas" na tela da partida e em "Como jogar".
2. **Given** barreiras desligadas (padrão) e duas peças da mesma cor na mesma casa, **When** outra
   peça passa por essa casa, **Then** ela passa normalmente; **When** uma peça adversária para nessa
   casa comum, **Then** as duas peças voltam para a base.
3. **Given** barreiras ligadas e duas peças da mesma cor na mesma casa do trilho, **When** qualquer
   peça teria de passar por essa casa ou parar nela com o número tirado, **Then** essa jogada não está
   disponível para aquela peça.
4. **Given** barreiras ligadas e uma barreira adversária na casa de saída de um jogador, **When** ele
   tira 6, **Then** não pode tirar peça da base enquanto a barreira estiver lá (pode andar com outra
   peça, se houver).
5. **Given** barreiras ligadas, **When** uma das duas peças da barreira sai da casa, **Then** a
   barreira se desfaz na hora.

---

### User Story 3 - Computador para completar lugares (Priority: P2)

Quando faltam pessoas, o computador ocupa lugares da mesa. No modo "uma mesa", o host pode completar
os lugares livres (até 4) com o computador, escolhendo o nível de cada um (fácil, médio ou difícil).
Um jogador sozinho na sala pode jogar contra 1 a 3 computadores. O host também pode abrir na tela dele
uma demonstração só com computadores. Quando um jogador sai ou passa a ser pulado no meio da
partida, o host pode passar o lugar dele para o computador até o fim da partida.

**Why this priority**: permite jogar Ludo com poucas pessoas (inclusive sozinho) e partidas de 4
lugares com só 2 aparelhos; mas o jogo entre pessoas (US1) já tem valor sem ela, e a spec 003 tinha
deixado esse recurso para depois.

**Independent Test**: com um só jogador na sala, jogar uma partida completa contra 3 computadores em
níveis diferentes; rodar séries automáticas de partidas entre os níveis e conferir legalidade, tempo
de resposta e ordenação.

**Acceptance Scenarios**:

1. **Given** o modo "uma mesa" com 2 ou 3 participantes marcados, **When** o host completa lugares
   livres com o computador e escolhe o nível de cada um, **Then** a partida começa com esses lugares
   jogados pelo computador, identificados como "Computador (nível)".
2. **Given** um jogador sozinho na sala, **When** escolhe jogar Ludo contra 1 a 3 computadores e os
   níveis, **Then** a partida começa sem outro aparelho.
3. **Given** a vez do computador, **Then** o dado é sorteado pelo host como para as pessoas, o
   computador escolhe só jogadas legais e a jogada aparece em até 2 s no aparelho host de referência.
4. **Given** os níveis médio e difícil, **When** existe uma jogada que captura uma peça adversária sem
   deixar de cumprir as regras, **Then** o computador a prefere a uma jogada sem efeito; **When** o
   computador pode levar uma peça ao centro ou a uma casa segura, **Then** ele considera essas jogadas
   antes de jogadas que deixam a peça exposta.
5. **Given** séries automáticas de partidas de 2 lugares entre níveis, **Then** os níveis ficam
   ordenados segundo o FR-031.
6. **Given** a tela do host, **When** o host abre a demonstração e escolhe de 2 a 4 lugares e o nível
   de cada um, **Then** a partida só com computadores roda na tela dele e não conta no placar.
7. **Given** um jogador que saiu da sala ou passou a ser pulado, **When** o host passa o lugar dele ao
   computador e escolhe o nível, **Then** o computador continua com as peças daquele lugar até o fim
   da partida e o jogador original, se voltar, assiste.
8. **Given** uma partida que começou com pelo menos um lugar do computador, **When** ela termina,
   **Then** o resultado de cada pessoa entra no placar da sessão como "vs. computador" (FR-027).

---

### User Story 4 - Ficha no catálogo e "Como jogar" (Priority: P2)

O Ludo aparece em Criar sala com nome genérico, ícone e arte próprios, uma faixa de jogadores escrita
para ele, uma descrição curta e uma cor de bloco da paleta. Dentro do jogo, "Como jogar" resume as
regras em poucos tópicos, inclusive se as barreiras estão ligadas.

**Why this priority**: é o que faz o jogo ser encontrado e entendido por quem nunca jogou; não
bloqueia a partida, que pode ser testada sem a ficha final.

**Independent Test**: abrir Criar sala em 320 px e conferir a ficha (faixa de jogadores, descrição em
até 2 linhas, cor diferente dos vizinhos); abrir "Como jogar" durante uma partida com barreiras
ligadas e outra com barreiras desligadas.

**Acceptance Scenarios**:

1. **Given** Criar sala, **When** a ficha do Ludo é exibida, **Then** a faixa de jogadores diz que se
   joga de 2 a 4 por mesa, com o computador completando lugares (nunca "1+ jogadores").
2. **Given** a ficha em 320 px, **Then** a descrição curta ocupa no máximo 2 linhas, termina numa
   frase completa e o texto completo fica disponível para leitores de tela.
3. **Given** a grade de jogos, **Then** a cor do Ludo é da paleta do app e não repete a cor dos jogos
   vizinhos.
4. **Given** uma partida em andamento, **When** o jogador abre "Como jogar", **Then** vê as regras
   resumidas (sair com 6, jogar de novo com 6, três 6 seguidos, captura, casas seguras, número exato
   para o centro, barreiras ligadas ou desligadas, quem começa, como vencer).

---

### User Story 5 - Mesas simultâneas de 2 a 4 jogadores (Priority: P3)

Com muita gente na sala, o host escolhe "mesas simultâneas": a central divide os jogadores em mesas
equilibradas de 2 a 4 lugares e todas jogam ao mesmo tempo. Quem não está jogando (ou já terminou)
escolhe qual mesa assistir. A tela do host mostra todas as mesas com o andamento de cada uma.

**Why this priority**: é decisão do dono (003 › FR-002a), mas só faz diferença com 5 ou mais pessoas;
com até 4, "uma mesa" já atende todos.

**Independent Test**: com 7 jogadores simulados, iniciar o modo "mesas simultâneas" e conferir a
divisão (uma mesa de 4 e uma de 3), as duas partidas correndo ao mesmo tempo, a troca de mesa pelos
espectadores e o fim da rodada quando as duas mesas terminam.

**Acceptance Scenarios**:

1. **Given** N jogadores (N ≥ 2) e o modo "mesas simultâneas", **When** o host inicia a rodada,
   **Then** formam-se mesas de 2 a 4 lugares, o menor número possível de mesas e com tamanhos que
   diferem em no máximo 1 (ex.: 5 → 3 + 2; 7 → 4 + 3; 9 → 3 + 3 + 3), com jogadores sorteados.
2. **Given** mesas simultâneas em andamento, **Then** a tela do host mostra cada mesa com as cores,
   os jogadores, de quem é a vez e quantas peças de cada cor já estão no centro.
3. **Given** um jogador cuja mesa terminou, **When** ele escolhe outra mesa na lista, **Then** passa a
   assistir a ela e pode trocar a qualquer momento (003 › FR-002b).
4. **Given** todas as mesas terminadas ou a rodada encerrada pelo host, **When** o host inicia a
   próxima rodada, **Then** as mesas são sorteadas de novo.
5. **Given** uma mesa terminada nas mesas simultâneas, **When** todos os humanos dela aceitam a
   revanche dentro da rodada, **Then** a mesa joga de novo com as regras do cenário 13 da US1.

### Edge Cases

- **Jogador desconecta no meio da partida**: a mesa espera; a vez dele fica parada, com o aviso
  "aguardando [nome]" para todos. Se ele volta em até 5 min, continua de onde parou (003 › FR-009).
  Depois de 5 min, passa a ser **pulado**: a vez dele passa sozinha; as peças dele ficam no tabuleiro
  e podem ser capturadas, mas não formam barreira. Se ele voltar depois, volta a jogar na próxima vez
  dele (a menos que o host tenha passado o lugar ao computador).
- **Desconexão numa partida em que ele é o único humano** (só computadores nos outros lugares): depois
  de 5 min, a partida é encerrada sem resultado (003 › FR-009).
- **Jogador sai ou é removido da sala no meio da partida**: passa a ser pulado na hora, as peças dele
  saem do tabuleiro (não capturam nem são capturadas) e a tela de todos informa o motivo. A partida
  continua com os demais; no placar, conta derrota para quem saiu.
- **Só resta um jogador ativo**: quando todos os outros lugares estão pulados ou vazios por saída e
  não há lugar do computador, o jogador que resta pode reivindicar a vitória; o host também pode
  encerrar a partida sem resultado.
- **Revanche depois de uma saída**: se alguém da partida saiu da sala, a revanche não começa (aviso
  "Um jogador desta mesa saiu da sala.") e o host inicia uma nova rodada com quem está presente.
- **Host encerra o jogo no meio**: todas as mesas terminam sem vencedor, nada conta no placar e todos
  voltam ao lobby.
- **Host perde a conexão ou fecha o app**: como em toda a central, a sala depende do host; os
  jogadores veem o aviso de conexão perdida e reconectam quando o host volta, sem dados sorteados nem
  jogadas aceitas enquanto isso.
- **Toques rápidos e duplos**: dois toques seguidos em "Jogar o dado" valem um só lançamento; dois
  toques em peças diferentes valem só a primeira jogada aceita pelo host.
- **Jogadas simultâneas**: se dois jogadores enviam ações quase ao mesmo tempo, o host aceita só a do
  jogador da vez.
- **6 sem jogada possível**: o jogador joga de novo mesmo sem ter movido; esse 6 conta para os três 6
  seguidos.
- **Captura de várias peças**: com barreiras desligadas, parar numa casa comum com duas ou mais peças
  do mesmo adversário manda todas para a base.
- **Casa de saída ocupada**: tirar uma peça da base para a própria casa de saída é sempre permitido
  com 6, mesmo com peça adversária nela (a casa é segura e as peças convivem), exceto quando há uma
  barreira (barreiras ligadas).
- **Menos de 2 participantes**: o host é avisado antes de iniciar; sem o computador (US3), o Ludo
  exige pelo menos 2 pessoas na mesa.
- **Mais de 4 pessoas no modo "uma mesa"**: o host marca no máximo 4 participantes; os demais
  assistem.
- **Celular de 320 px**: o tabuleiro inteiro aparece sem rolagem horizontal. As casas ficam menores
  que 44 px (exceção prevista na spec 003, Edge Cases, a justificar no plano), por isso a jogada nunca
  exige toque preciso numa casa: "Jogar o dado" e a escolha da peça são feitos por controles de pelo
  menos 44 px fora do tabuleiro (ex.: "Peça 2: andar 4", "Tirar peça da base"); tocar na peça no
  tabuleiro é só um atalho.
- **Paisagem baixa** (ex.: 740×360): o tabuleiro cabe inteiro na altura visível, sem rolar, com o
  dado, o indicador de vez e os controles de jogada ao lado dele.
- **Cores e acessibilidade**: as quatro cores se distinguem também por uma marca de forma em cada
  peça e na base (não só pela cor), legível em escala de cinza e com daltonismo; leitores de tela
  anunciam o número do dado, de quem é a vez, a jogada feita, capturas e peças que chegam ao centro.
- **Tema claro ou escuro** (feature 007, se já entregue): tabuleiro, casas seguras, reta final, peças,
  dado e destaques usam as cores do tema ativo, mantêm o nome de cada cor e o contraste nos dois
  temas; sem a 007, o jogo segue o tema escuro atual.
- **Reduzir movimento**: o dado mostra o número direto, a peça aparece direto na casa final e a peça
  capturada aparece direto na base; a última jogada continua informada em texto. Com movimento
  permitido, seguem as regras de animação da feature 008 quando ela existir.
- **Espectador entra no meio da partida**: vê o tabuleiro atual, o último número do dado e de quem é
  a vez, sem animar jogadas passadas e sem poder jogar.
- **Jogador que entra na sala durante a sessão**: assiste; entra numa mesa na próxima rodada (mesas
  simultâneas) ou quando o host o escolher (uma mesa).
- **Jogador parado na própria vez sem desconectar**: não há tempo-limite por jogada; o aviso de vez
  continua para todos e o host pode encerrar a partida (ver Out of Scope).

## Requirements *(mandatory)*

### Functional Requirements

#### Tabuleiro e regras

- **FR-001**: O jogo MUST usar o tabuleiro em cruz do Ludo com quatro cores, cada uma com uma base,
  uma casa de saída, uma reta final de 5 casas da própria cor e o centro comum; o trilho comum tem 52
  casas e cada peça percorre 51 delas a partir da sua casa de saída, entra na reta final e chega ao
  centro com exatamente 56 passos depois da casa de saída.
- **FR-002**: Cada jogador MUST ter quatro peças, todas na base no início (003 › FR-020).
- **FR-003**: Com 2 jogadores, as cores MUST ficar em cantos opostos; com 3, em três cantos; as cores
  de cada jogador são sorteadas pelo host na primeira partida de cada mesa (003 › FR-007a).
- **FR-004**: Quem começa MUST ser decidido por lançamento do dado de todos os participantes: começa
  o maior número; em empate no maior, só os empatados lançam de novo. A ordem segue em sentido
  horário a partir de quem começa (003 › FR-007a).
- **FR-005**: O dado MUST ter seis faces equiprováveis e MUST ser sorteado pelo host, nunca no
  aparelho do jogador; o resultado MUST aparecer para todos os jogadores, espectadores e o host
  (003 › FR-006, US6 cenário 3).
- **FR-006**: Uma peça MUST sair da base só com 6, indo para a casa de saída da sua cor
  (003 › Clarifications, Q8).
- **FR-007**: Com 6, o jogador MUST poder escolher entre tirar uma peça da base ou andar 6 casas com
  outra peça, e MUST jogar de novo depois; um 6 sem jogada possível também dá novo lançamento.
- **FR-008**: O terceiro 6 seguido do mesmo jogador MUST fazer a vez passar sem jogada com esse
  número; as jogadas feitas com os dois 6 anteriores continuam valendo.
- **FR-009**: Uma peça MUST andar exatamente o número tirado; na reta final, se o número for maior que
  as casas que faltam até o centro, essa peça MUST NOT se mover com esse número.
- **FR-010**: Quando nenhuma peça do jogador pode se mover com o número tirado, a vez MUST passar
  automaticamente (ou o jogador lança de novo, se foi 6), com o motivo visível para todos.
- **FR-011**: Quando só existe uma jogada possível, ou quando todas as jogadas possíveis levam ao
  mesmo resultado (ex.: tirar da base uma de várias peças), a jogada MUST ser feita automaticamente;
  com jogadas diferentes possíveis, o jogador MUST escolher.
- **FR-012**: Parar numa casa comum do trilho com peças de um adversário MUST mandar todas essas
  peças de volta para a base do adversário; nas casas seguras MUST NOT haver captura e peças de cores
  diferentes convivem na mesma casa.
- **FR-013**: As casas seguras MUST ser a casa de saída de cada cor e uma casa com estrela em cada
  braço do tabuleiro (8 no total), marcadas de forma visível sem depender só da cor (estrela nas
  casas com estrela; seta com a marca de forma da cor nas casas de saída).
- **FR-014**: A reta final e o centro MUST ser exclusivos da própria cor; ali nenhuma peça pode ser
  capturada.
- **FR-015**: A partida MUST terminar quando o primeiro jogador leva as quatro peças ao centro, com
  vitória dele; os demais participantes têm derrota. O resultado MUST mostrar quantas peças cada um
  tinha no centro.
- **FR-016**: Lançamento ou jogada fora da vez, com peça de outra cor, com peça que não pode se mover
  com o número tirado, ou com a partida terminada MUST ser recusado com mensagem curta em português,
  sem mudar o tabuleiro nem a vez (003 › FR-003).
- **FR-017**: O host MUST validar todas as ações e ser a única fonte do estado da partida; o Ludo não
  tem informação oculta, então jogadores, espectadores e host veem o mesmo tabuleiro.

#### Barreiras

- **FR-018**: Ao iniciar, o host MUST poder ligar a opção "Barreiras", desligada por padrão
  (003 › Clarifications, Q8); a opção vale para a partida inteira e para as revanches até o host
  mudá-la (para mudar, ele encerra o jogo e o inicia de novo, sem perder o placar da sessão), e MUST
  aparecer na tela de todos e em "Como jogar".
- **FR-019**: Com barreiras desligadas, as peças MUST passar normalmente por casas com duas ou mais
  peças da mesma cor.
- **FR-020**: Com barreiras ligadas, duas peças da mesma cor na mesma casa do trilho comum MUST formar
  uma barreira; nenhuma peça (de qualquer cor) pode passar por ela nem parar nela, inclusive ao sair da
  base para uma casa de saída ocupada por barreira; uma barreira não pode ser capturada.
- **FR-021**: A barreira MUST se desfazer assim que uma das suas peças sai da casa; peças de um
  jogador pulado MUST NOT formar barreira.

#### Mesas e base de partidas

- **FR-022**: O host MUST poder escolher entre "uma mesa" (ele marca de 2 a 4 participantes; os demais
  assistem) e "mesas simultâneas" (a central forma mesas de 2 a 4 lugares), e trocar de modo entre
  rodadas (003 › FR-002a).
- **FR-023**: Nas mesas simultâneas, a central MUST formar o menor número possível de mesas, com
  tamanhos de 2 a 4 que diferem em no máximo 1, sorteando os jogadores a cada rodada; a rodada termina
  quando todas as mesas terminam ou o host a encerra.
- **FR-024**: Espectadores MUST poder escolher qual mesa assistir e trocar a qualquer momento; quando
  a mesa assistida termina, veem o resultado e voltam à lista de mesas (003 › FR-002b).
- **FR-025**: A revanche MUST ser oferecida ao fim da partida nos dois modos (nas mesas simultâneas,
  dentro da rodada); ela começa quando todos os humanos da mesa aceitam, mantém as cores e começa o
  jogador seguinte, em sentido horário, a quem começou antes (003 › FR-007, FR-007a). Se alguma
  pessoa da partida saiu da sala, a revanche MUST ser recusada com aviso e o host inicia uma nova
  rodada; quem teve o lugar passado ao computador volta ao seu lugar na revanche.
- **FR-026**: Reconexão e saída MUST seguir a spec 003 › FR-009 e Edge Cases: a mesa espera até 5 min;
  depois o jogador é pulado; quem sai ou é removido é pulado na hora e as peças dele saem do
  tabuleiro; contra só computadores, depois de 5 min a partida é encerrada sem resultado; quando só
  resta um lugar ativo, esse jogador pode reivindicar a vitória.
- **FR-027**: O placar da sessão MUST contar vitória para quem vence e derrota para os demais
  participantes humanos, inclusive para quem saiu no meio; partidas que começaram com algum lugar do
  computador contam só em "vs. computador"; uma partida entre pessoas em que o host passou um lugar
  ao computador no meio continua contando entre pessoas, com derrota para o dono original do lugar e,
  se o computador vencer, derrota para todas as pessoas; partidas encerradas pelo host ou sem
  resultado e demonstrações não contam (003 › FR-008).
- **FR-028**: Esta feature MUST NOT exigir mudança nas regras do Bingo, do Jogo da Velha nem dos
  outros jogos (constituição, princípio III); se a base de partidas precisar aceitar mesas de 2 a 4
  lugares, o ajuste MUST ser genérico e manter os jogos existentes funcionando sem alteração.

#### Computador

- **FR-029**: O host MUST poder completar lugares livres de uma mesa com o computador nos níveis
  fácil, médio ou difícil (nível por lugar); um jogador sozinho MUST poder jogar contra 1 a 3
  computadores; o host MUST poder passar ao computador o lugar de quem saiu ou foi pulado, até o fim
  da partida.
- **FR-030**: O computador MUST fazer só jogadas legais, usando o mesmo dado sorteado pelo host, e
  MUST concluir cada jogada em até 2 s no aparelho host de referência (003 › FR-010c).
- **FR-031**: Os níveis MUST ser ordenados: em séries automáticas de pelo menos 400 partidas de 2
  lugares, o difícil vence o fácil em pelo menos 65% das partidas, e o difícil vence o médio e o médio
  vence o fácil em pelo menos 55% (limites menores que os 70% da 003 › FR-010c porque o dado domina o
  resultado no Ludo).
- **FR-032**: Nos níveis médio e difícil, o computador MUST preferir, entre as jogadas legais, capturar
  peças adversárias, chegar ao centro ou a casas seguras e tirar peças da base, a jogadas sem esses
  efeitos; o fácil escolhe com mais variedade e pode deixar de capturar.
- **FR-033**: O host MUST poder iniciar na tela dele uma demonstração só com computadores (2 a 4
  lugares, nível por lugar), que não conta no placar (003 › FR-010d).

#### Tela, acessibilidade e catálogo

- **FR-034**: Cada aparelho MUST mostrar o tabuleiro, a cor de cada jogador, de quem é a vez, o último
  número do dado, as peças que podem se mover com esse número e uma linha com a última jogada (ex.:
  "Azul tirou 6 e saiu da base", "Laranja capturou uma peça do Verde").
- **FR-035**: Em telas a partir de 320 px de largura e em paisagem baixa, o tabuleiro MUST aparecer
  inteiro, sem rolagem horizontal; "Jogar o dado" e a escolha da peça MUST estar disponíveis em
  controles de pelo menos 44 px fora do tabuleiro, sem exigir toque preciso numa casa.
- **FR-036**: As quatro cores MUST se distinguir também por uma marca de forma; número do dado, vez,
  jogadas, capturas e chegadas ao centro MUST ser anunciados a leitores de tela.
- **FR-037**: Tabuleiro, peças, dado e destaques MUST usar as cores do tema do app (sem cores fixas
  próprias do jogo), funcionando no tema escuro atual e no tema claro quando a feature 007 existir,
  com as cores das peças distinguíveis entre si e do tabuleiro (007 › FR-014).
- **FR-038**: O lançamento do dado, o deslocamento da peça e a captura MUST ser animações curtas que
  não atrasam a próxima ação, MUST mostrar sempre o número e a posição oficiais do host e MUST NOT
  rodar com "reduzir movimento" ligado; quando a feature 008 existir, MUST usar os movimentos
  nomeados "rolar dado", "deslocar peça" e "capturar" e os limites de duração dela.
- **FR-039**: O jogo MUST ter tela "Como jogar" com as regras resumidas em português, indicando se as
  barreiras estão ligadas (003 › FR-010).
- **FR-040**: A ficha do catálogo MUST ter nome genérico, ícone e arte próprios, faixa de jogadores
  escrita para o jogo, descrição curta (uma frase, até 2 linhas em 320 px) e uma cor de bloco da
  paleta diferente das dos jogos vizinhos (feature 006, FR-004 a FR-006).
- **FR-041**: O vencedor MUST ver o mascote "comemorando", como nos demais jogos de turno (feature
  006, FR-015); "Jogar o dado" MUST usar a mesma vibração curta dos botões principais da 006.

### Key Entities

- **Partida de Ludo**: lugares da mesa (2 a 4) com sua cor, posição de cada uma das 16 peças possíveis
  (base, casa do trilho, casa da reta final ou centro), lugar da vez, último número do dado, contagem
  de 6 seguidos do lugar da vez, opção de barreiras, situação de cada lugar (ativo, aguardando
  reconexão, pulado, saiu, computador) e resultado (vencedor, motivo, peças no centro de cada lugar).
- **Lugar**: uma das quatro cores, ocupada por uma pessoa ou pelo computador (com nível); define a
  base, a casa de saída e a reta final.
- **Lançamento**: lugar que lançou e número sorteado pelo host (1 a 6).
- **Jogada**: lugar, peça escolhida (1 a 4) e efeito (sair da base, andar N casas, captura, chegada
  ao centro) ou passe automático.
- **Casa segura**: casa de saída de cada cor e casas com estrela.
- **Barreira**: duas peças da mesma cor numa casa do trilho comum, só com a opção ligada.
- **Nível do computador**: fácil, médio ou difícil.
- **Ficha do catálogo**: nome, ícone, faixa de jogadores, descrição curta, descrição completa e cor
  de bloco.
- Reaproveitadas da base de partidas: **Mesa** (agora com 2 a 4 lugares), **Placar da sessão**,
  espectadores (003 › Key Entities).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Um número do dado e cada jogada aparecem nos aparelhos dos jogadores, dos espectadores e
  na tela do host em menos de 1 s na rede local.
- **SC-002**: 100% das ações ilegais dos casos de teste (fora da vez, peça de outra cor, sair da base
  sem 6, passar do centro, passar ou parar numa barreira com barreiras ligadas, partida terminada) são
  recusadas e 100% das legais aceitas.
- **SC-003**: 100% das situações de teste com dados programados têm o resultado correto: saída só com
  6, jogada extra com 6, perda da vez no terceiro 6, captura simples e múltipla, casas seguras, número
  exato para o centro, passe automático, jogada automática única, barreiras ligadas e desligadas, fim
  da partida com a quarta peça no centro.
- **SC-004**: Em 60.000 lançamentos do dado pelo host, cada face sai entre 15,7% e 17,7% das vezes, e
  nenhum teste encontra número de dado vindo do aparelho de um jogador.
- **SC-005**: O computador cumpre, em 100% das séries de teste, o FR-030 (só jogadas legais e até 2 s
  por jogada no aparelho host de referência) e a ordenação dos níveis do FR-031.
- **SC-006**: Uma pessoa que já usou o Jogo da Velha começa uma partida de Ludo com 4 lugares em menos
  de 1 min a partir de Criar sala.
- **SC-007**: Em 320 px, 360 px e paisagem baixa (740×360), o tabuleiro aparece inteiro sem rolagem
  horizontal e todos os controles de jogada têm pelo menos 44 px.
- **SC-008**: Com 8 jogadores no modo "mesas simultâneas", as 2 mesas de 4 correm ao mesmo tempo com
  dados e jogadas aparecendo em menos de 1 s.
- **SC-009**: Em séries automáticas de pelo menos 400 partidas só com computadores (2, 3 e 4
  lugares, barreiras ligadas e desligadas), 100% terminam com um vencedor, sem partida travada.
- **SC-010**: O Bingo, o Jogo da Velha e os demais jogos já entregues continuam passando em todos os
  seus testes automáticos, sem mudança nas suas regras.
- **SC-011**: Em 2 aparelhos reais, o dono joga partidas de Ludo entre pessoas e com computadores
  completando lugares até 4, com barreiras desligadas e ligadas, incluindo revanche, reconexão (sair e
  voltar), passar o lugar de quem saiu ao computador e encerrar no meio, e aprova o jogo antes de ele
  ser marcado como concluído (003 › SC-006).

## Assumptions

- **Computador incluído nesta feature**: a spec 003 deixou "completar lugares vazios com o computador"
  para uma etapa futura; esta spec o inclui (US3) porque o Ludo com 4 lugares quase sempre tem
  lugares vazios e porque permite validar partidas de 4 em 2 aparelhos. É uma história separada, de
  prioridade P2, que pode ficar para depois sem afetar a US1. Mantém os três níveis do resto da
  central para não criar uma tela de escolha diferente.
- **Ordenação dos níveis**: como o dado pesa muito no Ludo, os 70% da 003 › FR-010c não são
  alcançáveis de forma confiável; a ordenação usa 65% (difícil × fácil) e 55% (entre níveis
  vizinhos), em séries de pelo menos 400 partidas de 2 lugares.
- **Placar com computador**: qualquer partida que começa com pelo menos um lugar do computador conta
  só em "vs. computador" para as pessoas da mesa, mesmo com várias pessoas; assim o placar entre
  pessoas só reflete partidas montadas entre pessoas. Um lugar passado ao computador no meio da
  partida (substituto de quem saiu ou foi pulado) não muda essa contagem (FR-027).
- **Geometria do tabuleiro**: tabuleiro em cruz tradicional, trilho comum de 52 casas, reta final de 5
  casas por cor e centro; casas seguras são as 4 casas de saída e 4 casas com estrela (uma por braço,
  na posição tradicional, definida no plano). Peça que sai da base vai para a casa de saída, sem andar
  além dela.
- **Captura sem bônus**: capturar uma peça ou chegar ao centro não dá lance extra nem casas extras
  (variante comum que o dono não pediu); só o 6 dá novo lançamento.
- **Sorteio de quem começa**: os lançamentos desse sorteio não movem peças, não dão novo lançamento e
  não contam para os três 6 seguidos; quem vence o sorteio faz o primeiro lançamento da partida.
- **Terceiro 6**: perde-se só a vez; a peça movida com os 6 anteriores não volta para a base.
- **Barreiras ligadas**: valem para todas as cores, inclusive a dona da barreira; uma barreira na
  casa de saída impede tirar peça da base enquanto existir; peças do mesmo jogador não podem formar
  pilha de 3 numa casa do trilho com barreiras ligadas (não se pode parar numa barreira).
- **Barreiras desligadas**: parar numa casa comum com várias peças do mesmo adversário captura todas.
- **Jogada automática**: com uma só jogada possível (ou todas equivalentes), ela é feita sozinha para
  manter o ritmo de 4 jogadores; o jogador continua tocando em "Jogar o dado" em todo lançamento.
- **Fim da partida**: termina com o primeiro a levar as 4 peças ao centro; não há disputa pelas
  demais colocações.
- **Revanche**: mantém as cores e roda quem começa em sentido horário, que é a forma de "inverter
  quem começa" (003 › FR-007a) com mais de dois lugares.
- **Saída no meio**: as peças de quem sai deixam o tabuleiro, para que não fiquem como obstáculo ou
  alvo sem dono; peças de quem está só desconectado ou pulado ficam, porque ele pode voltar.
- **Cores dos lugares**: quatro cores com nomes fixos — Laranja, Amarelo, Verde e Azul —, as duas
  primeiras da paleta da marca (feature 004) e as outras duas definidas como cores de peça do tema
  (feature 007), cada uma com uma marca de forma; os valores exatos ficam no plano.
- **Cor de bloco no catálogo**: amarelo-sol (`sun`). Pela ordem do catálogo (Bingo, Jogo da Velha,
  009 a 019) os vizinhos são Sudoku (menta), Dominó (creme) e Xadrez (laranja); a tabela completa
  está em `specs/ROADMAP-007-019.md` (revisão entre specs; antes, creme).
- **Interface**: reaproveita a interface comum de partidas da etapa 1 (lista de mesas, indicador de
  vez, revanche, placar, espectadores, demonstração), ampliada para mesas de 2 a 4 lugares.
- **Persistência**: placar só enquanto a sala existir, como o resto da central.
- **Temas e animações**: as features 007 (tema claro/escuro) e 008 (animações) podem ser entregues
  antes ou depois desta; o jogo usa as cores do tema e respeita "reduzir movimento" desde já, sem
  depender delas.
- **Dependência de outros jogos**: a ordem da 003 coloca o Dominó antes do Ludo; o Dominó (feature
  017) é o dono do ajuste genérico de mesas de 2 a 4 lugares e é entregue antes; o Ludo o reaproveita
  e acrescenta só o computador misto, a reivindicação pelo último ativo e a revanche que roda quem
  começa (revisão entre specs, `specs/ROADMAP-007-019.md`).
- **Versão**: o jogo entra numa versão MINOR do app, definida no plano; não muda identificadores de
  rede nem de armazenamento.

## Out of Scope

- Variantes de regra: sair da base com 1, bônus por captura ou por chegar ao centro, dois dados,
  partidas em duplas, peça que volta à base no terceiro 6, tabuleiros para 5 ou 6 jogadores.
- Disputa das colocações depois do vencedor.
- Tempo-limite por jogada ou relógio; pular a vez de um jogador presente mas parado.
- Mais de 4 jogadores numa mesma mesa.
- Modo "quem ganha fica" (o dono definiu "uma mesa" e "mesas simultâneas" para o Ludo).
- Histórico permanente de partidas, ranking entre sessões ou contas.
- Desfazer jogada, dicas ou sugestão de jogada para humanos.
- Os demais jogos do catálogo da spec 003, cada um com seu próprio ciclo.
