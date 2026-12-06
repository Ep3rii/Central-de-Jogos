# Contrato: ações, visão e eventos do Jogo da Forca

Transporte e envelope seguem [protocol.md](../../001-central-jogos-bingo/contracts/protocol.md)
(`POST /api/action` com `scope: "game"`; visão em `state.game.view`) e o contrato de plugin
[game-plugin.md](../../001-central-jogos-bingo/contracts/game-plugin.md). A Forca usa os membros
opcionais `onPlayerStatus`, `ctx.now` e `ctx.session` (feature 003) e **não** define `holdsPlayer`.
Estados e transições: [data-model.md](../data-model.md).

## Plugin

```js
export const meta = {
  id: 'forca',
  name: 'Jogo da Forca',
  icon: '🔤',                 // fallback; o cartão usa public/games/forca/icon.svg
  description: 'Adivinhe a palavra letra por letra antes de a forca ficar completa. Sozinho ou com a sala toda, em turnos ou todos ao mesmo tempo.',
  minPlayers: 1,
  maxPlayers: 200,
  playersLabel: 'Sozinho ou com a sala toda',
  shortDescription: 'Adivinhe a palavra letra por letra antes de completar a forca.', // ≤ 90
  color: 'sun',                // ordem do catálogo e vizinhos: research, Decisão 9
  options: [],                // opções escolhidas dentro do jogo (research, Decisão 2)
};
export function create(ctx, options, deps = {}) { /* GameInstance */ }
// deps.categories: banco alternativo só para testes (padrão: CATEGORIES de forca-palavras.js).
// A central chama create(ctx, options); deps nunca vem da rede.
```

## Ações do host (`as: "host"`)

| `type` | `payload` | Quando | Efeito / recusa |
| --- | --- | --- | --- |
| `setOptions` | `{mode?: 'turns'\|'free', source?: 'bank'\|'player', category?: 'all'\|<id>}` | `setup`, `over` | Atualiza as opções da próxima rodada. Valor desconhecido → "Opção inválida.". `source: 'player'` com < 2 conectados → "Precisa de pelo menos 2 jogadores.". Fora de `setup`/`over` → "Termine a rodada antes de mudar as opções.". |
| `startRound` | — | `setup`, `over` | Banco → sorteia e vai a `playing`. Jogador → escolhe quem escolhe e vai a `choosing`. Recusa: "Precisa de pelo menos 2 jogadores." (fonte jogador); "Não há jogadores na sala." (0 jogadores); "A rodada já começou." |
| `skipTurn` | — | `playing`, modo turnos | A vez passa ao próximo da ordem (pulando `out` e desconectados) sem contar erro e sem mudar `last`. Recusas: "A rodada não está em andamento."; "Só no modo turnos."; "Ninguém está na vez." (rodada pausada). O cliente pede confirmação antes. |
| `cancelRound` | — | `choosing`, `playing` | `over` com `reason: 'cancelled'`, palavra revelada se existir, sem placar. O cliente pede confirmação antes. |
| `passChooser` | — | `choosing` | O papel passa ao próximo conectado (rodízio). Recusa: "Não há outro jogador para escolher." |
| `useBank` | — | `choosing` | Começa a rodada com palavra do banco na categoria das opções; rodízio não avança. |

`endGame` continua sendo a ação de `lobby` da central; o `dispose()` da Forca avisa todos com
`ctx.toast('Jogo encerrado. A palavra era <PALAVRA>.')` se havia palavra numa rodada não terminada.

## Ações do jogador (`as: "player"`, inclusive o host em "Jogar também")

| `type` | `payload` | Efeito / recusa (mensagens exatas) |
| --- | --- | --- |
| `guess` | `{letter: string}` | Palpite de letra. Recusas, nesta ordem: "A rodada não está em andamento." · "Quem escolheu a palavra não palpita." · "Você saiu desta rodada." · "Aguarde a sua vez." (turnos) · "Aguarde N s." (livre, bloqueado; N = segundos restantes, arredondado para cima) · "Escolha uma letra de A a Z." · "Essa letra já foi usada.". Aceita → `{result: 'hit'\|'miss', count}`. |
| `guessWord` | `{word: string}` | Chute. Mesmas recusas de estado acima; depois: "Digite a palavra para chutar." (vazio após normalizar) · "Chute muito longo." (> 40 caracteres). Aceito → `{result: 'hit'\|'miss'}`. Errado: 1 erro e o jogador vai para `out`. |
| `setWord` | `{word: string, hint?: string}` | Só quem escolhe, em `choosing`. Recusas: "Não é a sua vez de escolher a palavra." e as de [forca-words.md](./forca-words.md). Aceita → rodada vai a `playing`. |

Todas as recusas são `GameError` (HTTP 400) e não mudam o estado: letra repetida, fora da vez,
bloqueio e recusas de validação **não** contam erro (FR-012).

## Visão (`state.game.view`)

Montada por destinatário. Base comum:

```text
{
  gameId: 'forca',
  phase: 'setup'|'choosing'|'playing'|'over',
  options: { mode, source, category },              // próxima rodada (setup/over) ou a atual
  categories: [{ id, name }],                        // para o seletor e o "Como jogar"
  canUsePlayerWord: bool, playerWordHint: string|null,  // FR-002 ("Precisa de pelo menos 2 jogadores")
  howTo: [string],                                   // "Como jogar" do modo e fonte (FR-024)
  round: null | {
    no, mode, source,
    hint: { kind: 'category'|'typed'|'player', text },
    slots: [ { ch: string|null, sep: bool } ],       // ch = null para lacuna NÃO revelada
    letters: number,                                 // quantidade de letras (sem separadores)
    hits: [letra], misses: [letra], errors: 0..6, maxErrors: 6,
    chooser: { id, name, connected } | null,
    order: [{ id, name, connected, out: bool }],     // turnos: na ordem; livre: participantes
    turn: id|null, paused: bool,                     // turnos
    points: [{ id, name, pts }] | null,              // livre, ordem decrescente
    last: { by, name, kind, letter|null, result, count } | null,
    outcome: null | { winners: [id], names: {id: nome}, reason, by|null, word }
  },
  scoreboard: [{ id, name, w }],                     // placar da sessão (FR-023)
  me: null | {                                       // só jogadores
    role: 'guesser'|'chooser'|'out',
    canGuess: bool,
    reason: null | 'not-started'|'not-your-turn'|'locked'|'out'|'chooser'|'over'|'paused',
    lockMs: number,                                  // livre: ms restantes do bloqueio (0 = livre)
    word: string | null                              // SÓ para quem escolheu, durante a rodada
  }
}
```

### Garantias de sigilo (FR-009, SC-003)

- `round.slots[i].ch` só é preenchido para separadores e letras cuja base está em `hits`; em `over`,
  todos são preenchidos.
- `me.word` existe só na visão do `chooserId` (e só em `playing`). A visão do host (`role: 'host'`) é
  sempre a pública, inclusive quando o host está em "Jogar também" (o jogador do host recebe a visão de
  jogador comum dele).
- Nenhum outro campo, evento (`ctx.emit`) ou aviso (`ctx.toast`) leva a palavra, o `bankKey`, o
  comprimento por trecho além dos `slots`, nem a forma normalizada antes de `over`.
- `outcome.word` só existe em `over`.
- Teste: em todas as fases e para todos os destinatários exceto o `chooserId`, o JSON da visão e de
  cada evento enviado não contém a palavra (nem a forma normalizada) nem nenhuma letra de lacuna não
  revelada na posição correspondente.

## Eventos (`ctx.emit`)

| `kind` | Dados | Para | Quando |
| --- | --- | --- | --- |
| `guess` | `{by, name, kind, letter\|null, result, count, errors}` | todos | Palpite aceito (anúncio, vibração, animação). Nunca leva a palavra do chute errado nem a certa. |
| `over` | `{reason, winners, word}` | todos | Fim da rodada (a palavra já é pública aqui). |
| `round` | `{no, mode, source}` | todos | Nova rodada em `playing`. |
| `turn` | `{turn, name, skipped: true}` | todos | O host pulou a vez (`skipTurn`). |
| `choosing` | `{chooserId, name}` | todos | Alguém passou a escolher a palavra. |
| `left` | `{name}` | todos | Participante saiu no meio da rodada ("`<nome>` saiu"). |
| `locked` | `{ms}` | quem errou | Início do bloqueio de 3 s (modo livre). |
