# Contrato: tela do Ludo

Cliente em `public/games/ludo/` montado pela interface comum de mesas
(`createMatchUI(root, api, { createBoard, texts })`, `public/js/match-ui.js`). O cliente desenha só o
tabuleiro, o dado e os controles de jogada; modos, mesas, vez, placar, revanche, espectadores,
"Como jogar" e demonstração vêm do `match-ui`. Dados: `table.board` = `viewFor` de
[ludo-rules.md](./ludo-rules.md).

## Geometria (`public/games/ludo/geometry.js`, sem DOM e sem imports)

```js
export const SIZE = 15;
export const TRACK;                      // 52 × [linha, coluna], sentido horário, índice 0 = (6,1)
export const HOME;                       // HOME[c] = 5 × [linha, coluna] (reta final da cor c)
export const BASE;                       // BASE[c] = 4 × [linha, coluna] (vagas das peças na base)
export const CENTER;                     // bloco 3×3 (6..8, 6..8); CENTER_SLOT[c] = vaga da cor c
export const SAFE;                       // {0, 8, 13, 21, 26, 34, 39, 47}
export function cellOf(color, progress, slot) {}   // → [linha, coluna] sem giro
export function rotate([r, c], quarterTurns) {}    // giro de 90° em sentido horário
export function turnsFor(viewerColor) {}           // giros para viewerColor ficar no canto inferior esquerdo
```

Valores: research, Decisão 2. Testes (`tests/ludo-geometry.test.js`): 52 casas únicas; casas
seguidas vizinhas (por lado ou canto); `TRACK[13c]` encosta na base da cor `c`; `TRACK[(13c + 50) %
52]` encosta em `HOME[c][0]`; `HOME[c][4]` encosta no centro; nenhuma casa de trilho, reta, base ou
centro se sobrepõe; `rotate` 4 vezes = identidade; `turnsFor(3) = 0`.

## Layout

| Situação | Regra |
| --- | --- |
| Retrato ≥ 320 px | Tabuleiro quadrado com lado = largura útil (≈ 296 px em 320; ≈ 19,7 px por casa); abaixo: dado + "Jogar o dado", controles de jogada, última jogada. Sem rolagem horizontal. |
| Paisagem baixa (740×360) | Tabuleiro com lado = altura útil (área de jogo da 005, `--ingame-chrome-h`); painel ao lado com dado, vez, controles e última jogada; nada rola na horizontal e o tabuleiro não rola na vertical. |
| Tablet/host | Tabuleiro até 560 px; painel ao lado quando couber. Painel do host com várias mesas: miniatura sem controles (cores, vez, peças no centro). |
| Giro | Jogador sentado: `turnsFor(minhaCor)`; espectador, host e demonstração: sem giro. |

## Elementos

| Elemento | Regra |
| --- | --- |
| Casas | Grade CSS 15×15 (`aspect-ratio: 1`). Trilho `--board-cell` com borda `--board-line`; casa de saída e reta final da cor com fundo `--board-cell` e uma camada `::before` em `--side-N` com `opacity: .35` (sem `color-mix()`, que a 007 proíbe no essencial por causa de WebViews antigas); estrela SVG inline (`currentColor`) nas 4 estrelas; casa de saída com seta + marca de forma da cor (FR-013, segura sem depender só da cor); bases como blocos 6×6 com a cor e a marca de forma; centro em 4 triângulos das cores. |
| Peças | `button.ludo-piece` na mesma grade, cor `--side-N`, borda `--side-edge`, número 1–4, marca de forma (Laranja círculo, Amarelo triângulo, Verde quadrado, Azul losango). Duas na mesma casa: lado a lado em meia casa; 3+: uma peça + selo "×N". Peça jogável: anel `--highlight-text` (a 007 reserva `--highlight` para preenchimento; o anel precisa de ≥ 3:1 sobre a casa nos dois temas). Peças de lugar `left` não aparecem; de lugar `skipped`, com opacidade reduzida e rótulo "pulado". |
| Dado | `div.ludo-die` com a face do número (pontos em CSS), `aria-label="Dado: N"`; mostra "–" antes do primeiro lançamento. Na fase `opening`, lista "Laranja 4 · Verde 6 …" ao lado. |
| "Jogar o dado" | Botão principal ≥ 48 px, só habilitado na minha vez com `awaiting === 'roll'`; `haptic()` no toque; desabilitado até a resposta do host (dois toques = um lançamento). |
| Controles de jogada | Com `awaiting === 'piece'` na minha vez: um botão ≥ 44 px por opção distinta, texto "Tirar peça da base", "Peça N: andar D", "Peça N: andar D e capturar", "Peça N: chegar ao centro", "Peça N: formar barreira". |
| Atalho | Tocar numa peça jogável = o botão da opção dela; numa peça que não pode andar: aviso "Essa peça não pode andar com D." (FR-016), nada muda. Fora da minha vez, peças não são botões ativos. |
| Última jogada | Frase de `last` (research, Decisão 17); "aguardando [nome]" quando o lugar da vez está `waiting`; "[nome] foi pulado" / "[nome] saiu da partida". |
| Barreiras | Selo "Barreiras ligadas" ou "Barreiras desligadas" acima do tabuleiro (FR-018). |
| Resultado | `match-ui` (`texts.win`: "levou as 4 peças ao centro") + linha "No centro: Laranja 4 · Verde 2 · …" (FR-015). Vencedor vê `mascot('…', 'comemorando')` (FR-041). |

## Ajustes no `match-ui.js` (valem para qualquer jogo com `seatRange.max > 2`)

- Modo `host` rotulado "Uma mesa" ("Você escolhe de 2 a 4 participantes; os outros assistem."); só
  os modos de `view.modes` no seletor; "Mesas simultâneas" com descrição "O sorteio forma mesas de 2
  a 4 e todas jogam ao mesmo tempo.".
- Escolha de participantes: de `min` a `max` seletores; cada um oferece os jogadores conectados e
  "Computador (fácil/médio/difícil)"; recusa local de repetidos e de menos de 2 pessoas.
- "Jogar contra o computador": número de adversários (1 a `max − 1`) e nível de cada um.
- Demonstração: de `min` a `max` níveis ("Lugar 1 (Laranja)", …).
- Cartão da mesa (host): para lugar `skipped` ou `left`, botão "Passar ao computador" + nível.
- `turnText` e `outcomeText` com N lugares ("Vez de Ana (Verde)"; "Ana (Verde) venceu."; derrotas
  sem listar todos os nomes). Com 2 lugares, os textos atuais não mudam.
- Situação de cada lugar na lista: "aguardando", "pulado", "saiu", "Computador (médio) no lugar de
  Ana".

## Acessibilidade

- Tabuleiro `role="group"` com `aria-label="Tabuleiro do Ludo"`; peças com rótulo completo
  (research, Decisão 17); controles com o mesmo texto visível.
- Região `aria-live="polite"` do `match-ui` recebe a frase da última jogada só quando `seq` muda.
- Cores distinguíveis em escala de cinza pela marca de forma; contraste peça × casa ≥ 3:1 nos dois
  temas (tabela da 007).

## Tema (FR-037)

Só tokens: `--board`, `--board-cell`, `--board-line`, `--side-1…4`, `--side-edge`, `--highlight`
(só preenchimento, com `--highlight-ink`), `--highlight-text` (anel, bordas e destaque da última
jogada), `--accent` (só o botão "Jogar o dado", com `--accent-ink`), `--accent-text`, `--text`,
`--muted`. Sem `color-mix()` nem `light-dark()` no essencial (restrição da 007). Nenhuma cor literal
em `public/games/ludo/style.css` e `client.js` (o `icon.svg` é arte de marca, exceção registrada
pela 007, e usa só cores da paleta da 004); confere o teste de tokens da 007 quando existir e, antes
dela, a revisão + E2E. Sem a 007, `app.css` ganha no bloco escuro, com os valores do contrato da
007, os tokens que ainda não existem: `--board`, `--board-cell`, `--board-line`, `--side-1…4`,
`--side-edge`, `--highlight-ink`, `--highlight-text` e `--accent-text`.

## Movimento (FR-038)

| Momento | Com a 008 | Sem a 008 (só com `prefers-reduced-motion: no-preference`) |
| --- | --- | --- |
| Novo lançamento (`seq` mudou) | `rolarDado(dado)` 560 ms | giro CSS 400 ms |
| Peça andou | `deslocar(peça, retânguloAntigo, {cells: min(d, 6)})` ≤ 600 ms | `transform` 300 ms |
| Captura | `capturar(fantasma)` 240 ms; a peça real já está na base | opacidade 200 ms no fantasma |
| Vitória | `comemorar` da 008 / mascote "comemorando" | mascote "comemorando" |

Reduzido (`prefers-reduced-motion: reduce` ou `data-motion="reduce"`): nada anima; número e posição
finais aparecem direto; a última jogada continua em texto. Primeira pintura, troca de mesa e
reconexão nunca animam.

## Garantias de ponta a ponta (`tests/e2e/layout.mjs`, suíte `ludo`)

Em 320×640, 360×740, 740×360 e 1024×768, nos temas disponíveis: tabuleiro inteiro visível sem
rolagem horizontal; "Jogar o dado" e todos os controles de jogada com ≥ 44 px; selo de barreiras
visível; com movimento reduzido, zero animações durante uma jogada; capturas de tela em
`tests/e2e/out/018-ludo-*.png`.
