# Contrato: cliente das Damas

Cliente do contrato de plugin ([`game-plugin.md`](../../001-central-jogos-bingo/contracts/game-plugin.md)):
`public/games/damas/client.js` monta a interface comum de mesas e só desenha o tabuleiro.

```js
import { createMatchUI } from '/js/match-ui.js';
export function mount(root, api) {
  return createMatchUI(root, api, { createBoard, texts: { outcome: damasOutcomeText } });
}
```

`createBoard()` devolve `{ el, update(table, opts), destroy() }` (contrato do `match-ui.js`);
`opts = { mySeat, canMove, play(move) }`.

## Estrutura e classes (usadas pelo E2E)

| Elemento | Seletor | Notas |
| --- | --- | --- |
| Contêiner | `.damas` | Envolve selo, contador, tabuleiro, prévia e região viva. |
| Selo da variante | `.damas-variant` | "Regra oficial" / "Regra caseira", em todos os papéis. |
| Aviso de captura | `.damas-must` | "Captura obrigatória"; só para quem está na vez e com `mustCapture`. |
| Contador de empate | `.damas-counter` | "Empate em N lances de cada (20 lances de damas)" / "(final de damas)"; oculto quando os dois contadores são `null`; com os dois correndo, mostra o de menor N (empate: "final de damas"). |
| Tabuleiro | `.damas-board` | `role="group"`, `aria-label="Tabuleiro de Damas"`; 8×8 quadrado; classe `.flipped` para as pretas. |
| Casa escura | `button.damas-sq` | `data-sq` = índice 0–63; `aria-label` com coordenada e conteúdo. |
| Casa clara | `span.damas-sq.light` | `aria-hidden="true"`. |
| Peça | `.damas-piece.white` / `.black`, `+ .king` | Coroa desenhada em CSS/SVG dentro da peça. |
| Estados | `.can-move`, `.selected`, `.target`, `.via` (pouso já tocado), `.jumped` (peça já pulada), `.last-from`, `.last-path`, `.last-captured` | Pistas por forma e cor (não só cor). |
| Prévia | `.damas-preview` com `button.damas-confirm` e `button.damas-cancel` | Só com casa < 44 px; botões ≥ 44 px. |
| Região viva | `.damas-live` | `aria-live="polite"`, visualmente oculta. |

## Orientação

- `opts.mySeat === 1` (pretas): tabuleiro girado (`.flipped`), pretas embaixo.
- `mySeat` 0 ou `null` (espectador, host, demonstração): brancas embaixo.
- A casa do canto inferior esquerdo de quem olha é sempre escura.

## Interação (só quando `opts.canMove`)

1. Sem seleção: casas com peça que tem lance em `board.moves` recebem `.can-move` (com captura
   obrigatória, só as que capturam); quando `mustCapture`, o aviso `.damas-must` ("Captura
   obrigatória") aparece junto do tabuleiro para quem está na vez (o texto de vez continua o da base,
   `turnText` do `match-ui.js`, sem gancho novo).
2. Toca uma peça `.can-move` → `.selected`; próximos pousos possíveis recebem `.target`.
3. Toca um `.target` → vira `.via`; peças puladas até ali recebem `.jumped`; os próximos pousos são
   recalculados (`selection.js`).
4. Quando o caminho tocado é um lance completo e é o único lance com esse começo:
   - casa < 44 px → prévia: peça mostrada no destino, capturadas marcadas, "Confirmar"/"Cancelar";
   - casa ≥ 44 px → `opts.play({from, path})` direto.
5. Tocar outra peça `.can-move` recomeça; tocar fora dos alvos não faz nada; "Cancelar" limpa.
6. Erro no envio (aviso já mostrado pelo `match-ui.js`): limpa a seleção.
7. Visão nova com outra mesa, outro tabuleiro ou outra vez: descarta seleção e prévia.

Funções puras de `public/games/damas/selection.js` (testadas sem DOM):

| Função | Devolve |
| --- | --- |
| `playable(moves)` | casas de origem com lance |
| `nextLandings(moves, from, path)` | próximos pousos possíveis depois de `path` |
| `jumpedSoFar(moves, from, path)` | peças já puladas pelo caminho tocado |
| `completeMove(moves, from, path)` | o lance, se `path` é completo e único; senão `null` |
| `needsConfirm(cellPx)` | `cellPx < 44` |

## Destaques e informação

- Último lance (`board.lastMove`): origem, pousos e casas das capturadas marcadas em todos os
  aparelhos até o lance seguinte (FR-022). Estático (vale com movimento reduzido).
- Selo da variante e contador de empate visíveis para jogadores, espectadores e host (FR-003, FR-017).
- Resultado: `texts.outcome(table, mySeat)` monta o texto com a causa (research, Decisão 15);
  devolve `null` para motivos da base (desistência, abandono, reivindicação, sem resultado).

## Tema (FR-025)

- `style.css` sem cores literais; variáveis `--damas-*` no `.damas-board` apontam para tokens do tema
  (research, Decisão 13). Contraste ≥ 3:1 entre peça (contorno) e casa e entre as duas cores de peça;
  textos ≥ 4,5:1, nos dois temas.

## Movimento (FR-026)

- Só o lance novo anima (o `lastMove` mudou depois da primeira pintura da mesma mesa): deslocar a peça
  pelos pousos (≤ 400 ms no total), capturadas somem ao fim, destaque curto na promoção.
- Com a 008: movimentos nomeados e "Reduzir animações" da 008. Sem a 008: CSS em
  `@media (prefers-reduced-motion: no-preference)` só com `transform`/`opacity`.
- Primeira pintura, troca de mesa e reconexão: sem animação. Visão nova no meio: termina na hora.

## Layout (contrato da 005)

- Tabuleiro inteiro e quadrado de 320 px a tablet, sem rolagem horizontal; largura
  `min(100% do cartão, altura disponível)`, calculada com `--topbar-h`, `--bottombar-h` e
  `--ingame-chrome-h`, como no Jogo da Velha.
- Bloco `@media (orientation: landscape) and (max-height: 500px)`: tabuleiro com a altura disponível e
  selo, contador, vez e botões ao lado, sem esconder o tabuleiro.
- Sem `:has()` no essencial; classes postas pelo `client.js`.
- Funciona dentro de `.host-pane` e `.host-play-pane` ("Jogar também").

## Acessibilidade (FR-027)

- `aria-label` das casas escuras: "c3, pedra branca", "f6, dama preta", "d4, vazia", com sufixos
  ", pode jogar", ", selecionada", ", destino", ", capturada neste lance", ", último lance".
- Região viva anuncia o último lance ("Brancas: c3 para d4"; "Pretas: e5 captura em d4 e b2, vira
  dama") e a mudança de faixa do contador.

## E2E (`tests/e2e/layout.mjs`)

Para `jogador-damas`, `host-damas` e `embutido-damas` em 320×568, 360×740, 412×915 e paisagem baixa:
tabuleiro e status juntos e inteiros; sem estouro horizontal; botões fora do tabuleiro ≥ 44 px;
prévia aparece com casa < 44 px e o lance só sai em "Confirmar" (destino enviado = destino
confirmado); com `prefers-reduced-motion: reduce`, nenhuma animação em execução depois de um lance;
capturas de tela nos dois temas quando a 007 existir.
