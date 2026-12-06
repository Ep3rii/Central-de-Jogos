# Contrato: navegação da central (Início → Criar sala / Entrar na sala)

Página única `public/index.html` (`/central` no host Node, `http://localhost/` no app) com três
visões. Referências: [data-model](../data-model.md), [research](../research.md) (Decisões 1–6).

## URL e histórico

| Situação | Histórico | URL |
| --- | --- | --- |
| Abrir o app / `/central` | entrada atual com `state = null` → Início | inalterada |
| `?aviso=closed\|kicked\|left` | `replaceState(null, '', pathname)` → Início + aviso | sem `?aviso` |
| Início → Criar / Entrar | `pushState({juntaaiView: 'criar'\|'entrar', draft?}, '', pathname)` | inalterada |
| Mudança no rascunho de Criar | `replaceState({juntaaiView: 'criar', draft})` | inalterada |
| Criar → confirmar | `location.replace(createTarget(...))` (substitui a entrada Criar) | painel do host |
| Entrar → sala (lista, QR ou endereço) | `location.href = playerUrl(base, {name, app})` | tela do jogador |
| `popstate` | mostra `viewFromState(event.state)` | — |
| Carga com `history.state.juntaaiView` (recarga, bfcache, volta do jogador no navegador) | restaura a visão (sem nome salvo → Início com `replaceState(null)`) | — |

`createTarget({native, gameId, roomName})`: app → `/host.html?game=<id>&room=<nome>`; navegador →
`/host?game=<id>` (sem nome da sala). Valores codificados com `URLSearchParams`.

## "Voltar"

`backAction({view, scannerOpen, modalOpen})`, em ordem de prioridade:

| Condição | Ação |
| --- | --- |
| leitor de QR aberto | `closeScanner` |
| janela ou seletor aberto | `closeModal` (Escape) |
| `view !== 'inicio'` | `history.back` (trava até o próximo `popstate`) |
| `view === 'inicio'` | `minimize` (app: `minimizeApp()`, senão `exitApp()`; navegador: nada) |

Seta da tela (Criar/Entrar): `history.state?.juntaaiView` ? `history.back()` :
`replaceState(null)` + mostrar Início. Nunca decidir por `canGoBack`.

## Busca de salas

| Evento | Efeito |
| --- | --- |
| entrar em `entrar` (app) | `discovery.restart()` (lista do zero) |
| sair de `entrar`, `visibilitychange` oculto, `pagehide` | `discovery.stop()` |
| `visibilitychange` visível, `localnetworkgranted` | `restart()` **só** se a visão é `entrar` |
| entrar em `criar` (app) | busca curta (~3 s) só de nomes, parada ao sair; nomes da última busca de Entrar vindos de `sessionStorage` |
| `pageshow` com `persisted` | recarrega (ouvintes removidos no `pagehide`); a visão volta pelo `history.state` |

## Navegador (sem plugin)

Entrar mostra o aviso de que a busca automática é do app, QR (se houver câmera) e endereço; servida
por um host Node, também o botão "Entrar nesta sala" (`playerUrl('/', {name})`). Criar não mostra o
campo "Nome da sala".

## Elementos estáveis (para testes e E2E)

`#my-name`, `#edit-name`, `#create-room` (Início → Criar), `#join-room` (Início → Entrar),
`#room-name`, `#confirm-create`, `#salas`, `#scan-qr`, `#room-address`, `.search-status`,
`.screen-back` (seta voltar), `data-view="inicio|criar|entrar"` na visão ativa.
