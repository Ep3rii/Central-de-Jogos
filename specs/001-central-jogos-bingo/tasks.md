# Tasks: Central de Jogos em rede local + Bingo

**Input**: Design documents from `/specs/001-central-jogos-bingo/`

**Prerequisites**: plan.md, spec.md, research.md, contracts/

## Phase 1: Setup

- [x] T001 Remover conteúdo do evento original (`img/`, `QR-code/`, `usuario/`, `index.html`, `bingo.js`, `estilob.css`)
- [x] T002 Criar `package.json` sem dependências, com scripts `start` e `test`
- [x] T003 [P] Vendorizar `qrcode-generator` (MIT) em `server/vendor/qrcode.js`
- [x] T004 [P] Inicializar spec-kit (`.specify/`, `.claude/skills/`) e ratificar a constituição

## Phase 2: Foundational (central)

- [x] T005 `server/errors.js` — `GameError` com status HTTP
- [x] T006 `server/hub.js` — jogadores, conexões, difusão agrupada, ciclo de vida de jogos, normalização de opções
- [x] T007 `server/app.js` — estáticos seguros, `/api/info`, `/api/qr.svg`, `/api/join`, `/api/events` (SSE), `/api/action`, detecção de IP
- [x] T008 `server/index.js` — CLI (`--port`, `--ip`, `--key`) com resumo no console
- [x] T009 [P] `public/js/ui.js`, `public/js/net.js`, `public/js/games.js`, `public/css/app.css`
- [x] T010 [P] `public/manifest.webmanifest` e `public/icons/icon.svg`

## Phase 3: User Story 1 — Sala e conexão (P1)

- [x] T011 [US1] `public/host.html` + `public/js/host.js` — convite com QR, IP manual, chave de host, lista de jogadores, remoção
- [x] T012 [US1] `public/index.html` + `public/js/player.js` — entrada com apelido, lobby, reconexão, `unknown`/`kicked`
- [x] T013 [US1] `tests/server.test.js` — permissões, SSE, nomes, kick, path traversal

## Phase 4: User Story 2 — Bingo (P1)

- [x] T014 [US2] `server/games/bingo.js` — cartelas únicas, padrões, sorteio manual/automático, marcação, BINGO, rodadas
- [x] T015 [US2] `public/games/bingo/client.js` + `style.css` — painel do host (bola, tabuleiro, ranking, vencedores, narração) e tela do jogador (cartelas, BINGO!)
- [x] T016 [US2] `tests/bingo.test.js` — regras do jogo

## Phase 5: User Story 3 — Gerenciar a central (P2)

- [x] T017 [US3] Catálogo com opções geradas do `OptionSpec`; encerrar jogo; entrada no meio da partida

## Phase 6: Polish

- [x] T018 README, SECURITY e quickstart
- [ ] T019 Validar manualmente o quickstart em aparelhos reais (Android/iOS)

## Dependencies

Phase 1 → Phase 2 → (US1 ∥ US2) → US3 → Polish.
