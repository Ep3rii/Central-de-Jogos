# Data Model: Jogo da Forca

Tudo vive na memória do host enquanto a sala existir (sem persistência). Identificadores de jogador
são os ids públicos da central (nunca o `pid` secreto). Regras de palavras e normalização:
[contracts/forca-words.md](./contracts/forca-words.md). O que cada destinatário recebe:
[contracts/forca-protocol.md](./contracts/forca-protocol.md).

## JogoDaForca (instância do plugin, uma por `startGame('forca')`)

| Campo | Tipo | Regras |
| --- | --- | --- |
| `phase` | `'setup' \| 'choosing' \| 'playing' \| 'over'` | Ver transições. Começa em `setup`. |
| `options` | Opções | Valem para a **próxima** rodada; a rodada em andamento guarda uma cópia. |
| `roundNo` | int ≥ 0 | Número da rodada nesta instância (0 antes da primeira). |
| `round` | Rodada \| null | Rodada atual ou a última terminada (para mostrar o resultado em `over`). |
| `session` | `ctx.session` | Placar, histórico e rodízio (ver SessãoDaForca). Os campos ficam direto em `ctx.session`, que a central já separa por jogo (`hub._session(gameId)`); não há subobjeto `forca`. |
| `categories` | Categoria[] | Banco em uso: `CATEGORIES` de `forca-palavras.js`. Só os testes passam outro banco, pelo 3º parâmetro de `create(ctx, options, deps)` (`deps.categories`); a central nunca passa `deps`. |

### Opções

| Campo | Tipo | Padrão | Regras |
| --- | --- | --- | --- |
| `mode` | `'turns' \| 'free'` | `'turns'` | FR-001. |
| `source` | `'bank' \| 'player'` | `'bank'` | `'player'` exige ≥ 2 jogadores conectados (FR-002): `setOptions` e `startRound` recusam com menos; se o número cair depois de escolhida, a opção continua marcada, aparece indisponível com a dica e `startRound` recusa até voltar a ter 2 ou o host trocar a fonte. |
| `category` | `'all' \| <id de categoria>` | `'all'` | Só vale com `source = 'bank'` (e no "Usar palavra do banco"). |

### Transições de `phase`

```text
setup ──startRound(bank)──▶ playing ──fim (vitória / 6 erros / sem quem adivinhar)──▶ over
setup ──startRound(player)─▶ choosing ──setWord válido──▶ playing
                             choosing ──useBank──▶ playing (palavra do banco)
                             choosing ──passChooser / queda de quem escolhe──▶ choosing (outro)
choosing | playing ──cancelRound──▶ over (outcome.reason = 'cancelled', sem placar)
over ──setOptions…, startRound──▶ playing | choosing
qualquer fase ──endGame (central)──▶ (instância descartada; dispose avisa a palavra se havia)
```

- `setOptions` só em `setup` e `over`.
- `skipTurn` (host) só em `playing` no modo turnos com `turn` definido: a vez avança como num
  palpite aceito, sem erro, sem `last` novo e sem mudar `out`; fora disso → recusa.
- `startRound` só em `setup` e `over`; com `source = 'player'` e < 2 conectados → recusa
  "Precisa de pelo menos 2 jogadores.".

## Rodada

| Campo | Tipo | Regras |
| --- | --- | --- |
| `no` | int ≥ 1 | Igual a `roundNo` ao começar. |
| `mode`, `source`, `category` | cópia das Opções | Fixos durante a rodada. |
| `chooserId` | id \| null | Só com `source = 'player'`. Não adivinha (FR-013). |
| `secret` | string \| null | Palavra em maiúsculas com acentos, espaços e hífens. **Só no host**; nunca entra na visão de outro destinatário além de `chooserId` (FR-009). `null` em `choosing`. |
| `chars` | Caractere[] | Derivado de `secret` (ver abaixo). |
| `hint` | `{kind: 'category' \| 'typed' \| 'player', text}` | `category`: nome da categoria; `typed`: dica digitada; `player`: "Palavra de `<nome>`". |
| `bankKey` | string \| null | `"<categoria>:<índice>"` da palavra do banco (histórico). |
| `hits` | letra[] | Letras base (A–Z) certas, na ordem em que saíram. |
| `misses` | letra[] | Letras base erradas, na ordem. |
| `errors` | int 0..6 | Letras erradas + chutes errados (FR-012). |
| `order` | id[] | Turnos: ordem da sala no início, sem `chooserId`; quem entra vai ao fim (FR-016). Livre: lista de participantes (para os pontos). |
| `turn` | id \| null | Só no modo turnos; `null` quando pausada ou terminada. |
| `starterId` | id \| null | Quem começou (turnos), para o avanço na próxima rodada. |
| `paused` | bool | Turnos: ninguém que pode adivinhar está conectado (a rodada espera). |
| `out` | id[] | Fora da rodada por chute errado (continuam vendo). |
| `points` | Map id → int | Só no modo livre; mantidos em queda e chute errado; quem sai da sala é removido. |
| `lockedUntil` | Map id → ms | Só no modo livre; `ctx.now() + 3000` após letra errada. |
| `last` | Palpite \| null | Último palpite aceito (para o anúncio e a animação). |
| `outcome` | Resultado \| null | `null` enquanto a rodada corre. |
| `startedAt`, `endedAt` | ms | `ctx.now()`. |

### Caractere

| Campo | Tipo | Regras |
| --- | --- | --- |
| `ch` | string (1) | Caractere exibido (ex.: `Ã`, `Ç`, `-`, `' '`). |
| `base` | `'A'..'Z'` \| null | Letra base (`NFD`, primeira unidade); `null` para separador. |
| `sep` | bool | Espaço ou hífen: revelado desde o início, nunca adivinhado (FR-005, US1 cenário 3). |

Um caractere está **revelado** quando `sep` ou `hits` contém `base`. A palavra está **completa**
quando todos estão revelados.

### Palpite (`last`)

| Campo | Tipo | Regras |
| --- | --- | --- |
| `by` | id | Quem palpitou. |
| `kind` | `'letter' \| 'word'` | |
| `letter` | letra \| null | Base A–Z (só `letter`). |
| `result` | `'hit' \| 'miss'` | |
| `count` | int | Ocorrências reveladas (letra certa); pontos ganhos no modo livre. |

Palpites recusados (fora da vez, letra usada, bloqueado, fora da rodada, quem escolheu) **não**
mudam a rodada: viram `GameError` com mensagem (contrato de protocolo) e só quem tentou vê.

### Resultado (`outcome`)

| Campo | Tipo | Regras |
| --- | --- | --- |
| `winners` | id[] | Vazio = sem vencedor. Turnos: 1 (quem completou ou acertou o chute). Livre: todos com o maior total. |
| `reason` | `'solved' \| 'guessed' \| 'hanged' \| 'no-guessers' \| 'cancelled'` | `solved`: última lacuna por letra; `guessed`: chute certo; `hanged`: 6 erros; `no-guessers`: ninguém pode adivinhar (FR-014); `cancelled`: host cancelou. |
| `by` | id \| null | Quem completou (`solved`) ou chutou (`guessed`). |
| `word` | string | Palavra revelada a todos (FR-009). |
| `names` | Map id → nome | Nomes no momento do fim (para exibir mesmo se alguém sair). |

### Regras de validação da rodada

- Letra: um caractere; base em `A–Z`; não pode estar em `hits` nem `misses` (FR-012).
- Turnos: só `turn` palpita (FR-015). Livre: qualquer participante não bloqueado (FR-018).
- Ninguém em `out` palpita; `chooserId` nunca palpita (FR-013).
- `errors` chega a 6 → `over` com `hanged` (FR-012). Nenhum participante restante que possa
  adivinhar (todos em `out`, ou a sala só tem `chooserId`) → `over` com `no-guessers` (FR-014).
- Precedência quando um mesmo palpite dispara mais de um fim: palavra completa (`solved`/`guessed`)
  > `hanged` > `no-guessers` (ex.: o último jogador chuta errado e esse é o 6º erro → `hanged`).
- Turnos: depois de **todo** palpite aceito a vez avança (US1 cenário 6), inclusive acerto.

## Ciclo da vez (modo turnos)

1. Início: `turn = starterId`, onde `starterId` é o jogador seguinte, na `order` atual, ao
   `session.lastStarterId` (ou o primeiro da `order` se não houver), pulando quem não pode. Se
   `lastStarterId` já não está na `order` (saiu da sala ou é quem escolhe a palavra), o novo
   `starterId` é o primeiro jogador de `session.lastOrder` depois dele que esteja na `order` atual
   e possa jogar; sem nenhum, o primeiro da `order` que possa jogar.
2. Palpite aceito ou `skipTurn` do host → `turn = próximo(order, turn)`, pulando `out` e
   desconectados.
3. Queda do jogador da vez (`onPlayerStatus`) → mesmo avanço.
4. Nenhum elegível conectado, mas há elegíveis desconectados → `turn = null`, `paused = true`.
5. Alguém elegível volta (`onPlayerStatus` com `connected: true`) com `paused` → `turn` = o primeiro
   elegível conectado depois do último que palpitou; `paused = false`.

## Entrada e saída de jogadores

| Evento | Efeito |
| --- | --- |
| Entra em `setup`/`over` | Participa da próxima rodada. Pode habilitar a fonte "Palavra de um jogador". |
| Entra em `choosing` | Vai para o fim da ordem; adivinha quando a rodada começar. |
| Entra em `playing` (turnos) | Fim de `order` (FR-016). |
| Entra em `playing` (livre) | Participa já, com 0 ponto. |
| Cai (`connected: false`) | Turnos: pulado; se era a vez, avança. Livre: mantém pontos. `choosing`: se era quem escolhe, o papel passa. |
| Volta (`connected: true`) | Retoma o lugar; desfaz `paused` se for o caso. |
| Sai / é removido (`onPlayerLeave`) | Sai de `order`, `points`, `lockedUntil`, `out`; palpites já feitos continuam valendo; aviso "`<nome>` saiu" (evento `left`). Se era a vez, avança. Se era `chooserId` em `choosing`, o papel passa; em `playing`, a rodada continua. Reavalia FR-014. |

## SessãoDaForca (`ctx.session`, preservada entre `endGame` e `startGame`)

| Campo | Tipo | Regras |
| --- | --- | --- |
| `wins` | `{ rows: {id: {id, name, w}}, order: id[] }` | Rodadas vencidas por jogador (FR-023). Vitória compartilhada soma 1 a cada vencedor; `hanged`, `no-guessers`, `cancelled` e encerrar o jogo não somam. O nome é atualizado a cada vitória. |
| `used` | string[] | Chaves `"<categoria>:<índice>"` já sorteadas na sala (FR-006). |
| `lastBankKey` | string \| null | Para não repetir a palavra da rodada anterior quando o conjunto esgota. |
| `lastStarterId` | id \| null | Quem começou a última rodada em turnos (FR-016). |
| `lastOrder` | id[] | `order` da última rodada em turnos, para achar o próximo a começar quando `lastStarterId` saiu (Ciclo da vez, passo 1). |
| `lastChooserId` | id \| null | Último que **confirmou** uma palavra (`setWord` aceito) (rodízio, FR-007). Não muda ao sortear/passar o papel nem no `useBank`; assim, depois de "Usar palavra do banco" quem ia escolher continua na vez, e depois de "Cancelar rodada" com palavra confirmada (ex.: palavra ofensiva) o papel vai ao seguinte. |

**Visão do placar**: `[{id, name, w}]` com os jogadores presentes (0 se nunca venceram) e quem já
venceu e saiu; ordem: mais vitórias, depois ordem de chegada ao placar.

## Banco de palavras (`forca-palavras.js`)

| Campo | Tipo | Regras |
| --- | --- | --- |
| `CATEGORIES[]` | `{id, name, words}` | ≥ 6 categorias; `id` em `[a-z-]`; `name` exibido como dica. |
| `words[]` | string | ≥ 30 por categoria; cada uma passa em `validateWord` (FR-005); sem duplicatas pela forma normalizada no banco inteiro; sem palavrões, ofensas, marcas ou nomes de pessoas reais (FR-004; revisão do dono, SC-005). |

Categorias iniciais: `animais` (Animais), `frutas-comidas` (Frutas e comidas), `paises` (Países),
`casa` (Objetos da casa), `profissoes` (Profissões), `esportes` (Esportes e brincadeiras).
