<!--
Sync Impact Report
- Version: 1.1.0 → 1.2.0 (MINOR): produto renomeado para JuntaAí (título e menções); nova regra em
  Restrições Técnicas sobre os identificadores de rede/armazenamento (`_juntaai._tcp`,
  `app: "juntaai"`, chaves `juntaai.*`), renomeados no app 3.0.0. Princípios inalterados.
- Earlier: 1.0.0 → 1.1.0 (MINOR): princípio IV esclarecido para o app Android (Capacitor como
  ferramenta de build); núcleo compartilhado em public/core/; Node ≥ 20.
- Earlier: (template) → 1.0.0
- Added principles: I. Host Local Autoritativo; II. Mobile-First, Zero Instalação para Jogadores;
  III. Jogos como Plugins; IV. Sem Dependências de Runtime; V. Conteúdo Neutro e Livre; VI. Testes Automatizados
- Added sections: Restrições Técnicas; Fluxo de Desenvolvimento; Governance
- Templates: plan-template.md ✅ (Constitution Check usa os gates abaixo) | spec-template.md ✅ | tasks-template.md ✅
- Follow-up TODOs: nenhum
-->

# JuntaAí — Constituição

## Core Principles

### I. Host Local Autoritativo

Uma partida acontece em uma rede local (Wi‑Fi ou hotspot do celular). Um único aparelho é o
**host**: ele executa o servidor, guarda o estado oficial de todas as partidas e valida todas as
ações. Os demais aparelhos são **clientes** e nunca decidem o resultado de um jogo (ex.: um
"BINGO!" é sempre conferido pelo host). Nenhuma funcionalidade pode exigir internet ou serviços
de nuvem durante o jogo.

### II. Mobile-First, Zero Instalação para Jogadores

Jogadores entram apenas abrindo um endereço (ou lendo um QR code) no navegador do celular.
Toda tela deve funcionar em telas a partir de 320 px de largura, com alvos de toque ≥ 44 px, e
sobreviver a perda momentânea de conexão (tela bloqueada, troca de rede) com reconexão
automática e retomada do estado.

### III. Jogos como Plugins

A central (lobby, jogadores, conexão) é independente de qualquer jogo. Cada jogo é um módulo
isolado com um par **regras** (`public/core/games/<id>.js`) + **cliente** (`public/games/<id>/`)
que implementa o contrato de plugin descrito em `specs/001-central-jogos-bingo/contracts/`.
Adicionar um jogo não pode exigir mudanças na lógica de outro jogo.

### IV. Sem Dependências de Runtime

O host Node.js deve rodar com `node` puro (≥ 20), sem `npm install`, para funcionar em ambientes
limitados (notebook sem internet, Termux). O app Android usa Capacitor **apenas como ferramenta de
build** (devDependencies); em execução, o app não baixa nada. Bibliotecas de terceiros usadas em
execução só entram *vendorizadas* (com a licença preservada) e com licença permissiva. As regras de
sala e de jogos ficam em um **núcleo único** (`public/core/`) usado por todos os hosts.

### V. Conteúdo Neutro e Livre

O repositório não contém marcas, logotipos, fotos ou textos de eventos, organizações ou pessoas.
Toda arte é gerada por código (CSS/SVG) ou é de domínio público/licença livre e registrada.

### VI. Testes Automatizados

Regras de jogo e o protocolo de rede têm testes automatizados com `node --test`. Nenhuma
alteração em regra de jogo é aceita sem teste que a cubra.

## Restrições Técnicas

- Núcleo: ES modules em `public/core/`, sem APIs exclusivas do Node (roda em WebView e em Node).
- Host desktop: Node.js ≥ 20, apenas módulos nativos.
- Host mobile: app Android (Capacitor) com plugin nativo `LocalServer` para HTTP/SSE/NSD.
- Tempo real: Server-Sent Events (servidor → cliente) + `POST` JSON (cliente → servidor).
- Cliente: HTML/CSS/JavaScript (ES2020) sem build; PWA instalável.
- Privilégio de host: requisições vindas do próprio aparelho (loopback) ou com a chave de host
  exibida no console.
- Idioma da interface: português do Brasil.
- Identidade: o produto se chama JuntaAí. Identificadores de rede e de armazenamento (tipo NSD
  `_juntaai._tcp`, campo `app: "juntaai"` em `/api/room`, chaves locais `juntaai.*`) só mudam junto
  com uma versão MAJOR do app, avisada no README, pois aparelhos com versões diferentes deixam de
  se encontrar.

## Fluxo de Desenvolvimento

- Cada funcionalidade segue o ciclo spec-kit: `/speckit-specify` → `/speckit-plan` →
  `/speckit-tasks` → `/speckit-implement`, com artefatos em `specs/NNN-nome/`.
- `npm test` deve passar antes de qualquer entrega.
- Novos jogos: criar `specs/NNN-jogo-<nome>/` e implementar o contrato de plugin.

## Governance

Esta constituição prevalece sobre outras práticas do projeto. Emendas exigem atualização deste
arquivo com incremento de versão semântico (MAJOR: remove/redefine princípio; MINOR: adiciona
princípio ou seção; PATCH: esclarecimentos) e revisão dos templates afetados. Revisões de código
devem verificar a conformidade com os princípios acima; complexidade extra deve ser justificada
na seção "Complexity Tracking" do plano.

**Version**: 1.2.0 | **Ratified**: 2026-12-05 | **Last Amended**: 2026-12-06
