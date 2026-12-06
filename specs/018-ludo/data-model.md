# Data Model: Ludo

Tudo vive na memória do host enquanto a sala existe (sem persistência), como na
[base de partidas](../003-jogos-classicos/data-model.md). Identificadores de jogador são os ids
públicos da central. Campos marcados **(novo na base)** são a extensão genérica descrita em
[contracts/match-seats.md](./contracts/match-seats.md); todos têm padrão igual ao comportamento atual.

## Constantes do tabuleiro

| Nome | Valor | Regra |
| --- | --- | --- |
| `TRACK_LEN` | 52 | Casas do trilho comum. |
| `LAST_TRACK` | 50 | Último progresso no trilho comum (a peça percorre 51 casas: 0…50). |
| `HOME_FIRST`, `HOME_LAST` | 51, 55 | Reta final da própria cor (5 casas). |
| `CENTER` | 56 | Centro: 56 passos depois da casa de saída (FR-001). |
| `BASE` | −1 | Peça na base. |
| `START(c)` | `13c` | Índice global da casa de saída da cor `c` (0 Laranja, 1 Amarelo, 2 Verde, 3 Azul). |
| `STAR(c)` | `13c + 8` | Índice global da casa com estrela do braço da cor `c`. |
| `SAFE` | `{0, 8, 13, 21, 26, 34, 39, 47}` | Casas seguras: 4 saídas + 4 estrelas (FR-013). |
| `COLORS_FOR(n)` | 2 → `[0, 2]`; 3 → `[0, 1, 2]`; 4 → `[0, 1, 2, 3]` | Cor de cada lugar da mesa (FR-003). |

Casa global de uma peça da cor `c` com progresso `p` no trilho comum: `(13c + p) % 52`. Coordenadas
na grade 15×15: [contracts/ludo-ui.md](./contracts/ludo-ui.md) › Geometria.

## EstadoDoLudo (`match.state`, só as regras interpretam)

| Campo | Tipo | Regras |
| --- | --- | --- |
| `n` | 2 \| 3 \| 4 | Lugares da mesa (`setup.seats`). |
| `colors` | int[n] | `COLORS_FOR(n)`; lugar `i` tem a cor `colors[i]`. |
| `barriers` | bool | `options.barreiras === true` (padrão `false`, FR-018). |
| `phase` | `'opening' \| 'play' \| 'over'` | Ver transições. |
| `pieces` | int[n][4] | Progresso de cada peça: −1, 0…56. Todas −1 no início (FR-002). Na visão (`viewFor`), peças de lugar `left` aparecem como −2 (fora do tabuleiro); no estado, guardam a posição. |
| `status` | (`'active' \| 'skipped' \| 'left'`)[n] | Situação do lugar para as regras (via `setAway`). Começa tudo `active`. |
| `turn` | int | Lugar da vez (em `opening`: quem deve lançar para decidir o início). |
| `awaiting` | `'roll' \| 'piece'` | Momento da vez: lançar o dado ou escolher a peça. Em `opening`, sempre `'roll'`. |
| `die` | 1…6 \| null | Último número sorteado pelo host (visível para todos). |
| `sixes` | 0…2 | 6 seguidos do lugar da vez nesta vez (FR-008). Zera quando a vez passa. Lançamentos de `opening` não contam. |
| `options` | Opção[] | Jogadas distintas possíveis com `die` (só quando `awaiting === 'piece'`). |
| `opening` | `{rolls: (int\|null)[n], contenders: int[]}` \| null | Sorteio de quem começa (FR-004); `null` fora de `opening`. |
| `starter` | int \| null | Quem começou a partida (lido por `starterOf` para a revanche). |
| `last` | ÚltimaJogada \| null | Para a linha "última jogada", animações e leitores de tela. |
| `seq` | int ≥ 0 | Aumenta a cada lançamento aplicado; o cliente só anima quando muda. |
| `winner` | int \| null | Lugar vencedor quando `phase === 'over'`. |

### Opção (jogada distinta)

| Campo | Tipo | Regras |
| --- | --- | --- |
| `piece` | 0…3 | Peça de menor número entre as que estão na mesma posição. |
| `pieces` | int[] | Todas as peças equivalentes (mesmo progresso). |
| `kind` | `'enter' \| 'move' \| 'home'` | Sair da base, andar, chegar ao centro. |
| `from`, `to` | int | Progresso antes e depois (−1 → 0 em `enter`). |
| `captures` | `[{seat, piece}]` | Peças adversárias que voltariam para a base. |
| `safe` | bool | Para em casa segura, na reta final ou no centro. |
| `forms` | bool | Forma barreira (barreiras ligadas). |

### ÚltimaJogada

| Campo | Tipo | Regras |
| --- | --- | --- |
| `seat` | int | Quem lançou. |
| `die` | 1…6 | Número sorteado. |
| `kind` | `'opening' \| 'enter' \| 'move' \| 'home' \| 'pass' \| 'third-six' \| 'choose'` | `choose` = lançou e está escolhendo. |
| `piece`, `from`, `to` | int \| null | Peça movida e progresso. |
| `captured` | `[{seat, piece, from}]` | Peças mandadas para a base (FR-012). |
| `auto` | bool | Jogada feita sozinha (FR-011). |
| `again` | bool | O lugar joga de novo (6). |
| `reason` | string \| null | Motivo do passe em pt-BR (FR-010), ex.: "Nenhuma peça pode andar 3.". |

### Validação (`applyMove(state, seat, move, random)`)

- Partida terminada → "A partida já terminou."; `seat !== turn` → "Não é a sua vez." (a base já
  confere a vez; as regras conferem de novo).
- `{type: 'roll'}` com `awaiting === 'piece'` → "Escolha qual peça vai andar."; lugar não `active`
  → "Você está fora desta partida.".
- `{type: 'piece', piece}` com `awaiting === 'roll'` → "Jogue o dado primeiro."; peça fora de 0…3 →
  "Escolha uma peça."; peça que não está em nenhuma `options[].pieces` → "Essa peça não pode andar
  com N." (FR-016).
- Qualquer outro `type` → "Jogada inválida.". Campos extras (ex.: `die`, `seat`, `color`) são
  ignorados (FR-005): `piece` sempre se refere às peças do lugar que enviou a jogada, então mover
  peça de outra cor é impossível por construção (caso "peça de outra cor" do SC-002: uma jogada com
  `seat`/`color` de outro lugar só move a peça do próprio lugar, ou é recusada se ela não puder
  andar).
- `applyMove` nunca muda o estado recebido; o único sorteio é `random` (contrato turn-rules).

### Transições

```text
opening ──(todos os contenders lançaram; maior único)──▶ play
   │  └─(empate no maior)──▶ opening com contenders = empatados
play: awaiting=roll ──roll──▶ (0 jogadas) passe ou, com 6, roll de novo
                      │──▶ (1 jogada distinta) aplica automática ──▶ próxima vez ou roll (6)
                      │──▶ (≥ 2) awaiting=piece ──piece──▶ aplica ──▶ próxima vez ou roll (6)
                      └──▶ (6 com sixes = 2) third-six: vez passa sem jogada
play ──(4 peças de um lugar no centro)──▶ over (winner)
```

- **Próxima vez**: o próximo lugar `active` em ordem horária (`(i + 1) % n`, pulando `skipped` e
  `left`); se nenhum outro está ativo, a vez fica com o atual; se o atual também não está ativo, a vez
  fica parada.
- `setAway` com o lugar em `seats` (ou em `out`) sobre o lugar da vez: descarta `awaiting === 'piece'`
  e passa a vez. Em `opening`, o lugar sai de `contenders`.
- `setAway` sem o lugar volta a incluir o lugar; peças de `left` reaparecem nas posições
  guardadas (FR-029, passar ao computador).
- **Revanche**: novo estado com `setup.starter` → começa em `play` com a vez do `starter`, sem
  `opening`.

## Lugar (Assento da base, com campos novos)

| Campo | Tipo | Regras |
| --- | --- | --- |
| `index` | 0…n−1 | Ordem horária. |
| `label` | string | Nome da cor (`seatLabels(n, teams)[index]`). |
| `playerId` | id \| null | `null` quando é o computador. |
| `cpuLevel` | `'facil' \| 'medio' \| 'dificil'` \| null | Só quando é o computador. |
| `name` | string | Nome exibido. |
| `former` | `{id, name}` \| null | **(novo na base)** Pessoa que ocupava o lugar antes de o host passá-lo ao computador (FR-027). |

Situação exibida na visão (`seats[].status`, **novo na base**): `'active'`; `'waiting'` (desconectado
há menos de 5 min); `'skipped'`; `'left'`; computador = `'active'` com `cpuLevel`.

## Mesa (campos novos na base)

| Campo | Tipo | Regras |
| --- | --- | --- |
| `seats` | Lugar[2…4] | Tamanho escolhido ao criar a mesa (**novo**: `createTable(…, seatCount)`). |
| `withCpu` | bool | **(novo)** A partida atual começou com algum lugar do computador e pelo menos 2 pessoas → placar em `vsCpu` (FR-027). |
| `nextStarter` | int \| null | **(novo)** Quem começa a próxima partida da mesa (revanche, FR-025). |
| `kind` | `'pvp' \| 'cpu' \| 'demo'` | Inalterado: `cpu` = uma só pessoa com computadores. |

## SessãoDeTurnos

Inalterada; `mode` aceita só os modos de `rules.modes` (Ludo: `tables` e `host`, este mostrado como
"Uma mesa"). Mesas simultâneas com `drawGroups` (2 a 4 por mesa, tamanhos que diferem em no máximo 1).

## Placar (regras novas, valem para qualquer jogo)

| Situação | Placar |
| --- | --- |
| Mesa `pvp` sem computador | V para o vencedor, D para as outras pessoas, inclusive quem saiu, foi pulado ou desistiu. |
| Mesa `pvp` com `withCpu` | Igual, mas tudo em `vsCpu`. |
| Mesa `cpu` | Como hoje: só em `vsCpu`. |
| Lugar com `former` (passado ao computador) | D para o `former` no balde da mesa; se o computador desse lugar vence, D para todas as pessoas. |
| `aborted` (host encerra, rodada encerrada, sem pessoas ativas) e `demo` | Não conta. |

## Entidades da spec × modelo

| Entidade (spec) | Onde |
| --- | --- |
| Partida de Ludo | Partida da base + EstadoDoLudo. |
| Lugar | Assento da base + `colors[i]` + `status[i]`. |
| Lançamento | `die` + `last` + `seq`. |
| Jogada | Opção escolhida (ou automática) registrada em `last` e no `history` da base. |
| Casa segura | `SAFE`. |
| Barreira | Derivada: duas peças da mesma cor, lugar não pulado, mesma casa do trilho comum, `barriers`. |
| Nível do computador | `cpuLevel` do lugar. |
| Ficha do catálogo | `meta` (research, Decisão 18). |
