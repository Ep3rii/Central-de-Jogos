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
| `juntaai.theme` | `auto` \| `light` \| `dark` (feature 007) | tocar numa opção da Aparência |

## Início

- Ordem visual (retrato): selo `.net-badge` ("Rede local · sem internet") → mascote → saudação /
  campo de nome → `.home-actions` (Criar sala, Entrar na sala) colado na parte de baixo.
- Placeholder de `#my-name`: "Como a galera te chama?".
- Botões inativos (sem nome): classe neutra, dica `.action-hint` visível ao lado/abaixo.

### Aparência e cores no Início (feature 007, 3.3.0)

Detalhes em [appearance-ui.md](../../007-tema-claro-escuro/contracts/appearance-ui.md) e
[theme-tokens.md](../../007-tema-claro-escuro/contracts/theme-tokens.md).

- Botão `button.icon-btn#appearance` (ícone `theme`, `aria-label`/`title` "Aparência",
  `aria-haspopup="dialog"`, alvo ≥ 48 px) no `.central-hero`, na linha do `.net-badge`, alinhado à
  direita. Abre a janela "Aparência" (Automático, Claro, Escuro). **Não é uma terceira ação**:
  `.home-actions` continua só com Criar sala e Entrar na sala. Um só botão por tela, mesmo quando a
  feature 008 registra a seção de movimento na mesma janela.
- `.net-badge` em amarelo-sol nos dois temas: fundo `--highlight`, texto `--highlight-ink`.
- O mascote do Início fica sobre um halo (envoltório `.mascot-halo`, ou pseudo-elemento) com disco
  `--halo-fill` e anel `--halo-ring`; o mesmo halo vale para o mascote de `.radar`, `.wait-card` e
  `.match-turn.won`.
- `.central-hero` ganha a faixa da marca de 4 px (`::after`, laranja + amarelo-sol), decorativa,
  igual nos dois temas.

## Criar sala

- Ordem: grade `.app-games` (primeiro) → campo `#room-name` (só no app) → barra `#confirm-create`.
- Um jogo sempre selecionado (`aria-pressed="true"`), conforme
  [data-model.md › PreferenciaUltimoJogo](../data-model.md).
- Cartão do jogo: `data-color="sun|orange|cream|mint"`, `.app-game-players` (faixa escrita),
  `.app-game-desc` (descrição curta; descrição completa via `aria-describedby`/`title`). Cores pelos
  tokens `--tint-*` (feature 007); no tema claro todo bloco ganha borda `--tint-edge`.
- Selecionado: além de `aria-pressed="true"`, um `span.sr-only` " (selecionado)" entra no nome
  acessível (irmão de `.app-game-name`, que continua só com o nome do jogo).
- `.app-games[data-size="few|many"]`: `few` com até 4 jogos (cartões largos, 1 coluna abaixo de
  600 px em retrato); `many` acima disso (grade compacta de 2+ colunas). A garantia de descrição
  em ≤ 2 linhas (SC-002) vale para `few`, o catálogo atual; em `many` a descrição pode quebrar mais.
- `.action-hint` na barra só aparece com `#confirm-create` inativo (catálogo vazio).
- Botões principais inativos (`button.primary:disabled` em todas as telas): fundo e texto neutros
  (`--disabled-bg`/`--disabled-ink`), `opacity: 1`, contraste ≥ 4,5:1.

## Entrar na sala

- `#salas[data-phase="browser|searching|empty|found"]` (fases em
  [data-model.md › FaseDeEntrar](../data-model.md)).
- `.radar` (fase `searching`, com `img.mascot.pose-procurando`), `.join-help` (fase `empty`, com
  "Procurar de novo" `#search-again`), `.rooms-list` (fase `found`).
- `#scan-qr`: `.primary` só na fase `empty`; nas outras, secundário.
- `details.other-ways` > `summary` "Outras formas de entrar" > formulário com `#room-address`
  (fechado por padrão; aberto quando há erro de endereço).
- Status `.search-status` mantido (texto e plural da 005). Na fase `empty` sem erro ele fica
  escondido (o cartão `.join-help` já diz "Nenhuma sala apareceu"); erros continuam no status.
- Prazo da fase `empty`: `EMPTY_AFTER_MS` = 10 s sem salas (ou erro imediato). O relógio recomeça ao
  abrir Entrar, ao voltar do segundo plano, em "Atualizar" e em `#search-again`.
- Sem leitor de QR no aparelho, `details.other-ways` abre sozinho ao chegar em `empty`.
- No navegador (host Node, fase `browser`) Entrar continua como na 3.2.1: `#join-this-room`, QR e
  endereço.

## Mascote

`mascot(cls, pose)` → `img.mascot.pose-<pose>`; `pose` ∈ `padrao | procurando | esperando |
comemorando`. Animações só com `prefers-reduced-motion: no-preference`.

| Pose | Onde |
| --- | --- |
| `procurando` | `.radar` de Entrar (fase `searching`) |
| `esperando` | host sem jogadores (`.wait-card`), lobby do jogador, cartão de espera de "Jogar também" |
| `comemorando` | BINGO! confirmado do próprio jogador e anúncio do vencedor no host (Bingo, fora da caixa laranja); `.match-turn.won` > `img.match-win-mascot` para quem venceu a mesa (jogos de turno via `match-ui`, ex.: Jogo da Velha) |

O cartão de mesa terminada no painel do host não mostra o mascote (várias mesas, vários mascotes).

## Vibração

`haptic()` (15 ms) no clique de `#create-room`, `#join-room`, `#confirm-create`, `#scan-qr` e dos
cartões de sala. Sem suporte: nada acontece.
