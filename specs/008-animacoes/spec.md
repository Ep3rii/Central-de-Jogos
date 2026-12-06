# Feature Specification: Animações na interface e nos jogos

**Feature Branch**: `008-animacoes`

**Created**: 2026-12-06

**Status**: Draft

**Input**: Retorno do dono do produto sobre a P19 depois da 3.2.2 em aparelho real: "precisa de
animações dentro da interface e jogos". A 3.2.2 (feature 006) trouxe só o radar de Entrar e o
balanço/pulo do mascote; o Bingo e o Jogo da Velha já tinham algumas animações soltas, cada uma com
duração e estilo próprios. Esta feature cria um **sistema de movimento** único para a central e
para os jogos, que os próximos jogos (specs 009 a 019) reutilizam.

## Decisões do dono do produto

- **Pedido (P19, 2026-12-06)**: animações "dentro da interface e jogos" — o app precisa parecer
  vivo, não só nas telas de busca e espera.
- **Movimento sempre opcional** (já decidido nas features 004 e 006): o mascote não anima e
  nenhuma animação nova roda com "reduzir movimento" ligado no aparelho
  ([004 › spec](../004-identidade-juntaai/spec.md), FR-016 da
  [006](../006-polimento-central/spec.md)).
- **Vibração** curta (15 ms) nas ações principais, como na 006 (FR-017); esta feature não muda
  onde o aparelho vibra.
- **Decisões da feature 003 que esta feature precisa respeitar**
  ([003 › spec](../003-jogos-classicos/spec.md)):
  - FR-003: o host é a única fonte do estado; a animação nunca decide nem atrasa uma jogada.
  - FR-004: de quem é a vez fica claro em todos os aparelhos (a animação reforça, não substitui o
    texto).
  - FR-005: em jogos com informação oculta, nenhum movimento pode revelar o que o jogador não pode
    ver (ex.: a peça comprada no Dominó aparece de costas para os outros).
  - FR-007 e FR-007a: o resultado (vitória, derrota, empate e motivo) aparece ao fim de cada
    partida; na revanche inverte-se quem começa — a transição de revanche mostra quem começa.
  - FR-009: reconexão em até 5 min retoma o estado; quem volta vê o estado atual, sem "replay".
  - Edge case "celular de 320 px": o tabuleiro aparece sempre inteiro e sem rolagem horizontal;
    nenhuma animação pode criar rolagem horizontal, nem por um instante.
  - SC-001: uma jogada aparece no adversário e no host em menos de 1 s; a animação não pode empurrar
    esse tempo.
  - Edge case "host encerra o jogo no meio": todos voltam ao lobby sem vencedor (sem celebração).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Central com transições e resposta ao toque (Priority: P1)

Quem abre o app sente que ele responde: ao tocar **Criar sala** ou **Entrar na sala**, a nova etapa
entra deslizando no sentido do avanço; ao voltar (botão do app, gesto ou botão "voltar" do Android),
ela sai no sentido contrário. Botões afundam levemente ao toque, a seleção de um jogo em Criar sala
"assenta" com um pequeno destaque, e os cartões (jogos, salas encontradas) entram em sequência
rápida em vez de aparecerem todos de uma vez.

**Why this priority**: é o caminho de toda sessão e o primeiro lugar onde o dono sentiu falta de
movimento; resolve a impressão de "utilitário" da análise crítica (P19).

**Independent Test**: com movimento ligado, ir de Início para Criar, voltar, ir para Entrar e
voltar; tocar botões e escolher jogos; conferir sentido das transições, duração e que nenhum toque
se perde durante uma transição.

**Acceptance Scenarios**:

1. **Given** o Início, **When** o usuário toca Criar sala ou Entrar na sala, **Then** a etapa nova
   entra no sentido de avanço e a anterior sai, tudo em até 300 ms.
2. **Given** Criar ou Entrar aberta, **When** o usuário volta (botão do app, gesto ou "voltar" do
   Android), **Then** a transição acontece no sentido contrário, em até 300 ms, e o histórico da
   feature 005 continua igual.
3. **Given** uma transição em andamento, **When** o usuário toca um botão da etapa que está
   entrando, **Then** o toque vale no primeiro toque (a transição não bloqueia a interação) e a
   transição termina imediatamente no estado final.
4. **Given** qualquer botão principal ou cartão tocável, **When** é pressionado, **Then** mostra um
   retorno visual (afundar/escurecer leve) em até 100 ms; botões inativos não animam.
5. **Given** a grade de Criar sala, **When** o usuário escolhe outro jogo, **Then** a marca de
   selecionado aparece com um destaque curto no novo cartão e sai do anterior, sem mudar o tamanho
   dos cartões nem a posição dos vizinhos.
6. **Given** uma lista de cartões (jogos em Criar, salas em Entrar), **When** ela aparece, **Then**
   os cartões entram em sequência rápida; a lista inteira está visível e tocável em até 400 ms, por
   maior que seja.
7. **Given** Entrar mudando de fase (busca → nada encontrado → salas encontradas, feature 006),
   **When** o destaque troca entre radar, ajuda e lista, **Then** a troca é suave (sem salto brusco
   de layout) e o botão "Ler QR code" muda de principal para secundário sem piscar.

---

### User Story 2 - Jogos atuais animados: Bingo, Jogo da Velha e a partida (Priority: P1)

No Bingo, cada bola sorteada "salta" para o centro no host e nos jogadores; marcar um número na
cartela dá um carimbo rápido; o botão BINGO! chama atenção quando a cartela está pronta; um BINGO!
confirmado vira uma celebração com o mascote comemorando e confete. No Jogo da Velha, cada X ou O
surge na casa, a linha vencedora acende em sequência e a mesa comemora. Em toda partida por turnos
(base da feature 003), o início, a troca de vez, o resultado e a revanche têm transições próprias.

**Why this priority**: o dono pediu animações "nos jogos"; Bingo e Jogo da Velha são os jogos que
existem hoje e servem de referência para os próximos.

**Independent Test**: com host e 2 jogadores, jogar uma rodada de Bingo até um BINGO! confirmado e
uma partida de Jogo da Velha até a vitória, depois a revanche; observar cada momento nos três
aparelhos e num espectador.

**Acceptance Scenarios**:

1. **Given** uma rodada de Bingo, **When** o host sorteia um número, **Then** a bola nova entra com
   um salto curto (até 600 ms) no host e em cada jogador, e o número aparece no histórico sem
   atrasar o próximo sorteio.
2. **Given** a cartela de um jogador, **When** ele marca ou desmarca um número, **Then** a marca
   aparece com um carimbo rápido (até 200 ms) ou some com um recuo; a marca vale no mesmo toque.
3. **Given** a cartela pronta para BINGO!, **When** a tela é exibida, **Then** o botão BINGO! pulsa
   suavemente até ser tocado ou até a cartela deixar de estar pronta.
4. **Given** um BINGO! confirmado pelo host, **When** o resultado chega, **Then** o vencedor vê a
   celebração (mascote comemorando, confete) por no máximo 3 s, que um toque encerra; os demais e o
   host veem o anúncio do vencedor com movimento mais discreto.
5. **Given** um BINGO! recusado pelo host, **When** a resposta chega, **Then** o botão dá um
   "tremido" curto de recusa junto com a mensagem, sem celebração.
6. **Given** uma partida de Jogo da Velha, **When** uma jogada é aceita pelo host, **Then** a marca
   surge na casa (até 250 ms) no aparelho de quem jogou, do adversário, dos espectadores e no
   painel do host.
7. **Given** uma vitória no Jogo da Velha, **When** o resultado chega, **Then** as três casas da
   linha vencedora acendem em sequência, o vencedor vê o mascote comemorando e o perdedor vê o
   resultado sem celebração; em "velha" (empate), o tabuleiro esmaece levemente.
8. **Given** a vez muda, **When** o indicador "Sua vez" aparece, **Then** ele entra com um destaque
   único (não em repetição contínua) e o texto continua sendo a informação principal.
9. **Given** o fim de uma partida, **When** a revanche começa (modos "escolha do host" e "mesas
   simultâneas"), **Then** o tabuleiro se limpa com uma transição curta e a nova partida mostra
   quem começa (invertido, FR-007a da 003).
10. **Given** o computador como adversário, **When** ele está "pensando", **Then** um indicador
    discreto se move até a jogada chegar, e a jogada aparece com o mesmo movimento de uma jogada
    humana.

---

### User Story 3 - Reduzir animações: do sistema e do próprio app (Priority: P1)

Quem tem sensibilidade a movimento, ou só prefere um app mais calmo, desliga as animações: pelo
ajuste "reduzir movimento" do aparelho, que o app respeita, ou pela opção **"Reduzir animações"** do
próprio app, ao lado da escolha de tema (feature 007). Com qualquer um dos dois ligado, nada se
move: telas e estados trocam na hora, e todas as informações continuam aparecendo.

**Why this priority**: é requisito de acessibilidade já assumido nas features 004 e 006; sem ele,
mais movimento seria um retrocesso para parte dos usuários.

**Independent Test**: ligar "reduzir movimento" no aparelho (ou a opção do app) e repetir os testes
das histórias 1, 2 e 4; conferir que nenhuma animação roda e que nada some ou fica escondido.

**Acceptance Scenarios**:

1. **Given** "reduzir movimento" ligado no aparelho, **When** qualquer tela, lista, aviso ou jogo é
   exibido, **Then** nenhuma animação ou transição roda e o estado final aparece na hora.
2. **Given** "reduzir movimento" desligado no aparelho, **When** o usuário liga "Reduzir animações"
   no app, **Then** o efeito é o mesmo do ajuste do aparelho, imediatamente e sem reabrir o app.
3. **Given** "Reduzir animações" ligado, **When** o app é fechado e aberto de novo, **Then** a
   escolha continua valendo neste aparelho (não vai para outros aparelhos nem para o host).
4. **Given** animações reduzidas, **When** acontece um momento que tinha celebração ou destaque
   (BINGO!, linha vencedora, "Sua vez"), **Then** a informação continua visível de forma estática
   (mascote na pose certa, casas vencedoras destacadas, texto do resultado).
5. **Given** animações reduzidas, **When** o radar de busca, o mascote esperando ou o "pensando" do
   computador seriam exibidos, **Then** aparecem parados, com o texto de status informando o que
   acontece.
6. **Given** o ajuste do aparelho ligado, **When** o usuário olha a opção do app, **Then** ela
   aparece ligada e indica que o aparelho já pede menos movimento (o app não reativa animações
   contra o ajuste do aparelho).
7. **Given** um jogador no navegador (sem o app), **When** abre a tela de jogo, **Then** também
   encontra a opção "Reduzir animações" no mesmo lugar da escolha de tema do jogador.

---

### User Story 4 - Lobby, avisos e status com vida (Priority: P2)

Na sala, cada pessoa que entra aparece na lista com um pequeno "chegou" e quem sai some suavemente;
o contador de jogadores muda com um destaque curto. Avisos (toasts) sobem e somem de forma
consistente, e mudanças de status (conexão perdida, reconectado, jogo começando) trocam com
movimento suave em vez de piscar.

**Why this priority**: torna a espera divertida e deixa as mudanças perceptíveis, mas nenhum fluxo
depende disso.

**Independent Test**: com o host aberto, entrar e sair com 3 aparelhos, provocar uma queda de
conexão e uma reconexão, e iniciar um jogo; observar lista, contador, avisos e status no host e nos
jogadores.

**Acceptance Scenarios**:

1. **Given** o lobby (host ou jogador), **When** alguém entra, **Then** o nome entra na lista com um
   movimento curto (até 300 ms) e o contador destaca a mudança uma vez.
2. **Given** o lobby, **When** alguém sai ou é removido, **Then** o nome some suavemente e a lista
   se reorganiza sem saltos.
3. **Given** várias pessoas entrando quase juntas (ex.: 8 em 2 s), **When** a lista atualiza,
   **Then** as entradas não formam fila: em até 400 ms depois da última chegada a lista está
   completa e parada.
4. **Given** um aviso (sucesso, erro, informação), **When** aparece e some, **Then** usa sempre o
   mesmo movimento de entrada e saída, sem cobrir botões principais por mais tempo que o aviso.
5. **Given** a conexão cai e volta, **When** o status muda ("Reconectando…" → "Conectado"), **Then**
   a troca é suave e o estado atual da sala aparece sem animar o que aconteceu durante a queda.
6. **Given** o host inicia um jogo, **When** os jogadores saem do lobby para a tela do jogo, **Then**
   a troca de tela tem uma transição curta e igual em todos os jogos.

---

### User Story 5 - Biblioteca de movimento para os próximos jogos (Priority: P2)

Quem implementa um jogo novo (specs 009 a 019) encontra um conjunto fixo de **movimentos nomeados**
— entrar, sair, pressionar, selecionar, destacar, recusar (tremido), deslocar peça, cair
(gravidade), virar, capturar, rolar dado, revelar, contar tempo e comemorar — com durações e curvas
padronizadas, prontos para usar. Assim, uma peça deslizando no Xadrez, uma ficha caindo no Quatro
em Linha e uma peça virando no Reversi têm o mesmo "jeito" do resto do app, e o "Reduzir animações"
vale para todos sem trabalho extra.

**Why this priority**: não aparece sozinha para o usuário, mas evita que cada um dos 11 próximos
jogos invente animações diferentes; Bingo e Jogo da Velha (história 2) já são os primeiros a usar.

**Independent Test**: numa tela de amostras usada só no desenvolvimento (fora do catálogo de
jogos), aplicar cada movimento nomeado a um elemento de teste, com movimento ligado e reduzido, e
conferir duração, sentido e que a versão reduzida mostra o estado final na hora.

**Acceptance Scenarios**:

1. **Given** a biblioteca, **When** um jogo usa "deslocar peça" de uma casa A para uma casa B,
   **Then** a peça sai de A e chega a B em até 400 ms, sem mudar o tamanho do tabuleiro.
2. **Given** "cair (gravidade)", **When** usado numa coluna, **Then** a peça desce da borda superior
   até a casa final, com duração proporcional à distância e no máximo 500 ms.
3. **Given** "virar", **When** usado numa peça de duas faces (ex.: Reversi), **Then** a face muda no
   meio do movimento, em até 400 ms; várias peças viram em sequência curta (até 600 ms no total).
4. **Given** "rolar dado", **When** o host informa o resultado, **Then** o dado gira por no máximo
   600 ms e para mostrando exatamente o número sorteado pelo host; o número já vale antes de a
   animação acabar.
5. **Given** "contar tempo", **When** usado numa barra de tempo (ex.: Quiz, Xadrez com relógio),
   **Then** a barra diminui de forma contínua e o tempo mostrado em texto continua sendo a
   referência.
6. **Given** qualquer movimento nomeado com animações reduzidas, **When** é pedido, **Then** o
   elemento vai direto ao estado final e nenhum movimento roda.
7. **Given** a biblioteca e o tema escolhido (feature 007), **When** um movimento usa cor (ex.:
   destaque, brilho de celebração), **Then** a cor vem do tema atual, claro ou escuro.

### Edge Cases

- **Reconexão e retorno do segundo plano**: quem volta (tela bloqueada, troca de rede, reconexão em
  até 5 min da FR-009 da 003) vê o estado atual direto, sem repetir animações de jogadas, sorteios
  ou entradas que aconteceram enquanto estava fora — mesmo quando o estado demora a chegar depois de
  a conexão voltar (rede lenta).
- **Atualizações seguidas**: se um novo estado chega no meio de uma animação (ex.: computador
  respondendo rápido, dois sorteios seguidos), a animação em curso termina na hora no estado atual e
  a nova começa; animações nunca formam fila nem atrasam o estado.
- **Host sai ou encerra no meio**: transições e celebrações em curso param; todos vão para o lobby
  (ou para a tela de sala encerrada) com a transição normal de volta, sem confete nem vitória.
- **Jogador sai no meio da partida**: o adversário vence por abandono (003), ou por ausência quando
  quem caiu não volta em 5 min; o resultado aparece com o motivo e com o destaque de vitória, sem a
  celebração completa (sem pulo do mascote nem confete).
- **Celebração aberta e toque**: o primeiro toque durante uma celebração só a encerra; o toque
  seguinte já vale normalmente (exceção única ao FR-005).
- **Celular de 320 px e paisagem baixa (faixa da 005)**: nenhum movimento (entrada lateral,
  confete, tremido, peça deslocando) cria rolagem horizontal ou empurra botões para fora da tela,
  nem durante a animação; em paisagem baixa, celebrações usam uma área menor e não cobrem a barra
  de ações.
- **Casas menores que 44 px (tabuleiros 8×8, Sudoku, Batalha Naval)**: o movimento de "selecionar"
  e "confirmar" da 003 é animado, mas nunca muda o tamanho das casas nem a área de toque.
- **Informação oculta (Dominó, Batalha Naval)**: o movimento de comprar peça ou posicionar navio,
  visto por outros, mostra só o que é público (peça de costas, quantidade); o tiro na Batalha Naval
  anima só o resultado informado pelo host.
- **Tema claro e escuro (feature 007)**: trocar o tema no meio de uma animação não deixa cores
  antigas presas; brilhos, sombras e confete usam as cores do tema atual e mantêm o contraste.
- **Aparelho lento ou sobrecarregado**: se o aparelho não consegue manter a fluidez, os movimentos
  podem pular quadros, mas o estado final aparece no tempo previsto; nada trava a interação.
- **Muitas mesas no painel do host (mesas simultâneas)**: cada cartão de mesa recebe só um destaque
  curto na jogada (sem animar os tabuleiros miniatura por inteiro), para o painel continuar fluido
  com 4 mesas ao mesmo tempo.
- **Opção do app ligada e ajuste do aparelho desligado (ou o contrário)**: basta um dos dois pedir
  menos movimento para nada se mover.
- **Armazenamento local indisponível**: a opção "Reduzir animações" volta ao padrão (desligada,
  seguindo o aparelho) sem erro.
- **Leitores de tela**: animações não repetem anúncios nem mudam o foco; o conteúdo que entra
  animado é anunciado uma vez, como hoje.
- **Feature 007 ainda não entregue**: a opção "Reduzir animações" fica num ponto de acesso
  equivalente (o mesmo onde o tema ficará), e passa para junto da escolha de tema quando a 007
  chegar.

## Requirements *(mandatory)*

### Functional Requirements

**Sistema de movimento (base)**

- **FR-001**: O app MUST ter um conjunto único de **durações** padronizadas (no mínimo: rápida
  ≤ 120 ms, padrão ≈ 200 ms, longa ≤ 300 ms para a interface; e uma faixa de jogo ≤ 600 ms) e de
  **curvas de aceleração** (entrar, sair, mover, saltar), usado por todas as telas e jogos.
- **FR-002**: O app MUST oferecer os **movimentos nomeados** entrar, sair, pressionar, selecionar,
  destacar, recusar (tremido), deslocar peça, cair, virar, capturar, rolar dado, revelar, contar
  tempo e comemorar, com o comportamento das histórias 2 e 5, para uso da central e de qualquer jogo.
- **FR-003**: Animações MUST mover os elementos só por posição, escala, rotação e opacidade; MUST
  NOT mudar o tamanho ou a posição de outros elementos durante o movimento (sem empurrar o layout).
- **FR-004**: Transições e retornos da interface MUST durar no máximo 300 ms; movimentos de jogo no
  máximo 600 ms (por peça ou sequência); celebrações no máximo 3 s, encerráveis com um toque.
- **FR-005**: Nenhuma animação MUST bloquear a interação: toques durante uma animação MUST valer no
  primeiro toque, e o estado mostrado MUST ser sempre o estado atual recebido do host. Única
  exceção: com uma celebração (FR-022) aberta, o primeiro toque só a encerra (FR-004).
- **FR-006**: Animações em repetição contínua MUST se limitar a indicadores de espera ou de atenção
  (radar de busca, mascote esperando, computador pensando, botão BINGO! pronto) e MUST parar quando
  o estado que as motiva acaba ou quando a tela vai para o segundo plano.
- **FR-007**: Quando um novo estado chega durante uma animação, ela MUST terminar imediatamente no
  estado atual; animações MUST NOT formar fila.
- **FR-008**: Ao reconectar, voltar do segundo plano ou entrar numa partida já em andamento (como
  jogador ou espectador), o app MUST mostrar o estado atual sem animar eventos passados.
- **FR-009**: Cores usadas em movimentos (destaques, brilhos, confete, sombras) MUST vir do tema
  atual (feature 007, quando existir; senão, da paleta da feature 004), sem cores fixas próprias.

**Reduzir animações**

- **FR-010**: Com o ajuste "reduzir movimento" do aparelho ligado, o app MUST NOT rodar nenhuma
  animação ou transição: estados e telas trocam na hora.
- **FR-011**: O app MUST oferecer a opção "Reduzir animações" (desligada por padrão), no mesmo lugar
  da escolha de tema (feature 007), no app e na tela do jogador no navegador; ligada, MUST ter o
  mesmo efeito do FR-010, na hora, sem reabrir o app.
- **FR-012**: A opção MUST ficar guardada só neste aparelho e MUST NOT reativar animações quando o
  ajuste do aparelho pede menos movimento; nesse caso, a opção aparece ligada com uma nota de que o
  aparelho já reduz o movimento.
- **FR-013**: Com animações reduzidas, toda informação transmitida por movimento (vez, vencedor,
  linha vencedora, número sorteado, recusa, busca em andamento) MUST continuar visível de forma
  estática ou em texto.

**Central (feature 005/006)**

- **FR-014**: A troca de etapas da central (Início ↔ Criar sala, Início ↔ Entrar na sala) MUST ter
  transição com sentido: avançar entra de um lado, voltar (botão do app, gesto ou "voltar" do
  Android) entra do lado oposto, sem mudar o histórico da feature 005.
- **FR-015**: Botões e cartões tocáveis MUST mostrar retorno de pressão em até 100 ms; botões
  inativos MUST NOT animar.
- **FR-016**: A seleção de um jogo em Criar sala MUST animar a marca de selecionado (entrar no novo,
  sair do anterior) sem mudar o tamanho dos cartões.
- **FR-017**: Listas de cartões (jogos, salas encontradas) MUST entrar em sequência rápida, com a
  lista inteira visível e tocável em até 400 ms, qualquer que seja o tamanho.
- **FR-018**: A troca de fase de Entrar (busca, nada encontrado, salas encontradas) MUST ser suave,
  sem salto brusco de layout, mantendo as regras de destaque da feature 006.

**Lobby, avisos e status**

- **FR-019**: Entradas e saídas de jogadores no lobby (host e jogador) MUST animar a lista e destacar
  uma vez a mudança do contador; chegadas em rajada MUST terminar em até 400 ms após a última.
- **FR-020**: Avisos (toasts) MUST usar um único movimento de entrada e saída em todo o app.
- **FR-021**: Mudanças de status de conexão e de sala MUST trocar com transição suave, e a ida do
  lobby para o jogo (e a volta) MUST ter a mesma transição curta em todos os jogos.

**Jogos atuais e partidas por turnos**

- **FR-022 (Bingo)**: O sorteio MUST animar a bola nova (até 600 ms) no host e nos jogadores; a
  marcação na cartela MUST animar marcar e desmarcar (até 200 ms); o botão BINGO! pronto MUST pulsar
  até ser usado; um BINGO! confirmado MUST mostrar a celebração ao vencedor (mascote comemorando,
  confete, até 3 s, encerrável) e um anúncio mais discreto aos demais; um BINGO! recusado MUST mostrar
  o movimento de recusa junto da mensagem.
- **FR-023 (Jogo da Velha)**: Cada jogada aceita MUST surgir na casa (até 250 ms) em todos os
  aparelhos que veem a mesa; a vitória MUST acender a linha vencedora em sequência; o empate
  ("velha") MUST esmaecer levemente o tabuleiro.
- **FR-024 (partidas por turnos, base da 003)**: O início da partida, a troca de vez ("Sua vez" com
  destaque único, sem repetição contínua), o resultado (vencedor com mascote comemorando; perdedor e
  empate sem celebração) e a revanche (tabuleiro limpo e quem começa em destaque) MUST ter
  transições próprias, iguais para todos os jogos de turnos.
- **FR-025**: O "pensando" do computador MUST ter um indicador em movimento discreto até a jogada
  chegar, e a jogada do computador MUST usar o mesmo movimento de uma jogada humana.
- **FR-026**: Espectadores e o painel do host MUST ver os mesmos movimentos de jogada dos jogadores
  da mesa; no painel com várias mesas, cada cartão de mesa MUST receber só um destaque curto por
  jogada.
- **FR-027**: Vitória por abandono ou por ausência do adversário por mais de 5 min (003) MUST mostrar
  o resultado com o motivo e o destaque de vitória, sem celebração completa (sem pulo do mascote nem
  confete); vitória por desistência do adversário conta como vitória normal; partida encerrada pelo
  host MUST voltar ao lobby sem celebração.
- **FR-028**: Nenhum movimento MUST revelar informação oculta (FR-005 da 003).

**Garantias e entrega**

- **FR-029**: Todas as garantias de layout das features 005 e 006 (320 px, paisagem baixa, sem
  rolagem horizontal, alvos ≥ 44 px, barras fixas ≤ 25% da altura) MUST continuar valendo, inclusive
  durante as animações.
- **FR-030**: As animações MUST ser verificadas por testes automatizados de ponta a ponta: com
  movimento ligado, os momentos do catálogo (Key Entities) animam; com movimento reduzido (aparelho
  ou opção do app), nenhuma animação fica em execução.
- **FR-031**: Os jogos das specs 009 a 019 MUST usar os movimentos nomeados do FR-002 para jogadas,
  capturas, quedas, viradas, dados, revelações e tempo, em vez de criar movimentos próprios; um jogo
  só cria movimento novo se nenhum nomeado servir, e então o acrescenta à biblioteca.
- **FR-032**: As animações já existentes (radar, mascote, bola do Bingo, carimbo, confete, marcas do
  Jogo da Velha, avisos) MUST passar a usar as durações, curvas e regras desta feature.
- **FR-033**: A versão entregue MUST ter código de versão maior que o da versão instalada anterior e
  instalar por cima, mantendo nome salvo, último jogo e tema.

### Key Entities

- **Duração e curva de movimento**: valores padronizados e nomeados (rápida, padrão, longa, jogo;
  entrar, sair, mover, saltar) que todas as animações usam.
- **Movimento nomeado**: entrar, sair, pressionar, selecionar, destacar, recusar, deslocar peça,
  cair, virar, capturar, rolar dado, revelar, contar tempo, comemorar; cada um com duração máxima,
  propriedades que move (posição, escala, rotação, opacidade) e estado final equivalente quando
  reduzido.
- **Preferência local "Reduzir animações"**: ligada ou desligada (padrão: desligada), guardada só
  neste aparelho junto às demais preferências locais (nome, último jogo, tema); combinada com o
  ajuste do aparelho: basta um pedir menos movimento.
- **Catálogo de momentos animados**: lista de cada momento (tela ou evento → movimento nomeado →
  duração) — etapas da central, pressão, seleção, listas, fases de Entrar, lobby, avisos, status,
  ida para o jogo, sorteio e marcação do Bingo, BINGO!, jogada e vitória do Jogo da Velha, vez,
  resultado, revanche, computador pensando — que os testes de ponta a ponta percorrem.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% dos momentos do catálogo de momentos animados mostram movimento com animações
  ligadas (verificado pelos testes de ponta a ponta).
- **SC-002**: Nenhuma transição de interface passa de 300 ms, nenhum movimento de jogo passa de
  600 ms e nenhuma celebração passa de 3 s.
- **SC-003**: Com "reduzir movimento" do aparelho ou "Reduzir animações" do app ligados, há 0
  animações em execução depois de cada troca de tela ou de estado da central, do lobby, do Bingo e
  do Jogo da Velha.
- **SC-004**: O retorno visual de um toque aparece em até 100 ms, e 0 toques se perdem quando feitos
  durante uma transição (testes de ponta a ponta).
- **SC-005**: Uma jogada continua aparecendo no aparelho do adversário, nos espectadores e no host em
  menos de 1 s (SC-001 da 003), com a animação incluída.
- **SC-006**: Num aparelho Android intermediário de referência, as transições da central e as
  animações do Bingo e do Jogo da Velha rodam com média de pelo menos 55 quadros por segundo e sem
  travada visível (nenhum quadro acima de 100 ms).
- **SC-007**: Todos os testes de layout das features 005 e 006 continuam passando, e nenhuma tela
  mostra rolagem horizontal durante uma animação em 320 px e em paisagem baixa.
- **SC-008**: Ao reconectar ou voltar do segundo plano no meio de uma partida, 0 animações de
  eventos passados são repetidas.
- **SC-009**: Em 2 aparelhos reais, o dono percorre a central, o lobby, uma rodada de Bingo e uma
  partida de Jogo da Velha, com animações ligadas e com "Reduzir animações", e aprova que o app
  "parece vivo" sem ficar lento nem cansativo (fecha o retorno da P19 sobre animações).

## Assumptions

- **Valores padrão**: 300 ms para a interface (pedido do dono), 600 ms para movimentos de jogo e
  3 s para celebrações são padrões razoáveis para jogos casuais em grupo: rápidos o bastante para
  não atrasar a mesa e longos o bastante para serem percebidos. A fase de planejamento pode
  refinar os valores dentro desses limites.
- **Opção no app**: "Reduzir animações" é uma opção simples (liga/desliga), ao lado da escolha de
  tema da feature 007; não existe nível intermediário ("menos animações") nem opção para desligar
  só a vibração nesta feature.
- **Ordem de entrega**: esta feature pode chegar antes ou depois da 007; ela usa as cores do tema
  vigente e não bloqueia nem é bloqueada pela 007. Os jogos 009 a 019 usam esta biblioteca se ela já
  existir; se ainda não existir, seguem as mesmas regras (só posição, escala, rotação e opacidade,
  limites de duração, reduzir movimento) e migram quando ela chegar.
- **Sem bibliotecas novas**: o movimento é feito com os recursos da própria plataforma, sem
  dependências de execução (princípio IV da constituição), e toda arte animada (confete, mascote,
  dado) é própria (princípio V).
- **Som**: efeitos sonoros ficam fora desta feature.
- **Sem mudança de regras nem de protocolo**: as animações são só visuais, nos aparelhos; o host
  continua autoritativo e os eventos de jogada já existentes (ex.: aviso de jogada aceita da base de
  partidas) bastam.
- **Tela de amostras**: a verificação da biblioteca usa uma tela de amostras só de desenvolvimento,
  que não aparece no catálogo de jogos nem no app publicado.
- **Aparelho de referência**: o "Android intermediário" do SC-006 é um dos 2 aparelhos reais do dono
  usados nas validações anteriores; a medição automatizada simula um processador mais lento.
- **Vibração**: continua como na 006 (15 ms nas ações principais), sem relação com a opção de
  reduzir animações.

## Out of Scope

- Efeitos sonoros e música.
- Animações específicas de cada jogo das specs 009 a 019 (cada spec de jogo define as suas usando a
  biblioteca desta feature).
- Salas ao vivo no Início e carrossel de jogos (item 1 da análise crítica, P19), que continuam fora.
- Novas poses ou personagens do mascote (as poses da 006 são reaproveitadas).
- Animações 3D, vídeos, imagens animadas pesadas ou efeitos de partículas além do confete.
- Ajuste fino de velocidade pelo usuário (ex.: controle deslizante de velocidade das animações).
