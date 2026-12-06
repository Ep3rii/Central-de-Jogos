# Data Model: Xadrez

Entidades do jogo e o que a base de partidas guarda a mais. Mesa, Assento, Partida, Sessão de turnos,
placar e nível do computador são os da [003 › data-model](../003-jogos-classicos/data-model.md) e não
são repetidos. Decisões citadas: [research.md](./research.md).

## Estado da partida de Xadrez (`match.state`, dono: `xadrez.js`)

Objeto simples, serializável e **imutável** (`applyMove` devolve um novo).

| Campo | Tipo | Regras |
| --- | --- | --- |
| `board` | texto de 64 caracteres | Índice `fileira × 8 + coluna` (a1 = 0, b1 = 1, …, h8 = 63). `K Q R B N P` brancas, `k q r b n p` pretas, `.` vazia. Exatamente um rei de cada cor. Nenhum peão nas fileiras 1 e 8. |
| `turn` | `0` \| `1` \| `null` | Assento da vez; `0` = Brancas, `1` = Pretas; `null` quando `result` está preenchido. |
| `castling` | texto | Subconjunto ordenado de `"KQkq"`; um direito sai quando o rei ou a torre daquele lado se move ou a torre é capturada na casa original, e **nunca volta**. |
| `ep` | `"a3"…"h6"` \| `null` | Casa atrás do peão que acabou de avançar duas casas; `null` em qualquer outro lance. Vale só no lance seguinte. |
| `halfmove` | inteiro ≥ 0 | Meios-lances desde a última captura ou movimento de peão. ≥ 100 permite reivindicar; ≥ 150 empata sozinho. |
| `fullmove` | inteiro ≥ 1 | Número do lance (sobe depois de cada lance das pretas). |
| `reps` | lista de textos | Chaves de posição (abaixo) desde o último lance irreversível, **incluindo a atual** (último item). Zerada (só a posição nova) depois de captura, lance de peão ou perda de direito de roque. Máximo 151 itens. |
| `log` | lista de `{from, to, san}` | Um item por meio-lance, na ordem. `san` em português (research, Decisão 10). Reivindicações não entram. |
| `last` | `{from, to}` \| `null` | Último lance (destaque); no roque, as casas do rei. |
| `captured` | `{0: texto, 1: texto}` | Letras das peças capturadas **por** cada assento, na ordem da captura. |
| `inCheck` | booleano | O rei de quem está na vez está atacado. |
| `result` | `null` \| Resultado | Fim decidido pelas regras (mate, afogamento, empates automáticos, reivindicação). |

**Chave de posição** (FR-015): `colocação FEN + " " + vez ("w"/"b") + " " + roque (ou "-") + " " +
casa ep` — a casa ep só entra se houver **captura *en passant* legal** naquela posição; senão `"-"`.

**Estado inicial** (`init`): posição oficial, `turn: 0`, `castling: "KQkq"`, `ep: null`, `halfmove: 0`,
`fullmove: 1`, `reps: [chave inicial]`, `log: []`, `last: null`, `captured: {0: '', 1: ''}`,
`inCheck: false`, `result: null`. O `random` não é usado (o sorteio de cores é o de assentos da base).

## Lance (entrada de `applyMove`)

| Forma | Campos | Validação |
| --- | --- | --- |
| Lance de peça | `from`, `to` (`"a1"…"h8"`), `promo?` (`'dama' \| 'torre' \| 'bispo' \| 'cavalo'`) | Peça do jogador na origem; destino pseudolegal; rei não fica atacado; `promo` obrigatório se e só se é peão chegando à última fileira. Roque = rei anda duas casas. |
| Reivindicação | `claim: 'repeticao' \| 'cinquenta'` | `'repeticao'`: chave atual aparece ≥ 3 vezes em `reps`; `'cinquenta'`: `halfmove ≥ 100`. |

Mensagens de recusa: [contracts/xadrez-rules.md](./contracts/xadrez-rules.md#erros).

## Peça

| Campo | Valores |
| --- | --- |
| cor | brancas (maiúscula, assento 0) \| pretas (minúscula, assento 1) |
| tipo | rei `K`, dama `Q`, torre `R`, bispo `B`, cavalo `N`, peão `P` (letras internas em inglês, padrão FEN; na tela e na notação: R, D, T, B, C) |

## Resultado (`outcome`)

`{winner: 0 | 1 | null, reason, detail: {cause}}`, com `reason` da lista da base (`win`, `draw`, `resign`,
`abandono`, `claimed`, `aborted`).

| `reason` | `detail.cause` | Quem decide | Texto (research, Decisão 18) |
| --- | --- | --- | --- |
| `win` | `xequeMate` | regras | Xeque-mate |
| `win` | `tempo` | base (relógio) + `rules.clock.onTimeout` | Tempo esgotado |
| `draw` | `afogamento` | regras | Afogamento |
| `draw` | `material` | regras | Material insuficiente |
| `draw` | `repeticao3` | regras (reivindicação) | Repetição |
| `draw` | `repeticao5` | regras | Quinta repetição |
| `draw` | `cinquenta` | regras (reivindicação) | 50 lances |
| `draw` | `setentaCinco` | regras | 75 lances |
| `draw` | `acordo` | base (proposta de empate) | Acordo |
| `draw` | `tempoSemMate` | base (relógio) + `rules.clock.onTimeout` | Tempo esgotado sem material para mate |
| `resign` | — | base | Desistência |
| `abandono` | — | base | Saiu da partida |
| `claimed` | — | base | Ausente por mais de 5 min |
| `aborted` | — | base | Encerrada sem resultado |

Ordem de avaliação depois de cada lance: mate → afogamento → material → 5ª repetição → 75 lances
(research, Decisão 6).

## Relógio da partida (`match.clock`, dono: base `turn-game.js`)

Existe só quando `rules.clock` está definido, a mesa é `pvp` e `rules.clock.initialMs(options) > 0`.

| Campo | Tipo | Regras |
| --- | --- | --- |
| `initialMs` | inteiro | 300 000, 600 000 ou 900 000. Sem acréscimo. |
| `remaining` | `[ms, ms]` | Tempo de cada assento, gravado só quando aquele relógio para (`remaining[s] −= now − since`). A visão calcula o valor atual (`remaining[running] − (now − since)`) sem gravar nada. Nunca negativo (mínimo 0). |
| `running` | assento \| `null` | `null` antes do primeiro lance e depois do fim; senão, o assento da vez. |
| `since` | instante (`ctx.now()`) \| `null` | Quando o relógio de `running` foi ligado. |
| `timer` | identificador | Timer do fim por tempo (não vai na visão). |

Transições:

```text
criado (running: null, remaining: [T, T])
  └─ 1º lance aceito (brancas) ─────────────► correndo(pretas)        [FR-022]
correndo(s)
  ├─ lance aceito de s ─► remaining[s] −= now − since; running = 1 − s; since = now
  ├─ reivindicação/proposta de s ─► só confere o tempo (não troca)
  ├─ timer dispara e remaining[s] − (now − since) ≤ 0 ─► fim (onTimeout)
  ├─ ação de s com o tempo já zerado ─► fim (onTimeout) e a ação é recusada ("Seu tempo acabou.")
  └─ fim por outro motivo / host encerra / sala fecha ─► parado (running: null, timer cancelado)
desconexão de s: nada muda (o tempo continua correndo; FR-024)
revanche: novo relógio com o mesmo initialMs
```

## Pedido de empate (dono: base, extensão `drawOffer`)

Conforme a 013 ([013 › contracts/draw-offer.md](../013-damas/contracts/draw-offer.md), fonte canônica;
reaproveitada ou trazida aqui sem mudança; [contracts/base-extensions.md](./contracts/base-extensions.md) › 3).

| Campo | Tipo | Regras |
| --- | --- | --- |
| `drawOffer` | `{seat}` \| `null` | Criado por `offerDraw` do jogador **da vez** (regra da 013); some quando o adversário aceita (fim por acordo), recusa ou faz um lance; nunca passa para outra partida. |
| `drawBlocked` | lista de assentos | Quem teve o pedido recusado e ainda não fez outro lance; esse assento não pode propor. |

Em mesas `cpu` e `demo`, `offerDraw` é recusado ("Contra o computador não há proposta de empate.") e
nenhum pedido chega a existir.

## Opções do jogo (`options`, escolhidas pelo host ao iniciar)

| Chave | Valores | Padrão | Efeito |
| --- | --- | --- | --- |
| `relogio` | `'sem'`, `'5'`, `'10'`, `'15'` | `'sem'` | Tempo por jogador em todas as mesas `pvp` até o jogo ser encerrado; `howTo(options)` cita a escolha. |

## Visão do tabuleiro (`rules.viewFor(state, seat)` → `table.board`)

| Campo | Para quem | Conteúdo |
| --- | --- | --- |
| `board`, `turn`, `last`, `inCheck`, `captured`, `fullmove`, `halfmove` | todos | Como no estado. |
| `checkSq` | todos | Casa do rei em xeque, ou `null`. |
| `log` | todos | `[{from, to, san}]`. |
| `repCount` | todos | Quantas vezes a posição atual já ocorreu. |
| `toFifty`, `toSeventyFive` | todos | Lances que faltam (1–10) ou `null` (research, Decisão 6). |
| `legal` | só o assento da vez | `{origem: [destinos]}`; destinos de promoção aparecem uma vez (o cliente pede a peça). |
| `blocked` | só o assento da vez | `{origem: [destinos]}` recusados por deixar o rei em xeque, mais os destinos de roque do rei com direito e casas livres, mas recusados por xeque ou casa atacada (research, Decisão 5). |
| `claims` | só o assento da vez | `{repeticao: bool, cinquenta: bool}`. |

`reps`, `castling` e `ep` não vão na visão (a IA lê o estado no host). Nada é secreto: a visão pública
(`seat = null`) é a mesma sem `legal`, `blocked` e `claims`.

## Visão da mesa (acréscimos da base)

| Campo | Quando | Conteúdo |
| --- | --- | --- |
| `clock` | mesa com relógio | `{initialMs, remaining: [a, b], running, at}` — `remaining` já descontado até `at`. |
| `drawOffer`, `drawBlocked` | jogos com `drawOffer` | Como na 013. |

## Nível do computador (configuração interna de `xadrez-ai.js`)

| Nível | Profundidade máx. | Orçamento de nós | Escolha na raiz | Limite total (`limitMs`) |
| --- | --- | --- | --- | --- |
| `facil` | 1 (+ quiescência ≤ 2 000 nós) | ~2 000 | 30% lance sorteado; senão sorteio a ≤ 150 cp do melhor | 2 000 ms |
| `medio` | 3 | 25 000 | sorteio a ≤ 25 cp do melhor | 2 000 ms |
| `dificil` | 8 | 350 000 | melhor; empates pelo `random`; ≤ 15 cp nos 6 primeiros meios-lances | 5 000 ms |

Valores de partida, calibrados na implementação (research, Decisão 13).

## Estado do cliente (só no aparelho, nunca enviado antes de "Confirmar")

```text
idle ──toque em peça com destinos──► selected(from)
selected ──toque em destino legal──► (promoção? → promo(from,to) ──escolhe peça──►) preview | envio direto
selected ──toque em destino bloqueado──► aviso local (fica em selected)
selected ──toque na mesma peça / Cancelar──► idle
preview ──Confirmar──► sending ──visão nova──► idle | ──recusa──► selected(from) + aviso
qualquer estado ──visão nova do host / reconexão / troca de mesa──► idle
```

`needsConfirm = lado da casa em px < 44` (recalculado quando o tamanho muda).
