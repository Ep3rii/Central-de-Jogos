# Pendências e bugs conhecidos

> **Regra do projeto:** este arquivo é atualizado em **todo commit** (o hook `.githooks/pre-commit`
> bloqueia commits que não o incluam). Ao corrigir algo, mova o item para "Resolvidos" com a data;
> ao descobrir algo, registre aqui. Sempre acrescente uma linha em [Histórico](#histórico).

**Última atualização:** 2026-12-05 — versão 2.0.1

Legenda de prioridade: 🔴 alta · 🟠 média · 🟢 baixa

## Pendências (a fazer)

| # | Prioridade | Item | Onde |
| --- | --- | --- | --- |
| P2 | 🔴 | **Build de release assinado** (keystore fora do repositório, senhas em variáveis de ambiente) e preparação para a Play Store (política de privacidade, ícones, capturas). Hoje só existe APK de debug. | `android/app/build.gradle` |
| P3 | 🟠 | Manter a sala viva com o app em **segundo plano** (serviço em primeiro plano + notificação). Hoje o host precisa ficar com o painel aberto; o Android pode suspender a WebView. | Android |
| P4 | 🟠 | **iOS**: servidor nativo em Swift (`Network.framework`) implementando `contracts/native-bridge.md`; exige Mac/Xcode. | nova feature 003 |
| P5 | 🟠 | Leitura de **QR code dentro do app** (hoje a câmera abre o QR no navegador, fora do app). | `central.js` |
| P6 | 🟠 | Remover `android.overridePathCheck=true` movendo o projeto para um caminho sem acentos (o AGP recusa caminhos com "é"). | `android/gradle.properties` |
| P7 | 🟢 | Permitir que o host **também jogue** no mesmo aparelho. | `host.js` |
| P8 | 🟢 | Salas sem nome do host aparecem todas como "Central de Jogos" na lista; pedir nome antes de criar a sala ou acrescentar sufixo. | `central.js`, `host.js` |
| P9 | 🟢 | Novos jogos no catálogo (seguir `specs/001-central-jogos-bingo/contracts/game-plugin.md`). | `public/core/games/` |
| P10 | 🟢 | Pipeline de CI (GitHub Actions): `npm test` + `assembleDebug` a cada push. | `.github/workflows/` |
| P11 | 🟢 | Endurecimento antes da Play Store: restringir/remover o `FileProvider` (`res/xml/file_paths.xml` expõe `external-path .`) e testar a remoção de `allowMixedContent` no `capacitor.config.json`. | Android |
| P12 | 🟠 | **Alertas do Dependabot** (10, sendo 9 altos) no pacote `tar`, dependência de desenvolvimento do `@capacitor/cli`. Não vai no APK nem no host Node, mas afeta quem roda `npm install`/build. Atualizar o Capacitor CLI ou aplicar `overrides` no `package.json` e conferir que o build continua passando. | `package.json`, `package-lock.json` |
| P13 | 🟠 | **Responsividade em telas diferentes precisa ser lapidada** (relato do teste real). Revisar central, painel do host, tela do jogador e cartelas em celular compacto (Galaxy S10e, ~360 dp), celular atual (Galaxy S25, ~384 dp) e tablet (Galaxy Tab S10 FE, retrato e paisagem). | `public/css/app.css`, `public/games/bingo/style.css` |

## Bugs conhecidos (a corrigir)

| # | Prioridade | Bug | Onde |
| --- | --- | --- | --- |
| B1 | 🟢 | A URL do painel mantém `?game=bingo`; recarregar a página reabre o modal de configuração do jogo. | `public/js/host.js` |
| B2 | 🟢 | `Esc` fecha todos os modais empilhados de uma vez. | `public/js/ui.js` (`modal`) |
| B3 | 🟢 | O seletor de sorteio automático não se ressincroniza enquanto mantém o foco. | `public/games/bingo/client.js` |
| B4 | 🟢 | `keepAwake()` registra um novo ouvinte de `visibilitychange` a cada `boot()` do painel. | `public/js/ui.js`, `host.js` |
| B5 | 🟢 | Tabuleiro 1–75 do host fica apertado em telas de 320 px (células ~11 px). | `public/games/bingo/style.css` |
| B6 | 🟢 | `max-height: 90vh` do modal pode cortar conteúdo no Safari iOS (usar `dvh`). | `public/css/app.css` |
| B7 | 🟢 | Host Node no Windows: caminhos com fluxo alternativo (`/index.html::$DATA`) servem o arquivo como `application/octet-stream` (inofensivo). | `server/app.js` |
| B8 | 🟢 | O contrato `native-bridge.md` não cita dois comportamentos reais do plugin: `503 "A sala não está pronta."` quando não há ouvinte JS e tipo NSD sem ponto final (`_centraljogos._tcp`). | `specs/002-app-android/contracts/native-bridge.md` |

## Resolvidos

| Data | Item |
| --- | --- |
| 2026-12-05 | **B9 — jogador que saía continuava na sala do host** (teste real): "🏠 Central" agora sai de verdade (`leave`); desconectados são removidos após 60 s no lobby / 5 min em jogo; lista do host mostra "desconectado". |
| 2026-12-05 | **B10 — host fechava a sala e o jogador continuava nela** (teste real): o servidor envia `{type:"closed"}` antes de fechar (app espera o envio), o jogador vê "O host encerrou a sala." e para de reconectar; aviso "Sem conexão com a sala" após 15 s offline com opção de sair. |
| 2026-12-05 | **P1 — validação em aparelhos reais:** partida completa funcionou em Galaxy Tab S10 FE, Galaxy S25 e Galaxy S10e (descoberta de salas, conexão ao host e Bingo). Pendente apenas o ajuste de responsividade (P13). |
| 2026-12-05 | Revisão 002: "voltar" recriava a sala; "voltar" na central não fazia nada; salas fantasmas na lista; endereço digitado sem verificação; falha de descoberta silenciosa; 503 do servidor saturado travava o `accept`; contraste e áreas seguras. |
| 2026-12-05 | Android 17: permissão `ACCESS_LOCAL_NETWORK` pedida ao abrir; loopback não dá mais privilégio de host no app. |
| 2026-12-05 | Revisão 001: CSRF/DNS rebinding no host Node, força bruta da chave de host, jogadores "fantasmas" conectados, listas exibindo `[object HTMLDivElement]`. |

## Histórico

<!-- Uma linha por commit, a mais recente no topo: data — resumo — itens afetados -->
- 2026-12-05 — Corrige saída do jogador e fechamento da sala (aviso `closed`, remoção automática de desconectados, aviso de conexão perdida); 7 testes novos, validado no emulador; versão 2.0.1 e release `v2.0.1-teste` — resolve B9, B10.
- 2026-12-05 — Teste real em 3 aparelhos (Galaxy Tab S10 FE, S25, S10e): tudo funcionou; fork antigo `Central-de-Jogos-legado` apagado — resolve P1, cria P13 (responsividade).
- 2026-12-05 — Pré-lançamento `v2.0.0-teste` publicado no GitHub com o APK de debug (SHA-256 conferido); registrados os alertas do Dependabot em `tar` — cria P12.
- 2026-12-05 — App versão 2.0.0 (`versionName`); docs corrigidas para Android 8.0+ (minSdk 26); APK de teste publicado no release `v2.0.0-teste` — relacionado a P1/P2.
- 2026-12-05 — Publicação inicial do repositório (v2.0.0): central + Bingo, app Android com host local, licença proprietária; auditoria de segurança pré-publicação (sem segredos nem dados pessoais), `allowBackup=false` — cria P1–P11, B1–B8.
