# Feature Specification: Central de Jogos em rede local + Bingo

> Produto renomeado para JuntaAí na v3.0.0; o texto abaixo mantém o nome da época.

**Feature Branch**: `001-central-jogos-bingo`

**Created**: 2026-12-05

**Status**: Implemented

**Input**: User description: "Este projeto inicialmente é um bingo com várias imagens proprietárias locais de um projeto de um dia. Remover todo conteúdo de referência e ajustar o sistema para uma central de jogos, que funciona em uma rede compartilhada local em que um aparelho é o host e todos os outros se conectam nele, um projeto para dispositivos móveis. Iniciar adicionando o bingo como o primeiro jogo."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Host cria a sala e jogadores entram pela rede local (Priority: P1)

Uma pessoa (o **host**) inicia a Central de Jogos no seu aparelho. A tela do host mostra um QR
code e o endereço da sala. Os demais participantes, conectados à mesma rede Wi‑Fi ou ao hotspot
do host, leem o QR code com o celular, digitam um apelido e aparecem na lista de jogadores do host.

**Why this priority**: Sem sala e conexão não existe nenhum jogo; é a base de toda a central.

**Independent Test**: Iniciar o host, abrir o endereço exibido em dois celulares, informar nomes
e verificar que ambos aparecem, em tempo real, na tela do host.

**Acceptance Scenarios**:

1. **Given** o host iniciado, **When** o host abre o painel, **Then** vê o QR code, o endereço da
   sala, a lista (vazia) de jogadores e o catálogo de jogos.
2. **Given** um celular na mesma rede, **When** abre o endereço e informa um apelido, **Then** entra
   na sala e aparece na lista do host em até 2 s.
3. **Given** um jogador na sala, **When** bloqueia a tela e volta depois, **Then** reconecta
   automaticamente, mantendo nome e dados de jogo.
4. **Given** um jogador na sala, **When** o host o remove, **Then** o jogador volta para a tela de entrada.

---

### User Story 2 - Jogar Bingo (Priority: P1)

O host escolhe **Bingo** no catálogo, define o padrão de vitória e o número de cartelas por
jogador e inicia. Cada jogador recebe suas cartelas (padrão 75 bolas: B‑I‑N‑G‑O, centro livre).
O host sorteia números (manualmente ou em modo automático) e todos veem o número atual e o
histórico. Os jogadores marcam os números nas cartelas e, ao completar o padrão, apertam
**BINGO!**. O host confere automaticamente e anuncia o vencedor para todos.

**Why this priority**: É o primeiro jogo e valida o contrato de plugins da central.

**Independent Test**: Com um host e dois jogadores, iniciar o bingo, sortear até que um jogador
complete uma linha, pedir BINGO e ver o anúncio do vencedor em todos os aparelhos.

**Acceptance Scenarios**:

1. **Given** jogadores na sala, **When** o host inicia o Bingo, **Then** cada jogador recebe N
   cartelas únicas e todos os aparelhos trocam para a tela do jogo.
2. **Given** o jogo em andamento, **When** o host sorteia, **Then** o número aparece em todos os
   aparelhos e nunca se repete na rodada; após 75 números o sorteio é bloqueado.
3. **Given** uma cartela que completa o padrão com números sorteados, **When** o jogador pede
   BINGO, **Then** o host valida, a rodada termina e todos veem o nome do vencedor.
4. **Given** uma cartela que não completa o padrão, **When** o jogador pede BINGO, **Then** o
   pedido é recusado, o jogador é avisado e o host vê o registro do pedido inválido.
5. **Given** uma rodada encerrada, **When** o host inicia nova rodada, **Then** o sorteio é zerado e
   todos recebem novas cartelas.
6. **Given** o modo automático ligado, **When** passa o intervalo configurado, **Then** um novo número
   é sorteado sem ação do host, até alguém vencer ou o host desligar.

---

### User Story 3 - Gerenciar a central (Priority: P2)

O host pode encerrar o jogo atual e voltar ao lobby, escolher outro jogo do catálogo, remover
jogadores e acompanhar quem está conectado. Jogadores que entram com o jogo em andamento recebem
suas cartelas e participam da rodada atual.

**Why this priority**: Torna a central reutilizável para vários jogos e sessões.

**Independent Test**: Encerrar o bingo e verificar que todos voltam ao lobby; entrar com um novo
jogador durante uma rodada e verificar que ele recebe cartelas.

**Acceptance Scenarios**:

1. **Given** um jogo em andamento, **When** o host encerra, **Then** todos voltam ao lobby.
2. **Given** um jogo em andamento, **When** um novo jogador entra, **Then** recebe o estado atual do jogo.

### Edge Cases

- Servidor reiniciado: jogadores com identificador desconhecido voltam à tela de entrada com o
  apelido pré-preenchido.
- Apelido vazio, longo demais ou repetido: é aparado para 20 caracteres; repetição recebe sufixo.
- Dois jogadores pedem BINGO válidos na mesma bola: ambos são vencedores da rodada.
- Pedidos de BINGO em sequência (spam): limite de um pedido a cada 3 s por jogador.
- Aparelho do host sem permissão para ler interfaces de rede (Android/Termux): o host pode
  informar o IP manualmente; o endereço do QR é atualizado.
- Ação de host enviada por um jogador: recusada.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O sistema MUST permitir que um aparelho execute o host e exiba o endereço e um QR
  code de entrada para a rede local.
- **FR-002**: Jogadores MUST entrar informando apenas um apelido, sem cadastro nem instalação.
- **FR-003**: O host MUST ver a lista de jogadores com estado de conexão em tempo real e poder removê-los.
- **FR-004**: O sistema MUST oferecer um catálogo de jogos; o host escolhe e inicia um jogo, e
  pode encerrá-lo voltando ao lobby.
- **FR-005**: Clientes MUST reconectar automaticamente e receber o estado completo após a reconexão.
- **FR-006**: Somente o host (aparelho que executa o servidor ou portador da chave de host)
  MUST poder executar ações de host.
- **FR-007**: O Bingo MUST usar 75 bolas e cartelas 5×5 (B 1–15, I 16–30, N 31–45, G 46–60,
  O 61–75) com centro livre e cartelas únicas na rodada.
- **FR-008**: O Bingo MUST suportar os padrões: linha (horizontal, vertical ou diagonal),
  quatro cantos e cartela cheia.
- **FR-009**: O host MUST sortear números sem repetição, manualmente ou em modo automático com
  intervalo configurável (3–60 s).
- **FR-010**: O host MUST validar os pedidos de BINGO usando os números sorteados e anunciar os
  vencedores a todos.
- **FR-011**: Jogadores MUST poder marcar/desmarcar números sorteados em suas cartelas; as
  marcações sobrevivem a reconexões.
- **FR-012**: O host MAY anunciar o número sorteado por voz (síntese de fala do navegador).
- **FR-013**: O repositório MUST NOT conter imagens, marcas ou textos do evento original.

### Key Entities

- **Sala (Lobby)**: sessão única do host; contém jogadores e o jogo ativo.
- **Jogador**: id secreto, apelido, estado de conexão.
- **Jogo (plugin)**: metadados (id, nome, descrição, limites de jogadores) e estado próprio.
- **Rodada de Bingo**: padrão de vitória, números sorteados, cartelas por jogador, vencedores.
- **Cartela**: 25 números (centro livre) + marcações do jogador.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Um jogador entra na sala em menos de 30 s a partir da leitura do QR code.
- **SC-002**: Um número sorteado aparece em todos os aparelhos em menos de 1 s na rede local.
- **SC-003**: O host suporta ao menos 50 jogadores simultâneos no Bingo.
- **SC-004**: 100% dos pedidos de BINGO inválidos são recusados e 100% dos válidos aceitos (testes automatizados).
- **SC-005**: O host inicia com um único comando, sem `npm install` nem internet.

## Assumptions

- Todos os aparelhos estão na mesma rede local (Wi‑Fi ou hotspot) e a rede permite comunicação
  entre clientes e host (sem "isolamento de clientes").
- O host roda Node.js ≥ 18 (Android via Termux, ou notebook/PC); empacotar o host como app
  nativo fica para uma feature futura.
- Uma sala por host; sem contas nem persistência entre reinícios do servidor.
- Os números são sorteados pelo host (o sorteio eletrônico substitui o globo físico).
