# Data Model: navegação em etapas

Nada vai para o host nem para a rede além do que já existe: são dados locais do aparelho e estado
da tela. Nenhum identificador de rede ou de armazenamento muda (constituição › Identidade).

## PerfilLocal

| Campo | Tipo | Regras |
| --- | --- | --- |
| `name` | string | Chave `juntaai.name` (inalterada). Salvo **ao confirmar** (Concluir/Enter ou perder o foco), não a cada tecla. Espaços nas pontas removidos; só espaços = vazio; até 20 caracteres (contando caracteres, não bytes). Confirmar vazio mantém o nome anterior. |

**Estados do cabeçalho**: `sem-nome` (campo aberto, ações inativas com a dica "Digite seu nome para
continuar") → `com-nome` ("Olá, <nome>" + lápis) ⇄ `editando` (campo aberto com o nome atual).

## Etapa (visão da central)

| Campo | Tipo | Regras |
| --- | --- | --- |
| `view` | `'inicio' \| 'criar' \| 'entrar'` | Vem de `history.state.juntaaiView`; ausente ou desconhecido = `inicio`. Sem nome salvo, sempre `inicio`. |
| anterior | — | `criar` e `entrar` → `inicio`; `inicio` → minimizar (app) / nada (navegador). Nunca se empilha `criar → entrar` direto: no máximo uma entrada acima do Início. |

**Transições**: `inicio` → (`pushState`) `criar` | `entrar`; `criar`/`entrar` → (`history.back`)
`inicio`; `criar` → (confirmar, `location.replace`) painel do host; `entrar` → (`location.href`)
tela do jogador. Ao entrar em `entrar`, a busca recomeça do zero; ao sair, para.

## RascunhoDeSala (só na etapa `criar`)

| Campo | Tipo | Regras |
| --- | --- | --- |
| `room` | string | Só no app. Começa com `suggestedRoomName(name, knownNames)` = "Sala de <nome>" sem repetir nomes vistos na rede, até 40 caracteres (`MAX_ROOM_NAME` do hub). Editável. |
| `roomTouched` | bool | `true` depois que o usuário edita; enquanto `false`, a sugestão é recalculada quando chegam nomes da rede. |
| `game` | id \| null | `initialGame(games)`: com 1 jogo, ele; com mais, `null` (nenhum pré-selecionado). Só um por vez. |

Validação ao confirmar: `game` obrigatório (botão inativo sem jogo). `room` vazio usa a sugestão;
senão `finalRoomName` = nome limpo passado por `uniqueRoomName`. Guardado em
`history.replaceState` a cada mudança (sobrevive a girar, recarregar e bfcache).

## SalaPorPerto (já existe; muda só o ciclo de vida)

| Campo | Tipo | Regras |
| --- | --- | --- |
| `name`, `host`, `port` | — | Anúncio do NSD. |
| `info` | `/api/room` \| null | Sondagem com 3 s; atualizada a cada 8 s. |
| `status`, `seq`, `fails` | — | 3 falhas seguidas removem a sala; `seq` descarta respostas velhas. |

Vive só enquanto a etapa `entrar` está aberta e visível. A busca curta de Criar (`probe: false`)
guarda só nomes (`knownNames`); os nomes da última busca de Entrar ficam em `sessionStorage` na chave
`juntaai.seenRooms` (lista de strings).

## StatusDaBusca (texto derivado)

`searchStatusText({error, count})`: erro curto (até 2 linhas na tela, texto completo acessível) |
`"1 sala encontrada"` | `"N salas encontradas"` | `"Procurando salas…"`; nunca "(s)", e o estado
vazio não repete "Procurando…" junto de "Nenhuma sala encontrada ainda.".
