# Feature Specification: Aplicativo Android 100% mobile

> Produto renomeado para JuntaAí na v3.0.0; o texto abaixo mantém o nome da época.

**Feature Branch**: `002-app-android`

**Created**: 2026-12-05

**Status**: Implemented

**Input**: User description: "Agora precisamos da portabilidade completa para o celular. Ser uma aplicação, com central, listando os jogos, iniciar jogo como host ou jogador. Desejo que o projeto seja 100% mobile." Decisões: Android primeiro (iOS depois); jogadores entram pelo app ou pelo navegador.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Ser host direto do celular (Priority: P1)

Uma pessoa instala o app **Central de Jogos** no Android, abre a central, escolhe **Bingo** e toca
em **Criar sala (host)**. O próprio celular passa a ser o servidor da sala — sem computador, sem
Termux, sem internet — e mostra o painel do host com QR code, jogadores e opções do jogo.

**Why this priority**: É o que torna o projeto 100% mobile; sem isso o host ainda depende de Node.

**Independent Test**: Com o app instalado em um celular, criar uma sala e abrir o endereço exibido
no navegador de outro aparelho da mesma rede; o jogador aparece no painel e consegue jogar Bingo.

**Acceptance Scenarios**:

1. **Given** o app aberto, **When** o usuário toca em um jogo e em "Criar sala", **Then** a sala
   inicia em até 3 s e o painel mostra QR code e endereço da rede local.
2. **Given** uma sala criada no app, **When** um navegador da rede abre o endereço, **Then** recebe
   a tela do jogador e joga normalmente (mesmo protocolo da feature 001).
3. **Given** uma sala ativa, **When** o host fica no painel, **Then** a tela permanece acesa.
4. **Given** uma sala ativa, **When** o host toca em "Fechar sala", **Then** o servidor para e todos
   os jogadores veem que a conexão caiu.

---

### User Story 2 - Entrar como jogador pelo app (Priority: P1)

Outra pessoa com o app abre a central e vê **Salas na rede** encontradas automaticamente (nome da
sala, jogo em andamento, número de jogadores). Toca em uma sala, informa o apelido e joga. Se a
descoberta não funcionar, pode digitar o endereço mostrado pelo host.

**Why this priority**: Completa a experiência no app para todos os participantes.

**Independent Test**: Dois celulares com o app na mesma rede: um cria a sala, o outro a vê na lista
e entra.

**Acceptance Scenarios**:

1. **Given** uma sala ativa na rede, **When** outro aparelho abre a central, **Then** a sala aparece
   na lista em até 5 s.
2. **Given** a lista de salas, **When** o jogador toca em uma sala, **Then** entra na tela de apelido
   dessa sala.
3. **Given** a descoberta indisponível, **When** o jogador digita `IP:porta`, **Then** entra na sala.
4. **Given** um jogador dentro da sala, **When** toca em "Central", **Then** volta para a central do app.

---

### User Story 3 - Central de jogos (Priority: P2)

A tela inicial do app lista os jogos disponíveis com ícone e descrição, e para cada jogo oferece
"Criar sala (host)" e "Entrar como jogador". O nome do usuário é lembrado.

**Why this priority**: Organiza a experiência e prepara a chegada de novos jogos.

**Independent Test**: Abrir o app e ver o catálogo vindo do registro de jogos.

**Acceptance Scenarios**:

1. **Given** o app aberto, **Then** a central lista todos os jogos registrados.
2. **Given** o usuário informou o nome uma vez, **When** reabre o app, **Then** o nome está preenchido.

### Edge Cases

- Porta 8080 ocupada no aparelho: o servidor tenta as próximas 9 portas.
- Celular sem Wi‑Fi, apenas com hotspot ligado: o endereço do hotspot é anunciado.
- Host sai do painel (botão voltar): confirmação; ao confirmar, a sala é fechada.
- Pedido que a página do host não responde em 15 s: o servidor nativo responde `504`.
- Rede bloqueia multicast (descoberta): entrada manual por endereço continua disponível.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O app Android MUST conter a central, o painel do host e o cliente do jogador.
- **FR-002**: O app MUST executar o servidor da sala no próprio aparelho (HTTP + SSE na rede local),
  servindo também a página do jogador para navegadores.
- **FR-003**: As regras dos jogos e o protocolo MUST ser o mesmo código usado pelo host Node.js
  (núcleo compartilhado), sem duplicação por plataforma.
- **FR-004**: O app MUST anunciar a sala na rede (DNS-SD/NSD) e listar salas encontradas.
- **FR-005**: O jogador MUST poder entrar digitando o endereço quando a descoberta falhar.
- **FR-006**: O app MUST manter a tela acesa e o Wi‑Fi ativo enquanto hospeda.
- **FR-007**: O host Node.js (feature 001) MUST continuar funcionando.
- **FR-008**: A interface MUST seguir os requisitos mobile da constituição (320 px, toque ≥ 44 px).

### Key Entities

- **Sala anunciada**: nome, endereço, porta, jogo ativo, número de jogadores.
- **Servidor nativo**: ponte entre conexões de rede e o núcleo JavaScript da sala.

## Success Criteria *(mandatory)*

- **SC-001**: Uma sala é criada no app em menos de 3 s, sem computador.
- **SC-002**: Um jogador com o app entra em uma sala descoberta em menos de 20 s.
- **SC-003**: Uma partida de Bingo completa roda com host no app e jogadores no app e no navegador.
- **SC-004**: 100% dos testes automatizados do núcleo passam para os dois hosts (Node e app).

## Assumptions

- Android 8.0+ (API 26+), via APK instalado manualmente (publicação na Play Store fora do escopo).
- O host mantém o app aberto em primeiro plano durante a partida (é a tela do jogo).
- iOS fica para uma feature futura (exige Mac/Xcode e servidor nativo em Swift).
