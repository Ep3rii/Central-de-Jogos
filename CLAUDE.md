# Central de Jogos — instruções para o Claude

Central de jogos para celulares em rede local (pt-BR). App Android (Capacitor) em que um aparelho
é o host; jogadores entram pelo app ou pelo navegador. Host desktop opcional em Node.js.

## Regras obrigatórias

- **Todo commit atualiza `PENDENCIAS.md`**: registre bugs/pendências descobertos, mova os
  resolvidos para "Resolvidos" com a data e acrescente uma linha em "Histórico" descrevendo o
  commit. O hook `.githooks/pre-commit` bloqueia commits sem esse arquivo.
- Mensagens de commit e descrições de PR são públicas: não incluir links de sessão (ex.: trailer
  `Claude-Session: https://claude.ai/code/session_…`), e-mails pessoais ou outros dados privados. O
  hook `.githooks/commit-msg` bloqueia esses casos.
- Nunca commitar `android/local.properties`, keystores (`*.jks`, `*.keystore`), `.env`, caminhos
  da máquina local, e-mails ou outros dados pessoais. O repositório é público.
- Licença proprietária (`LICENSE`): não adicionar código de terceiros sem licença permissiva e sem
  registrá-lo na seção de terceiros do `LICENSE`.
- Seguir a constituição em `.specify/memory/constitution.md` e o fluxo Spec Kit
  (`/speckit-specify` → `/speckit-plan` → `/speckit-tasks` → `/speckit-implement`) para features.

## Mapa

- `public/core/` — núcleo compartilhado (sala, API, regras dos jogos). Sem APIs exclusivas do Node.
- `public/` — telas (central `index.html`, `host.html`, `play.html`) e clientes dos jogos.
- `android/app/src/main/java/com/centraldejogos/app/LocalServerPlugin.java` — servidor HTTP/SSE/NSD.
- `server/` — host Node.js (adaptador do núcleo).
- Contratos: `specs/001-central-jogos-bingo/contracts/`, `specs/002-app-android/contracts/`.

## Comandos

- Testes: `npm test` (devem passar antes de qualquer commit).
- APK: `npx cap sync android` e depois `android/gradlew.bat assembleDebug`.
