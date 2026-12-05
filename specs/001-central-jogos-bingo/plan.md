# Implementation Plan: Central de Jogos em rede local + Bingo

**Branch**: `001-central-jogos-bingo` | **Date**: 2026-12-05 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/001-central-jogos-bingo/spec.md`

## Summary

Transformar o antigo bingo estático (com artes de um evento) em uma **central de jogos** para
celulares em rede local. Um aparelho executa um servidor Node.js sem dependências que serve o app,
mantém o estado autoritativo e conversa com os clientes via SSE + POST. Os jogos são plugins
(servidor + cliente). O Bingo de 75 bolas é o primeiro plugin.

## Technical Context

**Language/Version**: JavaScript — Node.js ≥ 18 (servidor, CommonJS); ES2020 em navegadores móveis (ES modules, sem build)

**Primary Dependencies**: nenhuma em runtime; `qrcode-generator` 2.0.4 (MIT) vendorizado em `server/vendor/`

**Storage**: memória do processo do host (sem persistência); `localStorage` no cliente (pid, apelido, preferências)

**Testing**: `node --test` (unitário das regras + integração HTTP/SSE)

**Target Platform**: host em Android (Termux), Windows, macOS ou Linux; clientes em Chrome/Safari/Firefox móveis

**Project Type**: web app servida localmente (servidor + PWA)

**Performance Goals**: propagação de sorteio < 1 s na LAN; 50+ jogadores simultâneos

**Constraints**: offline (sem internet), sem `npm install`, telas ≥ 320 px, alvos de toque ≥ 44 px

**Scale/Scope**: 1 sala por host; dezenas de aparelhos

## Constitution Check

| Princípio | Atendimento |
|-----------|-------------|
| I. Host local autoritativo | Estado e validação no `Hub` e no plugin do servidor; clientes só enviam intenções. |
| II. Mobile-first, zero instalação | Jogador só abre a URL/QR; reconexão automática via `EventSource` + `visibilitychange`. |
| III. Jogos como plugins | `server/games/<id>.js` + `public/games/<id>/client.js`; contrato em `contracts/game-plugin.md`. |
| IV. Sem dependências de runtime | Apenas módulos nativos; QR vendorizado com licença MIT. |
| V. Conteúdo neutro | Imagens/links do evento removidos; ícone e artes em SVG/CSS próprios. |
| VI. Testes | `tests/bingo.test.js` e `tests/server.test.js`. |

Resultado: **PASS** (sem violações).

## Project Structure

### Documentation (this feature)

```text
specs/001-central-jogos-bingo/
├── spec.md
├── plan.md
├── research.md
├── quickstart.md
├── contracts/
│   ├── protocol.md        # HTTP + SSE
│   └── game-plugin.md     # contrato de jogos
└── tasks.md
```

### Source Code (repository root)

```text
server/
├── index.js          # CLI: inicia o host, imprime URLs e chave de host
├── app.js            # HTTP: estáticos, API, SSE, QR, detecção de IP
├── hub.js            # sala: jogadores, conexões, difusão, ciclo de vida do jogo
├── errors.js         # GameError (mensagens exibíveis)
├── games/
│   ├── index.js      # catálogo de plugins
│   └── bingo.js      # regras do Bingo
└── vendor/qrcode.js  # qrcode-generator (MIT)

public/
├── index.html        # app do jogador
├── host.html         # painel do host
├── manifest.webmanifest
├── icons/icon.svg
├── css/app.css
├── js/{ui,net,games,host,player}.js
└── games/bingo/{client.js,style.css}

tests/
├── bingo.test.js
└── server.test.js
```

**Structure Decision**: projeto único (servidor + `public/` estático). Cada jogo ocupa um arquivo
em `server/games/` e uma pasta em `public/games/`.

## Complexity Tracking

Sem violações a justificar.
