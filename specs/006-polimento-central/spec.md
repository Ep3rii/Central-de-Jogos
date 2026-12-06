# Feature Specification: Polimento de UI/UX da central (Início, Criar sala, Entrar na sala)

**Feature Branch**: `006-polimento-central`

**Created**: 2026-12-06

**Status**: Draft

**Input**: Análise crítica das telas da feature 005
([analise_critica.md](../005-navegacao-etapas/analise_critica.md), pendência P19): a estrutura e o
fluxo estão bons, mas o app "parece um utilitário bem-feito, não uma festa" — falta personalidade
além do Início, movimento, gente na tela e cor. Versão 3.2.2.

## Decisões do dono do produto

- **Escopo**: ganhos rápidos + busca com radar (itens 2 a 9 da análise). Fora: Início com salas por
  perto ao vivo e carrossel de jogos (item 1); nome da rede Wi‑Fi no selo (exigiria permissão de
  localização).
- **Início**: continua só com os dois botões **Criar sala** e **Entrar na sala** (a busca de salas
  continua só em Entrar), mas fica mais viva: botões na metade de baixo, selo "Rede local · sem
  internet", mascote ocupando o espaço, títulos menores.
- **Jogo pré-selecionado** em Criar sala: o último jogo criado neste aparelho; na primeira vez, o
  primeiro do catálogo.
- **Mascote**: novas poses próprias (procurando, esperando, comemorando) no mesmo estilo do atual,
  aprovadas pelo dono nas capturas de tela.
- **Entrega**: publicar a 3.2.2 como teste; é a primeira versão instalada **por cima** da 3.2.1 e
  fecha a verificação em aparelho real da P18.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Criar sala com um toque a menos e informações confiáveis (Priority: P1)

Quem vai ser o host abre **Criar sala** e já encontra o jogo que usou da última vez selecionado,
logo no topo, com uma cor própria, uma descrição curta que cabe inteira e uma faixa de jogadores que
faz sentido. O nome da sala vem depois, já sugerido. O botão de confirmar nunca parece quebrado.

**Why this priority**: é o caminho do host em toda sessão; hoje exige um toque a mais, mostra
informações estranhas ("1+ jogadores" no Jogo da Velha) e descrições cortadas no meio da frase, o
que faz o usuário desconfiar do app.

**Independent Test**: criar uma sala de Jogo da Velha, voltar ao Início, abrir Criar sala de novo e
confirmar com um único toque; conferir textos, cores e o estado do botão.

**Acceptance Scenarios**:

1. **Given** um aparelho que nunca criou sala, **When** abre Criar sala, **Then** o primeiro jogo do
   catálogo já aparece selecionado e o botão diz "Criar sala de <jogo>".
2. **Given** a última sala criada neste aparelho foi de Jogo da Velha, **When** abre Criar sala,
   **Then** o Jogo da Velha aparece selecionado e visível sem rolar.
3. **Given** o jogo lembrado não existe mais no catálogo, **When** abre Criar sala, **Then** o
   primeiro jogo do catálogo é selecionado, sem erro.
4. **Given** a tela Criar sala, **When** o usuário olha a ordem, **Then** a grade de jogos vem antes
   do campo "Nome da sala".
5. **Given** o Jogo da Velha no catálogo, **When** a ficha é exibida, **Then** a faixa de jogadores
   descreve como ele é jogado (em duplas por mesa ou contra o computador) — nunca "1+ jogadores".
6. **Given** qualquer jogo, **When** a ficha é exibida em 320 px, **Then** a descrição ocupa no
   máximo 2 linhas, termina numa frase completa (sem "…" no meio) e o texto completo continua
   disponível para leitores de tela.
7. **Given** os jogos do catálogo, **When** a grade é exibida, **Then** cada jogo tem uma cor de
   bloco da paleta do app, e jogos vizinhos não repetem a mesma cor.
8. **Given** um jogo selecionado, **When** o usuário olha a grade (inclusive com o tema escuro, sem
   cor ou em escala de cinza), **Then** o selecionado se distingue por mais de uma pista (borda,
   marca de confirmação e texto acessível "selecionado"), não só pela cor.
9. **Given** qualquer botão principal inativo do app (ex.: Início sem nome), **When** exibido,
   **Then** tem estilo neutro legível (contraste do texto ≥ 4,5:1) e uma dica curta ao lado explica o
   que falta.

---

### User Story 2 - Entrar na sala: a busca mostra que está viva e sempre há um próximo passo (Priority: P1)

Quem vai jogar abre **Entrar na sala** e vê um radar animado com o mascote procurando. As salas
aparecem como cartões em destaque. Se nada aparece, a tela não fica parada numa pergunta: o QR code
vira a ação principal, e uma ajuda clara diz o que fazer. Digitar o endereço fica guardado em
"Outras formas de entrar".

**Why this priority**: quem entra é a maioria (1 host para vários convidados); hoje a busca parece
travada ("Procurando salas…" estático), "Não encontrou a sala?" não tem resposta e três cartões
empilhados disputam a atenção.

**Independent Test**: abrir Entrar sem nenhum host na rede, observar o radar, esperar o estado
"nada encontrado" e conferir que o QR é a ação principal; depois abrir um host e ver a sala
aparecer em destaque.

**Acceptance Scenarios**:

1. **Given** a busca em andamento, **When** a tela é exibida, **Then** um radar animado com o
   mascote "procurando" mostra que a busca está acontecendo, com um texto de status curto.
2. **Given** "reduzir movimento" ligado no aparelho, **When** a busca está em andamento, **Then** o
   radar aparece parado (sem animação), e o texto de status continua informando a busca.
3. **Given** nenhuma sala encontrada depois de ~10 s, **When** a tela é exibida, **Then** o botão
   "Ler QR code" é a ação principal (destaque laranja, metade de baixo da tela) e uma ajuda curta
   explica as causas comuns (mesma Wi‑Fi, host com o painel aberto, rede de visitantes), com ações
   ("Ler QR code", "Procurar de novo").
4. **Given** salas encontradas, **When** a lista é exibida, **Then** os cartões das salas são o
   conteúdo principal e o QR passa a ação secundária.
5. **Given** a tela Entrar, **When** o usuário procura o endereço manual, **Then** ele está recolhido
   em "Outras formas de entrar" e abre com um toque, mantendo o comportamento da 3.2.1 (validação,
   erro, entrar).
6. **Given** a tela Entrar em 360×740, **When** exibida, **Then** há no máximo um bloco de destaque
   (radar ou lista) e uma ação principal, sem três cartões empilhados com o mesmo peso.
7. **Given** o navegador (fora do app, sem busca), **When** a tela Entrar é exibida, **Then** ela
   continua mostrando o QR e o endereço da sala servida, como na 3.2.1.

---

### User Story 3 - Início vivo, com o polegar alcançando as ações (Priority: P2)

O Início deixa de ter metade da tela vazia: o mascote e o selo "Rede local · sem internet" ocupam o
espaço de cima, e os dois botões ficam na metade de baixo, onde o polegar alcança.

**Why this priority**: é a primeira impressão e reforça a promessa principal do app (funciona sem
internet), mas não bloqueia nenhum fluxo.

**Independent Test**: abrir o Início em 360×740 e 412×915 e medir a posição dos botões e a área vazia.

**Acceptance Scenarios**:

1. **Given** o Início em retrato, **When** exibido, **Then** os botões Criar sala e Entrar na sala
   estão na metade de baixo da tela e o espaço vazio contínuo não passa de 25% da altura.
2. **Given** o Início, **When** exibido, **Then** o selo "Rede local · sem internet" aparece.
3. **Given** a primeira abertura, **When** o campo de nome aparece, **Then** a dica sugere um nome de
   pessoa (ex.: "Como a galera te chama?") e o comportamento da 3.2.1 continua (botões inativos até
   preencher).
4. **Given** o Início em paisagem baixa (faixa da feature 005), **When** exibido, **Then** os botões
   continuam visíveis sem rolar.

---

### User Story 4 - Personalidade e resposta ao toque em todo o app (Priority: P3)

O mascote aparece em poses diferentes nos momentos que pedem: procurando (busca), esperando (sala do
host sem jogadores, jogador aguardando o jogo) e comemorando (vitória). Toques nas ações principais
dão uma vibração curta, quando o aparelho suporta.

**Why this priority**: é o que dá o "algo" que falta, mas depende das telas das histórias 1 e 2.

**Independent Test**: percorrer busca, espera e vitória vendo as poses; tocar Criar/Entrar/Ler QR num
aparelho real e sentir a vibração.

**Acceptance Scenarios**:

1. **Given** as três poses novas, **When** comparadas ao mascote atual, **Then** seguem o mesmo
   estilo (traço, cores da paleta) e são arte própria do projeto.
2. **Given** a sala do host sem jogadores ou o jogador esperando o jogo começar, **When** exibida,
   **Then** aparece o mascote "esperando".
3. **Given** uma vitória (BINGO! confirmado do próprio jogador ou vitória no Jogo da Velha), **When**
   exibida, **Then** aparece o mascote "comemorando".
4. **Given** um aparelho com vibração, **When** o usuário toca uma ação principal (Criar sala, Entrar
   na sala, confirmar criação, Ler QR code, entrar numa sala da lista), **Then** sente uma vibração
   curta (≤ 30 ms); sem suporte, nada acontece e nada quebra.
5. **Given** "reduzir movimento" ligado, **When** qualquer animação nova seria exibida, **Then** ela
   não roda (ou fica reduzida a uma troca sem movimento).

### Edge Cases

- Catálogo com 1 jogo: ele vem selecionado (já era assim); com 12 jogos, as cores não se repetem
  entre vizinhos e a grade continua rolando com o botão fixo (garantia da 005).
- O último jogo lembrado foi removido do catálogo numa atualização: seleciona o primeiro.
- Armazenamento local indisponível: pré-seleção cai no primeiro jogo, sem erro.
- Descrição longa demais para 2 linhas: o texto curto da ficha é escrito para caber; o texto
  completo fica acessível (leitor de tela e toque longo/título).
- Busca com erro (permissão de rede local negada): o radar para, o erro aparece no status (até 2
  linhas, como na 005) e o QR continua como ação principal.
- Sala aparece depois do estado "nada encontrado": a lista volta a ser o destaque e o QR volta a ser
  secundário, sem pular o layout de forma brusca.
- Paisagem baixa: radar e mascote reduzidos para não empurrar a lista ou o QR para fora da tela.
- Navegador servido pelo host Node: Criar sala continua sem o campo de nome da sala; a pré-seleção
  vale do mesmo jeito.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Criar sala MUST pré-selecionar o último jogo criado neste aparelho; sem histórico, ou se
  o jogo não existir mais, MUST selecionar o primeiro jogo do catálogo.
- **FR-002**: O jogo lembrado MUST ser gravado só quando uma sala é de fato criada (confirmar), não ao
  tocar na grade.
- **FR-003**: Em Criar sala, a grade de jogos MUST vir antes do campo "Nome da sala".
- **FR-004**: Cada jogo MUST exibir uma faixa de jogadores escrita para ele, fiel a como é jogado; o
  Jogo da Velha MUST indicar duplas por mesa ou contra o computador.
- **FR-005**: Cada jogo MUST ter uma descrição curta que caiba em até 2 linhas a 320 px sem corte no
  meio da frase; o texto completo MUST continuar acessível.
- **FR-006**: Cada jogo MUST ter uma cor de bloco tirada da paleta do app, distribuída de modo que
  jogos vizinhos na grade não repitam cor, para pelo menos 12 jogos.
- **FR-007**: O jogo selecionado MUST se distinguir por pelo menos duas pistas além da cor e expor o
  estado selecionado a leitores de tela.
- **FR-008**: Botões principais inativos MUST usar um estilo neutro com texto de contraste ≥ 4,5:1 e
  uma dica visível explicando o que falta.
- **FR-009**: Entrar na sala MUST mostrar um radar com o mascote "procurando" enquanto a busca roda,
  com texto de status.
- **FR-010**: Sem salas encontradas após ~10 s de busca (ou com erro de busca), o QR MUST virar a
  ação principal, acompanhado de uma ajuda com as causas comuns e as ações "Ler QR code" e "Procurar
  de novo".
- **FR-011**: Com salas encontradas, a lista MUST ser o destaque e o QR MUST passar a ação secundária.
- **FR-012**: O endereço digitado MUST ficar recolhido em "Outras formas de entrar", preservando
  validação, erros e o comportamento de entrar da 3.2.1.
- **FR-013**: O Início MUST manter só as ações Criar sala e Entrar na sala, posicionadas na metade de
  baixo da tela em retrato, com o selo "Rede local · sem internet" e o mascote no espaço de cima;
  títulos MUST ficar menores que na 3.2.1.
- **FR-014**: A dica do campo de nome MUST sugerir um nome de pessoa.
- **FR-015**: O app MUST ter três poses novas do mascote (procurando, esperando, comemorando), arte
  própria no estilo do atual, usadas na busca, na espera (host sem jogadores, jogador aguardando) e
  na vitória.
- **FR-016**: Animações novas MUST ser curtas e MUST respeitar a preferência "reduzir movimento".
- **FR-017**: Toques nas ações principais MUST gerar uma vibração curta quando o aparelho suportar, e
  MUST NOT falhar ou atrasar a ação quando não suportar.
- **FR-018**: Todas as garantias de layout da feature 005 (320 px, paisagem baixa, sem estouro
  horizontal, alvos ≥ 44 px, barras fixas ≤ 25% da altura) MUST continuar valendo nas telas
  alteradas.
- **FR-019**: A versão MUST ser 3.2.2 com código de versão maior que o da 3.2.1 e assinada com a
  chave fixa, para instalar por cima da 3.2.1 sem desinstalar e mantendo o nome salvo.

### Key Entities

- **Jogo do catálogo** (já existe): ganha uma faixa de jogadores escrita (texto), uma descrição curta
  (até 2 linhas) além da completa, e uma cor de bloco (da paleta).
- **Preferência local "último jogo criado"**: identificador do jogo, gravado ao confirmar a criação
  de uma sala; só neste aparelho.
- **Estado da busca em Entrar** (já existe): ganha a fase "nada encontrado ainda" (após ~10 s sem
  salas ou com erro), que decide se o destaque é o radar, a lista ou o QR.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Criar uma sala do mesmo jogo da última vez leva **1 toque** a partir da tela Criar sala
  (antes: 2).
- **SC-002**: Nenhuma ficha de jogo mostra descrição cortada no meio da frase em 320, 360 e 412 px de
  largura; nenhuma mostra "1+ jogadores" para um jogo que não se joga sozinho.
- **SC-003**: Em Entrar sem host na rede, em até 12 s o QR aparece como ação principal; em nenhum
  momento a tela fica só com um texto estático de busca.
- **SC-004**: No Início em retrato (360×740 e 412×915), o centro dos dois botões fica abaixo de 50%
  da altura da tela e nenhum espaço vazio contínuo passa de 25% da altura.
- **SC-005**: Texto de botões inativos com contraste ≥ 4,5:1 contra o fundo do botão.
- **SC-006**: Em Entrar (360×740), no máximo 1 bloco de destaque e 1 ação principal visíveis ao mesmo
  tempo.
- **SC-007**: A 3.2.2 instala por cima da 3.2.1 num aparelho real sem desinstalar e mantém "Olá,
  <nome>" (fecha a P18).
- **SC-008**: Em 2 aparelhos reais, o dono aprova as poses do mascote e a nova Entrar (radar, QR
  principal) nas capturas e no uso.

## Assumptions

- A paleta atual (laranja, amarelo, creme, marinho e tons de apoio da identidade da feature 004) é
  suficiente para as cores por jogo; nenhuma cor nova de marca é criada.
- "~10 s" para o estado "nada encontrado" é um padrão razoável: salas por perto aparecem em até 5 s
  (meta da 005), então o dobro evita trocar o destaque cedo demais.
- O jogo lembrado fica no armazenamento local do aparelho, ao lado do nome salvo; não vai para a rede
  nem para o host.
- As faixas de jogadores e descrições curtas são escritas à mão por jogo (2 hoje), sem mudar as
  regras dos jogos nem o protocolo.
- "Comemorando" aparece só para o próprio vencedor (jogador) e na tela do host ao anunciar o
  vencedor; não cria telas novas.
- A vibração usa o recurso do aparelho quando houver; no navegador sem suporte, é ignorada.
- Sem mudança no núcleo dos jogos, no protocolo, no host Node ou no Android além da troca de versão.
