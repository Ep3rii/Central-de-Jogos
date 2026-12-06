# Data Model: Damas

Tudo vive na memória do host enquanto a sala existe (sem persistência). Mesa, Assento, Partida,
placar e modos são os da base da 003 ([data-model](../003-jogos-classicos/data-model.md)); aqui só o
que as Damas acrescentam. Identificadores de jogador são os ids públicos da central.

## Casa e coordenadas

| Campo | Tipo | Regras |
| --- | --- | --- |
| índice | int 0–63 | `fileira * 8 + coluna`; `fileira 0` = fileira 1 (lado das brancas), `coluna 0` = "a". |
| escura | bool | `(fileira + coluna) % 2 === 0`. Peças e lances só em casas escuras (32). |
| coordenada | string | `"a1"`…`"h8"`, vista das brancas; só em textos acessíveis, mensagens e testes. |

Última fileira: fileira 7 (8) para as brancas, fileira 0 (1) para as pretas.

## Peça

| Caractere | Peça | Lado (assento) |
| --- | --- | --- |
| `b` | pedra branca | 0 (Brancas) |
| `B` | dama branca | 0 |
| `p` | pedra preta | 1 (Pretas) |
| `P` | dama preta | 1 |
| `.` | casa vazia | — |

## EstadoDamas (`match.state`, só o módulo de regras interpreta)

| Campo | Tipo | Regras |
| --- | --- | --- |
| `variant` | `'oficial' \| 'caseira'` | Da opção do jogo (`options.variant`); desconhecido → `oficial`. Fixo na partida. |
| `board` | string(64) | Posição inicial: `b` nas casas escuras das fileiras 1–3, `p` nas das fileiras 6–8, resto `.`. |
| `next` | 0 \| 1 | Assento da vez; começa sempre 0 (brancas). |
| `lastMove` | LanceAplicado \| null | Último lance aceito (destaque em todos os aparelhos). |
| `seen` | objeto `chave → int` | Ocorrências de cada posição (`board + next`) desde o último lance irreversível; a posição inicial conta 1. |
| `kingMoves` | int ≥ 0 | Meio-lances seguidos só de dama, sem captura; zera em movimento de pedra ou captura. |
| `endgame` | int ≥ 0 \| null | Meio-lances na configuração de final de damas (ver abaixo); `null` fora dela. |
| `plies` | int ≥ 0 | Meio-lances jogados (testes e demonstração). |

Serializável, sem `Map`/`Set`. `applyMove` devolve um estado novo e nunca muda o recebido.

**Configuração de final de damas**: nenhuma pedra no tabuleiro, um lado com exatamente 1 dama e o
outro com 1 ou 2 damas. Ao entrar nela (ou a cada captura dentro dela), `endgame = 0`; cada meio-lance
depois soma 1.

## Lance (`move`, enviado pelo jogador e pelo computador)

| Campo | Tipo | Regras |
| --- | --- | --- |
| `from` | int 0–63 | Casa escura com peça do lado da vez. |
| `path` | int[] (≥ 1) | Casas de pouso em ordem; movimento simples tem 1 casa; captura tem uma casa por peça capturada. |

Validação: o lance tem de ser igual (mesmo `from`, mesmo `path`) a um item de `legalMoves(state,
seat)`. Mensagens de erro: [contracts/damas-rules.md](./contracts/damas-rules.md#erros).

## LanceLegal (item de `legalMoves` e de `view.moves`)

| Campo | Tipo | Regras |
| --- | --- | --- |
| `from`, `path` | como no Lance | Sequência completa (captura termina só quando não há mais captura a partir do pouso). |
| `captured` | int[] | Casas das peças puladas, na ordem; vazio no movimento simples. |
| `promotes` | bool | A pedra termina o lance na última fileira. |

**Conjunto legal**: se existe alguma captura para o lado da vez, só capturas; na oficial, só as de
`captured.length` máximo; na caseira, todas as completas. Sem captura: movimentos simples (pedra uma
casa para a frente; dama voadora na oficial, uma casa na caseira, nas 4 diagonais).

## LanceAplicado (`state.lastMove`)

| Campo | Tipo | Regras |
| --- | --- | --- |
| `seat` | 0 \| 1 | Quem jogou. |
| `from`, `path`, `captured` | como no LanceLegal | `captured` já fora do tabuleiro em `board`. |
| `promoted` | bool | Virou dama neste lance. |

## Contadores de empate (na visão, `counters`)

| Campo | Tipo | Regras |
| --- | --- | --- |
| `kingMovesLeft` | int \| null | Lances de cada jogador que faltam para o empate por 20 lances de damas: `ceil((40 − kingMoves) / 2)`; `null` quando `kingMoves = 0`. |
| `endgameLeft` | int \| null | Lances de cada jogador que faltam no final de damas: `ceil((10 − endgame) / 2)`; `null` fora da configuração. |

## Resultado (`rules.outcome(state)`)

| Situação | `winner` | `reason` | `detail.cause` |
| --- | --- | --- | --- |
| Lado da vez sem peças | o outro assento | `win` | `'sem-pecas'` |
| Lado da vez sem lances | o outro assento | `win` | `'sem-lances'` |
| Posição pela 3ª vez | `null` | `draw` | `'repeticao'` |
| `kingMoves = 40` | `null` | `draw` | `'damas-20'` |
| `endgame = 10` | `null` | `draw` | `'final-damas'` |
| Proposta aceita (base) | `null` | `draw` | `'acordo'` |

Desistência (`resign`), abandono (`abandono`), reivindicação (`claimed`) e sem resultado (`aborted`)
vêm da base, sem `cause`. O placar da sessão só usa `winner`/`reason` (inalterado).

## Proposta de empate (na Partida da base, só com `rules.drawOffer: true`)

| Campo | Tipo | Regras |
| --- | --- | --- |
| `match.drawOffer` | `{seat}` \| null | Pedido pendente de `seat`; só em mesa `pvp` em andamento. |
| `match.drawBlocked` | int[] | Assentos que tiveram um pedido recusado e ainda não fizeram outro lance. |

**Transições**: `null` → `{seat}` (`offerDraw` na vez de `seat`, sem bloqueio) → aceito (partida
termina `draw/acordo`) | recusado por `answerDraw {accept: false}` ou por um lance do adversário
(`null`, `seat` entra em `drawBlocked`). `seat` sai de `drawBlocked` quando faz um lance. Fim da
partida limpa os dois campos; revanche começa sem nada pendente. Contrato:
[contracts/draw-offer.md](./contracts/draw-offer.md).

## Opções do jogo

| Chave | Tipo | Valores | Padrão |
| --- | --- | --- | --- |
| `variant` | select | `oficial`, `caseira` | `oficial` |

Valem para todas as mesas até o host encerrar o jogo.

## Visão do tabuleiro (`table.board = rules.viewFor(state, seat | null)`)

| Campo | Tipo | Regras |
| --- | --- | --- |
| `variant` | string | Mostrada como "Regra oficial"/"Regra caseira". |
| `board` | string(64) | Cópia da posição. |
| `next` | 0 \| 1 | Lado da vez. |
| `lastMove` | LanceAplicado \| null | Para destacar e animar. |
| `mustCapture` | bool | Há captura obrigatória para o lado da vez. |
| `moves` | LanceLegal[] | Só para `seat === next`; vazio na visão pública e para o outro assento. |
| `counters` | Contadores | Iguais para todos. |

Sem informação oculta; a visão pública só omite `moves`.

## Seleção no cliente (não vai para a rede)

| Estado | Entra quando | Sai quando |
| --- | --- | --- |
| `idle` | sem peça escolhida | toca peça com lances → `picking` |
| `picking` `{from, path[]}` | escolheu a peça (e pousos já tocados) | toca próximo pouso válido (fica, ou vai a `preview`/envio se completo e único); toca outra peça jogável (recomeça); Cancelar → `idle` |
| `preview` `{from, path}` | lance completo e único com casa < 44 px | Confirmar → envio; Cancelar → `idle` |
| `sending` | lance enviado | visão nova (confirma) ou erro (volta a `idle`, aviso já mostrado) |

Qualquer visão nova que mude a mesa, o tabuleiro ou a vez descarta `picking`/`preview`.

## Relações

- Uma Mesa da base tem uma Partida; a Partida das Damas tem um EstadoDamas.
- O assento 0 é sempre Brancas; a base sorteia quem senta em cada assento na primeira partida e troca
  na revanche (quem começa inverte).
- O computador (`ai.choose`) lê o EstadoDamas (todo público: tabuleiro, vez, variante e contadores,
  que registram só o que todos na mesa viram) e devolve um Lance de `legalMoves`.
