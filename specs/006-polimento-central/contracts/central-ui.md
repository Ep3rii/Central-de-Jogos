# Contrato: telas da central (3.2.2)

Complementa [central-navigation.md](../../005-navegacao-etapas/contracts/central-navigation.md) e
[layout.md](../../005-navegacao-etapas/contracts/layout.md) da feature 005, que continuam valendo
(etapas, histórico, "voltar", busca só em Entrar, garantias de 320 px e paisagem baixa).

## Metadados de jogo (contrato do plugin)

Campos **opcionais** em `meta` (registrar em
[game-plugin.md](../../001-central-jogos-bingo/contracts/game-plugin.md)), repassados por
`catalog()`:

```js
playersLabel: 'Em duplas por mesa ou contra o computador', // faixa de jogadores escrita
shortDescription: 'O clássico 3×3, com várias mesas ao mesmo tempo.', // 1 frase, ≤ 90 caracteres
color: 'orange', // 'sun' | 'orange' | 'cream' | 'mint'
```

Sem eles a central usa `playersText(min, max)`, `description` e a cor pela posição.

## Armazenamento local

| Chave | Valor | Escrita |
| --- | --- | --- |
| `juntaai.name` | nome (inalterada) | confirmar o nome |
| `juntaai.lastGame` | id do jogo | confirmar Criar sala |

## Início

- Ordem visual (retrato): selo `.net-badge` ("Rede local · sem internet") → mascote → saudação /
  campo de nome → `.home-actions` (Criar sala, Entrar na sala) colado na parte de baixo.
- Placeholder de `#my-name`: "Como a galera te chama?".
- Botões inativos (sem nome): classe neutra, dica `.action-hint` visível ao lado/abaixo.

## Criar sala

- Ordem: grade `.app-games` (primeiro) → campo `#room-name` (só no app) → barra `#confirm-create`.
- Um jogo sempre selecionado (`aria-pressed="true"`), conforme
  [data-model.md › PreferenciaUltimoJogo](../data-model.md).
- Cartão do jogo: `data-color="sun|orange|cream|mint"`, `.app-game-players` (faixa escrita),
  `.app-game-desc` (descrição curta; descrição completa via `aria-describedby`/`title`).

## Entrar na sala

- `#salas[data-phase="browser|searching|empty|found"]` (fases em
  [data-model.md › FaseDeEntrar](../data-model.md)).
- `.radar` (fase `searching`, com `img.mascot.pose-procurando`), `.join-help` (fase `empty`, com
  "Procurar de novo" `#search-again`), `.rooms-list` (fase `found`).
- `#scan-qr`: `.primary` só na fase `empty`; nas outras, secundário.
- `details.other-ways` > `summary` "Outras formas de entrar" > formulário com `#room-address`
  (fechado por padrão; aberto quando há erro de endereço).
- Status `.search-status` mantido (texto e plural da 005).

## Mascote

`mascot(cls, pose)` → `img.mascot.pose-<pose>`; `pose` ∈ `padrao | procurando | esperando |
comemorando`. Animações só com `prefers-reduced-motion: no-preference`.

## Vibração

`haptic()` (15 ms) no clique de `#create-room`, `#join-room`, `#confirm-create`, `#scan-qr` e dos
cartões de sala. Sem suporte: nada acontece.
