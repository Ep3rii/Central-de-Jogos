# Feature Specification: Tema claro e escuro

**Feature Branch**: `007-tema-claro-escuro`

**Created**: 2026-12-06

**Status**: Draft

**Input**: Retorno do dono do produto sobre a P16 (identidade validada em aparelhos reais): "identidade
do app boa, porém aparecem apenas 2 cores de 3 escolhidas, app continua um pouco sombrio. Ele deveria
ter a opção modo claro e modo escuro." A terceira cor da paleta (amarelo-sol `#FFC24A`, terciária)
quase não aparece e o app, só escuro, parece sombrio. Versão alvo 3.3.0.

## Decisões do dono do produto

- **Identidade aprovada** (feature 004, validada em aparelhos reais): nome, mascote, ícone, paleta
  (marinho `#141B2D`, laranja `#FF6A3D`, amarelo-sol `#FFC24A` terciário, creme `#F4F1EA`) e fontes
  continuam. Esta feature não cria cores de marca novas.
- **Problema relatado**: só 2 das 3 cores escolhidas aparecem (marinho e laranja); o amarelo-sol
  precisa ficar visível. O app "continua um pouco sombrio".
- **Pedido**: o app MUST oferecer **modo claro e modo escuro**.
- **Decisões anteriores que continuam valendo e que este tema precisa respeitar**:
  - Feature 004: botões laranja com texto marinho; contraste de texto ≥ 4,5:1; tokens de cor
    centralizados na folha de estilo comum do app; nenhuma fonte ou arte baixada da internet.
  - Feature 005: garantias de layout (320 px, paisagem baixa, sem estouro horizontal, alvos ≥ 44 px,
    barras fixas ≤ 25% da altura).
  - Feature 006: o Início continua só com as duas ações **Criar sala** e **Entrar na sala**; cor de
    bloco por jogo tirada da paleta (sol, laranja, creme, menta); jogo selecionado reconhecível sem
    depender só da cor, "inclusive com o tema escuro, sem cor ou em escala de cinza" (006, US1
    cenário 8); botões inativos neutros com contraste ≥ 4,5:1; animações só sem "reduzir movimento".
  - Feature 003 (Clarifications de 2026-12-05 e requisitos): as telas de partida dos três modos
    (mesas simultâneas, escolha do host, quem ganha fica), a visão de espectador, o painel do host com
    várias mesas, o placar da sessão, a revanche, a reconexão de 5 min e o adversário computador
    (fácil, médio, difícil) existem para todos os jogos de duas pessoas; todas essas telas precisam
    ficar legíveis nos dois temas. O tabuleiro aparece sempre inteiro em 320 px, sem rolagem
    horizontal, de 320 px a tablets em paisagem (003, Edge Cases e SC-004). As cores ou lugares
    sorteados (FR-007a: X e O, brancas e pretas, cores do Ludo) identificam os lados da partida e
    precisam continuar distinguíveis e com o mesmo nome nos dois temas.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Escolher entre claro, escuro ou automático (Priority: P1)

Quem usa o app (host ou jogador, no app ou no navegador) encontra, a partir do Início, a opção
**Aparência** com três escolhas: **Automático** (segue o aparelho), **Claro** e **Escuro**. Por padrão
o app está em Automático. A escolha vale na hora, fica guardada no aparelho e é aplicada já na
abertura seguinte, sem piscar o tema errado antes.

**Why this priority**: é o pedido direto do dono e o que resolve o "sombrio": quem prefere telas
claras passa a tê-las, e quem já usa o aparelho no modo claro recebe o tema claro sem fazer nada.

**Independent Test**: com o aparelho no modo claro do sistema, abrir o app pela primeira vez e ver o
tema claro; trocar para Escuro em Aparência, fechar o app, abrir de novo e ver o escuro desde o
primeiro instante; voltar para Automático e trocar o modo do sistema com o app aberto.

**Acceptance Scenarios**:

1. **Given** um aparelho que nunca escolheu aparência e está no modo claro do sistema, **When** abre o
   app, **Then** vê o tema claro; **Given** o sistema no modo escuro, **Then** vê o tema escuro.
2. **Given** o Início, **When** o usuário procura a opção de aparência, **Then** encontra um controle
   discreto (ícone com nome acessível "Aparência", alvo ≥ 44 px) que não compete com Criar sala e
   Entrar na sala, e que abre as três escolhas com a atual marcada.
3. **Given** o tema claro, **When** o usuário escolhe Escuro, **Then** todas as partes visíveis da
   tela trocam de tema na hora, sem recarregar a página e sem perder o que estava digitado.
4. **Given** a escolha Escuro salva, **When** o app (ou a página no navegador) abre de novo, **Then**
   o primeiro quadro exibido já está no tema escuro (nenhum quadro no tema errado).
5. **Given** a escolha Automático, **When** o modo do sistema muda com o app aberto, **Then** o app
   acompanha a mudança em até 1 s, sem recarregar e sem perder a sala ou a partida.
6. **Given** a escolha Claro ou Escuro, **When** o modo do sistema muda, **Then** o app mantém a
   escolha manual.
7. **Given** um jogador no navegador, dentro da sala, **When** abre a opção Aparência, **Then** pode
   trocar o tema sem sair da sala, e a troca não interrompe a conexão.

---

### User Story 2 - As três cores da marca aparecem nos dois temas (Priority: P1)

Em qualquer tema, o app mostra a identidade completa: marinho, laranja **e amarelo-sol**. O amarelo
aparece em destaques (selo "Rede local · sem internet", halo atrás do mascote, marcadores de vez,
placar, "sua vez", vencedor, cor de bloco dos jogos) e nunca como texto ilegível. O tema claro tem
fundo creme e texto marinho; o escuro mantém o marinho, mas com o amarelo presente.

**Why this priority**: é a outra metade da queixa ("aparecem apenas 2 cores de 3"); sem isso, o tema
claro só troca o fundo e o problema de identidade continua.

**Independent Test**: tirar capturas do Início, Criar sala, Entrar, painel do host e tela do jogador
nos dois temas e conferir que as três cores da marca aparecem sem rolar e que todo texto passa no
contraste.

**Acceptance Scenarios**:

1. **Given** o Início, Criar sala, Entrar, painel do host (lobby) e lobby do jogador, **When**
   exibidos em qualquer tema, **Then** cada tela mostra sem rolar pelo menos um elemento em
   amarelo-sol, um em laranja e um em marinho.
2. **Given** o mascote no Início ou em qualquer pose (procurando, esperando, comemorando), **When**
   exibido em qualquer tema, **Then** aparece sobre um halo ou área em amarelo-sol que o destaca do
   fundo.
3. **Given** o tema claro, **When** um texto aparece em laranja ou amarelo, **Then** ele só é usado
   se tiver contraste ≥ 4,5:1 com o fundo; caso contrário, o elemento usa a cor como preenchimento
   com texto marinho por cima.
4. **Given** os dois temas, **When** um botão principal laranja é exibido, **Then** o texto é marinho
   (decisão da 004) e o contraste é ≥ 4,5:1.
5. **Given** a grade de jogos em Criar sala (cores de bloco da 006), **When** exibida no tema claro,
   **Then** cada bloco continua com a sua cor, inclusive o bloco "creme", que se distingue do fundo
   creme por borda ou tom; e o jogo selecionado continua reconhecível por mais de uma pista além da
   cor.
6. **Given** um botão principal inativo, **When** exibido em qualquer tema, **Then** usa o estilo
   neutro da 006 com contraste ≥ 4,5:1.

---

### User Story 3 - Jogos e telas de sala legíveis nos dois temas (Priority: P1)

Painel do host, tela do jogador, Bingo, Jogo da Velha (com as telas de partida da 003: mesas,
espectador, placar, revanche, computador), leitor de QR e avisos (conexão perdida, sala encerrada,
removido da sala) ficam legíveis e bonitos nos dois temas. Peças e lados da partida continuam
distinguíveis.

**Why this priority**: o tema só vale se cobre o app inteiro; uma tela que ficou escura no meio do
tema claro (ou com texto sumindo) parece defeito.

**Independent Test**: jogar uma rodada de Bingo e uma partida de Jogo da Velha (com espectador e
contra o computador) em cada tema, conferindo cartela, bolas sorteadas, tabuleiro, marcas de X e O,
"sua vez", vitória, placar e os avisos de conexão.

**Acceptance Scenarios**:

1. **Given** qualquer tela de host, jogador ou jogo, **When** exibida em qualquer tema, **Then** todo
   texto tem contraste ≥ 4,5:1 (≥ 3:1 para texto grande e ícones) e nenhuma área fica no tema oposto.
2. **Given** o Jogo da Velha, **When** exibido em qualquer tema, **Then** X e O usam cores diferentes
   entre si, com contraste ≥ 3:1 contra a casa, e também se distinguem pela forma.
3. **Given** a cartela do Bingo, **When** números são marcados, **Then** a marcação é visível nos dois
   temas por mais de uma pista (cor e sinal), e a última bola sorteada se destaca.
4. **Given** o painel do host com várias mesas (modo mesas simultâneas) ou a fila do "quem ganha
   fica", **When** exibido em qualquer tema, **Then** mesas, fila e placar são legíveis e a mesa ou
   jogador da vez se destaca.
5. **Given** o QR code da sala (painel do host ou Entrar), **When** exibido em qualquer tema, **Then**
   aparece sempre com módulos escuros sobre fundo claro, com margem clara, e é lido pelo leitor do
   próprio app e pela câmera de outro aparelho.
6. **Given** o leitor de QR aberto, **When** exibido em qualquer tema, **Then** a moldura, os textos e
   a tela de permissão da câmera são legíveis.
7. **Given** os avisos de conexão perdida, sala encerrada e removido da sala, **When** exibidos em
   qualquer tema, **Then** são legíveis e mantêm o mesmo texto e comportamento de antes.

---

### User Story 4 - Barras do sistema, splash e navegador acompanham o tema (Priority: P2)

No app Android, a barra de status e a barra de navegação acompanham o tema em uso (fundo e ícones),
e a tela de abertura segue o modo do sistema. No navegador do jogador, a cor da barra do navegador e
os controles nativos (campos, rolagem) também acompanham.

**Why this priority**: sem isso o tema claro fica "emoldurado" por barras marinhas, o que parece
inacabado; mas não impede o uso.

**Independent Test**: no app, alternar Claro e Escuro e observar as barras do sistema; abrir o app com
o sistema no modo claro e observar a abertura; no navegador, abrir a tela do jogador nos dois temas.

**Acceptance Scenarios**:

1. **Given** o app no tema claro, **When** exibido, **Then** as barras de status e de navegação têm
   fundo claro e ícones escuros; no tema escuro, fundo marinho e ícones claros.
2. **Given** uma troca de tema dentro do app, **When** concluída, **Then** as barras do sistema
   acompanham em até 1 s.
3. **Given** o sistema no modo claro, **When** o app é aberto do zero, **Then** a tela de abertura usa
   fundo claro com o ícone; no modo escuro, o fundo marinho atual.
4. **Given** o navegador do jogador, **When** a página abre em qualquer tema, **Then** campos,
   seletores e barras de rolagem nativos seguem o tema, e a cor da barra do navegador acompanha o
   fundo.

---

### User Story 5 - Base pronta para os próximos jogos (Priority: P3)

Quem desenvolve um jogo novo (features 009 a 019) usa só os nomes de cor do tema (fundo, cartão,
texto, destaque, sol, laranja, peças etc.) e o jogo funciona nos dois temas sem nenhum ajuste extra.

**Why this priority**: evita que cada um dos 11 jogos planejados refaça o trabalho, mas não muda nada
para o usuário nesta versão.

**Independent Test**: uma verificação automática encontra zero cores fixas fora da lista central de
cores do tema nas telas e nos jogos existentes; o contrato de plugin descreve os nomes de cor
disponíveis.

**Acceptance Scenarios**:

1. **Given** as telas e os clientes dos jogos existentes, **When** a verificação automática roda,
   **Then** nenhuma cor fixa aparece fora da lista central (exceções explícitas e justificadas, na
   lista fechada do FR-020: QR code, artes de marca, fundo inicial antes da folha de estilo,
   manifesto e recursos nativos).
2. **Given** o contrato de plugin de jogo, **When** um desenvolvedor o lê, **Then** encontra a lista
   de nomes de cor do tema, o significado de cada um e a regra "jogos não definem cores próprias
   fora dessa lista".

### Edge Cases

- **Armazenamento local indisponível** (modo privado, cota cheia): o app usa Automático, sem erro; a
  troca manual vale até fechar a página.
- **Valor salvo inválido ou de versão futura**: tratado como Automático.
- **Aparelho ou navegador que não informa o modo do sistema** (ex.: Android 8 e 9, sem modo escuro do
  sistema): Automático usa o tema claro; Claro e Escuro funcionam normalmente.
- **Jogador em hosts diferentes**: o navegador guarda os dados por endereço, então a escolha fica
  guardada por endereço da sala. Quem entra pelo **app** leva a escolha junto (Claro ou Escuro) ao
  abrir a sala de outro aparelho, e ela passa a valer naquele endereço; quem entra pelo **navegador**
  (QR lido pela câmera ou endereço digitado) começa em Automático num endereço novo (o modo do sistema
  costuma já dar o tema certo) e pode trocar dentro da sala.
- **Troca de tema durante a partida**: só muda a aparência; a vez, o tempo, a conexão, a reconexão de
  5 min e o placar da sessão não são afetados. Nenhuma mensagem vai para o host.
- **Conexão perdida ou host encerrou a sala**: os avisos aparecem no tema em uso; ao voltar à central,
  o tema continua o mesmo.
- **Cada aparelho tem o seu tema**: o host não impõe tema aos jogadores; um jogador no claro e outro
  no escuro veem a mesma partida.
- **320 px e paisagem baixa**: o controle de aparência cabe no cabeçalho sem empurrar as ações; os
  dois temas têm exatamente o mesmo layout (só mudam cores e sombras), então as garantias da 005 e da
  006 valem igualmente nos dois.
- **Troca de tema no meio de uma animação ou celebração** (feature 008): a animação continua e passa
  a usar as cores do tema novo; nenhuma cor do tema antigo fica presa na tela.
- **"Reduzir movimento"**: a troca de tema é instantânea, sem transição; sem a preferência, uma
  transição curta (≤ 200 ms) é permitida, seguindo as regras da feature 008 quando ela existir.
- **Tela de abertura com escolha manual diferente do sistema** (ex.: sistema escuro, escolha Claro): a
  abertura segue o sistema (aparece antes do app ler a escolha) e o app entra direto no tema
  escolhido, sem um quadro intermediário no tema errado dentro do app.
- **Artes de jogo** (ícone opcional `icon.svg` de cada jogo, cartão do jogo): continuam legíveis sobre
  o bloco colorido nos dois temas.
- **Escala de cinza / daltonismo**: estados importantes (selecionado, sua vez, marcado, vencedor)
  nunca dependem só da cor, em nenhum tema.
- **Brilho alto ao ar livre / tela projetada do host**: o tema claro é o recomendado nesses casos;
  nenhuma regra muda.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O app MUST oferecer dois temas completos, **Claro** e **Escuro**, que cobrem todas as
  telas: central (Início, Criar sala, Entrar), painel do host, tela do jogador, clientes do Bingo e do
  Jogo da Velha (incluindo as telas de partida da 003), leitor de QR, janelas e avisos.
- **FR-002**: O usuário MUST poder escolher a aparência entre **Automático**, **Claro** e **Escuro**;
  o padrão MUST ser Automático, que segue o modo claro/escuro do aparelho.
- **FR-003**: A escolha de aparência MUST estar acessível a partir do Início por um controle discreto
  (não uma terceira ação principal), com alvo ≥ 44 px e nome acessível, e também na tela do jogador e
  no painel do host, sem sair da sala.
- **FR-004**: A escolha MUST ser guardada só no aparelho, numa preferência local com o prefixo do app
  (`juntaai.*`, regra de identidade da constituição), e MUST NOT ser enviada ao host ou aos outros
  jogadores.
- **FR-005**: O tema guardado MUST ser aplicado antes do primeiro quadro de cada tela; nenhuma tela
  pode aparecer, mesmo por um instante, no tema diferente do que será usado.
- **FR-006**: Uma troca de tema (manual, ou do sistema em Automático) MUST valer na hora, sem
  recarregar, sem perder campos preenchidos, sala, partida ou conexão.
- **FR-007**: Em Automático, o app MUST acompanhar mudanças do modo do sistema com o app aberto; sem
  informação do sistema, MUST usar o tema claro.
- **FR-008**: Os dois temas MUST usar só as cores da paleta da 004 (marinho, laranja, amarelo-sol,
  creme) e tons derivados delas, mais as cores de apoio já existentes (menta de sucesso, vermelho de
  perigo, neutros); nenhuma cor de marca nova. Isso inclui as cores hoje fora da paleta: bolas do
  Bingo, confete e cores dos avatares (inicial do nome) dos jogadores.
- **FR-009**: O tema claro MUST ter fundo creme (ou tons dele) com texto marinho; o tema escuro MUST
  manter o fundo marinho atual.
- **FR-010**: O amarelo-sol e o laranja MUST aparecer, sem rolar, como elemento de interface (não só
  dentro das artes do logotipo ou do mascote) em cada uma das telas Início, Criar sala, Entrar, lobby
  do host e lobby do jogador, nos dois temas. Para garantir isso em toda tela, o cabeçalho de cada
  tela (cabeçalho do Início, cabeçalho das etapas Criar sala e Entrar, barra do topo do host e do
  jogador) MUST ter uma **faixa da marca** decorativa em laranja e amarelo-sol. Além disso, o
  amarelo-sol MUST aparecer no selo "Rede local · sem internet" (Início), no halo do mascote (onde
  houver mascote) e nos destaques de estado (sua vez, selecionado, vencedor, número marcado).
- **FR-011**: Todo texto MUST ter contraste ≥ 4,5:1 com o seu fundo, e texto grande, ícones e peças
  ≥ 3:1, nos dois temas; cores que não alcançam isso como texto (ex.: amarelo ou laranja sobre creme)
  MUST ser usadas só como preenchimento, com texto marinho por cima.
- **FR-012**: Botões principais laranja MUST ter texto marinho nos dois temas; botões inativos MUST
  manter o estilo neutro da 006 com contraste ≥ 4,5:1.
- **FR-013**: Estados de jogo e de interface (selecionado, sua vez, número marcado, última bola,
  vencedor, desconectado) MUST ser identificáveis por pelo menos uma pista além da cor, nos dois
  temas.
- **FR-014**: Peças e lados da partida (X e O; e, nos próximos jogos, brancas e pretas, cores do Ludo,
  frotas etc.) MUST se distinguir entre si e do tabuleiro com contraste ≥ 3:1 nos dois temas e MUST
  manter o nome do lado (ex.: "brancas" continuam claras e "pretas" continuam escuras) em qualquer
  tema.
- **FR-015**: O QR code da sala MUST ser exibido sempre com módulos escuros sobre fundo claro e margem
  clara, em qualquer tema.
- **FR-016**: As cores de bloco por jogo da 006 (sol, laranja, creme, menta) MUST continuar
  distinguíveis no tema claro, inclusive o bloco creme sobre fundo creme (borda ou tom).
- **FR-017**: No app Android, as barras de status e de navegação MUST acompanhar o tema em uso
  (fundo e cor dos ícones), inclusive após troca manual.
- **FR-018**: A tela de abertura do app Android MUST seguir o modo do sistema (fundo claro no modo
  claro, marinho no escuro), mantendo o ícone da marca.
- **FR-019**: No navegador, controles nativos (campos, seletores, rolagem) e a cor da barra do
  navegador MUST acompanhar o tema em uso.
- **FR-020**: Todas as cores das telas e dos jogos MUST vir de uma lista central de cores do tema
  (tokens) na folha de estilo comum do app; telas e jogos MUST NOT definir cores fixas fora dela,
  exceto o QR code, as artes de marca (mascote, ícone e arte opcional de cada jogo) e o fundo inicial
  aplicado antes de a folha de estilo carregar, além dos arquivos que não são telas (manifesto e
  recursos nativos do Android); essas exceções ficam numa lista fechada, registrada no contrato de
  cores e no teste. Isso MUST ser verificável por teste automático.
- **FR-021**: O contrato de plugin de jogo MUST documentar os nomes de cor do tema disponíveis aos
  jogos e a regra de não usar cores fixas, para que os jogos das features 009 a 019 funcionem nos dois
  temas sem ajuste.
- **FR-022**: A troca de tema MUST ser instantânea com "reduzir movimento" ligado; sem a preferência,
  uma transição de no máximo 200 ms é permitida (seguindo a feature 008, se já existir).
- **FR-023**: Os dois temas MUST ter o mesmo layout (dimensões, posições, quebras de linha); todas as
  garantias de layout da 005 e da 006 (320 px, paisagem baixa, sem estouro horizontal, alvos ≥ 44 px,
  barras fixas ≤ 25% da altura, descrições em ≤ 2 linhas) MUST valer nos dois.
- **FR-024**: Os testes de ponta a ponta MUST gerar capturas de tela das telas principais e dos jogos
  existentes nos dois temas, em 320 px e 360 px de largura e em paisagem baixa, e MUST verificar o
  contraste dos textos.
- **FR-025**: Nenhuma regra de jogo, o protocolo de rede ou o host Node MUST mudar por causa do tema;
  `npm test` continua passando.
- **FR-026**: A versão MUST ser 3.3.0, com código de versão maior que o da 3.2.2, assinada com a chave
  fixa, instalando por cima da 3.2.2 sem desinstalar e mantendo as preferências salvas (nome, último
  jogo).

### Key Entities

- **Preferência de aparência**: valor local do aparelho (Automático, Claro ou Escuro; padrão
  Automático), gravado ao escolher em Aparência; nunca vai para a rede.
- **Tema efetivo**: Claro ou Escuro, decidido pela preferência e, em Automático, pelo modo do
  sistema; determina as cores de todas as telas, das barras do sistema e da barra do navegador.
- **Lista de cores do tema (tokens)**: nomes de cor com papel definido (fundo, cartão, linha, texto,
  texto secundário, ação, texto sobre ação, destaque sol, sucesso, perigo, inativo, cores de bloco,
  cores de peças/lados), cada um com um valor para o tema claro e outro para o escuro.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Com o aparelho no modo claro e sem escolha salva, o app abre no tema claro em 100% das
  aberturas; com escolha manual salva, 0 quadros no tema errado nas capturas da abertura de cada tela.
- **SC-002**: Trocar o tema leva no máximo **2 toques** a partir do Início (abrir Aparência e escolher)
  e a tela inteira muda em até 1 s, sem perder sala, partida ou texto digitado.
- **SC-003**: Nas capturas do Início, Criar sala, Entrar, lobby do host e lobby do jogador, **3 de 3**
  cores da marca (marinho, laranja, amarelo-sol) aparecem sem rolar, nos dois temas (antes: 2 de 3).
- **SC-004**: 100% dos textos das telas e jogos existentes passam no contraste (≥ 4,5:1; ≥ 3:1 para
  texto grande, ícones e peças) nos dois temas, medido automaticamente nas capturas de ponta a ponta.
- **SC-005**: Zero cores fixas fora da lista central do tema nas telas e nos clientes dos jogos (com
  as exceções registradas), conferido por teste automático.
- **SC-006**: Capturas em 320 px, 360 px e paisagem baixa, nos dois temas, sem estouro horizontal e
  com as mesmas posições de elementos entre os temas.
- **SC-007**: O QR code da sala é lido pelo leitor do app em outro aparelho nos dois temas, na primeira
  tentativa.
- **SC-008**: A 3.3.0 instala por cima da 3.2.2 num aparelho real sem desinstalar e mantém o nome
  salvo.
- **SC-009**: Em 2 aparelhos reais, o dono do produto usa o app nos dois temas (Início, criar e entrar
  numa sala, uma rodada de Bingo e uma partida de Jogo da Velha), confirma que o amarelo-sol aparece e
  que o app não parece mais sombrio, e aprova as barras do sistema e a abertura; isso fecha o item
  restante da P16.

## Assumptions

- O padrão **Automático** foi escolhido porque o dono pediu "modo claro e modo escuro" e a maioria
  dos aparelhos já tem esse ajuste no sistema; quem nunca mexer recebe o tema do próprio aparelho.
- Sem informação do sistema (Android 8 e 9, navegadores antigos), Automático usa o **claro**, que é o
  que o navegador costuma informar nesses casos e responde à queixa de app sombrio.
- O controle **Aparência** fica no cabeçalho do Início como ícone (não como terceira ação principal,
  preservando a decisão da 006) e também está disponível na tela do jogador e no painel do host.
- No navegador do jogador, a preferência fica guardada por endereço da sala (é como o navegador separa
  os dados locais). Quem entra pelo app leva a escolha manual na própria abertura da sala (nada passa
  pelo host); quem entra só pelo navegador começa em Automático num endereço novo, o que é aceitável
  porque Automático já costuma dar o tema certo.
- A **faixa da marca** (FR-010) é uma linha fina decorativa (poucos pixels) em laranja e amarelo-sol
  no cabeçalho de cada tela; ela garante as três cores em telas sem botão laranja ou destaque amarelo
  (ex.: lobby do jogador) sem criar nenhum elemento novo de interação, e tem a mesma altura nos dois
  temas.
- A janela **Aparência** é compartilhada com a feature 008 ("Reduzir animações"): quem chegar primeiro
  cria a janela e o botão, e a outra acrescenta a sua seção, sem duplicar o botão.
- A tela de abertura do Android segue o modo do sistema, não a escolha manual, porque aparece antes do
  app carregar; a escolha manual vale a partir do primeiro quadro do app.
- O ícone do app (inclusive o temático do Android 13+) e a arte do mascote não mudam; o mascote ganha
  um halo amarelo-sol ao redor nos dois temas.
- O tema escuro continua com fundo marinho; "menos sombrio" nele vem do amarelo-sol mais presente nos
  destaques, sem clarear o fundo.
- Os dois jogos atuais (Bingo e Jogo da Velha) são adaptados nesta feature; os jogos das features 009
  a 019 nascem usando só as cores do tema (FR-020, FR-021).
- A feature 008 (animações) pode chegar antes ou depois; esta feature só define a transição da troca
  de tema e segue a 008 se ela já existir.
- Notificação do Android ("Sala aberta: …") segue o padrão do sistema e não faz parte do tema.

## Fora de escopo

- Outros temas além de claro e escuro (alto contraste, temas por jogo, temas sazonais, cores
  escolhidas pelo usuário).
- Agendar o tema por horário ou mudar por luz ambiente.
- Sincronizar o tema entre aparelhos ou o host impor o tema aos jogadores.
- Mudar o ícone do app, o logotipo, as fontes ou a arte do mascote (só o entorno do mascote muda).
- Animações novas na interface e nos jogos (feature 008).
- Salas ao vivo no Início e carrossel de jogos (item 1 da análise da P19).
