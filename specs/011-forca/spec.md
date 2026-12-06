# Feature Specification: Jogo da Forca

**Feature Branch**: `011-forca`

**Created**: 2026-12-06

**Status**: Draft

**Input**: User description: "Jogo da Forca conforme a US3 da spec 003: 1 ou mais jogadores, palavra do
banco de palavras do projeto (palavras próprias e neutras em português, por categoria) ou escolhida
por um jogador; com várias pessoas, palpites em turnos ou livres, à escolha do host ao iniciar
(padrão: turnos). Não é um jogo de partidas de duas pessoas: o plano decide como ele se relaciona
com a base de partidas e com jogos da sala toda, como o Bingo." Pendência P9 (próximos jogos da
feature 003).

## Decisões do dono do produto

Todas vêm da [spec 003](../003-jogos-classicos/spec.md) e continuam valendo sem mudança:

- **Modos de palpite** (003, Clarifications 2026-12-05: "Na Forca com várias pessoas, palpites em
  turnos ou livres?"): os dois modos, à escolha do host ao iniciar; padrão **turnos**.
- **Regras completas** (003, FR-014): palavra do banco em português (por categoria) ou digitada por
  um jogador; **6 erros por rodada, compartilhados pelo grupo**; no modo turnos, um palpite por vez
  na ordem dos jogadores (letra ou chute da palavra inteira), chute certo vence, chute errado conta
  1 erro e tira o jogador da rodada, vence quem completar a palavra; no modo livre, letra certa vale
  1 ponto por ocorrência para quem a enviou primeiro, letra errada conta 1 erro e deixa quem errou
  3 s sem palpitar, chute certo vale 3 pontos e completa a palavra, chute errado conta 1 erro e tira
  o jogador da rodada, e ao completar a palavra vence quem tiver mais pontos (empate: vitória
  compartilhada); nos dois modos, letra já usada é recusada sem contar erro, 6 erros encerram a
  rodada sem vencedor revelando a palavra, a letra base revela as variantes acentuadas e o C revela
  o Ç, espaços e hífens aparecem desde o início e palavras digitadas aceitam só letras, espaço e
  hífen.
- **Sala toda, sem computador** (003, FR-014): a Forca é jogada pela sala toda numa única rodada e
  **não usa** os modos de formar partidas (mesas simultâneas, escolha do host, quem ganha fica) nem
  o adversário computador. Com palavra do banco, todos adivinham e **um jogador pode jogar
  sozinho**; com palavra digitada, o papel de quem escolhe passa para o **próximo jogador a cada
  rodada**.
- **Cenários de aceitação** (003, US3): "AÇÃO" com "A" revela todas as variantes; 6 erros revelam a
  palavra; quem escolheu a palavra não adivinha; no modo turnos só o jogador da vez palpita e os
  demais veem de quem é a vez; no modo livre, entre dois toques na mesma letra certa, vale o
  primeiro que chegar.
- **Banco de palavras** (003, Assumptions): lista própria em português, sem palavrões, com
  categorias (ex.: animais, frutas, países, objetos).
- **Base comum** (003, FR-003, FR-006, FR-010): o host valida tudo e sorteia; mensagens de recusa
  em português; tela "Como jogar".
- **Entrega e validação** (003, Assumptions "Ordem de entrega" e SC-006): a Forca é a quarta etapa
  de jogo, com ciclo próprio de plano e tarefas, testes automáticos das regras e validação em pelo
  menos dois aparelhos reais antes de ser marcada como concluída.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Rodada em turnos com palavra do banco (Priority: P1)

O host cria uma sala de Jogo da Forca e inicia uma rodada com o padrão: palavra sorteada do banco
do projeto e palpites em turnos. Todos veem os espaços da palavra, a categoria como dica, o desenho
da forca e o contador de erros. Na sua vez, cada jogador toca uma letra no teclado da tela ou tenta
chutar a palavra inteira; os demais veem de quem é a vez. A rodada termina quando alguém completa a
palavra (vitória dele) ou quando o grupo chega a 6 erros (palavra revelada, sem vencedor). Uma
pessoa sozinha na sala também pode jogar.

**Why this priority**: é o modo padrão e entrega o jogo completo para qualquer número de pessoas,
inclusive uma só; os outros modos são variações dele.

**Independent Test**: com o host e 2 jogadores (e depois com 1 só), iniciar uma rodada com palavra
do banco, acertar e errar letras na vez de cada um, tentar jogar fora da vez, repetir uma letra,
chutar a palavra e conferir o desenho, as letras usadas, o contador de erros e o fim da rodada em
todos os aparelhos.

**Acceptance Scenarios**:

1. **Given** uma sala com jogadores, **When** o host inicia a Forca sem mudar nada, **Then** a
   rodada usa palavra do banco, categoria sorteada e modo turnos, e todos veem os espaços da
   palavra, a categoria, a forca vazia, "Erros: 0 de 6" e de quem é a vez.
2. **Given** a palavra "AÇÃO", **When** o jogador da vez escolhe "A", **Then** o "A" e o "Ã" são
   revelados; **When** alguém escolhe "C", **Then** o "Ç" é revelado.
3. **Given** uma palavra com espaço ou hífen (ex.: "BEIJA-FLOR"), **When** a rodada começa,
   **Then** o espaço e o hífen já aparecem e nunca precisam ser adivinhados.
4. **Given** a vez de um jogador, **When** outro jogador tenta palpitar, **Then** o palpite é
   recusado com a mensagem "Aguarde a sua vez" e nada muda.
5. **Given** uma letra já usada na rodada, **When** o jogador da vez a escolhe, **Then** ela é
   recusada ("Essa letra já foi usada"), não conta erro e a vez continua com ele.
6. **Given** um palpite de letra (certo ou errado), **When** é aceito, **Then** a vez passa para o
   próximo jogador da ordem.
7. **Given** 5 erros, **When** o jogador da vez erra uma letra, **Then** a forca fica completa, a
   rodada termina sem vencedor e a palavra é revelada para todos.
8. **Given** a vez de um jogador, **When** ele chuta a palavra certa, **Then** ele vence a rodada e
   a palavra aparece completa; **When** chuta errado, **Then** conta 1 erro, ele sai da rodada (só
   acompanha) e a vez passa.
9. **Given** um jogador cuja letra revela a última lacuna, **Then** ele vence a rodada.
10. **Given** todos os jogadores que adivinham fora da rodada por chutes errados, **Then** a rodada
    termina sem vencedor e a palavra é revelada.
11. **Given** uma pessoa sozinha na sala, **When** o host inicia a Forca com palavra do banco,
    **Then** ela joga todas as vezes e a rodada termina em vitória (palavra completa ou chute certo)
    ou sem vencedor (6 erros ou chute errado, que a tira da rodada).
12. **Given** o fim de uma rodada, **When** o host toca "Próxima rodada", **Then** começa uma nova
    rodada com outra palavra, e quem começa palpitando é o jogador seguinte ao que começou a
    rodada anterior.
13. **Given** a vez de um jogador que não palpita, **When** o host toca "Pular a vez", **Then** a vez
    passa ao próximo da ordem, sem contar erro, e todos veem de quem é a vez agora.

---

### User Story 2 - Modo livre: todos ao mesmo tempo, com pontos (Priority: P2)

Ao iniciar a rodada, o host escolhe o modo **livre**. Todos palpitam ao mesmo tempo; quem acerta
uma letra primeiro ganha 1 ponto por ocorrência dela na palavra, quem erra fica 3 s sem palpitar, e
quem chuta a palavra certa ganha 3 pontos e completa a palavra. Ao completar, vence quem tiver mais
pontos na rodada.

**Why this priority**: deixa a rodada mais rápida e agitada com grupos grandes, mas depende da mesma
tela e das mesmas regras de letra da história 1.

**Independent Test**: com o host e 3 jogadores no modo livre, tocar letras ao mesmo tempo em dois
aparelhos, errar uma letra e tentar palpitar logo em seguida, chutar a palavra e conferir pontos,
bloqueio de 3 s, erros compartilhados e o vencedor.

**Acceptance Scenarios**:

1. **Given** o modo livre, **When** a rodada começa, **Then** todos os jogadores que adivinham
   podem palpitar a qualquer momento e o placar de pontos da rodada aparece para todos.
2. **Given** a palavra "BANANA", **When** um jogador acerta "A" primeiro, **Then** ele ganha 3
   pontos (3 ocorrências).
3. **Given** dois jogadores que tocam a mesma letra certa quase ao mesmo tempo, **Then** o host
   aceita o primeiro que chegar e só ele pontua; o segundo recebe "Essa letra já foi usada", sem
   erro nem bloqueio.
4. **Given** um jogador que erra uma letra, **Then** conta 1 erro para o grupo e ele vê uma contagem
   de 3 s durante a qual seus palpites são recusados ("Aguarde 3 s"); os outros continuam podendo
   palpitar.
5. **Given** um chute certo da palavra, **Then** quem chutou ganha 3 pontos, a palavra é completada
   e a rodada termina; vence quem tiver mais pontos, e com pontos iguais a vitória é compartilhada.
6. **Given** um chute errado, **Then** conta 1 erro e o jogador sai da rodada, mantendo os pontos
   que já fez.
7. **Given** 6 erros no modo livre, **Then** a rodada termina sem vencedor (os pontos da rodada não
   dão vitória) e a palavra é revelada.

---

### User Story 3 - Palavra escolhida por um jogador, com rodízio (Priority: P2)

Ao iniciar, o host escolhe a fonte **"Palavra de um jogador"**. Um jogador (sorteado na primeira
rodada) digita a palavra secreta e, se quiser, uma dica curta; os demais adivinham. Quem escolheu
acompanha a rodada vendo a palavra, sem palpitar. Na rodada seguinte, o papel passa para o próximo
jogador.

**Why this priority**: é a forma clássica de jogar entre amigos e dá papel ativo a cada pessoa, mas
exige pelo menos 2 jogadores e a rodada da história 1 já funcionando.

**Independent Test**: com o host e 3 jogadores, escolher "Palavra de um jogador", digitar uma palavra
com acento e hífen, tentar digitar números, jogar a rodada, conferir que só quem escolheu vê a
palavra antes do fim e que, na rodada seguinte, outro jogador escolhe.

**Acceptance Scenarios**:

1. **Given** a fonte "Palavra de um jogador" e pelo menos 2 jogadores, **When** a rodada começa,
   **Then** o host sorteia quem escolhe (primeira rodada); essa pessoa vê o campo para digitar a
   palavra e os demais veem "<nome> está escolhendo a palavra".
2. **Given** o campo de palavra, **When** quem escolhe digita algo com números, símbolos, menos de 3
   letras ou acima do tamanho máximo, **Then** a palavra é recusada com a explicação do que falta e
   ele pode corrigir.
3. **Given** uma palavra válida digitada com letras minúsculas e acentos (ex.: "pé-de-moleque"),
   **When** confirmada, **Then** ela vale em maiúsculas com os acentos e o hífen preservados.
4. **Given** a rodada em andamento, **Then** quem escolheu vê a palavra inteira e os palpites, mas
   não pode palpitar; ninguém mais vê a palavra antes do fim.
5. **Given** o fim da rodada, **When** começa a próxima com a mesma fonte, **Then** escolhe o próximo
   jogador na ordem da sala, pulando quem está desconectado.
6. **Given** quem escolhe a palavra demorando ou ausente, **When** o host toca "Passar a vez de
   escolher" ou "Usar palavra do banco", **Then** o papel passa ao próximo jogador ou a rodada
   começa com uma palavra do banco, respectivamente.
7. **Given** uma sala com 1 jogador, **When** o host tenta escolher "Palavra de um jogador",
   **Then** a opção fica indisponível com a dica "Precisa de pelo menos 2 jogadores".

---

### User Story 4 - Rodadas seguidas, categorias e placar da sessão (Priority: P3)

Entre uma rodada e outra, o host pode trocar o modo (turnos ou livre), a fonte da palavra e a
categoria do banco. A tela do host funciona como "telão": mostra a palavra em grande, a forca, as
letras usadas, de quem é a vez (ou os pontos, no modo livre) e o placar da sessão, que soma as
rodadas vencidas por jogador enquanto a sala existir.

**Why this priority**: torna a sessão longa mais divertida e justa, mas o jogo já funciona sem isso
com as opções padrão.

**Independent Test**: jogar 3 rodadas seguidas trocando modo e categoria entre elas e conferir que
as palavras não se repetem, que a categoria escolhida é respeitada e que o placar da sessão soma as
vitórias (inclusive as compartilhadas).

**Acceptance Scenarios**:

1. **Given** o fim de uma rodada, **When** o host abre as opções da próxima, **Then** pode trocar
   modo, fonte e categoria ("Qualquer categoria" ou uma específica) antes de tocar "Próxima rodada".
2. **Given** várias rodadas com palavra do banco na mesma sala, **Then** nenhuma palavra se repete
   até que todas as palavras da categoria (ou do banco todo, em "Qualquer categoria") tenham saído.
3. **Given** uma rodada vencida, **Then** o vencedor soma 1 vitória no placar da sessão; numa
   vitória compartilhada, cada vencedor soma 1; rodadas sem vencedor não somam nada.
4. **Given** a tela do host durante a rodada, **Then** ela mostra a palavra com as lacunas, a dica
   (categoria ou dica digitada), a forca, as letras usadas (certas e erradas), "Erros: N de 6", de
   quem é a vez (turnos) ou os pontos da rodada (livre) e o placar da sessão.
5. **Given** qualquer momento do jogo, **When** alguém abre "Como jogar", **Then** vê as regras
   resumidas do modo e da fonte escolhidos.
6. **Given** uma rodada em andamento, **When** o host toca "Encerrar jogo" e confirma, **Then** a
   rodada termina sem vencedor, a palavra é revelada e todos voltam ao lobby; o placar da sessão é
   mantido se a Forca for iniciada de novo na mesma sala.

### Edge Cases

- **Jogador desconecta no modo turnos**: enquanto estiver desconectado, a vez dele é pulada
  automaticamente; se voltar durante a rodada, retoma o lugar na ordem. Se cair durante a própria
  vez, a vez passa para o próximo.
- **Jogador desconecta no modo livre**: os pontos dele na rodada são mantidos; ao voltar, continua
  palpitando normalmente.
- **Quem escolhe a palavra desconecta antes de confirmar**: o papel passa automaticamente ao
  próximo jogador conectado; se cair depois de confirmar, a rodada continua (a palavra já está
  com o host).
- **Jogador sai ou é removido da sala** no meio da rodada: sai da ordem e do placar da rodada, os
  palpites que já fez continuam valendo e todos veem "<nome> saiu".
- **Todos os que adivinham desconectados**: a rodada fica parada até alguém voltar ou o host
  encerrar; o contador de erros não muda.
- **Só sobra quem escolheu a palavra** (todos os outros saíram): a rodada termina sem vencedor e a
  palavra é revelada.
- **Jogador entra no meio da rodada**: entra como quem adivinha já na rodada atual (no modo turnos,
  no fim da ordem; no modo livre, imediatamente, com 0 ponto).
- **Host sai ou o aparelho host fecha o app**: como nos outros jogos, a sala deixa de existir; os
  jogadores veem o aviso de conexão perdida e a palavra secreta nunca chegou aos aparelhos deles.
- **Host joga no mesmo aparelho ("Jogar também")**: ele adivinha como qualquer jogador; o painel do
  host não mostra a palavra antes do fim, e no rodízio ele também escolhe a palavra quando chegar a
  vez dele.
- **Jogador da vez conectado, mas parado** (saiu de perto do celular): o host toca "Pular a vez" e
  a vez passa ao próximo, sem contar erro; não há limite de tempo automático.
- **Host escolhe a palavra no próprio aparelho** ("Jogar também", principalmente em tela larga, em
  que o painel do host e a área de jogo aparecem lado a lado como "telão"): o campo de digitar a
  palavra fica oculto enquanto se digita e a palavra escolhida aparece escondida, revelada só
  enquanto ele toca "Mostrar minha palavra" (some sozinha em poucos segundos), para que quem olha o
  "telão" não a veja; o host também pode tocar "Passar a vez de escolher" para não escolher.
- **Dois palpites no mesmo instante no modo turnos**: só o do jogador da vez é aceito; o outro recebe
  "Aguarde a sua vez".
- **Chute com acentos ou maiúsculas diferentes** (ex.: "acao" para "AÇÃO"): é aceito como certo; a
  comparação ignora maiúsculas, acentos, cedilha, espaços e hífens.
- **Banco esgotado na categoria**: as palavras voltam a ser sorteadas desde o começo, sem repetir a
  da rodada anterior.
- **Palavra digitada ofensiva**: o host pode tocar "Cancelar rodada" (rodada sem resultado e sem
  contar no placar) e passar a vez de escolher.
- **Celular de 320 px**: palavra, dica, forca, contador de erros e teclado de letras aparecem sem
  rolagem horizontal; a palavra só quebra linha entre palavras (nos espaços) ou depois de um hífen;
  todas as teclas têm pelo menos 44 px.
- **Paisagem baixa** (celular deitado, até 500 px de altura): forca e palavra de um lado, teclado
  do outro, tudo visível sem rolar.
- **"Reduzir movimento" ligado**: revelação de letras, desenho das partes da forca e comemoração
  aparecem sem movimento (troca direta), seguindo as regras de animação da
  [spec 008](../008-animacoes/) quando ela existir.
- **Tema claro ou escuro**: o jogo segue o tema escolhido ([spec 007](../007-tema-claro-escuro/)
  quando existir); o desenho, as lacunas e as teclas usadas continuam legíveis nos dois.
- **Teclas usadas**: certas e erradas se distinguem por mais de uma pista (cor e marca/ícone), não
  só pela cor, e ficam inativas.

## Requirements *(mandatory)*

### Functional Requirements

**Início e opções**

- **FR-001**: O host MUST poder iniciar a Forca com 1 ou mais jogadores na sala, escolhendo antes de
  cada rodada: **modo** (turnos — padrão — ou livre), **fonte da palavra** (banco — padrão — ou
  palavra de um jogador) e, com o banco, **categoria** ("Qualquer categoria" — padrão — ou uma
  específica).
- **FR-002**: A fonte "Palavra de um jogador" MUST exigir pelo menos 2 jogadores conectados; com
  menos, a opção fica indisponível com uma dica que explica o motivo.
- **FR-003**: O host MUST poder trocar modo, fonte e categoria entre rodadas, e MUST poder iniciar a
  próxima rodada, pular a vez do jogador da vez (modo turnos, sem contar erro), cancelar a rodada
  atual (sem resultado) e encerrar o jogo (volta ao lobby, com confirmação).

**Palavra e banco**

- **FR-004**: O projeto MUST fornecer um banco de palavras próprio em português do Brasil, com pelo
  menos 6 categorias e pelo menos 30 palavras por categoria, sem palavrões, ofensas, marcas
  comerciais ou nomes de pessoas reais.
- **FR-005**: Cada palavra (do banco ou digitada) MUST ter de 3 a 24 caracteres, com pelo menos 3
  letras, apenas letras do português (com acentos e Ç), espaços e hífens, sem espaço ou hífen no
  começo, no fim ou repetido em sequência, e cada trecho entre espaços MUST ter no máximo 14
  caracteres.
- **FR-006**: Com o banco, o host MUST sortear a palavra da categoria escolhida sem repetir palavras
  na mesma sala até esgotar a categoria (ou o banco, em "Qualquer categoria"); a categoria MUST
  aparecer para todos como dica.
- **FR-007**: Com "Palavra de um jogador", o host MUST sortear quem escolhe na primeira rodada e,
  nas seguintes, passar o papel ao próximo jogador conectado na ordem da sala; quem escolhe MUST
  poder digitar uma dica opcional de até 30 caracteres (mesmos caracteres da palavra).
- **FR-008**: Palavras digitadas MUST ser validadas pelo host, convertidas para maiúsculas com os
  acentos preservados, e recusadas com mensagem em português quando não seguirem o FR-005.
- **FR-009**: A palavra secreta MUST ficar só com o host enquanto a rodada durar: com o banco,
  nenhum aparelho a recebe; com palavra digitada, só o aparelho de quem a escolheu. Os demais
  jogadores (inclusive os que saíram da rodada) e a tela do host recebem apenas as letras já
  reveladas, espaços e hífens. No aparelho de quem escolheu, a palavra MUST ficar escondida por
  padrão e aparecer só a pedido dele (edge case "Host escolhe a palavra no próprio aparelho"). Ao
  fim da rodada, a palavra é revelada a todos.

**Palpites (os dois modos)**

- **FR-010**: Os jogadores MUST palpitar letras por um teclado na tela com as 26 letras de A a Z
  (sem teclas acentuadas nem Ç) e MUST poder chutar a palavra inteira por um campo próprio.
- **FR-011**: Uma letra certa MUST revelar todas as suas ocorrências, incluindo as variantes
  acentuadas (A revela Á, À, Â, Ã; E revela É, Ê; I revela Í; O revela Ó, Ô, Õ; U revela Ú, Ü) e o
  C revela o Ç.
- **FR-012**: Letra já usada na rodada MUST ser recusada sem contar erro; cada letra errada e cada
  chute errado MUST contar 1 erro para o grupo; com 6 erros, a rodada MUST terminar sem vencedor e
  revelar a palavra.
- **FR-013**: O chute da palavra MUST ser comparado ignorando maiúsculas, acentos, cedilha, espaços
  e hífens; chute errado MUST tirar o jogador da rodada (ele continua vendo a rodada); quem escolheu
  a palavra MUST NOT palpitar.
- **FR-014**: Se não restar nenhum jogador que possa adivinhar (todos fora por chute errado ou só
  sobrou quem escolheu a palavra), a rodada MUST terminar sem vencedor e revelar a palavra.

**Modo turnos (padrão)**

- **FR-015**: No modo turnos, só o jogador da vez MUST poder palpitar (uma letra ou um chute por
  vez); depois de cada palpite aceito, a vez MUST passar ao próximo da ordem, pulando quem está
  fora da rodada ou desconectado. Palpites fora da vez MUST ser recusados com mensagem.
- **FR-016**: A ordem MUST seguir a ordem da sala, e quem começa MUST avançar uma posição a cada
  rodada; quem entra no meio da rodada vai para o fim da ordem.
- **FR-017**: No modo turnos, vence a rodada quem revelar a última lacuna ou acertar o chute.

**Modo livre**

- **FR-018**: No modo livre, todos os que adivinham MUST poder palpitar ao mesmo tempo; o host MUST
  aceitar os palpites na ordem em que chegam, e a mesma letra enviada depois MUST ser recusada como
  já usada, sem erro nem bloqueio.
- **FR-019**: No modo livre, letra certa MUST valer 1 ponto por ocorrência para quem a enviou
  primeiro; letra errada MUST bloquear os palpites de quem errou por 3 s, com contagem visível para
  ele; chute certo MUST valer 3 pontos e completar a palavra.
- **FR-020**: No modo livre, ao completar a palavra MUST vencer quem tiver mais pontos na rodada;
  com pontos iguais, a vitória MUST ser compartilhada. Os pontos da rodada MUST aparecer para todos
  durante a rodada.

**Telas, placar e acessibilidade**

- **FR-021**: Todos os aparelhos MUST mostrar a palavra com lacunas, a dica, o desenho da forca com
  uma parte nova a cada erro (6 partes), "Erros: N de 6", as letras usadas (certas e erradas,
  distinguíveis sem depender só da cor), de quem é a vez (turnos) ou os pontos (livre) e o
  resultado ao fim da rodada.
- **FR-022**: Quem não pode palpitar no momento (fora da vez, bloqueado, fora da rodada ou quem
  escolheu a palavra) MUST ver o teclado inativo e um texto curto com o motivo.
- **FR-023**: A tela do host MUST mostrar a rodada em tamanho de "telão" e o placar da sessão, que
  conta rodadas vencidas por jogador enquanto a sala existir e é mantido se a Forca for encerrada e
  iniciada de novo na mesma sala; rodadas canceladas ou sem vencedor não contam.
- **FR-024**: O jogo MUST ter a tela "Como jogar" com as regras resumidas do modo e da fonte
  escolhidos.
- **FR-025**: O jogo MUST funcionar sem rolagem horizontal a partir de 320 px e em paisagem baixa
  (palavra, forca e teclado visíveis juntos sem rolar), com teclas e botões de pelo menos 44 px.
- **FR-026**: A palavra MUST ser legível por leitores de tela (quantidade de letras, letras reveladas
  e lacunas) e cada resultado de palpite MUST ser anunciado em texto.
- **FR-027**: As cores do jogo MUST vir dos tokens de tema do app (sem cores fixas próprias), de
  modo que o jogo funcione nos temas claro e escuro quando a spec 007 estiver implementada.
- **FR-028**: Animações (revelar letra, desenhar parte da forca, comemorar) MUST ser curtas, MUST
  seguir as regras da spec 008 quando ela estiver implementada e MUST NOT rodar com "reduzir
  movimento" ligado; o mascote MUST aparecer na pose "comemorando" para quem vence a rodada e MUST
  NOT ser o boneco da forca.
- **FR-029**: O cartão do jogo na central MUST ter faixa de jogadores escrita (ex.: "Sozinho ou com
  a sala toda"), descrição curta de até 90 caracteres, ícone e cor da paleta, conforme o contrato
  de jogos da feature 006.
- **FR-030**: Os palpites e os resultados de cada jogador MUST aparecer em todos os aparelhos e na
  tela do host em menos de 1 s na rede local.

### Key Entities

- **Rodada de Forca**: modo (turnos ou livre), fonte (banco ou jogador), categoria ou dica,
  palavra secreta (só no host), letras usadas (certas e erradas), número de erros, ordem e vez
  (turnos), pontos por jogador (livre), jogadores fora da rodada, quem escolheu a palavra,
  resultado (vencedores ou sem vencedor, e o motivo).
- **Banco de palavras**: categorias, cada uma com nome e lista de palavras que seguem o FR-005.
- **Histórico de palavras da sala**: palavras do banco já sorteadas na sala, para não repetir
  (FR-006).
- **Placar da sessão da Forca**: rodadas vencidas por jogador enquanto a sala existir.
- **Rodízio de quem escolhe**: próximo jogador a escolher a palavra (fonte "Palavra de um jogador").

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Um palpite aparece em todos os aparelhos e na tela do host em menos de 1 s na rede
  local, com até 12 jogadores na sala.
- **SC-002**: 100% dos casos de teste das regras passam: variantes acentuadas e Ç, espaços e hífens,
  letra repetida, 6 erros, chute certo e errado (com e sem acentos), saída da rodada, ordem e vez,
  bloqueio de 3 s, pontos por ocorrência, empate em pontos, rodízio de quem escolhe e validação de
  palavras digitadas.
- **SC-003**: Em testes automatizados, nenhum aparelho além do de quem escolheu a palavra (e nenhum,
  com o banco) recebe a palavra secreta antes do fim da rodada.
- **SC-004**: Uma pessoa que nunca usou o app começa uma rodada de Forca (sozinha ou em grupo) em
  menos de 1 min a partir do lobby, só com as opções padrão.
- **SC-005**: O banco tem pelo menos 6 categorias com pelo menos 30 palavras cada; 100% das palavras
  passam na verificação automática do FR-005 e sem duplicatas, e o dono aprova a lista.
- **SC-006**: Numa sala nova, em 30 rodadas seguidas na mesma categoria de 30 palavras, nenhuma
  palavra se repete.
- **SC-007**: Em 320×568, 360×640 e paisagem baixa (640×360), a palavra mais longa permitida, a
  forca, o contador e o teclado inteiro aparecem sem rolagem e com teclas de pelo menos 44 px.
- **SC-008**: Nos temas claro e escuro, o texto do jogo tem contraste de pelo menos 4,5:1 e o
  desenho da forca e as lacunas pelo menos 3:1 contra o fundo; com "reduzir movimento", nenhuma
  animação de deslocamento roda.
- **SC-009**: Em pelo menos 2 aparelhos reais, o dono valida uma rodada em turnos com palavra do
  banco, uma no modo livre, uma com palavra digitada (incluindo o rodízio), uma desconexão e volta
  no meio da rodada e o encerramento do jogo pelo host, antes de a Forca ser marcada como concluída.

## Assumptions

- **Relação com a base de partidas**: a Forca é um jogo da sala toda (como o Bingo), não uma mesa de
  duas pessoas; se ela reaproveita partes da base de partidas da feature 003 (placar da sessão,
  avisos de conexão) ou segue o modelo do Bingo é decisão do plano, sem mudar o que o jogador vê.
- **Reconexão**: a rodada é curta e não tem adversário esperando, então não há prazo de 5 min nem
  reivindicação de vitória (FR-009 da 003 trata de mesas): quem cai é pulado e retoma ao voltar.
- **Categorias iniciais** (padrão escolhido): Animais, Frutas e comidas, Países, Objetos da casa,
  Profissões e Esportes e brincadeiras; o banco inclui algumas palavras com espaço ou hífen.
- **Dica na palavra digitada**: opcional e curta (até 30 caracteres); sem dica, aparece "Palavra
  de <nome>".
- **Ordem da sala**: é a ordem de entrada dos jogadores na sala, a mesma já usada nas outras telas.
- **Sem limite de tempo por palpite** no modo turnos: o host pode usar "Pular a vez" se alguém
  travar o jogo (ou "Cancelar rodada"); quem está desconectado é pulado automaticamente.
- **Modo livre e o host jogando junto**: "vale o primeiro que chegar" é decisão do dono (003); o
  palpite do aparelho host chega sem atraso de rede, o que lhe dá vantagem de alguns milissegundos.
  Não há compensação de latência; a regra é a ordem de chegada ao host.
- **Boneco da forca**: desenho próprio e simples, no estilo da identidade, em 6 partes (cabeça,
  tronco, dois braços, duas pernas), sem expressão de sofrimento; ao perder, a figura só fica
  completa, sem animação de enforcamento.
- **Tema e animações**: as specs 007 (tema claro/escuro) e 008 (animações) podem ser entregues antes
  ou depois desta; a Forca usa os tokens de tema e as regras de "reduzir movimento" já existentes
  (feature 006) e adota as da 008 quando houver, sem depender dela para ser entregue.
- **Vibração**: segue a feature 006 (vibração curta quando o aparelho suporta) ao enviar o palpite.
- **Placar**: vive só enquanto a sala existir, como o resto do app; não há contas nem histórico
  permanente.
- **Conteúdo**: palavras, categorias, textos de "Como jogar" e arte são escritos e desenhados pelo
  projeto (constituição, princípio V).

## Fora de escopo

- Adversário computador e os modos de formar partidas (mesas simultâneas, escolha do host, quem
  ganha fica), por decisão do dono (003, FR-014).
- Níveis de dificuldade de palavra, limite de tempo por palpite, frases longas e palavras em outros
  idiomas.
- Banco de palavras editável pelo usuário ou baixado da internet.
- Pontos no modo turnos e ranking além das rodadas vencidas.
- Times (equipes adivinhando juntas).
