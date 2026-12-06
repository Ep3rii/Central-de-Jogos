# Data Model: Quiz

Dados da rodada vivem na memória do host enquanto o jogo está ativo; o que precisa sobreviver a
"Encerrar jogo" e a uma nova partida do Quiz na mesma sala fica em `ctx.session` (um objeto por
`gameId`, preservado pela central enquanto a sala existir). Só as perguntas da festa ficam guardadas
no aparelho do host depois que a sala fecha. Identificadores de jogador são os ids públicos da
central (nunca o `pid` secreto). Decisões: [research.md](./research.md).

## Pergunta do banco (`public/core/quiz/bank.js`)

| Campo | Tipo | Regras |
| --- | --- | --- |
| `id` | string | `<categoria>-<nnn>` (ex.: `ciencias-017`); único e estável; nunca reaproveitado. |
| `category` | id de Categoria | Igual ao prefixo do `id`. |
| `level` | `'f' \| 'm' \| 'd'` | Fácil, médio, difícil. Guardado para cobertura; não filtra o sorteio nesta versão. |
| `text` | string | 1–140 caracteres, sem `<`, `>` nem quebra de linha. |
| `alts` | string[4] | Na fonte, **a primeira é a certa**; 1–60 caracteres cada; distintas pela normalização de `party.js`. |

Formato da linha e regras de conteúdo: [contracts/quiz-bank.md](./contracts/quiz-bank.md).

## Categoria

| Campo | Tipo | Regras |
| --- | --- | --- |
| `id` | `'gerais' \| 'brasil' \| 'ciencias' \| 'geografia' \| 'esportes' \| 'entretenimento'` | Fixo. |
| `label` | string | "Conhecimentos gerais", "Brasil", "Ciências", "Geografia", "Esportes", "Entretenimento". |

Cada categoria tem ≥ 50 perguntas e ≥ 10 de cada nível (FR-018, SC-006).

## Pergunta da festa (aparelho do host, `localStorage` `juntaai.quizParty`)

| Campo | Tipo | Regras |
| --- | --- | --- |
| `id` | string | `p-` + 8 hex, gerado no aparelho; mantido ao editar. |
| `text` | string | 1–140 caracteres depois de `trim`; sem caracteres de controle. |
| `alts` | string[2..4] | Não vazias depois de `trim`, até 60 caracteres, distintas por `normalizeAlt` (minúsculas, sem acentos, espaços das pontas removidos e internos colapsados). |
| `correct` | int | Índice em `alts` (exatamente uma certa). |

- Armazenamento: `{ v: 1, items: PerguntaDaFesta[] }`, até 50 itens, ordem = ordem do editor
  (reordenável). Valor ilegível ou de versão desconhecida → lista vazia, sem apagar o valor original
  até a próxima gravação (o editor avisa "Não foi possível ler as perguntas salvas").
- Validação (mensagens do FR-023 / US4 cenário 2), na ordem: "Escreva a pergunta." · "A pergunta pode
  ter até 140 caracteres." · "Preencha pelo menos 2 alternativas." · "Cada alternativa pode ter até 60
  caracteres." · "Há alternativas repetidas." · "Marque a alternativa certa." Alternativas vazias no
  meio da lista são descartadas antes de validar (o editor tem 4 campos, 2 obrigatórios).
- Nunca é enviada à rede fora de `stageParty` (ver [protocolo](./contracts/quiz-protocol.md)).

## Rodada de Quiz (instância do plugin)

| Campo | Tipo | Regras |
| --- | --- | --- |
| `phase` | `'setup' \| 'intro' \| 'open' \| 'paused' \| 'reveal' \| 'scores' \| 'podium'` | Ver transições. |
| `settings` | Opções | Fixadas em `startRound`. |
| `questions` | PerguntaEmJogo[] | 1–20, na ordem sorteada. |
| `index` | int | Pergunta atual (0-based); −1 em `setup`. |
| `hostPlayerId` | id \| null | Jogador que é o próprio host ("Jogar também"), informado por ação de host. |
| `staged` | Map id → PerguntaDaFesta | Perguntas da festa preparadas para a próxima rodada; nunca na visão; esvaziado em `startRound` e ao voltar a `setup`. |
| `roster` | Map id → { name, joinedAtIndex } | Jogadores da rodada (placar); `joinedAtIndex` = primeira pergunta em que pode responder. |
| `timer` | handle \| null | Temporizador da fase atual (`ctx.setTimeout`). |

### Opções (`settings`)

| Campo | Tipo | Padrão | Regras |
| --- | --- | --- | --- |
| `categories` | id de Categoria[] | todas | ≥ 1, sem repetição; ignoradas na origem `party`. |
| `count` | `5 \| 10 \| 15 \| 20` | 10 | Quantidade pedida (a rodada pode ter menos, ver `onShortage`). |
| `seconds` | `10 \| 20 \| 30` | 20 | Tempo por pergunta. |
| `source` | `'bank' \| 'party' \| 'mix'` | `bank`, ou `mix` se houver perguntas da festa salvas (decidido no cliente) | — |
| `auto` | bool | `true` | Avanço automático; pode mudar durante a rodada (`setAuto`). |

### PerguntaEmJogo

| Campo | Tipo | Regras |
| --- | --- | --- |
| `id` | string | Id do banco ou da festa. |
| `origin` | `'bank' \| 'party'` | Na visão, `party` aparece como etiqueta "Da festa" no lugar da categoria. |
| `category` | id \| null | `null` nas da festa. |
| `text`, `alts` | cópia | Copiados em `startRound` (edição posterior não afeta a rodada). |
| `order` | int[] | Permutação sorteada na abertura: posição exibida → índice em `alts`. |
| `correctPos` | int | Posição exibida da certa. **Só na memória até `reveal`.** |
| `openedAt` | ms | `ctx.now()` da última retomada (abertura ou fim da pausa). |
| `elapsedMs` | ms | Tempo corrido antes da última pausa. |
| `eligible` | Set id | Aptos congelados na abertura: no `roster` com `joinedAtIndex ≤ index`, sem o autor. |
| `answers` | Map id → { pos, atElapsedMs } | Primeira resposta aceita de cada apto. |
| `points` | Map id → int | Calculado no fechamento (FR-013). |
| `voided` | bool | Pulada: não conta para ninguém. |

### Resposta

`{ playerId, questionIndex, pos, atElapsedMs }` — `atElapsedMs` = `elapsedMs + (ctx.now() − openedAt)`
no instante em que a ação chega. Aceita só se: fase `open`; `questionIndex === index`; jogador em
`eligible`; sem resposta anterior; `0 ≤ pos < alts.length`; `atElapsedMs < durationMs + GRACE_MS`
(`GRACE_MS = 500`, tolerância de rede; research, Decisões 3 e 4).

Pontos no fechamento: certa → `Math.round(500 + 500 × max(0, durationMs − atElapsedMs) ÷ durationMs)`
(500–1000; resposta na tolerância vale 500); errada, sem resposta ou pergunta anulada → 0.

### Placar da rodada (derivado)

`total(id) = Σ points(id)` das perguntas não anuladas; `rank(id) = 1 + #{j : total(j) > total(id)}`;
ordem de exibição: total desc, nome (pt-BR). Pódio: `rank ≤ 3`. Linha do placar:
`{ id, name, total, rank, delta, up }` (`delta` = pontos da última pergunta; `up` = subiu de posição
em relação à pergunta anterior, para destacar "quem subiu").

## Sessão do Quiz (`ctx.session`, enquanto a sala existir)

| Campo | Tipo | Regras |
| --- | --- | --- |
| `used` | id[] | Perguntas (banco e festa) já **abertas** nesta sala, em ordem; nunca sorteadas nem aceitas em `partyIds` de novo sem `onShortage: 'repeat'` (FR-022). |
| `scoreboard` | Map id → { name, wins, podiums } | Só rodadas que chegaram ao pódio; vitória = `rank 1` e total > 0; pódio = `rank ≤ 3` e total > 0. Guardado como objeto simples (serializável). Exibe só quem está na sala. |

## Transições

```text
setup   --startRound-->  intro (3 s)
intro   --3 s-->         open (seconds)
open    --pause-->       paused  --resume-->  open
open    --durationMs + GRACE_MS, ou todos os aptos conectados responderam (≥ 1 conectado), ou eligible vazio-->  reveal (4 s)
reveal  --4 s ou next, se não é a última-->  scores
reveal  --4 s, se é a última-->              podium
scores  --4 s com auto, ou next-->           intro (próxima pergunta)
podium  --setup-->       setup (nova rodada)
```

- `skip` (com confirmação no cliente) vale em `intro`, `open`, `paused`, `reveal` e `scores`: marca
  a pergunta atual como anulada (recalcula totais) e vai para a próxima `intro`, ou para `podium` se
  era a última.
- `next` vale em `reveal` (adianta para `scores`, ou para `podium` se era a última) e em `scores`
  (próxima `intro`).
- `setup` vale em `podium` (nova rodada) e é o estado inicial. Em `setup`, o `roster` é refeito com
  todos os jogadores da sala no `startRound`.
- "Encerrar jogo" (ação `endGame` da central) em qualquer fase: `dispose()` cancela o temporizador; a
  sessão não ganha vitórias nem pódios (perguntas já abertas continuam em `used`).
- `roster` vazio durante a rodada (o último jogador saiu): cancela o temporizador, volta a `setup`
  sem pódio nem registro na sessão e avisa o host ("Todos saíram; a rodada foi encerrada.").

## Entrada, saída e conexão

| Situação | Efeito |
| --- | --- |
| `onPlayerJoin` em `setup`/`podium` | Nada além da lista; entra no `roster` no próximo `startRound`. |
| `onPlayerJoin` durante a rodada | Entra no `roster` com 0 e `joinedAtIndex = index + 1` (ou `index` se a fase é `intro`, antes da abertura). Visão: "Você entra na próxima pergunta". |
| `onPlayerStatus` (queda) | Continua no `roster`; aparece "desconectado" no host; reavalia o fechamento antecipado (que exige ao menos um apto conectado: com todos os aptos caídos, o tempo corre até o fim). |
| `onPlayerStatus` (volta) | Recebe a visão atual; responde se ainda está `open` e é apto. |
| `onPlayerLeave` | Sai do `roster`, de `eligible` e do placar; reavalia o fechamento; `hostPlayerId` vira `null` se era ele; `roster` vazio durante a rodada → volta a `setup` (ver Transições). |
