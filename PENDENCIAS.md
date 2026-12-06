# Pendências e bugs conhecidos — JuntaAí

> **Regra do projeto:** este arquivo é atualizado em **todo commit** (o hook `.githooks/pre-commit`
> bloqueia commits que não o incluam). Ao corrigir algo, mova o item para "Resolvidos" com a data;
> ao descobrir algo, registre aqui. Sempre acrescente uma linha em [Histórico](#histórico).

**Última atualização:** 2026-12-06 — versão 3.0.0

Legenda de prioridade: 🔴 alta · 🟠 média · 🟢 baixa

## Pendências (a fazer)

| # | Prioridade | Item | Onde |
| --- | --- | --- | --- |
| P2 | 🔴 | **Build de release assinado** (keystore fora do repositório, senhas em variáveis de ambiente) e preparação para a Play Store (política de privacidade, ícones, capturas). Hoje só existe APK de debug. | `android/app/build.gradle` |
| P4 | 🟠 | **iOS**: servidor nativo em Swift (`Network.framework`) implementando `contracts/native-bridge.md`; exige Mac/Xcode. | nova feature 003 |
| P9 | 🟠 | **Novos jogos — feature 003 (catálogo de jogos clássicos)**: especificação escrita, esclarecida, revisada e com `/speckit-clarify` concluído (`specs/003-jogos-classicos/spec.md`): Jogo da Velha, Forca, Quatro em Linha, Reversi, Damas, Batalha Naval, Resta Um, Sudoku, Dominó, Ludo e Xadrez, com mesas/espectadores, 3 modos de formar partidas, modos corrida/livre e computador em 3 níveis. Plano da etapa 1 pronto e revisado (`plan.md`, `research.md`, `data-model.md`, `contracts/turn-rules.md`, `contracts/match-protocol.md`, `quickstart.md`). Tarefas da etapa 1 geradas e analisadas (`tasks.md`, 40 tarefas: fundação 9, US1 13, US2 4, US8 6, polimento 5, incluindo validação em 2 aparelhos reais). Próximo passo: `/speckit-implement` da etapa 1; cada jogo seguinte terá seu próprio ciclo. | `specs/003-jogos-classicos/` |
| P16 | 🟠 | **Validar a identidade JuntaAí em aparelhos reais** (feature 004): ícone adaptativo nas máscaras do launcher, ícone temático (Android 13+), splash no Android 12+ (fundo marinho + ícone) e no 8–11 (PNG), fontes carregando no navegador dos jogadores e rodapé fixo da central em telas pequenas. Conferido só no navegador (320/360/800 px) e na conversão dos VectorDrawables. | `specs/004-identidade-juntaai/` |

## Bugs conhecidos (a corrigir)

| # | Prioridade | Bug | Onde |
| --- | --- | --- | --- |
| — | — | Nenhum bug conhecido em aberto. | — |

## Resolvidos

| Data | Item |
| --- | --- |
| 2026-12-06 | **JuntaAí 3.0.0 — produto novo:** troca completa de "Central de Jogos" por JuntaAí — textos, documentação, constituição (1.2.0), pacote npm `juntaai`, protocolo de descoberta `_juntaai._tcp`, `app: "juntaai"` em `/api/room`, chaves salvas `juntaai.*`, travas do Android `JuntaAi:*`, cor `juntaai_background`, artefato da CI `juntaai-debug-apk`, repositório `Ep3rii/JuntaAi`. Incompatível com versões anteriores (não se enxergam na rede), por decisão do dono do produto. Pastas das specs 001–003 mantêm o nome, com aviso no topo. |
| 2026-12-06 | **Seletores na identidade visual:** a lista nativa do Android (janela branca, fonte do sistema) foi trocada pelo seletor próprio `public/js/picker.js` (painel deslizante no celular, cartão no tablet, cores e fontes da marca, teclado e leitor de tela) em todos os seletores; contrato de plugin orienta os jogos novos a usá-lo. Também na identidade: caixas de confirmação (`confirmDialog`, no lugar do `confirm()` branco do Android) e caixa de marcar. Revisão: fechamento do seletor durante a animação, lista órfã ao redesenhar, foco após escolher o endereço, contrato de `/api/room`. |
| 2026-12-05 | **Identificador do app `com.juntaai.app`** (decisão do dono do produto, v2.2.0): `applicationId`, `namespace`, `appId` do Capacitor, pacote Java (`com.juntaai.app`) e ações da notificação renomeados. Instala como app novo: é preciso desinstalar o antigo (`com.centraldejogos.app`); dados locais não migram. Identificadores internos do protocolo (NSD `_centraljogos._tcp`, `app: "central-de-jogos"`) mantidos para a descoberta entre aparelhos continuar funcionando. |
| 2026-12-05 | **Verificação da feature 004 (JuntaAí)** — revisão em 4 frentes (código web, Android, licenças/segurança, teste visual no emulador): sem regressões funcionais. Corrigidos 7 achados visuais: rodapé fixo da central cobria o campo "Digitar endereço" com o teclado aberto (agora some enquanto um campo tem foco); avisos por cima do rodapé; margens do cabeçalho anuladas por regra antiga; ícone colado ao texto nos títulos de janelas; aba "Minha jogada" quebrando em 360 px; linha P16 fora da tabela; linha de copyright repetida no OFL da Nunito. |
| 2026-12-05 | **Segurança do histórico:** um commit da feature 004 trazia o link privado `Claude-Session` na mensagem (só abre com o login do dono; mantido no histórico para não reescrever a `main`). Prevenção: hook `.githooks/commit-msg` bloqueia links de sessão e e-mails pessoais em mensagens de commit; regra no `CLAUDE.md`; branch mesclada apagada e exclusão automática de branches ativada. |
| 2026-12-05 | **P7 — o host também joga:** botão "🎮 Jogar também" no lobby e na barra do jogo; o host entra na própria sala como jogador (validado pelo servidor como qualquer outro); abas "🎛️ Painel" / "🎮 Minha jogada" em celulares e lado a lado em telas largas; botão BINGO da tela embutida logo abaixo da bola. Corrigido na validação: o jogador do host "desconectava" após ~35 s no app (faltava o sinal de vida no transporte local). |
| 2026-12-05 | **P13 — responsividade (seletor com texto vazando)** (relato do teste): no Galaxy S10e (~360 dp) o seletor "Padrão de vitória" cortava "Linha (horizontal, vertical ou diago" junto à seta. Rótulos curtos no seletor ("Linha", "Quatro cantos"…) com a explicação abaixo; seletores com seta própria, reticências e espaço reservado; cabeçalho do host prioriza o nome da sala em telas estreitas. Conferido com capturas no emulador simulando S10e, S25 e Tab S10 FE (retrato e paisagem): todos os seletores cabem com folga. |
| 2026-12-05 | **P12 — alertas do Dependabot no `tar`** (16 alertas, 15 altos): `overrides` força `tar ^8.0.2` (8.1.3) sob o `@capacitor/cli` 9.1.0, que ainda pede `^7.5.3`. O CLI só usa `tar.extract({file, cwd})` (`cap add` e migração iOS), API mantida no 8.x — extração do template Android testada; `npm audit`: 0 vulnerabilidades. Remover o override quando o Capacitor adotar o `tar` 8. |
| 2026-12-05 | **P11 — endurecimento:** `FileProvider` restrito a `external-files-path Pictures/` (única pasta usada pelo Capacitor para fotos de `<input type=file capture>`; antes expunha todo o armazenamento externo e o cache); `android.allowMixedContent` removido (o app só usa `http://localhost` e endereços `http` da rede). |
| 2026-12-05 | **B11 — "voltar" na tela do jogador saía direto, sem aviso** (relato do teste): o "voltar" (Android ou navegador) agora pergunta "Sair da sala?" e, confirmando, sai da sala de verdade (`leave`) e volta à central com o aviso "Você saiu da sala.". |
| 2026-12-05 | **B12 — tela de permissão da câmera parecia quebrada** (relato do teste): a WebView mostrava o "pôster" cinza de vídeo com ícone de play enquanto a câmera não era liberada; agora o vídeo fica oculto até transmitir e aparece uma tela neutra "Permita o acesso à câmera…" (e 🚫 com mensagem clara se negada). |
| 2026-12-05 | **B13 — sala fechada deixava o jogador na tela de entrada** (relato do teste): no app o jogador volta à central com o aviso "🚪 A sala foi encerrada pelo host." (expulso: "🚫 Você foi removido da sala pelo host."); no navegador continua na tela de entrada com a mensagem. |
| 2026-12-05 | **B14 — host não conseguia expulsar jogadores durante o jogo** (relato do teste): o contador "👥" da barra do jogo abre "Jogadores na sala" com "🚫 Remover" em cada jogador (antes só existia no lobby). |
| 2026-12-05 | **P14 — sala em segundo plano validada em aparelhos reais** (Galaxy Tab S10 FE, S25, S10e): funciona; jogador com o app em segundo plano aparece como "desconectado" e volta ao retomar — comportamento aceito. |
| 2026-12-05 | **P15 — leitor de QR validado em aparelhos reais:** entrar na sala lendo o QR dentro do app funcionou. |
| 2026-12-05 | **P3 — sala em segundo plano:** serviço em primeiro plano `HostService` (tipo `connectedDevice`) com notificação "Sala aberta: …" e ação "Fechar sala"; WakeLock parcial; WebView mantida ativa com o app em segundo plano (o Chromium congelava os timers ~70 s após o botão início). Emulador: sorteio automático chegou ao jogador por ~165 s em segundo plano. |
| 2026-12-05 | **P5 — leitor de QR no app:** "📷 Ler QR code" na central (câmera + `BarcodeDetector` ou jsQR vendorizado, Apache-2.0), confere `/api/room` antes de entrar; permissão `CAMERA` (câmera não obrigatória). |
| 2026-12-05 | **P6:** `android.overridePathCheck` saiu do repositório e foi para a configuração do Gradle do usuário (`%USERPROFILE%\.gradle\gradle.properties`); a CI não precisa dela. |
| 2026-12-05 | **P8 — nomes de sala:** nome obrigatório para criar sala; "Sala de <nome>" com sufixo " (2)" se repetir (normalizado como no hub); limite de 40 caracteres; anúncio NSD cortado em 63 bytes. |
| 2026-12-05 | **P10 — CI:** `.github/workflows/ci.yml` com testes (Node 20/22/24) e build do APK de debug (artefato `central-de-jogos-debug-apk`). |
| 2026-12-05 | **B1–B8:** `?game=` sai da URL; `Esc` fecha só o modal do topo; seletor de sorteio automático ressincroniza; `keepAwake` sem ouvinte duplicado; tabuleiro 1–75 legível em 320 px (8 por linha); modal com `dvh`; host Node recusa caminhos com `:`/ponto final (fluxos NTFS); contrato `native-bridge.md` completo. |
| 2026-12-05 | Revisão da rodada: parar o serviço antes de `startForeground()` podia derrubar o app (adiado para `onStartCommand`); QR de host anunciado por nome explicava errado. |
| 2026-12-05 | **B9 — jogador que saía continuava na sala do host** (teste real): "🏠 Central" agora sai de verdade (`leave`); desconectados são removidos após 60 s no lobby / 5 min em jogo; lista do host mostra "desconectado". |
| 2026-12-05 | **B10 — host fechava a sala e o jogador continuava nela** (teste real): o servidor envia `{type:"closed"}` antes de fechar (app espera o envio), o jogador vê "O host encerrou a sala." e para de reconectar; aviso "Sem conexão com a sala" após 15 s offline com opção de sair. |
| 2026-12-05 | **P1 — validação em aparelhos reais:** partida completa funcionou em Galaxy Tab S10 FE, Galaxy S25 e Galaxy S10e (descoberta de salas, conexão ao host e Bingo). Pendente apenas o ajuste de responsividade (P13). |
| 2026-12-05 | Revisão 002: "voltar" recriava a sala; "voltar" na central não fazia nada; salas fantasmas na lista; endereço digitado sem verificação; falha de descoberta silenciosa; 503 do servidor saturado travava o `accept`; contraste e áreas seguras. |
| 2026-12-05 | Android 17: permissão `ACCESS_LOCAL_NETWORK` pedida ao abrir; loopback não dá mais privilégio de host no app. |
| 2026-12-05 | Revisão 001: CSRF/DNS rebinding no host Node, força bruta da chave de host, jogadores "fantasmas" conectados, listas exibindo `[object HTMLDivElement]`. |

## Histórico

<!-- Uma linha por commit, a mais recente no topo: data — resumo — itens afetados -->
- 2026-12-06 — Spec 003: correções do `/speckit-analyze` (validação em 2 aparelhos reais, citações de campos, testes em arquivos separados, encerramento pelo host, resumo do plano); `.gitignore` completado — avança P9.
- 2026-12-06 — Spec 003: `/speckit-tasks` da etapa 1 (39 tarefas organizadas por história: base de partidas, Jogo da Velha, computador) — avança P9.
- 2026-12-06 — Spec 003: `/speckit-plan` da etapa 1 (base de partidas por turnos + Jogo da Velha + computador), com revisão independente (14 ajustes: não remover jogador sentado durante o prazo de reconexão, avisos de conexão únicos, entrada/saída, revanche com troca de assento, "Como jogar", placar na sala, critério mensurável do computador) — avança P9.
- 2026-12-06 — Versão 3.0.0: JuntaAí como produto novo (renomeação completa, protocolo `_juntaai._tcp`, repositório `JuntaAi`), seletor e confirmações próprios na identidade visual; pré-lançamento `v3.0.0-teste`.
- 2026-12-05 — Versão 2.2.0: identificador do app `com.juntaai.app` (instala como app novo; desinstalar o antigo); README e spec 004 atualizados; pré-lançamento `v2.2.0-teste`.
- 2026-12-05 — Versão 2.1.1: correções da verificação da feature 004 (rodapé x teclado, avisos, margens, títulos, abas) e hook `commit-msg` contra dados privados em mensagens; pré-lançamento `v2.1.1-teste`.
- 2026-12-05 — Versão 2.1.0 (feature 004): o app passa a se chamar **JuntaAí** — mascote e ícone próprios (adaptativo, temático e PNGs), splash, paleta marinho/laranja/amarelo, fontes Fredoka e Nunito vendorizadas (OFL, registradas no `LICENSE`), ícones SVG no lugar de emojis, central com jogo selecionável e rodapé fixo "Criar sala" / "Entrar numa sala · N por perto", QR do host em cartão creme, Bingo nas cores da marca, `icon.svg` opcional por jogo no contrato de plugin e tipo `font/woff2` nos servidores Node e Android — abre P16.
- 2026-12-05 — Spec 003: no Dominó (modo 100 pontos), cada peça vale a multiplicação das pontas, também no jogo trancado (decisão do dono do produto, com simulação de duração) — avança P9.
- 2026-12-05 — Spec 003: `/speckit-clarify` com o dono do produto (plano em fatias; Damas oficial + caseira; Dominó com compra só com 2–3, partida por 6 rodadas ou 100 pontos; Forca em turnos ou livre; Ludo sai só com 6 e barreiras opcionais) — avança P9.
- 2026-12-05 — Versão 2.0.6: o host também joga no mesmo aparelho (P7), com testes e validação no emulador; especificação da feature 003 (11 jogos clássicos) escrita, esclarecida com o dono do produto e revisada (26 melhorias) — resolve P7, avança P9.
- 2026-12-05 — Versão 2.0.5: seletores sem texto vazando (rótulos curtos + explicação, seta própria, reticências), cabeçalho do host em telas estreitas; teste visual em 4 tamanhos de tela; pré-lançamento `v2.0.5-teste` — resolve P13.
- 2026-12-05 — Versão 2.0.4 (endurecimento de segurança P11/P12) e pré-lançamento `v2.0.4-teste` no GitHub.
- 2026-12-05 — Segurança: `tar` 8 via `overrides` (0 vulnerabilidades no `npm audit`), `FileProvider` restrito e `allowMixedContent` removido; README: build exige Node ≥ 24 — resolve P11, P12.
- 2026-12-05 — Versão 2.0.3: "voltar" pergunta antes de sair da sala; tela de permissão da câmera neutra; sala fechada/expulsão levam à central com aviso; expulsar jogadores durante o jogo; P14 e P15 validados em aparelhos reais — resolve P14, P15, B11–B14.
- 2026-12-05 — Pré-lançamento `v2.0.2-teste` publicado com o APK 2.0.2 (SHA-256 conferido) para validar P14 e P15 nos aparelhos.
- 2026-12-05 — CI: primeira execução verde no GitHub (testes Node 20/22/24 + APK); actions atualizadas para as versões atuais (checkout/setup-node/upload-artifact v7, setup-java v6) — P10 confirmado.
- 2026-12-05 — Versão 2.0.2: sala em segundo plano, leitor de QR, nomes de sala, CI, P6 fora do repositório e correção de B1–B8 (workflow com 3 agentes, integração no emulador e revisão) — resolve P3, P5, P6, P8, P10, B1–B8; cria P14, P15.
- 2026-12-05 — Corrige saída do jogador e fechamento da sala (aviso `closed`, remoção automática de desconectados, aviso de conexão perdida); 7 testes novos, validado no emulador; versão 2.0.1 e release `v2.0.1-teste` — resolve B9, B10.
- 2026-12-05 — Teste real em 3 aparelhos (Galaxy Tab S10 FE, S25, S10e): tudo funcionou; fork antigo `Central-de-Jogos-legado` apagado — resolve P1, cria P13 (responsividade).
- 2026-12-05 — Pré-lançamento `v2.0.0-teste` publicado no GitHub com o APK de debug (SHA-256 conferido); registrados os alertas do Dependabot em `tar` — cria P12.
- 2026-12-05 — App versão 2.0.0 (`versionName`); docs corrigidas para Android 8.0+ (minSdk 26); APK de teste publicado no release `v2.0.0-teste` — relacionado a P1/P2.
- 2026-12-05 — Publicação inicial do repositório (v2.0.0): central + Bingo, app Android com host local, licença proprietária; auditoria de segurança pré-publicação (sem segredos nem dados pessoais), `allowBackup=false` — cria P1–P11, B1–B8.
