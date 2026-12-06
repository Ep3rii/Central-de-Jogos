# Data Model: Sudoku

Todos os dados de jogo vivem na memória do host enquanto a sala existir (sem persistência). O único
dado fora do host são as opções locais do jogador. Identificadores de jogador são os ids públicos
da central (nunca o `pid` secreto). Estruturas da base de quebra-cabeças que não mudam estão no
[data-model da 015](../015-resta-um/data-model.md); aqui ficam as do Sudoku e os campos opcionais
que ele acrescenta.

## Desafio (host)

| Campo | Tipo | Regras |
| --- | --- | --- |
| `id` | string | Hex de 8 caracteres sorteado com `ctx.random`; único na sessão. |
| `level` | `'facil' \| 'medio' \| 'dificil'` | Igual ao `grade().level` do resolvedor (1, 2, 3). |
| `givens` | string(81) | `'0'` = vazia, `'1'`–`'9'` = número dado. Público. |
| `solution` | string(81) | Só dígitos `'1'`–`'9'`; coincide com `givens` onde há número dado. **Secreto**: nunca entra em visão nem evento antes do fim (FR-005). |
| `source` | `'gerado' \| 'banco'` | Origem (diagnóstico do SC-002; Decisão 6). |
| `prepMs` | int | Tempo do pedido até o desafio pronto, medido com `ctx.now`. |

**Validação no aceite**: `countSolutions(givens) === 1`, a solução encontrada é igual a `solution`,
`grade(givens)` devolve `solved: true` e o nível pedido; no fácil, pelo menos 36 números dados.

**Parte pública** (`publicChallenge`): `{ id, level, givens }`.

## Pedido de preparo (host, fila da base)

| Campo | Tipo | Regras |
| --- | --- | --- |
| `level` | nível | Nível pedido. |
| `for` | `'race' \| id de jogador \| 'reserve'` | Corrida, um jogador no livre ou reserva de fundo. |
| `requestedAt` | ms | `ctx.now()` no pedido; o prazo de 2,5 s conta daqui (inclusive na fila). |
| `state` | `'queued' \| 'running' \| 'done' \| 'failed'` | `failed` só por erro inesperado ou 10 s sem resposta. |

**Transições**: `queued` → `running` (um de cada vez, FIFO; reservas só com a fila vazia) → `done`
(gerado, ou banco ao vencer o prazo) | `failed` (host vê "Tentar de novo"; `retryPrepare` cria um
pedido novo).

**Reserva**: no máximo um desafio pronto por nível, gerado em segundo plano; usado (e reposto) no
próximo pedido daquele nível. Descartada no `endGame`.

## Grade do jogador (host)

| Campo | Tipo | Regras |
| --- | --- | --- |
| `challengeId` | string | Desafio desta grade. |
| `values` | int[81] | 0 = vazia; 1–9 = número do jogador. Sempre 0 nas casas com número dado. |
| `notes` | int[81] | Máscara: bit `d` (1–9) ligado = anotação `d`. Pode existir em casa com número (fica escondida, US3 cenário 4). Sempre 0 nas casas com número dado. |
| `history` | Alteração[] | Pilha para desfazer; sem limite dentro do desafio (FR-008). |
| `startedAt` | ms | Corrida: `startedAt` da corrida (inclusive para quem entrou no meio). Livre: quando a grade foi entregue. |
| `pausedMs`, `pausedAt` | ms, ms \| null | Só no livre. |
| `finishedAt` | ms \| null | Conclusão conferida pelo host. |
| `status` | `'solving' \| 'paused' \| 'solved' \| 'unfinished' \| 'abandoned'` | Ver transições. |
| `fullConflicts` | bool | Grade completa com repetições (aviso persistente até mudar a grade). |

### Alteração (item do histórico)

| Campo | Tipo | Regras |
| --- | --- | --- |
| `op` | `'place' \| 'note' \| 'erase'` | Jogada que gerou a alteração. |
| `cell` | 0–80 | Casa jogada. |
| `prevValue` | 0–9 | Valor anterior da casa. |
| `prevNotes` | `{[cell]: máscara}` | Máscaras anteriores de todas as casas que mudaram (a própria e as limpas automaticamente). |

**Regras das jogadas** (detalhe em [contracts/sudoku-rules.md](./contracts/sudoku-rules.md)):

- casa com número dado: recusa qualquer jogada ("Este número faz parte do desafio.");
- `place d` em casa com `d` → vazia; com outro valor ou vazia → `d`; com `autoClear`, retira `d` das
  anotações dos 20 vizinhos;
- `note d` só em casa com `values = 0` (liga/desliga o bit);
- `erase`: se há número, zera o número (as anotações escondidas voltam a aparecer); se não há, zera
  as anotações;
- jogada que não muda nada (ex.: `erase` em casa vazia sem anotações) é aceita sem entrar no
  histórico;
- `undo` com histórico vazio: recusado ("Nada para desfazer.").

**Transições**:

- `solving` → `paused` (`pause`, só livre) → `solving` (`resume`);
- `solving` → `solved` quando `status` = `'full'` e `verify` confirma; `finishedAt = agora`;
- `solving` → `unfinished` no fim da corrida sem concluir (inclusive desconectado);
- `solving`/`paused` → `abandoned` no livre ao pedir "Novo desafio" no meio (com confirmação no
  cliente);
- `solved`, `unfinished` e `abandoned` são finais: jogadas recusadas ("O desafio já terminou."); a
  visão passa a levar a solução revelada daquela grade.

**Tempo exibido**: corrida → `(finishedAt ?? agora) − startedAt`; livre → o mesmo menos `pausedMs` e
menos a pausa em curso.

## Corrida (host)

| Campo | Tipo | Regras |
| --- | --- | --- |
| `phase` | `'preparing' \| 'countdown' \| 'racing' \| 'finished'` | Ver transições. |
| `level` | nível | Escolhido pelo host (padrão `facil`). |
| `limitMin` | 0 \| 10 \| 15 \| 20 \| 30 | 0 = sem limite (padrão). Nas opções de início chega como texto (`'0'`, `'10'`…; `meta.options` › `limit`) e é convertido com `Number`; fora de `rules.limits` → "Tempo-limite inválido.". |
| `challengeId` | string \| null | Um desafio para todos. |
| `countdownEndsAt` | ms \| null | `agora + 3000` quando o desafio fica pronto. |
| `startedAt` | ms \| null | `= countdownEndsAt`. |
| `endsAt` | ms \| null | `startedAt + limitMin` (se houver limite). |
| `participants` | id[] | Conectados no início + quem entra ou se conecta durante `preparing`/`countdown`/`racing` (`lateJoin: 'join'`). |
| `ranking` | Linha[] | Calculado a cada mudança por `rankRace` com chaves `live`; no fim, com chaves `final`. |
| `endedBy` | `'all' \| 'time' \| 'host'` \| null | Motivo do fim. |

**Transições**:

- início do jogo em modo corrida, `startRace {level?, limit?}` ou "Nova corrida" → `preparing`
  (recusado com corrida em `preparing`/`countdown`/`racing`: "Já há uma corrida em andamento.");
- `preparing` → `countdown` quando o desafio fica pronto (gerado, reserva ou banco); `preparing` com
  pedido `failed` fica parado até `retryPrepare`;
- `countdown` → `racing` em `countdownEndsAt` (a visão passa a levar `givens`; evento `raceStarted`);
- `preparing`/`countdown` → corrida cancelada (`race: null`, sem classificação nem placar) com
  `endRace` do host, como a 015 faz na contagem;
- `racing` → `finished` quando todos os participantes ainda na sala concluíram (`all`), quando
  `endsAt` chega (`time`) ou com `endRace` do host (`host`); grava o placar; se o último
  participante sem concluir sai da sala, também `all` (como na 015); se **todos** os participantes
  saem, a corrida é cancelada sem placar;
- `finished` → `preparing` com `startRace` (pode trocar nível e limite) ou → modo livre com
  `setMode`;
- `endGame` em qualquer fase: sem classificação nem placar (FR-029).

### Linha do ranking

| Campo | Tipo | Regras |
| --- | --- | --- |
| `id`, `name` | string | Jogador. |
| `place` | int \| null | Posição (ao vivo: provisória; empates dividem). |
| `filled`, `toFill` | int | Progresso exibido (casas preenchidas sobre 81 − dados). |
| `timeMs` | int \| null | Concluiu: tempo final; senão `null` (o cliente mostra o tempo corrente da corrida). |
| `status` | `'solving' \| 'solved' \| 'unfinished'` | "não concluiu" no fim. |
| `connected` | bool | "sem conexão" no ranking. |
| `correct`, `wrong` | int \| ausente | **Só na classificação final** (Decisão 8). |

## Modo livre (host)

| Campo | Tipo | Regras |
| --- | --- | --- |
| `defaultLevel` | nível | Escolhido pelo host; vem marcado no "Novo desafio". |
| `boards` | Map id → Grade | Uma grade por jogador, cada uma com o próprio desafio. |
| `solvedCount` | Map id → int | Desafios resolvidos no livre (painel do host, FR-024); vive na instância do jogo. |
| `levelOf` | Map id → nível | Nível do desafio atual de cada jogador. |

**Transições por jogador**: entra no livre → pedido de preparo no `defaultLevel` → grade `solving`
(sem contagem) → `solved` (pode pedir outro) ou `abandoned` ("Novo desafio" no meio) → novo pedido no
nível escolhido.

**Troca de modo** (`setMode`, regra da 015, com confirmação no cliente quando há grades em
andamento): para o livre, recusada em `countdown`/`racing` ("Encerre a corrida antes de trocar de
modo."); em `preparing` ou `finished`, cancela o preparo e passa ao livre; para a corrida, descarta
as grades do livre sem gravar placar e abre `preparing`. Na visão do host, `defaultLevel` sai como
`freeLevel` e as linhas do livre mantêm a forma de lista da 015 (contracts/sudoku-protocol.md ›
Visão).

## Placar de corridas (`ctx.session.races`)

| Campo | Tipo | Regras |
| --- | --- | --- |
| `rows` | `{[id]: {id, name, played, wins, podiums, solved}}` | `played` +1 por classificação; `wins` +1 para quem divide o 1º; `podiums` +1 do 1º ao 3º; `solved` +1 para quem concluiu. |
| `order` | id[] | Ordem de chegada ao placar (como na 015). A visão ordena por `rules.scoreKey(row)` = `[−wins, −podiums, −solved]`, depois `order`. |

Gravado só no fim de corrida com classificação; o livre e o `endGame` não gravam. Preservado entre
`endGame` e `startGame`; some quando a sala fecha (003 › Assumptions).

## Opções do jogador (`localStorage`, chave `juntaai.sudoku`)

| Campo | Tipo | Padrão | Regras |
| --- | --- | --- | --- |
| `conflicts` | bool | `true` | Destaque de conflitos (só no cliente). |
| `autoClear` | bool | `true` | Enviado em cada `place`. |

Valor ausente, inválido ou armazenamento indisponível → padrões, sem erro. Nunca vai para a rede
como objeto.

## Banco de base (`sudoku-banco.js`)

| Campo | Tipo | Regras |
| --- | --- | --- |
| `seed` | string | Semente usada pelo script (registrada no cabeçalho). |
| `facil`, `medio`, `dificil` | `[givens, solution][]` | 24 pares por nível; cada um único e no nível (teste). |

Transformações aplicadas a cada uso: permutação dos números, linhas dentro de faixas, colunas dentro
de pilhas, faixas, pilhas e transposição (preservam unicidade e nível).
