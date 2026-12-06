# Data Model: base de partidas (etapa 1)

Todos os dados vivem na memória do host enquanto a sala existe (sem persistência). Identificadores
de jogador são os ids públicos da central (nunca o `pid` secreto).

## SessãoDeTurnos (uma por jogo de turnos ativo na sala)

| Campo | Tipo | Regras |
| --- | --- | --- |
| `gameId` | string | Ex.: `velha`. |
| `mode` | `'tables' \| 'host' \| 'queue'` | Mesas simultâneas, escolha do host, quem ganha fica. |
| `phase` | `'lobby' \| 'playing' \| 'between'` | Ver transições. |
| `round` | int ≥ 1 | Rodada atual (modos `tables` e `host`). |
| `tables` | Mesa[] | Mesas da rodada atual, mesas contra o computador e a demonstração. A `demo` não participa das rodadas. |
| `queue` | id[] | Fila do "quem ganha fica"; ordem de entrada; o computador nunca entra. |
| `benched` | id[] | Quem ficou de fora **ou jogou contra o computador** na rodada (prioridade no próximo sorteio, FR-010a). |
| `watching` | Map id → mesaId \| null | Mesa que cada espectador acompanha (padrão: a primeira mesa pvp em andamento). Quando ela termina, o espectador vê o resultado e `watching` volta a `null` (lista de mesas) até ele escolher outra (FR-002b). Nunca aponta para a `demo`. |

**Transições**:

- `lobby` (escolhendo modo) → `playing` (rodada em andamento) → `between` (rodada terminada; host
  inicia a próxima ou troca o modo) → `playing` …
- **Mesas simultâneas**: a rodada termina quando todas as mesas **pvp** terminam ou o host a encerra.
  Mesas `cpu` e a `demo` não seguram a rodada; ao iniciar a próxima rodada, mesas `cpu` em andamento
  são encerradas como `aborted` (não contam no placar). A revanche continua possível até o host
  iniciar a próxima rodada (fase `between`); uma revanche aceita reabre a mesa e a rodada volta a
  `playing`.
- **Modo `queue`**: não há rodadas; o host troca de modo a qualquer momento — a partida em andamento
  termina como `aborted` (com confirmação) antes da troca.
- O modo só muda em `lobby`/`between` (e a qualquer momento no `queue`, como acima).
- Iniciar uma rodada que exige 2 humanos com menos de 2 na sala é recusado com aviso ao host ("São
  necessários 2 jogadores; quem está sozinho pode jogar contra o computador").

## Mesa

| Campo | Tipo | Regras |
| --- | --- | --- |
| `id` | string | Único na sessão. |
| `kind` | `'pvp' \| 'cpu' \| 'demo'` | Humano × humano, humano × computador, computador × computador (só aparece na visão do host). |
| `seats` | Assento[] | Tamanho fixo pelo jogo (2 no Jogo da Velha). |
| `match` | Partida | Partida atual da mesa. |
| `rematch` | id[] | Quem aceitou a revanche (modos `tables`/`host`; em mesa `cpu` basta o humano). |

## Assento

| Campo | Tipo | Regras |
| --- | --- | --- |
| `index` | int | O assento 0 **sempre** começa (tem a marca que começa, ex.: X). |
| `playerId` | id \| null | `null` quando é o computador. |
| `cpuLevel` | `'facil' \| 'medio' \| 'dificil'` \| null | Só quando é o computador. |
| `label` | string | Marca do jogo (ex.: `X`, `O`). |

Na primeira partida de cada mesa o host sorteia quem fica em cada assento (FR-007a). Na revanche os
jogadores **trocam de assento** (assim quem começa inverte) e os mapas por assento (`disconnect`,
`rematch`) são refeitos. No "quem ganha fica", cada novo confronto é a primeira partida daquela dupla:
os assentos são sorteados de novo.

## Partida

| Campo | Tipo | Regras |
| --- | --- | --- |
| `state` | objeto do jogo | Só o módulo de regras interpreta; serializável. |
| `turn` | índice de assento \| null | `null` quando terminada. |
| `history` | jogada[] | Para reconexão, revanche e regras de repetição futuras. |
| `outcome` | `null \| {winner: índice\|null, reason, detail}` | `winner: null` = empate. `reason`: `win`, `draw`, `resign`, `abandono`, `claimed`, `aborted`. |
| `startedAt`, `endedAt` | ms | Relógio injetável (`ctx.now`). |
| `disconnect` | Map assento → `{since, claimableAt}` | Prazo de 5 min (FR-009). |

**Transições**: `playing` → `finished`. Jogada fora da vez, ilegal ou em partida terminada é recusada
com mensagem em pt-BR (FR-003).

**Reconexão (FR-009)**: enquanto um jogador está sentado numa partida não terminada, a base responde
`holdsPlayer(id) = true` e a central **não** o remove da sala por inatividade. Ao vencer o prazo de
5 min: pvp → o adversário pode reivindicar (`claimed`); cpu → a partida termina como `aborted`
automaticamente; queue → o host pode usar `nextInQueue` (e o adversário pode reivindicar). Ao fim da
partida, a remoção normal da central volta a valer.

## Entrada e saída de jogadores

| Evento | Efeito |
| --- | --- |
| Saída (kick, "Sair", "Parar de jogar" do host, remoção) com mesa pvp em andamento | `outcome {winner: outro assento, reason: 'abandono'}`; conta como vitória/derrota no placar. |
| Saída com mesa cpu | `aborted`; não conta. |
| Saída no modo `queue` | Sai da fila; se estava jogando, o adversário vence por abandono e o próximo da fila entra. |
| Qualquer saída | Remove de `benched`, `watching` e `rematch`; nas mesas simultâneas, reavalia o fim da rodada. A tela informa o motivo ("X saiu da sala"). |
| Entrada em `tables` com rodada em andamento | Espectador com `benched = true` (pode `playCpu`). |
| Entrada em `host` | Espectador. |
| Entrada em `queue` | Fim da fila. |
| Entrada em `lobby`/`between` | Disponível para o próximo sorteio. |

## Placar (vive na sala)

O placar vive na sala, não na instância do jogo: novo membro opcional de `ctx`, `ctx.session` — um
objeto por `gameId` mantido pela central enquanto a sala existir e **preservado entre `endGame` e
`startGame`**.

| Resultado | Placar |
| --- | --- |
| `win`, `resign`, `abandono`, `claimed` | V para o vencedor, D para o outro. |
| `draw` | E para os dois. |
| `aborted` (endRound, host encerra, cpu sem resultado) | Não conta. |
| Mesas cpu | Contam só em `vsCpu`. |
| Demo | Não conta. |

## Regras do Jogo da Velha (estado)

| Campo | Tipo | Regras |
| --- | --- | --- |
| `cells` | array de 9 posições, cada uma `0`, `1` ou `null` | Índice do assento que marcou cada casa (linha a linha). |
| `next` | 0 \| 1 | De quem é a vez (começa sempre o assento 0, com X). |
| `winLine` | int[3] \| null | Linha vencedora, para destacar. |

Validação: casa entre 0 e 8, vazia, partida não terminada, assento da vez.
