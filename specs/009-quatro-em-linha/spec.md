# Feature Specification: Quatro em Linha

**Feature Branch**: `009-quatro-em-linha`

**Created**: 2026-12-06

**Status**: Draft

**Input**: User description: "Quatro em Linha (nome genérico), 2 jogadores, grade 7×6 com gravidade,
conforme a US2 e a US8 da spec 003 (computador fácil/médio/difícil). Construído sobre a base de
partidas existente (3 modos etc.)." Continuação da pendência P9 (etapa 2 da
[spec 003](../003-jogos-classicos/spec.md)).

## Visão geral

O Quatro em Linha é o segundo jogo de duas pessoas da central, depois do Jogo da Velha. Cada
jogador solta peças da sua cor numa grade vertical de 7 colunas por 6 linhas; a peça cai até a
casa livre mais baixa da coluna. Vence quem formar primeiro quatro peças da sua cor em linha
(horizontal, vertical ou diagonal); com a grade cheia e sem vencedor, é empate.

O jogo usa **toda** a base de partidas entregue na 3.1.0 (três modos de formar partidas, mesas
simultâneas, espectadores, revanche, reconexão de 5 min, placar da sessão, computador em três
níveis e demonstração computador × computador). Esta feature acrescenta só as regras, o
computador, a tela do tabuleiro e a ficha do catálogo.

## Decisões do dono do produto (herdadas da spec 003)

Todas já respondidas nas *Clarifications* e nos requisitos da
[spec 003](../003-jogos-classicos/spec.md); nenhuma dúvida nova foi aberta.

- **Nome e arte** (003 › Visão geral, Assumptions › Direitos): nome genérico "Quatro em Linha",
  sem marcas comerciais; arte e textos próprios.
- **Regras** (003 › FR-012, US2 cenário 2): grade 7 colunas × 6 linhas com gravidade; vitória com
  quatro em linha horizontal, vertical ou diagonal; empate com a grade cheia; coluna cheia recusa a
  jogada.
- **Três modos** (003 › Clarifications, Q1; FR-010a): mesas simultâneas, escolha do host e quem
  ganha fica, à escolha do host e trocáveis entre rodadas.
- **Quem começa** (003 › FR-007a): na primeira partida de cada mesa o host sorteia as cores; começa
  a **primeira cor**; na revanche, inverte-se quem começa.
- **Computador** (003 › Clarifications, Q3; US8; FR-010c; FR-010d): fácil, médio e difícil, só
  jogadas legais, resposta em até 2 s no aparelho host de referência, níveis ordenados (≥ 70% das
  partidas decididas), demonstração computador × computador na tela do host, fora da fila do "quem
  ganha fica".
- **Reconexão** (003 › FR-009): até 5 min; depois, o adversário pode reivindicar a vitória; contra o
  computador, a partida é encerrada sem resultado.
- **Placar** (003 › FR-008): vitórias, derrotas e empates entre jogadores; "vs. computador"
  separado; demonstrações não contam.
- **Ordem de entrega** (003 › Assumptions): o Quatro em Linha é a etapa logo depois da etapa 1 e
  ganha seu próprio ciclo de plano e tarefas.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Partida de Quatro em Linha entre duas pessoas (Priority: P1)

O host cria uma sala de Quatro em Linha, escolhe o modo de formar partidas e inicia a rodada. Cada
jogador vê no celular a grade 7×6, sabe qual é a sua cor e de quem é a vez. Na sua vez, toca numa
coluna e a peça cai até a casa livre mais baixa; o adversário vê a jogada em menos de 1 s. Quando
alguém forma quatro em linha, a vitória é anunciada com as quatro peças destacadas em todos os
aparelhos; com a grade cheia sem vencedor, é empate.

**Why this priority**: é o jogo em si. Sem esta história não há nada para entregar; com ela, o jogo
já funciona nos três modos, porque a base de partidas é reaproveitada.

**Independent Test**: com host e dois jogadores, iniciar o Quatro em Linha no modo "escolha do
host", jogar uma partida até a vitória e outra até a grade cheia, conferindo gravidade, recusa de
coluna cheia, recusa de jogada fora da vez, destaque da linha vencedora e anúncio do empate.

**Acceptance Scenarios**:

1. **Given** uma sala com dois ou mais jogadores e o Quatro em Linha escolhido, **When** o host
   inicia a rodada, **Then** cada jogador vê se está jogando (com qual cor e contra quem) ou
   assistindo, e a primeira cor sorteada começa.
2. **Given** a vez de um jogador e uma coluna com casas livres, **When** ele toca em qualquer ponto
   dessa coluna, **Then** a peça ocupa a casa livre mais baixa da coluna e a vez passa ao
   adversário.
3. **Given** uma coluna cheia (6 peças), **When** o jogador da vez toca nela, **Then** a jogada é
   recusada com a mensagem "Coluna cheia.", a grade não muda e a vez continua com ele.
4. **Given** a vez do adversário, **When** um jogador toca numa coluna, **Then** nada é jogado e
   ele vê que não é a sua vez.
5. **Given** uma jogada que forma quatro peças da mesma cor em linha horizontal, vertical ou em
   qualquer das duas diagonais, **Then** a partida termina com vitória dessa cor e as peças
   alinhadas ficam destacadas em todos os aparelhos (jogadores, espectadores e host).
6. **Given** uma jogada que forma ao mesmo tempo mais de uma linha (ou uma linha de 5 ou mais
   peças), **Then** todas as peças alinhadas da cor vencedora ficam destacadas.
7. **Given** a 42ª peça colocada sem nenhuma linha de quatro, **Then** a partida termina em empate
   ("grade cheia").
8. **Given** uma partida terminada nos modos "escolha do host" ou "mesas simultâneas", **When** os
   dois aceitam a revanche, **Then** começa uma nova partida em que quem começou antes não começa.
9. **Given** o modo "quem ganha fica", **When** a partida termina com vencedor, **Then** o vencedor
   permanece e o próximo da fila entra automaticamente; em empate, os dois vão para o fim da fila.
10. **Given** uma partida terminada, **When** o vencedor olha a tela, **Then** vê o mascote
    "comemorando", como no Jogo da Velha.

---

### User Story 2 - Jogar contra o computador (Priority: P1)

Quem está sem adversário (sozinho na sala, sobra no modo "mesas simultâneas", espectador no modo
"escolha do host" ou quem espera na fila) escolhe jogar contra o computador no nível fácil, médio
ou difícil. O host também pode abrir na tela dele uma demonstração computador × computador.

**Why this priority**: o dono decidiu que todo jogo de duas pessoas tem computador (003 ›
Clarifications, Q3); é o que permite jogar sozinho e resolve números ímpares, e é entregue junto com
o jogo (003 › Assumptions › Ordem de entrega).

**Independent Test**: com um só jogador na sala, jogar uma partida completa contra o computador em
cada nível; rodar séries automáticas de partidas entre os níveis e conferir legalidade, tempo de
resposta e ordenação.

**Acceptance Scenarios**:

1. **Given** um jogador sozinho na sala, **When** escolhe jogar contra o computador e o nível,
   **Then** a partida começa sem outro aparelho.
2. **Given** qualquer nível, **When** é a vez do computador, **Then** ele faz só jogadas legais e
   responde em até 2 s no aparelho host de referência.
3. **Given** os níveis médio e difícil, **When** o computador tem uma vitória imediata disponível,
   **Then** ele a completa; **When** o adversário ameaça vencer na jogada seguinte numa única coluna
   e o computador não pode vencer de imediato, **Then** ele bloqueia essa coluna.
4. **Given** o nível fácil, **Then** ele joga de forma que um iniciante vença com frequência (não
   bloqueia de propósito todas as ameaças), mas continua fazendo só jogadas legais.
5. **Given** séries automáticas de partidas, **Then** o difícil vence o médio e o médio vence o
   fácil em pelo menos 70% das partidas decididas.
6. **Given** a tela do host, **When** o host abre a demonstração e escolhe o nível de cada lado,
   **Then** a partida computador × computador roda na tela dele e não conta no placar.
7. **Given** uma partida contra o computador terminada, **Then** o resultado aparece no placar da
   sessão separado ("vs. computador").

---

### User Story 3 - Ficha no catálogo e "Como jogar" (Priority: P2)

O Quatro em Linha aparece em Criar sala com nome, ícone e arte próprios, uma faixa de jogadores
escrita para ele, uma descrição curta e uma cor de bloco da paleta. Dentro do jogo, "Como jogar"
resume as regras em poucos tópicos.

**Why this priority**: é o que faz o jogo ser encontrado e entendido por quem nunca jogou; não
bloqueia a partida, que pode ser testada sem a ficha final.

**Independent Test**: abrir Criar sala em 320 px e conferir a ficha (faixa de jogadores, descrição
em até 2 linhas, cor diferente dos vizinhos); abrir "Como jogar" durante uma partida.

**Acceptance Scenarios**:

1. **Given** Criar sala, **When** a ficha do Quatro em Linha é exibida, **Then** a faixa de
   jogadores diz que se joga em duplas por mesa ou contra o computador (nunca "1+ jogadores").
2. **Given** a ficha em 320 px, **Then** a descrição curta ocupa no máximo 2 linhas, termina numa
   frase completa e o texto completo fica disponível para leitores de tela.
3. **Given** a grade de jogos, **Then** a cor do Quatro em Linha é da paleta do app e não repete a
   cor dos jogos vizinhos.
4. **Given** uma partida em andamento, **When** o jogador abre "Como jogar", **Then** vê as regras
   resumidas (gravidade, quatro em linha nas quatro direções, coluna cheia, empate com a grade
   cheia, quem começa).

### Edge Cases

- **Jogador desconecta no meio da partida**: a mesa espera; se ele volta em até 5 min, a partida
  continua de onde parou; depois disso, o adversário pode reivindicar a vitória (003 › FR-009).
  Contra o computador, depois de 5 min a partida é encerrada sem resultado.
- **Jogador sai ou é removido da sala no meio da partida**: vitória do adversário, com o motivo na
  tela (003 › Edge Cases).
- **Host encerra o jogo no meio**: todas as mesas terminam sem vencedor, nada conta no placar e
  todos voltam ao lobby.
- **Host perde a conexão ou fecha o app**: como em toda a central, a sala depende do host; os
  jogadores veem o aviso de conexão perdida e reconectam quando o host volta, sem jogadas aceitas
  enquanto isso.
- **Toques rápidos e duplos**: dois toques seguidos na mesma coluna durante a vez valem uma só
  jogada; o segundo é recusado como "fora da vez".
- **Jogadas simultâneas**: se os dois jogadores enviam jogadas quase ao mesmo tempo, o host aceita
  só a do jogador da vez.
- **Celular de 320 px**: a grade inteira aparece sem rolagem horizontal; cada coluna é um alvo de
  toque de pelo menos 44 px de largura que ocupa toda a altura da grade, então não é preciso tocar
  numa casa pequena.
- **Paisagem baixa** (ex.: 740×360): a grade cabe inteira na altura visível, sem rolar, com o
  indicador de vez visível; as casas podem ficar mais baixas que 44 px, mas a coluna continua sendo
  o alvo de toque e mantém pelo menos 44 px de largura.
- **Cores e acessibilidade**: as duas cores de peça se distinguem também por uma marca de forma
  (não só pela cor), legível em escala de cinza e com daltonismo; leitores de tela anunciam a coluna
  tocada, a casa onde a peça caiu e a jogada do adversário.
- **Tema claro ou escuro** (feature 007): grade, peças, destaque da vitória e indicador de vez
  usam as cores do tema ativo e mantêm o contraste nos dois temas, seja a 007 entregue antes ou
  depois deste jogo (a 007 adapta só os jogos que já existem, então o jogo precisa funcionar nos
  dois temas sozinho); sem a 007, o jogo segue o tema escuro atual.
- **Reduzir movimento**: a queda da peça e o destaque da vitória aparecem sem movimento (a peça
  surge direto na casa final); com movimento permitido, seguem as regras de animação da feature 008
  quando ela existir.
- **Espectador entra no meio da partida**: vê a grade atual e de quem é a vez, sem poder jogar.
- **Jogador que entra na sala durante a sessão**: no "quem ganha fica" vai para o fim da fila; nas
  mesas simultâneas, entra na próxima rodada.

## Requirements *(mandatory)*

### Functional Requirements

#### Regras

- **FR-001**: O jogo MUST usar uma grade de 7 colunas × 6 linhas, vazia no início, com duas cores de
  peça, uma por jogador (003 › FR-012).
- **FR-002**: Uma jogada MUST ser a escolha de uma coluna; a peça MUST ocupar a casa livre mais
  baixa dessa coluna.
- **FR-003**: Jogada numa coluna cheia, fora da vez, com a partida terminada ou numa coluna
  inexistente MUST ser recusada com mensagem curta em português, sem mudar a grade nem a vez.
- **FR-004**: A partida MUST terminar com vitória quando uma jogada forma quatro ou mais peças da
  mesma cor em linha horizontal, vertical ou diagonal (nas duas diagonais); todas as peças da cor
  vencedora que fazem parte de uma linha formada por essa jogada MUST ser informadas para destaque.
- **FR-005**: A partida MUST terminar em empate quando as 42 casas estão ocupadas sem vitória.
- **FR-006**: Começa a primeira cor; na primeira partida de cada mesa as cores são sorteadas pelo
  host e, na revanche, quem começou antes não começa (003 › FR-007a).
- **FR-007**: O host MUST validar todas as jogadas e ser a única fonte do estado da partida (003 ›
  FR-003); o jogo não tem informação oculta, então jogadores, espectadores e host veem a mesma
  grade.
- **FR-008**: O resultado MUST informar o vencedor (ou empate) e o motivo ("quatro em linha" ou
  "grade cheia"), além dos motivos comuns da base (desistência, vitória reivindicada, partida
  encerrada).

#### Base de partidas (reaproveitada)

- **FR-009**: O jogo MUST funcionar nos três modos de formar partidas (mesas simultâneas, escolha do
  host, quem ganha fica), com espectadores, revanche, reconexão de 5 min, desistência, encerramento
  pelo host e placar da sessão exatamente como no Jogo da Velha (003 › FR-002, FR-002b, FR-007,
  FR-008, FR-009, FR-010a).
- **FR-010**: Esta feature MUST NOT exigir mudança nas regras do Jogo da Velha nem do Bingo
  (constituição, princípio III); se a base de partidas precisar de um ajuste genérico, ele MUST
  manter o Jogo da Velha funcionando sem alteração.

#### Computador

- **FR-011**: O jogo MUST oferecer adversário computador nos níveis fácil, médio e difícil, que só
  faz jogadas legais e responde em até 2 s no aparelho host de referência (003 › FR-010c).
- **FR-012**: Nos níveis médio e difícil, o computador MUST completar uma vitória imediata quando
  houver e, não havendo, MUST bloquear uma vitória imediata do adversário quando ela depender de uma
  única coluna.
- **FR-013**: O nível fácil MUST permitir vitórias frequentes de iniciantes: não completa nem
  bloqueia todas as vitórias imediatas e varia as jogadas.
- **FR-014**: Os níveis MUST ser ordenados: em séries de partidas automáticas, o difícil vence o
  médio e o médio vence o fácil em pelo menos 70% das partidas decididas.
- **FR-015**: O computador MUST jogar com variedade (não repetir sempre a mesma partida contra as
  mesmas jogadas), usando apenas o sorteio do host.
- **FR-016**: O host MUST poder iniciar a demonstração computador × computador na tela dele,
  escolhendo o nível de cada lado; ela não conta no placar (003 › FR-010d, FR-008).

#### Tela e catálogo

- **FR-017**: Cada aparelho MUST mostrar a grade, a cor de cada jogador, de quem é a vez e, ao fim, o
  resultado com as peças vencedoras destacadas.
- **FR-018**: Em telas a partir de 320 px de largura e em paisagem baixa, a grade MUST aparecer
  inteira, sem rolagem horizontal; cada coluna MUST ser um alvo de toque de pelo menos 44 px de
  largura que ocupa toda a altura da grade; botões fora da grade MUST manter pelo menos 44 px.
- **FR-019**: As duas cores de peça MUST se distinguir também por uma marca de forma, e a vez, a
  coluna tocada, a casa ocupada e o resultado MUST ser anunciados a leitores de tela.
- **FR-020**: Grade, peças e destaques MUST usar as cores do tema do app (sem cores fixas próprias
  do jogo), funcionando no tema escuro atual e no tema claro quando a feature 007 existir, em
  qualquer ordem de entrega das duas features, com cada peça em contraste ≥ 3:1 com a casa nos
  dois temas e as duas peças distinguíveis entre si também pela marca de forma (FR-019; 007 ›
  FR-014).
- **FR-021**: A queda da peça e o destaque da vitória MUST ser animações curtas que não atrasam a
  próxima jogada e MUST NOT rodar com "reduzir movimento" ligado; quando a feature 008 existir,
  MUST seguir as regras de animação dela.
- **FR-022**: O jogo MUST ter tela "Como jogar" com as regras resumidas em português (003 ›
  FR-010).
- **FR-023**: A ficha do catálogo MUST ter nome genérico, ícone e arte próprios, faixa de jogadores
  escrita para o jogo, descrição curta (uma frase, até 2 linhas em 320 px) e uma cor de bloco da
  paleta diferente das dos jogos vizinhos (feature 006, FR-004 a FR-006).
- **FR-024**: O vencedor MUST ver o mascote "comemorando", como nos demais jogos de turno (feature
  006, FR-015).

### Key Entities

- **Partida de Quatro em Linha**: grade 7×6 (cada casa vazia ou com a cor de um assento), assento da
  vez, número de peças jogadas, última jogada (coluna e casa) e resultado (vencedor ou empate,
  motivo e peças vencedoras).
- **Jogada**: assento que joga e coluna escolhida (1 a 7, da esquerda para a direita).
- **Assento**: uma das duas cores; o primeiro assento começa.
- **Nível do computador**: fácil, médio ou difícil.
- **Ficha do catálogo**: nome, ícone, faixa de jogadores, descrição curta, descrição completa e cor
  de bloco.
- Reaproveitadas sem mudança da base de partidas: **Mesa**, **Placar da sessão**, **Fila** (003 ›
  Key Entities).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Uma jogada aparece no aparelho do adversário, dos espectadores e na tela do host em
  menos de 1 s na rede local.
- **SC-002**: 100% das jogadas ilegais dos casos de teste (coluna cheia, fora da vez, partida
  terminada, coluna inexistente) são recusadas e 100% das legais são aceitas.
- **SC-003**: 100% das posições de teste de vitória (horizontal, vertical, as duas diagonais, linhas
  nas bordas da grade, linhas de 5+ e linhas duplas) e de empate com a grade cheia têm o resultado e
  as peças destacadas corretos.
- **SC-004**: O computador cumpre o FR-010c da spec 003 em 100% das séries de teste: só jogadas
  legais, resposta em até 2 s no aparelho host de referência, difícil > médio > fácil em pelo menos
  70% das partidas decididas, e médio/difícil completam vitórias imediatas e bloqueiam ameaças
  imediatas em 100% das posições de teste.
- **SC-005**: Uma pessoa que já usou o Jogo da Velha começa uma partida de Quatro em Linha em menos
  de 1 min a partir de Criar sala.
- **SC-006**: Em 320 px, 360 px e paisagem baixa (740×360), a grade aparece inteira sem rolagem
  horizontal e cada coluna tem pelo menos 44 px de largura.
- **SC-007**: Com 8 jogadores no modo "mesas simultâneas", as 4 partidas correm ao mesmo tempo com
  jogadas aparecendo em menos de 1 s.
- **SC-008**: O Jogo da Velha e o Bingo continuam passando em todos os seus testes automáticos, sem
  mudança nas suas regras.
- **SC-009**: Em 2 aparelhos reais, o dono joga partidas de Quatro em Linha entre pessoas e contra o
  computador nos três níveis, incluindo revanche, "quem ganha fica", reconexão (sair e voltar) e
  encerrar no meio, e aprova o jogo antes de ele ser marcado como concluído (003 › SC-006).

## Assumptions

- **Cores das peças**: as duas cores vêm da paleta da marca (feature 004): laranja e amarelo-sol.
  Os nomes exibidos dos assentos são "Laranja" e "Amarelo"; a primeira cor (que começa) é a
  laranja. A marca de forma que diferencia as peças além da cor é escolhida no plano.
- **Cor de bloco no catálogo**: menta, porque os vizinhos atuais usam amarelo (Bingo) e
  laranja (Jogo da Velha); o plano confirma a ordem do catálogo.
- **Toque**: um toque na coluna solta a peça direto, como o Jogo da Velha marca a casa com um
  toque; não há passo de confirmação, porque o alvo (a coluna inteira) é grande. Antes de tocar,
  a próxima casa livre de cada coluna pode ser sugerida visualmente.
- **Força do computador**: o difícil não precisa jogar de forma perfeita (o jogo é resolvido a favor
  de quem começa, e o cálculo perfeito não caberia em 2 s num celular); basta cumprir a ordenação
  de 70% e o FR-012. Os critérios usam o aparelho host de referência já usado na etapa 1.
- **Interface**: reaproveita a interface comum de partidas da etapa 1 (lista de mesas, indicador de
  vez, revanche, fila, placar, demonstração), mudando só o tabuleiro e a ficha do jogo.
- **Persistência**: placar só enquanto a sala existir, como o resto da central.
- **Temas e animações**: as features 007 (tema claro/escuro) e 008 (animações) podem ser entregues
  antes ou depois desta; o jogo usa as cores do tema e respeita "reduzir movimento" desde já, sem
  depender delas.
- **Versão**: o jogo entra numa versão MINOR do app, definida no plano (a 3.3.0 e a 3.4.0 são das features 007
  e 008, então esta usa a próxima MINOR livre); não muda identificadores de rede nem de armazenamento.

## Out of Scope

- Variantes de regra (grades de outros tamanhos, "cinco em linha", tirar peças de baixo, jogadas
  com tempo-limite ou relógio).
- Partidas com mais de dois jogadores numa mesma grade.
- Histórico permanente de partidas, ranking entre sessões ou contas.
- Desfazer jogada.
- Dicas ou sugestão de jogada para humanos.
- Os demais jogos do catálogo da spec 003, cada um com seu próprio ciclo.
