# Implementation Plan: Aplicativo Android 100% mobile

**Branch**: `002-app-android` | **Date**: 2026-12-05 | **Spec**: [spec.md](./spec.md)

## Summary

Empacotar a central como app Android com **Capacitor 9**. O mesmo `public/` vira o conteúdo do app.
O host passa a rodar **dentro do app**: um plugin nativo Java (`LocalServer`) abre um servidor HTTP
na rede local e repassa as requisições `/api/*` para o núcleo JavaScript da sala, que roda na
WebView do painel do host. A lógica de sala e jogos foi movida para `public/core/` (ES modules),
compartilhada com o host Node.js.

## Technical Context

**Language/Version**: JavaScript ES2020 (núcleo + UI); Java 17 (plugin Android); Node.js ≥ 20 (host desktop opcional)

**Primary Dependencies**: Capacitor 9.1 (`@capacitor/core|cli|android`, somente build do app); nenhuma dependência de runtime no host Node

**Storage**: memória (sala); `localStorage` (nome, pid, preferências)

**Testing**: `node --test` (núcleo, API, servidor Node); E2E no emulador Android (adb + Playwright)

**Target Platform**: Android 7.0+ (minSdk 24, targetSdk 36); navegadores móveis para jogadores sem app

**Project Type**: mobile app (Capacitor) + web app compartilhada

**Constraints**: offline/LAN; tela acesa no host; ≥ 320 px; toque ≥ 44 px

## Arquitetura

```text
public/
├── index.html            ← CENTRAL (tela inicial do app): jogos, criar sala, salas na rede
├── host.html             ← painel do host (no app: inicia o servidor nativo)
├── play.html             ← tela do jogador (servida pelo host a navegadores e ao app)
├── core/                 ← NÚCLEO COMPARTILHADO (ESM)
│   ├── api.js            ← createApi(): roteamento /api/*, privilégio de host, SSE
│   ├── hub.js, errors.js
│   ├── games/{index,bingo}.js
│   └── vendor/qrcode.mjs
├── js/
│   ├── platform.js       ← detecção Capacitor/nativo, acesso ao plugin LocalServer
│   ├── native-host.js    ← liga LocalServer ⇄ core/api.js; transporte local do painel
│   ├── net.js            ← transporte HTTP/SSE ou local (pluggable)
│   ├── central.js        ← tela da central
│   └── host.js, player.js, ui.js, games.js
└── games/bingo/          ← cliente do jogo
server/app.js             ← host Node.js = adaptador http sobre core/api.js
android/                  ← projeto Capacitor + LocalServerPlugin.java
```

### Fluxos

- **Criar sala (app)**: central → `host.html?game=bingo` → `native-host.js` cria `createApi()` e
  chama `LocalServer.start()` → painel usa transporte local (privilégio de host em processo).
- **Entrar (app)**: central lista salas (`startDiscovery` + `GET http://ip:porta/api/room`, CORS
  liberado) → navega a WebView para `http://ip:porta/?app=1` (página servida pelo host) → botão
  "Central" volta para `http://localhost/`.
- **Entrar (navegador)**: QR → `http://ip:porta/` → `play.html` servido pelo plugin nativo.

## Constitution Check

| Princípio | Atendimento |
|-----------|-------------|
| I. Host local autoritativo | O núcleo roda no aparelho host (app ou Node). |
| II. Mobile-first, zero instalação para jogadores | App opcional; navegador continua funcionando. |
| III. Jogos como plugins | Plugins agora em `public/core/games/`, mesmo contrato. |
| IV. Sem dependências de runtime | Host Node segue sem deps; Capacitor é ferramenta de build do app (emenda 1.1.0). |
| V. Conteúdo neutro | Ícone e telas próprios. |
| VI. Testes | Testes do núcleo valem para os dois hosts; E2E no emulador. |

Resultado: **PASS** após a emenda 1.1.0 da constituição.

## Complexity Tracking

| Violação | Por que é necessária | Alternativa simples rejeitada porque |
|----------|----------------------|--------------------------------------|
| Código nativo Java (plugin) | WebView não abre portas de servidor | nodejs-mobile adicionaria ~50 MB e não tem plugin Capacitor mantido |
