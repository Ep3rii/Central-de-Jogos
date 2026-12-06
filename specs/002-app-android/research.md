# Research: Aplicativo Android

> Produto renomeado para JuntaAí na v3.0.0; o texto abaixo mantém o nome da época.

## Decisão 1 — Empacotamento: Capacitor

- **Decisão**: Capacitor 9 (WebView + plugins nativos).
- **Motivo**: reaproveita 100% do HTML/CSS/JS existente; projeto Android padrão (Gradle) compila
  nesta máquina; abre caminho para iOS depois.
- **Alternativas**: React Native/Flutter (reescrever toda a UI); TWA/PWA puro (não abre servidor).

## Decisão 2 — Onde roda a lógica do host no app

- **Decisão**: núcleo JS na WebView do painel do host; plugin Java só faz rede (HTTP/SSE/NSD).
- **Motivo**: uma única implementação de regras e protocolo para Node e app (FR-003); o plugin
  fica pequeno e genérico, sem conhecer jogos.
- **Alternativas**: nodejs-mobile (APK +50 MB, sem plugin Capacitor mantido); portar regras para
  Kotlin (duplicação por jogo).
- **Consequência**: o painel do host precisa ficar aberto (é a tela do jogo); a tela é mantida acesa.

## Decisão 3 — Jogador no app

- **Decisão**: a WebView navega para a página servida pelo host (`http://ip:porta/?app=1`).
- **Motivo**: mesma origem → sem CORS nem conteúdo misto; host e jogador sempre na mesma versão.
- **Requisitos**: `server.androidScheme = "http"`, cleartext liberado e navegação para IPs dentro da
  WebView via `LocalServerPlugin.shouldOverrideLoad` (não `allowNavigation`: um curinga de IP viraria
  regra de origem inválida e o Capacitor exporia a ponte a qualquer página).
- **Android 17+ (API 37)**: tráfego na rede local exige a permissão de execução
  `ACCESS_LOCAL_NETWORK` (grupo "Dispositivos próximos"). Sem ela, `fetch`/navegação para
  `192.168.x.x` ficam pendentes para sempre. O app pede a permissão ao abrir; `startDiscovery`
  rejeita sem ela e a central refaz a busca no evento `localnetworkgranted`.

## Decisão 4 — Descoberta de salas

- **Decisão**: Android NSD (DNS-SD) com tipo `_centraljogos._tcp.` (v3.0.0: renomeado para `_juntaai._tcp`; ver specs/004-identidade-juntaai/spec.md); detalhes por `GET /api/room`
  (CORS `*`, sem dados sensíveis).
- **Fallback**: endereço digitado; QR lido pela câmera abre no navegador.
