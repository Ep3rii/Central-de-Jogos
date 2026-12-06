# Data Model: Resta Um

Todos os dados vivem na memória do host enquanto a sala existe (sem persistência). Identificadores
de jogador são os ids públicos da central (nunca o `pid` secreto). Tempos em milissegundos do
relógio do host (`ctx.now()`).

## SessãoDeQuebraCabeça (uma por jogo de quebra-cabeça ativo na sala)

| Campo | Tipo | Regras |
| --- | --- | --- |
| `gameId` | string | `resta-um`. |
| `mode` | `'race' \| 'free'` | Padrão `race` (opção `mode` no início). |
| `limitMin` | `3 \| 5 \| 10 \| 0` | Tempo-limite da corrida em minutos; `0` = sem limite. Padrão 5. Vem da opção `limit`, que chega como texto (`'3'`, `'5'`, `'10'`, `'0'`, valores do `<select>` do host) e é convertida com `Number`. |
| `boards` | Map id → Tabuleiro | Um por jogador com tabuleiro aberto. No modo corrida, só participantes. No modo livre, todo jogador da sala (conectado ou não) ao entrar no modo; quem entra depois, em `onPlayerJoin`; e, como rede de segurança, qualquer jogador do livre sem tabuleiro ganha um na primeira visão ou ação. |
| `race` | Corrida \| null | Corrida atual ou a última terminada (para a classificação final). `null` no modo livre. |
| `free` | Map id → ProgressoLivre | Só no modo livre. |
| `departed` | string[] | Avisos "X saiu da sala" da corrida atual (nomes), para a tela do host. |

**Transições de modo** (FR-010):

- `race` → `free`: permitido fora de `countdown`/`racing` (com a corrida terminada). Recusado durante
  a corrida: "Encerre a corrida antes de trocar de modo." Ao entrar no livre, todo jogador da sala
  recebe um tabuleiro inicial na hora.
- `free` → `race`: permitido a qualquer momento; tabuleiros abertos do livre são descartados (o
  cliente do host confirma antes quando há algum em andamento) e a corrida começa com a contagem.
- Trocar de modo não altera o placar.

## Tabuleiro (um por jogador; guardado no host)

| Campo | Tipo | Regras |
| --- | --- | --- |
| `playerId` | id | Dono do tabuleiro. |
| `state` | EstadoResta | Estado das regras (abaixo). |
| `status` | `'playing' \| 'stuck' \| 'done'` | `done` = encerrado (pelo jogador, automático no perfeito, ou pelo fim da corrida). |
| `openedAt` | ms | Início do tabuleiro: `race.startedAt` na corrida; instante de abertura no livre. |
| `lastChangeAt` | ms | Última jogada ou desfazer aceito (desempate de "não concluiu"). |
| `result` | Resultado \| null | Preenchido ao encerrar; depois disso nada muda. |

**Transições**:

```text
playing ──pulo/desfazer──▶ playing
playing ──pulo sem saída──▶ stuck ──desfazer──▶ playing
stuck ──encerrar (confirmado)──▶ done (concluído)
playing ──encerrar (confirmado)──▶ done (livre: concluído; corrida: desistiu = não concluiu)
playing ──pulo que deixa 1 peça no centro──▶ done (perfeito, automático)
stuck ──fim da corrida (tempo ou host)──▶ done (concluído: a posição já é final)
playing ──fim da corrida (tempo ou host)──▶ done (não concluiu)
```

- Pulo, desfazer e encerrar são recusados em `done` ("Este tabuleiro já foi encerrado.") e durante
  a contagem ("Espere a contagem terminar.").
- Seleção da peça **não** faz parte do estado: é só do cliente.

## EstadoResta (módulo de regras, `public/core/games/resta-um.js`)

| Campo | Tipo | Regras |
| --- | --- | --- |
| `cells` | (0 \| 1 \| null)[49] | Grade 7×7, `i = linha × 7 + coluna`. `null` fora da cruz (linhas e colunas 0–1 e 5–6 ao mesmo tempo); 33 casas válidas. Início: 32 peças (`1`) e o centro (`24`) vazio (`0`). |
| `moves` | `{from, over, to}`[] | Jogadas feitas, em ordem (desfazer remove a última). |

**Validação de um pulo `{from, to}`** (FR-002), nesta ordem, cada falha com mensagem própria
([contracts/puzzle-rules.md](./contracts/puzzle-rules.md)):

1. `from` e `to` inteiros em 0–48 e dentro da cruz;
2. `from` tem peça;
3. mesma linha ou mesma coluna, a 2 casas de distância (diagonal e outras distâncias recusadas);
4. a casa do meio (`over`) tem peça;
5. `to` está vazia.

Aceito: `from` → 0, `over` → 0, `to` → 1, `moves.push`. Nunca muda o estado recebido.

**Derivados**: `pegs` = número de `1`; `legalMoves` = todos os pulos válidos; `status` = `perfect`
(pegs = 1 e `cells[24] = 1`), `stuck` (sem pulo válido) ou `playing`.

## Resultado (de um tabuleiro)

| Campo | Tipo | Regras |
| --- | --- | --- |
| `pegs` | int 1–32 | Peças restantes ao encerrar. |
| `perfect` | bool | Uma peça, no centro. |
| `timeMs` | int ≥ 0 | `finishedAt − openedAt`; para "não concluiu", até o fim da corrida. |
| `moves` | int ≥ 0 | Número de pulos no tabuleiro final (FR-008). |
| `completed` | bool | `true` se o tabuleiro terminou sem pulo possível (`stuck`, encerrado pelo jogador ou pelo fim da corrida) ou perfeito; `false` = "não concluiu" (na corrida: desistiu com pulo possível ou a corrida acabou com pulo possível). No livre, encerrar com pulo possível também dá `true` (não há classificação). Decidido pela base com `rules.status(state)` no instante do encerramento. |
| `lastChangeMs` | int ≥ 0 | `lastChangeAt − openedAt` (desempate de "não concluiu"). |
| `rating` | string | Frase de avaliação própria (ex.: 1 peça fora do centro: "1 peça: quase perfeito!"). |

## Corrida

| Campo | Tipo | Regras |
| --- | --- | --- |
| `id` | int ≥ 1 | Número da corrida na sessão. |
| `phase` | `'countdown' \| 'racing' \| 'finished'` | Ver transições. |
| `participants` | id[] | Conectados no início (inclui o host com "Jogar também"). Quem sai é retirado. |
| `names` | Map id → nome | Nome no início (para avisos e classificação). |
| `countdownEndsAt` | ms | Início + 3000. |
| `startedAt` | ms | = `countdownEndsAt`. |
| `endsAt` | ms \| null | `startedAt + limitMin × 60000`; `null` sem limite. |
| `endedBy` | `'all' \| 'time' \| 'host' \| null` | Motivo do fim. |
| `ranking` | Posição[] | Calculada por `rankRace` (ao vivo e final). |
| `counted` | bool | Se já foi registrada no placar (uma vez só). |

**Transições**:

```text
(início do jogo em modo race | startRace) ─▶ countdown ──3 s──▶ racing
racing ──todos os participantes com tabuleiro done──▶ finished (endedBy 'all')
racing ──endsAt atingido──▶ finished (endedBy 'time')
countdown ──endRace (host)──▶ cancelada (sem resultado, sem placar; volta ao estado sem corrida, `race: null`)
racing ──endRace (host)──▶ finished (endedBy 'host')
racing ──último participante ainda jogando sai──▶ finished (endedBy 'all')
countdown|racing ──endGame (host encerra o jogo)──▶ descartada (sem resultado, sem placar)
finished ──startRace──▶ nova Corrida (countdown)
```

- Ao virar `finished`, todo tabuleiro de participante ainda não `done` é encerrado com o estado
  atual: `stuck` → concluído; `playing` → "não concluiu"; o placar é gravado uma vez (`counted`).
- Prazos (`countdownEndsAt`, `endsAt`) são conferidos com `ctx.now()` no início de **toda** ação e
  de toda montagem de visão (passou do prazo → a transição acontece ali); os `ctx.setTimeout` só
  garantem que a transição aconteça sem ação de ninguém. Assim o resultado não depende da precisão
  dos timers e os testes com relógio simulado não precisam esperar tempo real.
- `timeMs` nunca é negativo: na corrida, o tempo só conta a partir de `startedAt`.
- `startRace` é recusado em `countdown`/`racing` ("Já há uma corrida em andamento.") e sem
  participantes conectados ("Nenhum jogador conectado para a corrida.").

## Posição (linha da classificação)

| Campo | Tipo | Regras |
| --- | --- | --- |
| `id`, `name` | — | Jogador. |
| `place` | int ≥ 1 | Empate exato (mesma faixa e mesma chave) divide a posição (1, 1, 3). |
| `tier` | `1 \| 2 \| 3` | 1 = perfeito; 2 = concluído; 3 = não concluiu (ou ainda jogando, ao vivo). |
| `pegs`, `timeMs` | int | Do resultado ou, ao vivo, do tabuleiro atual e do tempo corrido. |
| `state` | `'playing' \| 'done' \| 'perfect' \| 'offline' \| 'dnf'` | Situação exibida (jogando, concluiu, perfeito, sem conexão, não concluiu). |

**Ordem (FR-013)**: faixa 1 por `timeMs`; faixa 2 por `pegs` e depois `timeMs`; faixa 3 por `pegs`
e depois `lastChangeMs`. Chave do módulo de regras: `rankKey(result)` → lista de números comparada
em ordem.

## ProgressoLivre (por jogador, só no modo livre)

| Campo | Tipo | Regras |
| --- | --- | --- |
| `finished` | int ≥ 0 | Tabuleiros encerrados neste modo livre. |
| `perfect` | int ≥ 0 | Vitórias perfeitas neste modo livre ("perfeito ×N"). |

O tabuleiro atual fica em `boards`. "Novo desafio" troca o tabuleiro por um inicial na hora (o
anterior, se não estava `done`, é descartado sem contar). Nada disso vai para o placar.

## PlacarDeCorridas (`ctx.session.races`, preservado entre `endGame`/`startGame`)

| Campo | Tipo | Regras |
| --- | --- | --- |
| `rows` | Map id → Linha | `{ id, name, played, wins, best, bestPerfect, perfect }`. |
| `order` | id[] | Ordem de chegada ao placar. |

- `played` +1 para cada participante presente no fim de uma corrida com resultado.
- `wins` +1 para cada jogador com `place = 1` (empates no 1º lugar contam para todos).
- `best` = menor `pegs` já obtido numa corrida (`bestPerfect` = se esse melhor foi perfeito; com o
  mesmo `pegs`, um resultado perfeito substitui um não perfeito).
- `perfect` +1 por vitória perfeita numa corrida.
- Não grava: corrida descartada por `endGame`, jogador que saiu durante a corrida, modo livre.
- Visão: ordenada por `wins` (desc), `perfect` (desc), `best` (asc), depois ordem de chegada;
  jogadores na sala sem corridas aparecem com zeros.
