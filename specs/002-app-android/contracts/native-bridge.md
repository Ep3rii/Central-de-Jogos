# Contrato: Plugin nativo `LocalServer` (Android)

Plugin Capacitor registrado como `LocalServer` (Java, `android/app/src/main/java/.../LocalServerPlugin.java`).
O plugin cuida **apenas** de rede; toda a lógica da sala roda em JavaScript na página do host
(`public/core/*`), igual ao host Node.js.

```text
 navegador/app jogador ──HTTP──▶ LocalServer (Java) ──evento "request"──▶ JS (core/api.js)
                       ◀─────── resposta/SSE ◀──── respond / openStream / streamWrite ◀──
```

## Métodos

| Método | Entrada | Saída | Descrição |
|--------|---------|-------|-----------|
| `start` | `{port?:number=8080, serviceName:string}` | `{port:number, addresses:string[], needsLocalNetwork:boolean}` | Abre `ServerSocket` em `0.0.0.0` (tenta `port`…`port+9`), registra NSD `_juntaai._tcp` com `serviceName` (cortado em 63 bytes UTF-8, limite do rótulo DNS-SD, sem partir caracteres; a notificação e o `roomName` usam o nome inteiro), adquire WifiLock + WakeLock parcial, mantém a tela acesa (com o app em primeiro plano) e inicia o serviço em primeiro plano da sala (ver "Sala em segundo plano"). `needsLocalNetwork: true` no Android 17+ quando `ACCESS_LOCAL_NETWORK` não foi concedida (a sala abre, mas outros aparelhos não a encontram/alcançam). Chamar de novo com o servidor ativo reinicia (o serviço e a notificação continuam). |
| `stop` | — | — | Fecha o servidor, todas as conexões e o anúncio NSD; libera locks; para o serviço em primeiro plano (a notificação some). |
| `getAddresses` | — | `{addresses:string[]}` | IPv4 não-loopback, preferindo `wlan*`, `ap*`, `swlan*`, `192.168.*`. |
| `respond` | `{id, status, headers?:{[k]:string}, body?:string}` | — | Responde a um `request`. Corpo em UTF‑8; `Content-Length` calculado pelo plugin; `Connection: close`. |
| `openStream` | `{id}` | — | Responde `200` com `Content-Type: text/event-stream; charset=utf-8`, `Cache-Control: no-store` e mantém a conexão. |
| `streamWrite` | `{id, data:string}` | — | Escreve `data` bruto (o JS já formata `data: …\n\n`). Rejeita se a conexão fechou. |
| `streamClose` | `{id}` | — | Encerra o fluxo. |
| `startDiscovery` | — | — | Inicia descoberta NSD de `_juntaai._tcp` (adquire MulticastLock). No Android 17+ rejeita se `ACCESS_LOCAL_NETWORK` não foi concedida. |
| `stopDiscovery` | — | — | Para a descoberta. |

## Eventos (`addListener`)

| Evento | Dados | Quando |
|--------|-------|--------|
| `request` | `{id:string, method, path, query, headers:{[lowercase]:string}, body:string, remoteAddress}` | Requisição a `/api/*`. `query` é a string sem `?`. |
| `streamClosed` | `{id}` | O cliente de um fluxo desconectou (ou `streamClose`). |
| `serviceFound` | `{name, host, port}` | Sala encontrada e resolvida. |
| `serviceLost` | `{name}` | Sala sumiu da rede. |
| `discoveryFailed` | `{errorCode:number}` | O Android recusou iniciar a descoberta (`onStartDiscoveryFailed`); a busca não está ativa e o MulticastLock foi liberado. |
| `closeRequested` | `{}` | O usuário tocou em **"Fechar sala"** na notificação (ou removeu o app dos recentes). O JS deve fechar a sala (avisar os jogadores) e chamar `stop`. Se ninguém ouve o evento, ou se o servidor continua aberto 5 s depois, o plugin para o servidor sozinho. |

O tipo NSD é passado ao `NsdManager` como `"_juntaai._tcp"` (sem ponto final); o Android
acrescenta o domínio `local.` no anúncio. Até a v2.x o tipo era `_centraljogos._tcp`: aparelhos
com a v3.0.0 e com versões anteriores não se encontram.

## Regras do servidor nativo

- Requisições que **não** começam com `/api/` são servidas dos assets do app (`public/` dentro do APK):
  `/` → `play.html`, `/host` → `host.html`, `/central` → `index.html` (também com `/` final);
  caminho terminado em `/` → `index.html` daquela pasta; caminhos com `..`, `\`, NUL ou fora de
  `public/` → `404`. Somente `GET`/`HEAD` (outros métodos → `405` com `Allow: GET, HEAD`); MIME por
  extensão (html, js, css, svg, json, webmanifest, png, jpg, ico, txt).
- `/api/*` sem nenhum ouvinte JS de `request` (painel do host ainda carregando ou já fechado) →
  `503` JSON `{"ok":false,"error":"A sala não está pronta."}`. Pool de conexões cheio (128) → `503`
  `"Servidor ocupado."`.
- Corpo limitado a 16 KiB (`413`); cabeçalhos limitados a 16 KiB (`431 "Cabeçalhos grandes demais."`).
  `Transfer-Encoding` (corpo *chunked*) não é aceito → `411 "Envie o corpo com Content-Length."`.
  Requisição que não chega completa dentro do `SO_TIMEOUT` de 30 s → `408 "Tempo de leitura esgotado."`.
  Linha de requisição/cabeçalho malformado ou `Content-Length` inválido → `400`.
- Se o JS não responder a um `request` em 15 s → `504` JSON `{"ok":false,"error":"Tempo esgotado."}`.
- Uma thread por conexão (pool), `SO_TIMEOUT` de leitura de 30 s para requisições comuns
  (desligado após `openStream`).
- O servidor para quando a Activity é destruída.

## Sala em segundo plano (serviço em primeiro plano)

Toda a lógica da sala roda no JavaScript da WebView, então o app precisa continuar executando com o
painel fora da tela (botão início, tela apagada, outro app aberto).

- `start` inicia `HostService` (`foregroundServiceType="connectedDevice"`: servidor de rede local
  que atende os celulares dos jogadores; permissões `FOREGROUND_SERVICE`,
  `FOREGROUND_SERVICE_CONNECTED_DEVICE` e o pré-requisito `CHANGE_WIFI_MULTICAST_STATE`). `stop`,
  a destruição da Activity e a remoção do app dos recentes param o serviço. O serviço é
  `START_NOT_STICKY`: sem a WebView não há sala para manter. **Exceção (Android 12+):** se a sala
  abrir com o app já em segundo plano, o Android recusa o serviço; até o app voltar à frente o
  processo pode ser suspenso (a sala para de responder). `MainActivity.onStart` inicia o serviço
  quando o app volta à frente. Parar a sala antes de `startForeground()` acontecer é adiado para
  dentro de `onStartCommand` (evita `ForegroundServiceDidNotStartInTimeException`).
- Notificação persistente de baixa importância (canal `sala`, "Sala aberta"):
  título **"Sala aberta: &lt;serviceName&gt;"**, texto "Toque para voltar ao painel do host.";
  tocar reabre o app; a ação **"Fechar sala"** emite `closeRequested`.
- Android 13+: `POST_NOTIFICATIONS` é pedida em execução na primeira sala do processo. Negada, o
  serviço funciona igual (só a notificação não aparece na gaveta).
- Enquanto a sala está aberta o plugin segura WifiLock **e** WakeLock parcial
  (`JuntaAi:host`) e define `setRendererPriorityPolicy(RENDERER_PRIORITY_IMPORTANT, false)`
  na WebView (o renderizador não perde prioridade quando a WebView fica oculta).
- O Capacitor não pausa a WebView (`onPause`/`pauseTimers`), mas o Chromium trata a página como
  oculta quando a Activity para e, cerca de 1 min depois, congela os timers (sorteio automático e
  heartbeats param). Por isso, com a sala aberta, `MainActivity.onStop` avisa à WebView que a janela
  continua visível (`dispatchWindowVisibilityChanged(VISIBLE)` + `onResume`/`resumeTimers`);
  `document.visibilityState` fica `visible` em segundo plano. Ao fechar a sala com o app em segundo
  plano, a visibilidade real (oculta) é restaurada.
- A flag de tela acesa (`FLAG_KEEP_SCREEN_ON`) continua valendo só com o painel em primeiro plano.

## Lado JavaScript (`public/js/native-host.js`)

1. `LocalServer.addListener('request', …)` → monta `ApiRequest` e chama `api.handle()` do núcleo.
2. Resposta comum → `respond`. Resposta SSE → `openStream`, depois `streamWrite` a cada mensagem
   e `: ping` a cada 15 s; `streamClosed` → desanexa o fluxo do hub.
3. O painel do host usa a mesma `api` em processo (transporte local), com privilégio de host.
3a. `closeRequested` → chama `opts.onCloseRequested()` de `startNativeHost` se existir; senão a
   própria sessão faz `stop()` (o núcleo envia `{type:'closed'}` a todos — jogadores veem
   "O host encerrou a sala." e o painel mostra "Sala encerrada"). O painel (`host.js`) passa
   `onCloseRequested: () => closeRoom(false)`: fecha sem perguntar e volta à central.
4. `trustLoopback` fica **desligado** no app: qualquer outro app do celular alcança `127.0.0.1`, então
   loopback não dá privilégio de host. Outro aparelho controla a sala só com a chave (`/host?key=…`).

## ThemeBridge (feature 007, 3.3.0)

Contrato completo: [native-theme.md](../../007-tema-claro-escuro/contracts/native-theme.md). O plugin
`LocalServer` acima não muda. `ThemeBridge` (`com.juntaai.app.ThemeBridge`) é um segundo plugin
Capacitor, registrado em `MainActivity` antes de `super.onCreate` junto do `LocalServerPlugin`. Ele
**não tem métodos chamáveis** pelo JavaScript; só usa ganchos do ciclo de vida. `MainActivity` também
chama `EdgeToEdge.enable` com `SystemBarStyle.auto(TRANSPARENT, TRANSPARENT)` nas duas barras:
barras transparentes, com os ícones no modo do sistema até a página informar o tema.

| Gancho | Efeito |
| --- | --- |
| `load()` (antes do primeiro `loadUrl`) | Fundo da WebView = `@color/juntaai_background` (creme no claro, marinho no escuro). Se `DOCUMENT_START_SCRIPT` for suportado, injeta em toda página (origem `*`) `window.__juntaaiSystemDark=<bool>;`. Se `WEB_MESSAGE_LISTENER` for suportado, registra o objeto `JuntaAiTheme` (origem `*`). |
| Mensagem em `JuntaAiTheme` | `"light"` → ícones escuros nas barras de status e navegação; `"dark"` → ícones claros. Outra mensagem é ignorada. Roda na thread principal e guarda o último tema recebido. |
| `handleOnConfigurationChanged` (modo noturno mudou) | Troca o script de início pelo novo valor (próximas páginas), atualiza o fundo da WebView, dispara na página atual `window` › `juntaai:systemtheme` com `detail = { dark: <bool> }` e reaplica o último tema recebido (o `SystemBars` do Capacitor reaplica o estilo antigo no mesmo evento). |

Lado da página (`public/js/theme-boot.js` e `public/js/theme.js`):

- `theme-boot.js` usa `window.__juntaaiSystemDark` quando é booleano (antes de `matchMedia`).
- `initTheme()` e cada tema aplicado chamam `JuntaAiTheme.postMessage('light'|'dark')`, se o objeto
  existir.
- `juntaai:systemtheme`: em Automático, a página reaplica o tema com `detail.dark` e responde com o
  tema novo; com escolha manual (Claro/Escuro), ignora.

**Sem `androidx.webkit`** (recursos não suportados pelo WebView do aparelho): o app funciona igual,
mas as barras ficam no modo do sistema e a página usa só `matchMedia` (comportamento degradado
aceito). `android/app/build.gradle` declara `androidx.webkit:webkit` só para compilar contra a
biblioteca, que já vai no APK pelo `capacitor-android`.

**Segurança:** `JuntaAiTheme` fica disponível em qualquer origem carregada na WebView (é assim que a
sala aberta em outro aparelho alcança as barras). O único efeito possível é trocar a cor dos ícones
das barras do sistema; nenhum outro dado ou plugin é exposto, e o `LocalServer` continua sem
privilégio de loopback.
