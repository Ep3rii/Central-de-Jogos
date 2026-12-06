# Contrato: ações, visão e eventos dos quebra-cabeças

Transporte e envelope seguem `specs/001-central-jogos-bingo/contracts/protocol.md`
(`POST /api/action` com `scope: "game"`; visão em `state.game.view`). Este documento define o que a
base de quebra-cabeças (`public/core/match/puzzle-game.js`) aceita e devolve. Entidades e
transições: [data-model.md](../data-model.md). Nenhum gancho novo no contrato de plugins: a base usa
só `ctx.now`, `ctx.session`, `ctx.setTimeout`, `onPlayerStatus` e `holdsPlayer`, já existentes
(feature 003).

## Opções no início (`meta.options`, formulário atual do host)

| `key` | `type` | Escolhas | Padrão |
| --- | --- | --- | --- |
| `mode` | `select` | `race` "Corrida" · `free` "Livre" | `race` |
| `limit` | `select` | `'3'` "3 min" · `'5'` "5 min" · `'10'` "10 min" · `'0'` "Sem limite" | `'5'` |

Os valores de `limit` são **texto**: o formulário do host envia o valor do `<select>` como texto e
`normalizeOptions` compara com `===` (research, Decisão 13). A base converte com `Number`.

Com `mode: 'race'`, a primeira corrida começa (contagem) assim que o jogo é iniciado; sem nenhum
jogador conectado, `create` lança `GameError` "Nenhum jogador conectado para a corrida." e o jogo
não começa. Com `mode: 'free'`, todo jogador da sala (conectado ou não) recebe o tabuleiro na hora.

## Ações do host (`as: "host"`)

| `type` | `payload` | Efeito |
| --- | --- | --- |
| `setMode` | `{mode: 'race'\|'free', limit?}` | Troca de modo (FR-010). Para `free`: recusado em `countdown`/`racing` ("Encerre a corrida antes de trocar de modo."); todo jogador da sala recebe um tabuleiro inicial. Para `race`: descarta os tabuleiros do livre e inicia uma corrida (como `startRace`, com as mesmas recusas). |
| `startRace` | `{limit?: 3\|5\|10\|0}` (número ou texto) | Nova corrida com contagem de 3 s; `limit` omitido mantém o atual; fora da lista → "Tempo-limite inválido.". Recusado com corrida em andamento ("Já há uma corrida em andamento.") ou sem jogador conectado ("Nenhum jogador conectado para a corrida."). |
| `endRace` | — | Em `racing`: encerra a corrida (`endedBy: 'host'`); tabuleiro em `stuck` vira concluído e em `playing` vira "não concluiu" (FR-012). Em `countdown`: cancela a corrida sem resultado nem placar (`race: null`). Fora de corrida: "Não há corrida em andamento.". O cliente confirma antes. |

Encerrar o jogo inteiro continua sendo o `endGame` da central: a corrida em andamento é descartada,
sem resultado e sem placar (FR-021).

## Ações do jogador (`as: "player"`; o host com "Jogar também" age como jogador)

| `type` | `payload` | Efeito |
| --- | --- | --- |
| `move` | `{from, to}` | Pulo (regras em [puzzle-rules.md](./puzzle-rules.md)). Aceito → evento `jumped` para o próprio jogador e `ctx.update()`. Perfeito → encerra sozinho. |
| `undo` | — | Desfaz a última jogada (FR-005). |
| `finish` | — | Encerra o tabuleiro como está (FR-007; o cliente confirma antes). `completed` vem de `rules.status` no instante: `stuck`/`perfect` → concluído; `playing` na corrida → desistiu ("não concluiu"); `playing` no livre → concluído (sem classificação). |
| `newBoard` | — | Só no modo livre: tabuleiro inicial na hora (FR-017). Na corrida: "Na corrida, o tabuleiro é um só. Use Desfazer." |

Toda ação inválida → erro `400` com mensagem em pt-BR. Ações de quem não participa da corrida
(espectador) → "Você não está nesta corrida; espere a próxima."

**Prazos**: antes de tratar qualquer ação e de montar qualquer visão, a base confere `ctx.now()`
contra `countdownEndsAt` e `endsAt` e faz a transição pendente (liberar a corrida ou terminá-la).
Os `ctx.setTimeout` só fazem a mesma transição quando ninguém age (research, Decisão 5).

## Visão (`state.game.view`)

Montada por destinatário. Um jogador **nunca** recebe o tabuleiro de outro (FR-015); o host não
recebe tabuleiros (só o ranking ou o progresso).

```text
{
  gameId: 'resta-um', mode: 'race'|'free', limitMin,
  howTo: [string],
  serverNow,                                   // ctx.now() no envio (cliente calcula o deslocamento)
  race: null | {
    id, phase: 'countdown'|'racing'|'finished',
    countdownEndsAt, startedAt, endsAt|null, endedBy|null,
    ranking: [{ id, name, place, tier, pegs, timeMs, state }],   // ao vivo (host/espectador) ou final (todos)
    departed: [nome]                                             // avisos "X saiu da sala" (host)
  },
  free: null | [{ id, name, pegs|null, finished, perfect, connected }],  // só na visão do host; sem ordem de classificação
  me: null | {                                 // só jogadores
    role: 'racer'|'spectator'|'free',
    board: null | {
      cells: [0|1|null × 49], pegs, status: 'playing'|'stuck'|'done',
      canUndo, moves, openedAt,
      result: null | { pegs, perfect, timeMs, moves, completed, rating }
    }
  },
  scoreboard: [{ id, name, played, wins, best|null, bestPerfect, perfect }]
}
```

Regras de visibilidade:

- `race.ranking` durante `countdown`/`racing`: na visão do host e de espectadores; na visão de um
  participante vem vazio (ele vê só o próprio tempo, peças e tempo que falta, US2 › cenário 4).
  Em `finished`: a mesma lista para todos (SC-003).
- `free`: só na visão do host; cada jogador vê só o próprio tabuleiro e os próprios números.
- `legalMoves` não vai na visão: o cliente calcula os destinos de uma peça selecionada com a mesma
  regra (função pura exportada pelo módulo de regras e importada pelo cliente), e o host continua
  validando.

## Eventos (`ctx.emit`)

| `kind` | Dados | Destino | Quando |
| --- | --- | --- | --- |
| `countdown` | `{raceId, countdownEndsAt}` | todos | Corrida iniciada (contagem 3-2-1). |
| `raceStarted` | `{raceId}` | todos | Fim da contagem; tabuleiros liberados. |
| `jumped` | `{from, over, to}` | dono do tabuleiro | Pulo aceito (animação e vibração). |
| `undone` | `{from, over, to}` | dono do tabuleiro | Desfazer aceito. |
| `boardDone` | `{id, perfect, pegs}` | dono e host | Tabuleiro encerrado (mascote comemorando no perfeito). |
| `raceFinished` | `{raceId, endedBy, winners: [id]}` | todos | Corrida terminou (mascote comemorando para o 1º). |
| `left` | `{name}` | host | Participante saiu da sala durante a corrida (FR-020). |

Eventos só decoram: o desenho final é sempre o da visão. Ao reconectar, o cliente desenha a visão
atual sem repetir eventos passados (spec 008 › FR-008).

## Retenção e conexão

- `holdsPlayer(id)`: `true` se há corrida em `countdown`/`racing` e `id` é participante; senão
  `false`.
- `onPlayerStatus(player)`: atualiza `state` do participante para `offline` ou de volta; no livre,
  atualiza `connected` no progresso do host.
- `onPlayerLeave(player)`: tira o jogador da corrida e do placar desta corrida, aviso `left`,
  descarta o tabuleiro; se era o último ainda jogando, a corrida termina.
- `onPlayerJoin(player)`: livre → tabuleiro novo na hora; corrida em andamento → espectador. O hub
  chama `onPlayerJoin` só na primeira entrada (não na reconexão); por isso, no livre, o tabuleiro
  de quem já estava na sala é criado ao entrar no modo, e um jogador do livre sem tabuleiro ganha
  um na primeira visão ou ação.
