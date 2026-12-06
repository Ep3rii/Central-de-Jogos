# Contrato: ações, visão e eventos do Sudoku

Transporte e envelope seguem `specs/001-central-jogos-bingo/contracts/protocol.md`
(`POST /api/action` com `scope: "game"`; visão em `state.game.view`). A base de quebra-cabeças da
[015](../../015-resta-um/plan.md) (contrato `puzzle-protocol.md` dela) define o esqueleto; aqui
ficam as ações e campos que o Sudoku usa, incluindo os opcionais (`level`, `limit` do Sudoku,
preparo, pausa, solução revelada). Toda ação inválida → erro `400` com mensagem em pt-BR.

## Início do jogo

`startGame {gameId: 'sudoku', options: {mode, level, limit}}` (central). Padrões: `race`, `facil`,
`'0'`. Os valores de `limit` são **texto** (`'0'`, `'10'`, `'15'`, `'20'`, `'30'`), como na 015: o
formulário do host envia o valor do `<select>` como texto e `normalizeOptions` (`public/core/hub.js`)
compara com `===`, então um número na lista de escolhas faria a escolha do host ser trocada em
silêncio pelo padrão. A base converte com `Number`; `startRace` aceita número ou texto. No modo
corrida, a base abre uma corrida em `preparing`; no livre, pede um desafio no `level` para cada
jogador da sala (como a 015: conectado ou não).

## Ações do host (`as: "host"`)

| `type` | `payload` | Efeito |
| --- | --- | --- |
| `setMode` | `{mode: 'race'\|'free', level?, limit?}` | Igual à 015 (sem mudar o comportamento do Resta Um). Para `free`: recusado em `countdown`/`racing` ("Encerre a corrida antes de trocar de modo."); em `preparing`, cancela o pedido de preparo da corrida; cada jogador da sala recebe um pedido de desafio no `level` (que vira o nível padrão do livre). Para `race`: descarta as grades do livre sem placar e inicia uma corrida (como `startRace`, com as mesmas recusas). O cliente confirma antes, com `confirmDialog`, quando há grades em andamento. |
| `startRace` | `{level?, limit?}` | "Nova corrida": `level` ∈ `rules.levels` ("Nível inválido."); `limit` ∈ `rules.limits`, número ou texto ("Tempo-limite inválido."); omitidos mantêm os atuais. Recusado com corrida em `preparing`/`countdown`/`racing` ("Já há uma corrida em andamento.") ou sem jogador conectado ("Nenhum jogador conectado para a corrida."). No livre, descarta as grades do livre (como `setMode` para `race`). |
| `endRace` | — | "Encerrar corrida" (o cliente confirma antes). Em `racing`: termina com classificação (`endedBy: 'host'`). Em `preparing`/`countdown`: cancela a corrida sem classificação nem placar (`race: null`), como a 015 faz na contagem. Fora de corrida: "Não há corrida em andamento.". |
| `retryPrepare` | — | Só com o preparo em `failed`: novo pedido do mesmo nível. |

## Ações do jogador (`as: "player"`)

| `type` | `payload` | Efeito |
| --- | --- | --- |
| `move` | `{op:'place', cell, digit, autoClear}` \| `{op:'note', cell, digit}` \| `{op:'erase', cell}` | Jogada ([sudoku-rules.md](./sudoku-rules.md) › Jogadas). |
| `undo` | — | Desfaz a última alteração da própria grade. |
| `pause` / `resume` | — | Só no livre. |
| `newBoard` | `{level?}` | Ação da base da 015, com o `level` opcional (campo `levels`). Só no livre. Com grade em andamento, ela vira `abandoned` (o cliente confirma "Abandonar este desafio?" antes). `level` omitido = nível padrão do livre. |
| `finish` | — | Ação da base da 015 ("encerrar o tabuleiro como está"). O Sudoku declara `finishable: false`: sempre recusada com "No Sudoku, complete a grade ou peça um novo desafio." (no livre, um `finish` contaria a grade como concluída sem estar certa). |

**Recusas de estado (base)**: sem grade ("Espere o próximo desafio."); na contagem ("Espere a
contagem terminar."); pausado ("Continue o desafio para jogar."); grade terminada ou corrida
encerrada ("O desafio já terminou."); `pause` na corrida ("Na corrida não há pausa."); `newBoard`
na corrida (mensagem da base da 015: "Na corrida, o tabuleiro é um só. Use Desfazer."); `newBoard`
com preparo pendente do mesmo jogador ("Seu desafio está sendo preparado."); ação de quem não
participa da corrida (só depois do fim, quem entrou espera a próxima): mensagem da base da 015.

## Visão (`state.game.view`)

Comum, para todos:

```text
{
  gameId: 'sudoku', mode: 'race'|'free',
  serverNow,                                   // ms do host, para o cliente calcular o deslocamento
  howTo: [string],
  levels: ['facil','medio','dificil'], limits: [0,10,15,20,30],   // limits em minutos (números)
  scoreboard: [{ id, name, played, wins, podiums, solved }],
  race: null | {
    id, phase: 'preparing'|'countdown'|'racing'|'finished',
    level, limitMin, countdownEndsAt, startedAt, endsAt, endedBy,
    prepareFailed: bool,                        // host mostra "Tentar de novo"
    ranking: [{ id, name, place, filled, toFill, timeMs, status, connected,
                correct?, wrong? }]             // regra de visibilidade abaixo
  },
  me: null | {                                 // só jogadores (inclusive "Jogar também")
    role: 'racer'|'spectator'|'free',          // como na 015
    board: null | {
      challengeId, level,
      givens,                                   // string(81); AUSENTE na contagem e enquanto pausado
      values: int[81], notes: int[81],          // AUSENTES enquanto pausado (grade oculta)
      status: 'solving'|'paused'|'solved'|'unfinished'|'abandoned',
      fullConflicts: bool, canUndo: bool,
      startedAt, pausedMs, pausedAt, finishedAt,
      filled, toFill,
      place: int|null,                          // corrida: colocação ao concluir / no fim
      reveal: null | { solution: string(81), wrongCells: int[] }   // só depois do fim desta grade
    },
    preparing: bool                             // "Preparando desafio…"
  }
}
```

Só para o host:

```text
{
  free: null | [{ id, name, connected,          // mesma forma de lista da 015 (sem ordem de
                  level, filled, toFill,        //   classificação); campos do Sudoku
                  startedAt, pausedMs, pausedAt,//   acrescentados a cada linha
                  status, solvedCount, preparing }],
  freeLevel: null | nível,                      // nível padrão do livre (campo novo, opcional)
  prep: null | { ms, source: 'gerado'|'banco' }  // diagnóstico do SC-002; não exibido
}
```

O bloco `free` mantém a forma de **lista** da 015, para o `puzzle-ui.js` do Resta Um continuar
lendo a mesma estrutura; o nível padrão vai num campo separado (`freeLevel`).

Garantias:

- Nenhuma visão leva `solution` antes do fim daquela grade; a do host nunca leva grades (só
  progresso) nem `solution` (FR-005, SC-004).
- `correct`/`wrong` aparecem só na classificação final.
- `race.ranking` (regra da 015): em `preparing`/`countdown`/`racing`, só na visão do host e de
  quem não participa; na visão de um participante vem **vazio** (ele vê o próprio tempo, o próprio
  progresso e o tempo que falta). Em `finished`, a mesma lista para todos. O host com "Jogar
  também" recebe o ranking como host.
- A visão de um jogador nunca leva a grade de outro.
- Quem entra no meio da corrida recebe `board` com `startedAt` da corrida.

## Eventos (`ctx.emit`)

| `kind` | Para | Dados | Quando |
| --- | --- | --- | --- |
| `moved` | dono da grade | `{op, cell}` | Jogada aceita (animação, vibração). Evento de jogada do próprio jogo (`rules.moveEvent`; no Resta Um, `jumped`). |
| `undone` | dono da grade | `{cell}` | Desfazer aceito (nome da 015). |
| `fullConflicts` | dono da grade | — | A grade ficou completa com repetições ("A grade está completa, mas há números repetidos"). |
| `boardDone` | dono e host | `{id, timeMs, place}` | Conclusão conferida (`place` só na corrida). Nome e destino da 015; os dados vêm de `rules.summary`. |
| `countdown` | todos | `{raceId, countdownEndsAt}` | Contagem começou. |
| `raceStarted` | todos | `{raceId}` | Fim da contagem; grades liberadas (`givens` na visão). |
| `raceFinished` | todos | `{raceId, endedBy, winners: [id]}` | Corrida terminou (classificação na visão; mascote comemorando para o 1º). |
| `left` | host | `{name}` | Participante saiu ou foi removido ("X saiu da sala"). |

Nenhum evento leva solução, casas certas ou erradas. Eventos só decoram: o desenho final é sempre o
da visão; ao reconectar, nada é repetido (015; spec 008).
