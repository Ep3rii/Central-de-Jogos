# Contrato: Protocolo de rede (host ⇄ clientes)

Transporte: HTTP/1.1 na rede local. Servidor → cliente por **Server-Sent Events**; cliente →
servidor por **POST JSON**. Todas as respostas JSON têm `Content-Type: application/json`.

## Identidade e papéis

- **Jogador**: identificado por `pid` (string aleatória de 32 hex, secreta), recebido em `/api/join`
  e guardado no `localStorage` do aparelho.
- **Host**: qualquer requisição com `as: "host"` (ou `?as=host`) vinda de loopback
  (`127.0.0.1`, `::1`, `::ffff:127.0.0.1`) **com cabeçalho `Host` local** (`localhost`, `127.x.x.x`,
  `[::1]` — bloqueia DNS rebinding) **ou** acompanhada de `key` igual à chave de host impressa no
  console. Caso contrário → `403 {"ok":false,"error":"..."}`.
- Após 10 chaves erradas em 1 min, o endereço fica 1 min sem conseguir validar chaves.

## Regras para `POST`

- `Content-Type: application/json` é obrigatório (`415` caso contrário) — força *preflight* CORS.
- Se houver cabeçalho `Origin`, ele deve ser a própria origem do servidor (`403` caso contrário).

## Endpoints

### `GET /api/info`
`200 {"ok":true,"isHost":bool,"joinUrl":string|null,"urls":[string],"hostKey":string|null,"version":string}`
— `hostKey` só é enviado quando a requisição é de host.

### `GET /api/room`
Informação pública para a lista de "salas por perto" do app (CORS `Access-Control-Allow-Origin: *`,
sem dados sensíveis):
`200 {"ok":true,"app":"juntaai","roomName":string,"game":{"id":string,"name":string,"icon":string}|null,"players":number,"version":string}`.
Os clientes só aceitam a sala se `app === "juntaai"`; esse valor só muda numa versão MAJOR (na
v3.0.0 deixou de ser `"central-de-jogos"`, e versões anteriores não se enxergam).

### `GET /api/qr.svg?text=<url>`
SVG do QR code (`text` ≤ 512 caracteres). `400` se ausente/grande.

### `POST /api/join`
Corpo `{"name":string,"pid"?:string}`. Se `pid` existir na sala, reutiliza o jogador (renomeia se
necessário). Nome é aparado, limitado a 20 caracteres; vazio → `400`; nomes repetidos ganham sufixo
` (2)`, ` (3)`…
`200 {"ok":true,"pid":string,"name":string}`

### `POST /api/ping`
Corpo `{"pid":string}` → `200 {"ok":true,"known":bool}`. O cliente do jogador envia a cada 10 s.
Ações e a abertura do fluxo também contam como sinal. Sem sinal por 35 s, o servidor derruba os
fluxos do jogador (ele aparece como `connected:false` até reconectar).

### `GET /api/events?as=player&pid=<pid>` · `GET /api/events?as=host[&key=<k>]`
Fluxo SSE (`text/event-stream`). O servidor envia `retry: 2000` e um comentário `: ping` a cada
15 s. Cada mensagem é `data: <JSON>\n\n` com um campo `type`:

| type | Quando | Formato |
|------|--------|---------|
| `state` | Na conexão e a cada mudança | `{"type":"state","you":You,"lobby":Lobby,"game":Game\|null}` |
| `event` | Eventos transitórios de jogo | `{"type":"event","gameId":string,"event":object}` |
| `toast` | Aviso para um destinatário | `{"type":"toast","message":string,"level":"info"\|"success"\|"error"}` |
| `unknown` | `pid` não existe (ex.: servidor reiniciou) | `{"type":"unknown"}` — o servidor fecha o fluxo |
| `kicked` | Jogador removido pelo host | `{"type":"kicked"}` — o servidor fecha o fluxo |
| `closed` | O host encerrou a sala (painel fechado ou servidor parado) | `{"type":"closed"}` — enviado a jogadores e host antes de fechar; o cliente **não** reconecta |

```text
You   = {"role":"host"} | {"role":"player","id":string,"name":string}
Lobby = {"players":[{"id":string,"name":string,"connected":bool}],   // host recebe ids; jogadores também (ids públicos ≠ pid)
         "games":[GameMeta], "hostConnected":bool}
GameMeta = {"id":string,"name":string,"description":string,"icon":string,
            "minPlayers":int,"maxPlayers":int,"options":[OptionSpec]}
OptionSpec = {"key":string,"label":string,"type":"select"|"number"|"boolean",
              "default":any,"choices"?:[{"value":any,"label":string}],"min"?:number,"max"?:number}
Game  = {"id":string,"name":string,"view":object}   // view = plugin.view(viewer)
```

> O `id` público do jogador é diferente do `pid` secreto; um jogador nunca vê o `pid` de outro.

Um mesmo aparelho pode abrir vários fluxos (ex.: o host também jogando em outra aba).

### `POST /api/action`
Corpo `{"as":"host"|"player","pid"?:string,"key"?:string,"scope":"lobby"|"game","type":string,"payload"?:object}`
`200 {"ok":true,"result"?:any}` · `400/403/404/409 {"ok":false,"error":string}` (mensagem em pt-BR, exibível).

Ações de `lobby`:

| type | Quem | payload |
|------|------|---------|
| `startGame` | host | `{"gameId":string,"options"?:object}` — `409` se já houver jogo ativo |
| `endGame` | host | — |
| `kick` | host | `{"playerId":string}` |
| `leave` | jogador | — |

Ações de `game` são repassadas ao plugin ativo (`404` se não houver jogo).

## Garantias

- Todo `state` é um retrato completo: o cliente nunca precisa de diffs nem de histórico.
- Mudanças são agrupadas: várias mutações no mesmo ciclo geram um único `state` por cliente.
- Jogador desconectado continua na sala (`connected:false`) por um tempo limitado: é removido
  automaticamente após **60 s** desconectado no lobby ou **5 min** durante um jogo (tolera tela
  bloqueada). Ao voltar depois disso recebe `unknown` e entra de novo.
- "Sair" e "🏠 Central" no cliente do jogador enviam `leave` (remoção imediata).
- Clientes `unknown`, `kicked` e `closed` param de reconectar.
