# Contrato: cliente do Reversi (`public/games/reversi/`)

O cliente segue o contrato de cliente de
[game-plugin.md](../../001-central-jogos-bingo/contracts/game-plugin.md) via `createMatchUI`
(`public/js/match-ui.js`), que já desenha mesas, vez, placar da sessão, fila, espectar, revanche,
computador, reivindicar, desistir, "Como jogar" e o mascote "comemorando" do vencedor. O Reversi
fornece só `createBoard()`. Nenhuma mudança em `match-ui.js`.

```js
import { createMatchUI } from '/js/match-ui.js';
export function mount(root, api) {
  return createMatchUI(root, api, { createBoard, texts: { draw: 'Empate! As duas cores terminaram com o mesmo número de peças.' } });
}
// createBoard() → { el, update(table, { mySeat, canMove, play }), destroy() }
```

## Estrutura do elemento `el`

```text
div.reversi                       (classes: .playable, .confirm-mode, .is-over)
├── div.reversi-score             "● Pretas 12  ○ Brancas 9" — contagem ao vivo (FR-013)
├── div.reversi-notice            aviso de passe / fim ("Brancas sem jogada — a vez passou";
│                                 "Pretas 35 × 29 Brancas · ninguém pode jogar")
├── div.reversi-board[role=group][aria-label="Tabuleiro do Reversi"]
│   └── 64 × button.reversi-cell[data-cell]   (span.reversi-piece dentro, se ocupada)
├── button.reversi-confirm        "Jogar aqui" (≥ 44 px; só em .confirm-mode com seleção)
└── div.sr-only[aria-live=polite]           anúncios para leitores de tela
```

## Estados de uma casa (classes)

| Classe | Quando | Pista visual (sem depender de animação nem só de cor) |
| --- | --- | --- |
| `.dark` / `.light` | peça preta / branca | disco `--piece-dark` / `--piece-light` + borda `--piece-dark-edge` / `--piece-light-edge` (FR-021) |
| `.hint` | casa em `board.moves`, só no aparelho de quem joga (`canMove`) | ponto central `--highlight-text` |
| `.selected` | casa escolhida em modo confirmação | contorno grosso `--accent-text` + `aria-pressed="true"` |
| `.preview` | casas de `flips` da casa selecionada (dois passos) ou sob o ponteiro/foco em toque único (sem prévia num toque direto; FR-015) | anel interno tracejado `--accent-text` |
| `.last` | `board.last.cell` | contorno `--highlight-text` |
| `.flipped` | casas de `board.last.flips` | marca de canto `--highlight-text` |
| `.pending` | jogada otimista sem resposta | peça translúcida |

Espectadores, adversário e host nunca recebem `moves`, então nunca veem `.hint` (FR-014).

## Interação

| Condição | Toque em casa marcada | Toque em casa não marcada | "Jogar aqui" |
| --- | --- | --- | --- |
| `canMove` e casa ≥ 44 px | `play({cell})` direto (otimista) | nada | oculto |
| `canMove` e casa < 44 px (`.confirm-mode`) | seleciona / troca a seleção, mostra prévia | nada; seleção mantida | envia `play({cell: selected})`; inativo durante `pending` |
| sem `canMove` | nada (casas inativas) | nada | oculto |

- `needsConfirm(cellPx) = cellPx < 44`; `cellPx` medido ao montar, em `resize` e em troca de
  orientação. Trocar de modo no meio (girar o aparelho) mantém a seleção.
- Recusa do host: desfaz o otimista; a mensagem já aparece pelo `match-ui` (toast).
- Seleção descartada quando: a visão nova não tem a casa em `moves`, a mesa muda, `canMove` cai.

## Layout

- Tabuleiro quadrado, largura = `min(largura disponível, altura disponível − controles)`; nunca
  rolagem horizontal em 320 px (FR-018).
- **Retrato**: placar e aviso acima, tabuleiro, "Jogar aqui" abaixo, dentro do cartão da mesa.
- **Paisagem baixa**: tabuleiro à esquerda; placar, aviso e "Jogar aqui" numa coluna à direita;
  nada atrás das barras fixas (garantias da 005).
- **Mesas reduzidas no host**: o `createBoard()` não sabe se está no host (o `update` recebe só
  `mySeat`, `canMove` e `play`); o tamanho menor vem só do CSS, pelo seletor da base
  `.match-ui.is-host .reversi` (como `.match-ui.is-host .velha-board` no Jogo da Velha). Sem `hint`
  nem botão porque a visão pública não traz `moves` e `canMove` é falso; cores das peças legíveis sem
  toque.

## Cores

Só `var(--…)` com os nomes do contrato da 007 (`--board`, `--board-cell`, `--board-line`,
`--piece-dark`/`-edge`, `--piece-light`/`-edge`, `--highlight-text`, `--accent-text`, `--focus`;
[research](../research.md), Decisão 9), sem fallback literal. Proibido hexadecimal, `rgb()`/`hsl()`,
`color-mix()` com cor literal ou nomes de cor no `style.css` do Reversi. Contraste ≥ 3:1 nos dois
temas entre peça e casa (preenchimento **ou** borda) e entre o ponto da casa marcada e a casa
(FR-020, SC-008). Troca de tema no meio da partida: só CSS, sem perder seleção.

## Movimento

- Colocação + viradas em sequência a partir da casa jogada, sequência ≤ 600 ms; aviso de passe com
  opacidade ≤ 200 ms (FR-022).
- Só roda com `prefers-reduced-motion: no-preference` e sem a opção "Reduzir animações" da 008 (se
  existir); só `transform`/`opacity`.
- Não anima: primeira pintura, troca de mesa, reconexão, espectador entrando no meio (compara com
  `shown`). Visão nova durante a animação: termina na hora no estado novo.
- Vibração curta (`haptic()` de `platform.js`) quando a jogada **do próprio jogador** é aceita,
  se o aparelho suportar (FR-023).

## Acessibilidade

- `aria-label` de cada casa: `"<coord>, <vazia|preta|branca>[, jogada possível][, selecionada][, última jogada][, virou]"`.
- Anúncios `aria-live` (uma vez por `ply`/passe/fim): "Pretas em c4, viraram 3 peças.",
  "Brancas sem jogada — a vez passou.", "Fim: Pretas 35 × 29 Brancas."
- Foco visível em todas as casas e no botão; ordem linha a linha.
