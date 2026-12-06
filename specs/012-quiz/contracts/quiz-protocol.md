# Contrato: ações, visão e eventos do Quiz

Transporte e envelope seguem `specs/001-central-jogos-bingo/contracts/protocol.md`
(`POST /api/action` com `scope: "game"`; visão em `state.game.view`; eventos `{type:'event', gameId,
event}`). O plugin segue `specs/001-central-jogos-bingo/contracts/game-plugin.md` e não usa a base
de partidas por turnos da 003. Estados e transições: [data-model.md](../data-model.md).

`meta`:

```js
{
  id: 'quiz', name: 'Quiz', icon: '❓',
  description: 'Perguntas e respostas para a sala toda: cada um responde no próprio celular, acerto rápido vale mais e o pódio fecha a rodada.',
  minPlayers: 1, maxPlayers: 200,
  playersLabel: 'Para quantos quiserem',
  shortDescription: 'Perguntas no celular de cada um: acerte rápido para subir no placar.',
  color: 'mint',
  options: [],            // opções escolhidas dentro do jogo (fase setup)
}
```

## Ações do host (`as: "host"`)

| `type` | `payload` | Fases | Efeito / recusa |
| --- | --- | --- | --- |
| `stageParty` | `{items: [{id, text, alts, correct}]}` (1–5 itens) | `setup` | Valida cada item com `validatePartyQuestion` e guarda em `staged` (máx. 20). Recusa: "Pergunta da festa inválida: <motivo>." · "Até 20 perguntas da festa por rodada." |
| `clearParty` | — | `setup` | Esvazia `staged`. |
| `startRound` | `{categories, count, seconds, source, auto, partyIds?, hostPlayerId?, onShortage?: 'fewer'\|'repeat'}` | `setup` | Monta a rodada (research, Decisão 10) e vai para `intro`. Recusas: "O Quiz precisa de pelo menos 1 jogador. Ligue \"Jogar também\" para jogar sozinho." · "Escolha pelo menos uma categoria." · "Opção inválida." · "Não há perguntas da festa para esta rodada." · "Ninguém pode responder: só quem escreveu as perguntas está na sala." (origem `party` e o único jogador é `hostPlayerId`) · "Restam N perguntas inéditas nessas categorias." (sem `onShortage`) · "Esta pergunta da festa já foi usada nesta sala." (id em `used` sem `onShortage: 'repeat'`). Com `source: 'party'` e menos perguntas que `count`, joga com as enviadas (o cliente já avisou e o host escolheu). |
| `setHostPlayer` | `{playerId: id \| null}` | todas | Define o jogador que é o host. Id inexistente → `null`. Vale na hora: se a pergunta aberta é da festa e o novo id está em `eligible`, sai de `eligible` e a resposta dele (se houver) é descartada; o id anterior não volta a `eligible` até a próxima abertura (research, Decisão 6). |
| `pause` | — | `open` | → `paused`. Outra fase: "Só dá para pausar com a pergunta aberta." |
| `resume` | — | `paused` | → `open`, tempo continua de onde parou. |
| `skip` | — | `intro`, `open`, `paused`, `reveal`, `scores` | Anula a pergunta atual (ninguém ganha nem perde) e vai para a próxima `intro` ou `podium`. |
| `next` | — | `reveal`, `scores` | `reveal` → `scores` (ou `podium` se era a última); `scores` → `intro`. |
| `setAuto` | `{on: bool}` | todas, menos `setup` | Liga/desliga o avanço automático; ao ligar em `scores`, agenda os 4 s. |
| `setup` | — | `podium` | Volta às opções para uma nova rodada. |

"Encerrar jogo" continua sendo a ação `endGame` da central (`scope: "lobby"`).

## Ações do jogador (`as: "player"`)

| `type` | `payload` | Efeito / recusa |
| --- | --- | --- |
| `answer` | `{q: índice, choice: posição exibida}` | Registra a primeira resposta; devolve `{accepted: true}`. Recusas, nesta ordem: fase `paused` → "Pausado pelo host." · `q` ≠ atual → "Esta pergunta já fechou." · `q` = atual e fase `reveal`/`scores`/`podium` (fechou pelo tempo ou porque os outros responderam) → "O tempo acabou." · `q` = atual e fase `intro`/`setup` → "Esta pergunta ainda não abriu." · autor → "Você escreveu esta pergunta." · não apto (entrou depois) → "Você entra na próxima pergunta." · já respondeu → "Você já respondeu." · `choice` inválido → "Alternativa inválida." · `atElapsedMs ≥ durationMs + GRACE_MS` no relógio do host (temporizador ainda não rodou) → "O tempo acabou." Respostas em `[durationMs, durationMs + GRACE_MS)` são aceitas e valem 500 se certas (data-model › Resposta). |

Qualquer outra ação → "Ação desconhecida." (400). Ações de host enviadas por jogador → recusadas
pela central (403) como hoje.

## Visão (`state.game.view`)

Campos comuns (host e jogadores):

```text
{
  phase: 'setup'|'intro'|'open'|'paused'|'reveal'|'scores'|'podium',
  howTo: [string],                       // "Como jogar" (FR-004), inclui a pontuação
  categories: [{ id, label }],           // para rótulos e opções
  round: { count, seconds, auto, source } | null,
  question: null | {                     // a partir de 'intro'
    index, total,
    label,                               // rótulo da categoria ou "Da festa"
    origin: 'bank'|'party',
    text: string|null, alts: [{ letter, text }] | null,   // null em 'intro' (só o aviso)
    remainingMs, durationMs,             // tempo restante no instante da visão; congelado em 'paused'
    answeredCount, eligibleCount,
    voided: bool,
    correct: posição | null,             // SÓ em 'reveal', 'scores' e 'podium'
  },
  scores: [{ id, name, total, rank, delta, up, connected }] | null,   // em 'reveal', 'scores', 'podium'
  podium: [{ id, name, total, rank }] | null,                          // só em 'podium'; rank ≤ 3 e total > 0
}
```

Só no **host** (`viewer.role === 'host'`):

```text
{
  hostPlayerId: id | null,
  answered: [{ id, name, answered: bool, connected, eligible }],   // sem a alternativa escolhida
  counts: [n, …] | null,                 // por posição exibida; SÓ a partir de 'reveal'
  bankAvailable: { [categoria]: inéditas },                        // em 'setup'
  bankTotal: { [categoria]: total },
  usedPartyIds: [id],                     // ids da festa já abertos nesta sessão
  stagedCount: int,
  session: [{ id, name, wins, podiums }], // placar da sessão, só quem está na sala
}
```

Só no **jogador** (`viewer.role === 'player'`):

```text
{
  me: {
    canAnswer: bool,
    reason: null | 'late' | 'author' | 'answered' | 'closed' | 'paused',
    choice: posição | null,              // a própria resposta (só ele a vê)
    result: null | 'right' | 'wrong' | 'none' | 'voided',   // a partir de 'reveal'
    points: int | null,                  // pontos da pergunta, a partir de 'reveal'
    total, rank, of,                     // "Você está em 4º de 12"
    session: { wins, podiums },
  }
}
```

### Garantias da visão (testadas em `tests/quiz-hidden.test.js`)

- Antes de `reveal`, nenhuma visão (host ou jogador) contém `correct`, `counts`, escolhas de outros
  jogadores, `order`, nem qualquer dado que mude conforme a alternativa certa: duas rodadas com a
  mesma semente que diferem só na certa geram visões JSON idênticas.
- Nenhuma visão nem evento contém texto de pergunta da festa antes de ela abrir (`staged` e as
  perguntas futuras da rodada nunca aparecem); em `intro`, `text` e `alts` são `null`.
- A visão de um jogador nunca contém a escolha de outro jogador.

## Eventos (`ctx.emit`)

Usados só para disparar movimento, vibração e som futuro; quem reconecta recebe apenas a visão.

| `kind` | Dados | Para | Quando |
| --- | --- | --- | --- |
| `intro` | `{index, total, label}` | todos | Aviso da pergunta. |
| `open` | `{index}` | todos | Enunciado e alternativas liberados. |
| `answered` | `{id}` | `'host'` | Uma resposta foi aceita (destaque do nome). |
| `reveal` | `{index}` | todos | Resposta revelada. |
| `paused` / `resumed` | `{index}` | todos | Pausa. |
| `skipped` | `{index}` | todos | Pergunta anulada. |
| `podium` | — | todos | Pódio. |

## Extensão do `api` do cliente (opcional, retrocompatível)

- `api.hostPlayerId()` — só no painel do host: id público do jogador "Jogar também" deste aparelho,
  ou `null`. Implementado em `public/js/host.js` (a partir de `hostPlayer.id` de
  `public/js/host-player.js`). Jogos que não o usam não são afetados; documentado em `game-plugin.md`.
