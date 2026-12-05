# Tasks: Aplicativo Android 100% mobile

**Input**: Design documents from `/specs/002-app-android/`

## Phase 1: Setup

- [x] T001 Emendar a constituição (1.1.0): Capacitor como ferramenta de build do app
- [x] T002 Instalar Capacitor 9.1 (devDependencies) e criar `capacitor.config.json` (`webDir: public`)
- [x] T003 `npx cap add android`

## Phase 2: Foundational — núcleo compartilhado

- [x] T004 Mover regras para `public/core/` (ESM): `errors.js`, `hub.js`, `games/{index,bingo}.js`, `vendor/qrcode.mjs`
- [x] T005 `public/core/api.js`: API independente de transporte (+ `GET /api/room` com CORS)
- [x] T006 `server/app.js` como adaptador Node sobre `core/api.js`; projeto em ESM; testes migrados
- [x] T007 `public/index.html` → `public/play.html`; `/` serve a tela do jogador

## Phase 3: User Story 1 — Host no celular (P1)

- [x] T008 [US1] `LocalServerPlugin.java`: HTTP/SSE, assets, NSD, locks, tela acesa (contrato `native-bridge.md`)
- [x] T009 [US1] Registrar plugin em `MainActivity`, permissões no `AndroidManifest.xml` (+ `ACCESS_LOCAL_NETWORK` em execução no Android 17), navegação LAN via `shouldOverrideLoad` (sem `allowNavigation`)
- [x] T010 [US1] `public/js/platform.js` + `public/js/native-host.js` (ponte plugin ⇄ api, transporte local)
- [x] T011 [US1] `host.js`: modo app (inicia/fecha sala, `?game=` abre o jogo, confirmação ao sair)

## Phase 4: User Story 2 — Jogador no app (P1)

- [x] T012 [US2] Central: "Salas na rede" (descoberta + `/api/room`) e entrada manual por endereço
- [x] T013 [US2] `play.html` em modo app (`?app=1`): botão "Central"

## Phase 5: User Story 3 — Central (P2)

- [x] T014 [US3] `public/index.html` + `public/js/central.js`: catálogo de jogos, nome lembrado, criar/entrar

## Phase 6: Polish & validação

- [x] T015 Testes do núcleo para o transporte local e `/api/room`
- [x] T016 Build `assembleDebug` e E2E no emulador (host no app, jogadores navegador)
- [x] T017 Revisão multi-lente e correções
- [x] T018 README: instalar APK, gerar build, usar o app

## Phase 7: Sala em segundo plano (PENDENCIAS P3) e contrato (B8)

- [x] T019 `HostService.java`: serviço em primeiro plano `connectedDevice` + notificação "Sala aberta: <nome>" (tocar reabre o app; ação "Fechar sala" → evento `closeRequested`); `POST_NOTIFICATIONS` em execução no Android 13+; WakeLock parcial; prioridade do renderizador mantida; `MainActivity` mantém a WebView "visível" com a sala aberta em segundo plano
- [x] T020 `native-host.js`: ouvir `closeRequested` (`opts.onCloseRequested` ou `stop()`)
- [x] T021 `contracts/native-bridge.md`: 503 sem ouvinte, tipo NSD sem ponto, `/central`, 405/408/411/431, `needsLocalNetwork`, `discoveryFailed`, serviço em primeiro plano e `closeRequested`
- [x] T022 E2E no emulador (API 37): Bingo com sorteio a cada 3 s continua chegando ao jogador com o app em segundo plano; "Fechar sala" na notificação encerra a sala
