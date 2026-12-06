# Feature Specification: Identidade visual JuntaAí

**Feature Branch**: `feat/004-identidade-juntaai`

**Created**: 2026-12-05

**Status**: Implementada (aguardando validação em aparelhos reais)

**Input**: Dono do produto: "Adaptar o app à base de design do JuntaAí (logo, mascote, paleta,
tipografia e telas-chave) e escolher a melhor versão de UI/UX. O app passa a se chamar JuntaAí;
a adaptação cobre tudo o que é visual."

## Decisões do dono do produto

- Nome do app: **JuntaAí**, com "Aí" em laranja no logotipo. (Decisão posterior, v3.0.0: o
  repositório também passa a se chamar `JuntaAi`.)
- ID do pacote Android: **`com.juntaai.app`** (decisão posterior, v2.2.0, substitui
  `com.centraldejogos.app`). Como o Android identifica o app pelo ID, a versão 2.2.0 instala como um
  app novo: é preciso desinstalar o app antigo, e dados locais dele (nome salvo) não são migrados.
  Identificadores internos do protocolo: na v2.2.0 continuaram com o nome antigo; na **v3.0.0** o
  produto passa a ser tratado como novo e eles foram renomeados (tipo NSD `_juntaai._tcp`,
  `app: "juntaai"` em `/api/room`, chaves locais `juntaai.*`). Versões anteriores à 3.0.0 não
  encontram salas da 3.0.0 (e vice-versa): todos os aparelhos precisam atualizar.
- Escopo: tudo o que é visual (central, painel do host, tela do jogador, Bingo, ícone e splash).
- Símbolo: mascote celular-host com braços e pernas, jogadores em arco ao redor (bolinhas simples).
- Paleta: marinho `#141B2D`, laranja `#FF6A3D`, amarelo-sol `#FFC24A` (terciária), creme `#F4F1EA`.
- Tipografia: Fredoka (títulos/botões) e Nunito (textos), licença OFL, vendorizadas.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Reconhecer o app JuntaAí (Priority: P1)

Quem instala vê o nome JuntaAí, o ícone com o mascote (adaptativo e temático no Android 13+) e a
splash com a marca; dentro do app, todas as telas usam a mesma paleta e tipografia.

**Why this priority**: é a identidade do produto em todos os pontos de contato.

**Independent Test**: instalar o APK e conferir nome, ícone (nas máscaras do launcher e no tema
monocromático), splash e as três telas (central, host, jogador).

**Acceptance Scenarios**:

1. **Given** o app instalado, **When** o usuário olha a tela inicial do Android, **Then** vê
   "JuntaAí" e o mascote dentro da zona segura do ícone adaptativo.
2. **Given** qualquer tela do app ou do navegador, **When** ela abre, **Then** usa fundo marinho,
   ações principais em laranja, destaques em amarelo e as fontes da marca, sem baixar nada da internet.

---

### User Story 2 - Criar sala em menos passos e sem dúvida (Priority: P1)

Na central, o usuário escolhe um jogo (cartão selecionável) e toca em um único botão
**Criar sala**, fixo no rodapé, que informa o jogo escolhido. Entrar numa sala é uma ação separada,
que leva às salas por perto (com a contagem de salas encontradas).

**Why this priority**: o botão "Entrar" dentro de cada jogo confundia (entrar não depende do jogo)
e, com o catálogo da feature 003, a lista de botões repetidos cresceria.

**Independent Test**: abrir a central sem nome → tocar Criar sala → ver o pedido de nome; com
nome → abre o painel do host do jogo selecionado.

**Acceptance Scenarios**:

1. **Given** a central aberta, **When** o usuário toca num cartão de jogo, **Then** ele fica
   marcado (`aria-pressed`) e o botão do rodapé passa a dizer "Criar sala de <jogo>".
2. **Given** salas anunciadas na rede, **When** a central abre no app, **Then** o botão secundário
   mostra "Entrar numa sala · N por perto" e leva à lista de salas.
3. **Given** uma tela de 320 px, **When** a central abre, **Then** nada vaza nem fica escondido
   atrás do rodapé fixo e todos os alvos de toque têm ≥ 44 px.

---

### User Story 3 - Ícones consistentes no lugar de emojis (Priority: P2)

Botões e títulos usam ícones SVG da marca (traço 2 px, pontas arredondadas) em vez de emojis, que
mudam de aparência entre aparelhos.

**Independent Test**: percorrer central, host, jogador e leitor de QR e não encontrar emojis em
botões ou títulos.

### Edge Cases

- Jogo sem arte própria: o cartão usa o `icon` do plugin (emoji) dentro do bloco colorido.
- `prefers-reduced-motion`: o mascote não anima.
- Navegador sem as fontes: fallback para `system-ui` sem quebrar o layout.

## Requirements *(mandatory)*

- **FR-001**: Nome "JuntaAí" em todas as telas, títulos, manifesto PWA, Capacitor e `strings.xml`.
- **FR-002**: Tokens de cor e tipografia centralizados em variáveis CSS (`public/css/app.css`).
- **FR-003**: Fontes vendorizadas em `public/fonts/` com a licença OFL e registro no `LICENSE`.
- **FR-004**: Mascote e logo como SVG gerado por código em `public/icons/`.
- **FR-005**: Ícones de interface em `public/js/icons.js` (SVG inline, `currentColor`).
- **FR-006**: Plugins de jogo podem fornecer `public/games/<id>/icon.svg` (opcional, contrato atualizado).
- **FR-007**: Ícone adaptativo Android vetorial (foreground, background, monochrome) e PNGs legados.
- **FR-008**: Contraste de texto ≥ 4,5:1 (botões laranja usam texto marinho).
- **FR-009**: Nenhuma regra de jogo ou do protocolo muda; `npm test` continua passando.

## Success Criteria *(mandatory)*

- **SC-001**: Zero emojis em botões e títulos das telas da central, host, jogador e leitor de QR.
- **SC-002**: Criar sala a partir da central em 2 toques (jogo + Criar sala) com o nome salvo.
- **SC-003**: Capturas em 320, 360 e 800 px sem texto vazando.
