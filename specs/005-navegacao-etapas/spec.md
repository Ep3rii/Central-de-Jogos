# Feature Specification: Navegação em etapas (Início → Criar sala / Entrar na sala)

**Feature Branch**: `005-navegacao-etapas`

**Created**: 2026-12-06

**Status**: Draft

**Input**: Dono do produto: "Reorganizar o app: tela inicial com header para definir seu nome e apenas
dois botões criar e entrar na sala. Criar sala entra na área de definição de nome e de seleção de
jogos. Entrar na sala entra na área de salas por perto, leitura QR e digitação de endereço da sala.
Telas distintas mas que mostram uma sequência lógica para o usuário; da maneira que está, apesar de
ser tudo direto na home do app, fica poluído, ainda mais quando entrarem todos os jogos." Junto, as
correções do teste em aparelho: elementos roláveis sobrepostos no "Jogar também" do host, reajuste
completo do modo horizontal em telas menores e o status da busca de salas por perto mal
dimensionado. Versão alvo: 3.2.0.

## Decisões do dono do produto

- **Processo**: feature completa pelo Spec Kit; as três correções do teste entram nesta feature e
  saem juntas na 3.2.0.
- **Nome no início**: com nome salvo, o cabeçalho mostra "Olá, <nome>" com um lápis para editar; na
  primeira vez (sem nome), o campo aparece aberto e os botões só funcionam depois de preenchido.
- **Criar sala**: a tela tem o campo "Nome da sala" já preenchido com "Sala de <nome>" (editável) e a
  grade de jogos; tocar num jogo o seleciona e o botão "Criar sala" confirma.
- **Aviso quebrado**: é o status da busca ("1 sala(s) encontrada(s). Toque para entrar.") e a área de
  dicas da lista de salas por perto.
- **P16** (validar a identidade em aparelhos reais) segue em andamento, fora do escopo desta feature.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Início limpo com dois caminhos (Priority: P1)

Quem abre o app vê o nome do JuntaAí, um cabeçalho com o próprio nome e só duas ações grandes:
**Criar sala** e **Entrar na sala**. Nada de lista de jogos, lista de salas ou campos de endereço na
tela inicial.

**Why this priority**: é a porta de entrada de todo uso; hoje a tela inicial mistura tudo e vai ficar
pior com 12 jogos.

**Independent Test**: abrir o app num aparelho sem nome salvo e com nome salvo; conferir o que
aparece e o que os botões fazem.

**Acceptance Scenarios**:

1. **Given** primeira abertura (sem nome salvo), **When** o início aparece, **Then** o campo de nome
   está aberto e focável, e "Criar sala" e "Entrar na sala" ficam inativos com a dica "Digite seu
   nome para continuar".
2. **Given** o campo preenchido, **When** o usuário confirma (Concluir no teclado ou toque fora),
   **Then** o nome é salvo, o cabeçalho passa a "Olá, <nome>" com o lápis e os dois botões ficam
   ativos.
3. **Given** nome salvo, **When** o usuário toca no lápis, **Then** o campo reabre com o nome atual;
   ao confirmar vazio, o nome anterior é mantido.
4. **Given** nome salvo, **When** o usuário toca em "Criar sala" ou "Entrar na sala", **Then** abre a
   tela correspondente (US2 / US3).

---

### User Story 2 - Criar sala: nome da sala e escolha do jogo (Priority: P1)

O host toca em "Criar sala", vê o campo "Nome da sala" já preenchido ("Sala de Ana") e a grade de
jogos; toca num jogo, que fica destacado com nome, número de jogadores e uma linha de descrição, e
confirma em "Criar sala".

**Why this priority**: é o caminho do host; precisa escalar para todos os jogos sem poluir.

**Independent Test**: criar uma sala de Bingo e uma de Jogo da Velha, uma com o nome sugerido e outra
com nome editado; conferir o nome que aparece para os jogadores.

**Acceptance Scenarios**:

1. **Given** a tela Criar sala, **When** abre, **Then** "Nome da sala" vem preenchido com
   "Sala de <nome>" (sem repetir o nome de uma sala já vista na rede) e nenhum jogo vem pré-escolhido
   quando há mais de um.
2. **Given** um jogo tocado, **When** o usuário toca em outro, **Then** só o último fica selecionado e
   o botão mostra "Criar sala de <Jogo>".
3. **Given** jogo selecionado e nome da sala válido, **When** toca em "Criar sala", **Then** abre o
   painel do host com aquele jogo e o nome escolhido, e o "voltar" do painel nunca reabre esta tela
   criando outra sala.
4. **Given** nome da sala vazio, **When** toca em "Criar sala", **Then** a sala usa o nome sugerido
   (não bloqueia).
5. **Given** 12 jogos no catálogo, **When** a grade aparece num celular de 360 px em retrato, **Then**
   os cartões cabem em pelo menos 2 colunas, a grade rola junto com a página e o botão "Criar sala"
   fica fixo embaixo, sempre visível.
6. **Given** a tela Criar sala, **When** o usuário toca em voltar (seta da tela ou "voltar" do
   Android), **Then** volta ao início.

---

### User Story 3 - Entrar na sala: salas por perto, QR e endereço (Priority: P1)

O jogador toca em "Entrar na sala" e vê, em ordem: salas por perto (busca automática no app), "Ler QR
code" e "Digitar endereço da sala". Tocar numa sala, ler o QR ou confirmar o endereço leva à sala.

**Why this priority**: é o caminho de todo jogador.

**Independent Test**: com um host na rede, entrar das três formas; sem host, conferir o estado vazio e
as dicas.

**Acceptance Scenarios**:

1. **Given** o app com um host na rede, **When** a tela Entrar abre, **Then** a busca começa sozinha
   e a sala aparece na lista em até 5 s; tocar nela entra com o nome do cabeçalho.
2. **Given** nenhuma sala encontrada, **When** a tela mostra o estado vazio, **Then** o status e as
   dicas aparecem legíveis, sem cortar nem estourar a largura, de 320 px a tablet, em retrato e
   paisagem.
3. **Given** salas encontradas, **When** o status aparece, **Then** ele diz "1 sala encontrada" /
   "N salas encontradas" (sem "(s)") numa linha que não quebra o layout.
4. **Given** um QR do convite do host, **When** o usuário lê, **Then** entra na sala (mesmas regras de
   hoje para endereços que não são IP no app).
5. **Given** um endereço digitado inválido, **When** confirma, **Then** a mensagem de erro aparece
   abaixo do campo, como hoje.
6. **Given** a tela Entrar, **When** o usuário volta, **Then** a busca para e o início aparece; ao
   reabrir, a busca recomeça do zero.
7. **Given** o navegador (sem busca automática), **When** a tela Entrar abre, **Then** mostra o aviso
   de que a busca automática é do app, com QR e endereço; num host Node, há a opção de entrar direto
   na sala daquele endereço.

---

### User Story 4 - Correções de layout do teste em aparelho (Priority: P1)

O host usando "Jogar também" vê o painel e a própria jogada sem áreas roláveis se sobrepondo; em
celulares em modo horizontal, todas as telas (início, criar, entrar, painel do host, tela do jogador
e os jogos) se reorganizam para caber na altura baixa.

**Why this priority**: são defeitos vistos em aparelho real que atrapalham o uso.

**Independent Test**: no S10e (ou emulador 1080×2280, densidade 480) em paisagem, percorrer todas as
telas; no host com "Jogar também", rolar painel e jogada.

**Acceptance Scenarios**:

1. **Given** o host com "Jogar também" ativo, **When** rola o painel ou a jogada (abas no celular,
   lado a lado em telas largas), **Then** cada área rola só dentro do seu espaço, sem uma desenhar por
   cima da outra nem da barra do topo ou do rodapé.
2. **Given** um celular em paisagem com até 500 px de altura útil (ex.: 360 dp), **When** qualquer tela abre,
   **Then** nenhum conteúdo fica escondido sem como alcançar, nenhum texto estoura a largura,
   cabeçalhos e barras fixas ocupam no máximo ~25% da altura (no jogo do host com "Jogar também", topo,
   barra do jogo e abas viram duas linhas compactas), e ações principais ficam alcançáveis.
3. **Given** o jogo em andamento em paisagem (Bingo e Jogo da Velha), **When** o jogador joga,
   **Then** cartela/tabuleiro e ação principal (ex.: BINGO, jogada) aparecem juntos, sem rolar.
4. **Given** o aparelho girado no meio do uso, **When** a orientação muda, **Then** a tela se
   reorganiza sem perder o estado (nome digitado, jogo selecionado, partida).

---

### Edge Cases

- Nome com só espaços: tratado como vazio. Nome com mais de 20 caracteres: limitado, como hoje.
- "Sala de <nome>" que passaria do limite do nome da sala: o nome é cortado de forma legível.
- Avisos ao voltar de uma sala (sala encerrada, removido, saiu) aparecem no início, sem empurrar os
  dois botões para fora da tela.
- "Voltar" do Android no início minimiza o app (como hoje); nas telas Criar/Entrar volta ao início;
  com o leitor de QR aberto, fecha o leitor.
- A tela do jogador aberta direto por um convite/endereço (QR no navegador) continua igual; a central
  não intercepta esses links.
- Teclado aberto em paisagem: o campo em edição continua visível.
- Catálogo com um só jogo: ele já vem selecionado.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O início MUST mostrar a marca, o cabeçalho do nome e apenas duas ações: "Criar sala" e
  "Entrar na sala" (mais avisos transitórios, quando houver).
- **FR-002**: Sem nome salvo, o campo de nome MUST aparecer aberto e as duas ações MUST ficar inativas
  com dica até o nome ser preenchido; com nome salvo, o cabeçalho MUST mostrar "Olá, <nome>" e um
  controle de editar.
- **FR-003**: O nome MUST ser salvo no aparelho e reaproveitado em todas as telas (criar, entrar,
  jogador, "Jogar também").
- **FR-004**: No app, a tela Criar sala MUST ter o campo "Nome da sala" pré-preenchido com
  "Sala de <nome>", evitando nomes já vistos na rede, e editável. No navegador servido por um host
  Node (que não recebe nome de sala), o campo não aparece.
- **FR-005**: A tela Criar sala MUST listar todos os jogos do catálogo em grade, com nome, faixa de
  jogadores e descrição curta; tocar seleciona (um por vez) e o botão de confirmar só fica ativo com
  um jogo escolhido.
- **FR-006**: Confirmar MUST abrir o painel do host com o jogo e o nome da sala escolhidos, sem que o
  "voltar" do painel recrie a sala.
- **FR-007**: A tela Entrar na sala MUST reunir, nesta ordem, salas por perto (com busca automática no
  app), leitura de QR code e digitação de endereço, com o comportamento atual de cada uma.
- **FR-008**: A lista de salas por perto (com consulta a cada sala) MUST rodar só enquanto a tela
  Entrar estiver aberta e visível, recomeçando do zero ao reabrir; a tela Criar MAY fazer uma busca
  curta só dos nomes anunciados para cumprir o FR-004.
- **FR-009**: O status da busca e as dicas MUST caber sem cortar ou estourar de 320 px a tablet, em
  retrato e paisagem, com plural correto.
- **FR-010**: Cada tela MUST ter um "voltar" visível que leva à etapa anterior, e o "voltar" do
  Android/navegador MUST seguir a mesma sequência (Criar/Entrar → Início → minimizar).
- **FR-011**: As telas MUST deixar claro em que etapa o usuário está (título da tela) e manter a
  identidade visual JuntaAí (cores, fontes, ícones, seletor próprio).
- **FR-012**: No host com "Jogar também", painel e jogada MUST rolar cada um no seu espaço, sem
  sobreposição entre si nem com barras fixas.
- **FR-013**: Em celulares em paisagem, todas as telas (início, criar, entrar, painel do host, tela do
  jogador, Bingo e Jogo da Velha) MUST se reorganizar para a altura baixa: conteúdo alcançável, barras
  fixas compactas, sem estouro horizontal.
- **FR-014**: Girar o aparelho MUST manter o estado da tela.
- **FR-015**: Avisos ao voltar de uma sala MUST aparecer no início sem esconder as duas ações.
- **FR-016**: O retorno com aviso (`?aviso=`) MUST continuar funcionando, e a tela do jogador aberta
  direto por convite/endereço MUST continuar inalterada.

### Key Entities

- **Perfil local**: o nome do usuário salvo no aparelho.
- **Etapa da navegação**: Início, Criar sala, Entrar na sala; cada uma com uma etapa anterior.
- **Rascunho de sala**: nome da sala e jogo escolhido antes de confirmar.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Um usuário com nome salvo cria uma sala em no máximo 3 toques a partir do início
  (Criar sala → jogo → Criar sala).
- **SC-002**: Um jogador com uma sala por perto entra nela em no máximo 2 toques a partir do início.
- **SC-003**: A tela inicial mostra no máximo 2 ações principais, independentemente do número de
  jogos no catálogo.
- **SC-004**: Com 12 jogos num celular de 360×740 dp, a grade de Criar sala tem pelo menos 2 colunas e
  altura de no máximo 3 alturas de tela, e o botão de confirmar fica sempre visível.
- **SC-005**: Em 360×740 dp (retrato e paisagem), 412×915 dp e tablet 800×1280 dp (retrato e
  paisagem), nenhuma tela tem estouro horizontal nem conteúdo inalcançável (verificado por captura).
- **SC-006**: No host com "Jogar também", 0 casos de sobreposição entre áreas roláveis nas
  orientações e tamanhos acima.
- **SC-007**: Validado em pelo menos 2 aparelhos reais antes de sair do status de teste.

## Assumptions

- O catálogo de jogos e as regras de criar/entrar na sala (nome único na rede, endereço só por IP no
  app, sondagem da sala antes de entrar) continuam os mesmos; muda a organização das telas.
- O nome da sala editado segue o limite de tamanho já usado pelo host.
- As telas podem ser etapas de uma mesma página ou páginas separadas, desde que o "voltar" siga a
  sequência (decisão do plano).
- "Telas menores em paisagem" = orientação paisagem com até 500 px de altura útil (a mesma faixa do
  contrato de layout).
- Os próximos jogos da feature 003 usarão a mesma grade sem mudanças de layout.
