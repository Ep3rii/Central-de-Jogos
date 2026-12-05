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
| `start` | `{port?:number=8080, serviceName:string}` | `{port:number, addresses:string[]}` | Abre `ServerSocket` em `0.0.0.0` (tenta `port`…`port+9`), registra NSD `_centraljogos._tcp.` com `serviceName`, adquire WifiLock e mantém a tela acesa. Chamar de novo com o servidor ativo reinicia. |
| `stop` | — | — | Fecha o servidor, todas as conexões e o anúncio NSD; libera locks. |
| `getAddresses` | — | `{addresses:string[]}` | IPv4 não-loopback, preferindo `wlan*`, `ap*`, `swlan*`, `192.168.*`. |
| `respond` | `{id, status, headers?:{[k]:string}, body?:string}` | — | Responde a um `request`. Corpo em UTF‑8; `Content-Length` calculado pelo plugin; `Connection: close`. |
| `openStream` | `{id}` | — | Responde `200` com `Content-Type: text/event-stream; charset=utf-8`, `Cache-Control: no-store` e mantém a conexão. |
| `streamWrite` | `{id, data:string}` | — | Escreve `data` bruto (o JS já formata `data: …\n\n`). Rejeita se a conexão fechou. |
| `streamClose` | `{id}` | — | Encerra o fluxo. |
| `startDiscovery` | — | — | Inicia descoberta NSD de `_centraljogos._tcp.` (adquire MulticastLock). No Android 17+ rejeita se `ACCESS_LOCAL_NETWORK` não foi concedida. |
| `stopDiscovery` | — | — | Para a descoberta. |

## Eventos (`addListener`)

| Evento | Dados | Quando |
|--------|-------|--------|
| `request` | `{id:string, method, path, query, headers:{[lowercase]:string}, body:string, remoteAddress}` | Requisição a `/api/*`. `query` é a string sem `?`. |
| `streamClosed` | `{id}` | O cliente de um fluxo desconectou (ou `streamClose`). |
| `serviceFound` | `{name, host, port}` | Sala encontrada e resolvida. |
| `serviceLost` | `{name}` | Sala sumiu da rede. |

## Regras do servidor nativo

- Requisições que **não** começam com `/api/` são servidas dos assets do app (`public/` dentro do APK):
  `/` → `play.html`, `/host` → `host.html`; caminhos com `..` ou fora de `public/` → `404`.
  Somente `GET`/`HEAD`; MIME por extensão (html, js, css, svg, json, webmanifest, png).
- Corpo limitado a 16 KiB (`413`); cabeçalhos limitados a 16 KiB (`431`).
- Se o JS não responder a um `request` em 15 s → `504` JSON `{"ok":false,"error":"Tempo esgotado."}`.
- Uma thread por conexão (pool), `SO_TIMEOUT` de leitura de 30 s para requisições comuns
  (desligado após `openStream`).
- O servidor para quando a Activity é destruída.

## Lado JavaScript (`public/js/native-host.js`)

1. `LocalServer.addListener('request', …)` → monta `ApiRequest` e chama `api.handle()` do núcleo.
2. Resposta comum → `respond`. Resposta SSE → `openStream`, depois `streamWrite` a cada mensagem
   e `: ping` a cada 15 s; `streamClosed` → desanexa o fluxo do hub.
3. O painel do host usa a mesma `api` em processo (transporte local), com privilégio de host.
4. `trustLoopback` fica **desligado** no app: qualquer outro app do celular alcança `127.0.0.1`, então
   loopback não dá privilégio de host. Outro aparelho controla a sala só com a chave (`/host?key=…`).
