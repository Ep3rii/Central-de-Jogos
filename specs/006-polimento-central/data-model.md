# Data Model: polimento da central

Só dados locais do aparelho e metadados de jogo; nada novo na rede nem no protocolo.

## PreferenciaUltimoJogo (nova)

| Campo | Tipo | Regras |
| --- | --- | --- |
| `lastGame` | id de jogo (string) | Chave local `juntaai.lastGame`. Gravada **só** ao confirmar Criar sala (FR-002). Lida por `initialGame`: se o id não existir no catálogo, é ignorada (vale o primeiro jogo). Armazenamento indisponível = sem preferência. |

## JogoDoCatalogo (já existe; campos novos opcionais)

| Campo | Tipo | Regras |
| --- | --- | --- |
| `id`, `name`, `icon`, `description`, `minPlayers`, `maxPlayers` | — | Inalterados. `description` completa continua acessível (leitor de tela, título). |
| `playersLabel` | string? | Faixa de jogadores escrita pelo jogo (FR-004). Sem ela: `playersText(minPlayers, maxPlayers)`. |
| `shortDescription` | string? | Uma frase completa, até 90 caracteres, terminando em ponto; cabe em 2 linhas a 320 px (FR-005). Sem ela: `description`. |
| `color` | `'sun' \| 'orange' \| 'cream' \| 'mint'`? | Cor de destaque do cartão (FR-006). Sem ela: ciclo pela posição. Valores fora da lista são ignorados. |

**Cor efetiva** = `gameColor(game, index)`: `game.color` válido, senão `CYCLE[index % 4]`
(`sun, orange, cream, mint`). Garantia testada: numa grade de 2 colunas, vizinhos (índices i±1 na
mesma linha e i±2) não repetem cor para os 12 primeiros jogos — o catálogo declara cores coerentes com
essa regra.

## RascunhoDeSala (feature 005; muda só o início)

| Campo | Regras novas |
| --- | --- |
| `game` | Começa com `initialGame(games, lastGame)` — nunca `null` com catálogo não vazio. Rascunho guardado no histórico (005) tem prioridade sobre a preferência (voltar/girar não troca o jogo escolhido). |

## FaseDeEntrar (nova, derivada)

`joinPhase({ native, count, error, elapsedMs })`:

| Fase | Quando | Destaque | Ação principal |
| --- | --- | --- | --- |
| `browser` | `native = false` | QR e endereço da sala servida (como na 3.2.1) | Entrar nesta sala |
| `found` | `count > 0` | lista de salas | (tocar numa sala); QR secundário |
| `empty` | `count = 0` e (`error` ou `elapsedMs ≥ 10000`) | mascote + ajuda ("Procurar de novo") | **Ler QR code** |
| `searching` | demais casos | radar + mascote "procurando" | QR secundário |

`elapsedMs` conta desde o último início da busca (abrir Entrar, voltar à tela, "Procurar de novo").

## PoseDoMascote (nova, arte)

`'padrao' | 'procurando' | 'esperando' | 'comemorando'` → arquivo em `public/icons/` (`mascote.svg`,
`mascote-procurando.svg`, `mascote-esperando.svg`, `mascote-comemorando.svg`).
